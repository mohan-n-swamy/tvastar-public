// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import {
  AppError,
  CPO_ENTITLEMENT_HOURS,
  OCC_MAX_SCHEDULE_DAYS,
  OCC_QUALITY_STAGE_DAYS,
  ROLE_CODE,
  UNIT_CODE_INR_EACH,
  UNIT_CODE_INR_SQFT,
  isServicingFaultName,
  normalizeItemCodeKey,
  parseMasterListWorkbook,
  sniffMime,
  type FieldError,
  type ParseMasterListOptions,
  type ParseMasterListOutput,
} from '@tvastar/core';
import { BigIntIdSchema, IsoDateSchema, UuidV7Schema } from '@tvastar/contracts';
import { AUDIT_ORIGIN_CODE, recordAuditEvent } from '@tvastar/db';
import { replySuccess } from '../../http/error-handler.js';
import {
  ALLOWED_REVIEW_SOURCE_LINKS,
  MASTER_CATALOGUE_MANIFEST,
  assertKeeperRole,
  assertSettingsReader,
  autoUpsertCatalogueItems,
  buildXlsxTemplateBuffer,
  closeOpenTasksByStepKey,
  collectExtraColumns,
  executeSettingsWrite,
  findActiveUsersByRole,
  getPgErrorCode,
  insertMasterVersionWithSameDayGuard,
  loadActiveMasterVersion,
  makeWriteReceipt,
  openSettingsTask,
  resolveCaller,
  sanitizeExtraFields,
  toIsoDate,
  toUtcIso,
  withSettingsReadTx,
  type MasterVersionSummary,
  type SettingsAuthenticatedCaller,
  type SettingsRouteDeps,
  type XlsxTemplateSheetSpec,
} from './settings-helpers.js';

const RETIRED_LIST_MESSAGE =
  'Screen retired under DM-W428. Tvastar never generates, numbers, issues, or sends purchase orders. Upload item-wise external PO Excel files on Procurement tracker.';

const COMMERCIAL_HIDDEN =
  'Commercial rate cards and past BOQ benchmarks are hidden for your role.';

const LAYOUT_HINT =
  'Headers did not match the standard template. Upload that template, or submit manual_rows on confirm.';

const ScheduleMetaSchema = z.object({
  is_occ_store: z.boolean(),
  project_type_code: z.number().int(),
  max_duration_days: z.number().int().positive(),
  quality_stage_days: z.array(z.number().int()).length(5),
});

type ScheduleMeta = z.infer<typeof ScheduleMetaSchema>;

const ListMetaSchema = z.object({
  is_occ_store: z.boolean().optional(),
  project_type_code: z.number().int().optional(),
  max_duration_days: z.number().int().positive().optional(),
  quality_stage_days: z.array(z.number().int()).length(5).optional(),
  nominal_sqft: z.union([z.literal(100), z.literal(200), z.literal(300)]).optional(),
}).strict();

const ParseBodySchema = z.object({
  file_id: UuidV7Schema,
  secondary_file_id: UuidV7Schema.optional(),
  filename: z.string().trim().max(180).optional(),
  list_meta: ListMetaSchema.optional(),
}).strict();

const ConfirmBodySchema = z.object({
  parsed_document_id: BigIntIdSchema,
  expected_version: z.number().int().positive(),
  change_reason: z.string().trim().min(3).max(500),
  effective_from_ist: IsoDateSchema,
  allow_same_day_supersede: z.boolean().optional(),
  manual_rows: z.array(z.record(z.string(), z.unknown())).max(5000).optional(),
  document_rows: z.array(z.record(z.string(), z.unknown())).max(5000).optional(),
  list_meta: ListMetaSchema.optional(),
}).strict();

type ConfirmBody = z.infer<typeof ConfirmBodySchema>;

const PageQuerySchema = z.object({
  cursor: z.string().regex(/^\d+$/).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  version_id: BigIntIdSchema.optional(),
  q: z.string().trim().max(80).optional(),
  sub_key: z.string().trim().max(40).optional(),
});

type PageQuery = z.infer<typeof PageQuerySchema>;

interface FileListEntry {
  readonly listNo: number;
  readonly title: string;
  readonly screenId: string;
  readonly keeperRoleCode: number;
  readonly kindCode: number;
  readonly subKey: string;
  readonly isCommercial: boolean;
}

interface Draft {
  readonly rows: Record<string, unknown>[];
  readonly documentRows: Record<string, unknown>[];
  readonly extraColumns: string[];
  readonly newItemCodes: string[];
  readonly documentKind: number;
  readonly schedule: ScheduleMeta | null;
}

interface BlobRow {
  readonly id: string;
  readonly sha256: string;
  readonly size_bytes: number;
  readonly original_filename: string;
  readonly store_id: string | null;
  readonly city_id: string | null;
  readonly is_commercial: boolean;
  readonly vendor_company_id: string | null;
}

interface ChecklistItemDraft {
  readonly itemCode: string;
  readonly section: string;
  readonly prompt: string;
  readonly zone: string | null;
  readonly severity: number | null;
  readonly isCritical: boolean;
  readonly isBlocker: boolean;
  readonly requiresPhoto: boolean;
  readonly filledBy: string;
  readonly howTo: Record<string, string | number | boolean | null> | null;
  readonly extra: string;
  readonly sortOrder: number;
}

interface ChecklistTemplateDraft {
  readonly key: string;
  readonly kind: 9501 | 9502;
  readonly owner: number;
  readonly stage: string;
  readonly items: ChecklistItemDraft[];
}

function routePath(req: FastifyRequest): string {
  const raw = req.url ?? '';
  const q = raw.indexOf('?');
  return q === -1 ? raw : raw.slice(0, q);
}

function validationFailed(message: string, fieldErrors: FieldError[]): never {
  throw new AppError('VALIDATION_FAILED', message, { details: { field_errors: fieldErrors } });
}

function finish(errors: FieldError[], message: string): void {
  if (errors.length > 0) validationFailed(message, errors.slice(0, 50));
}

function rethrowPg(err: unknown): never {
  if (err instanceof AppError) throw err;
  const code = getPgErrorCode(err);
  if (code === '23505') {
    throw new AppError('DUPLICATE_CONFLICT', 'This save conflicts with an existing row.');
  }
  if (code === '23514' || code === '23503' || code === '22P02') {
    validationFailed('A master-list constraint rejected this save.', [
      { field: 'rows', reason: 'constraint_rejected' },
    ]);
  }
  throw err;
}

function conflict(version: number, statusCode: number) {
  return {
    current_version: version,
    current_status_code: statusCode,
    current_status_alias: null,
    updated_at_utc: null,
    updated_by_name: null,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function asRecords(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  const out: Record<string, unknown>[] = [];
  for (const row of value) {
    if (row !== null && typeof row === 'object' && !Array.isArray(row)) {
      out.push(row as Record<string, unknown>);
    }
  }
  return out;
}

function plainRows(value: unknown): Record<string, unknown>[] {
  return asRecords(JSON.parse(JSON.stringify(value ?? [])) as unknown);
}

function rowNoOf(row: Record<string, unknown>, index: number): number {
  const raw = row.row_no ?? row.row_number;
  return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 ? raw : index + 1;
}

function readStr(row: Record<string, unknown>, key: string, rowNo: number, errors: FieldError[]): string {
  const value = row[key];
  const text = typeof value === 'string'
    ? value.trim()
    : typeof value === 'number' && Number.isFinite(value)
      ? String(value)
      : '';
  if (text === '') errors.push({ row: rowNo, field: key, reason: 'blank_required_cell' });
  return text;
}

function optStr(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  if (typeof value === 'string' && value.trim() !== '') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function readBool(row: Record<string, unknown>, key: string): boolean {
  const value = row[key];
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') return /^(1|true|yes|y)$/i.test(value.trim());
  return false;
}

function readInt(
  row: Record<string, unknown>,
  key: string,
  rowNo: number,
  errors: FieldError[],
  bounds: { readonly required: boolean; readonly min?: number; readonly max?: number },
): number | null {
  const value = row[key];
  if (value === undefined || value === null || value === '') {
    if (bounds.required) errors.push({ row: rowNo, field: key, reason: 'blank_required_cell' });
    return null;
  }
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isInteger(n) || (bounds.min !== undefined && n < bounds.min) || (bounds.max !== undefined && n > bounds.max)) {
    errors.push({ row: rowNo, field: key, reason: 'invalid_integer' });
    return null;
  }
  return n;
}

function extraJson(row: Record<string, unknown>): string {
  return JSON.stringify(sanitizeExtraFields(row.extra_fields_json ?? {}));
}

function likeParam(q: string | undefined): string | null {
  if (q === undefined || q.trim() === '') return null;
  return `%${q.trim().replace(/[%_]/g, '')}%`;
}

function pageWindow(query: PageQuery): { offset: number; limit: number } {
  return { offset: query.cursor === undefined ? 0 : Number(query.cursor), limit: query.limit ?? 50 };
}

function fileListEntry(listNo: number): FileListEntry {
  // List 6 is retired before any database call (DM-W428).
  if (listNo === 6) throw new AppError('NOT_FOUND', RETIRED_LIST_MESSAGE);
  const found = MASTER_CATALOGUE_MANIFEST.find((entry) => entry.kind === 'file_list' && entry.list_no === listNo);
  if (found === undefined || found.list_no === null) {
    throw new AppError('NOT_FOUND', `Unknown master list ${listNo}.`);
  }
  return {
    listNo: found.list_no,
    title: found.title,
    screenId: found.screen_id,
    keeperRoleCode: found.keeper_role_code,
    kindCode: found.kind_code,
    subKey: found.sub_key,
    isCommercial: found.is_commercial,
  };
}

function listNoFrom(req: FastifyRequest): number {
  return z.object({ listNo: z.coerce.number().int() }).parse(req.params).listNo;
}

function assertCommercial(entry: FileListEntry, caller: SettingsAuthenticatedCaller): void {
  if (entry.isCommercial && !caller.scope.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', COMMERCIAL_HIDDEN);
  }
}

function documentKindFor(listNo: number): number {
  if (listNo === 12) return 9311;
  if (listNo === 13) return 9312;
  if (listNo === 15) return 9313;
  if (listNo === 16) return 9314;
  if (listNo === 56) return 9315;
  if (listNo === 61 || listNo === 63) return 9369;
  if (listNo === 62) return 9380;
  if ([1, 2, 3, 10, 17, 20, 21, 22, 23].includes(listNo)) return 9316;
  return 9375;
}

function scheduleSubKey(entry: FileListEntry, raw: string | undefined): string {
  if (entry.listNo !== 16) return entry.subKey;
  if (raw === undefined || raw === '') return '';
  if (!/^project_type:[0-9]{4}$/.test(raw)) {
    validationFailed('Schedule sub_key must be empty or project_type:<code>.', [
      { field: 'sub_key', reason: 'invalid_sub_key' },
    ]);
  }
  return raw;
}

function requireObjectStore(deps: SettingsRouteDeps): NonNullable<SettingsRouteDeps['objectStore']> {
  if (deps.objectStore === undefined) {
    throw new AppError('STORAGE_UNAVAILABLE', 'Object storage is not configured.');
  }
  return deps.objectStore;
}

function templateSheets(listNo: number): XlsxTemplateSheetSpec[] {
  const one = (name: string, headers: readonly string[]): XlsxTemplateSheetSpec[] => [{ name, headers }];
  if (listNo === 1) {
    return [
      { name: 'Part A', headers: ['id', 'section', 'question', 'photo_needed', 'blocker'] },
      { name: 'Documents', headers: ['id', 'document_name', 'who_brings', 'when_needed'] },
    ];
  }
  if (listNo === 2) return one('TDD B', ['id', 'section', 'item', 'type', 'is_critical', 'pass_rule']);
  if (listNo === 3) return one('TDD C', ['id', 'part', 'field', 'filled_by', 'notes']);
  if (listNo === 9) return one('SDR', ['field', 'value']);
  if (listNo === 10) return one('3D checks', ['checklist_name', 'item_no', 'check_text', 'checked_by', 'must_pass', 'notes']);
  if (listNo === 12) {
    return one('Rates', ['vendor_name', 'city_code', 'item_code', 'trade', 'specification', 'unit', 'rate', 'tax_bp', 'start_date', 'end_date']);
  }
  if (listNo === 13) {
    return one('Template BOQ', ['nominal_sqft', 'package_code', 'work_category', 'item_code', 'title', 'specification', 'unit', 'default_qty', 'scaling_kind_code', 'size_spec', 'finish_spec', 'where_to_buy']);
  }
  if (listNo === 15) {
    return one('Past BOQ', ['city_code', 'reference_store_name', 'carpet_area_sqft', 'package_code', 'item_code', 'specification', 'unit', 'quantity', 'rate_paise', 'total_paise', 'vendor_name']);
  }
  if (listNo === 16) {
    return one('Schedule', ['activity_code', 'phase', 'title', 'responsible_role_code', 'start_day', 'end_day', 'quality_stage_no', 'depends_on']);
  }
  if (listNo === 17) return one('Quality', ['id', 'stage_no', 'check_text', 'pass_when', 'how_to_check', 'tools_needed', 'requires_photo']);
  if (listNo === 20 || listNo === 21) {
    return one('Takeover', ['item_id', 'section', 'element', 'standard_to_pass', 'how_to_check', 'severity_code', 'is_critical', 'photo_instruction']);
  }
  if (listNo === 22) return one('Section K', ['item_code', 'licence_name', 'authority_or_scope', 'blocks_go_live', 'proof_required']);
  if (listNo === 23) return one('FM visit', ['item_code', 'zone', 'check_text', 'standard_to_pass', 'photo_kind', 'photo_instruction', 'reading_to_record', 'severity_code']);
  if (listNo === 33) return one('Vendors', ['vendor_name', 'kind_code', 'trade_po_type_codes', 'city_codes', 'person_name', 'person_email', 'active']);
  if (listNo === 42) return one('Handover', ['slot_name', 'supplier_role_code', 'template_file', 'version_label', 'effective_from_ist']);
  if (listNo === 43) return one('Review', ['section_name', 'source_link', 'version_label', 'effective_from_ist']);
  if (listNo === 55) return one('Cities', ['city_name', 'city_code', 'zone_code', 'active']);
  if (listNo === 56) return one('Catalogue', ['item_code', 'default_po_type_code', 'unit', 'specification', 'active']);
  if (listNo === 61) {
    // Header names are the ones the deterministic List 61 parser recognises (C01 SPEC_61), so a filled template parses as 8720.
    return one('Policy Matrix', [
      'Rule Code', 'Location', 'Department', 'Component', 'Failure', 'Impact', 'Extent',
      'Severity', 'Entitlement', 'Entitlement Hours', 'Restoration Hours', 'BIS Standard', 'Reason',
    ]);
  }
  if (listNo === 62) {
    // Header names are the ones the deterministic List 62 parser recognises (C01 SPEC_62).
    return one('Repair Rate Card', [
      'Rate Code', 'City', 'Vendor', 'Trade', 'Component', 'Failure', 'Unit',
      'Repair Rate', 'Ceiling Rate', 'Tax BP',
    ]);
  }
  if (listNo === 63) {
    // `trade` (not `trade_code`) is the header the List 63 parser requires (C01 SPEC_63).
    return one('Ticketing Taxonomy', [
      'trade', 'boq_package_code', 'build_po_type_code', 'asset_category_code',
      'default_zone_3d_code', 'component_name', 'fault_name', 'default_affected_code',
      'site_exclusion_mask', 'active',
    ]);
  }
  return one('Layouts', ['template_sqft', 'file_ref', 'version_label', 'effective_from_ist', 'change_reason']);
}

async function auditMaster(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  mv: MasterVersionSummary,
  rowCount: number,
  reasonCode: string,
): Promise<string> {
  const delta = {
    after: { id: mv.id, kind_code: mv.kind_code, version_no: mv.version_no },
    row_count: rowCount,
    reason_code: reasonCode,
  };
  const auditId = await recordAuditEvent(tx, {
    actorUserId: caller.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9912,
    subjectTable: 'master_version',
    subjectId: mv.id,
    delta,
  });
  await recordAuditEvent(tx, {
    actorUserId: caller.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9917,
    subjectTable: 'master_version',
    subjectId: mv.id,
    delta,
  });
  return auditId;
}

async function insertVersion(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  subKey: string,
  payload: Record<string, unknown> | null,
  rowCount: number,
): Promise<MasterVersionSummary> {
  try {
    return await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: entry.kindCode,
      subKey,
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: payload,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount,
    });
  } catch (err) {
    rethrowPg(err);
  }
}

