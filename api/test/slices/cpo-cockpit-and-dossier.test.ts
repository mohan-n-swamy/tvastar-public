// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing, C07: Ops Triage Cockpit, Issue Dossier, DLP hold 6303, sticky overrides, PO-deduplicated costs.
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CPO_AFFECTED, CPO_ENTITLEMENT_BAND, CPO_INTAKE_SOURCE, CPO_TRIAGE_STATE } from '@tvastar/core';
import { CpoCockpitResponseSchema, CpoIssueDossierSchema } from '@tvastar/contracts';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage, type StoreAtResult } from '../fixtures/store-at.js';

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
interface Err { error: { code: string; details?: Obj } }

function take<T>(res: Injected, status: number): T {
  const parsed = res.json() as T;
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

/** Asserts an error envelope with the given HTTP status and error code. */
function fail(res: Injected, status: number, code: string): Err {
  const parsed = take<Err>(res, status);
  expect(parsed.error.code).toBe(code);
  return parsed;
}

function insertFile(
  client: PoolClient,
  input: { label: string; kind: number; camera: boolean; storeId: string; uploadedBy: string; commercial?: boolean },
): Promise<string> {
  const sha = createHash('sha256').update(input.label).digest('hex');
  return client
    .query<{ id: string }>(
      `INSERT INTO tvastar.file_blob (
         sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
         captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m, store_id, is_commercial, uploaded_by
       ) VALUES (
         $1, 'image/jpeg', 128, $2, $3::smallint, $4::smallint,
         CASE WHEN $5::boolean THEN now() ELSE NULL END, CASE WHEN $5::boolean THEN 13000000 ELSE NULL END,
         CASE WHEN $5::boolean THEN 77500000 ELSE NULL END, CASE WHEN $5::boolean THEN 5 ELSE NULL END,
         $6::bigint, $8::boolean, $7::bigint
       ) RETURNING id::text AS id`,
      [sha, `${input.label}.jpg`, input.kind, input.camera ? 9301 : 9302, input.camera, input.storeId, input.uploadedBy, input.commercial ?? false],
    )
    .then((res) => {
      const id = res.rows[0]?.id;
      if (id === undefined) throw new Error(`file insert failed for ${input.label}`);
      return id;
    });
}

interface World {
  outer: PoolClient;
  app: FastifyInstance;
  seeded: Seeded;
  tokens: Record<'cityFm' | 'centralFm' | 'storeMgr' | 'cpo' | 'projHead' | 'vendorSite' | 'vendorB', string>;
  post: (token: string, url: string, payload: unknown) => Promise<Injected>;
  get: (token: string, url: string) => Promise<Injected>;
  /** Reset the outer tx GUCs to an internal commercial worker (9023) so fixtures can be inserted directly. */
  asWorker: () => Promise<void>;
  photo: (storeId: string, name: string, camera?: boolean, kind?: number) => Promise<string>;
  q: <T extends Obj>(sql: string, params?: unknown[]) => Promise<T[]>;
  /** Run a statement that is expected to be rejected by the DB without poisoning the outer transaction. */
  rejected: (sql: string, params?: unknown[]) => Promise<string | undefined>;
}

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
      LOCAL_STORAGE_DIR: '/tmp/tvastar-cpo-c07-unused',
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
      const tokens = {
        cityFm: await login(u.cityFmBlr.emailCi, 'c07-cityfm'),
        centralFm: await login(u.centralFm.emailCi, 'c07-cfm'),
        storeMgr: await login(u.storeMgr.emailCi, 'c07-sm'),
        cpo: await login(u.cpo.emailCi, 'c07-cpo'),
        projHead: await login(u.projHead.emailCi, 'c07-ph'),
        vendorSite: await login(u.vendorSiteA.emailCi, 'c07-vs'),
        vendorB: await login(u.vendorB.emailCi, 'c07-vb'),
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
        asWorker: async () => {
          await outer.query(
            `SELECT set_config('app.scope_all', 'on', true),
                    set_config('app.commercial_allowed', 'on', true),
                    set_config('app.settings_keeper', 'on', true),
                    set_config('app.vendor_company_id', '', true),
                    set_config('app.user_id', '', true),
                    set_config('app.role_codes', '9023', true)`,
          );
        },
        photo: (storeId, name, camera = true, kind = 9363) =>
          insertFile(outer, { label: `c07-${label}-${name}-${storeId}`, kind, camera, storeId, uploadedBy: u.pm.id }),
        q: async (sql, params = []) => (await outer.query(sql, params)).rows as never,
        rejected: async (sql, params = []) => {
          await outer.query('SAVEPOINT c07_expect_reject');
          try {
            await outer.query(sql, params);
            await outer.query('RELEASE SAVEPOINT c07_expect_reject');
            return undefined;
          } catch (err) {
            await outer.query('ROLLBACK TO SAVEPOINT c07_expect_reject');
            await outer.query('RELEASE SAVEPOINT c07_expect_reject');
            const code = (err as { code?: unknown }).code;
            return typeof code === 'string' ? code : 'non-pg';
          }
        },
      };
      await world.asWorker();
      await body(world);
    } finally {
      await app.close();
    }
  } finally {
    await outer.query('ROLLBACK');
    outer.release();
  }
}

// ---------------------------------------------------------------------------
// Fixture builders (direct inserts run as internal worker 9023 inside the rolled-back outer tx)
// ---------------------------------------------------------------------------

interface Base {
  policyMvId: string;
  tradeCode: number;
  componentId: string;
  faultId: string;
  rateCardRowId: string;
}

/** Fresh component + fault (never in the shipped catalogue) and one List 62 row of INR 1,000.00 / job for them. */
async function seedBase(w: World): Promise<Base> {
  await w.asWorker();
  const mv = async (kind: number): Promise<string> => {
    const r = await w.q<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = $1::smallint ORDER BY version_no DESC LIMIT 1`,
      [kind],
    );
    const id = r[0]?.id;
    if (!id) throw new Error(`master_version ${kind} missing (run seedCpoPhase2Masters)`);
    return id;
  };
  const [policyMvId, taxonomyMvId, rateMvId] = [await mv(9755), await mv(9757), await mv(9756)];
  const comp = await w.q<{ id: string }>(
    `INSERT INTO tvastar.cpo_component (master_version_id, trade_code, component_name, boq_package_code, build_po_type_code, default_zone_3d_code)
     VALUES ($1::bigint, 3710, 'C07 Test Wall Panel', 9151, 9101, 3610) RETURNING id::text AS id`,
    [taxonomyMvId],
  );
  const fault = await w.q<{ id: string }>(
    `INSERT INTO tvastar.cpo_fault (master_version_id, fault_name) VALUES ($1::bigint, 'C07 test hairline crack') RETURNING id::text AS id`,
    [taxonomyMvId],
  );
  const componentId = comp[0]?.id ?? '';
  const faultId = fault[0]?.id ?? '';
  const rate = await w.q<{ id: string }>(
    `INSERT INTO tvastar.cpo_repair_rate_card_row (master_version_id, rate_code, trade_code, component_id, fault_id, unit_code, repair_rate_paise)
     VALUES ($1::bigint, 'C07-RC-1', 3710, $2::bigint, $3::bigint, 9164, 100000) RETURNING id::text AS id`,
    [rateMvId, componentId, faultId],
  );
  return { policyMvId, tradeCode: 3710, componentId, faultId, rateCardRowId: rate[0]?.id ?? '' };
}

async function liveStore(w: World, name: string, clusterId: string | null): Promise<StoreAtResult> {
  const pmId = w.seeded.users.pm.id;
  await w.asWorker();
  const store = await createStoreAtStage(w.outer, 'ch7', { cityCode: 'BLR', createdBy: pmId, pmUserId: pmId, storeName: name });
  await w.asWorker();
  if (clusterId !== null) {
    await w.outer.query(`UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`, [store.storeId, clusterId]);
  }
  return store;
}

interface IssueSeed {
  no: string;
  storeId: string;
  status: number;
  severity?: number;
  safety?: boolean;
  containmentHours?: number;
  slaOffsetH?: number | null;
  restorationHours?: number | null;
  restorationOffsetH?: number | null;
  needsRestoration?: boolean;
  containedAgoH?: number | null;
  contFile?: string | null;
  repairFile?: string | null;
  assignedUserId?: string | null;
  vendorId?: string | null;
  retentionId?: string | null;
  boqLineId?: string | null;
  smConfirmed?: boolean;
  closed?: boolean;
}

async function seedIssue(w: World, base: Base, s: IssueSeed): Promise<string> {
  await w.asWorker();
  const u = w.seeded.users;
  const ticket = await w.q<{ id: string }>(
    `INSERT INTO tvastar.cpo_ticket (osticket_number, idempotency_key, store_id, triage_state_code, reporter_user_id, subject)
     VALUES ($1, gen_random_uuid(), $2::bigint, $3::smallint, $4::bigint, $5) RETURNING id::text AS id`,
    [`C07-${s.no}`, s.storeId, CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED, u.reporterBlr.id, `C07 subject ${s.no}`],
  );
  const issue = await w.q<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue (
       ticket_id, ordinal, store_id, intake_source_code, trade_code, component_id, fault_id, affected_code,
       policy_master_version_id, severity_code, entitlement_band_code, safety_risk, containment_hours,
       sla_due_at, restoration_hours, restoration_due_at, needs_restoration,
       containment_met_at, containment_proof_file_id, repair_proof_file_id, status_code,
       assigned_to_user_id, assigned_vendor_company_id, retention_record_id, store_boq_line_id,
       sm_confirmed_by, sm_confirmed_at, closed_by, first_closed_at, last_closed_at, zone_3d_code
     ) VALUES (
       $1::bigint, 0, $2::bigint, $3::smallint, $4::smallint, $5::bigint, $6::bigint, $7::smallint,
       $8::bigint, $9::smallint, $10::smallint, $11::boolean, $12::int,
       now() + ($13::numeric * interval '1 hour'), $14::int, now() + ($15::numeric * interval '1 hour'), $16::boolean,
       now() - ($17::numeric * interval '1 hour'), $18::uuid, $19::uuid, $20::smallint,
       $21::bigint, $22::bigint, $23::bigint, $24::bigint,
       CASE WHEN $25::boolean THEN $27::bigint END, CASE WHEN $25::boolean THEN now() END,
       CASE WHEN $26::boolean THEN $27::bigint END, CASE WHEN $26::boolean THEN now() END, CASE WHEN $26::boolean THEN now() END,
       3610
     ) RETURNING id::text AS id`,
    [
      ticket[0]?.id, s.storeId, CPO_INTAKE_SOURCE.TVASTAR_WEB_PHONE, base.tradeCode, base.componentId, base.faultId,
      CPO_AFFECTED.STAFF_WORKING_CONDITIONS, base.policyMvId, s.severity ?? 4840, CPO_ENTITLEMENT_BAND.E4,
      s.safety ?? false, s.containmentHours ?? 168, s.slaOffsetH ?? null, s.restorationHours ?? null,
      s.restorationOffsetH ?? null, s.needsRestoration ?? false, s.containedAgoH ?? null, s.contFile ?? null,
      s.repairFile ?? null, s.status, s.assignedUserId ?? null, s.vendorId ?? null, s.retentionId ?? null,
      s.boqLineId ?? null, s.smConfirmed ?? false, s.closed ?? false, u.centralFm.id,
    ],
  );
  return issue[0]?.id ?? '';
}

