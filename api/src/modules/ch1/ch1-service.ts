// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 1 writes. Permissions come from identity.allowedActions (role_policy).
 * State moves go through executeStateTransition. No model calls.
 */
import {
  AGREEMENT_STATUS,
  APPROVAL_TURN_STATUS,
  AUDIT_ORIGIN,
  CAPTURE_SOURCE,
  HANDOVER_CLAIM_STATUS,
  HARD_BLOCKER_STATUS,
  NOTIFICATION_CHANNEL,
  PROJECT_TYPE,
  ROLE_CODE,
  STORE_STATUS,
  TASK_STATUS,
  AppError,
  computeDueAtUtc,
  type NextHolder,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  type Queryable,
} from '@tvastar/db';
import { generateUuidV7 } from '../../http/error-handler.js';
import {
  buildVersionConflictError,
  fetchStateAlias,
  insertNotificationOutbox,
  mapTransitionErrorToAppError,
  recomputeStoreBoardHealth,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import {
  allHandoverConditionsSettled,
  allPartCTurnsApprovedOrOverruled,
  deriveHasRisk,
  isLiveCameraProof,
  type CameraProofSignal,
  type EngineeringReadings,
} from './ch1-guards.js';

const ACTION_TDD_A = 'ch1.tdd_a.save_submit';
const ACTION_ASSIGN_PM = 'ch1.property.assign_pm';
const ACTION_TDD_B = 'ch1.tdd_b.save_submit';
const ACTION_TDD_C = 'ch1.tdd_c.decide';
const ACTION_BLOCKER_RAISE = 'ch1.blocker.raise_dev';
const ACTION_BLOCKER_PROOF = 'ch1.blocker.rem_proof';
const ACTION_BLOCKER_RELEASE = 'ch1.blocker.release';
const ACTION_AGREEMENT = 'ch1.agr.record_signed';
const ACTION_HANDOVER_CLAIM = 'ch1.handover.claim';
const ACTION_HANDOVER_PM = 'ch1.handover.pm_decide';
const ACTION_CONDITION_WRITE = 'ch1.cond.pm_write';

const AUDIT_ASSIGN = 9922;
const AUDIT_TDD = 9923;
const AUDIT_BLOCKER = 9926;
const AUDIT_AGREEMENT = 9929;
const AUDIT_HANDOVER = 9930;

const PART_A = 9761;
const PART_B = 9762;
const CYCLE_PART_C = 9771;
const CHECKLIST_KIND = 9501;
const MASTER_CHECKLIST = 9708;
const ARTIFACT_PHOTO = 9336;
const ARTIFACT_DOC = 9374;
const ARTIFACT_SIGNED = 9323;
const ARTIFACT_BLOCKER = 9335;
const ANSWER_PASS = 4101;
const ANSWER_NA = 4103;

const OUTSIDE_ROLE_CODES = new Set<number>([
  ROLE_CODE.DESIGN_AGENCY,
  ROLE_CODE.BUILD_VENDOR,
  ROLE_CODE.VENDOR_SITE_SUPERVISOR,
  ROLE_CODE.EXTERNAL_PARTY,
]);

export interface FileProofInput extends CameraProofSignal {
  readonly file_id: string;
  readonly sha256: string;
  readonly mime: string;
  readonly size_bytes: number;
  readonly capture_source_code: number;
  readonly artifact_kind_code?: number;
  readonly gps_accuracy_m?: number | null;
  readonly gps_signal_unavailable?: boolean;
  readonly gps_signal_received_at_utc?: string | null;
}

export interface SubmitTddAInput {
  readonly city_id: string;
  readonly name: string;
  readonly address: string;
  readonly monthly_rent_paise: number;
  readonly carpet_area_sqft: number;
  readonly rent_free_days: number;
  readonly landlord_name?: string;
  readonly broker_name?: string;
  readonly cluster_id?: string;
  readonly submitted_at_utc: string;
  readonly camera_proofs: readonly FileProofInput[];
}

export interface AssignPmInput {
  readonly pm_user_id: string;
  readonly expected_version: number;
}

export interface SubmitTddBInput extends EngineeringReadings {
  readonly fitment_score?: number;
  readonly expected_version: number;
  readonly submitted_at_utc: string;
  readonly camera_proofs: readonly FileProofInput[];
}

export interface ConfirmRiskNoteInput {
  readonly expected_version: number;
  readonly risk_treatment_text: string;
  readonly remaining_exposure_text: string;
}

export interface TurnTransitionInput {
  readonly to_code: number;
  readonly expected_version: number;
}

export interface RaiseBlockerInput {
  readonly description: string;
  readonly source_item_ref?: string;
  readonly expected_version: number;
}

export interface BlockerTransitionInput {
  readonly to_code: number;
  readonly expected_version: number;
  readonly camera_proof?: FileProofInput;
}

export interface RecordAgreementInput {
  readonly expected_version: number;
  readonly signed_on: string;
  readonly committed_handover_date: string;
  readonly rent_free_start_date: string;
  readonly rent_free_days: number;
  readonly rent_start_date: string;
  readonly melento_ref?: string;
  readonly signed_file: FileProofInput;
}

export interface CreateClaimInput {
  readonly claimed_date: string;
  readonly claim_note?: string;
}

export interface ClaimTransitionInput {
  readonly to_code: number;
  readonly expected_version: number;
  readonly reason?: string;
  readonly camera_proofs: readonly FileProofInput[];
}

interface StoreLock {
  readonly id: string;
  readonly status_code: number;
  readonly version: number;
  readonly city_id: string;
  readonly pm_user_id: string | null;
  readonly created_by: string;
  readonly prior_status_code: number | null;
  readonly property_ref: string;
}

interface TemplateItemRow {
  readonly id: string;
  readonly requires_photo: boolean;
  readonly na_allowed: boolean;
  readonly is_critical: boolean;
  readonly is_blocker_item: boolean;
}

interface LoadedTemplate {
  readonly id: string;
  readonly master_version_id: string;
  readonly items: TemplateItemRow[];
}

function assertAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

/** DM-W77: agency and outside vendors never see cost-bearing Chapter 1 tables. */
export function assertInternalReader(identity: NormalizedIdentity): void {
  if (
    identity.isOutside ||
    identity.vendorCompanyId !== null ||
    identity.roleCodes.some((code) => OUTSIDE_ROLE_CODES.has(code))
  ) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'Design agency and outside vendors cannot read internal Chapter 1 records.',
    );
  }
}

function requireCamera(proofs: readonly FileProofInput[]): FileProofInput {
  if (proofs.length === 0 || proofs.some((proof) => !isLiveCameraProof(proof))) {
    throw new AppError(
      'CAMERA_PROOF_REQUIRED',
      'A live camera photo (9301) with capture time and GPS is required.',
    );
  }
  const camera = proofs.find((proof) => isLiveCameraProof(proof));
  if (!camera) {
    throw new AppError('CAMERA_PROOF_REQUIRED', 'A live camera photo (9301) is required.');
  }
  return camera;
}

function num(value: number | string): number {
  return typeof value === 'number' ? value : Number(value);
}

async function aliasOf(tx: Queryable, code: number): Promise<string> {
  return fetchStateAlias(tx, code);
}

async function transition(tx: Queryable, input: Parameters<typeof executeStateTransition>[1], ctx: {
  readonly subjectTable: string;
  readonly subjectId: string;
  readonly currentVersion: number;
  readonly currentStatusCode: number;
  readonly currentStatusAlias: string;
}): Promise<{ readonly auditEventId: string }> {
  try {
    return await executeStateTransition(tx, input);
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: ctx.subjectTable,
      subjectId: ctx.subjectId,
      currentVersion: ctx.currentVersion,
      currentStatusCode: ctx.currentStatusCode,
      currentStatusAlias: ctx.currentStatusAlias,
    });
  }
}

async function domainAudit(
  tx: Queryable,
  input: {
    readonly storeId: string;
    readonly actorUserId: string;
    readonly eventTypeCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly fromCode: number;
    readonly toCode: number;
    readonly reasonCode: string;
    readonly after?: Record<string, number | string | boolean | null>;
  },
): Promise<void> {
  await recordAuditEvent(tx, {
    storeId: input.storeId,
    actorUserId: input.actorUserId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: input.eventTypeCode,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    fromCode: input.fromCode,
    toCode: input.toCode,
    delta: {
      before: { status_code: input.fromCode },
      after: { status_code: input.toCode, ...(input.after ?? {}) },
      reason_code: input.reasonCode,
    },
  });
}

function holder(roleCode: number, roleAlias: string, userId: string | null, due: Date | null): NextHolder {
  return {
    role_code: roleCode,
    role_alias: roleAlias,
    user_id: userId,
    display_name: null,
    due_at_utc: due ? due.toISOString() : null,
  };
}

async function lockStore(tx: Queryable, storeId: string): Promise<StoreLock | null> {
  const res = await tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    city_id: string;
    pm_user_id: string | null;
    created_by: string;
    prior_status_code: number | string | null;
    property_ref: string;
  }>(
    `SELECT id::text AS id,
            status_code,
            version,
            city_id::text AS city_id,
            pm_user_id::text AS pm_user_id,
            created_by::text AS created_by,
            prior_status_code,
            property_ref
     FROM tvastar.store
     WHERE id = $1::bigint
     FOR UPDATE`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    status_code: num(row.status_code),
    version: num(row.version),
    city_id: row.city_id,
    pm_user_id: row.pm_user_id,
    created_by: row.created_by,
    prior_status_code: row.prior_status_code == null ? null : num(row.prior_status_code),
    property_ref: row.property_ref,
  };
}

function assertStoreVersion(store: StoreLock, expected: number): void {
  if (store.version === expected) return;
  throw buildVersionConflictError({
    currentVersion: store.version,
    currentStatusCode: store.status_code,
    currentStatusAlias: null,
  });
}

async function loadTemplates(tx: Queryable, keys: readonly string[]): Promise<Map<string, LoadedTemplate>> {
  const head = await tx.query<{ id: string; checklist_key: string; master_version_id: string }>(
    `SELECT DISTINCT ON (t.checklist_key)
            t.id::text AS id,
            t.checklist_key,
            t.master_version_id::text AS master_version_id
     FROM tvastar.checklist_template t
     JOIN tvastar.master_version mv ON mv.id = t.master_version_id
     WHERE mv.kind_code = $2::smallint
       AND t.checklist_kind_code = $3::smallint
       AND t.checklist_key = ANY($1::text[])
       AND mv.effective_from <= now()
       AND (mv.effective_to IS NULL OR mv.effective_to > now())
     ORDER BY t.checklist_key, mv.version_no DESC, t.id DESC`,
    [keys, MASTER_CHECKLIST, CHECKLIST_KIND],
  );
  const map = new Map<string, LoadedTemplate>();
  if (head.rows.length === 0) return map;
  const ids = head.rows.map((row) => row.id);
  const items = await tx.query<{
    checklist_template_id: string;
    id: string;
    requires_photo: boolean;
    na_allowed: boolean;
    is_critical: boolean;
    is_blocker_item: boolean;
  }>(
    `SELECT checklist_template_id::text AS checklist_template_id,
            id::text AS id,
            requires_photo,
            na_allowed,
            is_critical,
            is_blocker_item
     FROM tvastar.checklist_template_item
     WHERE checklist_template_id = ANY($1::bigint[])
     ORDER BY sort_order ASC`,
    [ids],
  );
  for (const row of head.rows) {
    map.set(row.checklist_key, {
      id: row.id,
      master_version_id: row.master_version_id,
      items: items.rows
        .filter((item) => item.checklist_template_id === row.id)
        .map((item) => ({
          id: item.id,
          requires_photo: item.requires_photo,
          na_allowed: item.na_allowed,
          is_critical: item.is_critical,
          is_blocker_item: item.is_blocker_item,
        })),
    });
  }
  return map;
}

function templateMissing(key: string): AppError {
  return new AppError('GUARD_FAILED', 'Checklist template is not loaded.', {
    details: {
      blocked_by: {
        guard_key: key === 'tdd_b' ? 'tdd_b_template_loaded' : 'tdd_a_template_loaded',
        subject_table: 'checklist_template',
        subject_id: null,
        holder_role_code: ROLE_CODE.RETAIL_HEAD,
        holder_role_alias: null,
        holder_name: null,
      },
    },
  });
}

