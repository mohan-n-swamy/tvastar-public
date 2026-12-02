// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * C06 — Smart 3D/BOQ intake, guest floor kiosk, 76-item SOS walk, My Issues, promise escalation,
 * fix confirmation & reopen (016-tvastra-cpo-ticketing, CPO-03/04/07/08/14, DMW-188..190, R07..R11).
 *
 * Contracts honoured here (verified against the real C02 schema + C01 core):
 *   - Every authenticated route resolves identity via `resolveRequestIdentity(req, deps)` and runs under
 *     `withRlsTx(pool, toRlsScope(identity), ...)` (writes via `runIdempotentWrite`).
 *   - Policy clocks come only from the pure `deriveCpoPolicyClocks`; no AI import, no averaging aggregate, no role maps (E12, A1).
 *   - Allowed actions are DB-driven (`role_policy.allowed_actions`, DMW-459).
 *   - Audit deltas use only allowlisted top-level keys (`meta`, `before`, `after`, `reason_code`); free text is
 *     never written to `audit_event` (E19).
 *   - Issue state moves (7440->7450/7420, 7460->7470) go through `executeStateTransition` (role + guard registry).
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  AppError,
  CPO_INTAKE_SOURCE,
  CPO_ISSUE_LINK_KIND,
  deriveCpoPolicyClocks,
  resolveStore3dBoqDlpContext,
  type DerivedCpoPolicyClocks,
  type ResolvedStore3dBoqDlpContext,
  type WriteReceipt,
} from '@tvastar/core';
import { BigIntIdSchema, UuidV7Schema } from '@tvastar/contracts';
import {
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  withRlsTx,
  withWorkerTx,
} from '@tvastar/db';
import { replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  fetchStateAlias,
  mapTransitionErrorToAppError,
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import { enqueueNotifications, loadActiveMasterVersion } from '../settings/settings-helpers.js';

// ---------------------------------------------------------------------------
// Schemas (C06 §1; zone 3610..3670, trade 3710..3790, affected 5910..5924, extent 5981..5983)
// ---------------------------------------------------------------------------

const Extent = z.union([z.literal(5981), z.literal(5982), z.literal(5983)]);

const CreateIssueBodySchema = z
  .object({
    store_id: BigIntIdSchema,
    intake_source_code: z.union([z.literal(4610), z.literal(4620)]).default(4610),
    walkthrough_photo_pair_id: UuidV7Schema.nullable().optional(),
    zone_3d_code: z.number().int().min(3610).max(3670),
    pin_x_bp: z.number().int().min(0).max(10000).nullable().optional(),
    pin_y_bp: z.number().int().min(0).max(10000).nullable().optional(),
    store_boq_line_id: BigIntIdSchema.nullable().optional(),
    asset_id: BigIntIdSchema.nullable().optional(),
    trade_code: z.number().int().min(3710).max(3790),
    component_id: BigIntIdSchema,
    fault_id: BigIntIdSchema,
    affected_code: z.number().int().min(5910).max(5924),
    extent_code: Extent,
    safety_risk: z.boolean(),
    note_text: z.string().trim().max(240).default(''),
    photo_file_ids: z.array(UuidV7Schema).max(3).default([]),
    idempotency_key: UuidV7Schema,
  })
  .strict();

const GuestFloorIssueBodySchema = CreateIssueBodySchema.omit({ intake_source_code: true })
  .extend({
    store_qr_token: z.string().trim().min(16).max(256),
    reporter_email_ci: z.string().trim().email().max(180),
    website_url_honeypot: z.string().max(0).default(''),
  })
  .strict();

const SosWalkBodySchema = z
  .object({
    store_id: BigIntIdSchema,
    idempotency_key: UuidV7Schema,
    checked_item_codes: z.array(z.string().trim().min(1).max(160)).min(1).max(76),
    category_photo_file_ids: z.record(z.string(), z.array(UuidV7Schema).max(3)).default({}),
    category_notes: z.record(z.string(), z.string().trim().max(240)).default({}),
  })
  .strict();

const ReportBodySchema = z
  .object({
    idempotency_key: UuidV7Schema,
    safety_risk: z.boolean().default(false),
    note_text: z.string().trim().max(500).default(''),
    photo_file_ids: z.array(UuidV7Schema).max(3).default([]),
    is_component_level_match: z.boolean().default(false),
  })
  .strict();

const ConfirmFixBodySchema = z
  .object({
    accepted: z.boolean(),
    reason: z.string().trim().max(500).optional(),
    expected_version: z.number().int().positive(),
  })
  .strict();

const ReopenBodySchema = z
  .object({
    reason: z.string().trim().min(5).max(500),
    photo_file_ids: z.array(UuidV7Schema).max(3).default([]),
    expected_version: z.number().int().positive(),
  })
  .strict();

const StoreParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();
const IssueParamsSchema = z.object({ issueId: BigIntIdSchema }).strict();
const IntakeOptionsQuerySchema = z
  .object({ storeId: BigIntIdSchema, assetId: BigIntIdSchema.optional() })
  .strict();
const DuplicatesQuerySchema = z
  .object({
    storeId: BigIntIdSchema,
    componentId: BigIntIdSchema,
    faultId: BigIntIdSchema,
    assetId: BigIntIdSchema.optional(),
  })
  .strict();
const SosTemplateQuerySchema = z.object({ storeId: BigIntIdSchema }).strict();
const MineQuerySchema = z
  .object({ scope: z.enum(['mine', 'store']).default('store'), storeId: BigIntIdSchema.optional() })
  .strict();

function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

const OPEN_ISSUE_STATUSES = [7410, 7420, 7430, 7440, 7450, 7470] as const;
/** Terminal / pre-intake store statuses (1006 rejected, 1008 cancelled, 1009 closed) never accept facility intake. */
const NON_OPERATING_STORE_STATUSES = [1006, 1008, 1009] as const;
const SITE_KIND_BIT: Readonly<Record<number, number>> = { 4710: 1, 4720: 2, 4730: 4, 4740: 8 };
const SOS_CATEGORY_MAX_ITEMS = 76;
const GUEST_EMAIL_HOURLY_LIMIT = 10;
const GUEST_IP_HOURLY_LIMIT = 40;

function receipt(auditId: string, version: number, now: Date): WriteReceipt {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version: Math.max(1, version), next_holder: null };
}

// ---------------------------------------------------------------------------
// Shared scoring + 3D/BOQ/DLP spine (exported: Ch 7 promotion reuses it)
// ---------------------------------------------------------------------------

export interface CpoIssueScoreInput {
  readonly storeId: string;
  readonly tradeCode: number;
  readonly componentId: string;
  readonly faultId: string;
  readonly affectedCode: number;
  readonly extentCode: number;
  readonly safetyRisk: boolean;
  readonly zone3dCode: number;
  readonly storeBoqLineId?: string | null;
  readonly walkthroughPhotoPairId?: string | null;
  readonly pinXBp?: number | null;
  readonly pinYBp?: number | null;
  readonly assetId?: string | null;
  readonly now: Date;
}

export interface CpoIssueScore {
  readonly scored: DerivedCpoPolicyClocks;
  readonly spine: ResolvedStore3dBoqDlpContext;
  readonly policyMasterVersionId: string;
}

