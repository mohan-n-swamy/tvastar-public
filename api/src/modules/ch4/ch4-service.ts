// rigor: small (leaf worker under repo-root .rigor.md)
import {
  AppError,
  addCalendarDays,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  validateOccSchedule,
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
  fetchStateAlias,
  mapTransitionErrorToAppError,
  recomputeStoreBoardHealth,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';

const OCC_PROJECT = 9736;
const STORE_BUILDING = 1005;
const AUDIT_SCHEDULE = 9950;
const AUDIT_DAILY = 9951;
const AUDIT_QUALITY = 9953;
const AUDIT_DELAY = 9954;
const CAMERA = 9301;
const PM_SIGNER = 9002;
const VENDOR_SIGNER = 9019;
const GC_PO = 9101;
const OPEN_TASK = 8310;

export interface Ch4Ctx {
  readonly tx: Queryable;
  readonly identity: NormalizedIdentity;
  readonly now: Date;
}

interface StoreRow {
  readonly id: string;
  readonly version: number;
  readonly status_code: number;
  readonly city_id: string;
  readonly project_type_code: number;
  readonly pm_user_id: string | null;
  readonly construction_start_date: string | null;
  readonly construction_end_date: string | null;
}

interface TemplateItem {
  readonly activity_code: string;
  readonly phase: string;
  readonly title: string;
  readonly responsible_role_code: number;
  readonly po_type_code: number | null;
  readonly depends_on_activity_codes: readonly string[];
  readonly start_day: number;
  readonly end_day: number;
  readonly is_hold_point: boolean;
  readonly quality_stage_no: number | null;
  readonly sort_order: number;
}

interface TemplateHead {
  readonly id: string;
  readonly maxDurationDays: number | null;
  readonly items: readonly TemplateItem[];
}

function asInt(value: number | string | null | undefined): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function isoDate(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function guardFailed(guardKey: string, subjectTable: string, subjectId: string | null, message: string): never {
  throw new AppError('GUARD_FAILED', message, {
    details: {
      blocked_by: {
        guard_key: guardKey,
        subject_table: subjectTable,
        subject_id: subjectId,
        holder_role_code: null,
        holder_role_alias: null,
        holder_name: null,
      },
    },
  });
}

function fieldError(field: string, reason: string, message: string): never {
  throw new AppError('VALIDATION_FAILED', message, {
    details: { field_errors: [{ field, reason }] },
  });
}

function cameraRequired(message: string): never {
  throw new AppError('CAMERA_PROOF_REQUIRED', message);
}

function assertAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function assertStorePm(identity: NormalizedIdentity, store: StoreRow): void {
  if (store.pm_user_id === null || store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned project manager can do this.');
  }
}

function assertWritable(store: StoreRow): void {
  if (store.status_code !== STORE_BUILDING) {
    guardFailed(
      'ch4_entry_gate_cleared',
      'store',
      store.id,
      'Chapter 4 writes require the store to be in construction (1005).',
    );
  }
}

function versionConflict(version: number, statusCode: number): never {
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: null,
  });
}

function isCapViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = (err as { code?: string }).code;
  const message = (err as { message?: string }).message ?? '';
  return code === '23514' && message.includes('DM-W446');
}

