// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/storage/file-store.ts
// ObjectStore interface + AWS S3 (s3://example-ops-bucket/tvastar/) adapter +
// hardened O_NOFOLLOW atomic local filesystem adapter for dev/test.
// Source: specs/015-tvastra-lld/15-files-and-parse.md §3.1-§3.5 (DM-W416, DM-W153, E13, E19).

import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectTaggingCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { AppError } from '@tvastar/core';
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import fs, { constants as fsConstants } from 'node:fs';
import { promises as fsp } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

export interface PresignedPut {
  url: string;
  headers: Record<string, string>;
  expiresAtUtc: string; // UtcInstant (ISO-8601 UTC ending in Z)
}

export interface ObjectHead {
  sizeBytes: number;
  etag: string | null;
  lastModified: Date;
  tags?: Record<string, string>; // e.g. GuardDutyMalwareScanStatus
}

export interface CommittedKeyEntry {
  sha256: string;
  lastModified: Date;
  sizeBytes: number;
}

export interface ObjectStore {
  readonly backend: 's3' | 'local';
  presignStagingPut(params: {
    uploadId: string;
    sizeBytes: number;
    sha256Base64?: string;
    expiresInSeconds: number;
  }): Promise<PresignedPut>;
  headStaging(uploadId: string): Promise<ObjectHead | null>;
  getStagingBuffer(uploadId: string, maxBytes: number): Promise<Buffer>;
  getStagingRange(uploadId: string, start: number, endInclusive: number): Promise<Buffer>;
  getStagingStream(uploadId: string): Promise<NodeJS.ReadableStream>;
  headCommitted(sha256: string): Promise<ObjectHead | null>;
  putCommittedBuffer(sha256: string, bytes: Buffer): Promise<void>;
  copyStagingToCommitted(uploadId: string, sha256: string, expectedEtag?: string | null): Promise<void>;
  getCommittedStream(sha256: string): Promise<NodeJS.ReadableStream>;
  getCommittedBuffer(sha256: string, expectedSizeBytes: number): Promise<Buffer>;
  deleteStaging(uploadId: string): Promise<void>;
  deleteCommittedOrphan(sha256: string): Promise<void>;
  listCommittedKeys(continuationToken?: string): Promise<{
    keys: CommittedKeyEntry[];
    nextToken?: string;
  }>;
  /** Local dev/test presigned PUT target helper; undefined on S3 backend. */
  putStagingBuffer?(uploadId: string, bytes: Buffer): Promise<{ etag: string }>;
  /** Local dev/test presigned PUT token verifier; undefined on S3 backend. */
  verifyLocalPutToken?(uploadId: string, token: string, actualSizeBytes?: number): boolean;
}

// ---------------------------------------------------------------------------
// Strict key grammar validation (§3.2 — zero filenames, emails, or PII in keys)
// ---------------------------------------------------------------------------

const S3_PREFIX_RE = /^[a-z0-9_-]+\/$/;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const COMMITTED_KEY_RE = /^[a-z0-9_-]+\/[0-9a-f]{2}\/[0-9a-f]{64}$/;
const STAGING_KEY_RE =
  /^[a-z0-9_-]+\/staging\/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function validateStoragePrefix(prefix: string): string {
  if (!S3_PREFIX_RE.test(prefix)) {
    throw new AppError(
      'INTERNAL_ERROR',
      'Invalid storage prefix configuration.',
    );
  }
  return prefix;
}

export function buildCommittedKey(prefix: string, sha256: string): string {
  if (!SHA256_HEX_RE.test(sha256)) {
    throw new AppError('INTERNAL_ERROR', 'Invalid committed object key.');
  }
  const key = `${prefix}${sha256.slice(0, 2)}/${sha256}`;
  if (!COMMITTED_KEY_RE.test(key)) {
    throw new AppError('INTERNAL_ERROR', 'Invalid committed object key.');
  }
  return key;
}

export function buildStagingKey(prefix: string, uploadId: string): string {
  if (!UUID_V7_RE.test(uploadId)) {
    throw new AppError('INTERNAL_ERROR', 'Invalid staging object key.');
  }
  const key = `${prefix}staging/${uploadId}`;
  if (!STAGING_KEY_RE.test(key)) {
    throw new AppError('INTERNAL_ERROR', 'Invalid staging object key.');
  }
  return key;
}

