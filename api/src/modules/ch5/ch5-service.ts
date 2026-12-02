// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 5 service (slice 009-tvastra-ch5): takeovers 5.1/5.2, snags 5.A, walkthrough 5.3,
 * design check 5.4 (R3), virtual sign-off 5.5, go-live 5.6 / recovery 5.C, compliance 5.7.
 * Role/permission decisions read `identity.allowedActions` (DB role_policy) and the
 * `state_transition` table via `executeStateTransition` — zero hardcoded role maps (DM-W459).
 * Deterministic only: no AI client imports (A1).
 */
import {
  AppError,
  addCalendarDays,
  diffCalendarDays,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  type NextHolder,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  lookupStateTransition,
  recordAuditEvent,
  type Queryable,
} from '@tvastar/db';
import { generateUuidV7 } from '../../http/error-handler.js';
import {
  buildVersionConflictError,
  fetchAllowedNextCodes,
  fetchStateAlias,
  hasRole,
  mapTransitionErrorToAppError,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';

export type TakeoverChecklistKey = 'takeover_admin' | 'takeover_retail';

export interface Ch5Ctx {
  readonly tx: Queryable;
  readonly identity: NormalizedIdentity;
  readonly now: Date;
}

type Scalar = string | number | boolean | null;
type Row = Record<string, unknown>;
type Dict = Record<string, unknown>;

const CAMERA = 9301;
const OPEN_TASK = 8310;
const OVERDUE_TASK = 8320;
const DONE_TASK = 8330;
const EVT_TAKEOVER = 9955;
const EVT_SNAG = 9956;
const EVT_WALK = 9957;
const EVT_GOLIVE = 9958;
const EVT_LICENCE = 9960;
const EVT_HANDOVER = 9976;
const EVT_TURN = 9916;
const EVT_FILE = 9915;
const MAX_VIDEO_BYTES = 31_457_280;
const INACTIVE_STORE_CODES: readonly number[] = [1007, 1008, 1009];
const KIND_TAKEOVER_ADMIN: TakeoverChecklistKey = 'takeover_admin';
const SECTION_K = 'section_k';

// ---------------------------------------------------------------------------
// Generic helpers
// ---------------------------------------------------------------------------

function asInt(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function str(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

function nstr(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function isoInstant(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function isoDay(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date) return indiaDateFromInstant(value);
  return null;
}

async function rows(tx: Queryable, sql: string, params: readonly unknown[] = []): Promise<Row[]> {
  const res = await tx.query<Row>(sql, params as unknown[]);
  return res.rows;
}

async function one(tx: Queryable, sql: string, params: readonly unknown[] = []): Promise<Row | null> {
  const list = await rows(tx, sql, params);
  return list[0] ?? null;
}

function todayIst(now: Date): string {
  return indiaDateFromInstant(now);
}

function istDayEnd(dateIst: string): Date {
  return indiaDateTimeToUtc(dateIst, 23, 59, 59);
}

function guardFailed(
  guardKey: string,
  subjectTable: string,
  subjectId: string | null,
  message: string,
  holderRoleCode: number | null = null,
): never {
  throw new AppError('GUARD_FAILED', message, {
    details: {
      blocked_by: {
        guard_key: guardKey,
        subject_table: subjectTable,
        subject_id: subjectId,
        holder_role_code: holderRoleCode,
        holder_role_alias: null,
        holder_name: null,
      },
    },
  });
}

function fieldError(field: string, reason: string, message: string): never {
  throw new AppError('VALIDATION_FAILED', message, { details: { field_errors: [{ field, reason }] } });
}

function fieldErrors(list: readonly { field: string; reason: string }[], message: string): never {
  throw new AppError('VALIDATION_FAILED', message, { details: { field_errors: [...list] } });
}

function cameraRequired(message: string): never {
  throw new AppError('CAMERA_PROOF_REQUIRED', message);
}

function notFound(what: string): never {
  throw new AppError('NOT_FOUND', `${what} not found in your scope.`);
}

function assertAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return identity.allowedActions.includes(action);
}

function versionConflict(version: number, statusCode: number | null): never {
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: null,
  });
}

function receipt(auditId: string, version: number, now: Date, next: NextHolder | null): WriteReceipt {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: next };
}

async function holder(tx: Queryable, roleCode: number, userId: string | null, dueAt: string | null): Promise<NextHolder> {
  return {
    role_code: roleCode,
    role_alias: await fetchStateAlias(tx, roleCode),
    user_id: userId,
    display_name: null,
    due_at_utc: dueAt,
  };
}

async function codePair(tx: Queryable, code: number): Promise<{ code: number; alias: string }> {
  return { code, alias: await fetchStateAlias(tx, code) };
}

async function stamp(
  ctx: Ch5Ctx,
  input: {
    readonly storeId: string;
    readonly eventTypeCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly after: Record<string, Scalar>;
    readonly fromCode?: number | null;
    readonly toCode?: number | null;
    readonly reasonCode?: string;
  },
): Promise<string> {
  return recordAuditEvent(ctx.tx, {
    storeId: input.storeId,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: input.eventTypeCode,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    fromCode: input.fromCode ?? null,
    toCode: input.toCode ?? null,
    delta: { after: input.after, reason_code: input.reasonCode ?? 'step_saved' },
    effectiveAt: ctx.now,
  });
}

interface MoveInput {
  readonly fromCode: number;
  readonly toCode: number;
  readonly subjectTable: string;
  readonly subjectId: string;
  readonly storeId: string;
  readonly eventTypeCode: number;
  readonly after?: Record<string, Scalar>;
  readonly guardContext?: Dict;
  readonly roleCodes?: readonly number[];
  readonly actorUserId?: string | null;
}

/** Legal-move check + role check + deterministic guard + audit row through `state_transition` (E12). */
async function move(ctx: Ch5Ctx, input: MoveInput): Promise<string> {
  const defined = await lookupStateTransition(ctx.tx, input.fromCode, input.toCode);
  const flags: Record<string, boolean> = {};
  if (defined?.guardKey) flags[defined.guardKey] = true;
  try {
    const result = await executeStateTransition(ctx.tx, {
      fromCode: input.fromCode,
      toCode: input.toCode,
      roleCodes: input.roleCodes ?? ctx.identity.roleCodes,
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      storeId: input.storeId,
      actorUserId: input.actorUserId === undefined ? ctx.identity.userId : input.actorUserId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: input.eventTypeCode,
      effectiveAt: ctx.now,
      guardContext: { ...(input.guardContext ?? {}), flags } as never,
      delta: { after: { status_code: input.toCode, ...(input.after ?? {}) }, reason_code: 'step_saved' },
    });
    return result.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      currentVersion: 1,
      currentStatusCode: input.fromCode,
      currentStatusAlias: String(input.fromCode),
      allowedToCodes: await fetchAllowedNextCodes(ctx.tx, input.fromCode, ctx.identity.roleCodes),
    });
  }
}

// ---------------------------------------------------------------------------
// Store, files, users, tasks
// ---------------------------------------------------------------------------

interface StoreRow {
  readonly id: string;
  readonly version: number;
  readonly status_code: number;
  readonly pm_user_id: string | null;
  readonly city_id: string;
  readonly name: string;
  readonly store_code: string | null;
  readonly retail_handover_date: string | null;
  readonly admin_wait_started_at: string | null;
  readonly admin_wait_ended_at: string | null;
  readonly go_live_date: string | null;
}

async function readStore(tx: Queryable, storeId: string, lock: boolean): Promise<StoreRow> {
  const r = await one(
    tx,
    `SELECT id::text AS id, version, status_code, pm_user_id::text AS pm_user_id, city_id::text AS city_id,
            name, store_code, retail_handover_date::text AS retail_handover_date,
            admin_takeover_wait_started_at AS admin_wait_started_at,
            admin_takeover_wait_ended_at AS admin_wait_ended_at, go_live_date::text AS go_live_date
       FROM tvastar.store WHERE id = $1::bigint${lock ? ' FOR UPDATE' : ''}`,
    [storeId],
  );
  if (!r) notFound('Store');
  return {
    id: str(r['id']),
    version: asInt(r['version']),
    status_code: asInt(r['status_code']),
    pm_user_id: nstr(r['pm_user_id']),
    city_id: str(r['city_id']),
    name: str(r['name']),
    store_code: nstr(r['store_code']),
    retail_handover_date: nstr(r['retail_handover_date']),
    admin_wait_started_at: isoInstant(r['admin_wait_started_at']),
    admin_wait_ended_at: isoInstant(r['admin_wait_ended_at']),
    go_live_date: nstr(r['go_live_date']),
  };
}

function assertStoreActive(store: StoreRow): void {
  if (INACTIVE_STORE_CODES.includes(store.status_code)) {
    guardFailed('ch5_store_active', 'store', store.id, 'This store is frozen, closed, or cancelled.');
  }
}

function assertStorePm(identity: NormalizedIdentity, store: StoreRow): void {
  if (store.pm_user_id === null || store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned project manager can do this.');
  }
}

async function bumpStore(tx: Queryable, storeId: string, sets: string, params: readonly unknown[] = []): Promise<void> {
  await tx.query(
    `UPDATE tvastar.store SET ${sets}${sets === '' ? '' : ', '}version = version + 1 WHERE id = $1::bigint`,
    [storeId, ...params] as unknown[],
  );
}

interface FileRow {
  readonly id: string;
  readonly mime: string;
  readonly size_bytes: number;
  readonly sha256: string;
  readonly capture_source_code: number;
  readonly captured_at: string | null;
  readonly received_at: string;
  readonly gps_lat_e6: number | null;
  readonly gps_lng_e6: number | null;
  readonly store_id: string | null;
  readonly artifact_kind_code: number;
}

async function readFile(tx: Queryable, fileId: string): Promise<FileRow | null> {
  const r = await one(
    tx,
    `SELECT id::text AS id, mime, size_bytes, sha256, capture_source_code, captured_at, received_at,
            gps_lat_e6, gps_lng_e6, store_id::text AS store_id, artifact_kind_code
       FROM tvastar.file_blob WHERE id = $1::uuid`,
    [fileId],
  );
  if (!r) return null;
  return {
    id: str(r['id']),
    mime: str(r['mime']),
    size_bytes: asInt(r['size_bytes']),
    sha256: str(r['sha256']),
    capture_source_code: asInt(r['capture_source_code']),
    captured_at: isoInstant(r['captured_at']),
    received_at: isoInstant(r['received_at']) ?? '',
    gps_lat_e6: r['gps_lat_e6'] === null ? null : asInt(r['gps_lat_e6']),
    gps_lng_e6: r['gps_lng_e6'] === null ? null : asInt(r['gps_lng_e6']),
    store_id: nstr(r['store_id']),
    artifact_kind_code: asInt(r['artifact_kind_code']),
  };
}

function fileSummary(f: FileRow): Dict {
  return {
    file_id: f.id,
    mime: f.mime,
    size_bytes: f.size_bytes,
    capture_source_code: f.capture_source_code,
    captured_at_utc: f.captured_at,
    received_at_utc: f.received_at,
    gps_lat_e6: f.gps_lat_e6,
    gps_lng_e6: f.gps_lng_e6,
    download_url: `/api/v1/files/${f.id}`,
  };
}

async function fileSummaryById(tx: Queryable, fileId: unknown): Promise<Dict | null> {
  if (fileId === null || fileId === undefined) return null;
  const f = await readFile(tx, str(fileId));
  return f ? fileSummary(f) : null;
}

async function requireStoreFile(tx: Queryable, fileId: string, storeId: string, field: string): Promise<FileRow> {
  const f = await readFile(tx, fileId);
  if (!f || f.store_id !== storeId) fieldError(field, 'file_not_on_store', 'File was not found on this store.');
  return f;
}

async function requireCameraFile(
  tx: Queryable,
  fileId: string,
  storeId: string,
  mimePrefix: string | null = null,
): Promise<FileRow> {
  const f = await readFile(tx, fileId);
  if (!f || f.store_id !== storeId) cameraRequired('A live camera photo captured on this store is required (DM-W309).');
  if (f.capture_source_code !== CAMERA) cameraRequired('Gallery uploads are not accepted; capture live with the camera (9301).');
  if (mimePrefix !== null && !f.mime.startsWith(mimePrefix)) cameraRequired('The attached camera file has the wrong media type.');
  return f;
}

async function linkFile(
  ctx: Ch5Ctx,
  input: { fileId: string; storeId: string; kind: number; table: string; subjectId: string },
): Promise<void> {
  const prior = await one(
    ctx.tx,
    `SELECT id, version_no, file_id::text AS file_id FROM tvastar.store_file_link
      WHERE store_id = $1::bigint AND subject_table = $2 AND subject_id = $3 AND artifact_kind_code = $4::smallint
      ORDER BY version_no DESC LIMIT 1`,
    [input.storeId, input.table, input.subjectId, input.kind],
  );
  if (prior && str(prior['file_id']) === input.fileId) return;
  await ctx.tx.query(
    `INSERT INTO tvastar.store_file_link (file_id, store_id, artifact_kind_code, subject_table, subject_id, version_no, replaces_link_id, linked_by)
     VALUES ($1::uuid, $2::bigint, $3::smallint, $4, $5, $6::integer, $7::bigint, $8::bigint)
     ON CONFLICT (file_id, subject_table, subject_id) DO NOTHING`,
    [
      input.fileId,
      input.storeId,
      input.kind,
      input.table,
      input.subjectId,
      prior ? asInt(prior['version_no']) + 1 : 1,
      prior ? str(prior['id']) : null,
      ctx.identity.userId,
    ],
  );
}

async function userForRole(tx: Queryable, roleCode: number): Promise<string | null> {
  const r = await one(
    tx,
    `SELECT g.user_id::text AS id
       FROM tvastar.user_role_grant g JOIN tvastar.app_user u ON u.id = g.user_id AND u.active
      WHERE g.role_code = $1::smallint AND g.revoked_at IS NULL
      ORDER BY g.id DESC LIMIT 1`,
    [roleCode],
  );
  return r ? str(r['id']) : null;
}

async function userHoldsRole(tx: Queryable, userId: string, roleCodes: readonly number[]): Promise<boolean> {
  const r = await one(
    tx,
    `SELECT 1 FROM tvastar.user_role_grant g JOIN tvastar.app_user u ON u.id = g.user_id AND u.active
      WHERE g.user_id = $1::bigint AND g.role_code = ANY($2::smallint[]) AND g.revoked_at IS NULL LIMIT 1`,
    [userId, [...roleCodes]],
  );
  return r !== null;
}

async function dayLimitMax(tx: Queryable, storeId: string, stepKey: string): Promise<number | null> {
  const r = await one(
    tx,
    `SELECT d.max_days FROM tvastar.day_limit_row d JOIN tvastar.store s ON s.day_limits_version_id = d.master_version_id
      WHERE s.id = $1::bigint AND d.step_key = $2`,
    [storeId, stepKey],
  );
  return r && r['max_days'] !== null ? asInt(r['max_days']) : null;
}

async function openTask(
  ctx: Ch5Ctx,
  input: {
    storeId: string;
    stepKey: string;
    screen: string;
    ownerUserId: string | null;
    dueAt: Date | null;
    subjectTable?: string;
    subjectId?: string;
    noLimit?: boolean;
  },
): Promise<string | null> {
  if (input.ownerUserId === null) return null;
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.task (store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id, title_summary,
                              owner_user_id, original_owner_user_id, status_code, no_limit, due_at)
     SELECT $1::bigint, $2, 1, $3, $4, $5, $2, $6::bigint, $6::bigint, $7::smallint, $8, $9::timestamptz
      WHERE NOT EXISTS (
        SELECT 1 FROM tvastar.task t
         WHERE t.store_id = $1::bigint AND t.step_key = $2 AND t.status_code IN (8310, 8320)
           AND coalesce(t.subject_id, '') = coalesce($4::text, '') AND t.owner_user_id = $6::bigint)
     RETURNING id::text AS id`,
    [
      input.storeId,
      input.stepKey,
      input.subjectTable ?? null,
      input.subjectId ?? null,
      input.screen,
      input.ownerUserId,
      OPEN_TASK,
      input.noLimit ?? false,
      input.dueAt === null ? null : input.dueAt.toISOString(),
    ],
  );
  return inserted ? str(inserted['id']) : null;
}

async function completeTasks(ctx: Ch5Ctx, storeId: string, stepKey: string, subjectId: string | null = null): Promise<void> {
  await ctx.tx.query(
    `UPDATE tvastar.task
        SET status_code = $3::smallint, completed_by = $4::bigint, completed_at = $5::timestamptz, version = version + 1
      WHERE store_id = $1::bigint AND step_key = $2 AND status_code IN (8310, 8320)
        AND ($6::text IS NULL OR subject_id = $6::text)`,
    [storeId, stepKey, DONE_TASK, ctx.identity.userId, ctx.now.toISOString(), subjectId],
  );
}

// ---------------------------------------------------------------------------
// Readiness, banner, closure (derived live: DM-W133, E5)
// ---------------------------------------------------------------------------

interface Readiness {
  readonly adminComplete: boolean;
  readonly retailComplete: boolean;
  readonly walkthroughComplete: boolean;
  readonly signoffStatusCode: number | null;
  readonly captureId: string | null;
  readonly captureStatus: number | null;
}

async function loadReadiness(tx: Queryable, storeId: string): Promise<Readiness> {
  const takeovers = await rows(
    tx,
    `SELECT t.checklist_key, bool_or(r.server_received_at IS NOT NULL) AS received
       FROM tvastar.checklist_run r JOIN tvastar.checklist_template t ON t.id = r.checklist_template_id
      WHERE r.store_id = $1::bigint AND t.checklist_key IN ('takeover_admin', 'takeover_retail')
      GROUP BY t.checklist_key`,
    [storeId],
  );
  const received = (key: string): boolean => takeovers.some((r) => r['checklist_key'] === key && r['received'] === true);
  const cap = await one(
    tx,
    `SELECT id::text AS id, status_code FROM tvastar.walkthrough_capture WHERE store_id = $1::bigint ORDER BY version_no DESC LIMIT 1`,
    [storeId],
  );
  const status = cap ? asInt(cap['status_code']) : null;
  return {
    adminComplete: received('takeover_admin'),
    retailComplete: received('takeover_retail'),
    walkthroughComplete: status === 5320 || status === 5340,
    signoffStatusCode: status,
    captureId: cap ? str(cap['id']) : null,
    captureStatus: status,
  };
}

function missingSteps(r: Readiness): string[] {
  const missing: string[] = [];
  if (!r.adminComplete) missing.push('5.1');
  if (!r.retailComplete) missing.push('5.2');
  if (!r.walkthroughComplete) missing.push('5.3');
  if (r.signoffStatusCode !== 5340) missing.push('5.5');
  return missing;
}

async function snagCounts(tx: Queryable, storeId: string): Promise<{ retailCritical: number; adminCritical: number; adminOpen: number; retailOpen: number }> {
  const r = await one(
    tx,
    `SELECT count(*) FILTER (WHERE source_kind_code = 9522 AND is_critical AND status_code <> 5003) AS retail_critical,
            count(*) FILTER (WHERE source_kind_code = 9521 AND is_critical AND status_code <> 5003) AS admin_critical,
            count(*) FILTER (WHERE source_kind_code = 9521 AND status_code <> 5003) AS admin_open,
            count(*) FILTER (WHERE source_kind_code = 9522 AND status_code <> 5003) AS retail_open
       FROM tvastar.snag WHERE store_id = $1::bigint`,
    [storeId],
  );
  return {
    retailCritical: asInt(r?.['retail_critical']),
    adminCritical: asInt(r?.['admin_critical']),
    adminOpen: asInt(r?.['admin_open']),
    retailOpen: asInt(r?.['retail_open']),
  };
}

async function refusedLicenceCount(tx: Queryable, storeId: string): Promise<number> {
  const r = await one(
    tx,
    `SELECT count(*) AS n FROM tvastar.licence_record WHERE store_id = $1::bigint AND status_code = 5203`,
    [storeId],
  );
  return asInt(r?.['n']);
}

interface GoLiveLatest {
  readonly id: string;
  readonly decision_no: number;
  readonly status_code: number;
  readonly go_live_date: string | null;
  readonly decided_at: string | null;
}

async function latestGoLive(tx: Queryable, storeId: string): Promise<GoLiveLatest | null> {
  const r = await one(
    tx,
    `SELECT id::text AS id, decision_no, status_code, go_live_date::text AS go_live_date, decided_at
       FROM tvastar.go_live_record WHERE store_id = $1::bigint ORDER BY decision_no DESC LIMIT 1`,
    [storeId],
  );
  if (!r) return null;
  return {
    id: str(r['id']),
    decision_no: asInt(r['decision_no']),
    status_code: asInt(r['status_code']),
    go_live_date: nstr(r['go_live_date']),
    decided_at: isoInstant(r['decided_at']),
  };
}

interface SectionKState {
  readonly runId: string | null;
  readonly complete: boolean;
  readonly invalidCount: number;
  readonly missingItemIds: readonly string[];
}

async function sectionKState(tx: Queryable, storeId: string): Promise<SectionKState> {
  const run = await one(
    tx,
    `SELECT r.id::text AS id, r.checklist_template_id::text AS template_id
       FROM tvastar.checklist_run r JOIN tvastar.checklist_template t ON t.id = r.checklist_template_id
      WHERE r.store_id = $1::bigint AND t.checklist_key = $2 ORDER BY r.version_no DESC LIMIT 1`,
    [storeId, SECTION_K],
  );
  if (!run) return { runId: null, complete: false, invalidCount: 0, missingItemIds: [] };
  const items = await rows(
    tx,
    `SELECT i.id::text AS id, i.requires_photo, i.na_allowed,
            coalesce((i.extra_fields_json->>'is_conditional')::boolean, false) AS is_conditional,
            a.result_code, a.photo_file_id, s.attested_at, s.review_status_code
       FROM tvastar.checklist_template_item i
       LEFT JOIN tvastar.checklist_item_answer a ON a.template_item_id = i.id AND a.checklist_run_id = $1::bigint
       LEFT JOIN tvastar.compliance_item_state s ON s.template_item_id = i.id AND s.checklist_run_id = $1::bigint
      WHERE i.checklist_template_id = $2::bigint ORDER BY i.sort_order`,
    [run['id'], run['template_id']],
  );
  const missing: string[] = [];
  let invalid = 0;
  for (const it of items) {
    const code = it['result_code'] === null ? null : asInt(it['result_code']);
    if (asInt(it['review_status_code']) === 9510) invalid += 1;
    let ok = false;
    if (code === 4101) ok = it['requires_photo'] !== true || it['photo_file_id'] !== null;
    else if (code === 4103) ok = it['is_conditional'] !== true || it['attested_at'] !== null;
    if (!ok) missing.push(str(it['id']));
  }
  return { runId: str(run['id']), complete: items.length > 0 && missing.length === 0 && invalid === 0, invalidCount: invalid, missingItemIds: missing };
}

async function aiBudgetPaused(tx: Queryable, now: Date): Promise<boolean> {
  const monthStart = indiaDateTimeToUtc(`${todayIst(now).slice(0, 7)}-01`, 0, 0, 0);
  const r = await one(
    tx,
    `SELECT status_code FROM tvastar.ai_run
      WHERE started_at >= $1::timestamptz AND status_code IN (8920, 8930, 8940)
      ORDER BY id DESC LIMIT 1`,
    [monthStart.toISOString()],
  );
  return r !== null && asInt(r['status_code']) === 8940;
}

async function loadBanner(tx: Queryable, store: StoreRow, now: Date): Promise<Dict> {
  const counts = await snagCounts(tx, store.id);
  const goLive = await latestGoLive(tx, store.id);
  const sk = await sectionKState(tx, store.id);
  const liveStatus = goLive?.status_code ?? 5101;
  const closed = liveStatus === 5104 && sk.complete;
  return {
    store_id: store.id,
    store_code: store.store_code,
    store_name: store.name,
    store_status: await codePair(tx, store.status_code),
    retail_handover_date: store.retail_handover_date,
    admin_takeover_wait_started_at_utc: store.admin_wait_started_at,
    admin_takeover_wait_ended_at_utc: store.admin_wait_ended_at,
    go_live_status: await codePair(tx, liveStatus),
    go_live_date: goLive?.go_live_date ?? null,
    ch5_closed: closed,
    ch5_closed_at_utc: closed ? goLive?.decided_at ?? null : null,
    open_retail_critical_snags: counts.retailCritical,
    open_admin_critical_snags: counts.adminCritical,
    refused_licences_count: await refusedLicenceCount(tx, store.id),
    ai_budget_paused: await aiBudgetPaused(tx, now),
  };
}

/** DM-W133: Chapter 5 closure is derived; the audit row records each flip of the derived value. */
async function recordClosureIfChanged(ctx: Ch5Ctx, store: StoreRow, eventTypeCode: number): Promise<boolean> {
  const goLive = await latestGoLive(ctx.tx, store.id);
  const sk = await sectionKState(ctx.tx, store.id);
  const closed = goLive?.status_code === 5104 && sk.complete;
  const prior = await one(
    ctx.tx,
    `SELECT (delta_json->'after'->>'is_ch5_closed')::boolean AS closed
       FROM tvastar.audit_event
      WHERE store_id = $1::bigint AND subject_table = 'store' AND delta_json->>'reason_code' = 'ch5_close_flip'
      ORDER BY id DESC LIMIT 1`,
    [store.id],
  );
  const wasClosed = prior ? prior['closed'] === true : false;
  if (closed !== wasClosed) {
    await stamp(ctx, {
      storeId: store.id,
      eventTypeCode,
      subjectTable: 'store',
      subjectId: store.id,
      after: { is_ch5_closed: closed },
      reasonCode: 'ch5_close_flip',
    });
  }
  return closed;
}

// ---------------------------------------------------------------------------
// Checklist template + run pinning (5.1, 5.2, 5.7)
// ---------------------------------------------------------------------------

interface TplItem {
  readonly id: string;
  readonly item_code: string;
  readonly section: string;
  readonly zone: string;
  readonly prompt: string;
  readonly is_critical: boolean;
  readonly requires_photo: boolean;
  readonly na_allowed: boolean;
  readonly threshold_json: Dict | null;
  readonly extra_fields_json: Dict;
  readonly sort_order: number;
}

interface RunInfo {
  readonly runId: string | null;
  readonly templateId: string | null;
  readonly version: number;
  readonly submittedAt: string | null;
  readonly serverReceivedAt: string | null;
  readonly authorisedAt: string | null;
  readonly templateMissing: boolean;
  readonly items: readonly TplItem[];
}

async function activeTemplateId(tx: Queryable, key: string, now: Date): Promise<string | null> {
  const r = await one(
    tx,
    `SELECT t.id::text AS id
       FROM tvastar.checklist_template t JOIN tvastar.master_version mv ON mv.id = t.master_version_id
      WHERE t.checklist_key = $1 AND mv.effective_from <= $2::timestamptz
        AND (mv.effective_to IS NULL OR mv.effective_to > $2::timestamptz)
      ORDER BY mv.version_no DESC, t.id DESC LIMIT 1`,
    [key, now.toISOString()],
  );
  return r ? str(r['id']) : null;
}

async function loadTemplateItems(tx: Queryable, templateId: string): Promise<TplItem[]> {
  const list = await rows(
    tx,
    `SELECT id::text AS id, item_code, section, coalesce(zone, '') AS zone, prompt, is_critical, requires_photo,
            na_allowed, threshold_json, extra_fields_json, sort_order
       FROM tvastar.checklist_template_item WHERE checklist_template_id = $1::bigint ORDER BY sort_order ASC`,
    [templateId],
  );
  return list.map((r) => ({
    id: str(r['id']),
    item_code: str(r['item_code']),
    section: str(r['section']),
    zone: str(r['zone']),
    prompt: str(r['prompt']),
    is_critical: r['is_critical'] === true,
    requires_photo: r['requires_photo'] === true,
    na_allowed: r['na_allowed'] === true,
    threshold_json: (r['threshold_json'] as Dict | null) ?? null,
    extra_fields_json: (r['extra_fields_json'] as Dict | null) ?? {},
    sort_order: asInt(r['sort_order']),
  }));
}

/** Read-only: pinned run or preview of the active template (`GET` never writes, 16-api §2.3). */
async function resolveRun(tx: Queryable, storeId: string, key: string, now: Date): Promise<RunInfo> {
  const run = await one(
    tx,
    `SELECT r.id::text AS id, r.checklist_template_id::text AS template_id, r.version, r.submitted_at,
            r.server_received_at, r.authorised_at
       FROM tvastar.checklist_run r JOIN tvastar.checklist_template t ON t.id = r.checklist_template_id
      WHERE r.store_id = $1::bigint AND t.checklist_key = $2 ORDER BY r.version_no DESC LIMIT 1`,
    [storeId, key],
  );
  if (run) {
    const templateId = str(run['template_id']);
    return {
      runId: str(run['id']),
      templateId,
      version: asInt(run['version']),
      submittedAt: isoInstant(run['submitted_at']),
      serverReceivedAt: isoInstant(run['server_received_at']),
      authorisedAt: isoInstant(run['authorised_at']),
      templateMissing: false,
      items: await loadTemplateItems(tx, templateId),
    };
  }
  const active = await activeTemplateId(tx, key, now);
  return {
    runId: null,
    templateId: active,
    version: 0,
    submittedAt: null,
    serverReceivedAt: null,
    authorisedAt: null,
    templateMissing: active === null,
    items: active === null ? [] : await loadTemplateItems(tx, active),
  };
}

/** Write path: pins the active template into a `checklist_run` on first mutating write (H15). */
async function pinRun(ctx: Ch5Ctx, storeId: string, key: string): Promise<RunInfo & { runId: string; templateId: string }> {
  const current = await resolveRun(ctx.tx, storeId, key, ctx.now);
  if (current.runId !== null && current.templateId !== null) {
    return { ...current, runId: current.runId, templateId: current.templateId };
  }
  if (current.templateId === null) {
    guardFailed('ch5_checklist_template_missing', 'checklist_template', null, 'No active checklist template is loaded in Settings.');
  }
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.checklist_run (store_id, checklist_template_id, version_no, assigned_user_id)
     VALUES ($1::bigint, $2::bigint, 1, $3::bigint) RETURNING id::text AS id, version`,
    [storeId, current.templateId, ctx.identity.userId],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Checklist run could not be pinned.');
  return { ...current, runId: str(inserted['id']), templateId: current.templateId, version: asInt(inserted['version']) };
}

