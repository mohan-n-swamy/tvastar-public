// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { registerCh6Routes } from '../../src/modules/ch6/index.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

interface Injected {
  statusCode: number;
  body: string;
  json: () => unknown;
}

interface BillLine {
  id: string;
  flag_code: number;
  extra_fields_json: Record<string, unknown>;
  manual_checked: boolean;
}

interface BillData {
  id: string;
  version: number;
  status_code: number;
  is_over_po: boolean;
  payable_base_paise: number;
  payable_tax_paise: number;
  retention_held_paise: number;
  due_now_paise: number;
  po_base_paise: number;
  finance_tracker_handoff_id: string | null;
  retention_id: string | null;
  retention_status_code: number | null;
  lines: BillLine[];
  turns?: Array<{ cycle_no: number; approver_role_code: number; status_code: number }>;
}

interface TurnRow {
  cycle_no: number;
  approver_role_code: number;
  status_code: number;
}

interface HandoverData {
  id: string;
  version: number;
  status_code: number;
  signoff_due_at: string | null;
  document_custodian_role_code: number;
  technical_closed_at: string | null;
  empty_register_declared: boolean;
  po_snapshot: {
    currency_code: string;
    po_summary_snapshot_json: Array<Record<string, unknown>>;
  } | null;
}

function take<T>(res: Injected, status: number): T {
  const parsed = res.json() as T;
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

function indiaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function plusDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map((part) => Number(part));
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

function latestTurns(turns: readonly TurnRow[]): TurnRow[] {
  const max = turns.reduce((n, turn) => Math.max(n, turn.cycle_no), 0);
  return turns.filter((turn) => turn.cycle_no === max);
}

describe('Chapter 6 closure slice (010)', () => {
  let rawPool: Pool;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'runs within-PO and over-PO closure, blocks NDC before Paid, and mints an immutable asset tag',
    async () => {
      const outer = await rawPool.connect();
      const prevAi = process.env['FEATURE_CH6_AI_BILL_CHECK_R2'];
      const prevReview = process.env['FEATURE_CH6_STORE_REVIEW_R3'];
      delete process.env['FEATURE_CH6_AI_BILL_CHECK_R2'];
      delete process.env['FEATURE_CH6_STORE_REVIEW_R3'];
      try {
        await outer.query('BEGIN');
        const spPool = createSavepointPoolAdapter(outer);
        const seeded = await seedSyntheticUsers(outer);
        const pmId = seeded.users.pm.id;
        const storeA = await createStoreAtStage(outer, 'ch6', {
          cityCode: 'BLR',
          createdBy: pmId,
          pmUserId: pmId,
          storeName: 'Ch6 Within PO',
        });
        const storeB = await createStoreAtStage(outer, 'ch6', {
          cityCode: 'BLR',
          createdBy: pmId,
          pmUserId: pmId,
          storeName: 'Ch6 Over PO',
        });
        const storeC = await createStoreAtStage(outer, 'ch6', {
          cityCode: 'BLR',
          createdBy: pmId,
          pmUserId: pmId,
          storeName: 'Ch6 Transfer Target',
        });
        if (storeA.storeCode === null || storeC.storeCode === null || storeA.uploadedPoId === null || storeB.uploadedPoId === null) {
          throw new Error('ch6 store_at did not mint a store code and PO');
        }

        await outer.query(
          `SELECT set_config('app.scope_all', 'on', true),
                  set_config('app.commercial_allowed', 'on', true),
                  set_config('app.user_id', $1, true),
                  set_config('app.role_codes', '9002', true)`,
          [pmId],
        );
        const vendorA = await vendorOf(outer, storeA.uploadedPoId);
        const vendorB = await vendorOf(outer, storeB.uploadedPoId);
        const billFileA = await insertFile(outer, {
          label: `ch6-bill-a-${storeA.storeId}`,
          name: 'bill-a.pdf',
          mime: 'application/pdf',
          artifact: 9321,
          capture: 9302,
          storeId: storeA.storeId,
          commercial: true,
          vendorId: vendorA,
          uploadedBy: pmId,
        });
        const billFileB = await insertFile(outer, {
          label: `ch6-bill-b-${storeB.storeId}`,
          name: 'bill-b.pdf',
          mime: 'application/pdf',
          artifact: 9321,
          capture: 9302,
          storeId: storeB.storeId,
          commercial: true,
          vendorId: vendorB,
          uploadedBy: pmId,
        });
        const jmrFileA = await insertFile(outer, {
          label: `ch6-jmr-a-${storeA.storeId}`,
          name: 'jmr-a.pdf',
          mime: 'application/pdf',
          artifact: 9322,
          capture: 9302,
          storeId: storeA.storeId,
          commercial: true,
          vendorId: vendorA,
          uploadedBy: pmId,
        });
        const jmrFileB = await insertFile(outer, {
          label: `ch6-jmr-b-${storeB.storeId}`,
          name: 'jmr-b.pdf',
          mime: 'application/pdf',
          artifact: 9322,
          capture: 9302,
          storeId: storeB.storeId,
          commercial: true,
          vendorId: vendorB,
          uploadedBy: pmId,
        });
        const slotFileA = await insertFile(outer, {
          label: `ch6-slot-a-${storeA.storeId}`,
          name: 'as-built-a.pdf',
          mime: 'application/pdf',
          artifact: 9336,
          capture: 9302,
          storeId: storeA.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: pmId,
        });
        const scanPhotoA = await insertFile(outer, {
          label: `ch6-scan-a-${storeA.storeId}`,
          name: 'qr-scan-a.jpg',
          mime: 'image/jpeg',
          artifact: 9361,
          capture: 9301,
          storeId: storeA.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: seeded.users.cityFmBlr.id,
          gps: true,
        });
        const ndcFile = await insertFile(outer, {
          label: `ch6-ndc-${storeA.storeId}`,
          name: 'ndc.pdf',
          mime: 'application/pdf',
          artifact: 9335,
          capture: 9302,
          storeId: storeA.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: pmId,
        });
        const originProof = await insertFile(outer, {
          label: `ch6-proof-origin-${storeA.storeId}`,
          name: 'origin.jpg',
          mime: 'image/jpeg',
          artifact: 9360,
          capture: 9301,
          storeId: storeA.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: pmId,
          gps: true,
        });
        const destProof = await insertFile(outer, {
          label: `ch6-proof-dest-${storeC.storeId}`,
          name: 'dest.jpg',
          mime: 'image/jpeg',
          artifact: 9360,
          capture: 9301,
          storeId: storeC.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: pmId,
          gps: true,
        });

        const env = parseApiEnv({
          TVASTAR_ENV: 'test',
          NODE_ENV: 'test',
          TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
          DATABASE_URL: TEST_DB_URL,
          TVASTAR_ENABLE_DEV_AUTH: 'true',
          STORAGE_BACKEND: 'local',
          LOCAL_STORAGE_DIR: '/tmp/tvastar-ch6-unused',
          AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
        });
        const { app } = await buildApiServer({
          env,
          pool: spPool,
          extraRegistrars: [(server, ctx) => registerCh6Routes(server, ctx.moduleDeps)],
        });

        try {
          const login = async (email: string, device: string): Promise<string> => {
            const res = await app.inject({
              method: 'POST',
              url: '/api/v1/dev/login-as',
              payload: { email_ci: email, client_kind_code: 9498, device_id: device },
            });
            return take<{ data: { access_token: string } }>(res, 200).data.access_token;
          };
          const pm = await login(seeded.users.pm.emailCi, 'device-ch6-pm');
          const opening = await login(seeded.users.openingTeam.emailCi, 'device-ch6-open');
          const finance = await login(seeded.users.finance.emailCi, 'device-ch6-fin');
          const proj = await login(seeded.users.projHead.emailCi, 'device-ch6-ph');
          const cpo = await login(seeded.users.cpo.emailCi, 'device-ch6-cpo');
          const fm = await login(seeded.users.cityFmBlr.emailCi, 'device-ch6-fm');

          const post = (token: string, url: string, payload: unknown) =>
            app.inject({
              method: 'POST',
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload,
            });
          const get = (token: string, url: string) =>
            app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });

          const blockedOpen = take<{ error: { code: string } }>(
            await get(opening, `/api/v1/stores/${storeA.storeId}/ch6/final-bills`),
            403,
          );
          expect(blockedOpen.error.code).toBe('FORBIDDEN_ROLE');

          const retired = take<{ error: { code: string } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills`, {
              po_type_code: 9112,
              bill_no: 'RETIRED-9112',
              bill_file_id: billFileA,
              lines: [line('200', 150_000)],
            }),
            422,
          );
          expect(retired.error.code).toBe('RETIRED_CODE');

          const created = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills`, {
              uploaded_po_id: storeA.uploadedPoId,
              bill_no: 'FB-A-1',
              bill_file_id: billFileA,
              lines: [line('200', 150_000, { sheet: 'A1', measured: true })],
            }),
            201,
          );
          expect(created.data.status_code).toBe(6001);
          expect(created.data.is_over_po).toBe(false);
          expect(created.data.payable_base_paise).toBe(30_000_000);
          expect(created.data.payable_tax_paise).toBe(5_400_000);
          expect(created.data.retention_held_paise).toBe(1_500_000);
          expect(created.data.due_now_paise).toBe(33_900_000);
          expect(created.data.po_base_paise).toBe(30_000_000);
          expect(created.data.lines[0]?.flag_code).toBe(9561);
          expect(created.data.lines[0]?.extra_fields_json).toMatchObject({ sheet: 'A1', measured: true });

          const aiOff = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills/${created.data.id}/ai-check`, {}),
            409,
          );
          expect(aiOff.error.code).toBe('GUARD_FAILED');
          expect(aiOff.error.details.blocked_by.guard_key).toBe('feature_flag_disabled');

          process.env['FEATURE_CH6_AI_BILL_CHECK_R2'] = 'on';
          const aiOn = take<{ data: { feature_enabled: boolean; bedrock_called: false; ai_run_id: null; status_code: number; version: number } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills/${created.data.id}/ai-check`, {}),
            200,
          );
          expect(aiOn.data).toMatchObject({
            feature_enabled: true,
            bedrock_called: false,
            ai_run_id: null,
            status_code: 6002,
            version: created.data.version + 1,
          });
          const aiRuns = await outer.query<{ n: number }>(
            `SELECT count(*)::int AS n FROM tvastar.ai_run WHERE store_id = $1::bigint`,
            [storeA.storeId],
          );
          expect(aiRuns.rows[0]?.n).toBe(0);

          const patchFn = (token: string, url: string, payload: unknown) =>
            app.inject({
              method: 'PATCH',
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload,
            });

          // Ratifying without JMR on a works PO is blocked by signed_jmr_required (DM-W434)
          const missingJmr = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills/${created.data.id}/transitions`, {
              to_code: 6005,
              expected_version: aiOn.data.version,
            }),
            409,
          );
          expect(missingJmr.error.code).toBe('GUARD_FAILED');
          expect(missingJmr.error.details.blocked_by.guard_key).toBe('signed_jmr_required');

          const ratified = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills/${created.data.id}/transitions`, {
              to_code: 6005,
              expected_version: aiOn.data.version,
              jmr_file_id: jmrFileA,
            }),
            200,
          );
          expect(ratified.data.status_code).toBe(6005);
          expect(ratified.data.retention_id).toBeTruthy();

          const passed = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills/${created.data.id}/transitions`, {
              to_code: 6006,
              expected_version: ratified.data.version,
            }),
            200,
          );
          expect(passed.data.status_code).toBe(6006);
          expect(passed.data.finance_tracker_handoff_id).toBeTruthy();
          expect(passed.data.retention_id).toBeTruthy();
          expect(passed.data.retention_status_code).toBe(6301);
          const handoff = await outer.query<{ handoff_kind_code: number; status_code: number }>(
            `SELECT handoff_kind_code, status_code
               FROM tvastar.finance_tracker_handoff WHERE id = $1::bigint`,
            [passed.data.finance_tracker_handoff_id],
          );
          expect(handoff.rows[0]).toMatchObject({ handoff_kind_code: 9799, status_code: 8810 });

          const held = take<{ data: { id: string; status_code: number; version: number } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/retentions/${passed.data.retention_id}/hold`, {
              expected_version: 1,
              hold_reason: 'defect_hold',
            }),
            200,
          );
          expect(held.data.status_code).toBe(6303);
          const lifted = take<{ data: { status_code: number; version: number } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/retentions/${held.data.id}/lift`, {
              expected_version: held.data.version,
            }),
            200,
          );
          expect(lifted.data.status_code).toBe(6302);

          const ndcEarly = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/ndc`, {
              final_bill_id: created.data.id,
              signed_file_id: ndcFile,
              signed_on: indiaToday(),
              is_provisional: false,
            }),
            409,
          );
          expect(ndcEarly.error.code).toBe('GUARD_FAILED');
          expect(ndcEarly.error.details.blocked_by.guard_key).toBe('ndc_requires_finance_paid');

          const paid = take<{ data: { bill_status_code: number; bill_version: number; net_paid_paise: number } }>(
            await post(finance, `/api/v1/stores/${storeA.storeId}/ch6/payments`, {
              final_bill_id: created.data.id,
              amount_paise: passed.data.due_now_paise,
              utr_ref: 'UTR-BILL-A1',
              paid_on: indiaToday(),
              expected_version: passed.data.version,
            }),
            201,
          );
          expect(paid.data.bill_status_code).toBe(6007);
          expect(paid.data.net_paid_paise).toBe(33_900_000);

          const ndc = take<{ data: { id: string; version: number; bill_status_code: number } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/ndc`, {
              final_bill_id: created.data.id,
              signed_file_id: ndcFile,
              signed_on: indiaToday(),
              is_provisional: false,
            }),
            201,
          );
          expect(ndc.data.bill_status_code).toBe(6007);
          const verified = take<{ data: { bill_status_code: number; bill_version: number; commercial_closed_at: string | null } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/ndc/${ndc.data.id}/verify`, {
              expected_version: ndc.data.version,
              expected_bill_version: paid.data.bill_version,
            }),
            200,
          );
          expect(verified.data.bill_status_code).toBe(6008);
          expect(verified.data.commercial_closed_at).toBeTruthy();
          const stillHeld = take<{ data: { retentions: Array<{ status_code: number }> } }>(
            await get(pm, `/api/v1/stores/${storeA.storeId}/ch6/retentions`),
            200,
          );
          expect(stillHeld.data.retentions[0]?.status_code).toBe(6302);

          const over = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeB.storeId}/ch6/final-bills`, {
              uploaded_po_id: storeB.uploadedPoId,
              bill_no: 'FB-B-1',
              bill_file_id: billFileB,
              jmr_file_id: jmrFileB,
              lines: [line('250', 150_000)],
            }),
            201,
          );
          expect(over.data.is_over_po).toBe(true);
          expect(over.data.status_code).toBe(6001);
          expect(over.data.payable_base_paise).toBe(37_500_000);
          expect(over.data.lines[0]?.flag_code).toBe(9562);

          // Exception line (9562) must be manually checked before ratify (G-ch6-17)
          const unchecked = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${storeB.storeId}/ch6/final-bills/${over.data.id}/transitions`, {
              to_code: 6004,
              expected_version: over.data.version,
            }),
            409,
          );
          expect(unchecked.error.code).toBe('GUARD_FAILED');
          expect(unchecked.error.details.blocked_by.guard_key).toBe('manual_check_incomplete');

          const lineChecked = take<{ data: { bill_version: number } }>(
            await patchFn(
              pm,
              `/api/v1/stores/${storeB.storeId}/ch6/final-bills/${over.data.id}/lines/${over.data.lines[0]!.id}`,
              { expected_version: 1, manual_checked: true },
            ),
            200,
          );

          const awaiting = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeB.storeId}/ch6/final-bills/${over.data.id}/transitions`, {
              to_code: 6004,
              expected_version: lineChecked.data.bill_version,
            }),
            200,
          );
          expect(awaiting.data.status_code).toBe(6004);
          expect(awaiting.data.turns).toEqual([
            { cycle_no: 1, approver_role_code: 9003, status_code: 1101 },
            { cycle_no: 1, approver_role_code: 9016, status_code: 1101 },
          ]);
          const projYes = take<{ data: BillData }>(
            await post(proj, `/api/v1/stores/${storeB.storeId}/ch6/over-po/${over.data.id}/decisions`, {
              decision: 'approve',
              expected_version: awaiting.data.version,
            }),
            200,
          );
          expect(projYes.data.version).toBe(awaiting.data.version);
          expect(projYes.data.status_code).toBe(6004);
          expect(projYes.data.turns).toEqual([
            { cycle_no: 1, approver_role_code: 9003, status_code: 1102 },
            { cycle_no: 1, approver_role_code: 9016, status_code: 1101 },
          ]);
          const cpoNo = take<{ data: BillData }>(
            await post(cpo, `/api/v1/stores/${storeB.storeId}/ch6/over-po/${over.data.id}/decisions`, {
              decision: 'return',
              expected_version: projYes.data.version,
              point_text: 'qty_above_po',
            }),
            200,
          );
          expect(cpoNo.data.status_code).toBe(6003);
          expect(cpoNo.data.turns).toEqual([
            { cycle_no: 1, approver_role_code: 9003, status_code: 1102 },
            { cycle_no: 1, approver_role_code: 9016, status_code: 1103 },
          ]);
          const resent = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeB.storeId}/ch6/final-bills/${over.data.id}/transitions`, {
              to_code: 6001,
              expected_version: cpoNo.data.version,
              payload: { reply_text: 'qty_confirmed' },
            }),
            200,
          );
          expect(resent.data.status_code).toBe(6001);
          const awaiting2 = take<{ data: BillData }>(
            await post(pm, `/api/v1/stores/${storeB.storeId}/ch6/final-bills/${over.data.id}/transitions`, {
              to_code: 6004,
              expected_version: resent.data.version,
            }),
            200,
          );
          expect(awaiting2.data.status_code).toBe(6004);
          expect(latestTurns(awaiting2.data.turns ?? [])).toEqual([
            { cycle_no: 2, approver_role_code: 9003, status_code: 1101 },
            { cycle_no: 2, approver_role_code: 9016, status_code: 1101 },
          ]);
          const projYes2 = take<{ data: BillData }>(
            await post(proj, `/api/v1/stores/${storeB.storeId}/ch6/over-po/${over.data.id}/decisions`, {
              decision: 'approve',
              expected_version: awaiting2.data.version,
            }),
            200,
          );
          expect(projYes2.data.version).toBe(awaiting2.data.version);
          const cpoYes = take<{ data: BillData }>(
            await post(cpo, `/api/v1/stores/${storeB.storeId}/ch6/over-po/${over.data.id}/decisions`, {
              decision: 'approve',
              expected_version: projYes2.data.version,
            }),
            200,
          );
          expect(cpoYes.data.status_code).toBe(6005);
          expect(latestTurns(cpoYes.data.turns ?? [])).toEqual([
            { cycle_no: 2, approver_role_code: 9003, status_code: 1102 },
            { cycle_no: 2, approver_role_code: 9016, status_code: 1102 },
          ]);

          const opened = take<{ data: HandoverData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/handover`, {}),
            201,
          );
          expect(opened.data.status_code).toBe(6101);
          const submitted = take<{ data: HandoverData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/transitions`, {
              to_code: 6102,
              expected_version: opened.data.version,
              payload: { empty_register_declared: true },
            }),
            200,
          );
          expect(submitted.data.status_code).toBe(6102);
          expect(submitted.data.signoff_due_at).toBeTruthy();
          expect(submitted.data.empty_register_declared).toBe(true);
          expect(submitted.data.po_snapshot?.currency_code).toBe('INR');
          expect(submitted.data.po_snapshot?.po_summary_snapshot_json[0]?.['base_amount_paise']).toBe(30_000_000);
          expect(JSON.stringify(submitted.data.po_snapshot)).not.toContain('source_file_id');
          const dueAt = submitted.data.signoff_due_at;

          const asset = take<{ data: { id: string; asset_tag_code: string; qr_url: string; next_qr_check_due_on: string; status_code: number } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/assets`, {
              category_code: 9581,
              name: 'AHU-1',
            }),
            201,
          );
          expect(asset.data.asset_tag_code).toBe(`${storeA.storeCode}-HVAC-001`);
          expect(asset.data.status_code).toBe(6201);
          expect(asset.data.qr_url).toBe(`https://tvastar.ops.example.org/a/${encodeURIComponent(asset.data.asset_tag_code)}`);
          expect(asset.data.next_qr_check_due_on).toBe(plusDays(indiaToday(), 180));

          const fmPack = take<{ data: HandoverData }>(
            await get(fm, `/api/v1/stores/${storeA.storeId}/ch6/handover`),
            200,
          );
          expect(fmPack.data.po_snapshot?.currency_code).toBe('INR');
          const fmBills = take<{ error: { code: string } }>(
            await get(fm, `/api/v1/stores/${storeA.storeId}/ch6/final-bills`),
            403,
          );
          expect(fmBills.error.code).toBe('FORBIDDEN_COMMERCIAL');

          const retiredHandover = take<{ error: { code: string } }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/transitions`, {
              to_code: 6104,
              expected_version: submitted.data.version,
            }),
            422,
          );
          expect(retiredHandover.error.code).toBe('RETIRED_CODE');
          const stillSubmitted = take<{ data: HandoverData }>(
            await get(pm, `/api/v1/stores/${storeA.storeId}/ch6/handover`),
            200,
          );
          expect(stillSubmitted.data.status_code).toBe(6102);
          expect(stillSubmitted.data.version).toBe(submitted.data.version);
          expect(stillSubmitted.data.signoff_due_at).toBe(dueAt);

          const returned = take<{ data: HandoverData }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/transitions`, {
              to_code: 6101,
              expected_version: submitted.data.version,
              payload: { return_note: 'slot_gap' },
            }),
            200,
          );
          expect(returned.data.status_code).toBe(6101);
          expect(returned.data.signoff_due_at).toBe(dueAt);
          // Once storeA has an active asset, empty_register_declared: true is blocked; upload slot & reply to return point
          const slotRows = await outer.query<{ id: string; status_code: number; version: number }>(
            `SELECT id::text AS id, status_code, version FROM tvastar.handover_supplier_slot WHERE handover_document_id = $1::bigint`,
            [opened.data.id],
          );
          for (const sl of slotRows.rows) {
            if (sl.status_code === 6610) {
              take(
                await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/slots/${sl.id}`, {
                  file_id: slotFileA,
                  expected_version: sl.version,
                }),
                200,
              );
            }
          }
          const resubmitted = take<{ data: HandoverData }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/transitions`, {
              to_code: 6102,
              expected_version: returned.data.version,
              payload: { empty_register_declared: false, reply_text: 'slot_uploaded_and_asset_confirmed' },
            }),
            200,
          );
          expect(resubmitted.data.status_code).toBe(6102);
          expect(resubmitted.data.signoff_due_at).toBe(dueAt);
          const signed = take<{ data: HandoverData }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/handover/${opened.data.id}/transitions`, {
              to_code: 6103,
              expected_version: resubmitted.data.version,
            }),
            200,
          );
          expect(signed.data.status_code).toBe(6103);
          expect(signed.data.document_custodian_role_code).toBe(9012);
          expect(signed.data.technical_closed_at).toBeTruthy();

          // City FM QR scan auto-completes 6510 -> 6520 on zero variance; PM is denied 403
          const verRound = take<{ data: { id: string; status_code: number } }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/verification-rounds`, {}),
            201,
          );
          expect(verRound.data.status_code).toBe(6510);
          const pmScanDenied = take<{ error: { code: string } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/verification-rounds/${verRound.data.id}/scans`, {
              scanned_tag_code: asset.data.asset_tag_code,
              photo_file_id: scanPhotoA,
              gps_lat_e6: 13000000,
              gps_lng_e6: 77500000,
              gps_accuracy_m: 5,
            }),
            403,
          );
          expect(pmScanDenied.error.code).toBe('FORBIDDEN_ROLE');
          const fmScan = take<{ data: { auto_completed: boolean; round_status_code: number } }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/verification-rounds/${verRound.data.id}/scans`, {
              scanned_tag_code: asset.data.asset_tag_code,
              photo_file_id: scanPhotoA,
              gps_lat_e6: 13000000,
              gps_lng_e6: 77500000,
              gps_accuracy_m: 5,
            }),
            201,
          );
          expect(fmScan.data.auto_completed).toBe(true);
          expect(fmScan.data.round_status_code).toBe(6520);

          // Over-releasing retention above held_amount_paise is rejected with release_exceeds_held_amount
          const overRelease = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(finance, `/api/v1/stores/${storeA.storeId}/ch6/retentions/${held.data.id}/release`, {
              expected_version: lifted.data.version,
              utr_ref: 'UTR-RET-OVER',
              paid_on: indiaToday(),
              amount_paise: 1_500_001,
            }),
            409,
          );
          expect(overRelease.error.details.blocked_by.guard_key).toBe('release_exceeds_held_amount');

          const released = take<{ data: { status_code: number } }>(
            await post(finance, `/api/v1/stores/${storeA.storeId}/ch6/retentions/${held.data.id}/release`, {
              expected_version: lifted.data.version,
              utr_ref: 'UTR-RET-A1',
              paid_on: indiaToday(),
              amount_paise: 1_500_000,
            }),
            200,
          );
          expect(released.data.status_code).toBe(6304);

          const change = take<{ data: { id: string; status_code: number; version: number } }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/assets/${asset.data.id}/change-requests`, {
              is_transfer: true,
              target_store_id: storeC.storeId,
              reason: 'city_move',
              origin_proof_file_id: originProof,
              destination_proof_file_id: destProof,
            }),
            201,
          );
          expect(change.data.status_code).toBe(6410);
          const approvedMove = take<{ data: { status_code: number; version: number } }>(
            await post(proj, `/api/v1/stores/${storeA.storeId}/ch6/asset-change-requests/${change.data.id}/decision`, {
              decision: 'approve',
              expected_version: change.data.version,
            }),
            200,
          );
          expect(approvedMove.data.status_code).toBe(6420);
          const moved = take<{
            data: {
              origin_tag: string;
              origin_status_code: number;
              target_tag: string | null;
              target_store_id: string | null;
            };
          }>(
            await post(fm, `/api/v1/stores/${storeA.storeId}/ch6/asset-change-requests/${change.data.id}/complete`, {
              expected_version: approvedMove.data.version,
            }),
            200,
          );
          expect(moved.data.origin_tag).toBe(`${storeA.storeCode}-HVAC-001`);
          expect(moved.data.origin_status_code).toBe(6202);
          expect(moved.data.target_store_id).toBe(storeC.storeId);
          expect(moved.data.target_tag).toBe(`${storeC.storeCode}-HVAC-001`);
          expect(moved.data.target_tag).not.toBe(moved.data.origin_tag);

          const pmRegister = take<{ error: { code: string } }>(await get(pm, '/api/v1/assets'), 403);
          expect(pmRegister.error.code).toBe('FORBIDDEN_ROLE');
          const csv = await get(finance, '/api/v1/assets/export.csv');
          expect(csv.statusCode).toBe(200);
          expect(csv.body).toContain(`${storeA.storeCode}-HVAC-001`);
          expect(csv.body).toContain(`${storeC.storeCode}-HVAC-001`);

          const closure = take<{
            data: {
              commercial_closed: boolean;
              technical_closed: boolean;
              commercial_blocked_by: string[];
              technical_blocked_by: string[];
            };
          }>(await get(pm, `/api/v1/stores/${storeA.storeId}/ch6/closure`), 200);
          expect(closure.data.commercial_closed).toBe(true);
          expect(closure.data.technical_closed).toBe(true);
          expect(closure.data.commercial_blocked_by).toEqual([]);
          expect(closure.data.technical_blocked_by).toEqual([]);

          const reviewOff = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/closure/store-reviews`, {
              overall_summary: 'handover_clean',
              lesson_text: 'count_the_ahu',
            }),
            409,
          );
          expect(reviewOff.error.details.blocked_by.guard_key).toBe('feature_flag_disabled');
          process.env['FEATURE_CH6_STORE_REVIEW_R3'] = 'true';
          const review = take<{ data: { store_review_id: string; lesson_id: string | null } }>(
            await post(pm, `/api/v1/stores/${storeA.storeId}/ch6/closure/store-reviews`, {
              overall_summary: 'handover_clean',
              lesson_text: 'count_the_ahu',
            }),
            201,
          );
          expect(review.data.store_review_id).toBeTruthy();
          expect(review.data.lesson_id).toBeTruthy();
        } finally {
          await app.close();
        }
      } finally {
        if (prevAi === undefined) delete process.env['FEATURE_CH6_AI_BILL_CHECK_R2'];
        else process.env['FEATURE_CH6_AI_BILL_CHECK_R2'] = prevAi;
        if (prevReview === undefined) delete process.env['FEATURE_CH6_STORE_REVIEW_R3'];
        else process.env['FEATURE_CH6_STORE_REVIEW_R3'] = prevReview;
        await outer.query('ROLLBACK');
        outer.release();
      }
    },
    120_000,
  );
});

