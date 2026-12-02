// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool, type PoolClient } from 'pg';
import XLSX from 'xlsx';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { registerCh2Routes } from '../../src/modules/ch2/ch2-routes.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const STORE_NAME = 'Wave Design Store';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function makeMinimalPdf(): Buffer {
  const header = '%PDF-1.7\n';
  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n';
  const body = header + obj1 + obj2;
  const xrefOffset = Buffer.byteLength(body, 'latin1');
  const xref =
    'xref\n0 3\n0000000000 65535 f \n0000000009 00000 n \n0000000060 00000 n \n' +
    `trailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body + xref, 'latin1');
}

function makeXlsx(sheets: ReadonlyArray<{ name: string; rows: unknown[][] }>): Buffer {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheet.rows), sheet.name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

function indiaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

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

describe('Chapter 2 design slice (006)', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-ch2-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it('blocks design before M2, then runs SDR, store id, clubbed BOQ, GC PI, pack, and hidden deviation money', async () => {
    const outer = await rawPool.connect();
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer);
      const staged = await createStoreAtStage(outer, 'ch1', {
        cityCode: 'BLR',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: STORE_NAME,
      });
      const storeId = staged.storeId;

      await outer.query(
        `SELECT set_config('app.scope_all', 'on', true),
                set_config('app.commercial_allowed', 'on', true),
                set_config('app.user_id', $1, true),
                set_config('app.role_codes', '9002', true)`,
        [seeded.users.pm.id],
      );
      await outer.query(
        `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
         VALUES ($1::bigint, $2::bigint, 9018, $3::bigint)`,
        [seeded.users.designAgency.id, storeId, seeded.users.pm.id],
      );
      await outer.query(
        `INSERT INTO tvastar.vendor_company_scope (vendor_company_id, city_id, po_type_code, active)
         SELECT $1::bigint, $2::bigint, 9101, true
          WHERE NOT EXISTS (
            SELECT 1 FROM tvastar.vendor_company_scope
             WHERE vendor_company_id = $1::bigint AND city_id = $2::bigint AND po_type_code = 9101 AND active = true
          )`,
        [seeded.vendors.buildA, staged.cityId],
      );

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
      const { app } = await buildApiServer({
        env,
        pool: spPool,
        extraRegistrars: [(server, ctx) => registerCh2Routes(server, ctx.moduleDeps)],
      });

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
        const agencyToken = await login(seeded.users.designAgency.emailCi, 'device-ch2-agency');
        const pmToken = await login(seeded.users.pm.emailCi, 'device-ch2-pm');
        const coordToken = await login(seeded.users.retailCoord.emailCi, 'device-ch2-coord');

        const upload = async (
          token: string,
          bytes: Buffer,
          filename: string,
          mime: string,
          artifactKindCode: number,
        ): Promise<string> => {
          const sha256 = createHash('sha256').update(bytes).digest('hex');
          const idemKey = generateUuidV7();
          const initRes = await app.inject({
            method: 'POST',
            url: '/api/v1/files/uploads',
            headers: { authorization: `Bearer ${token}`, 'idempotency-key': idemKey },
            payload: {
              store_id: storeId,
              artifact_kind_code: artifactKindCode,
              declared_mime: mime,
              declared_size_bytes: bytes.length,
              declared_sha256: sha256,
              original_filename: filename,
              capture_source_code: 9302,
            },
          });
          const init = take<{ data: { upload_id: string; put_url: string; put_headers: Record<string, string>; file_id: string } }>(initRes, 201);
          const putRes = await app.inject({
            method: 'PUT',
            url: init.data.put_url,
            headers: init.data.put_headers,
            payload: bytes,
          });
          expect(putRes.statusCode).toBe(200);
          const completeRes = await app.inject({
            method: 'POST',
            url: `/api/v1/files/uploads/${init.data.upload_id}/complete`,
            headers: { authorization: `Bearer ${token}`, 'idempotency-key': idemKey },
            payload: {},
          });
          take(completeRes, 201);
          return init.data.file_id;
        };

        const post = async (token: string, url: string, payload: unknown) =>
          app.inject({
            method: 'POST',
            url,
            headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
            payload,
          });

        const blocked = await post(agencyToken, `/api/v1/stores/${storeId}/sdrs`, { file_id: generateUuidV7() });
        const blockedBody = take<{ error: { code: string } }>(blocked, 409);
        expect(blockedBody.error.code).toBe('GUARD_FAILED');

        const pdf = makeMinimalPdf();
        const leaseFileId = await upload(pmToken, pdf, 'lease.pdf', 'application/pdf', 9317);
        await outer.query(
          `INSERT INTO tvastar.agreement_record (
             store_id, version_no, status_code, signed_file_id, is_signed_confirmed,
             signed_on, committed_handover_date, recorded_by
           ) VALUES ($1::bigint, 1, 1202, $2::uuid, true, CURRENT_DATE, CURRENT_DATE + 30, $3::bigint)`,
          [storeId, leaseFileId, seeded.users.pm.id],
        );

        const sdrFileId = await upload(agencyToken, pdf, 'sdr.pdf', 'application/pdf', 9317);
        const sdrRes = await post(agencyToken, `/api/v1/stores/${storeId}/sdrs`, { file_id: sdrFileId });
        const sdr = take<{ data: { id: string; version: number; status_code: number } }>(sdrRes, 201);
        expect(sdr.data.status_code).toBe(2002);
        const ackRes = await post(pmToken, `/api/v1/stores/${storeId}/design-deliverables/${sdr.data.id}/transitions`, {
          to_code: 2006,
          expected_version: sdr.data.version,
        });
        const ack = take<{ data: { status_code: number } }>(ackRes, 200);
        expect(ack.data.status_code).toBe(2006);

        const minted = await freeStoreCode(outer, staged.cityId, storeId);
        const storeVer = await outer.query<{ version: number | string }>(
          `SELECT version FROM tvastar.store WHERE id = $1::bigint`,
          [storeId],
        );
        const confirmRes = await post(coordToken, `/api/v1/stores/${storeId}/store-code/confirm`, {
          expected_version: Number(storeVer.rows[0]?.version),
          confirmed_store_name: STORE_NAME,
          previewed_store_code: minted.code,
        });
        const confirmed = take<{ data: { store_code: string; already_assigned: boolean; seq_no: number } }>(confirmRes, 200);
        expect(confirmed.data.already_assigned).toBe(false);
        expect(confirmed.data.store_code).toBe(minted.code);
        expect(confirmed.data.store_code).toMatch(/^[A-Z]{2,4}\d{4}$/);
        const seqAfter = await outer.query<{ next_store_seq: number | string }>(
          `SELECT next_store_seq FROM tvastar.city WHERE id = $1::bigint`,
          [staged.cityId],
        );
        expect(Number(seqAfter.rows[0]?.next_store_seq)).toBe(minted.seq + 1);

        const wrongBoq = makeXlsx([
          {
            name: 'Civil',
            rows: [
              ['LOCATION - Oakridge ServiceHub'],
              ['Code', 'Work Title', 'Specification', 'Unit', 'Qty'],
              ['CIV-01', 'Wall', 'Plaster', 'sft', 10],
            ],
          },
        ]);
        const wrongFileId = await upload(agencyToken, wrongBoq, 'wrong-store.xlsx', XLSX_MIME, 9318);
        const crossRes = await post(agencyToken, '/api/v1/parsed-documents', {
          file_id: wrongFileId,
          document_kind_code: 9318,
          store_id: storeId,
          boq_stage: 'unpriced_ch2',
        });
        const cross = take<{ error: { code: string } }>(crossRes, 422);
        expect(cross.error.code).toBe('CROSS_STORE_WORKBOOK');

        const goodBoq = makeXlsx([
          {
            name: 'Civil',
            rows: [
              [`LOCATION - ${STORE_NAME}`],
              ['Code', 'Work Title', 'Specification', 'Unit', 'Qty', 'Brand Note'],
              ['CIV-01', 'Wall plaster', 'Cement plaster', 'sft', 12, 'Asian Paint'],
            ],
          },
        ]);
        const boqFileId = await upload(agencyToken, goodBoq, 'unpriced-boq.xlsx', XLSX_MIME, 9318);
        const parseRes = await post(agencyToken, '/api/v1/parsed-documents', {
          file_id: boqFileId,
          document_kind_code: 9318,
          store_id: storeId,
          boq_stage: 'unpriced_ch2',
        });
        const parsed = take<{ data: { id: string; status_code: number } }>(parseRes, 201);
        expect(parsed.data.status_code).toBe(8720);

        const renderFileId = await upload(agencyToken, pdf, 'render.pdf', 'application/pdf', 9324);
        const gfcFileId = await upload(agencyToken, pdf, 'gfc.pdf', 'application/pdf', 9325);
        const setRes = await post(agencyToken, `/api/v1/stores/${storeId}/design-sets`, {
          render_file_id: renderFileId,
          gfc_file_id: gfcFileId,
          boq_parsed_document_id: parsed.data.id,
        });
        const designSet = take<{ data: { boq_deliverable_id: string; version: number; status_code: number; boq_line_count: number } }>(setRes, 201);
        expect(designSet.data.status_code).toBe(2002);
        expect(designSet.data.boq_line_count).toBeGreaterThan(0);
        const extra = await outer.query<{ extra_fields_json: { 'Brand Note'?: string } }>(
          `SELECT extra_fields_json FROM tvastar.store_boq_line WHERE store_id = $1::bigint ORDER BY line_no ASC LIMIT 1`,
          [storeId],
        );
        expect(extra.rows[0]?.extra_fields_json['Brand Note']).toBe('Asian Paint');

        const acceptRes = await post(coordToken, `/api/v1/stores/${storeId}/design-deliverables/${designSet.data.boq_deliverable_id}/transitions`, {
          to_code: 2004,
          expected_version: designSet.data.version,
        });
        const accepted = take<{ data: { status_code: number; design_pack_id: string; design_pack_version: number } }>(acceptRes, 200);
        expect(accepted.data.status_code).toBe(2004);

        const piRes = await post(pmToken, `/api/v1/stores/${storeId}/advance-pis`, {
          vendor_company_id: seeded.vendors.buildA,
          po_type_code: 9101,
        });
        const pi = take<{ data: { id: string; version: number; status_code: number } }>(piRes, 201);
        expect(pi.data.status_code).toBe(2101);
        const piFileId = await upload(pmToken, pdf, 'gc-pi.pdf', 'application/pdf', 9320);
        const piConfirm = await post(pmToken, `/api/v1/stores/${storeId}/advance-pis/${pi.data.id}/transitions`, {
          to_code: 2102,
          expected_version: pi.data.version,
          payload: {
            file_id: piFileId,
            pi_number: 'PI-GC-6L',
            pi_date: indiaToday(),
            pi_amount_paise: 60_000_000,
            tax_paise: 0,
          },
        });
        const piUploaded = take<{ data: { status_code: number; version: number; pi_amount_paise: number } }>(piConfirm, 200);
        expect(piUploaded.data.status_code).toBe(2102);
        expect(piUploaded.data.pi_amount_paise).toBe(60_000_000);
        const passRes = await post(pmToken, `/api/v1/stores/${storeId}/advance-pis/${pi.data.id}/transitions`, {
          to_code: 2103,
          expected_version: piUploaded.data.version,
        });
        const passed = take<{ data: { status_code: number; handoff_status_code: number; handoff_kind_code: number; finance_tracker_handoff_id: string } }>(passRes, 200);
        expect(passed.data.status_code).toBe(2103);
        expect(passed.data.handoff_status_code).toBe(8810);
        expect(passed.data.handoff_kind_code).toBe(9797);

        await outer.query(
          `SELECT set_config('app.commercial_allowed', 'on', true), set_config('app.scope_all', 'on', true)`,
        );
        const handoff = await outer.query<{ status_code: number | string; handoff_kind_code: number | string }>(
          `SELECT status_code, handoff_kind_code FROM tvastar.finance_tracker_handoff WHERE id = $1::bigint`,
          [passed.data.finance_tracker_handoff_id],
        );
        expect(Number(handoff.rows[0]?.status_code)).toBe(8810);
        expect(Number(handoff.rows[0]?.handoff_kind_code)).toBe(9797);

        const retired = await post(pmToken, `/api/v1/stores/${storeId}/vendor-allocations`, {
          vendor_company_id: seeded.vendors.buildA,
          po_type_code: 9112,
        });
        const retiredBody = take<{ error: { code: string } }>(retired, 422);
        expect(retiredBody.error.code).toBe('RETIRED_CODE');
        const retiredRows = await outer.query<{ n: number | string }>(
          `SELECT count(*)::int AS n FROM tvastar.vendor_allocation WHERE store_id = $1::bigint AND po_type_code = 9112`,
          [storeId],
        );
        expect(Number(retiredRows.rows[0]?.n)).toBe(0);

        let packVersion = accepted.data.design_pack_version;
        for (const slot of [9515, 9516, 9517, 9518]) {
          const vmFileId = await upload(coordToken, pdf, `vm-${slot}.pdf`, 'application/pdf', 9343);
          const vmRes = await post(coordToken, `/api/v1/stores/${storeId}/design-packs/${accepted.data.design_pack_id}/vm-files`, {
            vm_slot_code: slot,
            file_id: vmFileId,
            expected_version: packVersion,
          });
          const vm = take<{ data: { version: number } }>(vmRes, 201);
          packVersion = vm.data.version;
        }
        const releaseRes = await post(coordToken, `/api/v1/stores/${storeId}/design-packs/${accepted.data.design_pack_id}/transitions`, {
          to_code: 2202,
          expected_version: packVersion,
        });
        const released = take<{ data: { status_code: number; version: number } }>(releaseRes, 200);
        expect(released.data.status_code).toBe(2202);
        const packAccept = await post(pmToken, `/api/v1/stores/${storeId}/design-packs/${accepted.data.design_pack_id}/transitions`, {
          to_code: 2204,
          expected_version: released.data.version,
          payload: { site_visit_date: indiaToday() },
        });
        const packDone = take<{ data: { status_code: number; design_ready_date: string } }>(packAccept, 200);
        expect(packDone.data.status_code).toBe(2204);
        const ready = await outer.query<{ design_ready_date: Date | string | null }>(
          `SELECT design_ready_date FROM tvastar.store WHERE id = $1::bigint`,
          [storeId],
        );
        expect(ready.rows[0]?.design_ready_date).not.toBeNull();

        const devRes = await post(pmToken, `/api/v1/stores/${storeId}/deviations`, {
          description: 'Move the reception counter half a metre.',
        });
        const deviation = take<{ data: { id: string; version: number; status_code: number } }>(devRes, 201);
        expect(deviation.data.status_code).toBe(2310);
        const assessRes = await post(pmToken, `/api/v1/stores/${storeId}/deviations/${deviation.data.id}/transitions`, {
          to_code: 2320,
          expected_version: deviation.data.version,
          payload: { cost_delta_paise: 250000, days_delta: 1 },
        });
        const assessed = take<{ data: { status_code: number; cost_hidden: boolean } }>(assessRes, 200);
        expect(assessed.data.status_code).toBe(2320);
        expect(assessed.data.cost_hidden).toBe(false);

        const line = await outer.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store_boq_line WHERE store_id = $1::bigint ORDER BY id ASC LIMIT 1`,
          [storeId],
        );
        const lineId = line.rows[0]?.id;
        if (!lineId) throw new Error('expected a store BOQ line before the commercial fixture');
        await outer.query(
          `SELECT set_config('app.commercial_allowed', 'on', true), set_config('app.scope_all', 'on', true)`,
        );
        await outer.query(
          `INSERT INTO tvastar.store_boq_line_commercial (store_boq_line_id, store_id, line_amount_paise)
           VALUES ($1::bigint, $2::bigint, 100)`,
          [lineId, storeId],
        );
        const visible = await outer.query<{ dev_n: number | string; boq_n: number | string }>(
          `SELECT
             (SELECT count(*) FROM tvastar.design_deviation_commercial WHERE store_id = $1::bigint) AS dev_n,
             (SELECT count(*) FROM tvastar.store_boq_line_commercial WHERE store_id = $1::bigint) AS boq_n`,
          [storeId],
        );
        expect(Number(visible.rows[0]?.dev_n)).toBeGreaterThan(0);
        expect(Number(visible.rows[0]?.boq_n)).toBeGreaterThan(0);

        const hiddenRes = await app.inject({
          method: 'GET',
          url: `/api/v1/stores/${storeId}/deviations`,
          headers: { authorization: `Bearer ${agencyToken}` },
        });
        const hidden = take<{ data: { cost_hidden: boolean; deviations: Array<{ cost_delta_paise: number | null; cost_hidden: boolean }> } }>(hiddenRes, 200);
        expect(hidden.data.cost_hidden).toBe(true);
        expect(hidden.data.deviations.length).toBeGreaterThan(0);
        expect(hidden.data.deviations.every((row) => row.cost_hidden && row.cost_delta_paise === null)).toBe(true);

        const agencyCounts = await outer.query<{ dev_n: number | string; boq_n: number | string }>(
          `SELECT
             (SELECT count(*) FROM tvastar.design_deviation_commercial WHERE store_id = $1::bigint) AS dev_n,
             (SELECT count(*) FROM tvastar.store_boq_line_commercial WHERE store_id = $1::bigint) AS boq_n`,
          [storeId],
        );
        expect(Number(agencyCounts.rows[0]?.dev_n)).toBe(0);
        expect(Number(agencyCounts.rows[0]?.boq_n)).toBe(0);
      } finally {
        await app.close();
      }
    } finally {
      await outer.query('ROLLBACK');
      outer.release();
    }
  }, 120_000);
});

async function freeStoreCode(client: PoolClient, cityId: string, storeId: string): Promise<{ seq: number; code: string }> {
  const city = await client.query<{ city_code: string; next_store_seq: number | string }>(
    `SELECT city_code, next_store_seq FROM tvastar.city WHERE id = $1::bigint`,
    [cityId],
  );
  const cityCode = String(city.rows[0]?.city_code ?? '').toUpperCase();
  let seq = Number(city.rows[0]?.next_store_seq);
  for (let step = 0; step < 40; step += 1) {
    const code = `${cityCode}${String(seq).padStart(4, '0')}`;
    const clash = await client.query(
      `SELECT id FROM tvastar.store
        WHERE store_code IS NOT NULL AND lower(btrim(store_code)) = lower($1::text) AND id <> $2::bigint
        LIMIT 1`,
      [code, storeId],
    );
    if (clash.rows.length === 0) {
      if (step > 0) {
        await client.query(`UPDATE tvastar.city SET next_store_seq = $2::int WHERE id = $1::bigint`, [cityId, seq]);
      }
      return { seq, code };
    }
    seq += 1;
  }
  throw new Error('no free store code in the city sequence');
}