async function loadBlob(tx: PoolClient, fileId: string, entry: FileListEntry, caller: SettingsAuthenticatedCaller): Promise<BlobRow> {
  const res = await tx.query<{
    id: string;
    sha256: string;
    size_bytes: string | number;
    original_filename: string;
    store_id: string | null;
    city_id: string | null;
    is_commercial: boolean;
    vendor_company_id: string | null;
  }>(
    `SELECT id::text AS id, sha256, size_bytes, original_filename,
            store_id::text AS store_id, city_id::text AS city_id,
            is_commercial, vendor_company_id::text AS vendor_company_id
     FROM tvastar.file_blob WHERE id = $1::uuid`,
    [fileId],
  );
  const blob = res.rows[0];
  if (blob === undefined) throw new AppError('NOT_FOUND', 'Uploaded file was not found.');
  if (entry.isCommercial && !blob.is_commercial) {
    validationFailed('This master list requires a commercial file.', [{ field: 'file_id', reason: 'commercial_file_required' }]);
  }
  if (!entry.isCommercial && blob.is_commercial) {
    validationFailed('This master list refuses a commercial file.', [{ field: 'file_id', reason: 'commercial_file_refused' }]);
  }
  if (entry.isCommercial && blob.city_id === null && !caller.scope.scopeAll) {
    validationFailed('Upload the commercial file against a city in your scope.', [{ field: 'file_id', reason: 'city_scope_required' }]);
  }
  return { ...blob, size_bytes: Number(blob.size_bytes) };
}

function draftFromParse(output: ParseMasterListOutput): Draft | 'fallback' {
  if (output.status === 'needs_ai_layout_fallback') return 'fallback';
  if (output.status === 'validation_failed') {
    if (output.errorCode === 'RETIRED_CODE') throw new AppError('RETIRED_CODE', output.message);
    throw new AppError('VALIDATION_FAILED', output.message, { details: { field_errors: output.field_errors } });
  }
  if (output.status === 'rejected') {
    if (output.errorCode === 'RETIRED_CODE') throw new AppError('RETIRED_CODE', output.message);
    throw new AppError('NOT_FOUND', output.message);
  }
  if ('listNo' in output) {
    // Lists 61/62/63 parse results carry neither document_rows nor newItemCodes (C01 contract).
    const loose = output as { document_rows?: unknown; newItemCodes?: readonly string[] };
    return {
      rows: plainRows(output.rows),
      documentRows: plainRows(loose.document_rows ?? []),
      extraColumns: [...output.extra_columns],
      newItemCodes: [...(loose.newItemCodes ?? [])],
      documentKind: output.documentKindCode,
      schedule: null,
    };
  }
  if ('items' in output) {
    return {
      rows: plainRows(output.items),
      documentRows: [],
      extraColumns: output.extra_columns,
      newItemCodes: [],
      documentKind: output.documentKindCode,
      schedule: {
        is_occ_store: output.is_occ_store,
        project_type_code: output.project_type_code,
        max_duration_days: output.max_duration_days,
        quality_stage_days: [...output.quality_stage_days],
      },
    };
  }
  return {
    rows: plainRows(output.rows),
    documentRows: [],
    extraColumns: output.extra_columns,
    newItemCodes: output.newItemCodes,
    documentKind: output.documentKindCode,
    schedule: null,
  };
}

async function parserOptions(
  tx: PoolClient,
  entry: FileListEntry,
  listMeta: z.infer<typeof ListMetaSchema> | undefined,
  secondary: { bytes: Buffer; filename: string } | null,
): Promise<ParseMasterListOptions> {
  const options: ParseMasterListOptions = {};
  if (secondary !== null) {
    options.secondaryInput = secondary.bytes;
    options.secondaryFilename = secondary.filename;
  }
  if (entry.listNo === 12 || entry.listNo === 13) {
    const known = await tx.query<{ code: string }>(
      `SELECT lower(btrim(item_code)) AS code FROM tvastar.item_catalogue WHERE active = true`,
    );
    options.knownItemCodes = new Set(known.rows.map((row) => row.code));
  }
  if (entry.listNo === 13 && (listMeta?.nominal_sqft === 100 || listMeta?.nominal_sqft === 200 || listMeta?.nominal_sqft === 300)) {
    options.nominalSqft = listMeta.nominal_sqft;
  }
  if (entry.listNo === 16) {
    const schedule = ScheduleMetaSchema.parse(listMeta);
    options.schedule = {
      isOccStore: schedule.is_occ_store,
      projectTypeCode: schedule.project_type_code,
      maxDurationDays: schedule.max_duration_days,
      qualityStageDays: schedule.quality_stage_days,
    };
  }
  if (entry.listNo === 43) options.allowedReviewSourceLinks = ALLOWED_REVIEW_SOURCE_LINKS;
  if (entry.listNo === 33 || entry.listNo === 55) {
    const cities = await tx.query<{ city_code: string }>(`SELECT city_code FROM tvastar.city WHERE active = true`);
    options.knownCityCodes = new Set(cities.rows.map((row) => row.city_code));
  }
  return options;
}

async function insertParsedDocument(
  tx: PoolClient,
  blob: BlobRow,
  documentKind: number,
  statusCode: 8720 | 8740,
  extracted: Record<string, unknown>,
  errorText: string | null,
): Promise<{ id: string; version: number }> {
  const res = await tx.query<{ id: string; version: number }>(
    `INSERT INTO tvastar.parsed_document (
       store_id, city_id, file_id, document_kind_code, is_commercial, vendor_company_id,
       parser_kind_code, ai_run_id, status_code, extracted_json, error_text
     ) VALUES (
       $1::bigint, $2::bigint, $3::uuid, $4::smallint, $5::boolean, $6::bigint,
       9810, NULL, $7::smallint, $8::jsonb, $9::text
     ) RETURNING id::text AS id, version`,
    [
      blob.store_id,
      blob.city_id,
      blob.id,
      documentKind,
      blob.is_commercial,
      blob.vendor_company_id,
      statusCode,
      JSON.stringify(extracted),
      errorText,
    ],
  );
  const row = res.rows[0];
  if (row === undefined) throw new AppError('INTERNAL_ERROR', 'Parsed document was not stored.');
  return row;
}

function occHoldDay(stage: number): number | undefined {
  if (stage < 1 || stage > OCC_QUALITY_STAGE_DAYS.length) return undefined;
  return OCC_QUALITY_STAGE_DAYS[stage - 1];
}

function assertSchedulePayload(schedule: ScheduleMeta, rows: Record<string, unknown>[]): { isOcc: boolean; subKey: string } {
  const isOcc = schedule.is_occ_store || schedule.project_type_code === 9736;
  const errors: FieldError[] = [];
  if (isOcc) {
    if (schedule.max_duration_days > OCC_MAX_SCHEDULE_DAYS) {
      errors.push({ field: 'max_duration_days', reason: 'occ_duration_exceeds_16_days' });
    }
    if (schedule.quality_stage_days.length !== OCC_QUALITY_STAGE_DAYS.length
      || schedule.quality_stage_days.some((day, index) => day !== OCC_QUALITY_STAGE_DAYS[index])) {
      errors.push({ field: 'quality_stage_days', reason: 'invalid_occ_quality_stage_days' });
    }
  } else {
    let prev = 0;
    if (schedule.quality_stage_days.length !== 5) {
      errors.push({ field: 'quality_stage_days', reason: 'invalid_non_occ_quality_stage_days' });
    }
    for (let i = 0; i < schedule.quality_stage_days.length; i += 1) {
      const day = schedule.quality_stage_days[i];
      if (day === undefined || day < 1 || day <= prev || day > schedule.max_duration_days) {
        errors.push({ field: 'quality_stage_days', reason: 'invalid_non_occ_quality_stage_days' });
        break;
      }
      prev = day;
    }
  }
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const endDay = readInt(row, 'end_day', n, errors, { required: true, min: 1, max: 3660 });
    const stage = readInt(row, 'quality_stage_no', n, errors, { required: false, min: 1, max: 5 });
    if (endDay !== null && isOcc && endDay > Math.min(OCC_MAX_SCHEDULE_DAYS, schedule.max_duration_days)) {
      errors.push({ row: n, field: 'end_day', reason: 'occ_duration_exceeds_16_days' });
    }
    if (endDay !== null && !isOcc && endDay > schedule.max_duration_days) {
      errors.push({ row: n, field: 'end_day', reason: 'end_day_exceeds_max_duration' });
    }
    if (stage !== null && endDay !== null) {
      const expected = isOcc ? occHoldDay(stage) : schedule.quality_stage_days[stage - 1];
      if (expected === undefined || endDay !== expected) {
        errors.push({ row: n, field: 'quality_stage_no', reason: 'hold_day_mismatch' });
      }
    }
  }
  finish(errors, 'Schedule rows break the ServiceHub or project-type day rules.');
  return { isOcc, subKey: isOcc ? '' : `project_type:${schedule.project_type_code}` };
}