async function bumpRun(tx: Queryable, runId: string): Promise<number> {
  const r = await one(
    tx,
    `UPDATE tvastar.checklist_run SET version = version + 1 WHERE id = $1::bigint RETURNING version`,
    [runId],
  );
  return asInt(r?.['version']);
}

function assertRunOpen(run: RunInfo): void {
  if (run.serverReceivedAt !== null) {
    guardFailed('ch5_takeover_already_received', 'checklist_run', run.runId, 'This checklist was already received by the server.');
  }
}

function takeoverAction(key: TakeoverChecklistKey): string {
  return key === KIND_TAKEOVER_ADMIN ? 'ch5.takeover_adm.sub' : 'ch5.takeover_ret.sub';
}

function takeoverSnagSource(key: TakeoverChecklistKey): number {
  return key === KIND_TAKEOVER_ADMIN ? 9521 : 9522;
}

function takeoverArtifactKind(key: TakeoverChecklistKey): number {
  return key === KIND_TAKEOVER_ADMIN ? 9351 : 9352;
}

function zonesOf(items: readonly TplItem[]): string[] {
  const seen: string[] = [];
  for (const it of items) if (!seen.includes(it.zone)) seen.push(it.zone);
  return seen;
}

async function loadZonePhotos(tx: Queryable, runId: string | null): Promise<Map<string, Row>> {
  const map = new Map<string, Row>();
  if (runId === null) return map;
  const list = await rows(
    tx,
    `SELECT zone, file_id::text AS file_id, captured_at, server_received_at, version
       FROM tvastar.checklist_zone_photo WHERE checklist_run_id = $1::bigint`,
    [runId],
  );
  for (const r of list) map.set(str(r['zone']), r);
  return map;
}

interface AnswerRow {
  readonly id: string;
  readonly template_item_id: string;
  readonly result_code: number;
  readonly numeric_value: string | null;
  readonly remark: string | null;
  readonly photo_file_id: string | null;
  readonly snag_category_code: number | null;
  readonly snag_is_critical: boolean | null;
  readonly critical_flagged: boolean;
  readonly answered_by: string;
  readonly answered_at: string;
  readonly server_received_at: string;
  readonly version: number;
}

async function loadAnswers(tx: Queryable, runId: string | null): Promise<Map<string, AnswerRow>> {
  const map = new Map<string, AnswerRow>();
  if (runId === null) return map;
  const list = await rows(
    tx,
    `SELECT id::text AS id, template_item_id::text AS template_item_id, result_code, numeric_value::text AS numeric_value,
            remark, photo_file_id::text AS photo_file_id, snag_category_code, snag_is_critical, critical_flagged,
            answered_by::text AS answered_by, answered_at, server_received_at, version
       FROM tvastar.checklist_item_answer WHERE checklist_run_id = $1::bigint`,
    [runId],
  );
  for (const r of list) {
    map.set(str(r['template_item_id']), {
      id: str(r['id']),
      template_item_id: str(r['template_item_id']),
      result_code: asInt(r['result_code']),
      numeric_value: nstr(r['numeric_value']),
      remark: nstr(r['remark']),
      photo_file_id: nstr(r['photo_file_id']),
      snag_category_code: r['snag_category_code'] === null ? null : asInt(r['snag_category_code']),
      snag_is_critical: r['snag_is_critical'] === null ? null : r['snag_is_critical'] === true,
      critical_flagged: r['critical_flagged'] === true,
      answered_by: str(r['answered_by']),
      answered_at: isoInstant(r['answered_at']) ?? '',
      server_received_at: isoInstant(r['server_received_at']) ?? '',
      version: asInt(r['version']),
    });
  }
  return map;
}

async function answerDto(tx: Queryable, a: AnswerRow, snagId: string | null): Promise<Dict> {
  return {
    id: a.id,
    result_code: a.result_code,
    result_alias: await fetchStateAlias(tx, a.result_code),
    numeric_value: a.numeric_value,
    remark: a.remark,
    photo: await fileSummaryById(tx, a.photo_file_id),
    snag_category_code: a.snag_category_code,
    snag_is_critical: a.snag_is_critical,
    snag_id: snagId,
    answered_at_utc: a.answered_at,
    server_received_at_utc: a.server_received_at,
    version: a.version,
  };
}

function zoneSummary(
  zone: string,
  items: readonly TplItem[],
  photos: Map<string, Row>,
  answers: Map<string, AnswerRow>,
  photo: Dict | null,
): Dict {
  const inZone = items.filter((i) => i.zone === zone);
  return {
    zone,
    unlocked: photos.has(zone),
    zone_photo: photo,
    total_items: inZone.length,
    answered_items: inZone.filter((i) => answers.has(i.id)).length,
    not_ok_count: inZone.filter((i) => answers.get(i.id)?.result_code === 4102).length,
  };
}

interface SubmitIssue {
  field: string;
  reason: string;
}

function takeoverSubmitIssues(
  items: readonly TplItem[],
  photos: Map<string, Row>,
  answers: Map<string, AnswerRow>,
): SubmitIssue[] {
  const issues: SubmitIssue[] = [];
  for (const zone of zonesOf(items)) {
    if (!photos.has(zone)) issues.push({ field: `zone:${zone}`, reason: 'zone_photo_missing' });
  }
  for (const it of items) {
    const a = answers.get(it.id);
    if (!a) {
      issues.push({ field: `item:${it.item_code}`, reason: 'item_unanswered' });
      continue;
    }
    if (a.result_code === 4102) {
      if (a.snag_category_code === null) issues.push({ field: `item:${it.item_code}`, reason: 'snag_category_missing' });
      if (a.photo_file_id === null) issues.push({ field: `item:${it.item_code}`, reason: 'snag_photo_missing' });
    } else if (a.result_code === 4101 && it.requires_photo && a.photo_file_id === null) {
      issues.push({ field: `item:${it.item_code}`, reason: 'item_photo_missing' });
    }
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Screen 1 & 2: 5.1 / 5.2 takeover
// ---------------------------------------------------------------------------

export async function getTakeoverScreen(ctx: Ch5Ctx, storeId: string, key: TakeoverChecklistKey): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const run = await resolveRun(ctx.tx, storeId, key, ctx.now);
  const photos = await loadZonePhotos(ctx.tx, run.runId);
  const answers = await loadAnswers(ctx.tx, run.runId);
  const snagByAnswer = new Map<string, string>();
  if (run.runId !== null) {
    const snagRows = await rows(
      ctx.tx,
      `SELECT s.source_answer_id::text AS answer_id, s.id::text AS id
         FROM tvastar.snag s JOIN tvastar.checklist_item_answer a ON a.id = s.source_answer_id
        WHERE a.checklist_run_id = $1::bigint`,
      [run.runId],
    );
    for (const r of snagRows) snagByAnswer.set(str(r['answer_id']), str(r['id']));
  }
  const zones: Dict[] = [];
  for (const zone of zonesOf(run.items)) {
    const p = photos.get(zone);
    zones.push(zoneSummary(zone, run.items, photos, answers, p ? await fileSummaryById(ctx.tx, p['file_id']) : null));
  }
  const items: Dict[] = [];
  for (const it of run.items) {
    const a = answers.get(it.id);
    items.push({
      template_item_id: it.id,
      item_code: it.item_code,
      section: it.section,
      zone: it.zone,
      prompt: it.prompt,
      is_critical: it.is_critical,
      requires_photo: it.requires_photo,
      threshold_json: it.threshold_json,
      extra_fields_json: it.extra_fields_json,
      answer: a ? await answerDto(ctx.tx, a, snagByAnswer.get(a.id) ?? null) : null,
    });
  }
  const issues = takeoverSubmitIssues(run.items, photos, answers);
  const canEdit = hasAction(ctx.identity, takeoverAction(key)) && run.serverReceivedAt === null && !run.templateMissing;
  const dueRow = await one(
    ctx.tx,
    `SELECT due_at FROM tvastar.task WHERE store_id = $1::bigint AND step_key = $2 ORDER BY id DESC LIMIT 1`,
    [storeId, key === KIND_TAKEOVER_ADMIN ? '5.1' : '5.2'],
  );
  const screen: Dict = {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    checklist_key: key,
    template_missing: run.templateMissing,
    run_id: run.runId,
    run_version: run.version,
    submitted_at_utc: run.submittedAt,
    server_received_at_utc: run.serverReceivedAt,
    authorised_at_utc: run.authorisedAt,
    due_at_utc: dueRow ? isoInstant(dueRow['due_at']) : null,
    zones,
    items,
    can_edit: canEdit,
    can_submit: canEdit && issues.length === 0 && run.items.length > 0,
    submit_blockers: issues.map((i) => `${i.field}:${i.reason}`),
  };
  if (key === 'takeover_retail') {
    const candidates = await rows(
      ctx.tx,
      `SELECT DISTINCT u.id::text AS user_id, u.display_name, g.role_code
         FROM tvastar.user_role_grant g JOIN tvastar.app_user u ON u.id = g.user_id AND u.active
        WHERE g.role_code IN (9014, 9025) AND g.revoked_at IS NULL
          AND (g.city_id IS NULL OR g.city_id = $1::bigint) ORDER BY user_id LIMIT 50`,
      [store.city_id],
    );
    screen['handover_candidates'] = await Promise.all(
      candidates.map(async (c) => ({
        user_id: str(c['user_id']),
        display_name: str(c['display_name']),
        role: await codePair(ctx.tx, asInt(c['role_code'])),
      })),
    );
    const offers = await rows(
      ctx.tx,
      `SELECT id::text AS id, handover_offered_to_user_id::text AS to_id, handover_status_code
         FROM tvastar.task WHERE store_id = $1::bigint AND step_key = '5.2' AND handover_status_code = 8201`,
      [storeId],
    );
    screen['open_handover_offers'] = await Promise.all(
      offers.map(async (o) => ({
        task_id: str(o['id']),
        offered_to_user_id: str(o['to_id']),
        status: await codePair(ctx.tx, asInt(o['handover_status_code'])),
      })),
    );
  }
  return screen;
}

async function assertZone(run: RunInfo, zone: string): Promise<void> {
  if (!zonesOf(run.items).includes(zone)) fieldError('zone', 'unknown_zone', 'Zone is not part of the pinned checklist.');
}

function assertZoneUnlocked(photos: Map<string, Row>, zone: string): void {
  if (!photos.has(zone)) cameraRequired(`Capture the camera photo for zone "${zone}" before answering its items (DM-W309).`);
}

export async function linkTakeoverZonePhoto(
  ctx: Ch5Ctx,
  storeId: string,
  key: TakeoverChecklistKey,
  zone: string,
  body: { client_id: string; file_id: string; captured_at_utc: string },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, takeoverAction(key));
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const run = await pinRun(ctx, storeId, key);
  assertRunOpen(run);
  await assertZone(run, zone);
  const file = await requireCameraFile(ctx.tx, body.file_id, storeId, 'image/');
  const existing = await one(
    ctx.tx,
    `SELECT id::text AS id, file_id::text AS file_id FROM tvastar.checklist_zone_photo
      WHERE checklist_run_id = $1::bigint AND zone = $2 FOR UPDATE`,
    [run.runId, zone],
  );
  let photoId = body.client_id;
  if (existing) {
    photoId = str(existing['id']);
    if (str(existing['file_id']) !== file.id) {
      await ctx.tx.query(
        `UPDATE tvastar.checklist_zone_photo
            SET file_id = $2::uuid, captured_by = $3::bigint, captured_at = $4::timestamptz,
                server_received_at = $5::timestamptz, version = version + 1
          WHERE id = $1::uuid`,
        [photoId, file.id, ctx.identity.userId, body.captured_at_utc, ctx.now.toISOString()],
      );
    }
  } else {
    await ctx.tx.query(
      `INSERT INTO tvastar.checklist_zone_photo (id, store_id, checklist_run_id, zone, file_id, captured_by, captured_at, server_received_at)
       VALUES ($1::uuid, $2::bigint, $3::bigint, $4, $5::uuid, $6::bigint, $7::timestamptz, $8::timestamptz)`,
      [photoId, storeId, run.runId, zone, file.id, ctx.identity.userId, body.captured_at_utc, ctx.now.toISOString()],
    );
  }
  await linkFile(ctx, { fileId: file.id, storeId, kind: takeoverArtifactKind(key), table: 'checklist_zone_photo', subjectId: photoId });
  const runVersion = await bumpRun(ctx.tx, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_TAKEOVER,
    subjectTable: 'checklist_zone_photo',
    subjectId: photoId,
    after: { run_id: run.runId, artifact_kind_code: takeoverArtifactKind(key) },
  });
  const photos = await loadZonePhotos(ctx.tx, run.runId);
  const answers = await loadAnswers(ctx.tx, run.runId);
  return {
    data: {
      zone: zoneSummary(zone, run.items, photos, answers, fileSummary(file)),
      zone_photo_id: photoId,
      unlocked: true,
      run_id: run.runId,
      run_version: runVersion,
    },
    receipt: receipt(auditId, runVersion, ctx.now, null),
  };
}

async function upsertAnswer(
  ctx: Ch5Ctx,
  run: { runId: string },
  item: TplItem,
  input: {
    answerId: string;
    resultCode: number;
    numericValue?: string | null;
    remark?: string | null;
    photoFileId?: string | null;
    snagCategoryCode?: number | null;
    snagIsCritical?: boolean | null;
    answeredAt: string;
    expectedVersion?: number | undefined;
  },
): Promise<AnswerRow> {
  const existing = await one(
    ctx.tx,
    `SELECT id::text AS id, version FROM tvastar.checklist_item_answer
      WHERE checklist_run_id = $1::bigint AND template_item_id = $2::bigint FOR UPDATE`,
    [run.runId, item.id],
  );
  const critical = input.resultCode === 4102 ? (input.snagIsCritical ?? item.is_critical) : false;
  if (existing) {
    if (input.expectedVersion !== undefined && input.expectedVersion !== asInt(existing['version'])) {
      versionConflict(asInt(existing['version']), input.resultCode);
    }
    await ctx.tx.query(
      `UPDATE tvastar.checklist_item_answer
          SET result_code = $2::smallint, numeric_value = $3::numeric, remark = $4, photo_file_id = $5::uuid,
              snag_category_code = $6::smallint, snag_is_critical = $7::boolean, critical_flagged = $8::boolean,
              answered_by = $9::bigint, answered_at = $10::timestamptz, server_received_at = $11::timestamptz,
              version = version + 1
        WHERE id = $1::uuid`,
      [
        existing['id'],
        input.resultCode,
        input.numericValue ?? null,
        input.remark ?? null,
        input.photoFileId ?? null,
        input.snagCategoryCode ?? null,
        input.snagIsCritical ?? null,
        critical,
        ctx.identity.userId,
        input.answeredAt,
        ctx.now.toISOString(),
      ],
    );
  } else {
    await ctx.tx.query(
      `INSERT INTO tvastar.checklist_item_answer
         (id, checklist_run_id, template_item_id, result_code, numeric_value, remark, photo_file_id,
          snag_category_code, snag_is_critical, critical_flagged, answered_by, answered_at, server_received_at)
       VALUES ($1::uuid, $2::bigint, $3::bigint, $4::smallint, $5::numeric, $6, $7::uuid,
               $8::smallint, $9::boolean, $10::boolean, $11::bigint, $12::timestamptz, $13::timestamptz)`,
      [
        input.answerId,
        run.runId,
        item.id,
        input.resultCode,
        input.numericValue ?? null,
        input.remark ?? null,
        input.photoFileId ?? null,
        input.snagCategoryCode ?? null,
        input.snagIsCritical ?? null,
        critical,
        ctx.identity.userId,
        input.answeredAt,
        ctx.now.toISOString(),
      ],
    );
  }
  const saved = (await loadAnswers(ctx.tx, run.runId)).get(item.id);
  if (!saved) throw new AppError('NOT_FOUND', 'Answer could not be saved.');
  return saved;
}

export async function saveTakeoverItemAnswer(
  ctx: Ch5Ctx,
  storeId: string,
  key: TakeoverChecklistKey,
  templateItemId: string,
  body: {
    answer_id: string;
    result_code: 4101 | 4102 | 4103;
    numeric_value?: string | null | undefined;
    remark?: string | null | undefined;
    photo_file_id?: string | null | undefined;
    snag_category_code?: number | null | undefined;
    snag_is_critical?: boolean | null | undefined;
    answered_at_utc: string;
    expected_version?: number | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, takeoverAction(key));
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const run = await pinRun(ctx, storeId, key);
  assertRunOpen(run);
  const item = run.items.find((i) => i.id === templateItemId);
  if (!item) notFound('Checklist item');
  const photos = await loadZonePhotos(ctx.tx, run.runId);
  assertZoneUnlocked(photos, item.zone);
  if (body.result_code === 4103 && !item.na_allowed) {
    fieldError('result_code', 'na_not_allowed', 'This item does not allow Not applicable.');
  }
  if (body.photo_file_id) await requireCameraFile(ctx.tx, body.photo_file_id, storeId, 'image/');
  const saved = await upsertAnswer(ctx, run, item, {
    answerId: body.answer_id,
    resultCode: body.result_code,
    numericValue: body.numeric_value ?? null,
    remark: body.remark ?? null,
    photoFileId: body.photo_file_id ?? null,
    snagCategoryCode: body.snag_category_code ?? null,
    snagIsCritical: body.snag_is_critical ?? null,
    answeredAt: body.answered_at_utc,
    expectedVersion: body.expected_version,
  });
  const runVersion = await bumpRun(ctx.tx, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_TAKEOVER,
    subjectTable: 'checklist_item_answer',
    subjectId: saved.id,
    after: { run_id: run.runId, result_code: saved.result_code },
  });
  return {
    data: { answer: await answerDto(ctx.tx, saved, null), template_item_id: item.id, run_id: run.runId, run_version: runVersion },
    receipt: receipt(auditId, runVersion, ctx.now, null),
  };
}

