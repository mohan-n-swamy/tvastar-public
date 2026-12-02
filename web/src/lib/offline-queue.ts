// rigor: small (leaf worker under repo-root .rigor.md)
// Browser IndexedDB two-lane offline queue for basement / low-signal field work (DM-W463, H6).
// Lane 1 ('media'): stamped camera JPEG / walkthrough video Blobs + FileUploadInitRequest.
// Lane 2 ('mutation'): JSON POST/PATCH mutations whose client offline file UUIDs are substituted
// with real server file_ids during single-flight strict-FIFO replay when connectivity returns.
// User-isolated (`ownerEmailCi`): items queued by user A never display or replay under user B (R4),
// and sign-out clears the departing user's queued entries. Failed items halt FIFO order until
// explicitly retried or discarded by the user (R5).

import * as React from 'react';
import type { FileUploadCompleteRequest, FileUploadInitRequest } from '@tvastar/contracts';
import type { BigIntId, UuidV7 } from '@tvastar/core';

const DB_NAME = 'tvastar_web_offline_v1';
const DB_VERSION = 1;
const QUEUE_STORE = 'queue_items';
const FILE_MAP_STORE = 'resolved_files';

export type OfflineQueueStatus = 'pending' | 'syncing' | 'failed';

export interface OfflineMediaQueueItem {
  readonly id: string;
  readonly seq: number;
  readonly kind: 'media';
  readonly ownerEmailCi: string;
  readonly createdAtUtc: string;
  readonly storeId: BigIntId | null;
  readonly screenId: string;
  readonly label: string;
  readonly offlineFileId: UuidV7;
  readonly idempotencyKey: UuidV7;
  readonly fileBlob: Blob;
  readonly fileName: string;
  readonly fileType: string;
  readonly uploadInit: FileUploadInitRequest;
  readonly completeBody: FileUploadCompleteRequest;
  status: OfflineQueueStatus;
  attempts: number;
  lastError: string | null;
}

export interface OfflineMutationQueueItem {
  readonly id: string;
  readonly seq: number;
  readonly kind: 'mutation';
  readonly ownerEmailCi: string;
  readonly createdAtUtc: string;
  readonly storeId: BigIntId | null;
  readonly screenId: string;
  readonly label: string;
  readonly method: 'POST' | 'PATCH';
  readonly path: string;
  readonly body: unknown;
  readonly idempotencyKey: UuidV7;
  status: OfflineQueueStatus;
  attempts: number;
  lastError: string | null;
}

export type OfflineQueueItem = OfflineMediaQueueItem | OfflineMutationQueueItem;

export interface OfflineQueueSnapshot {
  readonly pendingCount: number;
  readonly mediaCount: number;
  readonly mutationCount: number;
  readonly failedCount: number;
  readonly syncing: boolean;
  readonly lastError: string | null;
}

export interface OfflineFlushHandlers {
  readonly uploadMedia: (item: OfflineMediaQueueItem) => Promise<UuidV7>;
  readonly sendMutation: (
    method: 'POST' | 'PATCH',
    path: string,
    body: unknown,
    idempotencyKey: UuidV7,
  ) => Promise<unknown>;
  readonly onFlushed?: () => void;
}

const memoryQueue = new Map<string, OfflineQueueItem>();
const memoryResolvedFiles = new Map<string, UuidV7>();
const pendingOfflineFileIds = new Set<string>();
let activeOwnerEmailCi: string | null = null;
let nextSeq = Date.now() * 1000;
let isFlushing = false;
let registeredHandlers: OfflineFlushHandlers | null = null;
let onlineListenerInstalled = false;

const snapshotListeners = new Set<() => void>();
let cachedSnapshot: OfflineQueueSnapshot = {
  pendingCount: 0,
  mediaCount: 0,
  mutationCount: 0,
  failedCount: 0,
  syncing: false,
  lastError: null,
};

function normalizeOwnerEmail(emailCi: string | null | undefined): string {
  const clean = (emailCi ?? '').trim().toLowerCase();
  return clean.length > 0 ? clean : 'anonymous';
}

export function setOfflineQueueOwnerEmail(emailCi: string | null): void {
  activeOwnerEmailCi = emailCi && emailCi.trim().length > 0 ? emailCi.trim().toLowerCase() : null;
  void refreshSnapshot();
}

export function getOfflineQueueOwnerEmail(): string {
  return normalizeOwnerEmail(activeOwnerEmailCi);
}

