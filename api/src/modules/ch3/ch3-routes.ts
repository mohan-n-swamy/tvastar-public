// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 3 HTTP routes. Zod here mirrors packages/contracts/src/api/ch3.ts
 * until the package barrel is rebuilt after this wave.
 */
import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema } from '@tvastar/contracts';
import { AppError, ROLE_CODE, divRoundHalfUp, multiplyQtyRatePaise } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, replyWrite, zodErrorToAppError } from '../../http/error-handler.js';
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
  addFixedPackage,
  addSiteInstruction,
  budgetFlagEnabled,
  confirmAdvancePi,
  confirmNoRc,
  confirmPoExcel,
  getBudget,
  getEstimate,
  getPosMetadata,
  getProcurement,
  passRequirements,
  PoExcelLayoutFallback,
  priceBoq,
  transitionEstimate,
  transitionUploadedPo,
} from './ch3-service.js';

const StoreParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();
const EstimateParamsSchema = z.object({ storeId: BigIntIdSchema, estId: BigIntIdSchema }).strict();
const UploadedPoParamsSchema = z.object({ storeId: BigIntIdSchema, poId: BigIntIdSchema }).strict();

const PriceBoqRequestSchema = z
  .object({
    boq_version_no: z.number().int().min(1).default(1),
    preserve_pm_overrides: z.boolean().default(true),
  })
  .strict();

