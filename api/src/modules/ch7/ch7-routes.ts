// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 7 routes (slice 011): 30-day FM visits, post go-live action items, 180d/90d upkeep events,
 * rolling service reminders (7.F) and asset modifications (7.H).
 *
 * Guard logic is inlined (mirrors packages/core/src/ch7): the core barrel does not export `ch7`
 * until the parent wave rebuilds it. Non-RLS Ch 7 tables are always reached through `loadStore`
 * (RLS `store` read) or `tvastar.app_can_see_store(...)` (E11, E20).
 * DM-W437: `opening_team` (9025) is refused on every write (403 FORBIDDEN_ROLE).
 */
import type { PoolClient } from 'pg';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, UuidV7Schema } from '@tvastar/contracts';
import {
  AppError,
  CPO_INTAKE_SOURCE,
  addCalendarDays,
  addCalendarMonths,
  diffCalendarDays,
  indiaDateFromInstant,
  type NextHolder,
  type WriteReceipt,
} from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, executeStateTransition, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  assertFreshReauth,
  buildVersionConflictError,
  fetchStateAlias,
  hasAnyRole,
  mapTransitionErrorToAppError,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import { insertCpoIssue, insertCpoTicket, scoreCpoIssue } from '../cpo/intake-routes.js';

// ---------------------------------------------------------------------------
// Constants (E1) and inlined deterministic guards
// ---------------------------------------------------------------------------

const READ_ROLES = [9002, 9003, 9005, 9012, 9013, 9014, 9016, 9017, 9019, 9021] as const;
const ROLE_ALIAS: Readonly<Record<number, string>> = {
  9002: 'pm', 9003: 'proj_head', 9004: 'city_head', 9012: 'city_fm', 9013: 'central_fm', 9014: 'store_mgr',
  9016: 'cpo', 9017: 'ceo', 9021: 'vendor_site', 9025: 'opening_team',
};
const CAPEX_THRESHOLD_PAISE = 120_000_000n;
const EVENT_SLOTS: Readonly<Record<number, Readonly<Record<number, number>>>> = {
  9610: { 9381: 1, 9382: 1 }, 9620: { 9383: 1 }, 9630: { 9384: 1 }, 9635: { 9384: 1 },
};

function costApprovers(nextPaise: bigint, thresholdPaise: bigint): number[] {
  return nextPaise >= thresholdPaise ? [9016, 9017] : [9016];
}

function nextServiceDue(kindCode: number, serverIst: string): string {
  if (kindCode === 9640 || kindCode === 9650) return addCalendarDays(serverIst, 90);
  if (kindCode === 9660) return addCalendarMonths(serverIst, 24);
  throw new AppError('VALIDATION_FAILED', 'Service kind is not a rolling 7.F reminder.', {
    details: { field_errors: [{ field: 'service_kind_code', reason: 'unsupported_kind' }] },
  });
}

function reconcile(existing: ReadonlyMap<string, number>, incoming: ReadonlyMap<string, number>): 'auto_merged' | 'conflict' {
  if (existing.size !== incoming.size) return 'conflict';
  for (const [k, v] of incoming) if (existing.get(k) !== v) return 'conflict';
  return 'auto_merged';
}

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const Ev = z.number().int().min(1).optional();
const Utc = z.string().datetime();
const Reason = z.string().trim().min(1).max(2000);
const StoreP = z.object({ storeId: BigIntIdSchema }).strict();
const VisitP = StoreP.extend({ visitId: BigIntIdSchema }).strict();
const ConflictP = VisitP.extend({ conflictId: BigIntIdSchema }).strict();
const ActionP = StoreP.extend({ actionId: BigIntIdSchema }).strict();
const EventP = StoreP.extend({ eventId: BigIntIdSchema }).strict();
const ReminderP = StoreP.extend({ reminderId: BigIntIdSchema }).strict();
const ModP = StoreP.extend({ modId: BigIntIdSchema }).strict();
const ListQ = z.object({
  status_code: z.coerce.number().int().optional(),
  zone_id: BigIntIdSchema.optional(),
  city_id: BigIntIdSchema.optional(),
  cluster_id: BigIntIdSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
}).strict();

const VisitSubmit = z.object({
  expected_version: Ev,
  submitted_at: Utc.optional(),
  answers: z.array(z.object({
    template_item_id: BigIntIdSchema,
    result_code: z.number().int().min(4101).max(4103),
    photo_file_id: UuidV7Schema.optional(),
    remark: z.string().trim().max(2000).optional(),
    fix_needed_text: z.string().trim().max(2000).optional(),
  }).strict()).min(1).max(300),
}).strict();
const VisitDelegate = z.object({
  store_mgr_user_id: BigIntIdSchema,
  scope_code: z.union([z.literal(9593), z.literal(9594)]),
  expected_version: Ev,
}).strict();
const VisitDecline = z.object({ decline_reason: Reason, expected_version: Ev }).strict();
const VisitReschedule = z.object({ scheduled_for_at: Utc, expected_version: Ev }).strict();
const ConflictResolve = z.object({ choice: z.enum(['keep_existing', 'adopt_submission']), resolution_note: Reason }).strict();

const ActionDefault = z.object({
  city_id: BigIntIdSchema.nullable(),
  default_executor_role_code: z.union([z.literal(9012), z.literal(9014), z.literal(9021)]),
  default_vendor_company_id: BigIntIdSchema.nullable().optional(),
}).strict();
const ActionExecutor = z.object({
  assigned_to_user_id: BigIntIdSchema,
  assigned_vendor_company_id: BigIntIdSchema.nullable().optional(),
  promised_visit_at: Utc.optional(),
  expected_version: Ev,
}).strict();
const ActionProof = z.object({ photo_file_id: UuidV7Schema, expected_version: Ev }).strict();
const ActionVersion = z.object({ expected_version: Ev }).strict();
const ActionReason = z.object({ reason: Reason, expected_version: Ev }).strict();
/** C06 §2 (R09): 1-tap promotion of a Ch 7 `fm_action_item` into a CPO issue (intake source 4650). */
const ActionPromoteCpo = z.object({
  idempotency_key: UuidV7Schema,
  trade_code: z.number().int().min(3710).max(3790),
  component_id: BigIntIdSchema,
  fault_id: BigIntIdSchema,
  affected_code: z.number().int().min(5910).max(5924).default(5924),
  extent_code: z.union([z.literal(5981), z.literal(5982), z.literal(5983)]).default(5983),
  safety_risk: z.boolean().default(false),
  zone_3d_code: z.number().int().min(3610).max(3670).default(3620),
}).strict();
const ActionBatch = z.object({
  items: z.array(z.object({ action_id: BigIntIdSchema, expected_version: Ev }).strict()).min(1).max(100),
}).strict();

const EventPhoto = z.object({ file_id: UuidV7Schema, photo_slot_code: z.number().int().min(9381).max(9384) }).strict();
const EventBook = z.object({ opt_in_booked: z.boolean(), expected_version: Ev }).strict();
const EventTransition = z.object({
  to_code: z.literal(7202),
  expected_version: Ev,
  paint_choice_code: z.union([z.literal(9614), z.literal(9615)]).optional(),
  note: z.string().trim().max(2000).optional(),
  severity_code: z.number().int().min(9511).max(9514).optional(),
}).strict();

const ServiceDone = z.object({
  service_date: IsoDateSchema,
  expected_version: Ev,
  evidence_file_id: UuidV7Schema.optional(),
  note: z.string().trim().max(2000).optional(),
  control_evidence_kind_code: z.number().int().min(9688).max(9690).optional(),
  control_evidence_reason: z.string().trim().min(1).max(500).optional(),
}).strict();

const ModRequest = z.object({
  kind_code: z.number().int().min(9631).max(9634),
  urgency_code: z.union([z.literal(9681), z.literal(9682)]).optional(),
  title: z.string().trim().min(1).max(200),
  justification: Reason,
  asset_id: BigIntIdSchema.optional(),
  external_ticket_ref: z.string().trim().max(80).optional(),
}).strict();
const ModEstimate = z.object({
  pre_tax_amount_paise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  tax_paise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
  breakdown: z.array(z.record(z.string().max(60), z.union([z.string().max(300), z.number(), z.boolean(), z.null()]))).max(100).optional(),
  source_file_id: UuidV7Schema.optional(),
  expected_version: Ev,
}).strict();
const ModDecision = z.object({
  decision: z.enum(['approve', 'return']),
  expected_version: Ev,
  point_text: Reason.optional(),
  direction_note: Reason.optional(),
}).strict();
const ModAnswer = z.object({
  expected_version: Ev,
  replies: z.array(z.object({ revision_point_id: BigIntIdSchema, reply_text: Reason }).strict()).min(1).max(50),
}).strict();
const ModExecution = z.object({
  expected_version: Ev,
  proof_file_id: UuidV7Schema.optional(),
  asset_outcome_code: z.union([z.literal(9685), z.literal(9686), z.literal(9687)]).optional(),
  linked_asset_ids: z.array(BigIntIdSchema).max(100).optional(),
}).strict();
const ModReason = z.object({ reason: Reason, expected_version: Ev }).strict();
const ModWithdraw = z.object({
  reason: Reason,
  no_commitment_confirmed: z.boolean(),
  has_po_or_payment: z.boolean().optional(),
  expected_version: Ev,
}).strict();
const ModCancelDecision = z.object({ decision: z.literal('approve'), expected_version: Ev }).strict();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface Ctx { readonly tx: PoolClient; readonly identity: NormalizedIdentity; readonly now: Date }
type Json = Record<string, unknown>;
interface StoreHead {
  readonly id: string; readonly status_code: number; readonly go_live_date: string | null;
  readonly is_historical_import: boolean; readonly city_id: string; readonly cluster_id: string | null;
  readonly has_live: boolean;
}

function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

async function rows<T>(tx: PoolClient, sql: string, params: readonly unknown[] = []): Promise<T[]> {
  return (await tx.query(sql, params as never[])).rows as T[];
}

async function one<T>(tx: PoolClient, sql: string, params: readonly unknown[], what: string): Promise<T> {
  const found = (await rows<T>(tx, sql, params))[0];
  if (found === undefined) throw new AppError('NOT_FOUND', `${what} not found.`);
  return found;
}

/** Date -> ISO string so rows serialise stably. */
function clean<T extends Json>(row: T): T {
  const out: Json = {};
  for (const [k, v] of Object.entries(row)) out[k] = v instanceof Date ? v.toISOString() : v;
  return out as T;
}

function holder(roleCode: number): NextHolder {
  return { role_code: roleCode, role_alias: ROLE_ALIAS[roleCode] ?? 'role', user_id: null, display_name: null, due_at_utc: null };
}

function receipt(auditId: string, version: number, now: Date, next: NextHolder | null): WriteReceipt {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: next };
}

function guardFailed(guardKey: string, table: string, subjectId: string | null, roleCode: number | null, message?: string): AppError {
  return new AppError('GUARD_FAILED', message ?? `Guard ${guardKey} blocked this Chapter 7 action.`, {
    details: {
      blocked_by: {
        guard_key: guardKey, subject_table: table, subject_id: subjectId,
        holder_role_code: roleCode, holder_role_alias: roleCode === null ? null : (ROLE_ALIAS[roleCode] ?? null),
        holder_name: null,
      },
    },
  });
}

function assertRead(identity: NormalizedIdentity): void {
  if (!hasAnyRole(identity, READ_ROLES)) throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open Chapter 7.');
}

/** DM-W437: opening_team never writes in Chapter 7; others need one of the listed roles. */
function assertWrite(identity: NormalizedIdentity, roles: readonly number[]): void {
  if (!hasAnyRole(identity, roles)) {
    throw new AppError('FORBIDDEN_ROLE', identity.roleCodes.includes(9025)
      ? 'Opening team cannot act on Chapter 7 (DM-W437).'
      : 'Your role cannot do this Chapter 7 action.');
  }
}

async function checkVersion(tx: PoolClient, expected: number | undefined, row: { version: number; status_code: number }): Promise<void> {
  if (expected !== undefined && expected !== row.version) {
    throw buildVersionConflictError({
      currentVersion: row.version, currentStatusCode: row.status_code,
      currentStatusAlias: await fetchStateAlias(tx, row.status_code),
    });
  }
}

async function loadStore(tx: PoolClient, storeId: string, lock: boolean): Promise<StoreHead> {
  const found = await rows<StoreHead>(tx, `
    SELECT s.id::text AS id, s.status_code, s.go_live_date::text AS go_live_date, s.is_historical_import,
           s.city_id::text AS city_id, s.cluster_id::text AS cluster_id,
           EXISTS (SELECT 1 FROM tvastar.go_live_record g WHERE g.store_id = s.id AND g.status_code = 5104) AS has_live
      FROM tvastar.store s WHERE s.id = $1::bigint ${lock ? 'FOR UPDATE OF s' : ''}`, [storeId]);
  const store = found[0];
  if (store === undefined) throw new AppError('NOT_FOUND', 'Store not found.');
  return store;
}

