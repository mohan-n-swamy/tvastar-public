// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, UuidV7Schema } from '@tvastar/contracts';
import { AppError, indiaDateFromInstant } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx, type Queryable } from '@tvastar/db';
import { replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  buildVersionConflictError,
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';
import {
  authoriseDay16,
  captureQualityChecks,
  signQualityStage,
  startDay1,
  submitDailyUpdate,
  submitDelayClaim,
  transitionCorrection,
  transitionDailyUpdate,
  transitionDelayClaim,
} from './ch4-service.js';

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const StoreParams = z.object({ storeId: BigIntIdSchema }).strict();
const StageParams = z
  .object({
    storeId: BigIntIdSchema,
    stageNo: z.coerce.number().int().min(1).max(5),
  })
  .strict();
const CorrectionParams = z
  .object({
    storeId: BigIntIdSchema,
    correctionId: BigIntIdSchema,
  })
  .strict();
const DailyParams = z
  .object({
    storeId: BigIntIdSchema,
    updateId: UuidV7Schema,
  })
  .strict();
const DelayParams = z
  .object({
    storeId: BigIntIdSchema,
    claimId: BigIntIdSchema,
  })
  .strict();

const StartBody = z
  .object({
    day1_date: IsoDate,
    expected_version: z.number().int().min(1),
    schedule_master_version_id: BigIntIdSchema.optional(),
  })
  .strict();
const PhotoRefList = z
  .array(z.object({ file_id: UuidV7Schema, ticked_activity_ids: z.array(BigIntIdSchema).max(40).optional() }).strict())
  .max(40);
const ChecksBody = z
  .object({
    expected_version: z.number().int().min(1),
    photo_file_id: UuidV7Schema.nullish(),
    photos: PhotoRefList.optional(),
    answered_at: z.string().min(10).max(40).nullish(),
    checks: z
      .array(
        z
          .object({
            answer_id: UuidV7Schema.nullish(),
            template_item_id: BigIntIdSchema,
            result_code: z.number().int().min(4101).max(4103),
            finding_note: z.string().trim().min(1).max(2000).nullish(),
            remark: z.string().trim().max(500).nullish(),
            photo_file_id: UuidV7Schema.nullish(),
            answered_at: z.string().min(10).max(40).nullish(),
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();
const CorrectionBody = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    fix_note: z.string().trim().min(1).max(2000).nullish(),
    fix_photo_file_id: UuidV7Schema.nullish(),
    retest_photo_file_id: UuidV7Schema.nullish(),
    retest_note: z.string().trim().min(1).max(2000).nullish(),
  })
  .strict();
const VersionBody = z.object({ expected_version: z.number().int().min(1) }).strict();
const DailyBody = z
  .object({
    daily_update_id: UuidV7Schema.nullish(),
    expected_version: z.number().int().min(1).nullish(),
    report_date: IsoDate,
    source_kind_code: z.union([z.literal(9503), z.literal(9504)]).optional(),
    source_record_ref: z.string().trim().max(200).nullish(),
    manpower_count: z.number().int().min(0).max(500).optional(),
    hindrance_note: z.string().trim().max(2000).nullish(),
    submitted_at: z.string().min(10).max(40).nullish(),
    photos: PhotoRefList.optional(),
    items: z
      .array(
        z
          .object({
            item_id: UuidV7Schema.nullish(),
            schedule_activity_id: BigIntIdSchema,
            reported_status_code: z.number().int().min(4001).max(4004),
            photo_file_id: UuidV7Schema.nullish(),
            note: z.string().trim().max(2000).nullish(),
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();
const DailyTransitionBody = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
  })
  .strict();
const DelayBody = z
  .object({
    missed_date: IsoDate,
    delay_cause_code: CodeIntSchema,
    vendor_reason_text: z.string().trim().min(1).max(2000),
    days_claimed: z.number().int().min(1).max(365),
    schedule_activity_id: BigIntIdSchema.optional(),
  })
  .strict();
const DelayTransitionBody = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    days_approved: z.number().int().min(0).max(365).optional(),
    rejection_reason: z.string().trim().min(3).max(2000).optional(),
    reason: z.string().trim().min(3).max(2000).optional(),
  })
  .strict();

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

const CH4_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch4');

export function registerCh4Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH4_ROUTES_REGISTERED]) return;
  bag[CH4_ROUTES_REGISTERED] = true;

  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  app.post('/api/v1/stores/:storeId/ch4/schedule/start', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(StartBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/ch4/schedule/start',
      parsedBody: body,
    }, (tx, identity, now) =>
      startDay1({ tx, identity, now }, storeId, {
        day1Date: body.day1_date,
        expectedVersion: body.expected_version,
        ...(body.schedule_master_version_id !== undefined
          ? { scheduleMasterVersionId: body.schedule_master_version_id }
          : {}),
      }));
  });

  app.post('/api/v1/stores/:storeId/quality-stages/:stageNo/checks', { preHandler }, async (req, reply) => {
    const { storeId, stageNo } = parseStrict(StageParams, req.params);
    const body = parseStrict(ChecksBody, req.body ?? {});
    const photoFileId =
      body.photo_file_id ??
      body.photos?.[0]?.file_id ??
      body.checks.map((check) => check.photo_file_id).find((id) => id !== null && id !== undefined) ??
      undefined;
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/quality-stages/:stageNo/checks',
      parsedBody: body,
    }, (tx, identity, now) =>
      captureQualityChecks({ tx, identity, now }, storeId, stageNo, {
        expectedVersion: body.expected_version,
        ...(photoFileId !== undefined ? { photoFileId } : {}),
        checks: body.checks.map((check) => ({
          templateItemId: check.template_item_id,
          resultCode: check.result_code,
          ...(check.finding_note ? { findingNote: check.finding_note } : {}),
          ...(check.remark ? { remark: check.remark } : {}),
        })),
      }));
  });

  const correctionTransition = (routePath: string) =>
    async (req: FastifyRequest, reply: FastifyReply): Promise<unknown> => {
      const rawParams = req.params as Record<string, unknown>;
      const { storeId, correctionId } = parseStrict(CorrectionParams, {
        storeId: rawParams['storeId'],
        correctionId: rawParams['correctionId'],
      });
      const body = parseStrict(CorrectionBody, req.body ?? {});
      return runIdempotentWrite(req, reply, deps, {
        httpMethod: 'POST',
        routePath,
        parsedBody: body,
      }, (tx, identity, now) =>
        transitionCorrection({ tx, identity, now }, storeId, correctionId, {
          toCode: body.to_code,
          expectedVersion: body.expected_version,
          ...(body.fix_note ? { fixNote: body.fix_note } : {}),
          ...(body.fix_photo_file_id ? { fixPhotoFileId: body.fix_photo_file_id } : {}),
          ...(body.retest_photo_file_id ? { retestPhotoFileId: body.retest_photo_file_id } : {}),
          ...(body.retest_note ? { retestNote: body.retest_note } : {}),
        }));
    };
  app.post(
    '/api/v1/stores/:storeId/corrections/:correctionId/transitions',
    { preHandler },
    correctionTransition('/api/v1/stores/:storeId/corrections/:correctionId/transitions'),
  );

  app.post('/api/v1/stores/:storeId/quality-stages/:stageNo/sign', { preHandler }, async (req, reply) => {
    const { storeId, stageNo } = parseStrict(StageParams, req.params);
    const body = parseStrict(VersionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/quality-stages/:stageNo/sign',
      parsedBody: body,
    }, (tx, identity, now) =>
      signQualityStage({ tx, identity, now }, storeId, stageNo, body.expected_version));
  });

  app.post('/api/v1/stores/:storeId/quality-stages/5/authorise-completion', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(VersionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/quality-stages/5/authorise-completion',
      parsedBody: body,
    }, (tx, identity, now) =>
      authoriseDay16({ tx, identity, now }, storeId, body.expected_version));
  });

  app.post('/api/v1/stores/:storeId/daily-updates', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(DailyBody, req.body ?? {});
    const items = body.items.map((item) => {
      const tickedPhoto = (body.photos ?? []).find((photo) =>
        (photo.ticked_activity_ids ?? []).includes(item.schedule_activity_id),
      );
      const photoFileId = item.photo_file_id ?? tickedPhoto?.file_id ?? body.photos?.[0]?.file_id;
      if (photoFileId === undefined) {
        throw new AppError('CAMERA_PROOF_REQUIRED', 'Every reported activity needs a camera photo (DM-W309).');
      }
      return {
        scheduleActivityId: item.schedule_activity_id,
        reportedStatusCode: item.reported_status_code,
        photoFileId,
      };
    });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/daily-updates',
      parsedBody: body,
    }, (tx, identity, now) =>
      submitDailyUpdate({ tx, identity, now }, storeId, {
        reportDate: body.report_date,
        ...(body.manpower_count !== undefined ? { manpowerCount: body.manpower_count } : {}),
        items,
      }));
  });

  app.post('/api/v1/stores/:storeId/daily-updates/:updateId/transitions', { preHandler }, async (req, reply) => {
    const { storeId, updateId } = parseStrict(DailyParams, req.params);
    const body = parseStrict(DailyTransitionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/daily-updates/:updateId/transitions',
      parsedBody: body,
    }, (tx, identity, now) =>
      transitionDailyUpdate({ tx, identity, now }, storeId, updateId, body.to_code, body.expected_version));
  });

  app.post('/api/v1/stores/:storeId/delay-claims', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(DelayBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/delay-claims',
      parsedBody: body,
    }, (tx, identity, now) =>
      submitDelayClaim({ tx, identity, now }, storeId, {
        missedDate: body.missed_date,
        delayCauseCode: body.delay_cause_code,
        vendorReasonText: body.vendor_reason_text,
        daysClaimed: body.days_claimed,
        ...(body.schedule_activity_id !== undefined ? { scheduleActivityId: body.schedule_activity_id } : {}),
      }));
  });

  app.post('/api/v1/stores/:storeId/delay-claims/:claimId/transitions', { preHandler }, async (req, reply) => {
    const { storeId, claimId } = parseStrict(DelayParams, req.params);
    const body = parseStrict(DelayTransitionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/delay-claims/:claimId/transitions',
      parsedBody: body,
    }, (tx, identity, now) =>
      transitionDelayClaim({ tx, identity, now }, storeId, claimId, {
        toCode: body.to_code,
        expectedVersion: body.expected_version,
        ...(body.days_approved !== undefined ? { daysApproved: body.days_approved } : {}),
        ...(body.rejection_reason !== undefined || body.reason !== undefined
          ? { rejectionReason: body.rejection_reason ?? body.reason ?? '' }
          : {}),
      }));
  });

  registerCh4ScreenRoutes(app, deps, preHandler, correctionTransition);
}