async function insertFile(
  tx: Queryable,
  actorUserId: string,
  storeId: string,
  proof: FileProofInput,
  artifactKind: number,
  now: Date,
): Promise<void> {
  await tx.query(
    `INSERT INTO tvastar.file_blob (
       id, sha256, mime, size_bytes, artifact_kind_code, capture_source_code,
       captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m, store_id, uploaded_by, received_at
     ) VALUES (
       $1::uuid, $2, $3, $4::bigint, $5::smallint, $6::smallint,
       $7::timestamptz, $8::int, $9::int, $10::int, $11::bigint, $12::bigint, $13::timestamptz
     )`,
    [
      proof.file_id,
      proof.sha256,
      proof.mime,
      proof.size_bytes,
      proof.artifact_kind_code ?? artifactKind,
      proof.capture_source_code,
      proof.captured_at_utc ?? null,
      proof.gps_lat_e6 ?? null,
      proof.gps_lng_e6 ?? null,
      proof.gps_accuracy_m ?? null,
      storeId,
      actorUserId,
      now.toISOString(),
    ],
  );
}

async function linkFile(
  tx: Queryable,
  fileId: string,
  storeId: string,
  artifactKind: number,
  subjectTable: string,
  subjectId: string,
  actorUserId: string,
): Promise<void> {
  await tx.query(
    `INSERT INTO tvastar.store_file_link (
       file_id, store_id, artifact_kind_code, subject_table, subject_id, linked_by
     ) VALUES ($1::uuid, $2::bigint, $3::smallint, $4, $5, $6::bigint)`,
    [fileId, storeId, artifactKind, subjectTable, subjectId, actorUserId],
  );
}

async function openTask(
  tx: Queryable,
  params: {
    readonly storeId: string;
    readonly stepKey: string;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly screenId: string;
    readonly ownerUserId: string;
    readonly now: Date;
    readonly limitDays: number | null;
    readonly noLimit: boolean;
    readonly waitsIfOoo: boolean;
    readonly reminderEveryDays: number | null;
  },
): Promise<{ readonly taskId: string; readonly dueAt: Date | null }> {
  const dueAt = params.noLimit
    ? null
    : computeDueAtUtc(params.now, params.limitDays, 'calendar_days_from_receipt');
  const mgr = await tx.query<{ reporting_manager_id: string | null }>(
    `SELECT reporting_manager_id::text AS reporting_manager_id
     FROM tvastar.app_user WHERE id = $1::bigint`,
    [params.ownerUserId],
  );
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, subject_table, subject_id, target_screen_id,
       owner_user_id, original_owner_user_id, escalation_manager_id,
       status_code, no_limit, waits_if_ooo, due_at, reminder_every_days
     ) VALUES (
       $1::bigint, $2, $3, $4, $5,
       $6::bigint, $6::bigint, $7::bigint,
       $8::smallint, $9, $10, $11::timestamptz, $12::smallint
     ) RETURNING id::text AS id`,
    [
      params.storeId,
      params.stepKey,
      params.subjectTable,
      params.subjectId,
      params.screenId,
      params.ownerUserId,
      mgr.rows[0]?.reporting_manager_id ?? null,
      TASK_STATUS.OPEN,
      params.noLimit,
      params.waitsIfOoo,
      dueAt ? dueAt.toISOString() : null,
      params.reminderEveryDays,
    ],
  );
  const taskId = inserted.rows[0]?.id;
  if (!taskId) throw new AppError('INTERNAL_ERROR', 'Task was not created.');
  await insertNotificationOutbox(tx, {
    dedupeKey: `${params.storeId}:${params.stepKey}:1:${params.subjectId}:${params.ownerUserId}:${NOTIFICATION_CHANNEL.SLACK}`,
    taskId,
    storeId: params.storeId,
    recipientUserId: params.ownerUserId,
    channelCode: NOTIFICATION_CHANNEL.SLACK,
    stepKey: params.stepKey,
    targetScreenId: params.screenId,
    payloadJson: {
      store_id: params.storeId,
      step_key: params.stepKey,
      target_screen_id: params.screenId,
    },
  });
  return { taskId, dueAt };
}

async function activeRoleUsers(tx: Queryable, roleCode: number): Promise<string[]> {
  const res = await tx.query<{ user_id: string }>(
    `SELECT u.id::text AS user_id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id AND g.role_code = $1::smallint AND g.revoked_at IS NULL
     WHERE u.active = true
     ORDER BY u.id`,
    [roleCode],
  );
  return res.rows.map((row) => row.user_id);
}

async function cityRoleUsers(tx: Queryable, roleCode: number, cityId: string): Promise<string[]> {
  const res = await tx.query<{ user_id: string }>(
    `SELECT u.id::text AS user_id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id AND g.role_code = $1::smallint AND g.revoked_at IS NULL
     WHERE u.active = true AND g.city_id = $2::bigint
     ORDER BY u.id`,
    [roleCode, cityId],
  );
  return res.rows.map((row) => row.user_id);
}

/** DM-W460: city grant, zone grant, or a fully unscoped Retail Head. */
export async function resolveCoveringRetailHeads(tx: Queryable, storeId: string): Promise<string[]> {
  const res = await tx.query<{ user_id: string }>(
    `SELECT DISTINCT u.id::text AS user_id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id
      AND g.role_code = $2::smallint
      AND g.revoked_at IS NULL
     JOIN tvastar.store s ON s.id = $1::bigint
     JOIN tvastar.city c ON c.id = s.city_id
     WHERE u.active = true
       AND (
         g.city_id = s.city_id
         OR (g.zone_id IS NOT NULL AND g.zone_id = c.zone_id)
         OR (g.zone_id IS NULL AND g.city_id IS NULL AND g.cluster_id IS NULL)
       )
     ORDER BY user_id`,
    [storeId, ROLE_CODE.RETAIL_HEAD],
  );
  return res.rows.map((row) => row.user_id);
}

async function dayLimitsVersionId(tx: Queryable): Promise<string> {
  const res = await tx.query<{ id: string }>(
    `SELECT id::text AS id
     FROM tvastar.master_version
     WHERE kind_code = 9701 AND sub_key = ''
       AND effective_from <= now()
       AND (effective_to IS NULL OR effective_to > now())
     ORDER BY version_no DESC
     LIMIT 1`,
  );
  const id = res.rows[0]?.id;
  if (!id) {
    throw new AppError('GUARD_FAILED', 'Day limits are not loaded.', {
      details: {
        blocked_by: {
          guard_key: 'day_limits_loaded',
          subject_table: 'master_version',
          subject_id: null,
          holder_role_code: ROLE_CODE.CPO,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  return id;
}

async function writeChecklist(
  tx: Queryable,
  params: {
    readonly storeId: string;
    readonly template: LoadedTemplate;
    readonly actorUserId: string;
    readonly submittedAt: string;
    readonly now: Date;
    readonly photoFileId: string | null;
    readonly passAll: boolean;
  },
): Promise<{ readonly runId: string; readonly signals: { is_critical: boolean; is_blocker_item: boolean; result_code: number }[] }> {
  const run = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.checklist_run (
       store_id, checklist_template_id, context_table, version_no,
       submitted_by, submitted_at, server_received_at
     ) VALUES (
       $1::bigint, $2::bigint, 'tdd_assessment', 1,
       $3::bigint, $4::timestamptz, $5::timestamptz
     ) RETURNING id::text AS id`,
    [params.storeId, params.template.id, params.actorUserId, params.submittedAt, params.now.toISOString()],
  );
  const runId = run.rows[0]?.id;
  if (!runId) throw new AppError('INTERNAL_ERROR', 'Checklist run was not created.');
  const signals: { is_critical: boolean; is_blocker_item: boolean; result_code: number }[] = [];
  for (const item of params.template.items) {
    let result = ANSWER_PASS;
    let photo: string | null = null;
    if (item.requires_photo) {
      if (!params.photoFileId) {
        throw new AppError('CAMERA_PROOF_REQUIRED', 'A camera photo is required for this checklist item.');
      }
      photo = params.photoFileId;
    } else if (item.na_allowed && params.passAll) {
      result = ANSWER_NA;
    }
    signals.push({
      is_critical: item.is_critical,
      is_blocker_item: item.is_blocker_item,
      result_code: result,
    });
    await tx.query(
      `INSERT INTO tvastar.checklist_item_answer (
         id, checklist_run_id, template_item_id, result_code, critical_flagged,
         photo_file_id, answered_by, answered_at, server_received_at
       ) VALUES (
         $1::uuid, $2::bigint, $3::bigint, $4::smallint, $5,
         $6::uuid, $7::bigint, $8::timestamptz, $9::timestamptz
       )`,
      [
        generateUuidV7(),
        runId,
        item.id,
        result,
        item.is_critical && result === 4102,
        photo,
        params.actorUserId,
        params.submittedAt,
        params.now.toISOString(),
      ],
    );
  }
  return { runId, signals };
}

async function insertAssessment(
  tx: Queryable,
  params: {
    readonly storeId: string;
    readonly partCode: number;
    readonly templateVersionId: string;
    readonly docTemplateVersionId: string | null;
    readonly checklistRunId: string;
    readonly hasRisk: boolean;
    readonly riskSummary: string | null;
    readonly actorUserId: string;
    readonly submittedAt: string;
    readonly now: Date;
    readonly answersJson: Record<string, number | boolean | string | null>;
  },
): Promise<string> {
  const res = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.tdd_assessment (
       store_id, part_code, version_no, template_version_id, doc_template_version_id,
       checklist_run_id, has_risk, risk_summary, submitted_by, submitted_at, server_received_at, answers_json
     ) VALUES (
       $1::bigint, $2::smallint, 1, $3::bigint, $4::bigint,
       $5::bigint, $6, $7, $8::bigint, $9::timestamptz, $10::timestamptz, $11::jsonb
     ) RETURNING id::text AS id`,
    [
      params.storeId,
      params.partCode,
      params.templateVersionId,
      params.docTemplateVersionId,
      params.checklistRunId,
      params.hasRisk,
      params.riskSummary,
      params.actorUserId,
      params.submittedAt,
      params.now.toISOString(),
      JSON.stringify(params.answersJson),
    ],
  );
  const id = res.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'TDD assessment was not created.');
  await tx.query(
    `UPDATE tvastar.checklist_run SET context_id = $2 WHERE id = $1::bigint`,
    [params.checklistRunId, id],
  );
  return id;
}

async function bumpStore(
  tx: Queryable,
  storeId: string,
  patch: { readonly statusCode?: number; readonly extraSets?: string; readonly extraValues?: readonly unknown[] },
): Promise<number> {
  const sets = ['version = version + 1'];
  const values: unknown[] = [storeId];
  if (patch.statusCode !== undefined) {
    values.push(patch.statusCode);
    sets.push(`status_code = $${values.length}::smallint`);
  }
  if (patch.extraSets) {
    sets.push(patch.extraSets);
    for (const value of patch.extraValues ?? []) values.push(value);
  }
  const res = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.store SET ${sets.join(', ')} WHERE id = $1::bigint RETURNING version`,
    values,
  );
  const version = res.rows[0]?.version;
  if (version == null) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  return num(version);
}


// ---------------------------------------------------------------------------
// Shared Ch1 helpers: commercial redaction, accepted-risk ledger, drafts, estimates.
// ---------------------------------------------------------------------------

/** L6: deep-null every `*_paise` key for callers without commercial visibility. */
export function redactCommercial<T>(identity: { readonly commercialAllowed: boolean }, value: T): T {
  if (identity.commercialAllowed) return value;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v !== null && typeof v === 'object' && !(v instanceof Date)) {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        out[k] = k.endsWith('_paise') ? null : walk(val);
      }
      return out;
    }
    return v;
  };
  return walk(value) as T;
}

/** Append-only accepted-risk ledger row (9391..9398). */
export async function recordAcceptedRisk(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: {
    readonly storeId: string;
    readonly entryKindCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly itemRef?: string | null;
    readonly reliedFacts?: readonly unknown[];
    readonly justification: string;
  },
  now: Date,
): Promise<void> {
  const justification = input.justification.trim() === '' ? 'Risk accepted by approver.' : input.justification.trim();
  await tx.query(
    `INSERT INTO tvastar.accepted_risk_entry (
       store_id, entry_kind_code, subject_table, subject_id, item_ref, relied_facts_json,
       justification, decided_by, decided_by_role_code, decided_at
     ) VALUES ($1::bigint, $2::smallint, $3, $4::bigint, $5, $6::jsonb, $7, $8::bigint, $9::smallint, $10::timestamptz)`,
    [
      input.storeId,
      input.entryKindCode,
      input.subjectTable,
      input.subjectId,
      input.itemRef ?? null,
      JSON.stringify(input.reliedFacts ?? []),
      justification,
      identity.userId,
      identity.roleCodes[0] ?? 9016,
      now.toISOString(),
    ],
  );
}