/** 7.A/7.C–7.F need a live store with a go-live date; 7.H also accepts H16 historical stores. */
async function loadLiveStore(tx: PoolClient, storeId: string, kind: 'time_grid' | 'mod' | 'action'): Promise<StoreHead> {
  const store = await loadStore(tx, storeId, true);
  const open = ![1006, 1008, 1009].includes(store.status_code);
  const live = open && store.has_live;
  const historical = open && store.is_historical_import && store.status_code === 1005 && store.go_live_date === null;
  if (!live && !(kind === 'mod' && historical)) {
    throw guardFailed('ch7_store_live_has_golive', 'store', storeId, 9004, 'Store is closed or not live yet.');
  }
  if (kind === 'time_grid' && store.go_live_date === null) {
    throw guardFailed('ch7_store_live_has_golive', 'store', storeId, 9004, 'Go-live date is not verified yet; City Head must set it.');
  }
  return store;
}

async function smCoverage(tx: PoolClient, storeId: string): Promise<ReadonlySet<string>> {
  const found = await rows<{ user_id: string }>(tx, `
    SELECT DISTINCT u::text AS user_id FROM (
      SELECT c.store_manager_user_id AS u FROM tvastar.store s
        JOIN tvastar.cluster c ON c.id = s.cluster_id AND c.active
       WHERE s.id = $1::bigint AND c.store_manager_user_id IS NOT NULL
      UNION
      SELECT g.user_id FROM tvastar.store s
        JOIN tvastar.user_role_grant g ON g.cluster_id = s.cluster_id AND g.role_code = 9014 AND g.revoked_at IS NULL
       WHERE s.id = $1::bigint
      UNION
      SELECT a.user_id FROM tvastar.user_store_assignment a
       WHERE a.store_id = $1::bigint AND a.role_code = 9014 AND a.revoked_at IS NULL
    ) x(u)`, [storeId]);
  return new Set(found.map((row) => row.user_id));
}

function assertSmCovers(ctx: Ctx, covered: ReadonlySet<string>): void {
  if (ctx.identity.roleCodes.includes(9014) && !covered.has(String(ctx.identity.userId))
    && !hasAnyRole(ctx.identity, [9013, 9012])) {
    throw new AppError('FORBIDDEN_SCOPE', 'You are not the Store Manager covering this store.');
  }
}

async function transition(ctx: Ctx, i: {
  readonly from: number; readonly to: number; readonly table: string; readonly id: string; readonly storeId: string;
  readonly eventType: number; readonly version: number; readonly after?: Record<string, number | boolean>;
}): Promise<string> {
  // The caller has already verified every predicate for this edge (see each handler); the registry
  // guard key is looked up from state_transition and passed as the satisfied flag (fail-closed core).
  const key = (await rows<{ guard_key: string | null }>(ctx.tx, `
    SELECT guard_key FROM tvastar.state_transition WHERE from_code = $1::smallint AND to_code = $2::smallint`, [i.from, i.to]))[0]?.guard_key ?? null;
  try {
    const result = await executeStateTransition(ctx.tx, {
      fromCode: i.from, toCode: i.to, roleCodes: ctx.identity.roleCodes, subjectTable: i.table, subjectId: i.id,
      storeId: i.storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: i.eventType, effectiveAt: ctx.now,
      guardContext: {
        flags: key === null ? {} : { [key]: true },
        ...(key === 'ch7_action_has_photographed_source' ? { cameraPhotoPresent: true, captureSourceCode: 9301 } : {}),
      },
      delta: { before: { status_code: i.from }, after: { status_code: i.to, ...i.after } },
    });
    return result.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: i.table, subjectId: i.id, currentVersion: i.version, currentStatusCode: i.from,
      currentStatusAlias: await fetchStateAlias(ctx.tx, i.from),
    });
  }
}

async function note(ctx: Ctx, storeId: string | null, eventType: number, table: string, id: string, reasonCode: string,
  after?: Record<string, number | boolean>, codes?: { from: number | null; to: number | null }): Promise<string> {
  return recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api, eventTypeCode: eventType,
    subjectTable: table, subjectId: id, effectiveAt: ctx.now,
    ...(codes ? { fromCode: codes.from, toCode: codes.to } : {}),
    delta: { reason_code: reasonCode, ...(after ? { after } : {}) },
  });
}

async function cameraFile(tx: PoolClient, fileId: string): Promise<{ id: string; store_id: string | null }> {
  const f = (await rows<{ id: string; capture_source_code: number; store_id: string | null }>(tx, `
    SELECT id::text AS id, capture_source_code, store_id::text AS store_id FROM tvastar.file_blob WHERE id = $1::uuid`, [fileId]))[0];
  if (f === undefined) throw new AppError('NOT_FOUND', 'Photo file not found.');
  if (f.capture_source_code !== 9301) {
    throw new AppError('CAMERA_PROOF_REQUIRED', 'This Chapter 7 proof needs a camera photo (9301).');
  }
  return f;
}

async function linkFile(ctx: Ctx, storeId: string, fileId: string, kind: number, slot: number | null, table: string, id: string): Promise<void> {
  await ctx.tx.query(`
    INSERT INTO tvastar.store_file_link (file_id, store_id, artifact_kind_code, photo_slot_code, subject_table, subject_id, linked_by)
    VALUES ($1::uuid, $2::bigint, $3::smallint, $4::smallint, $5, $6, $7::bigint)
    ON CONFLICT (file_id, subject_table, subject_id) DO NOTHING`,
    [fileId, storeId, kind, slot, table, id, ctx.identity.userId]);
}

function todayIst(now: Date): string { return indiaDateFromInstant(now); }

// ---------------------------------------------------------------------------
// 7.A / 7.I — FM visits
// ---------------------------------------------------------------------------

const VISIT_COLS = `
  v.id::text AS id, v.store_id::text AS store_id, v.visit_no, v.due_on::text AS due_on, v.status_code,
  sc.alias AS status_alias, v.version, v.delegation_id::text AS delegation_id, v.scheduled_for_at,
  v.checklist_run_id::text AS checklist_run_id, v.visited_by::text AS visited_by, v.server_received_at,
  v.declined_by::text AS declined_by, v.decline_reason, v.has_unresolved_conflict,
  s.cluster_id::text AS cluster_id, s.city_id::text AS city_id`;
const VISIT_FROM = `FROM tvastar.fm_visit v JOIN tvastar.state_codes sc ON sc.code = v.status_code
                    JOIN tvastar.store s ON s.id = v.store_id`;

interface VisitRow extends Json { id: string; store_id: string; status_code: number; version: number; due_on: string; delegation_id: string | null; checklist_run_id: string | null; has_unresolved_conflict: boolean }

async function loadVisit(tx: PoolClient, storeId: string, visitId: string, lock: boolean): Promise<VisitRow> {
  return clean(await one<VisitRow>(tx, `
    SELECT ${VISIT_COLS} ${VISIT_FROM}
     WHERE v.id = $1::bigint AND v.store_id = $2::bigint ${lock ? 'FOR UPDATE OF v' : ''}`, [visitId, storeId], 'Visit'));
}

async function visitDetail(tx: PoolClient, storeId: string, visitId: string): Promise<Json> {
  const visit = await loadVisit(tx, storeId, visitId, false);
  const answers = await rows<Json>(tx, `
    SELECT a.id::text AS id, a.template_item_id::text AS template_item_id, a.result_code, a.remark,
           a.photo_file_id::text AS photo_file_id
      FROM tvastar.checklist_item_answer a WHERE a.checklist_run_id = $1::bigint ORDER BY a.template_item_id`,
    [visit.checklist_run_id ?? '0']);
  const conflicts = await rows<Json>(tx, `
    SELECT id::text AS id, submitted_by::text AS submitted_by, submitted_at, resolved_at, answers_snapshot_json
      FROM tvastar.fm_visit_conflict_submission WHERE fm_visit_id = $1::bigint ORDER BY id`, [visitId]);
  const actions = await rows<{ id: string }>(tx, `
    SELECT id::text AS id FROM tvastar.fm_action_item WHERE fm_visit_id = $1::bigint ORDER BY id`, [visitId]);
  const delegations = await rows<Json>(tx, `
    SELECT id::text AS id, store_mgr_user_id::text AS store_mgr_user_id, scope_code, revoked_at
      FROM tvastar.fm_visit_delegation WHERE store_id = $1::bigint AND (fm_visit_id = $2::bigint OR scope_code = 9594) ORDER BY id`,
    [storeId, visitId]);
  return { ...visit, answers, conflicts: conflicts.map(clean), action_item_ids: actions.map((a) => a.id), delegations: delegations.map(clean) };
}

async function resolveDefault(tx: PoolClient, cityId: string): Promise<{ id: string; vendor: string | null } | null> {
  const found = await rows<{ id: string; vendor: string | null }>(tx, `
    SELECT id::text AS id, default_vendor_company_id::text AS vendor FROM tvastar.fm_action_executor_default
     WHERE active AND (city_id = $1::bigint OR city_id IS NULL) ORDER BY city_id NULLS LAST LIMIT 1`, [cityId]);
  return found[0] ?? null;
}

