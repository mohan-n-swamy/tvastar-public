// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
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
  headers: Record<string, unknown>;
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
/** Asserts an error envelope by code (status must be a 4xx). */
function fail(res: Injected, code: string): void {
  const parsed = res.json() as Err;
  expect(res.statusCode, JSON.stringify(parsed)).toBeGreaterThanOrEqual(400);
  expect(res.statusCode).toBeLessThan(500);
  expect(parsed.error.code).toBe(code);
}

/** CpoMyIssueRowSchema (LLD §S05/S06), strict: any extra (e.g. *_paise) column fails. */
const CpoMyIssueRowSchema = z.object({
  issue_id: z.string().regex(/^\d+$/),
  osticket_number: z.string().nullable(),
  store_code: z.string().nullable(),
  site_kind_code: z.number().int().min(4710).max(4740),
  zone_3d_code: z.number().int().min(3610).max(3670).nullable(),
  component_name: z.string(),
  fault_name: z.string(),
  status_code: z.number().int().min(7410).max(7480),
  holder_display: z.string(),
  promised_visit_at: z.string().datetime().nullable(),
  missed_promise_escalated_at: z.string().datetime().nullable(),
  sla_due_at: z.string().datetime().nullable(),
  containment_met_at: z.string().datetime().nullable(),
  repair_proof_file_id: z.string().uuid().nullable(),
  sm_confirmed_at: z.string().datetime().nullable(),
  reopen_count: z.number().int().nonnegative(),
  version: z.number().int().positive().optional(),
}).strict();

const ROLE_KEYS = ['retailHead', 'cityFm', 'centralFm', 'storeMgr', 'cpo', 'vendorA', 'reporter'] as const;
type RoleKey = (typeof ROLE_KEYS)[number];