export async function confirmTakeoverZoneOk(
  ctx: Ch5Ctx,
  storeId: string,
  key: TakeoverChecklistKey,
  zone: string,
  body: {
    items: { answer_id: string; template_item_id: string; expected_version?: number | undefined }[];
    answered_at_utc: string;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, takeoverAction(key));
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const run = await pinRun(ctx, storeId, key);
  assertRunOpen(run);
  await assertZone(run, zone);
  const photos = await loadZonePhotos(ctx.tx, run.runId);
  assertZoneUnlocked(photos, zone);
  const bad: SubmitIssue[] = [];
  const chosen: { item: TplItem; answerId: string; expectedVersion: number | undefined }[] = [];
  for (const sel of body.items) {
    const item = run.items.find((i) => i.id === sel.template_item_id);
    if (!item || item.zone !== zone) bad.push({ field: `item:${sel.template_item_id}`, reason: 'item_not_in_zone' });
    else if (item.is_critical) bad.push({ field: `item:${item.item_code}`, reason: 'critical_item_needs_individual_check' });
    else chosen.push({ item, answerId: sel.answer_id, expectedVersion: sel.expected_version });
  }
  if (bad.length > 0) fieldErrors(bad, 'Bulk OK is not allowed for these items (DM-W410).');
  const ids: string[] = [];
  for (const c of chosen) {
    await upsertAnswer(ctx, run, c.item, {
      answerId: c.answerId,
      resultCode: 4101,
      answeredAt: body.answered_at_utc,
      expectedVersion: c.expectedVersion,
    });
    ids.push(c.item.id);
  }
  const runVersion = await bumpRun(ctx.tx, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_TAKEOVER,
    subjectTable: 'checklist_run',
    subjectId: run.runId,
    after: { run_id: run.runId, row_count: ids.length },
  });
  const answers = await loadAnswers(ctx.tx, run.runId);
  const p = photos.get(zone);
  return {
    data: {
      zone,
      confirmed_count: ids.length,
      answered_item_ids: ids,
      zone_summary: zoneSummary(zone, run.items, photos, answers, p ? await fileSummaryById(ctx.tx, p['file_id']) : null),
    },
    receipt: receipt(auditId, runVersion, ctx.now, null),
  };
}

/** Starts the 5.3 2-day clock (once both takeovers hold server receipts) and tries to open 5.5. */
async function afterTakeoverReceived(ctx: Ch5Ctx, store: StoreRow): Promise<{ clockStarted: boolean; signoffOpened: boolean }> {
  const ready = await loadReadiness(ctx.tx, store.id);
  if (!ready.adminComplete || !ready.retailComplete) return { clockStarted: false, signoffOpened: false };
  const days = (await dayLimitMax(ctx.tx, store.id, '5.3')) ?? 2;
  const due = istDayEnd(addCalendarDays(todayIst(ctx.now), days));
  const stamped = await one(
    ctx.tx,
    `UPDATE tvastar.task SET due_at = $2::timestamptz, version = version + 1
      WHERE store_id = $1::bigint AND step_key = '5.3' AND status_code IN (8310, 8320) AND due_at IS NULL
      RETURNING id`,
    [store.id, due.toISOString()],
  );
  let clockStarted = stamped !== null;
  if (!clockStarted && ready.walkthroughComplete === false) {
    const existing = await one(
      ctx.tx,
      `SELECT id FROM tvastar.task WHERE store_id = $1::bigint AND step_key = '5.3' LIMIT 1`,
      [store.id],
    );
    if (!existing) {
      const created = await openTask(ctx, {
        storeId: store.id,
        stepKey: '5.3',
        screen: 's_ch5_walkthrough',
        ownerUserId: store.pm_user_id,
        dueAt: due,
      });
      clockStarted = created !== null;
    }
  }
  const signoffOpened = await tryOpenVirtualSignoff(ctx, store);
  return { clockStarted, signoffOpened };
}

export async function submitTakeover(
  ctx: Ch5Ctx,
  storeId: string,
  key: TakeoverChecklistKey,
  body: {
    mode: 'submit' | 'pre_authorise';
    expected_version: number;
    submitted_at_utc: string;
    handover_to_user_id?: string | null | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, takeoverAction(key));
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const run = await resolveRun(ctx.tx, storeId, key, ctx.now);
  if (run.runId === null || run.templateId === null) {
    guardFailed('ch5_takeover_not_started', 'checklist_run', null, 'Nothing was captured yet for this takeover.');
  }
  assertRunOpen(run);
  if (body.expected_version !== run.version) versionConflict(run.version, null);

  if (body.mode === 'pre_authorise') {
    if (key !== 'takeover_retail') fieldError('mode', 'pre_authorise_retail_only', 'Pre-authorise applies to the Retail takeover only.');
    if (body.handover_to_user_id) {
      if (!(await userHoldsRole(ctx.tx, body.handover_to_user_id, [9014, 9025]))) {
        fieldError('handover_to_user_id', 'not_store_manager_or_opening_team', 'Target must be a Store Manager or Opening team member.');
      }
    }
    await ctx.tx.query(
      `UPDATE tvastar.checklist_run SET authorised_by = $2::bigint, authorised_at = $3::timestamptz,
              assigned_user_id = coalesce($4::bigint, assigned_user_id), version = version + 1
        WHERE id = $1::bigint`,
      [run.runId, ctx.identity.userId, ctx.now.toISOString(), body.handover_to_user_id ?? null],
    );
    const auditId = await stamp(ctx, {
      storeId,
      eventTypeCode: EVT_TAKEOVER,
      subjectTable: 'checklist_run',
      subjectId: run.runId,
      after: { run_id: run.runId, is_authorised: true },
    });
    return {
      data: {
        run_id: run.runId,
        finalized: false,
        server_received_at_utc: null,
        snags_created_count: 0,
        created_snag_ids: [],
        store_retail_handover_date: store.retail_handover_date,
        walkthrough_clock_started: false,
        virtual_signoff_opened: false,
        version: run.version + 1,
      },
      receipt: receipt(auditId, run.version + 1, ctx.now, null),
    };
  }

  const photos = await loadZonePhotos(ctx.tx, run.runId);
  const answers = await loadAnswers(ctx.tx, run.runId);
  const issues = takeoverSubmitIssues(run.items, photos, answers);
  if (run.items.length === 0) issues.push({ field: 'items', reason: 'checklist_has_no_items' });
  if (issues.length > 0) fieldErrors(issues, 'Takeover is incomplete: missing zone photos, answers, or Not OK snag details.');

  const source = takeoverSnagSource(key);
  const createdSnagIds: string[] = [];
  const dueDays = (await dayLimitMax(ctx.tx, storeId, '5.A')) ?? 7;
  for (const item of run.items) {
    const a = answers.get(item.id);
    if (!a || a.result_code !== 4102 || a.snag_category_code === null || a.photo_file_id === null) continue;
    const existingSnag = await one(
      ctx.tx,
      `SELECT id::text AS id FROM tvastar.snag WHERE source_answer_id = $1::uuid`,
      [a.id],
    );
    if (existingSnag) {
      createdSnagIds.push(str(existingSnag['id']));
      continue;
    }
    const snagId = generateUuidV7();
    const critical = a.snag_is_critical ?? item.is_critical;
    const raisedDate = indiaDateFromInstant(a.answered_at);
    const dueAt = istDayEnd(addCalendarDays(raisedDate, critical ? 0 : dueDays));
    await ctx.tx.query(
      `INSERT INTO tvastar.snag
         (id, store_id, source_answer_id, source_kind_code, zone, category_code, caption, is_critical, protected_critical,
          status_code, issue_photo_file_id, raised_by, raised_at, server_received_at, due_at)
       VALUES ($1::uuid, $2::bigint, $3::uuid, $4::smallint, $5, $6::smallint, $7, $8::boolean, $8::boolean,
               5001, $9::uuid, $10::bigint, $11::timestamptz, $12::timestamptz, $13::timestamptz)`,
      [
        snagId,
        storeId,
        a.id,
        source,
        item.zone === '' ? 'General' : item.zone,
        a.snag_category_code,
        a.remark && a.remark.length > 0 ? a.remark : item.prompt,
        critical,
        a.photo_file_id,
        a.answered_by,
        a.answered_at,
        ctx.now.toISOString(),
        dueAt.toISOString(),
      ],
    );
    await move(ctx, {
      fromCode: 0,
      toCode: 5001,
      subjectTable: 'snag',
      subjectId: snagId,
      storeId,
      eventTypeCode: EVT_SNAG,
      after: { source_kind_code: source, is_critical: critical },
    });
    createdSnagIds.push(snagId);
  }

  await ctx.tx.query(
    `UPDATE tvastar.checklist_run
        SET submitted_by = $2::bigint, submitted_at = $3::timestamptz, server_received_at = $4::timestamptz, version = version + 1
      WHERE id = $1::bigint`,
    [run.runId, ctx.identity.userId, body.submitted_at_utc, ctx.now.toISOString()],
  );
  const stepKey = key === KIND_TAKEOVER_ADMIN ? '5.1' : '5.2';
  await completeTasks(ctx, storeId, stepKey);

  let retailDate = store.retail_handover_date;
  if (key === 'takeover_retail') {
    retailDate = todayIst(ctx.now);
    const ready = await loadReadiness(ctx.tx, storeId);
    // Retail receipt stops the 30-day site-to-Retail clock; Admin wait is charged to Admin (DM-W345, DM-W58).
    await bumpStore(
      ctx.tx,
      storeId,
      `retail_handover_date = $2::date${ready.adminComplete ? '' : ', admin_takeover_wait_started_at = $3::timestamptz'}`,
      ready.adminComplete ? [retailDate] : [retailDate, ctx.now.toISOString()],
    );
  } else if (store.admin_wait_started_at !== null && store.admin_wait_ended_at === null) {
    await bumpStore(ctx.tx, storeId, 'admin_takeover_wait_ended_at = $2::timestamptz', [ctx.now.toISOString()]);
  }
  const refreshed = await readStore(ctx.tx, storeId, false);
  const after = await afterTakeoverReceived(ctx, refreshed);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_TAKEOVER,
    subjectTable: 'checklist_run',
    subjectId: run.runId,
    after: { run_id: run.runId, snags_created_count: createdSnagIds.length, is_final: true },
  });
  return {
    data: {
      run_id: run.runId,
      finalized: true,
      server_received_at_utc: ctx.now.toISOString(),
      snags_created_count: createdSnagIds.length,
      created_snag_ids: createdSnagIds,
      store_retail_handover_date: retailDate,
      walkthrough_clock_started: after.clockStarted,
      virtual_signoff_opened: after.signoffOpened,
      version: run.version + 1,
    },
    receipt: receipt(auditId, run.version + 1, ctx.now, null),
  };
}

export async function offerRetailHandover(
  ctx: Ch5Ctx,
  storeId: string,
  body: { target_user_id: string; note?: string | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.takeover_ret.sub');
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  if (!(await userHoldsRole(ctx.tx, body.target_user_id, [9014, 9025]))) {
    fieldError('target_user_id', 'not_store_manager_or_opening_team', 'Target must be the cluster/store Store Manager or an Opening team member (DM-W437, DM-W460).');
  }
  const pending = await one(
    ctx.tx,
    `SELECT id FROM tvastar.task WHERE store_id = $1::bigint AND step_key = '5.2' AND handover_status_code = 8201`,
    [storeId],
  );
  if (pending) guardFailed('ch5_handover_offer_pending', 'task', str(pending['id']), 'A handover offer is already pending for 5.2.');
  const days = (await dayLimitMax(ctx.tx, storeId, '5.2')) ?? 2;
  let task = await one(
    ctx.tx,
    `SELECT id::text AS id, version FROM tvastar.task
      WHERE store_id = $1::bigint AND step_key = '5.2' AND status_code IN (8310, 8320) ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [storeId],
  );
  if (!task) {
    const taskId = await openTask(ctx, {
      storeId,
      stepKey: '5.2',
      screen: 's_ch5_takeover_retail',
      ownerUserId: ctx.identity.userId,
      dueAt: istDayEnd(addCalendarDays(todayIst(ctx.now), days)),
    });
    if (taskId === null) guardFailed('ch5_task_missing', 'task', null, 'The 5.2 task could not be opened.');
    task = { id: taskId, version: 1 };
  }
  const handoverDue = istDayEnd(addCalendarDays(todayIst(ctx.now), 1));
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.task
        SET handover_offered_to_user_id = $2::bigint, handover_status_code = 8201,
            handover_decline_reason = NULL, handover_due_at = $3::timestamptz, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [task['id'], body.target_user_id, handoverDue.toISOString()],
  );
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_HANDOVER,
    subjectTable: 'task',
    subjectId: str(task['id']),
    after: { task_id: str(task['id']), status_code: 8201, offered_to_user_id: body.target_user_id },
    toCode: 8201,
  });
  return {
    data: {
      task_id: str(task['id']),
      offered_to_user_id: body.target_user_id,
      status: await codePair(ctx.tx, 8201),
    },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, await holder(ctx.tx, 9014, body.target_user_id, handoverDue.toISOString())),
  };
}

// ---------------------------------------------------------------------------
// Screen 3: 5.A snags
// ---------------------------------------------------------------------------

interface SnagRow {
  readonly id: string;
  readonly store_id: string;
  readonly source_kind_code: number;
  readonly zone: string;
  readonly category_code: number;
  readonly caption: string;
  readonly is_critical: boolean;
  readonly protected_critical: boolean;
  readonly status_code: number;
  readonly issue_photo_file_id: string;
  readonly rectified_photo_file_id: string | null;
  readonly assigned_vendor_company_id: string | null;
  readonly raised_by: string;
  readonly raised_at: string;
  readonly replacement_closer_user_id: string | null;
  readonly due_at: string | null;
  readonly reopen_count: number;
  readonly version: number;
}

const SNAG_COLUMNS = `id::text AS id, store_id::text AS store_id, source_kind_code, zone, category_code, caption, is_critical,
  protected_critical, status_code, issue_photo_file_id::text AS issue_photo_file_id,
  rectified_photo_file_id::text AS rectified_photo_file_id, assigned_vendor_company_id::text AS assigned_vendor_company_id,
  raised_by::text AS raised_by, raised_at, replacement_closer_user_id::text AS replacement_closer_user_id, due_at,
  reopen_count, version`;

function toSnagRow(r: Row): SnagRow {
  return {
    id: str(r['id']),
    store_id: str(r['store_id']),
    source_kind_code: asInt(r['source_kind_code']),
    zone: str(r['zone']),
    category_code: asInt(r['category_code']),
    caption: str(r['caption']),
    is_critical: r['is_critical'] === true,
    protected_critical: r['protected_critical'] === true,
    status_code: asInt(r['status_code']),
    issue_photo_file_id: str(r['issue_photo_file_id']),
    rectified_photo_file_id: nstr(r['rectified_photo_file_id']),
    assigned_vendor_company_id: nstr(r['assigned_vendor_company_id']),
    raised_by: str(r['raised_by']),
    raised_at: isoInstant(r['raised_at']) ?? '',
    replacement_closer_user_id: nstr(r['replacement_closer_user_id']),
    due_at: isoInstant(r['due_at']),
    reopen_count: asInt(r['reopen_count']),
    version: asInt(r['version']),
  };
}

async function readSnag(tx: Queryable, storeId: string, snagId: string, lock: boolean): Promise<SnagRow> {
  const r = await one(
    tx,
    `SELECT ${SNAG_COLUMNS} FROM tvastar.snag WHERE id = $1::uuid AND store_id = $2::bigint${lock ? ' FOR UPDATE' : ''}`,
    [snagId, storeId],
  );
  if (!r) notFound('Snag');
  return toSnagRow(r);
}

async function snagDto(tx: Queryable, s: SnagRow, now: Date): Promise<Dict> {
  return {
    id: s.id,
    store_id: s.store_id,
    source_kind: await codePair(tx, s.source_kind_code),
    zone: s.zone,
    category: await codePair(tx, s.category_code),
    caption: s.caption,
    is_critical: s.is_critical,
    protected_critical: s.protected_critical,
    status: await codePair(tx, s.status_code),
    issue_photo: await fileSummaryById(tx, s.issue_photo_file_id),
    rectified_photo: await fileSummaryById(tx, s.rectified_photo_file_id),
    assigned_vendor_company_id: s.assigned_vendor_company_id,
    raised_by_user_id: s.raised_by,
    raised_at_utc: s.raised_at,
    due_at_utc: s.due_at,
    is_overdue: s.due_at !== null && s.status_code !== 5003 && new Date(s.due_at).getTime() < now.getTime(),
    reopen_count: s.reopen_count,
    version: s.version,
  };
}

interface SnagListFilters {
  readonly source_kind_code: number | undefined;
  readonly status_codes: number[] | undefined;
  readonly is_critical: boolean | undefined;
  readonly assigned_vendor_company_id: string | undefined;
  readonly overdue_only: boolean | undefined;
  readonly q: string | undefined;
  readonly sort: 'critical_first' | 'due_at:asc' | 'raised_at:desc';
  readonly limit: number;
  readonly cursor: string | undefined;
}

export async function listSnags(
  ctx: Ch5Ctx,
  storeId: string,
  f: SnagListFilters,
): Promise<{ items: Dict[]; page: { limit: number; has_more: boolean; next_cursor: string | null }; counts: Dict }> {
  await readStore(ctx.tx, storeId, false);
  const params: unknown[] = [storeId];
  const where: string[] = ['store_id = $1::bigint'];
  const add = (sql: string, v: unknown): void => {
    params.push(v);
    where.push(sql.replace('$#', `$${params.length}`));
  };
  if (f.source_kind_code !== undefined) add('source_kind_code = $#::smallint', f.source_kind_code);
  if (f.status_codes !== undefined) add('status_code = ANY($#::smallint[])', f.status_codes);
  if (f.is_critical !== undefined) add('is_critical = $#::boolean', f.is_critical);
  if (f.assigned_vendor_company_id !== undefined) add('assigned_vendor_company_id = $#::bigint', f.assigned_vendor_company_id);
  if (f.overdue_only === true) add("status_code <> 5003 AND due_at IS NOT NULL AND due_at < $#::timestamptz", ctx.now.toISOString());
  if (f.q !== undefined) add("(caption ILIKE $# OR zone ILIKE $#)", `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);

  // keyset: (k1, k2, id) compared in the same direction as ORDER BY
  const k1 = f.sort === 'critical_first' ? 'CASE WHEN is_critical THEN 0 ELSE 1 END' : '(0)::int';
  const k2 = f.sort === 'raised_at:desc' ? 'raised_at' : "coalesce(due_at, 'infinity'::timestamptz)";
  const dir = f.sort === 'raised_at:desc' ? 'DESC' : 'ASC';
  const cmp = f.sort === 'raised_at:desc' ? '<' : '>';
  if (f.cursor !== undefined) {
    let parsed: { k1?: number; k2?: string; id?: string } = {};
    try {
      parsed = JSON.parse(Buffer.from(f.cursor, 'base64url').toString('utf8')) as typeof parsed;
    } catch {
      fieldError('cursor', 'malformed_cursor', 'Invalid pagination cursor.');
    }
    if (typeof parsed.k1 !== 'number' || typeof parsed.k2 !== 'string' || typeof parsed.id !== 'string') {
      fieldError('cursor', 'malformed_cursor', 'Invalid pagination cursor.');
    }
    params.push(parsed.k1, parsed.k2, parsed.id);
    const n = params.length;
    where.push(`((${k1})::int, (${k2}), id) ${cmp} ($${n - 2}::int, $${n - 1}::timestamptz, $${n}::uuid)`);
  }
  params.push(f.limit + 1);
  const list = await rows(
    ctx.tx,
    `SELECT ${SNAG_COLUMNS}, (${k1})::int AS k1, (${k2})::text AS k2
       FROM tvastar.snag WHERE ${where.join(' AND ')}
      ORDER BY (${k1}) ${dir}, (${k2}) ${dir}, id ${dir} LIMIT $${params.length}::int`,
    params,
  );
  const hasMore = list.length > f.limit;
  const slice = list.slice(0, f.limit);
  const items: Dict[] = [];
  for (const r of slice) items.push(await snagDto(ctx.tx, toSnagRow(r), ctx.now));
  const last = slice[slice.length - 1];
  const nextCursor =
    hasMore && last
      ? Buffer.from(JSON.stringify({ k1: asInt(last['k1']), k2: str(last['k2']), id: str(last['id']) }), 'utf8').toString('base64url')
      : null;
  const c = await one(
    ctx.tx,
    `SELECT count(*) AS total,
            count(*) FILTER (WHERE status_code <> 5003) AS open_count,
            count(*) FILTER (WHERE status_code <> 5003 AND is_critical) AS open_critical_count,
            count(*) FILTER (WHERE status_code <> 5003 AND due_at < $2::timestamptz) AS overdue_count
       FROM tvastar.snag WHERE store_id = $1::bigint`,
    [storeId, ctx.now.toISOString()],
  );
  return {
    items,
    page: { limit: f.limit, has_more: hasMore, next_cursor: nextCursor },
    counts: {
      total: asInt(c?.['total']),
      open_count: asInt(c?.['open_count']),
      open_critical_count: asInt(c?.['open_critical_count']),
      overdue_count: asInt(c?.['overdue_count']),
    },
  };
}

async function openRevisionPoints(tx: Queryable, snagId: string): Promise<Row[]> {
  return rows(
    tx,
    `SELECT rp.id::text AS id, rp.part_ref, rp.point_text, rp.requires_new_photo, rp.raised_by::text AS raised_by,
            u.display_name AS raised_by_name, rp.raised_at, rp.reply_text, rp.reply_file_id::text AS reply_file_id,
            rp.replied_by::text AS replied_by, rp.replied_at, rp.resolved_at, rp.round_no
       FROM tvastar.revision_point rp JOIN tvastar.app_user u ON u.id = rp.raised_by
      WHERE rp.subject_table = 'snag' AND rp.subject_id = $1 ORDER BY rp.id`,
    [snagId],
  );
}

async function revisionPointDto(tx: Queryable, r: Row): Promise<Dict> {
  return {
    id: str(r['id']),
    approval_turn_id: nstr(r['approval_turn_id']),
    part_ref: str(r['part_ref']),
    point_text: str(r['point_text']),
    requires_new_photo: r['requires_new_photo'] === true,
    raised_by_user_id: str(r['raised_by']),
    raised_by_name: str(r['raised_by_name']),
    raised_at_utc: isoInstant(r['raised_at']),
    reply_text: nstr(r['reply_text']),
    reply_file: await fileSummaryById(tx, r['reply_file_id']),
    replied_by_user_id: nstr(r['replied_by']),
    replied_at_utc: isoInstant(r['replied_at']),
    resolved_at_utc: isoInstant(r['resolved_at']),
  };
}

export async function getSnagDetail(ctx: Ch5Ctx, storeId: string, snagId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, false);
  const points = await openRevisionPoints(ctx.tx, snag.id);
  const versions = await rows(
    ctx.tx,
    `SELECT version_no, prior_zone, prior_category_code, prior_is_critical, corrected_by::text AS corrected_by, corrected_at
       FROM tvastar.snag_detail_version WHERE snag_id = $1::uuid ORDER BY version_no`,
    [snag.id],
  );
  return {
    snag: await snagDto(ctx.tx, snag, ctx.now),
    revision_points: await Promise.all(points.map((p) => revisionPointDto(ctx.tx, p))),
    detail_versions: versions.map((v) => ({
      version_no: asInt(v['version_no']),
      prior_zone: str(v['prior_zone']),
      prior_category_code: asInt(v['prior_category_code']),
      prior_is_critical: v['prior_is_critical'] === true,
      corrected_by_user_id: str(v['corrected_by']),
      corrected_at_utc: isoInstant(v['corrected_at']),
    })),
    allowed_next_codes: await fetchAllowedNextCodes(ctx.tx, snag.status_code, ctx.identity.roleCodes),
    is_store_pm: store.pm_user_id === ctx.identity.userId,
  };
}