async function markDraftSubmitted(tx: Queryable, storeId: string, partCode: number, now: Date): Promise<void> {
  await tx.query(
    `UPDATE tvastar.tdd_draft SET submitted_at = $3::timestamptz
      WHERE store_id = $1::bigint AND part_code = $2::smallint AND submitted_at IS NULL`,
    [storeId, partCode, now.toISOString()],
  );
}

export async function saveTddDraft(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: { readonly part_code: number; readonly payload: Record<string, unknown>; readonly expected_version?: number },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, input.part_code === PART_B ? ACTION_TDD_B : ACTION_TDD_A);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const cur = await tx.query<{ id: string; version: number | string }>(
    `SELECT id::text AS id, version FROM tvastar.tdd_draft
      WHERE store_id = $1::bigint AND part_code = $2::smallint AND submitted_at IS NULL
      FOR UPDATE`,
    [storeId, input.part_code],
  );
  const row = cur.rows[0];
  let version = 1;
  let draftId: string;
  if (row) {
    if (input.expected_version !== undefined && num(row.version) !== input.expected_version) {
      throw buildVersionConflictError({ currentVersion: num(row.version), currentStatusCode: 0, currentStatusAlias: null });
    }
    version = num(row.version) + 1;
    draftId = row.id;
    await tx.query(
      `UPDATE tvastar.tdd_draft
          SET payload_json = $2::jsonb, version = $3::int, owner_user_id = $4::bigint, updated_at = $5::timestamptz
        WHERE id = $1::uuid`,
      [draftId, JSON.stringify(input.payload), version, identity.userId, now.toISOString()],
    );
  } else {
    const ins = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.tdd_draft (store_id, part_code, owner_user_id, payload_json, version, updated_at)
       VALUES ($1::bigint, $2::smallint, $3::bigint, $4::jsonb, 1, $5::timestamptz)
       RETURNING id::text AS id`,
      [storeId, input.part_code, identity.userId, JSON.stringify(input.payload), now.toISOString()],
    );
    draftId = ins.rows[0]?.id ?? '';
  }
  return {
    httpStatus: row ? 200 : 201,
    data: { draft_id: draftId, store_id: storeId, part_code: input.part_code, version, updated_at_utc: now.toISOString() },
    receipt: { receipt_id: draftId, received_at_utc: now.toISOString(), version, next_holder: null },
  };
}

export async function getTddDraft(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  partCode: number,
): Promise<Record<string, unknown> | null> {
  assertInternalReader(identity);
  const res = await tx.query<{ id: string; payload_json: unknown; version: number | string; updated_at: Date }>(
    `SELECT id::text AS id, payload_json, version, updated_at
       FROM tvastar.tdd_draft
      WHERE store_id = $1::bigint AND part_code = $2::smallint AND submitted_at IS NULL`,
    [storeId, partCode],
  );
  const r = res.rows[0];
  if (!r) return null;
  return {
    draft_id: r.id,
    store_id: storeId,
    part_code: partCode,
    payload: r.payload_json,
    version: num(r.version),
    updated_at_utc: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at,
  };
}

export interface SubmitUnmetEstimateInput {
  readonly handover_condition_id: string;
  readonly lines: readonly { readonly description: string; readonly amount_paise: number; readonly tax_paise: number }[];
  readonly currency_code?: string;
  readonly timing_consequence_note?: string;
}

export async function submitUnmetEstimate(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: SubmitUnmetEstimateInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertInternalReader(identity);
  if (!identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_ROLE', 'Commercial visibility is required to submit an Org estimate.');
  }
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const cond = await tx.query<{ status_code: number | string }>(
    `SELECT status_code FROM tvastar.handover_condition
      WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [input.handover_condition_id, storeId],
  );
  const condRow = cond.rows[0];
  if (!condRow) throw new AppError('NOT_FOUND', 'Handover condition not found.');
  if (num(condRow.status_code) !== 1304) {
    throw new AppError('ILLEGAL_TRANSITION', 'Org estimates apply only to an unmet (1304) condition.');
  }
  const subtotal = input.lines.reduce((a, l) => a + l.amount_paise, 0);
  const tax = input.lines.reduce((a, l) => a + l.tax_paise, 0);
  const ins = await tx.query<{ id: string; version_no: number | string }>(
    `INSERT INTO tvastar.unmet_condition_estimate (
       store_id, handover_condition_id, version_no, lines_json, subtotal_paise, tax_paise, total_paise,
       currency_code, timing_consequence_note, approval_cycle_id, submitted_by, server_received_at
     ) VALUES (
       $1::bigint, $2::bigint,
       COALESCE((SELECT MAX(version_no) FROM tvastar.unmet_condition_estimate WHERE handover_condition_id = $2::bigint), 0) + 1,
       $3::jsonb, $4::bigint, $5::bigint, $6::bigint, $7, $8, NULL, $9::bigint, $10::timestamptz
     ) RETURNING id::text AS id, version_no`,
    [
      storeId,
      input.handover_condition_id,
      JSON.stringify(input.lines),
      subtotal,
      tax,
      subtotal + tax,
      input.currency_code ?? 'INR',
      input.timing_consequence_note ?? null,
      identity.userId,
      now.toISOString(),
    ],
  );
  const id = ins.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Estimate was not created.');
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_HANDOVER,
    subjectTable: 'handover_condition',
    subjectId: input.handover_condition_id,
    delta: { after: { estimate_id: id }, reason_code: 'unmet_estimate_submitted' },
  });
  return {
    httpStatus: 201,
    data: {
      estimate_id: id,
      handover_condition_id: input.handover_condition_id,
      version_no: num(ins.rows[0]?.version_no ?? 1),
      subtotal_paise: subtotal,
      tax_paise: tax,
      total_paise: subtotal + tax,
    },
    receipt: { receipt_id: auditId, received_at_utc: now.toISOString(), version: 1, next_holder: null },
  };
}