function capError(): never {
  fieldError(
    'end_day',
    'occ_schedule_exceeds_16_days',
    'ServiceHub construction schedule cannot exceed 16 calendar days (DM-W446).',
  );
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

function receipt(auditId: string, version: number, now: Date, next: NextHolder | null): WriteReceipt {
  return {
    receipt_id: auditId,
    received_at_utc: now.toISOString(),
    version,
    next_holder: next,
  };
}

async function stamp(
  ctx: Ch4Ctx,
  input: {
    readonly storeId: string;
    readonly eventTypeCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly after: Record<string, string | number | boolean | null>;
  },
): Promise<string> {
  return recordAuditEvent(ctx.tx, {
    storeId: input.storeId,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: input.eventTypeCode,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    delta: {
      after: input.after,
      reason_code: 'step_saved',
    },
    effectiveAt: ctx.now,
  });
}

async function move(
  ctx: Ch4Ctx,
  input: {
    readonly fromCode: number;
    readonly toCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly storeId: string;
    readonly eventTypeCode: number;
    readonly after?: Record<string, string | number | boolean | null>;
    readonly guardContext?: {
      readonly agreementSignedM2?: boolean;
      readonly siteHandoverConfirmed?: boolean;
      readonly designPackAccepted?: boolean;
      readonly allPoUploaded?: boolean;
      readonly packageAdvancesPaid?: boolean;
      readonly storeFrozenByHardBlocker?: boolean;
      readonly cameraPhotoPresent?: boolean;
      readonly captureSourceCode?: number;
      readonly isOccProject?: boolean;
      readonly scheduleMaxDay?: number;
      readonly holdPointDays?: readonly number[];
    };
    readonly armFlag?: boolean;
  },
): Promise<string> {
  const defined = await lookupStateTransition(ctx.tx, input.fromCode, input.toCode);
  const flags: Record<string, boolean> = {};
  if (input.armFlag !== false && defined?.guardKey) flags[defined.guardKey] = true;
  try {
    const result = await executeStateTransition(ctx.tx, {
      fromCode: input.fromCode,
      toCode: input.toCode,
      roleCodes: ctx.identity.roleCodes,
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      storeId: input.storeId,
      actorUserId: ctx.identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: input.eventTypeCode,
      effectiveAt: ctx.now,
      guardContext: {
        ...(input.guardContext ?? {}),
        flags,
      },
      delta: {
        after: {
          status_code: input.toCode,
          ...(input.after ?? {}),
        },
        reason_code: 'step_saved',
      },
    });
    return result.auditEventId;
  } catch (err) {
    if (isCapViolation(err)) capError();
    mapTransitionErrorToAppError(err, {
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      currentVersion: 1,
      currentStatusCode: input.fromCode,
      currentStatusAlias: String(input.fromCode),
    });
  }
}

async function lockStore(tx: Queryable, storeId: string): Promise<StoreRow> {
  const res = await tx.query<{
    id: string;
    version: number | string;
    status_code: number | string;
    city_id: string;
    project_type_code: number | string;
    pm_user_id: string | null;
    construction_start_date: Date | string | null;
    construction_end_date: Date | string | null;
  }>(
    `SELECT id::text AS id, version, status_code, city_id::text AS city_id, project_type_code, pm_user_id::text AS pm_user_id,
            construction_start_date, construction_end_date
       FROM tvastar.store
      WHERE id = $1::bigint
      FOR UPDATE`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
  return {
    id: row.id,
    version: asInt(row.version),
    status_code: asInt(row.status_code),
    city_id: row.city_id,
    project_type_code: asInt(row.project_type_code),
    pm_user_id: row.pm_user_id,
    construction_start_date: isoDate(row.construction_start_date),
    construction_end_date: isoDate(row.construction_end_date),
  };
}

async function loadGates(tx: Queryable, storeId: string): Promise<{
  readonly m2: boolean;
  readonly handover: boolean;
  readonly design: boolean;
  readonly poUploaded: boolean;
  readonly advances: boolean;
}> {
  const m2 = await tx.query(
    `SELECT 1 FROM tvastar.agreement_record
      WHERE store_id = $1::bigint AND status_code = 1202
      LIMIT 1`,
    [storeId],
  );
  const handover = await tx.query(
    `SELECT 1 FROM tvastar.site_handover_claim
      WHERE store_id = $1::bigint AND status_code = 1402
      LIMIT 1`,
    [storeId],
  );
  const design = await tx.query(
    `SELECT 1 FROM tvastar.design_pack
      WHERE store_id = $1::bigint AND status_code = 2204
      LIMIT 1`,
    [storeId],
  );
  const boq = await tx.query<{ boq_version_no: number | string }>(
    `SELECT boq_version_no
       FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint
      ORDER BY boq_version_no DESC
      LIMIT 1`,
    [storeId],
  );
  let poUploaded = false;
  const versionNo = boq.rows[0] ? asInt(boq.rows[0].boq_version_no) : 0;
  if (versionNo > 0) {
    const coverage = await tx.query<{ po_uploaded: boolean }>(
      `SELECT po_uploaded FROM tvastar.get_boq_po_coverage($1::bigint, $2::integer)`,
      [storeId, versionNo],
    );
    poUploaded = coverage.rows.length > 0 && coverage.rows.every((row) => row.po_uploaded === true);
  }
  const advances = await tx.query<{ live_count: number | string; paid_count: number | string }>(
    `SELECT count(*) FILTER (WHERE status_code IN (3102, 3103)) AS live_count,
            count(*) FILTER (WHERE status_code = 3103) AS paid_count
       FROM tvastar.uploaded_po
      WHERE store_id = $1::bigint
        AND status_code <> 3104`,
    [storeId],
  );
  const live = asInt(advances.rows[0]?.live_count);
  const paid = asInt(advances.rows[0]?.paid_count);
  return {
    m2: (m2.rowCount ?? 0) > 0,
    handover: (handover.rowCount ?? 0) > 0,
    design: (design.rowCount ?? 0) > 0,
    poUploaded,
    advances: live > 0 && live === paid,
  };
}

async function readTemplate(tx: Queryable, masterId: string): Promise<TemplateHead> {
  const head = await tx.query<{
    id: string;
    kind_code: number | string;
    max_duration_days: number | string | null;
  }>(
    `SELECT id::text AS id, kind_code,
            CASE
              WHEN payload_json ? 'max_duration_days' THEN (payload_json->>'max_duration_days')::integer
              ELSE NULL
            END AS max_duration_days
       FROM tvastar.master_version
      WHERE id = $1::bigint`,
    [masterId],
  );
  const row = head.rows[0];
  if (!row || asInt(row.kind_code) !== 9707) {
    fieldError('schedule_master_version_id', 'schedule_master_kind', 'Schedule master must be kind 9707.');
  }
  const items = await tx.query<{
    activity_code: string;
    phase: string;
    title: string;
    responsible_role_code: number | string;
    po_type_code: number | string | null;
    depends_on_activity_codes: string[] | null;
    start_day: number | string;
    end_day: number | string;
    is_hold_point: boolean;
    quality_stage_no: number | string | null;
    sort_order: number | string;
  }>(
    `SELECT activity_code, phase, title, responsible_role_code, po_type_code,
            depends_on_activity_codes, start_day, end_day, is_hold_point, quality_stage_no, sort_order
       FROM tvastar.schedule_template_item
      WHERE master_version_id = $1::bigint
      ORDER BY sort_order ASC`,
    [masterId],
  );
  return {
    id: row.id,
    maxDurationDays: row.max_duration_days === null ? null : asInt(row.max_duration_days),
    items: items.rows.map((item) => ({
      activity_code: item.activity_code,
      phase: item.phase,
      title: item.title,
      responsible_role_code: asInt(item.responsible_role_code),
      po_type_code: item.po_type_code === null ? null : asInt(item.po_type_code),
      depends_on_activity_codes: item.depends_on_activity_codes ?? [],
      start_day: asInt(item.start_day),
      end_day: asInt(item.end_day),
      is_hold_point: item.is_hold_point,
      quality_stage_no: item.quality_stage_no === null ? null : asInt(item.quality_stage_no),
      sort_order: asInt(item.sort_order),
    })),
  };
}

async function loadActiveTemplate(tx: Queryable, projectType: number, pinnedId: string | null): Promise<TemplateHead> {
  if (pinnedId !== null) return readTemplate(tx, pinnedId);
  const occ = projectType === OCC_PROJECT;
  const found = await tx.query<{ id: string }>(
    occ
      ? `SELECT mv.id::text AS id
           FROM tvastar.master_version mv
          WHERE mv.kind_code = 9707
            AND mv.effective_to IS NULL
            AND (
              mv.sub_key = ''
              OR coalesce((mv.payload_json->>'is_occ_store')::boolean, false)
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = 9736
            )
            AND EXISTS (
              SELECT 1 FROM tvastar.schedule_template_item sti WHERE sti.master_version_id = mv.id
            )
          ORDER BY mv.id DESC
          LIMIT 1`
      : `SELECT mv.id::text AS id
           FROM tvastar.master_version mv
          WHERE mv.kind_code = 9707
            AND mv.effective_to IS NULL
            AND (
              mv.sub_key = 'project_type:' || $1::text
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = $1::integer
            )
            AND NOT (
              mv.sub_key = ''
              OR coalesce((mv.payload_json->>'is_occ_store')::boolean, false)
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = 9736
            )
            AND EXISTS (
              SELECT 1 FROM tvastar.schedule_template_item sti WHERE sti.master_version_id = mv.id
            )
          ORDER BY mv.id DESC
          LIMIT 1`,
    occ ? [] : [projectType],
  );
  const id = found.rows[0]?.id;
  if (!id) {
    guardFailed('ch4_entry_gate_cleared', 'master_version', null, 'No active construction schedule template is configured.');
  }
  return readTemplate(tx, id);
}

function assertDurationCap(projectType: number, template: TemplateHead): void {
  const maxDay = template.items.reduce((max, item) => Math.max(max, item.end_day), 0);
  const cap = template.maxDurationDays;
  if (projectType === OCC_PROJECT) {
    if ((cap !== null && cap > 16) || maxDay > 16) capError();
    const holdDays = template.items
      .filter((item) => item.quality_stage_no !== null)
      .sort((a, b) => (a.quality_stage_no ?? 0) - (b.quality_stage_no ?? 0))
      .map((item) => item.end_day);
    const check = validateOccSchedule(maxDay, holdDays);
    if (!check.valid) {
      if (check.reason === 'OCC_HOLD_POINTS_INVALID') {
        fieldError(
          'quality_stage_no',
          'occ_hold_points_invalid',
          'ServiceHub quality hold points must fall on Days 1, 6, 12, 14, 16 (DM-W447).',
        );
      }
      capError();
    }
    return;
  }
  if (cap !== null && maxDay > cap) {
    fieldError(
      'end_day',
      'schedule_exceeds_template_cap',
      'Schedule end day exceeds the project-type template cap (DM-W446).',
    );
  }
}

async function vendorByPo(tx: Queryable, storeId: string): Promise<Map<number, string>> {
  const res = await tx.query<{ po_type_code: number | string; vendor_company_id: string }>(
    `SELECT po_type_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.vendor_allocation
      WHERE store_id = $1::bigint
        AND active = true
        AND proposal_status_code = 2920`,
    [storeId],
  );
  const map = new Map<number, string>();
  for (const row of res.rows) map.set(asInt(row.po_type_code), row.vendor_company_id);
  return map;
}

async function requireCamera(
  tx: Queryable,
  storeId: string,
  fileId: string | undefined,
  capturedAfter: Date | null,
): Promise<void> {
  if (fileId === undefined) {
    cameraRequired('A live camera-captured photo is required before this step (9301, DM-W309).');
  }
  const res = await tx.query<{
    store_id: string | null;
    capture_source_code: number | string;
    captured_at: Date | string | null;
    gps_lat_e6: number | string | null;
    gps_lng_e6: number | string | null;
  }>(
    `SELECT store_id::text AS store_id, capture_source_code, captured_at, gps_lat_e6, gps_lng_e6
       FROM tvastar.file_blob
      WHERE id = $1::uuid`,
    [fileId],
  );
  const row = res.rows[0];
  if (
    !row ||
    row.store_id !== storeId ||
    asInt(row.capture_source_code) !== CAMERA ||
    row.captured_at === null ||
    (row.gps_lat_e6 === null) !== (row.gps_lng_e6 === null)
  ) {
    cameraRequired('A live camera-captured photo is required before this step (9301, DM-W309).');
  }
  if (capturedAfter !== null && new Date(row.captured_at).getTime() <= capturedAfter.getTime()) {
    cameraRequired('Retest needs a fresh camera photo captured after the finding opened (9301, DM-W309).');
  }
}

function addDays(day1: string, offset: number): string {
  return addCalendarDays(day1, offset);
}

export async function startDay1(
  ctx: Ch4Ctx,
  storeId: string,
  input: { readonly day1Date: string; readonly expectedVersion: number; readonly scheduleMasterVersionId?: string },
): Promise<{ data: { store_id: string; activity_count: number; stage_days: number[]; construction_start_date: string; status_code: number; version: number }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.sched.set_day1');
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  assertStorePm(ctx.identity, store);
  if (store.version !== input.expectedVersion) versionConflict(store.version, store.status_code);
  if (store.construction_start_date !== null) {
    throw new AppError('DUPLICATE_CONFLICT', 'Day 1 is already set for this store.');
  }
  const existing = await ctx.tx.query(
    `SELECT 1 FROM tvastar.schedule_activity WHERE store_id = $1::bigint LIMIT 1`,
    [storeId],
  );
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError('DUPLICATE_CONFLICT', 'Day 1 is already set for this store.');
  }
  const today = indiaDateFromInstant(ctx.now);
  if (input.day1Date > today) {
    fieldError('day1_date', 'day1_in_future', 'Day 1 cannot be after today (IST).');
  }

  const gates = await loadGates(ctx.tx, storeId);
  const gatesOpen = gates.m2 && gates.handover && gates.design && gates.poUploaded && gates.advances;
  if (!gatesOpen) {
    await move(ctx, {
      fromCode: 0,
      toCode: 4001,
      subjectTable: 'store',
      subjectId: store.id,
      storeId: store.id,
      eventTypeCode: AUDIT_SCHEDULE,
      armFlag: false,
      guardContext: {
        agreementSignedM2: gates.m2,
        siteHandoverConfirmed: gates.handover,
        designPackAccepted: gates.design,
        allPoUploaded: gates.poUploaded,
        packageAdvancesPaid: gates.advances,
        storeFrozenByHardBlocker: false,
      },
    });
  }

  const template = await loadActiveTemplate(
    ctx.tx,
    store.project_type_code,
    input.scheduleMasterVersionId ?? null,
  );
  if (template.items.length === 0) {
    guardFailed('ch4_entry_gate_cleared', 'master_version', template.id, 'Schedule template has no activities.');
  }
  assertDurationCap(store.project_type_code, template);

  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 4001,
    subjectTable: 'store',
    subjectId: store.id,
    storeId: store.id,
    eventTypeCode: AUDIT_SCHEDULE,
    guardContext: {
      agreementSignedM2: true,
      siteHandoverConfirmed: true,
      designPackAccepted: true,
      allPoUploaded: true,
      packageAdvancesPaid: true,
      storeFrozenByHardBlocker: false,
      isOccProject: store.project_type_code === OCC_PROJECT,
      scheduleMaxDay: template.items.reduce((max, item) => Math.max(max, item.end_day), 0),
      holdPointDays: template.items.filter((item) => item.quality_stage_no !== null).map((item) => item.end_day),
    },
    after: {
      activity_count: template.items.length,
      master_version_id: template.id,
    },
  });

  const vendors = await vendorByPo(ctx.tx, storeId);
  try {
    for (const item of template.items) {
      const vendorId = item.po_type_code === null ? null : vendors.get(item.po_type_code) ?? null;
      const start = addDays(input.day1Date, item.start_day - 1);
      const end = addDays(input.day1Date, item.end_day - 1);
      await ctx.tx.query(
        `INSERT INTO tvastar.schedule_activity (
           store_id, schedule_master_version_id, activity_code, phase, title,
           responsible_role_code, po_type_code, assigned_vendor_company_id,
           start_day, end_day, planned_start_date, planned_end_date,
           forecast_start_date, forecast_end_date, depends_on_activity_codes,
           is_hold_point, quality_stage_no, status_code, sort_order
         ) VALUES (
           $1::bigint, $2::bigint, $3, $4, $5,
           $6::smallint, $7::smallint, $8::bigint,
           $9::smallint, $10::smallint, $11::date, $12::date,
           $11::date, $12::date, $13::text[],
           $14, $15::smallint, 4001, $16
         )`,
        [
          storeId,
          template.id,
          item.activity_code,
          item.phase,
          item.title,
          item.responsible_role_code,
          item.po_type_code,
          vendorId,
          item.start_day,
          item.end_day,
          start,
          end,
          item.depends_on_activity_codes,
          item.is_hold_point,
          item.quality_stage_no,
          item.sort_order,
        ],
      );
    }
  } catch (err) {
    if (isCapViolation(err)) capError();
    throw err;
  }

  const stages = template.items
    .filter((item) => item.quality_stage_no !== null)
    .sort((a, b) => (a.quality_stage_no ?? 0) - (b.quality_stage_no ?? 0));
  if (stages.length !== 5) {
    fieldError('quality_stage_no', 'occ_hold_points_invalid', 'Schedule template must define 5 quality hold points (DM-W447).');
  }
  const stageDays: number[] = [];
  for (const stage of stages) {
    const stageNo = stage.quality_stage_no ?? 0;
    const status = stageNo === 1 ? 4202 : 4201;
    stageDays.push(stage.end_day);
    const inserted = await ctx.tx.query<{ id: string }>(
      `INSERT INTO tvastar.quality_stage (
         store_id, schedule_master_version_id, stage_no, baseline_day, status_code, opened_at
       ) VALUES (
         $1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::smallint,
         CASE WHEN $3::smallint = 1 THEN $6::timestamptz ELSE NULL END
       )
       RETURNING id::text AS id`,
      [storeId, template.id, stageNo, stage.end_day, status, ctx.now.toISOString()],
    );
    const stageId = inserted.rows[0]?.id;
    if (!stageId) throw new AppError('INTERNAL_ERROR', 'Quality stage was not created.');
    await move(ctx, {
      fromCode: 0,
      toCode: status,
      subjectTable: 'quality_stage',
      subjectId: stageId,
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      after: { stage_no: stageNo, hold_day_no: stage.end_day },
    });
  }

  const updated = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `UPDATE tvastar.store
        SET construction_start_date = $2::date,
            version = version + 1
      WHERE id = $1::bigint
        AND version = $3
        AND status_code = 1005
      RETURNING version, status_code`,
    [storeId, input.day1Date, store.version],
  );
  const saved = updated.rows[0];
  if (!saved) versionConflict(store.version, store.status_code);
  const version = asInt(saved.version);
  return {
    httpStatus: 201,
    data: {
      store_id: storeId,
      activity_count: template.items.length,
      stage_days: stageDays,
      construction_start_date: input.day1Date,
      status_code: asInt(saved.status_code),
      version,
    },
    receipt: receipt(auditId, version, ctx.now, await holder(ctx.tx, PM_SIGNER, ctx.identity.userId, null)),
  };
}