/** Camera proof + containment fixture for statuses that need them (7430 / 7440). */
async function containedIssue(w: World, base: Base, s: IssueSeed, ago: number): Promise<string> {
  const contFile = await w.photo(s.storeId, `cont-${s.no}`);
  return seedIssue(w, base, { ...s, containedAgoH: ago, contFile });
}

/** uploaded_po -> final_bill -> retention_record chain (Ch 6) so an issue can reference a live DLP hold. */
async function seedRetention(w: World, store: StoreAtResult, label: string): Promise<string> {
  await w.asWorker();
  const u = w.seeded.users;
  const vendorId = w.seeded.vendors.buildA;
  const blob = await insertFile(w.outer, { label: `c07-bill-${label}-${store.storeId}`, kind: 9321, camera: false, storeId: store.storeId, uploadedBy: u.pm.id, commercial: true });
  const doc = await w.q<{ id: string }>(
    `INSERT INTO tvastar.parsed_document (store_id, file_id, document_kind_code, is_commercial, vendor_company_id, parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at)
     VALUES ($1::bigint, $2::uuid, 9321::smallint, true, $3::bigint, 9810::smallint, 8730::smallint, '{"synthetic":true}'::jsonb, $4::bigint, now())
     RETURNING id::text AS id`,
    [store.storeId, blob, vendorId, u.pm.id],
  );
  const bill = await w.q<{ id: string }>(
    `INSERT INTO tvastar.final_bill (
       store_id, uploaded_po_id, vendor_company_id, bill_no, version_no, bill_file_id, bill_parsed_document_id,
       billed_base_paise, billed_tax_paise, payable_base_paise, payable_tax_paise, retention_held_paise, due_now_paise,
       status_code, submitted_by
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4, 1, $5::uuid, $6::bigint, 10000000, 1800000, 10000000, 1800000, 500000, 11300000, 6005::smallint, $7::bigint)
     RETURNING id::text AS id`,
    [store.storeId, store.uploadedPoId, vendorId, `C07-INV-${label}`, blob, doc[0]?.id, u.pm.id],
  );
  const rr = await w.q<{ id: string }>(
    `INSERT INTO tvastar.retention_record (store_id, uploaded_po_id, final_bill_id, vendor_company_id, held_amount_paise, retention_months, held_from_date, release_due_date, status_code)
     VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint, 500000, 6,
             (now() AT TIME ZONE 'Asia/Kolkata')::date, (now() AT TIME ZONE 'Asia/Kolkata')::date + 180, 6301::smallint)
     RETURNING id::text AS id`,
    [store.storeId, store.uploadedPoId, bill[0]?.id, vendorId],
  );
  return rr[0]?.id ?? '';
}

async function dbIssue(w: World, issueId: string) {
  await w.asWorker();
  const r = await w.q<{
    status_code: number; version: number; assigned_to_user_id: string | null; assigned_vendor_company_id: string | null;
    promised_visit_at: string | null; handover_reconfirm_required: boolean; containment_met_at: string | null;
    containment_proof_file_id: string | null; repair_proof_file_id: string | null; closed_by: string | null;
    first_closed_at: string | null; sm_confirmed_at: string | null; refusal_or_rework_reason: string | null;
    retention_record_id: string | null; severity_code: number;
  }>(
    `SELECT status_code, version, assigned_to_user_id::text AS assigned_to_user_id,
            assigned_vendor_company_id::text AS assigned_vendor_company_id, promised_visit_at::text AS promised_visit_at,
            handover_reconfirm_required, containment_met_at::text AS containment_met_at,
            containment_proof_file_id::text AS containment_proof_file_id, repair_proof_file_id::text AS repair_proof_file_id,
            closed_by::text AS closed_by, first_closed_at::text AS first_closed_at, sm_confirmed_at::text AS sm_confirmed_at,
            refusal_or_rework_reason, retention_record_id::text AS retention_record_id, severity_code
       FROM tvastar.cpo_issue WHERE id = $1::bigint`,
    [issueId],
  );
  const row = r[0];
  if (!row) throw new Error(`issue ${issueId} not found`);
  return row;
}

async function audits(w: World, table: string, subjectId: string) {
  await w.asWorker();
  return w.q<{ delta_json: Obj; to_code: number | null; event_type_code: number; actor_user_id: string }>(
    `SELECT delta_json, to_code, event_type_code, actor_user_id::text AS actor_user_id
       FROM tvastar.audit_event WHERE subject_table = $1 AND subject_id = $2 ORDER BY id DESC`,
    [table, subjectId],
  );
}

let rawPool: Pool;