export async function listUnmetEstimates(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>[]> {
  assertInternalReader(identity);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const res = await tx.query<Record<string, unknown>>(
    `SELECT id::text AS id, handover_condition_id::text AS handover_condition_id, version_no, lines_json,
            subtotal_paise::bigint AS subtotal_paise, tax_paise::bigint AS tax_paise, total_paise::bigint AS total_paise,
            currency_code, timing_consequence_note, approval_cycle_id::text AS approval_cycle_id,
            submitted_by::text AS submitted_by, server_received_at
       FROM tvastar.unmet_condition_estimate
      WHERE store_id = $1::bigint
      ORDER BY handover_condition_id, version_no`,
    [storeId],
  );
  const rows = res.rows.map((r) => ({
    ...r,
    subtotal_paise: r['subtotal_paise'] == null ? null : Number(r['subtotal_paise']),
    tax_paise: r['tax_paise'] == null ? null : Number(r['tax_paise']),
    total_paise: r['total_paise'] == null ? null : Number(r['total_paise']),
    lines_json: identity.commercialAllowed ? r['lines_json'] : null,
  }));
  return redactCommercial(identity, rows);
}

export async function decideConditionGoAhead(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  conditionId: string,
  input: { readonly go_ahead_status_code: number; readonly reason: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (!identity.roleCodes.includes(ROLE_CODE.RETAIL_HEAD)) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the Retail Head decides a handover-condition go-ahead.');
  }
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const cond = await tx.query<{ status_code: number | string }>(
    `SELECT status_code FROM tvastar.handover_condition
      WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [conditionId, storeId],
  );
  const condRow = cond.rows[0];
  if (!condRow) throw new AppError('NOT_FOUND', 'Handover condition not found.');
  if (num(condRow.status_code) !== 1304) {
    throw new AppError('ILLEGAL_TRANSITION', 'A go-ahead applies only to an unmet (1304) condition.');
  }
  await tx.query(
    `UPDATE tvastar.handover_condition
        SET go_ahead_status_code = $3::smallint, go_ahead_reason = $4, go_ahead_by = $5::bigint,
            go_ahead_at = $6::timestamptz, decided_by = $5::bigint, decided_at = $6::timestamptz,
            risk_accepted_by = $5::bigint
      WHERE id = $1::bigint AND store_id = $2::bigint`,
    [conditionId, storeId, input.go_ahead_status_code, input.reason, identity.userId, now.toISOString()],
  );
  await recordAcceptedRisk(
    tx,
    identity,
    {
      storeId,
      entryKindCode: 9395,
      subjectTable: 'handover_condition',
      subjectId: conditionId,
      justification: input.reason,
    },
    now,
  );
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_HANDOVER,
    subjectTable: 'handover_condition',
    subjectId: conditionId,
    delta: { after: { go_ahead_status_code: input.go_ahead_status_code }, reason_code: 'condition_go_ahead' },
  });
  return {
    data: { condition_id: conditionId, go_ahead_status_code: input.go_ahead_status_code, store_id: storeId },
    receipt: { receipt_id: auditId, received_at_utc: now.toISOString(), version: store.version, next_holder: null },
  };
}

export async function submitPartA(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: SubmitTddAInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_TDD_A);
  const camera = requireCamera(input.camera_proofs);
  const templates = await loadTemplates(tx, ['tdd_a', 'tdd_a_docs']);
  const partA = templates.get('tdd_a');
  const docs = templates.get('tdd_a_docs');
  if (!partA || partA.items.length === 0) throw templateMissing('tdd_a');
  if (!docs) throw templateMissing('tdd_a_docs');

  const city = await tx.query<{ city_code: string; zone_id: string | null; active: boolean }>(
    `SELECT city_code, zone_id::text AS zone_id, active
     FROM tvastar.city WHERE id = $1::bigint FOR UPDATE`,
    [input.city_id],
  );
  const cityRow = city.rows[0];
  if (!cityRow || !cityRow.active) {
    throw new AppError('VALIDATION_FAILED', 'City is not active.', {
      details: { field_errors: [{ field: 'city_id', reason: 'unknown_city' }] },
    });
  }
  if (
    !identity.scopeAll &&
    !identity.cityIds.includes(input.city_id) &&
    !(cityRow.zone_id != null && identity.zoneIds.includes(cityRow.zone_id))
  ) {
    throw new AppError('FORBIDDEN_SCOPE', 'This city is outside your scope.');
  }
  if (input.cluster_id) {
    const cluster = await tx.query<{ city_id: string }>(
      `SELECT city_id::text AS city_id FROM tvastar.cluster WHERE id = $1::bigint AND active = true`,
      [input.cluster_id],
    );
    if (cluster.rows[0]?.city_id !== input.city_id) {
      throw new AppError('VALIDATION_FAILED', 'Cluster does not belong to this city.', {
        details: { field_errors: [{ field: 'cluster_id', reason: 'city_mismatch' }] },
      });
    }
  }

  const seq = await tx.query<{ seq: number | string; city_code: string }>(
    `UPDATE tvastar.city
     SET next_property_seq = next_property_seq + 1
     WHERE id = $1::bigint
     RETURNING (next_property_seq - 1) AS seq, city_code`,
    [input.city_id],
  );
  const seqRow = seq.rows[0];
  if (!seqRow) throw new AppError('NOT_FOUND', 'City not found.');
  const propertyRef = `${seqRow.city_code}-P-${String(num(seqRow.seq)).padStart(4, '0')}`;
  const dayLimitsId = await dayLimitsVersionId(tx);
  // M4: only a fine GPS fix (<=100 m, valid WGS84) may seed the store master pin.
  const pinOk =
    camera.gps_lat_e6 != null &&
    camera.gps_lng_e6 != null &&
    (camera.gps_accuracy_m ?? 999) <= 100 &&
    Math.abs(camera.gps_lat_e6) <= 90_000_000 &&
    Math.abs(camera.gps_lng_e6) <= 180_000_000;

  const inserted = await tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.store (
       property_ref, project_type_code, city_id, cluster_id, name, address,
       gps_lat_e6, gps_lng_e6,
       carpet_area_sqft, monthly_rent_paise, landlord_name, status_code,
       day_limits_version_id, rent_free_days, created_by, broker_name
     ) VALUES (
       $1, $2::smallint, $3::bigint, $4::bigint, $5, $6,
       $7::int, $8::int,
       $9, $10::bigint, $11, $12::smallint,
       $13::bigint, $14::smallint, $15::bigint, $16::text
     ) RETURNING id::text AS id, version`,
    [
      propertyRef,
      PROJECT_TYPE.NEW_STORE_BUILDOUT,
      input.city_id,
      input.cluster_id ?? null,
      input.name,
      input.address,
      pinOk ? camera.gps_lat_e6 : null,
      pinOk ? camera.gps_lng_e6 : null,
      input.carpet_area_sqft,
      input.monthly_rent_paise,
      input.landlord_name ?? null,
      STORE_STATUS.SHORTLISTED,
      dayLimitsId,
      input.rent_free_days,
      identity.userId,
      input.broker_name ?? null,
    ],
  );
  const storeId = inserted.rows[0]?.id;
  if (!storeId) throw new AppError('INTERNAL_ERROR', 'Store was not created.');

  await markDraftSubmitted(tx, storeId, PART_A, now);
  await insertFile(tx, identity.userId, storeId, camera, ARTIFACT_PHOTO, now);
  const partRun = await writeChecklist(tx, {
    storeId,
    template: partA,
    actorUserId: identity.userId,
    submittedAt: input.submitted_at_utc,
    now,
    photoFileId: camera.file_id,
    passAll: true,
  });
  const docRun = await writeChecklist(tx, {
    storeId,
    template: docs,
    actorUserId: identity.userId,
    submittedAt: input.submitted_at_utc,
    now,
    photoFileId: null,
    passAll: true,
  });
  const risk = deriveHasRisk({ answers: [...partRun.signals, ...docRun.signals] });
  const assessmentId = await insertAssessment(tx, {
    storeId,
    partCode: PART_A,
    templateVersionId: partA.master_version_id,
    docTemplateVersionId: docs.master_version_id,
    checklistRunId: partRun.runId,
    hasRisk: risk.hasRisk,
    riskSummary: risk.riskSummary,
    actorUserId: identity.userId,
    submittedAt: input.submitted_at_utc,
    now,
    answersJson: { has_risk: risk.hasRisk },
  });
  await tx.query(`UPDATE tvastar.checklist_run SET context_id = $2 WHERE id = $1::bigint`, [
    docRun.runId,
    assessmentId,
  ]);
  await linkFile(tx, camera.file_id, storeId, ARTIFACT_PHOTO, 'tdd_assessment', assessmentId, identity.userId);

  const alias1001 = await aliasOf(tx, STORE_STATUS.SHORTLISTED);
  await transition(
    tx,
    {
      fromCode: 0,
      toCode: STORE_STATUS.SHORTLISTED,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: storeId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
      delta: { before: { status_code: 0 }, after: { status_code: STORE_STATUS.SHORTLISTED }, reason_code: 'property_shortlisted' },
    },
    {
      subjectTable: 'store',
      subjectId: storeId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: alias1001,
    },
  );
  const alias1002 = await aliasOf(tx, STORE_STATUS.TDD_PART_A_FILLED);
  const moved = await transition(
    tx,
    {
      fromCode: STORE_STATUS.SHORTLISTED,
      toCode: STORE_STATUS.TDD_PART_A_FILLED,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: storeId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { tdd_part_a_submitted: true } },
      delta: {
        before: { status_code: STORE_STATUS.SHORTLISTED },
        after: { status_code: STORE_STATUS.TDD_PART_A_FILLED, tdd_assessment_id: assessmentId },
        reason_code: 'tdd_a_submitted',
      },
    },
    {
      subjectTable: 'store',
      subjectId: storeId,
      currentVersion: 1,
      currentStatusCode: STORE_STATUS.SHORTLISTED,
      currentStatusAlias: alias1001,
    },
  );
  const version = await bumpStore(tx, storeId, { statusCode: STORE_STATUS.TDD_PART_A_FILLED });
  await domainAudit(tx, {
    storeId,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_TDD,
    subjectTable: 'store',
    subjectId: storeId,
    fromCode: STORE_STATUS.SHORTLISTED,
    toCode: STORE_STATUS.TDD_PART_A_FILLED,
    reasonCode: 'tdd_a_submitted',
    after: { tdd_assessment_id: assessmentId },
  });

  await recomputeStoreBoardHealth(tx, storeId, now);
  const projHeads = await activeRoleUsers(tx, ROLE_CODE.PROJECT_HEAD);
  const projHeadId = projHeads[0];
  if (!projHeadId) {
    throw new AppError('GUARD_FAILED', 'No Project Head is available to assign a PM.', {
      details: {
        blocked_by: {
          guard_key: 'proj_head_available',
          subject_table: 'store',
          subject_id: storeId,
          holder_role_code: ROLE_CODE.PROJECT_HEAD,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  const opened = await openTask(tx, {
    storeId,
    stepKey: '1.2.assign_pm',
    subjectTable: 'store',
    subjectId: storeId,
    screenId: 's_ch1_property_new',
    ownerUserId: projHeadId,
    now,
    limitDays: 1,
    noLimit: false,
    waitsIfOoo: false,
    reminderEveryDays: null,
  });
  const projAlias = await aliasOf(tx, ROLE_CODE.PROJECT_HEAD);
  return {
    httpStatus: 201,
    data: {
      store_id: storeId,
      property_ref: propertyRef,
      status_code: STORE_STATUS.TDD_PART_A_FILLED,
      status_alias: alias1002,
      version,
      tdd_assessment_id: assessmentId,
      version_no: 1,
      server_received_at_utc: now.toISOString(),
      assign_pm_task_id: opened.taskId,
      assign_pm_due_at_utc: opened.dueAt ? opened.dueAt.toISOString() : null,
    },
    receipt: {
      receipt_id: moved.auditEventId,
      received_at_utc: now.toISOString(),
      version,
      next_holder: holder(ROLE_CODE.PROJECT_HEAD, projAlias, projHeadId, opened.dueAt),
    },
  };
}

export async function assignPm(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: AssignPmInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_ASSIGN_PM);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  assertStoreVersion(store, input.expected_version);
  const grant = await tx.query<{ ok: number }>(
    `SELECT 1 AS ok
     FROM tvastar.user_role_grant g
     JOIN tvastar.city c ON c.id = $3::bigint
     WHERE g.user_id = $1::bigint
       AND g.role_code = $2::smallint
       AND g.revoked_at IS NULL
       AND (
         g.city_id = c.id
         OR (g.zone_id IS NOT NULL AND g.zone_id = c.zone_id)
       )
     LIMIT 1`,
    [input.pm_user_id, ROLE_CODE.PM, store.city_id],
  );
  if (!grant.rows[0]) {
    throw new AppError('VALIDATION_FAILED', 'PM has no live grant for this city.', {
      details: { field_errors: [{ field: 'pm_user_id', reason: 'city_mismatch' }] },
    });
  }
  const version = await bumpStore(tx, storeId, {
    extraSets: `pm_user_id = $2::bigint`,
    extraValues: [input.pm_user_id],
  });
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_ASSIGN,
    subjectTable: 'store',
    subjectId: storeId,
    fromCode: store.status_code,
    toCode: store.status_code,
    delta: {
      before: { pm_user_id: store.pm_user_id, status_code: store.status_code },
      after: { pm_user_id: input.pm_user_id, status_code: store.status_code },
      reason_code: 'pm_assigned',
    },
  });
  await tx.query(
    `UPDATE tvastar.task
     SET status_code = $3::smallint, completed_at = $4::timestamptz, completed_by = $5::bigint, version = version + 1
     WHERE store_id = $1::bigint AND step_key = '1.2.assign_pm' AND status_code = $2::smallint`,
    [storeId, TASK_STATUS.OPEN, TASK_STATUS.COMPLETED, now.toISOString(), identity.userId],
  );
  const alias = await aliasOf(tx, store.status_code);
  const pmAlias = await aliasOf(tx, ROLE_CODE.PM);
  return {
    data: {
      store_id: storeId,
      status_code: store.status_code,
      status_alias: alias,
      version,
      pm_user_id: input.pm_user_id,
    },
    receipt: {
      receipt_id: auditId,
      received_at_utc: now.toISOString(),
      version,
      next_holder: holder(ROLE_CODE.PM, pmAlias, input.pm_user_id, null),
    },
  };
}

async function dispatchPartC(
  tx: Queryable,
  store: StoreLock,
  actorUserId: string,
  hasRisk: boolean,
  assessmentId: string,
  now: Date,
): Promise<{ readonly cycleId: string; readonly turns: { id: string; approver_role_code: number; assigned_user_id: string | null; status_code: number; round_no: number }[] }> {
  const cycle = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.approval_cycle (
       store_id, kind_code, subject_table, subject_id, subject_version, cycle_no, round_no
     ) VALUES ($1::bigint, $2::smallint, 'store', $1::bigint, $3::int, 1, 1)
     RETURNING id::text AS id`,
    [store.id, CYCLE_PART_C, store.version],
  );
  const cycleId = cycle.rows[0]?.id;
  if (!cycleId) throw new AppError('INTERNAL_ERROR', 'Approval cycle was not opened.');

  const cityHeads = await cityRoleUsers(tx, ROLE_CODE.CITY_HEAD, store.city_id);
  const retailHeads = await resolveCoveringRetailHeads(tx, store.id);
  const projHeads = await activeRoleUsers(tx, ROLE_CODE.PROJECT_HEAD);
  if (retailHeads.length === 0) {
    throw new AppError('GUARD_FAILED', 'No covering Retail Head for this store.', {
      details: {
        blocked_by: {
          guard_key: 'covering_retail_head',
          subject_table: 'store',
          subject_id: store.id,
          holder_role_code: ROLE_CODE.RETAIL_HEAD,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  const slots: { role: number; users: string[] }[] = [
    { role: ROLE_CODE.CITY_HEAD, users: cityHeads },
    { role: ROLE_CODE.RETAIL_HEAD, users: retailHeads },
    { role: ROLE_CODE.PROJECT_HEAD, users: projHeads },
  ];
  if (hasRisk) {
    slots.push({ role: ROLE_CODE.CFO, users: await activeRoleUsers(tx, ROLE_CODE.CFO) });
  }
  const turns: { id: string; approver_role_code: number; assigned_user_id: string | null; status_code: number; round_no: number }[] = [];
  const due = computeDueAtUtc(now, 1, 'calendar_days_from_receipt');
  for (const slot of slots) {
    const assigned = slot.users.length === 1 ? slot.users[0]! : null;
    const turn = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.approval_turn (
         approval_cycle_id, round_no, approver_role_code, assigned_user_id, status_code, due_at, tdd_b_version_no
       ) VALUES ($1::bigint, 1, $2::smallint, $3::bigint, $4::smallint, $5::timestamptz, 1)
       RETURNING id::text AS id`,
      [cycleId, slot.role, assigned, APPROVAL_TURN_STATUS.WAITING, due ? due.toISOString() : null],
    );
    const turnId = turn.rows[0]?.id;
    if (!turnId) throw new AppError('INTERNAL_ERROR', 'Approval turn was not created.');
    await transition(
      tx,
      {
        fromCode: 0,
        toCode: APPROVAL_TURN_STATUS.WAITING,
        roleCodes: [ROLE_CODE.PM],
        subjectTable: 'approval_turn',
        subjectId: turnId,
        storeId: store.id,
        actorUserId,
        originCode: AUDIT_ORIGIN_CODE.api,
        delta: {
          before: { status_code: 0 },
          after: { status_code: APPROVAL_TURN_STATUS.WAITING, approver_role_code: slot.role },
          reason_code: 'part_c_turn_opened',
        },
      },
      {
        subjectTable: 'approval_turn',
        subjectId: turnId,
        currentVersion: 1,
        currentStatusCode: 0,
        currentStatusAlias: 'waiting',
      },
    );
    const recipients = assigned ? [assigned] : slot.users;
    for (const userId of recipients) {
      await openTask(tx, {
        storeId: store.id,
        stepKey: '1.4',
        subjectTable: 'approval_turn',
        subjectId: turnId,
        screenId: 's_ch1_tdd_c',
        ownerUserId: userId,
        now,
        limitDays: 1,
        noLimit: false,
        waitsIfOoo: false,
        reminderEveryDays: null,
      });
    }
    turns.push({
      id: turnId,
      approver_role_code: slot.role,
      assigned_user_id: assigned,
      status_code: APPROVAL_TURN_STATUS.WAITING,
      round_no: 1,
    });
  }
  void assessmentId;
  return { cycleId, turns };
}