async function spawnAction(ctx: Ctx, store: StoreHead, i: {
  readonly visitId: string | null; readonly eventId: string | null; readonly answerId: string | null;
  readonly title: string; readonly description: string; readonly severity: number; readonly photoFileId: string | null;
}): Promise<string> {
  const def = await resolveDefault(ctx.tx, store.city_id);
  const row = await one<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.fm_action_item (
      store_id, fm_visit_id, upkeep_event_id, source_answer_id, applied_default_id, title, description,
      severity_code, status_code, assigned_vendor_company_id, due_on, issue_photo_file_id, raised_by, raised_at
    ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::uuid, $5::bigint, $6, $7, $8::smallint, 7101,
              $9::bigint, $10::date, $11::uuid, $12::bigint, $13)
    RETURNING id::text AS id`, [
    store.id, i.visitId, i.eventId, i.answerId, def?.id ?? null, i.title.slice(0, 200), i.description,
    i.severity, def?.vendor ?? null, addCalendarDays(todayIst(ctx.now), 7), i.photoFileId, ctx.identity.userId, ctx.now,
  ], 'Action item');
  await transition(ctx, { from: 0, to: 7101, table: 'fm_action_item', id: row.id, storeId: store.id, eventType: 9966, version: 1 });
  return row.id;
}

async function submitVisit(ctx: Ctx, storeId: string, visitId: string, body: z.infer<typeof VisitSubmit>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012, 9014]);
  const store = await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const visit = await loadVisit(ctx.tx, storeId, visitId, true);
  await checkVersion(ctx.tx, body.expected_version, visit as never);
  const covered = await smCoverage(ctx.tx, storeId);
  const delegations = await rows<{ store_mgr_user_id: string; scope_code: number; fm_visit_id: string | null }>(ctx.tx, `
    SELECT store_mgr_user_id::text AS store_mgr_user_id, scope_code, fm_visit_id::text AS fm_visit_id
      FROM tvastar.fm_visit_delegation WHERE store_id = $1::bigint AND revoked_at IS NULL`, [storeId]);
  const isCityFm = ctx.identity.roleCodes.includes(9012);
  const isDelegatedSm = ctx.identity.roleCodes.includes(9014) && covered.has(String(ctx.identity.userId))
    && delegations.some((d) => d.store_mgr_user_id === String(ctx.identity.userId)
      && (d.scope_code === 9594 || d.fm_visit_id === visitId));
  if (!isCityFm && !isDelegatedSm) {
    throw new AppError('FORBIDDEN_SCOPE', 'Only the City FM or a delegated Store Manager can submit this visit.');
  }

  // Template items + completeness (DM-W309: camera-first, 4102 needs a photo)
  const tpl = await rows<{ id: string }>(ctx.tx, `
    SELECT ct.id::text AS id FROM tvastar.checklist_template ct
      JOIN tvastar.master_version mv ON mv.id = ct.master_version_id
     WHERE ct.checklist_key = 'fm_30d' ORDER BY mv.version_no DESC LIMIT 1`);
  const templateId = tpl[0]?.id;
  if (templateId === undefined) throw guardFailed('ch7_visit_template_missing', 'checklist_template', null, 9013);
  const items = await rows<{ id: string; requires_photo: boolean; na_allowed: boolean; severity_code: number | null; prompt: string }>(ctx.tx, `
    SELECT id::text AS id, requires_photo, na_allowed, severity_code, prompt
      FROM tvastar.checklist_template_item WHERE checklist_template_id = $1::bigint ORDER BY sort_order`, [templateId]);
  if (items.length === 0) throw guardFailed('ch7_visit_template_missing', 'checklist_template', templateId, 9013);
  const byAnswer = new Map(body.answers.map((a) => [a.template_item_id, a] as const));
  const unknown = body.answers.filter((a) => !items.some((it) => it.id === a.template_item_id));
  if (unknown.length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Answer references an item outside the pinned checklist.', {
      details: { field_errors: unknown.map((a) => ({ field: 'template_item_id', reason: 'unknown_item' })) },
    });
  }
  const missing = items.filter((it) => !byAnswer.has(it.id));
  if (missing.length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Every checklist item must be answered.', {
      details: { field_errors: missing.map((it) => ({ field: 'answers', reason: `missing_item_${it.id}` })) },
    });
  }
  const photoIds = body.answers.flatMap((a) => (a.photo_file_id ? [a.photo_file_id] : []));
  const files = photoIds.length === 0 ? [] : await rows<{ id: string; capture_source_code: number }>(ctx.tx, `
    SELECT id::text AS id, capture_source_code FROM tvastar.file_blob WHERE id = ANY($1::uuid[])`, [photoIds]);
  for (const a of body.answers) {
    const item = items.find((it) => it.id === a.template_item_id);
    if (a.result_code === 4103 && item?.na_allowed === false) {
      throw new AppError('VALIDATION_FAILED', 'Not applicable is not allowed on this item.', {
        details: { field_errors: [{ field: 'result_code', reason: 'na_not_allowed' }] },
      });
    }
    const needsPhoto = a.result_code !== 4103 && (a.result_code === 4102 || item?.requires_photo === true);
    if (a.photo_file_id === undefined ? needsPhoto : files.find((f) => f.id === a.photo_file_id)?.capture_source_code !== 9301) {
      throw new AppError('CAMERA_PROOF_REQUIRED', 'Each failed or photo item needs a camera photo (9301).');
    }
  }

  const incoming = new Map(body.answers.map((a) => [a.template_item_id, a.result_code] as const));
  if (visit.status_code === 7002) {
    // Dual submission (G-ch7-25): identical merges silently, otherwise preserve both evidence sets.
    const existing = await rows<{ template_item_id: string; result_code: number }>(ctx.tx, `
      SELECT template_item_id::text AS template_item_id, result_code FROM tvastar.checklist_item_answer
       WHERE checklist_run_id = $1::bigint`, [visit.checklist_run_id ?? '0']);
    const verdict = reconcile(new Map(existing.map((e) => [e.template_item_id, e.result_code] as const)), incoming);
    if (verdict === 'auto_merged') {
      const auditId = await note(ctx, storeId, 9965, 'fm_visit', visitId, 'visit_auto_merged');
      return { data: { outcome: 'auto_merged', visit: await visitDetail(ctx.tx, storeId, visitId) }, receipt: receipt(auditId, visit.version, ctx.now, null) };
    }
    const conflict = await one<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.fm_visit_conflict_submission (fm_visit_id, store_id, submitted_by, submitted_at, answers_snapshot_json)
      VALUES ($1::bigint, $2::bigint, $3::bigint, $4, $5::jsonb) RETURNING id::text AS id`, [
      visitId, storeId, ctx.identity.userId, body.submitted_at ?? ctx.now,
      JSON.stringify(body.answers.map((a) => ({
        template_item_id: a.template_item_id, result_code: a.result_code, photo_file_id: a.photo_file_id ?? null, remark: a.remark ?? null,
      }))),
    ], 'Conflict');
    await ctx.tx.query(`UPDATE tvastar.fm_visit SET has_unresolved_conflict = true, version = version + 1 WHERE id = $1::bigint`, [visitId]);
    const auditId = await note(ctx, storeId, 9965, 'fm_visit', visitId, 'visit_conflict', { status_code: 7002 });
    return {
      httpStatus: 200,
      data: { outcome: 'conflict', conflict_id: conflict.id, visit: await visitDetail(ctx.tx, storeId, visitId) },
      receipt: receipt(auditId, visit.version + 1, ctx.now, holder(9012)),
    };
  }
  if (visit.status_code !== 7001 && visit.status_code !== 7003) {
    throw guardFailed('ch7_visit_complete_and_authorised', 'fm_visit', visitId, 9012, `Visit is ${String(visit.status_alias)} and cannot be submitted.`);
  }

  const submittedAt = body.submitted_at ?? ctx.now.toISOString();
  const run = await one<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.checklist_run (store_id, checklist_template_id, context_table, context_id, assigned_user_id,
                                       submitted_by, submitted_at, server_received_at)
    VALUES ($1::bigint, $2::bigint, 'fm_visit', $3, $4::bigint, $4::bigint, $5, $6) RETURNING id::text AS id`,
    [storeId, templateId, visitId, ctx.identity.userId, submittedAt, ctx.now], 'Checklist run');
  const spawned: string[] = [];
  for (const a of body.answers) {
    const item = items.find((it) => it.id === a.template_item_id);
    const ans = await one<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.checklist_item_answer (checklist_run_id, template_item_id, result_code, remark, fix_needed_text,
                                                 photo_file_id, answered_by, answered_at, server_received_at)
      VALUES ($1::bigint, $2::bigint, $3::smallint, $4, $5, $6::uuid, $7::bigint, $8, $9) RETURNING id::text AS id`,
      [run.id, a.template_item_id, a.result_code, a.remark ?? null, a.fix_needed_text ?? null, a.photo_file_id ?? null,
        ctx.identity.userId, submittedAt, ctx.now], 'Answer');
    if (a.photo_file_id) await linkFile(ctx, storeId, a.photo_file_id, 9362, null, 'fm_visit', visitId);
    if (a.result_code === 4102) {
      spawned.push(await spawnAction(ctx, store, {
        visitId, eventId: null, answerId: ans.id, title: item?.prompt ?? 'FM visit finding',
        description: a.fix_needed_text ?? a.remark ?? item?.prompt ?? 'FM visit finding',
        severity: item?.severity_code ?? 9513, photoFileId: a.photo_file_id ?? null,
      }));
    }
  }
  const auditId = await transition(ctx, {
    from: visit.status_code, to: 7002, table: 'fm_visit', id: visitId, storeId, eventType: 9965, version: visit.version,
    after: { action_item_count: spawned.length },
  });
  const nextVersion = visit.version + 1;
  await ctx.tx.query(`
    UPDATE tvastar.fm_visit SET status_code = 7002, checklist_run_id = $2::bigint, visited_by = $3::bigint,
           submitted_at = $4, server_received_at = $5, version = version + 1 WHERE id = $1::bigint`,
    [visitId, run.id, ctx.identity.userId, submittedAt, ctx.now]);
  return {
    data: { outcome: 'submitted', action_item_ids: spawned, visit: await visitDetail(ctx.tx, storeId, visitId) },
    receipt: receipt(auditId, nextVersion, ctx.now, holder(9013)),
  };
}

async function delegateVisit(ctx: Ctx, storeId: string, visitId: string, body: z.infer<typeof VisitDelegate>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012]);
  await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const visit = await loadVisit(ctx.tx, storeId, visitId, true);
  await checkVersion(ctx.tx, body.expected_version, visit as never);
  if (![7001, 7003].includes(visit.status_code)) throw guardFailed('ch7_visit_complete_and_authorised', 'fm_visit', visitId, 9012);
  const covered = await smCoverage(ctx.tx, storeId);
  if (!covered.has(body.store_mgr_user_id)) {
    throw guardFailed('ch7_visit_delegate_covered_store_mgr', 'fm_visit_delegation', null, 9013,
      'That Store Manager does not cover this store (cluster or per-store assignment, DM-W460).');
  }
  const del = await one<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.fm_visit_delegation (store_id, city_fm_user_id, store_mgr_user_id, scope_code, fm_visit_id, granted_at)
    VALUES ($1::bigint, $2::bigint, $3::bigint, $4::smallint, $5::bigint, $6) RETURNING id::text AS id`,
    [storeId, ctx.identity.userId, body.store_mgr_user_id, body.scope_code, body.scope_code === 9593 ? visitId : null, ctx.now], 'Delegation');
  await ctx.tx.query(`UPDATE tvastar.fm_visit SET delegation_id = $2::bigint, version = version + 1 WHERE id = $1::bigint`, [visitId, del.id]);
  const auditId = await note(ctx, storeId, 9965, 'fm_visit', visitId, 'visit_delegated', { scope_code: body.scope_code });
  return { httpStatus: 201, data: { delegation_id: del.id, visit: await visitDetail(ctx.tx, storeId, visitId) }, receipt: receipt(auditId, visit.version + 1, ctx.now, holder(9014)) };
}

async function declineVisit(ctx: Ctx, storeId: string, visitId: string, body: z.infer<typeof VisitDecline>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9014]);
  await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const visit = await loadVisit(ctx.tx, storeId, visitId, true);
  await checkVersion(ctx.tx, body.expected_version, visit as never);
  const delegations = await rows<{ id: string; scope_code: number; fm_visit_id: string | null }>(ctx.tx, `
    SELECT id::text AS id, scope_code, fm_visit_id::text AS fm_visit_id FROM tvastar.fm_visit_delegation
     WHERE store_id = $1::bigint AND store_mgr_user_id = $2::bigint AND revoked_at IS NULL
       AND (scope_code = 9594 OR fm_visit_id = $3::bigint)`, [storeId, ctx.identity.userId, visitId]);
  if (delegations.length === 0) throw new AppError('FORBIDDEN_SCOPE', 'This visit is not delegated to you.');
  const due = visit.due_on as string;
  if (visit.status_code !== 7001 || diffCalendarDays(todayIst(ctx.now), due) < 0) {
    throw guardFailed('ch7_visit_delegated_before_due', 'fm_visit', visitId, 9012, 'A visit can be declined only before its due date.');
  }
  const auditId = await transition(ctx, { from: 7001, to: 7004, table: 'fm_visit', id: visitId, storeId, eventType: 9965, version: visit.version });
  await ctx.tx.query(`
    UPDATE tvastar.fm_visit SET status_code = 7004, declined_by = $2::bigint, declined_at = $3, decline_reason = $4,
           version = version + 1 WHERE id = $1::bigint`, [visitId, ctx.identity.userId, ctx.now, body.decline_reason]);
  const one9593 = delegations.find((d) => d.scope_code === 9593 && d.fm_visit_id === visitId);
  if (one9593) {
    await ctx.tx.query(`
      UPDATE tvastar.fm_visit_delegation SET revoked_at = $2, revoked_by = $3::bigint, revoke_reason_code = 9597,
             version = version + 1 WHERE id = $1::bigint`, [one9593.id, ctx.now, ctx.identity.userId]);
  }
  return { data: await visitDetail(ctx.tx, storeId, visitId), receipt: receipt(auditId, visit.version + 1, ctx.now, holder(9012)) };
}

async function rescheduleVisit(ctx: Ctx, storeId: string, visitId: string, body: z.infer<typeof VisitReschedule>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012]);
  await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const visit = await loadVisit(ctx.tx, storeId, visitId, true);
  await checkVersion(ctx.tx, body.expected_version, visit as never);
  const at = new Date(body.scheduled_for_at);
  if (visit.status_code !== 7004 || at.getTime() <= ctx.now.getTime()) {
    throw guardFailed('ch7_visit_new_time_valid', 'fm_visit', visitId, 9012, 'A new visit time must be in the future on a declined visit.');
  }
  const auditId = await transition(ctx, { from: 7004, to: 7001, table: 'fm_visit', id: visitId, storeId, eventType: 9965, version: visit.version });
  await ctx.tx.query(`
    UPDATE tvastar.fm_visit SET status_code = 7001, scheduled_for_at = $2, rescheduled_by = $3::bigint, rescheduled_at = $4,
           version = version + 1 WHERE id = $1::bigint`, [visitId, at, ctx.identity.userId, ctx.now]);
  return { data: await visitDetail(ctx.tx, storeId, visitId), receipt: receipt(auditId, visit.version + 1, ctx.now, holder(9014)) };
}

async function resolveConflict(ctx: Ctx, storeId: string, visitId: string, conflictId: string, body: z.infer<typeof ConflictResolve>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012, 9013]);
  await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const visit = await loadVisit(ctx.tx, storeId, visitId, true);
  const conflict = await one<{ id: string; submitted_by: string; submitted_at: Date; answers_snapshot_json: Array<{ template_item_id: string; result_code: number; photo_file_id: string | null; remark: string | null }> }>(ctx.tx, `
    SELECT id::text AS id, submitted_by::text AS submitted_by, submitted_at, answers_snapshot_json
      FROM tvastar.fm_visit_conflict_submission
     WHERE id = $1::bigint AND fm_visit_id = $2::bigint AND resolved_at IS NULL FOR UPDATE`, [conflictId, visitId], 'Open conflict');
  let runId = visit.checklist_run_id;
  if (body.choice === 'adopt_submission') {
    const tpl = await one<{ checklist_template_id: string; version_no: number }>(ctx.tx, `
      SELECT checklist_template_id::text AS checklist_template_id, version_no FROM tvastar.checklist_run WHERE id = $1::bigint`,
      [visit.checklist_run_id ?? '0'], 'Checklist run');
    const run = await one<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.checklist_run (store_id, checklist_template_id, context_table, context_id, version_no, assigned_user_id,
                                         submitted_by, submitted_at, server_received_at)
      VALUES ($1::bigint, $2::bigint, 'fm_visit', $3, $4::int, $5::bigint, $5::bigint, $6, $7) RETURNING id::text AS id`,
      [storeId, tpl.checklist_template_id, visitId, tpl.version_no + 1, conflict.submitted_by, conflict.submitted_at, ctx.now], 'Checklist run');
    for (const a of conflict.answers_snapshot_json) {
      await ctx.tx.query(`
        INSERT INTO tvastar.checklist_item_answer (checklist_run_id, template_item_id, result_code, remark, photo_file_id, answered_by, answered_at, server_received_at)
        VALUES ($1::bigint, $2::bigint, $3::smallint, $4, $5::uuid, $6::bigint, $7, $8)`,
        [run.id, a.template_item_id, a.result_code, a.remark, a.photo_file_id, conflict.submitted_by, conflict.submitted_at, ctx.now]);
    }
    runId = run.id;
    await ctx.tx.query(`UPDATE tvastar.fm_visit SET checklist_run_id = $2::bigint WHERE id = $1::bigint`, [visitId, runId]);
  }
  await ctx.tx.query(`
    UPDATE tvastar.fm_visit_conflict_submission SET resolved_by = $2::bigint, resolved_at = $3, resolution_note = $4,
           resolved_checklist_run_id = $5::bigint, version = version + 1 WHERE id = $1::bigint`,
    [conflictId, ctx.identity.userId, ctx.now, body.resolution_note, runId]);
  await ctx.tx.query(`
    UPDATE tvastar.fm_visit SET has_unresolved_conflict = EXISTS (
      SELECT 1 FROM tvastar.fm_visit_conflict_submission WHERE fm_visit_id = $1::bigint AND resolved_at IS NULL),
      version = version + 1 WHERE id = $1::bigint`, [visitId]);
  const auditId = await note(ctx, storeId, 9965, 'fm_visit', visitId, 'visit_conflict_resolved');
  return { data: await visitDetail(ctx.tx, storeId, visitId), receipt: receipt(auditId, visit.version + 1, ctx.now, null) };
}

