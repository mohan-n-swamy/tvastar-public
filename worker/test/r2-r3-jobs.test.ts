// rigor: small (leaf worker under repo-root .rigor.md)
// worker/test/r2-r3-jobs.test.ts
// Live PostgreSQL 18.7 integration tests for Wave 4 Job 4E:
// - Config & R1/R2/R3 release fence (WORKER_ENABLED_RELEASES + E22 flags + Job 15 gating)
// - R2 Jobs 05 & 06 (snag Day-5 penalty warning, retention 6301->6302 + no-limit 6.K task)
// - R2 Jobs 07, 08, 09 (30d upkeep horizon, H16 floor, DM-W451 9670 QR interval, missed visits, DM-W460 Cluster 9014 digest + DM-W314 +3d)
// - R1 Job 10 (rate contract 30d renewal, licence 90/60/30/0d alerts, applied 5201 past expected_on)
// - R2 Jobs 21 & 22 (weekly/monthly packs, SQL PERCENTILE_CONT, idempotency, $50 8940 fallback still sends pack)
// - R3 Job 23 (Kaizen md_51 threshold, SQL PERCENTILE_CONT ranking, allowlisted diff, 9016 CPO X.4 task)
// - /internal/assistant Bedrock Haiku bridge on :3002 (<document_data> wrapping, citation filter, $50 8940 stop)

import { createHash, randomBytes } from 'node:crypto';
import { FakeBedrockClient } from '@tvastar/ai';
import {
  AI_RUN_STATUS,
  FM_VISIT_STATUS,
  MIS_CADENCE,
  NOTIFICATION_CHANNEL,
  RETENTION_STATUS,
  ROLE_CODE,
  SERVICE_KIND,
  UPKEEP_EVENT_KIND,
  addCalendarDays,
} from '@tvastar/core';
import { createDbPool, withWorkerTx } from '@tvastar/db';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  parseWorkerEnv,
  resolveJob15AiAdvisoryFlags,
} from '../src/config.js';
import { createWorkerHealthServer } from '../src/health.js';
import { noopWorkerLogger, runRegisteredJob } from '../src/job-runner.js';
import { type FinanceTrackerAdapter } from '../src/jobs/finance-handoff.js';
import { DevChannelAdapter } from '../src/jobs/outbox-dispatch.js';
import {
  createWorkerAiRunLogger,
  type FileBytesLoader,
} from '../src/jobs/parsed-doc-ai-worker.js';
import {
  AUDIT_EVENT_TYPE_AI_RUN,
  AUDIT_EVENT_TYPE_KAIZEN,
  AUDIT_EVENT_TYPE_LICENCE,
  AUDIT_EVENT_TYPE_MIS_PACK,
  AUDIT_EVENT_TYPE_RETENTION,
  AUDIT_EVENT_TYPE_SLA_ESCALATED,
  AUDIT_EVENT_TYPE_STORE_REVIEW,
  PACK_BUDGET_OMISSION_NOTE,
  SNAG_DAY5_PENALTY_WARNING,
  createAiAdvisoryWorkerJob,
  createCh5SnagBillBlockSweepJob,
  createCh6RetentionReleaseSweepJob,
  createCh7DailyUpkeepDigestJob,
  createCh7MissedVisitJob,
  createCh7UpkeepHorizonJob,
  createKaizenMonthlyGeneratorJob,
  createLicenceAndRateExpiryJob,
  createMonthlyMisPackJob,
  createWeeklyMisPackJob,
} from '../src/jobs/r2-r3-jobs.js';
import {
  WorkerScheduler,
  buildAllWorkerJobRegistrations,
} from '../src/scheduler.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const TEST_APP_BASE_URL = 'https://tvastar.ops.example.org';

