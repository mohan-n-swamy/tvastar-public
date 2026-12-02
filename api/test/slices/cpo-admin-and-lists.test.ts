// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing / C05 — Lists 61/62/63, CPO Governance (S15) and osTicket Studio (S16), live PostgreSQL 18.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool, type PoolClient } from 'pg';
import * as XLSX from 'xlsx';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildXlsxTemplateBuffer } from '../../src/modules/settings/index.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const BRIDGE_BASE = 'https://osticket.tvastar.invalid';
const BRIDGE_SECRET = randomBytes(16).toString('hex');

interface Injected {
  statusCode: number;
  body: string;
  rawPayload: Buffer;
  headers: Record<string, unknown>;
  json: () => unknown;
}
type Seeded = Awaited<ReturnType<typeof seedSyntheticUsers>>;
type Obj = Record<string, unknown>;
interface Ok<T = Obj> { data: T }
interface Err { error: { code: string; details?: { field_errors?: Array<{ field?: string; reason?: string }> } } }

function take<T>(res: Injected, status: number | readonly number[]): T {
  const allowed = typeof status === 'number' ? [status] : status;
  const parsed = res.json() as T;
  if (!allowed.includes(res.statusCode)) {
    throw new Error(`expected HTTP ${allowed.join('|')}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

function indiaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function reasons(err: Err): string[] {
  return (err.error.details?.field_errors ?? []).map((f) => f.reason ?? '');
}

interface World {
  outer: PoolClient;
  app: FastifyInstance;
  seeded: Seeded;
  tokens: Record<'toolAdmin' | 'cpo' | 'centralFm' | 'cityFm' | 'procurement' | 'reporter', string>;
  post: (token: string, url: string, payload: unknown) => Promise<Injected>;
  get: (token: string, url: string) => Promise<Injected>;
  q: <T extends Obj>(sql: string, params?: unknown[]) => Promise<T[]>;
  /** Re-pins the outer fixture session scope (API calls may leave their own request scope behind). */
  scope: (roleCodes: string) => Promise<void>;
  uploadBlob: (opts: { label: string; bytes: Buffer; mime: string; commercial: boolean; uploadedBy: string }) => Promise<string>;
}

let rawPool: Pool;
let storageDir: string;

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
      LOCAL_STORAGE_DIR: storageDir,
      AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
    });
    const { app, objectStore } = await buildApiServer({ env, pool: spPool });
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
        toolAdmin: await login(u.toolAdmin.emailCi, 'c05-admin'),
        cpo: await login(u.cpo.emailCi, 'c05-cpo'),
        centralFm: await login(u.centralFm.emailCi, 'c05-cfm'),
        cityFm: await login(u.cityFmBlr.emailCi, 'c05-cityfm'),
        procurement: await login(u.procurement.emailCi, 'c05-proc'),
        reporter: await login(u.reporterBlr.emailCi, 'c05-rep'),
      };
      const scope = async (roleCodes: string): Promise<void> => {
        await outer.query(
          `SELECT set_config('app.scope_all', 'on', true),
                  set_config('app.commercial_allowed', 'on', true),
                  set_config('app.user_id', $1, true),
                  set_config('app.role_codes', $2, true)`,
          [u.pm.id, roleCodes],
        );
      };
      await scope('9002');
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
          }) as unknown as Promise<Injected>,
        get: (token, url) =>
          app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } }) as unknown as Promise<Injected>,
        q: async (sql, params = []) => (await outer.query(sql, params)).rows as never,
        scope,
        uploadBlob: async ({ label: name, bytes, mime, commercial, uploadedBy }) => {
          const sha = createHash('sha256').update(bytes).digest('hex');
          await objectStore.putCommittedBuffer(sha, bytes);
          const res = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, capture_source_code, is_commercial, city_id, uploaded_by)
             VALUES ($1, $2, $3::bigint, $4, 9302, $5::boolean, $6::bigint, $7::bigint) RETURNING id::text AS id`,
            [sha, mime, bytes.length, `${name}.xlsx`, commercial, seeded.cities.blr, uploadedBy],
          );
          return res.rows[0]?.id ?? '';
        },
      };
      await body(world);
    } finally {
      await app.close();
    }
  } finally {
    await outer.query('ROLLBACK');
    outer.release();
  }
}

/** A real, minimal text PDF magic header: `sniffMime` routes it to the manual-rows (8740) path. */
const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n', 'utf8');

function workbook(sheet: string, headers: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number | boolean>>): Buffer {
  return buildXlsxTemplateBuffer([{ name: sheet, headers, sampleRows: rows }]);
}