describe('CPO cockpit, dossier, dual clocks, DLP hold, overrides and costs (016 C07)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  // -------------------------------------------------------------------------------------------------
  it(
    'serves the 7-tile cockpit with subfilter counts, coverage footer, cursor paging and containment vs restoration clock modes',
    async () => {
      await withWorld('cockpit', async (w) => {
        const { users, clusters } = w.seeded;
        const base = await seedBase(w);
        const s1 = await liveStore(w, 'C07 Cockpit Store One', clusters.blrEast);
        const s2 = await liveStore(w, 'C07 Cockpit Store Two', clusters.blrSouth);
        const dlp = await seedRetention(w, s1, 'cockpit');

        const baseline = take<Ok<{ tile_counts: Obj; subfilter_counts: Obj; coverage: Obj }>>(await w.get(w.tokens.centralFm, '/api/v1/issues/cockpit'), 200).data;
        const b = (group: 'tile_counts' | 'subfilter_counts' | 'coverage', key: string): number => Number(baseline[group][key]);

        // Clock-bearing open issues (offsets in hours relative to the outer-tx now()).
        const i1 = await seedIssue(w, base, { no: 'K1', storeId: s1.storeId, status: 7410, severity: 4810, containmentHours: 8, slaOffsetH: -5, restorationHours: 100, restorationOffsetH: 90, needsRestoration: true });
        const i2 = await seedIssue(w, base, { no: 'K2', storeId: s1.storeId, status: 7420, severity: 4830, containmentHours: 24, slaOffsetH: 1, restorationHours: 48, restorationOffsetH: -2, needsRestoration: true, assignedUserId: users.cityFmBlr.id });
        const i3 = await containedIssue(w, base, { no: 'K3', storeId: s1.storeId, status: 7430, severity: 4820, containmentHours: 24, slaOffsetH: -50, restorationHours: 24, restorationOffsetH: 3, needsRestoration: true, vendorId: w.seeded.vendors.buildA, retentionId: dlp }, 1);
        const i4 = await seedIssue(w, base, { no: 'K4', storeId: s1.storeId, status: 7450, severity: 4840, slaOffsetH: 100, smConfirmed: true });
        const i5 = await seedIssue(w, base, { no: 'K5', storeId: s1.storeId, status: 7460, closed: true });
        const i6 = await seedIssue(w, base, { no: 'K6', storeId: s1.storeId, status: 7460, closed: true });
        const i7 = await seedIssue(w, base, { no: 'K7', storeId: s2.storeId, status: 7420, severity: 4840, slaOffsetH: 40 });
        await w.q(
          `INSERT INTO tvastar.cpo_issue_cost (issue_id, store_id, cost_kind_code, gross_paise, status_code, recorded_by)
           VALUES ($1::bigint, $3::bigint, 5791, 50000, 5720, $4::bigint), ($2::bigint, $3::bigint, 5791, 900000, 5730, $4::bigint)`,
          [i6, i2, s1.storeId, users.procurement.id],
        );
        for (const triage of [5820, 5830, 5840]) {
          await w.q(
            `INSERT INTO tvastar.cpo_ticket (idempotency_key, store_id, triage_state_code, subject) VALUES (gen_random_uuid(), NULL, $1::smallint, 'C07 triage ticket')`,
            [triage],
          );
        }
        const ids = { i1, i2, i3, i4, i5, i6, i7 };

        const url = `/api/v1/issues/cockpit?store_id=${s1.storeId}`;
        const cont = take<Ok<Obj>>(await w.get(w.tokens.centralFm, url), 200).data;
        // The published contract is strict: every key and type must match exactly.
        const parsed = CpoCockpitResponseSchema.parse(cont);
        expect(parsed.clock_mode).toBe('containment');
        expect(parsed.tile_counts).toEqual({
          breached: b('tile_counts', 'breached') + 1, // i1 (7410, sla -5h)
          at_risk: b('tile_counts', 'at_risk') + 2, // i2 (1h left of 24h) + i7 (40h left of 168h, other store: tiles are global)
          sev_1_2_open: b('tile_counts', 'sev_1_2_open') + 2, // i1 (Sev1) + i3 (Sev2)
          awaiting_closure_7450: b('tile_counts', 'awaiting_closure_7450') + 1, // i4
          pending_5820: b('tile_counts', 'pending_5820') + 1,
          underivable_5830: b('tile_counts', 'underivable_5830') + 1,
          quarantined_5840: b('tile_counts', 'quarantined_5840') + 1,
        });
        expect(Object.keys(parsed.tile_counts)).toHaveLength(7);
        expect(parsed.subfilter_counts).toEqual({
          over_ceiling_5730: b('subfilter_counts', 'over_ceiling_5730') + 1, // i2
          dlp_warranty_active: b('subfilter_counts', 'dlp_warranty_active') + 1, // i3 holds a retention record
          closed_cost_unknown: b('subfilter_counts', 'closed_cost_unknown') + 1, // i5 closed w/o verified cost
        });
        expect(parsed.coverage).toEqual({
          cost_known_count: b('coverage', 'cost_known_count') + 1, // i6
          closed_total: b('coverage', 'closed_total') + 2, // i5, i6
          vendor_assigned_count: b('coverage', 'vendor_assigned_count') + 2, // i2 (user) + i3 (vendor)
          open_total: b('coverage', 'open_total') + 5, // i1..i4 + i7 (7410/7420/7430/7450/7420; coverage is global)
        });
        // Rows honour the filter (store One only), and the default order is sla_due_at ASC NULLS LAST, id DESC.
        const rowIds = (data: Obj): string[] => (data['rows'] as Obj[]).map((r) => String(r['issue_id']));
        expect(rowIds(cont)).toEqual([ids.i3, ids.i1, ids.i2, ids.i4, ids.i6, ids.i5]);
        expect(cont['next_cursor']).toBeNull();
        const row6 = (cont['rows'] as Obj[]).find((r) => String(r['issue_id']) === ids.i6);
        expect(row6).toMatchObject({ osticket_number: 'C07-K6', status_code: 7460, verified_gross_paise: '50000' });

        // Restoration clock mode: 7430 keeps ticking and order/breach/at-risk move to restoration_due_at.
        const rest = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `${url}&clock_mode=restoration`), 200).data;
        const restParsed = CpoCockpitResponseSchema.parse(rest);
        expect(restParsed.clock_mode).toBe('restoration');
        expect(restParsed.tile_counts.breached).toBe(b('tile_counts', 'breached') + 1); // i2 (restoration due -2h)
        expect(restParsed.tile_counts.at_risk).toBe(b('tile_counts', 'at_risk') + 1); // i3 (3h of 24h) — i1 has 90h of 100h
        expect(restParsed.tile_counts.sev_1_2_open).toBe(parsed.tile_counts.sev_1_2_open); // clock independent
        expect(restParsed.tile_counts.awaiting_closure_7450).toBe(parsed.tile_counts.awaiting_closure_7450);
        expect(rowIds(rest)).toEqual([ids.i2, ids.i3, ids.i1, ids.i6, ids.i5, ids.i4]);
        // Containment vs restoration must disagree on which issue is breached (i1 vs i2).
        const breachedUnder = async (mode: string): Promise<number> =>
          Number(take<Ok<{ tile_counts: { breached: number } }>>(await w.get(w.tokens.centralFm, `/api/v1/issues/cockpit?clock_mode=${mode}`), 200).data.tile_counts.breached);
        expect(await breachedUnder('containment')).toBe(b('tile_counts', 'breached') + 1);
        expect(await breachedUnder('restoration')).toBe(b('tile_counts', 'breached') + 1);

        // Subfilters, status/trade/q filters.
        const filtered = async (qs: string): Promise<string[]> => rowIds(take<Ok<Obj>>(await w.get(w.tokens.centralFm, `${url}&${qs}`), 200).data);
        expect(await filtered('subfilter=over_ceiling_5730')).toEqual([ids.i2]);
        expect(await filtered('subfilter=dlp_warranty_active')).toEqual([ids.i3]);
        expect(await filtered('subfilter=closed_cost_unknown')).toEqual([ids.i5]);
        expect(await filtered('status_code=7450')).toEqual([ids.i4]);
        expect(await filtered('q=c07-k2')).toEqual([ids.i2]);
        expect(await filtered(`trade_code=3720`)).toEqual([]);
        const scoped = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `/api/v1/issues/cockpit?store_id=${s2.storeId}`), 200).data;
        expect(rowIds(scoped)).toEqual([ids.i7]);

        // Cursor paging: next_cursor is only non-null when a full page came back.
        const page1 = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `${url}&limit=4`), 200).data;
        expect(rowIds(page1)).toEqual([ids.i3, ids.i1, ids.i2, ids.i4]);
        expect(page1['next_cursor']).toBe('4');
        const page2 = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `${url}&limit=4&cursor=4`), 200).data;
        expect(rowIds(page2)).toEqual([ids.i6, ids.i5]);
        expect(page2['next_cursor']).toBeNull();

        // Cost columns are role-gated: Store Manager (no upkeep.cost.read, non-commercial) gets null paise.
        const sm = take<Ok<Obj>>(await w.get(w.tokens.storeMgr, url), 200).data;
        const smRow6 = (sm['rows'] as Obj[]).find((r) => String(r['issue_id']) === ids.i6);
        expect(smRow6?.['verified_gross_paise']).toBeNull();
        // Strict query validation.
        fail(await w.get(w.tokens.centralFm, '/api/v1/issues/cockpit?clock_mode=sideways'), 422, 'VALIDATION_FAILED');
        fail(await w.get(w.tokens.centralFm, '/api/v1/issues/cockpit?bogus=1'), 422, 'VALIDATION_FAILED');
      });
    },
    180_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'dispatches 7410 -> 7420 with the DLP retention alert and reassigns without changing status',
    async () => {
      await withWorld('assign', async (w) => {
        const { users, clusters } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Assign Store', clusters.blrEast);
        const retentionId = await seedRetention(w, store, 'assign');
        const open = await seedIssue(w, base, { no: 'A1', storeId: store.storeId, status: 7410, retentionId });
        const plain = await seedIssue(w, base, { no: 'A2', storeId: store.storeId, status: 7410 });
        const closedAlready = await seedIssue(w, base, { no: 'A3', storeId: store.storeId, status: 7450, smConfirmed: true });
        const promised = new Date(Date.now() + 2 * 86_400_000).toISOString();

        // Role gating comes from role_policy (cpo.issue.assign): Store Manager refused.
        fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${open}/assign`, { assigned_to_user_id: users.vendorSiteA.id, expected_version: 1 }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.cityFm, `/api/v1/issues/${open}/assign`, { expected_version: 1 }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.cityFm, `/api/v1/issues/${open}/assign`, { assigned_to_user_id: users.vendorSiteA.id, expected_version: 9 }), 409, 'VERSION_CONFLICT');
        fail(await w.post(w.tokens.cityFm, `/api/v1/issues/${closedAlready}/assign`, { assigned_to_user_id: users.vendorSiteA.id, expected_version: 1 }), 409, 'ILLEGAL_TRANSITION');
        expect((await dbIssue(w, open)).status_code).toBe(7410);

        const assigned = take<Ok<{ status_code: number; active_dlp_retention_id: string | null }>>(
          await w.post(w.tokens.cityFm, `/api/v1/issues/${open}/assign`, {
            assigned_to_user_id: users.vendorSiteA.id, promised_visit_at: promised, expected_version: 1,
          }), 200).data;
        expect(assigned).toMatchObject({ status_code: 7420, active_dlp_retention_id: retentionId });
        const afterAssign = await dbIssue(w, open);
        expect(afterAssign).toMatchObject({ status_code: 7420, version: 2, assigned_to_user_id: users.vendorSiteA.id });
        expect(new Date(afterAssign.promised_visit_at ?? '').getTime()).toBe(new Date(promised).getTime());
        // The DLP alert rides along on the audit trail as the active retention id (never the held amount).
        const trail = await audits(w, 'cpo_issue', open);
        const move = trail.find((a) => a.to_code === 7420);
        expect(move?.actor_user_id).toBe(users.cityFmBlr.id);
        expect(move?.delta_json).toMatchObject({ meta: { active_dlp_retention_id: retentionId, assigned_to_user_id: users.vendorSiteA.id } });
        expect(JSON.stringify(trail)).not.toContain('500000');

        // Reassign (7420 stays 7420): CPO hands to City FM; a promised visit now needs reconfirmation.
        const reassigned = take<Ok<{ status_code: number }>>(
          await w.post(w.tokens.cpo, `/api/v1/issues/${open}/assign`, { assigned_to_user_id: users.cityFmBlr.id, expected_version: 2 }), 200).data;
        expect(reassigned.status_code).toBe(7420);
        expect(await dbIssue(w, open)).toMatchObject({ status_code: 7420, version: 3, assigned_to_user_id: users.cityFmBlr.id, handover_reconfirm_required: true });
        expect((await audits(w, 'cpo_issue', open))[0]?.delta_json).toMatchObject({ meta: { active_dlp_retention_id: retentionId } });

        // No DLP hold -> alert id is null; vendor-company assignment is accepted too.
        const noDlp = take<Ok<{ status_code: number; active_dlp_retention_id: string | null }>>(
          await w.post(w.tokens.centralFm, `/api/v1/issues/${plain}/assign`, { assigned_vendor_company_id: w.seeded.vendors.buildA, expected_version: 1 }), 200).data;
        expect(noDlp).toMatchObject({ status_code: 7420, active_dlp_retention_id: null });
        expect((await dbIssue(w, plain)).assigned_vendor_company_id).toBe(w.seeded.vendors.buildA);
      });
    },
    180_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'batch accepts or returns 7450 issues atomically (<= 50, DMW-231) with full rollback on any conflict',
    async () => {
      await withWorld('batch', async (w) => {
        const { users, clusters } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Batch Store', clusters.blrEast);
        const mk = (no: string, status = 7450) =>
          seedIssue(w, base, { no, storeId: store.storeId, status, smConfirmed: status === 7450 });
        const [b1, b2, b3, b4] = [await mk('B1'), await mk('B2'), await mk('B3'), await mk('B4')];
        const notReady = await mk('B5', 7420);
        const url = '/api/v1/issues/batch-accept-close';

        fail(await w.post(w.tokens.cityFm, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 1 }] }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.storeMgr, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 1 }] }), 403, 'FORBIDDEN_ROLE');
        // Returning for rework needs a >= 10 char reason; duplicates and > 50 items are refused up-front.
        fail(await w.post(w.tokens.centralFm, url, { action: 'return_rework', reason: 'short', items: [{ issue_id: b1, expected_version: 1 }] }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 1 }, { issue_id: b1, expected_version: 1 }] }), 422, 'VALIDATION_FAILED');
        const tooMany = Array.from({ length: 51 }, (_, idx) => ({ issue_id: String(900_000 + idx), expected_version: 1 }));
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: tooMany }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [] }), 422, 'VALIDATION_FAILED');

        // Atomicity: a stale version on the second item, or an item outside 7450, rolls the whole batch back.
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 1 }, { issue_id: b2, expected_version: 99 }] }), 409, 'VERSION_CONFLICT');
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 1 }, { issue_id: notReady, expected_version: 1 }] }), 409, 'VERSION_CONFLICT');
        for (const id of [b1, b2, notReady]) expect((await dbIssue(w, id)).version).toBe(1);
        expect((await dbIssue(w, b1)).status_code).toBe(7450);
        expect((await dbIssue(w, b1)).closed_by).toBeNull();

        // Accept: 7450 -> 7460 for B1 + B2 in one shot.
        const accepted = take<Ok<{ updated_count: number; status_code: number }>>(
          await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [{ issue_id: b2, expected_version: 1 }, { issue_id: b1, expected_version: 1 }] }), 200).data;
        expect(accepted).toEqual({ updated_count: 2, status_code: 7460 });
        for (const id of [b1, b2]) {
          const row = await dbIssue(w, id);
          expect(row).toMatchObject({ status_code: 7460, version: 2, closed_by: users.centralFm.id });
          expect(row.first_closed_at).not.toBeNull();
        }
        expect((await audits(w, 'cpo_issue', b1)).some((a) => a.to_code === 7460)).toBe(true);
        // A second accept of the already-closed issues conflicts (they are no longer 7450).
        fail(await w.post(w.tokens.centralFm, url, { action: 'accept_close', items: [{ issue_id: b1, expected_version: 2 }] }), 409, 'VERSION_CONFLICT');

        // Rework return: 7450 -> 7420, SM confirmation cleared, reason stored (CPO is allowed too).
        const reason = 'Paint still peeling near the lintel';
        const returned = take<Ok<{ updated_count: number; status_code: number }>>(
          await w.post(w.tokens.cpo, url, { action: 'return_rework', reason, items: [{ issue_id: b3, expected_version: 1 }, { issue_id: b4, expected_version: 1 }] }), 200).data;
        expect(returned).toEqual({ updated_count: 2, status_code: 7420 });
        for (const id of [b3, b4]) {
          expect(await dbIssue(w, id)).toMatchObject({ status_code: 7420, version: 2, sm_confirmed_at: null, refusal_or_rework_reason: reason });
        }
        // Audit rows never carry the free-text reason (E19).
        expect(JSON.stringify(await audits(w, 'cpo_issue', b3))).not.toContain('peeling');
      });
    },
    180_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'promises a visit (DMW-189), contains with camera proof (7430) and records repair proof (7440) incl. the BIS cure floor',
    async () => {
      await withWorld('lifecycle', async (w) => {
        const { users, clusters, vendors } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Lifecycle Store', clusters.blrEast);
        await w.q(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by) VALUES ($1::bigint, $2::bigint, 9021, $3::bigint)`,
          [users.vendorSiteA.id, store.storeId, users.pm.id],
        );
        const sid = store.storeId;
        const camera = await w.photo(sid, 'camera');
        const gallery = await w.photo(sid, 'gallery', false);
        const mk = (no: string, extra: Partial<IssueSeed> = {}) =>
          seedIssue(w, base, { no, storeId: sid, status: 7420, vendorId: vendors.buildA, ...extra });

        const l1 = await mk('L1');
        const promiseAt = new Date(Date.now() + 86_400_000).toISOString();
        // promise-visit
        fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${l1}/promise-visit`, { promised_visit_at: promiseAt, expected_version: 1 }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.cpo, `/api/v1/issues/${l1}/promise-visit`, { promised_visit_at: promiseAt, expected_version: 1 }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.vendorSite, `/api/v1/issues/${l1}/promise-visit`, { promised_visit_at: promiseAt, expected_version: 5 }), 409, 'VERSION_CONFLICT');
        fail(await w.post(w.tokens.vendorSite, `/api/v1/issues/${l1}/promise-visit`, { promised_visit_at: 'tomorrow', expected_version: 1 }), 422, 'VALIDATION_FAILED');
        const unassigned = await mk('L0', { status: 7410, vendorId: vendors.buildA });
        fail(await w.post(w.tokens.vendorSite, `/api/v1/issues/${unassigned}/promise-visit`, { promised_visit_at: promiseAt, expected_version: 1 }), 409, 'ILLEGAL_TRANSITION');
        await w.q(`UPDATE tvastar.cpo_issue SET handover_reconfirm_required = true, missed_promise_escalated_at = now() WHERE id = $1::bigint`, [l1]);
        await w.q(`UPDATE tvastar.cpo_issue SET version = 2 WHERE id = $1::bigint`, [l1]);
        const promised = take<Ok<{ promised_visit_at: string }>>(await w.post(w.tokens.vendorSite, `/api/v1/issues/${l1}/promise-visit`, { promised_visit_at: promiseAt, expected_version: 2 }), 200).data;
        expect(promised.promised_visit_at).toBe(promiseAt);
        const afterPromise = await dbIssue(w, l1);
        expect(new Date(afterPromise.promised_visit_at ?? '').getTime()).toBe(new Date(promiseAt).getTime());
        expect(afterPromise).toMatchObject({ version: 3, handover_reconfirm_required: false });
        expect((await audits(w, 'cpo_issue', l1))[0]?.delta_json).toMatchObject({ meta: { promised_visit_at: promiseAt } });

        // mark-contained (7420 -> 7430) demands a live rear-camera capture (9301)
        const contain = (token: string, fileId: string, version: number) =>
          w.post(token, `/api/v1/issues/${l1}/mark-contained`, { containment_proof_file_id: fileId, expected_version: version });
        fail(await contain(w.tokens.cpo, camera, 3), 403, 'FORBIDDEN_ROLE');
        fail(await contain(w.tokens.vendorSite, gallery, 3), 422, 'CAMERA_PROOF_REQUIRED');
        fail(await contain(w.tokens.vendorSite, generateUuidV7(), 3), 422, 'CAMERA_PROOF_REQUIRED');
        fail(await w.post(w.tokens.vendorSite, `/api/v1/issues/${l1}/mark-contained`, { containment_proof_file_id: 'not-a-uuid', expected_version: 3 }), 422, 'VALIDATION_FAILED');
        expect((await dbIssue(w, l1)).status_code).toBe(7420);
        const contained = take<Ok<{ status_code: number; containment_met_at: string }>>(await contain(w.tokens.vendorSite, camera, 3), 200).data;
        expect(contained.status_code).toBe(7430);
        const afterContain = await dbIssue(w, l1);
        expect(afterContain).toMatchObject({ status_code: 7430, version: 4, containment_proof_file_id: camera });
        expect(afterContain.containment_met_at).not.toBeNull();
        // 7430 -> 7430 is not in the state graph.
        fail(await contain(w.tokens.vendorSite, camera, 4), 409, 'ILLEGAL_TRANSITION');
        // containment_met_at is immutable once settled (E5 sticky clock guard).
        expect(await w.rejected(`UPDATE tvastar.cpo_issue SET containment_met_at = now() + interval '1 day' WHERE id = $1::bigint`, [l1])).toBe('55000');

        // record-proof from 7430 (no restoration cure pending) -> 7440
        const proof = (token: string, issueId: string, fileId: string, version: number) =>
          w.post(token, `/api/v1/issues/${issueId}/record-proof`, { repair_proof_file_id: fileId, expected_version: version });
        const repairCam = await w.photo(sid, 'repair-camera');
        fail(await proof(w.tokens.cpo, l1, repairCam, 4), 403, 'FORBIDDEN_ROLE');
        fail(await proof(w.tokens.vendorSite, l1, gallery, 4), 422, 'CAMERA_PROOF_REQUIRED');
        fail(await proof(w.tokens.vendorSite, l1, repairCam, 2), 409, 'VERSION_CONFLICT');
        const recorded = take<Ok<{ status_code: number }>>(await proof(w.tokens.vendorSite, l1, repairCam, 4), 200).data;
        expect(recorded.status_code).toBe(7440);
        expect(await dbIssue(w, l1)).toMatchObject({ status_code: 7440, version: 5, repair_proof_file_id: repairCam });
        expect((await audits(w, 'cpo_issue', l1))[0]).toMatchObject({ to_code: 7440 });

        // record-proof directly from 7420 (never contained) is allowed and stamps containment_met_at.
        const direct = await mk('L2');
        take<Ok>(await proof(w.tokens.cityFm, direct, repairCam, 1), 200);
        const directRow = await dbIssue(w, direct);
        expect(directRow.status_code).toBe(7440);
        expect(directRow.containment_met_at).not.toBeNull();

        // BIS cure floor (7430 -> 7440): restoration issues need restoration_hours to elapse since containment.
        const early = await containedIssue(w, base, { no: 'L3', storeId: sid, status: 7430, vendorId: vendors.buildA, needsRestoration: true, restorationHours: 24, restorationOffsetH: 24 }, 1);
        const earlyErr = fail(await proof(w.tokens.vendorSite, early, repairCam, 1), 409, 'GUARD_FAILED');
        expect(JSON.stringify(earlyErr)).toContain('cpo_bis_cure_restoration_floor');
        expect(earlyErr.error).toMatchObject({ message: expect.stringContaining('BIS restoration cure floor requires 24h') });
        expect(await dbIssue(w, early)).toMatchObject({ status_code: 7430, version: 1, repair_proof_file_id: null });
        const cured = await containedIssue(w, base, { no: 'L4', storeId: sid, status: 7430, vendorId: vendors.buildA, needsRestoration: true, restorationHours: 24, restorationOffsetH: -1 }, 25);
        take<Ok>(await proof(w.tokens.vendorSite, cured, repairCam, 1), 200);
        expect(await dbIssue(w, cured)).toMatchObject({ status_code: 7440, version: 2 });
        // A no-restoration 7430 issue (needs_restoration=false) never trips the floor, however early.
        const noCure = await containedIssue(w, base, { no: 'L5', storeId: sid, status: 7430, vendorId: vendors.buildA, needsRestoration: false, restorationHours: 24 }, 1);
        take<Ok>(await proof(w.tokens.vendorSite, noCure, repairCam, 1), 200);

        // Vendor B (other company) cannot even see the issue.
        fail(await proof(w.tokens.vendorB, l1, repairCam, 5), 404, 'NOT_FOUND');
      });
    },
    240_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'serves the flattened dossier with reports/overrides/links/costs and redacts commercial ceilings for non-commercial roles (DM-W307)',
    async () => {
      await withWorld('dossier', async (w) => {
        const { users, clusters, vendors } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Dossier Store', clusters.blrEast);
        const retentionId = await seedRetention(w, store, 'dossier');
        await w.q(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by) VALUES ($1::bigint, $2::bigint, 9021, $3::bigint)`,
          [users.vendorSiteA.id, store.storeId, users.pm.id],
        );
        const issueId = await seedIssue(w, base, {
          no: 'D1', storeId: store.storeId, status: 7420, severity: 4820, safety: true, vendorId: vendors.buildA,
          retentionId, boqLineId: store.boqLineId, slaOffsetH: 6, restorationHours: 100, restorationOffsetH: 90, needsRestoration: true,
        });
        const child = await seedIssue(w, base, { no: 'D2', storeId: store.storeId, status: 7410 });
        await w.q(
          `INSERT INTO tvastar.cpo_issue_report (issue_id, store_id, idempotency_key, reporter_user_id, safety_risk, note_text)
           VALUES ($1::bigint, $2::bigint, gen_random_uuid(), $3::bigint, true, 'Crack is widening'),
                  ($1::bigint, $2::bigint, gen_random_uuid(), $3::bigint, false, 'Seen again this morning')`,
          [issueId, store.storeId, users.reporterBlr.id],
        );
        await w.q(
          `INSERT INTO tvastar.cpo_issue_link (store_id, parent_issue_id, child_issue_id, link_kind_code, days_since_parent_close, reason, created_by)
           VALUES ($1::bigint, $2::bigint, $3::bigint, 7491, 3, 'recurrence probe', $4::bigint)`,
          [store.storeId, issueId, child, users.centralFm.id],
        );
        // Over-ceiling repair invoice (INR 1,500.00 vs INR 1,000.00 List 62 row) filed by the CPO (commercial).
        const cost = take<Ok<{ cost_id: string; status_code: number }>>(
          await w.post(w.tokens.cpo, `/api/v1/issues/${issueId}/costs`, {
            cost_kind_code: 5791, gross_paise: 150000, taxable_paise: 127119, gst_paise: 22881, unit_code: 9164,
            vendor_company_id: vendors.buildA, incurred_at: new Date().toISOString(),
          }), 201).data;
        expect(cost.status_code).toBe(5730);
        await w.q(
          `INSERT INTO tvastar.cpo_issue_override (issue_id, store_id, overridden_severity_code, reason, actor_user_id)
           VALUES ($1::bigint, $2::bigint, 4820, 'Dossier override fixture', $3::bigint)`,
          [issueId, store.storeId, users.centralFm.id],
        );

        const rootKeys = Object.keys(CpoIssueDossierSchema.shape);
        const pick = (data: Obj): Obj => Object.fromEntries(rootKeys.map((k) => [k, data[k]]));

        // CPO (commercial): everything including ceiling, benchmark and rate-card ids.
        const cpo = take<Ok<Obj>>(await w.get(w.tokens.cpo, `/api/v1/issues/${issueId}`), 200).data;
        for (const key of rootKeys) expect(cpo, `dossier root key ${key}`).toHaveProperty(key);
        const parsed = CpoIssueDossierSchema.parse(pick(cpo));
        expect(parsed).toMatchObject({
          issue_id: issueId, store_id: store.storeId, status_code: 7420, severity_code: 4820,
          osticket_number: 'C07-D1', retention_record_id: retentionId, retention_status_code: 6301,
          store_boq_line_id: store.boqLineId, gross_paise: '150000', cost_status_code: 5730, benchmark_delta_bp: 5000,
          zero_cost_reason_code: null, uploaded_po_line_id: null,
        });
        expect(cpo['boq_ceiling_paise']).toBe('150000');
        expect(cpo['boq_item_code']).toBeTruthy();
        expect(cpo['safety_risk']).toBe(true);
        expect((cpo['reports'] as Obj[]).map((r) => r['note_text'])).toEqual(['Crack is widening', 'Seen again this morning']);
        // Reporter e-mails are never selected into the dossier (E19).
        expect(JSON.stringify(cpo)).not.toContain('.invalid');
        expect((cpo['overrides'] as Obj[])).toHaveLength(1);
        expect((cpo['links'] as Obj[])).toEqual([expect.objectContaining({ parent_issue_id: issueId, child_issue_id: child, link_kind_code: 7491, days_since_parent_close: 3 })]);
        const cpoCosts = cpo['costs'] as Obj[];
        expect(cpoCosts).toHaveLength(1);
        expect(cpoCosts[0]).toMatchObject({ cost_id: cost.cost_id, gross_paise: '150000', taxable_paise: '127119', gst_paise: '22881', status_code: 5730, benchmark_delta_bp: 5000, rate_card_row_id: base.rateCardRowId });

        // Central FM (upkeep.cost.read, non-commercial): cost rows visible, ceiling + rate-card + benchmark redacted.
        const cfm = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `/api/v1/issues/${issueId}`), 200).data;
        CpoIssueDossierSchema.parse(pick(cfm));
        expect(cfm['boq_ceiling_paise']).toBeNull();
        expect(cfm['benchmark_delta_bp']).toBeNull();
        expect(cfm['gross_paise']).toBe('150000');
        expect(cfm['boq_item_code']).toBe(cpo['boq_item_code']);
        expect((cfm['costs'] as Obj[])[0]).toMatchObject({ gross_paise: '150000', rate_card_row_id: null, benchmark_delta_bp: null });
        expect(JSON.stringify(cfm)).not.toContain(base.rateCardRowId === '' ? 'x' : `"rate_card_row_id":"${base.rateCardRowId}"`);

        // Store Manager (no cost RLS access): zero cost rows, null paise and ceiling.
        const sm = take<Ok<Obj>>(await w.get(w.tokens.storeMgr, `/api/v1/issues/${issueId}`), 200).data;
        CpoIssueDossierSchema.parse(pick(sm));
        expect(sm['costs']).toEqual([]);
        expect(sm).toMatchObject({ gross_paise: null, benchmark_delta_bp: null, boq_ceiling_paise: null, cost_status_code: null });

        // Assigned vendor sees the dossier but never the commercial ceiling; another vendor sees nothing.
        const vendor = take<Ok<Obj>>(await w.get(w.tokens.vendorSite, `/api/v1/issues/${issueId}`), 200).data;
        expect(vendor['boq_ceiling_paise']).toBeNull();
        expect(vendor['benchmark_delta_bp']).toBeNull();
        fail(await w.get(w.tokens.vendorB, `/api/v1/issues/${issueId}`), 404, 'NOT_FOUND');
        fail(await w.get(w.tokens.cpo, '/api/v1/issues/999999999'), 404, 'NOT_FOUND');
        fail(await w.get(w.tokens.cpo, '/api/v1/issues/not-a-number'), 422, 'VALIDATION_FAILED');

        // Superseded/refused costs (5770) drop out of the dossier's cost list and headline figures.
        take<Ok>(await w.post(w.tokens.cpo, `/api/v1/issues/${issueId}/costs/${cost.cost_id}/decide-ceiling`, { decision: 'refuse', reason: 'Rate far above List 62', expected_version: 1 }), 200);
        const after = take<Ok<Obj>>(await w.get(w.tokens.cpo, `/api/v1/issues/${issueId}`), 200).data;
        expect(after['costs']).toEqual([]);
        expect(after['gross_paise']).toBeNull();
      });
    },
    240_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'places the Ch 6 DLP 6303 retention hold through flag_cpo_retention_defect (R10) with role and store scoping',
    async () => {
      await withWorld('dlp', async (w) => {
        const { users, clusters } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 DLP Store', clusters.blrEast);
        const other = await liveStore(w, 'C07 DLP Other Store', clusters.blrSouth);
        const retentionId = await seedRetention(w, store, 'dlp');
        const issueId = await seedIssue(w, base, { no: 'R1', storeId: store.storeId, status: 7420 });
        const otherIssue = await seedIssue(w, base, { no: 'R2', storeId: other.storeId, status: 7420 });
        const url = (id: string) => `/api/v1/issues/${id}/flag-retention-defect`;
        const reason = 'Hairline crack inside the DLP window';
        // retention_record RLS (Ch 6) is commercial-only, so the SECURITY DEFINER helper's UPDATE is visible only to the commercial CPO (9016).

        fail(await w.post(w.tokens.cityFm, url(issueId), { retention_record_id: retentionId, reason }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.storeMgr, url(issueId), { retention_record_id: retentionId, reason }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.centralFm, url(issueId), { retention_record_id: retentionId, reason: 'too short' }), 422, 'VALIDATION_FAILED');
        // Retention record belongs to another store than the issue -> the SECURITY DEFINER helper returns no row.
        fail(await w.post(w.tokens.cpo, url(otherIssue), { retention_record_id: retentionId, reason }), 409, 'ILLEGAL_TRANSITION');
        await w.asWorker();
        expect((await w.q<{ status_code: number }>(`SELECT status_code FROM tvastar.retention_record WHERE id = $1::bigint`, [retentionId]))[0]?.status_code).toBe(6301);

        const held = take<Ok<Obj>>(await w.post(w.tokens.cpo, url(issueId), { retention_record_id: retentionId, reason }), 200).data;
        expect(held).toEqual({ issue_id: issueId, retention_record_id: retentionId, retention_status_code: 6303 });
        expect(JSON.stringify(held)).not.toContain('held_amount');
        await w.asWorker();
        const rr = (await w.q<{ status_code: number; hold_reason: string; version: number }>(
          `SELECT status_code, hold_reason, version FROM tvastar.retention_record WHERE id = $1::bigint`, [retentionId]))[0];
        expect(rr).toMatchObject({ status_code: 6303, hold_reason: reason, version: 2 });
        expect(await dbIssue(w, issueId)).toMatchObject({ retention_record_id: retentionId, version: 2 });
        const trail = (await audits(w, 'retention_record', retentionId))[0];
        expect(trail).toMatchObject({ to_code: 6303, event_type_code: 9944, actor_user_id: users.cpo.id });
        expect(trail?.delta_json).toMatchObject({ reason_code: 'dlp_defect_hold', meta: { issue_id: issueId } });
        expect(JSON.stringify(trail?.delta_json)).not.toContain('crack');

        // The dossier + cockpit reflect the hold (6303 retention status, dlp_warranty_active subfilter).
        const dossier = take<Ok<Obj>>(await w.get(w.tokens.cpo, `/api/v1/issues/${issueId}`), 200).data;
        expect(dossier).toMatchObject({ retention_record_id: retentionId, retention_status_code: 6303 });
        const cockpit = take<Ok<Obj>>(await w.get(w.tokens.cpo, `/api/v1/issues/cockpit?store_id=${store.storeId}&subfilter=dlp_warranty_active`), 200).data;
        expect((cockpit['rows'] as Obj[]).map((r) => [String(r['issue_id']), r['retention_status_code']])).toEqual([[issueId, 6303]]);

        // Re-flagging a held record is idempotent (6303 stays 6303); CPO may flag as well.
        take<Ok>(await w.post(w.tokens.cpo, url(issueId), { retention_record_id: retentionId, reason }), 200);

        // Once released (6304) the helper refuses to re-hold.
        await w.q(`UPDATE tvastar.retention_record SET status_code = 6304, released_at = now(), released_by = $2::bigint WHERE id = $1::bigint`, [retentionId, users.finance.id]);
        fail(await w.post(w.tokens.cpo, url(issueId), { retention_record_id: retentionId, reason }), 409, 'ILLEGAL_TRANSITION');
      });
    },
    240_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'appends sticky overrides (CPO-12, append-only chain) and enforces the Sev 2 (4820) safety-risk floor',
    async () => {
      await withWorld('override', async (w) => {
        const { users, clusters } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Override Store', clusters.blrEast);
        const issueId = await seedIssue(w, base, { no: 'O1', storeId: store.storeId, status: 7420, severity: 4840 });
        const url = `/api/v1/issues/${issueId}/overrides`;
        const reason = 'Reclassified after site inspection';

        fail(await w.post(w.tokens.storeMgr, url, { overridden_severity_code: 4830, reason }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.cityFm, url, { overridden_severity_code: 4830, reason }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.centralFm, url, { overridden_severity_code: 4830, reason: 'short' }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.centralFm, url, { overridden_severity_code: 4999, reason }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.centralFm, url, { overridden_severity_code: 4830, reason, surprise: true }), 422, 'VALIDATION_FAILED');
        fail(await w.post(w.tokens.centralFm, '/api/v1/issues/999999999/overrides', { overridden_severity_code: 4830, reason }), 404, 'NOT_FOUND');

        const overrideRows = async () => {
          await w.asWorker();
          return w.q<{ id: string; overridden_severity_code: number | null; overridden_safety_risk: boolean | null; supersedes_override_id: string | null; actor_user_id: string; reason: string }>(
            `SELECT id::text AS id, overridden_severity_code, overridden_safety_risk, supersedes_override_id::text AS supersedes_override_id,
                    actor_user_id::text AS actor_user_id, reason
               FROM tvastar.cpo_issue_override WHERE issue_id = $1::bigint ORDER BY id`,
            [issueId],
          );
        };
        expect(await overrideRows()).toHaveLength(0);

        // 1) Safety-risk true with a weaker severity (Sev 5) is clamped to the 4820 floor.
        const first = take<Ok<{ override_id: string }>>(await w.post(w.tokens.centralFm, url, { overridden_severity_code: 4850, overridden_safety_risk: true, reason }), 200).data;
        // 2) Safety-risk true and no severity at all defaults to the floor.
        const second = take<Ok<{ override_id: string }>>(await w.post(w.tokens.cpo, url, { overridden_safety_risk: true, reason }), 200).data;
        // 3) Safety-risk true with a stronger severity (Sev 1) keeps Sev 1.
        const third = take<Ok<{ override_id: string }>>(await w.post(w.tokens.projHead, url, { overridden_severity_code: 4810, overridden_safety_risk: true, reason }), 200).data;
        // 4) No safety flag: the requested severity stands, even when weaker than Sev 2.
        const fourth = take<Ok<{ override_id: string }>>(await w.post(w.tokens.centralFm, url, { overridden_severity_code: 4850, overridden_safety_risk: false, overridden_trade_code: 3720, reason }), 200).data;

        const rows = await overrideRows();
        expect(rows.map((r) => [r.id, r.overridden_severity_code, r.overridden_safety_risk, r.supersedes_override_id])).toEqual([
          [first.override_id, 4820, true, null],
          [second.override_id, 4820, true, first.override_id],
          [third.override_id, 4810, true, second.override_id],
          [fourth.override_id, 4850, false, third.override_id],
        ]);
        expect(rows.map((r) => r.actor_user_id)).toEqual([users.centralFm.id, users.cpo.id, users.projHead.id, users.centralFm.id]);

        // Append-only (E5): UPDATE / DELETE are refused at the database, whatever the caller does.
        expect(await w.rejected(`UPDATE tvastar.cpo_issue_override SET reason = 'tampered override reason' WHERE id = $1::bigint`, [first.override_id])).toBeDefined();
        expect(await w.rejected(`DELETE FROM tvastar.cpo_issue_override WHERE id = $1::bigint`, [first.override_id])).toBeDefined();
        expect(await overrideRows()).toHaveLength(4);

        // The original issue row is untouched (override is a sticky overlay), while the cockpit shows the latest override severity.
        expect((await dbIssue(w, issueId)).severity_code).toBe(4840);
        const cockpit = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `/api/v1/issues/cockpit?store_id=${store.storeId}`), 200).data;
        expect((cockpit['rows'] as Obj[])[0]).toMatchObject({ issue_id: issueId, severity_code: 4850 });
        // Dossier lists newest first with the supersedes chain.
        const dossier = take<Ok<Obj>>(await w.get(w.tokens.centralFm, `/api/v1/issues/${issueId}`), 200).data;
        const listed = dossier['overrides'] as Obj[];
        expect(listed.map((o) => o['override_id'])).toEqual([fourth.override_id, third.override_id, second.override_id, first.override_id]);
        expect(listed[3]).toMatchObject({ supersedes_override_id: null, reason });
        // Audit never holds the reason text (E19).
        const trail = await audits(w, 'cpo_issue_override', first.override_id);
        expect(trail[0]?.delta_json).toMatchObject({ reason_code: 'sticky_override', meta: { issue_id: issueId } });
        expect(JSON.stringify(trail)).not.toContain('Reclassified');
      });
    },
    240_000,
  );

  // -------------------------------------------------------------------------------------------------
  it(
    'records paise-exact costs with zero-cost reasons, single-counts Upkeep PO lines (409) and decides over-ceiling rows (5730 -> 5740/5770)',
    async () => {
      await withWorld('costs', async (w) => {
        const { users, clusters, vendors } = w.seeded;
        const base = await seedBase(w);
        const store = await liveStore(w, 'C07 Cost Store', clusters.blrEast);
        await w.q(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by) VALUES ($1::bigint, $2::bigint, 9021, $3::bigint)`,
          [users.vendorSiteA.id, store.storeId, users.pm.id],
        );
        const issueA = await seedIssue(w, base, { no: 'C1', storeId: store.storeId, status: 7420, vendorId: vendors.buildA });
        const issueB = await seedIssue(w, base, { no: 'C2', storeId: store.storeId, status: 7420 });
        const lines: string[] = [];
        for (const lineNo of [9101, 9102, 9103]) {
          const line = await w.q<{ id: string }>(
            `INSERT INTO tvastar.uploaded_po_line (uploaded_po_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise)
             VALUES ($1::bigint, $2::int, NULL, 'C07 upkeep line', 'nos', 1, 100000, 1800, 100000) RETURNING id::text AS id`,
            [store.uploadedPoId, lineNo],
          );
          lines.push(line[0]?.id ?? '');
        }
        const [line1, line2, line3] = lines as [string, string, string];
        const costUrl = (id: string) => `/api/v1/issues/${id}/costs`;
        const at = () => new Date().toISOString();
        const costRow = async (costId: string) => {
          await w.asWorker();
          return (await w.q<{
            gross_paise: string; zero_cost_reason_code: number | null; status_code: number; rate_card_row_id: string | null;
            benchmark_delta_bp: number | null; vendor_company_id: string | null; ceiling_decided_by: string | null;
            ceiling_decision_reason: string | null; version: number; uploaded_po_line_id: string | null; recorded_by: string;
          }>(
            `SELECT gross_paise::text AS gross_paise, zero_cost_reason_code, status_code, rate_card_row_id::text AS rate_card_row_id,
                    benchmark_delta_bp, vendor_company_id::text AS vendor_company_id, ceiling_decided_by::text AS ceiling_decided_by,
                    ceiling_decision_reason, version, uploaded_po_line_id::text AS uploaded_po_line_id, recorded_by::text AS recorded_by
               FROM tvastar.cpo_issue_cost WHERE id = $1::bigint`, [costId]))[0];
        };

        // --- validation + role gates -----------------------------------------------------------
        fail(await w.post(w.tokens.storeMgr, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 100, incurred_at: at() }), 403, 'FORBIDDEN_ROLE');
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5793, gross_paise: 0, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // reason missing
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 0, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // reason missing
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5793, gross_paise: 100, zero_cost_reason_code: 5781, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // 5793 must be 0
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5793, gross_paise: 0, zero_cost_reason_code: 5784, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // outside 5781..5783
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 12.5, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // no fractional paise
        fail(await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5792, gross_paise: 100, uploaded_po_id: store.uploadedPoId, uploaded_po_line_id: line1, incurred_at: at() }), 403, 'FORBIDDEN_ROLE'); // City FM lacks cpo.cost.link_po
        fail(await w.post(w.tokens.cpo, costUrl(issueA), { cost_kind_code: 5792, gross_paise: 100, incurred_at: at() }), 422, 'VALIDATION_FAILED'); // PO ids missing
        fail(await w.post(w.tokens.cpo, costUrl('999999999'), { cost_kind_code: 5791, gross_paise: 100, incurred_at: at() }), 404, 'NOT_FOUND');

        // --- zero-cost declarations (5781..5783) -------------------------------------------------
        for (const reasonCode of [5781, 5782, 5783]) {
          const zero = take<Ok<{ cost_id: string; status_code: number }>>(
            await w.post(w.tokens.cityFm, costUrl(issueA), { cost_kind_code: 5793, gross_paise: 0, zero_cost_reason_code: reasonCode, incurred_at: at() }), 201).data;
          expect(zero.status_code).toBe(5720);
          expect(await costRow(zero.cost_id)).toMatchObject({ gross_paise: '0', zero_cost_reason_code: reasonCode, recorded_by: users.cityFmBlr.id });
        }

        // --- paise-exact benchmark: within List 62 (INR 1,000.00) vs over-ceiling -----------------
        const within = take<Ok<{ cost_id: string; status_code: number }>>(
          await w.post(w.tokens.cpo, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 100000, unit_code: 9164, vendor_company_id: vendors.buildA, incurred_at: at() }), 201).data;
        expect(within.status_code).toBe(5720);
        expect(await costRow(within.cost_id)).toMatchObject({ gross_paise: '100000', status_code: 5720, rate_card_row_id: base.rateCardRowId, benchmark_delta_bp: 0 });
        const onePaiseOver = take<Ok<{ cost_id: string; status_code: number }>>(
          await w.post(w.tokens.cpo, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 100001, unit_code: 9164, vendor_company_id: vendors.buildA, incurred_at: at() }), 201).data;
        expect(onePaiseOver.status_code).toBe(5730);
        const over = take<Ok<{ cost_id: string; status_code: number }>>(
          await w.post(w.tokens.cpo, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 150000, taxable_paise: 127119, gst_paise: 22881, unit_code: 9164, vendor_company_id: vendors.buildA, incurred_at: at() }), 201).data;
        expect(over.status_code).toBe(5730);
        expect(await costRow(over.cost_id)).toMatchObject({ gross_paise: '150000', status_code: 5730, rate_card_row_id: base.rateCardRowId, benchmark_delta_bp: 5000, version: 1 });
        // Audit has structure only (DM-W307: no paise amounts).
        const costAudit = await audits(w, 'cpo_issue_cost', over.cost_id);
        expect(costAudit[0]).toMatchObject({ to_code: 5730, event_type_code: 9944 });
        expect(JSON.stringify(costAudit)).not.toContain('150000');

        // --- over-ceiling decisions (DMW-233): 5730 -> 5740 approve / 5770 refuse ---------------------
        const decide = (token: string, issueId: string, costId: string, payload: Obj) =>
          w.post(token, `/api/v1/issues/${issueId}/costs/${costId}/decide-ceiling`, payload);
        const goodReason = 'Approved: scaffold hire was unavoidable';
        fail(await decide(w.tokens.centralFm, issueA, over.cost_id, { decision: 'approve', reason: goodReason, expected_version: 1 }), 403, 'FORBIDDEN_ROLE');
        fail(await decide(w.tokens.cityFm, issueA, over.cost_id, { decision: 'approve', reason: goodReason, expected_version: 1 }), 403, 'FORBIDDEN_ROLE');
        fail(await decide(w.tokens.cpo, issueA, over.cost_id, { decision: 'approve', reason: 'short', expected_version: 1 }), 422, 'VALIDATION_FAILED');
        fail(await decide(w.tokens.cpo, issueA, over.cost_id, { decision: 'approve', reason: goodReason, expected_version: 7 }), 409, 'VERSION_CONFLICT');
        fail(await decide(w.tokens.cpo, issueB, over.cost_id, { decision: 'approve', reason: goodReason, expected_version: 1 }), 404, 'NOT_FOUND'); // wrong issue
        fail(await decide(w.tokens.cpo, issueA, within.cost_id, { decision: 'approve', reason: goodReason, expected_version: 1 }), 404, 'NOT_FOUND'); // not 5730
        const approved = take<Ok<{ status_code: number }>>(await decide(w.tokens.cpo, issueA, over.cost_id, { decision: 'approve', reason: goodReason, expected_version: 1 }), 200).data;
        expect(approved.status_code).toBe(5740);
        expect(await costRow(over.cost_id)).toMatchObject({ status_code: 5740, ceiling_decided_by: users.cpo.id, ceiling_decision_reason: goodReason, version: 2, gross_paise: '150000' });
        expect(JSON.stringify(await audits(w, 'cpo_issue_cost', over.cost_id))).not.toContain('scaffold');
        // Already decided: no longer 5730.
        fail(await decide(w.tokens.cpo, issueA, over.cost_id, { decision: 'refuse', reason: goodReason, expected_version: 2 }), 404, 'NOT_FOUND');
        // Project Head (9003) holds cpo.cost.decide_ceiling too; refuse -> 5770.
        const refused = take<Ok<{ status_code: number }>>(await decide(w.tokens.projHead, issueA, onePaiseOver.cost_id, { decision: 'refuse', reason: 'Not justified against List 62', expected_version: 1 }), 200).data;
        expect(refused.status_code).toBe(5770);
        expect((await costRow(onePaiseOver.cost_id))?.status_code).toBe(5770);
        // Verified (5740) paise are frozen in place (E5 verified-freeze guard).
        await w.asWorker();
        expect(await w.rejected(`UPDATE tvastar.cpo_issue_cost SET gross_paise = 1 WHERE id = $1::bigint`, [over.cost_id])).toBe('55000');

        // --- Upkeep PO line single-count (partial unique index) ---------------------------------
        const link = (token: string, issueId: string, lineId: string, gross: number, unit = 9164) =>
          w.post(token, costUrl(issueId), { cost_kind_code: 5792, gross_paise: gross, unit_code: unit, uploaded_po_id: store.uploadedPoId, uploaded_po_line_id: lineId, incurred_at: at() });
        const linked = take<Ok<{ cost_id: string; status_code: number }>>(await link(w.tokens.cpo, issueA, line1, 80000), 201).data;
        // A PO-linked allocation inside the rate card is recorded as 5750 `linked_upkeep_po` (single-counted TCO).
        expect(linked.status_code).toBe(5750);
        expect(await costRow(linked.cost_id)).toMatchObject({ status_code: 5750, uploaded_po_line_id: line1, gross_paise: '80000' });
        fail(await link(w.tokens.cpo, issueA, line1, 80000), 409, 'DUPLICATE_CONFLICT'); // same issue, same line
        fail(await link(w.tokens.centralFm, issueB, line1, 80000), 409, 'DUPLICATE_CONFLICT'); // other issue, same line
        // Different line is fine; a line over the ceiling waits for approval, and a refusal (5770) frees the line again.
        take<Ok>(await link(w.tokens.centralFm, issueB, line2, 90000), 201);
        const overLine = take<Ok<{ cost_id: string; status_code: number }>>(await link(w.tokens.cpo, issueB, line3, 250000), 201).data;
        expect(overLine.status_code).toBe(5730);
        fail(await link(w.tokens.cpo, issueA, line3, 90000), 409, 'DUPLICATE_CONFLICT');
        take<Ok>(await decide(w.tokens.cpo, issueB, overLine.cost_id, { decision: 'refuse', reason: 'Duplicate of vendor invoice', expected_version: 1 }), 200);
        take<Ok>(await link(w.tokens.cpo, issueA, line3, 90000), 201);
        // DB-level: exactly one live row per PO line.
        await w.asWorker();
        const live = await w.q<{ uploaded_po_line_id: string; n: number }>(
          `SELECT uploaded_po_line_id::text AS uploaded_po_line_id, count(*)::int AS n FROM tvastar.cpo_issue_cost
            WHERE uploaded_po_line_id IS NOT NULL AND status_code <> 5770 GROUP BY 1`);
        expect(live).toHaveLength(3);
        expect(live.every((r) => r.n === 1)).toBe(true);

        // --- vendor-filed costs: own-vendor draft only, never the rate card, never PO links ------------
        fail(await w.post(w.tokens.vendorSite, costUrl(issueA), { cost_kind_code: 5792, gross_paise: 10, uploaded_po_id: store.uploadedPoId, uploaded_po_line_id: line1, incurred_at: at() }), 403, 'FORBIDDEN_ROLE');
        const vendorCost = take<Ok<{ cost_id: string; status_code: number }>>(
          await w.post(w.tokens.vendorSite, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 987654321, vendor_company_id: vendors.buildB, incurred_at: at() }), 201).data;
        expect(vendorCost.status_code).toBe(5710);
        expect(await costRow(vendorCost.cost_id)).toMatchObject({ status_code: 5710, vendor_company_id: vendors.buildA, rate_card_row_id: null, benchmark_delta_bp: null, gross_paise: '987654321' });
        fail(await w.post(w.tokens.vendorB, costUrl(issueA), { cost_kind_code: 5791, gross_paise: 100, incurred_at: at() }), 404, 'NOT_FOUND');
        fail(await w.post(w.tokens.vendorSite, costUrl(issueB), { cost_kind_code: 5791, gross_paise: 100, incurred_at: at() }), 404, 'NOT_FOUND'); // issue B is not assigned to this vendor

        // --- cockpit over-ceiling subfilter now reflects only live 5730 rows (none left) --------------
        const cockpit = take<Ok<Obj>>(await w.get(w.tokens.cpo, `/api/v1/issues/cockpit?store_id=${store.storeId}&subfilter=over_ceiling_5730`), 200).data;
        expect(cockpit['rows']).toEqual([]);
      });
    },
    300_000,
  );
});