export async function createManualSnag(
  ctx: Ch5Ctx,
  storeId: string,
  body: {
    id: string;
    source_kind_code: 9521 | 9522;
    zone: string;
    category_code: number;
    caption: string;
    is_critical: boolean;
    issue_photo_file_id: string;
    raised_at_utc: string;
  },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  // Admin snags are raised by City FM (9012) only; Retail snags by Retail Rep (9007) only (DM-W131, DM-W437).
  const raiserRole = body.source_kind_code === 9521 ? 9012 : 9007;
  if (!hasRole(ctx.identity, raiserRole)) {
    throw new AppError('FORBIDDEN_ROLE', 'This snag source kind is raised by a different role.');
  }
  await requireCameraFile(ctx.tx, body.issue_photo_file_id, storeId, 'image/');
  const dueDays = (await dayLimitMax(ctx.tx, storeId, '5.A')) ?? 7;
  const dueAt = istDayEnd(addCalendarDays(indiaDateFromInstant(body.raised_at_utc), body.is_critical ? 0 : dueDays));
  await ctx.tx.query(
    `INSERT INTO tvastar.snag
       (id, store_id, source_kind_code, zone, category_code, caption, is_critical, protected_critical, status_code,
        issue_photo_file_id, raised_by, raised_at, server_received_at, due_at)
     VALUES ($1::uuid, $2::bigint, $3::smallint, $4, $5::smallint, $6, $7::boolean, $7::boolean, 5001,
             $8::uuid, $9::bigint, $10::timestamptz, $11::timestamptz, $12::timestamptz)`,
    [
      body.id,
      storeId,
      body.source_kind_code,
      body.zone,
      body.category_code,
      body.caption,
      body.is_critical,
      body.issue_photo_file_id,
      ctx.identity.userId,
      body.raised_at_utc,
      ctx.now.toISOString(),
      dueAt.toISOString(),
    ],
  );
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 5001,
    subjectTable: 'snag',
    subjectId: body.id,
    storeId,
    eventTypeCode: EVT_SNAG,
    after: { source_kind_code: body.source_kind_code, is_critical: body.is_critical },
  });
  const snag = await readSnag(ctx.tx, storeId, body.id, false);
  return {
    httpStatus: 201,
    data: { snag: await snagDto(ctx.tx, snag, ctx.now) },
    receipt: receipt(auditId, snag.version, ctx.now, await holder(ctx.tx, 9002, store.pm_user_id, snag.due_at)),
  };
}

export async function patchSnagDetails(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  body: {
    expected_version: number;
    correction_reason: string;
    zone?: string | undefined;
    category_code?: number | undefined;
    caption?: string | undefined;
    is_critical?: boolean | undefined;
    issue_photo_file_id?: string | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.snag.edit_details');
  await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, true);
  if (snag.raised_by !== ctx.identity.userId) throw new AppError('FORBIDDEN_SCOPE', 'Only the raiser can correct snag details.');
  if (snag.status_code !== 5001 && snag.status_code !== 5006) {
    guardFailed('ch5_snag_edit_window', 'snag', snag.id, 'Snag details can be corrected only before PM verification.');
  }
  if (body.expected_version !== snag.version) versionConflict(snag.version, snag.status_code);
  if (snag.protected_critical && body.is_critical === false) {
    fieldError('is_critical', 'protected_critical', 'A snag raised as critical stays critical.');
  }
  if (body.issue_photo_file_id) await requireCameraFile(ctx.tx, body.issue_photo_file_id, storeId, 'image/');
  const nextNo = await one(
    ctx.tx,
    `SELECT coalesce(max(version_no), 0) + 1 AS n FROM tvastar.snag_detail_version WHERE snag_id = $1::uuid`,
    [snag.id],
  );
  await ctx.tx.query(
    `INSERT INTO tvastar.snag_detail_version
       (store_id, snag_id, version_no, prior_zone, prior_category_code, prior_caption, prior_is_critical,
        prior_issue_photo_file_id, correction_reason, corrected_by, corrected_at)
     VALUES ($1::bigint, $2::uuid, $3::integer, $4, $5::smallint, $6, $7::boolean, $8::uuid, $9, $10::bigint, $11::timestamptz)`,
    [
      storeId,
      snag.id,
      asInt(nextNo?.['n']),
      snag.zone,
      snag.category_code,
      snag.caption,
      snag.is_critical,
      snag.issue_photo_file_id,
      body.correction_reason,
      ctx.identity.userId,
      ctx.now.toISOString(),
    ],
  );
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.snag
        SET zone = coalesce($2, zone), category_code = coalesce($3::smallint, category_code),
            caption = coalesce($4, caption), is_critical = coalesce($5::boolean, is_critical),
            issue_photo_file_id = coalesce($6::uuid, issue_photo_file_id), version = version + 1
      WHERE id = $1::uuid AND version = $7::integer RETURNING ${SNAG_COLUMNS}`,
    [snag.id, body.zone ?? null, body.category_code ?? null, body.caption ?? null, body.is_critical ?? null, body.issue_photo_file_id ?? null, body.expected_version],
  );
  if (!updated) versionConflict(snag.version, snag.status_code);
  const row = toSnagRow(updated);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_SNAG,
    subjectTable: 'snag',
    subjectId: snag.id,
    after: { status_code: row.status_code, snag_detail_version_no: asInt(nextNo?.['n']), is_critical: row.is_critical },
  });
  return { data: { snag: await snagDto(ctx.tx, row, ctx.now) }, receipt: receipt(auditId, row.version, ctx.now, null) };
}

async function assertCanCloseSnag(ctx: Ch5Ctx, snag: SnagRow): Promise<void> {
  const caller = ctx.identity.userId;
  if (snag.raised_by === caller) return;
  if (snag.replacement_closer_user_id !== null && snag.replacement_closer_user_id === caller) return; // DM-W384
  const raiser = await one(
    ctx.tx,
    `SELECT reporting_manager_id::text AS manager_id, ooo_active, ooo_until::text AS ooo_until
       FROM tvastar.app_user WHERE id = $1::bigint`,
    [snag.raised_by],
  );
  if (
    raiser &&
    raiser['manager_id'] === caller &&
    raiser['ooo_active'] === true &&
    (raiser['ooo_until'] === null || str(raiser['ooo_until']) >= todayIst(ctx.now))
  ) {
    return; // DM-W38: OOO raiser's reporting manager closes
  }
  throw new AppError('FORBIDDEN_SCOPE', 'Only the raiser (or their OOO manager / assigned replacement) can close or dispute this snag.');
}

type SnagPayload = Record<string, unknown>;

async function applySnagTransition(
  ctx: Ch5Ctx,
  store: StoreRow,
  snagIn: SnagRow,
  toCode: number,
  payload: SnagPayload,
  expectedVersion: number,
): Promise<{ snag: SnagRow; auditId: string; next: NextHolder | null }> {
  const snag = snagIn;
  const from = snag.status_code;
  if (expectedVersion !== snag.version) versionConflict(snag.version, from);
  if (payload['from_code'] !== undefined && payload['from_code'] !== from) {
    throw new AppError('ILLEGAL_TRANSITION', 'Payload does not match the current snag status.', {
      details: {
        conflict: {
          current_version: snag.version,
          current_status_code: from,
          current_status_alias: await fetchStateAlias(ctx.tx, from),
          allowed_to_codes: await fetchAllowedNextCodes(ctx.tx, from, ctx.identity.roleCodes),
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  // Role gate first (separation of duties): PM, vendors and Opening team are never eligible closers (DM-W437).
  const legal = await lookupStateTransition(ctx.tx, from, toCode);
  if (legal && !legal.allowedRoleCodes.some((r) => ctx.identity.roleCodes.includes(r))) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot make this snag transition.');
  }
  const userId = ctx.identity.userId;
  const nowIso = ctx.now.toISOString();
  const isPm = store.pm_user_id !== null && store.pm_user_id === userId;
  let sets = '';
  let params: unknown[] = [];
  let next: NextHolder | null = null;
  const pushPm = async (): Promise<void> => {
    next = await holder(ctx.tx, 9002, store.pm_user_id, null);
  };

  if (from === 5001 && toCode === 5004) {
    assertAction(ctx.identity, 'ch5.snag.pm_manage');
    if (!isPm) assertStorePm(ctx.identity, store);
    const vendorId = str(payload['assigned_vendor_company_id']);
    const vendor = await one(ctx.tx, `SELECT active FROM tvastar.vendor_company WHERE id = $1::bigint`, [vendorId]);
    if (!vendor || vendor['active'] !== true) fieldError('assigned_vendor_company_id', 'vendor_not_active', 'Vendor must be an active company.');
    const wantsCritical = payload['is_critical'];
    if (snag.protected_critical && wantsCritical === false) fieldError('is_critical', 'protected_critical', 'A snag raised as critical stays critical.');
    sets = 'verified_by = $3::bigint, verified_at = $4::timestamptz, assigned_vendor_company_id = $5::bigint, is_critical = $6::boolean';
    params = [userId, nowIso, vendorId, typeof wantsCritical === 'boolean' ? wantsCritical : snag.is_critical];
    next = await holder(ctx.tx, 9019, null, snag.due_at);
  } else if (from === 5001 && toCode === 5006) {
    assertAction(ctx.identity, 'ch5.snag.pm_manage');
    if (!isPm) assertStorePm(ctx.identity, store);
    sets = 'returned_to_raiser_at = $3::timestamptz, return_to_raiser_reason = $4';
    params = [nowIso, str(payload['return_to_raiser_reason'])];
    next = await holder(ctx.tx, snag.source_kind_code === 9521 ? 9012 : 9007, snag.raised_by, null);
  } else if (from === 5006 && toCode === 5001) {
    if (snag.raised_by !== userId) throw new AppError('FORBIDDEN_SCOPE', 'Only the raiser can resubmit a returned snag.');
    await requireCameraFile(ctx.tx, snag.issue_photo_file_id, store.id, 'image/');
    sets = 'returned_to_raiser_at = returned_to_raiser_at';
    await pushPm();
  } else if (from === 5004 && toCode === 5002) {
    assertAction(ctx.identity, 'ch5.snag.rectify');
    if (ctx.identity.vendorCompanyId === null || ctx.identity.vendorCompanyId !== snag.assigned_vendor_company_id) {
      throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned vendor can rectify this snag.');
    }
    const open = (await openRevisionPoints(ctx.tx, snag.id)).filter((p) => p['resolved_at'] === null);
    const unanswered = open.filter((p) => p['replied_at'] === null);
    if (unanswered.length > 0) {
      guardFailed('ch5_snag_vendor_rectify', 'snag', snag.id, 'Reply to every open revision point before resubmitting (DM-W32).');
    }
    const needsNewPhoto = open.some((p) => p['requires_new_photo'] === true);
    const photoId = typeof payload['rectified_photo_file_id'] === 'string' ? payload['rectified_photo_file_id'] : null;
    if (photoId !== null) await requireCameraFile(ctx.tx, photoId, store.id, 'image/');
    if (snag.rectified_photo_file_id === null && photoId === null) cameraRequired('A rectified camera photo is required (DM-W309).');
    if (needsNewPhoto && (photoId === null || photoId === snag.rectified_photo_file_id)) {
      cameraRequired('An open revision point requires a new rectified camera photo.');
    }
    sets = 'rectified_photo_file_id = coalesce($3::uuid, rectified_photo_file_id), rectified_by = $4::bigint, rectified_at = $5::timestamptz';
    params = [photoId, userId, nowIso];
    await pushPm();
  } else if (from === 5002 && toCode === 5005) {
    assertAction(ctx.identity, 'ch5.snag.pm_manage');
    if (!isPm) assertStorePm(ctx.identity, store);
    if (snag.rectified_photo_file_id === null) cameraRequired('A rectified photo must exist before the fix is confirmed.');
    sets = 'fix_confirmed_by = $3::bigint, fix_confirmed_at = $4::timestamptz';
    params = [userId, nowIso];
    next = await holder(ctx.tx, snag.source_kind_code === 9521 ? 9012 : 9007, snag.raised_by, null);
  } else if ((from === 5002 || from === 5005) && toCode === 5004) {
    if (from === 5002) {
      assertAction(ctx.identity, 'ch5.snag.pm_manage');
      if (!isPm) assertStorePm(ctx.identity, store);
    } else {
      await assertCanCloseSnag(ctx, snag);
    }
    sets = 'fix_confirmed_by = NULL, fix_confirmed_at = NULL';
    params = [];
    next = await holder(ctx.tx, 9019, null, snag.due_at);
  } else if (from === 5005 && toCode === 5003) {
    await assertCanCloseSnag(ctx, snag);
    sets = 'closed_by = $3::bigint, closed_at = $4::timestamptz';
    params = [userId, nowIso];
  } else if (from === 5003 && toCode === 5001) {
    assertAction(ctx.identity, 'ch5.snag.pm_manage');
    if (!isPm) assertStorePm(ctx.identity, store);
    sets = 'closed_by = NULL, closed_at = NULL, reopen_count = reopen_count + 1, reopen_reason = $3, verified_by = NULL, verified_at = NULL, fix_confirmed_by = NULL, fix_confirmed_at = NULL';
    params = [str(payload['reopen_reason'])];
    await pushPm();
  }

  // Legal move + role + deterministic guard (E12) + audit row.
  const auditId = await move(ctx, {
    fromCode: from,
    toCode,
    subjectTable: 'snag',
    subjectId: snag.id,
    storeId: store.id,
    eventTypeCode: EVT_SNAG,
    after: { snag_version: snag.version + 1 },
  });
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.snag SET status_code = $2::smallint${sets === '' ? '' : `, ${sets}`}, version = version + 1
      WHERE id = $1::uuid AND version = $${params.length + 3}::integer RETURNING ${SNAG_COLUMNS}`,
    [snag.id, toCode, ...params, snag.version],
  );
  if (!updated) versionConflict(snag.version, from);
  // revision points
  const row = toSnagRow(updated);
  if ((from === 5002 || from === 5005) && toCode === 5004) {
    const pts = Array.isArray(payload['revision_points']) ? (payload['revision_points'] as Dict[]) : [];
    const roundRow = await one(
      ctx.tx,
      `SELECT coalesce(max(round_no), 0) + 1 AS n FROM tvastar.revision_point WHERE subject_table = 'snag' AND subject_id = $1`,
      [snag.id],
    );
    for (const p of pts) {
      await ctx.tx.query(
        `INSERT INTO tvastar.revision_point (store_id, round_no, subject_table, subject_id, part_ref, point_text, requires_new_photo, raised_by, raised_at)
         VALUES ($1::bigint, $2::smallint, 'snag', $3, $4, $5, $6::boolean, $7::bigint, $8::timestamptz)`,
        [store.id, asInt(roundRow?.['n']), snag.id, str(p['part_ref'] ?? ''), str(p['point_text']), p['requires_new_photo'] === true, userId, nowIso],
      );
    }
  }
  if (from === 5002 && toCode === 5005) {
    await ctx.tx.query(
      `UPDATE tvastar.revision_point SET resolved_at = $2::timestamptz, version = version + 1
        WHERE subject_table = 'snag' AND subject_id = $1 AND resolved_at IS NULL`,
      [snag.id, nowIso],
    );
  }
  return { snag: row, auditId, next };
}

export async function transitionSnag(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  body: { to_code: number; expected_version: number; payload: SnagPayload },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, true);
  const result = await applySnagTransition(ctx, store, snag, body.to_code, body.payload, body.expected_version);
  return {
    data: { snag: await snagDto(ctx.tx, result.snag, ctx.now) },
    receipt: receipt(result.auditId, result.snag.version, ctx.now, result.next),
  };
}

export async function batchTransitionSnags(
  ctx: Ch5Ctx,
  storeId: string,
  body: {
    from_code: 5001 | 5005;
    to_code: 5004 | 5003;
    items: { snag_id: string; expected_version: number }[];
    assigned_vendor_company_id?: string | undefined;
    note?: string | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, false);
  const results: Dict[] = [];
  let lastAudit = '';
  let lastVersion = 1;
  const critical: SubmitIssue[] = [];
  const loaded: SnagRow[] = [];
  for (const it of body.items) {
    const snag = await readSnag(ctx.tx, storeId, it.snag_id, true);
    // DM-W410: batch verify / close is for non-critical snags only.
    if (snag.is_critical) critical.push({ field: `snag:${snag.id}`, reason: 'critical_snag_needs_individual_decision' });
    loaded.push(snag);
  }
  if (critical.length > 0) fieldErrors(critical, 'Critical snags cannot be batch-transitioned (DM-W410).');
  for (const [idx, snag] of loaded.entries()) {
    const it = body.items[idx];
    if (!it) continue;
    const payload: SnagPayload =
      body.to_code === 5004
        ? { from_code: 5001, to_code: 5004, assigned_vendor_company_id: body.assigned_vendor_company_id }
        : { from_code: 5005, to_code: 5003 };
    const r = await applySnagTransition(ctx, store, snag, body.to_code, payload, it.expected_version);
    lastAudit = r.auditId;
    lastVersion = r.snag.version;
    results.push({ snag_id: r.snag.id, status_code: r.snag.status_code, version: r.snag.version });
  }
  return {
    data: { transitioned_count: results.length, items: results },
    receipt: receipt(lastAudit, lastVersion, ctx.now, null),
  };
}

async function assertSnagVendor(ctx: Ch5Ctx, snag: SnagRow): Promise<void> {
  assertAction(ctx.identity, 'ch5.snag.rectify');
  if (ctx.identity.vendorCompanyId === null || ctx.identity.vendorCompanyId !== snag.assigned_vendor_company_id) {
    throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned vendor can do this.');
  }
}

export async function replyToSnagRevision(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  pointId: string,
  body: { reply_text?: string | null | undefined; reply_file_id?: string | null | undefined },
): Promise<WriteExecutionResult<Dict>> {
  await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, true);
  await assertSnagVendor(ctx, snag);
  if (!body.reply_text && !body.reply_file_id) {
    fieldError('reply_text', 'reply_required', 'Reply with text, a file, or both (DM-W32).');
  }
  if (body.reply_file_id) await requireStoreFile(ctx.tx, body.reply_file_id, storeId, 'reply_file_id');
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.revision_point
        SET reply_text = $3, reply_file_id = $4::uuid, replied_by = $5::bigint, replied_at = $6::timestamptz, version = version + 1
      WHERE id = $1::bigint AND subject_table = 'snag' AND subject_id = $2 AND resolved_at IS NULL
      RETURNING id::text AS id, version`,
    [pointId, snag.id, body.reply_text ?? null, body.reply_file_id ?? null, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!updated) notFound('Open revision point');
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_SNAG,
    subjectTable: 'revision_point',
    subjectId: str(updated['id']),
    after: { snag_version: snag.version, has_reply_file: body.reply_file_id != null },
  });
  return {
    data: { revision_point_id: str(updated['id']), replied_at_utc: ctx.now.toISOString(), version: asInt(updated['version']) },
    receipt: receipt(auditId, asInt(updated['version']), ctx.now, await holder(ctx.tx, 9002, null, null)),
  };
}

export async function flagSnagAttribution(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  body: { expected_version: number; note: string },
): Promise<WriteExecutionResult<Dict>> {
  await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, true);
  await assertSnagVendor(ctx, snag);
  if (snag.status_code !== 5004) guardFailed('ch5_snag_flag_attribution', 'snag', snag.id, 'Attribution can be flagged only while the snag is assigned (5004).');
  if (body.expected_version !== snag.version) versionConflict(snag.version, snag.status_code);
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.snag SET attribution_flagged_by = $2::bigint, attribution_flagged_at = $3::timestamptz,
            attribution_flag_note = $4, version = version + 1
      WHERE id = $1::uuid RETURNING ${SNAG_COLUMNS}`,
    [snag.id, ctx.identity.userId, ctx.now.toISOString(), body.note],
  );
  if (!updated) versionConflict(snag.version, snag.status_code);
  const row = toSnagRow(updated);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_SNAG,
    subjectTable: 'snag',
    subjectId: snag.id,
    after: { status_code: row.status_code, is_attribution_flagged: true },
  });
  return { data: { snag: await snagDto(ctx.tx, row, ctx.now) }, receipt: receipt(auditId, row.version, ctx.now, await holder(ctx.tx, 9002, null, null)) };
}

export async function reassignSnagVendor(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  body: { expected_version: number; assigned_vendor_company_id: string; reason: string },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.snag.pm_manage');
  const store = await readStore(ctx.tx, storeId, false);
  assertStorePm(ctx.identity, store);
  const snag = await readSnag(ctx.tx, storeId, snagId, true);
  if (snag.status_code !== 5004) guardFailed('ch5_snag_reassign', 'snag', snag.id, 'Only an assigned (5004) snag can be reassigned.');
  if (body.expected_version !== snag.version) versionConflict(snag.version, snag.status_code);
  const vendor = await one(ctx.tx, `SELECT active FROM tvastar.vendor_company WHERE id = $1::bigint`, [body.assigned_vendor_company_id]);
  if (!vendor || vendor['active'] !== true) fieldError('assigned_vendor_company_id', 'vendor_not_active', 'Vendor must be an active company.');
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.snag SET assigned_vendor_company_id = $2::bigint, attribution_flagged_by = NULL,
            attribution_flagged_at = NULL, attribution_flag_note = NULL, version = version + 1
      WHERE id = $1::uuid RETURNING ${SNAG_COLUMNS}`,
    [snag.id, body.assigned_vendor_company_id],
  );
  if (!updated) versionConflict(snag.version, snag.status_code);
  const row = toSnagRow(updated);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_SNAG,
    subjectTable: 'snag',
    subjectId: snag.id,
    after: { status_code: row.status_code, assigned_vendor_company_id: body.assigned_vendor_company_id },
    reasonCode: 'vendor_reassigned',
  });
  return { data: { snag: await snagDto(ctx.tx, row, ctx.now) }, receipt: receipt(auditId, row.version, ctx.now, await holder(ctx.tx, 9019, null, row.due_at)) };
}

function recoveryDueAt(now: Date, blocksNextFitLook: boolean, checkDate: string | undefined): Date {
  if (checkDate !== undefined) return istDayEnd(checkDate);
  return istDayEnd(addCalendarDays(todayIst(now), blocksNextFitLook ? 0 : 2));
}

export async function recordSnagDirection(
  ctx: Ch5Ctx,
  storeId: string,
  snagId: string,
  body: { directed_to_user_id: string; action_text: string; blocks_next_fit_look?: boolean | undefined; check_date?: string | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.snag.direction');
  await readStore(ctx.tx, storeId, false);
  const snag = await readSnag(ctx.tx, storeId, snagId, false);
  const target = await one(ctx.tx, `SELECT active FROM tvastar.app_user WHERE id = $1::bigint`, [body.directed_to_user_id]);
  if (!target || target['active'] !== true) fieldError('directed_to_user_id', 'user_not_active', 'Directed user must be active.');
  const blocks = body.blocks_next_fit_look ?? false;
  const dueAt = recoveryDueAt(ctx.now, blocks, body.check_date);
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.unfit_recovery_action
       (store_id, snag_id, directed_to_user_id, action_text, check_date, due_at, blocks_next_fit_look, created_by, created_at)
     VALUES ($1::bigint, $2::uuid, $3::bigint, $4, $5::date, $6::timestamptz, $7::boolean, $8::bigint, $9::timestamptz)
     RETURNING id::text AS id, version`,
    [storeId, snag.id, body.directed_to_user_id, body.action_text, body.check_date ?? null, dueAt.toISOString(), blocks, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Direction could not be recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 5510,
    subjectTable: 'unfit_recovery_action',
    subjectId: str(inserted['id']),
    storeId,
    eventTypeCode: EVT_GOLIVE,
    after: { recovery_action_id: str(inserted['id']), is_blocking: blocks },
  });
  return {
    httpStatus: 201,
    data: { recovery_action_id: str(inserted['id']), status: await codePair(ctx.tx, 5510), due_at_utc: dueAt.toISOString(), version: asInt(inserted['version']) },
    receipt: receipt(auditId, asInt(inserted['version']), ctx.now, await holder(ctx.tx, 9002, body.directed_to_user_id, dueAt.toISOString())),
  };
}

// ---------------------------------------------------------------------------
// Screen 4: 5.3 guided walkthrough
// ---------------------------------------------------------------------------

function flagOn(name: string): boolean {
  const raw = (process.env[name] ?? '').trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'on' || raw === 'yes';
}