function sha256Hex(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as {
    name?: string;
    Code?: string;
    code?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    e.code === 'ENOENT' ||
    e.name === 'NotFound' ||
    e.name === 'NoSuchKey' ||
    e.Code === 'NotFound' ||
    e.Code === 'NoSuchKey' ||
    e.$metadata?.httpStatusCode === 404
  );
}

async function readStreamBounded(
  stream: NodeJS.ReadableStream,
  maxBytes: number,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of stream) {
    const buf = Buffer.isBuffer(chunk) ? chunk : typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new AppError('PAYLOAD_TOO_LARGE', 'Uploaded object exceeds configured byte limit.', {
        details: {
          file_cap: {
            max_bytes: maxBytes,
            actual_bytes: total,
            file_kind: 'staging_object',
          },
        },
      });
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks, total);
}

// ---------------------------------------------------------------------------
// S3 Adapter (s3://example-ops-bucket/tvastar/ in ap-south-1 using pod IRSA)
// ---------------------------------------------------------------------------

export interface S3ObjectStoreConfig {
  bucket?: string;
  prefix?: string;
  region?: string;
  guardDutyEnabled?: boolean;
  client?: S3Client;
}

export class S3ObjectStore implements ObjectStore {
  readonly backend = 's3' as const;
  private readonly bucket: string;
  private readonly prefix: string;
  private readonly guardDutyEnabled: boolean;
  private readonly client: S3Client;

  constructor(config: S3ObjectStoreConfig = {}) {
    this.bucket = (config.bucket ?? 'example-ops-bucket').trim();
    if (!this.bucket) {
      throw new AppError('INTERNAL_ERROR', 'S3 bucket name must be configured.');
    }
    this.prefix = validateStoragePrefix(config.prefix ?? 'tvastar/');
    this.guardDutyEnabled = config.guardDutyEnabled === true;
    this.client =
      config.client ??
      new S3Client({
        region: config.region ?? 'ap-south-1',
      });
  }

