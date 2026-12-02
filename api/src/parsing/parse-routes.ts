// rigor: small (leaf worker under repo-root .rigor.md)
// Parse routes. Track A runs in-process. Track B only queues an ai_run row. No model SDK (A1).

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  BigIntIdSchema,
  BoqStageSchema,
  CarryoverKindSchema,
  DocumentKindCodeSchema,
  ExtraFieldsMapSchema,
  ManualRowSchema,
  ParsedDocConfirmRequestSchema,
  UuidV7Schema,
} from '@tvastar/contracts';
import {
  AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
  AI_RUN_STATUS,
  AppError,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  ROLE_CODE,
  indiaDateFromInstant,
  type BoqLineMatchCandidate,
  type CodeInt,
  type StoreHint,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  withRlsTx,
  withWorkerTx,
  type Queryable,
} from '@tvastar/db';
import type { AccessIdentity } from '../http/access-policy.js';
import { withAuthenticatedRead, withAuthenticatedWrite } from '../http/auth-middleware.js';
import { replySuccess, replyWrite, zodErrorToAppError } from '../http/error-handler.js';
import { extractExpectedVersion } from '../http/idempotency.js';
import {
  ALWAYS_COMMERCIAL_DOCUMENT_KINDS,
  DEFAULT_HAIKU_PROFILE_ARN,
  DEFAULT_PROMPT_VERSION,
  DEFAULT_SONNET_PROFILE_ARN,
  persistPreparedParse,
  prepareParseExecution,
  promotePreparedRowImages,
  resolveTrackBFeatureKindCode,
  type ParseExecutionContext,
  type PersistedParsedDocument,
} from './parse-pipeline.js';
import type { RouteDeps } from '../storage/file-routes.js';
import {
  buildVersionConflictError,
  fetchAllowedNextCodes,
  fetchStateAlias,
  mapTransitionErrorToAppError,
} from '../modules/shell/store-spine-service.js';

const CREATE_ACTIONS = ['files.upload', 'parsed_doc.confirm', 'admin.roster.upload'] as const;
const CONFIRM_ACTIONS = [
  'parsed_doc.confirm',
  'ch6.bill.confirm_parse',
  'admin.roster.upload',
  'settings.geography.save',
] as const;

const CreateBodySchema = z
  .object({
    file_id: UuidV7Schema,
    document_kind_code: DocumentKindCodeSchema,
    store_id: BigIntIdSchema.nullable().optional(),
    master_list_no: z.number().int().min(1).optional(),
    boq_stage: BoqStageSchema.optional(),
    carryover_kind: CarryoverKindSchema.optional(),
  })
  .strict()
  .superRefine((body, ctx) => {
    if (body.document_kind_code === 9318 && body.boq_stage === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boq_stage'],
        message: 'boq_stage is required when document_kind_code is 9318',
      });
    }
    if (body.document_kind_code === 9372 && body.carryover_kind === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['carryover_kind'],
        message: 'carryover_kind is required when document_kind_code is 9372',
      });
    }
  });

const ConfirmBodySchema = ParsedDocConfirmRequestSchema.extend({
  lines: z.array(ManualRowSchema).optional(),
  items: z.array(ManualRowSchema).optional(),
  rows: z.array(ManualRowSchema).optional(),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  extra_fields: ExtraFieldsMapSchema.optional(),
  confirmed_payload: z
    .object({
      lines: z.array(ManualRowSchema).optional(),
      items: z.array(ManualRowSchema).optional(),
      rows: z.array(ManualRowSchema).optional(),
      extra_fields_json: ExtraFieldsMapSchema.optional(),
      extra_fields: ExtraFieldsMapSchema.optional(),
    })
    .strict()
    .optional(),
}).strict();

const TransitionBodySchema = z
  .object({
    to_code: z.literal(PARSED_DOCUMENT_STATUS.QUEUED),
    expected_version: z.number().int().min(1),
    effective_at_utc: z.string().datetime({ offset: true }).optional(),
    reason: z.string().trim().max(2000).optional(),
  })
  .strict();

const DocIdParamSchema = z.object({ docId: BigIntIdSchema }).strict();

interface FileBlobRow {
  readonly id: string;
  readonly sha256: string;
  readonly mime: string;
  readonly size_bytes: string;
  readonly original_filename: string;
  readonly store_id: string | null;
  readonly city_id: string | null;
  readonly is_commercial: boolean;
  readonly vendor_company_id: string | null;
}

interface LockedParsedDocument {
  readonly id: string;
  readonly store_id: string | null;
  readonly city_id: string | null;
  readonly file_id: string;
  readonly document_kind_code: number;
  readonly is_commercial: boolean;
  readonly vendor_company_id: string | null;
  readonly parser_kind_code: number;
  readonly ai_run_id: string | null;
  readonly status_code: number;
  readonly extracted_json: Record<string, unknown>;
  readonly error_text: string | null;
  readonly version: number;
}

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRecordList(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord);
}

function commercialCallerAllowed(identity: AccessIdentity): boolean {
  if (identity.commercialAllowed) return true;
  return (
    identity.vendorCompanyId !== null && !identity.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY)
  );
}

function assertCommercialCaller(identity: AccessIdentity): void {
  if (commercialCallerAllowed(identity)) return;
  throw new AppError(
    'FORBIDDEN_COMMERCIAL',
    'This file contains commercial pricing and cannot be committed by a non-commercial role (DM-W307).',
  );
}

function receiptFor(auditEventId: string, version: number, now: Date): WriteReceipt {
  return {
    receipt_id: auditEventId,
    received_at_utc: now.toISOString(),
    version,
    next_holder: null,
  };
}

function countExtractedRows(json: Record<string, unknown>): number {
  const rows = json['rows'] ?? json['lines'] ?? json['items'];
  return Array.isArray(rows) ? rows.length : 0;
}

function lineExtra(line: Record<string, unknown>): Record<string, unknown> {
  const raw = line['extra_fields_json'] ?? line['extra_fields'];
  return isRecord(raw) ? raw : {};
}

