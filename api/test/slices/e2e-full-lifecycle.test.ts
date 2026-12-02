// rigor: small (leaf worker under repo-root .rigor.md)
// End-to-end Release 1 -> Release 2 -> Release 3 lifecycle integration suite on PostgreSQL 18.7 (NOBYPASSRLS tvastar_app).
// Verifies server.ts mounts all R1/R2/R3 modules natively (zero extraRegistrars) and walks ONE synthetic ServiceHub store through:
// - Ch 6 Final Bill -> pre-Paid NDC blocked (DM-W450) -> Finance Paid 6007 -> post-Paid NDC 6008 (commercial_closed_at)
// - Ch 6 Asset tag <store_code>-<cat>-<seq> (DM-W452 never reused) + 3d City FM Handover 6103 (DM-W434, 6104 retired) + QR scan 6510->6520 (DM-W451)
// - Ch 7 30d FM visit (4102 -> 7101 action) -> Cluster 9014 Store Mgr confirm 7105 (DM-W460, 9025 denied DM-W437) -> 7102 + 7.F mark-done (7201 + 9968)
// - Slice 013 s_rep_progress (all 8 DM-W453 InfraLead metrics + DM-W307 redaction) + DM-W454 9003/9016-only scorecards
// - R3 6.L store review/lessons + Kaizen (9016 CPO only DM-W342, pinned store untouched DM-W336) + Ask Tvastar 9849 + $50 8940 hard stop (DM-W436)

import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AI_BUDGET_EXHAUSTED_MESSAGE } from '@tvastar/core';
import { ProgrammeProgressResponseSchema } from '@tvastar/contracts';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { AssistantBudgetStop, type AssistantModelPort } from '../../src/modules/assistant/index.js';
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
  return res.rows[0]!.id;
}