interface CheckInput {
  readonly templateItemId: string;
  readonly resultCode: number;
  readonly findingNote?: string;
  readonly remark?: string;
}

async function ensureSignatureSlots(
  tx: Queryable,
  storeId: string,
  stageId: string,
  stageNo: number,
): Promise<void> {
  const existing = await tx.query(
    `SELECT 1 FROM tvastar.quality_stage_signature WHERE quality_stage_id = $1::bigint LIMIT 1`,
    [stageId],
  );
  if ((existing.rowCount ?? 0) > 0) return;
  const allocations = await tx.query<{ po_type_code: number | string; vendor_company_id: string }>(
    `SELECT po_type_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.vendor_allocation
      WHERE store_id = $1::bigint AND active = true AND proposal_status_code = 2920`,
    [storeId],
  );
  const wanted = stageNo === 2 ? [9101, 9102, 9103] : stageNo === 4
    ? allocations.rows.map((row) => asInt(row.po_type_code))
    : [GC_PO];
  const byVendor = new Map<string, number[]>();
  for (const po of wanted) {
    const match = allocations.rows.find((row) => asInt(row.po_type_code) === po);
    if (!match) continue;
    const list = byVendor.get(match.vendor_company_id) ?? [];
    list.push(po);
    byVendor.set(match.vendor_company_id, list);
  }
  await tx.query(
    `INSERT INTO tvastar.quality_stage_signature (
       store_id, quality_stage_id, signer_role_code, vendor_company_id,
       covered_po_type_codes, authorises_completion
     ) VALUES ($1::bigint, $2::bigint, $3::smallint, NULL, '{}'::smallint[], $4)`,
    [storeId, stageId, PM_SIGNER, stageNo === 5],
  );
  for (const [vendorId, poTypes] of byVendor) {
    await tx.query(
      `INSERT INTO tvastar.quality_stage_signature (
         store_id, quality_stage_id, signer_role_code, vendor_company_id,
         covered_po_type_codes, authorises_completion
       ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::smallint[], false)`,
      [storeId, stageId, VENDOR_SIGNER, vendorId, poTypes],
    );
  }
}