  async presignStagingPut(params: {
    uploadId: string;
    sizeBytes: number;
    sha256Base64?: string;
    expiresInSeconds: number;
  }): Promise<PresignedPut> {
    const key = buildStagingKey(this.prefix, params.uploadId);
    const expiresIn = Math.max(60, Math.min(3600, Math.trunc(params.expiresInSeconds)));
    const cmd = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentLength: params.sizeBytes,
      ...(params.sha256Base64 ? { ChecksumSHA256: params.sha256Base64 } : {}),
    });

    try {
      const url = await getSignedUrl(this.client, cmd, { expiresIn });
      const headers: Record<string, string> = {
        'content-length': String(params.sizeBytes),
      };
      if (params.sha256Base64) {
        headers['x-amz-checksum-sha256'] = params.sha256Base64;
      }
      const expiresAtUtc = new Date(Date.now() + expiresIn * 1000).toISOString();
      return { url, headers, expiresAtUtc };
    } catch (err) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to sign upload URL.', { cause: err });
    }
  }

  async headStaging(uploadId: string): Promise<ObjectHead | null> {
    const key = buildStagingKey(this.prefix, uploadId);
    try {
      const head = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      let tags: Record<string, string> | undefined;
      if (this.guardDutyEnabled) {
        try {
          const tagRes = await this.client.send(
            new GetObjectTaggingCommand({ Bucket: this.bucket, Key: key }),
          );
          tags = {};
          for (const t of tagRes.TagSet ?? []) {
            if (t.Key && t.Value !== undefined) {
              tags[t.Key] = t.Value;
            }
          }
        } catch (tagErr) {
          throw new AppError(
            'STORAGE_UNAVAILABLE',
            'Unable to inspect GuardDuty malware scan tags on staging object.',
            { cause: tagErr },
          );
        }
      }
      return {
        sizeBytes: Number(head.ContentLength ?? 0),
        etag: head.ETag?.replace(/^"|"$/g, '') ?? null,
        lastModified: head.LastModified ?? new Date(),
        ...(tags !== undefined ? { tags } : {}),
      };
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to inspect staging object.', { cause: err });
    }
  }

  async getStagingBuffer(uploadId: string, maxBytes: number): Promise<Buffer> {
    const stream = await this.getStagingStream(uploadId);
    return readStreamBounded(stream, maxBytes);
  }

  async getStagingRange(uploadId: string, start: number, endInclusive: number): Promise<Buffer> {
    const key = buildStagingKey(this.prefix, uploadId);
    if (!Number.isInteger(start) || !Number.isInteger(endInclusive) || start < 0 || endInclusive < start) {
      throw new AppError('INTERNAL_ERROR', 'Invalid byte range requested.');
    }
    try {
      const res = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Range: `bytes=${start}-${endInclusive}`,
        }),
      );
      if (!res.Body) {
        throw new AppError('STORAGE_UNAVAILABLE', 'Empty staging range response.');
      }
      const bytes = await res.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to read staging object range.', { cause: err });
    }
  }

  async getStagingStream(uploadId: string): Promise<NodeJS.ReadableStream> {
    const key = buildStagingKey(this.prefix, uploadId);
    try {
      const res = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      if (!res.Body) {
        throw new AppError('STORAGE_UNAVAILABLE', 'Empty staging object body.');
      }
      return res.Body as unknown as NodeJS.ReadableStream;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) {
        throw new AppError('NOT_FOUND', 'Staging upload object not found.');
      }
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to stream staging object.', { cause: err });
    }
  }

  async headCommitted(sha256: string): Promise<ObjectHead | null> {
    const key = buildCommittedKey(this.prefix, sha256);
    try {
      const head = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return {
        sizeBytes: Number(head.ContentLength ?? 0),
        etag: head.ETag?.replace(/^"|"$/g, '') ?? null,
        lastModified: head.LastModified ?? new Date(),
      };
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to inspect committed object.', { cause: err });
    }
  }

  async putCommittedBuffer(sha256: string, bytes: Buffer): Promise<void> {
    const key = buildCommittedKey(this.prefix, sha256);
    const actualSha = sha256Hex(bytes);
    if (actualSha !== sha256) {
      throw new AppError('INTERNAL_ERROR', 'Committed blob SHA-256 mismatch before write.');
    }
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: bytes,
          ContentLength: bytes.length,
          ChecksumSHA256: createHash('sha256').update(bytes).digest('base64'),
        }),
      );
    } catch (err) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to write committed object.', { cause: err });
    }
  }

  async copyStagingToCommitted(
    uploadId: string,
    sha256: string,
    expectedEtag?: string | null,
  ): Promise<void> {
    const srcKey = buildStagingKey(this.prefix, uploadId);
    const dstKey = buildCommittedKey(this.prefix, sha256);
    try {
      await this.client.send(
        new CopyObjectCommand({
          Bucket: this.bucket,
          Key: dstKey,
          CopySource: `${this.bucket}/${srcKey}`,
          ...(expectedEtag ? { CopySourceIfMatch: expectedEtag } : {}),
        }),
      );
    } catch (err) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to promote staging object.', { cause: err });
    }
  }

  async getCommittedStream(sha256: string): Promise<NodeJS.ReadableStream> {
    const key = buildCommittedKey(this.prefix, sha256);
    try {
      const res = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      if (!res.Body) {
        throw new AppError('STORAGE_UNAVAILABLE', 'Empty committed object body.');
      }
      return res.Body as unknown as NodeJS.ReadableStream;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) {
        throw new AppError('NOT_FOUND', 'Stored file object not found.');
      }
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to read stored file.', { cause: err });
    }
  }

  async getCommittedBuffer(sha256: string, expectedSizeBytes: number): Promise<Buffer> {
    const stream = await this.getCommittedStream(sha256);
    const buf = await readStreamBounded(stream, Math.max(expectedSizeBytes, 1));
    if (buf.length !== expectedSizeBytes) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Stored file size mismatch.');
    }
    if (sha256Hex(buf) !== sha256) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Stored file integrity verification failed.');
    }
    return buf;
  }

  async deleteStaging(uploadId: string): Promise<void> {
    const key = buildStagingKey(this.prefix, uploadId);
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (err) {
      if (isNotFoundError(err)) return;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to remove staging object.', { cause: err });
    }
  }

  async deleteCommittedOrphan(sha256: string): Promise<void> {
    const key = buildCommittedKey(this.prefix, sha256);
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (err) {
      if (isNotFoundError(err)) return;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to remove orphan object.', { cause: err });
    }
  }

  async listCommittedKeys(continuationToken?: string): Promise<{
    keys: CommittedKeyEntry[];
    nextToken?: string;
  }> {
    const committedPattern = new RegExp(`^${this.prefix.replace('/', '\\/')}([0-9a-f]{2})\\/([0-9a-f]{64})$`);
    try {
      const res = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: this.prefix,
          ContinuationToken: continuationToken,
          MaxKeys: 1000,
        }),
      );
      const keys: CommittedKeyEntry[] = [];
      for (const item of res.Contents ?? []) {
        if (!item.Key) continue;
        const m = committedPattern.exec(item.Key);
        if (!m || m[1] !== m[2]?.slice(0, 2)) continue;
        keys.push({
          sha256: m[2]!,
          lastModified: item.LastModified ?? new Date(0),
          sizeBytes: Number(item.Size ?? 0),
        });
      }
      return {
        keys,
        ...(res.IsTruncated && res.NextContinuationToken ? { nextToken: res.NextContinuationToken } : {}),
      };
    } catch (err) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to list committed objects.', { cause: err });
    }
  }
}