interface CaptureRow {
  readonly id: string;
  readonly version_no: number;
  readonly status_code: number;
  readonly video_file_id: string | null;
  readonly video_duration_sec: number | null;
  readonly render_deliverable_id: string;
  readonly captured_by: string;
  readonly captured_at: string | null;
  readonly watched_by: string | null;
  readonly watched_at: string | null;
  readonly version: number;
}

const CAPTURE_COLUMNS = `id::text AS id, version_no, status_code, video_file_id::text AS video_file_id, video_duration_sec,
  render_deliverable_id::text AS render_deliverable_id, captured_by::text AS captured_by, captured_at,
  proj_head_video_watched_by::text AS watched_by, proj_head_video_watched_at AS watched_at, version`;

function toCapture(r: Row): CaptureRow {
  return {
    id: str(r['id']),
    version_no: asInt(r['version_no']),
    status_code: asInt(r['status_code']),
    video_file_id: nstr(r['video_file_id']),
    video_duration_sec: r['video_duration_sec'] === null ? null : asInt(r['video_duration_sec']),
    render_deliverable_id: str(r['render_deliverable_id']),
    captured_by: str(r['captured_by']),
    captured_at: isoInstant(r['captured_at']),
    watched_by: nstr(r['watched_by']),
    watched_at: isoInstant(r['watched_at']),
    version: asInt(r['version']),
  };
}

async function latestCapture(tx: Queryable, storeId: string, lock: boolean): Promise<CaptureRow | null> {
  const r = await one(
    tx,
    `SELECT ${CAPTURE_COLUMNS} FROM tvastar.walkthrough_capture WHERE store_id = $1::bigint
      ORDER BY version_no DESC LIMIT 1${lock ? ' FOR UPDATE' : ''}`,
    [storeId],
  );
  return r ? toCapture(r) : null;
}

async function captureById(tx: Queryable, storeId: string, captureId: string, lock: boolean): Promise<CaptureRow> {
  const r = await one(
    tx,
    `SELECT ${CAPTURE_COLUMNS} FROM tvastar.walkthrough_capture WHERE id = $1::bigint AND store_id = $2::bigint${lock ? ' FOR UPDATE' : ''}`,
    [captureId, storeId],
  );
  if (!r) notFound('Walkthrough capture');
  return toCapture(r);
}

interface RenderView {
  readonly key: string;
  readonly label: string;
  readonly fileId: string;
  readonly sort: number;
}

async function approvedRender(tx: Queryable, storeId: string): Promise<{ id: string; fileId: string | null } | null> {
  const r = await one(
    tx,
    `SELECT id::text AS id, file_id::text AS file_id FROM tvastar.design_deliverable
      WHERE store_id = $1::bigint AND deliverable_kind_code = 9747 AND status_code = 2004
      ORDER BY version_no DESC LIMIT 1`,
    [storeId],
  );
  return r ? { id: str(r['id']), fileId: nstr(r['file_id']) } : null;
}

/** Approved 3D views = render files linked to the deliverable; otherwise the deliverable's own file is the single view. */
async function renderViews(tx: Queryable, storeId: string, render: { id: string; fileId: string | null }): Promise<RenderView[]> {
  const links = await rows(
    tx,
    `SELECT DISTINCT ON (file_id) file_id::text AS file_id, id FROM tvastar.store_file_link
      WHERE store_id = $1::bigint AND subject_table = 'design_deliverable' AND subject_id = $2
      ORDER BY file_id, id`,
    [storeId, render.id],
  );
  const ordered = [...links].sort((a, b) => asInt(a['id']) - asInt(b['id']));
  if (ordered.length > 0) {
    return ordered.map((l, i) => ({ key: `view_${i + 1}`, label: `3D view ${i + 1}`, fileId: str(l['file_id']), sort: i + 1 }));
  }
  return render.fileId === null ? [] : [{ key: 'view_1', label: '3D view 1', fileId: render.fileId, sort: 1 }];
}

async function pairRows(tx: Queryable, captureId: string): Promise<Row[]> {
  return rows(
    tx,
    `SELECT id::text AS id, view_key, view_label, sort_order, render_file_id::text AS render_file_id,
            site_photo_file_id::text AS site_photo_file_id, reused_from_source, pair_status_code, ai_comment_text,
            clearance_kind_code, clearance_note, rectified_photo_file_id::text AS rectified_photo_file_id,
            design_deviation_id::text AS design_deviation_id, cleared_at, version
       FROM tvastar.walkthrough_photo_pair WHERE walkthrough_capture_id = $1::bigint ORDER BY sort_order ASC`,
    [captureId],
  );
}

async function pairDto(tx: Queryable, p: Row): Promise<Dict> {
  const status = asInt(p['pair_status_code']);
  return {
    id: str(p['id']),
    view_key: str(p['view_key']),
    view_label: str(p['view_label']),
    sort_order: asInt(p['sort_order']),
    render_file: await fileSummaryById(tx, p['render_file_id']),
    site_photo: await fileSummaryById(tx, p['site_photo_file_id']),
    reused_from_source: p['reused_from_source'] === true,
    pair_status: await codePair(tx, status),
    ai_comment_text: nstr(p['ai_comment_text']),
    clearance_kind_code: p['clearance_kind_code'] === null ? null : asInt(p['clearance_kind_code']),
    cleared_at_utc: isoInstant(p['cleared_at']),
    version: asInt(p['version']),
  };
}

function captureProgress(cap: CaptureRow | null, pairs: readonly Row[]): { missingVideo: boolean; missingViewKeys: string[] } {
  return {
    missingVideo: cap === null || cap.video_file_id === null,
    missingViewKeys: pairs.filter((p) => p['site_photo_file_id'] === null).map((p) => str(p['view_key'])),
  };
}

async function mutationResponse(ctx: Ch5Ctx, captureId: string, storeId: string, routed: string): Promise<Dict> {
  const cap = await captureById(ctx.tx, storeId, captureId, false);
  const pairs = await pairRows(ctx.tx, captureId);
  const prog = captureProgress(cap, pairs);
  return {
    capture_id: cap.id,
    status_code: cap.status_code,
    status_alias: await fetchStateAlias(ctx.tx, cap.status_code),
    auto_routed_to: routed,
    missing_video: prog.missingVideo,
    missing_view_keys: prog.missingViewKeys,
    version: cap.version,
  };
}

async function ensureWalkthroughDraft(ctx: Ch5Ctx, store: StoreRow): Promise<{ cap: CaptureRow; created: boolean }> {
  assertAction(ctx.identity, 'ch5.walkthrough.sub');
  assertStorePm(ctx.identity, store);
  const existing = await latestCapture(ctx.tx, store.id, true);
  if (existing) return { cap: existing, created: false };
  const render = await approvedRender(ctx.tx, store.id);
  if (!render) {
    guardFailed('ch5_walkthrough_render_missing', 'design_deliverable', null, 'An approved 3D render (2004) is required before walkthrough capture.');
  }
  const views = await renderViews(ctx.tx, store.id, render);
  if (views.length === 0) guardFailed('ch5_walkthrough_render_missing', 'design_deliverable', render.id, 'The approved 3D render has no views.');
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.walkthrough_capture (store_id, version_no, status_code, render_deliverable_id, captured_by, server_received_at)
     VALUES ($1::bigint, 1, 5310, $2::bigint, $3::bigint, $4::timestamptz) RETURNING ${CAPTURE_COLUMNS}`,
    [store.id, render.id, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Walkthrough could not be opened.');
  const cap = toCapture(inserted);
  await move(ctx, {
    fromCode: 0,
    toCode: 5310,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    storeId: store.id,
    eventTypeCode: EVT_WALK,
    after: { view_count: views.length },
  });
  for (const v of views) {
    await ctx.tx.query(
      `INSERT INTO tvastar.walkthrough_photo_pair (store_id, walkthrough_capture_id, view_key, view_label, sort_order, render_file_id, pair_status_code)
       VALUES ($1::bigint, $2::bigint, $3, $4, $5::integer, $6::uuid, 5410)`,
      [store.id, cap.id, v.key, v.label, v.sort, v.fileId],
    );
  }
  return { cap, created: true };
}

export async function getWalkthroughScreen(ctx: Ch5Ctx, storeId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const cap = await latestCapture(ctx.tx, storeId, false);
  const render = await approvedRender(ctx.tx, storeId);
  const ready = await loadReadiness(ctx.tx, storeId);
  let pairs: Dict[] = [];
  let pairSource: Row[] = [];
  if (cap) {
    pairSource = await pairRows(ctx.tx, cap.id);
    pairs = await Promise.all(pairSource.map((p) => pairDto(ctx.tx, p)));
  } else if (render) {
    const views = await renderViews(ctx.tx, storeId, render);
    pairs = await Promise.all(
      views.map(async (v) => ({
        id: null,
        view_key: v.key,
        view_label: v.label,
        sort_order: v.sort,
        render_file: await fileSummaryById(ctx.tx, v.fileId),
        site_photo: null,
        reused_from_source: false,
        pair_status: await codePair(ctx.tx, 5410),
        version: 0,
      })),
    );
  }
  const prog = captureProgress(cap, pairSource);
  const reusable = await rows(
    ctx.tx,
    `SELECT DISTINCT fb.id::text AS file_id, fb.received_at
       FROM tvastar.file_blob fb JOIN tvastar.store_file_link sfl ON sfl.file_id = fb.id
      WHERE fb.store_id = $1::bigint AND fb.capture_source_code = 9301 AND fb.mime LIKE 'image/%'
        AND sfl.artifact_kind_code IN (9348, 9349, 9351, 9352, 9327)
      ORDER BY fb.received_at DESC LIMIT 60`,
    [storeId],
  );
  const points =
    cap === null
      ? []
      : await rows(
          ctx.tx,
          `SELECT rp.id::text AS id, rp.approval_turn_id::text AS approval_turn_id, rp.part_ref, rp.point_text,
                  rp.requires_new_photo, rp.raised_by::text AS raised_by, u.display_name AS raised_by_name, rp.raised_at,
                  rp.reply_text, rp.reply_file_id::text AS reply_file_id, rp.replied_by::text AS replied_by,
                  rp.replied_at, rp.resolved_at
             FROM tvastar.revision_point rp JOIN tvastar.app_user u ON u.id = rp.raised_by
            WHERE rp.store_id = $1::bigint AND rp.subject_table = 'walkthrough_capture' AND rp.subject_id = $2
              AND rp.resolved_at IS NULL ORDER BY rp.id`,
          [storeId, cap.id],
        );
  return {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    capture_id: cap?.id ?? null,
    version: cap?.version ?? 0,
    status: cap ? await codePair(ctx.tx, cap.status_code) : null,
    render_deliverable_missing: render === null && cap === null,
    video_file: cap ? await fileSummaryById(ctx.tx, cap.video_file_id) : null,
    video_duration_sec: cap?.video_duration_sec ?? null,
    pairs,
    missing_video: prog.missingVideo,
    missing_view_keys: cap ? prog.missingViewKeys : pairs.map((p) => str(p['view_key'])),
    reusable_photos: reusable.map((r) => ({ file_id: str(r['file_id']), received_at_utc: isoInstant(r['received_at']) })),
    revision_points: await Promise.all(points.map((p) => revisionPointDto(ctx.tx, p))),
    waiting_on: {
      admin_takeover: !ready.adminComplete,
      retail_takeover: !ready.retailComplete,
    },
    can_edit: hasAction(ctx.identity, 'ch5.walkthrough.sub') && store.pm_user_id === ctx.identity.userId,
  };
}

async function autoRouteWalkthrough(ctx: Ch5Ctx, store: StoreRow, captureId: string): Promise<string> {
  const cap = await captureById(ctx.tx, store.id, captureId, true);
  if (cap.status_code !== 5310) return 'none';
  const pairs = await pairRows(ctx.tx, captureId);
  const prog = captureProgress(cap, pairs);
  if (prog.missingVideo || prog.missingViewKeys.length > 0 || pairs.length === 0) return 'none';
  await move(ctx, {
    fromCode: 5310,
    toCode: 5320,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    storeId: store.id,
    eventTypeCode: EVT_WALK,
    after: { view_count: pairs.length },
  });
  await ctx.tx.query(
    `UPDATE tvastar.walkthrough_capture SET status_code = 5320, version = version + 1 WHERE id = $1::bigint`,
    [cap.id],
  );
  await completeTasks(ctx, store.id, '5.3');
  if (flagOn('FEATURE_CH5_DESIGN_CHECK_R3')) return 'design_check_5_4';
  return (await tryOpenVirtualSignoff(ctx, store)) ? 'virtual_signoff_5_5' : 'waiting_for_takeovers';
}

function assertVideoFile(f: FileRow, durationSec: number): void {
  if (f.mime !== 'video/mp4' && f.mime !== 'video/quicktime' && f.mime !== 'video/webm') {
    throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Walkthrough video must be MP4, QuickTime, or WebM.', {
      details: { file_cap: { max_bytes: MAX_VIDEO_BYTES, actual_bytes: f.size_bytes, file_kind: 'walkthrough_video' } },
    });
  }
  if (f.size_bytes > MAX_VIDEO_BYTES) {
    throw new AppError('PAYLOAD_TOO_LARGE', 'Walkthrough video is over the size cap.', {
      details: { file_cap: { max_bytes: MAX_VIDEO_BYTES, actual_bytes: f.size_bytes, file_kind: 'walkthrough_video' } },
    });
  }
  if (f.captured_at === null || (f.gps_lat_e6 === null) !== (f.gps_lng_e6 === null)) {
    cameraRequired('Camera proof (capture time and GPS or verified indoor signal timeout) is required for the walkthrough video.');
  }
  if (durationSec < 5 || durationSec > 60) {
    fieldError('video_duration_sec', 'out_of_range', 'Walkthrough video must be 5 to 60 seconds.');
  }
}

export async function attachWalkthroughVideo(
  ctx: Ch5Ctx,
  storeId: string,
  body: { file_id: string; video_duration_sec: number; captured_at_utc: string; expected_version?: number | undefined },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const { cap, created } = await ensureWalkthroughDraft(ctx, store);
  if (!created && body.expected_version !== undefined && body.expected_version >= 1 && body.expected_version !== cap.version) {
    versionConflict(cap.version, cap.status_code);
  }
  if (cap.status_code !== 5310 && cap.status_code !== 5330) {
    guardFailed('ch5_walkthrough_capture_open', 'walkthrough_capture', cap.id, 'Walkthrough capture is no longer open for new video.');
  }
  const file = await requireCameraFile(ctx.tx, body.file_id, storeId);
  assertVideoFile(file, body.video_duration_sec);
  await ctx.tx.query(
    `UPDATE tvastar.walkthrough_capture
        SET video_file_id = $2::uuid, video_duration_sec = $3::smallint, captured_at = $4::timestamptz,
            server_received_at = $5::timestamptz, proj_head_video_watched_by = NULL, proj_head_video_watched_at = NULL,
            version = version + 1
      WHERE id = $1::bigint`,
    [cap.id, file.id, body.video_duration_sec, body.captured_at_utc, ctx.now.toISOString()],
  );
  await linkFile(ctx, { fileId: file.id, storeId, kind: 9326, table: 'walkthrough_capture', subjectId: cap.id });
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    after: { file_id: file.id, artifact_kind_code: 9326 },
  });
  const routed = cap.status_code === 5310 ? await autoRouteWalkthrough(ctx, store, cap.id) : 'none';
  const data = await mutationResponse(ctx, cap.id, storeId, routed);
  return { data, receipt: receipt(auditId, asInt(data['version']), ctx.now, null) };
}

export async function attachWalkthroughPairPhoto(
  ctx: Ch5Ctx,
  storeId: string,
  viewKey: string,
  body: { file_id: string; reused: boolean; captured_at_utc?: string | undefined; expected_pair_version?: number | undefined },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const { cap } = await ensureWalkthroughDraft(ctx, store);
  if (cap.status_code !== 5310 && cap.status_code !== 5330) {
    guardFailed('ch5_walkthrough_capture_open', 'walkthrough_capture', cap.id, 'Walkthrough photos can change only while capture is open (5310/5330).');
  }
  if (!body.reused && body.captured_at_utc === undefined) {
    fieldError('captured_at_utc', 'required_when_fresh', 'captured_at_utc is required for a fresh capture.');
  }
  const pair = await one(
    ctx.tx,
    `SELECT id::text AS id, pair_status_code, version FROM tvastar.walkthrough_photo_pair
      WHERE walkthrough_capture_id = $1::bigint AND view_key = $2 FOR UPDATE`,
    [cap.id, viewKey],
  );
  if (!pair) notFound('Walkthrough view');
  const pairVersion = asInt(pair['version']);
  if (body.expected_pair_version !== undefined && body.expected_pair_version >= 1 && body.expected_pair_version !== pairVersion) {
    versionConflict(pairVersion, asInt(pair['pair_status_code']));
  }
  const file = await requireCameraFile(ctx.tx, body.file_id, storeId, 'image/');
  const fromStatus = asInt(pair['pair_status_code']);
  if (fromStatus !== 5420) {
    // 5410|5450 -> 5420 only; 5430/5440/5460/5470 raise ILLEGAL_TRANSITION from the state_transition table (E12).
    await move(ctx, {
      fromCode: fromStatus,
      toCode: 5420,
      subjectTable: 'walkthrough_photo_pair',
      subjectId: str(pair['id']),
      storeId,
      eventTypeCode: EVT_WALK,
      after: { view_count: 1 },
    });
  }
  await ctx.tx.query(
    `UPDATE tvastar.walkthrough_photo_pair
        SET site_photo_file_id = $2::uuid, reused_from_source = $3::boolean, pair_status_code = 5420, version = version + 1
      WHERE id = $1::uuid`,
    [str(pair['id']), file.id, body.reused],
  );
  await linkFile(ctx, { fileId: file.id, storeId, kind: 9327, table: 'walkthrough_photo_pair', subjectId: str(pair['id']) });
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'walkthrough_photo_pair',
    subjectId: str(pair['id']),
    after: { file_id: file.id, artifact_kind_code: 9327 },
  });
  await ctx.tx.query(`UPDATE tvastar.walkthrough_capture SET version = version + 1 WHERE id = $1::bigint`, [cap.id]);
  const routed = cap.status_code === 5310 ? await autoRouteWalkthrough(ctx, store, cap.id) : 'none';
  const data = await mutationResponse(ctx, cap.id, storeId, routed);
  return { data, receipt: receipt(auditId, asInt(data['version']), ctx.now, null) };
}

export async function replyToWalkthroughRevision(
  ctx: Ch5Ctx,
  storeId: string,
  pointId: string,
  body: { reply_text?: string | null | undefined; reply_file_id?: string | null | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.walkthrough.sub');
  const store = await readStore(ctx.tx, storeId, false);
  assertStorePm(ctx.identity, store);
  if (!body.reply_text && !body.reply_file_id) fieldError('reply_text', 'reply_required', 'Reply with text, a file, or both (DM-W32).');
  const cap = await latestCapture(ctx.tx, storeId, false);
  if (!cap) notFound('Walkthrough capture');
  if (body.reply_file_id) {
    await requireCameraFile(ctx.tx, body.reply_file_id, storeId);
    await linkFile(ctx, { fileId: body.reply_file_id, storeId, kind: 9327, table: 'revision_point', subjectId: pointId });
  }
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.revision_point
        SET reply_text = $3, reply_file_id = $4::uuid, replied_by = $5::bigint, replied_at = $6::timestamptz, version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND subject_table = 'walkthrough_capture' AND subject_id = $7
        AND resolved_at IS NULL RETURNING id::text AS id, version`,
    [pointId, storeId, body.reply_text ?? null, body.reply_file_id ?? null, ctx.identity.userId, ctx.now.toISOString(), cap.id],
  );
  if (!updated) notFound('Open revision point');
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'revision_point',
    subjectId: str(updated['id']),
    after: { capture_id: cap.id, has_reply_file: body.reply_file_id != null },
  });
  return {
    data: { revision_point_id: str(updated['id']), replied_at_utc: ctx.now.toISOString(), version: asInt(updated['version']) },
    receipt: receipt(auditId, asInt(updated['version']), ctx.now, null),
  };
}

export async function resubmitWalkthrough(
  ctx: Ch5Ctx,
  storeId: string,
  body: { expected_version: number },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.walkthrough.sub');
  const store = await readStore(ctx.tx, storeId, true);
  assertStorePm(ctx.identity, store);
  const cap = await latestCapture(ctx.tx, storeId, true);
  if (!cap) notFound('Walkthrough capture');
  if (body.expected_version !== cap.version) versionConflict(cap.version, cap.status_code);
  const open = await rows(
    ctx.tx,
    `SELECT id, replied_at FROM tvastar.revision_point
      WHERE store_id = $1::bigint AND subject_table = 'walkthrough_capture' AND subject_id = $2 AND resolved_at IS NULL`,
    [storeId, cap.id],
  );
  if (open.some((p) => p['replied_at'] === null)) {
    guardFailed('ch5_walkthrough_resubmit', 'walkthrough_capture', cap.id, 'Reply to every open revision point before resubmitting (DM-W32).');
  }
  const auditId = await move(ctx, {
    fromCode: 5330,
    toCode: 5320,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    storeId,
    eventTypeCode: EVT_WALK,
    after: { capture_version: cap.version + 1 },
  });
  await ctx.tx.query(`UPDATE tvastar.walkthrough_capture SET status_code = 5320, version = version + 1 WHERE id = $1::bigint`, [cap.id]);
  await ctx.tx.query(
    `UPDATE tvastar.revision_point SET resolved_at = $3::timestamptz, version = version + 1
      WHERE store_id = $1::bigint AND subject_table = 'walkthrough_capture' AND subject_id = $2 AND resolved_at IS NULL`,
    [storeId, cap.id, ctx.now.toISOString()],
  );
  // DM-W31: partial re-review — a new cycle opens turns ONLY for roles whose latest turn was returned (1103).
  const returned = await latestTurnsByRole(ctx.tx, storeId, cap.id);
  const roles = [...returned.entries()].filter(([, t]) => t.status_code === 1103).map(([role]) => role);
  let routed = 'waiting_for_takeovers';
  if (roles.length > 0) {
    await openSignoffCycle(ctx, store, cap, roles);
    routed = 'virtual_signoff_5_5';
  }
  const data = await mutationResponse(ctx, cap.id, storeId, routed);
  return { data, receipt: receipt(auditId, asInt(data['version']), ctx.now, null) };
}

// ---------------------------------------------------------------------------
// Screen 5: 5.4 AI design check (Release 3, flag-gated; AI itself runs in the worker — A1)
// ---------------------------------------------------------------------------

export async function getDesignCheckScreen(ctx: Ch5Ctx, storeId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const cap = await latestCapture(ctx.tx, storeId, false);
  const pairs = cap ? await pairRows(ctx.tx, cap.id) : [];
  return {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    r3_enabled: flagOn('FEATURE_CH5_DESIGN_CHECK_R3'),
    capture_id: cap?.id ?? null,
    capture_version: cap?.version ?? 0,
    ai_budget_paused: await aiBudgetPaused(ctx.tx, ctx.now),
    pairs: await Promise.all(pairs.map((p) => pairDto(ctx.tx, p))),
    all_pairs_cleared: pairs.length > 0 && pairs.every((p) => [5430, 5460, 5470].includes(asInt(p['pair_status_code']))),
  };
}

function assertDesignCheckPm(ctx: Ch5Ctx, store: StoreRow): void {
  assertAction(ctx.identity, 'ch5.design_chk.clear');
  assertStorePm(ctx.identity, store);
}

export async function triggerDesignCheckRun(
  ctx: Ch5Ctx,
  storeId: string,
  body: { capture_id: string; pair_ids?: string[] | undefined },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, false);
  assertDesignCheckPm(ctx, store);
  if (!flagOn('FEATURE_CH5_DESIGN_CHECK_R3')) {
    guardFailed('feature_flag_disabled', 'walkthrough_capture', body.capture_id, 'AI design check (Release 3) is not enabled.');
  }
  const cap = await captureById(ctx.tx, storeId, body.capture_id, false);
  const pairs = (await pairRows(ctx.tx, cap.id)).filter((p) => body.pair_ids === undefined || body.pair_ids.includes(str(p['id'])));
  const eligible = pairs.filter((p) => asInt(p['pair_status_code']) === 5420);
  const paused = await aiBudgetPaused(ctx.tx, ctx.now);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    after: { row_count: paused ? 0 : eligible.length },
    reasonCode: paused ? 'ai_budget_paused' : 'design_check_queued',
  });
  return {
    data: {
      capture_id: cap.id,
      queued_pair_count: paused ? 0 : eligible.length,
      ai_budget_paused: paused,
      manual_path_available: true,
    },
    receipt: receipt(auditId, cap.version, ctx.now, null),
  };
}

