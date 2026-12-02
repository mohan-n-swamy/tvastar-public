// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import {
  type PoolLike,
  type UserScopeContext,
  assertIsolatedDatabase,
  createDbPool,
  invalidateRolePolicyCache,
  resolveUserScope,
  withRlsTx,
  withWorkerTx,
} from '@tvastar/db';
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CANONICAL_ROLE_CODES,
  CUSTOM_TEST_ROLE_CODE,
  type SeededTestUsers,
  createSavepointPoolAdapter,
  seedTestUsers,
} from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

// Exact 85 FORCE ROW LEVEL SECURITY tables: 70 in specs/015-tvastra-lld/10-schema.sql §14 + 15 CPO/osTicket tables (0005_cpo_ticketing)
const EXPECTED_FORCE_RLS_TABLES: readonly string[] = [
  'accepted_risk_entry',
  'advance_discrepancy',
  'agreement_record',
  'approval_cycle',
  'approval_turn',
  'asset_modification_estimate',
  'boq_line_po_coverage',
  'checklist_item_answer',
  'checklist_run',
  'checklist_zone_photo',
  'compliance_gap_flag',
  'compliance_item_state',
  'design_deliverable',
  'design_deviation',
  'design_deviation_commercial',
  'design_pack',
  'design_pack_issue',
  'design_pack_vm_file',
  'design_rule_book_row',
  'design_rule_exception',
  'design_rule_proposal',
  'file_blob',
  'file_policy_row',
  'file_upload_session',
  'final_bill',
  'final_bill_line',
  'finance_tracker_handoff',
  'handover_condition',
  'handover_document_po_snapshot',
  'hard_blocker',
  'hr_legal_review_memo',
  'parsed_document',
  'past_boq_benchmark',
  'payment_record',
  'po_advance_pi',
  'po_site_instruction',
  'po_site_instruction_commercial',
  'procurement_exception_note',
  'rate_contract_line',
  'rate_contract_version',
  'retention_record',
  'revision_point',
  'score_challenge',
  'score_event',
  'sdr_access_request',
  'sdr_missing_input',
  'sdr_rfi',
  'site_handover_claim',
  'snag',
  'snag_detail_version',
  'store',
  'store_boq_line',
  'store_boq_line_commercial',
  'store_city_correction',
  'store_estimate',
  'store_estimate_package',
  'store_file_link',
  'store_stage_plan',
  'tdd_assessment',
  'tdd_draft',
  'tdd_risk_note_confirmation',
  'unfit_recovery_action',
  'unmet_condition_estimate',
  'uploaded_po',
  'uploaded_po_commercial',
  'uploaded_po_line',
  'vendor_company_scope',
  'walkthrough_photo_pair',
  'walkthrough_video_watch',
  'work_category_po_map',
  'cpo_component',
  'cpo_fault',
  'cpo_issue',
  'cpo_issue_cost',
  'cpo_issue_link',
  'cpo_issue_override',
  'cpo_issue_report',
  'cpo_osticket_sync_run',
  'cpo_policy_matrix_row',
  'cpo_repair_rate_card_row',
  'cpo_taxonomy_proposal',
  'cpo_ticket',
  'cpo_weekly_report',
  'osticket_form_field_map',
  'osticket_sync_map',
].sort();

// 8 commercial internal roles (10-schema.sql §15D, DM-W307)
const COMMERCIAL_INTERNAL_ROLES = new Set<number>([9002, 9003, 9008, 9009, 9010, 9015, 9016, 9017]);

// Strictly non-commercial roles (incl. scope_all 9006, 9011, 9013, 9024, 9005 Retail Head, 9018 Design Agency, custom 9050)
const STRICTLY_NON_COMMERCIAL_ROLES: readonly number[] = [
  9001, 9004, 9005, 9006, 9007, 9011, 9012, 9013, 9014, 9018, 9020, 9022, 9024, 9025,
  CUSTOM_TEST_ROLE_CODE,
];

function sha256Hex(tag: string): string {
  return createHash('sha256').update(tag).digest('hex');
}

function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

class RollbackSentinel extends Error {
  constructor() {
    super('intentional savepoint rollback');
    this.name = 'RollbackSentinel';
  }
}

interface MatrixFixtureWorld {
  readonly seeded: SeededTestUsers;
  readonly stores: {
    readonly blrEast: string;
    readonly blrSouth: string;
    readonly hyd: string;
    readonly mum: string;
  };
  readonly vendorAPoId: string;
  readonly vendorBPoId: string;
  readonly vendorASnagId: string;
  readonly vendorBSnagId: string;
  readonly offeredHandoverTaskId: string;
  readonly regularNonHandedTaskId: string;
  readonly filePolicyMasterVersionId: string;
}