// ---------------------------------------------------------------------------
// Hardened O_NOFOLLOW Atomic Local Filesystem Adapter (dev / test ONLY, §3.3)
// ---------------------------------------------------------------------------

export interface LocalObjectStoreConfig {
  rootDir: string;
  prefix?: string;
  localPutBaseUrl?: string;
  localPutSecret?: string;
  nodeEnv?: string;
  appEnv?: string;
}

async function fsyncDirectory(dirPath: string): Promise<void> {
  let fh: fsp.FileHandle | undefined;
  try {
    fh = await fsp.open(dirPath, fsConstants.O_RDONLY);
    await fh.sync();
  } catch {
    // Some container/tmpfs mounts return EINVAL on directory fsync; ignore only fsync on dir.
  } finally {
    await fh?.close().catch(() => undefined);
  }
}

async function readFileNoFollow(filePath: string, maxBytes?: number): Promise<{ bytes: Buffer; stat: fs.Stats }> {
  const fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
  try {
    const stat = await fh.stat();
    if (!stat.isFile()) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Storage target is not a regular file.');
    }
    if (maxBytes !== undefined && stat.size > maxBytes) {
      throw new AppError('PAYLOAD_TOO_LARGE', 'Uploaded object exceeds configured byte limit.', {
        details: {
          file_cap: {
            max_bytes: maxBytes,
            actual_bytes: stat.size,
            file_kind: 'staging_object',
          },
        },
      });
    }
    const buf = Buffer.allocUnsafe(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const { bytesRead } = await fh.read(buf, offset, stat.size - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset !== stat.size) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Short read on stored file.');
    }
    return { bytes: buf, stat };
  } finally {
    await fh.close();
  }
}

export class LocalObjectStore implements ObjectStore {
  readonly backend = 'local' as const;
  private readonly rootRealPath: string;
  private readonly prefix: string;
  private readonly localPutBaseUrl: string;
  private readonly localPutSecret: string;