export async function submitPartB(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: SubmitTddBInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_TDD_B);
  const camera = requireCamera(input.camera_proofs);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  assertStoreVersion(store, input.expected_version);
  if (store.status_code !== STORE_STATUS.TDD_PART_A_FILLED) {
    throw new AppError('ILLEGAL_TRANSITION', 'Part B is submitted from TDD Part A filled.', {
      details: {
        conflict: {
          current_version: store.version,
          current_status_code: store.status_code,
          current_status_alias: null,
          allowed_to_codes: [STORE_STATUS.TDD_PART_B_FILLED],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  if (store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the assigned PM can submit Part B.');
  }
  const templates = await loadTemplates(tx, ['tdd_b']);
  const partB = templates.get('tdd_b');
  if (!partB || partB.items.length === 0) throw templateMissing('tdd_b');
  await insertFile(tx, identity.userId, storeId, camera, ARTIFACT_PHOTO, now);
  const run = await writeChecklist(tx, {
    storeId,
    template: partB,
    actorUserId: identity.userId,
    submittedAt: input.submitted_at_utc,
    now,
    photoFileId: camera.file_id,
    passAll: true,
  });
  const risk = deriveHasRisk({
    readings: {
      power_load_kw: input.power_load_kw,
      ceiling_height_ft: input.ceiling_height_ft,
      carpet_area_sqft: input.carpet_area_sqft,
      frontage_ft: input.frontage_ft,
    },
    answers: run.signals,
  });
  const assessmentId = await insertAssessment(tx, {
    storeId,
    partCode: PART_B,
    templateVersionId: partB.master_version_id,
    docTemplateVersionId: null,
    checklistRunId: run.runId,
    hasRisk: risk.hasRisk,
    riskSummary: risk.riskSummary,
    actorUserId: identity.userId,
    submittedAt: input.submitted_at_utc,
    now,
    answersJson: {
      power_load_kw: input.power_load_kw,
      ceiling_height_ft: input.ceiling_height_ft,
      carpet_area_sqft: input.carpet_area_sqft,
      frontage_ft: input.frontage_ft,
      has_risk: risk.hasRisk,
    },
  });
  await linkFile(tx, camera.file_id, storeId, ARTIFACT_PHOTO, 'tdd_assessment', assessmentId, identity.userId);

  const alias1002 = await aliasOf(tx, store.status_code);
  await transition(
    tx,
    {
      fromCode: STORE_STATUS.TDD_PART_A_FILLED,
      toCode: STORE_STATUS.TDD_PART_B_FILLED,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: storeId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { tdd_part_b_submitted: true } },
      delta: {
        before: { status_code: STORE_STATUS.TDD_PART_A_FILLED },
        after: { status_code: STORE_STATUS.TDD_PART_B_FILLED, tdd_assessment_id: assessmentId, has_risk: risk.hasRisk },
        reason_code: 'tdd_b_submitted',
      },
    },
    {
      subjectTable: 'store',
      subjectId: storeId,
      currentVersion: store.version,
      currentStatusCode: store.status_code,
      currentStatusAlias: alias1002,
    },
  );
  await bumpStore(tx, storeId, { statusCode: STORE_STATUS.TDD_PART_B_FILLED });
  const templateSqft = [100, 200, 300].reduce((best, t) =>
    Math.abs(t - input.carpet_area_sqft) < Math.abs(best - input.carpet_area_sqft) ? t : best,
  );
  await tx.query(
    `UPDATE tvastar.store
        SET template_sqft = COALESCE($2::smallint, template_sqft),
            fitment_score = COALESCE($3::numeric, fitment_score)
      WHERE id = $1::bigint`,
    [storeId, templateSqft, input.fitment_score ?? null],
  );
  await markDraftSubmitted(tx, storeId, PART_B, now);
  const dispatched = await dispatchPartC(tx, { ...store, status_code: STORE_STATUS.TDD_PART_B_FILLED }, identity.userId, risk.hasRisk, assessmentId, now);
  const alias1003 = await aliasOf(tx, STORE_STATUS.TDD_PART_B_FILLED);
  const moved = await transition(
    tx,
    {
      fromCode: STORE_STATUS.TDD_PART_B_FILLED,
      toCode: STORE_STATUS.WITH_APPROVERS,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: storeId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { part_c_cycle_opened: true } },
      delta: {
        before: { status_code: STORE_STATUS.TDD_PART_B_FILLED },
        after: { status_code: STORE_STATUS.WITH_APPROVERS, has_risk: risk.hasRisk },
        reason_code: 'part_c_opened',
      },
    },
    {
      subjectTable: 'store',
      subjectId: storeId,
      currentVersion: store.version + 1,
      currentStatusCode: STORE_STATUS.TDD_PART_B_FILLED,
      currentStatusAlias: alias1003,
    },
  );
  const version = await bumpStore(tx, storeId, { statusCode: STORE_STATUS.WITH_APPROVERS });
  await recomputeStoreBoardHealth(tx, storeId, now);
  await domainAudit(tx, {
    storeId,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_TDD,
    subjectTable: 'tdd_assessment',
    subjectId: assessmentId,
    fromCode: STORE_STATUS.TDD_PART_A_FILLED,
    toCode: STORE_STATUS.WITH_APPROVERS,
    reasonCode: 'tdd_b_submitted',
    after: { has_risk: risk.hasRisk, tdd_assessment_id: assessmentId },
  });
  const alias = await aliasOf(tx, STORE_STATUS.WITH_APPROVERS);
  return {
    data: {
      store_id: storeId,
      status_code: STORE_STATUS.WITH_APPROVERS,
      status_alias: alias,
      version,
      tdd_assessment_id: assessmentId,
      has_risk: risk.hasRisk,
      risk_summary: risk.riskSummary,
      dispatched_role_codes: dispatched.turns.map((turn) => turn.approver_role_code),
      turns: dispatched.turns,
      cycle_id: dispatched.cycleId,
    },
    receipt: {
      receipt_id: moved.auditEventId,
      received_at_utc: now.toISOString(),
      version,
      next_holder: null,
    },
  };
}

async function latestPartB(tx: Queryable, storeId: string): Promise<{ id: string; has_risk: boolean } | null> {
  const res = await tx.query<{ id: string; has_risk: boolean }>(
    `SELECT id::text AS id, has_risk
     FROM tvastar.tdd_assessment
     WHERE store_id = $1::bigint AND part_code = $2::smallint
     ORDER BY version_no DESC
     LIMIT 1`,
    [storeId, PART_B],
  );
  return res.rows[0] ?? null;
}

async function maybeEmitM1(
  tx: Queryable,
  identity: NormalizedIdentity,
  store: StoreLock,
  now: Date,
): Promise<{ readonly emitted: boolean; readonly version: number; readonly auditId: string | null }> {
  if (store.status_code !== STORE_STATUS.WITH_APPROVERS) {
    return { emitted: false, version: store.version, auditId: null };
  }
  const partB = await latestPartB(tx, store.id);
  if (!partB) return { emitted: false, version: store.version, auditId: null };
  const note = await tx.query(
    `SELECT 1 FROM tvastar.tdd_risk_note_confirmation WHERE tdd_assessment_id = $1::bigint LIMIT 1`,
    [partB.id],
  );
  const open = await tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n FROM tvastar.hard_blocker
     WHERE store_id = $1::bigint AND status_code IN (1510, 1530)`,
    [store.id],
  );
  const cycle = await tx.query<{ id: string; round_no: number | string }>(
    `SELECT id::text AS id, round_no
     FROM tvastar.approval_cycle
     WHERE store_id = $1::bigint AND kind_code = $2::smallint
     ORDER BY cycle_no DESC LIMIT 1`,
    [store.id, CYCLE_PART_C],
  );
  const cycleRow = cycle.rows[0];
  if (!cycleRow) return { emitted: false, version: store.version, auditId: null };
  const turns = await tx.query<{ approver_role_code: number | string; status_code: number | string }>(
    `SELECT approver_role_code, status_code
     FROM tvastar.approval_turn
     WHERE approval_cycle_id = $1::bigint AND round_no = $2::smallint`,
    [cycleRow.id, cycleRow.round_no],
  );
  const ready = allPartCTurnsApprovedOrOverruled({
    turns: turns.rows.map((row) => ({
      role_code: num(row.approver_role_code),
      status_code: num(row.status_code),
    })),
    hasRisk: partB.has_risk,
    riskNoteConfirmed: note.rows.length > 0,
    openBlockerCount: num(open.rows[0]?.n ?? 0),
  });
  if (!ready) return { emitted: false, version: store.version, auditId: null };
  const alias = await aliasOf(tx, store.status_code);
  const moved = await transition(
    tx,
    {
      fromCode: STORE_STATUS.WITH_APPROVERS,
      toCode: STORE_STATUS.SIGNED_OFF_M1,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: store.id,
      storeId: store.id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { all_part_c_turns_approved_or_overruled: true } },
      delta: {
        before: { status_code: STORE_STATUS.WITH_APPROVERS },
        after: { status_code: STORE_STATUS.SIGNED_OFF_M1, has_risk: partB.has_risk },
        reason_code: 'm1_emitted',
      },
    },
    {
      subjectTable: 'store',
      subjectId: store.id,
      currentVersion: store.version,
      currentStatusCode: store.status_code,
      currentStatusAlias: alias,
    },
  );
  const version = await bumpStore(tx, store.id, { statusCode: STORE_STATUS.SIGNED_OFF_M1 });
  if (store.pm_user_id) {
    await openTask(tx, {
      storeId: store.id,
      stepKey: '1.5',
      subjectTable: 'store',
      subjectId: store.id,
      screenId: 's_ch1_handover_conditions',
      ownerUserId: store.pm_user_id,
      now,
      limitDays: null,
      noLimit: true,
      waitsIfOoo: false,
      reminderEveryDays: 3,
    });
  }
  await domainAudit(tx, {
    storeId: store.id,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_TDD,
    subjectTable: 'store',
    subjectId: store.id,
    fromCode: STORE_STATUS.WITH_APPROVERS,
    toCode: STORE_STATUS.SIGNED_OFF_M1,
    reasonCode: 'm1_emitted',
    after: { has_risk: partB.has_risk },
  });
  return { emitted: true, version, auditId: moved.auditEventId };
}

export async function confirmRiskNote(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: ConfirmRiskNoteInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_TDD_B);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  assertStoreVersion(store, input.expected_version);
  if (store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the assigned PM can confirm the risk note.');
  }
  const partB = await latestPartB(tx, storeId);
  if (!partB || !partB.has_risk) {
    throw new AppError('VALIDATION_FAILED', 'Risk note confirmation applies only when Part B has risk.', {
      details: { field_errors: [{ field: 'has_risk', reason: 'not_required' }] },
    });
  }
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.tdd_risk_note_confirmation (
       store_id, tdd_assessment_id, risk_treatment_text, remaining_exposure_text, confirmed_by, confirmed_at
     ) VALUES ($1::bigint, $2::bigint, $3, $4, $5::bigint, $6::timestamptz)
     RETURNING id::text AS id`,
    [
      storeId,
      partB.id,
      input.risk_treatment_text,
      input.remaining_exposure_text,
      identity.userId,
      now.toISOString(),
    ],
  );
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_TDD,
    subjectTable: 'tdd_risk_note_confirmation',
    subjectId: inserted.rows[0]?.id ?? partB.id,
    fromCode: null,
    toCode: null,
    delta: {
      after: { tdd_assessment_id: partB.id, has_risk: true },
      reason_code: 'risk_note_confirmed',
    },
  });
  return {
    data: {
      store_id: storeId,
      status_code: store.status_code,
      version: store.version,
      risk_note_confirmed: true,
      confirmation_id: inserted.rows[0]?.id ?? null,
    },
    receipt: {
      receipt_id: auditId,
      received_at_utc: now.toISOString(),
      version: store.version,
      next_holder: null,
    },
  };
}