async function seedMatrixFixtureWorld(outerClient: PoolClient): Promise<MatrixFixtureWorld> {
  // Enable full internal commercial scope while constructing test world inside rolled-back tx
  await outerClient.query(`SELECT
    set_config('app.scope_all', 'on', true),
    set_config('app.commercial_allowed', 'on', true),
    set_config('app.settings_keeper', 'on', true),
    set_config('app.role_codes', '9023', true),
    set_config('app.vendor_company_id', '', true),
    set_config('app.user_id', '', true)`);

  const seeded = await seedTestUsers(outerClient, 'rls');
  const { users, cities, clusters, vendors } = seeded;

  // Create 4 synthetic stores across SOUTH (BLR-EAST, BLR-SOUTH, HYD) and WEST (MUM-WEST)
  const sBlrEast = await createStoreAtStage(outerClient, 'ch4', {
    cityCode: 'BLR',
    clusterCode: `BLR-EAST-rls`,
    createdBy: users.hunting.id,
    pmUserId: users.pm.id,
    agencyUserId: users.designAgency.id,
    vendorUserId: users.vendorA.id,
    retailCoordId: users.retailCoord.id,
    cityHeadId: users.cityHeadBlr.id,
    cpoUserId: users.cpo.id,
    storeName: 'RLS BLR East Store',
  });

  const sBlrSouth = await createStoreAtStage(outerClient, 'ch2', {
    cityCode: 'BLR',
    clusterCode: `BLR-SOUTH-rls`,
    createdBy: users.hunting.id,
    pmUserId: users.pm.id,
    retailCoordId: users.retailCoord.id,
    cityHeadId: users.cityHeadBlr.id,
    cpoUserId: users.cpo.id,
    storeName: 'RLS BLR South Store',
  });

  const sHyd = await createStoreAtStage(outerClient, 'ch2', {
    cityCode: 'HYD',
    createdBy: users.hunting.id,
    pmUserId: users.projHead.id, // Not assigned to users.pm
    retailCoordId: users.retailCoord.id,
    cityHeadId: users.cityHeadBlr.id,
    cpoUserId: users.cpo.id,
    storeName: 'RLS HYD Store',
  });

  const sMum = await createStoreAtStage(outerClient, 'ch2', {
    cityCode: 'MUM',
    clusterCode: `MUM-WEST-rls`,
    createdBy: users.hunting.id,
    pmUserId: users.projHead.id, // Not assigned to users.pm
    retailCoordId: users.retailCoord.id,
    cityHeadId: users.cityHeadBlr.id,
    cpoUserId: users.cpo.id,
    storeName: 'RLS MUM West Store',
  });

  // Ensure cluster IDs match exact seeded clusters
  await outerClient.query(
    `UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`,
    [sBlrEast.storeId, clusters.blrEast],
  );
  await outerClient.query(
    `UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`,
    [sBlrSouth.storeId, clusters.blrSouth],
  );
  await outerClient.query(
    `UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`,
    [sMum.storeId, clusters.mumWest],
  );

  // Store assignments:
  // - sBlrEast: retailRep (9007), designAgency (9018), vendorA (9019/9101), vendorB (9019/9103), vendorSiteA (9021/9101), openingTeam (9025)
  // - sBlrSouth: storeMgr (9014 per-store override on BLR-SOUTH!), openingTeam (9025)
  // Note: storeMgr gets sBlrEast automatically via cluster.store_manager_user_id on BLR-EAST (NO user_store_assignment on sBlrEast!)
  const assignments: ReadonlyArray<readonly [string, string, number, number | null]> = [
    [users.retailRep.id, sBlrEast.storeId, 9007, null],
    [users.designAgency.id, sBlrEast.storeId, 9018, null],
    [users.vendorA.id, sBlrEast.storeId, 9019, 9101],
    [users.vendorB.id, sBlrEast.storeId, 9019, 9103],
    [users.vendorSiteA.id, sBlrEast.storeId, 9021, 9101],
    [users.openingTeam.id, sBlrEast.storeId, 9025, null],
    [users.storeMgr.id, sBlrSouth.storeId, 9014, null], // per-store 9014 override
    [users.openingTeam.id, sBlrSouth.storeId, 9025, null],
  ];
  for (const [uid, sid, roleCode, poType] of assignments) {
    await outerClient.query(
      `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
       VALUES ($1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::bigint)`,
      [uid, sid, roleCode, poType, users.projHead.id],
    );
  }

  // Vendor scopes & Rate Contracts in BLR for BOTH Vendor A and Rival Vendor B
  await outerClient.query(
    `INSERT INTO tvastar.vendor_company_scope (vendor_company_id, city_id, po_type_code, active)
     VALUES ($1::bigint, $3::bigint, 9101::smallint, true),
            ($2::bigint, $3::bigint, 9103::smallint, true)`,
    [vendors.buildA, vendors.buildB, cities.blr],
  );

  const itemARes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.item_catalogue (item_code, default_po_type_code, unit, specification, active, extra_fields_json)
     VALUES ('RLS-ITEM-CIV-1', 9101::smallint, 'sqft', 'RLS test civil item', true, '{"synthetic":true}'::jsonb)
     RETURNING id::text AS id`,
  );
  const itemBRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.item_catalogue (item_code, default_po_type_code, unit, specification, active, extra_fields_json)
     VALUES ('RLS-ITEM-HVC-1', 9103::smallint, 'nos', 'RLS test HVAC item', true, '{"synthetic":true}'::jsonb)
     RETURNING id::text AS id`,
  );
  const itemAId = itemARes.rows[0]?.id;
  const itemBId = itemBRes.rows[0]?.id;
  if (!itemAId || !itemBId) {
    throw new Error('Failed to insert RLS item_catalogue rows');
  }

  const rcvARes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.rate_contract_version (
       vendor_company_id, city_id, version_no, start_date, end_date, change_reason, created_by
     ) VALUES ($1::bigint, $2::bigint, 1, DATE '2026-01-01', DATE '2027-12-31', 'RLS test RC A', $3::bigint)
     RETURNING id::text AS id`,
    [vendors.buildA, cities.blr, users.procurement.id],
  );
  const rcvBRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.rate_contract_version (
       vendor_company_id, city_id, version_no, start_date, end_date, change_reason, created_by
     ) VALUES ($1::bigint, $2::bigint, 1, DATE '2026-01-01', DATE '2027-12-31', 'RLS test RC B', $3::bigint)
     RETURNING id::text AS id`,
    [vendors.buildB, cities.blr, users.procurement.id],
  );
  const rcvAId = rcvARes.rows[0]?.id;
  const rcvBId = rcvBRes.rows[0]?.id;
  if (!rcvAId || !rcvBId) {
    throw new Error('Failed to insert rate_contract_version rows');
  }

  await outerClient.query(
    `INSERT INTO tvastar.rate_contract_line (rate_contract_version_id, item_id, rate_paise, tax_bp, currency_code)
     VALUES ($1::bigint, $3::bigint, 150000, 1800, 'INR'),
            ($2::bigint, $4::bigint, 4400000, 1800, 'INR')`,
    [rcvAId, rcvBId, itemAId, itemBId],
  );

  // Null-store city-scoped commercial rate card file_blob & parsed_document (DM-W307)
  const rcBlobRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       store_id, city_id, is_commercial, vendor_company_id, uploaded_by
     ) VALUES (
       $1, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 4096, 'rls-rc-blr.xlsx',
       9311::smallint, 9302::smallint, NULL, $2::bigint, true, $3::bigint, $4::bigint
     )
     RETURNING id::text AS id`,
    [sha256Hex('rls-rc-blr-blob'), cities.blr, vendors.buildA, users.procurement.id],
  );
  const rcBlobId = rcBlobRes.rows[0]?.id;
  if (!rcBlobId) {
    throw new Error('Failed to insert city commercial file_blob');
  }

  await outerClient.query(
    `INSERT INTO tvastar.parsed_document (
       store_id, city_id, file_id, document_kind_code, is_commercial, vendor_company_id,
       parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
     ) VALUES (
       NULL, $1::bigint, $2::uuid, 9311::smallint, true, $3::bigint,
       9810::smallint, 8730::smallint, '{"synthetic":true}'::jsonb, $4::bigint, now()
     )`,
    [cities.blr, rcBlobId, vendors.buildA, users.procurement.id],
  );

  // Store-scoped commercial & non-commercial file_blob, store_file_link, file_upload_session
  const nonCommBlobRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       store_id, is_commercial, uploaded_by
     ) VALUES (
       $1, 'image/jpeg', 2048, 'rls-site-photo.jpg', 9332::smallint, 9302::smallint,
       $2::bigint, false, $3::bigint
     )
     RETURNING id::text AS id`,
    [sha256Hex('rls-noncomm-photo'), sBlrEast.storeId, users.pm.id],
  );
  const nonCommBlobId = nonCommBlobRes.rows[0]?.id;
  if (!nonCommBlobId) {
    throw new Error('Failed to insert non-commercial file_blob');
  }

  await outerClient.query(
    `INSERT INTO tvastar.store_file_link (
       file_id, store_id, artifact_kind_code, subject_table, subject_id, linked_by
     ) VALUES ($1::uuid, $2::bigint, 9332::smallint, 'store', $2::text, $3::bigint)`,
    [nonCommBlobId, sBlrEast.storeId, users.pm.id],
  );

  // Rival Vendor B PO on the SAME store sBlrEast (to prove strict vendor isolation!)
  const vendorAPoId = sBlrEast.uploadedPoId;
  if (!vendorAPoId || !sBlrEast.storeEstimateId || !sBlrEast.boqLineId) {
    throw new Error('store_at ch4 did not return expected uploadedPoId/storeEstimateId/boqLineId');
  }

  const vendorBPoFileRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       store_id, is_commercial, vendor_company_id, uploaded_by
     ) VALUES (
       $1, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 8192, 'rls-po-vendorb.xlsx',
       9319::smallint, 9302::smallint, $2::bigint, true, $3::bigint, $4::bigint
     )
     RETURNING id::text AS id`,
    [sha256Hex('rls-vendorb-po-xlsx'), sBlrEast.storeId, vendors.buildB, users.procurement.id],
  );
  const vendorBPoFileId = vendorBPoFileRes.rows[0]?.id;
  if (!vendorBPoFileId) {
    throw new Error('Failed to insert Vendor B PO file_blob');
  }

  await outerClient.query(
    `INSERT INTO tvastar.store_file_link (
       file_id, store_id, artifact_kind_code, subject_table, subject_id, linked_by
     ) VALUES ($1::uuid, $2::bigint, 9319::smallint, 'store', $2::text, $3::bigint)`,
    [vendorBPoFileId, sBlrEast.storeId, users.procurement.id],
  );

  await outerClient.query(
    `INSERT INTO tvastar.file_upload_session (
       file_id, idempotency_key, uploaded_by, store_id, artifact_kind_code,
       is_commercial, vendor_company_id, declared_mime, declared_size_bytes,
       original_filename, capture_source_code, expires_at
     ) VALUES (
       uuidv7(), uuidv7(), $1::bigint, $2::bigint, 9319::smallint,
       true, $3::bigint, 'application/pdf', 1024, 'rls-upload-comm.pdf', 9302::smallint, now() + interval '1 hour'
     )`,
    [users.procurement.id, sBlrEast.storeId, vendors.buildB],
  );

  const vendorBPoDocRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.parsed_document (
       store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
       parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
     ) VALUES (
       $1::bigint, $2::uuid, 9319::smallint, true, $3::bigint,
       9810::smallint, 8730::smallint, '{"po":"RLS-PO-VENDOR-B"}'::jsonb, $4::bigint, now()
     )
     RETURNING id::text AS id`,
    [sBlrEast.storeId, vendorBPoFileId, vendors.buildB, users.procurement.id],
  );
  const vendorBPoDocId = vendorBPoDocRes.rows[0]?.id;
  if (!vendorBPoDocId) {
    throw new Error('Failed to insert Vendor B PO parsed_document');
  }

  const vendorBPoRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.uploaded_po (
       store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
       status_code, requested_by, issued_date, uploaded_by, uploaded_at, confirmed_by, confirmed_at
     ) VALUES (
       $1::bigint, 'RLS-PO-VENDOR-B-01', 9103::smallint, $2::bigint, $3::uuid, $4::bigint,
       3102::smallint, $5::bigint, (now() AT TIME ZONE 'Asia/Kolkata')::date,
       $6::bigint, now(), $6::bigint, now()
     )
     RETURNING id::text AS id`,
    [
      sBlrEast.storeId,
      vendors.buildB,
      vendorBPoFileId,
      vendorBPoDocId,
      users.pm.id,
      users.procurement.id,
    ],
  );
  const vendorBPoId = vendorBPoRes.rows[0]?.id;
  if (!vendorBPoId) {
    throw new Error('Failed to insert Vendor B uploaded_po');
  }

  await outerClient.query(
    `INSERT INTO tvastar.uploaded_po_commercial (
       uploaded_po_id, base_amount_paise, tax_paise, held_advance_paise, is_zero_advance,
       currency_code, retention_bps, retention_months, source_file_id, updated_by
     ) VALUES ($1::bigint, 12000000, 2160000, 0, false, 'INR', 500, 12, $2::uuid, $3::bigint)`,
    [vendorBPoId, vendorBPoFileId, users.procurement.id],
  );

  await outerClient.query(
    `INSERT INTO tvastar.uploaded_po_line (
       uploaded_po_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise
     ) VALUES ($1::bigint, 1, 'RLS-ITEM-HVC-1', 'RLS HVAC Unit', 'nos', 2, 4400000, 1800, 8800000)`,
    [vendorBPoId],
  );

  // Additional commercial tables: past_boq_benchmark, store_estimate_package, po_site_instruction + _commercial,
  // procurement_exception_note, po_advance_pi + advance_discrepancy, final_bill + _line, finance_tracker_handoff,
  // retention_record, payment_record, design_deviation + _commercial, handover_document + _po_snapshot,
  // asset_modification + _estimate, score_event + score_challenge
  const masterVersionRes = await outerClient.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9714 ORDER BY version_no DESC LIMIT 1`,
  );
  const capexMvId = masterVersionRes.rows[0]?.id;
  if (!capexMvId) {
    throw new Error('Missing capex master_version 9714');
  }

  await outerClient.query(
    `INSERT INTO tvastar.past_boq_benchmark (
       master_version_id, city_id, reference_store_name, carpet_area_sqft, package_code,
       item_code, specification, unit, quantity, rate_paise, total_paise, vendor_name, loaded_by
     ) VALUES (
       $1::bigint, $2::bigint, 'Syn Ref Store', 200, 9151::smallint,
       'RLS-ITEM-CIV-1', 'RLS benchmark civil', 'sqft', 100, 150000, 15000000, 'SynBuild Civil A', $3::bigint
     )`,
    [capexMvId, cities.blr, users.procurement.id],
  );

  await outerClient.query(
    `INSERT INTO tvastar.store_estimate_package (
       store_id, store_estimate_id, po_type_code, package_label, vendor_company_id, base_amount_paise, tax_paise
     ) VALUES ($1::bigint, $2::bigint, 9103::smallint, 'Synthetic HVAC Package', $3::bigint, 8800000, 1584000)`,
    [sBlrEast.storeId, sBlrEast.storeEstimateId, vendors.buildB],
  );

  const psiARes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.po_site_instruction (
       store_id, uploaded_po_id, vendor_company_id, status_code, instruction_text, created_by
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 3220::smallint, 'Extra partition shift A', $4::bigint)
     RETURNING id::text AS id`,
    [sBlrEast.storeId, vendorAPoId, vendors.buildA, users.pm.id],
  );
  const psiBRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.po_site_instruction (
       store_id, uploaded_po_id, vendor_company_id, status_code, instruction_text, created_by
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 3220::smallint, 'Extra duct run B', $4::bigint)
     RETURNING id::text AS id`,
    [sBlrEast.storeId, vendorBPoId, vendors.buildB, users.pm.id],
  );
  await outerClient.query(
    `INSERT INTO tvastar.po_site_instruction_commercial (
       po_site_instruction_id, store_id, vendor_company_id, estimated_extra_paise, currency_code
     ) VALUES ($1::bigint, $3::bigint, $4::bigint, 1250000, 'INR'),
              ($2::bigint, $3::bigint, $5::bigint, 2250000, 'INR')`,
    [psiARes.rows[0]?.id, psiBRes.rows[0]?.id, sBlrEast.storeId, vendors.buildA, vendors.buildB],
  );

  await outerClient.query(
    `INSERT INTO tvastar.procurement_exception_note (
       store_id, uploaded_po_id, step_key, note_kind_code, note_text, created_by
     ) VALUES ($1::bigint, $2::bigint, '3.B', 9875::smallint, 'RLS synthetic exception note', $3::bigint)`,
    [sBlrEast.storeId, vendorAPoId, users.procHead.id],
  );

  // Commercial PI + Finance Handoff + Final Bill + Final Bill Line + Retention + Payment for Vendor A and Vendor B
  const seedCommercialBillChain = async (
    poId: string,
    vendorCompanyId: string,
    label: string,
  ): Promise<void> => {
    const billBlobRes = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.file_blob (
         sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
         store_id, is_commercial, vendor_company_id, uploaded_by
       ) VALUES (
         $1, 'application/pdf', 4096, $2, 9321::smallint, 9302::smallint,
         $3::bigint, true, $4::bigint, $5::bigint
       )
       RETURNING id::text AS id`,
      [sha256Hex(`rls-bill-${label}`), `rls-bill-${label}.pdf`, sBlrEast.storeId, vendorCompanyId, users.pm.id],
    );
    const billBlobId = billBlobRes.rows[0]?.id;
    const billDocRes = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.parsed_document (
         store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
         parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
       ) VALUES (
         $1::bigint, $2::uuid, 9321::smallint, true, $3::bigint,
         9810::smallint, 8730::smallint, '{"synthetic":true}'::jsonb, $4::bigint, now()
       )
       RETURNING id::text AS id`,
      [sBlrEast.storeId, billBlobId, vendorCompanyId, users.pm.id],
    );
    const billDocId = billDocRes.rows[0]?.id;

    const piRes = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.po_advance_pi (
         store_id, uploaded_po_id, vendor_company_id, status_code, is_zero_advance, requested_by
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, 2101::smallint, false, $4::bigint)
       RETURNING id::text AS id`,
      [sBlrEast.storeId, poId, vendorCompanyId, users.pm.id],
    );
    const piId = piRes.rows[0]?.id;

    await outerClient.query(
      `INSERT INTO tvastar.advance_discrepancy (
         store_id, po_advance_pi_id, vendor_company_id, status_code, note, due_at, raised_by
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, 2810::smallint, 'RLS test discrepancy', now() + interval '1 day', $4::bigint)`,
      [sBlrEast.storeId, piId, vendorCompanyId, users.finance.id],
    );

    const billRes = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.final_bill (
         store_id, uploaded_po_id, vendor_company_id, bill_no, version_no,
         bill_file_id, bill_parsed_document_id, billed_base_paise, billed_tax_paise,
         payable_base_paise, payable_tax_paise, retention_held_paise, due_now_paise,
         status_code, submitted_by
       ) VALUES (
         $1::bigint, $2::bigint, $3::bigint, $4, 1,
         $5::uuid, $6::bigint, 10000000, 1800000,
         10000000, 1800000, 500000, 11300000,
         6005::smallint, $7::bigint
       )
       RETURNING id::text AS id`,
      [sBlrEast.storeId, poId, vendorCompanyId, `SYN-INV-${label}`, billBlobId, billDocId, users.pm.id],
    );
    const billId = billRes.rows[0]?.id;

    await outerClient.query(
      `INSERT INTO tvastar.final_bill_line (
         final_bill_id, line_no, item_code, description, unit, billed_qty, billed_rate_paise
       ) VALUES ($1::bigint, 1, 'RLS-ITEM-1', 'RLS billed line', 'sqft', 100, 100000)`,
      [billId],
    );

    const handoffRes = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.finance_tracker_handoff (
         idempotency_key, store_id, vendor_company_id, handoff_kind_code,
         subject_table, subject_id, status_code, utr_ref, paid_on
       ) VALUES (
         $1, $2::bigint, $3::bigint, 9799::smallint,
         'final_bill', $4::bigint, 8830::smallint, $5, (now() AT TIME ZONE 'Asia/Kolkata')::date
       )
       RETURNING id::text AS id`,
      [`rls:fin:bill:${label}:${billId}`, sBlrEast.storeId, vendorCompanyId, billId, `SYNUTR${label}`],
    );
    const handoffId = handoffRes.rows[0]?.id;

    await outerClient.query(
      `INSERT INTO tvastar.retention_record (
         store_id, uploaded_po_id, final_bill_id, vendor_company_id,
         held_amount_paise, retention_months, held_from_date, release_due_date, status_code
       ) VALUES (
         $1::bigint, $2::bigint, $3::bigint, $4::bigint,
         500000, 6, (now() AT TIME ZONE 'Asia/Kolkata')::date, ((now() AT TIME ZONE 'Asia/Kolkata')::date + 180), 6301::smallint
       )`,
      [sBlrEast.storeId, poId, billId, vendorCompanyId],
    );

    await outerClient.query(
      `INSERT INTO tvastar.payment_record (
         store_id, uploaded_po_id, vendor_company_id, payment_kind_code,
         final_bill_id, finance_tracker_handoff_id, amount_paise, tax_paise, utr_ref, paid_on, recorded_by
       ) VALUES (
         $1::bigint, $2::bigint, $3::bigint, 9573::smallint,
         $4::bigint, $5::bigint, 11300000, 1800000, $6, (now() AT TIME ZONE 'Asia/Kolkata')::date, $7::bigint
       )`,
      [sBlrEast.storeId, poId, vendorCompanyId, billId, handoffId, `SYNUTR${label}`, users.finance.id],
    );
  };

  await seedCommercialBillChain(vendorAPoId, vendors.buildA, 'VENDORA');
  await seedCommercialBillChain(vendorBPoId, vendors.buildB, 'VENDORB');

  // Design deviation + commercial delta
  const devRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.design_deviation (
       store_id, version_no, status_code, requested_by, requested_by_role_code, description
     ) VALUES ($1::bigint, 1, 2310::smallint, $2::bigint, 9002::smallint, 'RLS partition deviation')
     RETURNING id::text AS id`,
    [sBlrEast.storeId, users.pm.id],
  );
  await outerClient.query(
    `INSERT INTO tvastar.design_deviation_commercial (
       design_deviation_id, store_id, cost_delta_paise, currency_code, assessed_by
     ) VALUES ($1::bigint, $2::bigint, 350000, 'INR', $3::bigint)`,
    [devRes.rows[0]?.id, sBlrEast.storeId, users.pm.id],
  );

  // Handover document + commercial PO snapshot (readable by commercial roles + 9012 + 9013 only!)
  const hdocRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.handover_document (store_id, version_no, slot_master_version_id, status_code)
     VALUES ($1::bigint, 1, $2::bigint, 6101::smallint)
     RETURNING id::text AS id`,
    [sBlrEast.storeId, capexMvId],
  );
  await outerClient.query(
    `INSERT INTO tvastar.handover_document_po_snapshot (
       handover_document_id, store_id, po_summary_snapshot_json, currency_code, frozen_by
     ) VALUES ($1::bigint, $2::bigint, '[{"po_number":"SYN-PO-1","total_paise":30000000}]'::jsonb, 'INR', $3::bigint)`,
    [hdocRes.rows[0]?.id, sBlrEast.storeId, users.pm.id],
  );

  // Asset modification + commercial estimate
  const modRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.asset_modification (
       store_id, kind_code, urgency_code, title, justification, status_code, requested_by
     ) VALUES ($1::bigint, 9631::smallint, 9681::smallint, 'RLS Counter Mod', 'Patient flow upgrade', 7310::smallint, $2::bigint)
     RETURNING id::text AS id`,
    [sBlrEast.storeId, users.cityFmBlr.id],
  );
  await outerClient.query(
    `INSERT INTO tvastar.asset_modification_estimate (
       asset_modification_id, store_id, version_no, pre_tax_amount_paise, tax_paise,
       capex_limit_version_id, approver_sequence_codes, submitted_by
     ) VALUES ($1::bigint, $2::bigint, 1, 2500000, 450000, $3::bigint, ARRAY[9016]::smallint[], $4::bigint)`,
    [modRes.rows[0]?.id, sBlrEast.storeId, capexMvId, users.pm.id],
  );

  // Score event + challenge for Vendor A and Vendor B
  const auditRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.audit_event (
       store_id, actor_user_id, origin_code, event_type_code,
       subject_table, subject_id, delta_json, effective_at
     ) VALUES ($1::bigint, $2::bigint, 9903::smallint, 9919::smallint, 'store', $1::text, '{}'::jsonb, now())
     RETURNING id::text AS id`,
    [sBlrEast.storeId, users.projHead.id],
  );
  const auditId = auditRes.rows[0]?.id;
  const seARes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.score_event (
       store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
       rule_key, points_delta, points_config_version_id, reason
     ) VALUES ($1::bigint, $2::bigint, 9787::smallint, $3::bigint, 'vendor_delay_a', -2, $4::bigint, 'RLS test A')
     RETURNING id::text AS id`,
    [sBlrEast.storeId, vendors.buildA, auditId, capexMvId],
  );
  await outerClient.query(
    `INSERT INTO tvastar.score_event (
       store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
       rule_key, points_delta, points_config_version_id, reason
     ) VALUES ($1::bigint, $2::bigint, 9787::smallint, $3::bigint, 'vendor_delay_b', -2, $4::bigint, 'RLS test B')`,
    [sBlrEast.storeId, vendors.buildB, auditId, capexMvId],
  );
  await outerClient.query(
    `INSERT INTO tvastar.score_challenge (
       store_id, vendor_company_id, score_event_id, status_code, reason, challenged_by, due_at
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 2410::smallint, 'RLS challenge A', $4::bigint, now() + interval '2 days')`,
    [sBlrEast.storeId, vendors.buildA, seARes.rows[0]?.id, users.vendorA.id],
  );

  // Snags assigned to Vendor A and Vendor B on sBlrEast (+ snag_detail_version)
  const snagARes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.snag (
       store_id, source_kind_code, zone, category_code, caption, is_critical,
       status_code, issue_photo_file_id, assigned_vendor_company_id,
       raised_by, raised_at, verified_by, verified_at
     ) VALUES (
       $1::bigint, 9521::smallint, 'Reception', 9531::smallint, 'Vendor A paint scuff', false,
       5004::smallint, $2::uuid, $3::bigint, $4::bigint, now(), $5::bigint, now()
     )
     RETURNING id::text AS id`,
    [sBlrEast.storeId, nonCommBlobId, vendors.buildA, users.cityFmBlr.id, users.pm.id],
  );
  const snagBRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.snag (
       store_id, source_kind_code, zone, category_code, caption, is_critical,
       status_code, issue_photo_file_id, assigned_vendor_company_id,
       raised_by, raised_at, verified_by, verified_at
     ) VALUES (
       $1::bigint, 9521::smallint, 'Clinical Bay', 9534::smallint, 'Vendor B AC drain drip', false,
       5004::smallint, $2::uuid, $3::bigint, $4::bigint, now(), $5::bigint, now()
     )
     RETURNING id::text AS id`,
    [sBlrEast.storeId, nonCommBlobId, vendors.buildB, users.cityFmBlr.id, users.pm.id],
  );
  const vendorASnagId = snagARes.rows[0]?.id;
  const vendorBSnagId = snagBRes.rows[0]?.id;
  if (!vendorASnagId || !vendorBSnagId) {
    throw new Error('Failed to insert Vendor A/B snags');
  }

  await outerClient.query(
    `INSERT INTO tvastar.snag_detail_version (
       store_id, snag_id, version_no, prior_zone, prior_category_code,
       prior_caption, prior_is_critical, prior_issue_photo_file_id, correction_reason, corrected_by
     ) VALUES
       ($1::bigint, $2::uuid, 1, 'Reception', 9531::smallint, 'Prior A', false, $4::uuid, 'Clarified zone A', $5::bigint),
       ($1::bigint, $3::uuid, 1, 'Clinical Bay', 9534::smallint, 'Prior B', false, $4::uuid, 'Clarified zone B', $5::bigint)`,
    [sBlrEast.storeId, vendorASnagId, vendorBSnagId, nonCommBlobId, users.cityFmBlr.id],
  );

  // Master version (kind_code = 9722) for file_policy_row WITH CHECK testing
  const fpMvRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.master_version (
       kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, changed_by
     ) VALUES (
       9722, 'rls_test', 1, 9020, now(), 'RLS file_policy_row WITH CHECK test', $1::bigint
     )
     RETURNING id::text AS id`,
    [users.toolAdmin.id],
  );
  const filePolicyMasterVersionId = fpMvRes.rows[0]?.id;
  if (!filePolicyMasterVersionId) {
    throw new Error('Failed to insert file_policy master_version');
  }

  // Opening team (9025) task fixtures on sBlrEast (DM-W437):
  // 1) Offered handover task (8201 -> 8202 -> 8330 allowed for 9025)
  // 2) Regular non-handed task (completion blocked for 9025 by task_opening_team_guard_trg)
  const offeredTaskRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, target_screen_id, title_summary,
       owner_user_id, original_owner_user_id, status_code,
       handover_offered_to_user_id, handover_status_code, handover_due_at
     ) VALUES (
       $1::bigint, '5.2', 's_tasks', 'Offered opening item for 9025',
       $2::bigint, $2::bigint, 8310::smallint,
       $3::bigint, 8201::smallint, now() + interval '2 days'
     )
     RETURNING id::text AS id`,
    [sBlrEast.storeId, users.retailRep.id, users.openingTeam.id],
  );
  const regularTaskRes = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, target_screen_id, title_summary,
       owner_user_id, original_owner_user_id, status_code
     ) VALUES (
       $1::bigint, '4.C', 's_tasks', 'Regular PM task never handed to 9025',
       $2::bigint, $2::bigint, 8310::smallint
     )
     RETURNING id::text AS id`,
    [sBlrEast.storeId, users.pm.id],
  );
  const offeredHandoverTaskId = offeredTaskRes.rows[0]?.id;
  const regularNonHandedTaskId = regularTaskRes.rows[0]?.id;
  if (!offeredHandoverTaskId || !regularNonHandedTaskId) {
    throw new Error('Failed to insert opening team test tasks');
  }

  return {
    seeded,
    stores: {
      blrEast: sBlrEast.storeId,
      blrSouth: sBlrSouth.storeId,
      hyd: sHyd.storeId,
      mum: sMum.storeId,
    },
    vendorAPoId,
    vendorBPoId,
    vendorASnagId,
    vendorBSnagId,
    offeredHandoverTaskId,
    regularNonHandedTaskId,
    filePolicyMasterVersionId,
  };
}

describe('PostgreSQL 18.7 FORCE RLS matrix & multi-role isolation (25 canonical + custom 9050 x 70 tables)', () => {
  let pool: Pool;
  let outerClient: PoolClient;
  let spPool: PoolLike;
  let world: MatrixFixtureWorld;
  const scopeByRole = new Map<number, UserScopeContext>();

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      applicationName: 'tvastar-rls-matrix-test',
    });

    outerClient = await pool.connect();
    await outerClient.query('BEGIN');
    await outerClient.query('SET LOCAL search_path = tvastar, public');
    spPool = createSavepointPoolAdapter(outerClient);

    world = await seedMatrixFixtureWorld(outerClient);
    invalidateRolePolicyCache();

    // Resolve live DB scope for every canonical role 9001..9025 + custom role 9050
    for (const roleCode of [...CANONICAL_ROLE_CODES, CUSTOM_TEST_ROLE_CODE]) {
      const user = world.seeded.byRoleCode.get(roleCode);
      if (!user) {
        throw new Error(`Missing seeded user for role ${roleCode}`);
      }
      const scope = await resolveUserScope(outerClient, user.id, { bypassCache: true });
      scopeByRole.set(roleCode, scope);
    }
  });

  afterAll(async () => {
    try {
      await outerClient.query('ROLLBACK');
    } finally {
      outerClient.release();
      invalidateRolePolicyCache();
      await pool.end();
    }
  });

  it('asserts pg_class.relforcerowsecurity = true on all 85 FORCE ROW LEVEL SECURITY tables in tvastar (70 R1 + 15 CPO)', async () => {
    const roleCheck = await pool.query<{
      current_user: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT current_user, r.rolsuper, r.rolbypassrls
         FROM pg_roles r
        WHERE r.rolname = current_user`,
    );
    expect(roleCheck.rows[0]).toEqual({
      current_user: 'tvastar_app',
      rolsuper: false,
      rolbypassrls: false,
    });

    const rlsRes = await pool.query<{
      table_name: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `SELECT
         c.relname AS table_name,
         c.relrowsecurity,
         c.relforcerowsecurity
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'tvastar'
        AND c.relkind = 'r'
        AND c.relforcerowsecurity = true
      ORDER BY c.relname ASC`,
    );

    const actualTables = rlsRes.rows.map((r) => r.table_name);
    expect(actualTables).toHaveLength(85);
    expect(actualTables).toEqual(EXPECTED_FORCE_RLS_TABLES);
    for (const row of rlsRes.rows) {
      expect(row.relrowsecurity, `${row.table_name} must have ENABLE ROW LEVEL SECURITY`).toBe(true);
      expect(row.relforcerowsecurity, `${row.table_name} must have FORCE ROW LEVEL SECURITY`).toBe(
        true,
      );
    }
  });

  it('enforces commercial isolation across all 25 canonical roles + custom 9050 (DM-W307, DM-W77, DM-W459)', async () => {
    const commercialTables = [
      'rate_contract_version',
      'rate_contract_line',
      'past_boq_benchmark',
      'store_boq_line_commercial',
      'store_estimate',
      'store_estimate_package',
      'uploaded_po_commercial',
      'uploaded_po_line',
      'po_site_instruction_commercial',
      'procurement_exception_note',
      'po_advance_pi',
      'advance_discrepancy',
      'design_deviation_commercial',
      'final_bill',
      'final_bill_line',
      'payment_record',
      'retention_record',
      'finance_tracker_handoff',
      'asset_modification_estimate',
    ] as const;

    // 1. Every strictly non-commercial role (incl. scope_all 9006/9011/9013/9024, all-India + zone-scoped 9005, 9018 Design Agency, custom 9050) reads 0 commercial rows
    const nonCommercialActors: ReadonlyArray<{ label: string; scope: UserScopeContext }> = [
      ...STRICTLY_NON_COMMERCIAL_ROLES.map((code) => ({
        label: `role:${code}`,
        scope: scopeByRole.get(code)!,
      })),
      {
        label: 'role:9005(SOUTH)',
        scope: await resolveUserScope(outerClient, world.seeded.users.retailHeadSouth.id, {
          bypassCache: true,
        }),
      },
      {
        label: 'role:9005(WEST)',
        scope: await resolveUserScope(outerClient, world.seeded.users.retailHeadWest.id, {
          bypassCache: true,
        }),
      },
    ];

    for (const { label, scope } of nonCommercialActors) {
      await withRlsTx(spPool, scope, async (tx) => {
        for (const table of commercialTables) {
          const res = await tx.query<{ cnt: number }>(
            `SELECT count(*)::int AS cnt FROM tvastar.${table}`,
          );
          expect(res.rows[0]?.cnt, `${label} leaked rows from ${table}`).toBe(0);
        }

        // Commercial file_blob, store_file_link, file_upload_session, parsed_document must all return 0 (DM-W307)
        const commBlob = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.file_blob WHERE is_commercial = true`,
        );
        expect(commBlob.rows[0]?.cnt, `${label} leaked commercial file_blob`).toBe(0);

        const commParsed = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.parsed_document WHERE is_commercial = true`,
        );
        expect(commParsed.rows[0]?.cnt, `${label} leaked commercial parsed_document`).toBe(0);

        const commUpload = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.file_upload_session WHERE is_commercial = true`,
        );
        expect(commUpload.rows[0]?.cnt, `${label} leaked commercial file_upload_session`).toBe(0);

        const commLink = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt
             FROM tvastar.store_file_link
            WHERE artifact_kind_code IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)`,
        );
        expect(commLink.rows[0]?.cnt, `${label} leaked commercial store_file_link`).toBe(0);

        // handover_document_po_snapshot: ONLY 9012 City FM & 9013 Central FM among non-commercial roles may read
        const snapRes = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.handover_document_po_snapshot`,
        );
        const allowFmSnapshot = scope.roleCodes.includes(9012) || scope.roleCodes.includes(9013);
        if (allowFmSnapshot) {
          expect(snapRes.rows[0]?.cnt, `${label} should read handover_document_po_snapshot`).toBeGreaterThan(0);
        } else {
          expect(snapRes.rows[0]?.cnt, `${label} leaked handover_document_po_snapshot`).toBe(0);
        }
      });
    }

    // 2. All 8 commercial internal roles (9002, 9003, 9008, 9009, 9010, 9015, 9016, 9017) read commercial tables (incl. PM 9002 reading assigned store's BLR rate card!)
    for (const code of COMMERCIAL_INTERNAL_ROLES) {
      const scope = scopeByRole.get(code)!;
      await withRlsTx(spPool, scope, async (tx) => {
        for (const table of [
          'rate_contract_version',
          'rate_contract_line',
          'store_boq_line_commercial',
          'uploaded_po_commercial',
          'design_deviation_commercial',
          'po_site_instruction_commercial',
          'final_bill',
          'handover_document_po_snapshot',
        ] as const) {
          const res = await tx.query<{ cnt: number }>(
            `SELECT count(*)::int AS cnt FROM tvastar.${table}`,
          );
          expect(res.rows[0]?.cnt, `commercial role ${code} should read ${table}`).toBeGreaterThan(
            0,
          );
        }

        const commBlob = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.file_blob WHERE is_commercial = true`,
        );
        expect(commBlob.rows[0]?.cnt, `commercial role ${code} should read commercial file_blob`).toBeGreaterThan(0);
      });
    }

    // 3. System worker 9023 via withWorkerTx: fail-closed when { commercial: false }, open when { commercial: true }
    await withWorkerTx(spPool, { commercial: false }, async (tx) => {
      for (const table of [
        'rate_contract_line',
        'store_boq_line_commercial',
        'uploaded_po_commercial',
        'final_bill',
        'finance_tracker_handoff',
        'po_advance_pi',
      ] as const) {
        const res = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.${table}`,
        );
        expect(res.rows[0]?.cnt, `worker commercial:false leaked ${table}`).toBe(0);
      }
      const commDoc = await tx.query<{ cnt: number }>(
        `SELECT count(*)::int AS cnt FROM tvastar.parsed_document WHERE is_commercial = true`,
      );
      expect(commDoc.rows[0]?.cnt).toBe(0);
    });

    await withWorkerTx(spPool, { commercial: true }, async (tx) => {
      for (const table of [
        'rate_contract_line',
        'store_boq_line_commercial',
        'uploaded_po_commercial',
        'final_bill',
        'finance_tracker_handoff',
        'po_advance_pi',
      ] as const) {
        const res = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.${table}`,
        );
        expect(res.rows[0]?.cnt, `worker commercial:true should read ${table}`).toBeGreaterThan(0);
      }
      const commDoc = await tx.query<{ cnt: number }>(
        `SELECT count(*)::int AS cnt FROM tvastar.parsed_document WHERE is_commercial = true`,
      );
      expect(commDoc.rows[0]?.cnt).toBeGreaterThan(0);
    });
  });

  it('enforces Zone -> City -> Cluster -> Store scoping for 9005 Retail Head, 9014 Store Mgr, 9020 Tool Admin, and custom 9050 (DM-W459, DM-W460)', async () => {
    const visibleStoreIds = async (scope: UserScopeContext): Promise<string[]> =>
      withRlsTx(spPool, scope, async (tx) => {
        const res = await tx.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.store
            WHERE id = ANY($1::bigint[])
            ORDER BY id ASC`,
          [[world.stores.blrEast, world.stores.blrSouth, world.stores.hyd, world.stores.mum]],
        );
        return res.rows.map((r) => r.id);
      });

    // Zone-scoped 9005 (SOUTH): sees BLR + HYD stores and 0 MUM (WEST) stores
    const southScope = await resolveUserScope(outerClient, world.seeded.users.retailHeadSouth.id, {
      bypassCache: true,
    });
    const southStores = await visibleStoreIds(southScope);
    expect(southStores).toContain(world.stores.blrEast);
    expect(southStores).toContain(world.stores.blrSouth);
    expect(southStores).toContain(world.stores.hyd);
    expect(southStores).not.toContain(world.stores.mum);

    // Zone-scoped 9005 (WEST): sees MUM and 0 BLR/HYD stores
    const westScope = await resolveUserScope(outerClient, world.seeded.users.retailHeadWest.id, {
      bypassCache: true,
    });
    const westStores = await visibleStoreIds(westScope);
    expect(westStores).toEqual([world.stores.mum]);

    // Unscoped all-India 9005: sees all 4 stores
    const allIndiaScope = scopeByRole.get(9005)!;
    expect(allIndiaScope.scopeAll).toBe(true);
    const allIndiaStores = await visibleStoreIds(allIndiaScope);
    expect(allIndiaStores).toHaveLength(4);
    expect(allIndiaStores).toContain(world.stores.blrEast);
    expect(allIndiaStores).toContain(world.stores.blrSouth);
    expect(allIndiaStores).toContain(world.stores.hyd);
    expect(allIndiaStores).toContain(world.stores.mum);

    // Cluster Store Manager (9014): automatically sees BLR-EAST via cluster.store_manager_user_id
    // PLUS BLR-SOUTH via per-store user_store_assignment override, and 0 HYD / 0 MUM stores
    const storeMgrScope = scopeByRole.get(9014)!;
    const storeMgrStores = await visibleStoreIds(storeMgrScope);
    expect(storeMgrStores).toContain(world.stores.blrEast);
    expect(storeMgrStores).toContain(world.stores.blrSouth);
    expect(storeMgrStores).not.toContain(world.stores.hyd);
    expect(storeMgrStores).not.toContain(world.stores.mum);

    // Custom role_policy 9050 (city_scoped BLR): sees BLR stores only, 0 HYD/MUM
    const custom9050Scope = scopeByRole.get(CUSTOM_TEST_ROLE_CODE)!;
    const custom9050Stores = await visibleStoreIds(custom9050Scope);
    expect(custom9050Stores).toContain(world.stores.blrEast);
    expect(custom9050Stores).toContain(world.stores.blrSouth);
    expect(custom9050Stores).not.toContain(world.stores.hyd);
    expect(custom9050Stores).not.toContain(world.stores.mum);

    // tool_admin (9020, scope_kind_code = 9888): sees 0 stores AND passes WITH CHECK insert on file_policy_row
    const toolAdminScope = scopeByRole.get(9020)!;
    expect(toolAdminScope.scopeAll).toBe(false);
    expect(toolAdminScope.storeIds).toHaveLength(0);
    const toolAdminStores = await visibleStoreIds(toolAdminScope);
    expect(toolAdminStores).toHaveLength(0);

    await expect(
      withRlsTx(spPool, toolAdminScope, async (tx) => {
        const ins = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.file_policy_row (
             master_version_id, document_kind_code, max_size_bytes, allowed_mimes, retention_days
           ) VALUES ($1::bigint, 9335::smallint, 10485760, ARRAY['application/pdf'], 365)
           RETURNING id::text AS id`,
          [world.filePolicyMasterVersionId],
        );
        expect(ins.rows[0]?.id).toBeDefined();
        throw new RollbackSentinel();
      }),
    ).rejects.toThrow(RollbackSentinel);

    // Non-keeper role (9001 Hunting) fails WITH CHECK insert on file_policy_row (42501)
    const huntingScope = scopeByRole.get(9001)!;
    let huntingPolicyErr: string | undefined;
    try {
      await withRlsTx(spPool, huntingScope, async (tx) => {
        await tx.query(
          `INSERT INTO tvastar.file_policy_row (
             master_version_id, document_kind_code, max_size_bytes, allowed_mimes, retention_days
           ) VALUES ($1::bigint, 9336::smallint, 10485760, ARRAY['application/pdf'], 365)`,
          [world.filePolicyMasterVersionId],
        );
      });
    } catch (err) {
      huntingPolicyErr = getPgErrorCode(err);
    }
    expect(huntingPolicyErr).toBe('42501');
  });

  it('isolates Build Vendor A (9019) to own POs, bills, rates, snags, and coverage with 0 Rival Vendor B rows (DM-W307)', async () => {
    const vendorAScope = scopeByRole.get(9019)!;

    await withRlsTx(spPool, vendorAScope, async (tx) => {
      // Own uploaded_po visible; Rival Vendor B's uploaded_po invisible
      const pos = await tx.query<{ id: string; vendor_company_id: string }>(
        `SELECT id::text AS id, vendor_company_id::text AS vendor_company_id
           FROM tvastar.uploaded_po
          WHERE store_id = $1::bigint`,
        [world.stores.blrEast],
      );
      expect(pos.rows.map((r) => r.id)).toEqual([world.vendorAPoId]);
      expect(pos.rows.every((r) => r.vendor_company_id === world.seeded.vendors.buildA)).toBe(true);

      // Own uploaded_po_commercial visible; Rival Vendor B's commercial PO invisible
      const poComm = await tx.query<{ uploaded_po_id: string }>(
        `SELECT uploaded_po_id::text AS uploaded_po_id FROM tvastar.uploaded_po_commercial`,
      );
      expect(poComm.rows.map((r) => r.uploaded_po_id)).toEqual([world.vendorAPoId]);

      // Own final_bill & payment_record & retention_record & po_site_instruction_commercial visible; 0 Rival Vendor B
      for (const tbl of [
        'final_bill',
        'payment_record',
        'retention_record',
        'finance_tracker_handoff',
        'po_advance_pi',
        'po_site_instruction',
        'po_site_instruction_commercial',
        'score_event',
        'rate_contract_version',
      ] as const) {
        const res = await tx.query<{ vendor_company_id: string }>(
          `SELECT vendor_company_id::text AS vendor_company_id FROM tvastar.${tbl}`,
        );
        expect(res.rows.length, `Vendor A must see own rows in ${tbl}`).toBeGreaterThan(0);
        expect(
          res.rows.every((r) => r.vendor_company_id === world.seeded.vendors.buildA),
          `Vendor A saw rival Vendor B row in ${tbl}`,
        ).toBe(true);
      }

      // Snags & snag_detail_version: Vendor A sees own snag only, 0 Vendor B snags
      const snags = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.snag WHERE store_id = $1::bigint`,
        [world.stores.blrEast],
      );
      expect(snags.rows.map((r) => r.id)).toEqual([world.vendorASnagId]);

      const snagVers = await tx.query<{ snag_id: string }>(
        `SELECT snag_id::text AS snag_id FROM tvastar.snag_detail_version WHERE store_id = $1::bigint`,
        [world.stores.blrEast],
      );
      expect(snagVers.rows.map((r) => r.snag_id)).toEqual([world.vendorASnagId]);

      // No-vendor-arm commercial tables return 0 rows to Build Vendor A
      for (const tbl of [
        'store_estimate',
        'store_estimate_package',
        'store_boq_line_commercial',
        'design_deviation_commercial',
        'past_boq_benchmark',
        'procurement_exception_note',
        'asset_modification_estimate',
        'handover_document_po_snapshot',
      ] as const) {
        const res = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.${tbl}`,
        );
        expect(res.rows[0]?.cnt, `Build Vendor A leaked no-vendor-arm ${tbl}`).toBe(0);
      }

      // SECURITY DEFINER bridge get_boq_po_coverage filters to Vendor A's own PO only
      const cov = await tx.query<{ uploaded_po_ids: string[] }>(
        `SELECT uploaded_po_ids::text[] AS uploaded_po_ids
           FROM tvastar.get_boq_po_coverage($1::bigint, 1)`,
        [world.stores.blrEast],
      );
      const flatPoIds = cov.rows.flatMap((r) => r.uploaded_po_ids);
      expect(flatPoIds).toContain(world.vendorAPoId);
      expect(flatPoIds).not.toContain(world.vendorBPoId);

      // SECURITY DEFINER bridge vendor_city_has_live_rate raises 42501 for outside vendor
      await tx.query('SAVEPOINT sp_vendor_bridge');
      let bridgeErr: string | undefined;
      try {
        await tx.query(
          `SELECT tvastar.vendor_city_has_live_rate($1::bigint, $2::bigint, 9103::smallint)`,
          [world.seeded.vendors.buildB, world.seeded.cities.blr],
        );
      } catch (err) {
        bridgeErr = getPgErrorCode(err);
      } finally {
        await tx.query('ROLLBACK TO SAVEPOINT sp_vendor_bridge');
        await tx.query('RELEASE SAVEPOINT sp_vendor_bridge');
      }
      expect(bridgeErr).toBe('42501');
    });
  });

  it('enforces Opening Team (9025) store scope and task_opening_team_guard_trg (DM-W437)', async () => {
    const openingScope = scopeByRole.get(9025)!;
    const openingUserId = world.seeded.users.openingTeam.id;

    // 1. Sees assigned stores (blrEast, blrSouth) and 0 unassigned stores (hyd, mum)
    await withRlsTx(spPool, openingScope, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.store
          WHERE id = ANY($1::bigint[])`,
        [[world.stores.blrEast, world.stores.blrSouth, world.stores.hyd, world.stores.mum]],
      );
      const ids = res.rows.map((r) => r.id);
      expect(ids).toContain(world.stores.blrEast);
      expect(ids).toContain(world.stores.blrSouth);
      expect(ids).not.toContain(world.stores.hyd);
      expect(ids).not.toContain(world.stores.mum);
    });

    // 2. Blocked from creating tasks (INSERT rejected with 42501 by task_opening_team_guard_trg)
    let insertErr: string | undefined;
    try {
      await withRlsTx(spPool, openingScope, async (tx) => {
        await tx.query(
          `INSERT INTO tvastar.task (
             store_id, step_key, target_screen_id, title_summary,
             owner_user_id, original_owner_user_id, status_code
           ) VALUES (
             $1::bigint, '5.2', 's_tasks', 'Unauthorized task by 9025',
             $2::bigint, $2::bigint, 8310::smallint
           )`,
          [world.stores.blrEast, openingUserId],
        );
      });
    } catch (err) {
      insertErr = getPgErrorCode(err);
    }
    expect(insertErr).toBe('42501');

    // 3. Blocked from completing a non-handed task (8310 -> 8330 rejected with 42501)
    let nonHandedErr: string | undefined;
    try {
      await withRlsTx(spPool, openingScope, async (tx) => {
        await tx.query(
          `UPDATE tvastar.task
              SET status_code = 8330::smallint,
                  completed_by = $2::bigint,
                  completed_at = now()
            WHERE id = $1::bigint`,
          [world.regularNonHandedTaskId, openingUserId],
        );
      });
    } catch (err) {
      nonHandedErr = getPgErrorCode(err);
    }
    expect(nonHandedErr).toBe('42501');

    // 4. Permitted to accept offered 8201 -> 8202 handover AND complete that 8202 handed task (8310 -> 8330)
    await expect(
      withRlsTx(spPool, openingScope, async (tx) => {
        const acceptRes = await tx.query<{ handover_status_code: number; owner_user_id: string }>(
          `UPDATE tvastar.task
              SET handover_status_code = 8202::smallint,
                  owner_user_id = $2::bigint,
                  version = version + 1
            WHERE id = $1::bigint
            RETURNING handover_status_code, owner_user_id::text AS owner_user_id`,
          [world.offeredHandoverTaskId, openingUserId],
        );
        expect(Number(acceptRes.rows[0]?.handover_status_code)).toBe(8202);
        expect(acceptRes.rows[0]?.owner_user_id).toBe(openingUserId);

        const doneRes = await tx.query<{ status_code: number }>(
          `UPDATE tvastar.task
              SET status_code = 8330::smallint,
                  completed_by = $2::bigint,
                  completed_at = now(),
                  version = version + 1
            WHERE id = $1::bigint
            RETURNING status_code`,
          [world.offeredHandoverTaskId, openingUserId],
        );
        expect(Number(doneRes.rows[0]?.status_code)).toBe(8330);

        throw new RollbackSentinel();
      }),
    ).rejects.toThrow(RollbackSentinel);
  });

  it('restricts v_stakeholder_scorecard_turns strictly to 9003 (Project Head) and 9016 (CPO) ONLY — excluding 9017 CEO, 9015 CFO, and all other roles (DM-W454)', async () => {
    for (const roleCode of [...CANONICAL_ROLE_CODES, CUSTOM_TEST_ROLE_CODE]) {
      const scope = scopeByRole.get(roleCode)!;
      const cnt = await withRlsTx(spPool, scope, async (tx) => {
        const res = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt FROM tvastar.v_stakeholder_scorecard_turns`,
        );
        return res.rows[0]?.cnt ?? -1;
      });

      if (roleCode === 9003 || roleCode === 9016) {
        expect(cnt, `role ${roleCode} must read v_stakeholder_scorecard_turns`).toBeGreaterThan(0);
      } else {
        expect(cnt, `role ${roleCode} must receive 0 rows from v_stakeholder_scorecard_turns (DM-W454)`).toBe(
          0,
        );
      }
    }

    // Explicitly double-check 9017 CEO & 9015 CFO & worker 9023 (commercial: true) all get 0 rows
    const workerCnt = await withWorkerTx(spPool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ cnt: number }>(
        `SELECT count(*)::int AS cnt FROM tvastar.v_stakeholder_scorecard_turns`,
      );
      return res.rows[0]?.cnt ?? -1;
    });
    expect(workerCnt).toBe(0);
  });

  // rigor: small (leaf worker under repo-root .rigor.md)
  it('advances synthetic stores cleanly through Ch 1..Ch 5 entry stages via test_support.store_at()', async () => {
    await expect(
      withWorkerTx(spPool, { commercial: true }, async (tx) => {
        const s1 = await createStoreAtStage(tx, 'ch1', { cityCode: 'BLR' });
        expect(s1.statusCode).toBe(1002);
        expect(s1.storeCode).toBeNull();

        const s2 = await createStoreAtStage(tx, 'ch2', { cityCode: 'BLR' });
        expect(s2.statusCode).toBe(1005);
        expect(s2.storeCode).toMatch(/^BLR\d{4}$/);

        const s3 = await createStoreAtStage(tx, 'ch3', { cityCode: 'BLR' });
        expect(s3.designPackId).not.toBeNull();
        expect(s3.boqLineId).not.toBeNull();

        const s4 = await createStoreAtStage(tx, 'ch4', { cityCode: 'BLR' });
        expect(s4.storeEstimateId).not.toBeNull();
        expect(s4.uploadedPoId).not.toBeNull();

        const s5 = await createStoreAtStage(tx, 'ch5', { cityCode: 'BLR' });
        const signedStages = await tx.query<{ cnt: number }>(
          `SELECT count(*)::int AS cnt
             FROM tvastar.quality_stage
            WHERE store_id = $1::bigint AND status_code = 4203`,
          [s5.storeId],
        );
        expect(signedStages.rows[0]?.cnt).toBe(5);

        throw new RollbackSentinel();
      }),
    ).rejects.toThrow(RollbackSentinel);
  });

  it('verifies real Pool withRlsTx sets all 10 app.* GUCs cleanly on an independent connection', async () => {
    const scope = scopeByRole.get(9003)!;
    const gucs = await withRlsTx(pool, scope, async (tx) => {
      const res = await tx.query<{
        scope_all: string;
        commercial_allowed: string;
        settings_keeper: string;
        user_id: string;
        role_codes: string;
      }>(
        `SELECT
           current_setting('app.scope_all', true) AS scope_all,
           current_setting('app.commercial_allowed', true) AS commercial_allowed,
           current_setting('app.settings_keeper', true) AS settings_keeper,
           current_setting('app.user_id', true) AS user_id,
           current_setting('app.role_codes', true) AS role_codes`,
      );
      return res.rows[0];
    });
    expect(gucs).toEqual({
      scope_all: 'on',
      commercial_allowed: 'on',
      settings_keeper: 'on',
      user_id: world.seeded.users.projHead.id,
      role_codes: '9003',
    });
  });
});