  constructor(config: LocalObjectStoreConfig) {
    const nodeEnv = (config.nodeEnv ?? process.env.NODE_ENV ?? 'development').toLowerCase();
    const appEnv = (config.appEnv ?? process.env.TVASTAR_ENV ?? process.env.APP_ENV ?? 'dev').toLowerCase();
    if (nodeEnv === 'production' || appEnv === 'pilot' || appEnv === 'production') {
      throw new Error(
        `LocalObjectStore is forbidden in NODE_ENV=${nodeEnv} APP_ENV=${appEnv} (15-files §3.3). Use S3.`,
      );
    }

    if (!path.isAbsolute(config.rootDir)) {
      throw new Error('LOCAL_STORAGE_ROOT must be an absolute path (15-files §3.3).');
    }

    this.prefix = validateStoragePrefix(config.prefix ?? 'tvastar/');
    fs.mkdirSync(config.rootDir, { recursive: true, mode: 0o700 });
    fs.chmodSync(config.rootDir, 0o700);
    const resolvedRoot = fs.realpathSync(config.rootDir);

    const webDistCandidate = path.resolve(process.cwd(), 'web', 'dist');
    const normalizedRoot = resolvedRoot.replace(/\\/g, '/');
    const normalizedWebDist = webDistCandidate.replace(/\\/g, '/');
    if (
      normalizedRoot === normalizedWebDist ||
      normalizedRoot.startsWith(`${normalizedWebDist}/`) ||
      normalizedRoot.includes('/web/dist/') ||
      normalizedRoot.endsWith('/web/dist')
    ) {
      throw new Error('LOCAL_STORAGE_ROOT must live outside web/dist (15-files §3.3).');
    }

    this.rootRealPath = resolvedRoot;
    this.localPutBaseUrl = (config.localPutBaseUrl ?? '').replace(/\/+$/, '');
    this.localPutSecret = config.localPutSecret ?? 'tvastar-local-dev-put-secret';
  }

  private resolveSafePath(relativeKey: string): string {
    const full = path.resolve(this.rootRealPath, relativeKey);
    const prefix = this.rootRealPath.endsWith(path.sep) ? this.rootRealPath : `${this.rootRealPath}${path.sep}`;
    if (!full.startsWith(prefix)) {
      throw new AppError('INTERNAL_ERROR', 'Resolved storage path escapes storage root.');
    }
    return full;
  }

  private signLocalToken(uploadId: string, sizeBytes: number, expMs: number): string {
    const payload = `${uploadId}:${sizeBytes}:${expMs}`;
    const sig = createHmac('sha256', this.localPutSecret).update(payload).digest('hex');
    return `${expMs}.${sizeBytes}.${sig}`;
  }

  verifyLocalPutToken(uploadId: string, token: string, actualSizeBytes?: number): boolean {
    if (!UUID_V7_RE.test(uploadId)) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const expMs = Number(parts[0]);
    const declaredSize = Number(parts[1]);
    const sig = parts[2] ?? '';
    if (!Number.isSafeInteger(expMs) || !Number.isSafeInteger(declaredSize) || declaredSize <= 0) {
      return false;
    }
    if (Date.now() > expMs) return false;
    if (actualSizeBytes !== undefined && actualSizeBytes !== declaredSize) return false;

    const expected = this.signLocalToken(uploadId, declaredSize, expMs);
    const expectedSig = expected.split('.')[2] ?? '';
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async presignStagingPut(params: {
    uploadId: string;
    sizeBytes: number;
    sha256Base64?: string;
    expiresInSeconds: number;
  }): Promise<PresignedPut> {
    buildStagingKey(this.prefix, params.uploadId);
    const expiresIn = Math.max(60, Math.min(3600, Math.trunc(params.expiresInSeconds)));
    const expMs = Date.now() + expiresIn * 1000;
    const token = this.signLocalToken(params.uploadId, params.sizeBytes, expMs);
    const pathPart = `/api/v1/files/uploads/${params.uploadId}/local-put?token=${encodeURIComponent(token)}`;
    const url = this.localPutBaseUrl ? `${this.localPutBaseUrl}${pathPart}` : pathPart;
    const headers: Record<string, string> = {
      'content-length': String(params.sizeBytes),
      'x-local-upload-token': token,
    };
    if (params.sha256Base64) {
      headers['x-amz-checksum-sha256'] = params.sha256Base64;
    }
    return {
      url,
      headers,
      expiresAtUtc: new Date(expMs).toISOString(),
    };
  }

  async putStagingBuffer(uploadId: string, bytes: Buffer): Promise<{ etag: string }> {
    const key = buildStagingKey(this.prefix, uploadId);
    const destPath = this.resolveSafePath(key);
    const parentDir = path.dirname(destPath);
    await fsp.mkdir(parentDir, { recursive: true, mode: 0o700 });

    const tmpPath = `${destPath}.${randomUUID()}.tmp`;
    const fh = await fsp.open(
      tmpPath,
      fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY | fsConstants.O_NOFOLLOW,
      0o600,
    );
    try {
      await fh.writeFile(bytes);
      await fh.sync();
    } catch (err) {
      await fh.close().catch(() => undefined);
      await fsp.unlink(tmpPath).catch(() => undefined);
      throw err;
    }
    await fh.close();
    await fsp.rename(tmpPath, destPath);
    await fsyncDirectory(parentDir);
    return { etag: sha256Hex(bytes) };
  }

  async headStaging(uploadId: string): Promise<ObjectHead | null> {
    const key = buildStagingKey(this.prefix, uploadId);
    const filePath = this.resolveSafePath(key);
    try {
      const fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      try {
        const stat = await fh.stat();
        if (!stat.isFile()) return null;
        return {
          sizeBytes: stat.size,
          etag: null,
          lastModified: stat.mtime,
        };
      } finally {
        await fh.close();
      }
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to inspect local staging file.', { cause: err });
    }
  }

  async getStagingBuffer(uploadId: string, maxBytes: number): Promise<Buffer> {
    const key = buildStagingKey(this.prefix, uploadId);
    const filePath = this.resolveSafePath(key);
    try {
      const { bytes } = await readFileNoFollow(filePath, maxBytes);
      return bytes;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) throw new AppError('NOT_FOUND', 'Staging upload object not found.');
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to read local staging file.', { cause: err });
    }
  }

