// rigor: small (leaf worker under repo-root .rigor.md)
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { registerCh3Routes } from '../../src/modules/ch3/ch3-routes.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers, type SeededTestUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const CIV_QTY = 200;
const CIV_RATE_PAISE = 150_000;
const CIV_LINE_PAISE = 30_000_000;
const CIV_TAX_PAISE = 5_400_000;
const NORC_RATE_PAISE = 1_000;
const CEO_RATE_PAISE = 600_000;
const CEO_GRAND_PAISE = 120_000_000;
const CH2_GC_PAISE = 60_000_000;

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

function indiaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

async function seeAll(client: PoolClient, userId: string): Promise<void> {
  await client.query(
    `SELECT set_config('app.scope_all', 'on', true),
            set_config('app.commercial_allowed', 'on', true),
            set_config('app.settings_keeper', 'on', true),
            set_config('app.user_id', $1, true),
            set_config('app.role_codes', '9002', true),
            set_config('app.vendor_company_id', '', true),
            set_config('app.store_ids', '', true)`,
    [userId],
  );
}

describe('Chapter 3 slice 007 against PostgreSQL 18', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-ch3-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it(
    'prices BOQ, approves capex with zero POs, then covers lines without leaking rupees',
    async () => {
      delete process.env['FEATURE_CH3_BUDGET_VIEW'];
      const outer = await rawPool.connect();
      try {
        await outer.query('BEGIN');
        const spPool = createSavepointPoolAdapter(outer);
        const seeded = await seedSyntheticUsers(outer, 'ch3w2');
        const clusterCode = (
          await outer.query<{ cluster_code: string }>(
            `SELECT cluster_code FROM tvastar.cluster WHERE id = $1::bigint`,
            [seeded.clusters.blrEast],
          )
        ).rows[0]?.cluster_code;
        if (!clusterCode) throw new Error('seed cluster code missing');

        const under = await createStoreAtStage(outer, 'ch3', {
          cityCode: 'BLR',
          clusterCode,
          createdBy: seeded.users.hunting.id,
          pmUserId: seeded.users.pm.id,
          vendorUserId: seeded.users.vendorA.id,
          storeName: 'Ch3 Under 12L',
        });
        const ceoStore = await createStoreAtStage(outer, 'ch3', {
          cityCode: 'BLR',
          clusterCode,
          createdBy: seeded.users.hunting.id,
          pmUserId: seeded.users.pm.id,
          vendorUserId: seeded.users.vendorB.id,
          storeName: 'Ch3 At 12L',
        });

        await seeAll(outer, seeded.users.pm.id);
        await seedRatesAndSecondLine(outer, seeded, under.storeId, under.boqLineId, under.cityId, ceoStore.cityId);

        const env = parseApiEnv({
          TVASTAR_ENV: 'test',
          NODE_ENV: 'test',
          TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
          DATABASE_URL: TEST_DB_URL,
          TVASTAR_ENABLE_DEV_AUTH: 'true',
          STORAGE_BACKEND: 'local',
          LOCAL_STORAGE_DIR: storageDir,
          AUTH_ALLOWED_DOMAINS: 'ops.example.invalid,tvastar.invalid,vendor-syn.invalid',
        });
        const { app } = await buildApiServer({
          env,
          pool: spPool,
          extraRegistrars: [(server, ctx) => registerCh3Routes(server, ctx.moduleDeps)],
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
          const pm = await login(seeded.users.pm.emailCi, 'device-ch3-pm');
          const proc = await login(seeded.users.procurement.emailCi, 'device-ch3-proc');
          const head = await login(seeded.users.procHead.emailCi, 'device-ch3-head');
          const cpo = await login(seeded.users.cpo.emailCi, 'device-ch3-cpo');
          const ceo = await login(seeded.users.ceo.emailCi, 'device-ch3-ceo');
          const city = await login(seeded.users.cityHeadBlr.emailCi, 'device-ch3-city');
          const mgr = await login(seeded.users.storeMgr.emailCi, 'device-ch3-mgr');
          const vendorA = await login(seeded.users.vendorA.emailCi, 'device-ch3-va');
          const vendorB = await login(seeded.users.vendorB.emailCi, 'device-ch3-vb');
          const finance = await login(seeded.users.finance.emailCi, 'device-ch3-fin');

          const post = (token: string, url: string, payload: unknown) =>
            app.inject({
              method: 'POST',
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload,
            });
          const get = (token: string, url: string) =>
            app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });

          const anonBudget = await app.inject({
            method: 'GET',
            url: `/api/v1/stores/${under.storeId}/ch3/budget`,
          });
          expect(take<{ error: { code: string } }>(anonBudget, 401).error.code).toBe('AUTH_REQUIRED');

          const priced = take<{
            data: {
              matched_count: number;
              no_rc_count: number;
              estimate_id: string | null;
              auto_pos_created: number;
              lines: Array<{ store_boq_line_id: string; is_no_rc: boolean; line_amount_paise: number | null }>;
            };
          }>(
            await post(pm, `/api/v1/stores/${under.storeId}/boq/price`, { boq_version_no: 1, preserve_pm_overrides: true }),
            200,
          );
          expect(priced.data.matched_count).toBe(1);
          expect(priced.data.no_rc_count).toBe(1);
          expect(priced.data.estimate_id).toBeNull();
          expect(priced.data.auto_pos_created).toBe(0);
          const civPriced = priced.data.lines.find((line) => line.store_boq_line_id === under.boqLineId);
          expect(civPriced?.is_no_rc).toBe(false);
          expect(civPriced?.line_amount_paise).toBe(CIV_LINE_PAISE);

          await seeAll(outer, seeded.users.pm.id);
          const money = await outer.query<{ line_amount_paise: string; effective_rate_paise: string; tax_bp: number; line_tax_paise: string }>(
            `SELECT c.line_amount_paise::text AS line_amount_paise,
                    c.effective_rate_paise::text AS effective_rate_paise,
                    c.tax_bp,
                    c.line_tax_paise::text AS line_tax_paise
               FROM tvastar.store_boq_line_commercial c
              WHERE c.store_boq_line_id = $1::bigint`,
            [under.boqLineId],
          );
          expect(Number(money.rows[0]?.line_amount_paise)).toBe(CIV_LINE_PAISE);
          expect(Number(money.rows[0]?.effective_rate_paise)).toBe(CIV_RATE_PAISE);
          expect(Number(money.rows[0]?.tax_bp)).toBe(1800);
          expect(Number(money.rows[0]?.line_tax_paise)).toBe(CIV_TAX_PAISE);
          const norcBefore = await outer.query<{ id: string; is_no_rc: boolean; priced_by: string | null }>(
            `SELECT b.id::text AS id, b.is_no_rc, c.no_rc_priced_by::text AS priced_by
               FROM tvastar.store_boq_line b
               LEFT JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
              WHERE b.store_id = $1::bigint AND b.item_code = 'SYN-NORC-001'`,
            [under.storeId],
          );
          expect(norcBefore.rows[0]?.is_no_rc).toBe(true);
          expect(norcBefore.rows[0]?.priced_by ?? null).toBeNull();
          const norcLineId = norcBefore.rows[0]?.id;
          if (!norcLineId) throw new Error('no-rc line missing');

          const headView = take<{
            data: { exception_only: boolean; lines: Array<{ item_code: string | null; is_no_rc: boolean }> };
          }>(await get(head, `/api/v1/stores/${under.storeId}/ch3/estimate`), 200);
          expect(headView.data.exception_only).toBe(true);
          expect(headView.data.lines.map((line) => line.item_code)).toEqual(['SYN-NORC-001']);

          const confirmed = take<{
            data: { estimate_id: string | null; grand_total_paise: number; approver_role_code: number; no_rc_priced_by: string; auto_pos_created: number };
            receipt: { version: number };
          }>(
            await post(proc, `/api/v1/stores/${under.storeId}/ch3/no-rc/confirm`, {
              lines: [{ store_boq_line_id: norcLineId, rate_paise: NORC_RATE_PAISE, tax_bp: 1800 }],
            }),
            200,
          );
          expect(confirmed.data.estimate_id).not.toBeNull();
          expect(confirmed.data.approver_role_code).toBe(9016);
          expect(confirmed.data.grand_total_paise).toBe(CIV_LINE_PAISE + NORC_RATE_PAISE);
          expect(confirmed.data.no_rc_priced_by).toBe(seeded.users.procurement.id);
          expect(confirmed.data.auto_pos_created).toBe(0);
          const estId = confirmed.data.estimate_id;
          if (!estId) throw new Error('estimate missing');

          const draft = take<{
            data: {
              estimate: { id: string; status_code: number; version: number; approver_role_code: number; grand_total_paise: number } | null;
              lines: Array<{ item_code: string | null; no_rc_priced_by: string | null }>;
            };
          }>(await get(pm, `/api/v1/stores/${under.storeId}/ch3/estimate`), 200);
          expect(draft.data.estimate?.status_code).toBe(3001);
          expect(draft.data.estimate?.approver_role_code).toBe(9016);
          expect(draft.data.estimate?.grand_total_paise).toBe(CIV_LINE_PAISE + NORC_RATE_PAISE);
          expect(draft.data.lines.find((line) => line.item_code === 'SYN-NORC-001')?.no_rc_priced_by).toBe(seeded.users.procurement.id);

          await seeAll(outer, seeded.users.pm.id);
          const retired = await outer.query<{ code: number }>(
            `SELECT code FROM tvastar.state_codes WHERE vocabulary = 'po_type' AND active = false ORDER BY code LIMIT 1`,
          );
          const retiredCode = retired.rows[0]?.code;
          if (retiredCode !== undefined) {
            const blockedPkg = await post(pm, `/api/v1/stores/${under.storeId}/estimates/${estId}/fixed-packages`, {
              po_type_code: Number(retiredCode),
              package_label: 'Retired pack',
              base_amount_paise: 100,
            });
            expect(take<{ error: { code: string } }>(blockedPkg, 422).error.code).toBe('RETIRED_CODE');
          }

          const submitted = take<{ data: { status_code: number; version: number; auto_pos_created: number; uploaded_po_count: number } }>(
            await post(pm, `/api/v1/stores/${under.storeId}/estimates/${estId}/transitions`, {
              to_code: 3002,
              expected_version: draft.data.estimate?.version ?? confirmed.receipt.version,
            }),
            200,
          );
          expect(submitted.data.status_code).toBe(3002);
          expect(submitted.data.auto_pos_created).toBe(0);
          expect(submitted.data.uploaded_po_count).toBe(0);

          const approved = take<{ data: { status_code: number; auto_pos_created: number; uploaded_po_count: number; approver_role_code: number } }>(
            await post(cpo, `/api/v1/stores/${under.storeId}/estimates/${estId}/transitions`, {
              to_code: 3003,
              expected_version: submitted.data.version,
            }),
            200,
          );
          expect(approved.data.status_code).toBe(3003);
          expect(approved.data.approver_role_code).toBe(9016);
          expect(approved.data.auto_pos_created).toBe(0);
          expect(approved.data.uploaded_po_count).toBe(0);

          const ceoPriced = take<{
            data: { estimate_id: string | null; grand_total_paise: number | null; approver_role_code: number | null; auto_pos_created: number };
          }>(
            await post(pm, `/api/v1/stores/${ceoStore.storeId}/boq/price`, { boq_version_no: 1 }),
            200,
          );
          expect(ceoPriced.data.estimate_id).not.toBeNull();
          expect(ceoPriced.data.grand_total_paise).toBe(CEO_GRAND_PAISE);
          expect(ceoPriced.data.approver_role_code).toBe(9017);
          expect(ceoPriced.data.auto_pos_created).toBe(0);
          const ceoEstId = ceoPriced.data.estimate_id;
          if (!ceoEstId) throw new Error('ceo estimate missing');
          const ceoDraft = take<{ data: { estimate: { version: number; approver_role_code: number } | null } }>(
            await get(pm, `/api/v1/stores/${ceoStore.storeId}/ch3/estimate`),
            200,
          );
          expect(ceoDraft.data.estimate?.approver_role_code).toBe(9017);
          const ceoSubmitted = take<{ data: { version: number; status_code: number } }>(
            await post(pm, `/api/v1/stores/${ceoStore.storeId}/estimates/${ceoEstId}/transitions`, {
              to_code: 3002,
              expected_version: ceoDraft.data.estimate?.version ?? 1,
            }),
            200,
          );
          expect(ceoSubmitted.data.status_code).toBe(3002);
          const cpoDenied = await post(cpo, `/api/v1/stores/${ceoStore.storeId}/estimates/${ceoEstId}/transitions`, {
            to_code: 3003,
            expected_version: ceoSubmitted.data.version,
          });
          expect(take<{ error: { code: string } }>(cpoDenied, 403).error.code).toBe('FORBIDDEN_ROLE');
          const ceoApproved = take<{ data: { status_code: number; auto_pos_created: number; uploaded_po_count: number; approver_role_code: number } }>(
            await post(ceo, `/api/v1/stores/${ceoStore.storeId}/estimates/${ceoEstId}/transitions`, {
              to_code: 3003,
              expected_version: ceoSubmitted.data.version,
            }),
            200,
          );
          expect(ceoApproved.data.status_code).toBe(3003);
          expect(ceoApproved.data.approver_role_code).toBe(9017);
          expect(ceoApproved.data.auto_pos_created).toBe(0);
          expect(ceoApproved.data.uploaded_po_count).toBe(0);

          await seeAll(outer, seeded.users.pm.id);
          const poCount = await outer.query<{ n: string }>(
            `SELECT count(*)::text AS n FROM tvastar.uploaded_po WHERE store_id IN ($1::bigint, $2::bigint)`,
            [under.storeId, ceoStore.storeId],
          );
          expect(Number(poCount.rows[0]?.n)).toBe(0);

          const passedA = take<{ data: { uploaded_po_id: string; status_code: number; auto_pos_created: number } }>(
            await post(pm, `/api/v1/stores/${under.storeId}/ch3/pass-requirements`, {
              po_type_code: 9101,
              vendor_company_id: seeded.vendors.buildA,
            }),
            200,
          );
          expect(passedA.data.status_code).toBe(3101);
          expect(passedA.data.auto_pos_created).toBe(0);

          const fallback = take<{ data: { status: string } }>(
            await post(proc, `/api/v1/stores/${under.storeId}/ch3/po-excel`, {
              uploaded_po_id: passedA.data.uploaded_po_id,
              csv_text: 'foo,bar\n1,2\n',
              filename: 'bad.csv',
              vendor_company_id: seeded.vendors.buildA,
            }),
            202,
          );
          expect(fallback.data.status).toBe('needs_ai_layout_fallback');
          await seeAll(outer, seeded.users.pm.id);
          const untouched = await outer.query<{ status_code: number; lines: string }>(
            `SELECT p.status_code, (SELECT count(*) FROM tvastar.uploaded_po_line l WHERE l.uploaded_po_id = p.id)::text AS lines
               FROM tvastar.uploaded_po p WHERE p.id = $1::bigint`,
            [passedA.data.uploaded_po_id],
          );
          expect(Number(untouched.rows[0]?.status_code)).toBe(3101);
          expect(Number(untouched.rows[0]?.lines)).toBe(0);

          const csvA =
            'description,quantity,rate,unit,item code,gst,po number\n' +
            'Synthetic Partition Wall,200,1500,sqft,SYN-CIV-001,18,PO-A-001\n';
          const excelA = take<{ data: { status_code: number; po_number: string; covered_line_count: number }; receipt: { version: number } }>(
            await post(proc, `/api/v1/stores/${under.storeId}/ch3/po-excel`, {
              uploaded_po_id: passedA.data.uploaded_po_id,
              csv_text: csvA,
              filename: 'po-a.csv',
              vendor_company_id: seeded.vendors.buildA,
              po_number: 'PO-A-001',
            }),
            200,
          );
          expect(excelA.data.status_code).toBe(3102);
          expect(excelA.data.po_number).toBe('PO-A-001');
          expect(excelA.data.covered_line_count).toBe(1);

          const passedB = take<{ data: { uploaded_po_id: string; status_code: number } }>(
            await post(pm, `/api/v1/stores/${under.storeId}/ch3/pass-requirements`, {
              po_type_code: 9101,
              vendor_company_id: seeded.vendors.buildB,
            }),
            200,
          );
          const csvB =
            'description,quantity,rate,unit,item code,gst,po number\n' +
            'Unmatched extra work,1,100,nos,NO-SUCH-ITEM,18,PO-B-001\n';
          const excelB = take<{ data: { status_code: number; covered_line_count: number }; receipt: { version: number } }>(
            await post(proc, `/api/v1/stores/${under.storeId}/ch3/po-excel`, {
              uploaded_po_id: passedB.data.uploaded_po_id,
              csv_text: csvB,
              filename: 'po-b.csv',
              vendor_company_id: seeded.vendors.buildB,
              po_number: 'PO-B-001',
            }),
            200,
          );
          expect(excelB.data.status_code).toBe(3102);
          expect(excelB.data.covered_line_count).toBe(0);

          const posShape = (token: string) => get(token, `/api/v1/stores/${under.storeId}/ch3/pos`);
          for (const token of [city, mgr]) {
            const view = take<{
              data: {
                commercial_hidden: boolean;
                lines: Array<{ item_code: string | null; po_uploaded: boolean }>;
                uploaded_pos: Array<{ id: string; base_amount_paise: number | null; tax_paise: number | null; held_advance_paise: number | null }>;
              };
            }>(await posShape(token), 200);
            expect(view.data.commercial_hidden).toBe(true);
            expect(view.data.lines.find((line) => line.item_code === 'SYN-CIV-001')?.po_uploaded).toBe(true);
            expect(view.data.lines.find((line) => line.item_code === 'SYN-NORC-001')?.po_uploaded).toBe(false);
            expect(view.data.uploaded_pos.length).toBeGreaterThan(0);
            for (const po of view.data.uploaded_pos) {
              expect(po.base_amount_paise).toBeNull();
              expect(po.tax_paise).toBeNull();
              expect(po.held_advance_paise).toBeNull();
            }
          }

          const viewA = take<{ data: { uploaded_pos: Array<{ id: string }> } }>(await posShape(vendorA), 200);
          expect(viewA.data.uploaded_pos.map((po) => po.id)).toEqual([passedA.data.uploaded_po_id]);
          const viewB = take<{ data: { uploaded_pos: Array<{ id: string }> } }>(await posShape(vendorB), 200);
          expect(viewB.data.uploaded_pos.map((po) => po.id)).toEqual([passedB.data.uploaded_po_id]);
          expect(viewA.data.uploaded_pos.some((po) => po.id === passedB.data.uploaded_po_id)).toBe(false);
          expect(viewB.data.uploaded_pos.some((po) => po.id === passedA.data.uploaded_po_id)).toBe(false);

          const pi = take<{
            data: { handoff_kind_code: number; handoff_status_code: number; pi_status_code: number; po_advance_pi_id: string; finance_tracker_handoff_id: string };
          }>(
            await post(pm, `/api/v1/stores/${under.storeId}/uploaded-pos/${passedA.data.uploaded_po_id}/confirm-advance-pi`, {
              pi_number: 'PI-A-001',
              pi_amount_paise: 500_000,
              tax_paise: 0,
            }),
            200,
          );
          expect(pi.data.handoff_kind_code).toBe(9798);
          expect(pi.data.handoff_status_code).toBe(8810);
          expect(pi.data.pi_status_code).toBe(2103);

          const paid = take<{ data: { status_code: number; handoff_status_code: number } }>(
            await post(finance, `/api/v1/stores/${under.storeId}/uploaded-pos/${passedA.data.uploaded_po_id}/transitions`, {
              to_code: 3103,
              expected_version: excelA.receipt.version,
              mode: 'utr_paid',
              utr_ref: 'UTRCH3A001',
              paid_on: indiaToday(),
              amount_paise: 500_000,
            }),
            200,
          );
          expect(paid.data.status_code).toBe(3103);
          expect(paid.data.handoff_status_code).toBe(8830);

          const credited = take<{ data: { status_code: number; version: number } }>(
            await post(finance, `/api/v1/stores/${under.storeId}/uploaded-pos/${passedB.data.uploaded_po_id}/transitions`, {
              to_code: 3103,
              expected_version: excelB.receipt.version,
              mode: 'ch2_gc_credit',
              paid_on: indiaToday(),
            }),
            200,
          );
          expect(credited.data.status_code).toBe(3103);
          const dup = await post(finance, `/api/v1/stores/${under.storeId}/uploaded-pos/${passedB.data.uploaded_po_id}/transitions`, {
            to_code: 3103,
            expected_version: credited.data.version,
            mode: 'ch2_gc_credit',
            paid_on: indiaToday(),
          });
          expect(take<{ error: { code: string } }>(dup, 409).error.code).toBe('DUPLICATE_CONFLICT');

          await seeAll(outer, seeded.users.finance.id);
          const ledger = await outer.query<{
            po_a: number;
            po_b: number;
            pay_a: string;
            pay_b: string;
            pay_b_amt: string;
            handoff: number;
            pi_status: number;
            cover: number | null;
          }>(
            `SELECT
               (SELECT status_code FROM tvastar.uploaded_po WHERE id = $1::bigint) AS po_a,
               (SELECT status_code FROM tvastar.uploaded_po WHERE id = $2::bigint) AS po_b,
               (SELECT count(*) FROM tvastar.payment_record WHERE uploaded_po_id = $1::bigint AND payment_kind_code = 9572)::text AS pay_a,
               (SELECT count(*) FROM tvastar.payment_record WHERE uploaded_po_id = $2::bigint AND payment_kind_code = 9571)::text AS pay_b,
               (SELECT coalesce(sum(amount_paise), 0) FROM tvastar.payment_record WHERE uploaded_po_id = $2::bigint AND payment_kind_code = 9571)::text AS pay_b_amt,
               (SELECT status_code FROM tvastar.finance_tracker_handoff WHERE id = $3::bigint) AS handoff,
               (SELECT status_code FROM tvastar.po_advance_pi WHERE id = $4::bigint) AS pi_status,
               (SELECT po_status_code FROM tvastar.boq_line_po_coverage WHERE store_boq_line_id = $5::bigint) AS cover`,
            [passedA.data.uploaded_po_id, passedB.data.uploaded_po_id, pi.data.finance_tracker_handoff_id, pi.data.po_advance_pi_id, under.boqLineId],
          );
          const row = ledger.rows[0];
          expect(Number(row?.po_a)).toBe(3103);
          expect(Number(row?.po_b)).toBe(3103);
          expect(Number(row?.pay_a)).toBe(1);
          expect(Number(row?.pay_b)).toBe(1);
          expect(Number(row?.pay_b_amt)).toBe(CH2_GC_PAISE);
          expect(Number(row?.handoff)).toBe(8830);
          expect(Number(row?.pi_status)).toBe(2104);
          expect(Number(row?.cover)).toBe(3103);

          const budget = await get(pm, `/api/v1/stores/${under.storeId}/ch3/budget`);
          expect(take<{ error: { code: string } }>(budget, 404).error.code).toBe('NOT_FOUND');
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

async function seedRatesAndSecondLine(
  client: PoolClient,
  seeded: SeededTestUsers,
  underStoreId: string,
  boqLineId: string | null,
  underCityId: string,
  ceoCityId: string,
): Promise<void> {
  if (!boqLineId) throw new Error('ch3 fixture has no BOQ line');
  const item = await client.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.item_catalogue
      WHERE active = true AND lower(btrim(item_code)) = 'syn-civ-001'
      LIMIT 1`,
  );
  let itemId = item.rows[0]?.id;
  if (!itemId) {
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO tvastar.item_catalogue (item_code, default_po_type_code, unit, specification, active)
       VALUES ('SYN-CIV-001', 9101, 'sqft', 'Synthetic gypsum partition 100mm', true)
       RETURNING id::text AS id`,
    );
    itemId = inserted.rows[0]?.id;
  }
  if (!itemId) throw new Error('item catalogue insert failed');

  const src = await client.query<{ source_file_id: string; parsed_document_id: string }>(
    `SELECT source_file_id::text AS source_file_id, parsed_document_id::text AS parsed_document_id
       FROM tvastar.store_boq_line WHERE id = $1::bigint`,
    [boqLineId],
  );
  const fileId = src.rows[0]?.source_file_id;
  const docId = src.rows[0]?.parsed_document_id;
  if (!fileId || !docId) throw new Error('BOQ source file missing');
  await client.query(
    `INSERT INTO tvastar.store_boq_line (
       store_id, boq_version_no, line_no, source_file_id, parsed_document_id,
       started_from_sqft, package_code, work_category, item_code, po_type_code,
       title, specification, unit, quantity
     ) VALUES (
       $1::bigint, 1, 2, $2::uuid, $3::bigint,
       200, 9151, 'Civil & Partitions', 'SYN-NORC-001', 9101,
       'Bespoke Norc Fitting', 'one off fitting', 'nos', 1
     )`,
    [underStoreId, fileId, docId],
  );

  await insertRate(client, seeded.vendors.buildA, underCityId, itemId, CIV_RATE_PAISE, seeded.users.procurement.id);
  await insertRate(client, seeded.vendors.buildB, ceoCityId, itemId, CEO_RATE_PAISE, seeded.users.procurement.id);

  await client.query(
    `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
     VALUES ($1::bigint, $2::bigint, 9019, $3::bigint),
            ($4::bigint, $2::bigint, 9019, $3::bigint)`,
    [seeded.users.vendorA.id, underStoreId, seeded.users.pm.id, seeded.users.vendorB.id],
  );
}

async function insertRate(
  client: PoolClient,
  vendorId: string,
  cityId: string,
  itemId: string,
  ratePaise: number,
  actorId: string,
): Promise<void> {
  const version = await client.query<{ id: string }>(
    `INSERT INTO tvastar.rate_contract_version (
       vendor_company_id, city_id, version_no, start_date, change_reason, created_by
     ) VALUES (
       $1::bigint, $2::bigint, 1, (now() AT TIME ZONE 'Asia/Kolkata')::date - 1, 'seed', $3::bigint
     )
     RETURNING id::text AS id`,
    [vendorId, cityId, actorId],
  );
  const versionId = version.rows[0]?.id;
  if (!versionId) throw new Error('rate contract version insert failed');
  await client.query(
    `INSERT INTO tvastar.rate_contract_line (rate_contract_version_id, item_id, rate_paise, tax_bp)
     VALUES ($1::bigint, $2::bigint, $3::bigint, 1800)`,
    [versionId, itemId, ratePaise],
  );
}