function checklistTemplates(listNo: number, rows: Record<string, unknown>[], documentRows: Record<string, unknown>[]): ChecklistTemplateDraft[] {
  const errors: FieldError[] = [];
  const item = (
    row: Record<string, unknown>,
    index: number,
    fields: Omit<ChecklistItemDraft, 'extra' | 'sortOrder'>,
  ): ChecklistItemDraft => ({
    ...fields,
    extra: extraJson(row),
    sortOrder: index + 1,
  });
  const build = (key: string, kind: 9501 | 9502, owner: number, stage: string, source: Record<string, unknown>[], map: (row: Record<string, unknown>, index: number) => ChecklistItemDraft): ChecklistTemplateDraft => {
    const seen = new Set<string>();
    const items = source.map((row, index) => {
      const drafted = map(row, index);
      if (drafted.itemCode !== '' && seen.has(drafted.itemCode)) {
        errors.push({ row: rowNoOf(row, index), field: 'item_code', reason: 'duplicate_item_code' });
      }
      seen.add(drafted.itemCode);
      return drafted;
    });
    return { key, kind, owner, stage, items };
  };
  if (listNo === 1) {
    const part = build('tdd_a', 9501, ROLE_CODE.RETAIL_HEAD, '1.2', rows, (row, index) => item(row, index, {
      itemCode: readStr(row, 'id', rowNoOf(row, index), errors),
      section: readStr(row, 'section', rowNoOf(row, index), errors),
      prompt: readStr(row, 'question', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: readBool(row, 'blocker'),
      isBlocker: readBool(row, 'blocker'),
      requiresPhoto: readBool(row, 'photo_needed'),
      filledBy: '',
      howTo: null,
    }));
    const docs = build('tdd_a_docs', 9501, ROLE_CODE.RETAIL_HEAD, '1.2', documentRows, (row, index) => item(row, index, {
      itemCode: readStr(row, 'id', rowNoOf(row, index), errors),
      section: readStr(row, 'who_brings', rowNoOf(row, index), errors),
      prompt: readStr(row, 'document_name', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: false,
      isBlocker: false,
      requiresPhoto: false,
      filledBy: '',
      howTo: { when_needed: optStr(row, 'when_needed') },
    }));
    finish(errors, 'Checklist rows failed validation.');
    if (part.items.length === 0 || docs.items.length === 0) {
      validationFailed('List 1 needs Part A rows and document rows.', [{ field: 'rows', reason: 'no_data_rows' }]);
    }
    return [part, docs];
  }
  const single = (key: string, kind: 9501 | 9502, owner: number, stage: string, map: (row: Record<string, unknown>, index: number) => ChecklistItemDraft): ChecklistTemplateDraft[] => {
    const drafted = build(key, kind, owner, stage, rows, map);
    finish(errors, 'Checklist rows failed validation.');
    if (drafted.items.length === 0) validationFailed('The checklist has no rows.', [{ field: 'rows', reason: 'no_data_rows' }]);
    return [drafted];
  };
  if (listNo === 2) {
    return single('tdd_b', 9501, ROLE_CODE.PROJECT_HEAD, '1.3', (row, index) => item(row, index, {
      itemCode: readStr(row, 'id', rowNoOf(row, index), errors),
      section: readStr(row, 'section', rowNoOf(row, index), errors),
      prompt: readStr(row, 'item', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: readBool(row, 'is_critical'),
      isBlocker: String(row.type ?? '').toUpperCase() === 'BLOCKER',
      requiresPhoto: false,
      filledBy: '',
      howTo: { pass_rule: optStr(row, 'pass_rule'), type: optStr(row, 'type') },
    }));
  }
  if (listNo === 3) {
    return single('tdd_c', 9501, ROLE_CODE.PROJECT_HEAD, '1.4', (row, index) => item(row, index, {
      itemCode: readStr(row, 'id', rowNoOf(row, index), errors),
      section: readStr(row, 'part', rowNoOf(row, index), errors),
      prompt: readStr(row, 'field', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: false,
      isBlocker: false,
      requiresPhoto: false,
      filledBy: optStr(row, 'filled_by') ?? '',
      howTo: { notes: optStr(row, 'notes') },
    }));
  }
  if (listNo === 17) {
    return single('quality', 9501, ROLE_CODE.PROJECT_HEAD, '4.B', (row, index) => {
      const stageNo = readInt(row, 'stage_no', rowNoOf(row, index), errors, { required: true, min: 1, max: 5 });
      return item(row, index, {
        itemCode: readStr(row, 'id', rowNoOf(row, index), errors),
        section: `stage_${stageNo ?? 0}`,
        prompt: readStr(row, 'check_text', rowNoOf(row, index), errors),
        zone: null,
        severity: null,
        isCritical: false,
        isBlocker: false,
        requiresPhoto: readBool(row, 'requires_photo'),
        filledBy: '',
        howTo: {
          pass_when: optStr(row, 'pass_when'),
          how_to_check: optStr(row, 'how_to_check'),
          tools_needed: optStr(row, 'tools_needed'),
          stage_no: stageNo,
        },
      });
    });
  }
  if (listNo === 20 || listNo === 21) {
    const key = listNo === 20 ? 'takeover_admin' : 'takeover_retail';
    const owner = listNo === 20 ? ROLE_CODE.CENTRAL_FM : ROLE_CODE.RETAIL_HEAD;
    const stage = listNo === 20 ? '5.1' : '5.2';
    return single(key, 9501, owner, stage, (row, index) => item(row, index, {
      itemCode: readStr(row, 'item_id', rowNoOf(row, index), errors),
      section: readStr(row, 'section', rowNoOf(row, index), errors),
      prompt: readStr(row, 'standard_to_pass', rowNoOf(row, index), errors) || readStr(row, 'element', rowNoOf(row, index), errors),
      zone: null,
      severity: readInt(row, 'severity_code', rowNoOf(row, index), errors, { required: false, min: 9511, max: 9514 }),
      isCritical: readBool(row, 'is_critical'),
      isBlocker: false,
      requiresPhoto: optStr(row, 'photo_instruction') !== null,
      filledBy: '',
      howTo: {
        element: optStr(row, 'element'),
        how_to_check: optStr(row, 'how_to_check'),
        photo_instruction: optStr(row, 'photo_instruction'),
      },
    }));
  }
  if (listNo === 22) {
    return single('section_k', 9501, ROLE_CODE.CENTRAL_FM, '5.7', (row, index) => item(row, index, {
      itemCode: readStr(row, 'item_code', rowNoOf(row, index), errors),
      section: 'section_k',
      prompt: readStr(row, 'licence_name', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: readBool(row, 'blocks_go_live'),
      isBlocker: readBool(row, 'blocks_go_live'),
      requiresPhoto: false,
      filledBy: '',
      howTo: { authority_or_scope: optStr(row, 'authority_or_scope'), proof_required: optStr(row, 'proof_required') },
    }));
  }
  if (listNo === 23) {
    return single('fm_30d', 9501, ROLE_CODE.CENTRAL_FM, '7.A', (row, index) => item(row, index, {
      itemCode: readStr(row, 'item_code', rowNoOf(row, index), errors),
      section: optStr(row, 'zone') ?? 'visit',
      prompt: readStr(row, 'check_text', rowNoOf(row, index), errors),
      zone: optStr(row, 'zone'),
      severity: readInt(row, 'severity_code', rowNoOf(row, index), errors, { required: false, min: 9511, max: 9514 }),
      isCritical: false,
      isBlocker: false,
      requiresPhoto: optStr(row, 'photo_kind') !== null,
      filledBy: '',
      howTo: {
        standard_to_pass: optStr(row, 'standard_to_pass'),
        photo_kind: optStr(row, 'photo_kind'),
        photo_instruction: optStr(row, 'photo_instruction'),
        reading_to_record: optStr(row, 'reading_to_record'),
      },
    }));
  }
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const row of rows) {
    const name = typeof row.checklist_name === 'string' ? row.checklist_name : '';
    const bucket = groups.get(name) ?? [];
    bucket.push(row);
    groups.set(name, bucket);
  }
  const templates: ChecklistTemplateDraft[] = [];
  for (const [name, group] of groups) {
    if (name !== 'fixture_cl' && name !== 'render_cl' && name !== 'render_ref') {
      errors.push({ field: 'checklist_name', reason: 'invalid_checklist_name' });
      continue;
    }
    templates.push(build(name, 9502, ROLE_CODE.RETAIL_HEAD, '2.3', group, (row, index) => item(row, index, {
      itemCode: readStr(row, 'item_no', rowNoOf(row, index), errors),
      section: name,
      prompt: readStr(row, 'check_text', rowNoOf(row, index), errors),
      zone: null,
      severity: null,
      isCritical: readBool(row, 'must_pass'),
      isBlocker: false,
      requiresPhoto: false,
      filledBy: optStr(row, 'checked_by') ?? '',
      howTo: { notes: optStr(row, 'notes') },
    })));
  }
  finish(errors, 'Checklist rows failed validation.');
  if (templates.length === 0) validationFailed('The checklist has no rows.', [{ field: 'rows', reason: 'no_data_rows' }]);
  return templates;
}

async function insertChecklists(tx: PoolClient, versionId: string, templates: readonly ChecklistTemplateDraft[]): Promise<number> {
  let count = 0;
  for (const template of templates) {
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.checklist_template (
         master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first
       ) VALUES ($1::bigint, $2::text, $3::smallint, $4::smallint, $5::text, false)
       RETURNING id::text AS id`,
      [versionId, template.key, template.kind, template.owner, template.stage],
    );
    const templateId = inserted.rows[0]?.id;
    if (templateId === undefined) throw new AppError('INTERNAL_ERROR', 'Checklist template was not stored.');
    for (const line of template.items) {
      await tx.query(
        `INSERT INTO tvastar.checklist_template_item (
           checklist_template_id, item_code, section, zone, prompt, severity_code,
           is_critical, is_blocker_item, requires_photo, filled_by_hint, how_to_json,
           extra_fields_json, sort_order
         ) VALUES (
           $1::bigint, $2::text, $3::text, $4::text, $5::text, $6::smallint,
           $7::boolean, $8::boolean, $9::boolean, $10::text, $11::jsonb, $12::jsonb, $13::int
         )`,
        [
          templateId,
          line.itemCode,
          line.section,
          line.zone,
          line.prompt,
          line.severity,
          line.isCritical,
          line.isBlocker,
          line.requiresPhoto,
          line.filledBy,
          line.howTo === null ? null : JSON.stringify(line.howTo),
          line.extra,
          line.sortOrder,
        ],
      );
      count += 1;
    }
  }
  return count;
}

async function catalogueIdMap(tx: PoolClient, norms: readonly string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (norms.length === 0) return map;
  const res = await tx.query<{ code: string; id: string }>(
    `SELECT lower(btrim(item_code)) AS code, id::text AS id
     FROM tvastar.item_catalogue
     WHERE active = true AND lower(btrim(item_code)) = ANY($1::text[])`,
    [norms],
  );
  for (const row of res.rows) map.set(row.code, row.id);
  return map;
}

async function resolveNewCatalogue(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ ids: Map<string, string>; autoCodes: string[] }> {
  const errors: FieldError[] = [];
  const wanted: Array<{ norm: string; rowNo: number; itemCode: string; po: number | null; unit: string; spec: string; extra: ReturnType<typeof sanitizeExtraFields> }> = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const itemCode = readStr(row, 'item_code', n, errors);
    const norm = normalizeItemCodeKey(itemCode);
    if (norm === '') continue;
    const po = readInt(row, 'default_po_type_code', n, errors, { required: false, min: 9101, max: 9149 });
    if (po === 9112) throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
    const spec = optStr(row, 'specification') ?? optStr(row, 'title') ?? '';
    wanted.push({ norm, rowNo: n, itemCode, po, unit: readStr(row, 'unit', n, errors), spec, extra: sanitizeExtraFields(row.extra_fields_json ?? {}) });
  }
  finish(errors, 'Item rows failed validation.');
  const ids = await catalogueIdMap(tx, wanted.map((row) => row.norm));
  const missing = new Map<string, (typeof wanted)[number]>();
  for (const row of wanted) {
    if (!ids.has(row.norm) && !missing.has(row.norm)) missing.set(row.norm, row);
  }
  const upserts = [];
  for (const row of missing.values()) {
    if (row.po === null) errors.push({ row: row.rowNo, field: 'default_po_type_code', reason: 'blank_required_cell' });
    if (row.spec.length < 3 || row.spec.length > 500) {
      errors.push({ row: row.rowNo, field: 'specification', reason: 'new_item_specification_must_be_3_to_500_chars' });
    }
    if (row.po !== null && row.spec.length >= 3 && row.spec.length <= 500) {
      upserts.push({
        item_code: row.itemCode,
        default_po_type_code: row.po,
        unit: row.unit,
        specification: row.spec,
        extra_fields_json: row.extra,
      });
    }
  }
  finish(errors, 'New item codes need a PO type and a specification.');
  if (upserts.length === 0) return { ids, autoCodes: [] };
  const saved = await autoUpsertCatalogueItems(tx, upserts, {
    actorUserId: caller.userId,
    keeperRoleCode,
    effectiveFromIst: body.effective_from_ist,
    changeReason: body.change_reason,
  });
  for (const [norm, id] of saved.itemIdByNormCode) ids.set(norm, id);
  return { ids, autoCodes: saved.autoUpsertedItemCodes };
}

async function confirmRates(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  fileId: string,
  parsedDocumentId: string,
): Promise<{ mv: MasterVersionSummary; rowCount: number; autoCodes: string[] }> {
  const { ids, autoCodes } = await resolveNewCatalogue(tx, caller, keeperRoleCode, body, rows);
  const errors: FieldError[] = [];
  const groups = new Map<string, Record<string, unknown>[]>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const vendor = readStr(row, 'vendor_name', n, errors);
    const city = readStr(row, 'city_code', n, errors).toUpperCase();
    readStr(row, 'item_code', n, errors);
    readInt(row, 'rate_paise', n, errors, { required: true, min: 0 });
    readInt(row, 'tax_bp', n, errors, { required: true, min: 0, max: 10000 });
    const start = optStr(row, 'start_date');
    if (start === null || !IsoDateSchema.safeParse(start).success) errors.push({ row: n, field: 'start_date', reason: 'invalid_date' });
    const end = optStr(row, 'end_date');
    if (end !== null && !IsoDateSchema.safeParse(end).success) errors.push({ row: n, field: 'end_date', reason: 'invalid_date' });
    const key = `${vendor.toLowerCase()}|${city}`;
    const bucket = groups.get(key) ?? [];
    bucket.push(row);
    groups.set(key, bucket);
  }
  finish(errors, 'Rate-card rows failed validation.');
  let rowCount = 0;
  for (const group of groups.values()) {
    const first = group[0];
    if (first === undefined) continue;
    const vendorName = String(first.vendor_name).trim();
    const cityCode = String(first.city_code).trim().toUpperCase();
    const vendor = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.vendor_company WHERE active = true AND lower(btrim(legal_name)) = lower(btrim($1::text)) LIMIT 1`,
      [vendorName],
    );
    const city = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.city WHERE active = true AND city_code = $1::text LIMIT 1`,
      [cityCode],
    );
    const vendorId = vendor.rows[0]?.id;
    const cityId = city.rows[0]?.id;
    if (vendorId === undefined || cityId === undefined) {
      validationFailed('Rate-card vendor or city was not found.', [
        { field: vendorId === undefined ? 'vendor_name' : 'city_code', reason: 'unknown_reference' },
      ]);
    }
    const prior = await tx.query<{ id: string; version_no: number }>(
      `SELECT id::text AS id, version_no FROM tvastar.rate_contract_version
       WHERE vendor_company_id = $1::bigint AND city_id = $2::bigint
       ORDER BY version_no DESC LIMIT 1`,
      [vendorId, cityId],
    );
    const versionNo = (prior.rows[0]?.version_no ?? 0) + 1;
    const header = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.rate_contract_version (
         vendor_company_id, city_id, version_no, start_date, end_date, source_file_id,
         parsed_document_id, change_reason, replaces_version_id, created_by
       ) VALUES (
         $1::bigint, $2::bigint, $3::int, $4::date, $5::date, $6::uuid,
         $7::bigint, $8::text, $9::bigint, $10::bigint
       ) RETURNING id::text AS id`,
      [
        vendorId,
        cityId,
        versionNo,
        optStr(first, 'start_date'),
        optStr(first, 'end_date'),
        fileId,
        parsedDocumentId,
        body.change_reason,
        prior.rows[0]?.id ?? null,
        caller.userId,
      ],
    );
    const versionId = header.rows[0]?.id;
    if (versionId === undefined) throw new AppError('INTERNAL_ERROR', 'Rate contract version was not stored.');
    const seen = new Set<string>();
    for (const row of group) {
      const norm = normalizeItemCodeKey(String(row.item_code ?? ''));
      const itemId = ids.get(norm);
      if (itemId === undefined) {
        validationFailed('A rate row has no catalogue item.', [{ field: 'item_code', reason: 'unknown_item_code' }]);
      }
      if (seen.has(itemId)) {
        validationFailed('A rate card repeats an item in the same city.', [{ field: 'item_code', reason: 'duplicate_item_code' }]);
      }
      seen.add(itemId);
      await tx.query(
        `INSERT INTO tvastar.rate_contract_line (
           rate_contract_version_id, item_id, rate_paise, tax_bp, currency_code, extra_fields_json
         ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::int, 'INR', $5::jsonb)`,
        [versionId, itemId, Number(row.rate_paise), Number(row.tax_bp), extraJson(row)],
      );
      rowCount += 1;
    }
  }
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { group_count: groups.size, row_count: rowCount }, rowCount);
  return { mv, rowCount, autoCodes };
}

async function confirmBoq(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  fileId: string,
  parsedDocumentId: string,
): Promise<{ mv: MasterVersionSummary; rowCount: number; autoCodes: string[] }> {
  const { ids, autoCodes } = await resolveNewCatalogue(tx, caller, keeperRoleCode, body, rows);
  const errors: FieldError[] = [];
  const prepared: Array<Record<string, unknown> & { norm: string; sort: number }> = [];
  const sorts = new Map<number, number>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const band = readInt(row, 'nominal_sqft', n, errors, { required: true });
    if (band !== 100 && band !== 200 && band !== 300) errors.push({ row: n, field: 'nominal_sqft', reason: 'invalid_band' });
    readInt(row, 'package_code', n, errors, { required: true, min: 9151, max: 9159 });
    readInt(row, 'scaling_kind_code', n, errors, { required: true, min: 9541, max: 9543 });
    readStr(row, 'work_category', n, errors);
    readStr(row, 'item_code', n, errors);
    readStr(row, 'title', n, errors);
    readStr(row, 'specification', n, errors);
    readStr(row, 'unit', n, errors);
    const qty = optStr(row, 'default_qty');
    if (qty === null || !/^\d+(\.\d{1,3})?$/.test(qty)) errors.push({ row: n, field: 'default_qty', reason: 'invalid_quantity' });
    const norm = normalizeItemCodeKey(String(row.item_code ?? ''));
    const next = (sorts.get(band ?? 0) ?? 0) + 1;
    sorts.set(band ?? 0, next);
    prepared.push({ ...row, norm, sort: next });
  }
  finish(errors, 'Template BOQ rows failed validation.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: prepared.length }, prepared.length);
  for (const row of prepared) {
    const itemId = ids.get(row.norm);
    if (itemId === undefined) validationFailed('A BOQ row has no catalogue item.', [{ field: 'item_code', reason: 'unknown_item_code' }]);
    await tx.query(
      `INSERT INTO tvastar.boq_template_line (
         master_version_id, nominal_sqft, source_file_id, parsed_document_id, package_code,
         work_category, item_code, title, specification, size_spec, finish_spec, where_to_buy,
         unit, unit_code, default_qty, scaling_kind_code, extra_fields_json, sort_order
       ) VALUES (
         $1::bigint, $2::smallint, $3::uuid, $4::bigint, $5::smallint,
         $6::text, $7::text, $8::text, $9::text, $10::text, $11::text, $12::text,
         $13::text, $14::smallint, $15::numeric, $16::smallint, $17::jsonb, $18::int
       )`,
      [
        mv.id, row.nominal_sqft, fileId, parsedDocumentId, row.package_code,
        row.work_category, row.item_code, row.title, row.specification, optStr(row, 'size_spec'), optStr(row, 'finish_spec'), optStr(row, 'where_to_buy'),
        optStr(row, 'schema_unit') ?? row.unit, row.unit_code ?? null, optStr(row, 'default_qty'), row.scaling_kind_code, extraJson(row), row.sort,
      ],
    );
  }
  return { mv, rowCount: prepared.length, autoCodes };
}

async function confirmSchedule(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  schedule: ScheduleMeta,
  fileId: string,
  parsedDocumentId: string,
  secondaryFileId: string | null,
): Promise<{ mv: MasterVersionSummary; rowCount: number }> {
  const checked = assertSchedulePayload(schedule, rows);
  const errors: FieldError[] = [];
  const lines = rows.map((row, index) => {
    const n = rowNoOf(row, index);
    const stage = readInt(row, 'quality_stage_no', n, errors, { required: false, min: 1, max: 5 });
    return {
      activity: readStr(row, 'activity_code', n, errors),
      phase: readStr(row, 'phase', n, errors),
      title: readStr(row, 'title', n, errors),
      role: readInt(row, 'responsible_role_code', n, errors, { required: true, min: 9001, max: 9099 }),
      start: readInt(row, 'start_day', n, errors, { required: true, min: 1 }),
      end: readInt(row, 'end_day', n, errors, { required: true, min: 1 }),
      stage,
      depends: Array.isArray(row.depends_on_activity_codes)
        ? row.depends_on_activity_codes.filter((code): code is string => typeof code === 'string')
        : typeof row.depends_on === 'string' && row.depends_on.trim() !== ''
          ? row.depends_on.split(',').map((part) => part.trim()).filter((part) => part !== '')
          : [],
      extra: extraJson(row),
      sort: index + 1,
    };
  });
  finish(errors, 'Schedule rows failed validation.');
  // Insert the 9707 version before schedule rows so the cap trigger can read payload_json.
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, checked.subKey, {
    is_occ_store: checked.isOcc,
    project_type_code: schedule.project_type_code,
    max_duration_days: schedule.max_duration_days,
    quality_stage_days: schedule.quality_stage_days,
    secondary_file_id: secondaryFileId,
  }, lines.length);
  for (const line of lines) {
    await tx.query(
      `INSERT INTO tvastar.schedule_template_item (
         master_version_id, source_file_id, parsed_document_id, activity_code, phase, title,
         responsible_role_code, depends_on_activity_codes, start_day, end_day, is_hold_point,
         quality_stage_no, extra_fields_json, sort_order
       ) VALUES (
         $1::bigint, $2::uuid, $3::bigint, $4::text, $5::text, $6::text,
         $7::smallint, $8::text[], $9::smallint, $10::smallint, $11::boolean,
         $12::smallint, $13::jsonb, $14::int
       )`,
      [
        mv.id, fileId, parsedDocumentId, line.activity, line.phase, line.title,
        line.role, line.depends, line.start, line.end, line.stage !== null,
        line.stage, line.extra, line.sort,
      ],
    );
  }
  return { mv, rowCount: lines.length };
}