  async getStagingRange(uploadId: string, start: number, endInclusive: number): Promise<Buffer> {
    const key = buildStagingKey(this.prefix, uploadId);
    const filePath = this.resolveSafePath(key);
    if (!Number.isInteger(start) || !Number.isInteger(endInclusive) || start < 0 || endInclusive < start) {
      throw new AppError('INTERNAL_ERROR', 'Invalid byte range requested.');
    }
    let fh: fsp.FileHandle | undefined;
    try {
      fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      const stat = await fh.stat();
      if (!stat.isFile()) throw new AppError('STORAGE_UNAVAILABLE', 'Staging object is not a regular file.');
      if (start >= stat.size) return Buffer.alloc(0);
      const clampedEnd = Math.min(endInclusive, stat.size - 1);
      const len = clampedEnd - start + 1;
      const buf = Buffer.allocUnsafe(len);
      let readTotal = 0;
      while (readTotal < len) {
        const { bytesRead } = await fh.read(buf, readTotal, len - readTotal, start + readTotal);
        if (bytesRead === 0) break;
        readTotal += bytesRead;
      }
      return buf.subarray(0, readTotal);
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) throw new AppError('NOT_FOUND', 'Staging upload object not found.');
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to read local staging range.', { cause: err });
    } finally {
      await fh?.close().catch(() => undefined);
    }
  }

  async getStagingStream(uploadId: string): Promise<NodeJS.ReadableStream> {
    const key = buildStagingKey(this.prefix, uploadId);
    const filePath = this.resolveSafePath(key);
    try {
      const fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      const stat = await fh.stat();
      if (!stat.isFile()) {
        await fh.close();
        throw new AppError('STORAGE_UNAVAILABLE', 'Staging object is not a regular file.');
      }
      return fh.createReadStream({ autoClose: true });
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) throw new AppError('NOT_FOUND', 'Staging upload object not found.');
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to open local staging stream.', { cause: err });
    }
  }

  async headCommitted(sha256: string): Promise<ObjectHead | null> {
    const key = buildCommittedKey(this.prefix, sha256);
    const filePath = this.resolveSafePath(key);
    try {
      const fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      try {
        const stat = await fh.stat();
        if (!stat.isFile()) return null;
        return {
          sizeBytes: stat.size,
          etag: sha256,
          lastModified: stat.mtime,
        };
      } finally {
        await fh.close();
      }
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to inspect local committed file.', { cause: err });
    }
  }

  async putCommittedBuffer(sha256: string, bytes: Buffer): Promise<void> {
    const key = buildCommittedKey(this.prefix, sha256);
    if (sha256Hex(bytes) !== sha256) {
      throw new AppError('INTERNAL_ERROR', 'Committed blob SHA-256 mismatch before write.');
    }
    const destPath = this.resolveSafePath(key);
    const parentDir = path.dirname(destPath);
    await fsp.mkdir(parentDir, { recursive: true, mode: 0o700 });

    const tmpPath = `${destPath}.${randomUUID()}.tmp`;
    const fh = await fsp.open(
      tmpPath,
      fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY | fsConstants.O_NOFOLLOW,
      0o600,
    );
    try {
      await fh.writeFile(bytes);
      await fh.sync();
    } catch (err) {
      await fh.close().catch(() => undefined);
      await fsp.unlink(tmpPath).catch(() => undefined);
      throw err;
    }
    await fh.close();

    try {
      await fsp.link(tmpPath, destPath);
      await fsyncDirectory(parentDir);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') {
        // Content-addressed write-once: verify existing committed bytes match sha256 (§3.3)
        const { bytes: existing } = await readFileNoFollow(destPath);
        if (sha256Hex(existing) !== sha256) {
          throw new AppError('STORAGE_UNAVAILABLE', 'Existing committed object failed SHA-256 verification.');
        }
      } else {
        throw new AppError('STORAGE_UNAVAILABLE', 'Unable to commit local object.', { cause: err });
      }
    } finally {
      await fsp.unlink(tmpPath).catch(() => undefined);
    }
  }

  async copyStagingToCommitted(uploadId: string, sha256: string): Promise<void> {
    const srcKey = buildStagingKey(this.prefix, uploadId);
    const dstKey = buildCommittedKey(this.prefix, sha256);
    const srcPath = this.resolveSafePath(srcKey);
    const dstPath = this.resolveSafePath(dstKey);
    const parentDir = path.dirname(dstPath);
    await fsp.mkdir(parentDir, { recursive: true, mode: 0o700 });

    const tmpPath = `${dstPath}.${randomUUID()}.tmp`;
    const hash = createHash('sha256');
    const srcFh = await fsp.open(srcPath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
    const dstFh = await fsp.open(
      tmpPath,
      fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY | fsConstants.O_NOFOLLOW,
      0o600,
    );
    try {
      const chunk = Buffer.allocUnsafe(64 * 1024);
      let pos = 0;
      while (true) {
        const { bytesRead } = await srcFh.read(chunk, 0, chunk.length, pos);
        if (bytesRead === 0) break;
        const slice = chunk.subarray(0, bytesRead);
        hash.update(slice);
        await dstFh.write(slice, 0, bytesRead, pos);
        pos += bytesRead;
      }
      await dstFh.sync();
    } catch (err) {
      await srcFh.close().catch(() => undefined);
      await dstFh.close().catch(() => undefined);
      await fsp.unlink(tmpPath).catch(() => undefined);
      throw err;
    }
    await srcFh.close();
    await dstFh.close();

    if (hash.digest('hex') !== sha256) {
      await fsp.unlink(tmpPath).catch(() => undefined);
      throw new AppError('INTERNAL_ERROR', 'Promoted staging file SHA-256 mismatch.');
    }

    try {
      await fsp.link(tmpPath, dstPath);
      await fsyncDirectory(parentDir);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') {
        const { bytes: existing } = await readFileNoFollow(dstPath);
        if (sha256Hex(existing) !== sha256) {
          throw new AppError('STORAGE_UNAVAILABLE', 'Existing committed object failed SHA-256 verification.');
        }
      } else {
        throw new AppError('STORAGE_UNAVAILABLE', 'Unable to promote local staging file.', { cause: err });
      }
    } finally {
      await fsp.unlink(tmpPath).catch(() => undefined);
    }
  }

  async getCommittedStream(sha256: string): Promise<NodeJS.ReadableStream> {
    const key = buildCommittedKey(this.prefix, sha256);
    const filePath = this.resolveSafePath(key);
    try {
      const fh = await fsp.open(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      const stat = await fh.stat();
      if (!stat.isFile()) {
        await fh.close();
        throw new AppError('STORAGE_UNAVAILABLE', 'Stored file is not a regular file.');
      }
      return fh.createReadStream({ autoClose: true });
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) throw new AppError('NOT_FOUND', 'Stored file object not found.');
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to stream stored file.', { cause: err });
    }
  }

  async getCommittedBuffer(sha256: string, expectedSizeBytes: number): Promise<Buffer> {
    const key = buildCommittedKey(this.prefix, sha256);
    const filePath = this.resolveSafePath(key);
    try {
      const { bytes, stat } = await readFileNoFollow(filePath);
      if (stat.size !== expectedSizeBytes) {
        throw new AppError('STORAGE_UNAVAILABLE', 'Stored file size mismatch.');
      }
      if (sha256Hex(bytes) !== sha256) {
        throw new AppError('STORAGE_UNAVAILABLE', 'Stored file SHA-256 verification failed.');
      }
      return bytes;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (isNotFoundError(err)) throw new AppError('NOT_FOUND', 'Stored file object not found.');
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to read stored file.', { cause: err });
    }
  }

  async deleteStaging(uploadId: string): Promise<void> {
    const key = buildStagingKey(this.prefix, uploadId);
    const filePath = this.resolveSafePath(key);
    try {
      await fsp.unlink(filePath);
    } catch (err) {
      if (isNotFoundError(err)) return;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to delete local staging file.', { cause: err });
    }
  }

  async deleteCommittedOrphan(sha256: string): Promise<void> {
    const key = buildCommittedKey(this.prefix, sha256);
    const filePath = this.resolveSafePath(key);
    try {
      await fsp.unlink(filePath);
    } catch (err) {
      if (isNotFoundError(err)) return;
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to delete local orphan file.', { cause: err });
    }
  }

  async listCommittedKeys(): Promise<{ keys: CommittedKeyEntry[]; nextToken?: string }> {
    const prefixDir = this.resolveSafePath(this.prefix);
    const keys: CommittedKeyEntry[] = [];
    let shardEntries: fs.Dirent[];
    try {
      shardEntries = await fsp.readdir(prefixDir, { withFileTypes: true });
    } catch (err) {
      if (isNotFoundError(err)) return { keys: [] };
      throw new AppError('STORAGE_UNAVAILABLE', 'Unable to list local storage directory.', { cause: err });
    }

    for (const shard of shardEntries) {
      if (!shard.isDirectory() || !/^[0-9a-f]{2}$/.test(shard.name)) continue;
      const shardDir = path.join(prefixDir, shard.name);
      const files = await fsp.readdir(shardDir, { withFileTypes: true });
      for (const file of files) {
        if (!file.isFile() || !SHA256_HEX_RE.test(file.name)) continue;
        if (file.name.slice(0, 2) !== shard.name) continue;
        const stat = await fsp.lstat(path.join(shardDir, file.name));
        if (!stat.isFile()) continue;
        keys.push({
          sha256: file.name,
          lastModified: stat.mtime,
          sizeBytes: stat.size,
        });
      }
    }
    return { keys };
  }
}

