// rigor: small (leaf worker under repo-root .rigor.md)
// worker/test/worker.test.ts
// Live PostgreSQL 18.7 integration tests for @tvastar/worker:
// - Config guards (TVASTAR_ENABLE_DEV_AUTH exit 78, WORKER_ENABLED_RELEASES default R1, S3 prefix)
// - :3002 /healthz + /readyz (DB check, migration check, 2x interval warmup & staleness gating)
// - (a) Advisory lock overlap -> skipped_locked + zombie job_run reaper + poison-item isolation
// - (b) Outbox assertNoCommercialLeak + transient retry -> 8430 vs terminal exhaustion -> 8440 dead-letter + repair task
// - (c) FakeBedrockClient AccessDeniedException $50 stop -> ai_run 8940 (0 retries) + parsed_document 8740 + audit_event 9978
// - DM-W457 9858 unmatched CSV layout fallback -> deterministic paise/unit + extra_fields_json (DM-W458)
// - Jobs 01, 11, 24, 16, 17, 18, 19 (commercial=on RLS assertion before S3 delete)

import { createHash, randomBytes } from 'node:crypto';
import { FakeBedrockClient } from '@tvastar/ai';
// rigor: small (leaf worker under repo-root .rigor.md)
import {
  ADVANCE_PI_STATUS,
  AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
  AI_RUN_STATUS,
  DAILY_UPDATE_STATUS,
  FINANCE_HANDOFF_KIND,
  FINANCE_HANDOFF_STATUS,
  GO_LIVE_STATUS,
  NOTIFICATION_CHANNEL,
  OUTBOX_STATUS,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  ROLE_CODE,
  STORE_STATUS,
  TASK_STATUS,
} from '@tvastar/core';
import { createDbPool, withWorkerTx } from '@tvastar/db';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  WORKER_CONFIG_EXIT_CODE,
  WorkerConfigError,
  parseWorkerEnv,
} from '../src/config.js';
import { createWorkerHealthServer } from '../src/health.js';
import {
  JOB_LOCK_IDS,
  noopWorkerLogger,
  runRegisteredJob,
} from '../src/job-runner.js';
import {
  S3PrefixViolationError,
  createAuthPurgeJob,
  createDailyUpdateCutoffJob,
  createOrphanS3SweepJob,
  type OrphanSweepStorageAdapter,
  type S3ListedObject,
} from '../src/jobs/daily-and-housekeeping.js';
import {
  createCh5GoLivePromoteJob,
  createStoreUndoFinaliserJob,
  createTaskSlaSweepJob,
} from '../src/jobs/deadline-sweep.js';
import {
  createFinanceHandoffPushJob,
  createFinanceStatusSyncJob,
  type FinanceTrackerAdapter,
} from '../src/jobs/finance-handoff.js';
import {
  CommercialLeakError,
  DevChannelAdapter,
  assertNoCommercialLeak,
  createOutboxDispatchJob,
  enqueueOutboxNotification,
  type OutboxPayloadV1,
} from '../src/jobs/outbox-dispatch.js';
import {
  createParsedDocAiWorkerJob,
  createWorkerAiRunLogger,
  type FileBytesLoader,
} from '../src/jobs/parsed-doc-ai-worker.js';
import { matchesUtcCron } from '../src/scheduler.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const TEST_APP_BASE_URL = 'https://tvastar.ops.example.org';