async function loadPairForUpdate(ctx: Ch5Ctx, storeId: string, pairId: string): Promise<{ pair: Row; cap: CaptureRow }> {
  const pair = await one(
    ctx.tx,
    `SELECT id::text AS id, walkthrough_capture_id::text AS capture_id, pair_status_code, version
       FROM tvastar.walkthrough_photo_pair WHERE id = $1::uuid AND store_id = $2::bigint FOR UPDATE`,
    [pairId, storeId],
  );
  if (!pair) notFound('Walkthrough view');
  const cap = await captureById(ctx.tx, storeId, str(pair['capture_id']), false);
  return { pair, cap };
}

async function applyClearance(
  ctx: Ch5Ctx,
  storeId: string,
  payload: Dict,
): Promise<{ kind: number; note: string | null; rectified: string | null; deviationId: string | null }> {
  const kind = asInt(payload['clearance_kind_code']);
  if (kind === 9505) {
    const photo = str(payload['rectified_photo_file_id']);
    await requireCameraFile(ctx.tx, photo, storeId, 'image/');
    return { kind, note: nstr(payload['clearance_note']), rectified: photo, deviationId: null };
  }
  if (kind === 9506) return { kind, note: str(payload['clearance_note']), rectified: null, deviationId: null };
  if (kind === 9507) {
    const dev = await one(
      ctx.tx,
      `INSERT INTO tvastar.design_deviation (store_id, requested_by, requested_by_role_code, requested_at, description, affected_drawing_refs, days_delta)
       VALUES ($1::bigint, $2::bigint, 9002, $3::timestamptz, $4, $5, $6::smallint) RETURNING id::text AS id`,
      [storeId, ctx.identity.userId, ctx.now.toISOString(), str(payload['deviation_description']), str(payload['affected_drawing_refs']), asInt(payload['days_delta'])],
    );
    if (!dev) throw new AppError('NOT_FOUND', 'Deviation could not be recorded.');
    try {
      await ctx.tx.query('SAVEPOINT ch5_deviation_commercial');
      await ctx.tx.query(
        `INSERT INTO tvastar.design_deviation_commercial (design_deviation_id, store_id, cost_delta_paise, currency_code, assessed_by, assessed_at)
         VALUES ($1::bigint, $2::bigint, $3::bigint, $4, $5::bigint, $6::timestamptz)`,
        [dev['id'], storeId, str(payload['cost_delta_paise']), str(payload['currency_code']), ctx.identity.userId, ctx.now.toISOString()],
      );
      await ctx.tx.query('RELEASE SAVEPOINT ch5_deviation_commercial');
    } catch (err) {
      await ctx.tx.query('ROLLBACK TO SAVEPOINT ch5_deviation_commercial');
      if ((err as { code?: string }).code === '42501') {
        throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role cannot record the commercial cost of a deviation.');
      }
      throw err;
    }
    return { kind, note: nstr(payload['clearance_note']), rectified: null, deviationId: str(dev['id']) };
  }
  fieldError('clearance_kind_code', 'unknown_kind', 'Unknown clearance kind.');
}

async function afterPairCleared(ctx: Ch5Ctx, store: StoreRow, capId: string): Promise<{ allCleared: boolean; opened: boolean }> {
  const pairs = await pairRows(ctx.tx, capId);
  const allCleared = pairs.length > 0 && pairs.every((p) => [5430, 5460, 5470].includes(asInt(p['pair_status_code'])));
  const cap = await captureById(ctx.tx, store.id, capId, false);
  const opened = allCleared && cap.status_code === 5320 ? await tryOpenVirtualSignoff(ctx, store) : false;
  return { allCleared, opened };
}

export async function clearDesignCheckPair(
  ctx: Ch5Ctx,
  storeId: string,
  pairId: string,
  body: { expected_version: number; payload: Dict },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  assertDesignCheckPm(ctx, store);
  const { pair, cap } = await loadPairForUpdate(ctx, storeId, pairId);
  if (body.expected_version !== asInt(pair['version'])) versionConflict(asInt(pair['version']), asInt(pair['pair_status_code']));
  const auditId = await move(ctx, {
    fromCode: asInt(pair['pair_status_code']),
    toCode: 5470,
    subjectTable: 'walkthrough_photo_pair',
    subjectId: pairId,
    storeId,
    eventTypeCode: EVT_WALK,
    after: { capture_id: cap.id },
  });
  const c = await applyClearance(ctx, storeId, body.payload);
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.walkthrough_photo_pair
        SET pair_status_code = 5470, clearance_kind_code = $2::smallint, clearance_note = $3,
            rectified_photo_file_id = $4::uuid, design_deviation_id = $5::bigint,
            cleared_by = $6::bigint, cleared_at = $7::timestamptz, version = version + 1
      WHERE id = $1::uuid RETURNING version`,
    [pairId, c.kind, c.note, c.rectified, c.deviationId, ctx.identity.userId, ctx.now.toISOString()],
  );
  const after = await afterPairCleared(ctx, store, cap.id);
  return {
    data: {
      pair_id: pairId,
      pair_status_code: 5470,
      pair_status_alias: await fetchStateAlias(ctx.tx, 5470),
      design_deviation_id: c.deviationId,
      all_pairs_cleared: after.allCleared,
      virtual_signoff_opened: after.opened,
      version: asInt(updated?.['version']),
    },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

export async function recordManualDesignVerdict(
  ctx: Ch5Ctx,
  storeId: string,
  pairId: string,
  body: { expected_version: number; verdict: 'clean' | 'issue_cleared'; note: string; clearance?: Dict | undefined },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  assertDesignCheckPm(ctx, store);
  const { pair, cap } = await loadPairForUpdate(ctx, storeId, pairId);
  const from = asInt(pair['pair_status_code']);
  if (body.expected_version !== asInt(pair['version'])) versionConflict(asInt(pair['version']), from);
  if (from === 5420 && flagOn('FEATURE_CH5_DESIGN_CHECK_R3') && !(await aiBudgetPaused(ctx.tx, ctx.now))) {
    guardFailed('ch5_design_check_manual', 'walkthrough_photo_pair', pairId, 'The AI check is still pending; manual verdict is allowed once it fails or the AI budget is paused.');
  }
  const toCode = body.verdict === 'clean' ? 5460 : 5470;
  if (toCode === 5470 && body.clearance === undefined) {
    fieldError('clearance', 'required_for_issue_cleared', 'A clearance payload is required when an issue is cleared.');
  }
  const auditId = await move(ctx, {
    fromCode: from,
    toCode,
    subjectTable: 'walkthrough_photo_pair',
    subjectId: pairId,
    storeId,
    eventTypeCode: EVT_WALK,
    after: { capture_id: cap.id },
  });
  const c = toCode === 5470 && body.clearance ? await applyClearance(ctx, storeId, body.clearance) : null;
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.walkthrough_photo_pair
        SET pair_status_code = $2::smallint, manual_compared_by = $3::bigint, manual_compared_at = $4::timestamptz,
            clearance_kind_code = $5::smallint, clearance_note = $6, rectified_photo_file_id = $7::uuid,
            design_deviation_id = $8::bigint, cleared_by = $9::bigint, cleared_at = $10::timestamptz, version = version + 1
      WHERE id = $1::uuid RETURNING version`,
    [
      pairId,
      toCode,
      ctx.identity.userId,
      ctx.now.toISOString(),
      c?.kind ?? null,
      c?.note ?? body.note,
      c?.rectified ?? null,
      c?.deviationId ?? null,
      toCode === 5470 ? ctx.identity.userId : null,
      toCode === 5470 ? ctx.now.toISOString() : null,
    ],
  );
  const after = await afterPairCleared(ctx, store, cap.id);
  return {
    data: {
      pair_id: pairId,
      pair_status_code: toCode,
      pair_status_alias: await fetchStateAlias(ctx.tx, toCode),
      design_deviation_id: c?.deviationId ?? null,
      all_pairs_cleared: after.allCleared,
      virtual_signoff_opened: after.opened,
      version: asInt(updated?.['version']),
    },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

// ---------------------------------------------------------------------------
// Screen 6: 5.5 virtual sign-off (approval_cycle kind 9777)
// ---------------------------------------------------------------------------

const SIGNOFF_ROLES: readonly number[] = [9003, 9016, 9006];
const PROJ_HEAD_ROLE = 9003;

interface TurnSnapshot {
  readonly id: string;
  readonly status_code: number;
  readonly cycle_no: number;
}

async function latestTurnsByRole(tx: Queryable, storeId: string, captureId: string): Promise<Map<number, TurnSnapshot>> {
  const list = await rows(
    tx,
    `SELECT t.id::text AS id, t.approver_role_code, t.status_code, c.cycle_no
       FROM tvastar.approval_turn t JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
      WHERE c.store_id = $1::bigint AND c.kind_code = 9777 AND c.subject_id = $2::bigint
      ORDER BY c.cycle_no ASC, t.id ASC`,
    [storeId, captureId],
  );
  const map = new Map<number, TurnSnapshot>();
  for (const r of list) {
    map.set(asInt(r['approver_role_code']), { id: str(r['id']), status_code: asInt(r['status_code']), cycle_no: asInt(r['cycle_no']) });
  }
  return map;
}

async function openSignoffCycle(ctx: Ch5Ctx, store: StoreRow, cap: CaptureRow, roles: readonly number[]): Promise<string> {
  const next = await one(
    ctx.tx,
    `SELECT coalesce(max(cycle_no), 0) + 1 AS n FROM tvastar.approval_cycle WHERE store_id = $1::bigint AND kind_code = 9777 AND subject_id = $2::bigint`,
    [store.id, cap.id],
  );
  const cycleNo = asInt(next?.['n']);
  const cycle = await one(
    ctx.tx,
    `INSERT INTO tvastar.approval_cycle (store_id, kind_code, subject_table, subject_id, subject_version, cycle_no, round_no, opened_at)
     VALUES ($1::bigint, 9777, 'walkthrough_capture', $2::bigint, $3::integer, $4::integer, $5::smallint, $6::timestamptz)
     RETURNING id::text AS id`,
    [store.id, cap.id, cap.version, cycleNo, cycleNo, ctx.now.toISOString()],
  );
  if (!cycle) throw new AppError('NOT_FOUND', 'Sign-off cycle could not be opened.');
  const due = istDayEnd(todayIst(ctx.now));
  for (const role of roles) {
    const userId = await userForRole(ctx.tx, role);
    const turn = await one(
      ctx.tx,
      `INSERT INTO tvastar.approval_turn (approval_cycle_id, round_no, sequence_order, approver_role_code, assigned_user_id, status_code, due_at)
       VALUES ($1::bigint, $2::smallint, 1, $3::smallint, $4::bigint, 1101, $5::timestamptz) RETURNING id::text AS id`,
      [cycle['id'], cycleNo, role, userId, due.toISOString()],
    );
    if (turn) {
      await openTask(ctx, {
        storeId: store.id,
        stepKey: '5.5',
        screen: 's_ch5_virtual_signoff',
        ownerUserId: userId,
        dueAt: due,
        subjectTable: 'approval_turn',
        subjectId: str(turn['id']),
      });
    }
  }
  await stamp(ctx, {
    storeId: store.id,
    eventTypeCode: EVT_WALK,
    subjectTable: 'approval_cycle',
    subjectId: str(cycle['id']),
    after: { capture_id: cap.id, cycle_no: cycleNo, row_count: roles.length },
    reasonCode: 'signoff_opened',
  });
  return str(cycle['id']);
}

/** PRD L2184: 5.5 opens only once both takeovers are received and 5.3 is received (R3: every pair cleared). */
async function tryOpenVirtualSignoff(ctx: Ch5Ctx, store: StoreRow): Promise<boolean> {
  const ready = await loadReadiness(ctx.tx, store.id);
  if (!ready.adminComplete || !ready.retailComplete) return false;
  const cap = await latestCapture(ctx.tx, store.id, false);
  if (!cap || cap.status_code !== 5320) return false;
  if (flagOn('FEATURE_CH5_DESIGN_CHECK_R3')) {
    const pairs = await pairRows(ctx.tx, cap.id);
    if (!pairs.every((p) => [5430, 5460, 5470].includes(asInt(p['pair_status_code'])))) return false;
  }
  const any = await one(
    ctx.tx,
    `SELECT 1 FROM tvastar.approval_cycle WHERE store_id = $1::bigint AND kind_code = 9777 AND subject_id = $2::bigint LIMIT 1`,
    [store.id, cap.id],
  );
  if (any) return false;
  await openSignoffCycle(ctx, store, cap, SIGNOFF_ROLES);
  return true;
}

export async function getVirtualSignoffScreen(ctx: Ch5Ctx, storeId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const cap = await latestCapture(ctx.tx, storeId, false);
  const ready = await loadReadiness(ctx.tx, storeId);
  const turns =
    cap === null
      ? []
      : await rows(
          ctx.tx,
          `SELECT t.id::text AS id, t.approver_role_code, t.assigned_user_id::text AS assigned_user_id, t.status_code,
                  t.due_at, t.decided_at, t.version, c.cycle_no
             FROM tvastar.approval_turn t JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
            WHERE c.store_id = $1::bigint AND c.kind_code = 9777 AND c.subject_id = $2::bigint
            ORDER BY c.cycle_no DESC, t.id ASC`,
          [storeId, cap.id],
        );
  const points =
    cap === null
      ? []
      : await rows(
          ctx.tx,
          `SELECT rp.id::text AS id, rp.approval_turn_id::text AS approval_turn_id, rp.part_ref, rp.point_text,
                  rp.requires_new_photo, rp.raised_by::text AS raised_by, u.display_name AS raised_by_name, rp.raised_at,
                  rp.reply_text, rp.reply_file_id::text AS reply_file_id, rp.replied_by::text AS replied_by,
                  rp.replied_at, rp.resolved_at
             FROM tvastar.revision_point rp JOIN tvastar.app_user u ON u.id = rp.raised_by
            WHERE rp.store_id = $1::bigint AND rp.subject_table = 'walkthrough_capture' AND rp.subject_id = $2 ORDER BY rp.id`,
          [storeId, cap.id],
        );
  return {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    capture_id: cap?.id ?? null,
    capture_version: cap?.version ?? 0,
    capture_status: cap ? await codePair(ctx.tx, cap.status_code) : null,
    video_file: cap ? await fileSummaryById(ctx.tx, cap.video_file_id) : null,
    video_duration_sec: cap?.video_duration_sec ?? null,
    proj_head_video_watched_at_utc: cap?.watched_at ?? null,
    takeovers: { admin_received: ready.adminComplete, retail_received: ready.retailComplete },
    turns: await Promise.all(
      turns.map(async (t) => ({
        turn_id: str(t['id']),
        cycle_no: asInt(t['cycle_no']),
        approver_role: await codePair(ctx.tx, asInt(t['approver_role_code'])),
        assigned_user_id: nstr(t['assigned_user_id']),
        status: await codePair(ctx.tx, asInt(t['status_code'])),
        due_at_utc: isoInstant(t['due_at']),
        decided_at_utc: isoInstant(t['decided_at']),
        version: asInt(t['version']),
        is_mine: ctx.identity.roleCodes.includes(asInt(t['approver_role_code'])),
      })),
    ),
    revision_points: await Promise.all(points.map((p) => revisionPointDto(ctx.tx, p))),
  };
}

export async function startProjHeadVideoWatch(ctx: Ch5Ctx, storeId: string): Promise<WriteExecutionResult<Dict>> {
  if (!hasRole(ctx.identity, PROJ_HEAD_ROLE)) throw new AppError('FORBIDDEN_ROLE', 'Only the Project Head watches for sign-off.');
  await readStore(ctx.tx, storeId, false);
  const cap = await latestCapture(ctx.tx, storeId, false);
  if (!cap || cap.video_file_id === null || cap.status_code !== 5320) {
    guardFailed('ch5_vsignoff_video_watch', 'walkthrough_capture', cap?.id ?? null, 'No walkthrough video is waiting for sign-off.');
  }
  const watch = await one(
    ctx.tx,
    `INSERT INTO tvastar.walkthrough_video_watch (store_id, walkthrough_capture_id, viewer_user_id, file_id, started_at)
     VALUES ($1::bigint, $2::bigint, $3::bigint, $4::uuid, $5::timestamptz) RETURNING id::text AS id`,
    [storeId, cap.id, ctx.identity.userId, cap.video_file_id, ctx.now.toISOString()],
  );
  if (!watch) throw new AppError('NOT_FOUND', 'Watch session could not be started.');
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'walkthrough_video_watch',
    subjectId: str(watch['id']),
    after: { capture_id: cap.id },
    reasonCode: 'video_watch_started',
  });
  return {
    data: {
      watch_session_id: str(watch['id']),
      capture_id: cap.id,
      capture_version: cap.version,
      video_duration_sec: cap.video_duration_sec,
      stream_url: `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watch/${str(watch['id'])}/stream`,
    },
    receipt: receipt(auditId, cap.version, ctx.now, null),
  };
}

export async function recordVideoWatchBytesServed(
  ctx: Ch5Ctx,
  storeId: string,
  watchSessionId: string,
): Promise<{ mime: string; fileId: string; sha256: string }> {
  await readStore(ctx.tx, storeId, false);
  const w = await one(
    ctx.tx,
    `SELECT w.id::text AS id, w.viewer_user_id::text AS viewer, fb.id::text AS file_id, fb.mime, fb.sha256, fb.size_bytes
       FROM tvastar.walkthrough_video_watch w JOIN tvastar.file_blob fb ON fb.id = w.file_id
      WHERE w.id = $1::uuid AND w.store_id = $2::bigint FOR UPDATE OF w`,
    [watchSessionId, storeId],
  );
  if (!w) notFound('Watch session');
  if (str(w['viewer']) !== ctx.identity.userId) throw new AppError('FORBIDDEN_SCOPE', 'This watch session belongs to another user.');
  await ctx.tx.query(
    `UPDATE tvastar.walkthrough_video_watch
        SET bytes_served_at = coalesce(bytes_served_at, $2::timestamptz), bytes_served_total = bytes_served_total + $3::bigint
      WHERE id = $1::uuid`,
    [watchSessionId, ctx.now.toISOString(), asInt(w['size_bytes'])],
  );
  return { mime: str(w['mime']), fileId: str(w['file_id']), sha256: str(w['sha256']) };
}