// ---------------------------------------------------------------------------
// 7.B — action items
// ---------------------------------------------------------------------------

const ACTION_COLS = `
  a.id::text AS id, a.store_id::text AS store_id, a.fm_visit_id::text AS fm_visit_id, a.upkeep_event_id::text AS upkeep_event_id,
  a.title, a.description, a.severity_code, a.status_code, sc.alias AS status_alias, a.due_on::text AS due_on, a.version,
  a.assigned_to_user_id::text AS assigned_to_user_id, a.assigned_vendor_company_id::text AS assigned_vendor_company_id,
  a.promised_visit_at, a.return_count, a.reopen_count, a.return_reason, a.reopen_reason,
  a.sm_confirmed_by::text AS sm_confirmed_by, a.sm_escalated_at, a.closed_by::text AS closed_by, a.closed_at,
  s.cluster_id::text AS cluster_id, s.city_id::text AS city_id`;
const ACTION_FROM = `FROM tvastar.fm_action_item a JOIN tvastar.state_codes sc ON sc.code = a.status_code
                     JOIN tvastar.store s ON s.id = a.store_id`;

interface ActionRow extends Json { id: string; store_id: string; status_code: number; version: number; assigned_to_user_id: string | null; return_count: number }

async function loadAction(tx: PoolClient, storeId: string, actionId: string, lock: boolean): Promise<ActionRow> {
  return clean(await one<ActionRow>(tx, `
    SELECT ${ACTION_COLS} ${ACTION_FROM}
     WHERE a.id = $1::bigint AND a.store_id = $2::bigint ${lock ? 'FOR UPDATE OF a' : ''}`, [actionId, storeId], 'Action item'));
}

async function actionStep(ctx: Ctx, storeId: string, actionId: string, i: {
  readonly expected: number | undefined; readonly from: readonly number[]; readonly to: number; readonly guardKey: string;
  readonly set: string; readonly params?: readonly unknown[]; readonly reason: string; readonly next: number;
  readonly eventType?: number; readonly after?: Record<string, number | boolean>;
}): Promise<WriteExecutionResult<unknown>> {
  const action = await loadAction(ctx.tx, storeId, actionId, true);
  await checkVersion(ctx.tx, i.expected, action as never);
  if (!i.from.includes(action.status_code)) throw guardFailed(i.guardKey, 'fm_action_item', actionId, i.next);
  const auditId = await transition(ctx, {
    from: action.status_code, to: i.to, table: 'fm_action_item', id: actionId, storeId, eventType: i.eventType ?? 9966,
    version: action.version, ...(i.after ? { after: i.after } : {}),
  });
  await ctx.tx.query(`UPDATE tvastar.fm_action_item SET status_code = ${i.to}, ${i.set}, version = version + 1 WHERE id = $1::bigint`,
    [actionId, ...(i.params ?? [])]);
  return { data: await loadAction(ctx.tx, storeId, actionId, false), receipt: receipt(auditId, action.version + 1, ctx.now, holder(i.next)) };
}

async function acceptAction(ctx: Ctx, storeId: string, actionId: string, expected: number | undefined): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9013]);
  await loadLiveStore(ctx.tx, storeId, 'action');
  const action = await loadAction(ctx.tx, storeId, actionId, true);
  const covered = await smCoverage(ctx.tx, storeId);
  const to = action.status_code === 7105 ? 7102 : action.status_code === 7103 && covered.size === 0 ? 7102 : null;
  if (to === null) throw guardFailed('ch7_action_evidence_reviewed', 'fm_action_item', actionId, covered.size === 0 ? 9013 : 9014,
    'Central FM can accept only after the Store Manager confirms (or when the store has no Store Manager).');
  return actionStep(ctx, storeId, actionId, {
    expected, from: [7103, 7105], to, guardKey: 'ch7_action_evidence_reviewed', reason: 'action_accepted', next: 9013,
    set: 'closed_by = $2::bigint, closed_at = $3', params: [ctx.identity.userId, ctx.now],
  });
}

// ---------------------------------------------------------------------------
// 7.C–7.E — upkeep events
// ---------------------------------------------------------------------------

const EVENT_COLS = `
  e.id::text AS id, e.store_id::text AS store_id, e.event_kind_code, e.occurrence_no, e.status_code, sc.alias AS status_alias,
  e.due_on::text AS due_on, e.opt_in_booked, e.paint_choice_code, e.completed_on::text AS completed_on, e.version`;
const EVENT_FROM = `FROM tvastar.upkeep_event e JOIN tvastar.state_codes sc ON sc.code = e.status_code`;

interface EventRow extends Json { id: string; event_kind_code: number; status_code: number; version: number; opt_in_booked: boolean }

async function loadEvent(tx: PoolClient, storeId: string, eventId: string, lock: boolean): Promise<EventRow> {
  return clean(await one<EventRow>(tx, `
    SELECT ${EVENT_COLS} ${EVENT_FROM}
     WHERE e.id = $1::bigint AND e.store_id = $2::bigint ${lock ? 'FOR UPDATE OF e' : ''}`, [eventId, storeId], 'Upkeep event'));
}

async function eventPhotos(tx: PoolClient, storeId: string, eventId: string): Promise<Array<{ photo_slot_code: number | null; capture_source_code: number; file_id: string }>> {
  return rows(tx, `
    SELECT l.photo_slot_code, b.capture_source_code, l.file_id::text AS file_id
      FROM tvastar.store_file_link l JOIN tvastar.file_blob b ON b.id = l.file_id
     WHERE l.subject_table = 'upkeep_event' AND l.subject_id = $1 AND l.store_id = $2::bigint ORDER BY l.id`, [eventId, storeId]);
}

async function completeEvent(ctx: Ctx, storeId: string, eventId: string, body: z.infer<typeof EventTransition>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012]);
  const store = await loadLiveStore(ctx.tx, storeId, 'time_grid');
  const event = await loadEvent(ctx.tx, storeId, eventId, true);
  await checkVersion(ctx.tx, body.expected_version, event as never);
  if (event.status_code !== 7201) throw guardFailed('ch7_event_or_service_complete', 'upkeep_event', eventId, 9012);
  const kind = event.event_kind_code;
  const photos = await eventPhotos(ctx.tx, storeId, eventId);
  if (photos.some((p) => p.capture_source_code !== 9301)) throw new AppError('CAMERA_PROOF_REQUIRED', 'Upkeep proof needs camera photos (9301).');
  const need = EVENT_SLOTS[kind] ?? {};
  const missing = Object.entries(need).filter(([slot, n]) => photos.filter((p) => p.photo_slot_code === Number(slot)).length < n);
  if (missing.length > 0) {
    throw new AppError('CAMERA_PROOF_REQUIRED', 'Required camera photos are missing for this event.', {
      details: { field_errors: missing.map(([slot]) => ({ field: 'photo_slot_code', reason: `missing_slot_${slot}` })) },
    });
  }
  if (kind === 9635 && !event.opt_in_booked) throw guardFailed('ch7_event_or_service_complete', 'upkeep_event', eventId, 9013, 'Optional pest service was not booked by Central FM.');
  if (kind === 9620 && body.paint_choice_code === undefined) {
    throw new AppError('VALIDATION_FAILED', 'Paint assessment needs OK (9614) or Repaint needed (9615).', {
      details: { field_errors: [{ field: 'paint_choice_code', reason: 'required' }] },
    });
  }
  if (kind !== 9620 && body.paint_choice_code !== undefined) {
    throw new AppError('VALIDATION_FAILED', 'Paint choice applies to paint assessment only.', {
      details: { field_errors: [{ field: 'paint_choice_code', reason: 'not_paint_event' }] },
    });
  }
  const auditId = await transition(ctx, { from: 7201, to: 7202, table: 'upkeep_event', id: eventId, storeId, eventType: 9967, version: event.version });
  await ctx.tx.query(`
    UPDATE tvastar.upkeep_event SET status_code = 7202, completed_on = $2::date, server_received_at = $3::timestamptz,
           confirmed_by = $4::bigint, confirmed_at = $3::timestamptz, paint_choice_code = $5::smallint,
           decided_by = CASE WHEN $5::smallint IS NULL THEN NULL ELSE $4::bigint END,
           decided_at = CASE WHEN $5::smallint IS NULL THEN NULL ELSE $3::timestamptz END,
           proof_file_id = $6::uuid, note = $7, version = version + 1 WHERE id = $1::bigint`,
    [eventId, todayIst(ctx.now), ctx.now, ctx.identity.userId, body.paint_choice_code ?? null, photos[0]?.file_id ?? null, body.note ?? null]);
  let actionId: string | null = null;
  if (body.paint_choice_code === 9615) {
    actionId = await spawnAction(ctx, store, {
      visitId: null, eventId, answerId: null, title: 'Repaint needed', description: body.note ?? 'Paint assessment found repaint is needed.',
      severity: body.severity_code ?? 9513, photoFileId: photos[0]?.file_id ?? null,
    });
  }
  return {
    data: { event: await loadEvent(ctx.tx, storeId, eventId, false), action_item_id: actionId },
    receipt: receipt(auditId, event.version + 1, ctx.now, actionId ? holder(9013) : null),
  };
}

// ---------------------------------------------------------------------------
// 7.H — asset modifications
// ---------------------------------------------------------------------------

const MOD_COLS = `
  m.id::text AS id, m.store_id::text AS store_id, m.asset_id::text AS asset_id, m.kind_code, m.urgency_code, m.title,
  m.justification, m.status_code, sc.alias AS status_alias, m.version, m.current_estimate_version_no,
  m.scope_approval_cycle_id::text AS scope_approval_cycle_id, m.cost_approval_cycle_id::text AS cost_approval_cycle_id,
  m.cancellation_cycle_id::text AS cancellation_cycle_id, m.scope_revision_count, m.cost_revision_count,
  m.execution_due_at, m.execution_proof_received_at, m.proof_file_id::text AS proof_file_id, m.asset_outcome_code,
  m.requested_by::text AS requested_by, m.completed_at`;
const MOD_FROM = `FROM tvastar.asset_modification m JOIN tvastar.state_codes sc ON sc.code = m.status_code`;

interface ModRow extends Json {
  id: string; store_id: string; status_code: number; version: number; scope_approval_cycle_id: string | null;
  cost_approval_cycle_id: string | null; cancellation_cycle_id: string | null; scope_revision_count: number;
  cost_revision_count: number; proof_file_id: string | null; asset_outcome_code: number | null;
}

async function loadMod(tx: PoolClient, storeId: string, modId: string, lock: boolean): Promise<ModRow> {
  return clean(await one<ModRow>(tx, `
    SELECT ${MOD_COLS} ${MOD_FROM}
     WHERE m.id = $1::bigint AND m.store_id = $2::bigint ${lock ? 'FOR UPDATE OF m' : ''}`, [modId, storeId], 'Modification'));
}