export function createObjectStoreFromEnv(
  env: Readonly<Record<string, string | undefined>> = process.env,
): ObjectStore {
  const backend = (env.STORAGE_BACKEND ?? 's3').trim().toLowerCase();
  const prefix = env.S3_PREFIX ?? 'tvastar/';
  if (backend === 'local') {
    const rootDir =
      env.LOCAL_STORAGE_ROOT ??
      (env.LOCAL_STORAGE_DIR ? path.resolve(env.LOCAL_STORAGE_DIR) : undefined);
    if (!rootDir) {
      throw new Error('LOCAL_STORAGE_ROOT is required when STORAGE_BACKEND=local.');
    }
    return new LocalObjectStore({
      rootDir,
      prefix,
      localPutBaseUrl: env.LOCAL_UPLOAD_BASE_URL ?? '',
      localPutSecret: env.LOCAL_UPLOAD_SIGNING_SECRET,
      nodeEnv: env.NODE_ENV,
      appEnv: env.TVASTAR_ENV ?? env.APP_ENV,
    });
  }
  return new S3ObjectStore({
    bucket: env.S3_BUCKET ?? 'example-ops-bucket',
    prefix,
    region: env.AWS_REGION ?? 'ap-south-1',
    guardDutyEnabled: env.GUARDDUTY_S3_SCAN_ENABLED === 'true',
  });
}

export function bufferToReadableStream(bytes: Buffer): NodeJS.ReadableStream {
  return Readable.from(bytes);
}