export async function captureQualityChecks(
  ctx: Ch4Ctx,
  storeId: string,
  stageNo: number,
  input: { readonly expectedVersion: number; readonly photoFileId?: string; readonly checks: readonly CheckInput[] },
): Promise<{ data: { stage_no: number; status_code: number; version: number; correction_id: string | null; correction_version: number | null; result_code: number }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.qual.capture');
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  const stageRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    checklist_run_id: string | null;
  }>(
    `SELECT id::text AS id, status_code, version, checklist_run_id::text AS checklist_run_id
       FROM tvastar.quality_stage
      WHERE store_id = $1::bigint AND stage_no = $2::smallint
      FOR UPDATE`,
    [storeId, stageNo],
  );
  const stage = stageRes.rows[0];
  if (!stage) throw new AppError('NOT_FOUND', 'Quality stage not found.');
  const stageVersion = asInt(stage.version);
  const stageStatus = asInt(stage.status_code);
  if (stageVersion !== input.expectedVersion) versionConflict(stageVersion, stageStatus);
  if (stageStatus !== 4202) {
    guardFailed('prior_quality_stage_signed', 'quality_stage', stage.id, 'This quality stage is not open.');
  }

  const itemIds = input.checks.map((check) => check.templateItemId);
  const itemRes = await ctx.tx.query<{
    id: string;
    requires_photo: boolean;
    na_allowed: boolean;
    camera_first: boolean;
    template_id: string;
  }>(
    `SELECT cti.id::text AS id, cti.requires_photo, cti.na_allowed, ct.camera_first,
            ct.id::text AS template_id
       FROM tvastar.checklist_template_item cti
       JOIN tvastar.checklist_template ct ON ct.id = cti.checklist_template_id
      WHERE cti.id = ANY($1::bigint[])`,
    [itemIds],
  );
  if (itemRes.rows.length !== new Set(itemIds).size) {
    fieldError('template_item_id', 'unknown_checklist_item', 'Checklist item is not on the quality template.');
  }
  const cameraFirst = itemRes.rows.some((row) => row.camera_first || row.requires_photo);
  if (cameraFirst) await requireCamera(ctx.tx, storeId, input.photoFileId, null);
  const templateId = itemRes.rows[0]?.template_id;
  if (!templateId) fieldError('template_item_id', 'unknown_checklist_item', 'Checklist item is not on the quality template.');

  let runId = stage.checklist_run_id;
  if (runId === null) {
    const run = await ctx.tx.query<{ id: string }>(
      `INSERT INTO tvastar.checklist_run (
         store_id, checklist_template_id, context_table, context_id, assigned_user_id
       ) VALUES ($1::bigint, $2::bigint, 'quality_stage', $3, $4::bigint)
       RETURNING id::text AS id`,
      [storeId, templateId, stage.id, ctx.identity.userId],
    );
    runId = run.rows[0]?.id ?? null;
    if (runId === null) throw new AppError('INTERNAL_ERROR', 'Checklist run was not created.');
    await ctx.tx.query(
      `UPDATE tvastar.quality_stage SET checklist_run_id = $2::bigint WHERE id = $1::bigint`,
      [stage.id, runId],
    );
  }

  await ensureSignatureSlots(ctx.tx, storeId, stage.id, stageNo);

  let correctionId: string | null = null;
  let correctionVersion: number | null = null;
  let resultCode = input.checks[0]?.resultCode ?? 4101;
  let auditId: string | null = null;
  for (const check of input.checks) {
    const item = itemRes.rows.find((row) => row.id === check.templateItemId);
    if (!item) fieldError('template_item_id', 'unknown_checklist_item', 'Checklist item is not on the quality template.');
    if (check.resultCode === 4103 && !item.na_allowed) {
      fieldError('result_code', 'na_not_allowed', 'NA is not allowed on this checklist item.');
    }
    if (check.resultCode === 4102 && (check.findingNote === undefined || check.findingNote.trim() === '')) {
      fieldError('finding_note', 'finding_required', 'Not OK needs a finding note.');
    }
    resultCode = check.resultCode;
    const answerId = generateUuidV7(ctx.now.getTime());
    await ctx.tx.query(
      `INSERT INTO tvastar.checklist_item_answer (
         id, checklist_run_id, template_item_id, result_code, remark, photo_file_id,
         answered_by, answered_at, server_received_at
       ) VALUES (
         $1::uuid, $2::bigint, $3::bigint, $4::smallint, $5, $6::uuid,
         $7::bigint, $8::timestamptz, $8::timestamptz
       )`,
      [
        answerId,
        runId,
        check.templateItemId,
        check.resultCode,
        check.remark ?? null,
        input.photoFileId ?? null,
        ctx.identity.userId,
        ctx.now.toISOString(),
      ],
    );
    if (check.resultCode === 4102) {
      await ctx.tx.query(
        `UPDATE tvastar.quality_stage
            SET first_time_pass_eligible = false
          WHERE id = $1::bigint`,
        [stage.id],
      );
      const vendor = await ctx.tx.query<{ vendor_company_id: string; po_type_code: number | string }>(
        `SELECT vendor_company_id::text AS vendor_company_id, po_type_code
           FROM tvastar.vendor_allocation
          WHERE store_id = $1::bigint AND active = true AND po_type_code = 9101
          LIMIT 1`,
        [storeId],
      );
      const inserted = await ctx.tx.query<{ id: string; version: number | string }>(
        `INSERT INTO tvastar.quality_check_correction (
           store_id, quality_stage_id, checklist_item_answer_id, status_code,
           assigned_vendor_company_id, assigned_po_type_code, finding_note, opened_at
         ) VALUES (
           $1::bigint, $2::bigint, $3::uuid, 4510,
           $4::bigint, $5::smallint, $6, $7::timestamptz
         )
         RETURNING id::text AS id, version`,
        [
          storeId,
          stage.id,
          answerId,
          vendor.rows[0]?.vendor_company_id ?? null,
          vendor.rows[0] ? asInt(vendor.rows[0].po_type_code) : null,
          check.findingNote ?? '',
          ctx.now.toISOString(),
        ],
      );
      correctionId = inserted.rows[0]?.id ?? null;
      correctionVersion = inserted.rows[0] ? asInt(inserted.rows[0].version) : null;
      if (correctionId === null) throw new AppError('INTERNAL_ERROR', 'Correction was not opened.');
      auditId = await move(ctx, {
        fromCode: 0,
        toCode: 4510,
        subjectTable: 'quality_check_correction',
        subjectId: correctionId,
        storeId,
        eventTypeCode: AUDIT_QUALITY,
        after: { stage_no: stageNo },
      });
    }
  }

  if (input.photoFileId !== undefined) {
    await ctx.tx.query(
      `INSERT INTO tvastar.store_file_link (
         file_id, store_id, artifact_kind_code, subject_table, subject_id, linked_by
       ) VALUES ($1::uuid, $2::bigint, 9348, 'quality_stage', $3, $4::bigint)`,
      [input.photoFileId, storeId, stage.id, ctx.identity.userId],
    );
  }
  if (auditId === null) {
    auditId = await stamp(ctx, {
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      subjectTable: 'quality_stage',
      subjectId: stage.id,
      after: { stage_no: stageNo, status_code: stageStatus },
    });
  }

  const bumped = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `UPDATE tvastar.quality_stage
        SET version = version + 1
      WHERE id = $1::bigint AND version = $2
      RETURNING version, status_code`,
    [stage.id, stageVersion],
  );
  const saved = bumped.rows[0];
  if (!saved) versionConflict(stageVersion, stageStatus);
  const version = asInt(saved.version);
  return {
    httpStatus: 201,
    data: {
      stage_no: stageNo,
      status_code: asInt(saved.status_code),
      version,
      correction_id: correctionId,
      correction_version: correctionVersion,
      result_code: resultCode,
    },
    receipt: receipt(
      auditId,
      version,
      ctx.now,
      await holder(ctx.tx, correctionId === null ? PM_SIGNER : VENDOR_SIGNER, null, null),
    ),
  };
}

export async function transitionCorrection(
  ctx: Ch4Ctx,
  storeId: string,
  correctionId: string,
  input: {
    readonly toCode: number;
    readonly expectedVersion: number;
    readonly fixNote?: string;
    readonly fixPhotoFileId?: string;
    readonly retestPhotoFileId?: string;
    readonly retestNote?: string;
  },
): Promise<{ data: { id: string; status_code: number; version: number }; receipt: WriteReceipt; httpStatus: number }> {
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  const res = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    quality_stage_id: string;
    assigned_vendor_company_id: string | null;
    checklist_item_answer_id: string;
    fix_photo_file_id: string | null;
    opened_at: Date | string;
    retest_round: number | string;
    photo_file_id: string | null;
  }>(
    `SELECT c.id::text AS id, c.status_code, c.version, c.quality_stage_id::text AS quality_stage_id,
            c.assigned_vendor_company_id::text AS assigned_vendor_company_id,
            c.checklist_item_answer_id::text AS checklist_item_answer_id,
            c.fix_photo_file_id::text AS fix_photo_file_id, c.opened_at, c.retest_round,
            a.photo_file_id::text AS photo_file_id
       FROM tvastar.quality_check_correction c
       JOIN tvastar.checklist_item_answer a ON a.id = c.checklist_item_answer_id
      WHERE c.id = $1::bigint AND c.store_id = $2::bigint
      FOR UPDATE OF c`,
    [correctionId, storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Correction not found.');
  const current = asInt(row.status_code);
  const version = asInt(row.version);
  if (version !== input.expectedVersion) versionConflict(version, current);

  if (input.toCode === 4520) {
    if (ctx.identity.vendorCompanyId === null || ctx.identity.vendorCompanyId !== row.assigned_vendor_company_id) {
      throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned vendor can record this fix.');
    }
    if (!ctx.identity.allowedActions.includes('ch4.qual.sign') && !ctx.identity.allowedActions.includes('ch4.today.submit')) {
      throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
    }
    if (input.fixNote === undefined) fieldError('fix_note', 'fix_note_required', 'Vendor fix needs a fix note.');
  } else if (input.toCode === 4530 || input.toCode === 4540) {
    assertAction(ctx.identity, 'ch4.qual.capture');
    if (input.retestPhotoFileId === undefined) {
      cameraRequired('PM retest needs a fresh camera photo (9301, DM-W309).');
    }
    if (input.retestNote === undefined) fieldError('retest_note', 'retest_note_required', 'PM retest needs a note.');
    if (input.retestPhotoFileId === row.photo_file_id || input.retestPhotoFileId === row.fix_photo_file_id) {
      cameraRequired('PM retest needs a fresh camera photo distinct from the original (9301, DM-W309).');
    }
    await requireCamera(ctx.tx, storeId, input.retestPhotoFileId, new Date(row.opened_at));
  } else {
    fieldError('to_code', 'unsupported_correction_target', 'Correction can move to fix, pass, or fail.');
  }

  const auditId = await move(ctx, {
    fromCode: current,
    toCode: input.toCode,
    subjectTable: 'quality_check_correction',
    subjectId: correctionId,
    storeId,
    eventTypeCode: AUDIT_QUALITY,
    guardContext: input.toCode === 4530 || input.toCode === 4540
      ? { cameraPhotoPresent: true, captureSourceCode: CAMERA }
      : {},
    after: { stage_id: row.quality_stage_id },
  });

  if (input.toCode === 4530 || input.toCode === 4540) {
    const round = asInt(row.retest_round) + 1;
    await ctx.tx.query(
      `INSERT INTO tvastar.quality_check_retest_log (
         correction_id, retest_round, result_code, photo_file_id, note, tested_by, tested_at
       ) VALUES ($1::bigint, $2::smallint, $3::smallint, $4::uuid, $5, $6::bigint, $7::timestamptz)`,
      [correctionId, round, input.toCode, input.retestPhotoFileId, input.retestNote, ctx.identity.userId, ctx.now.toISOString()],
    );
    if (input.toCode === 4530) {
      await ctx.tx.query(
        `UPDATE tvastar.checklist_item_answer
            SET result_code = 4101,
                photo_file_id = $2::uuid,
                version = version + 1
          WHERE id = $1::uuid`,
        [row.checklist_item_answer_id, input.retestPhotoFileId],
      );
    }
  }

  const updated = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `UPDATE tvastar.quality_check_correction
        SET status_code = $3::smallint,
            fix_note = COALESCE($4, fix_note),
            fix_submitted_by = CASE WHEN $3::smallint = 4520 THEN $5::bigint ELSE fix_submitted_by END,
            fix_submitted_at = CASE WHEN $3::smallint = 4520 THEN $6::timestamptz ELSE fix_submitted_at END,
            retest_round = CASE WHEN $3::smallint IN (4530, 4540) THEN retest_round + 1 ELSE retest_round END,
            last_retest_photo_file_id = CASE WHEN $3::smallint IN (4530, 4540) THEN $7::uuid ELSE last_retest_photo_file_id END,
            last_retest_by = CASE WHEN $3::smallint IN (4530, 4540) THEN $5::bigint ELSE last_retest_by END,
            last_retest_at = CASE WHEN $3::smallint IN (4530, 4540) THEN $6::timestamptz ELSE last_retest_at END,
            fix_photo_file_id = CASE WHEN $3::smallint = 4520 AND $8::uuid IS NOT NULL THEN $8::uuid ELSE fix_photo_file_id END,
            version = version + 1
      WHERE id = $1::bigint AND version = $2
      RETURNING version, status_code`,
    [
      correctionId,
      version,
      input.toCode,
      input.fixNote ?? null,
      ctx.identity.userId,
      ctx.now.toISOString(),
      input.retestPhotoFileId ?? null,
      input.fixPhotoFileId ?? null,
    ],
  );
  const saved = updated.rows[0];
  if (!saved) versionConflict(version, current);
  const nextVersion = asInt(saved.version);
  return {
    httpStatus: 200,
    data: { id: correctionId, status_code: asInt(saved.status_code), version: nextVersion },
    receipt: receipt(auditId, nextVersion, ctx.now, null),
  };
}