describe('Phase 2 CPO ticketing C05: Lists 61/62/63, governance and osTicket Studio (016)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = mkdtempSync(join(tmpdir(), 'tvastar-c05-'));
  });

  afterAll(async () => {
    await rawPool.end();
    rmSync(storageDir, { recursive: true, force: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OSTICKET_URL'];
    delete process.env['OSTICKET_API_KEY'];
    delete process.env['TVASTAR_BRIDGE_SECRET'];
  });

  it(
    'serves List 61/63 GET + template (parse-compatible headers) and enforces the DM-W307 List 62 commercial gate',
    async () => {
      await withWorld('lists-read', async (w) => {
        // GET 61 (CPO keeper, 9016) and 63 (Central FM keeper, 9013): active seeded versions with paged rows.
        const l61 = take<Ok<{ list_no: number; kind_code: number; active_version: { version_no: number } | null; rows: Obj[]; next_cursor: string | null }>>(
          await w.get(w.tokens.cpo, '/api/v1/settings/lists/61?limit=5'), 200).data;
        expect(l61).toMatchObject({ list_no: 61, kind_code: 9755 });
        expect(l61.active_version).not.toBeNull();
        expect(l61.rows).toHaveLength(5);
        expect(l61.next_cursor).toBe('5');
        expect(l61.rows[0]).toHaveProperty('rule_code');
        expect(l61.rows[0]).toHaveProperty('component_name');
        const l63 = take<Ok<{ kind_code: number; rows: Obj[] }>>(await w.get(w.tokens.centralFm, '/api/v1/settings/lists/63?limit=5'), 200).data;
        expect(l63.kind_code).toBe(9757);
        expect(l63.rows[0]).toHaveProperty('component_id');
        expect(l63.rows[0]).toHaveProperty('default_zone_3d_code');
        const versions = take<Ok<{ versions: Array<{ version_no: number }> }>>(await w.get(w.tokens.cpo, '/api/v1/settings/lists/61/versions'), 200).data;
        expect(versions.versions.length).toBeGreaterThanOrEqual(1);

        // DM-W307: List 62 is commercial. Non-commercial 9013 / 9012 are refused on GET, template, parse and confirm.
        for (const token of [w.tokens.centralFm, w.tokens.cityFm]) {
          expect(take<Err>(await w.get(token, '/api/v1/settings/lists/62'), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
          expect(take<Err>(await w.get(token, '/api/v1/settings/lists/62/template'), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
          expect(take<Err>(await w.get(token, '/api/v1/settings/lists/62/versions'), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
          expect(take<Err>(await w.post(token, '/api/v1/settings/lists/62/parse', { file_id: generateUuidV7() }), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
          expect(take<Err>(await w.post(token, '/api/v1/settings/lists/62/confirm', {
            parsed_document_id: '1', expected_version: 1, change_reason: 'nope', effective_from_ist: indiaToday(),
          }), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
        }
        // Commercial callers (9008 keeper, 9016 CPO) read it; no paise column ever reaches a non-commercial body.
        const l62 = take<Ok<{ kind_code: number; rows: Obj[] }>>(await w.get(w.tokens.procurement, '/api/v1/settings/lists/62'), 200).data;
        expect(l62.kind_code).toBe(9756);
        expect(take<Ok<{ rows: Obj[] }>>(await w.get(w.tokens.cpo, '/api/v1/settings/lists/62'), 200).data.rows).toBeInstanceOf(Array);

        // Templates: valid xlsx for 61/62/63 whose headers the deterministic parser recognises (template -> parse round trip).
        for (const listNo of [61, 62, 63]) {
          const token = listNo === 62 ? w.tokens.procurement : listNo === 61 ? w.tokens.cpo : w.tokens.centralFm;
          const res = await w.get(token, `/api/v1/settings/lists/${listNo}/template`);
          expect(res.statusCode).toBe(200);
          expect(String(res.headers['content-type'])).toContain('spreadsheetml');
          expect(res.rawPayload.subarray(0, 2).toString('latin1')).toBe('PK');
          const wb = XLSX.read(res.rawPayload, { type: 'buffer' });
          const grid = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0] ?? ''] ?? {}, { header: 1 });
          const headers = (grid[0] ?? []).map((h) => String(h));
          expect(headers.length).toBeGreaterThan(5);
          // Round trip: a row filled in under the downloaded template's own headers must parse deterministically (8720, not 8740).
          // Keyed by the normalised header (lower-case alphanumerics) so the check does not depend on header casing.
          const sample: Record<number, Record<string, string | number>> = {
            61: { rulecode: 'TPL-001', location: 'Lab', department: 'Furniture', component: 'Cup holder', failure: 'Broken / damaged', impact: 'customer branding', severity: 3, entitlement: 'E3', entitlementhours: 72, restorationhours: 168, reason: 'tpl' },
            62: { ratecode: 'TPL-RC', city: '', vendor: '', trade: 'Furniture', component: 'Cup holder', failure: 'Broken / damaged', unit: 'each', repairrate: 500, ceilingrate: 1200, taxbp: 1800 },
            63: { trade: 'Furniture', boq_package_code: 9156, build_po_type_code: 9101, default_zone_3d_code: 3620, component_name: 'Test Template Locker', fault_name: 'Broken / damaged', default_affected_code: 5921, site_exclusion_mask: 0, active: 'true' },
          };
          const row = headers.map((h) => sample[listNo]?.[h.toLowerCase().replace(/[^a-z0-9_]+/g, '')] ?? sample[listNo]?.[h] ?? '');
          const blobId = await w.uploadBlob({ label: `tpl-${listNo}`, bytes: workbook('Template', headers, [row]), mime: XLSX_MIME, commercial: listNo === 62, uploadedBy: w.seeded.users.cpo.id });
          const roundTrip = take<Ok<{ status_code: number; row_count: number }>>(await w.post(token, `/api/v1/settings/lists/${listNo}/parse`, { file_id: blobId }), 201).data;
          expect(roundTrip, `List ${listNo} template headers must round-trip through the parser`).toMatchObject({ status_code: 8720, row_count: 1 });
        }
        // Unknown / retired lists never fall through to the CPO branch.
        expect(take<Err>(await w.get(w.tokens.cpo, '/api/v1/settings/lists/64'), 404).error.code).toBe('NOT_FOUND');
      });
    },
    120_000,
  );

  it(
    'parses + confirms List 61 (swap/mismatch refusals, manual 8740 path) and List 63 (zero catch-all) with the Studio follow-up hint',
    async () => {
      await withWorld('lists-61-63', async (w) => {
        const { users } = w.seeded;
        const effective = indiaToday();
        const hdr61 = ['Rule Code', 'Location', 'Department', 'Component', 'Failure', 'Impact', 'Extent', 'Severity', 'Entitlement', 'Entitlement Hours', 'Restoration Hours', 'BIS Standard', 'Reason'];
        const parse = async (token: string, listNo: number, bytes: Buffer, commercial = false, uploader = users.cpo.id) =>
          w.post(token, `/api/v1/settings/lists/${listNo}/parse`, {
            file_id: await w.uploadBlob({ label: `l${listNo}-${bytes.length}`, bytes, mime: XLSX_MIME, commercial, uploadedBy: uploader }),
          });

        // R05: swapped band/hours cell is refused at parse (422), nothing persisted.
        const swapped = workbook('Policy', hdr61, [['USR-T01', 'Lab', 'Furniture', 'Cup holder', 'Broken / damaged', 'customer branding', '', 3, 'E3', 'E3', '', '', '']]);
        const swapErr = take<Err>(await parse(w.tokens.cpo, 61, swapped), 422);
        expect(swapErr.error.code).toBe('VALIDATION_FAILED');
        expect(JSON.stringify(swapErr)).toContain('SWAPPED_BAND_AND_HOURS');
        const mismatch = workbook('Policy', hdr61, [['USR-T01', 'Lab', 'Furniture', 'Cup holder', 'Broken / damaged', 'customer branding', '', 3, 'E3', 24, '', '', '']]);
        expect(JSON.stringify(take<Err>(await parse(w.tokens.cpo, 61, mismatch), 422))).toContain('BAND_HOURS_MISMATCH');

        // Happy path: parse -> 8720 -> confirm -> new List 61 (9755) version with the new rule row (+ 672h kept on restoration only).
        const good = workbook('Policy', hdr61, [
          ['USR-T01', 'Lab', 'Furniture', 'Cup holder', 'Broken / damaged', 'customer branding', '', 3, 'E3', 72, 168, '', 'Ratified in test'],
          ['USR-T02', 'Office', 'Housekeeping', 'Daily cleaning', 'Dirty', 'hygiene', '', 4, 'E4', 168, 672, 'IS 2395', ''],
        ]);
        const parsed = take<Ok<{ parsed_document_id: string; status_code: number; version: number; row_count: number }>>(await parse(w.tokens.cpo, 61, good), 201).data;
        expect(parsed).toMatchObject({ status_code: 8720, row_count: 2 });
        expect(take<Err>(await w.post(w.tokens.cityFm, '/api/v1/settings/lists/61/confirm', {
          parsed_document_id: parsed.parsed_document_id, expected_version: parsed.version, change_reason: 'not the keeper', effective_from_ist: effective,
        }), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/confirm', {
          parsed_document_id: parsed.parsed_document_id, expected_version: parsed.version + 5, change_reason: 'stale', effective_from_ist: effective,
        }), 409).error.code).toBe('VERSION_CONFLICT');
        const confirmed = take<Ok<{ master_version: { kind_code: number; version_no: number; id: string }; row_count: number; osticket_studio_follow_up: string | null }>>(
          await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/confirm', {
            parsed_document_id: parsed.parsed_document_id, expected_version: parsed.version, change_reason: 'Add two ratified rules',
            effective_from_ist: effective, allow_same_day_supersede: true,
          }), 201).data;
        expect(confirmed.master_version.kind_code).toBe(9755);
        expect(confirmed.master_version.version_no).toBeGreaterThanOrEqual(2);
        expect(confirmed).toMatchObject({ row_count: 2, osticket_studio_follow_up: 'sync_sla_and_topics' });
        const stored = await w.q<{ rule_code: string; containment_hours: number; restoration_hours: number | null; status_code: number }>(
          `SELECT rule_code, containment_hours, restoration_hours, status_code FROM tvastar.cpo_policy_matrix_row WHERE master_version_id = $1::bigint ORDER BY rule_code`,
          [confirmed.master_version.id]);
        expect(stored).toEqual([
          { rule_code: 'USR-T01', containment_hours: 72, restoration_hours: 168, status_code: 6820 },
          { rule_code: 'USR-T02', containment_hours: 168, restoration_hours: 672, status_code: 6820 },
        ]);
        expect(take<Err>(await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/confirm', {
          parsed_document_id: parsed.parsed_document_id, expected_version: parsed.version + 1, change_reason: 'again', effective_from_ist: effective,
        }), 409).error.code).toBe('ILLEGAL_TRANSITION');
        const readBack = take<Ok<{ rows: Array<{ rule_code: string }> }>>(await w.get(w.tokens.cpo, '/api/v1/settings/lists/61?q=USR-T0'), 200).data;
        expect(readBack.rows.map((r) => r.rule_code)).toEqual(['USR-T01', 'USR-T02']);
        const audit = await w.q<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.audit_event WHERE event_type_code = 9945 AND subject_id = $1`, [confirmed.master_version.id]);
        expect(audit[0]?.n).toBe(1);

        // Manual 8740 path (a PDF the parser cannot read): confirm validates band/hours itself.
        const pdf = take<Ok<{ parsed_document_id: string; status_code: number; version: number }>>(
          await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/parse', {
            file_id: await w.uploadBlob({ label: 'l61-pdf', bytes: PDF_BYTES, mime: 'application/pdf', commercial: false, uploadedBy: users.cpo.id }),
          }), 201).data;
        expect(pdf.status_code).toBe(8740);
        const manualBase = {
          rule_code: 'MAN-001', site_kind_code: 4720, trade_code: 3750, component_name: 'Cup holder', fault_name: 'Broken / damaged',
          affected_code: 5921, severity_code: 4840, entitlement_band_code: 4940, containment_hours: 168, restoration_hours: 168,
        };
        const bad = take<Err>(await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/confirm', {
          parsed_document_id: pdf.parsed_document_id, expected_version: pdf.version, change_reason: 'manual swap', effective_from_ist: effective,
          allow_same_day_supersede: true, manual_rows: [{ ...manualBase, containment_hours: 672 }],
        }), 422);
        expect(reasons(bad)).toContain('band_hours_mismatch');
        const manualOk = take<Ok<{ row_count: number }>>(await w.post(w.tokens.cpo, '/api/v1/settings/lists/61/confirm', {
          parsed_document_id: pdf.parsed_document_id, expected_version: pdf.version, change_reason: 'manual entry', effective_from_ist: effective,
          allow_same_day_supersede: true, manual_rows: [manualBase],
        }), 201).data;
        expect(manualOk.row_count).toBe(1);

        // List 63: catch-all component refused at parse (CPO-02); a new component is minted on confirm.
        const hdr63 = ['Trade', 'BOQ Package Code', 'Build PO Type Code', 'Asset Category Code', 'Zone Code', 'Component', 'Fault', 'Default Affected Code', 'Site Exclusion Mask', 'Active'];
        const catchAll = workbook('Taxonomy', hdr63, [['Furniture', 9156, 9101, '', 3620, 'Other', 'Broken / damaged', 5921, 0, 'true']]);
        expect(JSON.stringify(take<Err>(await parse(w.tokens.centralFm, 63, catchAll, false, users.centralFm.id), 422))).toContain('FORBIDDEN_CATCHALL_BUCKET');
        const taxonomy = workbook('Taxonomy', hdr63, [['Furniture', 9156, 9101, '', 3620, 'Test Locker Beta', 'Broken / damaged', 5921, 0, 'true']]);
        const p63 = take<Ok<{ parsed_document_id: string; status_code: number; version: number }>>(
          await parse(w.tokens.centralFm, 63, taxonomy, false, users.centralFm.id), 201).data;
        expect(p63.status_code).toBe(8720);
        expect(take<Err>(await w.post(w.tokens.cityFm, '/api/v1/settings/lists/63/confirm', {
          parsed_document_id: p63.parsed_document_id, expected_version: p63.version, change_reason: 'not keeper', effective_from_ist: effective,
        }), 403).error.code).toBe('FORBIDDEN_ROLE');
        const c63 = take<Ok<{ master_version: { kind_code: number }; osticket_studio_follow_up: string | null }>>(
          await w.post(w.tokens.centralFm, '/api/v1/settings/lists/63/confirm', {
            parsed_document_id: p63.parsed_document_id, expected_version: p63.version, change_reason: 'Add locker component',
            effective_from_ist: effective, allow_same_day_supersede: true,
          }), 201).data;
        expect(c63).toMatchObject({ master_version: { kind_code: 9757 }, osticket_studio_follow_up: 'sync_lists_and_stores' });
        const minted = await w.q<{ trade_code: number; active: boolean }>(
          `SELECT trade_code, active FROM tvastar.cpo_component WHERE component_name = 'Test Locker Beta'`);
        expect(minted).toEqual([{ trade_code: 3750, active: true }]);
        const read63 = take<Ok<{ rows: Array<{ component_name: string }> }>>(await w.get(w.tokens.centralFm, '/api/v1/settings/lists/63?q=Locker%20Beta'), 200).data;
        expect(read63.rows.map((r) => r.component_name)).toEqual(['Test Locker Beta']);
      });
    },
    120_000,
  );

  it(
    'parses + confirms List 62 as a commercial list: unit/servicing guard, zero-paise stored as NULL, paise hidden from non-commercial callers',
    async () => {
      await withWorld('list-62', async (w) => {
        const { users, cities, vendors } = w.seeded;
        const effective = indiaToday();
        const cityCode = (await w.q<{ city_code: string }>(`SELECT city_code FROM tvastar.city WHERE id = $1::bigint`, [cities.blr]))[0]?.city_code ?? '';
        const vendorName = (await w.q<{ legal_name: string }>(`SELECT legal_name FROM tvastar.vendor_company WHERE id = $1::bigint`, [vendors.buildA]))[0]?.legal_name ?? '';
        const hdr = ['Rate Code', 'City', 'Vendor', 'Trade', 'Component', 'Failure', 'Unit', 'Repair Rate', 'Ceiling Rate', 'Tax BP'];
        const upload = (bytes: Buffer, commercial: boolean) =>
          w.uploadBlob({ label: `l62-${bytes.length}-${commercial}`, bytes, mime: XLSX_MIME, commercial, uploadedBy: users.procurement.id });

        // A non-commercial blob is refused for a commercial list (and vice versa).
        const good = workbook('Rates', hdr, [
          ['RC-T01', cityCode, vendorName, 'Furniture', 'Cup holder', 'Broken / damaged', 'each', 500, 1200, 1800],
          ['RC-T02', cityCode, vendorName, 'HVAC', 'AC (split / window / cassette)', 'Needs servicing', 'job', 0, '', 1800],
        ]);
        const refused = take<Err>(await w.post(w.tokens.procurement, '/api/v1/settings/lists/62/parse', { file_id: await upload(good, false) }), 422);
        expect(reasons(refused)).toContain('commercial_file_required');

        // Replacement INR_EACH ceiling on a servicing fault is refused (R06 / CPO-15).
        const servicing = workbook('Rates', hdr, [['RC-T03', cityCode, vendorName, 'HVAC', 'AC (split / window / cassette)', 'Needs servicing', 'each', 100, 2000, 1800]]);
        expect(JSON.stringify(take<Err>(await w.post(w.tokens.procurement, '/api/v1/settings/lists/62/parse', { file_id: await upload(servicing, true) }), 422)))
          .toContain('REPLACEMENT_UNIT_ON_SERVICING_FAULT');

        const parsed = take<Ok<{ parsed_document_id: string; status_code: number; version: number; row_count: number }>>(
          await w.post(w.tokens.procurement, '/api/v1/settings/lists/62/parse', { file_id: await upload(good, true) }), 201).data;
        expect(parsed).toMatchObject({ status_code: 8720, row_count: 2 });
        const confirmed = take<Ok<{ master_version: { kind_code: number; id: string }; row_count: number; osticket_studio_follow_up: string | null }>>(
          await w.post(w.tokens.procurement, '/api/v1/settings/lists/62/confirm', {
            parsed_document_id: parsed.parsed_document_id, expected_version: parsed.version, change_reason: 'Seed repair rates',
            effective_from_ist: effective, allow_same_day_supersede: true,
          }), 201).data;
        expect(confirmed).toMatchObject({ master_version: { kind_code: 9756 }, row_count: 2, osticket_studio_follow_up: null });
        const rows = await w.q<{ rate_code: string; repair_rate_paise: string | null; boq_ceiling_paise: string | null; unit_code: number }>(
          `SELECT rate_code, repair_rate_paise::text AS repair_rate_paise, boq_ceiling_paise::text AS boq_ceiling_paise, unit_code
             FROM tvastar.cpo_repair_rate_card_row WHERE master_version_id = $1::bigint ORDER BY rate_code`, [confirmed.master_version.id]);
        expect(rows).toEqual([
          { rate_code: 'RC-T01', repair_rate_paise: '50000', boq_ceiling_paise: '120000', unit_code: 9174 },
          // Uncosted service rate persists as NULL, never as zero (DM-W307, E3).
          { rate_code: 'RC-T02', repair_rate_paise: null, boq_ceiling_paise: null, unit_code: 9164 },
        ]);
        const read = take<Ok<{ rows: Array<{ rate_code: string; repair_rate_paise: string | null }> }>>(
          await w.get(w.tokens.procurement, '/api/v1/settings/lists/62'), 200).data;
        expect(read.rows.find((r) => r.rate_code === 'RC-T01')?.repair_rate_paise).toBe('50000');
        // Hidden again from every non-commercial role, including by the affected-stores sibling route.
        expect(take<Err>(await w.get(w.tokens.centralFm, '/api/v1/settings/lists/62'), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
        expect(take<Err>(await w.get(w.tokens.centralFm, '/api/v1/settings/lists/62/affected-stores'), 403).error.code).toBe('FORBIDDEN_COMMERCIAL');
      });
    },
    120_000,
  );

  it(
    's_cpo_policy_admin governance: GET, proposal approve 6720 / merge 6730 / reject 6740, 5830 assign-store, 5840 reset-quarantine, confirm-site-kind',
    async () => {
      await withWorld('governance', async (w) => {
        const { users, clusters } = w.seeded;
        const gov = '/api/v1/admin/cpo';
        const comps = await w.q<{ id: string; trade_code: number; component_name: string }>(
          `SELECT id::text AS id, trade_code, component_name FROM tvastar.cpo_component WHERE active ORDER BY id LIMIT 2`);
        const target = comps[0]!;
        await w.scope('9023'); // system worker: may seed proposals and store-less tickets under RLS
        const addProposal = async (trade: number, name: string): Promise<{ id: string; version: number }> =>
          (await w.q<{ id: string; version: number }>(
            `INSERT INTO tvastar.cpo_taxonomy_proposal (proposed_trade_code, proposed_name, rationale, proposed_by)
             VALUES ($1::smallint, $2, 'seeded by test', $3::bigint) RETURNING id::text AS id, version`, [trade, name, users.cpo.id]))[0]!;
        const approveMe = await addProposal(3750, 'Test Gate Valve Zeta');
        const mergeMe = await addProposal(target.trade_code, `${target.component_name}`);
        const rejectMe = await addProposal(3750, 'Test Rejectable Omega');
        // The DB itself refuses catch-all proposal names (defence in depth beside the route's CATCH_ALL_NAME guard).
        await w.outer.query('SAVEPOINT catch_all_probe');
        await expect(addProposal(3750, 'Other')).rejects.toThrow(/proposed_name_check/);
        await w.outer.query('ROLLBACK TO SAVEPOINT catch_all_probe');

        const store = await createStoreAtStage(w.outer, 'ch7', { cityCode: 'BLR', createdBy: users.pm.id, pmUserId: users.pm.id, storeName: 'C05 Governance Store' });
        await w.outer.query(`UPDATE tvastar.store SET cluster_id = $2::bigint, site_kind_has_conflict = true, site_kind_code = 4740, site_kind_confirmed_by = NULL WHERE id = $1::bigint`, [store.storeId, clusters.blrEast]);
        const ticket = async (state: number, extra = '') => (await w.q<{ id: string }>(
          `INSERT INTO tvastar.cpo_ticket (idempotency_key, triage_state_code, subject, classify_failure_count)
           VALUES ($1::uuid, $2::smallint, $3, ${extra === '' ? '0' : extra}) RETURNING id::text AS id`,
          [generateUuidV7(), state, `Seeded ${state}`]))[0]!.id;
        const underivable = await ticket(5830);
        const quarantined = await ticket(5840, '3');
        const wrongState = await ticket(5820);
        await w.scope('9002');

        // Access: policy-driven (DMW-459). City FM lacks s_cpo_policy_admin / cpo.governance.manage.
        expect(take<Err>(await w.get(w.tokens.cityFm, `${gov}/governance`), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.cityFm, `${gov}/proposals/${approveMe.id}/decide`, { to_status_code: 6720, reason: 'not allowed', expected_version: 1 }), 403).error.code).toBe('FORBIDDEN_ROLE');

        const board = take<Ok<{ proposals: Array<{ proposal_id: string; referencing_rule_count: number }>; underivable_tickets: Array<{ ticket_id: string }>; quarantined_tickets: Array<{ ticket_id: string }>; conflict_stores: Array<{ store_id: string }> }>>(
          await w.get(w.tokens.cpo, `${gov}/governance`), 200).data;
        expect(board.proposals.map((p) => p.proposal_id)).toEqual(expect.arrayContaining([approveMe.id, mergeMe.id, rejectMe.id]));
        expect(board.proposals.find((p) => p.proposal_id === mergeMe.id)?.referencing_rule_count).toBeGreaterThanOrEqual(1);
        expect(board.underivable_tickets.map((t) => t.ticket_id)).toContain(underivable);
        expect(board.quarantined_tickets.map((t) => t.ticket_id)).toContain(quarantined);
        expect(board.conflict_stores.map((s) => s.store_id)).toContain(store.storeId);

        // 6720 approve mints an active component; catch-all names and stale versions are refused.
        const decide = (token: string, id: string, body: Obj) => w.post(token, `${gov}/proposals/${id}/decide`, body);
        expect(take<Err>(await decide(w.tokens.cpo, approveMe.id, { to_status_code: 6720, reason: 'stale version', expected_version: 7 }), 409).error.code).toBe('VERSION_CONFLICT');
        expect(take<Err>(await decide(w.tokens.cpo, approveMe.id, { to_status_code: 6720, reason: 'abc', expected_version: 1 }), 422).error.code).toBe('VALIDATION_FAILED');
        const rationale = 'Valve family missing from the taxonomy secret-rationale-marker';
        const approved = take<Ok<{ status_code: number; minted_component_id: string | null; version: number }>>(
          await decide(w.tokens.cpo, approveMe.id, { to_status_code: 6720, reason: rationale, expected_version: 1, boq_package_code: 9153, build_po_type_code: 9101, default_zone_3d_code: 3620 }), 200).data;
        expect(approved).toMatchObject({ status_code: 6720, version: 2 });
        const mintedRow = await w.q<{ component_name: string; active: boolean; boq_package_code: number }>(
          `SELECT component_name, active, boq_package_code FROM tvastar.cpo_component WHERE id = $1::bigint`, [approved.minted_component_id]);
        expect(mintedRow[0]).toEqual({ component_name: 'Test Gate Valve Zeta', active: true, boq_package_code: 9153 });
        expect(take<Err>(await decide(w.tokens.cpo, approveMe.id, { to_status_code: 6740, reason: 'decide twice', expected_version: 2 }), 409).error.code).toBe('ILLEGAL_TRANSITION');
        // Audit 9947 carries allow-listed meta only; the free-text rationale never lands in audit_event.
        const audit = await w.q<{ delta: string; from_code: number; to_code: number }>(
          `SELECT delta_json::text AS delta, from_code, to_code FROM tvastar.audit_event WHERE event_type_code = 9947 AND subject_table = 'cpo_taxonomy_proposal' AND subject_id = $1`, [approveMe.id]);
        expect(audit).toHaveLength(1);
        expect(audit[0]).toMatchObject({ from_code: 6710, to_code: 6720 });
        expect(audit[0]?.delta).not.toContain('secret-rationale-marker');

        // 6730 merge needs an active target; re-anchors same-named duplicates.
        expect(take<Err>(await decide(w.tokens.cpo, mergeMe.id, { to_status_code: 6730, reason: 'merge without target', expected_version: 1 }), 422).error.code).toBe('VALIDATION_FAILED');
        expect(take<Err>(await decide(w.tokens.cpo, mergeMe.id, { to_status_code: 6730, reason: 'bad target', expected_version: 1, merged_into_component_id: '999999999' }), 404).error.code).toBe('NOT_FOUND');
        const merged = take<Ok<{ status_code: number; minted_component_id: string | null }>>(
          await decide(w.tokens.cpo, mergeMe.id, { to_status_code: 6730, reason: 'Duplicate of existing', expected_version: 1, merged_into_component_id: target.id }), 200).data;
        expect(merged).toMatchObject({ status_code: 6730, minted_component_id: null });
        expect((await w.q<{ merged_into_component_id: string }>(`SELECT merged_into_component_id::text AS merged_into_component_id FROM tvastar.cpo_taxonomy_proposal WHERE id = $1::bigint`, [mergeMe.id]))[0]?.merged_into_component_id).toBe(target.id);

        // 6740 reject.
        const rejected = take<Ok<{ status_code: number }>>(await decide(w.tokens.cpo, rejectMe.id, { to_status_code: 6740, reason: 'Out of scope', expected_version: 1 }), 200).data;
        expect(rejected.status_code).toBe(6740);
        expect(take<Err>(await decide(w.tokens.cpo, rejectMe.id, { to_status_code: 6720, reason: 'strict', expected_version: 2, extra_key: true }), 422).error.code).toBe('VALIDATION_FAILED');

        // 5830 -> 5820 assign-store; 5840 -> 5820 reset-quarantine (failure counter zeroed).
        const assign = (token: string, id: string, storeId: string) => w.post(token, `${gov}/tickets/${id}/assign-store`, { store_id: storeId, reason: 'Derived from the e-mail footer' });
        expect(take<Err>(await assign(w.tokens.cityFm, underivable, store.storeId), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await assign(w.tokens.cpo, wrongState, store.storeId), 404).error.code).toBe('NOT_FOUND');
        expect(take<Err>(await assign(w.tokens.cpo, underivable, '999999999'), 404).error.code).toBe('NOT_FOUND');
        const assigned = take<Ok<{ triage_state_code: number }>>(await assign(w.tokens.cpo, underivable, store.storeId), 200).data;
        expect(assigned.triage_state_code).toBe(5820);
        expect((await w.q<{ store_id: string; triage_state_code: number }>(`SELECT store_id::text AS store_id, triage_state_code FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [underivable]))[0])
          .toEqual({ store_id: store.storeId, triage_state_code: 5820 });
        expect(take<Err>(await assign(w.tokens.cpo, underivable, store.storeId), 404).error.code).toBe('NOT_FOUND');

        const reset = (token: string, id: string) => w.post(token, `${gov}/tickets/${id}/reset-quarantine`, {});
        expect(take<Err>(await reset(w.tokens.cityFm, quarantined), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await reset(w.tokens.cpo, wrongState), 404).error.code).toBe('NOT_FOUND');
        take<Ok>(await reset(w.tokens.cpo, quarantined), 200);
        expect((await w.q<{ triage_state_code: number; classify_failure_count: number }>(`SELECT triage_state_code, classify_failure_count FROM tvastar.cpo_ticket WHERE id = $1::bigint`, [quarantined]))[0])
          .toEqual({ triage_state_code: 5820, classify_failure_count: 0 });

        // confirm-site-kind: clears the conflict, stamps the confirmer, optimistic version enforced, Hub kind 4740 is a valid but explicit choice.
        const version = (await w.q<{ version: number }>(`SELECT version FROM tvastar.store WHERE id = $1::bigint`, [store.storeId]))[0]!.version;
        const confirm = (token: string, expected: number, kind = 4720) => w.post(token, `${gov}/stores/${store.storeId}/confirm-site-kind`, { site_kind_code: kind, conflict_rationale: 'Walked the site: it is a lab', expected_version: expected });
        expect(take<Err>(await confirm(w.tokens.cityFm, version), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await confirm(w.tokens.cpo, version + 9), 409).error.code).toBe('VERSION_CONFLICT');
        expect(take<Err>(await w.post(w.tokens.cpo, `${gov}/stores/${store.storeId}/confirm-site-kind`, { site_kind_code: 4799, conflict_rationale: 'invalid kind', expected_version: version }), 422).error.code).toBe('VALIDATION_FAILED');
        const done = take<Ok<{ site_kind_code: number; version: number }>>(await confirm(w.tokens.cpo, version), 200).data;
        expect(done).toMatchObject({ site_kind_code: 4720, version: version + 1 });
        expect((await w.q<{ site_kind_has_conflict: boolean; site_kind_confirmed_by: string }>(
          `SELECT site_kind_has_conflict, site_kind_confirmed_by::text AS site_kind_confirmed_by FROM tvastar.store WHERE id = $1::bigint`, [store.storeId]))[0])
          .toEqual({ site_kind_has_conflict: false, site_kind_confirmed_by: users.cpo.id });
        const after = take<Ok<{ conflict_stores: Array<{ store_id: string }>; underivable_tickets: unknown[]; quarantined_tickets: unknown[] }>>(
          await w.get(w.tokens.cpo, `${gov}/governance`), 200).data;
        expect(after.conflict_stores.map((s) => s.store_id)).not.toContain(store.storeId);
        expect(JSON.stringify(after.underivable_tickets)).not.toContain(underivable);
        expect(JSON.stringify(after.quarantined_tickets)).not.toContain(quarantined);
      });
    },
    120_000,
  );

  it(
    's_cpo_osticket_studio: introspect + HMAC-signed preview 3860 / apply 3870 / rollback 3880 through a mocked bridge, failed runs ledgered as 3890',
    async () => {
      await withWorld('studio', async (w) => {
        const studio = '/api/v1/admin/cpo/osticket';
        process.env['OSTICKET_URL'] = `${BRIDGE_BASE}/`;
        process.env['OSTICKET_API_KEY'] = 'api-key-for-tests-only';
        process.env['TVASTAR_BRIDGE_SECRET'] = BRIDGE_SECRET;

        interface BridgeCall { url: string; headers: Record<string, string>; body: string }
        const calls: BridgeCall[] = [];
        let reply: (body: Obj) => { status: number; json: Obj } = (body) => ({
          status: 200,
          json: {
            ok: true,
            before_snapshot: { topics: ['old'], mode: body['mode'] },
            after_snapshot: { topics: ['old', 'new'] },
            diff_summary: { added: ['new'] },
          },
        });
        vi.stubGlobal('fetch', vi.fn(async (input: unknown, init?: { headers?: Record<string, string>; body?: string }) => {
          const url = String(input);
          if (!url.startsWith(BRIDGE_BASE)) throw new Error(`unexpected outbound fetch to ${url}`);
          calls.push({ url, headers: init?.headers ?? {}, body: init?.body ?? '' });
          const out = reply(JSON.parse(init?.body ?? '{}') as Obj);
          return { ok: out.status >= 200 && out.status < 300, status: out.status, json: async () => out.json };
        }));
        const expectedSignature = (call: BridgeCall): string =>
          `sha256=${createHmac('sha256', BRIDGE_SECRET).update(`${call.headers['x-tvastar-timestamp']}.${call.body}`, 'utf8').digest('hex')}`;

        // Access + introspection.
        expect(take<Err>(await w.get(w.tokens.cityFm, `${studio}/introspect`), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.cityFm, `${studio}/sync-sla-and-topics`, { mode: 'preview', idempotency_key: generateUuidV7() }), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(calls).toHaveLength(0);
        const intro = take<Ok<{ runs: unknown[]; form_fields: unknown[] }>>(await w.get(w.tokens.toolAdmin, `${studio}/introspect`), 200).data;
        expect(intro.runs).toBeInstanceOf(Array);
        expect(intro.form_fields).toBeInstanceOf(Array);
        // Schema is strict: unknown keys and non-UUID idempotency keys are refused before any bridge call.
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/sync-sla-and-topics`, { mode: 'preview', idempotency_key: 'not-a-uuid' }), 422).error.code).toBe('VALIDATION_FAILED');
        expect(calls).toHaveLength(0);

        // Preview 3860: signed bridge call (timestamp.rawBody HMAC-SHA256), run ledgered, replay never re-calls the bridge.
        const previewKey = generateUuidV7();
        const preview = take<Ok<{ run_id: string; status_code: number; replayed: boolean; diff_summary_json: Obj }>>(
          await w.post(w.tokens.toolAdmin, `${studio}/sync-sla-and-topics`, { mode: 'preview', idempotency_key: previewKey, payload: { scope: 'sla' } }), 200).data;
        expect(preview).toMatchObject({ status_code: 3860, replayed: false, diff_summary_json: { added: ['new'] } });
        expect(calls).toHaveLength(1);
        const first = calls[0]!;
        expect(first.url).toBe(`${BRIDGE_BASE}/api/tvastar-control.php`);
        expect(first.headers['x-api-key']).toBe('api-key-for-tests-only');
        expect(first.headers['idempotency-key']).toBe(previewKey);
        expect(first.headers['x-tvastar-signature']).toMatch(/^sha256=[0-9a-f]{64}$/);
        expect(first.headers['x-tvastar-signature']).toBe(expectedSignature(first));
        expect(JSON.parse(first.body)).toEqual({ action: 'sync_sla_and_topics', mode: 'preview', idempotency_key: previewKey, payload: { scope: 'sla' } });
        // A tampered body never verifies against the header signature.
        expect(first.headers['x-tvastar-signature']).not.toBe(expectedSignature({ ...first, body: `${first.body} ` }));
        const replay = take<Ok<{ run_id: string; status_code: number; replayed: boolean }>>(
          await w.post(w.tokens.toolAdmin, `${studio}/sync-sla-and-topics`, { mode: 'preview', idempotency_key: previewKey }), 200).data;
        expect(replay).toMatchObject({ run_id: preview.run_id, status_code: 3860, replayed: true });
        expect(calls).toHaveLength(1);

        // A preview run can never be rolled back (only 3870 applied runs).
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/runs/${preview.run_id}/rollback`, { idempotency_key: generateUuidV7() }), 409).error.code).toBe('ILLEGAL_TRANSITION');
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/runs/999999999/rollback`, { idempotency_key: generateUuidV7() }), 404).error.code).toBe('NOT_FOUND');

        // Apply 3870 on a second action route, by the CPO (9016 also holds cpo.osticket.studio).
        const applied = take<Ok<{ run_id: string; status_code: number }>>(
          await w.post(w.tokens.cpo, `${studio}/sync-form-schema`, { mode: 'apply', idempotency_key: generateUuidV7(), payload: {} }), 200).data;
        expect(applied.status_code).toBe(3870);
        expect(calls).toHaveLength(2);
        expect(JSON.parse(calls[1]!.body)).toMatchObject({ action: 'sync_form_schema', mode: 'apply' });
        expect(calls[1]!.headers['x-tvastar-signature']).toBe(expectedSignature(calls[1]!));

        // Rollback 3880 restores the stored before-snapshot via the same action, linked to the applied run.
        const rollbackKey = generateUuidV7();
        const rolled = take<Ok<{ run_id: string; status_code: number; replayed: boolean }>>(
          await w.post(w.tokens.toolAdmin, `${studio}/runs/${applied.run_id}/rollback`, { idempotency_key: rollbackKey }), 200).data;
        expect(rolled).toMatchObject({ status_code: 3880, replayed: false });
        expect(calls).toHaveLength(3);
        const rb = JSON.parse(calls[2]!.body) as { action: string; mode: string; payload: { restore_snapshot: Obj } };
        expect(rb).toMatchObject({ action: 'sync_form_schema', mode: 'apply', payload: { restore_snapshot: { topics: ['old'] } } });
        expect(calls[2]!.headers['x-tvastar-signature']).toBe(expectedSignature(calls[2]!));
        const ledger = await w.q<{ status_code: number; rolled_back_from_run_id: string | null; action_name: string }>(
          `SELECT status_code, rolled_back_from_run_id::text AS rolled_back_from_run_id, action_name FROM tvastar.cpo_osticket_sync_run WHERE id = $1::bigint`, [rolled.run_id]);
        expect(ledger[0]).toEqual({ status_code: 3880, rolled_back_from_run_id: applied.run_id, action_name: 'sync_form_schema' });
        // Bridge payloads are never copied into the audit trail beyond allow-listed meta.
        const audits = await w.q<{ delta: string }>(`SELECT delta_json::text AS delta FROM tvastar.audit_event WHERE event_type_code = 9949 AND subject_table = 'cpo_osticket_sync_run'`);
        expect(audits.length).toBeGreaterThanOrEqual(3);
        for (const a of audits) expect(a.delta).not.toContain('restore_snapshot');

        // Bridge failure -> 503, ledger keeps a 3890 row; the same key then replays the stored failure without a bridge call.
        reply = () => ({ status: 500, json: { ok: false, error: 'bridge exploded' } });
        const failKey = generateUuidV7();
        const failed = take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/update-settings`, { mode: 'apply', idempotency_key: failKey, payload: {} }), 503);
        expect(failed.error.code).toBe('DEPENDENCY_UNAVAILABLE');
        const failedRow = await w.q<{ status_code: number; error_text: string }>(`SELECT status_code, error_text FROM tvastar.cpo_osticket_sync_run WHERE idempotency_key = $1::uuid`, [failKey]);
        expect(failedRow[0]).toEqual({ status_code: 3890, error_text: 'bridge exploded' });
        const callsBefore = calls.length;
        const replayFail = take<Ok<{ status_code: number; replayed: boolean }>>(await w.post(w.tokens.toolAdmin, `${studio}/update-settings`, { mode: 'apply', idempotency_key: failKey }), 200).data;
        expect(replayFail).toMatchObject({ status_code: 3890, replayed: true });
        expect(calls).toHaveLength(callsBefore);
        // 3890 runs cannot be rolled back either.
        const failedRunId = (await w.q<{ id: string }>(`SELECT id::text AS id FROM tvastar.cpo_osticket_sync_run WHERE idempotency_key = $1::uuid`, [failKey]))[0]!.id;
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/runs/${failedRunId}/rollback`, { idempotency_key: generateUuidV7() }), 409).error.code).toBe('ILLEGAL_TRANSITION');

        // Network error path and missing control-plane credentials both surface as DEPENDENCY_UNAVAILABLE.
        vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('connect ECONNREFUSED'); }));
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/sync-filters`, { mode: 'preview', idempotency_key: generateUuidV7() }), 503).error.code).toBe('DEPENDENCY_UNAVAILABLE');
        delete process.env['TVASTAR_BRIDGE_SECRET'];
        expect(take<Err>(await w.post(w.tokens.toolAdmin, `${studio}/sync-lists-and-stores`, { mode: 'preview', idempotency_key: generateUuidV7() }), 503).error.code).toBe('DEPENDENCY_UNAVAILABLE');

        const finalIntro = take<Ok<{ runs: Array<{ status_code: number; action_name: string }> }>>(await w.get(w.tokens.toolAdmin, `${studio}/introspect`), 200).data;
        expect(finalIntro.runs.map((r) => r.status_code)).toEqual(expect.arrayContaining([3860, 3870, 3880, 3890]));
      });
    },
    120_000,
  );
});