async function confirmPastBoq(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  fileId: string,
  parsedDocumentId: string,
): Promise<{ mv: MasterVersionSummary; rowCount: number }> {
  const errors: FieldError[] = [];
  const lines = rows.map((row, index) => {
    const n = rowNoOf(row, index);
    const qty = optStr(row, 'quantity');
    if (qty === null || !/^\d+(\.\d{1,3})?$/.test(qty)) errors.push({ row: n, field: 'quantity', reason: 'invalid_quantity' });
    return {
      city: readStr(row, 'city_code', n, errors).toUpperCase(),
      store: readStr(row, 'reference_store_name', n, errors),
      carpet: optStr(row, 'carpet_area_sqft'),
      packageCode: readInt(row, 'package_code', n, errors, { required: true, min: 9151, max: 9159 }),
      item: readStr(row, 'item_code', n, errors),
      spec: readStr(row, 'specification', n, errors),
      unit: readStr(row, 'unit', n, errors),
      qty,
      rate: readInt(row, 'rate_paise', n, errors, { required: true, min: 0 }),
      total: readInt(row, 'total_paise', n, errors, { required: true, min: 0 }),
      vendor: readStr(row, 'vendor_name', n, errors),
      extra: extraJson(row),
    };
  });
  finish(errors, 'Past BOQ rows failed validation.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: lines.length }, lines.length);
  for (const line of lines) {
    const city = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.city WHERE active = true AND city_code = $1::text LIMIT 1`,
      [line.city],
    );
    const cityId = city.rows[0]?.id;
    if (cityId === undefined) validationFailed('Past BOQ city was not found.', [{ field: 'city_code', reason: 'unknown_city' }]);
    await tx.query(
      `INSERT INTO tvastar.past_boq_benchmark (
         master_version_id, city_id, reference_store_name, carpet_area_sqft, package_code,
         item_code, specification, unit, quantity, rate_paise, total_paise, currency_code,
         vendor_name, source_file_id, parsed_document_id, loaded_by, extra_fields_json
       ) VALUES (
         $1::bigint, $2::bigint, $3::text, $4::numeric, $5::smallint,
         $6::text, $7::text, $8::text, $9::numeric, $10::bigint, $11::bigint, 'INR',
         $12::text, $13::uuid, $14::bigint, $15::bigint, $16::jsonb
       )`,
      [
        mv.id, cityId, line.store, line.carpet, line.packageCode, line.item, line.spec, line.unit,
        line.qty, line.rate, line.total, line.vendor, fileId, parsedDocumentId, caller.userId, line.extra,
      ],
    );
  }
  return { mv, rowCount: lines.length };
}

function fileIdOrUpload(raw: unknown, uploadId: string): string {
  return typeof raw === 'string' && UuidV7Schema.safeParse(raw).success ? raw : uploadId;
}

async function confirmSimpleFiles(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  fileId: string,
): Promise<{ mv: MasterVersionSummary; rowCount: number }> {
  const errors: FieldError[] = [];
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: Math.max(rows.length, 1) }, Math.max(rows.length, 1));
  if (entry.listNo === 9) {
    await tx.query(
      `INSERT INTO tvastar.sdr_format_template (master_version_id, file_id, notes) VALUES ($1::bigint, $2::uuid, '')`,
      [mv.id, fileId],
    );
    return { mv, rowCount: 1 };
  }
  if (entry.listNo === 58) {
    const seen = new Set<number>();
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i]!;
      const band = readInt(row, 'template_sqft', rowNoOf(row, i), errors, { required: true });
      if (band !== 100 && band !== 200 && band !== 300) errors.push({ row: rowNoOf(row, i), field: 'template_sqft', reason: 'invalid_band' });
      if (band !== null && seen.has(band)) errors.push({ row: rowNoOf(row, i), field: 'template_sqft', reason: 'duplicate_template_sqft' });
      if (band !== null) seen.add(band);
    }
    finish(errors, 'Layout template rows failed validation.');
    for (const row of rows) {
      const band = Number(row.template_sqft);
      await tx.query(
        `INSERT INTO tvastar.layout_template (master_version_id, template_sqft, file_id) VALUES ($1::bigint, $2::smallint, $3::uuid)`,
        [mv.id, band, fileIdOrUpload(row.file_ref, fileId)],
      );
    }
    return { mv, rowCount: rows.length };
  }
  if (entry.listNo === 42) {
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i]!;
      readStr(row, 'slot_name', rowNoOf(row, i), errors);
      readInt(row, 'supplier_role_code', rowNoOf(row, i), errors, { required: true, min: 9001, max: 9099 });
    }
    finish(errors, 'Handover rows failed validation.');
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i]!;
      await tx.query(
        `INSERT INTO tvastar.handover_doc_slot (
           master_version_id, slot_name, supplier_role_code, template_file_id, sort_order
         ) VALUES ($1::bigint, $2::text, $3::smallint, $4::uuid, $5::int)`,
        [mv.id, row.slot_name, row.supplier_role_code, fileIdOrUpload(row.template_file, fileId), i + 1],
      );
    }
    return { mv, rowCount: rows.length };
  }
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const link = readStr(row, 'source_link', rowNoOf(row, i), errors);
    readStr(row, 'section_name', rowNoOf(row, i), errors);
    if (link !== '' && !ALLOWED_REVIEW_SOURCE_LINKS.has(link)) {
      errors.push({ row: rowNoOf(row, i), field: 'source_link', reason: 'unknown_source_link' });
    }
  }
  finish(errors, 'Store-review rows failed validation.');
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    await tx.query(
      `INSERT INTO tvastar.store_review_section (master_version_id, section_name, source_link, sort_order)
       VALUES ($1::bigint, $2::text, $3::text, $4::int)`,
      [mv.id, row.section_name, row.source_link, i + 1],
    );
  }
  return { mv, rowCount: rows.length };
}

function numberList(value: unknown): number[] {
  if (Array.isArray(value)) {
    return value.map((item) => Number(item)).filter((item) => Number.isInteger(item));
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value.split(/[,\s]+/).map((item) => Number(item)).filter((item) => Number.isInteger(item));
  }
  return [];
}

function stringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '').map((item) => item.trim());
  if (typeof value === 'string' && value.trim() !== '') return value.split(/[,\s]+/).map((item) => item.trim()).filter((item) => item !== '');
  return [];
}

async function confirmVendors(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number; followUp: string[] }> {
  const errors: FieldError[] = [];
  const grouped = new Map<string, {
    legalName: string;
    kind: number;
    trades: Set<number>;
    cities: Set<string>;
    extra: string;
    people: Array<{ name: string; email: string; extra: string; rowNo: number }>;
  }>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const legalName = readStr(row, 'vendor_name', n, errors);
    const kind = readInt(row, 'kind_code', n, errors, { required: true });
    if (kind !== 9731 && kind !== 9732) errors.push({ row: n, field: 'kind_code', reason: 'invalid_vendor_kind' });
    const key = legalName.toLowerCase();
    const current = grouped.get(key) ?? { legalName, kind: kind ?? 0, trades: new Set<number>(), cities: new Set<string>(), extra: extraJson(row), people: [] };
    if (kind !== null && current.kind !== kind) errors.push({ row: n, field: 'kind_code', reason: 'vendor_kind_conflict' });
    for (const trade of numberList(row.trade_po_type_codes)) {
      if (trade === 9112) throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
      if (trade < 9101 || trade > 9149) errors.push({ row: n, field: 'trade_po_type_codes', reason: 'invalid_po_type' });
      else current.trades.add(trade);
    }
    for (const city of stringList(row.city_codes)) current.cities.add(city.toUpperCase());
    const email = optStr(row, 'person_email');
    const person = optStr(row, 'person_name');
    if (email !== null || person !== null) {
      if (email === null || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        errors.push({ row: n, field: 'person_email', reason: 'invalid_email' });
      } else {
        current.people.push({ name: person ?? email, email: email.toLowerCase(), extra: extraJson(row), rowNo: n });
      }
    }
    grouped.set(key, current);
  }
  finish(errors, 'Vendor rows failed validation.');
  let peopleInserted = 0;
  for (const vendor of grouped.values()) {
    const existing = await tx.query<{ id: string; kind_code: number }>(
      `SELECT id::text AS id, kind_code FROM tvastar.vendor_company
       WHERE lower(btrim(legal_name)) = lower(btrim($1::text))
       ORDER BY active DESC, id DESC LIMIT 1`,
      [vendor.legalName],
    );
    let vendorId = existing.rows[0]?.id;
    if (vendorId === undefined) {
      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.vendor_company (kind_code, legal_name, active, extra_fields_json)
         VALUES ($1::smallint, $2::text, true, $3::jsonb) RETURNING id::text AS id`,
        [vendor.kind, vendor.legalName, vendor.extra],
      );
      vendorId = inserted.rows[0]?.id;
    } else {
      if (existing.rows[0]?.kind_code !== vendor.kind) {
        validationFailed('An existing vendor company has a different kind.', [{ field: 'kind_code', reason: 'vendor_kind_conflict' }]);
      }
      await tx.query(
        `UPDATE tvastar.vendor_company
         SET active = true, extra_fields_json = extra_fields_json || $2::jsonb, version = version + 1
         WHERE id = $1::bigint`,
        [vendorId, vendor.extra],
      );
    }
    if (vendorId === undefined) throw new AppError('INTERNAL_ERROR', 'Vendor company was not stored.');
    for (const cityCode of vendor.cities) {
      const city = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.city WHERE active = true AND city_code = $1::text LIMIT 1`,
        [cityCode],
      );
      const cityId = city.rows[0]?.id;
      if (cityId === undefined) validationFailed('Vendor city was not found.', [{ field: 'city_codes', reason: 'unknown_city' }]);
      for (const trade of vendor.trades) {
        await tx.query(
          `INSERT INTO tvastar.vendor_company_scope (vendor_company_id, city_id, po_type_code, active)
           VALUES ($1::bigint, $2::bigint, $3::smallint, true)
           ON CONFLICT (vendor_company_id, city_id, po_type_code) WHERE active DO NOTHING`,
          [vendorId, cityId, trade],
        );
      }
    }
    for (const person of vendor.people) {
      const found = await tx.query<{ id: string; vendor_company_id: string | null }>(
        `SELECT id::text AS id, vendor_company_id::text AS vendor_company_id
         FROM tvastar.app_user WHERE email_ci = $1::text AND active = true LIMIT 1`,
        [person.email],
      );
      const user = found.rows[0];
      if (user !== undefined && user.vendor_company_id !== vendorId) {
        errors.push({ row: person.rowNo, field: 'person_email', reason: 'duplicate_email' });
        continue;
      }
      let userId = user?.id;
      if (userId === undefined) {
        const inserted = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, vendor_company_id, active, extra_fields_json)
           VALUES ($1::text, $2::text, true, $3::bigint, true, $4::jsonb) RETURNING id::text AS id`,
          [person.email, person.name, vendorId, person.extra],
        );
        userId = inserted.rows[0]?.id;
        peopleInserted += 1;
      }
      if (userId === undefined) continue;
      const role = vendor.kind === 9732 ? ROLE_CODE.DESIGN_AGENCY : ROLE_CODE.BUILD_VENDOR;
      await tx.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, granted_by)
         SELECT $1::bigint, $2::smallint, $3::bigint
         WHERE NOT EXISTS (
           SELECT 1 FROM tvastar.user_role_grant
           WHERE user_id = $1::bigint AND role_code = $2::smallint AND revoked_at IS NULL
             AND zone_id IS NULL AND city_id IS NULL AND cluster_id IS NULL
         )`,
        [userId, role, caller.userId],
      );
    }
  }
  finish(errors, 'Vendor people could not be saved.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', {
    vendor_count: grouped.size,
    person_count: peopleInserted,
  }, rows.length);
  const followUp: string[] = [];
  if (peopleInserted > 0) {
    const admins = await findActiveUsersByRole(tx, [ROLE_CODE.TOOL_ADMIN]);
    const admin = admins[0];
    if (admin !== undefined) {
      followUp.push(await openSettingsTask(tx, {
        stepKey: 'ml_33_login_off',
        subjectTable: 'master_version',
        subjectId: mv.id,
        targetScreenId: 's_ml_33',
        titleSummary: 'Enable logins for newly added vendor people',
        ownerUserId: admin.id,
        dueDays: 3,
      }));
    }
  }
  return { mv, rowCount: rows.length, followUp };
}

async function confirmCities(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number }> {
  const errors: FieldError[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    readStr(row, 'city_name', n, errors);
    const code = readStr(row, 'city_code', n, errors).toUpperCase();
    if (code !== '' && !/^[A-Z]{2,4}$/.test(code)) errors.push({ row: n, field: 'city_code', reason: 'invalid_city_code' });
  }
  finish(errors, 'City rows failed validation.');
  for (const row of rows) {
    const code = String(row.city_code).trim().toUpperCase();
    const name = String(row.city_name).trim();
    const zoneCode = optStr(row, 'zone_code');
    let zoneId: string | null = null;
    if (zoneCode !== null) {
      const zone = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.zone WHERE active = true AND zone_code = $1::text LIMIT 1`,
        [zoneCode],
      );
      zoneId = zone.rows[0]?.id ?? null;
      if (zoneId === null) validationFailed('City zone was not found.', [{ field: 'zone_code', reason: 'unknown_zone' }]);
    }
    const existing = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.city WHERE city_code = $1::text ORDER BY active DESC, id DESC LIMIT 1`,
      [code],
    );
    const cityId = existing.rows[0]?.id;
    if (cityId === undefined) {
      await tx.query(
        `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
         VALUES ($1::bigint, $2::text, $3::text, $4::boolean, $5::jsonb)`,
        [zoneId, code, name, row.active === undefined ? true : readBool(row, 'active'), extraJson(row)],
      );
    } else {
      await tx.query(
        `UPDATE tvastar.city
         SET name = $2::text,
             active = $3::boolean,
             zone_id = COALESCE($4::bigint, zone_id),
             extra_fields_json = extra_fields_json || $5::jsonb,
             version = version + 1
         WHERE id = $1::bigint`,
        [cityId, name, row.active === undefined ? true : readBool(row, 'active'), zoneId, extraJson(row)],
      );
    }
  }
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { city_count: rows.length }, rows.length);
  return { mv, rowCount: rows.length };
}

async function confirmCatalogue(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number }> {
  const errors: FieldError[] = [];
  const lines = rows.map((row, index) => {
    const n = rowNoOf(row, index);
    const po = readInt(row, 'default_po_type_code', n, errors, { required: true, min: 9101, max: 9149 });
    if (po === 9112) throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
    const spec = readStr(row, 'specification', n, errors);
    if (spec !== '' && (spec.length < 3 || spec.length > 500)) {
      errors.push({ row: n, field: 'specification', reason: 'specification_length' });
    }
    return {
      code: readStr(row, 'item_code', n, errors),
      po,
      unit: readStr(row, 'unit', n, errors),
      spec,
      active: row.active === undefined ? true : readBool(row, 'active'),
      extra: extraJson(row),
    };
  });
  finish(errors, 'Catalogue rows failed validation.');
  for (const line of lines) {
    const existing = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.item_catalogue
       WHERE lower(btrim(item_code)) = lower(btrim($1::text))
       ORDER BY active DESC, id DESC LIMIT 1`,
      [line.code],
    );
    const id = existing.rows[0]?.id;
    if (id === undefined) {
      await tx.query(
        `INSERT INTO tvastar.item_catalogue (item_code, default_po_type_code, unit, specification, active, extra_fields_json)
         VALUES ($1::text, $2::smallint, $3::text, $4::text, $5::boolean, $6::jsonb)`,
        [line.code, line.po, line.unit, line.spec, line.active, line.extra],
      );
    } else {
      await tx.query(
        `UPDATE tvastar.item_catalogue
         SET default_po_type_code = $2::smallint, unit = $3::text, specification = $4::text,
             active = $5::boolean, extra_fields_json = extra_fields_json || $6::jsonb, version = version + 1
         WHERE id = $1::bigint`,
        [id, line.po, line.unit, line.spec, line.active, line.extra],
      );
    }
  }
  // List 56 is the catalogue. One 9739 version here. Do not also call auto-upsert.
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: lines.length }, lines.length);
  return { mv, rowCount: lines.length };
}