function readPositiveInt(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

function readPoType(line: Record<string, unknown>): number | null {
  const code = readPositiveInt(line['po_type_code'] ?? line['default_po_type_code'], 9101, 9149);
  if (code === null || code === 9112) return null;
  return code;
}

function readItemCode(line: Record<string, unknown>): string {
  const raw = line['item_code'];
  return typeof raw === 'string' ? raw.trim() : '';
}

function readText(line: Record<string, unknown>, key: string, fallback: string): string {
  const raw = line[key];
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : fallback;
}

function readIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function readPaise(line: Record<string, unknown>): string | null {
  const raw = line['rate_paise'];
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return String(raw);
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) return raw.trim();
  return null;
}

function readQty(line: Record<string, unknown>): string {
  const raw = line['default_qty'] ?? line['quantity'] ?? line['qty'];
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return String(raw);
  if (typeof raw === 'string' && /^\d+(\.\d+)?$/.test(raw.trim())) return raw.trim();
  return '0';
}

function collectConfirmLines(
  body: z.infer<typeof ConfirmBodySchema>,
  extracted: Record<string, unknown>,
): Record<string, unknown>[] {
  const payload = body.confirmed_payload;
  const fromBody =
    body.lines ??
    body.items ??
    body.rows ??
    body.manual_rows ??
    payload?.lines ??
    payload?.items ??
    payload?.rows;
  if (fromBody !== undefined && fromBody.length > 0) return fromBody.map((row) => ({ ...row }));
  return asRecordList(extracted['lines'] ?? extracted['items'] ?? extracted['rows']);
}

function docExtra(body: z.infer<typeof ConfirmBodySchema>): Record<string, unknown> {
  return body.extra_fields_json ?? body.extra_fields ?? body.confirmed_payload?.extra_fields_json ?? body.confirmed_payload?.extra_fields ?? {};
}

async function resolveDefaultPoType(
  tx: Queryable,
  line: Record<string, unknown>,
  workCategory: string | null,
): Promise<number> {
  const direct = readPoType(line);
  if (direct !== null) return direct;
  if (workCategory !== null && workCategory.length > 0) {
    const mapped = await tx.query<{ po_type_code: number | string }>(
      `SELECT po_type_code
       FROM tvastar.work_category_po_map
       WHERE lower(btrim(work_category)) = lower(btrim($1::text))
       ORDER BY id DESC
       LIMIT 1`,
      [workCategory],
    );
    const code = Number(mapped.rows[0]?.po_type_code);
    if (Number.isInteger(code) && code >= 9101 && code <= 9149 && code !== 9112) return code;
  }
  const fallback = await tx.query<{ code: number | string }>(
    `SELECT code
     FROM tvastar.state_codes
     WHERE active = true
       AND code BETWEEN 9101 AND 9149
       AND code <> 9112
     ORDER BY code ASC
     LIMIT 1`,
  );
  const code = Number(fallback.rows[0]?.code);
  if (!Number.isInteger(code)) {
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'No active PO type code is available for catalogue upsert.',
    );
  }
  return code;
}