export async function getPartC(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>> {
  const store = await lockStore(tx, storeId);
  if (!store) {
    if (identity.roleCodes.includes(ROLE_CODE.RETAIL_HEAD) && !identity.scopeAll) {
      throw new AppError('FORBIDDEN_SCOPE', 'This store is outside your Retail Head scope.');
    }
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }
  const partB = await latestPartB(tx, storeId);
  const cycle = await tx.query<{ id: string; round_no: number | string }>(
    `SELECT id::text AS id, round_no
     FROM tvastar.approval_cycle
     WHERE store_id = $1::bigint AND kind_code = $2::smallint
     ORDER BY cycle_no DESC LIMIT 1`,
    [storeId, CYCLE_PART_C],
  );
  const cycleRow = cycle.rows[0];
  let turns: { id: string; approver_role_code: number; assigned_user_id: string | null; status_code: number; round_no: number }[] = [];
  if (cycleRow) {
    const rows = await tx.query<{
      id: string;
      approver_role_code: number | string;
      assigned_user_id: string | null;
      status_code: number | string;
      round_no: number | string;
    }>(
      `SELECT id::text AS id, approver_role_code, assigned_user_id::text AS assigned_user_id, status_code, round_no
       FROM tvastar.approval_turn
       WHERE approval_cycle_id = $1::bigint AND round_no = $2::smallint
       ORDER BY approver_role_code`,
      [cycleRow.id, cycleRow.round_no],
    );
    turns = rows.rows.map((row) => ({
      id: row.id,
      approver_role_code: num(row.approver_role_code),
      assigned_user_id: row.assigned_user_id,
      status_code: num(row.status_code),
      round_no: num(row.round_no),
    }));
  }
  const note = partB
    ? await tx.query(`SELECT 1 FROM tvastar.tdd_risk_note_confirmation WHERE tdd_assessment_id = $1::bigint LIMIT 1`, [partB.id])
    : { rows: [] };
  return {
    store_id: storeId,
    status_code: store.status_code,
    version: store.version,
    has_risk: partB?.has_risk ?? false,
    risk_note_confirmed: note.rows.length > 0,
    dispatched_role_codes: turns.map((turn) => turn.approver_role_code),
    turns,
  };
}

export async function decideApprovalTurn(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  turnId: string,
  input: TurnTransitionInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (input.to_code !== APPROVAL_TURN_STATUS.APPROVED) {
    throw new AppError('ILLEGAL_TRANSITION', 'This endpoint accepts approval (1102) in Chapter 1 Part C.', {
      details: {
        conflict: {
          current_version: input.expected_version,
          current_status_code: APPROVAL_TURN_STATUS.WAITING,
          current_status_alias: null,
          allowed_to_codes: [APPROVAL_TURN_STATUS.APPROVED],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  assertAction(identity, ACTION_TDD_C);
  const store = await lockStore(tx, storeId);
  if (!store) {
    if (identity.roleCodes.includes(ROLE_CODE.RETAIL_HEAD) && !identity.scopeAll) {
      throw new AppError('FORBIDDEN_SCOPE', 'This store is outside your Retail Head scope.');
    }
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }
  const turnRes = await tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    approver_role_code: number | string;
    assigned_user_id: string | null;
    round_no: number | string;
  }>(
    `SELECT t.id::text AS id, t.status_code, t.version, t.approver_role_code,
            t.assigned_user_id::text AS assigned_user_id, t.round_no
     FROM tvastar.approval_turn t
     JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
     WHERE t.id = $1::bigint AND c.store_id = $2::bigint AND c.kind_code = $3::smallint
     FOR UPDATE OF t`,
    [turnId, storeId, CYCLE_PART_C],
  );
  const turn = turnRes.rows[0];
  if (!turn) throw new AppError('NOT_FOUND', 'Approval turn not found.');
  const turnVersion = num(turn.version);
  const turnStatus = num(turn.status_code);
  const roleCode = num(turn.approver_role_code);
  if (turnVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion: turnVersion,
      currentStatusCode: turnStatus,
      currentStatusAlias: null,
    });
  }
  let isOooManager = false;
  if (turn.assigned_user_id != null && turn.assigned_user_id !== identity.userId) {
    const oooRes = await tx.query<{ covered: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM tvastar.app_user u
          WHERE u.id = $1::bigint
            AND u.ooo_active = true
            AND u.reporting_manager_id = $2::bigint
       ) AS covered`,
      [turn.assigned_user_id, identity.userId],
    );
    isOooManager = oooRes.rows[0]?.covered === true;
  }
  const isAssignedOrOoo =
    turn.assigned_user_id == null || turn.assigned_user_id === identity.userId || isOooManager;
  if (!isAssignedOrOoo) {
    throw new AppError('FORBIDDEN_ROLE', 'This turn is assigned to another person.');
  }
  if (!isOooManager && !identity.roleCodes.includes(roleCode)) {
    throw new AppError('FORBIDDEN_ROLE', 'This turn belongs to another role.');
  }
  if (!isOooManager && roleCode === ROLE_CODE.RETAIL_HEAD) {
    const covering = await resolveCoveringRetailHeads(tx, storeId);
    if (!covering.includes(identity.userId)) {
      throw new AppError('FORBIDDEN_SCOPE', 'Your Retail Head grant does not cover this store.');
    }
  }
  if (!isOooManager && roleCode === ROLE_CODE.CITY_HEAD && !identity.scopeAll && !identity.cityIds.includes(store.city_id)) {
    throw new AppError('FORBIDDEN_SCOPE', 'This city is outside your scope.');
  }
  if (roleCode === ROLE_CODE.CFO) {
    const partB = await latestPartB(tx, storeId);
    if (!partB?.has_risk) {
      throw new AppError('FORBIDDEN_ROLE', 'CFO joins Part C only when the TDD has risk.');
    }
  }
  const effectiveRoles = isOooManager ? [...new Set([...identity.roleCodes, roleCode])] : identity.roleCodes;
  const alias = await aliasOf(tx, turnStatus);
  const moved = await transition(
    tx,
    {
      fromCode: turnStatus,
      toCode: APPROVAL_TURN_STATUS.APPROVED,
      roleCodes: effectiveRoles,
      subjectTable: 'approval_turn',
      subjectId: turnId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { assigned_approver_or_ooo_manager: isAssignedOrOoo } },
      delta: {
        before: { status_code: turnStatus },
        after: { status_code: APPROVAL_TURN_STATUS.APPROVED, approver_role_code: roleCode },
        reason_code: 'turn_approved',
      },
    },
    {
      subjectTable: 'approval_turn',
      subjectId: turnId,
      currentVersion: turnVersion,
      currentStatusCode: turnStatus,
      currentStatusAlias: alias,
    },
  );
  await tx.query(
    `UPDATE tvastar.approval_turn
     SET status_code = $2::smallint, decided_by = $3::bigint, decided_at = $4::timestamptz, version = version + 1
     WHERE id = $1::bigint`,
    [turnId, APPROVAL_TURN_STATUS.APPROVED, identity.userId, now.toISOString()],
  );
  await tx.query(
    `UPDATE tvastar.task
     SET status_code = $4::smallint, completed_at = $5::timestamptz, completed_by = $3::bigint, version = version + 1
     WHERE store_id = $1::bigint AND subject_id = $2 AND step_key = '1.4'
       AND owner_user_id = $3::bigint AND status_code = $6::smallint`,
    [storeId, turnId, identity.userId, TASK_STATUS.COMPLETED, now.toISOString(), TASK_STATUS.OPEN],
  );
  await tx.query(
    `UPDATE tvastar.task
     SET status_code = $3::smallint, version = version + 1
     WHERE store_id = $1::bigint AND subject_id = $2 AND step_key = '1.4'
       AND status_code = $4::smallint AND owner_user_id <> $5::bigint`,
    [storeId, turnId, TASK_STATUS.CANCELLED, TASK_STATUS.OPEN, identity.userId],
  );
  const riskPartB = await latestPartB(tx, storeId);
  if (riskPartB?.has_risk) {
    await recordAcceptedRisk(
      tx,
      identity,
      {
        storeId,
        entryKindCode: 9393,
        subjectTable: 'store',
        subjectId: storeId,
        itemRef: `approval_turn:${turnId}`,
        reliedFacts: [{ tdd_assessment_id: riskPartB.id }],
        justification: 'Part C approver signed off with TDD risk noted.',
      },
      now,
    );
  }
  const m1 = await maybeEmitM1(tx, identity, store, now);
  const fresh = await lockStore(tx, storeId);
  return {
    data: {
      turn_id: turnId,
      turn_status_code: APPROVAL_TURN_STATUS.APPROVED,
      store_id: storeId,
      store_status_code: fresh?.status_code ?? store.status_code,
      store_version: fresh?.version ?? store.version,
      m1_emitted: m1.emitted,
    },
    receipt: {
      receipt_id: m1.auditId ?? moved.auditEventId,
      received_at_utc: now.toISOString(),
      version: fresh?.version ?? m1.version,
      next_holder: null,
    },
  };
}

export async function listHardBlockers(tx: Queryable, identity: NormalizedIdentity, storeId: string): Promise<Record<string, unknown>[]> {
  assertInternalReader(identity);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const rows = await tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT id::text AS id, status_code, version
     FROM tvastar.hard_blocker WHERE store_id = $1::bigint ORDER BY id`,
    [storeId],
  );
  return rows.rows.map((row) => ({
    id: row.id,
    status_code: num(row.status_code),
    version: num(row.version),
    store_status_code: store.status_code,
  }));
}

export async function raiseHardBlocker(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: RaiseBlockerInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertInternalReader(identity);
  assertAction(identity, ACTION_BLOCKER_RAISE);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  assertStoreVersion(store, input.expected_version);
  if (store.status_code !== STORE_STATUS.SIGNED_OFF_M1 && store.status_code !== STORE_STATUS.FROZEN_BY_HARD_BLOCKER) {
    throw new AppError('ILLEGAL_TRANSITION', 'A hard blocker freezes a signed-off store.', {
      details: {
        conflict: {
          current_version: store.version,
          current_status_code: store.status_code,
          current_status_alias: null,
          allowed_to_codes: [STORE_STATUS.FROZEN_BY_HARD_BLOCKER],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.hard_blocker (store_id, source_item_ref, raised_by, description, status_code)
     VALUES ($1::bigint, $2, $3::bigint, $4, $5::smallint)
     RETURNING id::text AS id`,
    [storeId, input.source_item_ref ?? null, identity.userId, input.description, HARD_BLOCKER_STATUS.OPEN],
  );
  const blockerId = inserted.rows[0]?.id;
  if (!blockerId) throw new AppError('INTERNAL_ERROR', 'Hard blocker was not created.');
  const aliasOpen = await aliasOf(tx, HARD_BLOCKER_STATUS.OPEN);
  const opened = await transition(
    tx,
    {
      fromCode: 0,
      toCode: HARD_BLOCKER_STATUS.OPEN,
      roleCodes: identity.roleCodes,
      subjectTable: 'hard_blocker',
      subjectId: blockerId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_BLOCKER,
      delta: {
        before: { status_code: 0 },
        after: { status_code: HARD_BLOCKER_STATUS.OPEN },
        reason_code: 'blocker_opened',
      },
    },
    {
      subjectTable: 'hard_blocker',
      subjectId: blockerId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: aliasOpen,
    },
  );
  let version = store.version;
  let storeStatus = store.status_code;
  if (store.status_code === STORE_STATUS.SIGNED_OFF_M1) {
    const alias = await aliasOf(tx, store.status_code);
    await transition(
      tx,
      {
        fromCode: STORE_STATUS.SIGNED_OFF_M1,
        toCode: STORE_STATUS.FROZEN_BY_HARD_BLOCKER,
        roleCodes: identity.roleCodes,
        subjectTable: 'store',
        subjectId: storeId,
        storeId,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        guardContext: { flags: { hard_blocker_open: true } },
        delta: {
          before: { status_code: STORE_STATUS.SIGNED_OFF_M1 },
          after: { status_code: STORE_STATUS.FROZEN_BY_HARD_BLOCKER },
          reason_code: 'blocker_opened',
        },
      },
      {
        subjectTable: 'store',
        subjectId: storeId,
        currentVersion: store.version,
        currentStatusCode: store.status_code,
        currentStatusAlias: alias,
      },
    );
    const bumped = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.store
       SET prior_status_code = status_code, status_code = $2::smallint, version = version + 1
       WHERE id = $1::bigint
       RETURNING version`,
      [storeId, STORE_STATUS.FROZEN_BY_HARD_BLOCKER],
    );
    version = num(bumped.rows[0]?.version ?? version);
    storeStatus = STORE_STATUS.FROZEN_BY_HARD_BLOCKER;
  }
  await recomputeStoreBoardHealth(tx, storeId, now);
  return {
    data: {
      blocker_id: blockerId,
      blocker_status_code: HARD_BLOCKER_STATUS.OPEN,
      blocker_version: 1,
      store_id: storeId,
      store_status_code: storeStatus,
      store_version: version,
    },
    receipt: {
      receipt_id: opened.auditEventId,
      received_at_utc: now.toISOString(),
      version,
      next_holder: null,
    },
  };
}

export async function transitionHardBlocker(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  blockerId: string,
  input: BlockerTransitionInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertInternalReader(identity);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const blockerRes = await tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    removal_file_id: string | null;
  }>(
    `SELECT id::text AS id, status_code, version, removal_file_id::text AS removal_file_id
     FROM tvastar.hard_blocker
     WHERE id = $1::bigint AND store_id = $2::bigint
     FOR UPDATE`,
    [blockerId, storeId],
  );
  const blocker = blockerRes.rows[0];
  if (!blocker) throw new AppError('NOT_FOUND', 'Hard blocker not found.');
  const fromCode = num(blocker.status_code);
  const blockerVersion = num(blocker.version);
  if (blockerVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion: blockerVersion,
      currentStatusCode: fromCode,
      currentStatusAlias: null,
    });
  }
  if (input.to_code === HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED) {
    assertAction(identity, ACTION_BLOCKER_PROOF);
    if (!input.camera_proof || !isLiveCameraProof(input.camera_proof)) {
      throw new AppError('CAMERA_PROOF_REQUIRED', 'Removal proof must be a live camera photo (9301).');
    }
    await insertFile(tx, identity.userId, storeId, input.camera_proof, ARTIFACT_BLOCKER, now);
    await linkFile(tx, input.camera_proof.file_id, storeId, ARTIFACT_BLOCKER, 'hard_blocker', blockerId, identity.userId);
    const alias = await aliasOf(tx, fromCode);
    const moved = await transition(
      tx,
      {
        fromCode,
        toCode: HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED,
        roleCodes: identity.roleCodes,
        subjectTable: 'hard_blocker',
        subjectId: blockerId,
        storeId,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_BLOCKER,
        guardContext: { flags: { removal_evidence_attached: true } },
        delta: {
          before: { status_code: fromCode },
          after: { status_code: HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED },
          reason_code: 'blocker_proof',
        },
      },
      {
        subjectTable: 'hard_blocker',
        subjectId: blockerId,
        currentVersion: blockerVersion,
        currentStatusCode: fromCode,
        currentStatusAlias: alias,
      },
    );
    await tx.query(
      `UPDATE tvastar.hard_blocker
       SET status_code = $2::smallint,
           removal_file_id = $3::uuid,
           evidence_submitted_by = $4::bigint,
           evidence_submitted_at = $5::timestamptz,
           version = version + 1
       WHERE id = $1::bigint`,
      [blockerId, HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED, input.camera_proof.file_id, identity.userId, now.toISOString()],
    );
    await recomputeStoreBoardHealth(tx, storeId, now);
    return {
      data: {
        blocker_id: blockerId,
        blocker_status_code: HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED,
        blocker_version: blockerVersion + 1,
        store_status_code: store.status_code,
        store_version: store.version,
      },
      receipt: {
        receipt_id: moved.auditEventId,
        received_at_utc: now.toISOString(),
        version: blockerVersion + 1,
        next_holder: null,
      },
    };
  }
  if (input.to_code === HARD_BLOCKER_STATUS.RELEASED_BY_HEAD) {
    assertAction(identity, ACTION_BLOCKER_RELEASE);
    if (!blocker.removal_file_id) {
      throw new AppError('GUARD_FAILED', 'Removal evidence is missing.', {
        details: {
          blocked_by: {
            guard_key: 'head_accepts_evidence',
            subject_table: 'hard_blocker',
            subject_id: blockerId,
            holder_role_code: ROLE_CODE.PROJECT_HEAD,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const file = await tx.query<{ capture_source_code: number | string; captured_at: Date | null; gps_lat_e6: number | null; gps_lng_e6: number | null }>(
      `SELECT capture_source_code, captured_at, gps_lat_e6, gps_lng_e6
       FROM tvastar.file_blob WHERE id = $1::uuid`,
      [blocker.removal_file_id],
    );
    const proof = file.rows[0];
    if (
      !proof ||
      num(proof.capture_source_code) !== CAPTURE_SOURCE.CAMERA ||
      proof.captured_at == null ||
      (proof.gps_lat_e6 == null) !== (proof.gps_lng_e6 == null)
    ) {
      throw new AppError('CAMERA_PROOF_REQUIRED', 'Head acceptance needs a camera removal photo.');
    }
    const alias = await aliasOf(tx, fromCode);
    const moved = await transition(
      tx,
      {
        fromCode,
        toCode: HARD_BLOCKER_STATUS.RELEASED_BY_HEAD,
        roleCodes: identity.roleCodes,
        subjectTable: 'hard_blocker',
        subjectId: blockerId,
        storeId,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_BLOCKER,
        guardContext: { flags: { head_accepts_evidence: true } },
        delta: {
          before: { status_code: fromCode },
          after: { status_code: HARD_BLOCKER_STATUS.RELEASED_BY_HEAD },
          reason_code: 'blocker_released',
        },
      },
      {
        subjectTable: 'hard_blocker',
        subjectId: blockerId,
        currentVersion: blockerVersion,
        currentStatusCode: fromCode,
        currentStatusAlias: alias,
      },
    );
    await tx.query(
      `UPDATE tvastar.hard_blocker
       SET status_code = $2::smallint, released_by = $3::bigint, released_at = $4::timestamptz, version = version + 1
       WHERE id = $1::bigint`,
      [blockerId, HARD_BLOCKER_STATUS.RELEASED_BY_HEAD, identity.userId, now.toISOString()],
    );
    await recordAcceptedRisk(
      tx,
      identity,
      {
        storeId,
        entryKindCode: 9394,
        subjectTable: 'hard_blocker',
        subjectId: blockerId,
        reliedFacts: [{ removal_file_id: blocker.removal_file_id }],
        justification: 'Head accepted removal evidence and released the hard blocker.',
      },
      now,
    );
    const stillOpen = await tx.query<{ n: number | string }>(
      `SELECT count(*)::int AS n FROM tvastar.hard_blocker
       WHERE store_id = $1::bigint AND status_code IN (1510, 1530)`,
      [storeId],
    );
    let storeStatus = store.status_code;
    let storeVersion = store.version;
    if (num(stillOpen.rows[0]?.n ?? 0) === 0 && store.status_code === STORE_STATUS.FROZEN_BY_HARD_BLOCKER && store.prior_status_code != null) {
      const storeAlias = await aliasOf(tx, store.status_code);
      await transition(
        tx,
        {
          fromCode: STORE_STATUS.FROZEN_BY_HARD_BLOCKER,
          toCode: store.prior_status_code,
          roleCodes: identity.roleCodes,
          subjectTable: 'store',
          subjectId: storeId,
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          guardContext: {
            priorStatusCode: store.prior_status_code,
            flags: { resume_to_prior_state: true },
          },
          delta: {
            before: { status_code: STORE_STATUS.FROZEN_BY_HARD_BLOCKER },
            after: { status_code: store.prior_status_code },
            reason_code: 'blocker_released',
          },
        },
        {
          subjectTable: 'store',
          subjectId: storeId,
          currentVersion: store.version,
          currentStatusCode: store.status_code,
          currentStatusAlias: storeAlias,
        },
      );
      const bumped = await tx.query<{ version: number | string; status_code: number | string }>(
        `UPDATE tvastar.store
         SET status_code = prior_status_code, version = version + 1
         WHERE id = $1::bigint
         RETURNING version, status_code`,
        [storeId],
      );
      storeVersion = num(bumped.rows[0]?.version ?? storeVersion);
      storeStatus = num(bumped.rows[0]?.status_code ?? store.prior_status_code);
    }
    await recomputeStoreBoardHealth(tx, storeId, now);
    return {
      data: {
        blocker_id: blockerId,
        blocker_status_code: HARD_BLOCKER_STATUS.RELEASED_BY_HEAD,
        blocker_version: blockerVersion + 1,
        store_status_code: storeStatus,
        store_version: storeVersion,
      },
      receipt: {
        receipt_id: moved.auditEventId,
        received_at_utc: now.toISOString(),
        version: storeVersion,
        next_holder: null,
      },
    };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'That hard-blocker move is not available.', {
    details: {
      conflict: {
        current_version: blockerVersion,
        current_status_code: fromCode,
        current_status_alias: null,
        allowed_to_codes: [],
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

export async function recordAgreement(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: RecordAgreementInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_AGREEMENT);
  if (input.signed_file.capture_source_code === CAPTURE_SOURCE.CAMERA) {
    throw new AppError('VALIDATION_FAILED', 'The signed agreement is an uploaded PDF.', {
      details: { field_errors: [{ field: 'signed_file.capture_source_code', reason: 'pdf_required' }] },
    });
  }
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  assertStoreVersion(store, input.expected_version);
  if (store.status_code !== STORE_STATUS.SIGNED_OFF_M1) {
    throw new AppError('GUARD_FAILED', 'Melento M2 is recorded after M1.', {
      details: {
        blocked_by: {
          guard_key: 'signed_pdf_and_handover_date',
          subject_table: 'store',
          subject_id: storeId,
          holder_role_code: ROLE_CODE.HUNTING_TEAM,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  await insertFile(tx, identity.userId, storeId, input.signed_file, ARTIFACT_SIGNED, now);
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.agreement_record (
       store_id, version_no, status_code, signed_file_id, is_signed_confirmed,
       signed_on, committed_handover_date, rent_free_start_date, rent_free_days,
       rent_start_date, melento_ref, recorded_by
     ) VALUES (
       $1::bigint, 1, $2::smallint, $3::uuid, true,
       $4::date, $5::date, $6::date, $7::smallint,
       $8::date, $9, $10::bigint
     ) RETURNING id::text AS id`,
    [
      storeId,
      AGREEMENT_STATUS.SIGNED_M2,
      input.signed_file.file_id,
      input.signed_on,
      input.committed_handover_date,
      input.rent_free_start_date,
      input.rent_free_days,
      input.rent_start_date,
      input.melento_ref ?? null,
      identity.userId,
    ],
  );
  const agreementId = inserted.rows[0]?.id;
  if (!agreementId) throw new AppError('INTERNAL_ERROR', 'Agreement was not recorded.');
  await linkFile(tx, input.signed_file.file_id, storeId, ARTIFACT_SIGNED, 'agreement_record', agreementId, identity.userId);
  const alias = await aliasOf(tx, AGREEMENT_STATUS.SIGNED_M2);
  const moved = await transition(
    tx,
    {
      fromCode: 0,
      toCode: AGREEMENT_STATUS.SIGNED_M2,
      roleCodes: identity.roleCodes,
      subjectTable: 'agreement_record',
      subjectId: agreementId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_AGREEMENT,
      guardContext: { flags: { signed_pdf_and_handover_date: true } },
      delta: {
        before: { status_code: 0 },
        after: { status_code: AGREEMENT_STATUS.SIGNED_M2 },
        reason_code: 'm2_recorded',
      },
    },
    {
      subjectTable: 'agreement_record',
      subjectId: agreementId,
      currentVersion: store.version,
      currentStatusCode: 0,
      currentStatusAlias: alias,
    },
  );
  const version = await bumpStore(tx, storeId, {
    extraSets: `rent_free_start_date = $2::date, rent_free_days = $3::smallint, rent_start_date = $4::date, committed_handover_date = $5::date, m2_emitted_at = $6::timestamptz`,
    extraValues: [
      input.rent_free_start_date,
      input.rent_free_days,
      input.rent_start_date,
      input.committed_handover_date,
      now.toISOString(),
    ],
  });
  return {
    data: {
      agreement_id: agreementId,
      status_code: AGREEMENT_STATUS.SIGNED_M2,
      store_id: storeId,
      store_version: version,
      m2_emitted_at: now.toISOString(),
    },
    receipt: {
      receipt_id: moved.auditEventId,
      received_at_utc: now.toISOString(),
      version,
      next_holder: null,
    },
  };
}

function claimRole(identity: NormalizedIdentity): number {
  if (identity.roleCodes.includes(ROLE_CODE.HUNTING_TEAM)) return ROLE_CODE.HUNTING_TEAM;
  if (identity.roleCodes.includes(ROLE_CODE.CITY_HEAD)) return ROLE_CODE.CITY_HEAD;
  if (identity.roleCodes.includes(ROLE_CODE.RETAIL_HEAD)) return ROLE_CODE.RETAIL_HEAD;
  throw new AppError('FORBIDDEN_ROLE', 'Your role cannot claim landlord handover.');
}

async function latestAgreementStatus(tx: Queryable, storeId: string): Promise<number | null> {
  const res = await tx.query<{ status_code: number | string }>(
    `SELECT status_code FROM tvastar.agreement_record
     WHERE store_id = $1::bigint ORDER BY version_no DESC LIMIT 1`,
    [storeId],
  );
  const row = res.rows[0];
  return row ? num(row.status_code) : null;
}

async function openBlockerCount(tx: Queryable, storeId: string): Promise<number> {
  const res = await tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n FROM tvastar.hard_blocker
     WHERE store_id = $1::bigint AND status_code IN (1510, 1530)`,
    [storeId],
  );
  return num(res.rows[0]?.n ?? 0);
}

export async function createHandoverClaim(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  input: CreateClaimInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_HANDOVER_CLAIM);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  if (store.status_code !== STORE_STATUS.SIGNED_OFF_M1) {
    throw new AppError('GUARD_FAILED', 'Landlord handover is claimed after M1.', {
      details: {
        blocked_by: {
          guard_key: 'store_signed_off',
          subject_table: 'store',
          subject_id: storeId,
          holder_role_code: ROLE_CODE.HUNTING_TEAM,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  if ((await latestAgreementStatus(tx, storeId)) !== AGREEMENT_STATUS.SIGNED_M2) {
    throw new AppError('GUARD_FAILED', 'A signed agreement (M2) is required before handover.', {
      details: {
        blocked_by: {
          guard_key: 'signed_pdf_and_handover_date',
          subject_table: 'agreement_record',
          subject_id: null,
          holder_role_code: ROLE_CODE.HUNTING_TEAM,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  const role = claimRole(identity);
  const nextNo = await tx.query<{ n: number | string }>(
    `SELECT (coalesce(max(claim_no), 0) + 1)::int AS n FROM tvastar.site_handover_claim WHERE store_id = $1::bigint`,
    [storeId],
  );
  const claimNo = num(nextNo.rows[0]?.n ?? 1);
  const usual = computeDueAtUtc(now, 1, 'calendar_days_from_receipt');
  const maxDue = computeDueAtUtc(now, 2, 'calendar_days_from_receipt');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.site_handover_claim (
       store_id, claim_no, claimed_by, claimed_by_role_code, claimed_date, claim_note,
       pm_due_usual_at, pm_due_max_at, status_code
     ) VALUES (
       $1::bigint, $2::smallint, $3::bigint, $4::smallint, $5::date, $6,
       $7::timestamptz, $8::timestamptz, $9::smallint
     ) RETURNING id::text AS id`,
    [
      storeId,
      claimNo,
      identity.userId,
      role,
      input.claimed_date,
      input.claim_note ?? null,
      usual?.toISOString() ?? now.toISOString(),
      maxDue?.toISOString() ?? now.toISOString(),
      HANDOVER_CLAIM_STATUS.CLAIMED,
    ],
  );
  const claimId = inserted.rows[0]?.id;
  if (!claimId) throw new AppError('INTERNAL_ERROR', 'Handover claim was not created.');
  const alias = await aliasOf(tx, HANDOVER_CLAIM_STATUS.CLAIMED);
  const moved = await transition(
    tx,
    {
      fromCode: 0,
      toCode: HANDOVER_CLAIM_STATUS.CLAIMED,
      roleCodes: identity.roleCodes,
      subjectTable: 'site_handover_claim',
      subjectId: claimId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_HANDOVER,
      delta: {
        before: { status_code: 0 },
        after: { status_code: HANDOVER_CLAIM_STATUS.CLAIMED },
        reason_code: 'handover_claimed',
      },
    },
    {
      subjectTable: 'site_handover_claim',
      subjectId: claimId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: alias,
    },
  );
  return {
    httpStatus: 201,
    data: {
      claim_id: claimId,
      claim_no: claimNo,
      status_code: HANDOVER_CLAIM_STATUS.CLAIMED,
      store_id: storeId,
      store_status_code: store.status_code,
      version: 1,
    },
    receipt: {
      receipt_id: moved.auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: store.pm_user_id
        ? holder(ROLE_CODE.PM, await aliasOf(tx, ROLE_CODE.PM), store.pm_user_id, maxDue)
        : null,
    },
  };
}

export async function transitionHandoverClaim(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  claimId: string,
  input: ClaimTransitionInput,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertAction(identity, ACTION_HANDOVER_PM);
  const camera = requireCamera(input.camera_proofs);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  if (store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the assigned PM can decide landlord handover.');
  }
  const claimRes = await tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    claimed_date: string;
  }>(
    `SELECT id::text AS id, status_code, version, claimed_date::text AS claimed_date
     FROM tvastar.site_handover_claim
     WHERE id = $1::bigint AND store_id = $2::bigint
     FOR UPDATE`,
    [claimId, storeId],
  );
  const claim = claimRes.rows[0];
  if (!claim) throw new AppError('NOT_FOUND', 'Handover claim not found.');
  const fromCode = num(claim.status_code);
  const claimVersion = num(claim.version);
  if (claimVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion: claimVersion,
      currentStatusCode: fromCode,
      currentStatusAlias: null,
    });
  }
  await insertFile(tx, identity.userId, storeId, camera, ARTIFACT_PHOTO, now);
  await linkFile(tx, camera.file_id, storeId, ARTIFACT_PHOTO, 'site_handover_claim', claimId, identity.userId);

  if (input.to_code === HANDOVER_CLAIM_STATUS.REFUSED) {
    const reason = input.reason?.trim() ?? '';
    if (reason.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'A refusal reason is required.', {
        details: { field_errors: [{ field: 'reason', reason: 'required' }] },
      });
    }
    const alias = await aliasOf(tx, fromCode);
    const moved = await transition(
      tx,
      {
        fromCode,
        toCode: HANDOVER_CLAIM_STATUS.REFUSED,
        roleCodes: identity.roleCodes,
        subjectTable: 'site_handover_claim',
        subjectId: claimId,
        storeId,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_HANDOVER,
        guardContext: { flags: { assigned_pm_with_reason_site_not_handed_over: true } },
        delta: {
          before: { status_code: fromCode },
          after: { status_code: HANDOVER_CLAIM_STATUS.REFUSED },
          reason_code: 'handover_refused',
        },
      },
      {
        subjectTable: 'site_handover_claim',
        subjectId: claimId,
        currentVersion: claimVersion,
        currentStatusCode: fromCode,
        currentStatusAlias: alias,
      },
    );
    await tx.query(
      `UPDATE tvastar.site_handover_claim
       SET status_code = $2::smallint,
           refusal_reason = $3,
           returned_to_user_id = $4::bigint,
           decided_by = $5::bigint,
           decided_at = $6::timestamptz,
           version = version + 1
       WHERE id = $1::bigint`,
      [claimId, HANDOVER_CLAIM_STATUS.REFUSED, reason, store.created_by, identity.userId, now.toISOString()],
    );
    const task = await openTask(tx, {
      storeId,
      stepKey: '1.7.refused',
      subjectTable: 'site_handover_claim',
      subjectId: claimId,
      screenId: 's_ch1_site_handover',
      ownerUserId: store.created_by,
      now,
      limitDays: 2,
      noLimit: false,
      waitsIfOoo: true,
      reminderEveryDays: null,
    });
    return {
      data: {
        claim_id: claimId,
        status_code: HANDOVER_CLAIM_STATUS.REFUSED,
        store_id: storeId,
        store_status_code: store.status_code,
        refused_task_id: task.taskId,
        refused_task_owner_user_id: store.created_by,
        version: claimVersion + 1,
      },
      receipt: {
        receipt_id: moved.auditEventId,
        received_at_utc: now.toISOString(),
        version: claimVersion + 1,
        next_holder: holder(ROLE_CODE.HUNTING_TEAM, await aliasOf(tx, ROLE_CODE.HUNTING_TEAM), store.created_by, task.dueAt),
      },
    };
  }

  if (input.to_code === HANDOVER_CLAIM_STATUS.CONFIRMED) {
    if (store.status_code !== STORE_STATUS.SIGNED_OFF_M1) {
      throw new AppError('GUARD_FAILED', 'Handover confirmation requires M1.', {
        details: {
          blocked_by: {
            guard_key: 'assigned_pm_with_camera_photos_and_conditions',
            subject_table: 'store',
            subject_id: storeId,
            holder_role_code: ROLE_CODE.PM,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    if ((await latestAgreementStatus(tx, storeId)) !== AGREEMENT_STATUS.SIGNED_M2) {
      throw new AppError('GUARD_FAILED', 'Handover confirmation requires M2.', {
        details: {
          blocked_by: {
            guard_key: 'assigned_pm_with_camera_photos_and_conditions',
            subject_table: 'agreement_record',
            subject_id: null,
            holder_role_code: ROLE_CODE.PM,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    if ((await openBlockerCount(tx, storeId)) > 0) {
      throw new AppError('GUARD_FAILED', 'An open hard blocker freezes handover.', {
        details: {
          blocked_by: {
            guard_key: 'assigned_pm_with_camera_photos_and_conditions',
            subject_table: 'hard_blocker',
            subject_id: null,
            holder_role_code: ROLE_CODE.PM,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const conditions = await tx.query<{
      status_code: number | string;
      go_ahead_status_code: number | string | null;
      proj_head_eval_code: number | string | null;
      vp_settle_code: number | string | null;
      org_estimate_approved_id: string | null;
    }>(
      `SELECT status_code, go_ahead_status_code, proj_head_eval_code, vp_settle_code,
              org_estimate_approved_id::text AS org_estimate_approved_id
       FROM tvastar.handover_condition WHERE store_id = $1::bigint`,
      [storeId],
    );
    const settled = allHandoverConditionsSettled(
      conditions.rows.map((row) => ({
        status_code: num(row.status_code),
        go_ahead_status_code: row.go_ahead_status_code == null ? null : num(row.go_ahead_status_code),
        proj_head_eval_code: row.proj_head_eval_code == null ? null : num(row.proj_head_eval_code),
        vp_settle_code: row.vp_settle_code == null ? null : num(row.vp_settle_code),
        org_estimate_approved_id: row.org_estimate_approved_id,
      })),
    );
    if (!settled) {
      throw new AppError('GUARD_FAILED', 'Handover conditions are not settled.', {
        details: {
          blocked_by: {
            guard_key: 'assigned_pm_with_camera_photos_and_conditions',
            subject_table: 'handover_condition',
            subject_id: null,
            holder_role_code: ROLE_CODE.PM,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const alias = await aliasOf(tx, fromCode);
    const moved = await transition(
      tx,
      {
        fromCode,
        toCode: HANDOVER_CLAIM_STATUS.CONFIRMED,
        roleCodes: identity.roleCodes,
        subjectTable: 'site_handover_claim',
        subjectId: claimId,
        storeId,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_HANDOVER,
        guardContext: {
          cameraPhotoPresent: true,
          captureSourceCode: CAPTURE_SOURCE.CAMERA,
          flags: { assigned_pm_with_camera_photos_and_conditions: true },
        },
        delta: {
          before: { status_code: fromCode },
          after: { status_code: HANDOVER_CLAIM_STATUS.CONFIRMED },
          reason_code: 'handover_confirmed',
        },
      },
      {
        subjectTable: 'site_handover_claim',
        subjectId: claimId,
        currentVersion: claimVersion,
        currentStatusCode: fromCode,
        currentStatusAlias: alias,
      },
    );
    await tx.query(
      `UPDATE tvastar.site_handover_claim
       SET status_code = $2::smallint, decided_by = $3::bigint, decided_at = $4::timestamptz, version = version + 1
       WHERE id = $1::bigint`,
      [claimId, HANDOVER_CLAIM_STATUS.CONFIRMED, identity.userId, now.toISOString()],
    );
    const bumped = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.store
       SET effective_handover_date = $2::date, version = version + 1
       WHERE id = $1::bigint
       RETURNING version`,
      [storeId, claim.claimed_date],
    );
    return {
      data: {
        claim_id: claimId,
        status_code: HANDOVER_CLAIM_STATUS.CONFIRMED,
        store_id: storeId,
        store_status_code: store.status_code,
        store_version: num(bumped.rows[0]?.version ?? store.version),
        effective_handover_date: claim.claimed_date,
        version: claimVersion + 1,
      },
      receipt: {
        receipt_id: moved.auditEventId,
        received_at_utc: now.toISOString(),
        version: claimVersion + 1,
        next_holder: null,
      },
    };
  }

  throw new AppError('ILLEGAL_TRANSITION', 'That handover move is not available.', {
    details: {
      conflict: {
        current_version: claimVersion,
        current_status_code: fromCode,
        current_status_alias: null,
        allowed_to_codes: [HANDOVER_CLAIM_STATUS.CONFIRMED, HANDOVER_CLAIM_STATUS.REFUSED],
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

export async function listHandoverConditions(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>[]> {
  assertInternalReader(identity);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const rows = await tx.query<{ id: string; status_code: number | string }>(
    `SELECT id::text AS id, status_code FROM tvastar.handover_condition WHERE store_id = $1::bigint ORDER BY id`,
    [storeId],
  );
  return rows.rows.map((row) => ({ id: row.id, status_code: num(row.status_code) }));
}

export async function addHandoverCondition(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  conditionText: string,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertInternalReader(identity);
  assertAction(identity, ACTION_CONDITION_WRITE);
  const store = await lockStore(tx, storeId);
  if (!store) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.handover_condition (store_id, written_by, condition_text, status_code)
     VALUES ($1::bigint, $2::bigint, $3, 1301)
     RETURNING id::text AS id`,
    [storeId, identity.userId, conditionText],
  );
  const id = inserted.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Handover condition was not created.');
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_HANDOVER,
    subjectTable: 'handover_condition',
    subjectId: id,
    delta: {
      after: { status_code: 1301 },
      reason_code: 'condition_added',
    },
  });
  return {
    httpStatus: 201,
    data: { condition_id: id, status_code: 1301, store_id: storeId },
    receipt: {
      receipt_id: auditId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}