function itemMatchesActiveOwner(item: OfflineQueueItem): boolean {
  if (!activeOwnerEmailCi) return false;
  return normalizeOwnerEmail(item.ownerEmailCi) === activeOwnerEmailCi;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        const store = db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
        store.createIndex('by_seq', 'seq', { unique: false });
      }
      if (!db.objectStoreNames.contains(FILE_MAP_STORE)) {
        db.createObjectStore(FILE_MAP_STORE, { keyPath: 'offlineFileId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open offline IndexedDB'));
  });
}

async function listAllQueueItems(): Promise<OfflineQueueItem[]> {
  if (!hasIndexedDb()) {
    return [...memoryQueue.values()].sort((a, b) => a.seq - b.seq);
  }
  const db = await openDb();
  try {
    return await new Promise<OfflineQueueItem[]>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const store = tx.objectStore(QUEUE_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as OfflineQueueItem[] | undefined) ?? [];
        rows.sort((a, b) => a.seq - b.seq);
        resolve(rows);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed reading offline queue'));
    });
  } finally {
    db.close();
  }
}

async function putQueueItem(item: OfflineQueueItem): Promise<void> {
  if (item.kind === 'media' && itemMatchesActiveOwner(item)) {
    pendingOfflineFileIds.add(item.offlineFileId);
  }
  if (!hasIndexedDb()) {
    memoryQueue.set(item.id, item);
    await refreshSnapshot();
    return;
  }
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed writing offline queue item'));
    });
  } finally {
    db.close();
  }
  await refreshSnapshot();
}

async function deleteQueueItem(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    const prev = memoryQueue.get(id);
    if (prev?.kind === 'media') pendingOfflineFileIds.delete(prev.offlineFileId);
    memoryQueue.delete(id);
    await refreshSnapshot();
    return;
  }
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed deleting offline queue item'));
    });
  } finally {
    db.close();
  }
  await refreshSnapshot();
}

async function saveResolvedFileMapping(offlineFileId: string, realFileId: UuidV7): Promise<void> {
  memoryResolvedFiles.set(offlineFileId, realFileId);
  pendingOfflineFileIds.delete(offlineFileId);
  if (!hasIndexedDb()) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_MAP_STORE, 'readwrite');
      tx.objectStore(FILE_MAP_STORE).put({
        offlineFileId,
        realFileId,
        resolvedAtUtc: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving resolved file mapping'));
    });
  } finally {
    db.close();
  }
}

async function loadResolvedFileMappings(): Promise<Map<string, UuidV7>> {
  const merged = new Map<string, UuidV7>(memoryResolvedFiles);
  if (!hasIndexedDb()) return merged;
  const db = await openDb();
  try {
    const rows = await new Promise<Array<{ offlineFileId: string; realFileId: UuidV7 }>>(
      (resolve, reject) => {
        const tx = db.transaction(FILE_MAP_STORE, 'readonly');
        const req = tx.objectStore(FILE_MAP_STORE).getAll();
        req.onsuccess = () =>
          resolve((req.result as Array<{ offlineFileId: string; realFileId: UuidV7 }>) ?? []);
        req.onerror = () => reject(req.error ?? new Error('Failed reading file mappings'));
      },
    );
    for (const row of rows) {
      merged.set(row.offlineFileId, row.realFileId);
    }
    return merged;
  } finally {
    db.close();
  }
}