async function upsertCatalogueItem(
  tx: Queryable,
  itemCode: string,
  poTypeCode: number,
  unit: string,
  specification: string,
  extra: Record<string, unknown>,
): Promise<string> {
  const existing = await tx.query<{ id: string }>(
    `SELECT id::text AS id
     FROM tvastar.item_catalogue
     WHERE active = true
       AND lower(btrim(item_code)) = lower(btrim($1::text))
     LIMIT 1`,
    [itemCode],
  );
  const extraJson = JSON.stringify(extra);
  const found = existing.rows[0];
  if (found) {
    await tx.query(
      `UPDATE tvastar.item_catalogue
       SET extra_fields_json = extra_fields_json || $2::jsonb,
           version = version + 1
       WHERE id = $1::bigint`,
      [found.id, extraJson],
    );
    return found.id;
  }
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.item_catalogue (
       item_code, default_po_type_code, unit, specification, active, extra_fields_json
     )
     VALUES ($1::text, $2::smallint, $3::text, $4::text, true, $5::jsonb)
     RETURNING id::text AS id`,
    [itemCode, poTypeCode, unit, specification, extraJson],
  );
  const id = inserted.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Failed to insert catalogue item.');
  return id;
}

async function loadLockedDocument(tx: Queryable, docId: string): Promise<LockedParsedDocument> {
  const res = await tx.query<{
    id: string;
    store_id: string | null;
    city_id: string | null;
    file_id: string;
    document_kind_code: number | string;
    is_commercial: boolean;
    vendor_company_id: string | null;
    parser_kind_code: number | string;
    ai_run_id: string | null;
    status_code: number | string;
    extracted_json: unknown;
    error_text: string | null;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       store_id::text AS store_id,
       city_id::text AS city_id,
       file_id::text AS file_id,
       document_kind_code,
       is_commercial,
       vendor_company_id::text AS vendor_company_id,
       parser_kind_code,
       ai_run_id::text AS ai_run_id,
       status_code,
       extracted_json,
       error_text,
       version
     FROM tvastar.parsed_document
     WHERE id = $1::bigint
     FOR UPDATE`,
    [docId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Parsed document not found.');
  return {
    id: row.id,
    store_id: row.store_id,
    city_id: row.city_id,
    file_id: row.file_id,
    document_kind_code: Number(row.document_kind_code),
    is_commercial: Boolean(row.is_commercial),
    vendor_company_id: row.vendor_company_id,
    parser_kind_code: Number(row.parser_kind_code),
    ai_run_id: row.ai_run_id,
    status_code: Number(row.status_code),
    extracted_json: isRecord(row.extracted_json) ? row.extracted_json : {},
    error_text: row.error_text,
    version: Number(row.version),
  };
}

async function persistRateCard(
  tx: Queryable,
  doc: LockedParsedDocument,
  lines: readonly Record<string, unknown>[],
  actorUserId: string,
  changeReason: string,
  startDate: string,
): Promise<number> {
  if (doc.vendor_company_id === null || doc.city_id === null) {
    throw new AppError('VALIDATION_FAILED', 'Rate card confirm needs a vendor and a city on the file.', {
      details: { field_errors: [{ field: 'file_id', reason: 'vendor_and_city_required' }] },
    });
  }
  let upserted = 0;
  const itemIds: Array<{ itemId: string; line: Record<string, unknown> }> = [];
  for (const line of lines) {
    const itemCode = readItemCode(line);
    if (itemCode.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'Rate card line is missing item_code.', {
        details: { field_errors: [{ field: 'item_code', reason: 'required' }] },
      });
    }
    const poType = await resolveDefaultPoType(tx, line, readText(line, 'work_category', ''));
    const itemId = await upsertCatalogueItem(
      tx,
      itemCode,
      poType,
      readText(line, 'unit', 'nos'),
      readText(line, 'specification', ''),
      lineExtra(line),
    );
    upserted += 1;
    itemIds.push({ itemId, line });
  }
  const prev = await tx.query<{ id: string; version_no: number | string }>(
    `SELECT id::text AS id, version_no
     FROM tvastar.rate_contract_version
     WHERE vendor_company_id = $1::bigint AND city_id = $2::bigint
     ORDER BY version_no DESC
     LIMIT 1`,
    [doc.vendor_company_id, doc.city_id],
  );
  const versionNo = Number(prev.rows[0]?.version_no ?? 0) + 1;
  const endDate = readIsoDate(doc.extracted_json['end_date']);
  const header = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.rate_contract_version (
       vendor_company_id, city_id, version_no, start_date, end_date,
       source_file_id, parsed_document_id, change_reason, replaces_version_id, created_by
     )
     VALUES (
       $1::bigint, $2::bigint, $3::int, $4::date, $5::date,
       $6::uuid, $7::bigint, $8::text, $9::bigint, $10::bigint
     )
     RETURNING id::text AS id`,
    [
      doc.vendor_company_id,
      doc.city_id,
      versionNo,
      startDate,
      endDate,
      doc.file_id,
      doc.id,
      changeReason,
      prev.rows[0]?.id ?? null,
      actorUserId,
    ],
  );
  const versionId = header.rows[0]?.id;
  if (!versionId) throw new AppError('INTERNAL_ERROR', 'Failed to insert rate contract version.');
  const seen = new Set<string>();
  for (const entry of itemIds) {
    if (seen.has(entry.itemId)) continue;
    seen.add(entry.itemId);
    const paise = readPaise(entry.line);
    if (paise === null) {
      throw new AppError('VALIDATION_FAILED', 'Rate card line is missing integer rate_paise.', {
        details: { field_errors: [{ field: 'rate_paise', reason: 'integer_paise_required' }] },
      });
    }
    const tax = readPositiveInt(entry.line['tax_bp'], 0, 10000) ?? 0;
    await tx.query(
      `INSERT INTO tvastar.rate_contract_line (
         rate_contract_version_id, item_id, rate_paise, tax_bp, currency_code, extra_fields_json
       )
       VALUES ($1::bigint, $2::bigint, $3::bigint, $4::int, 'INR', $5::jsonb)`,
      [versionId, entry.itemId, paise, tax, JSON.stringify(lineExtra(entry.line))],
    );
  }
  return upserted;
}

async function persistTemplateBoq(
  tx: Queryable,
  doc: LockedParsedDocument,
  lines: readonly Record<string, unknown>[],
  actorUserId: string,
  keeperRoleCode: number,
  changeReason: string,
  effectiveFromIst: string,
): Promise<number> {
  const grouped = new Map<number, Record<string, unknown>[]>();
  for (const line of lines) {
    const nominal = readPositiveInt(line['nominal_sqft'], 100, 300) ?? 100;
    if (nominal !== 100 && nominal !== 200 && nominal !== 300) {
      throw new AppError('VALIDATION_FAILED', 'nominal_sqft must be 100, 200, or 300.', {
        details: { field_errors: [{ field: 'nominal_sqft', reason: 'invalid_nominal_sqft' }] },
      });
    }
    const bucket = grouped.get(nominal) ?? [];
    bucket.push(line);
    grouped.set(nominal, bucket);
  }
  let upserted = 0;
  for (const [nominal, bucket] of grouped) {
    const subKey = `nominal_sqft:${nominal}`;
    let effective = new Date(`${effectiveFromIst}T00:00:00+05:30`);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash = await tx.query(
        `SELECT 1
         FROM tvastar.master_version
         WHERE kind_code = 9706
           AND sub_key = $1::text
           AND effective_from = $2::timestamptz`,
        [subKey, effective.toISOString()],
      );
      if (clash.rows.length === 0) break;
      effective = new Date(effective.getTime() + 1000);
    }
    const verRes = await tx.query<{ next_no: number | string }>(
      `SELECT COALESCE(MAX(version_no), 0) + 1 AS next_no
       FROM tvastar.master_version
       WHERE kind_code = 9706 AND sub_key = $1::text`,
      [subKey],
    );
    const versionNo = Number(verRes.rows[0]?.next_no ?? 1);
    const prev = await tx.query<{ id: string }>(
      `SELECT id::text AS id
       FROM tvastar.master_version
       WHERE kind_code = 9706 AND sub_key = $1::text
       ORDER BY version_no DESC
       LIMIT 1`,
      [subKey],
    );
    const mv = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.master_version (
         kind_code, sub_key, version_no, keeper_role_code, effective_from,
         change_reason, replaces_version_id, changed_by
       )
       VALUES (9706, $1::text, $2::int, $3::smallint, $4::timestamptz, $5::text, $6::bigint, $7::bigint)
       RETURNING id::text AS id`,
      [subKey, versionNo, keeperRoleCode, effective.toISOString(), changeReason, prev.rows[0]?.id ?? null, actorUserId],
    );
    const masterId = mv.rows[0]?.id;
    if (!masterId) throw new AppError('INTERNAL_ERROR', 'Failed to insert BOQ template version.');
    let sort = 1;
    for (const line of bucket) {
      const itemCode = readItemCode(line);
      if (itemCode.length === 0) {
        throw new AppError('VALIDATION_FAILED', 'Template BOQ line is missing item_code.', {
          details: { field_errors: [{ field: 'item_code', reason: 'required' }] },
        });
      }
      const packageCode = readPositiveInt(line['package_code'], 9151, 9159);
      if (packageCode === null) {
        throw new AppError('VALIDATION_FAILED', 'Template BOQ line package_code must be 9151..9159.', {
          details: { field_errors: [{ field: 'package_code', reason: 'invalid_package_code' }] },
        });
      }
      const scaling = readPositiveInt(line['scaling_kind_code'], 9541, 9543) ?? 9541;
      const unitCode = readPositiveInt(line['unit_code'], 9161, 9174);
      const poType = await resolveDefaultPoType(tx, line, readText(line, 'work_category', ''));
      await upsertCatalogueItem(
        tx,
        itemCode,
        poType,
        readText(line, 'unit', 'nos'),
        readText(line, 'specification', ''),
        lineExtra(line),
      );
      upserted += 1;
      await tx.query(
        `INSERT INTO tvastar.boq_template_line (
           master_version_id, nominal_sqft, source_file_id, parsed_document_id,
           package_code, work_category, item_code, title, specification,
           unit, unit_code, default_qty, scaling_kind_code, extra_fields_json, sort_order
         )
         VALUES (
           $1::bigint, $2::smallint, $3::uuid, $4::bigint,
           $5::smallint, $6::text, $7::text, $8::text, $9::text,
           $10::text, $11::smallint, $12::numeric, $13::smallint, $14::jsonb, $15::int
         )`,
        [
          masterId,
          nominal,
          doc.file_id,
          doc.id,
          packageCode,
          readText(line, 'work_category', 'unspecified'),
          itemCode,
          readText(line, 'title', itemCode),
          readText(line, 'specification', ''),
          readText(line, 'unit', 'nos'),
          unitCode,
          readQty(line),
          scaling,
          JSON.stringify(lineExtra(line)),
          sort,
        ],
      );
      sort += 1;
    }
  }
  return upserted;
}