// ---------------------------------------------------------------------------
// Web screen endpoints (Ch 4 schedule / today / confirm / DPR / quality / delays / vendor points).
// Every route is guarded with `app.hasRoute` so a sibling module that already owns a path wins.
// All SQL is parameterised; reads run under the caller's RLS scope.
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;
type PreHandlers = NonNullable<ModuleDeps['authenticate']>[];
type CorrectionTransitionFactory = (
  routePath: string,
) => (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const OCC_PROJECT_CODE = 9736;
const STORE_BUILDING_CODE = 1005;
const AUDIT_SCHEDULE_CODE = 9950;
const AUDIT_DAILY_CODE = 9951;
const AUDIT_QUALITY_CODE = 9953;
const PM_DECISION_LIMIT_DAYS = 2;
const EXPORT_ROW_CAP = 5000;
const STAGE_BY_KEY: Readonly<Record<number, number>> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 2, 12: 3, 14: 4, 16: 5 };

// Accepts the stage number (1..5) or the ServiceHub hold-point day (1, 6, 12, 14, 16) and resolves to stage_no.
const StageKey = z.coerce
  .number()
  .int()
  .refine((n) => STAGE_BY_KEY[n] !== undefined, { message: 'stage must be 1..5 or a hold-point day (1, 6, 12, 14, 16)' })
  .transform((n) => STAGE_BY_KEY[n] ?? n);
const StageReadParams = z.object({ storeId: BigIntIdSchema, stageNo: StageKey }).strict();
const ScheduleQuery = z.object({ date: IsoDate.optional() });
const TodayQuery = z.object({ store_id: BigIntIdSchema.optional(), date: IsoDate.optional() });
const ConfirmQuery = z.object({ store_id: BigIntIdSchema.optional() });
const DprQuery = z.object({ date: IsoDate.optional(), version: z.coerce.number().int().min(1).optional() });
const Day1PatchBody = z
  .object({
    new_day1_date: IsoDate,
    reason: z.string().trim().min(5).max(2000),
    expected_version: z.number().int().min(1),
  })
  .strict();
