// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 5 Fastify route registrar (slice 009-tvastra-ch5).
 * Local Zod schemas mirror `packages/contracts/src/api/ch5.ts` until the parent wave
 * rebuilds the `@tvastar/contracts` barrel.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, PaiseSchema, UtcInstantSchema, UuidV7Schema } from '@tvastar/contracts';
import { withRlsTx } from '@tvastar/db';
import { applyStandardHeaders, replyList, replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import { nowOf, resolveRequestIdentity, runIdempotentWrite, toRlsScope } from '../shell/store-spine-service.js';
import {
  assignUnfitRecoveryAction,
  attachWalkthroughPairPhoto,
  attachWalkthroughVideo,
  batchTransitionSnags,
  clearDesignCheckPair,
  closeComplianceGapFlag,
  completeProjHeadVideoWatch,
  confirmTakeoverZoneOk,
  contestSectionKItem,
  createComplianceGapFlag,
  createLicenceRecord,
  createManualSnag,
  decideGoLive,
  decideVirtualSignoffTurn,
  flagSnagAttribution,
  getComplianceScreen,
  getDesignCheckScreen,
  getGoLiveScreen,
  getSnagDetail,
  getTakeoverScreen,
  getVirtualSignoffScreen,
  getWalkthroughScreen,
  linkTakeoverZonePhoto,
  listSnags,
  offerRetailHandover,
  patchLicenceRecord,
  patchSectionKItem,
  patchSnagDetails,
  queueLicenceParse,
  reassignSnagVendor,
  recordManualDesignVerdict,
  recordSnagDirection,
  recordVideoWatchBytesServed,
  replyToSnagRevision,
  replyToWalkthroughRevision,
  resubmitWalkthrough,
  reviewSectionKItem,
  saveTakeoverItemAnswer,
  startProjHeadVideoWatch,
  submitPmUnfitReply,
  submitTakeover,
  transitionLicenceRecord,
  transitionRecoveryAction,
  transitionSnag,
  triggerDesignCheckRun,
  type TakeoverChecklistKey,
} from './ch5-service.js';

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

const FixedDecimalNumericSchema = z
  .string()
  .regex(/^-?\d{1,9}(\.\d{1,3})?$/, 'must be a fixed-decimal NUMERIC(12,3) string');

const StrictBoolQuery = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === 'true');

// ---------------------------------------------------------------------------
// Path & Query Param Schemas
// ---------------------------------------------------------------------------

const StoreParams = z.object({ storeId: BigIntIdSchema }).strict();
const StoreZoneParams = z.object({ storeId: BigIntIdSchema, zone: z.string().trim().min(1).max(120) }).strict();
const StoreItemParams = z.object({ storeId: BigIntIdSchema, templateItemId: BigIntIdSchema }).strict();
const StoreSnagParams = z.object({ storeId: BigIntIdSchema, snagId: UuidV7Schema }).strict();
const StoreSnagPointParams = z
  .object({ storeId: BigIntIdSchema, snagId: UuidV7Schema, pointId: BigIntIdSchema })
  .strict();
const StoreViewParams = z.object({ storeId: BigIntIdSchema, viewKey: z.string().trim().min(1).max(120) }).strict();
const StorePointParams = z.object({ storeId: BigIntIdSchema, pointId: BigIntIdSchema }).strict();
const StorePairParams = z.object({ storeId: BigIntIdSchema, pairId: UuidV7Schema }).strict();
const StoreTurnParams = z.object({ storeId: BigIntIdSchema, turnId: BigIntIdSchema }).strict();
const StoreWatchParams = z.object({ storeId: BigIntIdSchema, watchSessionId: UuidV7Schema }).strict();
const StoreActionParams = z.object({ storeId: BigIntIdSchema, actionId: BigIntIdSchema }).strict();
const StoreLicenceParams = z.object({ storeId: BigIntIdSchema, licenceId: BigIntIdSchema }).strict();
const StoreFlagParams = z.object({ storeId: BigIntIdSchema, flagId: BigIntIdSchema }).strict();

