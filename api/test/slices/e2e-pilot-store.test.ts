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
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const NOW = new Date('2026-11-28T10:30:00.000Z'); // 2026-11-28 16:00 IST
const TODAY_IST = '2026-11-28';
const STORE_NAME = 'Pilot ServiceHub Oakridge';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface Injected {
  statusCode: number;
  body: string;
  json: () => unknown;
}

function take<T>(res: Injected, status: number): T {
  const parsed = res.json();
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed as T;
}

function sha(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}

function makeMinimalPdf(tag = 'pilot'): Buffer {
  const header = `%PDF-1.7\n%${tag}\n`;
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

async function setInternalScope(client: PoolClient, userId: string): Promise<void> {
  await client.query(
    `SELECT set_config('app.scope_all', 'on', true),
            set_config('app.commercial_allowed', 'on', true),
            set_config('app.settings_keeper', 'on', true),
            set_config('app.vendor_company_id', '', true),
            set_config('app.store_ids', '', true),
            set_config('app.user_id', $1, true),
            set_config('app.role_codes', '9002', true)`,
    [userId],
  );
}

async function freeStoreCode(client: PoolClient, cityId: string): Promise<{ seq: number; code: string }> {
  const city = await client.query<{ city_code: string; next_store_seq: number | string }>(
    `SELECT city_code, next_store_seq FROM tvastar.city WHERE id = $1::bigint`,
    [cityId],
  );
  const cityCode = String(city.rows[0]?.city_code ?? '').toUpperCase();
  let seq = Number(city.rows[0]?.next_store_seq);
  for (let step = 0; step < 50; step += 1) {
    const code = `${cityCode}${String(seq).padStart(4, '0')}`;
    const clash = await client.query(
      `SELECT id FROM tvastar.store WHERE store_code IS NOT NULL AND lower(btrim(store_code)) = lower($1::text) LIMIT 1`,
      [code],
    );
    if (clash.rows.length === 0) {
      if (step > 0) {
        await client.query(`UPDATE tvastar.city SET next_store_seq = $2::int WHERE id = $1::bigint`, [cityId, seq]);
      }
      return { seq, code };
    }
    seq += 1;
  }
  throw new Error('no free store code available');
}

describe('Release 1 End-to-End Pilot Store Lifecycle (Ch 1 -> Ch 2 -> Ch 3 -> Ch 4 -> Ch 5)', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-r1-e2e-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it(
    'walks ONE synthetic ServiceHub store end-to-end from Ch 1 shortlist through Ch 5 Live & Section K closure on PostgreSQL 18.7 NOBYPASSRLS',
    async () => {
      const outer = await rawPool.connect();
      try {
        await outer.query('BEGIN');
        const spPool = createSavepointPoolAdapter(outer);
        const seeded = await seedSyntheticUsers(outer, 'r1e2e');
        const u = seeded.users;

        await setInternalScope(outer, u.pm.id);

        // Grant PM city access in BLR so Ch 1 assign-pm resolves cleanly
        await outer.query(
          `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id, granted_by)
           VALUES ($1::bigint, 9002, $2::bigint, $3::bigint)`,
          [u.pm.id, seeded.cities.blr, u.toolAdmin.id],
        );

        // Ensure vendorA is scoped to BLR for 9101 Civil & has active rate contract for SYN-R1-CIV-01
        await outer.query(
          `INSERT INTO tvastar.vendor_company_scope (vendor_company_id, city_id, po_type_code, active)
           SELECT $1::bigint, $2::bigint, 9101, true
            WHERE NOT EXISTS (
              SELECT 1 FROM tvastar.vendor_company_scope
               WHERE vendor_company_id = $1::bigint AND city_id = $2::bigint AND po_type_code = 9101 AND active = true
            )`,
          [seeded.vendors.buildA, seeded.cities.blr],
        );
        const catRes = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.item_catalogue (item_code, default_po_type_code, unit, specification, active)
           VALUES ('SYN-R1-CIV-01', 9101, 'sqft', 'Synthetic ServiceHub Partition Wall', true)
           RETURNING id::text AS id`,
        );
        const itemId = catRes.rows[0]!.id;
        const rcVer = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.rate_contract_version (vendor_company_id, city_id, version_no, start_date, change_reason, created_by)
           VALUES ($1::bigint, $2::bigint, 1, DATE '2026-11-01', 'R1 pilot rate contract', $3::bigint)
           RETURNING id::text AS id`,
          [seeded.vendors.buildA, seeded.cities.blr, u.procurement.id],
        );
        await outer.query(
          `INSERT INTO tvastar.rate_contract_line (rate_contract_version_id, item_id, rate_paise, tax_bp)
           VALUES ($1::bigint, $2::bigint, 150000, 1800)`,
          [rcVer.rows[0]!.id, itemId],
        );

        // Seed versioned Settings checklists for Ch 1, Ch 4, and Ch 5 (takeover_admin, takeover_retail, section_k)
        const mvChecklist = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
           VALUES (9708, 'r1-e2e-checklists', 2000000099, 9013, TIMESTAMPTZ '2026-11-01T00:00:00Z', 'R1 E2E checklists')
           RETURNING id::text AS id`,
        );
        const mvId = mvChecklist.rows[0]!.id;
        const checklistIds: Record<string, string> = {};
        const itemIds: Record<string, string> = {};

        const seedTpl = async (
          key: string,
          owner: number,
          stageKey: string,
          cameraFirst: boolean,
          items: ReadonlyArray<{
            code: string;
            zone: string | null;
            critical?: boolean;
            blocker?: boolean;
            photo?: boolean;
            na?: boolean;
            extra?: Record<string, unknown>;
          }>,
        ) => {
          const tpl = await outer.query<{ id: string }>(
            `INSERT INTO tvastar.checklist_template (master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first)
             VALUES ($1::bigint, $2, 9501, $3::smallint, $4, $5)
             RETURNING id::text AS id`,
            [mvId, key, owner, stageKey, cameraFirst],
          );
          checklistIds[key] = tpl.rows[0]!.id;
          let sort = 1;
          for (const it of items) {
            const row = await outer.query<{ id: string }>(
              `INSERT INTO tvastar.checklist_template_item (
                 checklist_template_id, item_code, section, zone, prompt, is_critical, is_blocker_item,
                 requires_photo, na_allowed, extra_fields_json, sort_order
               ) VALUES ($1::bigint, $2, 'Pilot', $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
               RETURNING id::text AS id`,
              [
                tpl.rows[0]!.id,
                it.code,
                it.zone,
                `Pilot check ${it.code}`,
                it.critical === true,
                it.blocker === true,
                it.photo === true,
                it.na === true,
                JSON.stringify(it.extra ?? {}),
                sort++,
              ],
            );
            itemIds[it.code] = row.rows[0]!.id;
          }
        };

        await seedTpl('tdd_a', 9001, 'ch1', true, [{ code: 'TDDA1', zone: null, critical: true, photo: true }]);
        await seedTpl('tdd_a_docs', 9001, 'ch1', false, [{ code: 'TDDAD1', zone: null, na: true }]);
        await seedTpl('tdd_b', 9002, 'ch1', true, [{ code: 'TDDB1', zone: null, blocker: true, photo: true }]);
        await seedTpl('quality_5s', 9002, '4.B', true, [{ code: 'Q4S1', zone: null, photo: true }]);
        await seedTpl('takeover_admin', 9013, '5.1', true, [
          { code: 'ADM1', zone: 'Reception', extra: { pilot_note: 'provisional-group-DM-W448' } },
        ]);
        await seedTpl('takeover_retail', 9013, '5.2', true, [
          { code: 'RET1', zone: 'CollectionRoom' },
          { code: 'RET2', zone: 'CollectionRoom', critical: true },
        ]);
        await seedTpl('section_k', 9013, '5.7', false, [{ code: 'SECK1', zone: null, photo: true }]);

        // Seed ServiceHub 16-day construction schedule template with hold points on Days [1, 6, 12, 14, 16] (DM-W446, DM-W447)
        const occSchedMv = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.master_version (
             kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json
           ) VALUES (
             9707, 'r1-occ-16d', 2000000099, 9003, TIMESTAMPTZ '2026-11-01T00:00:00Z', 'ServiceHub 16d schedule',
             '{"is_occ_store":true,"project_type_code":9736,"max_duration_days":16,"quality_stage_days":[1,6,12,14,16]}'::jsonb
           ) RETURNING id::text AS id`,
        );
        const occSchedMvId = occSchedMv.rows[0]!.id;
        await outer.query(
          `INSERT INTO tvastar.schedule_template_item (
             master_version_id, activity_code, phase, title, responsible_role_code, po_type_code,
             start_day, end_day, is_hold_point, quality_stage_no, sort_order
           )
           SELECT $1::bigint,
                  'ACT-' || d::text,
                  'ServiceHub Build',
                  'Hold point day ' || d::text,
                  9019,
                  9101,
                  d::smallint,
                  d::smallint,
                  true,
                  idx::smallint,
                  idx
             FROM unnest(ARRAY[1, 6, 12, 14, 16]) WITH ORDINALITY AS t(d, idx)`,
          [occSchedMvId],
        );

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

        // Build full unified Release 1 API server (all Ch 1..5 routes mounted on server.ts!)
        const { app } = await buildApiServer({
          env,
          pool: spPool,
          now: () => NOW,
        });

        try {
          const login = async (emailCi: string, label: string): Promise<string> => {
            const res = await app.inject({
              method: 'POST',
              url: '/api/v1/dev/login-as',
              payload: { email_ci: emailCi, client_kind_code: 9498, device_id: `r1-e2e-${label}` },
            });
            return take<{ data: { access_token: string } }>(res, 200).data.access_token;
          };

          const tok = {
            hunting: await login(u.hunting.emailCi, 'hunting'),
            pm: await login(u.pm.emailCi, 'pm'),
            projHead: await login(u.projHead.emailCi, 'projHead'),
            cityHead: await login(u.cityHeadBlr.emailCi, 'cityHead'),
            retailHeadSouth: await login(u.retailHeadSouth.emailCi, 'retailHeadSouth'),
            retailCoord: await login(u.retailCoord.emailCi, 'retailCoord'),
            retailRep: await login(u.retailRep.emailCi, 'retailRep'),
            procurement: await login(u.procurement.emailCi, 'procurement'),
            finance: await login(u.finance.emailCi, 'finance'),
            compliance: await login(u.compliance.emailCi, 'compliance'),
            cityFm: await login(u.cityFmBlr.emailCi, 'cityFm'),
            centralFm: await login(u.centralFm.emailCi, 'centralFm'),
            cpo: await login(u.cpo.emailCi, 'cpo'),
            agency: await login(u.designAgency.emailCi, 'agency'),
            vendorA: await login(u.vendorA.emailCi, 'vendorA'),
            openingTeam: await login(u.openingTeam.emailCi, 'openingTeam'),
          };

          const send = (method: 'POST' | 'PATCH', token: string, url: string, payload: unknown) =>
            app.inject({
              method,
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload,
            });

          const get = (token: string, url: string) =>
            app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });

          const cameraProof = (tag: string) => ({
            file_id: generateUuidV7(),
            sha256: sha(`cam-${tag}`),
            mime: 'image/jpeg',
            size_bytes: 2048,
            capture_source_code: 9301 as const,
            captured_at_utc: NOW.toISOString(),
            gps_lat_e6: 12_971_600,
            gps_lng_e6: 77_594_600,
            gps_accuracy_m: 5,
          });

          const uploadThreeStep = async (
            token: string,
            storeId: string,
            bytes: Buffer,
            filename: string,
            mime: string,
            artifactKindCode: number,
          ): Promise<string> => {
            const digest = sha(bytes);
            const idem = generateUuidV7();
            const init = take<{
              data: { upload_id: string; put_url: string; put_headers: Record<string, string>; file_id: string };
            }>(
              await app.inject({
                method: 'POST',
                url: '/api/v1/files/uploads',
                headers: { authorization: `Bearer ${token}`, 'idempotency-key': idem },
                payload: {
                  store_id: storeId,
                  artifact_kind_code: artifactKindCode,
                  declared_mime: mime,
                  declared_size_bytes: bytes.length,
                  declared_sha256: digest,
                  original_filename: filename,
                  capture_source_code: 9302,
                },
              }),
              201,
            );
            const put = await app.inject({
              method: 'PUT',
              url: init.data.put_url,
              headers: init.data.put_headers,
              payload: bytes,
            });
            expect(put.statusCode).toBe(200);
            take(
              await app.inject({
                method: 'POST',
                url: `/api/v1/files/uploads/${init.data.upload_id}/complete`,
                headers: { authorization: `Bearer ${token}`, 'idempotency-key': idem },
                payload: {},
              }),
              201,
            );
            return init.data.file_id;
          };

          // ===================================================================
          // CHAPTER 1: Property Hunt -> M1 (1005) -> Melento M2 (1202) -> Site Handover (1402)
          // ===================================================================
          const created = take<{
            data: { store_id: string; property_ref: string; status_code: number; version: number };
          }>(
            await send('POST', tok.hunting, '/api/v1/stores', {
              city_id: seeded.cities.blr,
              cluster_id: seeded.clusters.blrEast,
              name: STORE_NAME,
              address: '100 Main Avenue, Oakridge',
              monthly_rent_paise: 18_500_000,
              carpet_area_sqft: 420,
              rent_free_days: 15,
              submitted_at_utc: NOW.toISOString(),
              camera_proofs: [cameraProof('tdd-a')],
            }),
            201,
          );
          const storeId = created.data.store_id;
          expect(created.data.property_ref).toMatch(/^BLR-P-\d{4}$/);
          expect(created.data.status_code).toBe(1002);

          const assigned = take<{ data: { version: number; pm_user_id: string } }>(
            await send('POST', tok.projHead, `/api/v1/stores/${storeId}/ch1/assign-pm`, {
              pm_user_id: u.pm.id,
              expected_version: created.data.version,
            }),
            200,
          );
          expect(assigned.data.pm_user_id).toBe(u.pm.id);

          // Assign external agency & build vendor + retail/opening users onto this store
          await setInternalScope(outer, u.pm.id);
          for (const [usr, role] of [
            [u.designAgency, 9018],
            [u.vendorA, 9019],
            [u.retailRep, 9007],
            [u.openingTeam, 9025],
            [u.storeMgr, 9014],
          ] as const) {
            await outer.query(
              `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
               VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint)`,
              [usr.id, storeId, role, u.pm.id],
            );
          }

          const tddB = take<{
            data: {
              status_code: number;
              has_risk: boolean;
              turns: Array<{ id: string; approver_role_code: number }>;
            };
          }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/ch1/tdd-b/submit`, {
              expected_version: assigned.data.version,
              submitted_at_utc: NOW.toISOString(),
              power_load_kw: 6,
              ceiling_height_ft: 10.5,
              carpet_area_sqft: 420,
              frontage_ft: 14,
              camera_proofs: [cameraProof('tdd-b')],
            }),
            200,
          );
          expect(tddB.data.status_code).toBe(1004);
          expect(tddB.data.has_risk).toBe(false);

          const ch1TurnId = (role: number) => tddB.data.turns.find((t) => t.approver_role_code === role)!.id;
          take(
            await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/approval-turns/${ch1TurnId(9004)}/transitions`, {
              to_code: 1102,
              expected_version: 1,
            }),
            200,
          );
          take(
            await send('POST', tok.retailHeadSouth, `/api/v1/stores/${storeId}/approval-turns/${ch1TurnId(9005)}/transitions`, {
              to_code: 1102,
              expected_version: 1,
            }),
            200,
          );
          const m1 = take<{ data: { store_status_code: number; store_version: number; m1_emitted: boolean } }>(
            await send('POST', tok.projHead, `/api/v1/stores/${storeId}/approval-turns/${ch1TurnId(9003)}/transitions`, {
              to_code: 1102,
              expected_version: 1,
            }),
            200,
          );
          expect(m1.data.store_status_code).toBe(1005);
          expect(m1.data.m1_emitted).toBe(true);

          // Pre-M2 gate: Chapter 2 SDR blocked before signed lease (M2)
          const preM2Sdr = await send('POST', tok.agency, `/api/v1/stores/${storeId}/sdrs`, {
            file_id: generateUuidV7(),
          });
          expect(take<{ error: { code: string } }>(preM2Sdr, 409).error.code).toBe('GUARD_FAILED');

          // Melento agreement (1202 -> M2) + camera-first Site Handover (1402 -> T locked)
          const agreement = take<{ data: { status_code: number } }>(
            await send('POST', tok.hunting, `/api/v1/stores/${storeId}/agreements`, {
              expected_version: m1.data.store_version,
              signed_on: TODAY_IST,
              committed_handover_date: TODAY_IST,
              rent_free_start_date: TODAY_IST,
              rent_free_days: 15,
              rent_start_date: '2026-12-13',
              melento_ref: 'MELENTO-R1-001',
              signed_file: {
                file_id: generateUuidV7(),
                sha256: sha('signed-lease-pdf'),
                mime: 'application/pdf',
                size_bytes: 8192,
                capture_source_code: 9302,
              },
            }),
            200,
          );
          expect(agreement.data.status_code).toBe(1202);

          const handoverClaim = take<{ data: { claim_id: string; status_code: number } }>(
            await send('POST', tok.hunting, `/api/v1/stores/${storeId}/handover-claims`, {
              claimed_date: TODAY_IST,
            }),
            201,
          );
          expect(handoverClaim.data.status_code).toBe(1401);
          const siteHandover = take<{ data: { status_code: number; effective_handover_date: string } }>(
            await send(
              'POST',
              tok.pm,
              `/api/v1/stores/${storeId}/handover-claims/${handoverClaim.data.claim_id}/transitions`,
              {
                to_code: 1402,
                expected_version: 1,
                camera_proofs: [cameraProof('site-handover-t')],
              },
            ),
            200,
          );
          expect(siteHandover.data.status_code).toBe(1402);
          expect(siteHandover.data.effective_handover_date.slice(0, 10)).toBe(TODAY_IST);

          // ===================================================================
          // CHAPTER 2: SDR (2006) -> Store ID (<CITY><4d> DM-W341) -> Clubbed 3D+GFC+BOQ (2004)
          //            -> GC ₹6L Advance PI (2103) -> Design Pack (2202 -> 2204)
          // ===================================================================
          const sdrPdfId = await uploadThreeStep(tok.agency, storeId, makeMinimalPdf('sdr'), 'sdr.pdf', 'application/pdf', 9317);
          const sdr = take<{ data: { id: string; version: number; status_code: number } }>(
            await send('POST', tok.agency, `/api/v1/stores/${storeId}/sdrs`, { file_id: sdrPdfId }),
            201,
          );
          expect(sdr.data.status_code).toBe(2002);
          take(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/design-deliverables/${sdr.data.id}/transitions`, {
              to_code: 2006,
              expected_version: sdr.data.version,
            }),
            200,
          );

          await setInternalScope(outer, u.pm.id);
          const minted = await freeStoreCode(outer, seeded.cities.blr);
          const storeVerBeforeCode = Number(
            (await outer.query<{ version: number }>(`SELECT version FROM tvastar.store WHERE id = $1::bigint`, [storeId])).rows[0]!.version,
          );
          const codeConfirmed = take<{ data: { store_code: string } }>(
            await send('POST', tok.retailCoord, `/api/v1/stores/${storeId}/store-code/confirm`, {
              expected_version: storeVerBeforeCode,
              confirmed_store_name: STORE_NAME,
              previewed_store_code: minted.code,
            }),
            200,
          );
          expect(codeConfirmed.data.store_code).toMatch(/^BLR\d{4}$/);

          const boqXlsx = makeXlsx([
            {
              name: 'Civil',
              rows: [
                [`LOCATION - ${STORE_NAME}`],
                ['Code', 'Work Title', 'Specification', 'Unit', 'Qty', 'Brand Remark'],
                ['SYN-R1-CIV-01', 'Synthetic ServiceHub Partition Wall', 'Gypsum 100mm', 'sqft', 200, 'Saint-Gobain'],
              ],
            },
          ]);
          const boqFileId = await uploadThreeStep(tok.agency, storeId, boqXlsx, 'pilot-boq.xlsx', XLSX_MIME, 9318);
          const boqParsed = take<{ data: { id: string; status_code: number } }>(
            await send('POST', tok.agency, '/api/v1/parsed-documents', {
              file_id: boqFileId,
              document_kind_code: 9318,
              store_id: storeId,
              boq_stage: 'unpriced_ch2',
            }),
            201,
          );
          expect(boqParsed.data.status_code).toBe(8720);

          const renderPdfId = await uploadThreeStep(tok.agency, storeId, makeMinimalPdf('3d-render'), 'render.pdf', 'application/pdf', 9324);
          const gfcPdfId = await uploadThreeStep(tok.agency, storeId, makeMinimalPdf('gfc'), 'gfc.pdf', 'application/pdf', 9325);
          const designSet = take<{ data: { boq_deliverable_id: string; version: number; status_code: number } }>(
            await send('POST', tok.agency, `/api/v1/stores/${storeId}/design-sets`, {
              render_file_id: renderPdfId,
              gfc_file_id: gfcPdfId,
              boq_parsed_document_id: boqParsed.data.id,
            }),
            201,
          );
          expect(designSet.data.status_code).toBe(2002);

          const designAccepted = take<{ data: { status_code: number; design_pack_id: string; design_pack_version: number } }>(
            await send(
              'POST',
              tok.retailCoord,
              `/api/v1/stores/${storeId}/design-deliverables/${designSet.data.boq_deliverable_id}/transitions`,
              { to_code: 2004, expected_version: designSet.data.version },
            ),
            200,
          );
          expect(designAccepted.data.status_code).toBe(2004);

          await setInternalScope(outer, u.pm.id);
          const boqLineCheck = await outer.query<{ id: string; extra_fields_json: { 'Brand Remark'?: string } }>(
            `SELECT id::text AS id, extra_fields_json FROM tvastar.store_boq_line WHERE store_id = $1::bigint ORDER BY line_no ASC LIMIT 1`,
            [storeId],
          );
          expect(boqLineCheck.rows[0]?.extra_fields_json['Brand Remark']).toBe('Saint-Gobain');

          // Allocate buildA for 9101 Civil on this store & pass ₹6L GC advance PI (2101 -> 2102 -> 2103)
          const gcPi = take<{ data: { id: string; version: number; status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/advance-pis`, {
              vendor_company_id: seeded.vendors.buildA,
              po_type_code: 9101,
            }),
            201,
          );
          const gcPiPdfId = await uploadThreeStep(tok.pm, storeId, makeMinimalPdf('gc-pi'), 'gc-pi.pdf', 'application/pdf', 9320);
          const gcPiUploaded = take<{ data: { version: number; status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/advance-pis/${gcPi.data.id}/transitions`, {
              to_code: 2102,
              expected_version: gcPi.data.version,
              payload: {
                file_id: gcPiPdfId,
                pi_number: 'PI-R1-GC-6L',
                pi_date: TODAY_IST,
                pi_amount_paise: 60_000_000,
                tax_paise: 0,
              },
            }),
            200,
          );
          const gcPiPassed = take<{ data: { status_code: number; handoff_status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/advance-pis/${gcPi.data.id}/transitions`, {
              to_code: 2103,
              expected_version: gcPiUploaded.data.version,
            }),
            200,
          );
          expect(gcPiPassed.data.status_code).toBe(2103);
          expect(gcPiPassed.data.handoff_status_code).toBe(8810);

          // Confirm vendor_allocation active (2920) for Ch 3 rate matching & Ch 4 dual signatures
          await setInternalScope(outer, u.pm.id);
          await outer.query(
            `INSERT INTO tvastar.vendor_allocation (store_id, vendor_company_id, po_type_code, proposal_status_code, selected_by, active)
             VALUES ($1::bigint, $2::bigint, 9101, 2920, $3::bigint, true)
             ON CONFLICT (store_id, po_type_code) WHERE active
             DO UPDATE SET vendor_company_id = EXCLUDED.vendor_company_id, proposal_status_code = 2920, version = tvastar.vendor_allocation.version + 1`,
            [storeId, seeded.vendors.buildA, u.pm.id],
          );

          // Design Pack VM slots -> 2202 -> 2204
          let packVer = designAccepted.data.design_pack_version;
          for (const slot of [9515, 9516, 9517, 9518]) {
            const vmFileId = await uploadThreeStep(tok.retailCoord, storeId, makeMinimalPdf(`vm-${slot}`), `vm-${slot}.pdf`, 'application/pdf', 9343);
            const vm = take<{ data: { version: number } }>(
              await send('POST', tok.retailCoord, `/api/v1/stores/${storeId}/design-packs/${designAccepted.data.design_pack_id}/vm-files`, {
                vm_slot_code: slot,
                file_id: vmFileId,
                expected_version: packVer,
              }),
              201,
            );
            packVer = vm.data.version;
          }
          const packReleased = take<{ data: { version: number; status_code: number } }>(
            await send('POST', tok.retailCoord, `/api/v1/stores/${storeId}/design-packs/${designAccepted.data.design_pack_id}/transitions`, {
              to_code: 2202,
              expected_version: packVer,
            }),
            200,
          );
          expect(packReleased.data.status_code).toBe(2202);
          const packAccepted = take<{ data: { status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/design-packs/${designAccepted.data.design_pack_id}/transitions`, {
              to_code: 2204,
              expected_version: packReleased.data.version,
              payload: { site_visit_date: TODAY_IST },
            }),
            200,
          );
          expect(packAccepted.data.status_code).toBe(2204);

          // ===================================================================
          // CHAPTER 3: BOQ Price -> CPO Capex 3003 (Zero Auto-POs DM-W428) -> PO Coverage 3102 (DM-W430) -> 3103 Paid
          // ===================================================================
          const priced = take<{
            data: { estimate_id: string | null; grand_total_paise: number | null; approver_role_code: number | null; auto_pos_created: number };
          }>(await send('POST', tok.pm, `/api/v1/stores/${storeId}/boq/price`, { boq_version_no: 1 }), 200);
          expect(priced.data.auto_pos_created).toBe(0);
          expect(priced.data.grand_total_paise).toBe(30_000_000); // 200 sqft * ₹1,500 = ₹3,00,000 (< ₹12L CPO tier)
          expect(priced.data.approver_role_code).toBe(9016);
          const estId = priced.data.estimate_id!;

          const estSubmitted = take<{ data: { version: number; status_code: number; auto_pos_created: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/estimates/${estId}/transitions`, {
              to_code: 3002,
              expected_version: 1,
            }),
            200,
          );
          expect(estSubmitted.data.status_code).toBe(3002);
          const estApproved = take<{ data: { status_code: number; auto_pos_created: number; uploaded_po_count: number } }>(
            await send('POST', tok.cpo, `/api/v1/stores/${storeId}/estimates/${estId}/transitions`, {
              to_code: 3003,
              expected_version: estSubmitted.data.version,
            }),
            200,
          );
          expect(estApproved.data.status_code).toBe(3003);
          expect(estApproved.data.auto_pos_created).toBe(0);
          expect(estApproved.data.uploaded_po_count).toBe(0);

          const poReq = take<{ data: { uploaded_po_id: string; status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/ch3/pass-requirements`, {
              po_type_code: 9101,
              vendor_company_id: seeded.vendors.buildA,
            }),
            200,
          );
          expect(poReq.data.status_code).toBe(3101);

          const poCsv =
            'description,quantity,rate,unit,item code,gst,po number\n' +
            'Synthetic ServiceHub Partition Wall,200,1500,sqft,SYN-R1-CIV-01,18,PO-R1-0001\n';
          const poConfirmed = take<{ data: { status_code: number; covered_line_count: number }; receipt: { version: number } }>(
            await send('POST', tok.procurement, `/api/v1/stores/${storeId}/ch3/po-excel`, {
              uploaded_po_id: poReq.data.uploaded_po_id,
              csv_text: poCsv,
              filename: 'po-r1.csv',
              vendor_company_id: seeded.vendors.buildA,
              po_number: 'PO-R1-0001',
            }),
            200,
          );
          expect(poConfirmed.data.status_code).toBe(3102);
          expect(poConfirmed.data.covered_line_count).toBe(1);

          // Non-commercial City Head sees item-wise PO uploaded status with zero rupees (DM-W307, DM-W430); Vendor sees empty store-wide lines (DM-W177)
          const cityPosView = take<{
            data: { commercial_hidden: boolean; lines: Array<{ po_uploaded: boolean }>; uploaded_pos: Array<{ base_amount_paise: number | null }> };
          }>(await get(tok.cityHead, `/api/v1/stores/${storeId}/ch3/pos`), 200);
          expect(cityPosView.data.commercial_hidden).toBe(true);
          expect(cityPosView.data.lines[0]?.po_uploaded).toBe(true);
          expect(cityPosView.data.uploaded_pos[0]?.base_amount_paise).toBeNull();

          const vendorPosView = take<{ data: { lines: unknown[]; uploaded_pos: Array<{ id: string }> } }>(
            await get(tok.vendorA, `/api/v1/stores/${storeId}/ch3/pos`),
            200,
          );
          expect(vendorPosView.data.lines).toEqual([]);
          expect(vendorPosView.data.uploaded_pos.map((p) => p.id)).toEqual([poReq.data.uploaded_po_id]);

          // Credit Ch 2 ₹6L GC advance onto the confirmed PO -> 3103 Paid
          const poPaid = take<{ data: { status_code: number } }>(
            await send('POST', tok.finance, `/api/v1/stores/${storeId}/uploaded-pos/${poReq.data.uploaded_po_id}/transitions`, {
              to_code: 3103,
              expected_version: poConfirmed.receipt.version,
              mode: 'ch2_gc_credit',
              paid_on: TODAY_IST,
            }),
            200,
          );
          expect(poPaid.data.status_code).toBe(3103);

          // ===================================================================
          // CHAPTER 4: 16-Day ServiceHub Schedule (DM-W446) + Hold Points Days [1,6,12,14,16] (DM-W447) -> Authorise Completion
          // ===================================================================
          await setInternalScope(outer, u.pm.id);
          const storeVerBeforeCh4 = Number(
            (await outer.query<{ version: number }>(`SELECT version FROM tvastar.store WHERE id = $1::bigint`, [storeId])).rows[0]!.version,
          );
          const schedStarted = take<{ data: { stage_days: number[]; status_code: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/ch4/schedule/start`, {
              day1_date: TODAY_IST,
              expected_version: storeVerBeforeCh4,
              schedule_master_version_id: occSchedMvId,
            }),
            201,
          );
          expect(schedStarted.data.stage_days).toEqual([1, 6, 12, 14, 16]);

          const insertCameraBlob = async (label: string, kind: number, mime = 'image/jpeg', size = 4096): Promise<string> => {
            await setInternalScope(outer, u.pm.id);
            const r = await outer.query<{ id: string }>(
              `INSERT INTO tvastar.file_blob (
                 id, sha256, mime, size_bytes, original_filename, artifact_kind_code,
                 capture_source_code, captured_at, gps_lat_e6, gps_lng_e6, store_id, is_commercial, uploaded_by
               ) VALUES (
                 $1::uuid, $2, $3, $4::bigint, $5, $6::smallint,
                 9301, $7::timestamptz, 12971600, 77594600, $8::bigint, false, $9::bigint
               ) RETURNING id::text AS id`,
              [generateUuidV7(), sha(`r1-${label}`), mime, size, `${label}`, kind, NOW.toISOString(), storeId, u.pm.id],
            );
            return r.rows[0]!.id;
          };

          const holdPhotoId = await insertCameraBlob('ch4-hold-photo.jpg', 9348);
          for (const stageNo of [1, 2, 3, 4]) {
            await setInternalScope(outer, u.pm.id);
            const stVer = Number(
              (
                await outer.query<{ version: number }>(
                  `SELECT version FROM tvastar.quality_stage WHERE store_id = $1::bigint AND stage_no = $2::smallint`,
                  [storeId, stageNo],
                )
              ).rows[0]!.version,
            );
            const checked = take<{ data: { version: number } }>(
              await send('POST', tok.pm, `/api/v1/stores/${storeId}/quality-stages/${stageNo}/checks`, {
                expected_version: stVer,
                photo_file_id: holdPhotoId,
                checks: [{ template_item_id: itemIds['Q4S1']!, result_code: 4101 }],
              }),
              201,
            );
            const pmSigned = take<{ data: { version: number } }>(
              await send('POST', tok.pm, `/api/v1/stores/${storeId}/quality-stages/${stageNo}/sign`, {
                expected_version: checked.data.version,
              }),
              200,
            );
            const vendorSigned = take<{ data: { status_code: number } }>(
              await send('POST', tok.vendorA, `/api/v1/stores/${storeId}/quality-stages/${stageNo}/sign`, {
                expected_version: pmSigned.data.version,
              }),
              200,
            );
            expect(vendorSigned.data.status_code).toBe(4203);
          }

          await setInternalScope(outer, u.pm.id);
          const st5Ver = Number(
            (
              await outer.query<{ version: number }>(
                `SELECT version FROM tvastar.quality_stage WHERE store_id = $1::bigint AND stage_no = 5`,
                [storeId],
              )
            ).rows[0]!.version,
          );
          const checked5 = take<{ data: { version: number } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/quality-stages/5/checks`, {
              expected_version: st5Ver,
              photo_file_id: holdPhotoId,
              checks: [{ template_item_id: itemIds['Q4S1']!, result_code: 4101 }],
            }),
            201,
          );
          const vendorSigned5 = take<{ data: { version: number } }>(
            await send('POST', tok.vendorA, `/api/v1/stores/${storeId}/quality-stages/5/sign`, {
              expected_version: checked5.data.version,
            }),
            200,
          );
          const ch4Done = take<{ data: { construction_completed: boolean; opened_step_keys: string[] } }>(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/quality-stages/5/authorise-completion`, {
              expected_version: vendorSigned5.data.version,
            }),
            200,
          );
          expect(ch4Done.data.construction_completed).toBe(true);
          expect(ch4Done.data.opened_step_keys).toEqual(['5.1', '5.2', '5.3', '5.7']);

          // ===================================================================
          // CHAPTER 5: DM-W449 Early Fit/Unfit Gate -> 5.2 Retail & 5.1 Admin Takeovers -> 5.3 Walkthrough
          //            -> 5.5 Virtual Sign-Off (DM-W136 Video Watch) -> 5.A Snag Duty Split -> 5.7 Licence -> 5104 Live + ch5_closed
          // ===================================================================
          await setInternalScope(outer, u.pm.id);
          const readStoreVersion = async (): Promise<number> => {
            await setInternalScope(outer, u.pm.id);
            return Number(
              (await outer.query<{ version: number }>(`SELECT version FROM tvastar.store WHERE id = $1::bigint`, [storeId])).rows[0]!.version,
            );
          };

          // DM-W449: Both early Fit AND early Unfit are rejected 409 GUARD_FAILED before 5.1 + 5.2 + 5.3 + 5.5 complete
          const earlyUnfit = await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/ch5/go-live/decide`, {
            decision: 'unfit',
            reason: 'Premature unfit attempt before takeovers and walkthrough',
            expected_store_version: await readStoreVersion(),
          });
          expect(take<{ error: { code: string } }>(earlyUnfit, 409).error.code).toBe('GUARD_FAILED');

          const earlyFit = await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/ch5/go-live/decide`, {
            decision: 'fit',
            go_live_date: TODAY_IST,
            expected_store_version: await readStoreVersion(),
          });
          expect(take<{ error: { code: string } }>(earlyFit, 409).error.code).toBe('GUARD_FAILED');

          // 5.2 Retail Takeover (camera-first 9301, logs 1 critical Retail snag 9522, stamps retail_handover_date + Admin wait DM-W345/DM-W58)
          const retZonePhoto = await insertCameraBlob('ret-zone.jpg', 9352);
          take(
            await send('POST', tok.retailRep, `/api/v1/stores/${storeId}/ch5/takeover-retail/zones/CollectionRoom/photo`, {
              client_id: generateUuidV7(),
              file_id: retZonePhoto,
              captured_at_utc: NOW.toISOString(),
            }),
            200,
          );
          take(
            await send('PATCH', tok.retailRep, `/api/v1/stores/${storeId}/ch5/takeover-retail/items/${itemIds['RET1']!}`, {
              answer_id: generateUuidV7(),
              result_code: 4101,
              answered_at_utc: NOW.toISOString(),
            }),
            200,
          );
          const retSnagPhoto = await insertCameraBlob('ret-snag.jpg', 9353);
          take(
            await send('PATCH', tok.retailRep, `/api/v1/stores/${storeId}/ch5/takeover-retail/items/${itemIds['RET2']!}`, {
              answer_id: generateUuidV7(),
              result_code: 4102,
              snag_category_code: 9532,
              snag_is_critical: true,
              remark: 'Exposed wire near phlebotomy chair',
              photo_file_id: retSnagPhoto,
              answered_at_utc: NOW.toISOString(),
            }),
            200,
          );
          const retScreen = take<{ data: { run_version: number } }>(
            await get(tok.retailRep, `/api/v1/stores/${storeId}/ch5/takeover-retail`),
            200,
          );
          const retSubmitted = take<{
            data: { store_retail_handover_date: string; created_snag_ids: string[] };
          }>(
            await send('POST', tok.retailRep, `/api/v1/stores/${storeId}/ch5/takeover-retail/submit`, {
              mode: 'submit',
              expected_version: retScreen.data.run_version,
              submitted_at_utc: NOW.toISOString(),
            }),
            200,
          );
          expect(retSubmitted.data.store_retail_handover_date).toBe(TODAY_IST);
          expect(retSubmitted.data.created_snag_ids).toHaveLength(1);
          const retailCriticalSnagId = retSubmitted.data.created_snag_ids[0]!;

          // 5.1 Admin Takeover (camera-first 9301, preserves extra_fields_json DM-W458, ends Admin wait DM-W58)
          const admPreview = take<{
            data: { items: Array<{ item_code: string; extra_fields_json: Record<string, unknown> }> };
          }>(await get(tok.cityFm, `/api/v1/stores/${storeId}/ch5/takeover-admin`), 200);
          expect(admPreview.data.items[0]?.extra_fields_json).toEqual({ pilot_note: 'provisional-group-DM-W448' });

          const admZonePhoto = await insertCameraBlob('adm-zone.jpg', 9351);
          take(
            await send('POST', tok.cityFm, `/api/v1/stores/${storeId}/ch5/takeover-admin/zones/Reception/photo`, {
              client_id: generateUuidV7(),
              file_id: admZonePhoto,
              captured_at_utc: NOW.toISOString(),
            }),
            200,
          );
          take(
            await send('PATCH', tok.cityFm, `/api/v1/stores/${storeId}/ch5/takeover-admin/items/${itemIds['ADM1']!}`, {
              answer_id: generateUuidV7(),
              result_code: 4101,
              answered_at_utc: NOW.toISOString(),
            }),
            200,
          );
          const admScreen = take<{ data: { run_version: number } }>(
            await get(tok.cityFm, `/api/v1/stores/${storeId}/ch5/takeover-admin`),
            200,
          );
          const admSubmitted = take<{ data: { finalized: boolean; walkthrough_clock_started: boolean } }>(
            await send('POST', tok.cityFm, `/api/v1/stores/${storeId}/ch5/takeover-admin/submit`, {
              mode: 'submit',
              expected_version: admScreen.data.run_version,
              submitted_at_utc: NOW.toISOString(),
            }),
            200,
          );
          expect(admSubmitted.data.finalized).toBe(true);
          expect(admSubmitted.data.walkthrough_clock_started).toBe(true);

          // 5.3 Guided Walkthrough -> auto-submits 5320 & opens 5.5 Virtual Sign-Off (9777)
          const wtPreview = take<{ data: { pairs: Array<{ view_key: string }> } }>(
            await get(tok.pm, `/api/v1/stores/${storeId}/ch5/walkthrough`),
            200,
          );
          const wtVideoId = await insertCameraBlob('walkthrough.mp4', 9326, 'video/mp4', 12_000_000);
          take(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/ch5/walkthrough/video`, {
              file_id: wtVideoId,
              video_duration_sec: 25,
              captured_at_utc: NOW.toISOString(),
            }),
            200,
          );
          const wtPhotoId = await insertCameraBlob('walkthrough-view1.jpg', 9327);
          let wtLastStatus = 5310;
          const viewKeys = wtPreview.data.pairs.length > 0 ? wtPreview.data.pairs.map((p) => p.view_key) : ['view_1'];
          for (const [idx, vk] of viewKeys.entries()) {
            const pRes = take<{ data: { status_code: number } }>(
              await send('POST', tok.pm, `/api/v1/stores/${storeId}/ch5/walkthrough/pairs/${encodeURIComponent(vk)}/photo`, {
                file_id: wtPhotoId,
                reused: idx > 0,
                captured_at_utc: NOW.toISOString(),
              }),
              200,
            );
            wtLastStatus = pRes.data.status_code;
          }
          expect(wtLastStatus).toBe(5320);

          // 5.5 Virtual Sign-Off: 9003 blocked before video watch (DM-W136), then all 3 approve -> 5340
          const vsScreen = take<{
            data: {
              capture_id: string;
              turns: Array<{ turn_id: string; version: number; approver_role: { code: number } }>;
            };
          }>(await get(tok.projHead, `/api/v1/stores/${storeId}/ch5/virtual-signoff`), 200);
          const vsTurn = (role: number) => vsScreen.data.turns.find((t) => t.approver_role.code === role)!;

          const unWatched = await send(
            'POST',
            tok.projHead,
            `/api/v1/stores/${storeId}/ch5/virtual-signoff/turns/${vsTurn(9003).turn_id}/transitions`,
            { to_code: 1102, expected_version: vsTurn(9003).version, payload: { to_code: 1102 } },
          );
          expect(take<{ error: { code: string } }>(unWatched, 409).error.code).toBe('GUARD_FAILED');

          const watchStart = take<{ data: { watch_session_id: string; capture_version: number } }>(
            await send('POST', tok.projHead, `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watch/start`, {}),
            200,
          );
          const streamRes = await get(
            tok.projHead,
            `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watch/${watchStart.data.watch_session_id}/stream`,
          );
          expect(streamRes.statusCode).toBe(200);
          take(
            await send('POST', tok.projHead, `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watched`, {
              capture_id: vsScreen.data.capture_id,
              watch_session_id: watchStart.data.watch_session_id,
              max_position_sec: 25,
              expected_capture_version: watchStart.data.capture_version,
            }),
            200,
          );

          for (const [role, token] of [
            [9003, tok.projHead],
            [9016, tok.cpo],
            [9006, tok.retailCoord],
          ] as const) {
            const t = vsTurn(role);
            take(
              await send('POST', token, `/api/v1/stores/${storeId}/ch5/virtual-signoff/turns/${t.turn_id}/transitions`, {
                to_code: 1102,
                expected_version: t.version,
                payload: { to_code: 1102 },
              }),
              200,
            );
          }

          // 5.6 Fit blocked by open Retail critical snag (DM-W13); verify separation of duties (9002/9019/9025 denied on 5003)
          const blockedByCritSnag = await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/ch5/go-live/decide`, {
            decision: 'fit',
            go_live_date: TODAY_IST,
            expected_store_version: await readStoreVersion(),
          });
          expect(take<{ error: { code: string } }>(blockedByCritSnag, 409).error.code).toBe('GUARD_FAILED');

          const snagVer = async () =>
            take<{ data: { snag: { version: number } } }>(
              await get(tok.pm, `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}`),
              200,
            ).data.snag.version;

          take(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}/transitions`, {
              to_code: 5004,
              expected_version: await snagVer(),
              payload: { from_code: 5001, to_code: 5004, assigned_vendor_company_id: seeded.vendors.buildA },
            }),
            200,
          );
          const rectPhotoId = await insertCameraBlob('rectified-wire.jpg', 9353);
          take(
            await send('POST', tok.vendorA, `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}/transitions`, {
              to_code: 5002,
              expected_version: await snagVer(),
              payload: { from_code: 5004, to_code: 5002, rectified_photo_file_id: rectPhotoId },
            }),
            200,
          );
          take(
            await send('POST', tok.pm, `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}/transitions`, {
              to_code: 5005,
              expected_version: await snagVer(),
              payload: { from_code: 5002, to_code: 5005 },
            }),
            200,
          );

          const vBeforeClose = await snagVer();
          for (const forbiddenTok of [tok.pm, tok.vendorA, tok.openingTeam]) {
            const denied = await send(
              'POST',
              forbiddenTok,
              `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}/transitions`,
              { to_code: 5003, expected_version: vBeforeClose, payload: { from_code: 5005, to_code: 5003 } },
            );
            expect(denied.statusCode).toBe(403);
          }
          take(
            await send('POST', tok.retailRep, `/api/v1/stores/${storeId}/snags/${retailCriticalSnagId}/transitions`, {
              to_code: 5003,
              expected_version: vBeforeClose,
              payload: { from_code: 5005, to_code: 5003 },
            }),
            200,
          );

          // 5.7 Refused licence (5203) blocks Fit until resolved (5204) with 9303 document (DM-W330, DM-W398, DM-W399)
          const lic = take<{ data: { licence: { id: string; version: number } } }>(
            await send('POST', tok.centralFm, `/api/v1/stores/${storeId}/licences`, {
              licence_type_code: 9453,
              status_code: 5201,
              applied_on: TODAY_IST,
            }),
            201,
          );
          const licRefused = take<{ data: { licence: { version: number } } }>(
            await send('POST', tok.centralFm, `/api/v1/stores/${storeId}/licences/${lic.data.licence.id}/transitions`, {
              to_code: 5203,
              expected_version: lic.data.licence.version,
              payload: { to_code: 5203, refusal_reason: 'PCB biomedical authorization query pending' },
            }),
            200,
          );
          const blockedByLic = await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/ch5/go-live/decide`, {
            decision: 'fit',
            go_live_date: TODAY_IST,
            expected_store_version: await readStoreVersion(),
          });
          expect(take<{ error: { code: string } }>(blockedByLic, 409).error.code).toBe('GUARD_FAILED');

          const licDocId = await uploadThreeStep(
            tok.centralFm,
            storeId,
            makeMinimalPdf('received-licence'),
            'bmw-licence.pdf',
            'application/pdf',
            9330,
          );
          take(
            await send('POST', tok.centralFm, `/api/v1/stores/${storeId}/licences/${lic.data.licence.id}/transitions`, {
              to_code: 5204,
              expected_version: licRefused.data.licence.version,
              payload: { to_code: 5204, resolved_file_id: licDocId, resolved_kind_code: 9303 },
            }),
            200,
          );

          // 5.6 City Head declares Fit today -> 5104 Live; 5.7 Section K completes -> ch5_closed: true (DM-W133)
          const liveDecision = take<{ data: { status_code: number; ch5_auto_closed: boolean; go_live_date: string } }>(
            await send('POST', tok.cityHead, `/api/v1/stores/${storeId}/ch5/go-live/decide`, {
              decision: 'fit',
              go_live_date: TODAY_IST,
              expected_store_version: await readStoreVersion(),
            }),
            200,
          );
          expect(liveDecision.data).toMatchObject({
            status_code: 5104,
            ch5_auto_closed: false,
            go_live_date: TODAY_IST,
          });

          const secKProofId = await uploadThreeStep(
            tok.compliance,
            storeId,
            makeMinimalPdf('section-k'),
            'section-k.pdf',
            'application/pdf',
            9370,
          );
          const secKDone = take<{ data: { section_k_complete: boolean; ch5_closed: boolean } }>(
            await send(
              'PATCH',
              tok.compliance,
              `/api/v1/stores/${storeId}/ch5/compliance/section-k/items/${itemIds['SECK1']!}`,
              {
                result_code: 4101,
                file_id: secKProofId,
                answered_at_utc: NOW.toISOString(),
              },
            ),
            200,
          );
          expect(secKDone.data).toMatchObject({ section_k_complete: true, ch5_closed: true });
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