function notifyListeners(): void {
  for (const fn of snapshotListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export async function refreshSnapshot(): Promise<OfflineQueueSnapshot> {
  const allItems = await listAllQueueItems().catch(() => [] as OfflineQueueItem[]);
  const items = allItems.filter(itemMatchesActiveOwner);
  pendingOfflineFileIds.clear();
  let mediaCount = 0;
  let mutationCount = 0;
  let failedCount = 0;
  let lastError: string | null = null;
  for (const item of items) {
    if (item.kind === 'media') {
      mediaCount += 1;
      pendingOfflineFileIds.add(item.offlineFileId);
    } else {
      mutationCount += 1;
    }
    if (item.status === 'failed') {
      failedCount += 1;
      if (item.lastError) lastError = item.lastError;
    }
  }
  cachedSnapshot = {
    pendingCount: items.length,
    mediaCount,
    mutationCount,
    failedCount,
    syncing: isFlushing,
    lastError,
  };
  notifyListeners();
  return cachedSnapshot;
}

export function getOfflineQueueSnapshot(): OfflineQueueSnapshot {
  return cachedSnapshot;
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  snapshotListeners.add(listener);
  return () => {
    snapshotListeners.delete(listener);
  };
}

export function useOfflineQueueStatus(): OfflineQueueSnapshot {
  return React.useSyncExternalStore(
    subscribeOfflineQueue,
    getOfflineQueueSnapshot,
    getOfflineQueueSnapshot,
  );
}

/** Recursively checks whether `value` references any queued offline file UUID that has not yet uploaded. */
export function referencesPendingOfflineFile(value: unknown): boolean {
  if (pendingOfflineFileIds.size === 0) return false;
  if (typeof value === 'string') {
    return pendingOfflineFileIds.has(value);
  }
  if (Array.isArray(value)) {
    return value.some((v) => referencesPendingOfflineFile(v));
  }
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some((v) =>
      referencesPendingOfflineFile(v),
    );
  }
  return false;
}

/** Recursively replaces queued offline file UUIDs with their uploaded server file_ids. */
export function substituteResolvedFileIds<T>(value: T, fileMap: ReadonlyMap<string, UuidV7>): T {
  if (fileMap.size === 0) return value;
  if (typeof value === 'string') {
    let out: string = value;
    if (fileMap.has(out)) {
      return (fileMap.get(out) ?? out) as unknown as T;
    }
    for (const [offlineId, realId] of fileMap.entries()) {
      if (out.includes(offlineId)) {
        out = out.split(offlineId).join(realId);
      }
    }
    return out as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => substituteResolvedFileIds(entry, fileMap)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      next[k] = substituteResolvedFileIds(v, fileMap);
    }
    return next as T;
  }
  return value;
}

export async function enqueueOfflineMediaUpload(params: {
  readonly id: string;
  readonly offlineFileId: UuidV7;
  readonly idempotencyKey: UuidV7;
  readonly ownerEmailCi?: string;
  readonly storeId: BigIntId | null;
  readonly screenId: string;
  readonly label: string;
  readonly file: File;
  readonly uploadInit: FileUploadInitRequest;
  readonly completeBody: FileUploadCompleteRequest;
}): Promise<OfflineMediaQueueItem> {
  const owner = normalizeOwnerEmail(params.ownerEmailCi ?? activeOwnerEmailCi);
  if (!activeOwnerEmailCi && owner !== 'anonymous') {
    activeOwnerEmailCi = owner;
  }
  nextSeq += 1;
  const item: OfflineMediaQueueItem = {
    id: params.id,
    seq: nextSeq,
    kind: 'media',
    ownerEmailCi: owner,
    createdAtUtc: new Date().toISOString(),
    storeId: params.storeId,
    screenId: params.screenId,
    label: params.label,
    offlineFileId: params.offlineFileId,
    idempotencyKey: params.idempotencyKey,
    fileBlob: new Blob([await params.file.arrayBuffer()], {
      type: params.file.type || 'application/octet-stream',
    }),
    fileName: params.file.name,
    fileType: params.file.type || 'application/octet-stream',
    uploadInit: params.uploadInit,
    completeBody: params.completeBody,
    status: 'pending',
    attempts: 0,
    lastError: null,
  };
  await putQueueItem(item);
  return item;
}

export async function enqueueOfflineMutation(params: {
  readonly id: string;
  readonly idempotencyKey: UuidV7;
  readonly ownerEmailCi?: string;
  readonly storeId: BigIntId | null;
  readonly screenId: string;
  readonly label: string;
  readonly method: 'POST' | 'PATCH';
  readonly path: string;
  readonly body: unknown;
}): Promise<OfflineMutationQueueItem> {
  const owner = normalizeOwnerEmail(params.ownerEmailCi ?? activeOwnerEmailCi);
  if (!activeOwnerEmailCi && owner !== 'anonymous') {
    activeOwnerEmailCi = owner;
  }
  nextSeq += 1;
  const item: OfflineMutationQueueItem = {
    id: params.id,
    seq: nextSeq,
    kind: 'mutation',
    ownerEmailCi: owner,
    createdAtUtc: new Date().toISOString(),
    storeId: params.storeId,
    screenId: params.screenId,
    label: params.label,
    method: params.method,
    path: params.path,
    body: params.body,
    idempotencyKey: params.idempotencyKey,
    status: 'pending',
    attempts: 0,
    lastError: null,
  };
  await putQueueItem(item);
  return item;
}

/** Clears the departing user's queued entries on sign-out so shared devices never leak across logins (R4). */
export async function clearOfflineQueueOnSignOut(): Promise<void> {
  const departing = activeOwnerEmailCi;
  activeOwnerEmailCi = null;
  if (departing) {
    const all = await listAllQueueItems().catch(() => [] as OfflineQueueItem[]);
    for (const item of all) {
      if (normalizeOwnerEmail(item.ownerEmailCi) === departing) {
        await deleteQueueItem(item.id);
      }
    }
  }
  await refreshSnapshot();
}