async function stageReady(tx: Queryable, stageId: string, runId: string | null): Promise<boolean> {
  if (runId === null) return false;
  const open = await tx.query(
    `SELECT 1 FROM tvastar.quality_check_correction
      WHERE quality_stage_id = $1::bigint AND status_code IN (4510, 4520, 4540)
      LIMIT 1`,
    [stageId],
  );
  if ((open.rowCount ?? 0) > 0) return false;
  const pending = await tx.query(
    `SELECT 1
       FROM tvastar.checklist_template_item cti
       JOIN tvastar.checklist_run cr ON cr.id = $1::bigint
      WHERE cti.checklist_template_id = cr.checklist_template_id
        AND NOT EXISTS (
          SELECT 1 FROM tvastar.checklist_item_answer a
           WHERE a.checklist_run_id = cr.id
             AND a.template_item_id = cti.id
             AND (
               a.result_code = 4101
               OR (a.result_code = 4103 AND cti.na_allowed = true)
             )
             AND (cti.requires_photo = false OR a.photo_file_id IS NOT NULL)
        )
      LIMIT 1`,
    [runId],
  );
  return (pending.rowCount ?? 0) === 0;
}

async function openNextStage(ctx: Ch4Ctx, storeId: string, stageNo: number): Promise<void> {
  if (stageNo >= 5) return;
  const next = await ctx.tx.query<{ id: string; status_code: number | string }>(
    `SELECT id::text AS id, status_code
       FROM tvastar.quality_stage
      WHERE store_id = $1::bigint AND stage_no = $2::smallint
      FOR UPDATE`,
    [storeId, stageNo + 1],
  );
  const row = next.rows[0];
  if (!row || asInt(row.status_code) !== 4201) return;
  await move(ctx, {
    fromCode: 4201,
    toCode: 4202,
    subjectTable: 'quality_stage',
    subjectId: row.id,
    storeId,
    eventTypeCode: AUDIT_QUALITY,
    after: { stage_no: stageNo + 1 },
  });
  await ctx.tx.query(
    `UPDATE tvastar.quality_stage
        SET status_code = 4202,
            opened_at = $2::timestamptz,
            version = version + 1
      WHERE id = $1::bigint AND status_code = 4201`,
    [row.id, ctx.now.toISOString()],
  );
}