// ---------------------------------------------------------------------------
// Phase 2 CPO ticketing lists 61 / 62 / 63 (016-tvastra-cpo-ticketing, C05)
// ---------------------------------------------------------------------------

const CPO_CATCH_ALL_NAME = /^(other|others|general|misc|miscellaneous|unclassified|unknown|na|n\/a)$/i;

function readOptCode(
  row: Record<string, unknown>,
  key: string,
  rowNo: number,
  errors: FieldError[],
  min: number,
  max: number,
): number | null {
  return readInt(row, key, rowNo, errors, { required: false, min, max });
}

/** Paise cells: blank / 0 persist as NULL (uncosted service rate), never as 0 (DM-W307, E3). */
function readOptPaise(row: Record<string, unknown>, key: string, rowNo: number, errors: FieldError[]): string | null {
  const raw = row[key];
  if (raw === undefined || raw === null || raw === '') return null;
  const text = typeof raw === 'string' ? raw.trim() : typeof raw === 'number' ? String(raw) : '';
  if (!/^\d{1,18}$/.test(text)) {
    errors.push({ row: rowNo, field: key, reason: 'invalid_integer_paise' });
    return null;
  }
  return /^0+$/.test(text) ? null : text.replace(/^0+/, '');
}

async function insertCpoListAudit(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  mv: MasterVersionSummary,
  eventTypeCode: 9945 | 9946 | 9947,
  rowCount: number,
): Promise<void> {
  await recordAuditEvent(tx, {
    actorUserId: caller.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode,
    subjectTable: 'master_version',
    subjectId: mv.id,
    delta: {
      after: { id: mv.id, kind_code: mv.kind_code, version_no: mv.version_no },
      row_count: rowCount,
      reason_code: 'MASTER_LIST_CONFIRM',
    },
  });
}

async function resolveComponentIds(
  tx: PoolClient,
  rows: readonly Record<string, unknown>[],
  errors: FieldError[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const trade = Number(row.trade_code);
    const name = optStr(row, 'component_name');
    if (name === null || !Number.isInteger(trade)) continue;
    const key = `${trade}|${name.toLowerCase()}`;
    if (out.has(key)) continue;
    const res = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.cpo_component
       WHERE active = true AND trade_code = $1::smallint AND lower(btrim(component_name)) = lower(btrim($2::text))
       LIMIT 1`,
      [trade, name],
    );
    const id = res.rows[0]?.id;
    if (id === undefined) {
      errors.push({ row: rowNoOf(row, i), field: 'component_name', reason: 'unknown_active_component' });
    } else {
      out.set(key, id);
    }
  }
  return out;
}

async function confirmPolicyMatrix61(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number; followUp: string[] }> {
  const errors: FieldError[] = [];
  const seenRules = new Set<string>();
  if (rows.length === 0) {
    validationFailed('Policy matrix has no rows.', [{ field: 'rows', reason: 'rows_required' }]);
  }
  const prepared = rows.map((row, i) => {
    const n = rowNoOf(row, i);
    const ruleCode = readStr(row, 'rule_code', n, errors);
    if (ruleCode !== '' && (ruleCode.length < 3 || ruleCode.length > 40)) {
      errors.push({ row: n, field: 'rule_code', reason: 'rule_code_length' });
    }
    if (seenRules.has(ruleCode.toLowerCase())) errors.push({ row: n, field: 'rule_code', reason: 'duplicate_rule_code' });
    seenRules.add(ruleCode.toLowerCase());
    readStr(row, 'component_name', n, errors);
    const siteKind = readInt(row, 'site_kind_code', n, errors, { required: true, min: 4710, max: 4740 });
    const trade = readInt(row, 'trade_code', n, errors, { required: true, min: 3710, max: 3790 });
    const severity = readInt(row, 'severity_code', n, errors, { required: true, min: 4810, max: 4850 });
    const band = readInt(row, 'entitlement_band_code', n, errors, { required: true, min: 4910, max: 4950 });
    const containment = readInt(row, 'containment_hours', n, errors, { required: true, min: 1 });
    const restoration = readOptCode(row, 'restoration_hours', n, errors, 1, 100000);
    // R05: containment hours strictly follow the E1..E5 ladder; swapped band/hour cells are rejected.
    if (band !== null && containment !== null && CPO_ENTITLEMENT_HOURS[band] !== containment) {
      errors.push({ row: n, field: 'containment_hours', reason: 'band_hours_mismatch' });
    }
    if (restoration !== null && containment !== null && restoration < containment) {
      errors.push({ row: n, field: 'restoration_hours', reason: 'restoration_before_containment' });
    }
    const bisRef = optStr(row, 'bis_standard_ref');
    // R05: the IS 2395 672h plaster cure applies strictly to restoration_hours.
    if (bisRef !== null && /\bIS\s*2395\b/i.test(bisRef) && restoration !== 672) {
      errors.push({ row: n, field: 'restoration_hours', reason: 'is_2395_requires_672h_restoration' });
    }
    const status = readOptCode(row, 'status_code', n, errors, 6810, 6840) ?? 6820;
    return {
      row,
      ruleCode,
      siteKind,
      trade,
      severity,
      band,
      containment,
      restoration,
      bisRef,
      status,
      affected: readOptCode(row, 'affected_code', n, errors, 5910, 5925),
      extent: readOptCode(row, 'extent_code', n, errors, 5981, 5983),
      faultName: optStr(row, 'fault_name'),
      rationale: optStr(row, 'rationale') ?? optStr(row, 'reason'),
    };
  });
  const componentIds = await resolveComponentIds(tx, rows, errors);
  const faultIds = new Map<string, string>();
  for (let i = 0; i < prepared.length; i += 1) {
    const faultName = prepared[i]!.faultName;
    if (faultName === null || faultIds.has(faultName.toLowerCase())) continue;
    const res = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.cpo_fault WHERE active = true AND lower(btrim(fault_name)) = lower(btrim($1::text)) LIMIT 1`,
      [faultName],
    );
    const id = res.rows[0]?.id;
    if (id === undefined) errors.push({ row: rowNoOf(prepared[i]!.row, i), field: 'fault_name', reason: 'unknown_active_fault' });
    else faultIds.set(faultName.toLowerCase(), id);
  }
  finish(errors, 'Policy matrix rows failed validation.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: prepared.length }, prepared.length);
  for (const p of prepared) {
    const componentId = componentIds.get(`${p.trade}|${String(optStr(p.row, 'component_name')).toLowerCase()}`);
    if (componentId === undefined) validationFailed('A policy row has no taxonomy component.', [{ field: 'component_name', reason: 'unknown_active_component' }]);
    await tx.query(
      `INSERT INTO tvastar.cpo_policy_matrix_row (
         master_version_id, rule_code, site_kind_code, trade_code, component_id, fault_id,
         affected_code, extent_code, severity_code, entitlement_band_code,
         containment_hours, restoration_hours, bis_standard_ref, status_code,
         ratified_by, ratified_at, rationale, extra_fields_json
       ) VALUES (
         $1::bigint, $2::text, $3::smallint, $4::smallint, $5::bigint, $6::bigint,
         $7::smallint, $8::smallint, $9::smallint, $10::smallint,
         $11::int, $12::int, $13::text, $14::smallint,
         CASE WHEN $14::smallint = 6820 THEN $15::bigint END,
         CASE WHEN $14::smallint = 6820 THEN now() END,
         $16::text, $17::jsonb
       )`,
      [
        mv.id, p.ruleCode, p.siteKind, p.trade, componentId,
        p.faultName === null ? null : (faultIds.get(p.faultName.toLowerCase()) ?? null),
        p.affected, p.extent, p.severity, p.band,
        p.containment, p.restoration, p.bisRef, p.status,
        caller.userId, p.rationale, extraJson(p.row),
      ],
    );
  }
  await insertCpoListAudit(tx, caller, mv, 9945, prepared.length);
  return { mv, rowCount: prepared.length, followUp: [] };
}