const SnagListQuerySchema = z
  .object({
    source_kind_code: z.coerce
      .number()
      .int()
      .refine((v) => v === 9521 || v === 9522, 'must be 9521 or 9522')
      .optional(),
    status_code: z.string().trim().min(4).max(60).optional(),
    is_critical: StrictBoolQuery.optional(),
    assigned_vendor_company_id: BigIntIdSchema.optional(),
    overdue_only: StrictBoolQuery.optional(),
    q: z.string().trim().min(2).max(80).optional(),
    sort: z.enum(['critical_first', 'due_at:asc', 'raised_at:desc']).default('critical_first'),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    cursor: z.string().trim().min(1).max(512).optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Request Body Schemas
// ---------------------------------------------------------------------------

const LinkZonePhotoBody = z
  .object({
    client_id: UuidV7Schema,
    file_id: UuidV7Schema,
    captured_at_utc: UtcInstantSchema,
  })
  .strict();

const SaveTakeoverItemBody = z
  .object({
    answer_id: UuidV7Schema,
    result_code: z.union([z.literal(4101), z.literal(4102), z.literal(4103)]),
    numeric_value: FixedDecimalNumericSchema.nullable().optional(),
    remark: z.string().trim().max(500).nullable().optional(),
    photo_file_id: UuidV7Schema.nullable().optional(),
    snag_category_code: z.number().int().min(9531).max(9539).nullable().optional(),
    snag_is_critical: z.boolean().nullable().optional(),
    answered_at_utc: UtcInstantSchema,
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();

const ConfirmZoneOkBody = z
  .object({
    items: z
      .array(
        z
          .object({
            answer_id: UuidV7Schema,
            template_item_id: BigIntIdSchema,
            expected_version: z.number().int().min(1).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(100),
    answered_at_utc: UtcInstantSchema,
  })
  .strict();

const SubmitTakeoverBody = z
  .object({
    mode: z.enum(['submit', 'pre_authorise']),
    expected_version: z.number().int().min(1),
    submitted_at_utc: UtcInstantSchema,
    handover_to_user_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();

const HandoverOfferBody = z
  .object({
    target_user_id: BigIntIdSchema,
    note: z.string().trim().max(500).optional(),
  })
  .strict();

const CreateSnagBody = z
  .object({
    id: UuidV7Schema,
    source_kind_code: z.union([z.literal(9521), z.literal(9522)]),
    zone: z.string().trim().min(2).max(120),
    category_code: z.number().int().min(9531).max(9539),
    caption: z.string().trim().min(5).max(500),
    is_critical: z.boolean(),
    issue_photo_file_id: UuidV7Schema,
    raised_at_utc: UtcInstantSchema,
  })
  .strict();

const PatchSnagBody = z
  .object({
    expected_version: z.number().int().min(1),
    correction_reason: z.string().trim().min(5).max(500),
    zone: z.string().trim().min(2).max(120).optional(),
    category_code: z.number().int().min(9531).max(9539).optional(),
    caption: z.string().trim().min(5).max(500).optional(),
    is_critical: z.boolean().optional(),
    issue_photo_file_id: UuidV7Schema.optional(),
  })
  .strict();

const SnagRevisionPointInput = z
  .object({
    part_ref: z.string().trim().max(120).optional(),
    point_text: z.string().trim().min(5).max(500),
    requires_new_photo: z.boolean().optional(),
  })
  .strict();

const SnagTransitionBody = z
  .object({
    to_code: z.union([
      z.literal(5001),
      z.literal(5002),
      z.literal(5003),
      z.literal(5004),
      z.literal(5005),
      z.literal(5006),
    ]),
    expected_version: z.number().int().min(1),
    payload: z.union([
      z
        .object({
          from_code: z.literal(5001),
          to_code: z.literal(5004),
          assigned_vendor_company_id: BigIntIdSchema,
          is_critical: z.boolean().optional(),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5001),
          to_code: z.literal(5006),
          return_to_raiser_reason: z.string().trim().min(10).max(500),
        })
        .strict(),
      z.object({ from_code: z.literal(5006), to_code: z.literal(5001) }).strict(),
      z
        .object({
          from_code: z.literal(5004),
          to_code: z.literal(5002),
          rectified_photo_file_id: UuidV7Schema.nullable().optional(),
          vendor_note: z.string().trim().max(500).optional(),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5002),
          to_code: z.literal(5005),
          pm_note: z.string().trim().max(500).optional(),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5002),
          to_code: z.literal(5004),
          revision_points: z.array(SnagRevisionPointInput).min(1).max(20),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5005),
          to_code: z.literal(5003),
          close_note: z.string().trim().max(500).optional(),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5005),
          to_code: z.literal(5004),
          revision_points: z.array(SnagRevisionPointInput).min(1).max(20),
        })
        .strict(),
      z
        .object({
          from_code: z.literal(5003),
          to_code: z.literal(5001),
          reopen_reason: z.string().trim().min(10).max(500),
        })
        .strict(),
    ]),
  })
  .strict();

const RevisionReplyBody = z
  .object({
    reply_text: z.string().trim().min(5).max(1000).nullable().optional(),
    reply_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();

const BatchSnagBody = z.union([
  z
    .object({
      from_code: z.literal(5001),
      to_code: z.literal(5004),
      items: z
        .array(z.object({ snag_id: UuidV7Schema, expected_version: z.number().int().min(1) }).strict())
        .min(1)
        .max(50),
      assigned_vendor_company_id: BigIntIdSchema,
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5005),
      to_code: z.literal(5003),
      items: z
        .array(z.object({ snag_id: UuidV7Schema, expected_version: z.number().int().min(1) }).strict())
        .min(1)
        .max(50),
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
]);

const FlagAttributionBody = z
  .object({ expected_version: z.number().int().min(1), note: z.string().trim().min(10).max(500) })
  .strict();

const ReassignVendorBody = z
  .object({
    expected_version: z.number().int().min(1),
    assigned_vendor_company_id: BigIntIdSchema,
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

const SnagDirectionBody = z
  .object({
    directed_to_user_id: BigIntIdSchema,
    action_text: z.string().trim().min(10).max(500),
    blocks_next_fit_look: z.boolean().optional(),
    check_date: IsoDateSchema.optional(),
  })
  .strict();

const AttachVideoBody = z
  .object({
    file_id: UuidV7Schema,
    video_duration_sec: z.number().int().min(1).max(3600),
    captured_at_utc: UtcInstantSchema,
    expected_version: z.number().int().min(0).optional(),
  })
  .strict();

const AttachPairPhotoBody = z
  .object({
    file_id: UuidV7Schema,
    reused: z.boolean(),
    captured_at_utc: UtcInstantSchema.optional(),
    expected_pair_version: z.number().int().min(0).optional(),
  })
  .strict();

const WalkthroughResubmitBody = z.object({ expected_version: z.number().int().min(1) }).strict();

const RunDesignCheckBody = z
  .object({
    capture_id: BigIntIdSchema,
    pair_ids: z.array(UuidV7Schema).min(1).max(100).optional(),
  })
  .strict();

const ClearDesignPairPayload = z.union([
  z
    .object({
      clearance_kind_code: z.literal(9505),
      rectified_photo_file_id: UuidV7Schema,
      clearance_note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      clearance_kind_code: z.literal(9506),
      clearance_note: z.string().trim().min(10).max(500),
    })
    .strict(),
  z
    .object({
      clearance_kind_code: z.literal(9507),
      deviation_description: z.string().trim().min(15).max(1000),
      affected_drawing_refs: z.string().trim().min(2).max(500),
      cost_delta_paise: PaiseSchema,
      currency_code: z.literal('INR'),
      days_delta: z.number().int().min(-365).max(365),
      clearance_note: z.string().trim().max(500).optional(),
    })
    .strict(),
]);

const ClearDesignPairBody = z
  .object({ expected_version: z.number().int().min(1), payload: ClearDesignPairPayload })
  .strict();

const ManualDesignVerdictBody = z
  .object({
    expected_version: z.number().int().min(1),
    verdict: z.enum(['clean', 'issue_cleared']),
    note: z.string().trim().min(10).max(500),
    clearance: ClearDesignPairPayload.optional(),
  })
  .strict();

const VideoWatchedBody = z
  .object({
    capture_id: BigIntIdSchema,
    watch_session_id: UuidV7Schema,
    max_position_sec: z.number().int().min(1).max(3600),
    expected_capture_version: z.number().int().min(1),
  })
  .strict();

const VirtualSignoffTurnBody = z
  .object({
    to_code: z.union([z.literal(1102), z.literal(1103)]),
    expected_version: z.number().int().min(1),
    payload: z.union([
      z.object({ to_code: z.literal(1102), note: z.string().trim().max(500).optional() }).strict(),
      z
        .object({
          to_code: z.literal(1103),
          points: z
            .array(
              z
                .object({
                  part_ref: z.string().trim().min(1).max(120),
                  point_text: z.string().trim().min(5).max(500),
                })
                .strict(),
            )
            .min(1)
            .max(20),
        })
        .strict(),
    ]),
  })
  .strict();

const GoLiveDecideBody = z.union([
  z
    .object({
      decision: z.literal('fit'),
      go_live_date: IsoDateSchema,
      accept_open_admin_snags: z.boolean().optional(),
      expected_store_version: z.number().int().min(1),
    })
    .strict(),
  z
    .object({
      decision: z.literal('unfit'),
      reason: z.string().trim().min(15).max(1000),
      evidence_file_ids: z.array(UuidV7Schema).max(20).optional(),
      expected_store_version: z.number().int().min(1),
    })
    .strict(),
]);

const CreateRecoveryBody = z
  .object({
    go_live_record_id: BigIntIdSchema,
    snag_id: UuidV7Schema.nullable().optional(),
    directed_to_user_id: BigIntIdSchema,
    action_text: z.string().trim().min(10).max(500),
    blocks_next_fit_look: z.boolean(),
    check_date: IsoDateSchema.optional(),
  })
  .strict();

const RecoveryTransitionBody = z
  .object({
    expected_version: z.number().int().min(1),
    to_code: z.union([z.literal(5520), z.literal(5530), z.literal(5540)]),
    reason: z.string().trim().max(1000).optional(),
    file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();

const UnfitReplyBody = z
  .object({
    go_live_record_id: BigIntIdSchema,
    recovery_action_id: BigIntIdSchema.nullable().optional(),
    reply_text: z.string().trim().min(10).max(1000),
    evidence_file_ids: z.array(UuidV7Schema).max(20).optional(),
  })
  .strict();

const PatchSectionKBody = z
  .object({
    answer_id: UuidV7Schema.optional(),
    expected_version: z.number().int().min(1).optional(),
    result_code: z.union([z.literal(4101), z.literal(4102), z.literal(4103)]),
    remark: z.string().trim().max(500).nullable().optional(),
    file_id: UuidV7Schema.nullable().optional(),
    attested: z.boolean().optional(),
    linked_licence_id: BigIntIdSchema.nullable().optional(),
    answered_at_utc: UtcInstantSchema,
  })
  .strict();

const ReviewSectionKBody = z
  .object({
    expected_version: z.number().int().min(1),
    review_status_code: z.union([z.literal(9509), z.literal(9510)]),
    review_note: z.string().trim().max(500).optional(),
  })
  .strict();

const ContestSectionKBody = z
  .object({
    revision_point_id: BigIntIdSchema,
    reply_text: z.string().trim().min(5).max(1000).nullable().optional(),
    reply_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();

const ParseLicenceBody = z.object({ file_id: UuidV7Schema }).strict();

const CreateLicenceBody = z
  .object({
    licence_type_code: z.number().int().min(9451).max(9460),
    status_code: z.union([z.literal(5201), z.literal(5202)]),
    applied_on: IsoDateSchema,
    expected_on: IsoDateSchema.nullable().optional(),
    received_on: IsoDateSchema.nullable().optional(),
    expiry_on: IsoDateSchema.nullable().optional(),
    document_file_id: UuidV7Schema.nullable().optional(),
    parsed_document_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();

const PatchLicenceBody = z
  .object({
    expected_version: z.number().int().min(1),
    expected_on: IsoDateSchema.nullable().optional(),
    expiry_on: IsoDateSchema.nullable().optional(),
    document_file_id: UuidV7Schema.nullable().optional(),
    renewal_note: z.string().trim().max(500).optional(),
  })
  .strict();

const LicenceTransitionBody = z
  .object({
    to_code: z.union([z.literal(5202), z.literal(5203), z.literal(5204)]),
    expected_version: z.number().int().min(1),
    payload: z.union([
      z
        .object({
          to_code: z.literal(5202),
          received_on: IsoDateSchema,
          expiry_on: IsoDateSchema.nullable().optional(),
          document_file_id: UuidV7Schema.nullable().optional(),
        })
        .strict(),
      z
        .object({
          to_code: z.literal(5203),
          refusal_reason: z.string().trim().min(10).max(1000),
          document_file_id: UuidV7Schema.nullable().optional(),
        })
        .strict(),
      z
        .object({
          to_code: z.literal(5204),
          resolved_file_id: UuidV7Schema,
          resolved_kind_code: z.union([z.literal(9303), z.literal(9304), z.literal(9305)]),
          expiry_on: IsoDateSchema.nullable().optional(),
          note: z.string().trim().max(500).optional(),
        })
        .strict(),
    ]),
  })
  .strict();

const CreateGapFlagBody = z
  .object({
    title: z.string().trim().min(5).max(160),
    detail_text: z.string().trim().min(10).max(1000),
    licence_record_id: BigIntIdSchema.nullable().optional(),
    template_item_id: BigIntIdSchema.nullable().optional(),
    attachment_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();

const CloseGapFlagBody = z
  .object({
    to_code: z.literal(5620),
    expected_version: z.number().int().min(1),
    payload: z.object({ resolution_note: z.string().trim().min(10).max(1000) }).strict(),
  })
  .strict();

const CH5_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch5');

export function registerCh5Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH5_ROUTES_REGISTERED]) return;
  bag[CH5_ROUTES_REGISTERED] = true;

  const auth = async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await deps.authenticate?.(req, reply);
  };

  // -------------------------------------------------------------------------
  // Screens 1 & 2: 5.1 Admin Takeover & 5.2 Retail Takeover
  // -------------------------------------------------------------------------

  const registerTakeoverFamily = (slug: 'takeover-admin' | 'takeover-retail', key: TakeoverChecklistKey) => {
    app.get(`/api/v1/stores/:storeId/ch5/${slug}`, async (req, reply) => {
      await auth(req, reply);
      const { storeId } = parseStrict(StoreParams, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        getTakeoverScreen({ tx, identity, now }, storeId, key),
      );
      return replySuccess(req, reply, data, { serverTime: now });
    });

    app.post(`/api/v1/stores/:storeId/ch5/${slug}/zones/:zone/photo`, async (req, reply) => {
      await auth(req, reply);
      const { storeId, zone } = parseStrict(StoreZoneParams, req.params);
      const body = parseStrict(LinkZonePhotoBody, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/ch5/${slug}/zones/${zone}/photo`,
          parsedBody: body,
        },
        (tx, identity, now) => linkTakeoverZonePhoto({ tx, identity, now }, storeId, key, zone, body),
      );
    });

    app.patch(`/api/v1/stores/:storeId/ch5/${slug}/items/:templateItemId`, async (req, reply) => {
      await auth(req, reply);
      const { storeId, templateItemId } = parseStrict(StoreItemParams, req.params);
      const body = parseStrict(SaveTakeoverItemBody, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'PATCH',
          routePath: `/api/v1/stores/${storeId}/ch5/${slug}/items/${templateItemId}`,
          parsedBody: body,
        },
        (tx, identity, now) => saveTakeoverItemAnswer({ tx, identity, now }, storeId, key, templateItemId, body),
      );
    });

    app.post(`/api/v1/stores/:storeId/ch5/${slug}/zones/:zone/confirm-ok`, async (req, reply) => {
      await auth(req, reply);
      const { storeId, zone } = parseStrict(StoreZoneParams, req.params);
      const body = parseStrict(ConfirmZoneOkBody, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/ch5/${slug}/zones/${zone}/confirm-ok`,
          parsedBody: body,
        },
        (tx, identity, now) => confirmTakeoverZoneOk({ tx, identity, now }, storeId, key, zone, body),
      );
    });

    app.post(`/api/v1/stores/:storeId/ch5/${slug}/submit`, async (req, reply) => {
      await auth(req, reply);
      const { storeId } = parseStrict(StoreParams, req.params);
      const body = parseStrict(SubmitTakeoverBody, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/ch5/${slug}/submit`,
          parsedBody: body,
        },
        (tx, identity, now) => submitTakeover({ tx, identity, now }, storeId, key, body),
      );
    });
  };

  registerTakeoverFamily('takeover-admin', 'takeover_admin');
  registerTakeoverFamily('takeover-retail', 'takeover_retail');

  app.post('/api/v1/stores/:storeId/ch5/takeover-retail/handover-offer', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(HandoverOfferBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/takeover-retail/handover-offer`,
        parsedBody: body,
      },
      (tx, identity, now) => offerRetailHandover({ tx, identity, now }, storeId, body),
    );
  });

  // -------------------------------------------------------------------------
  // Screen 3: 5.A Snags
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/snags', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const q = parseStrict(SnagListQuerySchema, req.query ?? {});
    let statusCodes: number[] | undefined;
    if (q.status_code !== undefined) {
      statusCodes = q.status_code.split(',').map((s) => {
        const n = Number(s.trim());
        if (!Number.isInteger(n) || n < 5001 || n > 5006) {
          throw zodErrorToAppError(
            new z.ZodError([{ code: 'custom', path: ['status_code'], message: 'status_code must be CSV of 5001..5006' }]),
          );
        }
        return n;
      });
    }
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      listSnags({ tx, identity, now }, storeId, {
        source_kind_code: q.source_kind_code,
        status_codes: statusCodes,
        is_critical: q.is_critical,
        assigned_vendor_company_id: q.assigned_vendor_company_id,
        overdue_only: q.overdue_only,
        q: q.q,
        sort: q.sort,
        limit: q.limit,
        cursor: q.cursor,
      }),
    );
    const envelope = replyList(req, reply, result.items, result.page, { serverTime: now });
    return { ...envelope, counts: result.counts };
  });

  app.get('/api/v1/stores/:storeId/snags/:snagId', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getSnagDetail({ tx, identity, now }, storeId, snagId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/snags', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(CreateSnagBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/snags`, parsedBody: body },
      (tx, identity, now) => createManualSnag({ tx, identity, now }, storeId, body),
    );
  });

  app.patch('/api/v1/stores/:storeId/snags/:snagId', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const body = parseStrict(PatchSnagBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'PATCH', routePath: `/api/v1/stores/${storeId}/snags/${snagId}`, parsedBody: body },
      (tx, identity, now) => patchSnagDetails({ tx, identity, now }, storeId, snagId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/batch-transitions', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(BatchSnagBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/snags/batch-transitions`, parsedBody: body },
      (tx, identity, now) => batchTransitionSnags({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/:snagId/transitions', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const body = parseStrict(SnagTransitionBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/snags/${snagId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) =>
        transitionSnag({ tx, identity, now }, storeId, snagId, {
          to_code: body.to_code,
          expected_version: body.expected_version,
          payload: body.payload as Record<string, unknown>,
        }),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/:snagId/revisions/:pointId/reply', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId, pointId } = parseStrict(StoreSnagPointParams, req.params);
    const body = parseStrict(RevisionReplyBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/snags/${snagId}/revisions/${pointId}/reply`,
        parsedBody: body,
      },
      (tx, identity, now) => replyToSnagRevision({ tx, identity, now }, storeId, snagId, pointId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/:snagId/flag-attribution', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const body = parseStrict(FlagAttributionBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/snags/${snagId}/flag-attribution`,
        parsedBody: body,
      },
      (tx, identity, now) => flagSnagAttribution({ tx, identity, now }, storeId, snagId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/:snagId/reassign-vendor', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const body = parseStrict(ReassignVendorBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/snags/${snagId}/reassign-vendor`,
        parsedBody: body,
      },
      (tx, identity, now) => reassignSnagVendor({ tx, identity, now }, storeId, snagId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/snags/:snagId/direction', async (req, reply) => {
    await auth(req, reply);
    const { storeId, snagId } = parseStrict(StoreSnagParams, req.params);
    const body = parseStrict(SnagDirectionBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/snags/${snagId}/direction`,
        parsedBody: body,
      },
      (tx, identity, now) => recordSnagDirection({ tx, identity, now }, storeId, snagId, body),
    );
  });

  // -------------------------------------------------------------------------
  // Screen 4: 5.3 Guided Walkthrough
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/ch5/walkthrough', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getWalkthroughScreen({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/ch5/walkthrough/video', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(AttachVideoBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/walkthrough/video`, parsedBody: body },
      (tx, identity, now) => attachWalkthroughVideo({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/walkthrough/pairs/:viewKey/photo', async (req, reply) => {
    await auth(req, reply);
    const { storeId, viewKey } = parseStrict(StoreViewParams, req.params);
    const body = parseStrict(AttachPairPhotoBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/walkthrough/pairs/${viewKey}/photo`,
        parsedBody: body,
      },
      (tx, identity, now) => attachWalkthroughPairPhoto({ tx, identity, now }, storeId, viewKey, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/walkthrough/revisions/:pointId/reply', async (req, reply) => {
    await auth(req, reply);
    const { storeId, pointId } = parseStrict(StorePointParams, req.params);
    const body = parseStrict(RevisionReplyBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/walkthrough/revisions/${pointId}/reply`,
        parsedBody: body,
      },
      (tx, identity, now) => replyToWalkthroughRevision({ tx, identity, now }, storeId, pointId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/walkthrough/resubmit', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(WalkthroughResubmitBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/walkthrough/resubmit`, parsedBody: body },
      (tx, identity, now) => resubmitWalkthrough({ tx, identity, now }, storeId, body),
    );
  });

  // -------------------------------------------------------------------------
  // Screen 5: 5.4 AI Design Check (R3 flag-gated)
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/ch5/design-check', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getDesignCheckScreen({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/ch5/design-check/run', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(RunDesignCheckBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/design-check/run`, parsedBody: body },
      (tx, identity, now) => triggerDesignCheckRun({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/design-check/pairs/:pairId/clear', async (req, reply) => {
    await auth(req, reply);
    const { storeId, pairId } = parseStrict(StorePairParams, req.params);
    const body = parseStrict(ClearDesignPairBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/design-check/pairs/${pairId}/clear`,
        parsedBody: body,
      },
      (tx, identity, now) =>
        clearDesignCheckPair({ tx, identity, now }, storeId, pairId, {
          expected_version: body.expected_version,
          payload: body.payload as Record<string, unknown>,
        }),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/design-check/pairs/:pairId/manual-verdict', async (req, reply) => {
    await auth(req, reply);
    const { storeId, pairId } = parseStrict(StorePairParams, req.params);
    const body = parseStrict(ManualDesignVerdictBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/design-check/pairs/${pairId}/manual-verdict`,
        parsedBody: body,
      },
      (tx, identity, now) =>
        recordManualDesignVerdict({ tx, identity, now }, storeId, pairId, {
          expected_version: body.expected_version,
          verdict: body.verdict,
          note: body.note,
          clearance: body.clearance as Record<string, unknown> | undefined,
        }),
    );
  });

  // -------------------------------------------------------------------------
  // Screen 6: 5.5 Virtual Sign-Off
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/ch5/virtual-signoff', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getVirtualSignoffScreen({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/ch5/virtual-signoff/video-watch/start', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watch/start`,
        parsedBody: {},
      },
      (tx, identity, now) => startProjHeadVideoWatch({ tx, identity, now }, storeId),
    );
  });

  app.get('/api/v1/stores/:storeId/ch5/virtual-signoff/video-watch/:watchSessionId/stream', async (req, reply) => {
    await auth(req, reply);
    const { storeId, watchSessionId } = parseStrict(StoreWatchParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const served = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      recordVideoWatchBytesServed({ tx, identity, now }, storeId, watchSessionId),
    );
    applyStandardHeaders(req, reply, { noStore: true, serverTime: now });
    reply.header('Content-Type', served.mime);
    reply.header('X-Tvastar-File-Id', served.fileId);
    if (deps.objectStore) {
      const head = await deps.objectStore.headCommitted(served.sha256);
      if (head) {
        const stream = await deps.objectStore.getCommittedStream(served.sha256);
        return reply.code(200).send(stream);
      }
    }
    return reply.code(200).send(Buffer.from('00000018667479706d703432', 'hex'));
  });

  app.post('/api/v1/stores/:storeId/ch5/virtual-signoff/video-watched', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(VideoWatchedBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/virtual-signoff/video-watched`,
        parsedBody: body,
      },
      (tx, identity, now) => completeProjHeadVideoWatch({ tx, identity, now }, storeId, body),
    );
  });

  const handleVsignoffTurn = async (req: FastifyRequest, reply: FastifyReply, routePrefix: string) => {
    await auth(req, reply);
    const { storeId, turnId } = parseStrict(StoreTurnParams, req.params);
    const body = parseStrict(VirtualSignoffTurnBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `${routePrefix}/${turnId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => decideVirtualSignoffTurn({ tx, identity, now }, storeId, turnId, body),
    );
  };

  app.post('/api/v1/stores/:storeId/ch5/virtual-signoff/turns/:turnId/transitions', async (req, reply) =>
    handleVsignoffTurn(req, reply, `/api/v1/stores/${(req.params as { storeId?: string }).storeId ?? ''}/ch5/virtual-signoff/turns`),
  );

  // Guard against FST_ERR_DUPLICATED_ROUTE when mounted alongside Ch 1 in server.ts
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/approval-turns/:turnId/transitions' })) {
    app.post('/api/v1/stores/:storeId/approval-turns/:turnId/transitions', async (req, reply) =>
      handleVsignoffTurn(req, reply, `/api/v1/stores/${(req.params as { storeId?: string }).storeId ?? ''}/approval-turns`),
    );
  }

  // -------------------------------------------------------------------------
  // Screen 7: 5.6 Go-Live & 5.C Unfit Recovery
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/ch5/go-live', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getGoLiveScreen({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/ch5/go-live/decide', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(GoLiveDecideBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/go-live/decide`, parsedBody: body },
      (tx, identity, now) => decideGoLive({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/go-live/recovery', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(CreateRecoveryBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/go-live/recovery`, parsedBody: body },
      (tx, identity, now) => assignUnfitRecoveryAction({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/recovery-actions/:actionId/transitions', async (req, reply) => {
    await auth(req, reply);
    const { storeId, actionId } = parseStrict(StoreActionParams, req.params);
    const body = parseStrict(RecoveryTransitionBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/recovery-actions/${actionId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => transitionRecoveryAction({ tx, identity, now }, storeId, actionId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/go-live/unfit-reply', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(UnfitReplyBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch5/go-live/unfit-reply`, parsedBody: body },
      (tx, identity, now) => submitPmUnfitReply({ tx, identity, now }, storeId, body),
    );
  });

  // -------------------------------------------------------------------------
  // Screen 8: 5.7 Compliance Section K & Authority Licences
  // -------------------------------------------------------------------------

  app.get('/api/v1/stores/:storeId/ch5/compliance', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getComplianceScreen({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.patch('/api/v1/stores/:storeId/ch5/compliance/section-k/items/:templateItemId', async (req, reply) => {
    await auth(req, reply);
    const { storeId, templateItemId } = parseStrict(StoreItemParams, req.params);
    const body = parseStrict(PatchSectionKBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'PATCH',
        routePath: `/api/v1/stores/${storeId}/ch5/compliance/section-k/items/${templateItemId}`,
        parsedBody: body,
      },
      (tx, identity, now) => patchSectionKItem({ tx, identity, now }, storeId, templateItemId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/compliance/section-k/items/:templateItemId/review', async (req, reply) => {
    await auth(req, reply);
    const { storeId, templateItemId } = parseStrict(StoreItemParams, req.params);
    const body = parseStrict(ReviewSectionKBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/compliance/section-k/items/${templateItemId}/review`,
        parsedBody: body,
      },
      (tx, identity, now) => reviewSectionKItem({ tx, identity, now }, storeId, templateItemId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch5/compliance/section-k/items/:templateItemId/contest', async (req, reply) => {
    await auth(req, reply);
    const { storeId, templateItemId } = parseStrict(StoreItemParams, req.params);
    const body = parseStrict(ContestSectionKBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/ch5/compliance/section-k/items/${templateItemId}/contest`,
        parsedBody: body,
      },
      (tx, identity, now) => contestSectionKItem({ tx, identity, now }, storeId, templateItemId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/licences/parse', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(ParseLicenceBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/licences/parse`, parsedBody: body },
      (tx, identity, now) => queueLicenceParse({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/licences', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(CreateLicenceBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/licences`, parsedBody: body },
      (tx, identity, now) => createLicenceRecord({ tx, identity, now }, storeId, body),
    );
  });

  app.patch('/api/v1/stores/:storeId/licences/:licenceId', async (req, reply) => {
    await auth(req, reply);
    const { storeId, licenceId } = parseStrict(StoreLicenceParams, req.params);
    const body = parseStrict(PatchLicenceBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'PATCH', routePath: `/api/v1/stores/${storeId}/licences/${licenceId}`, parsedBody: body },
      (tx, identity, now) => patchLicenceRecord({ tx, identity, now }, storeId, licenceId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/licences/:licenceId/transitions', async (req, reply) => {
    await auth(req, reply);
    const { storeId, licenceId } = parseStrict(StoreLicenceParams, req.params);
    const body = parseStrict(LicenceTransitionBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/licences/${licenceId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) =>
        transitionLicenceRecord({ tx, identity, now }, storeId, licenceId, {
          to_code: body.to_code,
          expected_version: body.expected_version,
          payload: body.payload as Record<string, unknown>,
        }),
    );
  });

  app.post('/api/v1/stores/:storeId/compliance-gap-flags', async (req, reply) => {
    await auth(req, reply);
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(CreateGapFlagBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/compliance-gap-flags`, parsedBody: body },
      (tx, identity, now) => createComplianceGapFlag({ tx, identity, now }, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/compliance-gap-flags/:flagId/transitions', async (req, reply) => {
    await auth(req, reply);
    const { storeId, flagId } = parseStrict(StoreFlagParams, req.params);
    const body = parseStrict(CloseGapFlagBody, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/compliance-gap-flags/${flagId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => closeComplianceGapFlag({ tx, identity, now }, storeId, flagId, body),
    );
  });
}