async function modDetail(tx: PoolClient, storeId: string, modId: string): Promise<Json> {
  const mod = await loadMod(tx, storeId, modId, false);
  // RLS (DM-W307): zero rows unless the caller is commercial_allowed (9002/9003/9016/9017).
  const est = (await rows<Json>(tx, `
    SELECT version_no, pre_tax_amount_paise::bigint::text AS pre_tax_amount_paise, tax_paise::bigint::text AS tax_paise,
           approver_sequence_codes, crossed_threshold
      FROM tvastar.asset_modification_estimate WHERE asset_modification_id = $1::bigint ORDER BY version_no DESC LIMIT 1`, [modId]))[0];
  const turns = await rows<Json>(tx, `
    SELECT c.kind_code AS cycle_kind_code, t.approver_role_code, t.sequence_order, t.status_code
      FROM tvastar.approval_cycle c JOIN tvastar.approval_turn t ON t.approval_cycle_id = c.id
     WHERE c.id = ANY (ARRAY[$1::bigint, $2::bigint, $3::bigint]) ORDER BY c.id, t.sequence_order`,
    [mod.scope_approval_cycle_id, mod.cost_approval_cycle_id, mod.cancellation_cycle_id]);
  const points = await rows<Json>(tx, `
    SELECT id::text AS id, part_ref, point_text, reply_text, resolved_at FROM tvastar.revision_point
     WHERE store_id = $1::bigint AND subject_table = 'asset_modification' AND subject_id = $2 ORDER BY id`, [storeId, modId]);
  return {
    ...mod,
    estimate: est === undefined ? null : {
      version_no: est['version_no'], pre_tax_amount_paise: Number(est['pre_tax_amount_paise']),
      tax_paise: Number(est['tax_paise']), approver_sequence_codes: est['approver_sequence_codes'],
    },
    approvals: turns, revision_points: points.map(clean),
  };
}

async function openCycle(ctx: Ctx, storeId: string, modId: string, kind: number, roles: readonly number[], version: number): Promise<string> {
  const cycle = await one<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.approval_cycle (store_id, kind_code, subject_table, subject_id, subject_version, cycle_no, opened_at)
    VALUES ($1::bigint, $2::smallint, 'asset_modification', $3::bigint, $4::int,
            (SELECT COALESCE(MAX(cycle_no), 0) + 1 FROM tvastar.approval_cycle
              WHERE store_id = $1::bigint AND kind_code = $2::smallint AND subject_id = $3::bigint), $5)
    RETURNING id::text AS id`, [storeId, kind, modId, version, ctx.now], 'Approval cycle');
  for (const [idx, role] of roles.entries()) {
    await ctx.tx.query(`
      INSERT INTO tvastar.approval_turn (approval_cycle_id, round_no, sequence_order, approver_role_code, status_code, due_at)
      VALUES ($1::bigint, 1, $2::smallint, $3::smallint, 1101, NULL)`, [cycle.id, idx + 1, role]);
  }
  return cycle.id;
}

async function decideTurn(ctx: Ctx, storeId: string, cycleId: string | null, role: number, status: 1102 | 1103, justification: string | null): Promise<void> {
  const turn = cycleId === null ? undefined : (await rows<{ id: string }>(ctx.tx, `
    UPDATE tvastar.approval_turn SET status_code = $3::smallint, decided_by = $4::bigint, decided_at = $5, justification = $6
     WHERE approval_cycle_id = $1::bigint AND approver_role_code = $2::smallint AND status_code = 1101
    RETURNING id::text AS id`, [cycleId, role, status, ctx.identity.userId, ctx.now, justification]))[0];
  if (turn === undefined) throw guardFailed('ch7_mod_scope_and_all_cost_approved', 'approval_turn', cycleId, role, 'No waiting approval turn for your role.');
  await note(ctx, storeId, 9916, 'approval_turn', turn.id, status === 1102 ? 'turn_approved' : 'turn_returned', { status_code: status });
}

async function raisePoint(ctx: Ctx, storeId: string, modId: string, part: string, text: string, role: number): Promise<void> {
  await ctx.tx.query(`
    INSERT INTO tvastar.revision_point (store_id, approval_turn_id, subject_table, subject_id, part_ref, point_text, raised_by)
    VALUES ($1::bigint, (SELECT t.id FROM tvastar.approval_turn t JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
                          WHERE c.store_id = $1::bigint AND c.subject_id = $2::bigint AND t.approver_role_code = $3::smallint
                          ORDER BY t.id DESC LIMIT 1),
            'asset_modification', $2, $4, $5, $6::bigint)`, [storeId, modId, role, part, text, ctx.identity.userId]);
}

/** After a decision: when scope and every cost turn are approved, 7320 -> 7340. */
async function maybeApprove(ctx: Ctx, mod: ModRow, storeId: string, version: number): Promise<{ status: number; auditId: string | null; version: number }> {
  const pending = await rows<{ n: number }>(ctx.tx, `
    SELECT count(*)::int AS n FROM tvastar.approval_turn
     WHERE approval_cycle_id = ANY (ARRAY[$1::bigint, $2::bigint]) AND status_code <> 1102`,
    [mod.scope_approval_cycle_id, mod.cost_approval_cycle_id]);
  if ((pending[0]?.n ?? 1) > 0) return { status: 7320, auditId: null, version };
  const auditId = await transition(ctx, { from: 7320, to: 7340, table: 'asset_modification', id: mod.id, storeId, eventType: 9970, version });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7340, execution_due_at = $2, version = version + 1 WHERE id = $1::bigint`,
    [mod.id, new Date(ctx.now.getTime() + 24 * 3600 * 1000)]);
  return { status: 7340, auditId, version: version + 1 };
}

async function returnMod(ctx: Ctx, mod: ModRow, storeId: string, part: 'scope' | 'cost', text: string, role: number): Promise<WriteExecutionResult<unknown>> {
  await raisePoint(ctx, storeId, mod.id, part, text, role);
  const auditId = await transition(ctx, { from: 7320, to: 7330, table: 'asset_modification', id: mod.id, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`
    UPDATE tvastar.approval_cycle SET closed_at = $2 WHERE id = ANY (ARRAY[$1::bigint, $3::bigint]) AND closed_at IS NULL`,
    [mod.scope_approval_cycle_id, ctx.now, mod.cost_approval_cycle_id]);
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7330, ${part}_revision_count = ${part}_revision_count + 1,
           version = version + 1 WHERE id = $1::bigint`, [mod.id]);
  return { data: await modDetail(ctx.tx, storeId, mod.id), receipt: receipt(auditId, mod.version + 1, ctx.now, holder(9002)) };
}

async function requestMod(ctx: Ctx, storeId: string, body: z.infer<typeof ModRequest>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012, 9013, 9014]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const row = await one<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.asset_modification (store_id, asset_id, kind_code, urgency_code, title, justification, external_ticket_ref,
                                            status_code, requested_by, requested_at)
    VALUES ($1::bigint, $2::bigint, $3::smallint, $4::smallint, $5, $6, $7, 7310, $8::bigint, $9) RETURNING id::text AS id`,
    [storeId, body.asset_id ?? null, body.kind_code, body.urgency_code ?? 9681, body.title, body.justification,
      body.external_ticket_ref ?? null, ctx.identity.userId, ctx.now], 'Modification');
  const auditId = await transition(ctx, {
    from: 0, to: 7310, table: 'asset_modification', id: row.id, storeId, eventType: 9970, version: 1,
    after: { kind_code: body.kind_code },
  });
  return { httpStatus: 201, data: await modDetail(ctx.tx, storeId, row.id), receipt: receipt(auditId, 1, ctx.now, holder(9002)) };
}

async function submitEstimate(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModEstimate>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9002]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7310 && mod.status_code !== 7330) throw guardFailed('ch7_mod_estimate_valid', 'asset_modification', modId, 9002);
  const cap = (await rows<{ id: string; threshold: string | null }>(ctx.tx, `
    SELECT id::text AS id, payload_json->>'capex_ceo_threshold_paise' AS threshold FROM tvastar.master_version
     WHERE kind_code = 9714 AND sub_key = '' ORDER BY version_no DESC LIMIT 1`))[0];
  if (cap === undefined) throw guardFailed('ch7_mod_estimate_valid', 'master_version', null, 9003, 'Capex approval threshold master is missing.');
  const threshold = cap.threshold === null ? CAPEX_THRESHOLD_PAISE : BigInt(cap.threshold);
  const next = BigInt(body.pre_tax_amount_paise);
  const roles = costApprovers(next, threshold);
  const versionNo = (await one<{ n: number }>(ctx.tx, `
    SELECT COALESCE(MAX(version_no), 0)::int + 1 AS n FROM tvastar.asset_modification_estimate WHERE asset_modification_id = $1::bigint`,
    [modId], 'Estimate')).n;
  await ctx.tx.query(`
    INSERT INTO tvastar.asset_modification_estimate (asset_modification_id, store_id, version_no, pre_tax_amount_paise, tax_paise,
      capex_limit_version_id, crossed_threshold, approver_sequence_codes, breakdown_json, source_file_id, submitted_by, submitted_at)
    VALUES ($1::bigint, $2::bigint, $3::int, $4::bigint, $5::bigint, $6::bigint, $7, $8::smallint[], $9::jsonb, $10::uuid, $11::bigint, $12)`,
    [modId, storeId, versionNo, body.pre_tax_amount_paise, body.tax_paise ?? 0, cap.id, next >= threshold, roles,
      JSON.stringify(body.breakdown ?? []), body.source_file_id ?? null, ctx.identity.userId, ctx.now]);
  const scopeCycle = await openCycle(ctx, storeId, modId, 9779, [9003], mod.version);
  const costCycle = await openCycle(ctx, storeId, modId, 9784, roles, mod.version);
  const auditId = await transition(ctx, {
    from: mod.status_code, to: 7320, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version,
    after: { estimate_version_no: versionNo },
  });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7320, current_estimate_version_no = $2::int,
           scope_approval_cycle_id = $3::bigint, cost_approval_cycle_id = $4::bigint, version = version + 1 WHERE id = $1::bigint`,
    [modId, versionNo, scopeCycle, costCycle]);
  await ctx.tx.query(`
    UPDATE tvastar.revision_point SET resolved_at = $3, version = version + 1
     WHERE store_id = $1::bigint AND subject_table = 'asset_modification' AND subject_id = $2 AND resolved_at IS NULL`,
    [storeId, modId, ctx.now]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, holder(9003)) };
}

async function decideScope(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModDecision>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9003]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7320) throw guardFailed('ch7_mod_scope_and_all_cost_approved', 'asset_modification', modId, 9003);
  if (body.decision === 'return') {
    if (body.point_text === undefined) throw new AppError('VALIDATION_FAILED', 'A return needs a revision point.', { details: { field_errors: [{ field: 'point_text', reason: 'required' }] } });
    await decideTurn(ctx, storeId, mod.scope_approval_cycle_id, 9003, 1103, null);
    if (body.direction_note !== undefined) {
      await ctx.tx.query(`
        UPDATE tvastar.asset_modification SET escalation_direction_note = $2, escalation_directed_by = $3::bigint,
               escalation_directed_at = $4 WHERE id = $1::bigint`, [modId, body.direction_note, ctx.identity.userId, ctx.now]);
    }
    return returnMod(ctx, mod, storeId, 'scope', body.point_text, 9003);
  }
  await decideTurn(ctx, storeId, mod.scope_approval_cycle_id, 9003, 1102, null);
  const out = await maybeApprove(ctx, mod, storeId, mod.version);
  const auditId = out.auditId ?? await note(ctx, storeId, 9970, 'asset_modification', modId, 'scope_approved');
  if (out.auditId === null) await ctx.tx.query(`UPDATE tvastar.asset_modification SET version = version + 1 WHERE id = $1::bigint`, [modId]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, out.auditId === null ? mod.version + 1 : out.version, ctx.now, holder(9016)) };
}

async function decideCost(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModDecision>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9016, 9017]);
  await assertFreshReauth(ctx.tx, ctx.identity, ctx.now);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7320) throw guardFailed('ch7_mod_scope_and_all_cost_approved', 'asset_modification', modId, 9016);
  const turns = await rows<{ approver_role_code: number; sequence_order: number; status_code: number }>(ctx.tx, `
    SELECT approver_role_code, sequence_order, status_code FROM tvastar.approval_turn
     WHERE approval_cycle_id = $1::bigint ORDER BY sequence_order`, [mod.cost_approval_cycle_id ?? '0']);
  const roleNow = [9016, 9017].find((role) => ctx.identity.roleCodes.includes(role) && turns.some((t) => t.approver_role_code === role && t.status_code === 1101));
  if (roleNow === undefined) throw guardFailed('ch7_mod_scope_and_all_cost_approved', 'approval_turn', mod.cost_approval_cycle_id, 9016, 'No waiting cost turn for your role.');
  if (roleNow === 9017 && turns.some((t) => t.sequence_order === 1 && t.status_code !== 1102)) {
    throw guardFailed('ch7_mod_scope_and_all_cost_approved', 'approval_turn', mod.cost_approval_cycle_id, 9016, 'CPO decides before the CEO.');
  }
  if (body.decision === 'return') {
    if (body.point_text === undefined) throw new AppError('VALIDATION_FAILED', 'A return needs a revision point.', { details: { field_errors: [{ field: 'point_text', reason: 'required' }] } });
    await decideTurn(ctx, storeId, mod.cost_approval_cycle_id, roleNow, 1103, null);
    return returnMod(ctx, mod, storeId, 'cost', body.point_text, roleNow);
  }
  await decideTurn(ctx, storeId, mod.cost_approval_cycle_id, roleNow, 1102, null);
  const out = await maybeApprove(ctx, mod, storeId, mod.version);
  const auditId = out.auditId ?? await note(ctx, storeId, 9970, 'asset_modification', modId, 'cost_approved');
  if (out.auditId === null) await ctx.tx.query(`UPDATE tvastar.asset_modification SET version = version + 1 WHERE id = $1::bigint`, [modId]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, out.auditId === null ? mod.version + 1 : out.version, ctx.now, holder(roleNow === 9016 && turns.length > 1 ? 9017 : 9003)) };
}

async function answerPoints(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModAnswer>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9002, 9012, 9013, 9014]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7330) throw guardFailed('ch7_mod_all_points_answered', 'asset_modification', modId, 9002);
  for (const r of body.replies) {
    await one(ctx.tx, `
      UPDATE tvastar.revision_point SET reply_text = $3, replied_by = $4::bigint, replied_at = $5, version = version + 1
       WHERE id = $1::bigint AND store_id = $2::bigint AND subject_table = 'asset_modification' AND subject_id = $6
         AND resolved_at IS NULL RETURNING id`,
      [r.revision_point_id, storeId, r.reply_text, ctx.identity.userId, ctx.now, modId], 'Revision point');
  }
  const open = await rows<{ reply_text: string | null }>(ctx.tx, `
    SELECT reply_text FROM tvastar.revision_point
     WHERE store_id = $1::bigint AND subject_table = 'asset_modification' AND subject_id = $2 AND resolved_at IS NULL`, [storeId, modId]);
  if (open.some((p) => p.reply_text === null || p.reply_text.trim() === '')) {
    const auditId = await note(ctx, storeId, 9970, 'asset_modification', modId, 'points_partly_answered');
    return { data: { all_answered: false, modification: await modDetail(ctx.tx, storeId, modId) }, receipt: receipt(auditId, mod.version, ctx.now, holder(9002)) };
  }
  const prevCost = await rows<{ approver_role_code: number }>(ctx.tx, `
    SELECT approver_role_code FROM tvastar.approval_turn WHERE approval_cycle_id = $1::bigint ORDER BY sequence_order`,
    [mod.cost_approval_cycle_id ?? '0']);
  const scopeCycle = await openCycle(ctx, storeId, modId, 9779, [9003], mod.version);
  const costCycle = await openCycle(ctx, storeId, modId, 9784, prevCost.length > 0 ? prevCost.map((t) => t.approver_role_code) : [9016], mod.version);
  const auditId = await transition(ctx, { from: 7330, to: 7320, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7320, scope_approval_cycle_id = $2::bigint,
           cost_approval_cycle_id = $3::bigint, version = version + 1 WHERE id = $1::bigint`, [modId, scopeCycle, costCycle]);
  await ctx.tx.query(`
    UPDATE tvastar.revision_point SET resolved_at = $3, version = version + 1
     WHERE store_id = $1::bigint AND subject_table = 'asset_modification' AND subject_id = $2 AND resolved_at IS NULL`, [storeId, modId, ctx.now]);
  return { data: { all_answered: true, modification: await modDetail(ctx.tx, storeId, modId) }, receipt: receipt(auditId, mod.version + 1, ctx.now, holder(9003)) };
}