const ConfirmNoRcRequestSchema = z
  .object({
    lines: z
      .array(
        z
          .object({
            store_boq_line_id: BigIntIdSchema,
            rate_paise: z.number().int().nonnegative(),
            tax_bp: z.number().int().min(0).max(10000).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(500),
  })
  .strict();

const EstimateTransitionRequestSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    reason: z.string().trim().min(1).max(2000).optional(),
    point_text: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();

const FixedPackageRequestSchema = z
  .object({
    po_type_code: CodeIntSchema,
    package_label: z.string().trim().min(2).max(120),
    base_amount_paise: z.number().int().nonnegative(),
    tax_paise: z.number().int().nonnegative().default(0),
    vendor_company_id: BigIntIdSchema.optional(),
  })
  .strict();

const PassRequirementsRequestSchema = z
  .object({
    po_type_code: CodeIntSchema,
    vendor_company_id: BigIntIdSchema.optional(),
  })
  .strict();

const ConfirmPoExcelRequestSchema = z
  .object({
    uploaded_po_id: BigIntIdSchema,
    csv_text: z.string().min(1).max(2_000_000),
    filename: z.string().trim().min(1).max(180).default('uploaded-po.csv'),
    vendor_company_id: BigIntIdSchema,
    po_number: z.string().trim().min(1).max(80).optional(),
  })
  .strict();

const ConfirmAdvancePiRequestSchema = z
  .object({
    pi_number: z.string().trim().min(1).max(80),
    pi_amount_paise: z.number().int().positive(),
    tax_paise: z.number().int().nonnegative().default(0),
    is_zero_advance: z.boolean().default(false),
  })
  .strict();

const UploadedPoTransitionRequestSchema = z
  .object({
    to_code: CodeIntSchema.optional(),
    expected_version: z.number().int().min(1),
    mode: z.enum(['utr_paid', 'ch2_gc_credit', 'advance_adjusted']).optional(),
    utr_ref: z.string().trim().min(1).max(80).optional(),
    paid_on: IsoDateSchema.optional(),
    amount_paise: z.number().int().positive().optional(),
    reason: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();

const SiteInstructionRequestSchema = z
  .object({
    instruction_text: z.string().trim().min(1).max(4000),
    estimated_extra_paise: z.number().int().nonnegative().optional(),
  })
  .strict();

const BoqLineRateParamsSchema = z.object({ storeId: BigIntIdSchema, lineId: BigIntIdSchema }).strict();
const InstructionParamsSchema = z.object({ storeId: BigIntIdSchema, instructionId: BigIntIdSchema }).strict();

const BoqLineRateRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    expected_estimate_version: z.number().int().min(1).optional(),
    effective_rate_paise: z.number().int().nonnegative(),
    tax_bp: z.number().int().min(0).max(10000).optional(),
    override_reason: z.string().trim().min(5).max(2000),
  })
  .strict();

const PriceHistoryQuerySchema = z
  .object({
    item_code: z.string().trim().min(1).max(120).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

const InstructionAliasRequestSchema = z
  .object({
    status_code: z.union([z.literal(3210), z.literal(3220)]).optional(),
    instruction_text: z.string().trim().min(1).max(4000),
    estimated_extra_paise: z.number().int().nonnegative().nullish(),
    attachment_file_id: z.string().uuid().nullish(),
  })
  .strict();

const InstructionTransitionRequestSchema = z
  .object({
    to_code: z.literal(3230),
    expected_version: z.number().int().min(1),
    payload: z.record(z.unknown()).optional(),
  })
  .strict();

const SCREEN_ESTIMATE = 's_ch3_estimate';
const SCREEN_PROC = 's_ch3_proc_tracker';
const SCREEN_PO = 's_ch3_po_metadata';
const SCREEN_BUDGET = 's_ch3_budget';
const ACTION_PREPARE_SUBMIT = 'ch3.est.prepare_submit';
const ACTION_PRICE_NO_RC = 'ch3.est.price_no_rc';
const AUDIT_ESTIMATE_EVENT = 9939;
const AUDIT_PO_EVENT = 9940;
const EST_STATUS_DRAFT = 3001;
const EST_STATUS_RETURNED = 3004;
const INSTR_RECORDED = 3210;
const INSTR_AWAITING_PH = 3220;
const INSTR_APPROVED = 3230;

function requireScreen(identity: NormalizedIdentity, screens: readonly string[]): void {
  if (!screens.some((screen) => identity.allowedScreens.includes(screen))) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit viewing this screen.');
  }
}

function requireCommercial(identity: NormalizedIdentity): void {
  if (!identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
  }
}

function numOf(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return 0;
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

const CH3_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch3');

export function registerCh3Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH3_ROUTES_REGISTERED]) return;
  bag[CH3_ROUTES_REGISTERED] = true;

  app.post('/api/v1/stores/:storeId/boq/price', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const body = parseStrict(PriceBoqRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/boq/price`, parsedBody: body },
      (tx, identity, now) => priceBoq(tx, identity, now, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch3/no-rc/confirm', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const body = parseStrict(ConfirmNoRcRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch3/no-rc/confirm`, parsedBody: body },
      (tx, identity, now) => confirmNoRc(tx, identity, now, storeId, body.lines),
    );
  });

  app.post('/api/v1/stores/:storeId/estimates/:estId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, estId } = parseStrict(EstimateParamsSchema, req.params);
    const body = parseStrict(EstimateTransitionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/estimates/${estId}/transitions`, parsedBody: body },
      (tx, identity, now) => transitionEstimate(tx, identity, now, storeId, estId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/estimates/:estId/fixed-packages', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, estId } = parseStrict(EstimateParamsSchema, req.params);
    const body = parseStrict(FixedPackageRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/estimates/${estId}/fixed-packages`, parsedBody: body },
      (tx, identity, now) => addFixedPackage(tx, identity, now, storeId, estId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch3/pass-requirements', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const body = parseStrict(PassRequirementsRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch3/pass-requirements`, parsedBody: body },
      (tx, identity, now) => passRequirements(tx, identity, now, storeId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/ch3/po-excel', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const body = parseStrict(ConfirmPoExcelRequestSchema, req.body ?? {});
    try {
      return await runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch3/po-excel`, parsedBody: body },
        (tx, identity, now) => confirmPoExcel(tx, identity, now, storeId, body),
      );
    } catch (err) {
      if (err instanceof PoExcelLayoutFallback) {
        return replySuccess(
          req,
          reply,
          {
            status: 'needs_ai_layout_fallback',
            parser_kind_code: err.parserKindCode,
            feature_kind_code: err.featureKindCode,
          },
          { status: 202, serverTime: nowOf(deps) },
        );
      }
      throw err;
    }
  });

  app.post('/api/v1/stores/:storeId/uploaded-pos/:poId/confirm-advance-pi', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, poId } = parseStrict(UploadedPoParamsSchema, req.params);
    const body = parseStrict(ConfirmAdvancePiRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/uploaded-pos/${poId}/confirm-advance-pi`,
        parsedBody: body,
      },
      (tx, identity, now) => confirmAdvancePi(tx, identity, now, storeId, poId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/uploaded-pos/:poId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, poId } = parseStrict(UploadedPoParamsSchema, req.params);
    const body = parseStrict(UploadedPoTransitionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/uploaded-pos/${poId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => transitionUploadedPo(tx, identity, now, storeId, poId, body),
    );
  });

  app.post('/api/v1/stores/:storeId/uploaded-pos/:poId/site-instructions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, poId } = parseStrict(UploadedPoParamsSchema, req.params);
    const body = parseStrict(SiteInstructionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/uploaded-pos/${poId}/site-instructions`,
        parsedBody: body,
      },
      (tx, identity, now) => addSiteInstruction(tx, identity, now, storeId, poId, body),
    );
  });

  app.get('/api/v1/stores/:storeId/ch3/estimate', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => getEstimate(tx, identity, storeId));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  app.get('/api/v1/stores/:storeId/ch3/procurement', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => getProcurement(tx, identity, storeId));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  app.get('/api/v1/stores/:storeId/ch3/pos', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => getPosMetadata(tx, identity, storeId));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  app.get('/api/v1/stores/:storeId/ch3/budget', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => getBudget(tx, identity, storeId));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  registerCh3CommercialAndRecordRoutes(app, deps);
}

/** Registers `/stores/:storeId{,/ch3}/...` twins; the web client calls the non-`ch3` forms. */
function storePaths(suffix: string): string[] {
  return [`/api/v1/stores/:storeId${suffix}`, `/api/v1/stores/:storeId/ch3${suffix}`];
}

function registerCh3CommercialAndRecordRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  // 1. PATCH boq-line rate override (DM-W307 commercial gate).
  for (const url of storePaths('/boq-lines/:lineId/rate')) {
    if (app.hasRoute({ method: 'PATCH', url })) continue;
    app.patch(url, async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId, lineId } = parseStrict(BoqLineRateParamsSchema, req.params);
      const body = parseStrict(BoqLineRateRequestSchema, req.body ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const out = await withRlsTx(deps.pool, toRlsScope(identity), async (tx: PoolClient) => {
        requireScreen(identity, [SCREEN_ESTIMATE]);
        requireCommercial(identity);
        if (
          !identity.allowedActions.includes(ACTION_PREPARE_SUBMIT) &&
          !identity.allowedActions.includes(ACTION_PRICE_NO_RC)
        ) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
        }
        const est = await tx.query<{ status_code: number | string }>(
          `SELECT status_code
             FROM tvastar.store_estimate
            WHERE store_id = $1::bigint
            ORDER BY version_no DESC
            LIMIT 1`,
          [storeId],
        );
        const latest = est.rows[0];
        if (
          latest &&
          numOf(latest.status_code) !== EST_STATUS_DRAFT &&
          numOf(latest.status_code) !== EST_STATUS_RETURNED
        ) {
          throw new AppError('GUARD_FAILED', 'BOQ pricing cannot change after estimate submission or approval.');
        }
        const found = await tx.query<{
          quantity: string;
          version: number;
          effective_rate_paise: string | null;
          tax_bp: number;
        }>(
          `SELECT b.quantity::text AS quantity, c.version, c.effective_rate_paise::text AS effective_rate_paise, c.tax_bp
             FROM tvastar.store_boq_line b
             JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
            WHERE b.id = $1::bigint AND b.store_id = $2::bigint
            FOR UPDATE OF c`,
          [lineId, storeId],
        );
        const row = found.rows[0];
        if (!row) throw new AppError('NOT_FOUND', 'Priced BOQ line not found on this store.');
        if (row.version !== body.expected_version) {
          throw buildVersionConflictError({
            currentVersion: row.version,
            currentStatusCode: null,
            currentStatusAlias: null,
          });
        }
        const taxBp = body.tax_bp ?? row.tax_bp;
        const amount = multiplyQtyRatePaise(row.quantity, body.effective_rate_paise);
        const tax = Number(divRoundHalfUp(BigInt(amount) * BigInt(taxBp), 10_000n));
        const nextVersion = row.version + 1;
        await tx.query(
          `UPDATE tvastar.store_boq_line_commercial
              SET effective_rate_paise = $2::bigint,
                  rate_overridden = true,
                  override_reason = $3,
                  tax_bp = $4::integer,
                  line_amount_paise = $5::bigint,
                  line_tax_paise = $6::bigint,
                  priced_by = $7::bigint,
                  priced_at = $8::timestamptz,
                  version = version + 1
            WHERE store_boq_line_id = $1::bigint`,
          [lineId, body.effective_rate_paise, body.override_reason, taxBp, amount, tax, identity.userId, now.toISOString()],
        );
        await tx.query(
          `UPDATE tvastar.store_boq_line SET version = version + 1 WHERE id = $1::bigint`,
          [lineId],
        );
        const auditId = await recordAuditEvent(tx, {
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_ESTIMATE_EVENT,
          subjectTable: 'store_boq_line_commercial',
          subjectId: lineId,
          delta: {
            reason_code: 'pm_rate_override',
            before: { effective_rate_paise: row.effective_rate_paise, tax_bp: row.tax_bp },
            after: { effective_rate_paise: body.effective_rate_paise, tax_bp: taxBp, version: nextVersion },
          },
          effectiveAt: now,
        });
        return {
          data: {
            store_boq_line_id: lineId,
            effective_rate_paise: body.effective_rate_paise,
            tax_bp: taxBp,
            line_amount_paise: amount,
            line_tax_paise: tax,
            rate_overridden: true,
            version: nextVersion,
          },
          receipt: {
            receipt_id: auditId,
            received_at_utc: now.toISOString(),
            version: nextVersion,
            next_holder: null,
          },
        };
      });
      return replyWrite(req, reply, out.data, out.receipt, { serverTime: now });
    });
  }

  // 2. GET price history (read-only, no averages; DM-W177/DM-W343/DM-W307).
  if (!app.hasRoute({ method: 'GET', url: '/api/v1/ch3/price-history' })) {
    app.get('/api/v1/ch3/price-history', async (req, reply) => {
      await deps.authenticate?.(req);
      const query = parseStrict(PriceHistoryQuerySchema, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx: PoolClient) => {
        requireScreen(identity, [SCREEN_ESTIMATE]);
        requireCommercial(identity);
        const res = await tx.query<{
          source: string;
          item_code: string;
          rate_paise: string;
          tax_bp: number | null;
          recorded_at: Date | string;
          reference: string;
        }>(
          `SELECT h.source, h.item_code, h.rate_paise, h.tax_bp, h.recorded_at, h.reference
             FROM (
               SELECT 'rate_contract'::text AS source,
                      ic.item_code,
                      rcl.rate_paise::text AS rate_paise,
                      rcl.tax_bp AS tax_bp,
                      rcv.created_at AS recorded_at,
                      ('RC v' || rcv.version_no::text) AS reference
                 FROM tvastar.rate_contract_line rcl
                 JOIN tvastar.item_catalogue ic ON ic.id = rcl.item_id
                 JOIN tvastar.rate_contract_version rcv ON rcv.id = rcl.rate_contract_version_id
               UNION ALL
               SELECT 'past_boq'::text AS source,
                      pb.item_code,
                      pb.rate_paise::text AS rate_paise,
                      NULL::integer AS tax_bp,
                      pb.loaded_at AS recorded_at,
                      pb.reference_store_name AS reference
                 FROM tvastar.past_boq_benchmark pb
             ) h
            WHERE $1::text IS NULL OR lower(btrim(h.item_code)) = lower(btrim($1::text))
            ORDER BY h.recorded_at DESC
            LIMIT $2::integer`,
          [query.item_code ?? null, query.limit],
        );
        return res.rows.map((row) => ({
          source: row.source,
          item_code: row.item_code,
          rate_paise: numOf(row.rate_paise),
          tax_bp: row.tax_bp === null ? null : numOf(row.tax_bp),
          recorded_at: row.recorded_at instanceof Date ? row.recorded_at.toISOString() : String(row.recorded_at),
          reference: row.reference,
        }));
      });
      return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
    });
  }

  // 3. GET uploaded PO record (commercial split gated by identity.commercialAllowed).
  for (const url of storePaths('/uploaded-pos/:poId/record')) {
    if (app.hasRoute({ method: 'GET', url })) continue;
    app.get(url, async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId, poId } = parseStrict(UploadedPoParamsSchema, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const commercial = identity.commercialAllowed;
      const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx: PoolClient) => {
        requireScreen(identity, [SCREEN_PO, SCREEN_PROC]);
        const po = await tx.query<{
          id: string;
          po_number: string | null;
          po_type_code: number;
          vendor_company_id: string | null;
          status_code: number;
          issued_date: Date | string | null;
          expected_delivery_date: Date | string | null;
          unadjusted_advance_flag: boolean;
          version: number;
        }>(
          `SELECT id::text AS id, po_number, po_type_code, vendor_company_id::text AS vendor_company_id,
                  status_code, issued_date, expected_delivery_date, unadjusted_advance_flag, version
             FROM tvastar.uploaded_po
            WHERE id = $1::bigint AND store_id = $2::bigint`,
          [poId, storeId],
        );
        const header = po.rows[0];
        if (!header) throw new AppError('NOT_FOUND', 'Uploaded PO not found.');

        const covered = await tx.query<Record<string, unknown>>(
          `SELECT b.id::text AS id, b.line_no, b.item_code, b.title, b.unit, b.quantity::text AS quantity
             FROM tvastar.uploaded_po_line l
             JOIN tvastar.store_boq_line b ON b.id = l.store_boq_line_id
            WHERE l.uploaded_po_id = $1::bigint
            ORDER BY b.line_no`,
          [poId],
        );

        const instructionSql = commercial
          ? `SELECT i.id::text AS id, i.status_code, i.instruction_text,
                    i.attachment_file_id::text AS attachment_file_id, i.created_at, i.approved_at, i.version,
                    ic.estimated_extra_paise::text AS estimated_extra_paise
               FROM tvastar.po_site_instruction i
               LEFT JOIN tvastar.po_site_instruction_commercial ic ON ic.po_site_instruction_id = i.id
              WHERE i.uploaded_po_id = $1::bigint AND i.store_id = $2::bigint
              ORDER BY i.id`
          : `SELECT i.id::text AS id, i.status_code, i.instruction_text,
                    i.attachment_file_id::text AS attachment_file_id, i.created_at, i.approved_at, i.version,
                    NULL::text AS estimated_extra_paise
               FROM tvastar.po_site_instruction i
              WHERE i.uploaded_po_id = $1::bigint AND i.store_id = $2::bigint
              ORDER BY i.id`;
        const instructions = await tx.query<Record<string, unknown>>(instructionSql, [poId, storeId]);

        let lines: Record<string, unknown>[] = [];
        let commercialRow: Record<string, unknown> | null = null;
        if (commercial) {
          const lineRes = await tx.query<Record<string, unknown>>(
            `SELECT id::text AS id, line_no, item_code, description, unit, quantity::text AS quantity,
                    rate_paise::text AS rate_paise, tax_bp, amount_paise::text AS amount_paise,
                    extra_fields_json, version
               FROM tvastar.uploaded_po_line
              WHERE uploaded_po_id = $1::bigint
              ORDER BY line_no`,
            [poId],
          );
          lines = lineRes.rows;
          const comm = await tx.query<Record<string, unknown>>(
            `SELECT base_amount_paise::text AS base_amount_paise, tax_paise::text AS tax_paise,
                    held_advance_paise::text AS held_advance_paise, is_zero_advance, advance_terms_note,
                    retention_bps, retention_months
               FROM tvastar.uploaded_po_commercial
              WHERE uploaded_po_id = $1::bigint`,
            [poId],
          );
          commercialRow = comm.rows[0] ?? null;
        }
        const heldAdvance = commercialRow
          ? { held_advance_paise: numOf(commercialRow['held_advance_paise']), is_zero_advance: commercialRow['is_zero_advance'] === true }
          : null;
        const canCreate =
          identity.allowedActions.includes('ch3.est.prepare_submit') ||
          identity.allowedActions.includes('ch3.po.upload_excel');
        return {
          commercial_hidden: !commercial,
          po: {
            id: header.id,
            po_number: header.po_number,
            po_type_code: numOf(header.po_type_code),
            vendor_company_id: header.vendor_company_id,
            status_code: numOf(header.status_code),
            issued_date: header.issued_date instanceof Date ? header.issued_date.toISOString().slice(0, 10) : header.issued_date,
            expected_delivery_date:
              header.expected_delivery_date instanceof Date
                ? header.expected_delivery_date.toISOString().slice(0, 10)
                : header.expected_delivery_date,
            unadjusted_advance_flag: header.unadjusted_advance_flag,
            version: numOf(header.version),
          },
          lines,
          commercial: commercialRow,
          held_advance: heldAdvance,
          covered_boq_lines: covered.rows,
          payments: [] as unknown[],
          instructions: instructions.rows.map((row) => ({
            ...row,
            status_code: numOf(row['status_code']),
            version: numOf(row['version']),
            estimated_extra_paise:
              row['estimated_extra_paise'] === null || row['estimated_extra_paise'] === undefined
                ? null
                : numOf(row['estimated_extra_paise']),
          })),
          permissions: { can_create_instruction: canCreate },
        };
      });
      return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
    });
  }

  // 4a. POST instructions: alias of site-instructions with 3210/3220 + attachment support.
  for (const url of storePaths('/uploaded-pos/:poId/instructions')) {
    if (app.hasRoute({ method: 'POST', url })) continue;
    app.post(url, async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId, poId } = parseStrict(UploadedPoParamsSchema, req.params);
      const body = parseStrict(InstructionAliasRequestSchema, req.body ?? {});
      const routePath = url.replace(':storeId', storeId).replace(':poId', poId);
      return runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: 'POST', routePath, parsedBody: body },
        async (tx, identity, now) => {
          const result = await addSiteInstruction(tx, identity, now, storeId, poId, {
            instruction_text: body.instruction_text,
            ...(body.estimated_extra_paise !== null && body.estimated_extra_paise !== undefined
              ? { estimated_extra_paise: body.estimated_extra_paise }
              : {}),
          });
          const newId = String(result.data['po_site_instruction_id'] ?? '');
          const wantsExtra = body.status_code === INSTR_AWAITING_PH;
          const attachment = body.attachment_file_id ?? null;
          if (newId !== '' && (wantsExtra || attachment !== null)) {
            await tx.query(
              `UPDATE tvastar.po_site_instruction
                  SET status_code = $2::smallint,
                      attachment_file_id = $3::uuid
                WHERE id = $1::bigint AND store_id = $4::bigint`,
              [newId, wantsExtra ? INSTR_AWAITING_PH : INSTR_RECORDED, attachment, storeId],
            );
          }
          return result;
        },
      );
    });
  }

  // 4b. POST instruction transitions (3220 -> 3230, Project Head only; state_transition place 32).
  for (const url of storePaths('/po-instructions/:instructionId/transitions')) {
    if (app.hasRoute({ method: 'POST', url })) continue;
    app.post(url, async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId, instructionId } = parseStrict(InstructionParamsSchema, req.params);
      const body = parseStrict(InstructionTransitionRequestSchema, req.body ?? {});
      const routePath = url.replace(':storeId', storeId).replace(':instructionId', instructionId);
      return runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: 'POST', routePath, parsedBody: body },
        async (tx, identity, now) => {
          requireScreen(identity, [SCREEN_PO, SCREEN_PROC]);
          if (!identity.roleCodes.includes(ROLE_CODE.PROJECT_HEAD)) {
            throw new AppError('FORBIDDEN_ROLE', 'Only the Project Head can approve extra work.');
          }
          const found = await tx.query<{ status_code: number | string; version: number }>(
            `SELECT status_code, version
               FROM tvastar.po_site_instruction
              WHERE id = $1::bigint AND store_id = $2::bigint
              FOR UPDATE`,
            [instructionId, storeId],
          );
          const row = found.rows[0];
          if (!row) throw new AppError('NOT_FOUND', 'Site instruction not found.');
          const fromCode = numOf(row.status_code);
          if (row.version !== body.expected_version) {
            throw buildVersionConflictError({
              currentVersion: row.version,
              currentStatusCode: fromCode,
              currentStatusAlias: null,
            });
          }
          if (fromCode !== INSTR_AWAITING_PH || body.to_code !== INSTR_APPROVED) {
            throw new AppError('ILLEGAL_TRANSITION', 'That instruction move is not available.');
          }
          const nextVersion = row.version + 1;
          await tx.query(
            `UPDATE tvastar.po_site_instruction
                SET status_code = $2::smallint,
                    approved_by = $3::bigint,
                    approved_at = $4::timestamptz,
                    version = version + 1
              WHERE id = $1::bigint`,
            [instructionId, INSTR_APPROVED, identity.userId, now.toISOString()],
          );
          const auditId = await recordAuditEvent(tx, {
            storeId,
            actorUserId: identity.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: AUDIT_PO_EVENT,
            subjectTable: 'po_site_instruction',
            subjectId: instructionId,
            fromCode,
            toCode: INSTR_APPROVED,
            delta: { reason_code: 'proj_head_approves_extra_work', after: { status_code: INSTR_APPROVED } },
            effectiveAt: now,
          });
          return {
            data: { po_site_instruction_id: instructionId, status_code: INSTR_APPROVED, version: nextVersion },
            receipt: {
              receipt_id: auditId,
              received_at_utc: now.toISOString(),
              version: nextVersion,
              next_holder: null,
            },
          };
        },
      );
    });
  }

  // 5. GET budget CSV export (commercial gate, audited).
  if (!app.hasRoute({ method: 'GET', url: '/api/v1/stores/:storeId/ch3/budget/export.csv' })) {
    app.get('/api/v1/stores/:storeId/ch3/budget/export.csv', async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId } = parseStrict(StoreParamsSchema, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const csv = await withRlsTx(deps.pool, toRlsScope(identity), async (tx: PoolClient) => {
        if (!budgetFlagEnabled()) throw new AppError('NOT_FOUND', 'Budget view is not available.');
        requireScreen(identity, [SCREEN_BUDGET]);
        requireCommercial(identity);
        const store = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store WHERE id = $1::bigint`,
          [storeId],
        );
        if (!store.rows[0]) throw new AppError('NOT_FOUND', 'Store not found.');
        const res = await tx.query<Record<string, unknown>>(
          `SELECT b.line_no, b.item_code, b.title, b.unit, b.quantity::text AS quantity,
                  c.effective_rate_paise::text AS effective_rate_paise, c.tax_bp,
                  c.line_amount_paise::text AS line_amount_paise, c.line_tax_paise::text AS line_tax_paise
             FROM tvastar.store_boq_line b
             LEFT JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
            WHERE b.store_id = $1::bigint
              AND b.boq_version_no = (SELECT max(boq_version_no) FROM tvastar.store_boq_line WHERE store_id = $1::bigint)
            ORDER BY b.line_no`,
          [storeId],
        );
        const header = [
          'line_no',
          'item_code',
          'title',
          'unit',
          'quantity',
          'effective_rate_paise',
          'tax_bp',
          'line_amount_paise',
          'line_tax_paise',
        ];
        const out = [header.join(',')];
        for (const row of res.rows) {
          out.push(header.map((key) => csvCell(row[key])).join(','));
        }
        await recordAuditEvent(tx, {
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_ESTIMATE_EVENT,
          subjectTable: 'store',
          subjectId: storeId,
          delta: { reason_code: 'budget_csv_export', format: 'csv', row_count: res.rows.length },
          effectiveAt: now,
        });
        return `${out.join('\r\n')}\r\n`;
      });
      reply
        .code(200)
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', `attachment; filename="ch3-budget-${storeId}.csv"`)
        .header('Cache-Control', 'no-store');
      return reply.send(csv);
    });
  }
}