export async function scoreCpoIssue(tx: PoolClient, input: CpoIssueScoreInput): Promise<CpoIssueScore> {
  const storeRes = await tx.query<{ site_kind_code: number; status_code: number }>(
    `SELECT site_kind_code, status_code FROM tvastar.store WHERE id = $1::bigint`,
    [input.storeId],
  );
  const store = storeRes.rows[0];
  if (!store) throw new AppError('NOT_FOUND', 'Store not found in caller scope.');
  if ((NON_OPERATING_STORE_STATUSES as readonly number[]).includes(store.status_code)) {
    throw new AppError('ILLEGAL_TRANSITION', 'Facility issues cannot be raised on a rejected, cancelled or closed store.');
  }

  const compRes = await tx.query<{
    id: string; component_name: string; trade_code: number; boq_package_code: number; build_po_type_code: number;
    asset_category_code: number | null; default_zone_3d_code: number; catalogue_code_prefix: string | null;
    checks_dlp_retention: boolean; checks_asset_warranty: boolean; site_exclusion_mask: number;
  }>(
    `SELECT id::text AS id, component_name, trade_code, boq_package_code, build_po_type_code, asset_category_code,
            default_zone_3d_code, catalogue_code_prefix, checks_dlp_retention, checks_asset_warranty, site_exclusion_mask
       FROM tvastar.cpo_component WHERE id = $1::bigint AND active = true`,
    [input.componentId],
  );
  const comp = compRes.rows[0];
  if (!comp) throw new AppError('NOT_FOUND', 'Active taxonomy component not found.');
  if (((SITE_KIND_BIT[store.site_kind_code] ?? 0) & comp.site_exclusion_mask) !== 0) {
    throw new AppError('VALIDATION_FAILED', 'This component is not applicable to the store site kind.');
  }
  const faultRes = await tx.query<{ fault_name: string }>(
    `SELECT fault_name FROM tvastar.cpo_fault WHERE id = $1::bigint AND active = true`,
    [input.faultId],
  );
  const fault = faultRes.rows[0];
  if (!fault) throw new AppError('NOT_FOUND', 'Active taxonomy fault not found.');

  const version = await loadActiveMasterVersion(tx, 9755);
  if (!version) throw new AppError('GUARD_FAILED', 'No active List 61 policy matrix version is in force.');
  const rulesRes = await tx.query(
    `SELECT pmr.* FROM tvastar.cpo_policy_matrix_row pmr
      WHERE pmr.master_version_id = $1::bigint AND pmr.status_code IN (6810, 6820)`,
    [version.id],
  );

  const pairs = await tx.query<{ id: string; view_key: string; render_file_id: string }>(
    `SELECT id::text AS id, view_key, render_file_id::text AS render_file_id
       FROM tvastar.walkthrough_photo_pair WHERE store_id = $1::bigint ORDER BY sort_order, view_key`,
    [input.storeId],
  );
  const boqLines = await tx.query<{ id: string; item_code: string | null; package_code: number; title: string; specification: string }>(
    `SELECT sbl.id::text AS id, sbl.item_code, sbl.package_code, sbl.title, sbl.specification
       FROM tvastar.store_boq_line sbl
      WHERE sbl.store_id = $1::bigint
        AND sbl.boq_version_no = (SELECT max(x.boq_version_no) FROM tvastar.store_boq_line x WHERE x.store_id = sbl.store_id)
      ORDER BY sbl.package_code, sbl.id`,
    [input.storeId],
  );
  const assets = await tx.query<{ id: string; category_code: number; qr_code: string; warranty_expiry_on: string | null }>(
    `SELECT a.id::text AS id, a.category_code, a.asset_tag_code AS qr_code, a.warranty_expiry_on::text AS warranty_expiry_on
       FROM tvastar.asset a WHERE a.store_id = $1::bigint AND a.status_code <> 6203`,
    [input.storeId],
  );
  const allocs = await tx.query<{ po_type_code: number; vendor_company_id: string }>(
    `SELECT po_type_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.vendor_allocation WHERE store_id = $1::bigint AND active = true`,
    [input.storeId],
  );
  if (input.assetId != null && !assets.rows.some((a) => a.id === input.assetId)) {
    throw new AppError('VALIDATION_FAILED', 'asset_id does not belong to this store.');
  }

  const retention = comp.checks_dlp_retention
    ? await tx.query<{
        retention_record_id: string; retention_status_code: number;
        retention_release_due_date: string; build_vendor_company_id: string;
      }>(
        `SELECT retention_record_id::text AS retention_record_id, retention_status_code,
                retention_release_due_date::text AS retention_release_due_date,
                build_vendor_company_id::text AS build_vendor_company_id
           FROM tvastar.get_store_dlp_retention_for_po_type($1::bigint, $2::smallint)`,
        [input.storeId, comp.build_po_type_code],
      )
    : { rows: [] as never[] };

  const spine = resolveStore3dBoqDlpContext({
    storeId: input.storeId,
    component: {
      id: comp.id,
      tradeCode: comp.trade_code,
      boqPackageCode: comp.boq_package_code,
      buildPoTypeCode: comp.build_po_type_code,
      assetCategoryCode: comp.asset_category_code,
      defaultZone3dCode: comp.default_zone_3d_code,
      catalogueCodePrefix: comp.catalogue_code_prefix,
      checksDlpRetention: comp.checks_dlp_retention,
      checksAssetWarranty: comp.checks_asset_warranty,
    },
    requestedZone3dCode: input.zone3dCode,
    requestedWalkthroughPairId: input.walkthroughPhotoPairId ?? null,
    pinXBp: input.pinXBp ?? null,
    pinYBp: input.pinYBp ?? null,
    requestedAssetId: input.assetId ?? null,
    storeBoqLineId: input.storeBoqLineId ?? null,
    asOfDateIst: new Date(input.now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10),
    walkthroughPairs: pairs.rows.map((p) => ({ id: p.id, viewKey: p.view_key, renderFileId: p.render_file_id })),
    storeBoqLines: boqLines.rows.map((b) => ({
      id: b.id, itemCode: b.item_code ?? '', packageCode: b.package_code, title: b.title, specification: b.specification,
    })),
    storeAssets: assets.rows.map((a) => ({
      id: a.id, categoryCode: a.category_code, qrCode: a.qr_code, warrantyExpiryOn: a.warranty_expiry_on,
    })),
    vendorAllocations: allocs.rows.map((v) => ({ poTypeCode: v.po_type_code, vendorCompanyId: v.vendor_company_id })),
    retentionRecords: retention.rows.map((r) => ({
      id: r.retention_record_id,
      vendorCompanyId: r.build_vendor_company_id,
      statusCode: r.retention_status_code,
      releaseDueDate: r.retention_release_due_date,
    })),
  });

  const scored = deriveCpoPolicyClocks({
    siteKindCode: store.site_kind_code,
    rules: rulesRes.rows,
    tradeCode: input.tradeCode,
    componentId: input.componentId,
    faultId: input.faultId,
    affectedCode: input.affectedCode,
    extentCode: input.extentCode,
    safetyRisk: input.safetyRisk,
    clockAnchorUtc: input.now,
    activeRetentionRecordId: spine.activeRetentionRecordId,
    componentName: comp.component_name,
    faultName: fault.fault_name,
  });
  if (!scored.matched || scored.policyMasterVersionId === null || scored.severityCode === null) {
    throw new AppError('VALIDATION_FAILED', 'No active List 61 policy rule matches this component, fault and impact.');
  }
  return { scored, spine, policyMasterVersionId: scored.policyMasterVersionId };
}