async function executeMod(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModExecution>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9002, 9012, 9021]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7340 && mod.status_code !== 7350) throw guardFailed('ch7_mod_one_completion_part_valid', 'asset_modification', modId, 9012);
  if (body.proof_file_id === undefined && body.asset_outcome_code === undefined) {
    throw new AppError('VALIDATION_FAILED', 'Send execution proof, an asset outcome, or both.', { details: { field_errors: [{ field: 'proof_file_id', reason: 'required' }] } });
  }
  if (body.proof_file_id !== undefined) await cameraFile(ctx.tx, body.proof_file_id);
  const linked = body.linked_asset_ids ?? [];
  if (linked.length > 0) {
    const ok = await rows<{ id: string }>(ctx.tx, `SELECT id::text AS id FROM tvastar.asset WHERE id = ANY($1::bigint[]) AND store_id = $2::bigint`, [linked, storeId]);
    if (ok.length !== new Set(linked).size) throw new AppError('VALIDATION_FAILED', 'Linked assets must belong to this store.', { details: { field_errors: [{ field: 'linked_asset_ids', reason: 'unknown_asset' }] } });
  }
  const existingLinks = (await one<{ n: number }>(ctx.tx, `SELECT count(*)::int AS n FROM tvastar.asset_modification_asset_link WHERE asset_modification_id = $1::bigint`, [modId], 'Links')).n;
  const outcome = body.asset_outcome_code ?? mod.asset_outcome_code;
  if ((outcome === 9685 || outcome === 9686) && linked.length + existingLinks < 1) {
    throw new AppError('VALIDATION_FAILED', 'This asset outcome needs at least one linked asset.', { details: { field_errors: [{ field: 'linked_asset_ids', reason: 'required' }] } });
  }
  const proof = body.proof_file_id ?? mod.proof_file_id;
  const complete = proof !== null && outcome !== null;
  const to = complete ? 7360 : 7350;
  if (mod.status_code === 7350 && !complete) throw guardFailed('ch7_mod_proof_and_outcome_complete', 'asset_modification', modId, 9012, 'Execution proof and asset outcome are both still needed.');
  const auditId = await transition(ctx, { from: mod.status_code, to, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  for (const assetId of linked) {
    await ctx.tx.query(`
      INSERT INTO tvastar.asset_modification_asset_link (asset_modification_id, asset_id, linked_by) VALUES ($1::bigint, $2::bigint, $3::bigint)
      ON CONFLICT (asset_modification_id, asset_id) DO NOTHING`, [modId, assetId, ctx.identity.userId]);
  }
  if (body.proof_file_id !== undefined) await linkFile(ctx, storeId, body.proof_file_id, 9366, null, 'asset_modification', modId);
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = $2::smallint,
           proof_file_id = $3::uuid, execution_proof_received_at = CASE WHEN $4::boolean THEN $5 ELSE execution_proof_received_at END,
           asset_outcome_code = $6::smallint,
           asset_outcome_recorded_by = CASE WHEN $7::boolean THEN $8::bigint ELSE asset_outcome_recorded_by END,
           asset_outcome_recorded_at = CASE WHEN $7::boolean THEN $5 ELSE asset_outcome_recorded_at END,
           completed_by = CASE WHEN $2::smallint = 7360 THEN $8::bigint ELSE NULL END,
           completed_at = CASE WHEN $2::smallint = 7360 THEN $5 ELSE NULL END,
           version = version + 1 WHERE id = $1::bigint`,
    [modId, to, proof, body.proof_file_id !== undefined, ctx.now, outcome, body.asset_outcome_code !== undefined, ctx.identity.userId]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, complete ? null : holder(9012)) };
}

async function returnExecution(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModReason>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9013]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7350 && mod.status_code !== 7360) throw guardFailed('ch7_mod_return_execution_has_reason', 'asset_modification', modId, 9013);
  await ctx.tx.query(`
    INSERT INTO tvastar.revision_point (store_id, subject_table, subject_id, part_ref, point_text, raised_by)
    VALUES ($1::bigint, 'asset_modification', $2, 'execution', $3, $4::bigint)`, [storeId, modId, body.reason, ctx.identity.userId]);
  const auditId = await transition(ctx, { from: mod.status_code, to: 7340, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7340, completed_by = NULL, completed_at = NULL, version = version + 1
     WHERE id = $1::bigint`, [modId]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, holder(9012)) };
}

async function withdrawMod(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModWithdraw>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012, 9013, 9014]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (![7310, 7320, 7330, 7340].includes(mod.status_code)) throw guardFailed('ch7_mod_no_commitment_verified', 'asset_modification', modId, 9012);
  const hasExecution = mod.proof_file_id !== null || mod.asset_outcome_code !== null;
  if (hasExecution || body.has_po_or_payment === true || !body.no_commitment_confirmed) {
    throw guardFailed('ch7_mod_no_commitment_verified', 'asset_modification', modId, 9003,
      'Work or a PO may exist. Request cancellation so the Project Head can decide.');
  }
  const auditId = await transition(ctx, { from: mod.status_code, to: 7370, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7370, withdrawal_reason = $2, withdrawal_no_commitment_confirmed = true,
           version = version + 1 WHERE id = $1::bigint`, [modId, body.reason]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, null) };
}

async function requestCancellation(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModReason>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9012, 9013, 9014]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (![7310, 7320, 7330, 7340, 7350].includes(mod.status_code)) throw guardFailed('ch7_mod_commitment_exists_or_uncertain', 'asset_modification', modId, 9003);
  const cycle = await openCycle(ctx, storeId, modId, 9785, [9003], mod.version);
  const auditId = await transition(ctx, { from: mod.status_code, to: 7380, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`
    UPDATE tvastar.asset_modification SET status_code = 7380, cancellation_cycle_id = $2::bigint, withdrawal_reason = $3,
           version = version + 1 WHERE id = $1::bigint`, [modId, cycle, body.reason]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, holder(9003)) };
}

async function approveCancellation(ctx: Ctx, storeId: string, modId: string, body: z.infer<typeof ModCancelDecision>): Promise<WriteExecutionResult<unknown>> {
  assertWrite(ctx.identity, [9003]);
  await loadLiveStore(ctx.tx, storeId, 'mod');
  const mod = await loadMod(ctx.tx, storeId, modId, true);
  await checkVersion(ctx.tx, body.expected_version, mod as never);
  if (mod.status_code !== 7380) throw guardFailed('ch7_mod_cancel_approved_by_ph', 'asset_modification', modId, 9003);
  await decideTurn(ctx, storeId, mod.cancellation_cycle_id, 9003, 1102, null);
  await ctx.tx.query(`UPDATE tvastar.approval_cycle SET closed_at = $2 WHERE id = $1::bigint`, [mod.cancellation_cycle_id, ctx.now]);
  const auditId = await transition(ctx, { from: 7380, to: 7390, table: 'asset_modification', id: modId, storeId, eventType: 9970, version: mod.version });
  await ctx.tx.query(`UPDATE tvastar.asset_modification SET status_code = 7390, version = version + 1 WHERE id = $1::bigint`, [modId]);
  return { data: await modDetail(ctx.tx, storeId, modId), receipt: receipt(auditId, mod.version + 1, ctx.now, null) };
}

async function promoteActionToCpoIssue(ctx: Ctx, storeId: string, actionId: string, body: z.infer<typeof ActionPromoteCpo>): Promise<WriteExecutionResult<unknown>> {
  if (ctx.identity.roleCodes.includes(9025)) throw new AppError('FORBIDDEN_ROLE', 'Opening team cannot act on Chapter 7 (DM-W437).');
  if (!ctx.identity.allowedActions.includes('cpo.issue.create')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot raise a CPO facility issue.');
  }
  await loadStore(ctx.tx, storeId, false);
  const act = await one<{
    id: string; asset_id: string | null; title: string; description: string;
    issue_photo_file_id: string | null; cpo_issue_id: string | null; status_code: number; version: number;
  }>(ctx.tx, `
    SELECT id::text AS id, asset_id::text AS asset_id, title, description, issue_photo_file_id::text AS issue_photo_file_id,
           cpo_issue_id::text AS cpo_issue_id, status_code, version
      FROM tvastar.fm_action_item WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [actionId, storeId], 'Action item');
  if (act.cpo_issue_id !== null) {
    const auditId = await note(ctx, storeId, 9942, 'fm_action_item', actionId, 'cpo_promotion_replayed');
    return { data: { action_id: actionId, issue_id: act.cpo_issue_id, already_promoted: true }, receipt: receipt(auditId, act.version, ctx.now, null) };
  }
  if (![7101, 7103, 7104].includes(act.status_code)) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only an open Chapter 7 action item (7101/7103/7104) can be promoted to a CPO issue.');
  }
  const { scored, spine, policyMasterVersionId } = await scoreCpoIssue(ctx.tx, {
    storeId, tradeCode: body.trade_code, componentId: body.component_id, faultId: body.fault_id,
    affectedCode: body.affected_code, extentCode: body.extent_code, safetyRisk: body.safety_risk,
    zone3dCode: body.zone_3d_code, assetId: act.asset_id, now: ctx.now,
  });
  const ticket = await insertCpoTicket(ctx.tx, {
    idempotencyKey: body.idempotency_key, storeId, reporterUserId: ctx.identity.userId,
    reporterEmailCi: ctx.identity.emailCi, subject: act.title,
  });
  const issue = await insertCpoIssue(ctx.tx, {
    ticketId: ticket.id, ordinal: 0, storeId, intakeSourceCode: CPO_INTAKE_SOURCE.CH7_FM_ACTION_PROMOTED,
    sourceFmActionId: actionId, walkthroughPhotoPairId: spine.walkthroughPhotoPairId, zone3dCode: body.zone_3d_code,
    pinXBp: null, pinYBp: null, storeBoqLineId: spine.storeBoqLineId, retentionRecordId: spine.activeRetentionRecordId,
    tradeCode: body.trade_code, componentId: body.component_id, faultId: body.fault_id, assetId: act.asset_id,
    affectedCode: body.affected_code, extentCode: body.extent_code, safetyRisk: body.safety_risk,
    noteText: act.description.slice(0, 2000), photoFileIds: act.issue_photo_file_id ? [act.issue_photo_file_id] : [],
    scored, policyMasterVersionId,
  });
  await ctx.tx.query(`UPDATE tvastar.fm_action_item SET cpo_issue_id = $1::bigint, version = version + 1 WHERE id = $2::bigint`, [issue.id, actionId]);
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api, eventTypeCode: 9942,
    subjectTable: 'cpo_issue', subjectId: issue.id, toCode: 7410, effectiveAt: ctx.now,
    delta: { meta: { source_fm_action_id: actionId, intake_source_code: CPO_INTAKE_SOURCE.CH7_FM_ACTION_PROMOTED, severity_code: scored.severityCode } },
  });
  return {
    httpStatus: 201,
    data: { action_id: actionId, ticket_id: ticket.id, issue_id: issue.id, sla_due_at: scored.slaDueAtUtc },
    receipt: receipt(auditId, issue.version, ctx.now, null),
  };
}