async function confirmRepairRateCard62(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number; followUp: string[] }> {
  if (!caller.scope.commercialAllowed) throw new AppError('FORBIDDEN_COMMERCIAL', COMMERCIAL_HIDDEN);
  const errors: FieldError[] = [];
  if (rows.length === 0) {
    validationFailed('Rate card has no rows.', [{ field: 'rows', reason: 'rows_required' }]);
  }
  const componentIds = await resolveComponentIds(tx, rows, errors);
  const cityCache = new Map<string, string | null>();
  const vendorCache = new Map<string, string | null>();
  const faultCache = new Map<string, { id: string; serviceOnly: boolean } | null>();
  const prepared: Array<{
    row: Record<string, unknown>;
    rateCode: string;
    cityId: string | null;
    vendorId: string | null;
    trade: number;
    componentName: string;
    faultId: string;
    faultSubtype: string;
    unit: number;
    repair: string | null;
    ceiling: string | null;
    taxBp: number;
    plausible: boolean;
  }> = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const n = rowNoOf(row, i);
    const trade = readInt(row, 'trade_code', n, errors, { required: true, min: 3710, max: 3790 });
    const componentName = readStr(row, 'component_name', n, errors);
    const faultName = readStr(row, 'fault_name', n, errors);
    const unit = readInt(row, 'unit_code', n, errors, { required: true, min: 9161, max: 9174 });
    const repair = readOptPaise(row, 'repair_rate_paise', n, errors);
    const ceiling = readOptPaise(row, 'boq_ceiling_paise', n, errors);
    const taxBp = readInt(row, 'tax_bp', n, errors, { required: false, min: 0, max: 10000 }) ?? 1800;
    const faultSubtype = optStr(row, 'fault_subtype') ?? '';
    const cityCode = optStr(row, 'city_code');
    const vendorName = optStr(row, 'vendor_name') ?? optStr(row, 'vendor_code');
    let cityId: string | null = null;
    if (cityCode !== null) {
      const key = cityCode.toUpperCase();
      if (!cityCache.has(key)) {
        const res = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.city WHERE active = true AND city_code = $1::text LIMIT 1`,
          [key],
        );
        cityCache.set(key, res.rows[0]?.id ?? null);
      }
      cityId = cityCache.get(key) ?? null;
      if (cityId === null) errors.push({ row: n, field: 'city_code', reason: 'unknown_reference' });
    }
    let vendorId: string | null = null;
    if (vendorName !== null) {
      const key = vendorName.toLowerCase();
      if (!vendorCache.has(key)) {
        const res = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.vendor_company WHERE active = true AND lower(btrim(legal_name)) = lower(btrim($1::text)) LIMIT 1`,
          [vendorName],
        );
        vendorCache.set(key, res.rows[0]?.id ?? null);
      }
      vendorId = vendorCache.get(key) ?? null;
      if (vendorId === null) errors.push({ row: n, field: 'vendor_name', reason: 'unknown_reference' });
    }
    let faultId: string | null = null;
    let serviceOnly = false;
    if (faultName !== '') {
      const key = faultName.toLowerCase();
      if (!faultCache.has(key)) {
        const res = await tx.query<{ id: string; is_service_only: boolean }>(
          `SELECT id::text AS id, is_service_only FROM tvastar.cpo_fault
           WHERE active = true AND lower(btrim(fault_name)) = lower(btrim($1::text)) LIMIT 1`,
          [faultName],
        );
        const hit = res.rows[0];
        faultCache.set(key, hit === undefined ? null : { id: hit.id, serviceOnly: hit.is_service_only });
      }
      const fault = faultCache.get(key) ?? null;
      if (fault === null) errors.push({ row: n, field: 'fault_name', reason: 'unknown_active_fault' });
      else {
        faultId = fault.id;
        serviceOnly = fault.serviceOnly;
      }
    }
    // Replacement ceilings (INR_EACH / INR_SQFT) never attach to INR_JOB servicing faults (R06, DM-W307).
    if (
      ceiling !== null
      && (serviceOnly || isServicingFaultName(faultName, faultSubtype))
      && (unit === UNIT_CODE_INR_EACH || unit === UNIT_CODE_INR_SQFT)
    ) {
      errors.push({ row: n, field: 'boq_ceiling_paise', reason: 'replacement_ceiling_on_servicing_fault' });
    }
    if (faultId !== null && trade !== null && unit !== null) {
      prepared.push({
        row,
        rateCode: optStr(row, 'rate_code') ?? `RC-${String(n).padStart(4, '0')}`,
        cityId,
        vendorId,
        trade,
        componentName,
        faultId,
        faultSubtype,
        unit,
        repair,
        ceiling,
        taxBp,
        plausible: row.is_plausible === undefined ? true : readBool(row, 'is_plausible'),
      });
    }
  }
  finish(errors, 'Repair rate-card rows failed validation.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: prepared.length }, prepared.length);
  for (const p of prepared) {
    const componentId = componentIds.get(`${p.trade}|${p.componentName.toLowerCase()}`);
    if (componentId === undefined) validationFailed('A rate row has no taxonomy component.', [{ field: 'component_name', reason: 'unknown_active_component' }]);
    await tx.query(
      `INSERT INTO tvastar.cpo_repair_rate_card_row (
         master_version_id, rate_code, city_id, vendor_company_id, trade_code, component_id, fault_id,
         fault_subtype, unit_code, repair_rate_paise, boq_ceiling_paise, tax_bp, is_plausible, extra_fields_json
       ) VALUES (
         $1::bigint, $2::text, $3::bigint, $4::bigint, $5::smallint, $6::bigint, $7::bigint,
         $8::text, $9::smallint, $10::bigint, $11::bigint, $12::int, $13::boolean, $14::jsonb
       )`,
      [
        mv.id, p.rateCode, p.cityId, p.vendorId, p.trade, componentId, p.faultId,
        p.faultSubtype, p.unit, p.repair, p.ceiling, p.taxBp, p.plausible, extraJson(p.row),
      ],
    );
  }
  await insertCpoListAudit(tx, caller, mv, 9946, prepared.length);
  return { mv, rowCount: prepared.length, followUp: [] };
}

async function confirmTicketingTaxonomy63(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
): Promise<{ mv: MasterVersionSummary; rowCount: number; followUp: string[] }> {
  const errors: FieldError[] = [];
  if (rows.length === 0) {
    validationFailed('Taxonomy has no rows.', [{ field: 'rows', reason: 'rows_required' }]);
  }
  const seen = new Set<string>();
  const prepared = rows.map((row, i) => {
    const n = rowNoOf(row, i);
    const trade = readInt(row, 'trade_code', n, errors, { required: true, min: 3710, max: 3790 });
    const componentName = readStr(row, 'component_name', n, errors);
    if (CPO_CATCH_ALL_NAME.test(componentName)) errors.push({ row: n, field: 'component_name', reason: 'catch_all_name_forbidden' });
    const faultName = optStr(row, 'fault_name');
    if (faultName !== null && CPO_CATCH_ALL_NAME.test(faultName)) errors.push({ row: n, field: 'fault_name', reason: 'catch_all_name_forbidden' });
    const key = `${trade ?? ''}|${componentName.toLowerCase()}`;
    const active = row.active === undefined ? true : readBool(row, 'active');
    if (active && seen.has(key)) errors.push({ row: n, field: 'component_name', reason: 'duplicate_active_component' });
    if (active) seen.add(key);
    const build = readInt(row, 'build_po_type_code', n, errors, { required: true, min: 9101, max: 9113 });
    if (build === 9112) throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
    return {
      row,
      trade,
      componentName,
      faultName,
      active,
      boq: readInt(row, 'boq_package_code', n, errors, { required: true, min: 9151, max: 9159 }),
      build,
      asset: readOptCode(row, 'asset_category_code', n, errors, 9581, 9590),
      zone: readInt(row, 'default_zone_3d_code', n, errors, { required: true, min: 3610, max: 3670 }),
      affected: readOptCode(row, 'default_affected_code', n, errors, 5910, 5925),
      mask: readOptCode(row, 'site_exclusion_mask', n, errors, 0, 15) ?? 0,
    };
  });
  finish(errors, 'Ticketing taxonomy rows failed validation.');
  const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, '', { row_count: prepared.length }, prepared.length);
  for (const p of prepared) {
    // Upsert by the active (trade, lower(btrim(name))) key so policy / rate rows keep a stable component id (0018 guard).
    const existing = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.cpo_component
       WHERE active = true AND trade_code = $1::smallint AND lower(btrim(component_name)) = lower(btrim($2::text))
       LIMIT 1`,
      [p.trade, p.componentName],
    );
    const existingId = existing.rows[0]?.id;
    if (existingId === undefined) {
      await tx.query(
        `INSERT INTO tvastar.cpo_component (
           master_version_id, trade_code, component_name, boq_package_code, build_po_type_code,
           asset_category_code, default_zone_3d_code, default_affected_code, site_exclusion_mask, active, extra_fields_json
         ) VALUES ($1::bigint, $2::smallint, $3::text, $4::smallint, $5::smallint, $6::smallint, $7::smallint, $8::smallint, $9::smallint, $10::boolean, $11::jsonb)`,
        [mv.id, p.trade, p.componentName, p.boq, p.build, p.asset, p.zone, p.affected, p.mask, p.active, extraJson(p.row)],
      );
    } else {
      await tx.query(
        `UPDATE tvastar.cpo_component
         SET master_version_id = $2::bigint, boq_package_code = $3::smallint, build_po_type_code = $4::smallint,
             asset_category_code = $5::smallint, default_zone_3d_code = $6::smallint, default_affected_code = $7::smallint,
             site_exclusion_mask = $8::smallint, active = $9::boolean,
             extra_fields_json = extra_fields_json || $10::jsonb, version = version + 1
         WHERE id = $1::bigint`,
        [existingId, mv.id, p.boq, p.build, p.asset, p.zone, p.affected, p.mask, p.active, extraJson(p.row)],
      );
    }
    if (p.faultName !== null) {
      const fault = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.cpo_fault WHERE active = true AND lower(btrim(fault_name)) = lower(btrim($1::text)) LIMIT 1`,
        [p.faultName],
      );
      if (fault.rows[0] === undefined) {
        await tx.query(
          `INSERT INTO tvastar.cpo_fault (master_version_id, fault_name) VALUES ($1::bigint, $2::text)`,
          [mv.id, p.faultName],
        );
      }
    }
  }
  await insertCpoListAudit(tx, caller, mv, 9947, prepared.length);
  return { mv, rowCount: prepared.length, followUp: [] };
}

async function confirmRows(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  entry: FileListEntry,
  keeperRoleCode: number,
  body: ConfirmBody,
  rows: Record<string, unknown>[],
  documentRows: Record<string, unknown>[],
  schedule: ScheduleMeta | null,
  fileId: string,
  parsedDocumentId: string,
  secondaryFileId: string | null,
): Promise<{ mv: MasterVersionSummary; rowCount: number; autoCodes: string[]; followUp: string[] }> {
  try {
    if ([1, 2, 3, 10, 17, 20, 21, 22, 23].includes(entry.listNo)) {
      const templates = checklistTemplates(entry.listNo, rows, documentRows);
      const mv = await insertVersion(tx, caller, entry, keeperRoleCode, body, entry.subKey, {
        row_count: rows.length + documentRows.length,
        secondary_file_id: secondaryFileId,
      }, rows.length + documentRows.length);
      const rowCount = await insertChecklists(tx, mv.id, templates);
      return { mv, rowCount, autoCodes: [], followUp: [] };
    }
    if (entry.listNo === 12) {
      const saved = await confirmRates(tx, caller, entry, keeperRoleCode, body, rows, fileId, parsedDocumentId);
      return { ...saved, followUp: [] };
    }
    if (entry.listNo === 13) {
      const saved = await confirmBoq(tx, caller, entry, keeperRoleCode, body, rows, fileId, parsedDocumentId);
      return { ...saved, followUp: [] };
    }
    if (entry.listNo === 15) {
      const saved = await confirmPastBoq(tx, caller, entry, keeperRoleCode, body, rows, fileId, parsedDocumentId);
      return { ...saved, autoCodes: [], followUp: [] };
    }
    if (entry.listNo === 16) {
      if (schedule === null) {
        validationFailed('Schedule confirm needs is_occ_store, project_type_code, max_duration_days, and quality_stage_days.', [
          { field: 'list_meta', reason: 'schedule_meta_required' },
        ]);
      }
      const saved = await confirmSchedule(tx, caller, entry, keeperRoleCode, body, rows, schedule, fileId, parsedDocumentId, secondaryFileId);
      return { ...saved, autoCodes: [], followUp: [] };
    }
    if (entry.listNo === 33) {
      const saved = await confirmVendors(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [] };
    }
    if (entry.listNo === 55) {
      const saved = await confirmCities(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [], followUp: [] };
    }
    if (entry.listNo === 56) {
      const saved = await confirmCatalogue(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [], followUp: [] };
    }
    if (entry.listNo === 61) {
      const saved = await confirmPolicyMatrix61(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [] };
    }
    if (entry.listNo === 62) {
      const saved = await confirmRepairRateCard62(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [] };
    }
    if (entry.listNo === 63) {
      const saved = await confirmTicketingTaxonomy63(tx, caller, entry, keeperRoleCode, body, rows);
      return { ...saved, autoCodes: [] };
    }
    const saved = await confirmSimpleFiles(tx, caller, entry, keeperRoleCode, body, rows, fileId);
    return { ...saved, autoCodes: [], followUp: [] };
  } catch (err) {
    rethrowPg(err);
  }
}