export async function signQualityStage(
  ctx: Ch4Ctx,
  storeId: string,
  stageNo: number,
  expectedVersion: number,
): Promise<{ data: { stage_no: number; status_code: number; version: number }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.qual.sign');
  if (stageNo === 5 && ctx.identity.vendorCompanyId === null) {
    throw new AppError('FORBIDDEN_ROLE', 'Stage 5 completion is the Day-16 handover, not a stage signature.');
  }
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  const stageRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    checklist_run_id: string | null;
  }>(
    `SELECT id::text AS id, status_code, version, checklist_run_id::text AS checklist_run_id
       FROM tvastar.quality_stage
      WHERE store_id = $1::bigint AND stage_no = $2::smallint
      FOR UPDATE`,
    [storeId, stageNo],
  );
  const stage = stageRes.rows[0];
  if (!stage) throw new AppError('NOT_FOUND', 'Quality stage not found.');
  const stageVersion = asInt(stage.version);
  const stageStatus = asInt(stage.status_code);
  if (stageVersion !== expectedVersion) versionConflict(stageVersion, stageStatus);
  if (stageStatus !== 4202) {
    guardFailed('all_quality_checks_and_signers_complete', 'quality_stage', stage.id, 'This quality stage is not open for signature.');
  }
  if (!(await stageReady(ctx.tx, stage.id, stage.checklist_run_id))) {
    guardFailed('all_quality_checks_and_signers_complete', 'quality_stage', stage.id, 'Quality checks are not all OK.');
  }

  const slotRes = await ctx.tx.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.quality_stage_signature
      WHERE quality_stage_id = $1::bigint
        AND signed_at IS NULL
        AND (
          ($2::bigint IS NULL AND vendor_company_id IS NULL AND signer_role_code = 9002)
          OR ($2::bigint IS NOT NULL AND vendor_company_id = $2::bigint AND signer_role_code = 9019)
        )
      FOR UPDATE`,
    [stage.id, ctx.identity.vendorCompanyId],
  );
  const slot = slotRes.rows[0];
  if (!slot) throw new AppError('FORBIDDEN_SCOPE', 'No open signature slot matches you on this stage.');
  await ctx.tx.query(
    `UPDATE tvastar.quality_stage_signature
        SET signed_by = $2::bigint,
            signed_at = $3::timestamptz,
            version = version + 1
      WHERE id = $1::bigint AND signed_at IS NULL`,
    [slot.id, ctx.identity.userId, ctx.now.toISOString()],
  );
  if (ctx.identity.vendorCompanyId === null) {
    await ctx.tx.query(
      `UPDATE tvastar.quality_stage
          SET pm_signed_by = $2::bigint, pm_signed_at = $3::timestamptz
        WHERE id = $1::bigint`,
      [stage.id, ctx.identity.userId, ctx.now.toISOString()],
    );
  } else {
    await ctx.tx.query(
      `UPDATE tvastar.quality_stage
          SET vendor_signed_by = $2::bigint, vendor_signed_at = $3::timestamptz
        WHERE id = $1::bigint`,
      [stage.id, ctx.identity.userId, ctx.now.toISOString()],
    );
  }

  const unsigned = await ctx.tx.query(
    `SELECT 1 FROM tvastar.quality_stage_signature
      WHERE quality_stage_id = $1::bigint AND signed_at IS NULL
      LIMIT 1`,
    [stage.id],
  );
  let status = 4202;
  let auditId: string | null = null;
  if ((unsigned.rowCount ?? 0) === 0) {
    // On Stage 5, if PM already authorised completion first (pm_handover_signed_at IS NOT NULL) and vendor signs second,
    // complete construction and open Chapter 5 tasks automatically so Stage 5 never dead-ends (24-ch4 L1215).
    const pmHandover =
      stageNo === 5
        ? await ctx.tx.query<{ signed: boolean }>(
            `SELECT (pm_handover_signed_at IS NOT NULL) AS signed FROM tvastar.quality_stage WHERE id = $1::bigint`,
            [stage.id],
          )
        : { rows: [] as { signed: boolean }[] };
    await ctx.tx.query(
      `UPDATE tvastar.quality_stage
          SET pm_signed_by = COALESCE(pm_signed_by, $2::bigint),
              pm_signed_at = COALESCE(pm_signed_at, $3::timestamptz)
        WHERE id = $1::bigint`,
      [stage.id, ctx.identity.userId, ctx.now.toISOString()],
    );
    auditId = await move(ctx, {
      fromCode: 4202,
      toCode: 4203,
      subjectTable: 'quality_stage',
      subjectId: stage.id,
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      after: { stage_no: stageNo },
    });
    status = 4203;
    if (stageNo === 5 && pmHandover.rows[0]?.signed === true) {
      const endDate = indiaDateFromInstant(ctx.now);
      await ctx.tx.query(
        `UPDATE tvastar.store
            SET construction_end_date = $2::date,
                version = version + 1
          WHERE id = $1::bigint AND status_code = 1005`,
        [storeId, endDate],
      );
      await openChapter5Tasks(ctx, store, endDate);
      await maybeScoreVendor(ctx, store, auditId, endDate);
    } else {
      await openNextStage(ctx, storeId, stageNo);
    }
  }
  if (auditId === null) {
    auditId = await stamp(ctx, {
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      subjectTable: 'quality_stage',
      subjectId: stage.id,
      after: { stage_no: stageNo, status_code: status },
    });
  }
  const bumped = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `UPDATE tvastar.quality_stage
        SET status_code = $3::smallint,
            signed_complete_at = CASE WHEN $3::smallint = 4203 THEN $4::timestamptz ELSE signed_complete_at END,
            version = version + 1
      WHERE id = $1::bigint AND version = $2
      RETURNING version, status_code`,
    [stage.id, stageVersion, status, ctx.now.toISOString()],
  );
  const saved = bumped.rows[0];
  if (!saved) versionConflict(stageVersion, stageStatus);
  return {
    httpStatus: 200,
    data: { stage_no: stageNo, status_code: asInt(saved.status_code), version: asInt(saved.version) },
    receipt: receipt(auditId, asInt(saved.version), ctx.now, null),
  };
}

async function userForRole(tx: Queryable, roleCode: number, store: StoreRow): Promise<string | null> {
  // Prefer store-assigned holder first, then city/zone/all-India grant matching store geography (DM-W460)
  const assigned = await tx.query<{ id: string }>(
    `SELECT a.user_id::text AS id
       FROM tvastar.user_store_assignment a
       JOIN tvastar.app_user u ON u.id = a.user_id AND u.active = true
      WHERE a.store_id = $1::bigint AND a.role_code = $2::smallint AND a.revoked_at IS NULL
      ORDER BY a.id DESC
      LIMIT 1`,
    [store.id, roleCode],
  );
  if (assigned.rows[0]?.id) return assigned.rows[0].id;

  const res = await tx.query<{ id: string }>(
    `SELECT g.user_id::text AS id
       FROM tvastar.user_role_grant g
       JOIN tvastar.app_user u ON u.id = g.user_id AND u.active = true
       JOIN tvastar.city c ON c.id = $2::bigint
      WHERE g.role_code = $1::smallint
        AND g.revoked_at IS NULL
        AND (g.city_id IS NULL OR g.city_id = c.id)
        AND (g.zone_id IS NULL OR g.zone_id = c.zone_id)
      ORDER BY (g.city_id IS NOT NULL) DESC, (g.zone_id IS NOT NULL) DESC, g.id DESC
      LIMIT 1`,
    [roleCode, store.city_id],
  );
  return res.rows[0]?.id ?? null;
}

async function openChapter5Tasks(ctx: Ch4Ctx, store: StoreRow, endDate: string): Promise<string[]> {
  const steps: ReadonlyArray<{
    readonly stepKey: string;
    readonly ownerRoleCode: number | null;
    readonly screen: string;
    readonly dueDays: number | null;
    readonly noLimit: boolean;
  }> = [
    { stepKey: '5.1', ownerRoleCode: 9012, screen: 's_ch5_takeover_admin', dueDays: 2, noLimit: false },
    { stepKey: '5.2', ownerRoleCode: 9007, screen: 's_ch5_takeover_retail', dueDays: 2, noLimit: false },
    { stepKey: '5.3', ownerRoleCode: null, screen: 's_ch5_walkthrough', dueDays: null, noLimit: false },
    { stepKey: '5.7', ownerRoleCode: 9011, screen: 's_ch5_compliance', dueDays: null, noLimit: true },
  ];
  const opened: string[] = [];
  for (const step of steps) {
    const owner = step.ownerRoleCode === null ? store.pm_user_id : await userForRole(ctx.tx, step.ownerRoleCode, store);
    if (owner === null) {
      guardFailed('ch4_entry_gate_cleared', 'task', null, `No active user holds the owner role for ${step.stepKey}.`);
    }
    const due = step.dueDays === null
      ? null
      : indiaDateTimeToUtc(addCalendarDays(endDate, step.dueDays), 12, 0, 0).toISOString();
    const inserted = await ctx.tx.query<{ step_key: string }>(
      `INSERT INTO tvastar.task (
         store_id, step_key, cycle_no, target_screen_id, title_summary,
         owner_user_id, original_owner_user_id, status_code, no_limit, due_at
       )
       SELECT $1::bigint, $2, 1, $3, $2, $4::bigint, $4::bigint, $5::smallint, $6, $7::timestamptz
        WHERE NOT EXISTS (
          SELECT 1 FROM tvastar.task t
           WHERE t.store_id = $1::bigint AND t.step_key = $2 AND t.status_code IN (8310, 8320)
        )
       RETURNING step_key`,
      [store.id, step.stepKey, step.screen, owner, OPEN_TASK, step.noLimit, due],
    );
    if (inserted.rows[0]) opened.push(inserted.rows[0].step_key);
    else opened.push(step.stepKey);
  }
  return opened;
}

async function maybeScoreVendor(ctx: Ch4Ctx, store: StoreRow, auditId: string, endDate: string): Promise<void> {
  const master = await ctx.tx.query<{ id: string; payload_json: Record<string, unknown> | null }>(
    `SELECT id::text AS id, payload_json
       FROM tvastar.master_version
      WHERE kind_code = 9716 AND sub_key = 'vendor_points' AND effective_to IS NULL
      ORDER BY version_no DESC
      LIMIT 1`,
    [],
  );
  const versionId = master.rows[0]?.id;
  if (versionId === undefined) return;
  const cfg = master.rows[0]?.payload_json ?? {};
  const plannedRes = await ctx.tx.query<{ planned_end: string | null }>(
    `SELECT max(forecast_end_date)::text AS planned_end
       FROM tvastar.schedule_activity
      WHERE store_id = $1::bigint`,
    [store.id],
  );
  const plannedEnd = plannedRes.rows[0]?.planned_end ? plannedRes.rows[0].planned_end.slice(0, 10) : null;
  let pointsDelta = 0;
  let ruleKey = 'handover_on_time';
  if (plannedEnd !== null) {
    if (endDate <= plannedEnd) {
      const onTimeBonus = Number(cfg['handover_on_time'] ?? 2);
      pointsDelta = Number.isInteger(onTimeBonus) ? onTimeBonus : 0;
      ruleKey = 'handover_on_time';
    } else {
      const latePenalty = Number(cfg['handover_late'] ?? -2);
      pointsDelta = Number.isInteger(latePenalty) ? latePenalty : 0;
      ruleKey = 'handover_late';
    }
  }
  if (pointsDelta === 0) return;

  const vendor = await ctx.tx.query<{ vendor_company_id: string }>(
    `SELECT vendor_company_id::text AS vendor_company_id
       FROM tvastar.vendor_allocation
      WHERE store_id = $1::bigint AND active = true AND po_type_code = 9101
      LIMIT 1`,
    [store.id],
  );
  const vendorId = vendor.rows[0]?.vendor_company_id;
  if (vendorId === undefined) return;
  await ctx.tx.query(
    `INSERT INTO tvastar.score_event (
       store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
       rule_key, dedupe_key, subject_table, subject_id, points_delta,
       points_config_version_id, reason
     ) VALUES (
       $1::bigint, $2::bigint, 9787, $3::bigint,
       $4, $5, 'store', $1, $6::integer,
       $7::bigint, $4
     )
     ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING`,
    [store.id, vendorId, auditId, ruleKey, `ch4:${store.id}:9787:${vendorId}`, pointsDelta, versionId],
  );
}

export async function authoriseDay16(
  ctx: Ch4Ctx,
  storeId: string,
  expectedVersion: number,
): Promise<{ data: { stage_no: number; status_code: number; version: number; construction_end_date: string | null; construction_completed: boolean; opened_step_keys: string[] }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.qual.day16_close');
  if (ctx.identity.vendorCompanyId !== null) {
    throw new AppError('FORBIDDEN_ROLE', 'Day-16 handover is the assigned project manager action.');
  }
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  assertStorePm(ctx.identity, store);
  const stageRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    checklist_run_id: string | null;
  }>(
    `SELECT id::text AS id, status_code, version, checklist_run_id::text AS checklist_run_id
       FROM tvastar.quality_stage
      WHERE store_id = $1::bigint AND stage_no = 5
      FOR UPDATE`,
    [storeId],
  );
  const stage = stageRes.rows[0];
  if (!stage) throw new AppError('NOT_FOUND', 'Quality stage 5 not found.');
  const stageVersion = asInt(stage.version);
  const stageStatus = asInt(stage.status_code);
  if (stageVersion !== expectedVersion) versionConflict(stageVersion, stageStatus);
  if (stageStatus !== 4202) {
    guardFailed('all_quality_checks_and_signers_complete', 'quality_stage', stage.id, 'Stage 5 is not open.');
  }
  if (!(await stageReady(ctx.tx, stage.id, stage.checklist_run_id))) {
    guardFailed('all_quality_checks_and_signers_complete', 'quality_stage', stage.id, 'Stage 5 checks are not all OK.');
  }
  await ctx.tx.query(
    `UPDATE tvastar.quality_stage_signature
        SET signed_by = $2::bigint, signed_at = $3::timestamptz, version = version + 1
      WHERE quality_stage_id = $1::bigint
        AND signer_role_code = 9002
        AND vendor_company_id IS NULL
        AND signed_at IS NULL`,
    [stage.id, ctx.identity.userId, ctx.now.toISOString()],
  );
  await ctx.tx.query(
    `UPDATE tvastar.quality_stage
        SET pm_signed_by = $2::bigint,
            pm_signed_at = $3::timestamptz,
            pm_handover_signed_by = $2::bigint,
            pm_handover_signed_at = $3::timestamptz
      WHERE id = $1::bigint`,
    [stage.id, ctx.identity.userId, ctx.now.toISOString()],
  );
  const unsigned = await ctx.tx.query(
    `SELECT 1 FROM tvastar.quality_stage_signature
      WHERE quality_stage_id = $1::bigint AND signed_at IS NULL
      LIMIT 1`,
    [stage.id],
  );
  const complete = (unsigned.rowCount ?? 0) === 0;
  let auditId: string | null = null;
  let status = 4202;
  let endDate: string | null = null;
  let opened: string[] = [];
  if (complete) {
    auditId = await move(ctx, {
      fromCode: 4202,
      toCode: 4203,
      subjectTable: 'quality_stage',
      subjectId: stage.id,
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      after: { stage_no: 5, is_complete: true },
    });
    status = 4203;
    endDate = indiaDateFromInstant(ctx.now);
    await ctx.tx.query(
      `UPDATE tvastar.store
          SET construction_end_date = $2::date,
              version = version + 1
        WHERE id = $1::bigint AND status_code = 1005`,
      [storeId, endDate],
    );
    opened = await openChapter5Tasks(ctx, store, endDate);
    await maybeScoreVendor(ctx, store, auditId, endDate);
  }
  if (auditId === null) {
    auditId = await stamp(ctx, {
      storeId,
      eventTypeCode: AUDIT_QUALITY,
      subjectTable: 'quality_stage',
      subjectId: stage.id,
      after: { stage_no: 5, status_code: status },
    });
  }
  const bumped = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.quality_stage
        SET status_code = $3::smallint,
            signed_complete_at = CASE WHEN $3::smallint = 4203 THEN $4::timestamptz ELSE signed_complete_at END,
            version = version + 1
      WHERE id = $1::bigint AND version = $2
      RETURNING version`,
    [stage.id, stageVersion, status, ctx.now.toISOString()],
  );
  const saved = bumped.rows[0];
  if (!saved) versionConflict(stageVersion, stageStatus);
  return {
    httpStatus: 200,
    data: {
      stage_no: 5,
      status_code: status,
      version: asInt(saved.version),
      construction_end_date: endDate,
      construction_completed: complete,
      opened_step_keys: opened,
    },
    receipt: receipt(auditId, asInt(saved.version), ctx.now, null),
  };
}