const ConfirmBatchBody = z
  .object({
    selections: z
      .array(
        z
          .object({
            store_id: BigIntIdSchema.optional(),
            daily_update_id: UuidV7Schema,
            expected_version: z.number().int().min(1),
            reviewed_evidence: z.literal(true),
            delay_reason_overrides: z
              .array(
                z
                  .object({
                    daily_update_item_id: UuidV7Schema,
                    pm_corrected_delay_cause_code: CodeIntSchema,
                    pm_corrected_delay_note: z.string().trim().max(2000).nullish(),
                  })
                  .strict(),
              )
              .max(40)
              .nullish(),
            note: z.string().trim().max(2000).nullish(),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();
const DirectionBody = z
  .object({
    expected_version: z.number().int().min(1),
    direction_text: z.string().trim().min(5).max(2000),
  })
  .strict();
const AssigneeBody = z
  .object({
    expected_version: z.number().int().min(1),
    assigned_vendor_company_id: BigIntIdSchema,
    assigned_po_type_code: z
      .number()
      .int()
      .min(9101)
      .max(9149)
      .refine((n) => n !== 9112, { message: 'po type 9112 is not assignable' }),
    reason: z.string().trim().min(5).max(2000),
  })
  .strict();
const VendorPointsFilter = z.object({
  store_id: BigIntIdSchema.optional(),
  zone_id: BigIntIdSchema.optional(),
  city_id: BigIntIdSchema.optional(),
  cluster_id: BigIntIdSchema.optional(),
  pm_user_id: BigIntIdSchema.optional(),
  vendor_company_id: BigIntIdSchema.optional(),
  from_date: IsoDate.optional(),
  to_date: IsoDate.optional(),
  cursor: BigIntIdSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

async function rowsOf(tx: Queryable, sql: string, params: readonly unknown[]): Promise<Row[]> {
  const res = await tx.query<Row>(sql, [...params]);
  return res.rows;
}

function groupBy(rows: readonly Row[], key: string): Map<string, Row[]> {
  const out = new Map<string, Row[]>();
  for (const row of rows) {
    const k = String(row[key] ?? '');
    const list = out.get(k);
    if (list) list.push(row);
    else out.set(k, [row]);
  }
  return out;
}

function versionConflictError(version: number, statusCode: number): never {
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: null,
  });
}

function requireAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function writeReceipt(auditId: string, version: number, now: Date): {
  receipt_id: string;
  received_at_utc: string;
  version: number;
  next_holder: null;
} {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: null };
}

async function writeAudit(
  tx: Queryable,
  identity: NormalizedIdentity,
  now: Date,
  input: {
    readonly storeId: string;
    readonly eventTypeCode: number;
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly reasonCode: string;
    readonly after: Record<string, string | number | boolean | null>;
  },
): Promise<string> {
  return recordAuditEvent(tx, {
    storeId: input.storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: input.eventTypeCode,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    delta: { after: input.after, reason_code: input.reasonCode },
    effectiveAt: now,
  });
}

function permissionsOf(identity: NormalizedIdentity): Record<string, boolean> {
  const has = (action: string): boolean => identity.allowedActions.includes(action);
  return {
    can_set_day1: has('ch4.sched.set_day1'),
    can_submit_update: has('ch4.today.submit'),
    can_confirm_update: has('ch4.upd.pm_decide'),
    can_direct_update: has('ch4.upd.direction'),
    can_capture_quality: has('ch4.qual.capture'),
    can_sign_quality: has('ch4.qual.sign'),
    can_close_day16: has('ch4.qual.day16_close'),
    can_submit_delay: has('ch4.delay.submit'),
    can_decide_delay: has('ch4.delay.pm_decide'),
  };
}

async function loadStoreHeader(tx: Queryable, storeId: string): Promise<Row> {
  const rows = await rowsOf(
    tx,
    `SELECT s.id::text AS id, s.property_ref, s.store_code, s.name, s.status_code, sc.alias AS status_alias,
            s.version, s.project_type_code, s.city_id::text AS city_id,
            s.pm_user_id::text AS pm_user_id, u.display_name AS pm_name,
            to_char(s.construction_start_date, 'YYYY-MM-DD') AS construction_start_date,
            to_char(s.construction_end_date, 'YYYY-MM-DD') AS construction_end_date
       FROM tvastar.store s
       LEFT JOIN tvastar.state_codes sc ON sc.code = s.status_code
       LEFT JOIN tvastar.app_user u ON u.id = s.pm_user_id
      WHERE s.id = $1::bigint`,
    [storeId],
  );
  const row = rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
  return row;
}

async function loadEntryGates(tx: Queryable, storeId: string): Promise<{
  readonly m2: boolean;
  readonly handover: boolean;
  readonly design: boolean;
  readonly poUploaded: boolean;
  readonly advances: boolean;
}> {
  const exists = async (sql: string): Promise<boolean> => (await rowsOf(tx, sql, [storeId])).length > 0;
  const m2 = await exists(
    `SELECT 1 FROM tvastar.agreement_record WHERE store_id = $1::bigint AND status_code = 1202 LIMIT 1`,
  );
  const handover = await exists(
    `SELECT 1 FROM tvastar.site_handover_claim WHERE store_id = $1::bigint AND status_code = 1402 LIMIT 1`,
  );
  const design = await exists(
    `SELECT 1 FROM tvastar.design_pack WHERE store_id = $1::bigint AND status_code = 2204 LIMIT 1`,
  );
  const boq = await rowsOf(
    tx,
    `SELECT boq_version_no FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint ORDER BY boq_version_no DESC LIMIT 1`,
    [storeId],
  );
  let poUploaded = false;
  const versionNo = num(boq[0]?.['boq_version_no']);
  if (versionNo > 0) {
    const coverage = await rowsOf(
      tx,
      `SELECT po_uploaded FROM tvastar.get_boq_po_coverage($1::bigint, $2::integer)`,
      [storeId, versionNo],
    );
    poUploaded = coverage.length > 0 && coverage.every((row) => row['po_uploaded'] === true);
  }
  const adv = await rowsOf(
    tx,
    `SELECT count(*) FILTER (WHERE status_code IN (3102, 3103))::int AS live_count,
            count(*) FILTER (WHERE status_code = 3103)::int AS paid_count
       FROM tvastar.uploaded_po
      WHERE store_id = $1::bigint AND status_code <> 3104`,
    [storeId],
  );
  const live = num(adv[0]?.['live_count']);
  const paid = num(adv[0]?.['paid_count']);
  return { m2, handover, design, poUploaded, advances: live > 0 && live === paid };
}

async function loadTemplatePreview(tx: Queryable, projectType: number): Promise<Row> {
  const occ = projectType === OCC_PROJECT_CODE;
  const found = await rowsOf(
    tx,
    `SELECT mv.id::text AS id,
            CASE WHEN mv.payload_json ? 'max_duration_days' THEN (mv.payload_json->>'max_duration_days')::integer END AS max_duration_days
       FROM tvastar.master_version mv
      WHERE mv.kind_code = 9707
        AND mv.effective_to IS NULL
        AND EXISTS (SELECT 1 FROM tvastar.schedule_template_item sti WHERE sti.master_version_id = mv.id)
        AND (
          CASE WHEN $1::boolean THEN
            (mv.sub_key = ''
              OR coalesce((mv.payload_json->>'is_occ_store')::boolean, false)
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = 9736)
          ELSE
            ((mv.sub_key = 'project_type:' || $2::text
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = $2::integer)
             AND NOT (mv.sub_key = ''
              OR coalesce((mv.payload_json->>'is_occ_store')::boolean, false)
              OR coalesce((mv.payload_json->>'project_type_code')::integer, 0) = 9736))
          END
        )
      ORDER BY mv.id DESC
      LIMIT 1`,
    [occ, String(projectType)],
  );
  const head = found[0];
  if (!head) {
    return {
      loaded: false,
      valid: false,
      master_version_id: null,
      activity_count: 0,
      duration_days: null,
      max_allowed_days: occ ? 16 : null,
      validation_errors: ['No active construction schedule template is configured.'],
    };
  }
  const items = await rowsOf(
    tx,
    `SELECT end_day, is_hold_point, quality_stage_no
       FROM tvastar.schedule_template_item
      WHERE master_version_id = $1::bigint
      ORDER BY sort_order ASC`,
    [head['id']],
  );
  const maxDay = items.reduce((max, item) => Math.max(max, num(item['end_day'])), 0);
  const holdDays = items
    .filter((item) => item['quality_stage_no'] !== null)
    .sort((a, b) => num(a['quality_stage_no']) - num(b['quality_stage_no']))
    .map((item) => num(item['end_day']));
  const errors: string[] = [];
  const cap = head['max_duration_days'] === null ? null : num(head['max_duration_days']);
  if (occ) {
    if ((cap !== null && cap > 16) || maxDay > 16) errors.push('ServiceHub schedule cannot exceed 16 days (DM-W446).');
    if (holdDays.length !== 5 || holdDays.some((day, i) => day !== [1, 6, 12, 14, 16][i])) {
      errors.push('ServiceHub quality hold points must fall on Days 1, 6, 12, 14, 16 (DM-W447).');
    }
  } else if (cap !== null && maxDay > cap) {
    errors.push('Schedule end day exceeds the project-type template cap (DM-W446).');
  }
  return {
    loaded: items.length > 0,
    valid: items.length > 0 && errors.length === 0,
    master_version_id: head['id'],
    activity_count: items.length,
    duration_days: maxDay,
    max_allowed_days: occ ? 16 : cap,
    validation_errors: errors,
  };
}

async function attachDailyChildren(tx: Queryable, updates: Row[]): Promise<Row[]> {
  const ids = updates.map((u) => String(u['id']));
  if (ids.length === 0) return [];
  const items = await rowsOf(
    tx,
    `SELECT i.id::text AS id, i.daily_update_id::text AS daily_update_id,
            i.schedule_activity_id::text AS schedule_activity_id, a.activity_code, a.title, a.phase,
            i.reported_status_code, i.confirmed_status_code, i.is_pm_confirmed,
            i.vendor_delay_cause_code, i.vendor_delay_note,
            i.pm_corrected_delay_cause_code, i.pm_corrected_delay_note, i.note, i.version
       FROM tvastar.daily_update_item i
       JOIN tvastar.schedule_activity a ON a.id = i.schedule_activity_id
      WHERE i.daily_update_id = ANY($1::uuid[])
      ORDER BY a.sort_order ASC, i.id ASC`,
    [ids],
  );
  const photos = await rowsOf(
    tx,
    `SELECT l.daily_update_id::text AS daily_update_id, l.daily_update_item_id::text AS item_id,
            l.file_id::text AS file_id, l.is_shared_capture, l.ticked_at, l.visibly_ticked_by::text AS ticked_by
       FROM tvastar.daily_update_photo_link l
      WHERE l.daily_update_id = ANY($1::uuid[])
      ORDER BY l.id ASC`,
    [ids],
  );
  const directions = await rowsOf(
    tx,
    `SELECT d.id::text AS id, d.daily_update_id::text AS daily_update_id, d.direction_text,
            d.directed_by::text AS directed_by, d.recorded_at
       FROM tvastar.daily_update_direction d
      WHERE d.daily_update_id = ANY($1::uuid[])
      ORDER BY d.recorded_at DESC, d.id DESC`,
    [ids],
  );
  const itemsBy = groupBy(items, 'daily_update_id');
  const photosBy = groupBy(photos, 'daily_update_id');
  const dirsBy = groupBy(directions, 'daily_update_id');
  return updates.map((u) => {
    const id = String(u['id']);
    return {
      ...u,
      items: itemsBy.get(id) ?? [],
      photos: photosBy.get(id) ?? [],
      directions: dirsBy.get(id) ?? [],
    };
  });
}

const DAILY_UPDATE_SELECT = `
  SELECT du.id::text AS id, du.store_id::text AS store_id, s.store_code, s.name AS store_name,
         to_char(du.report_date, 'YYYY-MM-DD') AS report_date,
         du.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
         du.status_code, sc.alias AS status_alias, du.version, du.version_no, du.source_kind_code,
         du.source_record_ref, du.manpower_count, du.hindrance_note, du.submitted_at, du.server_received_at,
         du.received_late, du.confirmation_due_at, du.confirmed_at, du.revision_count, du.returned_at
    FROM tvastar.daily_update du
    JOIN tvastar.store s ON s.id = du.store_id
    LEFT JOIN tvastar.vendor_company vc ON vc.id = du.vendor_company_id
    LEFT JOIN tvastar.state_codes sc ON sc.code = du.status_code`;

function vendorPointsQuery(
  filter: z.infer<typeof VendorPointsFilter>,
  limit: number,
  useCursor: boolean,
): { sql: string; params: unknown[] } {
  return {
    sql: `SELECT se.id::text AS id, se.store_id::text AS store_id, s.store_code, s.name AS store_name,
                 se.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
                 se.subject_kind_code, se.rule_key, se.points_delta, se.reason, se.recorded_at,
                 to_char(se.scored_for_date, 'YYYY-MM-DD') AS scored_for_date,
                 se.subject_table, se.subject_id,
                 se.linked_delay_claim_id::text AS linked_delay_claim_id,
                 se.reverses_score_event_id::text AS reverses_score_event_id
            FROM tvastar.score_event se
            JOIN tvastar.store s ON s.id = se.store_id
            JOIN tvastar.city c ON c.id = s.city_id
            JOIN tvastar.vendor_company vc ON vc.id = se.vendor_company_id
           WHERE ($1::bigint IS NULL OR se.store_id = $1::bigint)
             AND ($2::bigint IS NULL OR c.zone_id = $2::bigint)
             AND ($3::bigint IS NULL OR s.city_id = $3::bigint)
             AND ($4::bigint IS NULL OR s.cluster_id = $4::bigint)
             AND ($5::bigint IS NULL OR s.pm_user_id = $5::bigint)
             AND ($6::bigint IS NULL OR se.vendor_company_id = $6::bigint)
             AND ($7::date IS NULL OR (se.recorded_at AT TIME ZONE 'Asia/Kolkata')::date >= $7::date)
             AND ($8::date IS NULL OR (se.recorded_at AT TIME ZONE 'Asia/Kolkata')::date <= $8::date)
             AND ($9::bigint IS NULL OR se.id < $9::bigint)
           ORDER BY se.id DESC
           LIMIT $10::int`,
    params: [
      filter.store_id ?? null,
      filter.zone_id ?? null,
      filter.city_id ?? null,
      filter.cluster_id ?? null,
      filter.pm_user_id ?? null,
      filter.vendor_company_id ?? null,
      filter.from_date ?? null,
      filter.to_date ?? null,
      useCursor ? (filter.cursor ?? null) : null,
      limit,
    ],
  };
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  let text = value instanceof Date ? value.toISOString() : String(value);
  // Neutralise spreadsheet formula injection for free-text cells.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function registerCh4ScreenRoutes(
  app: FastifyInstance,
  deps: ModuleDeps,
  preHandler: PreHandlers,
  correctionTransition: CorrectionTransitionFactory,
): void {
  const readRoute = (
    url: string,
    handler: (c: { tx: Queryable; identity: NormalizedIdentity; req: FastifyRequest; now: Date }) => Promise<unknown>,
  ): void => {
    if (app.hasRoute({ method: 'GET', url })) return;
    app.get(url, { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => handler({ tx, identity, req, now }));
      return replySuccess(req, reply, data, { serverTime: now });
    });
  };

  const writeRoute = <S extends z.ZodTypeAny>(
    method: 'POST' | 'PATCH',
    url: string,
    bodySchema: S,
    exec: (c: {
      tx: Queryable;
      identity: NormalizedIdentity;
      now: Date;
      req: FastifyRequest;
      body: z.infer<S>;
    }) => Promise<{ data: unknown; receipt: ReturnType<typeof writeReceipt>; httpStatus?: number }>,
  ): void => {
    if (app.hasRoute({ method, url })) return;
    const handler = async (req: FastifyRequest, reply: FastifyReply): Promise<unknown> => {
      const body = parseStrict(bodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: method, routePath: url, parsedBody: body },
        (tx, identity, now) => exec({ tx, identity, now, req, body }),
      );
    };
    if (method === 'POST') app.post(url, { preHandler }, handler);
    else app.patch(url, { preHandler }, handler);
  };

  // ---- GET /stores/:storeId/ch4/schedule --------------------------------
  readRoute('/api/v1/stores/:storeId/ch4/schedule', async ({ tx, identity, req, now }) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    parseStrict(ScheduleQuery, req.query ?? {});
    const store = await loadStoreHeader(tx, storeId);
    const activities = await rowsOf(
      tx,
      `SELECT a.id::text AS id, a.activity_code, a.phase, a.title, a.responsible_role_code,
              a.po_type_code, a.assigned_vendor_company_id::text AS assigned_vendor_company_id,
              vc.legal_name AS vendor_name, a.assigned_user_id::text AS assigned_user_id,
              a.start_day, a.end_day,
              to_char(a.planned_start_date, 'YYYY-MM-DD') AS planned_start_date,
              to_char(a.planned_end_date, 'YYYY-MM-DD') AS planned_end_date,
              to_char(a.forecast_start_date, 'YYYY-MM-DD') AS forecast_start_date,
              to_char(a.forecast_end_date, 'YYYY-MM-DD') AS forecast_end_date,
              to_char(a.actual_start_date, 'YYYY-MM-DD') AS actual_start_date,
              to_char(a.actual_end_date, 'YYYY-MM-DD') AS actual_end_date,
              a.depends_on_activity_codes, a.is_hold_point, a.quality_stage_no,
              a.status_code, sc.alias AS status_alias, a.sort_order, a.version
         FROM tvastar.schedule_activity a
         LEFT JOIN tvastar.vendor_company vc ON vc.id = a.assigned_vendor_company_id
         LEFT JOIN tvastar.state_codes sc ON sc.code = a.status_code
        WHERE a.store_id = $1::bigint
        ORDER BY a.sort_order ASC, a.id ASC`,
      [storeId],
    );
    const qualityStages = await rowsOf(
      tx,
      `SELECT qs.id::text AS id, qs.stage_no, qs.baseline_day, qs.status_code, sc.alias AS status_alias,
              qs.opened_at, qs.due_at, qs.signed_complete_at, qs.first_time_pass_eligible, qs.version
         FROM tvastar.quality_stage qs
         LEFT JOIN tvastar.state_codes sc ON sc.code = qs.status_code
        WHERE qs.store_id = $1::bigint
        ORDER BY qs.stage_no ASC`,
      [storeId],
    );
    const gates = await loadEntryGates(tx, storeId);
    const projectType = num(store['project_type_code']);
    const dayOneSet = store['construction_start_date'] !== null;
    const building = num(store['status_code']) === STORE_BUILDING_CODE;
    const allGatesPassed = gates.m2 && gates.handover && gates.design && gates.poUploaded && gates.advances;
    const templatePreview = await loadTemplatePreview(tx, projectType);

    const locked = await rowsOf(
      tx,
      `SELECT (EXISTS (SELECT 1 FROM tvastar.daily_update WHERE store_id = $1::bigint AND status_code IN (4402, 4403))
              OR EXISTS (SELECT 1 FROM tvastar.quality_stage WHERE store_id = $1::bigint AND status_code = 4203)) AS locked`,
      [storeId],
    );
    const dayOneLocked = locked[0]?.['locked'] === true;
    const isPm = store['pm_user_id'] !== null && store['pm_user_id'] === identity.userId;

    const phaseMap = new Map<string, Row[]>();
    for (const act of activities) {
      const key = String(act['phase']);
      const list = phaseMap.get(key);
      if (list) list.push(act);
      else phaseMap.set(key, [act]);
    }
    const phases = [...phaseMap.entries()].map(([phase, list]) => ({ phase, activities: list }));

    const plannedEnd = activities.reduce<string | null>((max, a) => {
      const v = String(a['planned_end_date']);
      return max === null || v > max ? v : max;
    }, null);
    const projectedEnd = activities.reduce<string | null>((max, a) => {
      const v = String(a['forecast_end_date']);
      return max === null || v > max ? v : max;
    }, null);
    const slipRows =
      plannedEnd !== null && projectedEnd !== null
        ? await rowsOf(tx, `SELECT ($1::date - $2::date)::int AS slip`, [projectedEnd, plannedEnd])
        : [];

    const misses = await rowsOf(
      tx,
      `SELECT DISTINCT ON (du.vendor_company_id)
              du.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
              du.consecutive_miss_count, to_char(du.report_date, 'YYYY-MM-DD') AS report_date
         FROM tvastar.daily_update du
         JOIN tvastar.vendor_company vc ON vc.id = du.vendor_company_id
        WHERE du.store_id = $1::bigint AND du.vendor_company_id IS NOT NULL AND du.consecutive_miss_count >= 3
        ORDER BY du.vendor_company_id, du.report_date DESC`,
      [storeId],
    );
    const latest = await rowsOf(
      tx,
      `SELECT to_char(max(report_date), 'YYYY-MM-DD') AS latest_report_date
         FROM tvastar.daily_update WHERE store_id = $1::bigint`,
      [storeId],
    );

    return {
      store: {
        ...store,
        planned_handover_date: plannedEnd,
        projected_handover_date: projectedEnd,
        slip_days: slipRows[0] ? Math.max(0, num(slipRows[0]['slip'])) : 0,
        active_blocker: null,
      },
      entry_gate: {
        can_start: allGatesPassed && !dayOneSet && building,
        day1_set: dayOneSet,
        store_building: building,
        m2_agreement_signed: gates.m2,
        site_handover_confirmed: gates.handover,
        design_pack_accepted: gates.design,
        all_pos_uploaded: gates.poUploaded,
        package_advances_paid: gates.advances,
        gates: [
          { key: 'agreement_signed_m2', label: 'Agreement signed (M2)', passed: gates.m2 },
          { key: 'site_handover_confirmed', label: 'Site handover confirmed', passed: gates.handover },
          { key: 'design_pack_accepted', label: 'Design pack accepted', passed: gates.design },
          { key: 'all_pos_uploaded', label: 'All package POs uploaded', passed: gates.poUploaded },
          { key: 'package_advances_paid', label: 'Package advances paid', passed: gates.advances },
        ],
      },
      template_preview: templatePreview,
      freshness: {
        server_time: now.toISOString(),
        today_ist: indiaDateFromInstant(now),
        latest_report_date: latest[0]?.['latest_report_date'] ?? null,
      },
      activities,
      phases,
      quality_stages: qualityStages,
      miss_dossiers: misses,
      can_correct_day1: dayOneSet && building && isPm && !dayOneLocked && identity.allowedActions.includes('ch4.sched.set_day1'),
      permissions: permissionsOf(identity),
    };
  });

  // ---- PATCH /stores/:storeId/ch4/schedule/day1 (PM Day-1 correction) -----
  writeRoute('PATCH', '/api/v1/stores/:storeId/ch4/schedule/day1', Day1PatchBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    requireAction(identity, 'ch4.sched.set_day1');
    const storeRes = await rowsOf(
      tx,
      `SELECT id::text AS id, version, status_code, pm_user_id::text AS pm_user_id,
              to_char(construction_start_date, 'YYYY-MM-DD') AS construction_start_date
         FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
      [storeId],
    );
    const store = storeRes[0];
    if (!store) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
    if (store['pm_user_id'] === null || store['pm_user_id'] !== identity.userId) {
      throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned project manager can do this.');
    }
    const version = num(store['version']);
    const statusCode = num(store['status_code']);
    if (version !== body.expected_version) versionConflictError(version, statusCode);
    const oldDay1 = store['construction_start_date'];
    if (statusCode !== STORE_BUILDING_CODE || typeof oldDay1 !== 'string') {
      throw new AppError('GUARD_FAILED', 'Day 1 can only be corrected after it is set on a store in construction.', {
        details: {
          blocked_by: {
            guard_key: 'ch4_entry_gate_cleared',
            subject_table: 'store',
            subject_id: storeId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    if (body.new_day1_date > indiaDateFromInstant(now)) {
      throw new AppError('VALIDATION_FAILED', 'Day 1 cannot be after today (IST).', {
        details: { field_errors: [{ field: 'new_day1_date', reason: 'day1_in_future' }] },
      });
    }
    const lock = await rowsOf(
      tx,
      `SELECT (EXISTS (SELECT 1 FROM tvastar.daily_update WHERE store_id = $1::bigint AND status_code IN (4402, 4403))
              OR EXISTS (SELECT 1 FROM tvastar.quality_stage WHERE store_id = $1::bigint AND status_code = 4203)) AS locked`,
      [storeId],
    );
    if (lock[0]?.['locked'] === true) {
      throw new AppError('GUARD_FAILED', 'Day 1 is locked once a daily report or quality stage is submitted (DM-W433).', {
        details: {
          blocked_by: {
            guard_key: 'ch4_day1_correction_window',
            subject_table: 'store',
            subject_id: storeId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const deltaRows = await rowsOf(tx, `SELECT ($1::date - $2::date)::int AS delta`, [body.new_day1_date, oldDay1]);
    const delta = num(deltaRows[0]?.['delta']);
    await tx.query(`SELECT set_config('app.allow_day1_correction', 'on', true)`, []);
    await tx.query(
      `UPDATE tvastar.schedule_activity
          SET planned_start_date = $2::date + (start_day - 1),
              planned_end_date = $2::date + (end_day - 1),
              forecast_start_date = forecast_start_date + $3::int,
              forecast_end_date = forecast_end_date + $3::int,
              version = version + 1
        WHERE store_id = $1::bigint`,
      [storeId, body.new_day1_date, delta],
    );
    const saved = await rowsOf(
      tx,
      `UPDATE tvastar.store
          SET construction_start_date = $2::date, version = version + 1
        WHERE id = $1::bigint AND version = $3
        RETURNING version, status_code`,
      [storeId, body.new_day1_date, version],
    );
    const row = saved[0];
    if (!row) versionConflictError(version, statusCode);
    const nextVersion = num(row['version']);
    const auditId = await writeAudit(tx, identity, now, {
      storeId,
      eventTypeCode: AUDIT_SCHEDULE_CODE,
      subjectTable: 'store',
      subjectId: storeId,
      reasonCode: 'day1_corrected',
      after: { day1_date: body.new_day1_date, previous_day1_date: oldDay1, shifted_days: delta },
    });
    return {
      httpStatus: 200,
      data: {
        store_id: storeId,
        construction_start_date: body.new_day1_date,
        previous_construction_start_date: oldDay1,
        shifted_days: delta,
        status_code: num(row['status_code']),
        version: nextVersion,
      },
      receipt: writeReceipt(auditId, nextVersion, now),
    };
  });

  // ---- GET /ch4/today (cross-store) ----------------------------------------
  readRoute('/api/v1/ch4/today', async ({ tx, identity, req, now }) => {
    const q = parseStrict(TodayQuery, req.query ?? {});
    const date = q.date ?? indiaDateFromInstant(now);
    const vendorId = identity.vendorCompanyId ?? null;
    const activities = await rowsOf(
      tx,
      `SELECT a.id::text AS id, a.store_id::text AS store_id, s.store_code, s.name AS store_name,
              a.activity_code, a.phase, a.title, a.po_type_code,
              a.assigned_vendor_company_id::text AS assigned_vendor_company_id, vc.legal_name AS vendor_name,
              to_char(a.planned_start_date, 'YYYY-MM-DD') AS planned_start_date,
              to_char(a.planned_end_date, 'YYYY-MM-DD') AS planned_end_date,
              to_char(a.forecast_end_date, 'YYYY-MM-DD') AS forecast_end_date,
              a.status_code, sc.alias AS status_alias, a.is_hold_point, a.quality_stage_no, a.sort_order, a.version
         FROM tvastar.schedule_activity a
         JOIN tvastar.store s ON s.id = a.store_id
         LEFT JOIN tvastar.vendor_company vc ON vc.id = a.assigned_vendor_company_id
         LEFT JOIN tvastar.state_codes sc ON sc.code = a.status_code
        WHERE s.status_code = 1005
          AND ($1::bigint IS NULL OR a.store_id = $1::bigint)
          AND ($2::bigint IS NULL OR a.assigned_vendor_company_id = $2::bigint)
          AND ($3::boolean OR s.pm_user_id = $4::bigint OR $2::bigint IS NOT NULL)
          AND a.planned_start_date <= $5::date
          AND (a.status_code <> 4003 OR a.actual_end_date = $5::date)
        ORDER BY a.store_id ASC, a.sort_order ASC
        LIMIT 2000`,
      [q.store_id ?? null, vendorId, identity.scopeAll, identity.userId, date],
    );
    const storeIds = [...new Set(activities.map((a) => String(a['store_id'])))];
    const updates =
      storeIds.length === 0
        ? []
        : await attachDailyChildren(
            tx,
            await rowsOf(
              tx,
              `${DAILY_UPDATE_SELECT}
                WHERE du.store_id = ANY($1::bigint[]) AND du.report_date = $2::date
                  AND ($3::bigint IS NULL OR du.vendor_company_id = $3::bigint)
                ORDER BY du.store_id ASC, du.id ASC`,
              [storeIds, date, vendorId],
            ),
          );
    const actsBy = groupBy(activities, 'store_id');
    const updBy = groupBy(updates, 'store_id');
    const stores = storeIds.map((sid) => {
      const acts = actsBy.get(sid) ?? [];
      const first = acts[0];
      const storeUpdates = updBy.get(sid) ?? [];
      return {
        store_id: sid,
        store_code: first?.['store_code'] ?? null,
        name: first?.['store_name'] ?? null,
        activities: acts,
        daily_updates: storeUpdates,
        today_update: storeUpdates.find((u) => u['status_code'] !== 4410) ?? storeUpdates[0] ?? null,
        returned_updates: storeUpdates.filter((u) => u['status_code'] === 4410),
        pending_updates: storeUpdates.filter((u) => u['status_code'] === 4402),
      };
    });
    const weekStart = date;
    const weekRows =
      vendorId === null
        ? await rowsOf(
            tx,
            `SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
                    count(a.id)::int AS activity_count,
                    count(a.id) FILTER (WHERE a.status_code = 4003)::int AS done_count
               FROM generate_series($1::date::timestamp, ($1::date + 6)::timestamp, interval '1 day') AS d(day)
               LEFT JOIN tvastar.schedule_activity a
                 ON a.planned_end_date = d.day::date
                AND a.store_id = ANY($2::bigint[])
              GROUP BY d.day
              ORDER BY d.day`,
            [weekStart, storeIds],
          )
        : [];
    return {
      role_mode: vendorId === null ? 'pm' : 'vendor',
      date,
      cutoff_at_utc: `${date}T16:30:00.000Z`,
      stores,
      pm_week_view: weekRows,
      permissions: permissionsOf(identity),
    };
  });

  // ---- GET confirm-updates (cross-store + per-store) -----------------------
  const confirmHandler = async ({ tx, identity, req }: {
    tx: Queryable;
    identity: NormalizedIdentity;
    req: FastifyRequest;
  }): Promise<unknown> => {
    const q = parseStrict(ConfirmQuery, req.query ?? {});
    const params = req.params as Record<string, unknown> | undefined;
    const storeId =
      params && params['storeId'] !== undefined
        ? parseStrict(StoreParams, { storeId: params['storeId'] }).storeId
        : (q.store_id ?? null);
    const base = await rowsOf(
      tx,
      `${DAILY_UPDATE_SELECT}
        WHERE du.status_code IN (4402, 4410)
          AND du.vendor_company_id IS NOT NULL
          AND ($1::bigint IS NULL OR du.store_id = $1::bigint)
          AND ($2::boolean OR s.pm_user_id = $3::bigint)
          AND ($4::bigint IS NULL OR du.vendor_company_id = $4::bigint)
        ORDER BY du.confirmation_due_at ASC NULLS LAST, du.id ASC
        LIMIT 200`,
      [storeId, identity.scopeAll, identity.userId, identity.vendorCompanyId ?? null],
    );
    const pending = await attachDailyChildren(tx, base);
    return {
      store_id: storeId,
      pending_updates: pending,
      pending_count: pending.length,
      permissions: permissionsOf(identity),
    };
  };
  readRoute('/api/v1/ch4/confirm-updates', confirmHandler);
  readRoute('/api/v1/stores/:storeId/ch4/confirm-updates', confirmHandler);

  // ---- POST /ch4/daily-updates/confirm-batch -------------------------------
  writeRoute('POST', '/api/v1/ch4/daily-updates/confirm-batch', ConfirmBatchBody, async ({ tx, identity, now, body }) => {
    requireAction(identity, 'ch4.upd.pm_decide');
    const confirmed: Row[] = [];
    let last: { version: number; receiptId: string } | null = null;
    for (const selection of body.selections) {
      const found = await rowsOf(
        tx,
        `SELECT store_id::text AS store_id FROM tvastar.daily_update WHERE id = $1::uuid`,
        [selection.daily_update_id],
      );
      const storeId = found[0] ? String(found[0]['store_id']) : null;
      if (storeId === null || (selection.store_id !== undefined && selection.store_id !== storeId)) {
        throw new AppError('NOT_FOUND', 'Daily update not found.');
      }
      for (const override of selection.delay_reason_overrides ?? []) {
        const reason = await rowsOf(
          tx,
          `SELECT 1 AS ok FROM tvastar.delay_reason WHERE code = $1::smallint AND active`,
          [override.pm_corrected_delay_cause_code],
        );
        if (reason.length === 0) {
          throw new AppError('VALIDATION_FAILED', 'Unknown delay reason.', {
            details: { field_errors: [{ field: 'pm_corrected_delay_cause_code', reason: 'unknown_delay_reason' }] },
          });
        }
        const upd = await tx.query(
          `UPDATE tvastar.daily_update_item
              SET pm_corrected_delay_cause_code = $3::smallint, pm_corrected_delay_note = $4, version = version + 1
            WHERE id = $1::uuid AND daily_update_id = $2::uuid`,
          [
            override.daily_update_item_id,
            selection.daily_update_id,
            override.pm_corrected_delay_cause_code,
            override.pm_corrected_delay_note ?? null,
          ],
        );
        if ((upd.rowCount ?? 0) === 0) throw new AppError('NOT_FOUND', 'Daily update item not found.');
      }
      const result = await transitionDailyUpdate(
        { tx, identity, now },
        storeId,
        selection.daily_update_id,
        4403,
        selection.expected_version,
      );
      await tx.query(
        `UPDATE tvastar.daily_update_item
            SET is_pm_confirmed = true, confirmed_status_code = reported_status_code,
                confirmed_at = $2::timestamptz, version = version + 1
          WHERE daily_update_id = $1::uuid AND is_pm_confirmed = false`,
        [selection.daily_update_id, now.toISOString()],
      );
      confirmed.push({ id: result.data.id, store_id: storeId, status_code: result.data.status_code, version: result.data.version });
      last = { version: result.data.version, receiptId: String(result.receipt.receipt_id) };
    }
    if (last === null) throw new AppError('VALIDATION_FAILED', 'Select at least one daily update.');
    return {
      httpStatus: 200,
      data: { confirmed, confirmed_count: confirmed.length },
      receipt: writeReceipt(last.receiptId, last.version, now),
    };
  });

  // ---- POST .../daily-updates/:updateId/directions (Project Head, DM-W62) --
  const directionExec = async ({ tx, identity, now, req, body }: {
    tx: Queryable;
    identity: NormalizedIdentity;
    now: Date;
    req: FastifyRequest;
    body: z.infer<typeof DirectionBody>;
  }): Promise<{ data: unknown; receipt: ReturnType<typeof writeReceipt>; httpStatus: number }> => {
    const { storeId, updateId } = parseStrict(DailyParams, req.params);
    requireAction(identity, 'ch4.upd.direction');
    const res = await rowsOf(
      tx,
      `SELECT id::text AS id, status_code, version, revision_count
         FROM tvastar.daily_update
        WHERE id = $1::uuid AND store_id = $2::bigint
        FOR UPDATE`,
      [updateId, storeId],
    );
    const row = res[0];
    if (!row) throw new AppError('NOT_FOUND', 'Daily update not found.');
    const version = num(row['version']);
    const status = num(row['status_code']);
    if (version !== body.expected_version) versionConflictError(version, status);
    if (num(row['revision_count']) < 2) {
      throw new AppError('GUARD_FAILED', 'Project Head direction opens after the update has been returned twice (DM-W62).', {
        details: {
          blocked_by: {
            guard_key: 'daily_update_two_returns',
            subject_table: 'daily_update',
            subject_id: updateId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const inserted = await rowsOf(
      tx,
      `INSERT INTO tvastar.daily_update_direction (store_id, daily_update_id, directed_by, direction_text, recorded_at)
       VALUES ($1::bigint, $2::uuid, $3::bigint, $4, $5::timestamptz)
       RETURNING id::text AS id`,
      [storeId, updateId, identity.userId, body.direction_text, now.toISOString()],
    );
    const directionId = String(inserted[0]?.['id'] ?? '');
    const auditId = await writeAudit(tx, identity, now, {
      storeId,
      eventTypeCode: AUDIT_DAILY_CODE,
      subjectTable: 'daily_update',
      subjectId: updateId,
      reasonCode: 'direction_recorded',
      after: { direction_id: directionId, status_code: status },
    });
    return {
      httpStatus: 201,
      data: { id: updateId, direction_id: directionId, status_code: status, version },
      receipt: writeReceipt(auditId, version, now),
    };
  };
  writeRoute('POST', '/api/v1/stores/:storeId/ch4/daily-updates/:updateId/directions', DirectionBody, directionExec);
  writeRoute('POST', '/api/v1/stores/:storeId/daily-updates/:updateId/directions', DirectionBody, directionExec);

  // ---- GET /stores/:storeId/ch4/dpr ----------------------------------------
  readRoute('/api/v1/stores/:storeId/ch4/dpr', async ({ tx, req, now }) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const q = parseStrict(DprQuery, req.query ?? {});
    const store = await loadStoreHeader(tx, storeId);
    const dates = await rowsOf(
      tx,
      `SELECT to_char(du.report_date, 'YYYY-MM-DD') AS date, count(*)::int AS update_count,
              max(du.version_no)::int AS latest_version_no
         FROM tvastar.daily_update du
        WHERE du.store_id = $1::bigint AND du.status_code IN (4402, 4403, 4410)
        GROUP BY du.report_date
        ORDER BY du.report_date DESC
        LIMIT 120`,
      [storeId],
    );
    const selectedDate = q.date ?? (dates[0] ? String(dates[0]['date']) : indiaDateFromInstant(now));
    const base = await rowsOf(
      tx,
      `${DAILY_UPDATE_SELECT}
        WHERE du.store_id = $1::bigint AND du.report_date = $2::date
        ORDER BY du.vendor_company_id ASC NULLS FIRST, du.id ASC`,
      [storeId, selectedDate],
    );
    const contributions = await attachDailyChildren(tx, base);
    const updateIds = base.map((u) => String(u['id']));
    const versions =
      updateIds.length === 0
        ? []
        : await rowsOf(
            tx,
            `SELECT v.daily_update_id::text AS daily_update_id, v.version_no, v.change_reason, v.recorded_at,
                    CASE WHEN $2::int IS NOT NULL AND v.version_no = $2::int THEN v.snapshot_json END AS snapshot_json
               FROM tvastar.daily_update_version v
              WHERE v.daily_update_id = ANY($1::uuid[])
              ORDER BY v.version_no DESC`,
            [updateIds, q.version ?? null],
          );
    const missing = await rowsOf(
      tx,
      `SELECT DISTINCT a.assigned_vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name
         FROM tvastar.schedule_activity a
         JOIN tvastar.vendor_company vc ON vc.id = a.assigned_vendor_company_id
        WHERE a.store_id = $1::bigint
          AND a.assigned_vendor_company_id IS NOT NULL
          AND a.planned_start_date <= $2::date AND a.planned_end_date >= $2::date
          AND NOT EXISTS (
            SELECT 1 FROM tvastar.daily_update du
             WHERE du.store_id = a.store_id AND du.report_date = $2::date
               AND du.vendor_company_id = a.assigned_vendor_company_id
               AND du.status_code IN (4402, 4403)
          )`,
      [storeId, selectedDate],
    );
    return {
      store,
      available_dates: dates,
      selected_date: selectedDate,
      selected_version: q.version ?? null,
      versions,
      missing_updates: missing,
      contributions,
    };
  });

  // ---- GET /stores/:storeId/ch4/quality/:stageNo ---------------------------
  readRoute('/api/v1/stores/:storeId/ch4/quality/:stageNo', async ({ tx, identity, req }) => {
    const { storeId, stageNo } = parseStrict(StageReadParams, req.params);
    const rail = await rowsOf(
      tx,
      `SELECT qs.id::text AS id, qs.stage_no, qs.baseline_day, qs.status_code, sc.alias AS status_alias,
              qs.checklist_run_id::text AS checklist_run_id, qs.first_time_pass_eligible,
              qs.opened_at, qs.due_at, qs.signed_complete_at, qs.version
         FROM tvastar.quality_stage qs
         LEFT JOIN tvastar.state_codes sc ON sc.code = qs.status_code
        WHERE qs.store_id = $1::bigint
        ORDER BY qs.stage_no ASC`,
      [storeId],
    );
    const stage = rail.find((r) => num(r['stage_no']) === stageNo);
    if (!stage) throw new AppError('NOT_FOUND', 'Quality stage not found.');
    const stageId = String(stage['id']);
    const runId = stage['checklist_run_id'] === null ? null : String(stage['checklist_run_id']);
    const templates = await rowsOf(
      tx,
      runId !== null
        ? `SELECT ct.id::text AS id, ct.checklist_key, ct.stage_or_gate_key, ct.camera_first
             FROM tvastar.checklist_run r
             JOIN tvastar.checklist_template ct ON ct.id = r.checklist_template_id
            WHERE r.id = $1::bigint`
        : `SELECT ct.id::text AS id, ct.checklist_key, ct.stage_or_gate_key, ct.camera_first
             FROM tvastar.checklist_template ct
            WHERE ct.checklist_key = 'quality_5s' AND $1::bigint IS NULL
            ORDER BY ct.master_version_id DESC, ct.id DESC
            LIMIT 1`,
      [runId],
    );
    const template = templates[0] ?? null;
    const checks =
      template === null
        ? []
        : await rowsOf(
            tx,
            `SELECT cti.id::text AS template_item_id, cti.item_code, cti.section, cti.zone, cti.prompt,
                    cti.severity_code, cti.is_critical, cti.requires_photo, cti.na_allowed, cti.how_to_json,
                    cti.sort_order, a.id::text AS answer_id, a.result_code, rsc.alias AS result_alias,
                    a.remark, a.photo_file_id::text AS photo_file_id, a.answered_at, a.answered_by::text AS answered_by
               FROM tvastar.checklist_template_item cti
               LEFT JOIN tvastar.checklist_item_answer a
                 ON a.template_item_id = cti.id AND a.checklist_run_id = $2::bigint
               LEFT JOIN tvastar.state_codes rsc ON rsc.code = a.result_code
              WHERE cti.checklist_template_id = $1::bigint
              ORDER BY cti.sort_order ASC`,
            [template['id'], runId],
          );
    const corrections = await rowsOf(
      tx,
      `SELECT c.id::text AS id, c.status_code, sc.alias AS status_alias, c.version,
              c.checklist_item_answer_id::text AS answer_id, a.template_item_id::text AS template_item_id,
              cti.item_code, cti.prompt, a.photo_file_id::text AS original_photo_file_id, c.finding_note,
              c.assigned_vendor_company_id::text AS assigned_vendor_company_id, vc.legal_name AS assigned_vendor_name,
              c.assigned_po_type_code, c.reassigned_reason, c.fix_note, c.fix_photo_file_id::text AS fix_photo_file_id,
              c.fix_submitted_at, c.retest_round, c.last_retest_photo_file_id::text AS last_retest_photo_file_id,
              c.last_retest_at, c.escalated_at, c.opened_at
         FROM tvastar.quality_check_correction c
         JOIN tvastar.checklist_item_answer a ON a.id = c.checklist_item_answer_id
         JOIN tvastar.checklist_template_item cti ON cti.id = a.template_item_id
         LEFT JOIN tvastar.vendor_company vc ON vc.id = c.assigned_vendor_company_id
         LEFT JOIN tvastar.state_codes sc ON sc.code = c.status_code
        WHERE c.quality_stage_id = $1::bigint
        ORDER BY c.id ASC`,
      [stageId],
    );
    const retests =
      corrections.length === 0
        ? []
        : await rowsOf(
            tx,
            `SELECT l.correction_id::text AS correction_id, l.retest_round, l.result_code,
                    l.photo_file_id::text AS photo_file_id, l.note, l.tested_by::text AS tested_by, l.tested_at
               FROM tvastar.quality_check_retest_log l
              WHERE l.correction_id = ANY($1::bigint[])
              ORDER BY l.retest_round ASC`,
            [corrections.map((c) => c['id'])],
          );
    const retestsBy = groupBy(retests, 'correction_id');
    const signatures = await rowsOf(
      tx,
      `SELECT s.id::text AS id, s.signer_role_code, sc.alias AS signer_role_alias,
              s.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
              s.covered_po_type_codes, s.authorises_completion, s.signed_by::text AS signed_by, s.signed_at
         FROM tvastar.quality_stage_signature s
         LEFT JOIN tvastar.vendor_company vc ON vc.id = s.vendor_company_id
         LEFT JOIN tvastar.state_codes sc ON sc.code = s.signer_role_code
        WHERE s.quality_stage_id = $1::bigint
        ORDER BY s.id ASC`,
      [stageId],
    );
    const discrepancies = await rowsOf(
      tx,
      `SELECT a.id::text AS id, a.activity_code, a.title, a.phase, a.status_code,
              to_char(a.planned_end_date, 'YYYY-MM-DD') AS planned_end_date
         FROM tvastar.schedule_activity a
        WHERE a.store_id = $1::bigint AND a.end_day <= $2::int AND a.status_code <> 4003
        ORDER BY a.sort_order ASC`,
      [storeId, num(stage['baseline_day'])],
    );
    const openCorrections = corrections.filter((c) => num(c['status_code']) !== 4530).length;
    return {
      stage_rail: rail,
      stage,
      template,
      checks,
      corrections: corrections.map((c) => ({ ...c, retests: retestsBy.get(String(c['id'])) ?? [] })),
      activity_discrepancies: discrepancies,
      approved_design_ref: null,
      signing: {
        signatures,
        open_corrections_count: openCorrections,
        signing_enabled: num(stage['status_code']) === 4202 && openCorrections === 0,
      },
      permissions: permissionsOf(identity),
    };
  });

  // ---- Correction transition aliases (stage-scoped paths) ------------------
  for (const url of [
    '/api/v1/stores/:storeId/ch4/quality-stages/:stageNo/corrections/:correctionId/transitions',
    '/api/v1/stores/:storeId/quality-stages/:stageNo/corrections/:correctionId/transitions',
  ]) {
    if (!app.hasRoute({ method: 'POST', url })) app.post(url, { preHandler }, correctionTransition(url));
  }

  // ---- PATCH correction assignee (PM reassignment) -------------------------
  const assigneeExec = async ({ tx, identity, now, req, body }: {
    tx: Queryable;
    identity: NormalizedIdentity;
    now: Date;
    req: FastifyRequest;
    body: z.infer<typeof AssigneeBody>;
  }): Promise<{ data: unknown; receipt: ReturnType<typeof writeReceipt>; httpStatus: number }> => {
    const raw = req.params as Record<string, unknown>;
    const { storeId, correctionId } = parseStrict(CorrectionParams, {
      storeId: raw['storeId'],
      correctionId: raw['correctionId'],
    });
    requireAction(identity, 'ch4.qual.capture');
    const storeRes = await rowsOf(
      tx,
      `SELECT status_code, pm_user_id::text AS pm_user_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
      [storeId],
    );
    const store = storeRes[0];
    if (!store) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
    if (store['pm_user_id'] === null || store['pm_user_id'] !== identity.userId) {
      throw new AppError('FORBIDDEN_SCOPE', 'Only the assigned project manager can do this.');
    }
    const found = await rowsOf(
      tx,
      `SELECT id::text AS id, status_code, version, quality_stage_id::text AS quality_stage_id
         FROM tvastar.quality_check_correction
        WHERE id = $1::bigint AND store_id = $2::bigint
        FOR UPDATE`,
      [correctionId, storeId],
    );
    const row = found[0];
    if (!row) throw new AppError('NOT_FOUND', 'Correction not found.');
    const version = num(row['version']);
    const status = num(row['status_code']);
    if (version !== body.expected_version) versionConflictError(version, status);
    if (status === 4530) {
      throw new AppError('GUARD_FAILED', 'A passed correction cannot be reassigned.', {
        details: {
          blocked_by: {
            guard_key: 'correction_open',
            subject_table: 'quality_check_correction',
            subject_id: correctionId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const vendor = await rowsOf(
      tx,
      `SELECT 1 AS ok FROM tvastar.vendor_company WHERE id = $1::bigint AND active`,
      [body.assigned_vendor_company_id],
    );
    if (vendor.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'Vendor not found or inactive.', {
        details: { field_errors: [{ field: 'assigned_vendor_company_id', reason: 'unknown_vendor' }] },
      });
    }
    const updated = await rowsOf(
      tx,
      `UPDATE tvastar.quality_check_correction
          SET assigned_vendor_company_id = $3::bigint, assigned_po_type_code = $4::smallint,
              reassigned_by = $5::bigint, reassigned_reason = $6, version = version + 1
        WHERE id = $1::bigint AND version = $2
        RETURNING version, status_code`,
      [correctionId, version, body.assigned_vendor_company_id, body.assigned_po_type_code, identity.userId, body.reason],
    );
    const saved = updated[0];
    if (!saved) versionConflictError(version, status);
    const nextVersion = num(saved['version']);
    const auditId = await writeAudit(tx, identity, now, {
      storeId,
      eventTypeCode: AUDIT_QUALITY_CODE,
      subjectTable: 'quality_check_correction',
      subjectId: correctionId,
      reasonCode: 'correction_reassigned',
      after: {
        assigned_vendor_company_id: body.assigned_vendor_company_id,
        assigned_po_type_code: body.assigned_po_type_code,
        status_code: num(saved['status_code']),
      },
    });
    return {
      httpStatus: 200,
      data: {
        id: correctionId,
        status_code: num(saved['status_code']),
        version: nextVersion,
        assigned_vendor_company_id: body.assigned_vendor_company_id,
        assigned_po_type_code: body.assigned_po_type_code,
      },
      receipt: writeReceipt(auditId, nextVersion, now),
    };
  };
  writeRoute('PATCH', '/api/v1/stores/:storeId/ch4/corrections/:correctionId/assignee', AssigneeBody, assigneeExec);
  writeRoute(
    'PATCH',
    '/api/v1/stores/:storeId/quality-stages/:stageNo/corrections/:correctionId/assignee',
    AssigneeBody,
    assigneeExec,
  );

  // ---- GET /stores/:storeId/ch4/delays -------------------------------------
  readRoute('/api/v1/stores/:storeId/ch4/delays', async ({ tx, identity, req, now }) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const store = await loadStoreHeader(tx, storeId);
    const today = indiaDateFromInstant(now);
    const reasons = await rowsOf(
      tx,
      `SELECT dr.code, sc.alias, sc.meaning, dr.whose_delay_code, wsc.alias AS whose_delay_alias, dr.note_required
         FROM tvastar.delay_reason dr
         JOIN tvastar.state_codes sc ON sc.code = dr.code
         LEFT JOIN tvastar.state_codes wsc ON wsc.code = dr.whose_delay_code
        WHERE dr.active
        ORDER BY sc.sort_order ASC, dr.code ASC`,
      [],
    );
    const claims = await rowsOf(
      tx,
      `SELECT d.id::text AS id, d.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
              d.schedule_activity_id::text AS schedule_activity_id, a.activity_code, a.title AS activity_title,
              to_char(d.missed_date, 'YYYY-MM-DD') AS missed_date,
              d.delay_cause_code, csc.alias AS delay_cause_alias, d.vendor_reason_text,
              d.pm_corrected_cause_code, d.pm_corrected_reason_text,
              d.days_claimed, d.days_approved, d.status_code, sc.alias AS status_alias,
              d.version_no, d.revision_count, d.pm_decision_note, d.rejection_reason,
              d.submitted_at, d.due_at, d.decided_at, d.version
         FROM tvastar.delay_claim d
         JOIN tvastar.vendor_company vc ON vc.id = d.vendor_company_id
         LEFT JOIN tvastar.schedule_activity a ON a.id = d.schedule_activity_id
         LEFT JOIN tvastar.state_codes sc ON sc.code = d.status_code
         LEFT JOIN tvastar.state_codes csc ON csc.code = d.delay_cause_code
        WHERE d.store_id = $1::bigint
        ORDER BY d.missed_date DESC, d.id DESC
        LIMIT 200`,
      [storeId],
    );
    const misses = await rowsOf(
      tx,
      `SELECT a.id::text AS schedule_activity_id, a.activity_code, a.title, a.phase,
              a.assigned_vendor_company_id::text AS vendor_company_id,
              to_char(a.planned_end_date, 'YYYY-MM-DD') AS planned_end_date, a.status_code,
              ($2::date - a.planned_end_date)::int AS days_late
         FROM tvastar.schedule_activity a
        WHERE a.store_id = $1::bigint
          AND a.status_code <> 4003
          AND a.planned_end_date < $2::date
          AND NOT EXISTS (
            SELECT 1 FROM tvastar.delay_claim d
             WHERE d.schedule_activity_id = a.id AND d.status_code IN (4301, 4303, 4310)
          )
        ORDER BY a.planned_end_date ASC, a.sort_order ASC
        LIMIT 100`,
      [storeId, today],
    );
    const weatherClaims = claims.filter((c) => num(c['delay_cause_code']) === 9209);
    return {
      store,
      delay_reasons: reasons,
      unexplained_misses: misses,
      claims,
      pm_decision_limit_days: PM_DECISION_LIMIT_DAYS,
      weather: {
        auto_approve_enabled: false,
        status_code: 4302,
        status: 'parked_r1',
        note: 'Weather auto-approve is parked for Release 1; weather claims follow the normal PM decision.',
        weather_claim_count: weatherClaims.length,
        weather_claim_ids: weatherClaims.map((c) => c['id']),
      },
      permissions: permissionsOf(identity),
    };
  });

  // ---- GET /ch4/vendor-points ----------------------------------------------
  readRoute('/api/v1/ch4/vendor-points', async ({ tx, req }) => {
    const filter = parseStrict(VendorPointsFilter, req.query ?? {});
    const q = vendorPointsQuery(filter, filter.limit + 1, true);
    const fetched = await rowsOf(tx, q.sql, q.params);
    const hasMore = fetched.length > filter.limit;
    const events = hasMore ? fetched.slice(0, filter.limit) : fetched;
    const totalsQ = vendorPointsQuery(filter, 100000, false);
    const totals = await rowsOf(
      tx,
      `SELECT coalesce(sum(t.points_delta), 0)::int AS points_total, count(*)::int AS event_count
         FROM (${totalsQ.sql}) t`,
      totalsQ.params,
    );
    const last = events[events.length - 1];
    return {
      events,
      totals: {
        points_total: num(totals[0]?.['points_total']),
        event_count: num(totals[0]?.['event_count']),
      },
      page: {
        limit: filter.limit,
        has_more: hasMore,
        next_cursor: hasMore && last ? String(last['id']) : null,
      },
    };
  });

  // ---- GET/POST /ch4/vendor-points/export (text/csv) -----------------------
  const exportCsv = async (req: FastifyRequest, reply: FastifyReply, source: unknown): Promise<unknown> => {
    const identity = await resolveRequestIdentity(req, deps);
    const filter = parseStrict(VendorPointsFilter, source ?? {});
    const now = nowOf(deps);
    const rows = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const q = vendorPointsQuery(filter, EXPORT_ROW_CAP, false);
      return rowsOf(tx, q.sql, q.params);
    });
    const columns = [
      'id', 'store_code', 'store_name', 'vendor_company_id', 'vendor_name', 'subject_kind_code', 'rule_key',
      'points_delta', 'reason', 'recorded_at', 'scored_for_date', 'subject_table', 'subject_id',
      'linked_delay_claim_id', 'reverses_score_event_id',
    ];
    const lines = [columns.join(',')];
    for (const row of rows) lines.push(columns.map((col) => csvCell(row[col])).join(','));
    const stamp = indiaDateFromInstant(now);
    reply
      .code(200)
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="tvastar-vendor-points-${stamp}.csv"`)
      .header('cache-control', 'no-store')
      .header('x-content-type-options', 'nosniff');
    return reply.send(`${lines.join('\r\n')}\r\n`);
  };
  if (!app.hasRoute({ method: 'GET', url: '/api/v1/ch4/vendor-points/export' })) {
    app.get('/api/v1/ch4/vendor-points/export', { preHandler }, (req, reply) => exportCsv(req, reply, req.query));
  }
  // The web client exports with POST (+ Idempotency-Key/CSRF); same read-only handler.
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/ch4/vendor-points/export' })) {
    app.post('/api/v1/ch4/vendor-points/export', { preHandler }, (req, reply) => exportCsv(req, reply, req.body));
  }
}
