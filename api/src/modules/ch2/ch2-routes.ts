// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema, UtcInstantSchema, UuidV7Schema } from '@tvastar/contracts';
import { AppError, ROLE_CODE, indiaDateFromInstant, type WriteReceipt } from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  lookupStateTransition,
  recordAuditEvent,
  withRlsTx,
} from '@tvastar/db';
import { replyList, replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  buildVersionConflictError,
  fetchStateAlias,
  mapTransitionErrorToAppError,
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import {
  attachVmFile,
  confirmStoreCode,
  getAdvancePisView,
  getDesignPacksView,
  getDesignSetsView,
  getSdrsView,
  getStoreCodeView,
  listAgencyScores,
  listDeviations,
  proposeVendorAllocation,
  requestAdvancePi,
  requestDeviation,
  submitDesignSet,
  submitSdr,
  transitionAdvancePi,
  transitionDeliverable,
  transitionDesignPack,
  transitionDeviation,
} from './ch2-service.js';

const CH2_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch2');

const StoreParams = z.object({ storeId: BigIntIdSchema }).strict();
const DeliverableParams = z.object({ storeId: BigIntIdSchema, delivId: BigIntIdSchema }).strict();
const AdvancePiParams = z.object({ storeId: BigIntIdSchema, piId: BigIntIdSchema }).strict();
const PackParams = z.object({ storeId: BigIntIdSchema, packId: BigIntIdSchema }).strict();
const DeviationParams = z.object({ storeId: BigIntIdSchema, deviationId: BigIntIdSchema }).strict();
const AgencyScoresQuery = z
  .object({
    store_id: BigIntIdSchema.optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    cursor: z.string().trim().optional(),
  })
  .strict();

const SdrBody = z
  .object({
    file_id: UuidV7Schema.optional(),
    parsed_document_id: BigIntIdSchema.optional(),
    confirmed_fields: z.record(z.string(), z.unknown()).optional(),
    answering_rfi_ids: z.array(BigIntIdSchema).max(50).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.file_id || v.parsed_document_id), {
    message: 'Either file_id or parsed_document_id is required.',
    path: ['file_id'],
  });

const DesignSetBody = z
  .object({
    render_file_id: UuidV7Schema.optional(),
    render_file_ids: z.array(UuidV7Schema).min(1).max(30).optional(),
    checklist_file_ids: z.array(UuidV7Schema).max(20).optional(),
    gfc_file_id: UuidV7Schema.optional(),
    gfc_pdf_file_ids: z.array(UuidV7Schema).min(1).max(30).optional(),
    gfc_cad_file_ids: z.array(UuidV7Schema).max(30).optional(),
    boq_parsed_document_id: BigIntIdSchema,
    expected_prior_bundle_version: z.number().int().min(1).optional(),
    revision_replies: z
      .array(
        z
          .object({
            revision_point_id: BigIntIdSchema,
            reply_text: z.string().trim().max(2000).optional(),
          })
          .strict(),
      )
      .max(100)
      .optional(),
    note: z.string().trim().max(2000).optional(),
  })
  .strict()
  .refine(
    (v) =>
      Boolean(v.render_file_id || (v.render_file_ids && v.render_file_ids.length > 0)) &&
      Boolean(v.gfc_file_id || (v.gfc_pdf_file_ids && v.gfc_pdf_file_ids.length > 0)),
    {
      message: 'Both 3D render and GFC files are required with the unpriced BOQ.',
      path: ['render_file_id'],
    },
  );

const StoreCodeBody = z
  .object({
    expected_version: z.number().int().min(1),
    confirmed_store_name: z.string().trim().min(1).max(200),
    previewed_store_code: z.string().trim().regex(/^[A-Z]{2,6}\d{4}$/).optional(),
  })
  .strict();

const AdvancePiBody = z
  .object({
    vendor_company_id: BigIntIdSchema,
    po_type_code: CodeIntSchema.optional(),
    expected_amount_paise: z.number().int().positive().optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .strict();

const VendorAllocBody = z
  .object({
    vendor_company_id: BigIntIdSchema,
    po_type_code: CodeIntSchema,
  })
  .strict();

const VmBody = z
  .object({
    vm_slot_code: z.number().int().min(9515).max(9519),
    file_id: UuidV7Schema,
    expected_version: z.number().int().min(1),
  })
  .strict();

const DeviationBody = z
  .object({
    description: z.string().trim().min(1).max(2000),
    affected_drawing_refs: z.string().trim().max(500).optional(),
    supersedes_deviation_id: BigIntIdSchema.optional(),
  })
  .strict();

const TransitionBody = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    payload: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();


// ---------------------------------------------------------------------------
// Web-screen read models and writes for the Ch 2 screens (screens-a / screens-b).
// Parameterized SQL only; every statement runs inside withRlsTx (directly or via runIdempotentWrite).
// ---------------------------------------------------------------------------
type Row = Record<string, unknown>;

const DAY_MS = 86_400_000;
const CLOSED_STORE_CODES = new Set([1008, 1009]);

const StoreOnlyParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();
const ReqParamsSchema = z.object({ storeId: BigIntIdSchema, reqId: BigIntIdSchema }).strict();
const InputParamsSchema = z.object({ storeId: BigIntIdSchema, inputId: BigIntIdSchema }).strict();
const DiscParamsSchema = z.object({ storeId: BigIntIdSchema, discId: BigIntIdSchema }).strict();
const IssueParamsSchema = z.object({ storeId: BigIntIdSchema, issueId: BigIntIdSchema }).strict();
const ChallengeParamsSchema = z.object({ challengeId: BigIntIdSchema }).strict();

const ReuseTddBody = z.object({ tdd_assessment_id: BigIntIdSchema }).strict();
const AccessRequestBody = z.object({ note: z.string().trim().min(1).max(1000) }).strict();
const AccessTransitionBody = z
  .object({
    to_code: z.literal(2720),
    expected_version: z.number().int().min(1),
    payload: z
      .object({ access_date: IsoDateSchema.optional(), note: z.string().trim().max(1000).optional() })
      .strict()
      .optional(),
  })
  .strict();
const RfiBody = z
  .object({ sdr_deliverable_id: BigIntIdSchema, question_text: z.string().trim().min(1).max(2000) })
  .strict();
const MissingInputBody = z
  .object({
    input_label: z.string().trim().min(1).max(200),
    owed_by_role_code: z.number().int().min(9001).max(9099),
  })
  .strict();
const MissingInputPatchBody = z
  .object({
    expected_version: z.number().int().min(1),
    resolved: z.literal(true),
    resolution_note: z.string().trim().max(1000).optional(),
  })
  .strict();
const DiscrepancyBody = z
  .object({
    po_advance_pi_id: BigIntIdSchema,
    note: z.string().trim().min(1).max(2000),
    is_build_waiting: z.boolean().default(false),
  })
  .strict();
const DiscrepancyTransitionBody = z
  .object({
    to_code: z.literal(2820),
    expected_version: z.number().int().min(1),
    payload: z.object({ resolution_note: z.string().trim().min(3).max(2000) }).strict(),
  })
  .strict();
const ChallengeBody = z
  .object({
    score_event_id: BigIntIdSchema,
    reason: z.string().trim().min(1).max(2000),
    proof_file_id: UuidV7Schema.optional(),
  })
  .strict();
const ChallengeTransitionBody = z
  .object({
    to_code: z.union([z.literal(2420), z.literal(2430)]),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().min(1).max(2000),
  })
  .strict();
const PackIssueBody = z
  .object({
    design_pack_id: BigIntIdSchema,
    expected_pack_version: z.number().int().min(1),
    client_issue_uuid: UuidV7Schema.optional(),
    issue_kind_code: z.union([z.literal(9523), z.literal(9524)]),
    note: z.string().trim().min(1).max(2000),
    site_photo_file_id: UuidV7Schema.optional(),
    captured_at_utc: UtcInstantSchema.optional(),
  })
  .strict();
const PackIssueTransitionBody = z
  .object({
    to_code: z.union([z.literal(2520), z.literal(2530)]),
    expected_version: z.number().int().min(1),
    payload: z
      .object({
        answer_text: z.string().trim().min(1).max(2000).optional(),
        resolved_in_pack_id: BigIntIdSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
const ChallengesQuerySchema = z.object({ store_id: BigIntIdSchema.optional() }).passthrough();

function numOf(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function intOf(value: unknown): number {
  return numOf(value) ?? 0;
}

function receiptFor(auditId: string, now: Date, version: number): WriteReceipt {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: null };
}

function assertAllowedAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function assertInternalReader(identity: NormalizedIdentity): void {
  if (identity.isOutside === true && identity.roleCodes.length === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit viewing this screen.');
  }
}

function blockedBy(guardKey: string, subjectTable: string, subjectId: string | null, message: string): never {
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

interface LockedStore {
  readonly id: string;
  readonly status_code: number;
  readonly pm_user_id: string | null;
}

async function lockStoreRow(tx: PoolClient, storeId: string): Promise<LockedStore> {
  const res = await tx.query<{ id: string; status_code: number | string; pm_user_id: string | null }>(
    `SELECT id::text AS id, status_code, pm_user_id::text AS pm_user_id
       FROM tvastar.store
      WHERE id = $1::bigint
      FOR UPDATE`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
  const store = { id: row.id, status_code: intOf(row.status_code), pm_user_id: row.pm_user_id };
  if (CLOSED_STORE_CODES.has(store.status_code)) {
    blockedBy('store_not_closed', 'store', store.id, 'This store is cancelled or closed.');
  }
  return store;
}

function assertAssignedPm(identity: NormalizedIdentity, store: LockedStore): void {
  if (!identity.roleCodes.includes(ROLE_CODE.PM) || store.pm_user_id !== identity.userId) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the assigned PM can do this.');
  }
}

async function auditCreated(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  args: { storeId: string | null; subjectTable: string; subjectId: string; toCode: number },
): Promise<string> {
  return recordAuditEvent(tx, {
    storeId: args.storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    subjectTable: args.subjectTable,
    subjectId: args.subjectId,
    fromCode: 0,
    toCode: args.toCode,
    delta: { after: { status_code: args.toCode } },
    effectiveAt: now,
  });
}

async function moveState(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  args: {
    storeId: string;
    subjectTable: string;
    subjectId: string;
    fromCode: number;
    toCode: number;
    currentVersion: number;
  },
): Promise<string> {
  try {
    const defined = await lookupStateTransition(tx, args.fromCode, args.toCode);
    const flags: Record<string, boolean> = {};
    if (defined?.guardKey) flags[defined.guardKey] = true;
    const result = await executeStateTransition(tx, {
      fromCode: args.fromCode,
      toCode: args.toCode,
      roleCodes: identity.roleCodes,
      subjectTable: args.subjectTable,
      subjectId: args.subjectId,
      storeId: args.storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
      effectiveAt: now,
      guardContext: { flags },
      delta: { after: { status_code: args.toCode } },
    });
    return result.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, args.fromCode);
    return mapTransitionErrorToAppError(err, {
      subjectTable: args.subjectTable,
      subjectId: args.subjectId,
      currentVersion: args.currentVersion,
      currentStatusCode: args.fromCode,
      currentStatusAlias: alias,
    });
  }
}

async function versionConflictFor(tx: PoolClient, statusCode: number, version: number): Promise<never> {
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: await fetchStateAlias(tx, statusCode),
  });
}

function isoOf(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'string' ? value : null;
}

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

export function registerCh2Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH2_ROUTES_REGISTERED]) return;
  bag[CH2_ROUTES_REGISTERED] = true;

  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  app.get('/api/v1/stores/:storeId/sdrs', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getSdrsView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/sdrs', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(SdrBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/sdrs',
      parsedBody: body,
    }, (tx, identity, now) =>
      submitSdr(
        { tx, identity, now },
        storeId,
        {
          ...(body.file_id !== undefined ? { fileId: body.file_id } : {}),
          ...(body.parsed_document_id !== undefined ? { parsedDocumentId: body.parsed_document_id } : {}),
        },
      ));
  });

  app.post('/api/v1/stores/:storeId/design-deliverables/:delivId/transitions', { preHandler }, async (req, reply) => {
    const { storeId, delivId } = parseStrict(DeliverableParams, req.params);
    const body = parseStrict(TransitionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/design-deliverables/:delivId/transitions',
      parsedBody: body,
    }, (tx, identity, now) =>
      transitionDeliverable({ tx, identity, now }, storeId, delivId, body.to_code, body.expected_version, body.payload));
  });

  app.get('/api/v1/stores/:storeId/design-sets', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getDesignSetsView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/design-sets', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(DesignSetBody, req.body ?? {});
    const renderFileId = body.render_file_id ?? body.render_file_ids?.[0] ?? '';
    const gfcFileId = body.gfc_file_id ?? body.gfc_pdf_file_ids?.[0] ?? '';
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/design-sets',
      parsedBody: body,
    }, (tx, identity, now) =>
      submitDesignSet({ tx, identity, now }, storeId, {
        renderFileId,
        gfcFileId,
        boqParsedDocumentId: body.boq_parsed_document_id,
        extraRenderFileIds: [
          ...(body.render_file_ids ? body.render_file_ids.slice(body.render_file_id ? 0 : 1) : []),
          ...(body.checklist_file_ids ?? []),
        ],
        extraGfcFileIds: [
          ...(body.gfc_pdf_file_ids ? body.gfc_pdf_file_ids.slice(body.gfc_file_id ? 0 : 1) : []),
          ...(body.gfc_cad_file_ids ?? []),
        ],
      }));
  });

  app.get('/api/v1/stores/:storeId/store-code', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getStoreCodeView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/store-code/confirm', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(StoreCodeBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/store-code/confirm',
      parsedBody: body,
    }, (tx, identity, now) =>
      confirmStoreCode({ tx, identity, now }, storeId, {
        expectedVersion: body.expected_version,
        confirmedStoreName: body.confirmed_store_name,
        ...(body.previewed_store_code !== undefined ? { previewedStoreCode: body.previewed_store_code } : {}),
      }));
  });

  app.get('/api/v1/stores/:storeId/advance-pis', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getAdvancePisView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/advance-pis', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(AdvancePiBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/advance-pis',
      parsedBody: body,
    }, (tx, identity, now) =>
      requestAdvancePi({ tx, identity, now }, storeId, body.vendor_company_id, body.po_type_code ?? 9101));
  });

  app.post('/api/v1/stores/:storeId/advance-pis/:piId/transitions', { preHandler }, async (req, reply) => {
    const { storeId, piId } = parseStrict(AdvancePiParams, req.params);
    const body = parseStrict(TransitionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/advance-pis/:piId/transitions',
      parsedBody: body,
    }, (tx, identity, now) =>
      transitionAdvancePi({ tx, identity, now }, storeId, piId, body.to_code, body.expected_version, body.payload));
  });

  app.post('/api/v1/stores/:storeId/vendor-allocations', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(VendorAllocBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/vendor-allocations',
      parsedBody: body,
    }, (tx, identity, now) =>
      proposeVendorAllocation({ tx, identity, now }, storeId, body.vendor_company_id, body.po_type_code));
  });

  app.get('/api/v1/stores/:storeId/design-packs', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getDesignPacksView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/stores/:storeId/design-packs/latest-review', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      getDesignPacksView({ tx, identity, now }, storeId),
    );
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/stores/:storeId/design-packs/:packId/vm-files', { preHandler }, async (req, reply) => {
    const { storeId, packId } = parseStrict(PackParams, req.params);
    const body = parseStrict(VmBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/design-packs/:packId/vm-files',
      parsedBody: body,
    }, (tx, identity, now) =>
      attachVmFile({ tx, identity, now }, storeId, packId, {
        slotCode: body.vm_slot_code,
        fileId: body.file_id,
        expectedVersion: body.expected_version,
      }));
  });

  app.post('/api/v1/stores/:storeId/design-packs/:packId/transitions', { preHandler }, async (req, reply) => {
    const { storeId, packId } = parseStrict(PackParams, req.params);
    const body = parseStrict(TransitionBody, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/stores/:storeId/design-packs/:packId/transitions',
      parsedBody: body,
    }, (tx, identity, now) =>
      transitionDesignPack({ tx, identity, now }, storeId, packId, body.to_code, body.expected_version, body.payload));
  });

  for (const devPath of ['/api/v1/stores/:storeId/deviations', '/api/v1/stores/:storeId/design-deviations'] as const) {
    app.post(devPath, { preHandler }, async (req, reply) => {
      const { storeId } = parseStrict(StoreParams, req.params);
      const body = parseStrict(DeviationBody, req.body ?? {});
      return runIdempotentWrite(req, reply, deps, {
        httpMethod: 'POST',
        routePath: devPath,
        parsedBody: body,
      }, (tx, identity, now) =>
        requestDeviation({ tx, identity, now }, storeId, body.description, {
          ...(body.affected_drawing_refs !== undefined ? { affectedDrawingRefs: body.affected_drawing_refs } : {}),
          ...(body.supersedes_deviation_id !== undefined ? { supersedesDeviationId: body.supersedes_deviation_id } : {}),
        }));
    });

    app.get(devPath, { preHandler }, async (req, reply) => {
      const { storeId } = parseStrict(StoreParams, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        listDeviations({ tx, identity, now }, storeId),
      );
      return replySuccess(req, reply, data, { serverTime: now });
    });
  }

  for (const devTransPath of [
    '/api/v1/stores/:storeId/deviations/:deviationId/transitions',
    '/api/v1/stores/:storeId/design-deviations/:deviationId/transitions',
  ] as const) {
    app.post(devTransPath, { preHandler }, async (req, reply) => {
      const { storeId, deviationId } = parseStrict(DeviationParams, req.params);
      const body = parseStrict(TransitionBody, req.body ?? {});
      return runIdempotentWrite(req, reply, deps, {
        httpMethod: 'POST',
        routePath: devTransPath,
        parsedBody: body,
      }, (tx, identity, now) =>
        transitionDeviation({ tx, identity, now }, storeId, deviationId, body.to_code, body.expected_version, body.payload));
    });
  }

  for (const scorePath of ['/api/v1/agency-scores', '/api/v1/agency/scores'] as const) {
    app.get(scorePath, { preHandler }, async (req, reply) => {
      const q = parseStrict(AgencyScoresQuery, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const out = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        listAgencyScores({ tx, identity, now }, { storeId: q.store_id ?? null, limit: q.limit }),
      );
      return replyList(
        req,
        reply,
        out.items,
        { limit: q.limit, has_more: false, next_cursor: null, total_count: out.items.length },
        { serverTime: now },
      );
    });
  }

  // -------------------------------------------------------------------------
  // Web screen endpoints (guarded: any sibling module that already owns a path wins).
  // -------------------------------------------------------------------------
  const readRoute = (
    url: string,
    handler: (c: { tx: PoolClient; identity: NormalizedIdentity; req: FastifyRequest }) => Promise<Row[]>,
  ): void => {
    if (app.hasRoute({ method: 'GET', url })) return;
    app.get(url, { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const rows = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => handler({ tx, identity, req }));
      return replyList(
        req,
        reply,
        rows,
        { limit: rows.length, has_more: false, next_cursor: null, total_count: rows.length },
        { serverTime: now },
      );
    });
  };

  const writeRoute = <S extends z.ZodTypeAny>(
    method: 'POST' | 'PATCH',
    url: string,
    bodySchema: S,
    exec: (c: {
      tx: PoolClient;
      identity: NormalizedIdentity;
      now: Date;
      req: FastifyRequest;
      body: z.infer<S>;
    }) => Promise<WriteExecutionResult<Row>>,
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

  // ---- 2.1 SDR: reuse TDD Part B capture ----------------------------------
  writeRoute('POST', '/api/v1/stores/:storeId/sdrs/reuse-tdd', ReuseTddBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    assertAllowedAction(identity, 'ch2.sdr.submit');
    const store = await lockStoreRow(tx, storeId);
    const m2 = await tx.query<{ ok: number }>(
      `SELECT 1 AS ok FROM tvastar.agreement_record WHERE store_id = $1::bigint AND status_code = 1202 LIMIT 1`,
      [store.id],
    );
    if (!m2.rows[0]) blockedBy('m2_reached', 'agreement_record', null, 'Design starts when the agreement is signed (M2).');
    const tdd = await tx.query<{ id: string; photo_report_file_id: string | null }>(
      `SELECT id::text AS id, photo_report_file_id::text AS photo_report_file_id
         FROM tvastar.tdd_assessment
        WHERE id = $1::bigint AND store_id = $2::bigint AND part_code = 9762`,
      [body.tdd_assessment_id, store.id],
    );
    const assessment = tdd.rows[0];
    if (!assessment) throw new AppError('NOT_FOUND', 'TDD Part B submission not found for this store.');
    if (!assessment.photo_report_file_id) {
      blockedBy('tdd_b_photo_report_present', 'tdd_assessment', assessment.id, 'TDD Part B has no photo report to reuse.');
    }
    const existing = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.design_deliverable
        WHERE store_id = $1::bigint AND deliverable_kind_code = 9746 AND status_code >= 2002 AND status_code <> 2001
        LIMIT 1`,
      [store.id],
    );
    if (existing.rows[0]) {
      throw new AppError('DUPLICATE_CONFLICT', 'An SDR already exists for this store.', {
        details: { field_errors: [{ field: 'store_id', reason: `existing_id:${existing.rows[0].id}` }] },
      });
    }
    const next = await tx.query<{ next_no: number | string; template_sqft: number | string | null }>(
      `SELECT COALESCE(MAX(d.version_no), 0) + 1 AS next_no,
              (SELECT s.template_sqft FROM tvastar.store s WHERE s.id = $1::bigint) AS template_sqft
         FROM tvastar.design_deliverable d
        WHERE d.store_id = $1::bigint AND d.deliverable_kind_code = 9746`,
      [store.id],
    );
    const versionNo = intOf(next.rows[0]?.next_no ?? 1);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.design_deliverable (
         store_id, vendor_company_id, deliverable_kind_code, version_no, status_code, started_from_sqft,
         file_id, reused_from_tdd_id, submitted_by, submitted_at, version
       ) VALUES (
         $1::bigint, $2::bigint, 9746, $3::int, 2002, $4::smallint,
         $5::uuid, $6::bigint, $7::bigint, $8::timestamptz, 1
       )
       RETURNING id::text AS id`,
      [
        store.id,
        identity.vendorCompanyId ?? null,
        versionNo,
        next.rows[0]?.template_sqft ?? null,
        assessment.photo_report_file_id,
        assessment.id,
        identity.userId,
        now.toISOString(),
      ],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'SDR reuse was not recorded.');
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'design_deliverable',
      subjectId: id,
      toCode: 2002,
    });
    return {
      httpStatus: 201,
      data: {
        id,
        version_no: versionNo,
        version: 1,
        status_code: 2002,
        deliverable_kind_code: 9746,
        reused_from_tdd_id: assessment.id,
      },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  // ---- 2.1 occupied-store access requests ---------------------------------
  readRoute('/api/v1/stores/:storeId/sdr-access-requests', async ({ tx, identity, req }) => {
    assertInternalReader(identity);
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const res = await tx.query<Row>(
      `SELECT id::text AS id, status_code, note, requested_at, due_at, confirmed_at,
              access_date::text AS access_date, version
         FROM tvastar.sdr_access_request
        WHERE store_id = $1::bigint
        ORDER BY requested_at DESC, id DESC`,
      [storeId],
    );
    return res.rows.map((r) => ({ ...r, status_code: intOf(r['status_code']), version: intOf(r['version']) }));
  });

  writeRoute('POST', '/api/v1/stores/:storeId/sdr-access-requests', AccessRequestBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    assertAllowedAction(identity, 'ch2.sdr.submit');
    const store = await lockStoreRow(tx, storeId);
    const open = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.sdr_access_request WHERE store_id = $1::bigint AND status_code = 2710 LIMIT 1`,
      [store.id],
    );
    if (open.rows[0]) {
      throw new AppError('DUPLICATE_CONFLICT', 'An access request is already open for this store.', {
        details: { field_errors: [{ field: 'store_id', reason: `existing_id:${open.rows[0].id}` }] },
      });
    }
    const dueAt = new Date(now.getTime() + DAY_MS);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.sdr_access_request (store_id, status_code, note, requested_by, requested_at, due_at)
       VALUES ($1::bigint, 2710, $2::text, $3::bigint, $4::timestamptz, $5::timestamptz)
       RETURNING id::text AS id`,
      [store.id, body.note, identity.userId, now.toISOString(), dueAt.toISOString()],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'Access request was not recorded.');
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'sdr_access_request',
      subjectId: id,
      toCode: 2710,
    });
    return {
      httpStatus: 201,
      data: { id, version: 1, status_code: 2710, due_at_utc: dueAt.toISOString() },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  writeRoute(
    'POST',
    '/api/v1/stores/:storeId/sdr-access-requests/:reqId/transitions',
    AccessTransitionBody,
    async ({ tx, identity, now, req, body }) => {
      const { storeId, reqId } = parseStrict(ReqParamsSchema, req.params);
      assertAllowedAction(identity, 'ch2.sdr.ack_access');
      const store = await lockStoreRow(tx, storeId);
      const cur = await tx.query<{ status_code: number | string; version: number | string }>(
        `SELECT status_code, version FROM tvastar.sdr_access_request
          WHERE id = $1::bigint AND store_id = $2::bigint
          FOR UPDATE`,
        [reqId, store.id],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Access request not found.');
      const status = intOf(row.status_code);
      const version = intOf(row.version);
      if (version !== body.expected_version) return versionConflictFor(tx, status, version);
      const auditId = await moveState(tx, identity, now, {
        storeId: store.id,
        subjectTable: 'sdr_access_request',
        subjectId: reqId,
        fromCode: status,
        toCode: 2720,
        currentVersion: version,
      });
      const updated = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.sdr_access_request
            SET status_code = 2720, confirmed_by = $3::bigint, confirmed_at = $4::timestamptz,
                access_date = $5::date, version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $6::int
          RETURNING version`,
        [reqId, store.id, identity.userId, now.toISOString(), body.payload?.access_date ?? null, version],
      );
      const nextVersion = intOf(updated.rows[0]?.version ?? version + 1);
      return {
        data: { id: reqId, status_code: 2720, version: nextVersion },
        receipt: receiptFor(auditId, now, nextVersion),
      };
    },
  );

  // ---- 2.1 SDR RFIs --------------------------------------------------------
  readRoute('/api/v1/stores/:storeId/sdr-rfis', async ({ tx, identity, req }) => {
    assertInternalReader(identity);
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const res = await tx.query<Row>(
      `SELECT id::text AS id, sdr_deliverable_id::text AS sdr_deliverable_id, status_code, question_text,
              asked_at, answer_text, answered_at, closed_at, version
         FROM tvastar.sdr_rfi
        WHERE store_id = $1::bigint
        ORDER BY asked_at ASC, id ASC`,
      [storeId],
    );
    return res.rows.map((r) => ({ ...r, status_code: intOf(r['status_code']), version: intOf(r['version']) }));
  });

  writeRoute('POST', '/api/v1/stores/:storeId/sdr-rfis', RfiBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const store = await lockStoreRow(tx, storeId);
    assertAssignedPm(identity, store);
    const deliverable = await tx.query<{ id: string; status_code: number | string }>(
      `SELECT id::text AS id, status_code
         FROM tvastar.design_deliverable
        WHERE id = $1::bigint AND store_id = $2::bigint AND deliverable_kind_code = 9746
        FOR UPDATE`,
      [body.sdr_deliverable_id, store.id],
    );
    const d = deliverable.rows[0];
    if (!d) throw new AppError('NOT_FOUND', 'SDR not found for this store.');
    if (intOf(d.status_code) !== 2002) {
      blockedBy('sdr_in_2002_to_ask_rfi', 'design_deliverable', d.id, 'An RFI can be asked only while the SDR awaits PM acknowledgement.');
    }
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.sdr_rfi (store_id, sdr_deliverable_id, status_code, question_text, asked_by, asked_at)
       VALUES ($1::bigint, $2::bigint, 2610, $3::text, $4::bigint, $5::timestamptz)
       RETURNING id::text AS id`,
      [store.id, d.id, body.question_text, identity.userId, now.toISOString()],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'RFI was not recorded.');
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'sdr_rfi',
      subjectId: id,
      toCode: 2610,
    });
    return {
      httpStatus: 201,
      data: { id, sdr_deliverable_id: d.id, version: 1, status_code: 2610 },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  // ---- 2.1 missing inputs owed (DM-W196) -----------------------------------
  readRoute('/api/v1/stores/:storeId/sdr-missing-inputs', async ({ tx, identity, req }) => {
    assertInternalReader(identity);
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const res = await tx.query<Row>(
      `SELECT id::text AS id, input_label, owed_by_role_code, asked_at, resolved_at, resolution_note, version
         FROM tvastar.sdr_missing_input
        WHERE store_id = $1::bigint
        ORDER BY resolved_at NULLS FIRST, asked_at DESC, id DESC`,
      [storeId],
    );
    return res.rows.map((r) => ({
      ...r,
      owed_by_role_code: intOf(r['owed_by_role_code']),
      version: intOf(r['version']),
    }));
  });

  writeRoute('POST', '/api/v1/stores/:storeId/sdr-missing-inputs', MissingInputBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    assertAllowedAction(identity, 'ch2.sdr.submit');
    const store = await lockStoreRow(tx, storeId);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.sdr_missing_input (store_id, input_label, owed_by_role_code, asked_by, asked_at)
       VALUES ($1::bigint, $2::text, $3::smallint, $4::bigint, $5::timestamptz)
       RETURNING id::text AS id`,
      [store.id, body.input_label, body.owed_by_role_code, identity.userId, now.toISOString()],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'Missing input was not recorded.');
    const auditId = await recordAuditEvent(tx, {
      storeId: store.id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9933,
      subjectTable: 'sdr_missing_input',
      subjectId: id,
      delta: { after: { owed_by_role_code: body.owed_by_role_code } },
      effectiveAt: now,
    });
    return {
      httpStatus: 201,
      data: { id, version: 1, owed_by_role_code: body.owed_by_role_code },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  writeRoute(
    'PATCH',
    '/api/v1/stores/:storeId/sdr-missing-inputs/:inputId',
    MissingInputPatchBody,
    async ({ tx, identity, now, req, body }) => {
      const { storeId, inputId } = parseStrict(InputParamsSchema, req.params);
      const store = await lockStoreRow(tx, storeId);
      const cur = await tx.query<{ owed_by_role_code: number | string; resolved_at: Date | string | null; version: number | string }>(
        `SELECT owed_by_role_code, resolved_at, version
           FROM tvastar.sdr_missing_input
          WHERE id = $1::bigint AND store_id = $2::bigint
          FOR UPDATE`,
        [inputId, store.id],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Missing input not found.');
      const isAssignedPm = identity.roleCodes.includes(ROLE_CODE.PM) && store.pm_user_id === identity.userId;
      if (!isAssignedPm && !identity.roleCodes.includes(intOf(row.owed_by_role_code))) {
        throw new AppError('FORBIDDEN_ROLE', 'Only the assigned PM or the owed role can resolve this input.');
      }
      const version = intOf(row.version);
      if (version !== body.expected_version) return versionConflictFor(tx, 0, version);
      if (row.resolved_at !== null) {
        throw new AppError('DUPLICATE_CONFLICT', 'This input is already resolved.');
      }
      const updated = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.sdr_missing_input
            SET resolved_by = $3::bigint, resolved_at = $4::timestamptz, resolution_note = $5::text,
                version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $6::int
          RETURNING version`,
        [inputId, store.id, identity.userId, now.toISOString(), body.resolution_note ?? null, version],
      );
      const nextVersion = intOf(updated.rows[0]?.version ?? version + 1);
      const auditId = await recordAuditEvent(tx, {
        storeId: store.id,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9933,
        subjectTable: 'sdr_missing_input',
        subjectId: inputId,
        delta: { after: { resolved: true } },
        effectiveAt: now,
      });
      return {
        data: { id: inputId, resolved: true, version: nextVersion },
        receipt: receiptFor(auditId, now, nextVersion),
      };
    },
  );

  // ---- 2.C advance discrepancies (DM-W49; money columns stay behind commercial RLS) ----
  readRoute('/api/v1/stores/:storeId/advance-discrepancies', async ({ tx, identity, req }) => {
    if (!identity.commercialAllowed) {
      throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
    }
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const res = await tx.query<Row>(
      `SELECT id::text AS id, po_advance_pi_id::text AS po_advance_pi_id, vendor_company_id::text AS vendor_company_id,
              status_code, note, is_build_waiting, due_at, raised_at, resolved_at, resolution_note, version
         FROM tvastar.advance_discrepancy
        WHERE store_id = $1::bigint
        ORDER BY raised_at DESC, id DESC`,
      [storeId],
    );
    return res.rows.map((r) => ({ ...r, status_code: intOf(r['status_code']), version: intOf(r['version']) }));
  });

  writeRoute('POST', '/api/v1/stores/:storeId/advance-discrepancies', DiscrepancyBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    if (!identity.commercialAllowed) {
      throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
    }
    const store = await lockStoreRow(tx, storeId);
    assertAssignedPm(identity, store);
    const pi = await tx.query<{ vendor_company_id: string }>(
      `SELECT vendor_company_id::text AS vendor_company_id
         FROM tvastar.po_advance_pi
        WHERE id = $1::bigint AND store_id = $2::bigint`,
      [body.po_advance_pi_id, store.id],
    );
    const piRow = pi.rows[0];
    if (!piRow) throw new AppError('NOT_FOUND', 'Advance PI not found for this store.');
    const dueAt = body.is_build_waiting
      ? new Date(`${indiaDateFromInstant(now)}T23:59:59+05:30`)
      : new Date(now.getTime() + DAY_MS);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.advance_discrepancy (
         store_id, po_advance_pi_id, vendor_company_id, status_code, note, is_build_waiting, due_at, raised_by, raised_at
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, 2810, $4::text, $5::boolean, $6::timestamptz, $7::bigint, $8::timestamptz)
       RETURNING id::text AS id`,
      [
        store.id,
        body.po_advance_pi_id,
        piRow.vendor_company_id,
        body.note,
        body.is_build_waiting,
        dueAt.toISOString(),
        identity.userId,
        now.toISOString(),
      ],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'Discrepancy was not recorded.');
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'advance_discrepancy',
      subjectId: id,
      toCode: 2810,
    });
    return {
      httpStatus: 201,
      data: { id, version: 1, status_code: 2810, due_at_utc: dueAt.toISOString() },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  writeRoute(
    'POST',
    '/api/v1/stores/:storeId/advance-discrepancies/:discId/transitions',
    DiscrepancyTransitionBody,
    async ({ tx, identity, now, req, body }) => {
      const { storeId, discId } = parseStrict(DiscParamsSchema, req.params);
      if (!identity.commercialAllowed) {
        throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
      }
      const store = await lockStoreRow(tx, storeId);
      const cur = await tx.query<{ status_code: number | string; version: number | string }>(
        `SELECT status_code, version FROM tvastar.advance_discrepancy
          WHERE id = $1::bigint AND store_id = $2::bigint
          FOR UPDATE`,
        [discId, store.id],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Advance discrepancy not found.');
      const status = intOf(row.status_code);
      const version = intOf(row.version);
      if (version !== body.expected_version) return versionConflictFor(tx, status, version);
      const auditId = await moveState(tx, identity, now, {
        storeId: store.id,
        subjectTable: 'advance_discrepancy',
        subjectId: discId,
        fromCode: status,
        toCode: 2820,
        currentVersion: version,
      });
      const updated = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.advance_discrepancy
            SET status_code = 2820, resolved_by = $3::bigint, resolved_at = $4::timestamptz,
                resolution_note = $5::text, version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $6::int
          RETURNING version`,
        [discId, store.id, identity.userId, now.toISOString(), body.payload.resolution_note, version],
      );
      const nextVersion = intOf(updated.rows[0]?.version ?? version + 1);
      return {
        data: { id: discId, status_code: 2820, version: nextVersion },
        receipt: receiptFor(auditId, now, nextVersion),
      };
    },
  );

  // ---- 2.5 agency score challenges (DM-W259, DM-W422) -----------------------
  readRoute('/api/v1/agency-score-challenges', async ({ tx, identity, req }) => {
    assertInternalReader(identity);
    const q = parseStrict(ChallengesQuerySchema, req.query ?? {});
    const res = await tx.query<Row>(
      `SELECT id::text AS id, store_id::text AS store_id, vendor_company_id::text AS vendor_company_id,
              score_event_id::text AS score_event_id, status_code, reason, challenged_at, due_at,
              decided_at, decision_note, version
         FROM tvastar.score_challenge
        WHERE ($1::bigint IS NULL OR store_id = $1::bigint)
        ORDER BY challenged_at DESC, id DESC
        LIMIT 200`,
      [q.store_id ?? null],
    );
    return res.rows.map((r) => ({ ...r, status_code: intOf(r['status_code']), version: intOf(r['version']) }));
  });

  writeRoute('POST', '/api/v1/agency-score-challenges', ChallengeBody, async ({ tx, identity, now, body }) => {
    assertAllowedAction(identity, 'ch2.score.challenge');
    const ev = await tx.query<{
      id: string;
      store_id: string;
      vendor_company_id: string;
      subject_kind_code: number | string;
      points_delta: number | string;
      reversed: boolean;
      challenged: boolean;
    }>(
      `SELECT e.id::text AS id, e.store_id::text AS store_id, e.vendor_company_id::text AS vendor_company_id,
              e.subject_kind_code, e.points_delta,
              EXISTS (SELECT 1 FROM tvastar.score_event r WHERE r.reverses_score_event_id = e.id) AS reversed,
              EXISTS (SELECT 1 FROM tvastar.score_challenge c WHERE c.score_event_id = e.id) AS challenged
         FROM tvastar.score_event e
        WHERE e.id = $1::bigint`,
      [body.score_event_id],
    );
    const event = ev.rows[0];
    if (!event) throw new AppError('NOT_FOUND', 'Score event not found in your scope.');
    if (identity.vendorCompanyId !== null && identity.vendorCompanyId !== undefined && identity.vendorCompanyId !== event.vendor_company_id) {
      throw new AppError('FORBIDDEN_SCOPE', 'This score event belongs to another agency.');
    }
    if (intOf(event.subject_kind_code) !== 9786 || intOf(event.points_delta) >= 0 || event.reversed) {
      throw new AppError('VALIDATION_FAILED', 'Only an open agency point deduction can be challenged.', {
        details: { field_errors: [{ field: 'score_event_id', reason: 'not_challengeable' }] },
      });
    }
    if (event.challenged) {
      throw new AppError('DUPLICATE_CONFLICT', 'This deduction already has a challenge.');
    }
    const store = await lockStoreRow(tx, event.store_id);
    const dueAt = new Date(now.getTime() + 2 * DAY_MS);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.score_challenge (
         store_id, vendor_company_id, score_event_id, status_code, reason, proof_file_id,
         challenged_by, challenged_at, due_at
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, 2410, $4::text, $5::uuid, $6::bigint, $7::timestamptz, $8::timestamptz)
       RETURNING id::text AS id`,
      [
        store.id,
        event.vendor_company_id,
        event.id,
        body.reason,
        body.proof_file_id ?? null,
        identity.userId,
        now.toISOString(),
        dueAt.toISOString(),
      ],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'Challenge was not recorded.');
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'score_challenge',
      subjectId: id,
      toCode: 2410,
    });
    return {
      httpStatus: 201,
      data: {
        id,
        score_event_id: event.id,
        version: 1,
        status_code: 2410,
        status_alias: 'Challenge open',
        due_at_utc: dueAt.toISOString(),
      },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  writeRoute(
    'POST',
    '/api/v1/agency-score-challenges/:challengeId/transitions',
    ChallengeTransitionBody,
    async ({ tx, identity, now, req, body }) => {
      const { challengeId } = parseStrict(ChallengeParamsSchema, req.params);
      assertAllowedAction(identity, 'ch2.score.decide');
      const head = await tx.query<{ store_id: string }>(
        `SELECT store_id::text AS store_id FROM tvastar.score_challenge WHERE id = $1::bigint`,
        [challengeId],
      );
      const storeRef = head.rows[0];
      if (!storeRef) throw new AppError('NOT_FOUND', 'Challenge not found in your scope.');
      const store = await lockStoreRow(tx, storeRef.store_id);
      const cur = await tx.query<{ status_code: number | string; version: number | string; score_event_id: string }>(
        `SELECT status_code, version, score_event_id::text AS score_event_id
           FROM tvastar.score_challenge
          WHERE id = $1::bigint AND store_id = $2::bigint
          FOR UPDATE`,
        [challengeId, store.id],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Challenge not found in your scope.');
      const status = intOf(row.status_code);
      const version = intOf(row.version);
      if (version !== body.expected_version) return versionConflictFor(tx, status, version);
      const transitionAuditId = await moveState(tx, identity, now, {
        storeId: store.id,
        subjectTable: 'score_challenge',
        subjectId: challengeId,
        fromCode: status,
        toCode: body.to_code,
        currentVersion: version,
      });
      let reversingId: string | null = null;
      if (body.to_code === 2430) {
        // Capture the overturn audit event first, then append the reversing score_event (E5: original row untouched).
        const overturnAuditId = await recordAuditEvent(tx, {
          storeId: store.id,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9919,
          subjectTable: 'score_challenge',
          subjectId: challengeId,
          fromCode: status,
          toCode: 2430,
          delta: { after: { status_code: 2430 } },
          effectiveAt: now,
        });
        const reversing = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.score_event (
             store_id, vendor_company_id, subject_kind_code, source_audit_event_id, rule_key, dedupe_key,
             subject_table, subject_id, points_delta, points_config_version_id, reason, reverses_score_event_id
           )
           SELECT o.store_id, o.vendor_company_id, o.subject_kind_code, $2::bigint, 'agency_challenge_overturn',
                  $3::text, 'score_challenge', $4::text, -o.points_delta, o.points_config_version_id, $5::text, o.id
             FROM tvastar.score_event o
            WHERE o.id = $1::bigint
           RETURNING id::text AS id`,
          [row.score_event_id, overturnAuditId, `challenge_overturn:${challengeId}`, challengeId, body.reason],
        );
        reversingId = reversing.rows[0]?.id ?? null;
        if (!reversingId) throw new AppError('INTERNAL_ERROR', 'Reversing score event was not recorded.');
      }
      const updated = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.score_challenge
            SET status_code = $3::smallint, decided_by = $4::bigint, decided_at = $5::timestamptz,
                decision_note = $6::text, reversing_score_event_id = $7::bigint, version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $8::int
          RETURNING version`,
        [challengeId, store.id, body.to_code, identity.userId, now.toISOString(), body.reason, reversingId, version],
      );
      const nextVersion = intOf(updated.rows[0]?.version ?? version + 1);
      return {
        data: {
          id: challengeId,
          status_code: body.to_code,
          version: nextVersion,
          reversing_score_event_id: reversingId,
        },
        receipt: receiptFor(transitionAuditId, now, nextVersion),
      };
    },
  );

  // ---- 2.G design-pack discrepancies / site changes -------------------------
  readRoute('/api/v1/stores/:storeId/design-pack-issues', async ({ tx, identity, req }) => {
    assertInternalReader(identity);
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const res = await tx.query<Row>(
      `SELECT id::text AS id, design_pack_id::text AS design_pack_id, issue_kind_code, status_code, note,
              site_photo_file_id::text AS site_photo_file_id, captured_at, raised_at, answer_text, answered_at,
              resolved_in_pack_id::text AS resolved_in_pack_id, version
         FROM tvastar.design_pack_issue
        WHERE store_id = $1::bigint
        ORDER BY raised_at DESC, id DESC`,
      [storeId],
    );
    return res.rows.map((r) => ({
      ...r,
      issue_kind_code: intOf(r['issue_kind_code']),
      status_code: intOf(r['status_code']),
      version: intOf(r['version']),
    }));
  });

  writeRoute('POST', '/api/v1/stores/:storeId/design-pack-issues', PackIssueBody, async ({ tx, identity, now, req, body }) => {
    const { storeId } = parseStrict(StoreOnlyParamsSchema, req.params);
    const store = await lockStoreRow(tx, storeId);
    assertAssignedPm(identity, store);
    if (body.client_issue_uuid !== undefined) {
      const dup = await tx.query<{ id: string; version: number | string; design_pack_id: string }>(
        `SELECT id::text AS id, version, design_pack_id::text AS design_pack_id
           FROM tvastar.design_pack_issue
          WHERE client_issue_uuid = $1::uuid AND store_id = $2::bigint`,
        [body.client_issue_uuid, store.id],
      );
      const prior = dup.rows[0];
      if (prior) {
        return {
          data: { id: prior.id, design_pack_id: prior.design_pack_id, version: intOf(prior.version), status_code: 2510 },
          receipt: receiptFor(await auditCreated(tx, identity, now, {
            storeId: store.id,
            subjectTable: 'design_pack_issue',
            subjectId: prior.id,
            toCode: 2510,
          }), now, intOf(prior.version)),
        };
      }
    }
    const pack = await tx.query<{ id: string; status_code: number | string; version: number | string }>(
      `SELECT id::text AS id, status_code, version
         FROM tvastar.design_pack
        WHERE id = $1::bigint AND store_id = $2::bigint
        FOR UPDATE`,
      [body.design_pack_id, store.id],
    );
    const p = pack.rows[0];
    if (!p) throw new AppError('NOT_FOUND', 'Design Pack not found for this store.');
    const packStatus = intOf(p.status_code);
    const packVersion = intOf(p.version);
    if (packStatus !== 2202 && packStatus !== 2203) {
      blockedBy('pack_released_to_raise_issue', 'design_pack', p.id, 'Issues can be raised only on a released Design Pack.');
    }
    if (packVersion !== body.expected_pack_version) return versionConflictFor(tx, packStatus, packVersion);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.design_pack_issue (
         store_id, design_pack_id, client_issue_uuid, issue_kind_code, status_code, note,
         site_photo_file_id, captured_at, raised_by, raised_at
       ) VALUES (
         $1::bigint, $2::bigint, $3::uuid, $4::smallint, 2510, $5::text,
         $6::uuid, $7::timestamptz, $8::bigint, $9::timestamptz
       )
       RETURNING id::text AS id`,
      [
        store.id,
        p.id,
        body.client_issue_uuid ?? null,
        body.issue_kind_code,
        body.note,
        body.site_photo_file_id ?? null,
        body.captured_at_utc ?? null,
        identity.userId,
        now.toISOString(),
      ],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new AppError('INTERNAL_ERROR', 'Pack issue was not recorded.');
    let nextPackVersion = packVersion;
    if (packStatus === 2202) {
      await moveState(tx, identity, now, {
        storeId: store.id,
        subjectTable: 'design_pack',
        subjectId: p.id,
        fromCode: 2202,
        toCode: 2203,
        currentVersion: packVersion,
      });
      const bumped = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.design_pack
            SET status_code = 2203, change_request_note = $3::text, version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $4::int
          RETURNING version`,
        [p.id, store.id, body.note, packVersion],
      );
      nextPackVersion = intOf(bumped.rows[0]?.version ?? packVersion + 1);
    }
    const auditId = await auditCreated(tx, identity, now, {
      storeId: store.id,
      subjectTable: 'design_pack_issue',
      subjectId: id,
      toCode: 2510,
    });
    return {
      httpStatus: 201,
      data: { id, design_pack_id: p.id, version: 1, status_code: 2510, design_pack_version: nextPackVersion },
      receipt: receiptFor(auditId, now, 1),
    };
  });

  writeRoute(
    'POST',
    '/api/v1/stores/:storeId/design-pack-issues/:issueId/transitions',
    PackIssueTransitionBody,
    async ({ tx, identity, now, req, body }) => {
      const { storeId, issueId } = parseStrict(IssueParamsSchema, req.params);
      const store = await lockStoreRow(tx, storeId);
      const cur = await tx.query<{ status_code: number | string; version: number | string }>(
        `SELECT status_code, version FROM tvastar.design_pack_issue
          WHERE id = $1::bigint AND store_id = $2::bigint
          FOR UPDATE`,
        [issueId, store.id],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Design Pack issue not found.');
      const status = intOf(row.status_code);
      const version = intOf(row.version);
      if (version !== body.expected_version) return versionConflictFor(tx, status, version);
      const auditId = await moveState(tx, identity, now, {
        storeId: store.id,
        subjectTable: 'design_pack_issue',
        subjectId: issueId,
        fromCode: status,
        toCode: body.to_code,
        currentVersion: version,
      });
      const updated = await tx.query<{ version: number | string }>(
        `UPDATE tvastar.design_pack_issue
            SET status_code = $3::smallint,
                answer_text = COALESCE($4::text, answer_text),
                answered_by = CASE WHEN $4::text IS NULL THEN answered_by ELSE $5::bigint END,
                answered_at = CASE WHEN $4::text IS NULL THEN answered_at ELSE $6::timestamptz END,
                resolved_in_pack_id = COALESCE($7::bigint, resolved_in_pack_id),
                version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint AND version = $8::int
          RETURNING version`,
        [
          issueId,
          store.id,
          body.to_code,
          body.payload?.answer_text ?? null,
          identity.userId,
          now.toISOString(),
          body.payload?.resolved_in_pack_id ?? null,
          version,
        ],
      );
      const nextVersion = intOf(updated.rows[0]?.version ?? version + 1);
      return {
        data: { id: issueId, status_code: body.to_code, version: nextVersion },
        receipt: receiptFor(auditId, now, nextVersion),
      };
    },
  );
}