function isLate(now: Date, reportDate: string): boolean {
  return now.getTime() >= indiaDateTimeToUtc(reportDate, 22, 0, 0).getTime();
}

export async function submitDailyUpdate(
  ctx: Ch4Ctx,
  storeId: string,
  input: {
    readonly reportDate: string;
    readonly manpowerCount?: number;
    readonly items: readonly { readonly scheduleActivityId: string; readonly reportedStatusCode: number; readonly photoFileId: string }[];
  },
): Promise<{ data: { id: string; status_code: number; version: number; received_late: boolean }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.today.submit');
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  if (store.construction_start_date === null) {
    guardFailed('daily_report_complete_and_scoped', 'store', storeId, 'Day 1 is not set.');
  }
  const today = indiaDateFromInstant(ctx.now);
  if (input.reportDate > today) fieldError('report_date', 'report_in_future', 'Report date cannot be after today (IST).');
  const vendorId = ctx.identity.vendorCompanyId;
  const pmOwn = vendorId === null;
  if (pmOwn) assertStorePm(ctx.identity, store);
  const late = isLate(ctx.now, input.reportDate);
  const status = pmOwn ? 4403 : 4402;
  const updateId = generateUuidV7(ctx.now.getTime());
  for (const item of input.items) {
    await requireCamera(ctx.tx, storeId, item.photoFileId, null);
    const activity = await ctx.tx.query<{
      id: string;
      status_code: number | string;
      assigned_vendor_company_id: string | null;
      forecast_start_date: Date | string;
    }>(
      `SELECT id::text AS id, status_code, assigned_vendor_company_id::text AS assigned_vendor_company_id,
              forecast_start_date
         FROM tvastar.schedule_activity
        WHERE id = $1::bigint AND store_id = $2::bigint
        FOR UPDATE`,
      [item.scheduleActivityId, storeId],
    );
    const row = activity.rows[0];
    if (!row) throw new AppError('NOT_FOUND', 'Schedule activity not found.');
    if (pmOwn && row.assigned_vendor_company_id !== null) {
      throw new AppError('FORBIDDEN_SCOPE', 'Project manager daily updates cover PM-owned activities.');
    }
    if (!pmOwn && row.assigned_vendor_company_id !== vendorId) {
      throw new AppError('FORBIDDEN_SCOPE', 'Vendor daily updates cover that vendor\'s activities.');
    }
    const fromStatus = asInt(row.status_code);
    if (fromStatus !== item.reportedStatusCode) {
      await move(ctx, {
        fromCode: fromStatus,
        toCode: item.reportedStatusCode,
        subjectTable: 'schedule_activity',
        subjectId: row.id,
        storeId,
        eventTypeCode: AUDIT_DAILY,
        guardContext: { cameraPhotoPresent: true, captureSourceCode: CAMERA },
        after: { activity_id: row.id },
      });
    }
    await ctx.tx.query(
      `UPDATE tvastar.schedule_activity
          SET status_code = $2::smallint,
              actual_start_date = COALESCE(actual_start_date, CASE WHEN $2::smallint IN (4002, 4003) THEN $3::date ELSE NULL END),
              actual_end_date = CASE WHEN $2::smallint = 4003 THEN $3::date ELSE actual_end_date END,
              forecast_end_date = GREATEST(forecast_end_date, $3::date),
              version = version + 1
        WHERE id = $1::bigint`,
      [row.id, item.reportedStatusCode, input.reportDate],
    );
  }

  const due = indiaDateTimeToUtc(addCalendarDays(input.reportDate, 1), 12, 0, 0).toISOString();
  const existingDu = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    received_late: boolean;
  }>(
    `SELECT id::text AS id, status_code, version, received_late
       FROM tvastar.daily_update
      WHERE store_id = $1::bigint
        AND report_date = $2::date
        AND COALESCE(vendor_company_id, 0) = COALESCE($3::bigint, 0)
      FOR UPDATE`,
    [storeId, input.reportDate, vendorId],
  );

  let effectiveId = updateId;
  let fromDailyCode = 0;
  let effectiveLate = late;
  let effectiveVersion = 1;

  if (existingDu.rows[0]) {
    const prior = existingDu.rows[0];
    const priorStatus = asInt(prior.status_code);
    if (priorStatus !== 4401 && priorStatus !== 4404 && priorStatus !== 4410) {
      throw new AppError('DUPLICATE_CONFLICT', 'A daily update for this date is already submitted or confirmed.');
    }
    effectiveId = prior.id;
    fromDailyCode = priorStatus;
    effectiveLate = prior.received_late || late;
    await ctx.tx.query(`DELETE FROM tvastar.daily_update_photo_link WHERE daily_update_id = $1::uuid`, [effectiveId]);
    await ctx.tx.query(`DELETE FROM tvastar.daily_update_item WHERE daily_update_id = $1::uuid`, [effectiveId]);
    const upd = await ctx.tx.query<{ version: number | string }>(
      `UPDATE tvastar.daily_update
          SET status_code = $2::smallint,
              source_kind_code = $3::smallint,
              manpower_count = $4::smallint,
              submitted_by = $5::bigint,
              submitted_at = $6::timestamptz,
              server_received_at = $6::timestamptz,
              received_late = $7,
              confirmation_due_at = $8::timestamptz,
              confirmed_by = CASE WHEN $2::smallint = 4403 THEN $5::bigint ELSE NULL END,
              confirmed_at = CASE WHEN $2::smallint = 4403 THEN $6::timestamptz ELSE NULL END,
              version = version + 1
        WHERE id = $1::uuid
        RETURNING version`,
      [
        effectiveId,
        status,
        pmOwn ? 9504 : 9503,
        input.manpowerCount ?? null,
        ctx.identity.userId,
        ctx.now.toISOString(),
        effectiveLate,
        due,
      ],
    );
    effectiveVersion = asInt(upd.rows[0]?.version) || asInt(prior.version) + 1;
  } else {
    await ctx.tx.query(
      `INSERT INTO tvastar.daily_update (
         id, store_id, report_date, vendor_company_id, status_code, source_kind_code,
         manpower_count, submitted_by, submitted_at, server_received_at, received_late,
         confirmation_due_at, confirmed_by, confirmed_at
       ) VALUES (
         $1::uuid, $2::bigint, $3::date, $4::bigint, $5::smallint, $6::smallint,
         $7::smallint, $8::bigint, $9::timestamptz, $9::timestamptz, $10,
         $11::timestamptz,
         CASE WHEN $5::smallint = 4403 THEN $8::bigint ELSE NULL END,
         CASE WHEN $5::smallint = 4403 THEN $9::timestamptz ELSE NULL END
       )`,
      [
        effectiveId,
        storeId,
        input.reportDate,
        vendorId,
        status,
        pmOwn ? 9504 : 9503,
        input.manpowerCount ?? null,
        ctx.identity.userId,
        ctx.now.toISOString(),
        effectiveLate,
        due,
      ],
    );
  }
  for (const item of input.items) {
    const itemId = generateUuidV7(ctx.now.getTime());
    await ctx.tx.query(
      `INSERT INTO tvastar.daily_update_item (
         id, daily_update_id, schedule_activity_id, reported_status_code,
         confirmed_status_code, is_pm_confirmed
       ) VALUES ($1::uuid, $2::uuid, $3::bigint, $4::smallint, CASE WHEN $5 THEN $4::smallint ELSE NULL END, $5)`,
      [itemId, effectiveId, item.scheduleActivityId, item.reportedStatusCode, pmOwn],
    );
    await ctx.tx.query(
      `INSERT INTO tvastar.daily_update_photo_link (
         store_id, daily_update_id, daily_update_item_id, file_id, visibly_ticked_by, ticked_at
       ) VALUES ($1::bigint, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6::timestamptz)`,
      [storeId, effectiveId, itemId, item.photoFileId, ctx.identity.userId, ctx.now.toISOString()],
    );
  }
  await snapshotDailyUpdateVersion(ctx, effectiveId, fromDailyCode === 0 ? 'submitted' : 'resubmitted');
  await recomputeStoreBoardHealth(ctx.tx, storeId, ctx.now);
  const auditId = await move(ctx, {
    fromCode: fromDailyCode,
    toCode: status,
    subjectTable: 'daily_update',
    subjectId: effectiveId,
    storeId,
    eventTypeCode: AUDIT_DAILY,
    after: { is_late: effectiveLate },
  });
  return {
    httpStatus: fromDailyCode === 0 ? 201 : 200,
    data: { id: effectiveId, status_code: status, version: effectiveVersion, received_late: effectiveLate },
    receipt: receipt(auditId, effectiveVersion, ctx.now, null),
  };
}