function line(qty: string, rate: number, extra?: Record<string, string | boolean>): Record<string, unknown> {
  return {
    description: 'Partition wall',
    unit: 'sqft',
    billed_qty: qty,
    billed_rate_paise: rate,
    ...(extra !== undefined ? { extra_fields: extra } : {}),
  };
}

async function vendorOf(client: PoolClient, poId: string): Promise<string> {
  const res = await client.query<{ vendor_company_id: string }>(
    `SELECT vendor_company_id::text AS vendor_company_id FROM tvastar.uploaded_po WHERE id = $1::bigint`,
    [poId],
  );
  const id = res.rows[0]?.vendor_company_id;
  if (id === undefined) throw new Error(`PO ${poId} has no vendor`);
  return id;
}

async function insertFile(
  client: PoolClient,
  input: {
    label: string;
    name: string;
    mime: string;
    artifact: number;
    capture: number;
    storeId: string;
    commercial: boolean;
    vendorId: string | null;
    uploadedBy: string;
    gps?: boolean;
  },
): Promise<string> {
  const sha = createHash('sha256').update(input.label).digest('hex');
  const res = await client.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m,
       store_id, is_commercial, vendor_company_id, uploaded_by
     ) VALUES (
       $1, $2, 128, $3, $4::smallint, $5::smallint,
       CASE WHEN $6::boolean THEN now() ELSE NULL END,
       CASE WHEN $6::boolean THEN 13000000 ELSE NULL END,
       CASE WHEN $6::boolean THEN 77500000 ELSE NULL END,
       CASE WHEN $6::boolean THEN 5 ELSE NULL END,
       $7::bigint, $8, $9::bigint, $10::bigint
     ) RETURNING id::text AS id`,
    [
      sha,
      input.mime,
      input.name,
      input.artifact,
      input.capture,
      input.gps === true,
      input.storeId,
      input.commercial,
      input.vendorId,
      input.uploadedBy,
    ],
  );
  const id = res.rows[0]?.id;
  if (id === undefined) throw new Error(`file insert failed for ${input.label}`);
  return id;
}