const ISSUE_INSERT_SQL = `
  INSERT INTO tvastar.cpo_issue (
    ticket_id, ordinal, store_id, intake_source_code, source_fm_action_id, walkthrough_photo_pair_id,
    zone_3d_code, pin_x_bp, pin_y_bp, store_boq_line_id, retention_record_id,
    trade_code, component_id, fault_id, asset_id, affected_code, extent_code,
    safety_risk, needs_restoration, note_text, photo_file_ids, policy_master_version_id, severity_code,
    winning_rule_id, entitlement_band_code, is_clock_ratified,
    containment_hours, sla_due_at, restoration_hours, restoration_due_at, status_code
  ) VALUES (
    $1::bigint, $2::smallint, $3::bigint, $4::smallint, $5::bigint, $6::uuid,
    $7::smallint, $8::smallint, $9::smallint, $10::bigint, $11::bigint,
    $12::smallint, $13::bigint, $14::bigint, $15::bigint, $16::smallint, $17::smallint,
    $18::boolean, $19::boolean, $20::text, $21::uuid[], $22::bigint, $23::smallint,
    $24::bigint, $25::smallint, $26::boolean,
    $27::int, $28::timestamptz, $29::int, $30::timestamptz, 7410
  )
  ON CONFLICT (ticket_id, ordinal) DO UPDATE SET ticket_id = EXCLUDED.ticket_id
  RETURNING id::text AS id, version`;

interface IssueInsertFields {
  readonly ticketId: string;
  readonly ordinal: number;
  readonly storeId: string;
  readonly intakeSourceCode: number;
  readonly sourceFmActionId?: string | null;
  readonly walkthroughPhotoPairId: string | null;
  readonly zone3dCode: number;
  readonly pinXBp: number | null;
  readonly pinYBp: number | null;
  readonly storeBoqLineId: string | null;
  readonly retentionRecordId: string | null;
  readonly tradeCode: number;
  readonly componentId: string;
  readonly faultId: string;
  readonly assetId: string | null;
  readonly affectedCode: number;
  readonly extentCode: number;
  readonly safetyRisk: boolean;
  readonly noteText: string;
  readonly photoFileIds: readonly string[];
  readonly scored: DerivedCpoPolicyClocks;
  readonly policyMasterVersionId: string;
}

export async function insertCpoIssue(tx: PoolClient, f: IssueInsertFields): Promise<{ id: string; version: number }> {
  const s = f.scored;
  const res = await tx.query<{ id: string; version: number }>(ISSUE_INSERT_SQL, [
    f.ticketId, f.ordinal, f.storeId, f.intakeSourceCode, f.sourceFmActionId ?? null, f.walkthroughPhotoPairId,
    f.zone3dCode, f.pinXBp, f.pinYBp, f.storeBoqLineId, f.retentionRecordId,
    f.tradeCode, f.componentId, f.faultId, f.assetId, f.affectedCode, f.extentCode,
    f.safetyRisk, s.needsRestoration, f.noteText, [...f.photoFileIds], f.policyMasterVersionId, s.severityCode,
    s.winningRuleId, s.entitlementBandCode, s.isClockRatified,
    s.containmentHours, s.slaDueAtUtc, s.restorationHours, s.restorationDueAtUtc,
  ]);
  return res.rows[0]!;
}

export async function insertCpoTicket(
  tx: PoolClient,
  i: { idempotencyKey: string; storeId: string; reporterUserId: string | null; reporterEmailCi: string | null; subject: string },
): Promise<{ id: string; osticket_number: string | null }> {
  const res = await tx.query<{ id: string; osticket_number: string | null }>(
    `INSERT INTO tvastar.cpo_ticket (idempotency_key, store_id, triage_state_code, triage_state_at, reporter_user_id, reporter_email_ci, subject)
     VALUES ($1::uuid, $2::bigint, 5850, now(), $3::bigint, lower(btrim($4::text)), $5::text)
     ON CONFLICT (idempotency_key) DO UPDATE SET idempotency_key = EXCLUDED.idempotency_key
     RETURNING id::text AS id, osticket_number`,
    [i.idempotencyKey, i.storeId, i.reporterUserId, i.reporterEmailCi, i.subject.slice(0, 300)],
  );
  return res.rows[0]!;
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return identity.allowedActions.includes(action);
}

async function createIssue(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  body: z.infer<typeof CreateIssueBodySchema>,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.create')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot create facility issues.');
  }
  const { scored, spine, policyMasterVersionId } = await scoreCpoIssue(tx, {
    storeId: body.store_id,
    tradeCode: body.trade_code,
    componentId: body.component_id,
    faultId: body.fault_id,
    affectedCode: body.affected_code,
    extentCode: body.extent_code,
    safetyRisk: body.safety_risk,
    zone3dCode: body.zone_3d_code,
    storeBoqLineId: body.store_boq_line_id ?? null,
    walkthroughPhotoPairId: body.walkthrough_photo_pair_id ?? null,
    pinXBp: body.pin_x_bp ?? null,
    pinYBp: body.pin_y_bp ?? null,
    assetId: body.asset_id ?? null,
    now,
  });
  const ticket = await insertCpoTicket(tx, {
    idempotencyKey: body.idempotency_key,
    storeId: body.store_id,
    reporterUserId: identity.userId,
    reporterEmailCi: identity.emailCi,
    subject: scored.generatedSubject,
  });
  const issue = await insertCpoIssue(tx, {
    ticketId: ticket.id,
    ordinal: 0,
    storeId: body.store_id,
    intakeSourceCode: body.intake_source_code,
    walkthroughPhotoPairId: spine.walkthroughPhotoPairId,
    zone3dCode: body.zone_3d_code,
    pinXBp: spine.pinXBp,
    pinYBp: spine.pinYBp,
    storeBoqLineId: spine.storeBoqLineId,
    retentionRecordId: spine.activeRetentionRecordId,
    tradeCode: body.trade_code,
    componentId: body.component_id,
    faultId: body.fault_id,
    assetId: body.asset_id ?? null,
    affectedCode: body.affected_code,
    extentCode: body.extent_code,
    safetyRisk: body.safety_risk,
    noteText: body.note_text,
    photoFileIds: body.photo_file_ids,
    scored,
    policyMasterVersionId,
  });

  // DMW-232: auto-link 30-day recurrence to the most recent closed (7460) twin; 7480 retirements are excluded.
  await tx.query(
    `INSERT INTO tvastar.cpo_issue_link (store_id, parent_issue_id, child_issue_id, link_kind_code, days_since_parent_close, created_by)
     SELECT prev.store_id, prev.id, $1::bigint, $6::smallint,
            GREATEST(0, floor(EXTRACT(EPOCH FROM (now() - prev.last_closed_at)) / 86400)::int), $7::bigint
       FROM tvastar.cpo_issue prev
      WHERE prev.store_id = $2::bigint AND prev.id <> $1::bigint AND prev.status_code = 7460
        AND prev.last_closed_at >= now() - interval '30 days'
        AND prev.fault_id = $3::bigint
        AND (($4::bigint IS NOT NULL AND prev.asset_id = $4::bigint)
             OR ($4::bigint IS NULL AND prev.component_id = $5::bigint))
      ORDER BY prev.last_closed_at DESC LIMIT 1
     ON CONFLICT DO NOTHING`,
    [issue.id, body.store_id, body.fault_id, body.asset_id ?? null, body.component_id, CPO_ISSUE_LINK_KIND.RECURRENCE_30D, identity.userId],
  );

  const auditId = await recordAuditEvent(tx, {
    actorUserId: identity.userId,
    storeId: body.store_id,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9942,
    subjectTable: 'cpo_issue',
    subjectId: issue.id,
    toCode: 7410,
    effectiveAt: now,
    delta: {
      meta: {
        severity_code: scored.severityCode,
        entitlement_band_code: scored.entitlementBandCode,
        intake_source_code: body.intake_source_code,
        safety_risk: body.safety_risk,
      },
    },
  });
  return {
    httpStatus: 201,
    data: {
      ticket_id: ticket.id,
      issue_id: issue.id,
      status_code: 7410,
      triage_state_code: 5850,
      severity_code: scored.severityCode,
      entitlement_band_code: scored.entitlementBandCode,
      sla_due_at: scored.slaDueAtUtc,
      restoration_due_at: scored.restorationDueAtUtc,
    },
    receipt: receipt(auditId, issue.version, now),
  };
}