async function persistStoreBoq(
  tx: Queryable,
  doc: LockedParsedDocument,
  lines: readonly Record<string, unknown>[],
): Promise<void> {
  if (doc.store_id === null) {
    throw new AppError('VALIDATION_FAILED', 'Store BOQ confirm needs a store on the file.', {
      details: { field_errors: [{ field: 'store_id', reason: 'required' }] },
    });
  }
  const ver = await tx.query<{ next_no: number | string }>(
    `SELECT COALESCE(MAX(boq_version_no), 0) + 1 AS next_no
     FROM tvastar.store_boq_line
     WHERE store_id = $1::bigint`,
    [doc.store_id],
  );
  const boqVersion = Number(ver.rows[0]?.next_no ?? 1);
  let lineNo = 1;
  for (const line of lines) {
    const packageCode = readPositiveInt(line['package_code'], 9151, 9159);
    if (packageCode === null) {
      throw new AppError('VALIDATION_FAILED', 'Store BOQ line package_code must be 9151..9159.', {
        details: { field_errors: [{ field: 'package_code', reason: 'invalid_package_code' }] },
      });
    }
    const workCategory = readText(line, 'work_category', 'unspecified');
    const poType = await resolveDefaultPoType(tx, line, workCategory);
    const unitCode = readPositiveInt(line['unit_code'], 9161, 9174);
    const nominal = readPositiveInt(line['nominal_sqft'] ?? line['started_from_sqft'], 100, 300);
    const started =
      nominal === 100 || nominal === 200 || nominal === 300 ? nominal : null;
    const itemCode = readItemCode(line);
    await tx.query(
      `INSERT INTO tvastar.store_boq_line (
         store_id, boq_version_no, line_no, source_file_id, parsed_document_id,
         started_from_sqft, package_code, work_category, item_code, po_type_code,
         title, specification, unit, unit_code, quantity, extra_fields_json
       )
       VALUES (
         $1::bigint, $2::int, $3::int, $4::uuid, $5::bigint,
         $6::smallint, $7::smallint, $8::text, $9::text, $10::smallint,
         $11::text, $12::text, $13::text, $14::smallint, $15::numeric, $16::jsonb
       )`,
      [
        doc.store_id,
        boqVersion,
        lineNo,
        doc.file_id,
        doc.id,
        started,
        packageCode,
        workCategory,
        itemCode.length > 0 ? itemCode : null,
        poType,
        readText(line, 'title', itemCode.length > 0 ? itemCode : 'line'),
        readText(line, 'specification', ''),
        readText(line, 'unit', 'nos'),
        unitCode,
        readQty(line),
        JSON.stringify(lineExtra(line)),
      ],
    );
    lineNo += 1;
  }
}

function previewFromRow(row: {
  readonly id: string;
  readonly file_id: string;
  readonly document_kind_code: number;
  readonly document_kind_alias: string;
  readonly parser_kind_code: number;
  readonly parser_kind_alias: string;
  readonly ai_run_id: string | null;
  readonly status_code: number;
  readonly status_alias: string;
  readonly version: number;
  readonly error_text: string | null;
  readonly extracted_json: Record<string, unknown>;
  readonly ai_budget_paused: boolean;
}): Record<string, unknown> {
  const extracted = row.extracted_json;
  const rows = asRecordList(extracted['rows'] ?? extracted['lines'] ?? extracted['items']).map((line) => ({
    ...line,
    extra_fields_json: lineExtra(line),
  }));
  const extraColumns = Array.isArray(extracted['extra_columns'])
    ? extracted['extra_columns'].filter((v): v is string => typeof v === 'string')
    : [];
  const newItemCodes = Array.isArray(extracted['new_item_codes'])
    ? extracted['new_item_codes'].filter((v): v is string => typeof v === 'string')
    : [];
  const fieldErrors = Array.isArray(extracted['field_errors']) ? extracted['field_errors'] : [];
  const summaryRaw = isRecord(extracted['summary']) ? extracted['summary'] : {};
  const num = (key: string, fallback: number): number => {
    const value = summaryRaw[key];
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;
  };
  return {
    parsed_document_id: row.id,
    file_id: row.file_id,
    secondary_file_id: null,
    document_kind_code: row.document_kind_code,
    document_kind_alias: row.document_kind_alias,
    parser_kind_code: row.parser_kind_code,
    parser_kind_alias: row.parser_kind_alias,
    ai_run_id: row.ai_run_id,
    status_code: row.status_code,
    status_alias: row.status_alias,
    version: row.version,
    ai_budget_paused: row.ai_budget_paused,
    error_text: row.error_text,
    summary: {
      total_rows: num('total_rows', rows.length),
      valid_rows: num('valid_rows', rows.length),
      failing_rows: num('failing_rows', 0),
      added_count: num('added_count', 0),
      changed_count: num('changed_count', 0),
      retired_count: num('retired_count', 0),
      new_item_code_count: num('new_item_code_count', newItemCodes.length),
    },
    extra_columns: extraColumns,
    new_item_codes: newItemCodes,
    field_errors: fieldErrors,
    rows,
  };
}