export async function completeProjHeadVideoWatch(
  ctx: Ch5Ctx,
  storeId: string,
  body: { capture_id: string; watch_session_id: string; max_position_sec: number; expected_capture_version: number },
): Promise<WriteExecutionResult<Dict>> {
  if (!hasRole(ctx.identity, PROJ_HEAD_ROLE)) throw new AppError('FORBIDDEN_ROLE', 'Only the Project Head watches for sign-off.');
  await readStore(ctx.tx, storeId, false);
  const cap = await captureById(ctx.tx, storeId, body.capture_id, true);
  if (body.expected_capture_version !== cap.version) versionConflict(cap.version, cap.status_code);
  const w = await one(
    ctx.tx,
    `SELECT viewer_user_id::text AS viewer, walkthrough_capture_id::text AS capture_id, file_id::text AS file_id,
            bytes_served_at, completed_at
       FROM tvastar.walkthrough_video_watch WHERE id = $1::uuid AND store_id = $2::bigint FOR UPDATE`,
    [body.watch_session_id, storeId],
  );
  if (!w || str(w['capture_id']) !== cap.id) notFound('Watch session');
  if (str(w['viewer']) !== ctx.identity.userId) throw new AppError('FORBIDDEN_SCOPE', 'This watch session belongs to another user.');
  if (str(w['file_id']) !== cap.video_file_id) {
    guardFailed('ch5_vsignoff_video_watch', 'walkthrough_capture', cap.id, 'The walkthrough video changed; watch it again (DM-W136).');
  }
  if (w['bytes_served_at'] === null) {
    guardFailed('ch5_vsignoff_video_watch', 'walkthrough_capture', cap.id, 'The server has not streamed the video to you yet (DM-W136).');
  }
  const duration = cap.video_duration_sec ?? 0;
  if (body.max_position_sec < duration - 1) {
    guardFailed('ch5_vsignoff_video_watch', 'walkthrough_capture', cap.id, 'Watch the whole walkthrough video before sign-off (DM-W136).');
  }
  await ctx.tx.query(`UPDATE tvastar.walkthrough_video_watch SET completed_at = $2::timestamptz WHERE id = $1::uuid`, [
    body.watch_session_id,
    ctx.now.toISOString(),
  ]);
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.walkthrough_capture
        SET proj_head_video_watched_by = $2::bigint, proj_head_video_watched_at = $3::timestamptz, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [cap.id, ctx.identity.userId, ctx.now.toISOString()],
  );
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_WALK,
    subjectTable: 'walkthrough_capture',
    subjectId: cap.id,
    after: { capture_id: cap.id, has_video_watched: true },
    reasonCode: 'video_watched',
  });
  return {
    data: { capture_id: cap.id, watched_at_utc: ctx.now.toISOString(), version: asInt(updated?.['version']) },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

export async function decideVirtualSignoffTurn(
  ctx: Ch5Ctx,
  storeId: string,
  turnId: string,
  body: { to_code: 1102 | 1103; expected_version: number; payload: Dict },
): Promise<WriteExecutionResult<Dict>> {
  const store = await readStore(ctx.tx, storeId, true);
  const turn = await one(
    ctx.tx,
    `SELECT t.id::text AS id, t.approver_role_code, t.status_code, t.version, c.id::text AS cycle_id,
            c.subject_id::text AS capture_id, c.cycle_no
       FROM tvastar.approval_turn t JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
      WHERE t.id = $1::bigint AND c.store_id = $2::bigint AND c.kind_code = 9777 FOR UPDATE OF t`,
    [turnId, storeId],
  );
  if (!turn) notFound('Sign-off turn');
  const approverRole = asInt(turn['approver_role_code']);
  if (!hasRole(ctx.identity, approverRole)) throw new AppError('FORBIDDEN_ROLE', 'You do not hold this approver role.');
  if (asInt(turn['status_code']) !== 1101) {
    await move(ctx, { fromCode: asInt(turn['status_code']), toCode: body.to_code, subjectTable: 'approval_turn', subjectId: turnId, storeId, eventTypeCode: EVT_TURN });
  }
  if (body.expected_version !== asInt(turn['version'])) versionConflict(asInt(turn['version']), asInt(turn['status_code']));
  if (body.payload['to_code'] !== body.to_code) fieldError('payload.to_code', 'mismatch', 'Payload to_code must match to_code.');
  const cap = await captureById(ctx.tx, storeId, str(turn['capture_id']), true);
  if (cap.status_code !== 5320) {
    guardFailed('ch5_vsignoff_approve', 'approval_turn', turnId, 'Sign-off decisions are open only while the walkthrough is received (5320).');
  }
  const nowIso = ctx.now.toISOString();
  let allApproved = false;
  let goLiveOpened = false;
  let auditId: string;
  let next: NextHolder | null = null;

  if (body.to_code === 1102) {
    if (approverRole === PROJ_HEAD_ROLE && cap.watched_at === null) {
      guardFailed('ch5_vsignoff_approve', 'approval_turn', turnId, 'The Project Head must watch the walkthrough video before approving (DM-W136).', PROJ_HEAD_ROLE);
    }
    auditId = await move(ctx, { fromCode: 1101, toCode: 1102, subjectTable: 'approval_turn', subjectId: turnId, storeId, eventTypeCode: EVT_TURN, after: { approver_role_code: approverRole } });
    await ctx.tx.query(
      `UPDATE tvastar.approval_turn SET status_code = 1102, decided_by = $2::bigint, decided_at = $3::timestamptz, version = version + 1 WHERE id = $1::bigint`,
      [turnId, ctx.identity.userId, nowIso],
    );
    const latest = await latestTurnsByRole(ctx.tx, storeId, cap.id);
    allApproved = SIGNOFF_ROLES.every((role) => latest.get(role)?.status_code === 1102);
    if (allApproved) {
      auditId = await move(ctx, { fromCode: 5320, toCode: 5340, subjectTable: 'walkthrough_capture', subjectId: cap.id, storeId, eventTypeCode: EVT_WALK, after: { capture_version: cap.version + 1 } });
      await ctx.tx.query(`UPDATE tvastar.walkthrough_capture SET status_code = 5340, version = version + 1 WHERE id = $1::bigint`, [cap.id]);
      await ctx.tx.query(
        `UPDATE tvastar.approval_cycle SET closed_at = $3::timestamptz, version = version + 1
          WHERE store_id = $1::bigint AND kind_code = 9777 AND subject_id = $2::bigint AND closed_at IS NULL`,
        [storeId, cap.id, nowIso],
      );
      await completeTasks(ctx, storeId, '5.5');
      const days = (await dayLimitMax(ctx.tx, storeId, '5.6')) ?? 1;
      const cityHead = await userForRole(ctx.tx, 9004);
      const goLiveDue = istDayEnd(addCalendarDays(todayIst(ctx.now), days));
      goLiveOpened = (await openTask(ctx, { storeId, stepKey: '5.6', screen: 's_ch5_golive', ownerUserId: cityHead, dueAt: goLiveDue })) !== null;
      next = await holder(ctx.tx, 9004, cityHead, goLiveDue.toISOString());
    }
  } else {
    const points = Array.isArray(body.payload['points']) ? (body.payload['points'] as Dict[]) : [];
    if (points.length < 1) fieldError('payload.points', 'required', 'Send-back needs at least one revision point.');
    auditId = await move(ctx, { fromCode: 1101, toCode: 1103, subjectTable: 'approval_turn', subjectId: turnId, storeId, eventTypeCode: EVT_TURN, after: { approver_role_code: approverRole } });
    await ctx.tx.query(
      `UPDATE tvastar.approval_turn SET status_code = 1103, decided_by = $2::bigint, decided_at = $3::timestamptz, version = version + 1 WHERE id = $1::bigint`,
      [turnId, ctx.identity.userId, nowIso],
    );
    for (const p of points) {
      await ctx.tx.query(
        `INSERT INTO tvastar.revision_point (store_id, approval_turn_id, round_no, subject_table, subject_id, part_ref, point_text, raised_by, raised_at)
         VALUES ($1::bigint, $2::bigint, $3::smallint, 'walkthrough_capture', $4, $5, $6, $7::bigint, $8::timestamptz)`,
        [storeId, turnId, asInt(turn['cycle_no']), cap.id, str(p['part_ref']), str(p['point_text']), ctx.identity.userId, nowIso],
      );
    }
    auditId = await move(ctx, { fromCode: 5320, toCode: 5330, subjectTable: 'walkthrough_capture', subjectId: cap.id, storeId, eventTypeCode: EVT_WALK, after: { capture_version: cap.version + 1 } });
    await ctx.tx.query(`UPDATE tvastar.walkthrough_capture SET status_code = 5330, version = version + 1 WHERE id = $1::bigint`, [cap.id]);
    next = await holder(ctx.tx, 9002, store.pm_user_id, null);
  }
  const rounds = await one(
    ctx.tx,
    `SELECT count(DISTINCT c.id) AS n FROM tvastar.approval_turn t JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
      WHERE c.store_id = $1::bigint AND c.kind_code = 9777 AND c.subject_id = $2::bigint AND t.status_code = 1103`,
    [storeId, cap.id],
  );
  const returnRounds = asInt(rounds?.['n']);
  return {
    data: {
      turn_id: turnId,
      approver_role_code: approverRole,
      status_code: body.to_code,
      status_alias: await fetchStateAlias(ctx.tx, body.to_code),
      all_three_approved: allApproved,
      go_live_task_opened: goLiveOpened,
      return_round_count: returnRounds,
      escalated_on_two_returns: returnRounds >= 2,
      version: asInt(turn['version']) + 1,
    },
    receipt: receipt(auditId, asInt(turn['version']) + 1, ctx.now, next),
  };
}

// ---------------------------------------------------------------------------
// Screen 7: 5.6 go-live & 5.C unfit recovery
// ---------------------------------------------------------------------------

const STEP_HOLDER_ROLE: Record<string, number> = { '5.1': 9012, '5.2': 9007, '5.3': 9002, '5.5': 9003 };

function holderRoleForFirstMissing(missing: readonly string[]): number | null {
  const first = missing[0];
  return first === undefined ? null : (STEP_HOLDER_ROLE[first] ?? null);
}

export async function getGoLiveScreen(ctx: Ch5Ctx, storeId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const ready = await loadReadiness(ctx.tx, storeId);
  const counts = await snagCounts(ctx.tx, storeId);
  const latest = await latestGoLive(ctx.tx, storeId);
  const actions = await rows(
    ctx.tx,
    `SELECT id::text AS id, go_live_record_id::text AS go_live_record_id, snag_id::text AS snag_id,
            directed_to_user_id::text AS directed_to_user_id, action_text, check_date::text AS check_date, due_at,
            blocks_next_fit_look, status_code, pm_replied_at, version
       FROM tvastar.unfit_recovery_action WHERE store_id = $1::bigint ORDER BY id DESC`,
    [storeId],
  );
  const missing = missingSteps(ready);
  const refused = await refusedLicenceCount(ctx.tx, storeId);
  const blockers: string[] = [];
  if (counts.retailCritical > 0) blockers.push('open_retail_critical_snag');
  if (refused > 0) blockers.push('licence_refused');
  return {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    store_version: store.version,
    readiness: {
      admin_takeover_complete: ready.adminComplete,
      retail_takeover_complete: ready.retailComplete,
      walkthrough_complete: ready.walkthroughComplete,
      virtual_signoff_complete: ready.signoffStatusCode === 5340,
      missing_steps: missing,
    },
    fit_blockers: blockers,
    open_admin_snag_count: counts.adminOpen,
    latest_decision: latest
      ? {
          go_live_record_id: latest.id,
          decision_no: latest.decision_no,
          status: await codePair(ctx.tx, latest.status_code),
          go_live_date: latest.go_live_date,
        }
      : null,
    recovery_actions: await Promise.all(
      actions.map(async (a) => ({
        id: str(a['id']),
        go_live_record_id: nstr(a['go_live_record_id']),
        snag_id: nstr(a['snag_id']),
        directed_to_user_id: str(a['directed_to_user_id']),
        action_text: str(a['action_text']),
        check_date: nstr(a['check_date']),
        due_at_utc: isoInstant(a['due_at']),
        blocks_next_fit_look: a['blocks_next_fit_look'] === true,
        status: await codePair(ctx.tx, asInt(a['status_code'])),
        pm_replied_at_utc: isoInstant(a['pm_replied_at']),
        version: asInt(a['version']),
      })),
    ),
  };
}

export async function decideGoLive(
  ctx: Ch5Ctx,
  storeId: string,
  body:
    | { decision: 'fit'; go_live_date: string; accept_open_admin_snags?: boolean | undefined; expected_store_version: number }
    | { decision: 'unfit'; reason: string; evidence_file_ids?: string[] | undefined; expected_store_version: number },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.golive.decide');
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  // DM-W449: both Fit and Unfit require 5.1, 5.2, 5.3 and 5.5 (5340) complete first.
  const ready = await loadReadiness(ctx.tx, storeId);
  const missing = missingSteps(ready);
  if (missing.length > 0) {
    guardFailed(
      'takeovers_walkthrough_and_vsignoff_complete',
      'store',
      store.id,
      `Steps ${missing.join(', ')} must be complete before the go-live decision (DM-W449).`,
      holderRoleForFirstMissing(missing),
    );
  }
  if (body.expected_store_version !== store.version) versionConflict(store.version, store.status_code);
  const latest = await latestGoLive(ctx.tx, storeId);
  if (latest?.status_code === 5104) guardFailed('ch5_golive_fit', 'go_live_record', latest.id, 'This store is already Live.');
  const counts = await snagCounts(ctx.tx, storeId);
  const refused = await refusedLicenceCount(ctx.tx, storeId);
  const today = todayIst(ctx.now);

  let toCode: number;
  let goLiveDate: string | null = null;
  let reason: string | null = null;
  if (body.decision === 'fit') {
    goLiveDate = body.go_live_date;
    toCode = goLiveDate <= today ? 5104 : 5102;
    const blockers: string[] = [];
    if (counts.retailCritical > 0) blockers.push('an open Retail critical snag (DM-W13)');
    if (refused > 0) blockers.push('a refused licence (DM-W330, DM-W398)');
    if (counts.adminOpen > 0 && body.accept_open_admin_snags !== true) blockers.push('open Admin snags need explicit acceptance (A10)');
    if (blockers.length > 0) {
      guardFailed('ch5_golive_fit', 'store', store.id, `Fit is blocked by ${blockers.join(', ')}.`);
    }
  } else {
    toCode = 5103;
    reason = body.reason;
    for (const fileId of body.evidence_file_ids ?? []) await requireStoreFile(ctx.tx, fileId, storeId, 'evidence_file_ids');
  }

  const recoveryOwner = toCode === 5103 ? await userForRole(ctx.tx, 9003) : null;
  const decisionNo = (latest?.decision_no ?? 0) + 1;
  const record = await one(
    ctx.tx,
    `INSERT INTO tvastar.go_live_record
       (store_id, decision_no, status_code, decided_by, decided_at, go_live_date, reason, snag_snapshot_json, recovery_owner_id)
     VALUES ($1::bigint, $2::smallint, $3::smallint, $4::bigint, $5::timestamptz, $6::date, $7, $8::jsonb, $9::bigint)
     RETURNING id::text AS id`,
    [
      storeId,
      decisionNo,
      toCode,
      ctx.identity.userId,
      ctx.now.toISOString(),
      goLiveDate,
      reason,
      JSON.stringify({ admin_open_count: counts.adminOpen, retail_critical_count: counts.retailCritical, refused_count: refused }),
      recoveryOwner,
    ],
  );
  if (!record) throw new AppError('NOT_FOUND', 'Go-live decision could not be recorded.');
  let auditId = await move(ctx, {
    fromCode: latest?.status_code ?? 0,
    toCode,
    subjectTable: 'go_live_record',
    subjectId: str(record['id']),
    storeId,
    eventTypeCode: EVT_GOLIVE,
    after: { decision_no: decisionNo, store_version: store.version + (toCode === 5104 ? 1 : 0) },
    guardContext: {
      adminTakeoverComplete: ready.adminComplete,
      retailTakeoverComplete: ready.retailComplete,
      walkthroughComplete: ready.walkthroughComplete,
      virtualSignoffStatusCode: ready.signoffStatusCode,
      hasRefusedLicence: refused > 0,
      hasOpenRetailCriticalSnag: counts.retailCritical > 0,
    },
  });

  let autoClosed = false;
  let storeVersion = store.version;
  if (toCode === 5102 || toCode === 5104) {
    if (toCode === 5104) {
      await bumpStore(ctx.tx, storeId, 'go_live_date = $2::date', [goLiveDate]);
      storeVersion += 1;
    }
    const open = await rows(
      ctx.tx,
      `SELECT id::text AS id, status_code FROM tvastar.unfit_recovery_action
        WHERE store_id = $1::bigint AND status_code IN (5510, 5520, 5530, 5540) FOR UPDATE`,
      [storeId],
    );
    for (const a of open) {
      auditId = await move(ctx, {
        fromCode: asInt(a['status_code']),
        toCode: 5550,
        subjectTable: 'unfit_recovery_action',
        subjectId: str(a['id']),
        storeId,
        eventTypeCode: EVT_GOLIVE,
        after: { decision_no: decisionNo },
        guardContext: {
          adminTakeoverComplete: ready.adminComplete,
          retailTakeoverComplete: ready.retailComplete,
          walkthroughComplete: ready.walkthroughComplete,
          virtualSignoffStatusCode: ready.signoffStatusCode,
        },
      });
      await ctx.tx.query(`UPDATE tvastar.unfit_recovery_action SET status_code = 5550, version = version + 1 WHERE id = $1::bigint`, [a['id']]);
    }
    if (toCode === 5104) autoClosed = await recordClosureIfChanged(ctx, { ...store, version: storeVersion }, EVT_GOLIVE);
  } else if (toCode === 5103) {
    const days = (await dayLimitMax(ctx.tx, storeId, '5.C')) ?? 2;
    await openTask(ctx, {
      storeId,
      stepKey: '5.C',
      screen: 's_ch5_golive',
      ownerUserId: recoveryOwner,
      dueAt: istDayEnd(addCalendarDays(today, days)),
      subjectTable: 'go_live_record',
      subjectId: str(record['id']),
    });
  }
  await completeTasks(ctx, storeId, '5.6');
  return {
    data: {
      go_live_record_id: str(record['id']),
      decision_no: decisionNo,
      status_code: toCode,
      status_alias: await fetchStateAlias(ctx.tx, toCode),
      go_live_date: goLiveDate,
      ch5_auto_closed: autoClosed,
      store_version: storeVersion,
    },
    receipt: receipt(auditId, storeVersion, ctx.now, toCode === 5103 ? await holder(ctx.tx, 9003, recoveryOwner, null) : null),
  };
}

export async function assignUnfitRecoveryAction(
  ctx: Ch5Ctx,
  storeId: string,
  body: {
    go_live_record_id: string;
    snag_id?: string | null | undefined;
    directed_to_user_id: string;
    action_text: string;
    blocks_next_fit_look: boolean;
    check_date?: string | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.golive.rec_assign');
  await readStore(ctx.tx, storeId, true);
  const latest = await latestGoLive(ctx.tx, storeId);
  if (!latest || latest.status_code !== 5103 || latest.id !== body.go_live_record_id) {
    guardFailed('ch5_recovery_assign', 'go_live_record', body.go_live_record_id, 'Recovery actions attach to the latest Unfit (5103) decision only.');
  }
  const target = await one(ctx.tx, `SELECT active FROM tvastar.app_user WHERE id = $1::bigint`, [body.directed_to_user_id]);
  if (!target || target['active'] !== true) fieldError('directed_to_user_id', 'user_not_active', 'Directed user must be active.');
  if (body.snag_id) await readSnag(ctx.tx, storeId, body.snag_id, false);
  const dueAt = recoveryDueAt(ctx.now, body.blocks_next_fit_look, body.check_date);
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.unfit_recovery_action
       (store_id, go_live_record_id, snag_id, directed_to_user_id, action_text, check_date, due_at, blocks_next_fit_look, created_by, created_at)
     VALUES ($1::bigint, $2::bigint, $3::uuid, $4::bigint, $5, $6::date, $7::timestamptz, $8::boolean, $9::bigint, $10::timestamptz)
     RETURNING id::text AS id, version`,
    [storeId, latest.id, body.snag_id ?? null, body.directed_to_user_id, body.action_text, body.check_date ?? null, dueAt.toISOString(), body.blocks_next_fit_look, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Recovery action could not be recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 5510,
    subjectTable: 'unfit_recovery_action',
    subjectId: str(inserted['id']),
    storeId,
    eventTypeCode: EVT_GOLIVE,
    after: { recovery_action_id: str(inserted['id']), is_blocking: body.blocks_next_fit_look },
  });
  return {
    httpStatus: 201,
    data: { recovery_action_id: str(inserted['id']), status: await codePair(ctx.tx, 5510), due_at_utc: dueAt.toISOString(), version: asInt(inserted['version']) },
    receipt: receipt(auditId, asInt(inserted['version']), ctx.now, await holder(ctx.tx, 9002, body.directed_to_user_id, dueAt.toISOString())),
  };
}

export async function transitionRecoveryAction(
  ctx: Ch5Ctx,
  storeId: string,
  actionId: string,
  body: { expected_version: number; to_code: 5520 | 5530 | 5540; reason?: string | undefined; file_id?: string | null | undefined },
): Promise<WriteExecutionResult<Dict>> {
  await readStore(ctx.tx, storeId, false);
  const action = await one(
    ctx.tx,
    `SELECT id::text AS id, directed_to_user_id::text AS directed_to, status_code, version
       FROM tvastar.unfit_recovery_action WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [actionId, storeId],
  );
  if (!action) notFound('Recovery action');
  const from = asInt(action['status_code']);
  if (body.expected_version !== asInt(action['version'])) versionConflict(asInt(action['version']), from);
  const isOwner = str(action['directed_to']) === ctx.identity.userId;
  const isLead = hasRole(ctx.identity, 9003) || hasRole(ctx.identity, 9016);
  if (body.to_code === 5540 ? !(isOwner || isLead) : !isOwner) {
    throw new AppError('FORBIDDEN_SCOPE', 'Only the directed owner can answer this recovery action.');
  }
  if (body.to_code === 5530 && (body.reason ?? '').trim().length < 10) {
    fieldError('reason', 'decline_reason_required', 'Declining needs a reason of at least 10 characters.');
  }
  if (body.to_code === 5540 && (body.reason ?? '').trim().length === 0) {
    fieldError('reason', 'completion_note_required', 'A completion note is required.');
  }
  if (body.file_id) await requireStoreFile(ctx.tx, body.file_id, storeId, 'file_id');
  const auditId = await move(ctx, {
    fromCode: from,
    toCode: body.to_code,
    subjectTable: 'unfit_recovery_action',
    subjectId: actionId,
    storeId,
    eventTypeCode: EVT_GOLIVE,
    after: { recovery_action_id: actionId },
  });
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.unfit_recovery_action
        SET status_code = $2::smallint, decline_reason = CASE WHEN $2::smallint = 5530 THEN $3 ELSE decline_reason END,
            pm_reply_text = CASE WHEN $2::smallint = 5540 THEN $3 ELSE pm_reply_text END,
            pm_reply_file_id = CASE WHEN $2::smallint = 5540 THEN $4::uuid ELSE pm_reply_file_id END,
            pm_replied_at = CASE WHEN $2::smallint = 5540 THEN $5::timestamptz ELSE pm_replied_at END,
            version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [actionId, body.to_code, body.reason ?? null, body.file_id ?? null, ctx.now.toISOString()],
  );
  return {
    data: { recovery_action_id: actionId, status: await codePair(ctx.tx, body.to_code), version: asInt(updated?.['version']) },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

export async function submitPmUnfitReply(
  ctx: Ch5Ctx,
  storeId: string,
  body: { go_live_record_id: string; recovery_action_id?: string | null | undefined; reply_text: string; evidence_file_ids?: string[] | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.golive.unfit_rep');
  const store = await readStore(ctx.tx, storeId, false);
  assertStorePm(ctx.identity, store);
  const latest = await latestGoLive(ctx.tx, storeId);
  if (!latest || latest.status_code !== 5103 || latest.id !== body.go_live_record_id) {
    guardFailed('ch5_unfit_reply', 'go_live_record', body.go_live_record_id, 'A reply attaches to the latest Unfit (5103) decision only.');
  }
  const action = await one(
    ctx.tx,
    `SELECT id::text AS id, version FROM tvastar.unfit_recovery_action
      WHERE store_id = $1::bigint AND go_live_record_id = $2::bigint AND ($3::bigint IS NULL OR id = $3::bigint)
      ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [storeId, latest.id, body.recovery_action_id ?? null],
  );
  if (!action) guardFailed('ch5_unfit_reply', 'unfit_recovery_action', null, 'No recovery action exists to reply to.');
  const files = body.evidence_file_ids ?? [];
  for (const f of files) await requireStoreFile(ctx.tx, f, storeId, 'evidence_file_ids');
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.unfit_recovery_action
        SET pm_reply_text = $2, pm_reply_file_id = $3::uuid, pm_replied_at = $4::timestamptz, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [action['id'], body.reply_text, files[0] ?? null, ctx.now.toISOString()],
  );
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_GOLIVE,
    subjectTable: 'unfit_recovery_action',
    subjectId: str(action['id']),
    after: { recovery_action_id: str(action['id']), row_count: files.length },
    reasonCode: 'pm_unfit_reply',
  });
  return {
    data: { recovery_action_id: str(action['id']), pm_replied_at_utc: ctx.now.toISOString(), version: asInt(updated?.['version']) },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

// ---------------------------------------------------------------------------
// Screen 8: 5.7 compliance Section K & authority licences
// ---------------------------------------------------------------------------

function expiryBand(expiryOn: string | null, today: string): string | null {
  if (expiryOn === null) return null;
  const days = diffCalendarDays(today, expiryOn);
  if (days < 0) return 'expired';
  if (days <= 30) return '30d';
  if (days <= 60) return '60d';
  if (days <= 90) return '90d';
  return 'ok';
}

async function licenceDto(tx: Queryable, r: Row, today: string): Promise<Dict> {
  const status = asInt(r['status_code']);
  return {
    id: str(r['id']),
    licence_type: await codePair(tx, asInt(r['licence_type_code'])),
    status: await codePair(tx, status),
    applied_on: nstr(r['applied_on']),
    expected_on: nstr(r['expected_on']),
    received_on: nstr(r['received_on']),
    expiry_on: nstr(r['expiry_on']),
    expiry_band: expiryBand(nstr(r['expiry_on']), today),
    document_file: await fileSummaryById(tx, r['document_file_id']),
    refusal_reason: nstr(r['refusal_reason']),
    resolved_file: await fileSummaryById(tx, r['resolved_file_id']),
    resolved_kind_code: r['resolved_kind_code'] === null ? null : asInt(r['resolved_kind_code']),
    version: asInt(r['version']),
  };
}

const LICENCE_COLUMNS = `id::text AS id, licence_type_code, status_code, applied_on::text AS applied_on, expected_on::text AS expected_on,
  received_on::text AS received_on, expiry_on::text AS expiry_on, document_file_id::text AS document_file_id,
  refusal_reason, resolved_file_id::text AS resolved_file_id, resolved_kind_code, version`;

export async function getComplianceScreen(ctx: Ch5Ctx, storeId: string): Promise<Dict> {
  const store = await readStore(ctx.tx, storeId, false);
  const run = await resolveRun(ctx.tx, storeId, SECTION_K, ctx.now);
  const answers = await loadAnswers(ctx.tx, run.runId);
  const states = new Map<string, Row>();
  if (run.runId !== null) {
    const list = await rows(
      ctx.tx,
      `SELECT template_item_id::text AS template_item_id, id::text AS id, is_conditional, attested_at, review_status_code,
              review_note, linked_licence_id::text AS linked_licence_id, version
         FROM tvastar.compliance_item_state WHERE checklist_run_id = $1::bigint`,
      [run.runId],
    );
    for (const s of list) states.set(str(s['template_item_id']), s);
  }
  const items: Dict[] = [];
  for (const it of run.items) {
    const a = answers.get(it.id);
    const s = states.get(it.id);
    items.push({
      template_item_id: it.id,
      item_code: it.item_code,
      section: it.section,
      prompt: it.prompt,
      requires_photo: it.requires_photo,
      na_allowed: it.na_allowed,
      extra_fields_json: it.extra_fields_json,
      answer: a ? await answerDto(ctx.tx, a, null) : null,
      state: s
        ? {
            id: str(s['id']),
            is_conditional: s['is_conditional'] === true,
            attested_at_utc: isoInstant(s['attested_at']),
            review_status: await codePair(ctx.tx, asInt(s['review_status_code'])),
            review_note: nstr(s['review_note']),
            linked_licence_id: nstr(s['linked_licence_id']),
            version: asInt(s['version']),
          }
        : null,
    });
  }
  const today = todayIst(ctx.now);
  const licences = await rows(ctx.tx, `SELECT ${LICENCE_COLUMNS} FROM tvastar.licence_record WHERE store_id = $1::bigint ORDER BY id`, [storeId]);
  const flags = await rows(
    ctx.tx,
    `SELECT id::text AS id, title, detail_text, licence_record_id::text AS licence_record_id, status_code, version
       FROM tvastar.compliance_gap_flag WHERE store_id = $1::bigint ORDER BY id`,
    [storeId],
  );
  const sk = await sectionKState(ctx.tx, storeId);
  return {
    banner: await loadBanner(ctx.tx, store, ctx.now),
    template_missing: run.templateMissing,
    run_id: run.runId,
    run_version: run.version,
    section_k_complete: sk.complete,
    items,
    licences: await Promise.all(licences.map((l) => licenceDto(ctx.tx, l, today))),
    gap_flags: await Promise.all(
      flags.map(async (g) => ({
        id: str(g['id']),
        title: str(g['title']),
        detail_text: str(g['detail_text']),
        licence_record_id: nstr(g['licence_record_id']),
        status: await codePair(ctx.tx, asInt(g['status_code'])),
        version: asInt(g['version']),
      })),
    ),
  };
}

async function refreshSectionKClosure(ctx: Ch5Ctx, store: StoreRow, runId: string): Promise<{ complete: boolean; closed: boolean }> {
  const sk = await sectionKState(ctx.tx, store.id);
  const run = await one(ctx.tx, `SELECT server_received_at FROM tvastar.checklist_run WHERE id = $1::bigint`, [runId]);
  const stamped = run !== null && run['server_received_at'] !== null;
  if (sk.complete && !stamped) {
    await ctx.tx.query(
      `UPDATE tvastar.checklist_run SET submitted_by = $2::bigint, submitted_at = $3::timestamptz,
              server_received_at = $3::timestamptz, version = version + 1 WHERE id = $1::bigint`,
      [runId, ctx.identity.userId, ctx.now.toISOString()],
    );
    await completeTasks(ctx, store.id, '5.7');
  } else if (!sk.complete && stamped) {
    await ctx.tx.query(
      `UPDATE tvastar.checklist_run SET submitted_by = NULL, submitted_at = NULL, server_received_at = NULL, version = version + 1 WHERE id = $1::bigint`,
      [runId],
    );
  }
  const closed = await recordClosureIfChanged(ctx, store, EVT_LICENCE);
  return { complete: sk.complete, closed };
}

export async function patchSectionKItem(
  ctx: Ch5Ctx,
  storeId: string,
  templateItemId: string,
  body: {
    answer_id?: string | undefined;
    expected_version?: number | undefined;
    result_code: 4101 | 4102 | 4103;
    remark?: string | null | undefined;
    file_id?: string | null | undefined;
    attested?: boolean | undefined;
    linked_licence_id?: string | null | undefined;
    answered_at_utc: string;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.section_k');
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  const run = await pinRun(ctx, storeId, SECTION_K);
  const item = run.items.find((i) => i.id === templateItemId);
  if (!item) notFound('Section K item');
  if (body.file_id) await requireStoreFile(ctx.tx, body.file_id, storeId, 'file_id');
  if (body.linked_licence_id) {
    const lic = await one(ctx.tx, `SELECT 1 FROM tvastar.licence_record WHERE id = $1::bigint AND store_id = $2::bigint`, [body.linked_licence_id, storeId]);
    if (!lic) fieldError('linked_licence_id', 'licence_not_on_store', 'Licence was not found on this store.');
  }
  if (body.result_code === 4103 && !item.na_allowed) fieldError('result_code', 'na_not_allowed', 'This item does not allow Not applicable.');
  const saved = await upsertAnswer(ctx, run, item, {
    answerId: body.answer_id ?? generateUuidV7(),
    resultCode: body.result_code,
    remark: body.remark ?? null,
    photoFileId: body.file_id ?? null,
    answeredAt: body.answered_at_utc,
    expectedVersion: body.expected_version,
  });
  const conditional = item.extra_fields_json['is_conditional'] === true;
  const state = await one(
    ctx.tx,
    `INSERT INTO tvastar.compliance_item_state
       (store_id, checklist_run_id, template_item_id, is_conditional, attested_by, attested_at, linked_licence_id)
     VALUES ($1::bigint, $2::bigint, $3::bigint, $4::boolean, $5::bigint, $6::timestamptz, $7::bigint)
     ON CONFLICT (checklist_run_id, template_item_id) DO UPDATE
       SET is_conditional = EXCLUDED.is_conditional,
           attested_by = coalesce(EXCLUDED.attested_by, tvastar.compliance_item_state.attested_by),
           attested_at = coalesce(EXCLUDED.attested_at, tvastar.compliance_item_state.attested_at),
           linked_licence_id = coalesce(EXCLUDED.linked_licence_id, tvastar.compliance_item_state.linked_licence_id),
           review_status_code = CASE WHEN tvastar.compliance_item_state.review_status_code = 9510 THEN 9508
                                     ELSE tvastar.compliance_item_state.review_status_code END,
           version = tvastar.compliance_item_state.version + 1
     RETURNING id::text AS id, version, review_status_code`,
    [storeId, run.runId, item.id, conditional, body.attested === true ? ctx.identity.userId : null, body.attested === true ? ctx.now.toISOString() : null, body.linked_licence_id ?? null],
  );
  const runVersion = await bumpRun(ctx.tx, run.runId);
  const closure = await refreshSectionKClosure(ctx, store, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_LICENCE,
    subjectTable: 'checklist_item_answer',
    subjectId: saved.id,
    after: { run_id: run.runId, result_code: saved.result_code, is_section_k_complete: closure.complete },
  });
  return {
    data: {
      template_item_id: item.id,
      answer: await answerDto(ctx.tx, saved, null),
      state_id: str(state?.['id']),
      state_version: asInt(state?.['version']),
      section_k_complete: closure.complete,
      ch5_closed: closure.closed,
      run_version: runVersion,
    },
    receipt: receipt(auditId, runVersion, ctx.now, null),
  };
}

export async function reviewSectionKItem(
  ctx: Ch5Ctx,
  storeId: string,
  templateItemId: string,
  body: { expected_version: number; review_status_code: 9509 | 9510; review_note?: string | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  const store = await readStore(ctx.tx, storeId, true);
  const run = await resolveRun(ctx.tx, storeId, SECTION_K, ctx.now);
  const item = run.items.find((i) => i.id === templateItemId);
  if (run.runId === null || !item) notFound('Section K item');
  const state = await one(
    ctx.tx,
    `SELECT id::text AS id, version FROM tvastar.compliance_item_state
      WHERE checklist_run_id = $1::bigint AND template_item_id = $2::bigint FOR UPDATE`,
    [run.runId, templateItemId],
  );
  if (!state) guardFailed('ch5_section_k_review', 'compliance_item_state', null, 'Nothing was submitted for this item yet.');
  if (body.expected_version !== asInt(state['version'])) versionConflict(asInt(state['version']), null);
  const note = (body.review_note ?? '').trim();
  if (body.review_status_code === 9510 && note.length === 0) {
    fieldError('review_note', 'required_when_invalid', 'Marking invalid needs a note.');
  }
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.compliance_item_state
        SET review_status_code = $2::smallint, reviewed_by = $3::bigint, reviewed_at = $4::timestamptz,
            review_note = $5, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [state['id'], body.review_status_code, ctx.identity.userId, ctx.now.toISOString(), note.length === 0 ? null : note],
  );
  if (body.review_status_code === 9510) {
    await ctx.tx.query(
      `INSERT INTO tvastar.revision_point (store_id, subject_table, subject_id, part_ref, point_text, raised_by, raised_at)
       VALUES ($1::bigint, 'compliance_item_state', $2, $3, $4, $5::bigint, $6::timestamptz)`,
      [storeId, state['id'], item.item_code, note, ctx.identity.userId, ctx.now.toISOString()],
    );
  }
  const closure = await refreshSectionKClosure(ctx, store, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_LICENCE,
    subjectTable: 'compliance_item_state',
    subjectId: str(state['id']),
    after: { review_status_code: body.review_status_code, is_section_k_complete: closure.complete },
  });
  return {
    data: {
      template_item_id: templateItemId,
      review_status: await codePair(ctx.tx, body.review_status_code),
      section_k_complete: closure.complete,
      ch5_closed: closure.closed,
      version: asInt(updated?.['version']),
    },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

export async function contestSectionKItem(
  ctx: Ch5Ctx,
  storeId: string,
  templateItemId: string,
  body: { revision_point_id: string; reply_text?: string | null | undefined; reply_file_id?: string | null | undefined },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.section_k');
  const store = await readStore(ctx.tx, storeId, true);
  if (!body.reply_text && !body.reply_file_id) fieldError('reply_text', 'reply_required', 'Reply with text, a file, or both.');
  if (body.reply_file_id) await requireStoreFile(ctx.tx, body.reply_file_id, storeId, 'reply_file_id');
  const run = await resolveRun(ctx.tx, storeId, SECTION_K, ctx.now);
  if (run.runId === null) notFound('Section K run');
  const point = await one(
    ctx.tx,
    `SELECT rp.id::text AS id, s.id::text AS state_id
       FROM tvastar.revision_point rp
       JOIN tvastar.compliance_item_state s ON s.id::text = rp.subject_id AND rp.subject_table = 'compliance_item_state'
      WHERE rp.id = $1::bigint AND rp.store_id = $2::bigint AND s.template_item_id = $3::bigint
        AND s.checklist_run_id = $4::bigint AND rp.resolved_at IS NULL FOR UPDATE OF rp`,
    [body.revision_point_id, storeId, templateItemId, run.runId],
  );
  if (!point) notFound('Open revision point');
  await ctx.tx.query(
    `UPDATE tvastar.revision_point
        SET reply_text = $2, reply_file_id = $3::uuid, replied_by = $4::bigint, replied_at = $5::timestamptz,
            resolved_at = $5::timestamptz, version = version + 1
      WHERE id = $1::bigint`,
    [point['id'], body.reply_text ?? null, body.reply_file_id ?? null, ctx.identity.userId, ctx.now.toISOString()],
  );
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.compliance_item_state
        SET review_status_code = 9508, reviewed_by = NULL, reviewed_at = NULL, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [point['state_id']],
  );
  const closure = await refreshSectionKClosure(ctx, store, run.runId);
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_LICENCE,
    subjectTable: 'compliance_item_state',
    subjectId: str(point['state_id']),
    after: { review_status_code: 9508, is_section_k_complete: closure.complete },
    reasonCode: 'section_k_contested',
  });
  return {
    data: { template_item_id: templateItemId, section_k_complete: closure.complete, ch5_closed: closure.closed, version: asInt(updated?.['version']) },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}

export async function queueLicenceParse(
  ctx: Ch5Ctx,
  storeId: string,
  body: { file_id: string },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  await readStore(ctx.tx, storeId, false);
  const file = await requireStoreFile(ctx.tx, body.file_id, storeId, 'file_id');
  // A1: the API never calls a model. It queues the parse for the worker; at the $50 hard stop the manual path stays open.
  if (await aiBudgetPaused(ctx.tx, ctx.now)) {
    const auditId = await stamp(ctx, {
      storeId,
      eventTypeCode: EVT_LICENCE,
      subjectTable: 'file_blob',
      subjectId: file.id,
      after: { is_paused: true },
      reasonCode: 'ai_budget_paused',
    });
    return {
      httpStatus: 202,
      data: { parsed_document_id: null, ai_run_id: null, ai_budget_paused: true, manual_path_available: true },
      receipt: receipt(auditId, 1, ctx.now, null),
    };
  }
  const run = await one(
    ctx.tx,
    `INSERT INTO tvastar.ai_run (store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
                                compared_against_json, raw_response_json, error_text, created_by, started_at)
     VALUES ($1::bigint, 9853, 'queued-for-worker', 'licence_parse_v1', 8910, $2::jsonb, '{}'::jsonb, NULL, $3::bigint, $4::timestamptz)
     RETURNING id::text AS id`,
    [storeId, JSON.stringify({ file_id: file.id }), ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!run) throw new AppError('NOT_FOUND', 'Parse could not be queued.');
  const doc = await one(
    ctx.tx,
    `INSERT INTO tvastar.parsed_document (store_id, file_id, document_kind_code, is_commercial, parser_kind_code, ai_run_id, status_code)
     VALUES ($1::bigint, $2::uuid, 9330, false, 9820, $3::bigint, 8710) RETURNING id::text AS id, version`,
    [storeId, file.id, run['id']],
  );
  if (!doc) throw new AppError('NOT_FOUND', 'Parse could not be queued.');
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_LICENCE,
    subjectTable: 'parsed_document',
    subjectId: str(doc['id']),
    after: { parsed_document_id: str(doc['id']), ai_run_id: str(run['id']), status_code: 8710 },
    reasonCode: 'licence_parse_queued',
  });
  return {
    httpStatus: 202,
    data: { parsed_document_id: str(doc['id']), ai_run_id: str(run['id']), status: await codePair(ctx.tx, 8710), ai_budget_paused: false, manual_path_available: true },
    receipt: receipt(auditId, asInt(doc['version']), ctx.now, null),
  };
}

export async function createLicenceRecord(
  ctx: Ch5Ctx,
  storeId: string,
  body: {
    licence_type_code: number;
    status_code: 5201 | 5202;
    applied_on: string;
    expected_on?: string | null | undefined;
    received_on?: string | null | undefined;
    expiry_on?: string | null | undefined;
    document_file_id?: string | null | undefined;
    parsed_document_id?: string | null | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  const store = await readStore(ctx.tx, storeId, true);
  assertStoreActive(store);
  if (body.status_code === 5202) {
    if (!body.received_on) fieldError('received_on', 'required', 'A received licence needs received_on.');
    else if (body.received_on < body.applied_on) fieldError('received_on', 'before_applied_on', 'received_on cannot precede applied_on.');
  }
  if (body.document_file_id) await requireStoreFile(ctx.tx, body.document_file_id, storeId, 'document_file_id');
  if (body.parsed_document_id) {
    const doc = await one(ctx.tx, `SELECT status_code FROM tvastar.parsed_document WHERE id = $1::bigint AND store_id = $2::bigint`, [body.parsed_document_id, storeId]);
    if (!doc) fieldError('parsed_document_id', 'not_found', 'Parsed document was not found on this store.');
    if (asInt(doc['status_code']) !== 8730) throw new AppError('PARSE_UNCONFIRMED', 'Confirm the parsed licence before saving it (DM-W429).');
  }
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.licence_record
       (store_id, licence_type_code, status_code, applied_on, expected_on, received_on, expiry_on, document_file_id,
        parsed_document_id, recorded_by, recorded_at)
     VALUES ($1::bigint, $2::smallint, $3::smallint, $4::date, $5::date, $6::date, $7::date, $8::uuid, $9::bigint, $10::bigint, $11::timestamptz)
     RETURNING ${LICENCE_COLUMNS}`,
    [storeId, body.licence_type_code, body.status_code, body.applied_on, body.expected_on ?? null, body.received_on ?? null, body.expiry_on ?? null, body.document_file_id ?? null, body.parsed_document_id ?? null, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Licence could not be recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: body.status_code,
    subjectTable: 'licence_record',
    subjectId: str(inserted['id']),
    storeId,
    eventTypeCode: EVT_LICENCE,
    after: { licence_type_code: body.licence_type_code },
  });
  return {
    httpStatus: 201,
    data: { licence: await licenceDto(ctx.tx, inserted, todayIst(ctx.now)) },
    receipt: receipt(auditId, asInt(inserted['version']), ctx.now, null),
  };
}

export async function patchLicenceRecord(
  ctx: Ch5Ctx,
  storeId: string,
  licenceId: string,
  body: {
    expected_version: number;
    expected_on?: string | null | undefined;
    expiry_on?: string | null | undefined;
    document_file_id?: string | null | undefined;
    renewal_note?: string | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  await readStore(ctx.tx, storeId, false);
  const cur = await one(
    ctx.tx,
    `SELECT status_code, version FROM tvastar.licence_record WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [licenceId, storeId],
  );
  if (!cur) notFound('Licence');
  if (body.expected_version !== asInt(cur['version'])) versionConflict(asInt(cur['version']), asInt(cur['status_code']));
  if (body.document_file_id) await requireStoreFile(ctx.tx, body.document_file_id, storeId, 'document_file_id');
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.licence_record
        SET expected_on = CASE WHEN $2::boolean THEN $3::date ELSE expected_on END,
            expiry_on = CASE WHEN $4::boolean THEN $5::date ELSE expiry_on END,
            document_file_id = coalesce($6::uuid, document_file_id), version = version + 1
      WHERE id = $1::bigint RETURNING ${LICENCE_COLUMNS}`,
    [licenceId, body.expected_on !== undefined, body.expected_on ?? null, body.expiry_on !== undefined, body.expiry_on ?? null, body.document_file_id ?? null],
  );
  if (!updated) versionConflict(asInt(cur['version']), asInt(cur['status_code']));
  const auditId = await stamp(ctx, {
    storeId,
    eventTypeCode: EVT_LICENCE,
    subjectTable: 'licence_record',
    subjectId: licenceId,
    after: { status_code: asInt(updated['status_code']), has_renewal_note: body.renewal_note !== undefined },
  });
  return {
    data: { licence: await licenceDto(ctx.tx, updated, todayIst(ctx.now)) },
    receipt: receipt(auditId, asInt(updated['version']), ctx.now, null),
  };
}

export async function transitionLicenceRecord(
  ctx: Ch5Ctx,
  storeId: string,
  licenceId: string,
  body: { to_code: number; expected_version: number; payload: Dict },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  await readStore(ctx.tx, storeId, false);
  const cur = await one(
    ctx.tx,
    `SELECT status_code, version, applied_on::text AS applied_on FROM tvastar.licence_record WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [licenceId, storeId],
  );
  if (!cur) notFound('Licence');
  const from = asInt(cur['status_code']);
  if (body.expected_version !== asInt(cur['version'])) versionConflict(asInt(cur['version']), from);
  const p = body.payload;
  let sets: string;
  let params: unknown[];
  if (body.to_code === 5202) {
    const receivedOn = str(p['received_on']);
    if (receivedOn < str(cur['applied_on'])) fieldError('received_on', 'before_applied_on', 'received_on cannot precede applied_on.');
    if (typeof p['document_file_id'] === 'string') await requireStoreFile(ctx.tx, p['document_file_id'], storeId, 'document_file_id');
    sets = 'received_on = $3::date, expiry_on = coalesce($4::date, expiry_on), document_file_id = coalesce($5::uuid, document_file_id)';
    params = [receivedOn, p['expiry_on'] ?? null, p['document_file_id'] ?? null];
  } else if (body.to_code === 5203) {
    if (typeof p['document_file_id'] === 'string') await requireStoreFile(ctx.tx, p['document_file_id'], storeId, 'document_file_id');
    sets = 'refusal_reason = $3, document_file_id = coalesce($4::uuid, document_file_id)';
    params = [str(p['refusal_reason']), p['document_file_id'] ?? null];
  } else if (body.to_code === 5204) {
    const kind = asInt(p['resolved_kind_code']);
    if (![9303, 9304, 9305].includes(kind)) fieldError('resolved_kind_code', 'invalid_kind', 'Resolution proof must be a received licence, authority letter, or written waiver (DM-W399).');
    await requireStoreFile(ctx.tx, str(p['resolved_file_id']), storeId, 'resolved_file_id');
    sets = 'resolved_file_id = $3::uuid, resolved_kind_code = $4::smallint, resolved_by = $5::bigint, resolved_at = $6::timestamptz, expiry_on = coalesce($7::date, expiry_on)';
    params = [str(p['resolved_file_id']), kind, ctx.identity.userId, ctx.now.toISOString(), p['expiry_on'] ?? null];
  } else {
    throw new AppError('ILLEGAL_TRANSITION', 'Licence transition is not supported.');
  }
  const auditId = await move(ctx, {
    fromCode: from,
    toCode: body.to_code,
    subjectTable: 'licence_record',
    subjectId: licenceId,
    storeId,
    eventTypeCode: EVT_LICENCE,
    after: { licence_version: asInt(cur['version']) + 1 },
  });
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.licence_record SET status_code = $2::smallint, ${sets}, version = version + 1
      WHERE id = $1::bigint RETURNING ${LICENCE_COLUMNS}`,
    [licenceId, body.to_code, ...params],
  );
  if (!updated) versionConflict(asInt(cur['version']), from);
  return {
    data: { licence: await licenceDto(ctx.tx, updated, todayIst(ctx.now)), refused_licence_count: await refusedLicenceCount(ctx.tx, storeId) },
    receipt: receipt(auditId, asInt(updated['version']), ctx.now, null),
  };
}

export async function createComplianceGapFlag(
  ctx: Ch5Ctx,
  storeId: string,
  body: {
    title: string;
    detail_text: string;
    licence_record_id?: string | null | undefined;
    template_item_id?: string | null | undefined;
    attachment_file_id?: string | null | undefined;
  },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  const store = await readStore(ctx.tx, storeId, true);
  if (body.licence_record_id) {
    const lic = await one(ctx.tx, `SELECT 1 FROM tvastar.licence_record WHERE id = $1::bigint AND store_id = $2::bigint`, [body.licence_record_id, storeId]);
    if (!lic) fieldError('licence_record_id', 'licence_not_on_store', 'Licence was not found on this store.');
  }
  if (body.attachment_file_id) await requireStoreFile(ctx.tx, body.attachment_file_id, storeId, 'attachment_file_id');
  const inserted = await one(
    ctx.tx,
    `INSERT INTO tvastar.compliance_gap_flag
       (store_id, title, detail_text, licence_record_id, template_item_id, attachment_file_id, raised_by, raised_at)
     VALUES ($1::bigint, $2, $3, $4::bigint, $5::bigint, $6::uuid, $7::bigint, $8::timestamptz)
     RETURNING id::text AS id, version`,
    [storeId, body.title, body.detail_text, body.licence_record_id ?? null, body.template_item_id ?? null, body.attachment_file_id ?? null, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (!inserted) throw new AppError('NOT_FOUND', 'Gap flag could not be recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 5610,
    subjectTable: 'compliance_gap_flag',
    subjectId: str(inserted['id']),
    storeId,
    eventTypeCode: EVT_LICENCE,
    after: { gap_flag_id: str(inserted['id']) },
  });
  // Same-day tasks for the City Head and the PM (Q60).
  const due = istDayEnd(todayIst(ctx.now));
  const cityHead = await userForRole(ctx.tx, 9004);
  for (const owner of [store.pm_user_id, cityHead]) {
    await openTask(ctx, {
      storeId,
      stepKey: '5.7.gap',
      screen: 's_ch5_compliance',
      ownerUserId: owner,
      dueAt: due,
      subjectTable: 'compliance_gap_flag',
      subjectId: str(inserted['id']),
    });
  }
  return {
    httpStatus: 201,
    data: { gap_flag_id: str(inserted['id']), status: await codePair(ctx.tx, 5610), version: asInt(inserted['version']) },
    receipt: receipt(auditId, asInt(inserted['version']), ctx.now, await holder(ctx.tx, 9004, cityHead, due.toISOString())),
  };
}

export async function closeComplianceGapFlag(
  ctx: Ch5Ctx,
  storeId: string,
  flagId: string,
  body: { to_code: 5620; expected_version: number; payload: { resolution_note: string } },
): Promise<WriteExecutionResult<Dict>> {
  assertAction(ctx.identity, 'ch5.comp.licence');
  await readStore(ctx.tx, storeId, false);
  const cur = await one(
    ctx.tx,
    `SELECT status_code, version FROM tvastar.compliance_gap_flag WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`,
    [flagId, storeId],
  );
  if (!cur) notFound('Gap flag');
  if (body.expected_version !== asInt(cur['version'])) versionConflict(asInt(cur['version']), asInt(cur['status_code']));
  const auditId = await move(ctx, {
    fromCode: asInt(cur['status_code']),
    toCode: 5620,
    subjectTable: 'compliance_gap_flag',
    subjectId: flagId,
    storeId,
    eventTypeCode: EVT_LICENCE,
    after: { gap_flag_id: flagId },
  });
  const updated = await one(
    ctx.tx,
    `UPDATE tvastar.compliance_gap_flag
        SET status_code = 5620, closed_by = $2::bigint, closed_at = $3::timestamptz, resolution_note = $4, version = version + 1
      WHERE id = $1::bigint RETURNING version`,
    [flagId, ctx.identity.userId, ctx.now.toISOString(), body.payload.resolution_note],
  );
  await completeTasks(ctx, storeId, '5.7.gap', flagId);
  return {
    data: { gap_flag_id: flagId, status: await codePair(ctx.tx, 5620), version: asInt(updated?.['version']) },
    receipt: receipt(auditId, asInt(updated?.['version']), ctx.now, null),
  };
}
