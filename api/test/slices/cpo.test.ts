// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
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
type Seeded = Awaited<ReturnType<typeof seedSyntheticUsers>>;
type Obj = Record<string, unknown>;
interface Ok<T = Obj> { data: T }
interface Err { error: { code: string } }

function take<T>(res: Injected, status: number): T {
  const parsed = res.json() as T;
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

const ROLE_KEYS = [
  'retailHead', // 9005 (non-commercial, DM-W307)
  'procurement', // 9008
  'finance', // 9010
  'cityFm', // 9012
  'centralFm', // 9013
  'storeMgr', // 9014
  'cpo', // 9016
  'vendorA', // 9019
  'toolAdmin', // 9020
  'reporter', // 9026
] as const;
type RoleKey = (typeof ROLE_KEYS)[number];

interface World {
  outer: PoolClient;
  app: FastifyInstance;
  seeded: Seeded;
  tokens: Record<RoleKey, string>;
  post: (token: string, url: string, payload: unknown) => Promise<Injected>;
  get: (token: string, url: string) => Promise<Injected>;
  scopeAll: (commercial: boolean) => Promise<void>;
  /** Direct fixture SQL, always run under the all-scope commercial-on fixture scope. */
  q: <T extends Obj>(sql: string, params?: unknown[]) => Promise<T[]>;
  photo: (storeId: string, label: string, camera?: boolean) => Promise<string>;
}

let rawPool: Pool;

async function withWorld(label: string, body: (w: World) => Promise<void>): Promise<void> {
  const outer = await rawPool.connect();
  try {
    await outer.query('BEGIN');
    const spPool = createSavepointPoolAdapter(outer);
    const seeded = await seedSyntheticUsers(outer);
    const env = parseApiEnv({
      TVASTAR_ENV: 'test',
      NODE_ENV: 'test',
      TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
      DATABASE_URL: TEST_DB_URL,
      TVASTAR_ENABLE_DEV_AUTH: 'true',
      STORAGE_BACKEND: 'local',
      LOCAL_STORAGE_DIR: '/tmp/tvastar-cpo-unused',
      AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
    });
    const { app } = await buildApiServer({ env, pool: spPool });
    try {
      const login = async (email: string, device: string): Promise<string> => {
        const res = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: { email_ci: email, client_kind_code: 9498, device_id: `${device}-${label}` },
        });
        return take<{ data: { access_token: string } }>(res, 200).data.access_token;
      };
      const u = seeded.users;
      const emails: Record<RoleKey, string> = {
        retailHead: u.retailHeadAllIndia.emailCi,
        procurement: u.procurement.emailCi,
        finance: u.finance.emailCi,
        cityFm: u.cityFmBlr.emailCi,
        centralFm: u.centralFm.emailCi,
        storeMgr: u.storeMgr.emailCi,
        cpo: u.cpo.emailCi,
        vendorA: u.vendorA.emailCi,
        toolAdmin: u.toolAdmin.emailCi,
        reporter: u.reporterBlr.emailCi,
      };
      const tokens = {} as Record<RoleKey, string>;
      for (const key of ROLE_KEYS) tokens[key] = await login(emails[key], `cpo-${key}`);

      const scopeAll = async (commercial: boolean): Promise<void> => {
        await outer.query(
          `SELECT set_config('app.scope_all', 'on', true),
                  set_config('app.commercial_allowed', $2, true),
                  set_config('app.user_id', $1, true),
                  set_config('app.role_codes', '9002', true)`,
          [u.pm.id, commercial ? 'on' : 'off'],
        );
      };
      const world: World = {
        outer,
        app,
        seeded,
        tokens,
        post: (token, url, payload) =>
          app.inject({
            method: 'POST',
            url,
            headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
            payload: payload as never,
          }),
        get: (token, url) => app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } }),
        scopeAll,
        q: async (sql, params = []) => {
          await scopeAll(true);
          return (await outer.query(sql, params)).rows as never;
        },
        photo: async (storeId, name, camera = true) => {
          await scopeAll(true);
          const sha = createHash('sha256').update(`cpo-${label}-${name}-${storeId}`).digest('hex');
          const res = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.file_blob (
               sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
               captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m, store_id, is_commercial, uploaded_by
             ) VALUES (
               $1, 'image/jpeg', 128, $2, 9362::smallint, $3::smallint,
               CASE WHEN $4::boolean THEN now() ELSE NULL END, CASE WHEN $4::boolean THEN 13000000 ELSE NULL END,
               CASE WHEN $4::boolean THEN 77500000 ELSE NULL END, CASE WHEN $4::boolean THEN 5 ELSE NULL END,
               $5::bigint, false, $6::bigint
             ) RETURNING id::text AS id`,
            [sha, `${name}.jpg`, camera ? 9301 : 9302, camera, storeId, u.pm.id],
          );
          return res.rows[0]?.id ?? '';
        },
      };
      await scopeAll(true);
      await body(world);
    } finally {
      await app.close();
    }
  } finally {
    await outer.query('ROLLBACK');
    outer.release();
  }
}

describe('CPO ticketing end-to-end lifecycle slice (016, C08 §3)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'runs lists 61..63 -> 3D/BOQ -> intake -> safety floor -> dispatch -> DLP hold -> proof -> close -> cost/PO dedupe -> Finance hand-off -> reopen, then reports',
    async () => {
      await withWorld('life', async (w) => {
        const { users, clusters, vendors } = w.seeded;
        const pmId = users.pm.id;
        const store = await createStoreAtStage(w.outer, 'ch7', {
          cityCode: 'BLR', createdBy: pmId, pmUserId: pmId, storeName: 'CPO Lifecycle Store',
        });
        await w.q(`UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`, [store.storeId, clusters.blrEast]);
        const sid = store.storeId;
        const ver = async (issueId: string): Promise<number> =>
          (await w.q<{ version: number }>(`SELECT version FROM tvastar.cpo_issue WHERE id = $1::bigint`, [issueId]))[0]?.version ?? 0;
        const status = async (issueId: string): Promise<number> =>
          (await w.q<{ status_code: number }>(`SELECT status_code FROM tvastar.cpo_issue WHERE id = $1::bigint`, [issueId]))[0]?.status_code ?? 0;

        // ---- Lists 61..63: keeper reads + active master versions; non-keepers refused ----
        const keepers: Record<number, number> = {};
        for (const [list, token] of [[61, w.tokens.cpo], [62, w.tokens.procurement], [63, w.tokens.centralFm]] as const) {
          const view = take<Ok<{ list_no: number; active_version: { keeper_role_code: number } | null }>>(await w.get(token, `/api/v1/settings/lists/${list}`), 200).data;
          expect(view.list_no).toBe(list);
          keepers[list] = view.active_version?.keeper_role_code ?? 0;
        }
        expect(keepers[61]).toBe(9016); // CPO is the sole List 61 keeper/ratifier
        expect(keepers[63]).toBe(9013); // Central FM keeps the taxonomy
        const active = await w.q<{ kind_code: number; n: number }>(
          `SELECT kind_code, count(*)::int AS n FROM tvastar.master_version WHERE kind_code IN (9755, 9756, 9757) GROUP BY kind_code ORDER BY kind_code`);
        expect(active.map((a) => a.kind_code)).toEqual([9755, 9756, 9757]);
        const rules = await w.q<{ n: number }>(
          `SELECT count(*)::int AS n FROM tvastar.cpo_policy_matrix_row WHERE status_code IN (6810, 6820) AND site_kind_code = 4710`);
        expect(rules[0]?.n).toBeGreaterThan(0);

        // ---- Store 3d-zones-and-boq ----
        const zones = take<Ok<{ store: { id: string }; boq_lines: Array<{ boq_ceiling_paise: string | null }> }>>(
          await w.get(w.tokens.storeMgr, `/api/v1/stores/${sid}/3d-zones-and-boq`), 200).data;
        expect(zones.store.id).toBe(sid);
        expect(zones.boq_lines.length).toBeGreaterThan(0);
        for (const line of zones.boq_lines) expect(line.boq_ceiling_paise).toBeNull(); // DM-W307: Store Manager never sees ceilings

        // ---- DLP retention record on the build PO (R10) so intake binds it ----
        const buildPo = (await w.q<{ id: string; vendor_company_id: string; source_file_id: string }>(
          `SELECT id::text AS id, vendor_company_id::text AS vendor_company_id, source_file_id::text AS source_file_id
             FROM tvastar.uploaded_po WHERE store_id = $1::bigint AND po_type_code = 9101`, [sid]))[0];
        if (!buildPo) throw new Error('fixture store has no 9101 build PO');
        const billDoc = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.parsed_document (store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
                                                parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at)
           VALUES ($1::bigint, $2::uuid, 9319::smallint, true, $3::bigint, 9810::smallint, 8730::smallint,
                   '{"synthetic":true}'::jsonb, $4::bigint, now()) RETURNING id::text AS id`,
          [sid, buildPo.source_file_id, buildPo.vendor_company_id, pmId]))[0];
        const finalBill = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.final_bill (store_id, uploaded_po_id, vendor_company_id, bill_no, version_no, bill_file_id, bill_parsed_document_id,
                                           billed_base_paise, billed_tax_paise, payable_base_paise, payable_tax_paise, retention_held_paise,
                                           due_now_paise, status_code, submitted_by)
           VALUES ($1::bigint, $2::bigint, $3::bigint, 'SYN-CPO-FB', 1, $4::uuid, $5::bigint, 10000000, 1800000, 10000000, 1800000,
                   500000, 11300000, 6005::smallint, $6::bigint) RETURNING id::text AS id`,
          [sid, buildPo.id, buildPo.vendor_company_id, buildPo.source_file_id, billDoc?.id, pmId]))[0];
        const retention = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.retention_record (store_id, uploaded_po_id, final_bill_id, vendor_company_id, held_amount_paise, retention_months,
                                                 held_from_date, release_due_date, status_code)
           VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint, 500000, 6, (now() AT TIME ZONE 'Asia/Kolkata')::date,
                   (now() AT TIME ZONE 'Asia/Kolkata')::date + 180, 6301::smallint) RETURNING id::text AS id`,
          [sid, buildPo.id, finalBill?.id, buildPo.vendor_company_id]))[0];
        const retentionId = retention?.id ?? '';

        // ---- POST /api/v1/issues (5850 Tvastar-first outbox, 7410) ----
        const intake = (affected: number, safety = false) => ({
          store_id: sid, zone_3d_code: 3630, trade_code: 3710, component_id: '31', fault_id: '4',
          affected_code: affected, extent_code: 5981, safety_risk: safety, note_text: 'door frame broken', idempotency_key: generateUuidV7(),
        });
        const openingReporter = take<Err>(await w.post(w.tokens.retailHead, '/api/v1/issues', intake(5913)), 403);
        expect(openingReporter.error.code).toBe('FORBIDDEN_ROLE'); // 9005 is strictly read-only (DM-W307)
        const created = take<Ok<{ issue_id: string; ticket_id: string; status_code: number; triage_state_code: number; severity_code: number; entitlement_band_code: number }>>(
          await w.post(w.tokens.cpo, '/api/v1/issues', intake(5913)), 201).data; // commercial caller: DLP retention is RLS-gated (R10)
        expect(created).toMatchObject({ status_code: 7410, triage_state_code: 5850, severity_code: 4810, entitlement_band_code: 4910 });
        const i1 = created.issue_id;
        const ticket = await w.q<{ triage_state_code: number; osticket_number: string | null }>(
          `SELECT triage_state_code, osticket_number FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [created.ticket_id]);
        expect(ticket[0]).toMatchObject({ triage_state_code: 5850, osticket_number: null });
        const retained = await w.q<{ retention_record_id: string | null }>(
          `SELECT retention_record_id::text AS retention_record_id FROM tvastar.cpo_issue WHERE id = $1::bigint`, [i1]);
        expect(retained[0]?.retention_record_id).toBe(retentionId);

        // ---- duplicate chaser + safety floor 4820 (CPO-03 / CPO-07) ----
        const dups = take<Ok<{ duplicates: Array<{ issue_id: string }> }>>(
          await w.get(w.tokens.storeMgr, `/api/v1/issues/duplicates?storeId=${sid}&componentId=31&faultId=4`), 200).data.duplicates;
        expect(dups.map((d) => d.issue_id)).toContain(i1);
        const lowSev = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', { ...intake(5921), idempotency_key: generateUuidV7() }), 201);
        // Rule 62: Sev 4840 for this impact; keep it for the recurrence step later by creating it only after I1 closes.
        const floorIssueId = lowSev.data.issue_id;
        const before = await w.q<{ severity_code: number }>(`SELECT severity_code FROM tvastar.cpo_issue WHERE id = $1::bigint`, [floorIssueId]);
        expect(before[0]?.severity_code).toBe(4840);
        const reportBody = { idempotency_key: generateUuidV7(), safety_risk: true, note_text: 'sparks near the door closer', is_component_level_match: true };
        take<Ok>(await w.post(w.tokens.centralFm, `/api/v1/issues/${floorIssueId}/reports`, reportBody), 200);
        take<Ok>(await w.post(w.tokens.centralFm, `/api/v1/issues/${floorIssueId}/reports`, reportBody), 200); // idempotent replay by body key
        const floored = await w.q<{ severity_code: number; safety_risk: boolean; duplicate_report_count: number }>(
          `SELECT severity_code, safety_risk, duplicate_report_count FROM tvastar.cpo_issue WHERE id = $1::bigint`, [floorIssueId]);
        expect(floored[0]).toMatchObject({ severity_code: 4820, safety_risk: true, duplicate_report_count: 2 });
        const floorOverride = await w.q<{ overridden_severity_code: number }>(
          `SELECT overridden_severity_code FROM tvastar.cpo_issue_override WHERE issue_id = $1::bigint`, [floorIssueId]);
        expect(floorOverride.map((o) => o.overridden_severity_code)).toEqual([4820]);

        // ---- assign (7410 -> 7420) ----
        expect(take<Err>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/assign`, { assigned_vendor_company_id: vendors.buildA, expected_version: await ver(i1) }), 403).error.code).toBe('FORBIDDEN_ROLE');
        const assigned = take<Ok<{ status_code: number; active_dlp_retention_id: string | null }>>(
          await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/assign`, {
            assigned_vendor_company_id: vendors.buildA, promised_visit_at: new Date(Date.now() + 3_600_000).toISOString(), expected_version: await ver(i1),
          }), 200).data;
        expect(assigned).toMatchObject({ status_code: 7420, active_dlp_retention_id: retentionId });

        // ---- flag-retention-defect -> 6303 (Central FM / CPO only) ----
        const holdBody = { retention_record_id: retentionId, reason: 'Door frame cracked inside the DLP window' };
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/flag-retention-defect`, holdBody), 403).error.code).toBe('FORBIDDEN_ROLE');
        const hold = take<Ok<{ retention_status_code: number }>>(await w.post(w.tokens.cpo, `/api/v1/issues/${i1}/flag-retention-defect`, holdBody), 200).data;
        expect(hold.retention_status_code).toBe(6303);
        const held = await w.q<{ status_code: number; hold_reason: string }>(
          `SELECT status_code, hold_reason FROM tvastar.retention_record WHERE id = $1::bigint`, [retentionId]);
        expect(held[0]).toMatchObject({ status_code: 6303 });
        const holdAudit = await w.q<{ to_code: number; delta_json: unknown }>(
          `SELECT to_code, delta_json FROM tvastar.audit_event WHERE subject_table = 'retention_record' AND subject_id = $1`, [retentionId]);
        expect(holdAudit[0]?.to_code).toBe(6303);
        expect(JSON.stringify(holdAudit[0]?.delta_json)).not.toMatch(/paise/); // DM-W307: no amounts in audit

        // ---- mark-contained (7430) -> record-proof (7440) with camera-first proof ----
        const gallery = await w.photo(sid, 'gallery', false);
        const contain = await w.photo(sid, 'contain');
        const proof = await w.photo(sid, 'proof');
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/mark-contained`, { containment_proof_file_id: gallery, expected_version: await ver(i1) }), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        take<Ok>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/mark-contained`, { containment_proof_file_id: contain, expected_version: await ver(i1) }), 200);
        expect(await status(i1)).toBe(7430);
        const containedAt = await w.q<{ containment_met_at: string | null }>(`SELECT containment_met_at::text AS containment_met_at FROM tvastar.cpo_issue WHERE id = $1::bigint`, [i1]);
        expect(containedAt[0]?.containment_met_at).toBeTruthy();
        take<Ok>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/record-proof`, { repair_proof_file_id: proof, expected_version: await ver(i1) }), 200);
        expect(await status(i1)).toBe(7440);

        // ---- confirm-fix (7450) -> batch-accept-close (7460) ----
        expect(take<Err>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/confirm-fix`, { accepted: true, expected_version: 999 }), 409).error.code).toBe('VERSION_CONFLICT');
        take<Ok>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/confirm-fix`, { accepted: true, expected_version: await ver(i1) }), 200);
        expect(await status(i1)).toBe(7450);
        expect(take<Err>(await w.post(w.tokens.storeMgr, '/api/v1/issues/batch-accept-close', { action: 'accept_close', items: [{ issue_id: i1, expected_version: await ver(i1) }] }), 403).error.code).toBe('FORBIDDEN_ROLE');
        const closed = take<Ok<{ updated_count: number; status_code: number }>>(
          await w.post(w.tokens.centralFm, '/api/v1/issues/batch-accept-close', { action: 'accept_close', items: [{ issue_id: i1, expected_version: await ver(i1) }] }), 200).data;
        expect(closed).toMatchObject({ updated_count: 1, status_code: 7460 });
        expect(await status(i1)).toBe(7460);

        // ---- DMW-232: a same-fault twin opened within 30 days of the 7460 close auto-links 7492 ----
        const twin = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921)), 201).data.issue_id;
        const link = await w.q<{ parent_issue_id: string; link_kind_code: number }>(
          `SELECT parent_issue_id::text AS parent_issue_id, link_kind_code FROM tvastar.cpo_issue_link WHERE child_issue_id = $1::bigint`, [twin]);
        expect(link).toEqual([{ parent_issue_id: i1, link_kind_code: 7492 }]);

        // ---- costs: direct repair bills, Upkeep PO dedupe (5750, DMW-233), DLP/warranty zero-cost ----
        const incurred = new Date().toISOString();
        const bill = (gross: number, taxable: number, gst: number) => ({ cost_kind_code: 5791, gross_paise: gross, taxable_paise: taxable, gst_paise: gst, unit_code: 9164, incurred_at: incurred });
        expect(take<Err>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/costs`, bill(1_180_000, 1_000_000, 180_000)), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/costs`, { ...bill(0, 0, 0) }), 422).error.code).toBe('VALIDATION_FAILED'); // zero needs a reason
        const costA = take<Ok<{ cost_id: string; status_code: number }>>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/costs`, bill(1_180_000, 1_000_000, 180_000)), 201).data;
        const costB = take<Ok<{ cost_id: string; status_code: number }>>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/costs`, bill(590_000, 500_000, 90_000)), 201).data;
        expect([costA.status_code, costB.status_code]).toEqual([5720, 5720]); // verified repair bills

        // DMW-233: Upkeep PO 9111 counts once. The PO-linked repair cost (5750) never double-counts in store TCO.
        const upkeepPo = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.uploaded_po (store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
                                            status_code, requested_by, uploaded_by, uploaded_at, confirmed_by, confirmed_at)
           VALUES ($1::bigint, 'SYN-UPKEEP-9111', 9111::smallint, $2::bigint, $3::uuid, $4::bigint, 3102::smallint, $5::bigint, $5::bigint, now(), $5::bigint, now())
           RETURNING id::text AS id`,
          [sid, buildPo.vendor_company_id, buildPo.source_file_id, billDoc?.id, pmId]))[0]?.id ?? '';
        await w.q(
          `INSERT INTO tvastar.uploaded_po_commercial (uploaded_po_id, base_amount_paise, tax_paise, source_file_id, updated_by)
           VALUES ($1::bigint, 2000000, 360000, $2::uuid, $3::bigint)`, [upkeepPo, buildPo.source_file_id, pmId]);
        const poLine = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.uploaded_po_line (uploaded_po_id, line_no, description, unit, quantity, rate_paise, amount_paise)
           VALUES ($1::bigint, 1, 'Upkeep AMC visit', 'job', 1, 2000000, 2000000) RETURNING id::text AS id`, [upkeepPo]))[0]?.id ?? '';
        const poCost = (extra: Obj = {}) => ({
          cost_kind_code: 5792, uploaded_po_id: upkeepPo, uploaded_po_line_id: poLine,
          gross_paise: 2_360_000, taxable_paise: 2_000_000, gst_paise: 360_000, unit_code: 9164, incurred_at: incurred, ...extra,
        });
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/costs`, poCost()), 403).error.code).toBe('FORBIDDEN_ROLE'); // link_po is not a City FM action
        const poLinked = take<Ok<{ cost_id: string; status_code: number }>>(await w.post(w.tokens.cpo, `/api/v1/issues/${i1}/costs`, poCost()), 201).data;
        expect(poLinked.status_code).toBe(5750); // linked_upkeep_po single-count (DMW-233)
        expect(take<Err>(await w.post(w.tokens.cpo, `/api/v1/issues/${i1}/costs`, poCost()), 409).error.code).toBe('DUPLICATE_CONFLICT'); // partial unique index on the PO line

        // DM-W307 DLP/warranty zero-cost declaration (5793, reason 5781) feeds dlp_warranty_saved_paise.
        const zeroCost = take<Ok<{ cost_id: string; status_code: number }>>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/costs`, {
          cost_kind_code: 5793, gross_paise: 0, zero_cost_reason_code: 5781, unit_code: 9164, incurred_at: incurred,
        }), 201).data;
        expect(zeroCost.status_code).not.toBe(5770);

        // ---- sla-adherence (S6): PERCENTILE_CONT P50/P90 + < 12 sample guard (DM-W343) ----
        const slaUrl = `/api/v1/reports/cpo/sla-adherence?store_id=${sid}`;
        const sla = take<Ok<{
          closed_total: number; min_cell_sample: number; p50_resolution_hours: number | null; p90_resolution_hours: number | null;
          band_adherence: Record<string, number | null>; adherence_matrix_rows: Array<{ adherence_pct: number | null; p50_resolution_hours: number | null }>;
        }>>(await w.get(w.tokens.cpo, slaUrl), 200).data;
        expect(sla.closed_total).toBe(1);
        expect(sla.min_cell_sample).toBe(12);
        expect(Object.values(sla.band_adherence)).toEqual([null, null, null, null, null]); // 1 closed issue < 12: percentages withheld
        expect(sla.p50_resolution_hours).not.toBeNull();
        expect(sla.p90_resolution_hours).toBe(sla.p50_resolution_hours); // single sample: P50 == P90
        for (const row of sla.adherence_matrix_rows) expect([row.adherence_pct, row.p50_resolution_hours]).toEqual([null, null]);
        const slaRetail = take<Ok<{ closed_total: number }>>(await w.get(w.tokens.retailHead, slaUrl), 200).data; // 9005 reads analytics read-only
        expect(slaRetail.closed_total).toBe(1);
        for (const k of ['storeMgr', 'vendorA', 'toolAdmin', 'reporter', 'procurement', 'finance'] as const) {
          expect(take<Err>(await w.get(w.tokens[k], slaUrl), 403).error.code).toBe('FORBIDDEN_ROLE');
        }
        expect(take<Err>(await w.get(w.tokens.cpo, `${slaUrl}&bogus=1`), 422).error.code).toBe('VALIDATION_FAILED');

        // ---- upkeep-tco (S7): DMW-233 single count + DM-W307 commercial gate ----
        const tcoUrl = `/api/v1/reports/cpo/upkeep-tco?store_id=${sid}`;
        type Tco = {
          verified_upkeep_paise: string; median_store_tco_paise: string; p90_store_tco_paise: string; dlp_warranty_saved_paise: string | null;
          cost_known_closed_count: number; closed_maintenance_total: number; finance_handoff_ready_rows: Array<{ cost_id: string }>;
          spend_by_trade: Array<{ spend_paise: string }>;
        };
        const tco = take<Ok<Tco>>(await w.get(w.tokens.cpo, tcoUrl), 200).data;
        // direct repair bills 1_180_000 + 590_000 (PO-linked 5750 cost excluded) + Upkeep PO 9111 once (2_000_000 + 360_000).
        expect(tco.verified_upkeep_paise).toBe('4130000');
        expect(tco.median_store_tco_paise).toBe('4130000'); // PERCENTILE_CONT over the single filtered store
        expect(tco.p90_store_tco_paise).toBe('4130000');
        expect(tco.spend_by_trade.reduce((s, r) => s + BigInt(r.spend_paise), 0n)).toBe(1_770_000n);
        expect(tco.cost_known_closed_count).toBe(1);
        expect(tco.closed_maintenance_total).toBe(1);
        expect(tco.dlp_warranty_saved_paise).toMatch(/^\d+$/);
        const readyIds = tco.finance_handoff_ready_rows.map((r) => r.cost_id);
        expect(readyIds).toEqual(expect.arrayContaining([costA.cost_id, costB.cost_id]));
        expect(readyIds).not.toContain(poLinked.cost_id); // 5750 never queues for Finance (single count)
        const cityTco = take<Ok<Tco>>(await w.get(w.tokens.cityFm, tcoUrl), 200).data; // upkeep.cost.read (DMW-185)
        expect(cityTco.dlp_warranty_saved_paise).toBeNull(); // DM-W307: non-commercial City FM never sees DLP/warranty savings
        expect(cityTco.verified_upkeep_paise).toBe('1770000'); // uploaded_po_commercial stays behind commercial RLS: Upkeep PO 9111 amount not leaked
        for (const k of ['retailHead', 'storeMgr', 'vendorA', 'toolAdmin', 'reporter'] as const) {
          expect(take<Err>(await w.get(w.tokens[k], tcoUrl), 403).error.code).toBe('FORBIDDEN_ROLE');
        }
        for (const k of ['procurement', 'finance'] as const) take<Ok<Tco>>(await w.get(w.tokens[k], tcoUrl), 200);

        // ---- POST /api/v1/costs/hand-off-finance: 5720/5740 -> 5760 + finance_tracker_handoff 9790 ----
        const handoffBody = { cost_ids: [costA.cost_id, costB.cost_id] };
        for (const k of ['cpo', 'cityFm', 'storeMgr', 'retailHead'] as const) {
          expect(take<Err>(await w.post(w.tokens[k], '/api/v1/costs/hand-off-finance', handoffBody), 403).error.code).toBe('FORBIDDEN_ROLE');
        }
        expect(take<Err>(await w.post(w.tokens.finance, '/api/v1/costs/hand-off-finance', { cost_ids: [poLinked.cost_id] }), 404).error.code).toBe('NOT_FOUND'); // 5750 never hands off
        const handed = take<Ok<{ handed_off_count: number; status_code: number }>>(await w.post(w.tokens.finance, '/api/v1/costs/hand-off-finance', handoffBody), 200).data;
        expect(handed).toEqual({ handed_off_count: 2, status_code: 5760 });
        const costRows = await w.q<{ id: string; status_code: number; finance_tracker_handoff_id: string | null }>(
          `SELECT id::text AS id, status_code, finance_tracker_handoff_id::text AS finance_tracker_handoff_id FROM tvastar.cpo_issue_cost WHERE id = ANY($1::bigint[]) ORDER BY id`,
          [[costA.cost_id, costB.cost_id]]);
        expect(costRows.map((r) => r.status_code)).toEqual([5760, 5760]);
        expect(costRows.every((r) => r.finance_tracker_handoff_id !== null)).toBe(true);
        const handoffs = await w.q<{ handoff_kind_code: number; subject_table: string; idempotency_key: string; status_code: number }>(
          `SELECT handoff_kind_code, subject_table, idempotency_key, status_code FROM tvastar.finance_tracker_handoff WHERE subject_table = 'cpo_issue_cost' AND store_id = $1::bigint ORDER BY subject_id`, [sid]);
        expect(handoffs).toEqual([
          { handoff_kind_code: 9790, subject_table: 'cpo_issue_cost', idempotency_key: `fin:cpo_cost:${costA.cost_id}`, status_code: 8810 },
          { handoff_kind_code: 9790, subject_table: 'cpo_issue_cost', idempotency_key: `fin:cpo_cost:${costB.cost_id}`, status_code: 8810 },
        ]);
        expect(take<Err>(await w.post(w.tokens.finance, '/api/v1/costs/hand-off-finance', handoffBody), 404).error.code).toBe('NOT_FOUND'); // replay: nothing left at 5720/5740
        const handoffAudit = await w.q<{ delta_json: unknown }>(`SELECT delta_json FROM tvastar.audit_event WHERE subject_table = 'cpo_issue_cost' AND to_code = 5760`);
        expect(handoffAudit.length).toBe(1);
        expect(JSON.stringify(handoffAudit[0]?.delta_json)).not.toMatch(/paise/); // DM-W307: no amounts in audit
        const tcoAfter = take<Ok<Tco>>(await w.get(w.tokens.cpo, tcoUrl), 200).data;
        expect(tcoAfter.verified_upkeep_paise).toBe('4130000'); // 5760 stays counted exactly once
        expect(tcoAfter.finance_handoff_ready_rows.map((r) => r.cost_id)).not.toEqual(expect.arrayContaining([costA.cost_id]));
        expect(tcoAfter.finance_handoff_ready_rows.map((r) => r.cost_id)).not.toContain(costB.cost_id);

        // ---- reopen (7470, DMW-188) -> failed_fix row + store-level chronic pair (>= 3 on the same component) ----
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/reopen`, { reason: 'Door jammed again', expected_version: await ver(i1) }), 403).error.code).toBe('FORBIDDEN_ROLE');
        take<Ok>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/reopen`, { reason: 'Door jammed again', expected_version: await ver(i1) }), 200);
        expect(await status(i1)).toBe(7470);

        // ---- facility-health-matrix (S8): chronic_pair_count >= 3 and failed_fix_rows ----
        const hmUrl = `/api/v1/reports/cpo/facility-health-matrix?store_id=${sid}`;
        const hm = take<Ok<{
          chronic_pair_count: number; failed_fix_rows: Array<{ issue_id: string; reopen_count: number; status_code: number }>;
          site_matrix_rows: Array<{ value: number }>; store_downtime_scorecards: Array<{ issue_count: number; p50_open_hours: number | null }>;
        }>>(await w.get(w.tokens.cityFm, hmUrl), 200).data;
        expect(hm.chronic_pair_count).toBe(1); // i1 + floor issue + twin on component 31
        expect(hm.failed_fix_rows.map((r) => r.issue_id)).toEqual([i1]);
        expect(hm.failed_fix_rows[0]).toMatchObject({ reopen_count: 1, status_code: 7470 });
        expect(hm.site_matrix_rows.reduce((s, r) => s + r.value, 0)).toBe(3);
        expect(hm.store_downtime_scorecards[0]).toMatchObject({ issue_count: 3, p50_open_hours: null }); // < 12 sample guard
        const hmRepeat = take<Ok<{ site_matrix_rows: Array<{ value: number }> }>>(await w.get(w.tokens.retailHead, `${hmUrl}&value_mode=repeat_count`), 200).data;
        expect(hmRepeat.site_matrix_rows.reduce((s, r) => s + r.value, 0)).toBe(2); // reopened i1 + linked twin
        for (const k of ['storeMgr', 'vendorA', 'toolAdmin', 'reporter'] as const) {
          expect(take<Err>(await w.get(w.tokens[k], hmUrl), 403).error.code).toBe('FORBIDDEN_ROLE');
        }

        // ---- recurrence-chain: parent i1 -> child twin (7492 within 30 days of close) ----
        const chain = take<Ok<{ chain: Array<{ issue_id: string; link_kind_code: number | null; days_since_parent_close: number | null }> }>>(
          await w.get(w.tokens.centralFm, `/api/v1/reports/cpo/recurrence-chain?storeId=${sid}&componentId=31`), 200).data.chain;
        expect(chain.map((c) => c.issue_id)).toContain(i1);
        const twinRow = chain.find((c) => c.issue_id === twin);
        expect(twinRow).toMatchObject({ link_kind_code: 7492 });
        const failedFix = await w.q<{ link_kind_code: number }>(
          `SELECT link_kind_code FROM tvastar.cpo_issue_link WHERE parent_issue_id = $1::bigint AND child_issue_id = $1::bigint`, [i1]);
        expect(failedFix).toEqual([{ link_kind_code: 7491 }]); // DMW-188 failed-fix self-link
        expect(chain.find((c) => c.issue_id === i1)).toMatchObject({ link_kind_code: 7491 });
        expect(take<Err>(await w.get(w.tokens.cityFm, '/api/v1/reports/cpo/recurrence-chain?storeId=abc&componentId=31'), 422).error.code).toBe('VALIDATION_FAILED');

        // ---- weekly-digests (S9): list + send-test + resend 6930 ----
        const week = '2030-01-07';
        await w.scopeAll(true);
        await w.outer.query(`SELECT set_config('app.role_codes', '9023', true)`); // worker role writes digests (WITH CHECK 9013/9016/9023)
        await w.outer.query(
          `INSERT INTO tvastar.cpo_weekly_report (week_start_ist, summary_payload_json, rendered_html, status_code)
           VALUES ($1::date, '{"sections":7}'::jsonb, '<p>digest</p>', 6910::smallint)`, [week]);
        await w.scopeAll(true);
        const digests = take<Ok<{ digests: Array<{ week_start_ist: string; weekly_report_status_code: number }> }>>(await w.get(w.tokens.cpo, '/api/v1/reports/cpo/weekly-digests'), 200).data.digests;
        expect(digests.find((d) => d.week_start_ist === week)).toMatchObject({ week_start_ist: week, weekly_report_status_code: 6910 });
        expect(take<Err>(await w.get(w.tokens.cityFm, '/api/v1/reports/cpo/weekly-digests'), 403).error.code).toBe('FORBIDDEN_ROLE'); // 9012 has no weekly digest screen
        const sent = take<Ok<{ queued_count: number; week_start_ist: string }>>(await w.post(w.tokens.cpo, `/api/v1/reports/cpo/weekly-digests/${week}/send-test`, {}), 200).data;
        expect(sent).toMatchObject({ queued_count: 2, week_start_ist: week }); // Slack 9751 + email 9752
        expect(take<Err>(await w.post(w.tokens.cpo, '/api/v1/reports/cpo/weekly-digests/2030-02-04/send-test', {}), 404).error.code).toBe('NOT_FOUND');
        expect(take<Err>(await w.post(w.tokens.retailHead, `/api/v1/reports/cpo/weekly-digests/${week}/resend`, {}), 403).error.code).toBe('FORBIDDEN_ROLE');
        const resent = take<Ok<{ status_code: number }>>(await w.post(w.tokens.centralFm, `/api/v1/reports/cpo/weekly-digests/${week}/resend`, {}), 200).data;
        expect(resent.status_code).toBe(6930);
        const digestRow = await w.q<{ status_code: number }>(`SELECT status_code FROM tvastar.cpo_weekly_report WHERE week_start_ist = $1::date`, [week]);
        expect(digestRow[0]?.status_code).toBe(6930);
        await w.scopeAll(true);
        await w.outer.query(`SELECT set_config('app.role_codes', '9023', true)`);
        await w.outer.query(`UPDATE tvastar.cpo_weekly_report SET status_code = 6920 WHERE week_start_ist = $1::date`, [week]);
        expect(take<Err>(await w.post(w.tokens.cpo, `/api/v1/reports/cpo/weekly-digests/${week}/resend`, {}), 404).error.code).toBe('NOT_FOUND'); // fully dispatched
      });
    },
    240_000,
  );
});