// ---------------------------------------------------------------------------
// Registrar
// ---------------------------------------------------------------------------

const CH7_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch7');

export function registerCh7Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH7_ROUTES_REGISTERED]) return;
  bag[CH7_ROUTES_REGISTERED] = true;
  const preHandler = deps.authenticate ? [deps.authenticate] : [];
  const write = (
    method: 'POST' | 'PATCH',
    url: string,
    run: (ctx: Ctx, req: FastifyRequest) => Promise<WriteExecutionResult<unknown>>,
  ): void => {
    app.route({
      method, url, preHandler,
      handler: async (req, reply) => runIdempotentWrite(req, reply, deps, {
        httpMethod: method, routePath: url, parsedBody: req.body ?? {},
      }, async (tx, identity, now) => run({ tx, identity, now }, req)),
    });
  };
  const read = (url: string, run: (tx: PoolClient, identity: NormalizedIdentity, req: FastifyRequest) => Promise<unknown>): void => {
    app.get(url, { preHandler }, async (req, reply) => {
      const identity = await resolveRequestIdentity(req, deps);
      assertRead(identity);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => run(tx, identity, req));
      return replySuccess(req, reply, data);
    });
  };
  const listOf = async (tx: PoolClient, cols: string, from: string, storeCol: string, req: FastifyRequest, extra: string, order: string): Promise<Json[]> => {
    const q = parse(ListQ, req.query ?? {});
    const out = await rows<Json>(tx, `
      SELECT ${cols} ${from}
       WHERE tvastar.app_can_see_store(${storeCol})
         AND ($1::int IS NULL OR ${extra} = $1::int)
         AND ($2::bigint IS NULL OR s.city_id = $2::bigint) AND ($3::bigint IS NULL OR s.cluster_id = $3::bigint)
         AND ($4::bigint IS NULL OR EXISTS (SELECT 1 FROM tvastar.city c WHERE c.id = s.city_id AND c.zone_id = $4::bigint))
       ORDER BY ${order} LIMIT ${q.limit}`, [q.status_code ?? null, q.city_id ?? null, q.cluster_id ?? null, q.zone_id ?? null]);
    return out.map(clean);
  };

  // --- 7.A / 7.I visits ---
  read('/api/v1/visits', async (tx, _id, req) => ({
    visits: await listOf(tx, VISIT_COLS, VISIT_FROM, 'v.store_id', req, 'v.status_code', 'v.due_on, v.id'),
  }));
  read('/api/v1/stores/:storeId/visits', async (tx, _id, req) => {
    const { storeId } = parse(StoreP, req.params);
    await loadStore(tx, storeId, false);
    return { visits: (await rows<Json>(tx, `SELECT ${VISIT_COLS} ${VISIT_FROM} WHERE v.store_id = $1::bigint ORDER BY v.due_on DESC, v.id`, [storeId])).map(clean) };
  });
  read('/api/v1/stores/:storeId/visits/:visitId', async (tx, _id, req) => {
    const { storeId, visitId } = parse(VisitP, req.params);
    await loadStore(tx, storeId, false);
    return visitDetail(tx, storeId, visitId);
  });
  write('POST', '/api/v1/stores/:storeId/visits/:visitId/submit', async (ctx, req) => {
    const { storeId, visitId } = parse(VisitP, req.params);
    return submitVisit(ctx, storeId, visitId, parse(VisitSubmit, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/visits/:visitId/delegate', async (ctx, req) => {
    const { storeId, visitId } = parse(VisitP, req.params);
    return delegateVisit(ctx, storeId, visitId, parse(VisitDelegate, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/visits/:visitId/decline', async (ctx, req) => {
    const { storeId, visitId } = parse(VisitP, req.params);
    return declineVisit(ctx, storeId, visitId, parse(VisitDecline, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/visits/:visitId/reschedule', async (ctx, req) => {
    const { storeId, visitId } = parse(VisitP, req.params);
    return rescheduleVisit(ctx, storeId, visitId, parse(VisitReschedule, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/visits/:visitId/conflicts/:conflictId/resolve', async (ctx, req) => {
    const { storeId, visitId, conflictId } = parse(ConflictP, req.params);
    return resolveConflict(ctx, storeId, visitId, conflictId, parse(ConflictResolve, req.body ?? {}));
  });

  // --- 7.B action items ---
  read('/api/v1/fm/actions', async (tx, _id, req) => ({
    actions: await listOf(tx, ACTION_COLS, ACTION_FROM, 'a.store_id', req, 'a.status_code', 'a.due_on, a.id'),
  }));
  read('/api/v1/stores/:storeId/actions', async (tx, _id, req) => {
    const { storeId } = parse(StoreP, req.params);
    await loadStore(tx, storeId, false);
    return { actions: (await rows<Json>(tx, `SELECT ${ACTION_COLS} ${ACTION_FROM} WHERE a.store_id = $1::bigint ORDER BY a.due_on, a.id`, [storeId])).map(clean) };
  });
  read('/api/v1/stores/:storeId/actions/:actionId', async (tx, _id, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    await loadStore(tx, storeId, false);
    return loadAction(tx, storeId, actionId, false);
  });
  read('/api/v1/fm/action-defaults', async (tx) => ({
    defaults: await rows<Json>(tx, `
      SELECT id::text AS id, city_id::text AS city_id, default_executor_role_code, default_vendor_company_id::text AS default_vendor_company_id, version
        FROM tvastar.fm_action_executor_default WHERE active ORDER BY city_id NULLS FIRST`),
  }));
  write('POST', '/api/v1/fm/action-defaults', async (ctx, req) => {
    assertWrite(ctx.identity, [9013]);
    const body = parse(ActionDefault, req.body ?? {});
    await ctx.tx.query(`UPDATE tvastar.fm_action_executor_default SET active = false, version = version + 1
                         WHERE active AND COALESCE(city_id, 0) = COALESCE($1::bigint, 0)`, [body.city_id]);
    const row = await one<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.fm_action_executor_default (city_id, default_executor_role_code, default_vendor_company_id, active, set_by, set_at)
      VALUES ($1::bigint, $2::smallint, $3::bigint, true, $4::bigint, $5) RETURNING id::text AS id`,
      [body.city_id, body.default_executor_role_code, body.default_vendor_company_id ?? null, ctx.identity.userId, ctx.now], 'Default');
    const auditId = await note(ctx, null, 9966, 'fm_action_executor_default', row.id, 'default_updated', { executor_role_code: body.default_executor_role_code });
    return { httpStatus: 201, data: { id: row.id }, receipt: receipt(auditId, 1, ctx.now, null) };
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/executor', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionExecutor, req.body ?? {});
    assertWrite(ctx.identity, [9013, 9012]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    const action = await loadAction(ctx.tx, storeId, actionId, true);
    if (action.status_code === 7102) throw guardFailed('ch7_action_proof_and_executor_ok', 'fm_action_item', actionId, 9013, 'Closed action items must be reopened first.');
    await checkVersion(ctx.tx, body.expected_version, action as never);
    if (body.promised_visit_at !== undefined && new Date(body.promised_visit_at).getTime() <= ctx.now.getTime()) {
      throw new AppError('VALIDATION_FAILED', 'Promised visit time must be in the future.', { details: { field_errors: [{ field: 'promised_visit_at', reason: 'past' }] } });
    }
    await ctx.tx.query(`
      UPDATE tvastar.fm_action_item SET assigned_to_user_id = $2::bigint, assigned_vendor_company_id = $3::bigint,
             promised_visit_at = $4, version = version + 1 WHERE id = $1::bigint`,
      [actionId, body.assigned_to_user_id, body.assigned_vendor_company_id ?? null, body.promised_visit_at ?? null]);
    const auditId = await note(ctx, storeId, 9966, 'fm_action_item', actionId, 'executor_named', { assigned_user_id: Number(body.assigned_to_user_id) });
    return { data: await loadAction(ctx.tx, storeId, actionId, false), receipt: receipt(auditId, action.version + 1, ctx.now, holder(9021)) };
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/proof', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionProof, req.body ?? {});
    assertWrite(ctx.identity, [9012, 9014, 9021]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    const action = await loadAction(ctx.tx, storeId, actionId, false);
    if (ctx.identity.roleCodes.includes(9021) && !hasAnyRole(ctx.identity, [9012, 9014])
      && action.assigned_to_user_id !== String(ctx.identity.userId)) {
      throw new AppError('FORBIDDEN_SCOPE', 'Only the named executor can record repair proof.');
    }
    if (ctx.identity.roleCodes.includes(9014) && !hasAnyRole(ctx.identity, [9012])) assertSmCovers(ctx, await smCoverage(ctx.tx, storeId));
    await cameraFile(ctx.tx, body.photo_file_id);
    await linkFile(ctx, storeId, body.photo_file_id, 9363, null, 'fm_action_item', actionId);
    const covered = await smCoverage(ctx.tx, storeId);
    return actionStep(ctx, storeId, actionId, {
      expected: body.expected_version, from: [7101, 7104], to: 7103, guardKey: 'ch7_action_proof_and_executor_ok', reason: 'proof_recorded',
      next: covered.size > 0 ? 9014 : 9013, set: 'closure_photo_file_id = $2::uuid', params: [body.photo_file_id],
    });
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/confirm', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionVersion, req.body ?? {});
    assertWrite(ctx.identity, [9014]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    if (!(await smCoverage(ctx.tx, storeId)).has(String(ctx.identity.userId))) {
      throw new AppError('FORBIDDEN_SCOPE', 'You are not the Store Manager covering this store.');
    }
    return actionStep(ctx, storeId, actionId, {
      expected: body.expected_version, from: [7103], to: 7105, guardKey: 'ch7_action_sm_assigned_to_store', reason: 'sm_confirmed', next: 9013,
      set: 'sm_confirmed_by = $2::bigint, sm_confirmed_at = $3', params: [ctx.identity.userId, ctx.now],
    });
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/refuse', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionReason, req.body ?? {});
    assertWrite(ctx.identity, [9013, 9014]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    if (!ctx.identity.roleCodes.includes(9013)) assertSmCovers(ctx, await smCoverage(ctx.tx, storeId));
    return actionStep(ctx, storeId, actionId, {
      expected: body.expected_version, from: [7103], to: 7101, guardKey: 'ch7_action_refuse_has_reason', reason: 'fix_refused', next: 9021,
      set: 'return_reason = $2', params: [body.reason],
    });
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/accept', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    return acceptAction(ctx, storeId, actionId, parse(ActionVersion, req.body ?? {}).expected_version);
  });
  write('POST', '/api/v1/fm/actions/accept', async (ctx, req) => {
    const body = parse(ActionBatch, req.body ?? {});
    assertWrite(ctx.identity, [9013]);
    const accepted: Json[] = [];
    let last: WriteReceipt | null = null;
    for (const item of body.items) {
      const found = await one<{ store_id: string }>(ctx.tx, `
        SELECT store_id::text AS store_id FROM tvastar.fm_action_item
         WHERE id = $1::bigint AND tvastar.app_can_see_store(store_id)`, [item.action_id], 'Action item');
      const res = await acceptAction(ctx, found.store_id, item.action_id, item.expected_version);
      accepted.push(res.data as Json);
      last = res.receipt;
    }
    if (last === null) throw new AppError('VALIDATION_FAILED', 'No action items to accept.');
    return { data: { accepted_count: accepted.length, actions: accepted }, receipt: last };
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/return', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionReason, req.body ?? {});
    assertWrite(ctx.identity, [9013]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    const before = await loadAction(ctx.tx, storeId, actionId, false);
    const after = before.return_count + 1;
    const escalate = after >= 2;
    const res = await actionStep(ctx, storeId, actionId, {
      expected: body.expected_version, from: [7105], to: 7101, guardKey: 'ch7_action_return_has_reason', reason: 'fix_returned', next: 9021,
      set: `return_reason = $2, return_count = return_count + 1, sm_confirmed_by = NULL, sm_confirmed_at = NULL,
            sm_escalated_at = CASE WHEN ${escalate ? 'true' : 'false'} THEN $3 ELSE sm_escalated_at END`,
      params: [body.reason, ctx.now], after: { return_count: after },
    });
    if (escalate) await note(ctx, storeId, 9921, 'fm_action_item', actionId, 'two_returns', { return_count: after });
    return res;
  });
  write('POST', '/api/v1/stores/:storeId/actions/:actionId/reopen', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    const body = parse(ActionReason, req.body ?? {});
    assertWrite(ctx.identity, [9013, 9014]);
    await loadLiveStore(ctx.tx, storeId, 'action');
    if (!ctx.identity.roleCodes.includes(9013)) assertSmCovers(ctx, await smCoverage(ctx.tx, storeId));
    return actionStep(ctx, storeId, actionId, {
      expected: body.expected_version, from: [7102], to: 7104, guardKey: 'ch7_action_reopen_has_reason', reason: 'action_reopened', next: 9021,
      set: 'reopen_reason = $2, reopen_count = reopen_count + 1, closed_by = NULL, closed_at = NULL', params: [body.reason],
    });
  });

  write('POST', '/api/v1/stores/:storeId/actions/:actionId/promote-cpo-issue', async (ctx, req) => {
    const { storeId, actionId } = parse(ActionP, req.params);
    return promoteActionToCpoIssue(ctx, storeId, actionId, parse(ActionPromoteCpo, req.body ?? {}));
  });

  // --- 7.C–7.E upkeep events ---
  read('/api/v1/stores/:storeId/upkeep-events', async (tx, _id, req) => {
    const { storeId } = parse(StoreP, req.params);
    await loadStore(tx, storeId, false);
    return { events: (await rows<Json>(tx, `SELECT ${EVENT_COLS} ${EVENT_FROM} WHERE e.store_id = $1::bigint ORDER BY e.due_on, e.id`, [storeId])).map(clean) };
  });
  read('/api/v1/stores/:storeId/upkeep-events/:eventId', async (tx, _id, req) => {
    const { storeId, eventId } = parse(EventP, req.params);
    await loadStore(tx, storeId, false);
    return { ...(await loadEvent(tx, storeId, eventId, false)), photos: await eventPhotos(tx, storeId, eventId) };
  });
  write('POST', '/api/v1/stores/:storeId/upkeep-events/:eventId/photos', async (ctx, req) => {
    const { storeId, eventId } = parse(EventP, req.params);
    const body = parse(EventPhoto, req.body ?? {});
    assertWrite(ctx.identity, [9012, 9019, 9021]);
    await loadLiveStore(ctx.tx, storeId, 'time_grid');
    const event = await loadEvent(ctx.tx, storeId, eventId, true);
    if (event.status_code !== 7201) throw guardFailed('ch7_event_or_service_complete', 'upkeep_event', eventId, 9012);
    if (EVENT_SLOTS[event.event_kind_code]?.[body.photo_slot_code] === undefined) {
      throw new AppError('VALIDATION_FAILED', 'Photo slot does not belong to this event kind.', { details: { field_errors: [{ field: 'photo_slot_code', reason: 'wrong_slot' }] } });
    }
    await cameraFile(ctx.tx, body.file_id);
    await linkFile(ctx, storeId, body.file_id, 9364, body.photo_slot_code, 'upkeep_event', eventId);
    const auditId = await note(ctx, storeId, 9967, 'upkeep_event', eventId, 'photo_linked', { photo_slot_code: body.photo_slot_code });
    return { httpStatus: 201, data: { photos: await eventPhotos(ctx.tx, storeId, eventId) }, receipt: receipt(auditId, event.version, ctx.now, holder(9012)) };
  });
  write('POST', '/api/v1/stores/:storeId/upkeep-events/:eventId/book', async (ctx, req) => {
    const { storeId, eventId } = parse(EventP, req.params);
    const body = parse(EventBook, req.body ?? {});
    assertWrite(ctx.identity, [9013]);
    await loadLiveStore(ctx.tx, storeId, 'time_grid');
    const event = await loadEvent(ctx.tx, storeId, eventId, true);
    await checkVersion(ctx.tx, body.expected_version, event as never);
    if (event.event_kind_code !== 9635 || event.status_code !== 7201) throw guardFailed('ch7_event_or_service_complete', 'upkeep_event', eventId, 9013, 'Only an open 90-day optional pest event can be booked.');
    await ctx.tx.query(`
      UPDATE tvastar.upkeep_event SET opt_in_booked = $2, booked_by = CASE WHEN $2 THEN $3::bigint ELSE NULL END,
             booked_at = CASE WHEN $2 THEN $4::timestamptz ELSE NULL END, version = version + 1 WHERE id = $1::bigint`,
      [eventId, body.opt_in_booked, ctx.identity.userId, ctx.now]);
    const auditId = await note(ctx, storeId, 9967, 'upkeep_event', eventId, body.opt_in_booked ? 'pest_booked' : 'pest_unbooked');
    return { data: await loadEvent(ctx.tx, storeId, eventId, false), receipt: receipt(auditId, event.version + 1, ctx.now, holder(9012)) };
  });
  write('POST', '/api/v1/stores/:storeId/upkeep-events/:eventId/transitions', async (ctx, req) => {
    const { storeId, eventId } = parse(EventP, req.params);
    return completeEvent(ctx, storeId, eventId, parse(EventTransition, req.body ?? {}));
  });

  // --- 7.F rolling service reminders ---
  read('/api/v1/stores/:storeId/service-reminders', async (tx, _id, req) => {
    const { storeId } = parse(StoreP, req.params);
    await loadStore(tx, storeId, false);
    return {
      reminders: (await rows<Json>(tx, `
        SELECT id::text AS id, store_id::text AS store_id, asset_id::text AS asset_id, service_kind_code, status_code, interval_days,
               last_serviced_on::text AS last_serviced_on, next_due_on::text AS next_due_on, active, version
          FROM tvastar.upkeep_reminder WHERE store_id = $1::bigint ORDER BY next_due_on, id`, [storeId])).map(clean),
    };
  });
  write('POST', '/api/v1/stores/:storeId/service-reminders/:reminderId/mark-done', async (ctx, req) => {
    const { storeId, reminderId } = parse(ReminderP, req.params);
    const body = parse(ServiceDone, req.body ?? {});
    assertWrite(ctx.identity, [9012, 9013]);
    await loadLiveStore(ctx.tx, storeId, 'time_grid');
    const rem = await one<{ id: string; service_kind_code: number; status_code: number; next_due_on: string; version: number; active: boolean }>(ctx.tx, `
      SELECT id::text AS id, service_kind_code, status_code, next_due_on::text AS next_due_on, version, active
        FROM tvastar.upkeep_reminder WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [reminderId, storeId], 'Reminder');
    await checkVersion(ctx.tx, body.expected_version, rem);
    const serverIst = todayIst(ctx.now);
    if (!rem.active || rem.status_code !== 7201) throw guardFailed('ch7_event_or_service_complete', 'upkeep_reminder', reminderId, 9012, 'This reminder is no longer active.');
    if (diffCalendarDays(serverIst, body.service_date) > 0) {
      throw new AppError('VALIDATION_FAILED', 'Service date cannot be in the future.', { details: { field_errors: [{ field: 'service_date', reason: 'future' }] } });
    }
    if ((body.control_evidence_kind_code === undefined) !== (body.control_evidence_reason === undefined)) {
      throw new AppError('VALIDATION_FAILED', 'Evidence kind and reason go together.', { details: { field_errors: [{ field: 'control_evidence_reason', reason: 'pair_required' }] } });
    }
    const next = nextServiceDue(rem.service_kind_code, serverIst);
    const lateDays = Math.max(0, diffCalendarDays(rem.next_due_on, body.service_date));
    const done = await one<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.upkeep_reminder_completion (upkeep_reminder_id, store_id, service_kind_code, original_due_on, service_date,
                                                     days_late, next_due_on, evidence_file_id, note, completed_by, server_received_at)
      VALUES ($1::bigint, $2::bigint, $3::smallint, $4::date, $5::date, $6::int, $7::date, $8::uuid, $9, $10::bigint, $11)
      RETURNING id::text AS id`, [reminderId, storeId, rem.service_kind_code, rem.next_due_on, body.service_date, lateDays, next,
      body.evidence_file_id ?? null, body.note ?? null, ctx.identity.userId, ctx.now], 'Completion');
    // 7.F is a non-transition command: status stays 7201, audit 9968 with from/to NULL (DM-W19, E5).
    await ctx.tx.query(`
      UPDATE tvastar.upkeep_reminder SET last_serviced_on = $2::date, next_due_on = $3::date, last_proof_file_id = $4::uuid,
             control_evidence_kind_code = COALESCE($5::smallint, control_evidence_kind_code),
             control_evidence_reason = COALESCE($6, control_evidence_reason),
             updated_by = $7::bigint, updated_at = $8, version = version + 1 WHERE id = $1::bigint`,
      [reminderId, body.service_date, next, body.evidence_file_id ?? null, body.control_evidence_kind_code ?? null,
        body.control_evidence_reason ?? null, ctx.identity.userId, ctx.now]);
    const auditId = await note(ctx, storeId, 9968, 'upkeep_reminder', reminderId, 'service_done',
      { late_days: lateDays, service_kind_code: rem.service_kind_code }, { from: null, to: null });
    return {
      data: {
        completion_id: done.id, reminder_id: reminderId, status_code: 7201, service_kind_code: rem.service_kind_code,
        last_serviced_on: body.service_date, next_due_on: next, days_late: lateDays, version: rem.version + 1,
      },
      receipt: receipt(auditId, rem.version + 1, ctx.now, holder(9012)),
    };
  });

  // --- 7.H asset modifications ---
  read('/api/v1/stores/:storeId/modifications', async (tx, _id, req) => {
    const { storeId } = parse(StoreP, req.params);
    await loadStore(tx, storeId, false);
    const ids = await rows<{ id: string }>(tx, `SELECT id::text AS id FROM tvastar.asset_modification WHERE store_id = $1::bigint ORDER BY id`, [storeId]);
    const modifications: Json[] = [];
    for (const row of ids) modifications.push(await modDetail(tx, storeId, row.id));
    return { modifications };
  });
  for (const suffix of ['', '/review']) {
    read(`/api/v1/stores/:storeId/modifications/:modId${suffix}`, async (tx, _id, req) => {
      const { storeId, modId } = parse(ModP, req.params);
      await loadStore(tx, storeId, false);
      return modDetail(tx, storeId, modId);
    });
  }
  write('POST', '/api/v1/stores/:storeId/modifications', async (ctx, req) => {
    const { storeId } = parse(StoreP, req.params);
    return requestMod(ctx, storeId, parse(ModRequest, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/estimate', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return submitEstimate(ctx, storeId, modId, parse(ModEstimate, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/scope-decision', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return decideScope(ctx, storeId, modId, parse(ModDecision, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/cost-decision', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return decideCost(ctx, storeId, modId, parse(ModDecision, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/answers', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return answerPoints(ctx, storeId, modId, parse(ModAnswer, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/execution', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return executeMod(ctx, storeId, modId, parse(ModExecution, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/return-execution', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return returnExecution(ctx, storeId, modId, parse(ModReason, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/withdraw', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return withdrawMod(ctx, storeId, modId, parse(ModWithdraw, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/request-cancellation', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return requestCancellation(ctx, storeId, modId, parse(ModReason, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/modifications/:modId/cancellation-decision', async (ctx, req) => {
    const { storeId, modId } = parse(ModP, req.params);
    return approveCancellation(ctx, storeId, modId, parse(ModCancelDecision, req.body ?? {}));
  });
}