async function loadParseContext(
  tx: Queryable,
  blob: FileBlobRow,
  body: z.infer<typeof CreateBodySchema>,
): Promise<Pick<
  ParseExecutionContext,
  | 'expectedStoreHint'
  | 'storeCarpetAreaSqft'
  | 'knownItemCodes'
  | 'boqLines'
  | 'activeRoles'
  | 'knownZoneCodes'
  | 'knownCityCodes'
>> {
  const kind = body.document_kind_code;
  let expectedStoreHint: StoreHint | undefined;
  let storeCarpetAreaSqft: number | null = null;
  let knownItemCodes: Set<string> | undefined;
  let boqLines: BoqLineMatchCandidate[] | undefined;
  let activeRoles: ParseExecutionContext['activeRoles'];
  let knownZoneCodes: Set<string> | undefined;
  let knownCityCodes: Set<string> | undefined;

  if (kind === 9318 && blob.store_id !== null) {
    const st = await tx.query<{
      store_code: string | null;
      name: string;
      property_ref: string;
      carpet_area_sqft: string | number | null;
    }>(
      `SELECT store_code, name, property_ref, carpet_area_sqft
       FROM tvastar.store WHERE id = $1::bigint`,
      [blob.store_id],
    );
    const row = st.rows[0];
    if (row) {
      expectedStoreHint = {
        storeCode: row.store_code,
        storeName: row.name,
        propertyRef: row.property_ref,
      };
      storeCarpetAreaSqft = row.carpet_area_sqft === null ? null : Number(row.carpet_area_sqft);
    }
  }
  if (kind === 9311 || kind === 9312 || kind === 9318) {
    const ic = await tx.query<{ item_code: string }>(
      `SELECT item_code FROM tvastar.item_catalogue WHERE active = true`,
    );
    knownItemCodes = new Set(ic.rows.map((r) => r.item_code));
  }
  if (kind === 9319 && blob.store_id !== null) {
    const bl = await tx.query<BoqLineMatchCandidate>(
      `SELECT id::text AS id, item_code, title, specification, unit, package_code, po_type_code
       FROM tvastar.store_boq_line
       WHERE store_id = $1::bigint
         AND boq_version_no = (
           SELECT MAX(boq_version_no) FROM tvastar.store_boq_line WHERE store_id = $1::bigint
         )`,
      [blob.store_id],
    );
    boqLines = bl.rows;
  }
  if (kind === 9378) {
    const rp = await tx.query<{ role_code: number; alias: string; scope_kind_code: number }>(
      `SELECT rp.role_code, sc.alias, rp.scope_kind_code
       FROM tvastar.role_policy rp
       JOIN tvastar.state_codes sc ON sc.code = rp.role_code
       WHERE sc.active = true`,
    );
    activeRoles = rp.rows.map((r) => ({
      role_code: Number(r.role_code),
      alias: r.alias,
      active: true,
      is_outside: Number(r.scope_kind_code) === 9886 || Number(r.scope_kind_code) === 9887,
    }));
  }
  if (kind === 9379) {
    const zones = await tx.query<{ zone_code: string }>(
      `SELECT zone_code FROM tvastar.zone WHERE active = true`,
    );
    const cities = await tx.query<{ city_code: string }>(
      `SELECT city_code FROM tvastar.city WHERE active = true`,
    );
    knownZoneCodes = new Set(zones.rows.map((r) => r.zone_code));
    knownCityCodes = new Set(cities.rows.map((r) => r.city_code));
  }
  return {
    expectedStoreHint,
    storeCarpetAreaSqft,
    knownItemCodes,
    boqLines,
    activeRoles,
    knownZoneCodes,
    knownCityCodes,
  };
}