async function submitSosWalk(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  body: z.infer<typeof SosWalkBodySchema>,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.sos_walk')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot submit a 10-category SOS store walk.');
  }
  const storeRes = await tx.query<{ site_kind_code: number; status_code: number }>(
    `SELECT site_kind_code, status_code FROM tvastar.store WHERE id = $1::bigint`,
    [body.store_id],
  );
  const store = storeRes.rows[0];
  if (!store) throw new AppError('NOT_FOUND', 'Store not found in caller scope.');
  if ((NON_OPERATING_STORE_STATUSES as readonly number[]).includes(store.status_code)) {
    throw new AppError('ILLEGAL_TRANSITION', 'SOS walks cannot be filed on a rejected, cancelled or closed store.');
  }
  const siteBit = SITE_KIND_BIT[store.site_kind_code] ?? 8;

  const faultRes = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.cpo_fault WHERE active = true ORDER BY id ASC LIMIT 1`,
  );
  const fallbackFaultId = faultRes.rows[0]?.id;
  if (fallbackFaultId === undefined) throw new AppError('GUARD_FAILED', 'No active taxonomy fault is seeded.');

  const wanted = [...new Set(body.checked_item_codes.map((c) => c.toLowerCase()))];
  const comps = await tx.query<{
    id: string; trade_code: number; default_zone_3d_code: number; default_affected_code: number | null;
  }>(
    `SELECT id::text AS id, trade_code, default_zone_3d_code, default_affected_code
       FROM tvastar.cpo_component
      WHERE active = true AND (site_exclusion_mask & $2::smallint) = 0
        AND (lower(catalogue_code_prefix) = ANY($1::text[]) OR id::text = ANY($1::text[]) OR lower(component_name) = ANY($1::text[]))
      ORDER BY trade_code ASC, id ASC
      LIMIT ${SOS_CATEGORY_MAX_ITEMS}`,
    [wanted, siteBit],
  );
  if (comps.rows.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'None of checked_item_codes matched active SOS checklist components.');
  }

  const scoredList: Array<{
    comp: (typeof comps.rows)[number];
    score: CpoIssueScore;
    affected: number;
    faultId: string;
  }> = [];
  let unmatched = 0;
  for (const comp of comps.rows) {
    const ruleHint = await tx.query<{ fault_id: string | null; affected_code: number | null }>(
      `SELECT fault_id::text AS fault_id, affected_code
         FROM tvastar.cpo_policy_matrix_row
        WHERE component_id = $1::bigint
          AND site_kind_code = $2::smallint
          AND status_code IN (6810, 6820)
        ORDER BY (affected_code = $3::smallint) DESC NULLS LAST, severity_code ASC, id ASC
        LIMIT 1`,
      [comp.id, store.site_kind_code, comp.default_affected_code],
    );
    const affected = ruleHint.rows[0]?.affected_code ?? comp.default_affected_code ?? 5925;
    const faultId = ruleHint.rows[0]?.fault_id ?? fallbackFaultId;
    try {
      const score = await scoreCpoIssue(tx, {
        storeId: body.store_id,
        tradeCode: comp.trade_code,
        componentId: comp.id,
        faultId,
        affectedCode: affected,
        extentCode: 5983,
        safetyRisk: false,
        zone3dCode: comp.default_zone_3d_code,
        now,
      });
      scoredList.push({ comp, score, affected, faultId });
    } catch (err) {
      if (err instanceof AppError && err.code === 'VALIDATION_FAILED') {
        unmatched += 1;
        continue;
      }
      throw err;
    }
  }
  if (scoredList.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'No checked SOS item matched an active List 61 policy rule.');
  }

  const tightestHours = Math.min(...scoredList.map((x) => x.score.scored.containmentHours));
  const tightestSlaBandCode = Math.min(...scoredList.map((x) => x.score.scored.entitlementBandCode));
  const ticket = await insertCpoTicket(tx, {
    idempotencyKey: body.idempotency_key,
    storeId: body.store_id,
    reporterUserId: identity.userId,
    reporterEmailCi: identity.emailCi,
    subject: `SOS 10-Category Walk (${scoredList.length} issues - tightest SLA ${tightestHours}h)`,
  });

  const issueIds: string[] = [];
  for (let idx = 0; idx < scoredList.length; idx += 1) {
    const { comp, score, affected, faultId } = scoredList[idx]!;
    const catKey = String(comp.trade_code);
    const issue = await insertCpoIssue(tx, {
      ticketId: ticket.id,
      ordinal: idx,
      storeId: body.store_id,
      intakeSourceCode: CPO_INTAKE_SOURCE.SOS_10_CAT_WALK,
      walkthroughPhotoPairId: score.spine.walkthroughPhotoPairId,
      zone3dCode: comp.default_zone_3d_code,
      pinXBp: null,
      pinYBp: null,
      storeBoqLineId: score.spine.storeBoqLineId,
      retentionRecordId: score.spine.activeRetentionRecordId,
      tradeCode: comp.trade_code,
      componentId: comp.id,
      faultId,
      assetId: null,
      affectedCode: affected,
      extentCode: 5983,
      safetyRisk: false,
      noteText: body.category_notes[catKey] ?? '',
      photoFileIds: body.category_photo_file_ids[catKey] ?? [],
      scored: score.scored,
      policyMasterVersionId: score.policyMasterVersionId,
    });
    issueIds.push(issue.id);
    if (idx >= 1) {
      await tx.query(
        `INSERT INTO tvastar.cpo_issue_link (store_id, parent_issue_id, child_issue_id, link_kind_code, reason, created_by)
         VALUES ($1::bigint, $2::bigint, $3::bigint, $4::smallint, 'SOS 10-category walk sibling', $5::bigint)
         ON CONFLICT DO NOTHING`,
        [body.store_id, issueIds[0]!, issue.id, CPO_ISSUE_LINK_KIND.SOS_WALK_SIBLING, identity.userId],
      );
    }
  }

  const auditId = await recordAuditEvent(tx, {
    actorUserId: identity.userId,
    storeId: body.store_id,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9942,
    subjectTable: 'cpo_ticket',
    subjectId: ticket.id,
    toCode: 5850,
    effectiveAt: now,
    delta: { meta: { sos_issue_count: issueIds.length, tightest_sla_band_code: tightestSlaBandCode, unmatched_item_count: unmatched } },
  });
  return {
    httpStatus: 201,
    data: {
      parent_ticket_id: ticket.id,
      spawned_issue_ids: issueIds,
      tightest_sla_band_code: tightestSlaBandCode,
      unmatched_item_count: unmatched,
    },
    receipt: receipt(auditId, 1, now),
  };
}

async function linkDuplicateReport(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
  body: z.infer<typeof ReportBodySchema>,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.create')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot report facility issues.');
  }
  const issRes = await tx.query<{ store_id: string; severity_code: number; version: number }>(
    `SELECT store_id::text AS store_id, severity_code, version FROM tvastar.cpo_issue
      WHERE id = $1::bigint AND status_code = ANY($2::smallint[]) FOR UPDATE`,
    [issueId, [...OPEN_ISSUE_STATUSES]],
  );
  const iss = issRes.rows[0];
  if (!iss) throw new AppError('NOT_FOUND', 'Open issue not found in caller scope.');

  const rep = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue_report (issue_id, store_id, idempotency_key, reporter_user_id, reporter_email_ci,
                                           safety_risk, note_text, photo_file_ids, is_component_level_match)
     VALUES ($1::bigint, $2::bigint, $3::uuid, $4::bigint, lower(btrim($5::text)), $6::boolean, $7::text, $8::uuid[], $9::boolean)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING id::text AS id`,
    [issueId, iss.store_id, body.idempotency_key, identity.userId, identity.emailCi, body.safety_risk, body.note_text, body.photo_file_ids, body.is_component_level_match],
  );
  const linked = rep.rows[0] !== undefined;
  let version = iss.version;
  if (linked) {
    // CPO-07 safety floor: a safety-flagged duplicate lifts the issue to at least Sev 2 (4820); never lowers it.
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue
          SET duplicate_report_count = duplicate_report_count + 1,
              safety_risk = (safety_risk OR $2::boolean),
              severity_code = CASE WHEN $2::boolean THEN LEAST(severity_code, 4820) ELSE severity_code END,
              updated_at = now(), version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [issueId, body.safety_risk],
    );
    version = upd.rows[0]!.version;
    if (body.safety_risk && iss.severity_code > 4820) {
      await tx.query(
        `INSERT INTO tvastar.cpo_issue_override (issue_id, store_id, overridden_severity_code, overridden_safety_risk, reason, actor_user_id)
         VALUES ($1::bigint, $2::bigint, 4820, true, 'System safety-floor upgrade on duplicate report (CPO-07)', $3::bigint)`,
        [issueId, iss.store_id, identity.userId],
      );
    }
  }
  const auditId = await recordAuditEvent(tx, {
    actorUserId: identity.userId,
    storeId: iss.store_id,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9943,
    subjectTable: 'cpo_issue',
    subjectId: issueId,
    effectiveAt: now,
    delta: { meta: { duplicate_linked: linked, safety_risk: body.safety_risk } },
  });
  return { data: { issue_id: issueId, linked }, receipt: receipt(auditId, version, now) };
}