describe('Full Release 1 -> Release 2 -> Release 3 Store Lifecycle E2E', () => {
  let rawPool: Pool;

  beforeAll(() => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'continues a Live ServiceHub store through Ch 6 Closure/Assets -> Ch 7 Upkeep -> Reports (DM-W453) -> Scorecards (DM-W454) -> R3 Kaizen (DM-W342) & Ask Tvastar ($50 8940 stop)',
    async () => {
      const outer = await rawPool.connect();
      const prevReview = process.env['FEATURE_CH6_STORE_REVIEW_R3'];
      process.env['FEATURE_CH6_STORE_REVIEW_R3'] = 'true';
      try {
        await outer.query('BEGIN');
        const spPool = createSavepointPoolAdapter(outer);
        const seeded = await seedSyntheticUsers(outer, 'e2er23');
        const u = seeded.users;

        const store = await createStoreAtStage(outer, 'ch6', {
          cityCode: 'BLR',
          createdBy: u.pm.id,
          pmUserId: u.pm.id,
          storeName: 'Tvastar Full Lifecycle BLR',
        });
        const targetStore = await createStoreAtStage(outer, 'ch6', {
          cityCode: 'BLR',
          createdBy: u.pm.id,
          pmUserId: u.pm.id,
          storeName: 'Tvastar Transfer Target BLR',
        });
        if (!store.storeCode || !store.uploadedPoId || !targetStore.storeCode) {
          throw new Error('Expected store_code and uploaded_po_id on ch6 fixture');
        }

        await outer.query(
          `SELECT set_config('app.scope_all', 'on', true),
                  set_config('app.commercial_allowed', 'on', true),
                  set_config('app.user_id', $1, true),
                  set_config('app.role_codes', '9002', true)`,
          [u.pm.id],
        );

        // Assign store to BLR East cluster (covered by Cluster 9014 Store Manager per DM-W460) + vendorSiteA
        await outer.query(
          `UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`,
          [store.storeId, seeded.clusters.blrEast],
        );
        await outer.query(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
           VALUES ($1::bigint, $2::bigint, 9021, $3::bigint)`,
          [u.vendorSiteA.id, store.storeId, u.pm.id],
        );

        const vendorRes = await outer.query<{ vendor_company_id: string }>(
          `SELECT vendor_company_id::text AS vendor_company_id FROM tvastar.uploaded_po WHERE id = $1::bigint`,
          [store.uploadedPoId],
        );
        const vendorId = vendorRes.rows[0]!.vendor_company_id;

        const billPdf = await insertFile(outer, {
          label: `e2e-bill-${store.storeId}`,
          name: 'final-bill.pdf',
          mime: 'application/pdf',
          artifact: 9321,
          capture: 9302,
          storeId: store.storeId,
          commercial: true,
          vendorId,
          uploadedBy: u.pm.id,
        });
        const jmrPdf = await insertFile(outer, {
          label: `e2e-jmr-${store.storeId}`,
          name: 'signed-jmr.pdf',
          mime: 'application/pdf',
          artifact: 9322,
          capture: 9302,
          storeId: store.storeId,
          commercial: true,
          vendorId,
          uploadedBy: u.pm.id,
        });
        const ndcPdf = await insertFile(outer, {
          label: `e2e-ndc-${store.storeId}`,
          name: 'signed-ndc.pdf',
          mime: 'application/pdf',
          artifact: 9335,
          capture: 9302,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.pm.id,
        });
        const slotPdf = await insertFile(outer, {
          label: `e2e-slot-${store.storeId}`,
          name: 'as-built.pdf',
          mime: 'application/pdf',
          artifact: 9336,
          capture: 9302,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.pm.id,
        });
        const qrPhoto = await insertFile(outer, {
          label: `e2e-qr-${store.storeId}`,
          name: 'qr-scan.jpg',
          mime: 'image/jpeg',
          artifact: 9361,
          capture: 9301,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.cityFmBlr.id,
          gps: true,
        });
        const originProof = await insertFile(outer, {
          label: `e2e-orig-${store.storeId}`,
          name: 'orig.jpg',
          mime: 'image/jpeg',
          artifact: 9360,
          capture: 9301,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.cityFmBlr.id,
          gps: true,
        });
        const destProof = await insertFile(outer, {
          label: `e2e-dest-${targetStore.storeId}`,
          name: 'dest.jpg',
          mime: 'image/jpeg',
          artifact: 9360,
          capture: 9301,
          storeId: targetStore.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.cityFmBlr.id,
          gps: true,
        });
        const visitCam1 = await insertFile(outer, {
          label: `e2e-v1-${store.storeId}`,
          name: 'v1.jpg',
          mime: 'image/jpeg',
          artifact: 9362,
          capture: 9301,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.cityFmBlr.id,
          gps: true,
        });
        const visitCam2 = await insertFile(outer, {
          label: `e2e-v2-${store.storeId}`,
          name: 'v2.jpg',
          mime: 'image/jpeg',
          artifact: 9362,
          capture: 9301,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.cityFmBlr.id,
          gps: true,
        });
        const repairCam = await insertFile(outer, {
          label: `e2e-rep-${store.storeId}`,
          name: 'repair.jpg',
          mime: 'image/jpeg',
          artifact: 9363,
          capture: 9301,
          storeId: store.storeId,
          commercial: false,
          vendorId: null,
          uploadedBy: u.vendorSiteA.id,
          gps: true,
        });

        // Seed 7.A FM visit checklist template & scheduled visit + 7.F reminder + R3 Kaizen proposal
        const mvChk = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json, changed_by)
           VALUES (9708, 'fm_30d', (SELECT COALESCE(MAX(version_no), 0) + 1 FROM tvastar.master_version WHERE kind_code = 9708 AND sub_key = 'fm_30d'),
                   9013, now() + interval '3 years', 'e2e seed', '{}'::jsonb, $1::bigint)
           RETURNING id::text AS id`,
          [u.centralFm.id],
        );
        const tplChk = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.checklist_template (master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first)
           VALUES ($1::bigint, 'fm_30d', 9501, 9013, '7.A', true) RETURNING id::text AS id`,
          [mvChk.rows[0]!.id],
        );
        const ci1 = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.checklist_template_item (checklist_template_id, item_code, section, prompt, severity_code, requires_photo, na_allowed, sort_order)
           VALUES ($1::bigint, 'FM-E1', 'HVAC', 'AHU filter clean', 9512, true, false, 1) RETURNING id::text AS id`,
          [tplChk.rows[0]!.id],
        );
        const ci2 = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.checklist_template_item (checklist_template_id, item_code, section, prompt, severity_code, requires_photo, na_allowed, sort_order)
           VALUES ($1::bigint, 'FM-E2', 'Safety', 'Extinguisher gauge green', 9512, false, false, 2) RETURNING id::text AS id`,
          [tplChk.rows[0]!.id],
        );
        const today = indiaToday();
        const visitRes = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.fm_visit (store_id, visit_no, due_on, status_code)
           VALUES ($1::bigint, 1, $2::date, 7001) RETURNING id::text AS id`,
          [store.storeId, plusDays(today, 3)],
        );
        const visitId = visitRes.rows[0]!.id;

        const remRes = await outer.query<{ id: string }>(
          `INSERT INTO tvastar.upkeep_reminder (store_id, service_kind_code, interval_days, next_due_on, status_code)
           VALUES ($1::bigint, 9640, 90, $2::date, 7201) RETURNING id::text AS id`,
          [store.storeId, plusDays(today, -2)],
        );
        const reminderId = remRes.rows[0]!.id;

        const kaizenRes = await outer.query<{ id: string; version: number }>(
          `INSERT INTO tvastar.kaizen_suggestion (
             title, proposal_text, gate_key, target_master_kind_code, settings_diff_json, proposed_by
           ) VALUES (
             'Tighten X.4 SLA', 'Reduce X.4 review SLA to 1 day', 'X.4', 9701,
             '{"day_limit_rows":[{"step_key":"X.4","max_days":1}]}'::jsonb, $1::bigint
           ) RETURNING id::text AS id, version`,
          [u.cpo.id],
        );
        const pinnedBefore = await outer.query<{ day_limits_version_id: string }>(
          `SELECT day_limits_version_id::text AS day_limits_version_id FROM tvastar.store WHERE id = $1::bigint`,
          [store.storeId],
        );

        const assistantModel: AssistantModelPort = {
          async complete(input) {
            if (input.question.startsWith('BUDGET_STOP')) {
              throw new AssistantBudgetStop();
            }
            return {
              answer_text: `Store ${store.storeCode} is live and closed cleanly.`,
              citations: [
                { label: 'Live store', route: `/stores/${store.storeId}`, store_id: store.storeId, record_id: store.storeId },
                { label: 'Unverified store', route: '/stores/999999999', store_id: '999999999', record_id: '999999999' },
              ],
              prefilled_action: null,
              compared_against: ['store', 'task', 'audit_event'],
            };
          },
        };

        const env = parseApiEnv({
          TVASTAR_ENV: 'test',
          NODE_ENV: 'test',
          TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
          DATABASE_URL: TEST_DB_URL,
          TVASTAR_ENABLE_DEV_AUTH: 'true',
          STORAGE_BACKEND: 'local',
          LOCAL_STORAGE_DIR: '/tmp/tvastar-e2e-full',
          AUTH_ALLOWED_DOMAINS: 'tvastar.invalid,ops.example.invalid,vendor-syn.invalid',
        });

        // Build full API server with ZERO extraRegistrars to verify server.ts mounts all R1+R2+R3 routes natively
        const { app } = await buildApiServer({
          env,
          pool: spPool,
          assistantModel,
        });

        try {
          const login = async (email: string, dev: string): Promise<string> => {
            const res = await app.inject({
              method: 'POST',
              url: '/api/v1/dev/login-as',
              payload: { email_ci: email, client_kind_code: 9498, device_id: `device-${dev}` },
            });
            return take<{ data: { access_token: string } }>(res, 200).data.access_token;
          };
          const get = (token: string, url: string) =>
            app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });
          const post = (token: string, url: string, payload: unknown) =>
            app.inject({
              method: 'POST',
              url,
              headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
              payload: payload as never,
            });

          const pm = await login(u.pm.emailCi, 'e2e-pm');
          const projHead = await login(u.projHead.emailCi, 'e2e-ph');
          const cpo = await login(u.cpo.emailCi, 'e2e-cpo');
          const cfo = await login(u.cfo.emailCi, 'e2e-cfo');
          const ceo = await login(u.ceo.emailCi, 'e2e-ceo');
          const finance = await login(u.finance.emailCi, 'e2e-fin');
          const cityFm = await login(u.cityFmBlr.emailCi, 'e2e-cfm');
          const centralFm = await login(u.centralFm.emailCi, 'e2e-xfm');
          const storeMgr = await login(u.storeMgr.emailCi, 'e2e-sm');
          const opening = await login(u.openingTeam.emailCi, 'e2e-open');
          const vendorSite = await login(u.vendorSiteA.emailCi, 'e2e-vs');
          const rhSouth = await login(u.retailHeadSouth.emailCi, 'e2e-rhs');

          // -----------------------------------------------------------------
          // 1. Chapter 6: Final Bill -> pre-Paid NDC blocked (DM-W450) -> Paid 6007 -> NDC 6008
          // -----------------------------------------------------------------
          const bill = take<{
            data: { id: string; version: number; status_code: number; due_now_paise: number };
          }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/final-bills`, {
              uploaded_po_id: store.uploadedPoId,
              bill_no: 'FB-E2E-001',
              bill_file_id: billPdf,
              jmr_file_id: jmrPdf,
              lines: [
                {
                  description: 'Partition & ceiling package',
                  unit: 'sqft',
                  billed_qty: '200',
                  billed_rate_paise: 150_000,
                  extra_fields: { measurement_sheet: 'MS-01' },
                },
              ],
            }),
            201,
          );
          expect(bill.data.status_code).toBe(6001);

          const ratified = take<{ data: { version: number; status_code: number; retention_id: string | null } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/final-bills/${bill.data.id}/transitions`, {
              to_code: 6005,
              expected_version: bill.data.version,
            }),
            200,
          );
          expect(ratified.data.status_code).toBe(6005);
          expect(ratified.data.retention_id).toBeTruthy();

          const passed = take<{ data: { version: number; status_code: number; due_now_paise: number } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/final-bills/${bill.data.id}/transitions`, {
              to_code: 6006,
              expected_version: ratified.data.version,
            }),
            200,
          );
          expect(passed.data.status_code).toBe(6006);

          // DM-W450: NDC before Finance Paid (6007) MUST fail 409 GUARD_FAILED
          const earlyNdc = take<{ error: { code: string; details: { blocked_by: { guard_key: string } } } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/ndc`, {
              final_bill_id: bill.data.id,
              signed_file_id: ndcPdf,
              signed_on: today,
              is_provisional: false,
            }),
            409,
          );
          expect(earlyNdc.error.code).toBe('GUARD_FAILED');
          expect(earlyNdc.error.details.blocked_by.guard_key).toBe('ndc_requires_finance_paid');

          const paid = take<{ data: { bill_status_code: number; bill_version: number } }>(
            await post(finance, `/api/v1/stores/${store.storeId}/ch6/payments`, {
              final_bill_id: bill.data.id,
              amount_paise: passed.data.due_now_paise,
              utr_ref: 'UTR-E2E-6007',
              paid_on: today,
              expected_version: passed.data.version,
            }),
            201,
          );
          expect(paid.data.bill_status_code).toBe(6007);

          const ndc = take<{ data: { id: string; version: number } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/ndc`, {
              final_bill_id: bill.data.id,
              signed_file_id: ndcPdf,
              signed_on: today,
              is_provisional: false,
            }),
            201,
          );
          const ndcVerified = take<{ data: { bill_status_code: number; commercial_closed_at: string | null } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/ndc/${ndc.data.id}/verify`, {
              expected_version: ndc.data.version,
              expected_bill_version: paid.data.bill_version,
            }),
            200,
          );
          expect(ndcVerified.data.bill_status_code).toBe(6008);
          expect(ndcVerified.data.commercial_closed_at).toBeTruthy();

          // -----------------------------------------------------------------
          // 2. Chapter 6: Asset Tag (DM-W452) + Handover 6103 (DM-W434) + QR Scan (DM-W451)
          // -----------------------------------------------------------------
          const asset1 = take<{ data: { id: string; asset_tag_code: string } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/assets`, {
              category_code: 9581,
              name: 'Split AC 2T',
            }),
            201,
          );
          expect(asset1.data.asset_tag_code).toBe(`${store.storeCode}-HVAC-001`);

          const handover = take<{ data: { id: string; version: number } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/handover`, {}),
            201,
          );
          const slots = await outer.query<{ id: string; version: number }>(
            `SELECT id::text AS id, version FROM tvastar.handover_supplier_slot WHERE handover_document_id = $1::bigint`,
            [handover.data.id],
          );
          for (const sl of slots.rows) {
            take(
              await post(pm, `/api/v1/stores/${store.storeId}/ch6/handover/${handover.data.id}/slots/${sl.id}`, {
                file_id: slotPdf,
                expected_version: sl.version,
              }),
              200,
            );
          }
          const hoSub = take<{ data: { version: number; status_code: number } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/handover/${handover.data.id}/transitions`, {
              to_code: 6102,
              expected_version: handover.data.version,
              payload: { empty_register_declared: false },
            }),
            200,
          );
          expect(hoSub.data.status_code).toBe(6102);

          // DM-W434: 6104 auto-transfer is retired
          expect(
            take<{ error: { code: string } }>(
              await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/handover/${handover.data.id}/transitions`, {
                to_code: 6104,
                expected_version: hoSub.data.version,
              }),
              422,
            ).error.code,
          ).toBe('RETIRED_CODE');

          const hoSigned = take<{ data: { status_code: number; technical_closed_at: string | null } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/handover/${handover.data.id}/transitions`, {
              to_code: 6103,
              expected_version: hoSub.data.version,
            }),
            200,
          );
          expect(hoSigned.data.status_code).toBe(6103);
          expect(hoSigned.data.technical_closed_at).toBeTruthy();

          const qrRound = take<{ data: { id: string } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/verification-rounds`, {}),
            201,
          );
          const qrScan = take<{ data: { auto_completed: boolean; round_status_code: number } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/verification-rounds/${qrRound.data.id}/scans`, {
              scanned_tag_code: asset1.data.asset_tag_code,
              photo_file_id: qrPhoto,
              gps_lat_e6: 13000000,
              gps_lng_e6: 77500000,
              gps_accuracy_m: 5,
            }),
            201,
          );
          expect(qrScan.data).toMatchObject({ auto_completed: true, round_status_code: 6520 });

          // Transfer asset1 to targetStore, then mint another HVAC asset on store -> sequence increments to 002 (never reused, DM-W452)
          const chg = take<{ data: { id: string; version: number } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/assets/${asset1.data.id}/change-requests`, {
              is_transfer: true,
              target_store_id: targetStore.storeId,
              reason: 'rebalance_hvac',
              origin_proof_file_id: originProof,
              destination_proof_file_id: destProof,
            }),
            201,
          );
          const chgApp = take<{ data: { version: number } }>(
            await post(projHead, `/api/v1/stores/${store.storeId}/ch6/asset-change-requests/${chg.data.id}/decision`, {
              decision: 'approve',
              expected_version: chg.data.version,
            }),
            200,
          );
          const chgDone = take<{ data: { target_tag: string } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/asset-change-requests/${chg.data.id}/complete`, {
              expected_version: chgApp.data.version,
            }),
            200,
          );
          expect(chgDone.data.target_tag).toBe(`${targetStore.storeCode}-HVAC-001`);

          const asset2 = take<{ data: { asset_tag_code: string } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/ch6/assets`, {
              category_code: 9581,
              name: 'Replacement Split AC',
            }),
            201,
          );
          expect(asset2.data.asset_tag_code).toBe(`${store.storeCode}-HVAC-002`);

          // -----------------------------------------------------------------
          // 3. Chapter 7: 30d FM Visit -> Cluster 9014 Store Mgr Action -> 7.F mark-done
          // -----------------------------------------------------------------
          expect(
            take<{ error: { code: string } }>(
              await post(opening, `/api/v1/stores/${store.storeId}/service-reminders/${reminderId}/mark-done`, {
                service_date: today,
              }),
              403,
            ).error.code,
          ).toBe('FORBIDDEN_ROLE');

          const visitSub = take<{ data: { action_item_ids: string[]; visit: { status_code: number } } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/visits/${visitId}/submit`, {
              answers: [
                { template_item_id: ci1.rows[0]!.id, result_code: 4101, photo_file_id: visitCam1 },
                { template_item_id: ci2.rows[0]!.id, result_code: 4102, photo_file_id: visitCam2, remark: 'Gauge low' },
              ],
            }),
            200,
          );
          expect(visitSub.data.visit.status_code).toBe(7002);
          const actionId = visitSub.data.action_item_ids[0]!;

          take(
            await post(centralFm, `/api/v1/stores/${store.storeId}/actions/${actionId}/executor`, {
              assigned_to_user_id: u.vendorSiteA.id,
              promised_visit_at: new Date(Date.now() + 86_400_000).toISOString(),
            }),
            200,
          );
          const fixed = take<{ data: { status_code: number; version: number } }>(
            await post(vendorSite, `/api/v1/stores/${store.storeId}/actions/${actionId}/proof`, {
              photo_file_id: repairCam,
            }),
            200,
          );
          expect(fixed.data.status_code).toBe(7103);

          const smConfirm = take<{ data: { status_code: number } }>(
            await post(storeMgr, `/api/v1/stores/${store.storeId}/actions/${actionId}/confirm`, {
              expected_version: fixed.data.version,
            }),
            200,
          );
          expect(smConfirm.data.status_code).toBe(7105);

          const cfmAccept = take<{ data: { status_code: number } }>(
            await post(centralFm, `/api/v1/stores/${store.storeId}/actions/${actionId}/accept`, {}),
            200,
          );
          expect(cfmAccept.data.status_code).toBe(7102);

          const remDone = take<{ data: { status_code: number; next_due_on: string } }>(
            await post(cityFm, `/api/v1/stores/${store.storeId}/service-reminders/${reminderId}/mark-done`, {
              service_date: today,
            }),
            200,
          );
          expect(remDone.data).toMatchObject({ status_code: 7201, next_due_on: plusDays(today, 90) });

          // -----------------------------------------------------------------
          // 4. Slice 013 Reports (8 DM-W453 InfraLead metrics + DM-W307) & Scorecards (DM-W454)
          // -----------------------------------------------------------------
          const phProgressRaw = take<{ ok: true; data: unknown }>(
            await get(projHead, '/api/v1/reports/progress'),
            200,
          );
          const phProgress = ProgrammeProgressResponseSchema.parse(phProgressRaw.data);
          expect(phProgress.report_meta.commercial_visible).toBe(true);
          expect(phProgress.stores_within_16_days.occ_cap_days).toBe(16);
          expect(phProgress.stores_above_capex_threshold?.threshold_paise).toBeGreaterThan(0);

          const rhProgress = take<{ data: { report_meta: { commercial_visible: boolean }; cost_summary: unknown } }>(
            await get(rhSouth, '/api/v1/reports/progress'),
            200,
          );
          expect(rhProgress.data.report_meta.commercial_visible).toBe(false);
          expect(rhProgress.data.cost_summary).toBeNull();

          // DM-W454: ONLY 9003 & 9016 can open PM & Stakeholder scorecards
          for (const allowedTok of [projHead, cpo]) {
            expect((await get(allowedTok, '/api/v1/insights/pm')).statusCode).toBe(200);
            expect((await get(allowedTok, '/api/v1/insights/stakeholders')).statusCode).toBe(200);
          }
          for (const deniedTok of [cfo, ceo, rhSouth, pm]) {
            expect((await get(deniedTok, '/api/v1/insights/pm')).statusCode).toBe(403);
            expect((await get(deniedTok, '/api/v1/insights/stakeholders')).statusCode).toBe(403);
          }

          // -----------------------------------------------------------------
          // 5. Release 3: 6.L Store Review/Lessons + Kaizen (DM-W342) + Ask Tvastar (9849 & 8940)
          // -----------------------------------------------------------------
          const review = take<{ data: { store_review_id: string; lesson_id: string | null } }>(
            await post(pm, `/api/v1/stores/${store.storeId}/ch6/closure/store-reviews`, {
              overall_summary: 'Full lifecycle store closed on schedule.',
              lesson_text: 'Pre-stage HVAC brackets before Day 6 hold point.',
            }),
            201,
          );
          expect(review.data.store_review_id).toBeTruthy();
          expect(review.data.lesson_id).toBeTruthy();

          const lessons = take<{ data: Array<{ id: string }> }>(await get(projHead, '/api/v1/reports/lessons'), 200);
          expect(lessons.data.some((l) => l.id === review.data.lesson_id)).toBe(true);

          // DM-W342: 9003 denied on Kaizen apply; 9016 applies prospectively without altering running store
          expect(
            (
              await post(projHead, `/api/v1/insights/kaizen/${kaizenRes.rows[0]!.id}/transitions`, {
                to_code: 8102,
                expected_version: kaizenRes.rows[0]!.version,
              })
            ).statusCode,
          ).toBe(403);

          const kzApplied = take<{ data: { status_code: number; applied_master_version_id: string } }>(
            await post(cpo, `/api/v1/insights/kaizen/${kaizenRes.rows[0]!.id}/transitions`, {
              to_code: 8102,
              expected_version: kaizenRes.rows[0]!.version,
              effective_from_utc: '2026-12-01T00:00:00.000Z',
            }),
            200,
          );
          expect(kzApplied.data.status_code).toBe(8102);
          const pinnedAfter = await outer.query<{ day_limits_version_id: string }>(
            `SELECT day_limits_version_id::text AS day_limits_version_id FROM tvastar.store WHERE id = $1::bigint`,
            [store.storeId],
          );
          expect(pinnedAfter.rows[0]?.day_limits_version_id).toBe(pinnedBefore.rows[0]?.day_limits_version_id);

          // Ensure current test transaction starts with AI budget unpaused before testing 200 -> 503 transition
          await outer.query(
            `INSERT INTO tvastar.ai_run (
               store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
               compared_against_json, raw_response_json, created_by, started_at
             ) VALUES ($1::bigint, 9849, 'dev-local', 'e2e-init/v1', 8920, '{}'::jsonb, '{}'::jsonb, $2::bigint, now())`,
            [store.storeId, u.pm.id],
          );

          // Ask Tvastar (9849): strips unverified store citations, then enforces $50 8940 hard stop (DM-W436)
          const askOk = take<{ data: { answer_text: string; citations: Array<{ store_id?: string | null }> } }>(
            await post(pm, '/api/v1/assistant/query', {
              question: `What is the status of ${store.storeCode}?`,
              store_id: store.storeId,
              input_source: 'typed',
            }),
            200,
          );
          expect(askOk.data.answer_text).toContain(store.storeCode);
          expect(JSON.stringify(askOk.data.citations)).not.toContain('999999999');

          const askStop = take<{
            error: { code: string; message: string; retryable: boolean; details: { ai_fallback: { ai_run_id?: string } } };
          }>(
            await post(pm, '/api/v1/assistant/query', {
              question: 'BUDGET_STOP trigger monthly budget limit',
              input_source: 'typed',
            }),
            503,
          );
          expect(askStop.error.code).toBe('AI_BUDGET_EXHAUSTED');
          expect(askStop.error.message).toBe(AI_BUDGET_EXHAUSTED_MESSAGE);
          expect(askStop.error.retryable).toBe(false);
          expect(askStop.error.details.ai_fallback.ai_run_id).toBeTruthy();
        } finally {
          await app.close();
        }
      } finally {
        if (prevReview === undefined) delete process.env['FEATURE_CH6_STORE_REVIEW_R3'];
        else process.env['FEATURE_CH6_STORE_REVIEW_R3'] = prevReview;
        await outer.query('ROLLBACK');
        outer.release();
      }
    },
    180_000,
  );
});