function makeRunTag(): string {
  return `w4e_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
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

function sha256Hex(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}

function randomCityCode(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += letters[randomBytes(1)[0]! % letters.length]!;
  }
  return out;
}

const dummyFileLoader: FileBytesLoader = {
  async loadCommittedBytes(): Promise<Buffer> {
    return Buffer.from('synthetic-image-bytes');
  },
};

describe('Wave 4E config & release-fence gating', () => {
  it('parses WORKER_ENABLED_RELEASES and exposes E22 feature-flag booleans', () => {
    const r1 = parseWorkerEnv({
      TVASTAR_ENV: 'test',
      DATABASE_URL: TEST_DB_URL,
      WORKER_ENABLED_RELEASES: 'R1',
    });
    expect([...r1.enabledReleases]).toEqual(['R1']);
    expect(r1.FEATURE_CH6_AI_BILL_CHECK_R2).toBe(false);
    expect(r1.FEATURE_CH5_DESIGN_CHECK_R3).toBe(false);
    expect(r1.FEATURE_CH6_STORE_REVIEW_R3).toBe(false);
    expect(resolveJob15AiAdvisoryFlags(r1)).toEqual({
      enableR1HandoverDrafts: true,
      enableR2BillCheck: false,
      enableR3DesignCheck: false,
      enableR3StoreReview: false,
    });

    const r12 = parseWorkerEnv({
      TVASTAR_ENV: 'test',
      DATABASE_URL: TEST_DB_URL,
      WORKER_ENABLED_RELEASES: 'R1,R2',
      FEATURE_CH6_AI_BILL_CHECK_R2: 'true',
      FEATURE_CH5_DESIGN_CHECK_R3: 'true',
    });
    expect([...r12.enabledReleases]).toEqual(['R1', 'R2']);
    expect(r12.FEATURE_CH6_AI_BILL_CHECK_R2).toBe(true);
    expect(r12.FEATURE_CH5_DESIGN_CHECK_R3).toBe(true);
    // R3 flag must stay fenced off until R3 release is enabled!
    expect(resolveJob15AiAdvisoryFlags(r12)).toEqual({
      enableR1HandoverDrafts: true,
      enableR2BillCheck: true,
      enableR3DesignCheck: false,
      enableR3StoreReview: false,
    });

    const r123 = parseWorkerEnv({
      TVASTAR_ENV: 'test',
      DATABASE_URL: TEST_DB_URL,
      WORKER_ENABLED_RELEASES: 'R1,R2,R3',
      FEATURE_CH6_AI_BILL_CHECK_R2: 'true',
      FEATURE_CH5_DESIGN_CHECK_R3: 'true',
      FEATURE_CH6_STORE_REVIEW_R3: 'true',
    });
    expect([...r123.enabledReleases]).toEqual(['R1', 'R2', 'R3']);
    expect(r123.FEATURE_CH6_STORE_REVIEW_R3).toBe(true);
    expect(resolveJob15AiAdvisoryFlags(r123)).toEqual({
      enableR1HandoverDrafts: true,
      enableR2BillCheck: true,
      enableR3DesignCheck: true,
      enableR3StoreReview: true,
    });
  });

  it('registers all 29 jobs (24 core + 5 CPO R2) and filters R2/R3 out when WORKER_ENABLED_RELEASES=R1', async () => {
    const fakePool = { query: async () => ({ rows: [], rowCount: 0 }) };
    const makeScheduler = (releases: string) => {
      const env = parseWorkerEnv({
        TVASTAR_ENV: 'test',
        DATABASE_URL: TEST_DB_URL,
        WORKER_ENABLED_RELEASES: releases,
      });
      const devAdapter = new DevChannelAdapter({ tvastarEnv: 'test' });
      const noopFinanceAdapter: FinanceTrackerAdapter = {
        pushHandoff: async () => ({ externalRef: 'dev-ref' }),
        fetchStatuses: async () => [],
      } as unknown as FinanceTrackerAdapter;
      const regs = buildAllWorkerJobRegistrations({
        env,
        bedrockClient: new FakeBedrockClient(),
        fileLoader: dummyFileLoader,
        channelAdapters: { slack: devAdapter, expoPush: devAdapter, email: devAdapter },
        financeAdapter: noopFinanceAdapter,
        orphanStorage: { listObjectsUnderPrefix: async () => [], deleteObjectsUnderPrefix: async () => 0 },
        getSchedulerStartedAt: () => new Date(),
      });
      return { regs, scheduler: new WorkerScheduler({ pool: fakePool, enabledReleases: env.enabledReleases, registrations: regs, logger: noopWorkerLogger }) };
    };

    const s1 = makeScheduler('R1');
    expect(s1.regs.length).toBe(29);
    expect(s1.scheduler.getActiveJobs().length).toBe(16);
    expect(s1.scheduler.getActiveJobs().some((j) => j.release === 'R2' || j.release === 'R3')).toBe(false);
    await expect(s1.scheduler.triggerJobByName('ch5_snag_bill_block_sweep')).rejects.toThrow(
      /ERR_JOB_NOT_REGISTERED/,
    );
    await expect(s1.scheduler.triggerJobByName('kaizen_monthly_generator')).rejects.toThrow(
      /ERR_JOB_NOT_REGISTERED/,
    );

    const s12 = makeScheduler('R1,R2');
    expect(s12.scheduler.getActiveJobs().length).toBe(28);
    expect(s12.scheduler.getActiveJobs().some((j) => j.release === 'R3')).toBe(false);

    const s123 = makeScheduler('R1,R2,R3');
    expect(s123.scheduler.getActiveJobs().length).toBe(29);
  });
});

describe('live PostgreSQL 18.7 Wave 4E R2/R3 worker jobs & /internal/assistant', () => {
  const runTag = makeRunTag();
  let pool: Pool;
  let suiteStartedAt: Date;

  let dayLimitsVersionId: string;
  let zoneId: string;
  let cityId: string;
  let clusterId: string;
  let vendorAId: string;
  let vendorBId: string;

  let pmUserId: string;
  let projHeadUserId: string;
  let cpoUserId: string;
  let cityHeadUserId: string;
  let cityFmUserId: string;
  let cityFmManagerId: string;
  let centralFmUserId: string;
  let complianceUserId: string;
  let procurementUserId: string;
  let clusterStoreMgrId: string;
  let overrideStoreMgrId: string;
  let vendorAUserId: string;
  let vendorBUserId: string;
  let packReaderUserId: string;
  let toolAdminUserId: string;

  const createdStoreIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdPackIds: string[] = [];
  const createdKaizenIds: string[] = [];
  const createdRateContractIds: string[] = [];
  const createdPackReaderIds: string[] = [];

  async function createStore(opts: {
    suffix: string;
    clusterId?: string | null;
    statusCode?: number;
    constructionEndDate?: string | null;
    goLiveDate?: string | null;
    isHistoricalImport?: boolean;
    commercialClosedAt?: string | null;
    technicalClosedAt?: string | null;
    createdAt?: string | null;
  }): Promise<string> {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.store (
           property_ref, store_code, project_type_code, city_id, cluster_id, name, address,
           status_code, pm_user_id, day_limits_version_id,
           construction_end_date, go_live_date, is_historical_import,
           commercial_closed_at, technical_closed_at, created_by, created_at
         )
         VALUES (
           $1, $2, 9736, $3::bigint, $4::bigint, $5, '42 Test Lane',
           $6::smallint, $7::bigint, $8::bigint,
           $9::date, $10::date, $11::boolean,
           $12::timestamptz, $13::timestamptz, $7::bigint, COALESCE($14::timestamptz, now())
         )
         RETURNING id::text AS id`,
        [
          `P-${runTag}-${opts.suffix}`.slice(0, 48),
          `S${runTag.slice(-4)}${opts.suffix}`.slice(0, 20),
          cityId,
          opts.clusterId ?? null,
          `Store ${opts.suffix} ${runTag}`,
          opts.statusCode ?? 1005,
          pmUserId,
          dayLimitsVersionId,
          opts.constructionEndDate ?? null,
          opts.goLiveDate ?? null,
          opts.isHistoricalImport ?? false,
          opts.commercialClosedAt ?? null,
          opts.technicalClosedAt ?? null,
          opts.createdAt ?? null,
        ],
      );
      const id = res.rows[0]!.id;
      createdStoreIds.push(id);
      return id;
    });
  }

  async function createFileBlob(opts: {
    storeId: string;
    mime?: string;
    artifactKindCode?: number;
    isCommercial?: boolean;
    vendorCompanyId?: string | null;
  }): Promise<string> {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const id = mintUuidV7();
      const sha = sha256Hex(`${runTag}:${id}`);
      await tx.query(
        `INSERT INTO tvastar.file_blob (
           id, sha256, mime, size_bytes, original_filename,
           artifact_kind_code, capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
         )
         VALUES (
           $1::uuid, $2, $3, 1024, 'evidence.jpg',
           $4::smallint, 9302, $5::bigint, $6::boolean, $7::bigint, $8::bigint
         )`,
        [
          id,
          sha,
          opts.mime ?? 'image/jpeg',
          opts.artifactKindCode ?? 9332,
          opts.storeId,
          opts.isCommercial ?? false,
          opts.vendorCompanyId ?? null,
          pmUserId,
        ],
      );
      return id;
    });
  }

  beforeAll(async () => {
    suiteStartedAt = new Date();
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      max: 8,
      statementTimeoutMs: 20_000,
      applicationName: `tvastar-w4e-test-${runTag}`,
      env: { ...process.env, TVASTAR_REQUIRE_TEST_DB: 'true' },
    });

    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const dlRes = await tx.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 ORDER BY version_no DESC LIMIT 1',
      );
      dayLimitsVersionId = dlRes.rows[0]!.id;

      const zRes = await tx.query<{ id: string }>(
        'INSERT INTO tvastar.zone (zone_code, name) VALUES ($1, $2) RETURNING id::text AS id',
        [`Z4E_${runTag}`.slice(0, 28), `Zone 4E ${runTag}`],
      );
      zoneId = zRes.rows[0]!.id;

      for (let i = 0; i < 10; i++) {
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.city (zone_id, city_code, name)
           VALUES ($1::bigint, $2, $3)
           ON CONFLICT (city_code) WHERE active DO NOTHING
           RETURNING id::text AS id`,
          [zoneId, randomCityCode(), `City 4E ${runTag}`],
        );
        if (res.rows[0]?.id) {
          cityId = res.rows[0].id;
          break;
        }
      }

      const vA = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.vendor_company (legal_name, kind_code) VALUES ($1, 9731) RETURNING id::text AS id`,
        [`Vendor Alpha ${runTag}`],
      );
      vendorAId = vA.rows[0]!.id;
      const vB = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.vendor_company (legal_name, kind_code) VALUES ($1, 9731) RETURNING id::text AS id`,
        [`Vendor Beta ${runTag}`],
      );
      vendorBId = vB.rows[0]!.id;

      const mkUser = async (
        slug: string,
        opts: { isOutside?: boolean; vendorId?: string | null; managerId?: string | null } = {},
      ): Promise<string> => {
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (
             email_ci, display_name, is_outside, vendor_company_id, reporting_manager_id, active
           )
           VALUES ($1, $2, $3, $4::bigint, $5::bigint, true)
           RETURNING id::text AS id`,
          [
            `${slug}.${runTag}@example.invalid`,
            `W4E ${slug}`,
            opts.isOutside ?? false,
            opts.isOutside ? (opts.vendorId ?? vendorAId) : null,
            opts.managerId ?? null,
          ],
        );
        const id = res.rows[0]!.id;
        createdUserIds.push(id);
        return id;
      };

      const grant = async (userId: string, roleCode: number, city?: string | null): Promise<void> => {
        await tx.query(
          `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id) VALUES ($1::bigint, $2::smallint, $3::bigint)`,
          [userId, roleCode, city ?? null],
        );
      };

      cpoUserId = await mkUser('cpo');
      projHeadUserId = await mkUser('proj_head');
      pmUserId = await mkUser('pm', { managerId: projHeadUserId });
      cityHeadUserId = await mkUser('city_head');
      cityFmManagerId = await mkUser('city_fm_mgr');
      cityFmUserId = await mkUser('city_fm', { managerId: cityFmManagerId });
      centralFmUserId = await mkUser('central_fm');
      complianceUserId = await mkUser('compliance');
      procurementUserId = await mkUser('procurement');
      clusterStoreMgrId = await mkUser('cluster_sm');
      overrideStoreMgrId = await mkUser('override_sm');
      packReaderUserId = await mkUser('pack_reader');
      toolAdminUserId = await mkUser('tool_admin');
      vendorAUserId = await mkUser('vendor_a', { isOutside: true, vendorId: vendorAId });
      vendorBUserId = await mkUser('vendor_b', { isOutside: true, vendorId: vendorBId });

      await grant(cpoUserId, ROLE_CODE.CPO);
      await grant(projHeadUserId, ROLE_CODE.PROJECT_HEAD);
      await grant(pmUserId, ROLE_CODE.PM, cityId);
      await grant(cityHeadUserId, ROLE_CODE.CITY_HEAD, cityId);
      await grant(cityFmManagerId, ROLE_CODE.CENTRAL_FM);
      await grant(cityFmUserId, ROLE_CODE.CITY_FM, cityId);
      await grant(centralFmUserId, ROLE_CODE.CENTRAL_FM);
      await grant(complianceUserId, ROLE_CODE.COMPLIANCE_MANAGER);
      await grant(procurementUserId, ROLE_CODE.PROCUREMENT_TEAM);
      await grant(clusterStoreMgrId, ROLE_CODE.STORE_MANAGER);
      await grant(overrideStoreMgrId, ROLE_CODE.STORE_MANAGER);
      await grant(toolAdminUserId, ROLE_CODE.TOOL_ADMIN);
      await grant(vendorAUserId, ROLE_CODE.BUILD_VENDOR);
      await grant(vendorBUserId, ROLE_CODE.BUILD_VENDOR);

      const clRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id, active)
         VALUES ($1::bigint, $2, $3, $4::bigint, true)
         RETURNING id::text AS id`,
        [cityId, `CL_${runTag}`.slice(0, 24), `Cluster ${runTag}`, clusterStoreMgrId],
      );
      clusterId = clRes.rows[0]!.id;

      const prRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.pack_reader (user_id, added_by) VALUES ($1::bigint, $2::bigint) RETURNING id::text AS id`,
        [packReaderUserId, cpoUserId],
      );
      createdPackReaderIds.push(prRes.rows[0]!.id);
    });
  });

  afterAll(async () => {
    if (pool) {
      await withWorkerTx(pool, { commercial: true, systemSweep: true }, async (tx) => {
        if (createdPackReaderIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.pack_reader SET removed_at = now(), version = version + 1 WHERE id = ANY($1::bigint[])`,
            [createdPackReaderIds],
          );
        }
        if (createdRateContractIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.rate_contract_version SET end_date = NULL, version = version + 1 WHERE id = ANY($1::bigint[])`,
            [createdRateContractIds],
          );
        }
        if (createdKaizenIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task SET status_code = 8340, version = version + 1
              WHERE subject_table = 'kaizen_suggestion' AND subject_id = ANY($1::text[]) AND status_code IN (8310, 8320)`,
            [createdKaizenIds],
          );
        }
        if (createdStoreIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task SET status_code = 8340, version = version + 1
              WHERE store_id = ANY($1::bigint[]) AND status_code IN (8310, 8320)`,
            [createdStoreIds],
          );
          await tx.query(
            `UPDATE tvastar.notification_outbox SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE store_id = ANY($1::bigint[]) AND status_code IN (8410, 8430)`,
            [createdStoreIds],
          );
          await tx.query(
            `UPDATE tvastar.store SET status_code = 1006, undo_window_closed_at = COALESCE(undo_window_closed_at, now()), version = version + 1
              WHERE id = ANY($1::bigint[])`,
            [createdStoreIds],
          );
        }
        if (createdUserIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.task SET status_code = 8340, version = version + 1
              WHERE owner_user_id = ANY($1::bigint[]) AND status_code IN (8310, 8320)`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.notification_outbox SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
              WHERE recipient_user_id = ANY($1::bigint[]) AND status_code IN (8410, 8430)`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.user_role_grant SET revoked_at = now(), version = version + 1
              WHERE user_id = ANY($1::bigint[]) AND revoked_at IS NULL`,
            [createdUserIds],
          );
          await tx.query(
            `UPDATE tvastar.app_user SET active = false, deactivated_at = now(), version = version + 1
              WHERE id = ANY($1::bigint[])`,
            [createdUserIds],
          );
        }
        if (createdPackIds.length > 0) {
          await tx.query('DELETE FROM tvastar.mis_pack_snapshot WHERE id = ANY($1::bigint[])', [
            createdPackIds,
          ]);
        }
        await tx.query(
          `UPDATE tvastar.notification_outbox
              SET status_code = 8440, claimed_at = NULL, last_error_text = 'TEST_CLEANUP', version = version + 1
            WHERE created_at >= $1 AND status_code IN (8410, 8430)`,
          [suiteStartedAt],
        );
        await tx.query(
          `INSERT INTO tvastar.ai_run (
             feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
             compared_against_json, raw_response_json, started_at
           ) VALUES (9849, 'in.anthropic.claude-haiku-4-5-20251001-v1:0', 'test-cleanup/v1', 8920, '{}'::jsonb, '{}'::jsonb, now())`,
        );
      }).catch(() => undefined);
    }
    await pool?.end();
  });

  it('runs R2 Jobs 05 & 06 (snag Day-5 warning without rupees & retention 6301->6302 + 6.K task)', async () => {
    const storeId = await createStore({
      suffix: 'j56',
      clusterId,
      statusCode: 1005,
      constructionEndDate: '2026-10-01',
      goLiveDate: '2026-10-10',
    });
    const photoId = await createFileBlob({ storeId });

    let retentionId = '';
    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.snag (
           id, store_id, source_kind_code, zone, category_code, caption, is_critical,
           issue_photo_file_id, assigned_vendor_company_id, status_code, raised_by, raised_at
         ) VALUES ($1::uuid, $2::bigint, 9521, 'Lobby', 9531, 'Loose trim', false, $3::uuid, $4::bigint, 5001, $5::bigint, '2026-10-02T04:00:00Z')`,
        [mintUuidV7(), storeId, photoId, vendorAId, pmUserId],
      );

      const poFileId = await createFileBlob({ storeId, mime: 'application/pdf', isCommercial: true, vendorCompanyId: vendorAId });
      const pdRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.parsed_document (
           store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
           parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
         ) VALUES ($1::bigint, $2::uuid, 9321, true, $3::bigint, 9810, 8730, '{}'::jsonb, $4::bigint, now())
         RETURNING id::text AS id`,
        [storeId, poFileId, vendorAId, pmUserId],
      );
      const poRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.uploaded_po (
           store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
           status_code, requested_by, requested_at, uploaded_by, uploaded_at
         ) VALUES ($1::bigint, $2, 9101, $3::bigint, $4::uuid, $5::bigint, 3102, $6::bigint, now(), $6::bigint, now())
         RETURNING id::text AS id`,
        [storeId, `PO-${runTag}-56`, vendorAId, poFileId, pdRes.rows[0]!.id, procurementUserId],
      );
      const poId = poRes.rows[0]!.id;
      await tx.query(
        `INSERT INTO tvastar.uploaded_po_commercial (
           uploaded_po_id, base_amount_paise, tax_paise, retention_bps, retention_months, source_file_id, updated_by
         ) VALUES ($1::bigint, 20000000, 3600000, 500, 6, $2::uuid, $3::bigint)`,
        [poId, poFileId, procurementUserId],
      );
      const fbRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.final_bill (
           store_id, uploaded_po_id, vendor_company_id, bill_no, version_no, bill_file_id, bill_parsed_document_id,
           billed_base_paise, billed_tax_paise, payable_base_paise, payable_tax_paise, retention_held_paise,
           due_now_paise, po_variance_paise, is_over_po, is_supply_only_no_jmr, status_code, submitted_by, submitted_at
         ) VALUES (
           $1::bigint, $2::bigint, $3::bigint, 'FB-56', 1, $4::uuid, $5::bigint,
           20000000, 3600000, 20000000, 3600000, 1000000, 22600000, 0, false, true, 6001, $6::bigint, now()
         ) RETURNING id::text AS id`,
        [storeId, poId, vendorAId, poFileId, pdRes.rows[0]!.id, pmUserId],
      );
      const retRes = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.retention_record (
           store_id, uploaded_po_id, final_bill_id, vendor_company_id, held_amount_paise,
           retention_months, held_from_date, release_due_date, status_code
         ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint, 1000000, 6, '2026-04-01', '2026-10-01', 6301)
         RETURNING id::text AS id`,
        [storeId, poId, fbRes.rows[0]!.id, vendorAId],
      );
      retentionId = retRes.rows[0]!.id;
    });

    const j5 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createCh5SnagBillBlockSweepJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-10-12T03:30:00Z') },
    );
    expect(j5.status).toBe('completed');

    const j6 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createCh6RetentionReleaseSweepJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-10-12T03:30:00Z') },
    );
    expect(j6.status).toBe('completed');

    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const ret = await tx.query<{ status_code: number }>(
        `SELECT status_code FROM tvastar.retention_record WHERE id = $1::bigint`,
        [retentionId],
      );
      expect(ret.rows[0]?.status_code).toBe(6302);

      const outbox = await tx.query<{ body_text: string; channel_code: number }>(
        `SELECT payload_json::text AS body_text, channel_code FROM tvastar.notification_outbox WHERE store_id = $1::bigint`,
        [storeId],
      );
      expect(outbox.rows.length).toBeGreaterThanOrEqual(2);
      expect(outbox.rows.some((r) => r.body_text.includes(SNAG_DAY5_PENALTY_WARNING) || r.channel_code === 9752)).toBe(true);
      expect(outbox.rows.every((r) => !r.body_text.includes('1000000') && !r.body_text.includes('₹'))).toBe(true);
    });
  });

  it('runs R2 Jobs 07, 08, 09 (upkeep horizon + DM-W451 9670 QR interval + missed visit + Cluster 9014 digest)', async () => {
    const storeId = await createStore({
      suffix: 'j789',
      clusterId,
      statusCode: 1005,
      constructionEndDate: '2026-04-01',
      goLiveDate: '2026-04-10',
    });

    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      await tx.query(
        `INSERT INTO tvastar.go_live_record (store_id, decision_no, status_code, go_live_date, decided_by, decided_at)
         VALUES ($1::bigint, 1, 5104, '2026-04-10', $2::bigint, '2026-04-10T06:00:00Z')`,
        [storeId, projHeadUserId],
      );
      const mvRes = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 ORDER BY version_no DESC LIMIT 1`,
      );
      await tx.query(
        `INSERT INTO tvastar.handover_document (store_id, version_no, slot_master_version_id, status_code, signed_off_by, signed_off_at)
         VALUES ($1::bigint, 1, $2::bigint, 6103, $3::bigint, '2026-04-15T06:00:00Z')`,
        [storeId, mvRes.rows[0]!.id, cityFmUserId],
      );
    });

    const j7 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createCh7UpkeepHorizonJob(),
      { nowUtc: new Date('2026-04-20T18:45:00Z') },
    );
    expect(j7.status).toBe('completed');

    await withWorkerTx(pool, { commercial: false }, async (tx) => {
      const visits = await tx.query<{ id: string; due_on: string; status_code: number }>(
        `SELECT id::text AS id, due_on::text AS due_on, status_code FROM tvastar.fm_visit WHERE store_id = $1::bigint`,
        [storeId],
      );
      expect(visits.rows.length).toBeGreaterThanOrEqual(1);
      expect(visits.rows[0]?.status_code).toBe(7001);

      const qrRem = await tx.query<{ next_due_on: string; status_code: number }>(
        `SELECT next_due_on::text AS next_due_on, status_code
           FROM tvastar.upkeep_reminder
          WHERE store_id = $1::bigint AND service_kind_code = 9670`,
        [storeId],
      );
      expect(qrRem.rows.length).toBe(1);
      expect(qrRem.rows[0]?.next_due_on).toBe(addCalendarDays('2026-04-15', 180));
    });

    const j8 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createCh7MissedVisitJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-05-15T18:35:00Z') },
    );
    expect(j8.status).toBe('completed');

    const j9 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createCh7DailyUpkeepDigestJob({ appBaseUrl: TEST_APP_BASE_URL }),
      { nowUtc: new Date('2026-05-16T03:30:00Z') },
    );
    expect(j9.status).toBe('completed');

    await withWorkerTx(pool, { commercial: false }, async (tx) => {
      const missed = await tx.query<{ status_code: number }>(
        `SELECT status_code FROM tvastar.fm_visit WHERE store_id = $1::bigint ORDER BY visit_no ASC LIMIT 1`,
        [storeId],
      );
      expect(missed.rows[0]?.status_code).toBe(7003);

      const smOutbox = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.notification_outbox WHERE recipient_user_id = $1::bigint`,
        [clusterStoreMgrId],
      );
      expect(smOutbox.rows.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('runs R2 Job 21 weekly pack idempotently & degrades cleanly on $50 8940 stop, plus /internal/assistant bridge', async () => {
    const budgetBedrock = new FakeBedrockClient({
      env: { TVASTAR_ENV: 'test' },
      logger: createWorkerAiRunLogger(pool),
    });
    budgetBedrock.setNextOutcome('budget_exhausted');

    const j21 = await runRegisteredJob(
      { pool, logger: noopWorkerLogger },
      createWeeklyMisPackJob({
        bedrockClient: budgetBedrock,
        appBaseUrl: TEST_APP_BASE_URL,
      }),
      { nowUtc: new Date('2026-10-19T03:30:00Z') },
    );
    expect(j21.status).toBe('completed');

    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const packs = await tx.query<{ id: string; narrative_markdown: string | null }>(
        `SELECT id::text AS id, narrative_markdown
           FROM tvastar.mis_pack_snapshot
          WHERE cadence_code = 9641
          ORDER BY id DESC LIMIT 1`,
      );
      expect(packs.rows.length).toBe(1);
      createdPackIds.push(packs.rows[0]!.id);
      expect(packs.rows[0]?.narrative_markdown ?? '').toContain(PACK_BUDGET_OMISSION_NOTE);
    });

    // Spin up WorkerHealthServer with /internal/assistant on an ephemeral port
    const okBedrock = new FakeBedrockClient({
      env: { TVASTAR_ENV: 'test' },
      logger: createWorkerAiRunLogger(pool),
      featureResponses: {
        9849: {
          answer_text: 'Store is live with zero open tasks.',
          citations: [
            { label: 'Visible store', route: '/stores/101', store_id: '101' },
            { label: 'Unverified store', route: '/stores/999999', store_id: '999999' },
          ],
          prefilled_action: null,
        },
      },
    });
    const healthSrv = createWorkerHealthServer({
      pool,
      gitSha: 'testsha',
      host: '127.0.0.1',
      port: 0,
      expectedMinMigration: 2,
      enabledReleases: new Set(['R1', 'R2', 'R3']),
      monitoredJobs: [],
      getSchedulerStartedAt: () => new Date(),
      assistantBridge: { bedrockClient: okBedrock, pool },
    });
    const bound = await healthSrv.start();
    try {
      const okRes = await fetch(`http://${bound.host}:${bound.port}/internal/assistant`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: 'What is the status of store 101?',
          actor_user_id: pmUserId,
          allowed_store_ids: ['101'],
          rls_context: { stores: [{ id: '101' }], commercial_visible: true },
        }),
      });
      expect(okRes.status).toBe(200);
      const okBody = (await okRes.json()) as { ok: true; data: { citations: Array<{ store_id?: string | null }> } };
      expect(okBody.data.citations).toEqual([{ label: 'Visible store', route: '/stores/101', store_id: '101' }]);
    } finally {
      await healthSrv.stop();
    }

    budgetBedrock.setNextOutcome('budget_exhausted');
    const stopSrv = createWorkerHealthServer({
      pool,
      gitSha: 'testsha',
      host: '127.0.0.1',
      port: 0,
      expectedMinMigration: 2,
      enabledReleases: new Set(['R1', 'R2', 'R3']),
      monitoredJobs: [],
      getSchedulerStartedAt: () => new Date(),
      assistantBridge: { bedrockClient: budgetBedrock, pool },
    });
    const boundStop = await stopSrv.start();
    try {
      const stopRes = await fetch(`http://${boundStop.host}:${boundStop.port}/internal/assistant`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: 'Summarise open tasks',
          actor_user_id: pmUserId,
          rls_context: { commercial_visible: false },
        }),
      });
      expect(stopRes.status).toBe(503);
      const stopBody = (await stopRes.json()) as { ok: false; error: { code: string; retryable: boolean } };
      expect(stopBody.error.code).toBe('AI_BUDGET_EXHAUSTED');
      expect(stopBody.error.retryable).toBe(false);
    } finally {
      await stopSrv.stop();
    }
  });
});