async function loadAffected(
  tx: PoolClient,
  entry: FileListEntry,
  exactVersionId: string | null,
  activeVersionId: string | null,
): Promise<Record<string, unknown>[]> {
  const checklist = [1, 2, 3, 10, 17, 20, 21, 22, 23].includes(entry.listNo);
  if (!checklist && entry.listNo !== 16) return [];
  if (checklist) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT DISTINCT s.id::text AS id, s.store_code, s.name, s.status_code, pinned.pinned_version_id
       FROM (
         SELECT cr.store_id, ct.master_version_id::text AS pinned_version_id
         FROM tvastar.checklist_run cr
         JOIN tvastar.checklist_template ct ON ct.id = cr.checklist_template_id
         JOIN tvastar.master_version mv ON mv.id = ct.master_version_id
         WHERE mv.kind_code = 9708 AND mv.sub_key = $1::text
         UNION
         SELECT ta.store_id, ta.template_version_id::text
         FROM tvastar.tdd_assessment ta
         WHERE $2::int = 1 AND ta.template_version_id IS NOT NULL
         UNION
         SELECT ta.store_id, ta.doc_template_version_id::text
         FROM tvastar.tdd_assessment ta
         WHERE $2::int = 1 AND ta.doc_template_version_id IS NOT NULL
       ) pinned
       JOIN tvastar.store s ON s.id = pinned.store_id
       WHERE s.status_code NOT IN (1006, 1008, 1009)
         AND (
           ($3::text IS NOT NULL AND pinned.pinned_version_id = $3::text)
           OR ($3::text IS NULL AND ($4::text IS NULL OR pinned.pinned_version_id IS DISTINCT FROM $4::text))
         )
       ORDER BY s.id::text
       LIMIT 500`,
      [entry.subKey, entry.listNo, exactVersionId, activeVersionId],
    );
    return res.rows;
  }
  const res = await tx.query<Record<string, unknown>>(
    `SELECT DISTINCT s.id::text AS id, s.store_code, s.name, s.status_code,
            sa.schedule_master_version_id::text AS pinned_version_id
     FROM tvastar.schedule_activity sa
     JOIN tvastar.store s ON s.id = sa.store_id
     JOIN tvastar.master_version mv ON mv.id = sa.schedule_master_version_id
     WHERE mv.kind_code = 9707
       AND s.status_code NOT IN (1006, 1008, 1009)
       AND (
         ($1::text IS NOT NULL AND sa.schedule_master_version_id::text = $1::text)
         OR ($1::text IS NULL AND ($2::text IS NULL OR sa.schedule_master_version_id::text IS DISTINCT FROM $2::text))
       )
     ORDER BY s.id::text
     LIMIT 500`,
    [exactVersionId, activeVersionId],
  );
  return res.rows;
}

async function loadRows(
  tx: PoolClient,
  entry: FileListEntry,
  versionId: string | null,
  offset: number,
  limit: number,
  q: string | undefined,
  commercialAllowed: boolean,
): Promise<Record<string, unknown>[]> {
  if ((entry.listNo === 12 || entry.listNo === 15 || entry.listNo === 62) && !commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', COMMERCIAL_HIDDEN);
  }
  const like = likeParam(q);
  if (entry.listNo === 61 || entry.listNo === 62) {
    const pinned = versionId ?? (await loadActiveMasterVersion(tx, entry.kindCode, ''))?.id ?? null;
    if (pinned === null) return [];
    if (entry.listNo === 61) {
      const res = await tx.query<Record<string, unknown>>(
        `SELECT pmr.id::text AS id, pmr.master_version_id::text AS master_version_id,
                pmr.rule_code, pmr.site_kind_code, pmr.trade_code,
                pmr.component_id::text AS component_id, cc.component_name,
                pmr.fault_id::text AS fault_id, cf.fault_name,
                pmr.affected_code, pmr.extent_code, pmr.severity_code,
                pmr.entitlement_band_code, pmr.containment_hours, pmr.restoration_hours,
                pmr.bis_standard_ref, pmr.status_code, pmr.rationale, pmr.extra_fields_json
         FROM tvastar.cpo_policy_matrix_row pmr
         JOIN tvastar.cpo_component cc ON cc.id = pmr.component_id
         LEFT JOIN tvastar.cpo_fault cf ON cf.id = pmr.fault_id
         WHERE pmr.master_version_id = $4::bigint
           AND ($3::text IS NULL OR pmr.rule_code ILIKE $3::text OR cc.component_name ILIKE $3::text)
         ORDER BY pmr.rule_code ASC
         OFFSET $1 LIMIT $2`,
        [offset, limit, like, pinned],
      );
      return res.rows;
    }
    const res = await tx.query<Record<string, unknown>>(
      `SELECT rrc.id::text AS id, rrc.master_version_id::text AS master_version_id,
              rrc.rate_code, rrc.city_id::text AS city_id, c.city_code,
              rrc.vendor_company_id::text AS vendor_company_id, vc.legal_name AS vendor_name,
              rrc.trade_code, rrc.component_id::text AS component_id, cc.component_name,
              rrc.fault_id::text AS fault_id, cf.fault_name, rrc.fault_subtype,
              rrc.unit_code, rrc.repair_rate_paise::text AS repair_rate_paise,
              rrc.boq_ceiling_paise::text AS boq_ceiling_paise,
              rrc.tax_bp, rrc.is_plausible, rrc.extra_fields_json
       FROM tvastar.cpo_repair_rate_card_row rrc
       JOIN tvastar.cpo_component cc ON cc.id = rrc.component_id
       JOIN tvastar.cpo_fault cf ON cf.id = rrc.fault_id
       LEFT JOIN tvastar.city c ON c.id = rrc.city_id
       LEFT JOIN tvastar.vendor_company vc ON vc.id = rrc.vendor_company_id
       WHERE rrc.master_version_id = $4::bigint
         AND ($3::text IS NULL OR cc.component_name ILIKE $3::text OR cf.fault_name ILIKE $3::text)
       ORDER BY rrc.trade_code, cc.component_name, cf.fault_name
       OFFSET $1 LIMIT $2`,
      [offset, limit, like, pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 63) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT cc.master_version_id::text AS master_version_id, cc.id::text AS component_id,
              cc.trade_code, cc.boq_package_code,
              cc.build_po_type_code, cc.asset_category_code, cc.default_zone_3d_code,
              cc.component_name, cc.default_affected_code,
              cc.site_exclusion_mask, cc.active, cc.extra_fields_json
       FROM tvastar.cpo_component cc
       WHERE ($3::text IS NULL OR cc.component_name ILIKE $3::text)
       ORDER BY cc.trade_code, cc.component_name
       OFFSET $1 LIMIT $2`,
      [offset, limit, like],
    );
    return res.rows;
  }
  if (entry.listNo === 12) {
    const res = await tx.query<Record<string, unknown>>(
      versionId === null
        ? `WITH latest AS (
             SELECT DISTINCT ON (vendor_company_id, city_id) id
             FROM tvastar.rate_contract_version
             WHERE start_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date
               AND (end_date IS NULL OR end_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date)
             ORDER BY vendor_company_id, city_id, version_no DESC
           )
           SELECT l.id::text AS id, ic.item_code, l.rate_paise, l.tax_bp, l.currency_code, l.extra_fields_json,
                  c.city_code, vc.legal_name AS vendor_name
           FROM tvastar.rate_contract_line l
           JOIN latest ON latest.id = l.rate_contract_version_id
           JOIN tvastar.rate_contract_version rcv ON rcv.id = l.rate_contract_version_id
           JOIN tvastar.item_catalogue ic ON ic.id = l.item_id
           JOIN tvastar.city c ON c.id = rcv.city_id
           JOIN tvastar.vendor_company vc ON vc.id = rcv.vendor_company_id
           WHERE ($3::text IS NULL OR ic.item_code ILIKE $3::text)
           ORDER BY l.id
           OFFSET $1 LIMIT $2`
        : `SELECT l.id::text AS id, ic.item_code, l.rate_paise, l.tax_bp, l.currency_code, l.extra_fields_json
           FROM tvastar.rate_contract_line l
           JOIN tvastar.item_catalogue ic ON ic.id = l.item_id
           WHERE l.rate_contract_version_id = $4::bigint
             AND ($3::text IS NULL OR ic.item_code ILIKE $3::text)
           ORDER BY l.id
           OFFSET $1 LIMIT $2`,
      [offset, limit, like, versionId],
    );
    return res.rows;
  }
  if (entry.listNo === 33) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT id::text AS id, legal_name, kind_code, active, extra_fields_json
       FROM tvastar.vendor_company
       WHERE ($3::text IS NULL OR legal_name ILIKE $3::text)
       ORDER BY legal_name
       OFFSET $1 LIMIT $2`,
      [offset, limit, like],
    );
    return res.rows;
  }
  if (entry.listNo === 55) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT id::text AS id, city_code, name, zone_id::text AS zone_id, active, extra_fields_json
       FROM tvastar.city
       WHERE ($3::text IS NULL OR name ILIKE $3::text OR city_code ILIKE $3::text)
       ORDER BY city_code
       OFFSET $1 LIMIT $2`,
      [offset, limit, like],
    );
    return res.rows;
  }
  if (entry.listNo === 56) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT id::text AS id, item_code, default_po_type_code, unit, specification, active, extra_fields_json
       FROM tvastar.item_catalogue
       WHERE ($3::text IS NULL OR item_code ILIKE $3::text)
       ORDER BY item_code
       OFFSET $1 LIMIT $2`,
      [offset, limit, like],
    );
    return res.rows;
  }
  const active = versionId === null ? await loadActiveMasterVersion(tx, entry.kindCode, entry.subKey) : null;
  const pinned = versionId ?? active?.id ?? null;
  if (pinned === null) return [];
  if ([1, 2, 3, 10, 17, 20, 21, 22, 23].includes(entry.listNo)) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT i.item_code, i.section, i.zone, i.prompt, i.severity_code, i.is_critical, i.is_blocker_item,
              i.requires_photo, i.filled_by_hint, i.how_to_json, i.extra_fields_json, i.sort_order, t.checklist_key
       FROM tvastar.checklist_template_item i
       JOIN tvastar.checklist_template t ON t.id = i.checklist_template_id
       WHERE t.master_version_id = $4::bigint
         AND ($3::text IS NULL OR i.item_code ILIKE $3::text OR i.prompt ILIKE $3::text)
       ORDER BY t.checklist_key, i.sort_order
       OFFSET $1 LIMIT $2`,
      [offset, limit, like, pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 13) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT nominal_sqft, package_code, work_category, item_code, title, specification, unit, unit_code,
              default_qty, scaling_kind_code, size_spec, finish_spec, where_to_buy, extra_fields_json, sort_order
       FROM tvastar.boq_template_line
       WHERE master_version_id = $4::bigint AND ($3::text IS NULL OR item_code ILIKE $3::text)
       ORDER BY nominal_sqft, sort_order
       OFFSET $1 LIMIT $2`,
      [offset, limit, like, pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 16) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT activity_code, phase, title, responsible_role_code, start_day, end_day, is_hold_point,
              quality_stage_no, depends_on_activity_codes, extra_fields_json, sort_order
       FROM tvastar.schedule_template_item
       WHERE master_version_id = $4::bigint AND ($3::text IS NULL OR activity_code ILIKE $3::text OR title ILIKE $3::text)
       ORDER BY sort_order
       OFFSET $1 LIMIT $2`,
      [offset, limit, like, pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 15) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT city_id::text AS city_id, reference_store_name, carpet_area_sqft, package_code, item_code,
              specification, unit, quantity, rate_paise, total_paise, currency_code, vendor_name, extra_fields_json
       FROM tvastar.past_boq_benchmark
       WHERE master_version_id = $4::bigint AND ($3::text IS NULL OR item_code ILIKE $3::text)
       ORDER BY id
       OFFSET $1 LIMIT $2`,
      [offset, limit, like, pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 9) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT id::text AS id, file_id::text AS file_id, notes FROM tvastar.sdr_format_template WHERE master_version_id = $1::bigint`,
      [pinned],
    );
    return res.rows;
  }
  if (entry.listNo === 58) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT template_sqft, file_id::text AS file_id FROM tvastar.layout_template
       WHERE master_version_id = $1::bigint ORDER BY template_sqft OFFSET $2 LIMIT $3`,
      [pinned, offset, limit],
    );
    return res.rows;
  }
  if (entry.listNo === 42) {
    const res = await tx.query<Record<string, unknown>>(
      `SELECT slot_name, supplier_role_code, template_file_id::text AS template_file_id, sort_order
       FROM tvastar.handover_doc_slot WHERE master_version_id = $1::bigint ORDER BY sort_order OFFSET $2 LIMIT $3`,
      [pinned, offset, limit],
    );
    return res.rows;
  }
  const res = await tx.query<Record<string, unknown>>(
    `SELECT section_name, source_link, sort_order FROM tvastar.store_review_section
     WHERE master_version_id = $1::bigint ORDER BY sort_order OFFSET $2 LIMIT $3`,
    [pinned, offset, limit],
  );
  return res.rows;
}

async function handleGet(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const query = PageQuerySchema.parse(req.query);
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  const window = pageWindow(query);
  const subKey = scheduleSubKey(entry, query.sub_key);
  const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller, { requireCommercial: entry.isCommercial });
    const active = await loadActiveMasterVersion(tx, entry.kindCode, subKey);
    const rows = await loadRows(tx, { ...entry, subKey }, query.version_id ?? null, window.offset, window.limit, query.q, caller.scope.commercialAllowed);
    const versions = await tx.query<{ n: string }>(
      entry.listNo === 16
        ? `SELECT count(*)::text AS n FROM tvastar.master_version
           WHERE kind_code = $1::smallint AND (sub_key = '' OR sub_key LIKE 'project_type:%')`
        : `SELECT count(*)::text AS n FROM tvastar.master_version WHERE kind_code = $1::smallint AND sub_key = $2::text`,
      [entry.kindCode, subKey],
    );
    const open = await tx.query<Record<string, unknown>>(
      `SELECT id::text AS id, status_code, version, error_text, created_at,
              jsonb_array_length(COALESCE(extracted_json->'rows', '[]'::jsonb)) AS row_count
       FROM tvastar.parsed_document
       WHERE store_id IS NULL AND status_code IN (8710, 8720, 8740)
         AND extracted_json->>'list_no' = $1::text
       ORDER BY created_at DESC LIMIT 1`,
      [String(entry.listNo)],
    );
    const task = await tx.query<{ id: string; status_code: number }>(
      `SELECT id::text AS id, status_code FROM tvastar.task
       WHERE step_key = $1::text AND status_code IN (8310, 8320)
       ORDER BY id DESC LIMIT 1`,
      [`ml_${entry.listNo}_setup`],
    );
    const openRow = open.rows[0];
    return {
      list_no: entry.listNo,
      title: entry.title,
      kind_code: entry.kindCode,
      sub_key: subKey,
      active_version: active,
      rows,
      extra_columns: collectExtraColumns(rows.map((row) => ({ extra_fields_json: row.extra_fields_json }))),
      next_cursor: rows.length === window.limit ? String(window.offset + window.limit) : null,
      version_count: Number(versions.rows[0]?.n ?? 0),
      open_parsed_document: openRow === undefined ? null : {
        ...openRow,
        created_at: toUtcIso(openRow.created_at as string | Date | null),
      },
      setup_task: task.rows[0] ?? null,
    };
  });
  return replySuccess(req, reply, data);
}

async function handleVersions(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const query = PageQuerySchema.parse(req.query);
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  const subKey = scheduleSubKey(entry, query.sub_key);
  const window = pageWindow(query);
  const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller, { requireCommercial: entry.isCommercial });
    const versions = await tx.query<Record<string, unknown>>(
      entry.listNo === 16
        ? `SELECT id::text AS id, kind_code, sub_key, version_no, effective_from, effective_to, change_reason,
                  replaces_version_id::text AS replaces_version_id
           FROM tvastar.master_version
           WHERE kind_code = $1::smallint AND (sub_key = '' OR sub_key LIKE 'project_type:%')
           ORDER BY version_no DESC LIMIT 100`
        : `SELECT id::text AS id, kind_code, sub_key, version_no, effective_from, effective_to, change_reason,
                  replaces_version_id::text AS replaces_version_id
           FROM tvastar.master_version
           WHERE kind_code = $1::smallint AND sub_key = $2::text
           ORDER BY version_no DESC LIMIT 100`,
      [entry.kindCode, subKey],
    );
    const rows = query.version_id === undefined
      ? []
      : await loadRows(tx, { ...entry, subKey }, query.version_id, window.offset, window.limit, query.q, caller.scope.commercialAllowed);
    return {
      list_no: entry.listNo,
      versions: versions.rows.map((row) => ({
        ...row,
        effective_from: toUtcIso(row.effective_from as string | Date | null),
        effective_to: toUtcIso(row.effective_to as string | Date | null),
      })),
      rows,
      extra_columns: collectExtraColumns(rows.map((row) => ({ extra_fields_json: row.extra_fields_json }))),
      next_cursor: rows.length === window.limit ? String(window.offset + window.limit) : null,
    };
  });
  return replySuccess(req, reply, data);
}

async function handleAffected(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const query = PageQuerySchema.parse(req.query);
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  const subKey = scheduleSubKey(entry, query.sub_key);
  const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller, { requireCommercial: entry.isCommercial });
    const active = await loadActiveMasterVersion(tx, entry.kindCode, subKey);
    const stores = await loadAffected(tx, { ...entry, subKey }, query.version_id ?? null, active?.id ?? null);
    return { list_no: entry.listNo, active_version_id: active?.id ?? null, stores };
  });
  return replySuccess(req, reply, data);
}

async function handleTemplate(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  await withSettingsReadTx(deps.pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller, { requireCommercial: entry.isCommercial });
  });
  const buffer = buildXlsxTemplateBuffer(templateSheets(entry.listNo));
  reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  reply.header('Content-Disposition', `attachment; filename="master-list-${entry.listNo}-template.xlsx"`);
  reply.header('Cache-Control', 'private, no-cache');
  return reply.send(buffer);
}

async function handleParse(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const body = ParseBodySchema.parse(req.body);
  if (entry.listNo === 16) ScheduleMetaSchema.parse(body.list_meta);
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  return executeSettingsWrite(req, reply, deps, caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, {
      requireSettingsKeeper: true,
      requireCommercial: entry.isCommercial,
      policyPredicate: (policy) =>
        policy.allowedActions.includes(`ml.${entry.listNo}.manage`)
        || policy.roleCode === entry.keeperRoleCode
        || (entry.keeperRoleCode === ROLE_CODE.PROCUREMENT_TEAM && policy.roleCode === ROLE_CODE.PROCUREMENT_HEAD),
    });
    const blob = await loadBlob(tx, body.file_id, entry, caller);
    const store = requireObjectStore(deps);
    const bytes = await store.getCommittedBuffer(blob.sha256, blob.size_bytes);
    let secondary: { bytes: Buffer; filename: string } | null = null;
    if (body.secondary_file_id !== undefined) {
      const second = await loadBlob(tx, body.secondary_file_id, entry, caller);
      secondary = { bytes: await store.getCommittedBuffer(second.sha256, second.size_bytes), filename: second.original_filename };
    }
    const sniffed = sniffMime(bytes);
    const manualFile = sniffed === 'application/pdf' || sniffed === 'image/png' || sniffed === 'image/jpeg' || sniffed === 'image/webp';
    let draft: Draft | 'fallback' = 'fallback';
    if (!manualFile) {
      try {
        draft = draftFromParse(await Promise.resolve(parseMasterListWorkbook(
          entry.listNo,
          bytes,
          await parserOptions(tx, entry, body.list_meta, secondary),
        )));
      } catch (err) {
        if (err instanceof AppError) throw err;
        validationFailed('The workbook could not be read. Upload the standard template.', [
          { field: 'file_id', reason: 'workbook_unreadable' },
        ]);
      }
    }
    const validDraft: Draft | null = manualFile || draft === 'fallback' ? null : draft;
    const failed = validDraft === null;
    const extracted = validDraft === null
      ? { list_no: entry.listNo, rows: [], extra_columns: [], needs_manual_rows: true, secondary_file_id: body.secondary_file_id ?? null }
      : {
          list_no: entry.listNo,
          rows: validDraft.rows,
          document_rows: validDraft.documentRows,
          extra_columns: validDraft.extraColumns,
          new_item_codes: validDraft.newItemCodes,
          schedule: validDraft.schedule,
          secondary_file_id: body.secondary_file_id ?? null,
        };
    const stored = await insertParsedDocument(
      tx,
      blob,
      validDraft === null ? documentKindFor(entry.listNo) : validDraft.documentKind,
      failed ? 8740 : 8720,
      extracted,
      failed ? LAYOUT_HINT : null,
    );
    const rowCount = validDraft === null ? 0 : validDraft.rows.length + validDraft.documentRows.length;
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9912,
      subjectTable: 'parsed_document',
      subjectId: stored.id,
      delta: {
        after: { status_code: failed ? 8740 : 8720 },
        row_count: rowCount,
        reason_code: 'MASTER_LIST_PARSE',
      },
    });
    void keeperRoleCode;
    return {
      status: failed ? 201 : rowCount > 500 ? 202 : 201,
      data: {
        parsed_document_id: stored.id,
        status_code: failed ? 8740 : 8720,
        version: stored.version,
        row_count: rowCount,
        extra_columns: validDraft === null ? [] : validDraft.extraColumns,
        new_item_codes: validDraft === null ? [] : validDraft.newItemCodes,
        error_text: failed ? LAYOUT_HINT : null,
      },
      receipt: makeWriteReceipt(auditId, stored.version),
    };
  });
}

function scheduleFrom(body: ConfirmBody, stored: unknown): ScheduleMeta | null {
  const meta = ScheduleMetaSchema.safeParse(body.list_meta);
  if (meta.success) return meta.data;
  const fromDoc = ScheduleMetaSchema.safeParse(asRecord(stored).schedule);
  return fromDoc.success ? fromDoc.data : null;
}

async function handleConfirm(req: FastifyRequest, reply: FastifyReply, deps: SettingsRouteDeps): Promise<unknown> {
  const entry = fileListEntry(listNoFrom(req));
  const body = ConfirmBodySchema.parse(req.body);
  const caller = await resolveCaller(req, deps);
  assertCommercial(entry, caller);
  return executeSettingsWrite(req, reply, deps, caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, {
      requireSettingsKeeper: true,
      requireCommercial: entry.isCommercial,
      policyPredicate: (policy) =>
        policy.allowedActions.includes(`ml.${entry.listNo}.manage`)
        || policy.roleCode === entry.keeperRoleCode
        || (entry.keeperRoleCode === ROLE_CODE.PROCUREMENT_TEAM && policy.roleCode === ROLE_CODE.PROCUREMENT_HEAD),
    });
    const locked = await tx.query<{
      id: string;
      version: number;
      status_code: number;
      file_id: string;
      extracted_json: unknown;
    }>(
      `SELECT id::text AS id, version, status_code, file_id::text AS file_id, extracted_json
       FROM tvastar.parsed_document
       WHERE id = $1::bigint
       FOR UPDATE`,
      [body.parsed_document_id],
    );
    const doc = locked.rows[0];
    if (doc === undefined) throw new AppError('NOT_FOUND', 'Parsed document was not found.');
    if (doc.version !== body.expected_version) {
      throw new AppError('VERSION_CONFLICT', 'Parsed document version does not match.', {
        details: { conflict: conflict(doc.version, doc.status_code) },
      });
    }
    if (doc.status_code !== 8720 && doc.status_code !== 8740) {
      throw new AppError('ILLEGAL_TRANSITION', 'Only a parsed or failed document can be confirmed.', {
        details: { conflict: conflict(doc.version, doc.status_code) },
      });
    }
    const stored = asRecord(doc.extracted_json);
    if (Number(stored.list_no) !== entry.listNo) {
      validationFailed('Parsed document belongs to a different list.', [{ field: 'parsed_document_id', reason: 'list_mismatch' }]);
    }
    let rows = asRecords(stored.rows);
    let documentRows = asRecords(stored.document_rows);
    if (doc.status_code === 8740) {
      if (body.manual_rows === undefined || body.manual_rows.length === 0) {
        validationFailed('Enter manual_rows to confirm a document the template parser could not read.', [
          { field: 'manual_rows', reason: 'manual_rows_required' },
        ]);
      }
      rows = body.manual_rows;
      documentRows = body.document_rows ?? [];
    } else if (body.manual_rows !== undefined) {
      validationFailed('manual_rows are only accepted after a failed parse.', [
        { field: 'manual_rows', reason: 'manual_rows_not_allowed' },
      ]);
    }
    const schedule = entry.listNo === 16 ? scheduleFrom(body, stored) : null;
    const saved = await confirmRows(
      tx,
      caller,
      entry,
      keeperRoleCode,
      body,
      rows,
      documentRows,
      schedule,
      doc.file_id,
      doc.id,
      typeof stored.secondary_file_id === 'string' ? stored.secondary_file_id : null,
    );
    await tx.query(
      `UPDATE tvastar.parsed_document
       SET status_code = 8730, confirmed_by = $2::bigint, confirmed_at = now(), version = version + 1
       WHERE id = $1::bigint AND version = $3::int`,
      [doc.id, caller.userId, doc.version],
    );
    const closed = await closeOpenTasksByStepKey(tx, {
      stepKey: `ml_${entry.listNo}_setup`,
      actorUserId: caller.userId,
    });
    const reasonCode = entry.listNo === 33 ? 'VENDOR_LIST_CONFIRM' : 'MASTER_LIST_CONFIRM';
    const auditId = await auditMaster(tx, caller, saved.mv, saved.rowCount, reasonCode);
    const affected = saved.mv.replaces_version_id === null
      ? []
      : await loadAffected(tx, entry, saved.mv.replaces_version_id, null);
    return {
      status: 201,
      data: {
        master_version: saved.mv,
        row_count: saved.rowCount,
        auto_upserted_item_codes: saved.autoCodes,
        follow_up_task_ids: [...saved.followUp, ...closed],
        // The osTicket push is operator-driven via the Zero-Admin Studio (preview -> apply); the API never calls osTicket here.
        osticket_studio_follow_up: entry.listNo === 61 ? 'sync_sla_and_topics' : entry.listNo === 63 ? 'sync_lists_and_stores' : null,
        affected_stores: affected,
      },
      receipt: makeWriteReceipt(auditId, saved.mv.version_no),
    };
  });
}

export function registerMasterListsRoutes(app: FastifyInstance, deps: SettingsRouteDeps): void {
  app.get('/api/v1/settings/lists/:listNo', async (req, reply) => handleGet(req, reply, deps));
  app.get('/api/v1/settings/lists/:listNo/versions', async (req, reply) => handleVersions(req, reply, deps));
  app.get('/api/v1/settings/lists/:listNo/affected-stores', async (req, reply) => handleAffected(req, reply, deps));
  app.get('/api/v1/settings/lists/:listNo/template', async (req, reply) => handleTemplate(req, reply, deps));
  app.post('/api/v1/settings/lists/:listNo/parse', async (req, reply) => handleParse(req, reply, deps));
  app.post('/api/v1/settings/lists/:listNo/confirm', async (req, reply) => handleConfirm(req, reply, deps));
}