export function registerParseRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.post('/api/v1/parsed-documents', async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(CreateBodySchema, req.body ?? {});
    const loaded = await withAuthenticatedRead(
      req,
      reply,
      { pool: deps.pool, action: CREATE_ACTIONS },
      async (tx, identity) => {
        const blobRes = await tx.query<FileBlobRow>(
          `SELECT
             id::text AS id,
             sha256,
             mime,
             size_bytes::text AS size_bytes,
             original_filename,
             store_id::text AS store_id,
             city_id::text AS city_id,
             is_commercial,
             vendor_company_id::text AS vendor_company_id
           FROM tvastar.file_blob
           WHERE id = $1::uuid`,
          [body.file_id],
        );
        const blob = blobRes.rows[0];
        if (!blob) throw new AppError('NOT_FOUND', 'Uploaded file not found.');
        if (body.store_id !== undefined && body.store_id !== blob.store_id) {
          throw new AppError('VALIDATION_FAILED', 'store_id does not match the uploaded file.', {
            details: { field_errors: [{ field: 'store_id', reason: 'store_mismatch' }] },
          });
        }
        const lookups = await loadParseContext(tx, blob, body);
        return { blob, lookups, identity };
      },
    );

    let bytes: Buffer;
    try {
      bytes = await deps.objectStore.getCommittedBuffer(
        loaded.blob.sha256,
        Number(loaded.blob.size_bytes),
      );
    } catch (err) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Committed file bytes are not available.', {
        cause: err,
      });
    }

    let otherStores: StoreHint[] | undefined;
    if (body.document_kind_code === 9318 && loaded.blob.store_id !== null) {
      otherStores = await withWorkerTx(deps.pool, { commercial: false }, async (wtx) => {
        const res = await wtx.query<{
          store_code: string | null;
          name: string;
          property_ref: string;
        }>(
          `SELECT store_code, name, property_ref FROM tvastar.store WHERE id <> $1::bigint`,
          [loaded.blob.store_id],
        );
        return res.rows.map((r) => ({
          storeCode: r.store_code,
          storeName: r.name,
          propertyRef: r.property_ref,
        }));
      });
    }

    const outcome = await prepareParseExecution(bytes, {
      documentKindCode: body.document_kind_code,
      mime: loaded.blob.mime,
      filename: loaded.blob.original_filename,
      storeId: loaded.blob.store_id,
      masterListNo: body.master_list_no,
      boqStage: body.boq_stage,
      carryoverKind: body.carryover_kind,
      expectedStoreHint: loaded.lookups.expectedStoreHint,
      otherStores,
      storeCarpetAreaSqft: loaded.lookups.storeCarpetAreaSqft,
      knownItemCodes: loaded.lookups.knownItemCodes,
      boqLines: loaded.lookups.boqLines,
      activeRoles: loaded.lookups.activeRoles,
      knownZoneCodes: loaded.lookups.knownZoneCodes,
      knownCityCodes: loaded.lookups.knownCityCodes,
      callerCommercialAllowed: loaded.identity.commercialAllowed,
    });

    if (outcome.kind === 'cross_store_rejected') {
      await withRlsTx(deps.pool, loaded.identity, async (atx) => {
        await recordAuditEvent(atx, {
          storeId: loaded.blob.store_id,
          actorUserId: loaded.identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9915,
          subjectTable: 'file_blob',
          subjectId: loaded.blob.id,
          delta: {
            reason_code: 'cross_store_workbook_refused',
            after: { document_kind_code: body.document_kind_code },
          },
        });
      }).catch(() => undefined);
      throw new AppError('CROSS_STORE_WORKBOOK', outcome.rejection.message, {
        details: {
          cross_store: {
            sheet_name: outcome.rejection.sheetName,
            found_store_label: outcome.rejection.foundStoreLabel,
            expected_store_label: outcome.rejection.expectedStoreLabel,
          },
        },
      });
    }

    const kindForces =
      ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(body.document_kind_code) || outcome.forcesCommercial;
    const commercialContent = loaded.blob.is_commercial || kindForces;
    if (commercialContent) assertCommercialCaller(loaded.identity);
    if (kindForces && !loaded.blob.is_commercial) {
      throw new AppError('VALIDATION_FAILED', 'This file is not stored as a commercial document.', {
        details: { field_errors: [{ field: 'file_id', reason: 'commercial_blob_required' }] },
      });
    }

    if (outcome.rowImages.length > 0) {
      await promotePreparedRowImages(deps.objectStore, outcome.rowImages);
    }

    const httpStatus = outcome.statusCode === PARSED_DOCUMENT_STATUS.QUEUED ? 202 : 201;
    return withAuthenticatedWrite(
      req,
      reply,
      {
        pool: deps.pool,
        action: CREATE_ACTIONS,
        routePath: '/api/v1/parsed-documents',
        status: httpStatus,
        idempotencyBody: body,
      },
      async (tx, identity) => {
        const doc: PersistedParsedDocument = await persistPreparedParse(tx, {
          prepared: outcome,
          fileId: loaded.blob.id,
          storeId: loaded.blob.store_id,
          cityId: loaded.blob.city_id,
          documentKindCode: body.document_kind_code as CodeInt,
          isCommercial: loaded.blob.is_commercial,
          vendorCompanyId: loaded.blob.vendor_company_id,
          actorUserId: identity.userId,
          bedrockHaikuProfileArn: deps.bedrockHaikuProfileArn,
          bedrockSonnetProfileArn: deps.bedrockSonnetProfileArn,
        });
        const now = new Date();
        const auditEventId = await recordAuditEvent(tx, {
          storeId: doc.store_id,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
          subjectTable: 'parsed_document',
          subjectId: doc.id,
          fromCode: 0,
          toCode: doc.status_code,
          delta: {
            reason_code:
              doc.status_code === PARSED_DOCUMENT_STATUS.QUEUED ? 'parse_queued' : 'parse_extracted',
            row_count: countExtractedRows(doc.extracted_json),
            after: {
              status_code: doc.status_code,
              parser_kind_code: doc.parser_kind_code,
            },
          },
          effectiveAt: now,
        });
        return replyWrite(
          req,
          reply,
          doc,
          receiptFor(auditEventId, doc.version, now),
          { status: httpStatus, serverTime: now },
        );
      },
    );
  });

  app.get('/api/v1/parsed-documents/:docId', async (req: FastifyRequest, reply: FastifyReply) => {
    const { docId } = parseStrict(DocIdParamSchema, req.params);
    return withAuthenticatedRead(
      req,
      reply,
      { pool: deps.pool, allowAnyAuthenticated: true },
      async (tx, identity) => {
        const res = await tx.query<{
          id: string;
          file_id: string;
          document_kind_code: number | string;
          document_kind_alias: string;
          is_commercial: boolean;
          parser_kind_code: number | string;
          parser_kind_alias: string;
          ai_run_id: string | null;
          status_code: number | string;
          status_alias: string;
          version: number | string;
          error_text: string | null;
          extracted_json: unknown;
          ai_status_code: number | string | null;
        }>(
          `SELECT
             pd.id::text AS id,
             pd.file_id::text AS file_id,
             pd.document_kind_code,
             dk.alias AS document_kind_alias,
             pd.is_commercial,
             pd.parser_kind_code,
             pk.alias AS parser_kind_alias,
             pd.ai_run_id::text AS ai_run_id,
             pd.status_code,
             sk.alias AS status_alias,
             pd.version,
             pd.error_text,
             pd.extracted_json,
             ar.status_code AS ai_status_code
           FROM tvastar.parsed_document pd
           JOIN tvastar.state_codes dk ON dk.code = pd.document_kind_code
           JOIN tvastar.state_codes pk ON pk.code = pd.parser_kind_code
           JOIN tvastar.state_codes sk ON sk.code = pd.status_code
           LEFT JOIN tvastar.ai_run ar ON ar.id = pd.ai_run_id
           WHERE pd.id = $1::bigint`,
          [docId],
        );
        const row = res.rows[0];
        if (!row) throw new AppError('NOT_FOUND', 'Parsed document not found.');
        if (row.is_commercial) assertCommercialCaller(identity);
        const version = Number(row.version);
        const etag = `W/"v${version}"`;
        const inm = req.headers['if-none-match'];
        const inmRaw = Array.isArray(inm) ? inm.join(',') : inm;
        if (inmRaw?.split(',').some((part) => part.trim() === etag)) {
          reply.header('ETag', etag);
          reply.code(304);
          return reply.send();
        }
        const data = previewFromRow({
          id: row.id,
          file_id: row.file_id,
          document_kind_code: Number(row.document_kind_code),
          document_kind_alias: row.document_kind_alias,
          parser_kind_code: Number(row.parser_kind_code) as 9810 | 9820 | 9830,
          parser_kind_alias: row.parser_kind_alias,
          ai_run_id: row.ai_run_id,
          status_code: Number(row.status_code) as 8710 | 8720 | 8730 | 8740,
          status_alias: row.status_alias,
          version,
          error_text: row.error_text,
          extracted_json: isRecord(row.extracted_json) ? row.extracted_json : {},
          ai_budget_paused: Number(row.ai_status_code) === AI_RUN_STATUS.BUDGET_HARD_STOP,
        });
        return replySuccess(req, reply, data, { etag });
      },
    );
  });

  app.post('/api/v1/parsed-documents/:docId/confirm', async (req, reply) => {
    const { docId } = parseStrict(DocIdParamSchema, req.params);
    const body = parseStrict(ConfirmBodySchema, req.body ?? {});
    if (body.parsed_document_id !== docId) {
      throw new AppError('VALIDATION_FAILED', 'parsed_document_id does not match the path.', {
        details: { field_errors: [{ field: 'parsed_document_id', reason: 'path_mismatch' }] },
      });
    }
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return withAuthenticatedWrite(
      req,
      reply,
      {
        pool: deps.pool,
        action: CONFIRM_ACTIONS,
        routePath: `/api/v1/parsed-documents/${docId}/confirm`,
        idempotencyBody: { ...body, expected_version: expectedVersion },
      },
      async (tx, identity) => {
        const doc = await loadLockedDocument(tx, docId);
        if (doc.version !== expectedVersion) {
          throw buildVersionConflictError({
            currentVersion: doc.version,
            currentStatusCode: doc.status_code,
            currentStatusAlias: await fetchStateAlias(tx, doc.status_code),
          });
        }
        if (
          doc.status_code !== PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION &&
          doc.status_code !== PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH
        ) {
          throw new AppError('ILLEGAL_TRANSITION', 'Only a parsed or failed document can be confirmed.', {
            details: {
              conflict: {
                current_version: doc.version,
                current_status_code: doc.status_code,
                current_status_alias: await fetchStateAlias(tx, doc.status_code),
                allowed_to_codes: [],
                updated_at_utc: null,
                updated_by_name: null,
              },
            },
          });
        }
        if (doc.is_commercial) assertCommercialCaller(identity);
        const now = new Date();
        const lines = collectConfirmLines(body, doc.extracted_json).map((line) => ({
          ...line,
          extra_fields_json: lineExtra(line),
        }));
        if (
          (doc.document_kind_code === 9311 || doc.document_kind_code === 9312) &&
          lines.length === 0
        ) {
          throw new AppError('VALIDATION_FAILED', 'No lines available to confirm.', {
            details: { field_errors: [{ field: 'lines', reason: 'no_data_rows' }] },
          });
        }
        let auditEventId: string;
        try {
          const tr = await executeStateTransition(tx, {
            fromCode: doc.status_code,
            toCode: PARSED_DOCUMENT_STATUS.CONFIRMED,
            roleCodes: identity.roleCodes,
            subjectTable: 'parsed_document',
            subjectId: doc.id,
            storeId: doc.store_id,
            actorUserId: identity.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: 9917,
            effectiveAt: now,
            guardContext: {
              flags: {
                human_confirms_parsed_values:
                  doc.status_code === PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
                human_confirms_manual_values:
                  doc.status_code === PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
              },
            },
            delta: {
              reason_code: 'parse_confirmed',
              row_count: lines.length,
              before: { status_code: doc.status_code },
              after: { status_code: PARSED_DOCUMENT_STATUS.CONFIRMED, document_kind_code: doc.document_kind_code },
            },
          });
          auditEventId = tr.auditEventId;
        } catch (err) {
          const alias = await fetchStateAlias(tx, doc.status_code);
          const allowed = await fetchAllowedNextCodes(tx, doc.status_code, identity.roleCodes);
          mapTransitionErrorToAppError(err, {
            subjectTable: 'parsed_document',
            subjectId: doc.id,
            currentVersion: doc.version,
            currentStatusCode: doc.status_code,
            currentStatusAlias: alias,
            allowedToCodes: allowed,
          });
        }
        const keeper =
          identity.roleCodes.find((code) => code >= 9001 && code <= 9099) ?? ROLE_CODE.PM;
        let upserted = 0;
        if (doc.document_kind_code === 9311) {
          const start =
            body.effective_from_ist ||
            readIsoDate(doc.extracted_json['start_date']) ||
            indiaDateFromInstant(now);
          upserted = await persistRateCard(tx, doc, lines, identity.userId, body.change_reason, start);
        } else if (doc.document_kind_code === 9312) {
          upserted = await persistTemplateBoq(
            tx,
            doc,
            lines,
            identity.userId,
            keeper,
            body.change_reason,
            body.effective_from_ist,
          );
        } else if (doc.document_kind_code === 9318) {
          await persistStoreBoq(tx, doc, lines);
        }
        const mergedExtracted = {
          ...doc.extracted_json,
          extra_fields_json: docExtra(body),
          rows: lines,
        };
        const upd = await tx.query<{ version: number | string; confirmed_at: Date | string }>(
          `UPDATE tvastar.parsed_document
           SET status_code = $2::smallint,
               confirmed_by = $3::bigint,
               confirmed_at = $4::timestamptz,
               extracted_json = $5::jsonb,
               error_text = NULL,
               version = version + 1
           WHERE id = $1::bigint
           RETURNING version, confirmed_at`,
          [doc.id, PARSED_DOCUMENT_STATUS.CONFIRMED, identity.userId, now.toISOString(), JSON.stringify(mergedExtracted)],
        );
        const nextVersion = Number(upd.rows[0]?.version ?? doc.version + 1);
        return replyWrite(
          req,
          reply,
          {
            id: doc.id,
            status_code: PARSED_DOCUMENT_STATUS.CONFIRMED,
            status_alias: await fetchStateAlias(tx, PARSED_DOCUMENT_STATUS.CONFIRMED),
            document_kind_code: doc.document_kind_code,
            upserted_item_count: upserted,
            version: nextVersion,
          },
          receiptFor(auditEventId, nextVersion, now),
          { serverTime: now },
        );
      },
    );
  });

  app.post('/api/v1/parsed-documents/:docId/transitions', async (req, reply) => {
    const { docId } = parseStrict(DocIdParamSchema, req.params);
    const body = parseStrict(TransitionBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return withAuthenticatedWrite(
      req,
      reply,
      {
        pool: deps.pool,
        action: 'parsed_doc.confirm',
        routePath: `/api/v1/parsed-documents/${docId}/transitions`,
        status: 202,
        idempotencyBody: { to_code: body.to_code, expected_version: expectedVersion },
      },
      async (tx, identity) => {
        const doc = await loadLockedDocument(tx, docId);
        if (doc.version !== expectedVersion) {
          throw buildVersionConflictError({
            currentVersion: doc.version,
            currentStatusCode: doc.status_code,
            currentStatusAlias: await fetchStateAlias(tx, doc.status_code),
          });
        }
        if (doc.is_commercial) assertCommercialCaller(identity);
        const now = new Date();
        let auditEventId: string;
        try {
          const tr = await executeStateTransition(tx, {
            fromCode: doc.status_code,
            toCode: PARSED_DOCUMENT_STATUS.QUEUED,
            roleCodes: identity.roleCodes,
            subjectTable: 'parsed_document',
            subjectId: doc.id,
            storeId: doc.store_id,
            actorUserId: identity.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
            effectiveAt: body.effective_at_utc ? new Date(body.effective_at_utc) : now,
            delta: {
              reason_code: 'retry_parse_requested',
              before: { status_code: doc.status_code },
              after: { status_code: PARSED_DOCUMENT_STATUS.QUEUED, parser_kind_code: doc.parser_kind_code },
            },
          });
          auditEventId = tr.auditEventId;
        } catch (err) {
          const alias = await fetchStateAlias(tx, doc.status_code);
          const allowed = await fetchAllowedNextCodes(tx, doc.status_code, identity.roleCodes);
          mapTransitionErrorToAppError(err, {
            subjectTable: 'parsed_document',
            subjectId: doc.id,
            currentVersion: doc.version,
            currentStatusCode: doc.status_code,
            currentStatusAlias: alias,
            allowedToCodes: allowed,
          });
        }

        let aiRunId = doc.ai_run_id;
        if (
          doc.parser_kind_code === PARSER_KIND.BEDROCK_HAIKU ||
          doc.parser_kind_code === PARSER_KIND.BEDROCK_SONNET
        ) {
          let featureKind: CodeInt = resolveTrackBFeatureKindCode(doc.document_kind_code);
          if (doc.ai_run_id !== null) {
            const prev = await tx.query<{ feature_kind_code: number | string }>(
              `SELECT feature_kind_code FROM tvastar.ai_run WHERE id = $1::bigint`,
              [doc.ai_run_id],
            );
            if (Number(prev.rows[0]?.feature_kind_code) === AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK) {
              featureKind = AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK;
            }
          }
          const profileArn =
            doc.parser_kind_code === PARSER_KIND.BEDROCK_SONNET
              ? (deps.bedrockSonnetProfileArn ??
                process.env['BEDROCK_SONNET_PROFILE_ARN'] ??
                DEFAULT_SONNET_PROFILE_ARN)
              : (deps.bedrockHaikuProfileArn ??
                process.env['BEDROCK_HAIKU_PROFILE_ARN'] ??
                DEFAULT_HAIKU_PROFILE_ARN);
          const aiIns = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.ai_run (
               store_id, feature_kind_code, bedrock_profile_arn, prompt_version,
               status_code, compared_against_json, raw_response_json, error_text, created_by, started_at
             )
             VALUES (
               $1::bigint, $2::smallint, $3::text, $4::text,
               $5::smallint, $6::jsonb, '{}'::jsonb, NULL, $7::bigint, $8::timestamptz
             )
             RETURNING id::text AS id`,
            [
              doc.store_id,
              featureKind,
              profileArn,
              DEFAULT_PROMPT_VERSION,
              AI_RUN_STATUS.RUNNING,
              JSON.stringify({ document_kind_code: doc.document_kind_code }),
              identity.userId,
              now.toISOString(),
            ],
          );
          aiRunId = aiIns.rows[0]?.id ?? null;
          if (aiRunId === null) throw new AppError('INTERNAL_ERROR', 'Failed to queue a retry AI run.');
        }

        const upd = await tx.query<{ version: number | string }>(
          `UPDATE tvastar.parsed_document
           SET status_code = $2::smallint,
               ai_run_id = $3::bigint,
               error_text = NULL,
               version = version + 1
           WHERE id = $1::bigint
           RETURNING version`,
          [doc.id, PARSED_DOCUMENT_STATUS.QUEUED, aiRunId],
        );
        const nextVersion = Number(upd.rows[0]?.version ?? doc.version + 1);
        return replyWrite(
          req,
          reply,
          {
            id: doc.id,
            status_code: PARSED_DOCUMENT_STATUS.QUEUED,
            status_alias: await fetchStateAlias(tx, PARSED_DOCUMENT_STATUS.QUEUED),
            parser_kind_code: doc.parser_kind_code,
            ai_run_id: aiRunId,
            version: nextVersion,
          },
          receiptFor(auditEventId, nextVersion, now),
          { status: 202, serverTime: now },
        );
      },
    );
  });
}