/** Discards failed items for the active signed-in user so permanently rejected items never block the queue forever (R5). */
export async function discardFailedOfflineItems(): Promise<number> {
  const all = await listAllQueueItems().catch(() => [] as OfflineQueueItem[]);
  let removed = 0;
  for (const item of all) {
    if (itemMatchesActiveOwner(item) && item.status === 'failed') {
      await deleteQueueItem(item.id);
      removed += 1;
    }
  }
  await refreshSnapshot();
  return removed;
}

export function registerOfflineFlushHandlers(handlers: OfflineFlushHandlers): void {
  registeredHandlers = handlers;
  if (!onlineListenerInstalled && typeof window !== 'undefined') {
    onlineListenerInstalled = true;
    window.addEventListener('online', () => {
      void flushOfflineQueue();
    });
    void refreshSnapshot().then((snap) => {
      if (snap.pendingCount > 0 && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        void flushOfflineQueue();
      }
    });
  }
}

/**
 * Flushes queued media uploads and field mutations in strict FIFO order for the active signed-in user (R4, R5).
 * Halts immediately on the first failed item so downstream dependent mutations never execute out of order;
 * pass `{ retryFailed: true }` (used by "Sync now") to retry previously failed items, or call
 * `discardFailedOfflineItems()` to remove them.
 */
export async function flushOfflineQueue(options: { readonly retryFailed?: boolean } = {}): Promise<{
  readonly synced: number;
  readonly remaining: number;
  readonly failed: number;
}> {
  if (isFlushing || !registeredHandlers || !activeOwnerEmailCi) {
    const snap = await refreshSnapshot();
    return { synced: 0, remaining: snap.pendingCount, failed: snap.failedCount };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const snap = await refreshSnapshot();
    return { synced: 0, remaining: snap.pendingCount, failed: snap.failedCount };
  }

  isFlushing = true;
  cachedSnapshot = { ...cachedSnapshot, syncing: true };
  notifyListeners();

  let synced = 0;
  try {
    const allItems = await listAllQueueItems();
    const items = allItems.filter(itemMatchesActiveOwner);
    const fileMap = await loadResolvedFileMappings();

    for (const item of items) {
      if (item.status === 'failed' && !options.retryFailed) {
        // Strict FIFO: halt before later items until the user retries or discards the failed head item.
        break;
      }

      item.status = 'syncing';
      item.attempts += 1;
      await putQueueItem(item);

      try {
        if (item.kind === 'media') {
          const realFileId = await registeredHandlers.uploadMedia(item);
          fileMap.set(item.offlineFileId, realFileId);
          await saveResolvedFileMapping(item.offlineFileId, realFileId);
          await deleteQueueItem(item.id);
          synced += 1;
        } else {
          if (referencesPendingOfflineFile(item.body) || referencesPendingOfflineFile(item.path)) {
            item.status = 'failed';
            item.lastError = 'Referenced camera photo has not finished uploading.';
            await putQueueItem(item);
            break;
          }
          const resolvedPath = substituteResolvedFileIds(item.path, fileMap);
          const resolvedBody = substituteResolvedFileIds(item.body, fileMap);
          await registeredHandlers.sendMutation(
            item.method,
            resolvedPath,
            resolvedBody,
            item.idempotencyKey,
          );
          await deleteQueueItem(item.id);
          synced += 1;
        }
      } catch (err) {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : -1;
        const msg = err instanceof Error ? err.message : 'Sync failed';
        if (status === 0) {
          item.status = 'pending';
          item.lastError = msg;
          await putQueueItem(item);
          break;
        }
        // Strict FIFO (R5): mark failed and halt so later mutations do not overtake this item.
        item.status = 'failed';
        item.lastError = msg;
        await putQueueItem(item);
        break;
      }
    }

    if (synced > 0) {
      registeredHandlers.onFlushed?.();
    }
  } finally {
    isFlushing = false;
  }

  const snap = await refreshSnapshot();
  return { synced, remaining: snap.pendingCount, failed: snap.failedCount };
}

/** Test-only helper to clear in-memory state between unit test cases. */
export async function clearOfflineQueueForTests(ownerEmailCi: string | null = 'syn.pm@ops.example.invalid'): Promise<void> {
  memoryQueue.clear();
  memoryResolvedFiles.clear();
  pendingOfflineFileIds.clear();
  activeOwnerEmailCi = ownerEmailCi ? ownerEmailCi.toLowerCase() : null;
  await refreshSnapshot();
}