function makeRunTag(): string {
  return `w1e_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
}

function mintUuidV7(nowMs = Date.now()): string {
  const bytes = randomBytes(16);
  const ts = BigInt(Math.max(0, Math.trunc(nowMs)));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function sha256Hex(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

function randomCityCode(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += letters[randomBytes(1)[0]! % letters.length]!;
  }
  return out;
}

describe('worker config & cron guards', () => {
  it('defaults WORKER_ENABLED_RELEASES to R1 and WORKER_HEALTH_PORT to 3002', () => {
    const env = parseWorkerEnv({
      TVASTAR_ENV: 'test',
      DATABASE_URL: TEST_DB_URL,
    });
    expect([...env.enabledReleases]).toEqual(['R1']);
    expect(env.healthPort).toBe(3002);
    expect(env.s3Prefix).toBe('tvastar/');
  });

  it('refuses TVASTAR_ENABLE_DEV_AUTH=true in pilot and production with exit code 78', () => {
    for (const tvastarEnv of ['pilot', 'production'] as const) {
      let caught: unknown;
      try {
        parseWorkerEnv({
          TVASTAR_ENV: tvastarEnv,
          NODE_ENV: 'production',
          GIT_SHA: 'abc1234',
          DATABASE_URL: TEST_DB_URL,
          APP_BASE_URL: TEST_APP_BASE_URL,
          SLACK_BOT_TOKEN: 'xoxb-test',
          EXPO_ACCESS_TOKEN: 'expo-test',
          MAIL_PROVIDER: 'smtp',
          TVASTAR_ENABLE_DEV_AUTH: 'true',
        });
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(WorkerConfigError);
      expect((caught as WorkerConfigError).errCode).toBe('ERR_DEV_AUTH_FORBIDDEN_IN_PROD');
      expect((caught as WorkerConfigError).exitCode).toBe(WORKER_CONFIG_EXIT_CODE);
      expect((caught as WorkerConfigError).exitCode).toBe(78);
    }

    // DM-W461: pilot/production worker boots cleanly without retired EXPO_ACCESS_TOKEN and accepts MAIL_TRANSPORT='ses'
    const prodEnv = parseWorkerEnv({
      TVASTAR_ENV: 'pilot',
      NODE_ENV: 'production',
      GIT_SHA: 'abc1234',
      DATABASE_URL: TEST_DB_URL,
      APP_BASE_URL: 'https://tvastar.ops.example.org',
      SLACK_BOT_TOKEN: 'xoxb-pilot',
      MAIL_TRANSPORT: 'ses',
      MAIL_FROM: 'noreply@tvastar.invalid',
    });
    expect(prodEnv.expoAccessToken).toBeNull();
    expect(prodEnv.mailProvider).toBe('ses');
  });

  it('refuses non-tvastar/ S3_PREFIX with exit code 78 and matches UTC cron schedules accurately', () => {
    expect(() =>
      parseWorkerEnv({
        TVASTAR_ENV: 'test',
        DATABASE_URL: TEST_DB_URL,
        S3_PREFIX: 'other-app/',
      }),
    ).toThrow(/ERR_S3_PREFIX_VIOLATION/);

    // 22:05 IST == 16:35 UTC
    expect(matchesUtcCron('35 16 * * *', new Date('2026-11-28T16:35:00.000Z'))).toBe(true);
    expect(matchesUtcCron('35 16 * * *', new Date('2026-11-28T16:36:00.000Z'))).toBe(false);
    expect(matchesUtcCron('0,15,30,45 * * * *', new Date('2026-11-28T10:30:00.000Z'))).toBe(true);
    expect(matchesUtcCron('*/2 * * * *', new Date('2026-11-28T10:04:00.000Z'))).toBe(true);
  });

  it('enforces assertNoCommercialLeak against currency text and bad origins across all templates', () => {
    const cleanPayload: OutboxPayloadV1 = {
      schemaVersion: 1,
      templateKey: 'pack_weekly',
      storeId: null,
      storeCode: null,
      stepKey: null,
      title: 'Weekly programme pack ready',
      bodyLines: ['Open the live programme pack in Tvastar.'],
      deepLinkUrl: `${TEST_APP_BASE_URL}/reports/packs?packId=1`,
      stageLine: null,
    };
    expect(() => assertNoCommercialLeak(cleanPayload, TEST_APP_BASE_URL)).not.toThrow();

    expect(() =>
      assertNoCommercialLeak(
        { ...cleanPayload, bodyLines: ['PO total ₹6,00,000 pending'] },
        TEST_APP_BASE_URL,
      ),
    ).toThrow(CommercialLeakError);

    expect(() =>
      assertNoCommercialLeak(
        { ...cleanPayload, deepLinkUrl: 'https://evil.example.invalid/phish' },
        TEST_APP_BASE_URL,
      ),
    ).toThrow(CommercialLeakError);
  });
});

describe('live PostgreSQL 18.7 @tvastar/worker integration', () => {
  const runTag = makeRunTag();
  let poolA: Pool;
  let poolB: Pool;

  // Shared scoped fixtures for this test run (cleaned/neutralised in afterAll)
  let dayLimitsVersionId: string;
  let zoneSouthId: string;
  let zoneNorthId: string;
  let citySouthId: string;
  let cityNorthId: string;
  let storeId: string;
  let vendorCompanyId: string;
  let pmUserId: string;
  let cpoUserId: string;
  let toolAdminUserId: string;
  let retailHeadSouthId: string;
  let retailHeadNorthId: string;
  let retailHeadAllIndiaId: string;
  let cityHeadUserId: string;

  const createdStoreIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdTaskIds: string[] = [];
  const createdOutboxIds: string[] = [];
  const createdParsedDocIds: string[] = [];
  const createdHandoffIds: string[] = [];
  const createdOtpIds: string[] = [];
  const createdIdempotencyIds: string[] = [];
  const createdUploadSessionIds: string[] = [];

  beforeAll(async () => {
    poolA = createDbPool({
      connectionString: TEST_DB_URL,
      max: 8,
      statementTimeoutMs: 15_000,
      applicationName: `tvastar-worker-test-a-${runTag}`,
      env: { ...process.env, TVASTAR_REQUIRE_TEST_DB: 'true' },
    });
    poolB = createDbPool({
      connectionString: TEST_DB_URL,
      max: 4,
      statementTimeoutMs: 15_000,
      applicationName: `tvastar-worker-test-b-${runTag}`,
      env: { ...process.env, TVASTAR_REQUIRE_TEST_DB: 'true' },
    });

    await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      const dlRes = await tx.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 ORDER BY version_no DESC LIMIT 1',
      );
      dayLimitsVersionId = dlRes.rows[0]!.id;

      const zSouth = await tx.query<{ id: string }>(
        'INSERT INTO tvastar.zone (zone_code, name) VALUES ($1, $2) RETURNING id::text AS id',
        [`ZS_${runTag}`.slice(0, 30), `South Zone ${runTag}`],
      );
      zoneSouthId = zSouth.rows[0]!.id;

      const zNorth = await tx.query<{ id: string }>(
        'INSERT INTO tvastar.zone (zone_code, name) VALUES ($1, $2) RETURNING id::text AS id',
        [`ZN_${runTag}`.slice(0, 30), `North Zone ${runTag}`],
      );
      zoneNorthId = zNorth.rows[0]!.id;

      // Retry city_code if rare 4-letter collision occurs (rigor: small)
      const insertCity = async (zoneId: string, label: string): Promise<string> => {
        for (let i = 0; i < 10; i++) {
          const code = randomCityCode();
          const res = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.city (zone_id, city_code, name)
             VALUES ($1::bigint, $2, $3)
             ON CONFLICT (city_code) WHERE active DO NOTHING
             RETURNING id::text AS id`,
            [zoneId, code, `${label} ${runTag}`],
          );
          if (res.rows[0]?.id) return res.rows[0].id;
        }
        throw new Error('Could not allocate unique test city_code');
      };

      citySouthId = await insertCity(zoneSouthId, 'Bengaluru Test');
      cityNorthId = await insertCity(zoneNorthId, 'Delhi Test');

      const vcRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.vendor_company (legal_name, kind_code)
         VALUES ($1, 9731)
         RETURNING id::text AS id`,
        [`Synthetic Build Co ${runTag}`],
      );
      vendorCompanyId = vcRes.rows[0]!.id;

      const createUser = async (
        slug: string,
        opts: { isOutside?: boolean; reportingManagerId?: string | null; oooUntil?: string | null } = {},
      ): Promise<string> => {
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (
             email_ci, display_name, is_outside, vendor_company_id, reporting_manager_id,
             ooo_active, ooo_until, active
           )
           VALUES ($1, $2, $3, $4::bigint, $5::bigint, $6, $7::date, true)
           RETURNING id::text AS id`,
          [
            `${slug}.${runTag}@example.invalid`,
            `Test ${slug}`,
            opts.isOutside ?? false,
            opts.isOutside ? vendorCompanyId : null,
            opts.reportingManagerId ?? null,
            opts.oooUntil !== undefined && opts.oooUntil !== null,
            opts.oooUntil ?? null,
          ],
        );
        const id = res.rows[0]!.id;
        createdUserIds.push(id);
        return id;
      };

      cpoUserId = await createUser('cpo', { oooUntil: '2026-12-31' });
      pmUserId = await createUser('pm', { reportingManagerId: cpoUserId });
      toolAdminUserId = await createUser('tooladmin');
      retailHeadSouthId = await createUser('rh_south');
      retailHeadNorthId = await createUser('rh_north');
      retailHeadAllIndiaId = await createUser('rh_india');
      cityHeadUserId = await createUser('city_head');

      const grantRole = async (
        userId: string,
        roleCode: number,
        scope: { zoneId?: string | null; cityId?: string | null } = {},
      ): Promise<void> => {
        await tx.query(
          `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id)
           VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint)`,
          [userId, roleCode, scope.zoneId ?? null, scope.cityId ?? null],
        );
      };

      await grantRole(cpoUserId, ROLE_CODE.CPO);
      await grantRole(pmUserId, ROLE_CODE.PM, { cityId: citySouthId });
      await grantRole(toolAdminUserId, ROLE_CODE.TOOL_ADMIN);
      await grantRole(retailHeadSouthId, ROLE_CODE.RETAIL_HEAD, { zoneId: zoneSouthId });
      await grantRole(retailHeadNorthId, ROLE_CODE.RETAIL_HEAD, { zoneId: zoneNorthId });
      await grantRole(retailHeadAllIndiaId, ROLE_CODE.RETAIL_HEAD);
      await grantRole(cityHeadUserId, ROLE_CODE.CITY_HEAD, { cityId: citySouthId });

      const stRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.store (
           property_ref, store_code, project_type_code, city_id, name, address,
           status_code, pm_user_id, day_limits_version_id, created_by
         )
         VALUES ($1, $2, 9736, $3::bigint, $4, '100 Synthetic Rd', 1005, $5::bigint, $6::bigint, $5::bigint)
         RETURNING id::text AS id`,
        [
          `PROP-${runTag}`,
          `ST-${runTag}`.slice(0, 24),
          citySouthId,
          `Test Store ${runTag}`,
          pmUserId,
          dayLimitsVersionId,
        ],
      );
      storeId = stRes.rows[0]!.id;
      createdStoreIds.push(storeId);
    });
  });

  afterAll(async () => {
    // Clean up / neutralise every mutable test row so sibling suites see a clean tvastar_test DB.
    if (poolA) {
      await withWorkerTx(poolA, { commercial: true, systemSweep: true }, async (tx) => {
        if (createdOtpIds.length > 0) {
          await tx.query('DELETE FROM tvastar.auth_otp WHERE id = ANY($1::bigint[])', [
            createdOtpIds,
          ]);
        }
        if (createdIdempotencyIds.length > 0) {
          await tx.query('DELETE FROM tvastar.api_idempotency WHERE id = ANY($1::bigint[])', [
            createdIdempotencyIds,
          ]);
        }
        if (createdUploadSessionIds.length > 0) {
          await tx.query(
            'DELETE FROM tvastar.file_upload_session WHERE upload_id = ANY($1::uuid[])',
            [createdUploadSessionIds],
          );
        }
        if (createdOutboxIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.notification_outbox
                SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE id = ANY($1::bigint[]) AND status_code IN (8410, 8430)`,
            [createdOutboxIds],
          );
        }
        if (createdParsedDocIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.parsed_document
                SET status_code = 8740, error_text = 'TEST_CLEANUP', version = version + 1
              WHERE id = ANY($1::bigint[]) AND status_code = 8710`,
            [createdParsedDocIds],
          );
        }
        if (createdHandoffIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.finance_tracker_handoff
                SET status_code = 8840, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE id = ANY($1::bigint[]) AND status_code IN (8810, 8820)`,
            [createdHandoffIds],
          );
        }
        if (createdTaskIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task
                SET status_code = 8340, version = version + 1
              WHERE id = ANY($1::bigint[]) AND status_code IN (8310, 8320)`,
            [createdTaskIds],
          );
        }
        if (createdStoreIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task
                SET status_code = 8340, version = version + 1
              WHERE store_id = ANY($1::bigint[]) AND status_code IN (8310, 8320)`,
            [createdStoreIds],
          );
          await tx.query(
            `UPDATE tvastar.notification_outbox
                SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE store_id = ANY($1::bigint[]) AND status_code IN (8410, 8430)`,
            [createdStoreIds],
          );
          await tx.query(
            `UPDATE tvastar.store
                SET status_code = 1006, undo_window_closed_at = COALESCE(undo_window_closed_at, now()), version = version + 1
              WHERE id = ANY($1::bigint[])`,
            [createdStoreIds],
          );
        }
        if (createdUserIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task
                SET status_code = 8340, version = version + 1
              WHERE owner_user_id = ANY($1::bigint[]) AND status_code IN (8310, 8320)`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.notification_outbox
                SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE recipient_user_id = ANY($1::bigint[]) AND status_code IN (8410, 8430)`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.user_role_grant
                SET revoked_at = now(), version = version + 1
              WHERE user_id = ANY($1::bigint[]) AND revoked_at IS NULL`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.app_user
                SET active = false, deactivated_at = now(), version = version + 1
              WHERE id = ANY($1::bigint[])`,
            [createdUserIds],
          );
        }
      }).catch(() => undefined);
    }

    await poolB?.end();
    await poolA?.end();
  });

  it('(a) advisory lock overlap returns skipped_locked across two pools, reaps zombies, and isolates poison items', async () => {
    const jobName = `lock_race_test_${runTag}`;
    const lockId = 9501;

    // Seed a stale zombie job_run row (finished_at IS NULL, 2 hours old)
    const zombieRes = await poolA.query<{ id: string }>(
      `INSERT INTO tvastar.job_run (job_name, run_trigger_code, pod_hostname, started_at)
       VALUES ($1, 9491, 'crashed-pod', now() - INTERVAL '2 hours')
       RETURNING id::text AS id`,
      [jobName],
    );
    const zombieId = zombieRes.rows[0]!.id;

    let releaseHolder!: () => void;
    const holderGate = new Promise<void>((resolve) => {
      releaseHolder = resolve;
    });
    let markHolderAcquired!: () => void;
    const holderAcquired = new Promise<void>((resolve) => {
      markHolderAcquired = resolve;
    });

    const jobA = {
      jobName,
      lockId,
      zombieTimeoutMinutes: 10,
      async run(ctx: Parameters<Parameters<typeof runRegisteredJob>[1]['run']>[0]) {
        await holderGate;
        // Exercise per-item poison isolation: 1 item fails, 1 succeeds -> job finishes ok=true
        const bad = await ctx.runItem('poison-1', async () => {
          throw new Error('poison boom synthetic@example.invalid');
        });
        expect(bad.ok).toBe(false);
        const good = await ctx.runItem('good-2', async () => 'ok-value');
        expect(good.ok).toBe(true);
        return 'pod-a-done';
      },
    };

    const jobB = {
      jobName,
      lockId,
      async run() {
        return 'pod-b-should-never-run';
      },
    };

    const podAPromise = runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, jobA, {
      onLockAcquired: () => {
        markHolderAcquired();
      },
    });

    await holderAcquired;

    // Pod B races on a separate pool while Pod A holds session advisory lock (84001, lockId)
    const podBOutcome = await runRegisteredJob({ pool: poolB, logger: noopWorkerLogger }, jobB);
    expect(podBOutcome).toEqual({
      status: 'skipped_locked',
      jobName,
      lockId,
    });

    releaseHolder();
    const podAOutcome = await podAPromise;

    expect(podAOutcome.status).toBe('completed');
    if (podAOutcome.status !== 'completed') throw new Error('expected completed');
    expect(podAOutcome.reapedZombieIds).toContain(zombieId);
    expect(podAOutcome.itemsProcessed).toBe(1);
    expect(podAOutcome.itemsFailed).toBe(1);

    // Verify zombie row was reaped and Pod B wrote zero failed job_run rows
    const runsRes = await poolA.query<{
      id: string;
      ok: boolean | null;
      error_text: string | null;
      items_processed: number;
      items_failed: number;
    }>(
      `SELECT id::text AS id, ok, error_text, items_processed, items_failed
         FROM tvastar.job_run
        WHERE job_name = $1
        ORDER BY id ASC`,
      [jobName],
    );
    expect(runsRes.rows).toHaveLength(2);
    expect(runsRes.rows[0]?.id).toBe(zombieId);
    expect(runsRes.rows[0]?.ok).toBe(false);
    expect(runsRes.rows[0]?.error_text).toBe('ERR_WORKER_CRASHED_OR_TIMED_OUT');
    expect(runsRes.rows[1]?.id).toBe(podAOutcome.jobRunId);
    expect(runsRes.rows[1]?.ok).toBe(true);
    expect(runsRes.rows[1]?.items_processed).toBe(1);
    expect(runsRes.rows[1]?.items_failed).toBe(1);
    expect(runsRes.rows[1]?.error_text).not.toContain('synthetic@example.invalid');
    expect(runsRes.rows[1]?.error_text).toContain('[REDACTED_EMAIL]');
  });

  it('health server serves /healthz and enforces /readyz 2x interval warmup and staleness gating', async () => {
    const shortJobName = `readyz_short_${runTag}`;
    const dailyJobName = `readyz_daily_${runTag}`;
    let fakeNow = new Date('2026-11-28T10:00:00.000Z');
    const schedulerStartedAt = new Date('2026-11-28T10:00:00.000Z');

    const healthServer = createWorkerHealthServer({
      pool: poolA,
      gitSha: 'sha-test-1e',
      host: '127.0.0.1',
      port: 0,
      expectedMinMigration: 2,
      enabledReleases: new Set(['R1']),
      monitoredJobs: [
        {
          jobName: shortJobName,
          release: 'R1',
          intervalMs: 60_000, // 1m -> 2x warmup = 2m
          gatesReadyz: true,
        },
        {
          jobName: dailyJobName,
          release: 'R1',
          intervalMs: 24 * 3_600_000,
          stalenessBudgetMs: 26 * 3_600_000,
          gatesReadyz: false,
        },
      ],
      getSchedulerStartedAt: () => schedulerStartedAt,
      now: () => fakeNow,
      startedAt: schedulerStartedAt,
    });

    const addr = await healthServer.start();
    try {
      const hRes = await fetch(`http://127.0.0.1:${addr.port}/healthz`);
      expect(hRes.status).toBe(200);
      const hJson = (await hRes.json()) as { ok: boolean; service: string; git_sha: string };
      expect(hJson.ok).toBe(true);
      expect(hJson.service).toBe('worker');
      expect(hJson.git_sha).toBe('sha-test-1e');

      // Within 2x interval warmup (90s <= 120s): missing job_run MUST NOT fail /readyz (17 §12.2)
      fakeNow = new Date('2026-11-28T10:01:30.000Z');
      const rWarmup = await fetch(`http://127.0.0.1:${addr.port}/readyz`);
      expect(rWarmup.status).toBe(200);
      const warmupJson = (await rWarmup.json()) as { ok: boolean; db_ok: boolean; stale_jobs: unknown[] };
      expect(warmupJson.ok).toBe(true);
      expect(warmupJson.db_ok).toBe(true);
      expect(warmupJson.stale_jobs).toEqual([]);

      // Past 2x interval warmup (180s > 120s) with no ok=true run -> 503
      fakeNow = new Date('2026-11-28T10:03:00.000Z');
      const rStale = await fetch(`http://127.0.0.1:${addr.port}/readyz`);
      expect(rStale.status).toBe(503);
      const staleJson = (await rStale.json()) as {
        ok: boolean;
        stale_jobs: Array<{ job_name: string; gating: boolean }>;
      };
      expect(staleJson.ok).toBe(false);
      expect(staleJson.stale_jobs.some((j) => j.job_name === shortJobName && j.gating)).toBe(true);

      // Record an ok=true run for the short-interval job, advance 30h so daily job is stale
      // -> /readyz stays 200 because daily jobs NEVER gate /readyz (17 §12.2)!
      fakeNow = new Date('2026-11-29T16:00:00.000Z');
      await poolA.query(
        `INSERT INTO tvastar.job_run (job_name, run_trigger_code, pod_hostname, started_at, finished_at, ok)
         VALUES ($1, 9491, 'test-pod', $2::timestamptz, $2::timestamptz, true)`,
        [shortJobName, new Date('2026-11-29T15:59:30.000Z').toISOString()],
      );

      const rDailyOnlyStale = await fetch(`http://127.0.0.1:${addr.port}/readyz`);
      expect(rDailyOnlyStale.status).toBe(200);
      const dailyJson = (await rDailyOnlyStale.json()) as {
        ok: boolean;
        stale_jobs: Array<{ job_name: string; gating: boolean }>;
      };
      expect(dailyJson.ok).toBe(true);
      expect(dailyJson.stale_jobs.some((j) => j.job_name === dailyJobName && !j.gating)).toBe(true);
    } finally {
      await healthServer.stop();
    }
  });

  it('(b) outbox transient retry -> 8430 vs terminal retry exhaustion -> 8440 dead-letter + sys.delivery_repair task', async () => {
    const devSlack = new DevChannelAdapter({ tvastarEnv: 'test' });
    const devOther = new DevChannelAdapter({ tvastarEnv: 'test' });

    const outboxId = await withWorkerTx(poolA, { commercial: false, systemSweep: true }, async (tx) => {
      await tx.query(
        `UPDATE tvastar.notification_outbox
            SET status_code = 8440, claimed_at = NULL, last_error_text = 'PRE_TEST_CLEANUP', version = version + 1
          WHERE status_code IN (8410, 8430)`,
      );
      const id = await enqueueOutboxNotification(
        tx,
        {
          dedupeKey: `test_outbox_retry:${runTag}`,
          storeId,
          recipientUserId: pmUserId,
          channelCode: NOTIFICATION_CHANNEL.SLACK,
          targetScreenId: 's_tasks',
          payload: {
            schemaVersion: 1,
            templateKey: 'task_breach',
            storeId: Number(storeId),
            storeCode: `ST-${runTag}`.slice(0, 24),
            stepKey: '1.3',
            title: 'Action overdue on test store',
            bodyLines: ['Complete TDD inspection follow-up.'],
            deepLinkUrl: `${TEST_APP_BASE_URL}/stores/${storeId}/s_tasks`,
            stageLine: null,
          },
          nextRetryAt: new Date('2026-11-28T10:00:00.000Z'),
        },
        TEST_APP_BASE_URL,
      );
      return id!;
    });
    createdOutboxIds.push(outboxId);

    const job = createOutboxDispatchJob({
      appBaseUrl: TEST_APP_BASE_URL,
      adapters: { slack: devSlack, expoPush: devOther, email: devOther },
      maxAttempts: 3,
      backoffMinutes: [1, 5, 15],
    });

    // Attempt 1: transient 503 -> 8430 Retrying (+1m backoff)
    devSlack.enqueueResult({ outcome: 'retry', errorCode: 'SLACK_HTTP_503' });
    const run1 = await runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, job, {
      nowUtc: new Date('2026-11-28T10:00:00.000Z'),
    });
    expect(run1.status).toBe('completed');

    const after1 = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ status_code: number; attempt_count: number; next_retry_at: Date; last_error_text: string }>(
        'SELECT status_code, attempt_count, next_retry_at, last_error_text FROM tvastar.notification_outbox WHERE id = $1::bigint',
        [outboxId],
      ),
    );
    expect(after1.rows[0]?.status_code).toBe(OUTBOX_STATUS.RETRYING);
    expect(after1.rows[0]?.attempt_count).toBe(1);
    expect(after1.rows[0]?.last_error_text).toBe('SLACK_HTTP_503');
    expect(after1.rows[0]?.next_retry_at.toISOString()).toBe('2026-11-28T10:01:00.000Z');

    // Attempt 2: transient 503 at 10:01 -> stays 8430 Retrying (+5m backoff)
    devSlack.enqueueResult({ outcome: 'retry', errorCode: 'SLACK_HTTP_503' });
    await runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, job, {
      nowUtc: new Date('2026-11-28T10:01:05.000Z'),
    });

    const after2 = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ status_code: number; attempt_count: number }>(
        'SELECT status_code, attempt_count FROM tvastar.notification_outbox WHERE id = $1::bigint',
        [outboxId],
      ),
    );
    expect(after2.rows[0]?.status_code).toBe(OUTBOX_STATUS.RETRYING);
    expect(after2.rows[0]?.attempt_count).toBe(2);

    // Attempt 3: transient 503 at 10:07 -> retries exhausted (3 >= 3) -> 8440 Dead-letter + sys.delivery_repair task for 9020
    devSlack.enqueueResult({ outcome: 'retry', errorCode: 'SLACK_HTTP_503' });
    await runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, job, {
      nowUtc: new Date('2026-11-28T10:07:00.000Z'),
    });

    const after3 = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ status_code: number; attempt_count: number; last_error_text: string }>(
        'SELECT status_code, attempt_count, last_error_text FROM tvastar.notification_outbox WHERE id = $1::bigint',
        [outboxId],
      ),
    );
    expect(after3.rows[0]?.status_code).toBe(OUTBOX_STATUS.DEAD_LETTER);
    expect(after3.rows[0]?.attempt_count).toBe(3);
    expect(after3.rows[0]?.last_error_text).toBe('ERR_NOTIFY_RETRY_EXHAUSTED');

    const repairTask = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ id: string; step_key: string; owner_user_id: string; status_code: number; has_tool_admin: boolean }>(
        `SELECT t.id::text AS id, t.step_key, t.owner_user_id::text AS owner_user_id, t.status_code,
                EXISTS (
                  SELECT 1 FROM tvastar.user_role_grant g
                   WHERE g.user_id = t.owner_user_id AND g.role_code = 9020 AND g.revoked_at IS NULL
                ) AS has_tool_admin
           FROM tvastar.task t
          WHERE t.step_key = 'sys.delivery_repair'
            AND t.subject_table = 'notification_outbox'
            AND t.subject_id = $1`,
        [outboxId],
      ),
    );
    expect(repairTask.rows).toHaveLength(1);
    expect(repairTask.rows[0]?.status_code).toBe(TASK_STATUS.OPEN);
    expect(repairTask.rows[0]?.has_tool_admin).toBe(true);
    createdTaskIds.push(repairTask.rows[0]!.id);
  });

  it('(c) FakeBedrockClient AccessDeniedException $50 stop -> ai_run 8940 (0 retries) + parsed_document 8740 + audit_event 9978', async () => {
    const pdfBytes = Buffer.from('%PDF-1.4\n% synthetic advance PI test\n%%EOF\n', 'utf8');
    const pdfSha = sha256Hex(pdfBytes);
    const fileId = mintUuidV7();

    const parsedDocId = await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.file_blob (
           id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
           capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
         )
         VALUES ($1::uuid, $2, 'application/pdf', $3::bigint, 'pi-test.pdf', 9320, 9302, $4::bigint, true, $5::bigint, $6::bigint)`,
        [fileId, pdfSha, pdfBytes.length, storeId, vendorCompanyId, pmUserId],
      );

      // Seed initial 8910 queued ai_run (required by parsed_document CHECK for 9820/9830)
      const initRun = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.ai_run (
           store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
           compared_against_json, raw_response_json, created_by, started_at
         )
         VALUES ($1::bigint, 9843, 'in.anthropic.claude-haiku-4-5-20251001-v1:0', 'pdf-parse-pi/v1', 8910, '{}'::jsonb, '{}'::jsonb, $2::bigint, now())
         RETURNING id::text AS id`,
        [storeId, pmUserId],
      );

      const pd = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.parsed_document (
           store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
           parser_kind_code, ai_run_id, status_code, extracted_json
         )
         VALUES ($1::bigint, $2::uuid, 9320, true, $3::bigint, 9820, $4::bigint, 8710, '{}'::jsonb)
         RETURNING id::text AS id`,
        [storeId, fileId, vendorCompanyId, initRun.rows[0]!.id],
      );
      return pd.rows[0]!.id;
    });
    createdParsedDocIds.push(parsedDocId);

    const fakeBedrock = new FakeBedrockClient({
      env: { TVASTAR_ENV: 'test' },
      logger: createWorkerAiRunLogger(poolA),
    });
    fakeBedrock.setNextOutcome('budget_exhausted');

    const fileLoader: FileBytesLoader = {
      async loadCommittedBytes(sha256: string) {
        if (sha256 === pdfSha) return pdfBytes;
        throw new Error(`unexpected sha256 ${sha256}`);
      },
    };

    const job14 = createParsedDocAiWorkerJob({
      bedrockClient: fakeBedrock,
      fileLoader,
      appBaseUrl: TEST_APP_BASE_URL,
      maxTransientRetries: 2,
      transientBackoffMs: [1, 1],
      sleep: async () => undefined,
    });

    const outcome = await runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, job14, {
      nowUtc: new Date('2026-11-28T11:00:00.000Z'),
    });
    expect(outcome.status).toBe('completed');
    if (outcome.status !== 'completed') throw new Error('expected completed');
    expect(outcome.result.budgetStopped).toBe(1);

    // ZERO retries on $50 AccessDeniedException hard stop!
    expect(fakeBedrock.calls).toHaveLength(1);
    expect(fakeBedrock.calls[0]?.result.ok).toBe(false);
    expect(fakeBedrock.calls[0]?.result.statusCode).toBe(AI_RUN_STATUS.BUDGET_HARD_STOP);

    const terminalAiRunId = fakeBedrock.calls[0]!.result.aiRunId.toString();

    // Verify ai_run 8940 persisted in PostgreSQL
    const aiRunRow = await withWorkerTx(poolA, { commercial: true }, (tx) =>
      tx.query<{ status_code: number; error_code: string | null }>(
        'SELECT status_code, error_code FROM tvastar.ai_run WHERE id = $1::bigint',
        [terminalAiRunId],
      ),
    );
    expect(aiRunRow.rows[0]?.status_code).toBe(8940);
    expect(aiRunRow.rows[0]?.error_code).toBe('AI_BUDGET_EXHAUSTED');

    // Verify parsed_document moved 8710 -> 8740 with updated ai_run_id and manual path open
    const pdRow = await withWorkerTx(poolA, { commercial: true }, (tx) =>
      tx.query<{
        status_code: number;
        ai_run_id: string;
        error_text: string | null;
        extracted_json: Record<string, unknown>;
      }>(
        'SELECT status_code, ai_run_id::text AS ai_run_id, error_text, extracted_json FROM tvastar.parsed_document WHERE id = $1::bigint',
        [parsedDocId],
      ),
    );
    expect(pdRow.rows[0]?.status_code).toBe(PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH);
    expect(pdRow.rows[0]?.ai_run_id).toBe(terminalAiRunId);
    expect(pdRow.rows[0]?.error_text).toContain('ERR_AI_BUDGET_HARD_STOP');
    expect(pdRow.rows[0]?.extracted_json.manual_path_available).toBe(true);
    expect(pdRow.rows[0]?.extracted_json.ai_budget_paused).toBe(true);

    // Verify audit_event 9978 recorded with allowlisted reason_code
    const auditRow = await withWorkerTx(poolA, { commercial: true }, (tx) =>
      tx.query<{
        event_type_code: number;
        from_code: number;
        to_code: number;
        delta_json: Record<string, unknown>;
      }>(
        `SELECT event_type_code, from_code, to_code, delta_json
           FROM tvastar.audit_event
          WHERE subject_table = 'parsed_document'
            AND subject_id = $1
            AND event_type_code = 9978
          ORDER BY id DESC
          LIMIT 1`,
        [parsedDocId],
      ),
    );
    expect(auditRow.rows[0]?.event_type_code).toBe(9978);
    expect(auditRow.rows[0]?.from_code).toBe(8710);
    expect(auditRow.rows[0]?.to_code).toBe(8740);
    expect(auditRow.rows[0]?.delta_json.reason_code).toBe('ERR_AI_BUDGET_HARD_STOP');
  });

  it('DM-W457 9858 unmatched CSV layout fallback uses Haiku column map + deterministic paise/unit math + extra_fields_json', async () => {
    const csvText = [
      'Company Banner Row,,,,',
      'CodeRef,WorkSpec,Measure,Count,UnitPrice,LineTotal,Site Remarks',
      'CIV-01,Floor tiling work,sft,10,250.50,2505.00,Urgent hall area',
    ].join('\n');
    const csvBytes = Buffer.from(csvText, 'utf8');
    const csvSha = sha256Hex(csvBytes);
    const fileId = mintUuidV7();

    const parsedDocId = await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.file_blob (
           id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
           capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
         )
         VALUES ($1::uuid, $2, 'text/csv', $3::bigint, 'custom-po.csv', 9319, 9302, $4::bigint, true, $5::bigint, $6::bigint)`,
        [fileId, csvSha, csvBytes.length, storeId, vendorCompanyId, pmUserId],
      );

      const initRun = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.ai_run (
           store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
           compared_against_json, raw_response_json, created_by, started_at
         )
         VALUES ($1::bigint, 9858, 'in.anthropic.claude-haiku-4-5-20251001-v1:0', 'excel-layout-map/v1', 8910, '{}'::jsonb, '{}'::jsonb, $2::bigint, now())
         RETURNING id::text AS id`,
        [storeId, pmUserId],
      );

      const pd = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.parsed_document (
           store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
           parser_kind_code, ai_run_id, status_code, extracted_json
         )
         VALUES ($1::bigint, $2::uuid, 9319, true, $3::bigint, 9820, $4::bigint, 8710, '{}'::jsonb)
         RETURNING id::text AS id`,
        [storeId, fileId, vendorCompanyId, initRun.rows[0]!.id],
      );
      return pd.rows[0]!.id;
    });
    createdParsedDocIds.push(parsedDocId);

    const fakeBedrock = new FakeBedrockClient({
      env: { TVASTAR_ENV: 'test' },
      logger: createWorkerAiRunLogger(poolA),
      featureResponses: {
        [AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK]: {
          sheet_name: 'Sheet1',
          header_row_index: 1,
          data_start_row_index: 2,
          canonical_column_map: {
            item_code: 0,
            description: 1,
            unit: 2,
            quantity: 3,
            rate_paise: 4,
            amount_paise: 5,
          },
          extra_columns: [{ column_index: 6, header_label: 'Site Remarks' }],
          skipped_banner_rows: [0],
          warnings: [],
        },
      },
    });

    const job14 = createParsedDocAiWorkerJob({
      bedrockClient: fakeBedrock,
      fileLoader: {
        async loadCommittedBytes(sha) {
          if (sha === csvSha) return csvBytes;
          throw new Error(`unexpected sha ${sha}`);
        },
      },
      appBaseUrl: TEST_APP_BASE_URL,
    });

    const outcome = await runRegisteredJob({ pool: poolA, logger: noopWorkerLogger }, job14, {
      nowUtc: new Date('2026-11-28T11:05:00.000Z'),
    });
    expect(outcome.status).toBe('completed');
    expect(fakeBedrock.calls).toHaveLength(1);
    expect(fakeBedrock.calls[0]?.input.featureKindCode).toBe(9858);
    expect(fakeBedrock.calls[0]?.input.attachments).toBeUndefined();

    const pdRow = await withWorkerTx(poolA, { commercial: true }, (tx) =>
      tx.query<{ status_code: number; extracted_json: Record<string, unknown> }>(
        'SELECT status_code, extracted_json FROM tvastar.parsed_document WHERE id = $1::bigint',
        [parsedDocId],
      ),
    );
    expect(pdRow.rows[0]?.status_code).toBe(PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION);
    const extracted = pdRow.rows[0]!.extracted_json;
    expect(extracted.ai_feature_kind_code).toBe(9858);
    expect(extracted.total_computed_amount_paise).toBe(250500);
    const rows = extracted.rows as Array<{
      unit: string;
      unit_code: number;
      computed_amount_paise: number;
      extra_fields_json: Record<string, unknown>;
    }>;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.unit).toBe('Sq.ft');
    expect(rows[0]?.unit_code).toBe(9161);
    expect(rows[0]?.computed_amount_paise).toBe(250500);
    expect(rows[0]?.extra_fields_json).toEqual({ 'Site Remarks': 'Urgent hall area' });
  });

  it('runs Jobs 01, 11, 24, 16, 17, 18, and 19 (verifying hierarchy 9005 fan-out, DM-W213, 5102->5104, UTR sync, and commercial=on orphan sweep)', async () => {
    // 1. Job 01: 1.7.refused overdue -> escalates to South + all-India Retail Heads (never North),
    //    and 3.4 money-limit task on OOO CPO stays on CPO (DM-W213).
    const { refusedTaskId, capexTaskId } = await withWorkerTx(
      poolA,
      { commercial: false },
      async (tx) => {
        const t1 = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.task (
             store_id, step_key, target_screen_id, owner_user_id, original_owner_user_id,
             status_code, no_limit, due_at
           )
           VALUES ($1::bigint, '1.7.refused', 's_ch1_handover', $2::bigint, $2::bigint, 8310, false, '2026-11-27T10:00:00Z')
           RETURNING id::text AS id`,
          [storeId, pmUserId],
        );
        const t2 = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.task (
             store_id, step_key, target_screen_id, owner_user_id, original_owner_user_id,
             status_code, no_limit, is_money_limit_approval, due_at
           )
           VALUES ($1::bigint, '3.4', 's_ch3_capex', $2::bigint, $2::bigint, 8310, false, true, '2026-11-29T10:00:00Z')
           RETURNING id::text AS id`,
          [storeId, cpoUserId],
        );
        return { refusedTaskId: t1.rows[0]!.id, capexTaskId: t2.rows[0]!.id };
      },
    );
    createdTaskIds.push(refusedTaskId, capexTaskId);

    const slaOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createTaskSlaSweepJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-11-28T12:00:00.000Z') },
    );
    expect(slaOutcome.status).toBe('completed');

    const slaCheck = await withWorkerTx(poolA, { commercial: false }, async (tx) => {
      const t1 = await tx.query<{ status_code: number }>(
        'SELECT status_code FROM tvastar.task WHERE id = $1::bigint',
        [refusedTaskId],
      );
      const t2 = await tx.query<{ owner_user_id: string }>(
        'SELECT owner_user_id::text AS owner_user_id FROM tvastar.task WHERE id = $1::bigint',
        [capexTaskId],
      );
      const escOutbox = await tx.query<{ recipient_user_id: string }>(
        `SELECT recipient_user_id::text AS recipient_user_id
           FROM tvastar.notification_outbox
          WHERE task_id = $1::bigint
            AND dedupe_key LIKE '%:escalation:%'`,
        [refusedTaskId],
      );
      return {
        refusedStatus: t1.rows[0]?.status_code,
        capexOwner: t2.rows[0]?.owner_user_id,
        escUsers: escOutbox.rows.map((r) => r.recipient_user_id),
      };
    });
    expect(slaCheck.refusedStatus).toBe(TASK_STATUS.OVERDUE);
    expect(slaCheck.capexOwner).toBe(cpoUserId); // DM-W213 never reassigned
    expect(slaCheck.escUsers).toContain(retailHeadSouthId);
    expect(slaCheck.escUsers).toContain(retailHeadAllIndiaId);
    expect(slaCheck.escUsers).not.toContain(retailHeadNorthId);

    // 2. Job 24: 5102 -> 5104 go-live promotion on go_live_date <= todayIst
    await withWorkerTx(poolA, { commercial: false }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.go_live_record (store_id, decision_no, status_code, decided_by, go_live_date)
         VALUES ($1::bigint, 1, $2::smallint, $3::bigint, '2026-11-28')`,
        [storeId, GO_LIVE_STATUS.FIT, cityHeadUserId],
      );
    });
    const glOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createCh5GoLivePromoteJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-11-28T01:00:00.000Z') }, // 06:30 IST on 2026-11-28
    );
    expect(glOutcome.status).toBe('completed');
    const glAfter = await withWorkerTx(poolA, { commercial: false }, async (tx) => {
      const gl = await tx.query<{ decision_no: number; status_code: number; decided_by: string }>(
        'SELECT decision_no, status_code, decided_by::text AS decided_by FROM tvastar.go_live_record WHERE store_id = $1::bigint ORDER BY decision_no DESC LIMIT 1',
        [storeId],
      );
      const st = await tx.query<{ go_live_date: Date | null }>(
        'SELECT go_live_date FROM tvastar.store WHERE id = $1::bigint',
        [storeId],
      );
      return { gl: gl.rows[0], goLiveDate: st.rows[0]?.go_live_date };
    });
    expect(glAfter.gl?.decision_no).toBe(2);
    expect(glAfter.gl?.status_code).toBe(GO_LIVE_STATUS.LIVE);
    expect(glAfter.gl?.decided_by).toBe(cityHeadUserId);
    expect(glAfter.goLiveDate).not.toBeNull();

    // 3. Job 11: 1-calendar-day IST undo-window finaliser on a closed store (rigor: small)
    const closedStoreId = await withWorkerTx(poolA, { commercial: false }, async (tx) => {
      const st = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.store (
           property_ref, store_code, project_type_code, city_id, name, address,
           status_code, prior_status_code, cancel_or_close_reason,
           cancelled_or_closed_at, cancelled_or_closed_by,
           pm_user_id, day_limits_version_id, created_by
         )
         VALUES ($1, $2, 9736, $3::bigint, 'Closed Store Test', '200 Close Rd', $4::smallint, 1005, 'Synthetic closure for undo test', '2026-11-25T18:20:00Z', $5::bigint, $6::bigint, $7::bigint, $6::bigint)
         RETURNING id::text AS id`,
        [
          `PROP-CLS-${runTag}`,
          `CL-${runTag}`.slice(0, 24),
          citySouthId,
          STORE_STATUS.CLOSED,
          retailHeadSouthId,
          pmUserId,
          dayLimitsVersionId,
        ],
      );
      return st.rows[0]!.id;
    });
    createdStoreIds.push(closedStoreId);

    const undoOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createStoreUndoFinaliserJob(),
      { nowUtc: new Date('2026-11-28T06:00:00.000Z') },
    );
    expect(undoOutcome.status).toBe('completed');
    const closedRow = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ undo_window_closed_at: Date | null }>(
        'SELECT undo_window_closed_at FROM tvastar.store WHERE id = $1::bigint',
        [closedStoreId],
      ),
    );
    expect(closedRow.rows[0]?.undo_window_closed_at).not.toBeNull();

    // 4. Jobs 16 & 17: Finance handoff push (8810 -> 8820) + UTR sync (8820 -> 8830 + payment_record + PI 2103 -> 2104) (rigor: small)
    const { piId, handoffId } = await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      const piFileId = mintUuidV7();
      const piFileSha = sha256Hex(Buffer.from(`pi-handoff-file-${runTag}`));
      await tx.query(
        `INSERT INTO tvastar.file_blob (
           id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
           capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
         )
         VALUES ($1::uuid, $2, 'application/pdf', 256, 'pi-verified.pdf', 9320, 9302, $3::bigint, true, $4::bigint, $5::bigint)`,
        [piFileId, piFileSha, storeId, vendorCompanyId, pmUserId],
      );
      const piPd = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.parsed_document (
           store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
           parser_kind_code, ai_run_id, status_code, extracted_json, confirmed_by, confirmed_at
         )
         VALUES ($1::bigint, $2::uuid, 9320, true, $3::bigint, 9810, NULL, 8730, '{}'::jsonb, $4::bigint, now())
         RETURNING id::text AS id`,
        [storeId, piFileId, vendorCompanyId, pmUserId],
      );
      const pi = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.po_advance_pi (
           store_id, vendor_company_id, status_code, source_file_id, parsed_document_id,
           pi_number, pi_amount_paise, tax_paise, requested_by
         )
         VALUES ($1::bigint, $2::bigint, 2101, $3::uuid, $4::bigint, $5, 60000000, 10800000, $6::bigint)
         RETURNING id::text AS id`,
        [storeId, vendorCompanyId, piFileId, piPd.rows[0]!.id, `PI-${runTag}`, pmUserId],
      );
      const ho = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.finance_tracker_handoff (
           idempotency_key, store_id, vendor_company_id, handoff_kind_code,
           subject_table, subject_id, status_code
         )
         VALUES ($1, $2::bigint, $3::bigint, $4::smallint, 'po_advance_pi', $5::bigint, $6::smallint)
         RETURNING id::text AS id`,
        [
          `fin:pi:${pi.rows[0]!.id}:${runTag}`,
          storeId,
          vendorCompanyId,
          FINANCE_HANDOFF_KIND.GC_ADVANCE_PI,
          pi.rows[0]!.id,
          FINANCE_HANDOFF_STATUS.QUEUED,
        ],
      );
      await tx.query(
        `UPDATE tvastar.po_advance_pi
            SET status_code = $2::smallint,
                finance_tracker_handoff_id = $3::bigint,
                version = version + 1
          WHERE id = $1::bigint`,
        [pi.rows[0]!.id, ADVANCE_PI_STATUS.VERIFIED_PASSED_TO_FINANCE, ho.rows[0]!.id],
      );
      return { piId: pi.rows[0]!.id, handoffId: ho.rows[0]!.id };
    });
    createdHandoffIds.push(handoffId);

    const pushedPayloads: unknown[] = [];
    const fakeFinance: FinanceTrackerAdapter = {
      mode: 'webhook',
      async pushHandoff(payload) {
        pushedPayloads.push(payload);
        return { outcome: 'accepted', externalTrackerRef: `FT-REF-${runTag}` };
      },
      async fetchStatus() {
        return {
          status: 'paid',
          utrRef: `UTR${runTag.toUpperCase()}`,
          paidOn: '2026-11-28',
          amountPaise: 60000000,
          taxPaise: 10800000,
        };
      },
    };

    const pushOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createFinanceHandoffPushJob({ adapter: fakeFinance, appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-11-28T12:10:00.000Z') },
    );
    expect(pushOutcome.status).toBe('completed');
    expect(pushedPayloads.length).toBeGreaterThanOrEqual(1);

    const syncOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createFinanceStatusSyncJob({ adapter: fakeFinance, appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-11-28T12:20:00.000Z') },
    );
    expect(syncOutcome.status).toBe('completed');

    const finAfter = await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      const ho = await tx.query<{ status_code: number; utr_ref: string | null }>(
        'SELECT status_code, utr_ref FROM tvastar.finance_tracker_handoff WHERE id = $1::bigint',
        [handoffId],
      );
      const pi = await tx.query<{ status_code: number }>(
        'SELECT status_code FROM tvastar.po_advance_pi WHERE id = $1::bigint',
        [piId],
      );
      const pr = await tx.query<{ amount_paise: string; payment_kind_code: number }>(
        'SELECT amount_paise::text AS amount_paise, payment_kind_code FROM tvastar.payment_record WHERE finance_tracker_handoff_id = $1::bigint',
        [handoffId],
      );
      return { ho: ho.rows[0], pi: pi.rows[0], pr: pr.rows[0] };
    });
    expect(finAfter.ho?.status_code).toBe(FINANCE_HANDOFF_STATUS.PAID_UTR_REFLECTED);
    expect(finAfter.ho?.utr_ref).toBe(`UTR${runTag.toUpperCase()}`);
    expect(finAfter.pi?.status_code).toBe(ADVANCE_PI_STATUS.PAID_UTR_REFLECTED);
    expect(finAfter.pr?.amount_paise).toBe('60000000');
    expect(finAfter.pr?.payment_kind_code).toBe(9571);

    // 5. Job 18: auth-purge deletes expired ephemeral rows and preserves active ones
    const { expiredOtpId, liveOtpId, expiredIdempId } = await withWorkerTx(
      poolA,
      { commercial: false },
      async (tx) => {
        const expOtp = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.auth_otp (user_id, code_hash, purpose_code, expires_at)
           VALUES ($1::bigint, $2, 9494, '2026-11-20T00:00:00Z')
           RETURNING id::text AS id`,
          [pmUserId, sha256Hex(Buffer.from(`exp-otp-${runTag}`))],
        );
        const keepOtp = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.auth_otp (user_id, code_hash, purpose_code, expires_at)
           VALUES ($1::bigint, $2, 9494, '2026-11-29T00:00:00Z')
           RETURNING id::text AS id`,
          [pmUserId, sha256Hex(Buffer.from(`live-otp-${runTag}`))],
        );
        const expIdemp = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.api_idempotency (user_id, idempotency_key, http_method, route_path, request_sha256, expires_at)
           VALUES ($1::bigint, $2, 'POST', '/api/v1/test', $3, '2026-11-20T00:00:00Z')
           RETURNING id::text AS id`,
          [pmUserId, `idemp-${runTag}`, sha256Hex(Buffer.from(`req-${runTag}`))],
        );
        return {
          expiredOtpId: expOtp.rows[0]!.id,
          liveOtpId: keepOtp.rows[0]!.id,
          expiredIdempId: expIdemp.rows[0]!.id,
        };
      },
    );
    createdOtpIds.push(expiredOtpId, liveOtpId);
    createdIdempotencyIds.push(expiredIdempId);

    const purgeOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createAuthPurgeJob(),
      { nowUtc: new Date('2026-11-28T21:00:00.000Z') },
    );
    expect(purgeOutcome.status).toBe('completed');
    const otpAfter = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.auth_otp WHERE id = ANY($1::bigint[])',
        [[expiredOtpId, liveOtpId]],
      ),
    );
    expect(otpAfter.rows.map((r) => r.id)).toEqual([liveOtpId]);

    // 6. Job 04: 22:05 IST daily update cutoff sweep (4404 miss + 3-consecutive-miss flag) (rigor: small)
    await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      const schedMv = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.master_version (
           kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason
         )
         VALUES (9707, $1, 1, 9007, now(), 'worker test schedule template')
         RETURNING id::text AS id`,
        [runTag],
      );
      await tx.query(
        `UPDATE tvastar.store
            SET construction_start_date = '2026-11-20', version = version + 1
          WHERE id = $1::bigint`,
        [storeId],
      );
      await tx.query(
        `INSERT INTO tvastar.schedule_activity (
           store_id, schedule_master_version_id, activity_code, phase, title,
           responsible_role_code, assigned_vendor_company_id,
           start_day, end_day, planned_start_date, planned_end_date,
           forecast_start_date, forecast_end_date, status_code, sort_order
         )
         VALUES ($1::bigint, $2::bigint, 'CIV-01', 'Civil', 'Flooring', 9016, $3::bigint, 1, 15, '2026-11-20', '2026-12-05', '2026-11-20', '2026-12-05', 4002, 1)`,
        [storeId, schedMv.rows[0]!.id, vendorCompanyId],
      );
      for (const priorDate of ['2026-11-26', '2026-11-27']) {
        await tx.query(
          `INSERT INTO tvastar.daily_update (
             store_id, report_date, vendor_company_id, status_code, source_kind_code,
             received_late, consecutive_miss_count
           )
           VALUES ($1::bigint, $2::date, $3::bigint, 4404, 9503, true, 1)`,
          [storeId, priorDate, vendorCompanyId],
        );
      }
    });

    const dailyOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createDailyUpdateCutoffJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-11-28T16:35:00.000Z') }, // 22:05 IST on 2026-11-28
    );
    expect(dailyOutcome.status).toBe('completed');
    if (dailyOutcome.status !== 'completed') throw new Error('expected completed');
    expect(dailyOutcome.result.missedUpdatesMarked).toBeGreaterThanOrEqual(1);
    expect(dailyOutcome.result.threeConsecutiveFlags).toBeGreaterThanOrEqual(1);

    const duAfter = await withWorkerTx(poolA, { commercial: false }, (tx) =>
      tx.query<{ status_code: number; consecutive_miss_count: number; received_late: boolean }>(
        `SELECT status_code, consecutive_miss_count, received_late
           FROM tvastar.daily_update
          WHERE store_id = $1::bigint AND report_date = '2026-11-28' AND vendor_company_id = $2::bigint`,
        [storeId, vendorCompanyId],
      ),
    );
    expect(duAfter.rows[0]?.status_code).toBe(DAILY_UPDATE_STATUS.MISSED);
    expect(duAfter.rows[0]?.consecutive_miss_count).toBe(3);
    expect(duAfter.rows[0]?.received_late).toBe(true);

    // 6. Job 19: orphan-s3-sweep strictly under tvastar/ with commercial=on RLS check
    //    MUST preserve committed is_commercial=true file_blob and delete ONLY true orphan!
    const commercialSha = sha256Hex(Buffer.from(`commercial-rate-card-${runTag}`));
    const orphanSha = sha256Hex(Buffer.from(`orphan-blob-${runTag}`));
    const commFileId = mintUuidV7();
    await withWorkerTx(poolA, { commercial: true }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.file_blob (
           id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
           capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
         )
         VALUES ($1::uuid, $2, 'application/pdf', 128, 'rc.pdf', 9311, 9302, $3::bigint, true, $4::bigint, $5::bigint)`,
        [commFileId, commercialSha, storeId, vendorCompanyId, pmUserId],
      );
    });

    const oldDate = new Date('2026-11-01T00:00:00.000Z');
    const deletedKeys: string[] = [];
    const fakeS3Objects: S3ListedObject[] = [
      { key: `tvastar/${commercialSha.slice(0, 2)}/${commercialSha}`, lastModified: oldDate, sizeBytes: 128 },
      { key: `tvastar/${orphanSha.slice(0, 2)}/${orphanSha}`, lastModified: oldDate, sizeBytes: 64 },
    ];
    const fakeStorage: OrphanSweepStorageAdapter = {
      async listByPrefix(prefix) {
        expect(prefix).toBe('tvastar/');
        return { objects: fakeS3Objects };
      },
      async deleteKeys(keys) {
        deletedKeys.push(...keys);
        return keys.length;
      },
    };

    const orphanOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createOrphanS3SweepJob({ s3Prefix: 'tvastar/', storage: fakeStorage }),
      { nowUtc: new Date('2026-11-28T21:30:00.000Z') },
    );
    expect(orphanOutcome.status).toBe('completed');
    if (orphanOutcome.status !== 'completed') throw new Error('expected completed');
    expect(orphanOutcome.result.commercialRlsVerified).toBe(true);
    expect(deletedKeys).toEqual([`tvastar/${orphanSha.slice(0, 2)}/${orphanSha}`]);
    expect(deletedKeys).not.toContain(`tvastar/${commercialSha.slice(0, 2)}/${commercialSha}`);

    // Foreign prefix fails fast with ERR_S3_PREFIX_VIOLATION
    const badPrefixOutcome = await runRegisteredJob(
      { pool: poolA, logger: noopWorkerLogger },
      createOrphanS3SweepJob({ s3Prefix: 'itam/', storage: fakeStorage }),
      { nowUtc: new Date('2026-11-28T21:35:00.000Z') },
    );
    expect(badPrefixOutcome.status).toBe('failed');
    if (badPrefixOutcome.status === 'failed') {
      expect(badPrefixOutcome.error).toBeInstanceOf(S3PrefixViolationError);
    }
  });
});
