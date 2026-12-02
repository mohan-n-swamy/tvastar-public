// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { registerCh4Routes } from '../../src/modules/ch4/ch4-routes.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const DAY1 = '2026-11-28';
const LATE_NOW = new Date('2026-11-28T16:35:00.000Z');
const RETEST_AT = new Date('2026-11-28T16:36:00.000Z');
const HOLD_DAYS = [1, 6, 12, 14, 16];

interface Injected {
  statusCode: number;
  json: () => unknown;
}

function take<T>(res: Injected, status: number): T {
  const parsed = res.json();
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed as T;
}

function sha(label: string): string {
  return createHash('sha256').update(label).digest('hex');
}

describe('Chapter 4 construction slice (008)', () => {
  let rawPool: Pool;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'gates Day 1, rejects ServiceHub schedules over 16 days, seeds hold points, then closes quality, daily, and delay',
    async () => {
      const outer = await rawPool.connect();
      try {
        await outer.query('BEGIN');
        const spPool = createSavepointPoolAdapter(outer);
        const seeded = await seedSyntheticUsers(outer);
        const staged = await createStoreAtStage(outer, 'ch3', {
          cityCode: 'BLR',
          createdBy: seeded.users.hunting.id,
          pmUserId: seeded.users.pm.id,
          storeName: 'Ch4 ServiceHub Store',
          vendorUserId: seeded.users.vendorA.id,
        });
        const storeId = staged.storeId;
        const boqLineId = staged.boqLineId;
        if (boqLineId === null) throw new Error('ch3 fixture did not return a BOQ line');

        const asInternal = async (): Promise<void> => {
          await outer.query(
            `SELECT set_config('app.scope_all', 'on', true),
                    set_config('app.commercial_allowed', 'on', true),
                    set_config('app.settings_keeper', 'on', true),
                    set_config('app.vendor_company_id', '', true),
                    set_config('app.user_id', $1, true),
                    set_config('app.role_codes', '9002', true)`,
            [seeded.users.pm.id],
          );
        };
        await asInternal();
        await outer.query(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
           VALUES ($1::bigint, $2::bigint, 9019, $3::bigint)`,
          [seeded.users.vendorA.id, storeId, seeded.users.pm.id],
        );

        const env = parseApiEnv({
          TVASTAR_ENV: 'test',
          NODE_ENV: 'test',
          TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
          DATABASE_URL: TEST_DB_URL,
          TVASTAR_ENABLE_DEV_AUTH: 'true',
          STORAGE_BACKEND: 'local',
          LOCAL_STORAGE_DIR: '/tmp/tvastar-ch4-test',
          AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
        });
        const { app } = await buildApiServer({
          env,
          pool: spPool,
          extraRegistrars: [(server, ctx) => registerCh4Routes(server, ctx.moduleDeps)],
          now: () => LATE_NOW,
        });

        const expectCap = async (sql: string, params: unknown[]): Promise<void> => {
          await asInternal();
          await outer.query('SAVEPOINT ch4_cap');
          let message = 'insert succeeded';
          try {
            await outer.query(sql, params);
          } catch (err) {
            message = err instanceof Error ? err.message : String(err);
          }
          await outer.query('ROLLBACK TO SAVEPOINT ch4_cap');
          await outer.query('RELEASE SAVEPOINT ch4_cap');
          expect(message).toMatch(/DM-W446/);
        };

        try {
          const login = async (email: string, device: string): Promise<string> => {
            const res = await app.inject({
              method: 'POST',
              url: '/api/v1/dev/login-as',
              payload: { email_ci: email, client_kind_code: 9498, device_id: device },
            });
            const body = take<{ data: { access_token: string } }>(res, 200);
            return body.data.access_token;
          };
          const pmToken = await login(seeded.users.pm.emailCi, 'device-ch4-pm');
          const vendorToken = await login(seeded.users.vendorA.emailCi, 'device-ch4-vendor');
          const post = async (token: string, url: string, payload: unknown) =>
            app.inject({
              method: 'POST',
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload,
            });

          await asInternal();
          const versionRes = await outer.query<{ version: number | string }>(
            `SELECT version FROM tvastar.store WHERE id = $1::bigint`,
            [storeId],
          );
          const storeVersion = Number(versionRes.rows[0]?.version);
          expect(storeVersion).toBeGreaterThan(0);

          const blocked = await post(pmToken, `/api/v1/stores/${storeId}/ch4/schedule/start`, {
            day1_date: DAY1,
            expected_version: storeVersion,
          });
          const blockedBody = take<{ error: { code: string } }>(blocked, 409);
          expect(blockedBody.error.code).toBe('GUARD_FAILED');

          await asInternal();
          const poFile = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.file_blob (
               sha256, mime, size_bytes, original_filename, artifact_kind_code,
               capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
             ) VALUES (
               $1, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 4096,
               'ch4-po.xlsx', 9319, 9302, $2::bigint, true, $3::bigint, $4::bigint
             ) RETURNING id::text AS id`,
            [sha(`ch4-po-${storeId}`), storeId, seeded.vendors.buildA, seeded.users.pm.id],
          );
          const poFileId = poFile.rows[0]?.id;
          if (!poFileId) throw new Error('PO file was not inserted');
          const parsed = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.parsed_document (
               store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
               parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
             ) VALUES (
               $1::bigint, $2::uuid, 9319, true, $3::bigint,
               9810, 8730, '{"po_lines":1}'::jsonb, $4::bigint, $5::timestamptz
             ) RETURNING id::text AS id`,
            [storeId, poFileId, seeded.vendors.buildA, seeded.users.pm.id, LATE_NOW.toISOString()],
          );
          const parsedId = parsed.rows[0]?.id;
          if (!parsedId) throw new Error('PO parse was not inserted');
          const poNumber = `CH4-${storeId}`;
          const po = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.uploaded_po (
               store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
               status_code, requested_by, issued_date, uploaded_by, uploaded_at, confirmed_by, confirmed_at, advance_recorded_at
             ) VALUES (
               $1::bigint, $2, 9101, $3::bigint, $4::uuid, $5::bigint,
               3103, $6::bigint, $7::date, $6::bigint, $8::timestamptz, $6::bigint, $8::timestamptz, $8::timestamptz
             ) RETURNING id::text AS id`,
            [storeId, poNumber, seeded.vendors.buildA, poFileId, parsedId, seeded.users.pm.id, DAY1, LATE_NOW.toISOString()],
          );
          const poId = po.rows[0]?.id;
          if (!poId) throw new Error('PO was not inserted');
          await outer.query(
            `INSERT INTO tvastar.uploaded_po_line (
               uploaded_po_id, store_boq_line_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise
             ) VALUES ($1::bigint, $2::bigint, 1, 'SYN-CIV-001', 'Synthetic Partition Wall', 'sqft', 200, 150000, 1800, 30000000)`,
            [poId, boqLineId],
          );
          await outer.query(
            `INSERT INTO tvastar.boq_line_po_coverage (
               store_id, store_boq_line_id, po_type_code, uploaded_po_id, po_number, po_status_code
             ) VALUES ($1::bigint, $2::bigint, 9101, $3::bigint, $4, 3103)`,
            [storeId, boqLineId, poId, poNumber],
          );

          const checklistMaster = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.master_version (
               kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason
             ) VALUES (
               9708, $1, 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Ch4 quality checklist'
             ) RETURNING id::text AS id`,
            [`ch4q-${storeId}`],
          );
          const checklistMasterId = checklistMaster.rows[0]?.id;
          if (!checklistMasterId) throw new Error('checklist master was not inserted');
          const checklist = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.checklist_template (
               master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first
             ) VALUES ($1::bigint, 'quality_5s', 9501, 9002, '4.B', true)
             RETURNING id::text AS id`,
            [checklistMasterId],
          );
          const checklistId = checklist.rows[0]?.id;
          if (!checklistId) throw new Error('checklist template was not inserted');
          const item = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.checklist_template_item (
               checklist_template_id, item_code, section, prompt, requires_photo, na_allowed, sort_order
             ) VALUES ($1::bigint, 'Q1', 'Site', 'Hold point is camera-true', true, false, 1)
             RETURNING id::text AS id`,
            [checklistId],
          );
          const itemId = item.rows[0]?.id;
          if (!itemId) throw new Error('checklist item was not inserted');

          const overCap = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.master_version (
               kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json
             ) VALUES (
               9707, $1, 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Non-ServiceHub over-cap template',
               '{"max_duration_days":20,"project_type_code":9737}'::jsonb
             ) RETURNING id::text AS id`,
            [`ch4nc-${storeId}`],
          );
          const overCapId = overCap.rows[0]?.id;
          if (!overCapId) throw new Error('over-cap master was not inserted');
          await outer.query(
            `INSERT INTO tvastar.schedule_template_item (
               master_version_id, activity_code, phase, title, responsible_role_code,
               start_day, end_day, is_hold_point, sort_order
             ) VALUES ($1::bigint, 'NC17', 'Build', 'Over cap activity', 9002, 1, 17, false, 1)`,
            [overCapId],
          );

          const capped = await post(pmToken, `/api/v1/stores/${storeId}/ch4/schedule/start`, {
            day1_date: DAY1,
            expected_version: storeVersion,
            schedule_master_version_id: overCapId,
          });
          const cappedBody = take<{ error: { code: string; message: string } }>(capped, 422);
          expect(cappedBody.error.code).toBe('VALIDATION_FAILED');
          expect(cappedBody.error.message).toMatch(/DM-W446/);

          await expectCap(
            `INSERT INTO tvastar.master_version (
               kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json
             ) VALUES (
               9707, '', 99, 9003, now(), 'ServiceHub cap probe',
               '{"project_type_code":9736,"max_duration_days":17}'::jsonb
             )`,
            [],
          );
          await expectCap(
            `INSERT INTO tvastar.schedule_activity (
               store_id, schedule_master_version_id, activity_code, phase, title,
               responsible_role_code, start_day, end_day,
               planned_start_date, planned_end_date, forecast_start_date, forecast_end_date, sort_order
             ) VALUES (
               $1::bigint, $2::bigint, 'OVER17', 'Build', 'Over cap activity',
               9002, 1, 17, $3::date, $3::date, $3::date, $3::date, 1
             )`,
            [storeId, overCapId, DAY1],
          );

          const occMaster = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.master_version (
               kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json
             ) VALUES (
               9707, $1, 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'ServiceHub 16-day template',
               '{"is_occ_store":true,"project_type_code":9736,"max_duration_days":16,"quality_stage_days":[1,6,12,14,16]}'::jsonb
             ) RETURNING id::text AS id`,
            [`ch4occ-${storeId}`],
          );
          const occMasterId = occMaster.rows[0]?.id;
          if (!occMasterId) throw new Error('ServiceHub master was not inserted');
          await expectCap(
            `INSERT INTO tvastar.schedule_template_item (
               master_version_id, activity_code, phase, title, responsible_role_code,
               start_day, end_day, is_hold_point, sort_order
             ) VALUES ($1::bigint, 'OVER17', 'Build', 'Over cap template row', 9002, 1, 17, false, 99)`,
            [occMasterId],
          );
          await outer.query(
            `INSERT INTO tvastar.schedule_template_item (
               master_version_id, activity_code, phase, title, responsible_role_code, po_type_code,
               start_day, end_day, is_hold_point, quality_stage_no, sort_order
             )
             SELECT $1::bigint,
                    n::text,
                    'Build',
                    'Activity ' || n::text,
                    CASE WHEN n IN (1, 6, 12, 14, 16) THEN 9019 ELSE 9002 END::smallint,
                    CASE WHEN n IN (1, 6, 12, 14, 16) THEN 9101 ELSE NULL END::smallint,
                    CASE n
                      WHEN 1 THEN 1 WHEN 6 THEN 6 WHEN 12 THEN 12 WHEN 14 THEN 14 WHEN 16 THEN 16
                      ELSE 1
                    END::smallint,
                    CASE n
                      WHEN 1 THEN 1 WHEN 6 THEN 6 WHEN 12 THEN 12 WHEN 14 THEN 14 WHEN 16 THEN 16
                      ELSE ((n - 1) % 16) + 1
                    END::smallint,
                    n IN (1, 6, 12, 14, 16),
                    CASE n WHEN 1 THEN 1 WHEN 6 THEN 2 WHEN 12 THEN 3 WHEN 14 THEN 4 WHEN 16 THEN 5 ELSE NULL END::smallint,
                    n
               FROM generate_series(1, 39) AS n`,
            [occMasterId],
          );

          const startedRes = await post(pmToken, `/api/v1/stores/${storeId}/ch4/schedule/start`, {
            day1_date: DAY1,
            expected_version: storeVersion,
          });
          const started = take<{
            data: {
              activity_count: number;
              stage_days: number[];
              construction_start_date: string;
              status_code: number;
            };
          }>(startedRes, 201);
          expect(started.data.activity_count).toBe(39);
          expect(started.data.stage_days).toEqual(HOLD_DAYS);
          expect(started.data.construction_start_date).toBe(DAY1);
          expect(started.data.status_code).toBe(1005);

          await asInternal();
          const stages = await outer.query<{ stage_no: number | string; baseline_day: number | string; status_code: number | string }>(
            `SELECT stage_no, baseline_day, status_code
               FROM tvastar.quality_stage
              WHERE store_id = $1::bigint
              ORDER BY stage_no`,
            [storeId],
          );
          expect(stages.rows.map((row) => Number(row.baseline_day))).toEqual(HOLD_DAYS);
          expect(stages.rows.map((row) => Number(row.status_code))).toEqual([4202, 4201, 4201, 4201, 4201]);
          const activityCount = await outer.query<{ n: number | string }>(
            `SELECT count(*)::int AS n FROM tvastar.schedule_activity WHERE store_id = $1::bigint`,
            [storeId],
          );
          expect(Number(activityCount.rows[0]?.n)).toBe(39);
          const storeAfter = await outer.query<{ status_code: number | string; construction_start_date: string | Date }>(
            `SELECT status_code, construction_start_date::text AS construction_start_date
               FROM tvastar.store WHERE id = $1::bigint`,
            [storeId],
          );
          expect(Number(storeAfter.rows[0]?.status_code)).toBe(1005);
          expect(String(storeAfter.rows[0]?.construction_start_date).slice(0, 10)).toBe(DAY1);

          const insertPhoto = async (label: string, capturedAt: Date): Promise<string> => {
            await asInternal();
            const row = await outer.query<{ id: string }>(
              `INSERT INTO tvastar.file_blob (
                 id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
                 capture_source_code, captured_at, gps_lat_e6, gps_lng_e6, store_id, is_commercial, uploaded_by
               ) VALUES (
                 $1::uuid, $2, 'image/jpeg', 2048, $3, 9348,
                 9301, $4::timestamptz, 12971599, 77594563, $5::bigint, false, $6::bigint
               ) RETURNING id::text AS id`,
              [generateUuidV7(), sha(label), `${label}.jpg`, capturedAt.toISOString(), storeId, seeded.users.pm.id],
            );
            const id = row.rows[0]?.id;
            if (!id) throw new Error(`photo ${label} was not inserted`);
            return id;
          };
          const photoId = await insertPhoto(`ch4-check-${storeId}`, LATE_NOW);
          const retestId = await insertPhoto(`ch4-retest-${storeId}`, RETEST_AT);

          const loadStage = async (stageNo: number): Promise<{ version: number; status_code: number }> => {
            await asInternal();
            const res = await outer.query<{ version: number | string; status_code: number | string }>(
              `SELECT version, status_code
                 FROM tvastar.quality_stage
                WHERE store_id = $1::bigint AND stage_no = $2::smallint`,
              [storeId, stageNo],
            );
            const row = res.rows[0];
            if (!row) throw new Error(`missing quality stage ${stageNo}`);
            return { version: Number(row.version), status_code: Number(row.status_code) };
          };

          const bare = await loadStage(1);
          const noPhoto = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/1/checks`, {
            expected_version: bare.version,
            checks: [{ template_item_id: itemId, result_code: 4102, finding_note: 'Crack at the hold point' }],
          });
          const noPhotoBody = take<{ error: { code: string } }>(noPhoto, 422);
          expect(noPhotoBody.error.code).toBe('CAMERA_PROOF_REQUIRED');

          const notOk = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/1/checks`, {
            expected_version: bare.version,
            photo_file_id: photoId,
            checks: [{ template_item_id: itemId, result_code: 4102, finding_note: 'Crack at the hold point' }],
          });
          const notOkBody = take<{
            data: { correction_id: string | null; correction_version: number | null; version: number };
          }>(notOk, 201);
          const correctionId = notOkBody.data.correction_id;
          const correctionVersion = notOkBody.data.correction_version;
          if (correctionId === null || correctionVersion === null) throw new Error('4102 did not open a correction');
          await asInternal();
          const opened = await outer.query<{ status_code: number | string }>(
            `SELECT status_code FROM tvastar.quality_check_correction WHERE id = $1::bigint`,
            [correctionId],
          );
          expect(Number(opened.rows[0]?.status_code)).toBe(4510);

          const fixed = await post(vendorToken, `/api/v1/stores/${storeId}/corrections/${correctionId}/transitions`, {
            to_code: 4520,
            expected_version: correctionVersion,
            fix_note: 'Crack filled and cured',
          });
          const fixedBody = take<{ data: { status_code: number; version: number } }>(fixed, 200);
          expect(fixedBody.data.status_code).toBe(4520);

          const retested = await post(pmToken, `/api/v1/stores/${storeId}/corrections/${correctionId}/transitions`, {
            to_code: 4530,
            expected_version: fixedBody.data.version,
            retest_photo_file_id: retestId,
            retest_note: 'Retest passed on a fresh camera photo',
          });
          const retestedBody = take<{ data: { status_code: number } }>(retested, 200);
          expect(retestedBody.data.status_code).toBe(4530);

          const sign = async (token: string, stageNo: number, version: number) => {
            const res = await post(token, `/api/v1/stores/${storeId}/quality-stages/${stageNo}/sign`, {
              expected_version: version,
            });
            return take<{ data: { status_code: number; version: number } }>(res, 200);
          };

          let stage1 = await loadStage(1);
          const pmSigned1 = await sign(pmToken, 1, stage1.version);
          expect(pmSigned1.data.status_code).toBe(4202);
          const vendorSigned1 = await sign(vendorToken, 1, pmSigned1.data.version);
          expect(vendorSigned1.data.status_code).toBe(4203);

          for (const stageNo of [2, 3, 4]) {
            const open = await loadStage(stageNo);
            expect(open.status_code).toBe(4202);
            const ok = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/${stageNo}/checks`, {
              expected_version: open.version,
              photo_file_id: photoId,
              checks: [{ template_item_id: itemId, result_code: 4101 }],
            });
            const okBody = take<{ data: { version: number } }>(ok, 201);
            const pmSigned = await sign(pmToken, stageNo, okBody.data.version);
            expect(pmSigned.data.status_code).toBe(4202);
            const vendorSigned = await sign(vendorToken, stageNo, pmSigned.data.version);
            expect(vendorSigned.data.status_code).toBe(4203);
          }

          const stage5 = await loadStage(5);
          expect(stage5.status_code).toBe(4202);
          const ok5 = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/5/checks`, {
            expected_version: stage5.version,
            photo_file_id: photoId,
            checks: [{ template_item_id: itemId, result_code: 4101 }],
          });
          const ok5Body = take<{ data: { version: number } }>(ok5, 201);
          const vendorSigned5 = await sign(vendorToken, 5, ok5Body.data.version);
          expect(vendorSigned5.data.status_code).toBe(4202);
          const pmSign5 = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/5/sign`, {
            expected_version: vendorSigned5.data.version,
          });
          const pmSign5Body = take<{ error: { code: string } }>(pmSign5, 403);
          expect(pmSign5Body.error.code).toBe('FORBIDDEN_ROLE');
          const handover = await post(pmToken, `/api/v1/stores/${storeId}/quality-stages/5/authorise-completion`, {
            expected_version: vendorSigned5.data.version,
          });
          const handoverBody = take<{
            data: {
              construction_end_date: string | null;
              construction_completed: boolean;
              status_code: number;
              opened_step_keys: string[];
            };
          }>(handover, 200);
          expect(handoverBody.data.construction_completed).toBe(true);
          expect(handoverBody.data.construction_end_date).toBe(DAY1);
          expect(handoverBody.data.status_code).toBe(4203);
          expect(handoverBody.data.opened_step_keys).toEqual(['5.1', '5.2', '5.3', '5.7']);

          await asInternal();
          const closed = await outer.query<{ status_code: number | string; construction_end_date: string }>(
            `SELECT status_code, construction_end_date::text AS construction_end_date
               FROM tvastar.store WHERE id = $1::bigint`,
            [storeId],
          );
          expect(Number(closed.rows[0]?.status_code)).toBe(1005);
          expect(String(closed.rows[0]?.construction_end_date).slice(0, 10)).toBe(DAY1);
          const tasks = await outer.query<{
            step_key: string;
            status_code: number | string;
            target_screen_id: string;
            no_limit: boolean;
          }>(
            `SELECT step_key, status_code, target_screen_id, no_limit
               FROM tvastar.task
              WHERE store_id = $1::bigint AND step_key IN ('5.1', '5.2', '5.3', '5.7')
              ORDER BY step_key`,
            [storeId],
          );
          expect(tasks.rows.map((row) => row.step_key)).toEqual(['5.1', '5.2', '5.3', '5.7']);
          expect(tasks.rows.map((row) => Number(row.status_code))).toEqual([8310, 8310, 8310, 8310]);
          expect(tasks.rows.map((row) => row.target_screen_id)).toEqual([
            's_ch5_takeover_admin',
            's_ch5_takeover_retail',
            's_ch5_walkthrough',
            's_ch5_compliance',
          ]);
          expect(tasks.rows.map((row) => row.no_limit)).toEqual([false, false, false, true]);

          await asInternal();
          const activity = await outer.query<{ id: string }>(
            `SELECT id::text AS id
               FROM tvastar.schedule_activity
              WHERE store_id = $1::bigint AND activity_code = '1'`,
            [storeId],
          );
          const activityId = activity.rows[0]?.id;
          if (!activityId) throw new Error('day-1 activity was not seeded');
          const dailyRes = await post(vendorToken, `/api/v1/stores/${storeId}/daily-updates`, {
            report_date: DAY1,
            items: [{ schedule_activity_id: activityId, reported_status_code: 4002, photo_file_id: photoId }],
          });
          const daily = take<{ data: { id: string; status_code: number; version: number; received_late: boolean } }>(dailyRes, 201);
          expect(daily.data.received_late).toBe(true);
          expect(daily.data.status_code).toBe(4402);
          const confirmedRes = await post(pmToken, `/api/v1/stores/${storeId}/daily-updates/${daily.data.id}/transitions`, {
            to_code: 4403,
            expected_version: daily.data.version,
          });
          const confirmed = take<{ data: { status_code: number; received_late: boolean } }>(confirmedRes, 200);
          expect(confirmed.data.status_code).toBe(4403);
          expect(confirmed.data.received_late).toBe(true);

          const claimRes = await post(vendorToken, `/api/v1/stores/${storeId}/delay-claims`, {
            missed_date: DAY1,
            delay_cause_code: 9201,
            vendor_reason_text: 'Material reached after the hold point',
            days_claimed: 1,
            schedule_activity_id: activityId,
          });
          const claim = take<{ data: { id: string; status_code: number; version: number } }>(claimRes, 201);
          expect(claim.data.status_code).toBe(4301);
          const retiredRes = await post(pmToken, `/api/v1/stores/${storeId}/delay-claims/${claim.data.id}/transitions`, {
            to_code: 4302,
            expected_version: claim.data.version,
          });
          const retired = take<{ error: { code: string } }>(retiredRes, 422);
          expect(retired.error.code).toBe('RETIRED_CODE');
          const decidedRes = await post(pmToken, `/api/v1/stores/${storeId}/delay-claims/${claim.data.id}/transitions`, {
            to_code: 4303,
            expected_version: claim.data.version,
          });
          const decided = take<{ data: { status_code: number } }>(decidedRes, 200);
          expect(decided.data.status_code).toBe(4303);
          await asInternal();
          const claimRow = await outer.query<{ status_code: number | string }>(
            `SELECT status_code FROM tvastar.delay_claim WHERE id = $1::bigint`,
            [claim.data.id],
          );
          expect(Number(claimRow.rows[0]?.status_code)).toBe(4303);
        } finally {
          await app.close();
        }
      } finally {
        await outer.query('ROLLBACK');
        outer.release();
      }
    },
    180_000,
  );
});