async function escalatePromise(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.escalate_promise')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot escalate a missed promised visit.');
  }
  const upd = await tx.query<{ store_id: string; version: number; assigned_to_user_id: string | null }>(
    `UPDATE tvastar.cpo_issue
        SET missed_promise_escalated_at = now(), updated_at = now(), version = version + 1
      WHERE id = $1::bigint AND promised_visit_at IS NOT NULL AND promised_visit_at < now()
        AND missed_promise_escalated_at IS NULL AND status_code IN (7420, 7470)
      RETURNING store_id::text AS store_id, version, assigned_to_user_id::text AS assigned_to_user_id`,
    [issueId],
  );
  const row = upd.rows[0];
  if (!row) {
    throw new AppError('ILLEGAL_TRANSITION', 'Promised visit has not been missed, was already escalated, or the issue is not in progress.');
  }
  const auditId = await recordAuditEvent(tx, {
    actorUserId: identity.userId,
    storeId: row.store_id,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9943,
    subjectTable: 'cpo_issue',
    subjectId: issueId,
    effectiveAt: now,
    delta: { reason_code: 'missed_promise_escalated' },
  });
  if (row.assigned_to_user_id) {
    await enqueueNotifications(tx, {
      dedupePrefix: `cpo_missed_promise:${issueId}:${row.version}`,
      storeId: row.store_id,
      recipientUserIds: [row.assigned_to_user_id],
      channelCodes: [9751, 9752],
      noticeKindCode: 9526,
      stepKey: 'cpo.promise_missed',
      targetScreenId: 's_cpo_ticket_detail',
      payload: { issue_id: issueId },
    });
  }
  return { data: { issue_id: issueId, escalated: true }, receipt: receipt(auditId, row.version, now) };
}

interface IssueTransitionRow {
  readonly store_id: string;
  readonly status_code: number;
  readonly version: number;
  readonly assigned_to_user_id: string | null;
  readonly reporter_user_id: string | null;
  readonly site_kind_code: number;
  readonly repair_proof_file_id: string | null;
}

async function lockIssueForTransition(tx: PoolClient, issueId: string): Promise<IssueTransitionRow> {
  const res = await tx.query<IssueTransitionRow>(
    `SELECT ci.store_id::text AS store_id, ci.status_code, ci.version,
            ci.assigned_to_user_id::text AS assigned_to_user_id,
            ct.reporter_user_id::text AS reporter_user_id,
            s.site_kind_code, ci.repair_proof_file_id::text AS repair_proof_file_id
       FROM tvastar.cpo_issue ci
       JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
       JOIN tvastar.store s ON s.id = ci.store_id
      WHERE ci.id = $1::bigint
      FOR UPDATE OF ci`,
    [issueId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');
  return row;
}

async function runIssueTransition(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
  row: IssueTransitionRow,
  to: number,
  reasonText: string | null,
): Promise<string> {
  try {
    const result = await executeStateTransition(tx, {
      fromCode: row.status_code,
      toCode: to,
      roleCodes: identity.roleCodes,
      subjectTable: 'cpo_issue',
      subjectId: issueId,
      storeId: row.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9943,
      effectiveAt: now,
      guardContext: {
        siteKindCode: row.site_kind_code,
        reporterUserId: row.reporter_user_id,
        assignedToUserId: row.assigned_to_user_id,
        reasonText,
        repairProofFileId: row.repair_proof_file_id,
      },
      delta: { before: { status_code: row.status_code }, after: { status_code: to } },
    });
    return result.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'cpo_issue',
      subjectId: issueId,
      currentVersion: row.version,
      currentStatusCode: row.status_code,
      currentStatusAlias: await fetchStateAlias(tx, row.status_code),
    });
  }
}

async function confirmFix(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
  body: z.infer<typeof ConfirmFixBodySchema>,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.confirm_fix')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot confirm or refuse a recorded fix.');
  }
  if (!body.accepted && (body.reason ?? '').length < 5) {
    throw new AppError('VALIDATION_FAILED', 'Refusing a fix requires at least 5 characters explaining what still fails.');
  }
  const row = await lockIssueForTransition(tx, issueId);
  if (row.version !== body.expected_version) {
    throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
  }
  if (row.status_code !== 7440) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only an issue in 7440 (Fix Recorded) can be confirmed or refused.');
  }
  const next = body.accepted ? 7450 : 7420;
  const auditId = await runIssueTransition(tx, identity, now, issueId, row, next, body.reason ?? null);
  const upd = await tx.query<{ version: number }>(
    `UPDATE tvastar.cpo_issue
        SET status_code = $2::smallint,
            sm_confirmed_by = CASE WHEN $3::boolean THEN $4::bigint ELSE NULL END,
            sm_confirmed_at = CASE WHEN $3::boolean THEN now() ELSE NULL END,
            refusal_or_rework_reason = CASE WHEN $3::boolean THEN refusal_or_rework_reason ELSE $5::text END,
            updated_at = now(), version = version + 1
      WHERE id = $1::bigint AND status_code = 7440 AND version = $6::int
      RETURNING version`,
    [issueId, next, body.accepted, identity.userId, body.reason ?? null, body.expected_version],
  );
  const after = upd.rows[0];
  if (!after) throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
  return { data: { issue_id: issueId, status_code: next }, receipt: receipt(auditId, after.version, now) };
}

