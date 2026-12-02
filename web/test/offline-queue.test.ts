import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clearOfflineQueueForTests,
  clearOfflineQueueOnSignOut,
  discardFailedOfflineItems,
  enqueueOfflineMediaUpload,
  enqueueOfflineMutation,
  flushOfflineQueue,
  getOfflineQueueSnapshot,
  referencesPendingOfflineFile,
  registerOfflineFlushHandlers,
  setOfflineQueueOwnerEmail,
  substituteResolvedFileIds,
} from '../src/lib/offline-queue.ts';

describe('offline-queue: two-lane media + mutation strict FIFO, user isolation & discard (DM-W463, R4, R5)', () => {
  it('queues stamped media + field mutation offline and substitutes server file_id on replay', async () => {
    await clearOfflineQueueForTests('syn.pm@ops.example.invalid');
    const callOrder: string[] = [];
    let replayedBody: Record<string, unknown> | null = null;
    let replayedKey = '';

    registerOfflineFlushHandlers({
      uploadMedia: async (item) => {
        callOrder.push(`media:${item.offlineFileId}:${item.fileName}`);
        return '019376c0-0000-7000-8000-000000000999';
      },
      sendMutation: async (method, path, body, idempotencyKey) => {
        callOrder.push(`mutation:${method}:${path}`);
        replayedBody = body as Record<string, unknown>;
        replayedKey = idempotencyKey;
        return { ok: true };
      },
    });

    const offlinePhotoUuid = '019376c0-0000-7000-8000-000000000111';
    const photoFile = new File(['stamped-jpeg-bytes'], 'basement-daily-stamped.jpg', {
      type: 'image/jpeg',
    });

    await enqueueOfflineMediaUpload({
      id: 'q-media-1',
      offlineFileId: offlinePhotoUuid,
      idempotencyKey: '019376c0-0000-7000-8000-000000000112',
      storeId: '2',
      screenId: 's_ch4_today',
      label: 'Daily site photo',
      file: photoFile,
      uploadInit: {
        store_id: '2',
        artifact_kind_code: 9347,
        declared_mime: 'image/jpeg',
        declared_size_bytes: photoFile.size,
        original_filename: photoFile.name,
        capture_source_code: 9871,
        captured_at_utc: '2026-11-29T10:00:00.000Z',
        gps_lat_e6: 12_978_400,
        gps_lng_e6: 77_640_800,
        gps_accuracy_m: 14,
      },
      completeBody: {},
    });

    assert.equal(referencesPendingOfflineFile({ photo_file_ids: [offlinePhotoUuid] }), true);

    await enqueueOfflineMutation({
      id: 'q-mut-1',
      idempotencyKey: '019376c0-0000-7000-8000-000000000222',
      storeId: '2',
      screenId: 's_ch4_today',
      label: 'Submit daily site update',
      method: 'POST',
      path: '/stores/2/ch4/daily-updates',
      body: {
        report_date_ist: '2026-11-29',
        photo_file_ids: [offlinePhotoUuid],
        completed_item_ids: ['11', '12'],
      },
    });

    const beforeFlush = getOfflineQueueSnapshot();
    assert.equal(beforeFlush.pendingCount, 2);
    assert.equal(beforeFlush.mediaCount, 1);
    assert.equal(beforeFlush.mutationCount, 1);

    const res = await flushOfflineQueue();
    assert.equal(res.synced, 2);
    assert.equal(res.remaining, 0);
    assert.equal(res.failed, 0);

    assert.deepEqual(callOrder, [
      `media:${offlinePhotoUuid}:basement-daily-stamped.jpg`,
      'mutation:POST:/stores/2/ch4/daily-updates',
    ]);
    assert.deepEqual(replayedBody, {
      report_date_ist: '2026-11-29',
      photo_file_ids: ['019376c0-0000-7000-8000-000000000999'],
      completed_item_ids: ['11', '12'],
    });
    assert.equal(replayedKey, '019376c0-0000-7000-8000-000000000222');
  });

  it('isolates queued items per signed-in user and purges on sign-out (R4)', async () => {
    await clearOfflineQueueForTests('user.a@ops.example.invalid');
    const replayed: string[] = [];

    registerOfflineFlushHandlers({
      uploadMedia: async () => '019376c0-0000-7000-8000-000000000aaa',
      sendMutation: async (_m, path) => {
        replayed.push(path);
        return { ok: true };
      },
    });

    await enqueueOfflineMutation({
      id: 'user-a-item',
      idempotencyKey: '019376c0-0000-7000-8000-000000000301',
      storeId: '2',
      screenId: 's_ch5_snag',
      label: 'User A snag',
      method: 'POST',
      path: '/stores/2/snags/from-a',
      body: { caption: 'Loose tile' },
    });
    assert.equal(getOfflineQueueSnapshot().pendingCount, 1);

    // Switch active session to User B without signing out first — User B must see 0 and never replay User A's item
    setOfflineQueueOwnerEmail('user.b@ops.example.invalid');
    const snapB = await flushOfflineQueue();
    assert.equal(snapB.synced, 0);
    assert.equal(snapB.remaining, 0);
    assert.deepEqual(replayed, []);

    // Switch back to User A and sign out — User A's queued entries are purged
    setOfflineQueueOwnerEmail('user.a@ops.example.invalid');
    await clearOfflineQueueOnSignOut();
    setOfflineQueueOwnerEmail('user.a@ops.example.invalid');
    assert.equal(getOfflineQueueSnapshot().pendingCount, 0);
  });

  it('halts strict FIFO on 4xx/5xx failure and unblocks after discardFailedOfflineItems (R5)', async () => {
    await clearOfflineQueueForTests('syn.pm@ops.example.invalid');
    const executed: string[] = [];

    registerOfflineFlushHandlers({
      uploadMedia: async () => '019376c0-0000-7000-8000-000000000bbb',
      sendMutation: async (_m, path) => {
        if (path.includes('bad-first')) {
          throw Object.assign(new Error('Skew exceeded 7 days'), { status: 422 });
        }
        executed.push(path);
        return { ok: true };
      },
    });

    await enqueueOfflineMutation({
      id: 'fifo-1',
      idempotencyKey: '019376c0-0000-7000-8000-000000000401',
      storeId: '2',
      screenId: 's_ch4_today',
      label: 'Stale first mutation',
      method: 'POST',
      path: '/stores/2/bad-first',
      body: {},
    });
    await enqueueOfflineMutation({
      id: 'fifo-2',
      idempotencyKey: '019376c0-0000-7000-8000-000000000402',
      storeId: '2',
      screenId: 's_ch4_today',
      label: 'Dependent second mutation',
      method: 'POST',
      path: '/stores/2/good-second',
      body: {},
    });

    const firstAttempt = await flushOfflineQueue();
    assert.equal(firstAttempt.synced, 0);
    assert.equal(firstAttempt.failed, 1);
    assert.equal(firstAttempt.remaining, 2);
    // Strict FIFO: dependent second mutation did NOT overtake the failed first item
    assert.deepEqual(executed, []);

    // Auto-flush without retryFailed keeps halting without hammering the 422 endpoint
    const autoAttempt = await flushOfflineQueue();
    assert.equal(autoAttempt.synced, 0);
    assert.deepEqual(executed, []);

    // Discarding the failed item unblocks the queue so the second item flushes cleanly
    const discarded = await discardFailedOfflineItems();
    assert.equal(discarded, 1);
    const afterDiscard = await flushOfflineQueue();
    assert.equal(afterDiscard.synced, 1);
    assert.equal(afterDiscard.remaining, 0);
    assert.deepEqual(executed, ['/stores/2/good-second']);
  });

  it('substitutes nested arrays and path strings accurately', () => {
    const map = new Map<string, string>([
      ['019376c0-0000-7000-8000-000000000001', '019376c0-0000-7000-8000-0000000000aa'],
      ['019376c0-0000-7000-8000-000000000002', '019376c0-0000-7000-8000-0000000000bb'],
    ]);
    const out = substituteResolvedFileIds(
      {
        before_file_id: '019376c0-0000-7000-8000-000000000001',
        angles: [{ file_id: '019376c0-0000-7000-8000-000000000002' }],
      },
      map,
    );
    assert.deepEqual(out, {
      before_file_id: '019376c0-0000-7000-8000-0000000000aa',
      angles: [{ file_id: '019376c0-0000-7000-8000-0000000000bb' }],
    });
  });
});