export async function transitionDailyUpdate(
  ctx: Ch4Ctx,
  storeId: string,
  updateId: string,
  toCode: number,
  expectedVersion: number,
): Promise<{ data: { id: string; status_code: number; version: number; received_late: boolean }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.upd.pm_decide');
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  assertStorePm(ctx.identity, store);
  if (toCode !== 4403 && toCode !== 4410) {
    fieldError('to_code', 'unsupported_daily_target', 'PM can confirm or return a daily update.');
  }
  const res = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    received_late: boolean;
  }>(
    `SELECT id::text AS id, status_code, version, received_late
       FROM tvastar.daily_update
      WHERE id = $1::uuid AND store_id = $2::bigint
      FOR UPDATE`,
    [updateId, storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Daily update not found.');
  const current = asInt(row.status_code);
  const version = asInt(row.version);
  if (version !== expectedVersion) versionConflict(version, current);
  const auditId = await move(ctx, {
    fromCode: current,
    toCode,
    subjectTable: 'daily_update',
    subjectId: updateId,
    storeId,
    eventTypeCode: AUDIT_DAILY,
    after: { is_late: row.received_late },
  });
  const updated = await ctx.tx.query<{ version: number | string; status_code: number | string; received_late: boolean }>(
    `UPDATE tvastar.daily_update
        SET status_code = $3::smallint,
            confirmed_by = CASE WHEN $3::smallint = 4403 THEN $4::bigint ELSE confirmed_by END,
            confirmed_at = CASE WHEN $3::smallint = 4403 THEN $5::timestamptz ELSE confirmed_at END,
            returned_at = CASE WHEN $3::smallint = 4410 THEN $5::timestamptz ELSE returned_at END,
            revision_count = CASE WHEN $3::smallint = 4410 THEN revision_count + 1 ELSE revision_count END,
            version = version + 1
      WHERE id = $1::uuid AND version = $2
      RETURNING version, status_code, received_late`,
    [updateId, version, toCode, ctx.identity.userId, ctx.now.toISOString()],
  );
  const saved = updated.rows[0];
  if (!saved) versionConflict(version, current);
  await snapshotDailyUpdateVersion(ctx, updateId, `transition_${current}_to_${toCode}`);
  await recomputeStoreBoardHealth(ctx.tx, storeId, ctx.now);
  return {
    httpStatus: 200,
    data: {
      id: updateId,
      status_code: asInt(saved.status_code),
      version: asInt(saved.version),
      received_late: saved.received_late,
    },
    receipt: receipt(auditId, asInt(saved.version), ctx.now, null),
  };
}


async function snapshotDailyUpdateVersion(ctx: Ch4Ctx, dailyUpdateId: string, changeReason: string): Promise<void> {
  await ctx.tx.query(
    `INSERT INTO tvastar.daily_update_version (daily_update_id, version_no, snapshot_json, change_reason, recorded_by)
     SELECT $1::uuid,
            COALESCE((SELECT MAX(version_no) FROM tvastar.daily_update_version WHERE daily_update_id = $1::uuid), 0) + 1,
            to_jsonb(d), $2, $3::bigint
       FROM tvastar.daily_update d WHERE d.id = $1::uuid`,
    [dailyUpdateId, changeReason, ctx.identity.userId],
  );
}

async function snapshotDelayClaimVersion(ctx: Ch4Ctx, delayClaimId: string): Promise<void> {
  await ctx.tx.query(
    `INSERT INTO tvastar.delay_claim_version (delay_claim_id, version_no, snapshot_json, recorded_by)
     SELECT $1::bigint,
            COALESCE((SELECT MAX(version_no) FROM tvastar.delay_claim_version WHERE delay_claim_id = $1::bigint), 0) + 1,
            to_jsonb(c), $2::bigint
       FROM tvastar.delay_claim c WHERE c.id = $1::bigint`,
    [delayClaimId, ctx.identity.userId],
  );
}

export async function submitDelayClaim(
  ctx: Ch4Ctx,
  storeId: string,
  input: {
    readonly missedDate: string;
    readonly delayCauseCode: number;
    readonly vendorReasonText: string;
    readonly daysClaimed: number;
    readonly scheduleActivityId?: string;
  },
): Promise<{ data: { id: string; status_code: number; version: number }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.delay.submit');
  if (ctx.identity.vendorCompanyId === null) {
    throw new AppError('FORBIDDEN_SCOPE', 'Delay claims are submitted by the vendor.');
  }
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  const today = indiaDateFromInstant(ctx.now);
  if (input.missedDate > today) fieldError('missed_date', 'missed_in_future', 'Missed date cannot be after today (IST).');
  const due = indiaDateTimeToUtc(addCalendarDays(today, 2), 22, 0, 0).toISOString();
  const inserted = await ctx.tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.delay_claim (
       store_id, vendor_company_id, schedule_activity_id, missed_date, delay_cause_code,
       vendor_reason_text, days_claimed, status_code, submitted_by, submitted_at, due_at
     ) VALUES (
       $1::bigint, $2::bigint, $3::bigint, $4::date, $5::smallint,
       $6, $7::smallint, 4301, $8::bigint, $9::timestamptz, $10::timestamptz
     )
     RETURNING id::text AS id, version`,
    [
      storeId,
      ctx.identity.vendorCompanyId,
      input.scheduleActivityId ?? null,
      input.missedDate,
      input.delayCauseCode,
      input.vendorReasonText,
      input.daysClaimed,
      ctx.identity.userId,
      ctx.now.toISOString(),
      due,
    ],
  );
  const id = inserted.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Delay claim was not created.');
  await snapshotDelayClaimVersion(ctx, id);
  await recomputeStoreBoardHealth(ctx.tx, storeId, ctx.now);
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 4301,
    subjectTable: 'delay_claim',
    subjectId: id,
    storeId,
    eventTypeCode: AUDIT_DELAY,
    after: { delay_cause_code: input.delayCauseCode, days_count: input.daysClaimed },
  });
  return {
    httpStatus: 201,
    data: { id, status_code: 4301, version: asInt(inserted.rows[0]?.version) },
    receipt: receipt(auditId, asInt(inserted.rows[0]?.version), ctx.now, await holder(ctx.tx, PM_SIGNER, store.pm_user_id, due)),
  };
}

export async function transitionDelayClaim(
  ctx: Ch4Ctx,
  storeId: string,
  claimId: string,
  input: { readonly toCode: number; readonly expectedVersion: number; readonly daysApproved?: number; readonly rejectionReason?: string },
): Promise<{ data: { id: string; status_code: number; version: number }; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch4.delay.pm_decide');
  const store = await lockStore(ctx.tx, storeId);
  assertWritable(store);
  assertStorePm(ctx.identity, store);
  if (input.toCode === 4304 && (!input.rejectionReason || input.rejectionReason.trim().length < 3)) {
    fieldError('rejection_reason', 'required_on_reject', 'A written rejection reason is required when rejecting a delay claim.');
  }
  if (input.toCode === 4310 && (!input.rejectionReason || input.rejectionReason.trim().length < 3)) {
    fieldError('rejection_reason', 'required_on_return', 'A revision point or reason is required when returning a delay claim.');
  }
  const res = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    days_claimed: number | string;
  }>(
    `SELECT id::text AS id, status_code, version, days_claimed
       FROM tvastar.delay_claim
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [claimId, storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Delay claim not found.');
  const current = asInt(row.status_code);
  const version = asInt(row.version);
  if (version !== input.expectedVersion) versionConflict(version, current);
  const auditId = await move(ctx, {
    fromCode: current,
    toCode: input.toCode,
    subjectTable: 'delay_claim',
    subjectId: claimId,
    storeId,
    eventTypeCode: AUDIT_DELAY,
    after: { delay_cause_code: input.toCode },
  });
  const daysApproved = input.daysApproved ?? asInt(row.days_claimed);
  const isPendingOrReturned = input.toCode === 4301 || input.toCode === 4310;
  const updated = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `UPDATE tvastar.delay_claim
        SET status_code = $3::smallint,
            days_approved = CASE WHEN $3::smallint = 4303 THEN $4::smallint ELSE days_approved END,
            rejection_reason = CASE WHEN $3::smallint = 4304 THEN $7 ELSE rejection_reason END,
            pm_decision_note = CASE WHEN $3::smallint IN (4303, 4310) AND $7 IS NOT NULL THEN $7 ELSE pm_decision_note END,
            revision_count = CASE WHEN $3::smallint = 4310 THEN revision_count + 1 ELSE revision_count END,
            decided_by = CASE WHEN $8::boolean THEN NULL ELSE $5::bigint END,
            decided_at = CASE WHEN $8::boolean THEN NULL ELSE $6::timestamptz END,
            version = version + 1
      WHERE id = $1::bigint AND version = $2
      RETURNING version, status_code`,
    [
      claimId,
      version,
      input.toCode,
      daysApproved,
      ctx.identity.userId,
      ctx.now.toISOString(),
      input.rejectionReason?.trim() || null,
      isPendingOrReturned,
    ],
  );
  const saved = updated.rows[0];
  if (!saved) versionConflict(version, current);
  await snapshotDelayClaimVersion(ctx, claimId);
  await recomputeStoreBoardHealth(ctx.tx, storeId, ctx.now);
  return {
    httpStatus: 200,
    data: { id: claimId, status_code: asInt(saved.status_code), version: asInt(saved.version) },
    receipt: receipt(auditId, asInt(saved.version), ctx.now, null),
  };
}