async function reopenIssue(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
  body: z.infer<typeof ReopenBodySchema>,
): Promise<WriteExecutionResult<unknown>> {
  if (!hasAction(identity, 'cpo.issue.reopen')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot reopen a closed facility issue.');
  }
  const row = await lockIssueForTransition(tx, issueId);
  if (row.version !== body.expected_version) {
    throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
  }
  if (row.status_code !== 7460) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a closed (7460) issue can be reopened.');
  }
  const auditId = await runIssueTransition(tx, identity, now, issueId, row, 7470, body.reason);
  const upd = await tx.query<{ version: number }>(
    `UPDATE tvastar.cpo_issue
        SET status_code = 7470, sm_confirmed_by = NULL, sm_confirmed_at = NULL, repair_proof_file_id = NULL,
            refusal_or_rework_reason = $2::text,
            photo_file_ids = (photo_file_ids || $3::uuid[]),
            reopen_count = reopen_count + 1, updated_at = now(), version = version + 1
      WHERE id = $1::bigint AND status_code = 7460 AND version = $4::int
      RETURNING version`,
    [issueId, body.reason, body.photo_file_ids, body.expected_version],
  );
  const after = upd.rows[0];
  if (!after) throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
  // DMW-188: failed-fix self-link marks the reopen on the same issue (append-only table).
  await tx.query(
    `INSERT INTO tvastar.cpo_issue_link (store_id, parent_issue_id, child_issue_id, link_kind_code, reason, created_by)
     VALUES ($1::bigint, $2::bigint, $2::bigint, $3::smallint, $4::text, $5::bigint)
     ON CONFLICT DO NOTHING`,
    [row.store_id, issueId, CPO_ISSUE_LINK_KIND.FAILED_FIX, body.reason, identity.userId],
  );
  return { data: { issue_id: issueId, status_code: 7470 }, receipt: receipt(auditId, after.version, now) };
}