interface World {
  outer: PoolClient;
  app: FastifyInstance;
  seeded: Seeded;
  tokens: Record<RoleKey, string>;
  post: (token: string, url: string, payload: unknown) => Promise<Injected>;
  get: (token: string, url: string) => Promise<Injected>;
  scopeAll: (commercial: boolean) => Promise<void>;
  q: <T extends Obj>(sql: string, params?: unknown[]) => Promise<T[]>;
  photo: (storeId: string, label: string) => Promise<string>;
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
      const u = seeded.users;
      const emails: Record<RoleKey, string> = {
        retailHead: u.retailHeadAllIndia.emailCi,
        cityFm: u.cityFmBlr.emailCi,
        centralFm: u.centralFm.emailCi,
        storeMgr: u.storeMgr.emailCi,
        cpo: u.cpo.emailCi,
        vendorA: u.vendorA.emailCi,
        reporter: u.reporterBlr.emailCi,
      };
      const tokens = {} as Record<RoleKey, string>;
      for (const key of ROLE_KEYS) {
        const res = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: { email_ci: emails[key], client_kind_code: 9498, device_id: `c06-${key}-${label}` },
        });
        tokens[key] = take<{ data: { access_token: string } }>(res, 200).data.access_token;
      }
      const scopeAll = async (commercial: boolean): Promise<void> => {
        await outer.query(
          `SELECT set_config('app.scope_all', 'on', true), set_config('app.commercial_allowed', $2, true),
                  set_config('app.user_id', $1, true), set_config('app.role_codes', '9002', true)`,
          [u.pm.id, commercial ? 'on' : 'off'],
        );
      };
      const world: World = {
        outer, app, seeded, tokens, scopeAll,
        post: (token, url, payload) =>
          app.inject({
            method: 'POST', url, headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() }, payload: payload as never,
          }) as unknown as Promise<Injected>,
        get: (token, url) =>
          app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } }) as unknown as Promise<Injected>,
        q: async (sql, params = []) => {
          await scopeAll(true);
          return (await outer.query(sql, params)).rows as never;
        },
        photo: async (storeId, name) => {
          await scopeAll(true);
          const sha = createHash('sha256').update(`c06-${label}-${name}-${storeId}`).digest('hex');
          const res = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
               captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m, store_id, is_commercial, uploaded_by)
             VALUES ($1, 'image/jpeg', 128, $2, 9362::smallint, 9301::smallint, now(), 13000000, 77500000, 5, $3::bigint, false, $4::bigint)
             RETURNING id::text AS id`,
            [sha, `${name}.jpg`, storeId, u.pm.id],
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

const QR_SECRET = randomBytes(16).toString('hex');
const WEB_BASE = 'https://floor.tvastar.invalid';
const ENV_KEYS = ['TVASTAR_QR_SIGNING_SECRET', 'TVASTAR_CORPORATE_EMAIL_DOMAINS', 'TVASTAR_PUBLIC_WEB_URL'] as const;
const savedEnv: Record<string, string | undefined> = {};

describe('CPO C06 intake, floor kiosk, SOS walk, My Issues (016)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
    process.env['TVASTAR_QR_SIGNING_SECRET'] = QR_SECRET;
    process.env['TVASTAR_CORPORATE_EMAIL_DOMAINS'] = 'tvastar.invalid';
    process.env['TVASTAR_PUBLIC_WEB_URL'] = `${WEB_BASE}/`;
  });
  afterAll(async () => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
    await rawPool.end();
  });

  it('3D/BOQ + intake options + duplicates + create + safety floor + 7492 + guest kiosk + SOS + mine + lifecycle + Ch7 promotion', async () => {
    await withWorld('c06', async (w) => {
      const { users, clusters, vendors } = w.seeded;
      const pmId = users.pm.id;
      const store = await createStoreAtStage(w.outer, 'ch7', { cityCode: 'BLR', createdBy: pmId, pmUserId: pmId, storeName: 'CPO C06 Store' });
      await w.q(`UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`, [store.storeId, clusters.blrEast]);
      const sid = store.storeId;
      const ver = async (id: string): Promise<number> =>
        (await w.q<{ version: number }>(`SELECT version FROM tvastar.cpo_issue WHERE id = $1::bigint`, [id]))[0]?.version ?? 0;
      const issueRow = async (id: string) =>
        (await w.q<{ status_code: number; severity_code: number; safety_risk: boolean; duplicate_report_count: number; intake_source_code: number; reopen_count: number; entitlement_band_code: number; source_fm_action_id: string | null }>(
          `SELECT status_code, severity_code, safety_risk, duplicate_report_count, intake_source_code, reopen_count, entitlement_band_code,
                  source_fm_action_id::text AS source_fm_action_id FROM tvastar.cpo_issue WHERE id = $1::bigint`, [id]))[0];
      const intake = (affected: number, safety = false, extra: Obj = {}) => ({
        store_id: sid, zone_3d_code: 3630, trade_code: 3710, component_id: '31', fault_id: '4',
        affected_code: affected, extent_code: 5981, safety_risk: safety, note_text: 'door frame broken', idempotency_key: generateUuidV7(), ...extra,
      });

      // ---- DLP retention on the 9101 build PO so 3d-zones-and-boq exposes DLP dates ----
      const buildPo = (await w.q<{ id: string; vendor_company_id: string; source_file_id: string }>(
        `SELECT id::text AS id, vendor_company_id::text AS vendor_company_id, source_file_id::text AS source_file_id
           FROM tvastar.uploaded_po WHERE store_id = $1::bigint AND po_type_code = 9101`, [sid]))[0];
      if (!buildPo) throw new Error('fixture store has no 9101 build PO');
      const billDoc = (await w.q<{ id: string }>(
        `INSERT INTO tvastar.parsed_document (store_id, file_id, document_kind_code, is_commercial, vendor_company_id, parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at)
         VALUES ($1::bigint, $2::uuid, 9319::smallint, true, $3::bigint, 9810::smallint, 8730::smallint, '{"synthetic":true}'::jsonb, $4::bigint, now()) RETURNING id::text AS id`,
        [sid, buildPo.source_file_id, buildPo.vendor_company_id, pmId]))[0];
      const finalBill = (await w.q<{ id: string }>(
        `INSERT INTO tvastar.final_bill (store_id, uploaded_po_id, vendor_company_id, bill_no, version_no, bill_file_id, bill_parsed_document_id,
           billed_base_paise, billed_tax_paise, payable_base_paise, payable_tax_paise, retention_held_paise, due_now_paise, status_code, submitted_by)
         VALUES ($1::bigint, $2::bigint, $3::bigint, 'SYN-C06-FB', 1, $4::uuid, $5::bigint, 10000000, 1800000, 10000000, 1800000, 500000, 11300000, 6005::smallint, $6::bigint)
         RETURNING id::text AS id`,
        [sid, buildPo.id, buildPo.vendor_company_id, buildPo.source_file_id, billDoc?.id, pmId]))[0];
      const retention = (await w.q<{ id: string; due: string }>(
        `INSERT INTO tvastar.retention_record (store_id, uploaded_po_id, final_bill_id, vendor_company_id, held_amount_paise, retention_months, held_from_date, release_due_date, status_code)
         VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint, 500000, 6, (now() AT TIME ZONE 'Asia/Kolkata')::date, (now() AT TIME ZONE 'Asia/Kolkata')::date + 180, 6301::smallint)
         RETURNING id::text AS id, release_due_date::text AS due`,
        [sid, buildPo.id, finalBill?.id, buildPo.vendor_company_id]))[0];
      const retentionId = retention?.id ?? '';
      const commercialRows = (await w.q<{ n: number }>(
        `SELECT count(*)::int AS n FROM tvastar.store_boq_line_commercial c JOIN tvastar.store_boq_line l ON l.id = c.store_boq_line_id WHERE l.store_id = $1::bigint`, [sid]))[0]?.n ?? 0;
      expect(commercialRows).toBeGreaterThan(0);

      // ================= 1. 3d-zones-and-boq (DM-W307 + DLP) / intake-options (S20) / duplicates =================
      type Boq = { boq_ceiling_paise: string | null; build_po_type_code: number; retention_record_id: string | null; retention_release_due_date: string | null };
      const zonesUrl = `/api/v1/stores/${sid}/3d-zones-and-boq`;
      const zCpo = take<Ok<{ store: { id: string }; renders: unknown[]; boq_lines: Boq[]; assets: unknown[] }>>(await w.get(w.tokens.cpo, zonesUrl), 200).data;
      expect(zCpo.store.id).toBe(sid);
      expect(zCpo.boq_lines.some((l) => l.boq_ceiling_paise !== null && /^\d+$/.test(l.boq_ceiling_paise))).toBe(true); // commercial caller sees ceilings
      const dlpLines = zCpo.boq_lines.filter((l) => l.build_po_type_code === 9101);
      expect(dlpLines.length).toBeGreaterThan(0);
      for (const l of dlpLines) {
        expect(l.retention_record_id).toBe(retentionId); // get_store_dlp_retention_for_po_type
        expect(l.retention_release_due_date).toBe(retention?.due);
      }
      const zSm = take<Ok<{ boq_lines: Boq[] }>>(await w.get(w.tokens.storeMgr, zonesUrl), 200).data;
      expect(zSm.boq_lines.length).toBe(zCpo.boq_lines.length);
      for (const l of zSm.boq_lines) expect(l.boq_ceiling_paise).toBeNull(); // DM-W307 strip
      expect(JSON.stringify(zSm)).not.toMatch(/"boq_ceiling_paise":"\d/);
      fail(await w.get(w.tokens.storeMgr, '/api/v1/stores/abc/3d-zones-and-boq'), 'VALIDATION_FAILED');

      const opts = take<Ok<{ store_id: string; qr_poster_url: string | null; components: Array<{ component_id: string }>; faults: Array<{ fault_id: string }> }>>(
        await w.get(w.tokens.storeMgr, `/api/v1/issues/intake-options?storeId=${sid}`), 200).data;
      const token = createHmac('sha256', QR_SECRET).update(`floor-qr:${sid}`).digest('hex');
      expect(opts.store_id).toBe(sid);
      expect(opts.qr_poster_url).toBe(`${WEB_BASE}/floor/issues/new?storeId=${sid}&t=${token}`); // S20 flyer: server-minted HMAC token
      expect(opts.components.map((c) => c.component_id)).toContain('31');
      expect(opts.faults.map((f) => f.fault_id)).toContain('4');
      fail(await w.get(w.tokens.storeMgr, `/api/v1/issues/intake-options?storeId=${sid}&bogus=1`), 'VALIDATION_FAILED');

      const dupUrl = `/api/v1/issues/duplicates?storeId=${sid}&componentId=31&faultId=4`;
      expect(take<Ok<{ duplicates: unknown[] }>>(await w.get(w.tokens.storeMgr, dupUrl), 200).data.duplicates).toEqual([]);

      // ================= 2. POST /issues: 5850, 7410, safety floor 4820, report-driven upgrade =================
      fail(await w.post(w.tokens.retailHead, '/api/v1/issues', intake(5913)), 'FORBIDDEN_ROLE');
      fail(await w.post(w.tokens.storeMgr, '/api/v1/issues', { ...intake(5913), rogue: 1 }), 'VALIDATION_FAILED');
      fail(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5913, false, { zone_3d_code: 3700 })), 'VALIDATION_FAILED');
      const i1Res = take<Ok<{ issue_id: string; ticket_id: string; status_code: number; triage_state_code: number; severity_code: number; entitlement_band_code: number }>>(
        await w.post(w.tokens.cpo, '/api/v1/issues', intake(5913)), 201).data;
      expect(i1Res).toMatchObject({ status_code: 7410, triage_state_code: 5850, severity_code: 4810, entitlement_band_code: 4910 });
      const i1 = i1Res.issue_id;
      expect((await w.q<{ triage_state_code: number; osticket_number: string | null }>(
        `SELECT triage_state_code, osticket_number FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [i1Res.ticket_id]))[0]).toMatchObject({ triage_state_code: 5850, osticket_number: null });
      expect((await w.q<{ r: string | null }>(`SELECT retention_record_id::text AS r FROM tvastar.cpo_issue WHERE id = $1::bigint`, [i1]))[0]?.r).toBe(retentionId);
      const dups = take<Ok<{ duplicates: Array<{ issue_id: string; match_kind: string; status_code: number }> }>>(await w.get(w.tokens.storeMgr, dupUrl), 200).data.duplicates;
      expect(dups.map((d) => d.issue_id)).toEqual([i1]);
      expect(dups[0]).toMatchObject({ match_kind: 'component_match', status_code: 7410 });

      // Safety-flagged create: severity floor is at least Sev 2 (4820).
      const safe = take<Ok<{ issue_id: string; severity_code: number }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921, true, { component_id: '32' })), 201).data;
      expect(safe.severity_code).toBeLessThanOrEqual(4820);
      expect(await issueRow(safe.issue_id)).toMatchObject({ safety_risk: true });

      // Duplicate report with safety upgrade (CPO-07): 4840 -> 4820, never lowered, override row once.
      const low = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921)), 201).data.issue_id;
      const lowBefore = await issueRow(low);
      expect(lowBefore?.severity_code).toBe(4840);
      const rep = { idempotency_key: generateUuidV7(), safety_risk: true, note_text: 'sparks near closer', is_component_level_match: true };
      expect(take<Ok<{ linked: boolean }>>(await w.post(w.tokens.centralFm, `/api/v1/issues/${low}/reports`, rep), 200).data.linked).toBe(true);
      expect(take<Ok<{ linked: boolean }>>(await w.post(w.tokens.centralFm, `/api/v1/issues/${low}/reports`, rep), 200).data.linked).toBe(false); // body-key replay
      const lowAfter = await issueRow(low);
      expect(lowAfter).toMatchObject({ severity_code: 4820, safety_risk: true });
      expect(lowAfter?.duplicate_report_count).toBe((lowBefore?.duplicate_report_count ?? 0) + 1);
      expect((await w.q<{ s: number }>(`SELECT overridden_severity_code AS s FROM tvastar.cpo_issue_override WHERE issue_id = $1::bigint`, [low])).map((r) => r.s)).toEqual([4820]);
      take<Ok>(await w.post(w.tokens.centralFm, `/api/v1/issues/${low}/reports`, { idempotency_key: generateUuidV7(), safety_risk: false }), 200);
      expect((await issueRow(low))?.severity_code).toBe(4820); // a non-safety duplicate never lowers
      fail(await w.post(w.tokens.retailHead, `/api/v1/issues/${low}/reports`, { idempotency_key: generateUuidV7() }), 'FORBIDDEN_ROLE');
      fail(await w.post(w.tokens.centralFm, '/api/v1/issues/999999999/reports', { idempotency_key: generateUuidV7() }), 'NOT_FOUND');

      // ---- drive i1 to 7460, then 30d recurrence (7492) and reopen (7470 + 7491) ----
      const toFixRecorded = async (id: string, tag: string, promised = new Date(Date.now() + 3_600_000)): Promise<void> => {
        take<Ok>(await w.post(w.tokens.cityFm, `/api/v1/issues/${id}/assign`, { assigned_vendor_company_id: vendors.buildA, promised_visit_at: promised.toISOString(), expected_version: await ver(id) }), 200);
        take<Ok>(await w.post(w.tokens.cityFm, `/api/v1/issues/${id}/mark-contained`, { containment_proof_file_id: await w.photo(sid, `${tag}-c`), expected_version: await ver(id) }), 200);
        take<Ok>(await w.post(w.tokens.cityFm, `/api/v1/issues/${id}/record-proof`, { repair_proof_file_id: await w.photo(sid, `${tag}-p`), expected_version: await ver(id) }), 200);
        expect((await issueRow(id))?.status_code).toBe(7440);
      };
      await toFixRecorded(i1, 'i1');
      take<Ok>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/confirm-fix`, { accepted: true, expected_version: await ver(i1) }), 200);
      take<Ok>(await w.post(w.tokens.centralFm, '/api/v1/issues/batch-accept-close', { action: 'accept_close', items: [{ issue_id: i1, expected_version: await ver(i1) }] }), 200);
      expect((await issueRow(i1))?.status_code).toBe(7460);

      const twin = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921)), 201).data.issue_id;
      expect(await w.q(`SELECT parent_issue_id::text AS p, link_kind_code FROM tvastar.cpo_issue_link WHERE child_issue_id = $1::bigint`, [twin])).toEqual([{ p: i1, link_kind_code: 7492 }]);
      const other = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921, false, { fault_id: '5' })), 201).data.issue_id;
      expect(await w.q(`SELECT 1 FROM tvastar.cpo_issue_link WHERE child_issue_id = $1::bigint`, [other])).toEqual([]); // different fault: no recurrence

      // Reopen guards (7470 + 7491)
      fail(await w.post(w.tokens.cityFm, `/api/v1/issues/${i1}/reopen`, { reason: 'Door jammed again', expected_version: await ver(i1) }), 'FORBIDDEN_ROLE');
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/reopen`, { reason: 'bad', expected_version: await ver(i1) }), 'VALIDATION_FAILED');
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/reopen`, { reason: 'Door jammed again', expected_version: 999 }), 'VERSION_CONFLICT');
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${twin}/reopen`, { reason: 'Door jammed again', expected_version: await ver(twin) }), 'ILLEGAL_TRANSITION');
      take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i1}/reopen`, { reason: 'Door jammed again', expected_version: await ver(i1) }), 200);
      expect(await issueRow(i1)).toMatchObject({ status_code: 7470, reopen_count: 1 });
      expect(await w.q(`SELECT link_kind_code FROM tvastar.cpo_issue_link WHERE parent_issue_id = $1::bigint AND child_issue_id = $1::bigint`, [i1])).toEqual([{ link_kind_code: 7491 }]);
      expect((await w.q<{ f: string | null; c: string | null }>(
        `SELECT repair_proof_file_id::text AS f, sm_confirmed_at::text AS c FROM tvastar.cpo_issue WHERE id = $1::bigint`, [i1]))[0]).toEqual({ f: null, c: null });

      // ================= 3. guest floor kiosk (R07) =================
      const guest = (extra: Obj = {}) => ({
        ...intake(5921, false, { component_id: '33' }), store_qr_token: token, reporter_email_ci: 'Floor.Guest@Tvastar.invalid', ...extra,
      });
      const guestPost = (payload: unknown): Promise<Injected> =>
        w.app.inject({ method: 'POST', url: '/api/v1/public/floor-issues', payload: payload as never }) as unknown as Promise<Injected>;
      fail(await guestPost(guest({ website_url_honeypot: 'http://spam.invalid' })), 'VALIDATION_FAILED');
      fail(await guestPost(guest({ reporter_email_ci: 'visitor@outside.invalid' })), 'FORBIDDEN_ROLE');
      fail(await guestPost(guest({ store_qr_token: createHmac('sha256', 'wrong').update(`floor-qr:${sid}`).digest('hex') })), 'FORBIDDEN_ROLE');
      fail(await guestPost(guest({ store_id: opts.store_id === sid ? '999999999' : sid })), 'FORBIDDEN_ROLE'); // token is bound to the store id
      const guestOk = await guestPost(guest());
      const guestData = take<Ok<{ ticket_id: string; issue_id: string; osticket_number: string | null }>>(guestOk, 201).data;
      expect(Object.keys(guestData).sort()).toEqual(['issue_id', 'osticket_number', 'ticket_id']); // receipt only
      expect(guestOk.headers['set-cookie']).toBeUndefined(); // zero read cookies
      expect(String(guestOk.headers['cache-control'] ?? '')).toMatch(/no-store/);
      expect((await w.q<{ reporter_user_id: string | null; reporter_email_ci: string }>(
        `SELECT reporter_user_id::text AS reporter_user_id, reporter_email_ci FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [guestData.ticket_id]))[0])
        .toEqual({ reporter_user_id: null, reporter_email_ci: 'floor.guest@tvastar.invalid' });
      const guestIssue = await issueRow(guestData.issue_id);
      expect(guestIssue?.status_code).toBe(7410);
      expect(guestIssue?.intake_source_code).not.toBe(4610);
      const guestOpts = await w.app.inject({ method: 'GET', url: `/api/v1/public/floor-intake-options?storeId=${sid}&t=${token}` }) as unknown as Injected;
      expect(take<Ok<{ store_id: string }>>(guestOpts, 200).data.store_id).toBe(sid);
      expect(guestOpts.headers['set-cookie']).toBeUndefined();
      fail(await w.app.inject({ method: 'GET', url: `/api/v1/public/floor-intake-options?storeId=${sid}&t=${'0'.repeat(64)}` }) as unknown as Injected, 'FORBIDDEN_ROLE');
      expect(((await w.app.inject({ method: 'GET', url: '/api/v1/issues/mine' })) as unknown as Injected).statusCode).toBe(401); // no guest read path
      // Per-email hourly limit (10): pre-fill the bucket then the next submission is refused.
      const limited = 'limit.me@tvastar.invalid';
      await w.q(
        `INSERT INTO tvastar.auth_rate_limit (bucket_key, hit_count, window_start, last_hit_at) VALUES ($1::text, 10, now(), now())`,
        [`floor:email:${createHash('sha256').update(limited).digest('hex')}`]);
      fail(await guestPost(guest({ reporter_email_ci: limited })), 'RATE_LIMITED');

      // ================= 4. SOS template + walk (7493) =================
      const tpl = take<Ok<{ checklist_items: Array<{ component_id: string; trade_code: number; default_zone_3d_code: number }> }>>(
        await w.get(w.tokens.storeMgr, `/api/v1/issues/sos-template?storeId=${sid}`), 200).data.checklist_items;
      expect(tpl.length).toBeGreaterThan(5);
      fail(await w.post(w.tokens.storeMgr, '/api/v1/issues/sos-walk', { store_id: sid, idempotency_key: generateUuidV7(), checked_item_codes: [] }), 'VALIDATION_FAILED');
      fail(await w.post(w.tokens.storeMgr, '/api/v1/issues/sos-walk', { store_id: sid, idempotency_key: generateUuidV7(), checked_item_codes: ['no-such-item-zz'] }), 'VALIDATION_FAILED');
      fail(await w.post(w.tokens.vendorA, '/api/v1/issues/sos-walk', { store_id: sid, idempotency_key: generateUuidV7(), checked_item_codes: ['31'] }), 'FORBIDDEN_ROLE');
      // Seeded default_affected_code covers List-61-mapped components out of the box; component 7 (Geyser) has zero List 61 rules.
      const covered = (await w.q<{ id: string; trade_code: number }>(
        `SELECT c.id::text AS id, c.trade_code
           FROM tvastar.cpo_component c
          WHERE c.active AND (c.site_exclusion_mask & 1) = 0
            AND c.default_affected_code IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM tvastar.cpo_policy_matrix_row r
               WHERE r.component_id = c.id AND r.site_kind_code = 4710 AND r.status_code IN (6810, 6820)
            )
          ORDER BY c.id ASC`, []));
      expect(covered.length).toBeGreaterThanOrEqual(3);
      const picks = [...covered.slice(0, 8), { id: '7', trade_code: 3720 }].map((p) => ({ component_id: p.id, trade_code: p.trade_code }));
      expect(tpl.map((t) => t.component_id)).toEqual(expect.arrayContaining(picks.map((p) => p.component_id)));
      const sos = take<Ok<{ parent_ticket_id: string; spawned_issue_ids: string[]; tightest_sla_band_code: number; unmatched_item_count: number }>>(
        await w.post(w.tokens.storeMgr, '/api/v1/issues/sos-walk', {
          store_id: sid, idempotency_key: generateUuidV7(), checked_item_codes: picks.map((p) => p.component_id),
          category_notes: { [String(picks[0]!.trade_code)]: 'walk note' },
        }), 201).data;
      expect(sos.spawned_issue_ids.length).toBe(Math.min(8, covered.length));
      expect(sos.unmatched_item_count).toBe(1); // component 7 (Geyser) has no List 61 rule -> skipped, not fatal
      const sosRows = await w.q<{ id: string; ticket_id: string; entitlement_band_code: number; intake_source_code: number; ordinal: number }>(
        `SELECT id::text AS id, ticket_id::text AS ticket_id, entitlement_band_code, intake_source_code, ordinal FROM tvastar.cpo_issue WHERE id = ANY($1::bigint[]) ORDER BY ordinal`, [sos.spawned_issue_ids]);
      expect(sosRows.map((r) => r.id)).toEqual(sos.spawned_issue_ids);
      expect(new Set(sosRows.map((r) => r.ticket_id))).toEqual(new Set([sos.parent_ticket_id]));
      expect(new Set(sosRows.map((r) => r.intake_source_code)).size).toBe(1);
      expect(sos.tightest_sla_band_code).toBe(Math.min(...sosRows.map((r) => r.entitlement_band_code)));
      const sibs = await w.q<{ parent_issue_id: string; child_issue_id: string; link_kind_code: number }>(
        `SELECT parent_issue_id::text AS parent_issue_id, child_issue_id::text AS child_issue_id, link_kind_code FROM tvastar.cpo_issue_link
          WHERE link_kind_code = 7493 AND child_issue_id = ANY($1::bigint[]) ORDER BY child_issue_id`, [sos.spawned_issue_ids]);
      expect(sibs.length).toBe(sos.spawned_issue_ids.length - 1);
      for (const s of sibs) expect(s.parent_issue_id).toBe(sos.spawned_issue_ids[0]);
      expect((await w.q<{ subject: string }>(`SELECT subject FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [sos.parent_ticket_id]))[0]?.subject).toMatch(/^SOS 10-Category Walk/);

      // ================= 5. GET /issues/mine + escalate-promise + confirm-fix (executor) =================
      const mine = take<Ok<{ items: Obj[] }>>(await w.get(w.tokens.storeMgr, '/api/v1/issues/mine?scope=mine'), 200).data.items;
      expect(mine.length).toBeGreaterThan(0);
      const parsedMine = mine.map((r) => CpoMyIssueRowSchema.parse(r));
      for (const r of mine) expect(Object.keys(r).filter((k) => /paise/i.test(k))).toEqual([]);
      const mineIds = parsedMine.map((r) => r.issue_id);
      expect(mineIds).toEqual(expect.arrayContaining([twin, low, ...sos.spawned_issue_ids]));
      expect(mineIds).not.toContain(guestData.issue_id); // guest ticket has no reporter user
      expect(mineIds).not.toContain(i1); // i1 was raised by the CPO, not this Store Manager
      const storeScope = take<Ok<{ items: Obj[] }>>(await w.get(w.tokens.cpo, `/api/v1/issues/mine?scope=store&storeId=${sid}`), 200).data.items.map((r) => CpoMyIssueRowSchema.parse(r));
      expect(storeScope.map((r) => r.issue_id)).toEqual(expect.arrayContaining([i1, twin, guestData.issue_id]));
      const vendorName = (await w.q<{ n: string }>(`SELECT legal_name AS n FROM tvastar.vendor_company WHERE id = $1::bigint`, [vendors.buildA]))[0]?.n;
      expect(storeScope.find((r) => r.issue_id === i1)?.holder_display).toBe(vendorName); // vendor_company.legal_name
      expect(storeScope.find((r) => r.issue_id === twin)?.holder_display).toBe('Unassigned');
      expect(storeScope.find((r) => r.issue_id === i1)).toMatchObject({ status_code: 7470, reopen_count: 1, repair_proof_file_id: null });
      for (const r of storeScope) expect(Object.keys(r).filter((k) => /paise/i.test(k))).toEqual([]);
      fail(await w.get(w.tokens.storeMgr, '/api/v1/issues/mine?scope=all'), 'VALIDATION_FAILED');
      expect(take<Ok<{ items: unknown[] }>>(await w.get(w.tokens.vendorA, '/api/v1/issues/mine?scope=store'), 200).data.items).toEqual([]); // RLS: out-of-scope vendor sees nothing

      // confirm-fix: executor is never the confirmer (R08, DMW-190)
      const i2 = take<Ok<{ issue_id: string }>>(await w.post(w.tokens.storeMgr, '/api/v1/issues', intake(5921, false, { component_id: '34' })), 201).data.issue_id;
      await toFixRecorded(i2, 'i2');
      await w.q(`UPDATE tvastar.cpo_issue SET assigned_to_user_id = $2::bigint WHERE id = $1::bigint`, [i2, users.storeMgr.id]);
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/confirm-fix`, { accepted: true, expected_version: await ver(i2) }), 'FORBIDDEN_ROLE');
      expect((await issueRow(i2))?.status_code).toBe(7440);
      fail(await w.post(w.tokens.vendorA, `/api/v1/issues/${i2}/confirm-fix`, { accepted: true, expected_version: await ver(i2) }), 'FORBIDDEN_ROLE');
      expect(take<Ok<{ holder_display: string }>>(await w.get(w.tokens.storeMgr, '/api/v1/issues/mine?scope=mine'), 200)
        .data.items.find((r) => r.issue_id === i2)?.['holder_display']).toBe(users.storeMgr.displayName); // app_user.display_name wins
      await w.q(`UPDATE tvastar.cpo_issue SET assigned_to_user_id = NULL WHERE id = $1::bigint`, [i2]);
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/confirm-fix`, { accepted: false, reason: 'no', expected_version: await ver(i2) }), 'VALIDATION_FAILED');
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/confirm-fix`, { accepted: true, expected_version: 999 }), 'VERSION_CONFLICT');
      take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/confirm-fix`, { accepted: false, reason: 'Door still rubs on the frame', expected_version: await ver(i2) }), 200);
      expect((await issueRow(i2))?.status_code).toBe(7420);
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/confirm-fix`, { accepted: true, expected_version: await ver(i2) }), 'ILLEGAL_TRANSITION');

      // escalate-promise (DMW-189): only after a missed promise, once, in 7420/7470
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/escalate-promise`, {}), 'ILLEGAL_TRANSITION'); // promise still in the future
      await w.q(`UPDATE tvastar.cpo_issue SET promised_visit_at = now() - interval '2 hours' WHERE id = $1::bigint`, [i2]);
      fail(await w.post(w.tokens.vendorA, `/api/v1/issues/${i2}/escalate-promise`, {}), 'FORBIDDEN_ROLE');
      expect(take<Ok<{ escalated: boolean }>>(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/escalate-promise`, {}), 200).data.escalated).toBe(true);
      expect((await w.q<{ e: string | null }>(`SELECT missed_promise_escalated_at::text AS e FROM tvastar.cpo_issue WHERE id = $1::bigint`, [i2]))[0]?.e).toBeTruthy();
      fail(await w.post(w.tokens.storeMgr, `/api/v1/issues/${i2}/escalate-promise`, {}), 'ILLEGAL_TRANSITION'); // already escalated
      expect(JSON.stringify(await w.q(`SELECT delta_json FROM tvastar.audit_event WHERE subject_table = 'cpo_issue' AND subject_id = $1`, [i2]))).not.toMatch(/Door still rubs/); // E19: no free text in audit

      // ================= 6. Ch 7 promote-cpo-issue (4650) =================
      const action = (await w.q<{ id: string }>(
        `INSERT INTO tvastar.fm_action_item (store_id, title, description, severity_code, status_code, due_on, raised_by)
         VALUES ($1::bigint, 'Ch7 door frame', 'frame cracked', 9513, 7101, current_date + 7, $2::bigint) RETURNING id::text AS id`, [sid, pmId]))[0]?.id ?? '';
      const promoteUrl = `/api/v1/stores/${sid}/actions/${action}/promote-cpo-issue`;
      const promoteBody = { idempotency_key: generateUuidV7(), trade_code: 3710, component_id: '31', fault_id: '4', affected_code: 5913, extent_code: 5981, zone_3d_code: 3630 };
      fail(await w.post(w.tokens.vendorA, promoteUrl, promoteBody), 'FORBIDDEN_ROLE');
      fail(await w.post(w.tokens.retailHead, promoteUrl, promoteBody), 'FORBIDDEN_ROLE');
      fail(await w.post(w.tokens.cityFm, promoteUrl, { ...promoteBody, bogus: true }), 'VALIDATION_FAILED');
      const promoted = take<Ok<{ action_id: string; issue_id: string; ticket_id: string; sla_due_at: string }>>(await w.post(w.tokens.cityFm, promoteUrl, promoteBody), 201).data;
      expect(promoted.action_id).toBe(action);
      expect(await issueRow(promoted.issue_id)).toMatchObject({ intake_source_code: 4650, status_code: 7410, source_fm_action_id: action });
      expect((await w.q<{ c: string | null }>(`SELECT cpo_issue_id::text AS c FROM tvastar.fm_action_item WHERE id = $1::bigint`, [action]))[0]?.c).toBe(promoted.issue_id);
      const replay = take<Ok<{ issue_id: string; already_promoted: boolean }>>(await w.post(w.tokens.cityFm, promoteUrl, { ...promoteBody, idempotency_key: generateUuidV7() }), 200).data;
      expect(replay).toMatchObject({ issue_id: promoted.issue_id, already_promoted: true });
      const closedAction = (await w.q<{ id: string }>(
        `INSERT INTO tvastar.fm_action_item (store_id, title, description, severity_code, status_code, due_on, raised_by, sm_confirmed_by, sm_confirmed_at)
         VALUES ($1::bigint, 'done', 'done', 9513, 7105, current_date + 7, $2::bigint, $3::bigint, now()) RETURNING id::text AS id`, [sid, pmId, users.storeMgr.id]))[0]?.id ?? '';
      fail(await w.post(w.tokens.cityFm, `/api/v1/stores/${sid}/actions/${closedAction}/promote-cpo-issue`, { ...promoteBody, idempotency_key: generateUuidV7() }), 'ILLEGAL_TRANSITION');
    });
  }, 240_000);
});