// ---------------------------------------------------------------------------
// Guest floor kiosk helpers (R07)
// ---------------------------------------------------------------------------

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function verifyStoreQrToken(storeId: string, token: string): boolean {
  const secret = process.env['TVASTAR_QR_SIGNING_SECRET'] ?? '';
  if (secret === '') return false;
  const expected = createHmac('sha256', secret).update(`floor-qr:${storeId}`).digest('hex');
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function corporateDomains(): readonly string[] {
  return (process.env['TVASTAR_CORPORATE_EMAIL_DOMAINS'] ?? '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter((d) => d !== '');
}

async function hitRateBucket(tx: PoolClient, bucketKey: string, limit: number): Promise<void> {
  const rl = await tx.query<{ hit_count: number }>(
    `INSERT INTO tvastar.auth_rate_limit (bucket_key, hit_count, window_start, last_hit_at)
     VALUES ($1::text, 1, now(), now())
     ON CONFLICT (bucket_key) DO UPDATE
       SET hit_count = CASE WHEN tvastar.auth_rate_limit.window_start < now() - interval '1 hour' THEN 1 ELSE tvastar.auth_rate_limit.hit_count + 1 END,
           window_start = CASE WHEN tvastar.auth_rate_limit.window_start < now() - interval '1 hour' THEN now() ELSE tvastar.auth_rate_limit.window_start END,
           last_hit_at = now()
     RETURNING hit_count`,
    [bucketKey],
  );
  if ((rl.rows[0]?.hit_count ?? 1) > limit) {
    throw new AppError('RATE_LIMITED', 'Too many shared-kiosk submissions in the past hour.');
  }
}

// ---------------------------------------------------------------------------
// Registrar
// ---------------------------------------------------------------------------

const CPO_INTAKE_ROUTES_REGISTERED = Symbol.for('tvastar.routes.cpo-intake');

export function registerCpoIntakeRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CPO_INTAKE_ROUTES_REGISTERED]) return;
  bag[CPO_INTAKE_ROUTES_REGISTERED] = true;
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  const read = (
    url: string,
    run: (tx: PoolClient, identity: NormalizedIdentity, req: FastifyRequest) => Promise<unknown>,
  ): void => {
    app.get(url, { preHandler }, async (req, reply) => {
      const identity = await resolveRequestIdentity(req, deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => run(tx, identity, req));
      return replySuccess(req, reply, data);
    });
  };

  const write = (
    url: string,
    run: (tx: PoolClient, identity: NormalizedIdentity, now: Date, req: FastifyRequest) => Promise<WriteExecutionResult<unknown>>,
  ): void => {
    app.route({
      method: 'POST',
      url,
      preHandler,
      handler: async (req, reply) =>
        runIdempotentWrite(
          req,
          reply,
          deps,
          // The body carries its own `idempotency_key`; the header is honoured when sent but not required.
          { httpMethod: 'POST', routePath: url, parsedBody: req.body ?? {}, requireIdempotencyKey: false },
          async (tx, identity, now) => run(tx, identity, now, req),
        ),
    });
  };

  // 1. GET /api/v1/stores/:storeId/3d-zones-and-boq (R10, R11)
  read('/api/v1/stores/:storeId/3d-zones-and-boq', async (tx, identity, req) => {
    const { storeId } = parse(StoreParamsSchema, req.params);
    const storeRes = await tx.query<{
      id: string; store_code: string | null; name: string; site_kind_code: number; status_code: number;
      site_kind_confirmed_by: string | null; gps_lat_e6: number | null; gps_lng_e6: number | null;
    }>(
      `SELECT id::text AS id, store_code, name, site_kind_code, status_code,
              site_kind_confirmed_by::text AS site_kind_confirmed_by, gps_lat_e6, gps_lng_e6
         FROM tvastar.store WHERE id = $1::bigint`,
      [storeId],
    );
    const store = storeRes.rows[0];
    if (!store) throw new AppError('NOT_FOUND', 'Store not found in caller scope.');
    if ((NON_OPERATING_STORE_STATUSES as readonly number[]).includes(store.status_code)) {
      throw new AppError('ILLEGAL_TRANSITION', 'Facility intake is unavailable for a rejected, cancelled or closed store.');
    }
    const renders = await tx.query(
      `SELECT wpp.id::text AS walkthrough_photo_pair_id, wpp.view_key, wpp.view_label,
              wpp.render_file_id::text AS render_file_id, wpp.site_photo_file_id::text AS site_photo_file_id
         FROM tvastar.walkthrough_photo_pair wpp
        WHERE wpp.store_id = $1::bigint
        ORDER BY wpp.sort_order ASC, wpp.view_key ASC`,
      [storeId],
    );
    // DM-W307: the BOQ ceiling is selected only for commercial-allowed callers (store_boq_line_commercial is also FORCE-RLS).
    const boqLines = await tx.query(
      `SELECT sbl.id::text AS store_boq_line_id, sbl.package_code AS boq_package_code, sbl.item_code, sbl.title,
              sbl.specification, sbl.po_type_code AS build_po_type_code,
              va.vendor_company_id::text AS build_vendor_company_id, vc.legal_name AS build_vendor_name,
              dlp.retention_record_id::text AS retention_record_id, dlp.retention_status_code,
              dlp.retention_release_due_date::text AS retention_release_due_date,
              CASE WHEN $2::boolean THEN sblc.effective_rate_paise::text ELSE NULL END AS boq_ceiling_paise
         FROM tvastar.store_boq_line sbl
         LEFT JOIN tvastar.store_boq_line_commercial sblc ON sblc.store_boq_line_id = sbl.id
         LEFT JOIN tvastar.vendor_allocation va
                ON va.store_id = sbl.store_id AND va.po_type_code = sbl.po_type_code AND va.active = true
         LEFT JOIN tvastar.vendor_company vc ON vc.id = va.vendor_company_id
         LEFT JOIN LATERAL tvastar.get_store_dlp_retention_for_po_type(sbl.store_id, sbl.po_type_code) dlp ON true
        WHERE sbl.store_id = $1::bigint
          AND sbl.boq_version_no = (SELECT max(x.boq_version_no) FROM tvastar.store_boq_line x WHERE x.store_id = sbl.store_id)
        ORDER BY sbl.package_code, sbl.id`,
      [storeId, identity.commercialAllowed],
    );
    const assets = await tx.query(
      `SELECT a.id::text AS asset_id, a.asset_tag_code AS qr_code, a.category_code, a.name AS title,
              a.location_text AS zone_label, a.warranty_expiry_on::text AS warranty_expiry_on
         FROM tvastar.asset a
        WHERE a.store_id = $1::bigint AND a.status_code <> 6203
        ORDER BY a.asset_tag_code ASC`,
      [storeId],
    );
    return { store, renders: renders.rows, boq_lines: boqLines.rows, assets: assets.rows };
  });

  // 2. GET /api/v1/issues/intake-options
  read('/api/v1/issues/intake-options', async (tx, _identity, req) => {
    const q = parse(IntakeOptionsQuerySchema, req.query ?? {});
    const stRes = await tx.query<{
      id: string; store_code: string | null; name: string; site_kind_code: number; status_code: number;
      site_kind_has_conflict: boolean; site_kind_confirmed_by: string | null;
    }>(
      `SELECT id::text AS id, store_code, name, site_kind_code, status_code, site_kind_has_conflict,
              site_kind_confirmed_by::text AS site_kind_confirmed_by
         FROM tvastar.store WHERE id = $1::bigint`,
      [q.storeId],
    );
    const st = stRes.rows[0];
    if (!st) throw new AppError('NOT_FOUND', 'Store not found in caller scope.');
    if ((NON_OPERATING_STORE_STATUSES as readonly number[]).includes(st.status_code)) {
      throw new AppError('ILLEGAL_TRANSITION', 'Facility intake is unavailable for a rejected, cancelled or closed store.');
    }
    if (st.site_kind_has_conflict || (st.site_kind_code === 4740 && st.site_kind_confirmed_by === null)) {
      throw new AppError('VALIDATION_FAILED', 'Store site kind needs governance confirmation before intake.');
    }
    const siteBit = SITE_KIND_BIT[st.site_kind_code] ?? 8;
    const comps = await tx.query(
      `SELECT id::text AS component_id, trade_code, component_name, boq_package_code, build_po_type_code,
              asset_category_code, default_zone_3d_code, default_affected_code
         FROM tvastar.cpo_component
        WHERE active = true AND (site_exclusion_mask & $1::smallint) = 0
        ORDER BY trade_code ASC, component_name ASC`,
      [siteBit],
    );
    const faults = await tx.query(
      `SELECT id::text AS fault_id, fault_name, requires_location_prompt, is_service_only
         FROM tvastar.cpo_fault WHERE active = true ORDER BY fault_name ASC`,
    );
    const webBase = (process.env['TVASTAR_PUBLIC_WEB_URL'] ?? '').replace(/\/$/, '');
    // The signed floor-QR token is minted server-side so the printable flyer (S20) can embed it; it is never
    // derived client-side. Empty when the signing secret is not configured (kiosk then refuses submissions).
    const secret = process.env['TVASTAR_QR_SIGNING_SECRET'] ?? '';
    const qrToken = secret === '' ? null : createHmac('sha256', secret).update(`floor-qr:${st.id}`).digest('hex');
    return {
      store: st,
      store_id: st.id,
      store_code: st.store_code,
      site_kind_code: st.site_kind_code,
      qr_poster_url: qrToken === null ? null : `${webBase}/floor/issues/new?storeId=${st.id}&t=${qrToken}`,
      components: comps.rows,
      faults: faults.rows,
    };
  });

  // 2b. GET /api/v1/issues/duplicates (CPO-03 duplicate chaser)
  read('/api/v1/issues/duplicates', async (tx, _identity, req) => {
    const q = parse(DuplicatesQuerySchema, req.query ?? {});
    const res = await tx.query(
      `SELECT ci.id::text AS issue_id, ct.osticket_number, ci.status_code, ci.severity_code,
              ci.entitlement_band_code, ci.sla_due_at, ci.duplicate_report_count,
              CASE WHEN $4::bigint IS NOT NULL AND ci.asset_id = $4::bigint THEN 'asset_match' ELSE 'component_match' END AS match_kind
         FROM tvastar.cpo_issue ci
         JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
        WHERE ci.store_id = $1::bigint AND ci.fault_id = $3::bigint
          AND (($4::bigint IS NOT NULL AND ci.asset_id = $4::bigint)
               OR ($4::bigint IS NULL AND ci.component_id = $2::bigint))
          AND ci.status_code = ANY($5::smallint[])
        ORDER BY ci.created_at DESC LIMIT 5`,
      [q.storeId, q.componentId, q.faultId, q.assetId ?? null, [...OPEN_ISSUE_STATUSES]],
    );
    return { duplicates: res.rows };
  });

  // 3. POST /api/v1/issues (Tvastar-first outbox 5850 + deterministic 9755 scoring + 30d recurrence link)
  write('/api/v1/issues', async (tx, identity, now, req) =>
    createIssue(tx, identity, now, parse(CreateIssueBodySchema, req.body ?? {})),
  );

  // 4. POST /api/v1/issues/:issueId/reports (duplicate link + CPO-07 safety floor)
  write('/api/v1/issues/:issueId/reports', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    return linkDuplicateReport(tx, identity, now, issueId, parse(ReportBodySchema, req.body ?? {}));
  });

  // 4b. GET /api/v1/public/floor-intake-options (R07 kiosk form data). Unauthenticated, but gated by the same signed
  // store-QR token as the POST and rate-limited per IP; exposes only taxonomy + a store label (no tickets, no people).
  app.get('/api/v1/public/floor-intake-options', async (req, reply) => {
    const q = parse(
      z.object({ storeId: BigIntIdSchema, t: z.string().trim().min(16).max(256) }).strict(),
      req.query ?? {},
    );
    if (!verifyStoreQrToken(q.storeId, q.t)) {
      throw new AppError('FORBIDDEN_ROLE', 'Invalid or expired store QR token.');
    }
    const data = await withWorkerTx(deps.pool, { commercial: false }, async (tx) => {
      await hitRateBucket(tx, `floor:opts:ip:${sha256Hex(req.ip)}`, 120);
      const stRes = await tx.query<{ id: string; store_code: string | null; name: string; site_kind_code: number; status_code: number }>(
        `SELECT id::text AS id, store_code, name, site_kind_code, status_code FROM tvastar.store WHERE id = $1::bigint`,
        [q.storeId],
      );
      const st = stRes.rows[0];
      if (!st || (NON_OPERATING_STORE_STATUSES as readonly number[]).includes(st.status_code)) {
        throw new AppError('NOT_FOUND', 'Store is not accepting facility issues.');
      }
      const siteBit = SITE_KIND_BIT[st.site_kind_code] ?? 8;
      const comps = await tx.query(
        `SELECT id::text AS component_id, trade_code, component_name, default_zone_3d_code, default_affected_code
           FROM tvastar.cpo_component WHERE active = true AND (site_exclusion_mask & $1::smallint) = 0
          ORDER BY trade_code ASC, component_name ASC`,
        [siteBit],
      );
      const faults = await tx.query(
        `SELECT id::text AS fault_id, fault_name FROM tvastar.cpo_fault WHERE active = true ORDER BY fault_name ASC`,
      );
      return {
        store_id: st.id,
        store_code: st.store_code,
        store_name: st.name,
        site_kind_code: st.site_kind_code,
        components: comps.rows,
        faults: faults.rows,
      };
    });
    return replySuccess(req, reply, data, { noStore: true });
  });

  // 5. POST /api/v1/public/floor-issues (R07 shared kiosk: corporate domain + QR HMAC + honeypot + rate limits). Unauthenticated.
  app.post('/api/v1/public/floor-issues', async (req, reply) => {
    const body = parse(GuestFloorIssueBodySchema, req.body ?? {});
    if (body.website_url_honeypot.length > 0) {
      throw new AppError('VALIDATION_FAILED', 'Automated submission rejected.');
    }
    const emailLower = body.reporter_email_ci.toLowerCase();
    const domain = emailLower.split('@')[1] ?? '';
    if (domain === '' || !corporateDomains().includes(domain)) {
      throw new AppError('FORBIDDEN_ROLE', 'Shared kiosk intake requires an approved corporate email domain.');
    }
    if (!verifyStoreQrToken(body.store_id, body.store_qr_token)) {
      throw new AppError('FORBIDDEN_ROLE', 'Invalid or expired store QR token.');
    }
    const now = nowOf(deps);
    const result = await withWorkerTx(deps.pool, { commercial: false }, async (tx) => {
      await hitRateBucket(tx, `floor:email:${sha256Hex(emailLower)}`, GUEST_EMAIL_HOURLY_LIMIT);
      await hitRateBucket(tx, `floor:ip:${sha256Hex(req.ip)}`, GUEST_IP_HOURLY_LIMIT);

      const { scored, spine, policyMasterVersionId } = await scoreCpoIssue(tx, {
        storeId: body.store_id,
        tradeCode: body.trade_code,
        componentId: body.component_id,
        faultId: body.fault_id,
        affectedCode: body.affected_code,
        extentCode: body.extent_code,
        safetyRisk: body.safety_risk,
        zone3dCode: body.zone_3d_code,
        storeBoqLineId: body.store_boq_line_id ?? null,
        walkthroughPhotoPairId: body.walkthrough_photo_pair_id ?? null,
        pinXBp: body.pin_x_bp ?? null,
        pinYBp: body.pin_y_bp ?? null,
        assetId: body.asset_id ?? null,
        now,
      });
      const ticket = await insertCpoTicket(tx, {
        idempotencyKey: body.idempotency_key,
        storeId: body.store_id,
        reporterUserId: null,
        reporterEmailCi: emailLower,
        subject: scored.generatedSubject,
      });
      const issue = await insertCpoIssue(tx, {
        ticketId: ticket.id,
        ordinal: 0,
        storeId: body.store_id,
        intakeSourceCode: CPO_INTAKE_SOURCE.TVASTAR_QR_ASSET,
        walkthroughPhotoPairId: spine.walkthroughPhotoPairId,
        zone3dCode: body.zone_3d_code,
        pinXBp: spine.pinXBp,
        pinYBp: spine.pinYBp,
        storeBoqLineId: spine.storeBoqLineId,
        retentionRecordId: spine.activeRetentionRecordId,
        tradeCode: body.trade_code,
        componentId: body.component_id,
        faultId: body.fault_id,
        assetId: body.asset_id ?? null,
        affectedCode: body.affected_code,
        extentCode: body.extent_code,
        safetyRisk: body.safety_risk,
        noteText: body.note_text,
        photoFileIds: body.photo_file_ids,
        scored,
        policyMasterVersionId,
      });
      await recordAuditEvent(tx, {
        actorUserId: null,
        storeId: body.store_id,
        originCode: AUDIT_ORIGIN_CODE.worker,
        eventTypeCode: 9942,
        subjectTable: 'cpo_issue',
        subjectId: issue.id,
        toCode: 7410,
        effectiveAt: now,
        delta: { meta: { severity_code: scored.severityCode, intake_source_code: CPO_INTAKE_SOURCE.TVASTAR_QR_ASSET, guest: true } },
      });
      // Kiosk callers get a receipt only: no session cookie, no ticket list, no SLA internals (R07).
      return { ticket_id: ticket.id, issue_id: issue.id, osticket_number: ticket.osticket_number };
    });
    return replySuccess(req, reply, result, { status: 201, noStore: true });
  });

  // 6. GET /api/v1/issues/sos-template + POST /api/v1/issues/sos-walk (CPO-04: 76-item walk, link kind 7493)
  read('/api/v1/issues/sos-template', async (tx, _identity, req) => {
    const { storeId } = parse(SosTemplateQuerySchema, req.query ?? {});
    const stRes = await tx.query<{ id: string; store_code: string | null; name: string; site_kind_code: number }>(
      `SELECT id::text AS id, store_code, name, site_kind_code FROM tvastar.store WHERE id = $1::bigint`,
      [storeId],
    );
    const st = stRes.rows[0];
    if (!st) throw new AppError('NOT_FOUND', 'Store not found in caller scope.');
    const siteBit = SITE_KIND_BIT[st.site_kind_code] ?? 8;
    const items = await tx.query(
      `SELECT cc.id::text AS component_id, cc.trade_code, cc.component_name, cc.catalogue_code_prefix,
              cc.default_zone_3d_code, cc.default_affected_code
         FROM tvastar.cpo_component cc
        WHERE cc.active = true AND (cc.site_exclusion_mask & $1::smallint) = 0
        ORDER BY cc.trade_code ASC, cc.component_name ASC`,
      [siteBit],
    );
    return { store: st, checklist_items: items.rows };
  });
  write('/api/v1/issues/sos-walk', async (tx, identity, now, req) =>
    submitSosWalk(tx, identity, now, parse(SosWalkBodySchema, req.body ?? {})),
  );

  // 7. GET /api/v1/issues/mine (own + store queue; zero paise columns)
  read('/api/v1/issues/mine', async (tx, identity, req) => {
    const q = parse(MineQuerySchema, req.query ?? {});
    const res = await tx.query(
      `SELECT ci.id::text AS issue_id, ct.osticket_number, s.store_code, s.site_kind_code, ci.zone_3d_code,
              cc.component_name, cf.fault_name, ci.status_code,
              COALESCE(au.display_name, vc.legal_name, 'Unassigned') AS holder_display,
              ci.promised_visit_at, ci.missed_promise_escalated_at, ci.sla_due_at, ci.containment_met_at,
              ci.repair_proof_file_id::text AS repair_proof_file_id, ci.sm_confirmed_at, ci.reopen_count, ci.version
         FROM tvastar.cpo_issue ci
         JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
         JOIN tvastar.store s ON s.id = ci.store_id
         JOIN tvastar.cpo_component cc ON cc.id = ci.component_id
         JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
         LEFT JOIN tvastar.app_user au ON au.id = ci.assigned_to_user_id
         LEFT JOIN tvastar.vendor_company vc ON vc.id = ci.assigned_vendor_company_id
        WHERE ($1::boolean = false OR ct.reporter_user_id = $2::bigint)
          AND ($3::bigint IS NULL OR ci.store_id = $3::bigint)
        ORDER BY CASE WHEN ci.status_code = 7440 THEN 0 WHEN ci.status_code IN (7460, 7480) THEN 2 ELSE 1 END ASC,
                 ci.sla_due_at ASC NULLS LAST, ci.id ASC
        LIMIT 100`,
      [q.scope === 'mine', identity.userId, q.storeId ?? null],
    );
    return { items: res.rows };
  });

  // 8. POST /api/v1/issues/:issueId/escalate-promise (DMW-189)
  write('/api/v1/issues/:issueId/escalate-promise', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    return escalatePromise(tx, identity, now, issueId);
  });

  // 9. POST /api/v1/issues/:issueId/confirm-fix (DMW-190, R08: 7440 -> 7450 | 7420)
  write('/api/v1/issues/:issueId/confirm-fix', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    return confirmFix(tx, identity, now, issueId, parse(ConfirmFixBodySchema, req.body ?? {}));
  });

  // 10. POST /api/v1/issues/:issueId/reopen (DMW-188: 7460 -> 7470 + failed_fix link)
  write('/api/v1/issues/:issueId/reopen', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    return reopenIssue(tx, identity, now, issueId, parse(ReopenBodySchema, req.body ?? {}));
  });
}
