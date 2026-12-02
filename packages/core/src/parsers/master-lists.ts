// packages/core/src/parsers/master-lists.ts
// Deterministic-first parsers for:
// - All 20 active s_ml_* master lists (List 6 refused with NOT_FOUND per DM-W428)
// - People & Access Roster workbook (9378, DM-W459, DM-W460; zero hardcoded role permission maps)
// - Geography hierarchy workbook (9379, Zone -> City -> Cluster, DM-W460)
// All support .xlsx/.xls/.csv, Haiku 9820/9858 fallback (DM-W457), extra_fields_json (DM-W458/459/460).
// Zero node:fs, database, or HTTP framework imports (A1).

import {
  parseRateCardWorkbook,
  parseScheduleWorkbook,
  resolvePoTypeCode,
  resolveRoleLabelCode,
  type ParseRateCardOptions,
  type ParseRateCardOutput,
  type ParseScheduleOptions,
  type ParseScheduleOutput,
  type RetiredCodeRejection,
  type ValidationFailedResult,
} from './commercial-sheets.js';
import { isCpoMasterListNo, parseCpoMasterListWorkbook, type ParseCpoMasterListOutput } from './cpo-lists.js';
import {
  buildAiLayoutFallback,
  cellText,
  extractExtraFields,
  isRowEmpty,
  matchHeaderRow,
  multiplyQtyRatePaise,
  normalizeHeaderKey,
  normalizeItemCodeKey,
  normalizeUnit,
  parseBooleanCell,
  parseIsoDateCell,
  parseMoneyToPaise,
  parseQuantityDecimal,
  PARSER_KIND_DETERMINISTIC,
  readWorkbook,
  resolveBoqPackageCode,
  RETIRED_DESIGN_PO_TYPE_CODE,
  type AiLayoutFallbackResult,
  type BinaryInput,
  type BoqPackageCode,
  type ExtraFieldsMap,
  type ParseFieldError,
  type SheetGrid,
  type UnitCode,
  type WorkbookFormat,
} from './workbook.js';

export const ACTIVE_MASTER_LIST_NUMBERS = [
  1, 2, 3, 9, 10, 12, 13, 15, 16, 17, 20, 21, 22, 23, 33, 42, 43, 55, 56, 58,
] as const;

export type ActiveMasterListNo = (typeof ACTIVE_MASTER_LIST_NUMBERS)[number];
export const RETIRED_MASTER_LIST_NUMBERS = [6] as const;

const ACTIVE_LIST_SET = new Set<number>(ACTIVE_MASTER_LIST_NUMBERS);

export interface MasterListNotFoundRejection {
  status: 'rejected';
  httpStatus: 404;
  errorCode: 'NOT_FOUND';
  listNo: number;
  message: string;
}

export interface MasterListParsedResult<TRow = Record<string, unknown>> {
  status: 'parsed';
  parserKindCode: 9810;
  listNo: ActiveMasterListNo;
  documentKindCode: number;
  workbook_format: WorkbookFormat;
  rows: TRow[];
  extra_columns: string[];
  newItemCodes?: string[];
  /** List 1 dual-file companion document rows. */
  document_rows?: List1DocRow[];
  /** List 9 SDR format file metadata. */
  format_metadata?: {
    sheet_names: string[];
    sheet_row_counts: Record<string, number>;
    total_rows: number;
  };
}

export type ParseMasterListOutput =
  | MasterListParsedResult<unknown>
  | ParseRateCardOutput
  | ParseScheduleOutput
  | ValidationFailedResult
  | RetiredCodeRejection
  | MasterListNotFoundRejection
  | ParseCpoMasterListOutput
  | AiLayoutFallbackResult;

export interface ParseMasterListOptions {
  filename?: string;
  /** Optional second file buffer for dual-file Lists 1 (15-doc list) and 17 (paired SOP). */
  secondaryInput?: BinaryInput;
  secondaryFilename?: string;
  /** List 12 rate-card options. */
  rateCard?: ParseRateCardOptions;
  /** List 13 template BOQ nominal size band (100 | 200 | 300) and known item_codes. */
  nominalSqft?: 100 | 200 | 300;
  knownItemCodes?: ReadonlySet<string>;
  /** List 16 schedule options (ServiceHub vs non-ServiceHub project types). */
  schedule?: ParseScheduleOptions;
  /** List 43 optional allowlist of valid source_link record keys. */
  allowedReviewSourceLinks?: ReadonlySet<string>;
  /** List 33 / List 55 optional known active city codes. */
  knownCityCodes?: ReadonlySet<string>;
}

// --- Shared Validation Helpers ----------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CITY_CODE_RE = /^[A-Z]{2,4}$/;
const ZONE_CODE_RE = /^[A-Z0-9_-]{2,20}$/;
const CLUSTER_CODE_RE = /^[A-Z0-9_-]{2,32}$/;

function isValidEmail(raw: string): boolean {
  return EMAIL_RE.test(raw.trim().toLowerCase());
}

function parseSeverityCode(raw: unknown): 9511 | 9512 | 9513 | 9514 | null {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return raw >= 9511 && raw <= 9514 ? (raw as 9511 | 9512 | 9513 | 9514) : null;
  }
  const txt = cellText(raw);
  if (!txt) return null;
  if (/^951[1-4]$/.test(txt)) return Number(txt) as 9511 | 9512 | 9513 | 9514;
  const k = normalizeHeaderKey(txt);
  if (k === 'critical' || k === 'blocker' || k === 'p0') return 9511;
  if (k === 'high' || k === 'major' || k === 'p1') return 9512;
  if (k === 'medium' || k === 'moderate' || k === 'normal' || k === 'p2') return 9513;
  if (k === 'low' || k === 'minor' || k === 'cosmetic' || k === 'p3') return 9514;
  return null;
}

function parseScalingKindCode(raw: unknown): 9541 | 9542 | 9543 | null {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return raw >= 9541 && raw <= 9543 ? (raw as 9541 | 9542 | 9543) : null;
  }
  const txt = cellText(raw);
  if (!txt) return null;
  if (/^954[1-3]$/.test(txt)) return Number(txt) as 9541 | 9542 | 9543;
  const k = normalizeHeaderKey(txt);
  if (k === 'areascaled' || k === 'area' || k === 'scaled') return 9541;
  if (k === 'fixed' || k === 'fixedperstore') return 9542;
  if (k === 'special' || k === 'sitespecific' || k === 'specialsitespecific') return 9543;
  return null;
}

function failValidation(fieldErrors: ParseFieldError[], context: string): ValidationFailedResult {
  return {
    status: 'validation_failed',
    httpStatus: 422,
    errorCode: 'VALIDATION_FAILED',
    field_errors: fieldErrors,
    message: `${context} validation failed with ${fieldErrors.length} error(s).`,
  };
}

function mergeExtraColumnLists(a: readonly string[], b: readonly string[]): string[] {
  const out = [...a];
  const seen = new Set(a);
  for (const col of b) {
    if (!seen.has(col)) {
      seen.add(col);
      out.push(col);
    }
  }
  return out;
}

// --- List Row Interfaces ----------------------------------------------------------------------

export interface List1PartARow {
  row_no: number;
  id: string;
  section: string;
  question: string;
  photo_needed: boolean;
  blocker: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List1DocRow {
  row_no: number;
  id: string;
  document_name: string;
  who_brings: string;
  when_needed: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List2Row {
  row_no: number;
  id: string;
  section: string;
  item: string;
  type: 'BLOCKER' | 'CHECK';
  is_critical: boolean;
  pass_rule: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List3Row {
  row_no: number;
  id: string;
  part: string;
  field: string;
  filled_by: 'Tool' | 'Decision maker' | 'Engineering' | 'Retail team' | 'Reviewer';
  notes: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List10Row {
  row_no: number;
  checklist_name: 'fixture_cl' | 'render_cl' | 'render_ref';
  item_no: string;
  check_text: string;
  checked_by: string;
  must_pass: boolean;
  notes: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List13Row {
  row_no: number;
  nominal_sqft: 100 | 200 | 300;
  package_code: BoqPackageCode;
  work_category: string;
  item_code: string;
  default_po_type_code: number | null;
  title: string;
  specification: string;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode;
  default_qty: string;
  scaling_kind_code: 9541 | 9542 | 9543;
  size_spec: string | null;
  finish_spec: string | null;
  where_to_buy: string | null;
  is_new_item_code: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List15Row {
  row_no: number;
  city_code: string;
  reference_store_name: string;
  carpet_area_sqft: number | null;
  package_code: BoqPackageCode;
  item_code: string;
  specification: string;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode;
  quantity: string;
  rate_paise: number;
  total_paise: number;
  currency_code: 'INR';
  vendor_name: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List17Row {
  row_no: number;
  id: string;
  stage_no: 1 | 2 | 3 | 4 | 5;
  check_text: string;
  pass_when: string;
  how_to_check: string;
  tools_needed: string;
  requires_photo: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List20Or21Row {
  row_no: number;
  item_id: string;
  section: string;
  element: string;
  standard_to_pass: string;
  how_to_check: string;
  compare_with: string;
  severity_code: 9511 | 9512 | 9513 | 9514;
  is_critical: boolean;
  grade: string;
  fix_owner: string;
  photo_group: string;
  photo_condition: string;
  photo_instruction: string;
  reading_to_record: string;
  applies_to: string;
  related_item: string;
  section_k_overlap: string;
  result_options: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List22Row {
  row_no: number;
  item_code: string;
  licence_name: string;
  authority_or_scope: string;
  blocks_go_live: boolean;
  proof_required: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List23Row {
  row_no: number;
  item_code: string;
  zone: string;
  check_text: string;
  standard_to_pass: string;
  photo_kind: 'Day' | 'Reading' | 'QR scan';
  photo_instruction: string;
  reading_to_record: string;
  severity_code: 9511 | 9512 | 9513 | 9514;
  extra_fields_json: ExtraFieldsMap;
}

export interface List33Row {
  row_no: number;
  vendor_name: string;
  kind_code: 9731 | 9732;
  trade_po_type_codes: number[];
  city_codes: string[];
  person_name: string;
  person_email: string;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List42Row {
  row_no: number;
  slot_name: string;
  supplier_role_code: number;
  template_file: string;
  version_label: string;
  effective_from_ist: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List43Row {
  row_no: number;
  section_name: string;
  source_link: string;
  version_label: string;
  effective_from_ist: string;
  extra_fields_json: ExtraFieldsMap;
}

export interface List55Row {
  row_no: number;
  city_name: string;
  city_code: string;
  zone_code: string | null;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List56Row {
  row_no: number;
  item_code: string;
  default_po_type_code: number;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode;
  specification: string;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface List58Row {
  row_no: number;
  template_sqft: 100 | 200 | 300;
  file_ref: string;
  version_label: string;
  effective_from_ist: string;
  change_reason: string;
  extra_fields_json: ExtraFieldsMap;
}

// --- Individual Master List Parsers -----------------------------------------------------------

function parseList1(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List1PartARow> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const partAAliases = {
    id: ['id', 'item_code', 'item code', 'code', 'no'],
    section: ['section', 'category', 'part'],
    question: ['question', 'check_point', 'check point', 'prompt', 'item', 'check'],
    photo_needed: ['photo_needed', 'photo needed', 'requires_photo', 'photo', 'what_to_look_for'],
    blocker: ['blocker', 'critical', 'is_critical', 'hard blocker'],
  } as const;
  const docAliases = {
    id: ['id', 'doc_id', 'no', 'item_code'],
    document_name: ['document_name', 'document name', 'document', 'doc name', 'title'],
    who_brings: ['who_brings', 'who brings', 'owner', 'provider', 'section'],
    when_needed: ['when_needed', 'when needed', 'stage', 'timing', 'milestone'],
  } as const;

  let partASheet: SheetGrid | undefined =
    wb.sheets.find((s) => normalizeHeaderKey(s.name).includes('parta')) ??
    wb.sheets.find((s) => matchHeaderRow(s.rows, partAAliases, ['id', 'section', 'question']) !== null);
  let docSheet: SheetGrid | undefined = wb.sheets.find(
    (s) =>
      s !== partASheet &&
      (normalizeHeaderKey(s.name).includes('doc') ||
        matchHeaderRow(s.rows, docAliases, ['id', 'document_name']) !== null),
  );

  if (options?.secondaryInput) {
    const secWb = readWorkbook(options.secondaryInput, options.secondaryFilename);
    docSheet = secWb.sheets.find((s) => s.rows.length > 0);
  }

  if (!partASheet) {
    return buildAiLayoutFallback(wb, 'List 1 (TDD Part A) headers did not match known aliases.');
  }

  const partAHeader = matchHeaderRow(partASheet.rows, partAAliases, ['id', 'section', 'question']);
  if (!partAHeader) {
    return buildAiLayoutFallback(wb, 'List 1 Part A headers did not match known aliases.', partASheet);
  }

  const partARows: List1PartARow[] = [];
  const docRows: List1DocRow[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenPartAIds = new Set<string>();

  for (let r = partAHeader.headerRowIndex + 1; r < partASheet.rows.length; r++) {
    const rawRow = partASheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof partAAliases) =>
      partAHeader.colMap[k] !== undefined ? rawRow[partAHeader.colMap[k]!] : undefined;

    const id = cellText(get('id'));
    const section = cellText(get('section'));
    const question = cellText(get('question'));
    const rawPhoto = get('photo_needed');
    const rawBlocker = get('blocker');

    if (!id) fieldErrors.push({ row: rowNo, field: 'id', reason: 'blank_required_cell' });
    else if (seenPartAIds.has(id.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'id', reason: 'duplicate_id' });
    } else seenPartAIds.add(id.toLowerCase());

    if (!section) fieldErrors.push({ row: rowNo, field: 'section', reason: 'blank_required_cell' });
    if (!question) fieldErrors.push({ row: rowNo, field: 'question', reason: 'blank_required_cell' });

    const photoParsed =
      partAHeader.colMap.photo_needed !== undefined ? parseBooleanCell(rawPhoto) : false;
    const blockerParsed =
      partAHeader.colMap.blocker !== undefined ? parseBooleanCell(rawBlocker) : false;

    if (partAHeader.colMap.photo_needed !== undefined && photoParsed === null) {
      fieldErrors.push({ row: rowNo, field: 'photo_needed', reason: 'invalid_boolean' });
    }
    if (partAHeader.colMap.blocker !== undefined && blockerParsed === null) {
      fieldErrors.push({ row: rowNo, field: 'blocker', reason: 'invalid_boolean' });
    }

    if (id && section && question && photoParsed !== null && blockerParsed !== null) {
      partARows.push({
        row_no: rowNo,
        id,
        section,
        question,
        photo_needed: photoParsed,
        blocker: blockerParsed,
        extra_fields_json: extractExtraFields(rawRow, partAHeader.extraCols),
      });
    }
  }

  let extraCols = partAHeader.extraColumns;

  if (docSheet) {
    const docHeader = matchHeaderRow(docSheet.rows, docAliases, ['id', 'document_name']);
    if (!docHeader) {
      return buildAiLayoutFallback(wb, 'List 1 Documents sheet headers did not match known aliases.', docSheet);
    }
    extraCols = mergeExtraColumnLists(extraCols, docHeader.extraColumns);
    const seenDocIds = new Set<string>();
    for (let r = docHeader.headerRowIndex + 1; r < docSheet.rows.length; r++) {
      const rawRow = docSheet.rows[r] ?? [];
      if (isRowEmpty(rawRow)) continue;
      const rowNo = r + 1;
      const get = (k: keyof typeof docAliases) =>
        docHeader.colMap[k] !== undefined ? rawRow[docHeader.colMap[k]!] : undefined;

      const id = cellText(get('id'));
      const docName = cellText(get('document_name'));
      const whoBrings = cellText(get('who_brings'));
      const whenNeeded = cellText(get('when_needed'));

      if (!id) fieldErrors.push({ row: rowNo, field: 'id', reason: 'blank_required_cell' });
      else if (seenDocIds.has(id.toLowerCase())) {
        fieldErrors.push({ row: rowNo, field: 'id', reason: 'duplicate_id' });
      } else seenDocIds.add(id.toLowerCase());

      if (!docName) fieldErrors.push({ row: rowNo, field: 'document_name', reason: 'blank_required_cell' });
      if (docHeader.colMap.who_brings !== undefined && !whoBrings) {
        fieldErrors.push({ row: rowNo, field: 'who_brings', reason: 'blank_required_cell' });
      }
      if (docHeader.colMap.when_needed !== undefined && !whenNeeded) {
        fieldErrors.push({ row: rowNo, field: 'when_needed', reason: 'blank_required_cell' });
      }

      if (id && docName) {
        docRows.push({
          row_no: rowNo,
          id,
          document_name: docName,
          who_brings: whoBrings,
          when_needed: whenNeeded,
          extra_fields_json: extractExtraFields(rawRow, docHeader.extraCols),
        });
      }
    }
  }

  if (partARows.length === 0 && fieldErrors.length === 0) {
    fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  }
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 1 (TDD Part A)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 1,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows: partARows,
    document_rows: docRows,
    extra_columns: extraCols,
  };
}

function parseList2(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List2Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 2 workbook is empty.');

  const aliases = {
    id: ['id', 'item_code', 'code'],
    section: ['section', 'category'],
    item: ['item', 'parameter', 'check', 'question', 'prompt'],
    type: ['type', 'blocker', 'severity', 'kind'],
    pass_rule: ['pass_rule', 'pass rule', 'criteria', 'standard'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['id', 'section', 'item', 'type', 'pass_rule']);
  if (!header) return buildAiLayoutFallback(wb, 'List 2 headers did not match known aliases.', sheet);

  const rows: List2Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenIds = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const id = cellText(get('id'));
    const section = cellText(get('section'));
    const item = cellText(get('item'));
    const rawType = get('type');
    const passRule = cellText(get('pass_rule'));

    if (!id) fieldErrors.push({ row: rowNo, field: 'id', reason: 'blank_required_cell' });
    else if (seenIds.has(id.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'id', reason: 'duplicate_id' });
    } else seenIds.add(id.toLowerCase());

    if (!section) fieldErrors.push({ row: rowNo, field: 'section', reason: 'blank_required_cell' });
    if (!item) fieldErrors.push({ row: rowNo, field: 'item', reason: 'blank_required_cell' });
    if (!passRule) fieldErrors.push({ row: rowNo, field: 'pass_rule', reason: 'blank_required_cell' });

    const upperType = cellText(rawType).toUpperCase();
    let normType: 'BLOCKER' | 'CHECK' | null = null;
    if (upperType === 'BLOCKER') normType = 'BLOCKER';
    else if (upperType === 'CHECK') normType = 'CHECK';
    else {
      const boolVal = parseBooleanCell(rawType);
      if (boolVal === true) normType = 'BLOCKER';
      else if (boolVal === false) normType = 'CHECK';
    }
    if (normType === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'type',
        reason: cellText(rawType).length === 0 ? 'blank_required_cell' : 'invalid_type_expected_blocker_or_check',
      });
    }

    if (id && section && item && passRule && normType !== null) {
      rows.push({
        row_no: rowNo,
        id,
        section,
        item,
        type: normType,
        is_critical: normType === 'BLOCKER',
        pass_rule: passRule,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 2 (TDD Part B)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 2,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

const LIST3_FILLED_BY: Readonly<Record<string, List3Row['filled_by']>> = {
  tool: 'Tool',
  decisionmaker: 'Decision maker',
  engineering: 'Engineering',
  retailteam: 'Retail team',
  reviewer: 'Reviewer',
};

function parseList3(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List3Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 3 workbook is empty.');

  const aliases = {
    id: ['id', 'field_code', 'code'],
    part: ['part', 'section'],
    field: ['field', 'field_name', 'prompt', 'label'],
    filled_by: ['filled_by', 'filled by', 'owner'],
    notes: ['notes', 'note', 'guidance', 'remarks'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['id', 'part', 'field', 'filled_by', 'notes']);
  if (!header) return buildAiLayoutFallback(wb, 'List 3 headers did not match known aliases.', sheet);

  const rows: List3Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenIds = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const id = cellText(get('id'));
    const part = cellText(get('part'));
    const field = cellText(get('field'));
    const filledByRaw = cellText(get('filled_by'));
    const filledBy = LIST3_FILLED_BY[normalizeHeaderKey(filledByRaw)];
    const notes = cellText(get('notes'));

    if (!id) fieldErrors.push({ row: rowNo, field: 'id', reason: 'blank_required_cell' });
    else if (seenIds.has(id.toLowerCase())) fieldErrors.push({ row: rowNo, field: 'id', reason: 'duplicate_id' });
    else seenIds.add(id.toLowerCase());

    if (!part) fieldErrors.push({ row: rowNo, field: 'part', reason: 'blank_required_cell' });
    if (!field) fieldErrors.push({ row: rowNo, field: 'field', reason: 'blank_required_cell' });
    if (!filledBy) {
      fieldErrors.push({
        row: rowNo,
        field: 'filled_by',
        reason: filledByRaw.length === 0 ? 'blank_required_cell' : 'invalid_filled_by',
      });
    }
    if (!notes) fieldErrors.push({ row: rowNo, field: 'notes', reason: 'blank_required_cell' });

    if (id && part && field && filledBy && notes) {
      rows.push({
        row_no: rowNo,
        id,
        part,
        field,
        filled_by: filledBy,
        notes,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 3 (TDD Part C)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 3,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList9(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<Record<string, unknown>> | ValidationFailedResult {
  const wb = readWorkbook(input, options?.filename);
  const sheetRowCounts: Record<string, number> = {};
  let totalRows = 0;
  for (const s of wb.sheets) {
    const nonEmpty = s.rows.filter((r) => !isRowEmpty(r)).length;
    sheetRowCounts[s.name] = nonEmpty;
    totalRows += nonEmpty;
  }
  if (wb.sheets.length === 0 || totalRows === 0) {
    return failValidation([{ field: 'file', reason: 'empty_sdr_format_workbook' }], 'List 9 (SDR format)');
  }
  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 9,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows: wb.sheets.map((s) => ({
      sheet_name: s.name,
      row_count: sheetRowCounts[s.name] ?? 0,
      extra_fields_json: {},
    })),
    extra_columns: [],
    format_metadata: {
      sheet_names: [...wb.sheetNames],
      sheet_row_counts: sheetRowCounts,
      total_rows: totalRows,
    },
  };
}

const LIST10_CHECKLIST_NAMES: Readonly<Record<string, List10Row['checklist_name']>> = {
  fixturecl: 'fixture_cl',
  fixturelayout: 'fixture_cl',
  rendercl: 'render_cl',
  agency3d: 'render_cl',
  renderref: 'render_ref',
  rc3dref: 'render_ref',
  retailcoordinator3dreference: 'render_ref',
};

function parseList10(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List10Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 10 workbook is empty.');

  const aliases = {
    checklist_name: ['checklist_name', 'checklist name', 'checklist'],
    item_no: ['item_no', 'item no', 'item number', 'id', 'no'],
    check_text: ['check_text', 'check text', 'item text', 'check', 'prompt'],
    checked_by: ['checked_by', 'checked by', 'owner'],
    must_pass: ['must_pass', 'must pass', 'critical', 'required'],
    notes: ['notes', 'note', 'remarks'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['checklist_name', 'item_no', 'check_text']);
  if (!header) return buildAiLayoutFallback(wb, 'List 10 headers did not match known aliases.', sheet);

  const rows: List10Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenKeys = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const clRaw = cellText(get('checklist_name'));
    const clName = LIST10_CHECKLIST_NAMES[normalizeHeaderKey(clRaw)];
    const itemNo = cellText(get('item_no'));
    const checkText = cellText(get('check_text'));
    const checkedBy = cellText(get('checked_by'));
    const mustPass = header.colMap.must_pass !== undefined ? parseBooleanCell(get('must_pass')) : true;
    const notes = cellText(get('notes'));

    if (!clName) {
      fieldErrors.push({
        row: rowNo,
        field: 'checklist_name',
        reason: clRaw.length === 0 ? 'blank_required_cell' : 'invalid_checklist_name',
      });
    }
    if (!itemNo) fieldErrors.push({ row: rowNo, field: 'item_no', reason: 'blank_required_cell' });
    if (!checkText) fieldErrors.push({ row: rowNo, field: 'check_text', reason: 'blank_required_cell' });
    if (header.colMap.checked_by !== undefined && !checkedBy) {
      fieldErrors.push({ row: rowNo, field: 'checked_by', reason: 'blank_required_cell' });
    }
    if (header.colMap.must_pass !== undefined && mustPass === null) {
      fieldErrors.push({ row: rowNo, field: 'must_pass', reason: 'invalid_boolean' });
    }
    if (header.colMap.notes !== undefined && !notes) {
      fieldErrors.push({ row: rowNo, field: 'notes', reason: 'blank_required_cell' });
    }

    if (clName && itemNo) {
      const k = `${clName}|${itemNo.toLowerCase()}`;
      if (seenKeys.has(k)) fieldErrors.push({ row: rowNo, field: 'item_no', reason: 'duplicate_item_no' });
      seenKeys.add(k);
    }

    if (clName && itemNo && checkText && mustPass !== null) {
      rows.push({
        row_no: rowNo,
        checklist_name: clName,
        item_no: itemNo,
        check_text: checkText,
        checked_by: checkedBy,
        must_pass: mustPass,
        notes,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 10 (3D checklists)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 10,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList13(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List13Row> | ValidationFailedResult | RetiredCodeRejection | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 13 workbook is empty.');

  const aliases = {
    nominal_sqft: ['nominal_sqft', 'nominal sqft', 'template size', 'size band', 'sqft band'],
    package_code: ['package_code', 'package code', 'package', 'boq package'],
    work_category: ['work_category', 'work category', 'category', 'trade'],
    item_code: ['item_code', 'item code', 'code'],
    default_po_type_code: ['default_po_type_code', 'po_type_code', 'po type', 'po type code'],
    title: ['title', 'item', 'item name', 'work title'],
    specification: ['specification', 'spec', 'description'],
    unit: ['unit', 'uom'],
    default_qty: ['default_qty', 'default qty', 'quantity', 'qty'],
    scaling_kind_code: ['scaling_kind_code', 'scaling kind', 'scaling', 'comparison tag', 'comparison-line tag'],
    size_spec: ['size_spec', 'size'],
    finish_spec: ['finish_spec', 'finish'],
    where_to_buy: ['where_to_buy', 'where to buy', 'source'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['item_code', 'unit', 'default_qty', 'scaling_kind_code']);
  if (!header) return buildAiLayoutFallback(wb, 'List 13 headers did not match known aliases.', sheet);

  const knownNormalized = options?.knownItemCodes
    ? new Set(Array.from(options.knownItemCodes, (c) => normalizeItemCodeKey(c)))
    : null;
  const rows: List13Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const newItemCodes: string[] = [];
  const seenNewCodes = new Set<string>();
  const seenCodes = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const rawBand = get('nominal_sqft');
    const bandNum = rawBand !== undefined && cellText(rawBand).length > 0 ? Number(cellText(rawBand)) : options?.nominalSqft;
    const nominalSqft = bandNum === 100 || bandNum === 200 || bandNum === 300 ? bandNum : null;
    if (nominalSqft === null) {
      fieldErrors.push({ row: rowNo, field: 'nominal_sqft', reason: 'invalid_nominal_sqft_expected_100_200_300' });
    }

    const workCategory = cellText(get('work_category'));
    const pkgCode = resolveBoqPackageCode(get('package_code') ?? workCategory, workCategory);
    if (pkgCode === null) {
      fieldErrors.push({ row: rowNo, field: 'package_code', reason: 'invalid_package_code' });
    }
    if (!workCategory) fieldErrors.push({ row: rowNo, field: 'work_category', reason: 'blank_required_cell' });

    const itemCode = cellText(get('item_code'));
    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });
    else if (seenCodes.has(normalizeItemCodeKey(itemCode))) {
      fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'duplicate_item_code' });
    } else seenCodes.add(normalizeItemCodeKey(itemCode));

    let poTypeCode: number | null = null;
    const rawPoType = get('default_po_type_code');
    if (cellText(rawPoType).length > 0) {
      poTypeCode = resolvePoTypeCode(rawPoType);
      if (poTypeCode === RETIRED_DESIGN_PO_TYPE_CODE) {
        return {
          status: 'rejected',
          httpStatus: 422,
          errorCode: 'RETIRED_CODE',
          code: 9112,
          row: rowNo,
          message: `Row ${rowNo}: PO type 9112 (Design) is retired under DM-W428.`,
        };
      }
      if (poTypeCode === null) fieldErrors.push({ row: rowNo, field: 'default_po_type_code', reason: 'invalid_po_type' });
    }

    const title = cellText(get('title'));
    const specification = cellText(get('specification'));
    if (!title) fieldErrors.push({ row: rowNo, field: 'title', reason: 'blank_required_cell' });
    if (!specification) fieldErrors.push({ row: rowNo, field: 'specification', reason: 'blank_required_cell' });

    const unitInfo = normalizeUnit(get('unit'));
    if (!unitInfo) fieldErrors.push({ row: rowNo, field: 'unit', reason: 'invalid_unit' });

    const defaultQty = parseQuantityDecimal(get('default_qty'));
    if (defaultQty === null || Number(defaultQty) < 0) {
      fieldErrors.push({ row: rowNo, field: 'default_qty', reason: 'invalid_quantity' });
    }

    const scalingCode = parseScalingKindCode(get('scaling_kind_code'));
    if (scalingCode === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'scaling_kind_code',
        reason: cellText(get('scaling_kind_code')).length === 0 ? 'blank_required_cell' : 'invalid_scaling_kind_code',
      });
    }

    const sizeSpec = cellText(get('size_spec')) || null;
    const finishSpec = cellText(get('finish_spec')) || null;
    const whereToBuy = cellText(get('where_to_buy')) || null;

    const normCode = normalizeItemCodeKey(itemCode);
    const isNew = Boolean(knownNormalized && normCode.length > 0 && !knownNormalized.has(normCode));
    if (isNew && normCode && !seenNewCodes.has(normCode)) {
      seenNewCodes.add(normCode);
      newItemCodes.push(itemCode);
    }

    if (
      nominalSqft !== null &&
      pkgCode !== null &&
      workCategory &&
      itemCode &&
      title &&
      specification &&
      unitInfo &&
      defaultQty !== null &&
      scalingCode !== null
    ) {
      rows.push({
        row_no: rowNo,
        nominal_sqft: nominalSqft,
        package_code: pkgCode,
        work_category: workCategory,
        item_code: itemCode,
        default_po_type_code: poTypeCode,
        title,
        specification,
        unit: unitInfo.unit,
        schema_unit: unitInfo.schemaUnit,
        unit_code: unitInfo.unitCode,
        default_qty: defaultQty,
        scaling_kind_code: scalingCode,
        size_spec: sizeSpec,
        finish_spec: finishSpec,
        where_to_buy: whereToBuy,
        is_new_item_code: isNew,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 13 (Template BOQ)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 13,
    documentKindCode: 9312,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
    newItemCodes,
  };
}

function parseList15(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List15Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 15 workbook is empty.');

  const aliases = {
    city_code: ['city_code', 'city code', 'city'],
    reference_store_name: ['reference_store_name', 'store', 'store name', 'reference store'],
    carpet_area_sqft: ['carpet_area_sqft', 'carpet area', 'area', 'sqft'],
    package_code: ['package_code', 'package', 'work category', 'trade'],
    item_code: ['item_code', 'item code', 'code'],
    specification: ['specification', 'spec', 'description'],
    unit: ['unit', 'uom'],
    quantity: ['quantity', 'qty'],
    rate: ['rate', 'rate_paise', 'unit rate'],
    total: ['total', 'amount', 'total_paise'],
    vendor_name: ['vendor_name', 'vendor', 'vendor name', 'supplier'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'city_code',
    'reference_store_name',
    'item_code',
    'unit',
    'quantity',
    'rate',
    'total',
    'vendor_name',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 15 headers did not match known aliases.', sheet);

  const rows: List15Row[] = [];
  const fieldErrors: ParseFieldError[] = [];

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const cityCode = cellText(get('city_code')).toUpperCase();
    const refStore = cellText(get('reference_store_name'));
    const rawArea = get('carpet_area_sqft');
    const carpetArea =
      cellText(rawArea).length > 0 && Number.isFinite(Number(cellText(rawArea)))
        ? Number(cellText(rawArea))
        : null;
    const pkgCode = resolveBoqPackageCode(get('package_code'));
    const itemCode = cellText(get('item_code'));
    const specification = cellText(get('specification'));
    const unitInfo = normalizeUnit(get('unit'));
    const quantity = parseQuantityDecimal(get('quantity'));
    const ratePaise = parseMoneyToPaise(get('rate'));
    const totalPaise = parseMoneyToPaise(get('total'));
    const vendorName = cellText(get('vendor_name'));

    if (!cityCode) fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'blank_required_cell' });
    if (cityCode && options?.knownCityCodes && !options.knownCityCodes.has(cityCode)) {
      fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'unknown_city_code' });
    }
    if (!refStore) fieldErrors.push({ row: rowNo, field: 'reference_store_name', reason: 'blank_required_cell' });
    if (pkgCode === null) fieldErrors.push({ row: rowNo, field: 'package_code', reason: 'invalid_package_code' });
    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });
    if (!specification) fieldErrors.push({ row: rowNo, field: 'specification', reason: 'blank_required_cell' });
    if (!unitInfo) fieldErrors.push({ row: rowNo, field: 'unit', reason: 'invalid_unit' });
    if (quantity === null || Number(quantity) < 0) {
      fieldErrors.push({ row: rowNo, field: 'quantity', reason: 'invalid_quantity' });
    }
    if (ratePaise === null || ratePaise < 0) {
      fieldErrors.push({ row: rowNo, field: 'rate_paise', reason: 'invalid_rate_paise' });
    }
    if (totalPaise === null || totalPaise < 0) {
      fieldErrors.push({ row: rowNo, field: 'total_paise', reason: 'invalid_total_paise' });
    } else if (quantity !== null && ratePaise !== null) {
      const expected = multiplyQtyRatePaise(quantity, ratePaise);
      if (Math.abs(expected - totalPaise) > 100) {
        fieldErrors.push({ row: rowNo, field: 'total_paise', reason: 'total_mismatch_exceeds_100_paise' });
      }
    }
    if (!vendorName) fieldErrors.push({ row: rowNo, field: 'vendor_name', reason: 'blank_required_cell' });

    if (
      cityCode &&
      refStore &&
      pkgCode !== null &&
      itemCode &&
      specification &&
      unitInfo &&
      quantity !== null &&
      ratePaise !== null &&
      totalPaise !== null &&
      vendorName
    ) {
      rows.push({
        row_no: rowNo,
        city_code: cityCode,
        reference_store_name: refStore,
        carpet_area_sqft: carpetArea,
        package_code: pkgCode,
        item_code: itemCode,
        specification,
        unit: unitInfo.unit,
        schema_unit: unitInfo.schemaUnit,
        unit_code: unitInfo.unitCode,
        quantity,
        rate_paise: ratePaise,
        total_paise: totalPaise,
        currency_code: 'INR',
        vendor_name: vendorName,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 15 (Past BOQ benchmarks)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 15,
    documentKindCode: 9313,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList17(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List17Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 17 workbook is empty.');

  const aliases = {
    id: ['id', 'item_code', 'check_id', 'no'],
    stage_no: ['stage_no', 'stage', 'quality_stage', 'stage no'],
    check_text: ['check_text', 'check', 'prompt', 'item'],
    pass_when: ['pass_when', 'pass when', 'criteria', 'standard'],
    how_to_check: ['how_to_check', 'how to check', 'steps', 'method'],
    tools_needed: ['tools_needed', 'tools needed', 'tools'],
    requires_photo: ['requires_photo', 'requires photo', 'photo'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['id', 'stage_no', 'check_text']);
  if (!header) return buildAiLayoutFallback(wb, 'List 17 headers did not match known aliases.', sheet);

  // Optional paired SOP lookup keyed by id
  const sopById = new Map<string, { pass_when?: string; how_to_check?: string; tools_needed?: string }>();
  if (options?.secondaryInput) {
    const secWb = readWorkbook(options.secondaryInput, options.secondaryFilename);
    const secSheet = secWb.sheets.find((s) => s.rows.length > 0);
    if (secSheet) {
      const secHeader = matchHeaderRow(secSheet.rows, aliases, ['id']);
      if (secHeader) {
        for (let r = secHeader.headerRowIndex + 1; r < secSheet.rows.length; r++) {
          const row = secSheet.rows[r] ?? [];
          if (isRowEmpty(row)) continue;
          const id = cellText(row[secHeader.colMap.id!]).toLowerCase();
          if (!id) continue;
          sopById.set(id, {
            pass_when: secHeader.colMap.pass_when !== undefined ? cellText(row[secHeader.colMap.pass_when]) : undefined,
            how_to_check:
              secHeader.colMap.how_to_check !== undefined ? cellText(row[secHeader.colMap.how_to_check]) : undefined,
            tools_needed:
              secHeader.colMap.tools_needed !== undefined ? cellText(row[secHeader.colMap.tools_needed]) : undefined,
          });
        }
      }
    }
  }

  const rows: List17Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenIds = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const id = cellText(get('id'));
    const stageTxt = cellText(get('stage_no'));
    const stageMatch = /(?:stage\s*|s)?([1-5])\b/i.exec(stageTxt);
    const stageNo = stageMatch?.[1] ? (Number(stageMatch[1]) as 1 | 2 | 3 | 4 | 5) : null;
    const checkText = cellText(get('check_text'));
    const sop = sopById.get(id.toLowerCase());
    const passWhen = cellText(get('pass_when')) || sop?.pass_when || '';
    const howToCheck = cellText(get('how_to_check')) || sop?.how_to_check || '';
    const toolsNeeded = cellText(get('tools_needed')) || sop?.tools_needed || '';
    const requiresPhoto =
      header.colMap.requires_photo !== undefined ? (parseBooleanCell(get('requires_photo')) ?? true) : true;

    if (!id) fieldErrors.push({ row: rowNo, field: 'id', reason: 'blank_required_cell' });
    else if (seenIds.has(id.toLowerCase())) fieldErrors.push({ row: rowNo, field: 'id', reason: 'duplicate_id' });
    else seenIds.add(id.toLowerCase());

    if (stageNo === null) fieldErrors.push({ row: rowNo, field: 'stage_no', reason: 'invalid_stage_no' });
    if (!checkText) fieldErrors.push({ row: rowNo, field: 'check_text', reason: 'blank_required_cell' });
    if (!passWhen) fieldErrors.push({ row: rowNo, field: 'pass_when', reason: 'blank_required_cell' });
    if (!howToCheck) fieldErrors.push({ row: rowNo, field: 'how_to_check', reason: 'blank_required_cell' });
    if (!toolsNeeded) fieldErrors.push({ row: rowNo, field: 'tools_needed', reason: 'blank_required_cell' });

    if (id && stageNo !== null && checkText && passWhen && howToCheck && toolsNeeded) {
      rows.push({
        row_no: rowNo,
        id,
        stage_no: stageNo,
        check_text: checkText,
        pass_when: passWhen,
        how_to_check: howToCheck,
        tools_needed: toolsNeeded,
        requires_photo: requiresPhoto,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 17 (Quality checklist)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 17,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

const IGNORED_OLD_NO_HEADERS = new Set(['old', 'oldno', 'oldnumber', 'oldnum', 'olditem']);

function parseList20Or21(
  listNo: 20 | 21,
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List20Or21Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, `List ${listNo} workbook is empty.`);

  const aliases = {
    item_id: ['item_id', 'item id', 'id', 'item_code'],
    section: ['section'],
    element: ['element', 'item', 'check'],
    standard_to_pass: ['standard_to_pass', 'standard to pass', 'question to answer', 'question_to_answer'],
    how_to_check: ['how_to_check', 'how to check'],
    compare_with: ['compare_with', 'compare with'],
    severity_code: ['severity_code', 'severity (tool)', 'severity tool', 'severity'],
    grade: ['grade'],
    fix_owner: ['fix_owner', 'fix owner'],
    photo_group: ['photo_group', 'photo group'],
    photo_condition: ['photo_condition', 'photo condition'],
    photo_instruction: ['photo_instruction', 'photo instruction'],
    reading_to_record: ['reading_to_record', 'reading to record'],
    applies_to: ['applies_to', 'applies to'],
    related_item: ['related_item', 'related item', 'related item (other list)'],
    section_k_overlap: ['section_k_overlap', 'section k overlap'],
    result_options: ['result_options', 'result options'],
  } as const;

  // DM-W415: Old # is explicitly cut and never stored in extra_fields_json
  const header = matchHeaderRow(
    sheet.rows,
    aliases,
    ['item_id', 'section', 'element', 'standard_to_pass', 'how_to_check', 'severity_code', 'photo_group'],
    { ignoreHeaders: IGNORED_OLD_NO_HEADERS },
  );
  if (!header) return buildAiLayoutFallback(wb, `List ${listNo} headers did not match 17-column takeover schema.`, sheet);

  const requiredCols = Object.keys(aliases) as Array<keyof typeof aliases>;
  const rows: List20Or21Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenIds = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    for (const reqField of requiredCols) {
      if (reqField === 'severity_code') continue;
      const val = cellText(get(reqField));
      if (!val) {
        fieldErrors.push({ row: rowNo, field: reqField, reason: 'blank_required_cell' });
      }
    }

    const itemId = cellText(get('item_id'));
    if (itemId) {
      const k = itemId.toLowerCase();
      if (seenIds.has(k)) fieldErrors.push({ row: rowNo, field: 'item_id', reason: 'duplicate_item_id' });
      seenIds.add(k);
    }

    const sevCode = parseSeverityCode(get('severity_code'));
    if (sevCode === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'severity_code',
        reason: cellText(get('severity_code')).length === 0 ? 'blank_required_cell' : 'invalid_severity_code',
      });
    }

    if (
      sevCode !== null &&
      requiredCols.every((k) => k === 'severity_code' || cellText(get(k)).length > 0)
    ) {
      rows.push({
        row_no: rowNo,
        item_id: itemId,
        section: cellText(get('section')),
        element: cellText(get('element')),
        standard_to_pass: cellText(get('standard_to_pass')),
        how_to_check: cellText(get('how_to_check')),
        compare_with: cellText(get('compare_with')),
        severity_code: sevCode,
        is_critical: sevCode === 9511,
        grade: cellText(get('grade')),
        fix_owner: cellText(get('fix_owner')),
        // DM-W448: provisional free-text photo_group editable in Settings without code enum
        photo_group: cellText(get('photo_group')),
        photo_condition: cellText(get('photo_condition')),
        photo_instruction: cellText(get('photo_instruction')),
        reading_to_record: cellText(get('reading_to_record')),
        applies_to: cellText(get('applies_to')),
        related_item: cellText(get('related_item')),
        section_k_overlap: cellText(get('section_k_overlap')),
        result_options: cellText(get('result_options')),
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, `List ${listNo} (Takeover checklist)`);

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList22(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List22Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 22 workbook is empty.');

  const aliases = {
    item_code: ['item_code', 'item code', 'id', 'code'],
    licence_name: ['licence_name', 'licence name', 'license_name', 'parameter', 'licence'],
    authority_or_scope: ['authority_or_scope', 'authority or scope', 'authority', 'section', 'scope'],
    blocks_go_live: ['blocks_go_live', 'blocks go live', 'blocker', 'is_critical'],
    proof_required: ['proof_required', 'proof required', 'criteria', 'proof'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'item_code',
    'licence_name',
    'authority_or_scope',
    'blocks_go_live',
    'proof_required',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 22 headers did not match known aliases.', sheet);

  const rows: List22Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenCodes = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const itemCode = cellText(get('item_code'));
    const licenceName = cellText(get('licence_name'));
    const authority = cellText(get('authority_or_scope'));
    const blocksGoLive = parseBooleanCell(get('blocks_go_live'));
    const proofRequired = cellText(get('proof_required'));

    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });
    else if (seenCodes.has(itemCode.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'duplicate_item_code' });
    } else seenCodes.add(itemCode.toLowerCase());

    if (!licenceName) fieldErrors.push({ row: rowNo, field: 'licence_name', reason: 'blank_required_cell' });
    if (!authority) fieldErrors.push({ row: rowNo, field: 'authority_or_scope', reason: 'blank_required_cell' });
    if (blocksGoLive === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'blocks_go_live',
        reason: cellText(get('blocks_go_live')).length === 0 ? 'blank_required_cell' : 'invalid_boolean',
      });
    }
    if (!proofRequired) fieldErrors.push({ row: rowNo, field: 'proof_required', reason: 'blank_required_cell' });

    if (itemCode && licenceName && authority && blocksGoLive !== null && proofRequired) {
      rows.push({
        row_no: rowNo,
        item_code: itemCode,
        licence_name: licenceName,
        authority_or_scope: authority,
        blocks_go_live: blocksGoLive,
        proof_required: proofRequired,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 22 (Compliance Section K)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 22,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

const LIST23_PHOTO_KINDS: Readonly<Record<string, List23Row['photo_kind']>> = {
  day: 'Day',
  reading: 'Reading',
  qrscan: 'QR scan',
  qr: 'QR scan',
};

function parseList23(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List23Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 23 workbook is empty.');

  const aliases = {
    item_code: ['item_code', 'item id', 'item_id', 'id'],
    zone: ['zone', 'area'],
    check_text: ['check_text', 'check', 'check (standard to pass)', 'prompt'],
    standard_to_pass: ['standard_to_pass', 'standard to pass', 'how to check', 'standard'],
    photo_kind: ['photo_kind', 'photo kind', 'photo group', 'photo_group'],
    photo_instruction: ['photo_instruction', 'photo instruction', 'photo condition'],
    reading_to_record: ['reading_to_record', 'reading to record'],
    severity_code: ['severity_code', 'severity', 'result options'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['item_code', 'zone', 'check_text', 'photo_kind']);
  if (!header) return buildAiLayoutFallback(wb, 'List 23 headers did not match known aliases.', sheet);

  const rows: List23Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenCodes = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const itemCode = cellText(get('item_code'));
    const zone = cellText(get('zone'));
    const checkText = cellText(get('check_text'));
    const standard = cellText(get('standard_to_pass')) || checkText;
    const photoKindRaw = cellText(get('photo_kind'));
    const photoKind = LIST23_PHOTO_KINDS[normalizeHeaderKey(photoKindRaw)];
    const photoInstruction = cellText(get('photo_instruction'));
    const readingToRecord = cellText(get('reading_to_record'));
    const sevCode = parseSeverityCode(get('severity_code')) ?? 9513;

    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });
    else if (seenCodes.has(itemCode.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'duplicate_item_code' });
    } else seenCodes.add(itemCode.toLowerCase());

    if (!zone) fieldErrors.push({ row: rowNo, field: 'zone', reason: 'blank_required_cell' });
    if (!checkText) fieldErrors.push({ row: rowNo, field: 'check_text', reason: 'blank_required_cell' });
    if (!photoKind) {
      fieldErrors.push({
        row: rowNo,
        field: 'photo_kind',
        reason: photoKindRaw.length === 0 ? 'blank_required_cell' : 'invalid_photo_kind',
      });
    }
    if (header.colMap.photo_instruction !== undefined && !photoInstruction) {
      fieldErrors.push({ row: rowNo, field: 'photo_instruction', reason: 'blank_required_cell' });
    }
    if (header.colMap.reading_to_record !== undefined && !readingToRecord) {
      fieldErrors.push({ row: rowNo, field: 'reading_to_record', reason: 'blank_required_cell' });
    }

    if (itemCode && zone && checkText && photoKind) {
      rows.push({
        row_no: rowNo,
        item_code: itemCode,
        zone,
        check_text: checkText,
        standard_to_pass: standard,
        photo_kind: photoKind,
        photo_instruction: photoInstruction,
        reading_to_record: readingToRecord,
        severity_code: sevCode,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 23 (FM 30-day visit checklist)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 23,
    documentKindCode: 9316,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList33(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List33Row> | ValidationFailedResult | RetiredCodeRejection | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 33 workbook is empty.');

  const aliases = {
    vendor_name: ['vendor_name', 'vendor name', 'vendor', 'company'],
    kind: ['kind', 'kind_code', 'vendor_kind', 'type'],
    trades: ['trades', 'trade', 'trade_po_type_codes', 'po_types', 'po type'],
    cities: ['cities', 'city', 'city_codes', 'city code'],
    person_name: ['person_name', 'person name', 'contact name', 'name'],
    person_email: ['person_email', 'person email', 'email', 'contact email'],
    active: ['active', 'status'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'vendor_name',
    'kind',
    'trades',
    'cities',
    'person_name',
    'person_email',
    'active',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 33 headers did not match known aliases.', sheet);

  const rows: List33Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenVendorEmail = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const vendorName = cellText(get('vendor_name'));
    const kindRaw = cellText(get('kind'));
    const kindKey = normalizeHeaderKey(kindRaw);
    let kindCode: 9731 | 9732 | null = null;
    if (kindRaw === '9731' || kindKey.includes('build') || kindKey === 'vendor') kindCode = 9731;
    else if (kindRaw === '9732' || kindKey.includes('design') || kindKey.includes('agency')) kindCode = 9732;

    const tradesRaw = cellText(get('trades'));
    const citiesRaw = cellText(get('cities'));
    const personName = cellText(get('person_name'));
    const personEmail = cellText(get('person_email')).toLowerCase();
    const active = parseBooleanCell(get('active'));

    if (!vendorName) fieldErrors.push({ row: rowNo, field: 'vendor_name', reason: 'blank_required_cell' });
    if (kindCode === null) fieldErrors.push({ row: rowNo, field: 'kind_code', reason: 'invalid_vendor_kind' });
    if (!personName) fieldErrors.push({ row: rowNo, field: 'person_name', reason: 'blank_required_cell' });
    if (!personEmail || !isValidEmail(personEmail)) {
      fieldErrors.push({
        row: rowNo,
        field: 'person_email',
        reason: personEmail.length === 0 ? 'blank_required_cell' : 'invalid_email',
      });
    }
    if (active === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'active',
        reason: cellText(get('active')).length === 0 ? 'blank_required_cell' : 'invalid_boolean',
      });
    }

    const tradeTokens = tradesRaw
      .split(/[,;|]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const tradeCodes: number[] = [];
    if (tradeTokens.length === 0) {
      fieldErrors.push({ row: rowNo, field: 'trade_po_type_codes', reason: 'blank_required_cell' });
    } else {
      for (const tok of tradeTokens) {
        if (kindCode === 9732 && normalizeHeaderKey(tok).includes('design')) {
          continue;
        }
        const code = resolvePoTypeCode(tok);
        if (code === RETIRED_DESIGN_PO_TYPE_CODE) {
          return {
            status: 'rejected',
            httpStatus: 422,
            errorCode: 'RETIRED_CODE',
            code: 9112,
            row: rowNo,
            message: `Row ${rowNo}: PO type 9112 (Design) is retired under DM-W428.`,
          };
        }
        if (code === null) {
          fieldErrors.push({ row: rowNo, field: 'trade_po_type_codes', reason: `invalid_trade_${tok}` });
        } else if (!tradeCodes.includes(code)) {
          tradeCodes.push(code);
        }
      }
      if (kindCode === 9731 && tradeCodes.length === 0) {
        fieldErrors.push({ row: rowNo, field: 'trade_po_type_codes', reason: 'build_vendor_requires_po_type' });
      }
    }

    const cityCodes = citiesRaw
      .split(/[,;|]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length > 0);
    if (cityCodes.length === 0) {
      fieldErrors.push({ row: rowNo, field: 'city_codes', reason: 'blank_required_cell' });
    } else if (options?.knownCityCodes) {
      for (const cc of cityCodes) {
        if (!options.knownCityCodes.has(cc)) {
          fieldErrors.push({ row: rowNo, field: 'city_codes', reason: `unknown_city_${cc}` });
        }
      }
    }

    if (vendorName && personEmail) {
      const k = `${vendorName.toLowerCase()}|${personEmail}`;
      if (seenVendorEmail.has(k)) {
        fieldErrors.push({ row: rowNo, field: 'person_email', reason: 'duplicate_vendor_person_email' });
      }
      seenVendorEmail.add(k);
    }

    if (vendorName && kindCode !== null && cityCodes.length > 0 && personName && isValidEmail(personEmail) && active !== null) {
      rows.push({
        row_no: rowNo,
        vendor_name: vendorName,
        kind_code: kindCode,
        trade_po_type_codes: tradeCodes,
        city_codes: cityCodes,
        person_name: personName,
        person_email: personEmail,
        active,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 33 (Vendors & people)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 33,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList42(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List42Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 42 workbook is empty.');

  const aliases = {
    slot_name: ['slot_name', 'slot name', 'slot', 'handover slot', 'document slot', 'content item'],
    supplier_role: ['supplier_role_code', 'supplier role', 'supplier_role', 'role', 'owner'],
    template_file: ['template_file', 'template_file_id', 'template file', 'file'],
    version_label: ['version_label', 'version label', 'version'],
    effective_from_ist: ['effective_from_ist', 'effective from', 'effective date'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'slot_name',
    'supplier_role',
    'template_file',
    'version_label',
    'effective_from_ist',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 42 headers did not match known aliases.', sheet);

  const rows: List42Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenSlots = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const slotName = cellText(get('slot_name'));
    const roleCode = resolveRoleLabelCode(get('supplier_role'));
    const templateFile = cellText(get('template_file'));
    const versionLabel = cellText(get('version_label'));
    const effectiveFrom = parseIsoDateCell(get('effective_from_ist'));

    if (!slotName) fieldErrors.push({ row: rowNo, field: 'slot_name', reason: 'blank_required_cell' });
    else if (seenSlots.has(slotName.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'slot_name', reason: 'duplicate_slot_name' });
    } else seenSlots.add(slotName.toLowerCase());

    if (roleCode === null) fieldErrors.push({ row: rowNo, field: 'supplier_role_code', reason: 'invalid_role_code' });
    if (!templateFile) fieldErrors.push({ row: rowNo, field: 'template_file', reason: 'blank_required_cell' });
    if (!versionLabel) fieldErrors.push({ row: rowNo, field: 'version_label', reason: 'blank_required_cell' });
    if (!effectiveFrom) fieldErrors.push({ row: rowNo, field: 'effective_from_ist', reason: 'invalid_date' });

    if (slotName && roleCode !== null && templateFile && versionLabel && effectiveFrom) {
      rows.push({
        row_no: rowNo,
        slot_name: slotName,
        supplier_role_code: roleCode,
        template_file: templateFile,
        version_label: versionLabel,
        effective_from_ist: effectiveFrom,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 42 (Handover document contents)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 42,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList43(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List43Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 43 workbook is empty.');

  const aliases = {
    section_name: ['section_name', 'section name', 'section', 'store review section name'],
    source_link: ['source_link', 'source link', 'source record link', 'source'],
    version_label: ['version_label', 'version label', 'version'],
    effective_from_ist: ['effective_from_ist', 'effective from', 'effective date'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'section_name',
    'source_link',
    'version_label',
    'effective_from_ist',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 43 headers did not match known aliases.', sheet);

  const rows: List43Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenSections = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) => rawRow[header.colMap[k]!];

    const sectionName = cellText(get('section_name'));
    const sourceLink = cellText(get('source_link'));
    const versionLabel = cellText(get('version_label'));
    const effectiveFrom = parseIsoDateCell(get('effective_from_ist'));

    if (!sectionName) fieldErrors.push({ row: rowNo, field: 'section_name', reason: 'blank_required_cell' });
    else if (seenSections.has(sectionName.toLowerCase())) {
      fieldErrors.push({ row: rowNo, field: 'section_name', reason: 'duplicate_section_name' });
    } else seenSections.add(sectionName.toLowerCase());

    if (!sourceLink) fieldErrors.push({ row: rowNo, field: 'source_link', reason: 'blank_required_cell' });
    else if (options?.allowedReviewSourceLinks && !options.allowedReviewSourceLinks.has(sourceLink)) {
      fieldErrors.push({ row: rowNo, field: 'source_link', reason: 'unknown_source_link' });
    }
    if (!versionLabel) fieldErrors.push({ row: rowNo, field: 'version_label', reason: 'blank_required_cell' });
    if (!effectiveFrom) fieldErrors.push({ row: rowNo, field: 'effective_from_ist', reason: 'invalid_date' });

    if (sectionName && sourceLink && versionLabel && effectiveFrom) {
      rows.push({
        row_no: rowNo,
        section_name: sectionName,
        source_link: sourceLink,
        version_label: versionLabel,
        effective_from_ist: effectiveFrom,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 43 (Store review contents)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 43,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList55(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List55Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 55 workbook is empty.');

  const aliases = {
    city_name: ['city_name', 'city name', 'city', 'name'],
    city_code: ['city_code', 'city code', 'code'],
    zone_code: ['zone_code', 'zone code', 'zone'],
    active: ['active', 'status'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, ['city_name', 'city_code']);
  if (!header) return buildAiLayoutFallback(wb, 'List 55 headers did not match known aliases.', sheet);

  const rows: List55Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenCodes = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const cityName = cellText(get('city_name'));
    const cityCode = cellText(get('city_code'));
    const zoneRaw = cellText(get('zone_code'));
    const zoneCode = zoneRaw ? zoneRaw.toUpperCase() : null;
    const activeRaw = get('active');
    const active =
      header.colMap.active !== undefined && cellText(activeRaw).length > 0
        ? parseBooleanCell(activeRaw)
        : true;

    if (cityName.length < 2 || cityName.length > 80) {
      fieldErrors.push({
        row: rowNo,
        field: 'city_name',
        reason: cityName.length === 0 ? 'blank_required_cell' : 'invalid_city_name_length',
      });
    }
    if (!CITY_CODE_RE.test(cityCode)) {
      fieldErrors.push({
        row: rowNo,
        field: 'city_code',
        reason: cityCode.length === 0 ? 'blank_required_cell' : 'invalid_city_code_pattern',
      });
    } else if (seenCodes.has(cityCode)) {
      fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'duplicate_city_code' });
    } else {
      seenCodes.add(cityCode);
    }

    if (zoneCode !== null && !ZONE_CODE_RE.test(zoneCode)) {
      fieldErrors.push({ row: rowNo, field: 'zone_code', reason: 'invalid_zone_code' });
    }
    if (active === null) {
      fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
    }

    if (cityName.length >= 2 && cityName.length <= 80 && CITY_CODE_RE.test(cityCode) && active !== null) {
      rows.push({
        row_no: rowNo,
        city_name: cityName,
        city_code: cityCode,
        zone_code: zoneCode,
        active,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 55 (List of cities)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 55,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList56(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List56Row> | ValidationFailedResult | RetiredCodeRejection | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 56 workbook is empty.');

  const aliases = {
    item_code: ['item_code', 'item code', 'code'],
    default_po_type_code: ['default_po_type_code', 'po_type_code', 'po type', 'trade'],
    unit: ['unit', 'uom'],
    specification: ['specification', 'spec', 'description'],
    active: ['active', 'status'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'item_code',
    'default_po_type_code',
    'unit',
    'specification',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 56 headers did not match known aliases.', sheet);

  const rows: List56Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenCodes = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const itemCode = cellText(get('item_code'));
    const poTypeCode = resolvePoTypeCode(get('default_po_type_code'));
    const unitInfo = normalizeUnit(get('unit'));
    const specification = cellText(get('specification'));
    const activeRaw = get('active');
    const active =
      header.colMap.active !== undefined && cellText(activeRaw).length > 0
        ? parseBooleanCell(activeRaw)
        : true;

    if (poTypeCode === RETIRED_DESIGN_PO_TYPE_CODE) {
      return {
        status: 'rejected',
        httpStatus: 422,
        errorCode: 'RETIRED_CODE',
        code: 9112,
        row: rowNo,
        message: `Row ${rowNo}: PO type 9112 (Design) is retired under DM-W428.`,
      };
    }

    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });
    else if (seenCodes.has(normalizeItemCodeKey(itemCode))) {
      fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'duplicate_item_code' });
    } else seenCodes.add(normalizeItemCodeKey(itemCode));

    if (poTypeCode === null) {
      fieldErrors.push({ row: rowNo, field: 'default_po_type_code', reason: 'invalid_po_type' });
    }
    if (!unitInfo) {
      fieldErrors.push({ row: rowNo, field: 'unit', reason: 'invalid_unit' });
    }
    if (specification.length < 3 || specification.length > 500) {
      fieldErrors.push({
        row: rowNo,
        field: 'specification',
        reason: specification.length === 0 ? 'blank_required_cell' : 'invalid_specification_length',
      });
    }
    if (active === null) {
      fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
    }

    if (itemCode && poTypeCode !== null && unitInfo && specification.length >= 3 && specification.length <= 500 && active !== null) {
      rows.push({
        row_no: rowNo,
        item_code: itemCode,
        default_po_type_code: poTypeCode,
        unit: unitInfo.unit,
        schema_unit: unitInfo.schemaUnit,
        unit_code: unitInfo.unitCode,
        specification,
        active,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 56 (Item catalogue)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 56,
    documentKindCode: 9315,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

function parseList58(
  input: BinaryInput,
  options?: ParseMasterListOptions,
): MasterListParsedResult<List58Row> | ValidationFailedResult | AiLayoutFallbackResult {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'List 58 workbook is empty.');

  const aliases = {
    template_sqft: ['template_sqft', 'store size band', 'size band', 'sqft', 'size'],
    file_ref: ['file_ref', 'file_id', 'layout template file', 'file'],
    version_label: ['version_label', 'version label', 'version'],
    effective_from_ist: ['effective_from_ist', 'effective from', 'effective date'],
    change_reason: ['change_reason', 'reason'],
  } as const;

  const header = matchHeaderRow(sheet.rows, aliases, [
    'template_sqft',
    'file_ref',
    'version_label',
    'effective_from_ist',
  ]);
  if (!header) return buildAiLayoutFallback(wb, 'List 58 headers did not match known aliases.', sheet);

  const rows: List58Row[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenBands = new Set<number>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof aliases) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const bandTxt = cellText(get('template_sqft'));
    const bandMatch = /(\d+)/.exec(bandTxt);
    const bandNum = bandMatch?.[1] ? Number(bandMatch[1]) : NaN;
    const templateSqft = bandNum === 100 || bandNum === 200 || bandNum === 300 ? bandNum : null;
    const fileRef = cellText(get('file_ref'));
    const versionLabel = cellText(get('version_label'));
    const effectiveFrom = parseIsoDateCell(get('effective_from_ist'));
    const changeReason = cellText(get('change_reason'));

    if (templateSqft === null) {
      fieldErrors.push({ row: rowNo, field: 'template_sqft', reason: 'invalid_template_sqft_expected_100_200_300' });
    } else if (seenBands.has(templateSqft)) {
      fieldErrors.push({ row: rowNo, field: 'template_sqft', reason: 'duplicate_template_sqft' });
    } else seenBands.add(templateSqft);

    if (!fileRef) fieldErrors.push({ row: rowNo, field: 'file_ref', reason: 'blank_required_cell' });
    if (!versionLabel) fieldErrors.push({ row: rowNo, field: 'version_label', reason: 'blank_required_cell' });
    if (!effectiveFrom) fieldErrors.push({ row: rowNo, field: 'effective_from_ist', reason: 'invalid_date' });
    if (header.colMap.change_reason !== undefined && !changeReason) {
      fieldErrors.push({ row: rowNo, field: 'change_reason', reason: 'blank_required_cell' });
    }

    if (templateSqft !== null && fileRef && versionLabel && effectiveFrom) {
      rows.push({
        row_no: rowNo,
        template_sqft: templateSqft,
        file_ref: fileRef,
        version_label: versionLabel,
        effective_from_ist: effectiveFrom,
        change_reason: changeReason,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'List 58 (Layout templates)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 58,
    documentKindCode: 9375,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

/**
 * Dispatcher for all 20 active `s_ml_*` master lists.
 * Refuses retired List 6 (`s_ml_6`) with `404 NOT_FOUND` per DM-W428.
 */
export function parseMasterListWorkbook(
  listNo: number,
  input: BinaryInput,
  options?: ParseMasterListOptions,
): ParseMasterListOutput {
  if (listNo === 6) {
    return {
      status: 'rejected',
      httpStatus: 404,
      errorCode: 'NOT_FOUND',
      listNo: 6,
      message:
        'Screen retired under DM-W428. Tvastar never generates, numbers, issues, or sends purchase orders. Upload item-wise external PO Excel files on Procurement tracker.',
    };
  }
  // Phase 2 CPO Settings Master Lists 61/62/63 (016-tvastra-cpo-ticketing, C01)
  if (isCpoMasterListNo(listNo)) {
    return parseCpoMasterListWorkbook(listNo, input, options?.filename);
  }
  if (!ACTIVE_LIST_SET.has(listNo)) {
    return {
      status: 'rejected',
      httpStatus: 404,
      errorCode: 'NOT_FOUND',
      listNo,
      message: `Unknown master list ${listNo}.`,
    };
  }

  switch (listNo as ActiveMasterListNo) {
    case 1:
      return parseList1(input, options);
    case 2:
      return parseList2(input, options);
    case 3:
      return parseList3(input, options);
    case 9:
      return parseList9(input, options);
    case 10:
      return parseList10(input, options);
    case 12:
      return parseRateCardWorkbook(input, {
        filename: options?.filename,
        knownItemCodes: options?.knownItemCodes,
        ...options?.rateCard,
      });
    case 13:
      return parseList13(input, options);
    case 15:
      return parseList15(input, options);
    case 16:
      return parseScheduleWorkbook(input, {
        filename: options?.filename,
        ...options?.schedule,
      });
    case 17:
      return parseList17(input, options);
    case 20:
      return parseList20Or21(20, input, options);
    case 21:
      return parseList20Or21(21, input, options);
    case 22:
      return parseList22(input, options);
    case 23:
      return parseList23(input, options);
    case 33:
      return parseList33(input, options);
    case 42:
      return parseList42(input, options);
    case 43:
      return parseList43(input, options);
    case 55:
      return parseList55(input, options);
    case 56:
      return parseList56(input, options);
    case 58:
      return parseList58(input, options);
  }
}

// ==============================================================================================
// People & Access Roster Workbook Parser (9378, DM-W459, DM-W460)
// ==============================================================================================

/** DB-loaded role policy metadata passed in by the API caller (zero hardcoded role maps, DM-W459). */
export interface ActiveRoleDescriptor {
  role_code: number;
  alias: string;
  active?: boolean;
  is_outside?: boolean;
}

export interface ParsePeopleRosterOptions {
  filename?: string;
  /** Active roles loaded from DB `tvastar.role_policy` joined to `tvastar.state_codes` (DM-W459). */
  activeRoles?: readonly ActiveRoleDescriptor[];
}

export interface ParsedPeopleRosterRow {
  row_no: number;
  email_ci: string;
  display_name: string;
  phone: string | null;
  is_outside: boolean;
  vendor_company: string | null;
  reporting_manager_email: string | null;
  role_codes: number[];
  zone_code: string | null;
  city_code: string | null;
  cluster_code: string | null;
  store_code: string | null;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedPeopleRosterResult {
  status: 'parsed';
  parserKindCode: 9810;
  documentKindCode: 9378;
  workbook_format: WorkbookFormat;
  rows: ParsedPeopleRosterRow[];
  extra_columns: string[];
}

export type ParsePeopleRosterOutput =
  | ParsedPeopleRosterResult
  | ValidationFailedResult
  | AiLayoutFallbackResult;

const PEOPLE_ROSTER_ALIASES = {
  email: ['email', 'email_ci', 'work email', 'user email', 'email address'],
  display_name: ['display_name', 'display name', 'name', 'full name', 'person name'],
  phone: ['phone', 'mobile', 'phone number', 'contact'],
  is_outside: ['is_outside', 'outside', 'external', 'is external'],
  vendor_company: ['vendor_company', 'vendor company', 'vendor', 'company'],
  reporting_manager_email: ['reporting_manager_email', 'reporting manager email', 'manager email', 'reporting manager'],
  role: ['role', 'roles', 'role_code', 'role code', 'role_code_or_alias', 'role alias'],
  zone_code: ['zone', 'zone_code', 'zone code'],
  city_code: ['city', 'city_code', 'city code'],
  cluster_code: ['cluster', 'cluster_code', 'cluster code'],
  store_code: ['store', 'store_code', 'store code'],
  active: ['active', 'status'],
} as const;

export function parsePeopleRosterWorkbook(
  input: BinaryInput,
  options?: ParsePeopleRosterOptions,
): ParsePeopleRosterOutput {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) return buildAiLayoutFallback(wb, 'People roster workbook is empty.');

  const header = matchHeaderRow(sheet.rows, PEOPLE_ROSTER_ALIASES, ['email', 'display_name', 'role']);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'People roster headers did not match required aliases (email, display_name, role).',
      sheet,
    );
  }

  // Build lookup strictly from caller-supplied DB role descriptors (DM-W459)
  const roleByCode = new Map<number, ActiveRoleDescriptor>();
  const roleByAlias = new Map<string, ActiveRoleDescriptor>();
  const hasRoleCatalog = Boolean(options?.activeRoles && options.activeRoles.length > 0);
  if (options?.activeRoles) {
    for (const r of options.activeRoles) {
      if (r.active === false) continue;
      roleByCode.set(r.role_code, r);
      roleByAlias.set(normalizeHeaderKey(r.alias), r);
    }
  }

  const rows: ParsedPeopleRosterRow[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenGrantKeys = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof PEOPLE_ROSTER_ALIASES) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const emailCi = cellText(get('email')).toLowerCase();
    const displayName = cellText(get('display_name'));
    const phone = cellText(get('phone')) || null;
    const isOutsideRaw = get('is_outside');
    const isOutsideParsed =
      header.colMap.is_outside !== undefined && cellText(isOutsideRaw).length > 0
        ? parseBooleanCell(isOutsideRaw)
        : false;
    const vendorCompany = cellText(get('vendor_company')) || null;
    const mgrEmailRaw = cellText(get('reporting_manager_email')).toLowerCase();
    const mgrEmail = mgrEmailRaw || null;
    const roleRaw = cellText(get('role'));
    const zoneRaw = cellText(get('zone_code'));
    const zoneCode = zoneRaw ? zoneRaw.toUpperCase() : null;
    const cityRaw = cellText(get('city_code'));
    const cityCode = cityRaw ? cityRaw.toUpperCase() : null;
    const clusterRaw = cellText(get('cluster_code'));
    const clusterCode = clusterRaw ? clusterRaw.toUpperCase() : null;
    const storeRaw = cellText(get('store_code'));
    const storeCode = storeRaw ? storeRaw.toUpperCase() : null;
    const activeRaw = get('active');
    const active =
      header.colMap.active !== undefined && cellText(activeRaw).length > 0
        ? parseBooleanCell(activeRaw)
        : true;

    if (!emailCi || !isValidEmail(emailCi)) {
      fieldErrors.push({
        row: rowNo,
        field: 'email',
        reason: emailCi.length === 0 ? 'blank_required_cell' : 'invalid_email',
      });
    }
    if (!displayName) fieldErrors.push({ row: rowNo, field: 'display_name', reason: 'blank_required_cell' });
    if (isOutsideParsed === null) {
      fieldErrors.push({ row: rowNo, field: 'is_outside', reason: 'invalid_boolean' });
    }
    if (mgrEmail && !isValidEmail(mgrEmail)) {
      fieldErrors.push({ row: rowNo, field: 'reporting_manager_email', reason: 'invalid_email' });
    }
    if (active === null) {
      fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
    }

    const roleTokens = roleRaw
      .split(/[,;|]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const resolvedRoles: number[] = [];
    let derivedOutside = isOutsideParsed === true;

    if (roleTokens.length === 0) {
      fieldErrors.push({ row: rowNo, field: 'role', reason: 'blank_required_cell' });
    } else {
      for (const tok of roleTokens) {
        let matchedCode: number | null = null;
        if (/^90(?:0[1-9]|[1-9][0-9])$/.test(tok)) {
          const codeNum = Number(tok);
          if (hasRoleCatalog) {
            const desc = roleByCode.get(codeNum);
            if (desc) {
              matchedCode = desc.role_code;
              if (desc.is_outside) derivedOutside = true;
            }
          } else {
            matchedCode = codeNum;
          }
        } else if (hasRoleCatalog) {
          const desc = roleByAlias.get(normalizeHeaderKey(tok));
          if (desc) {
            matchedCode = desc.role_code;
            if (desc.is_outside) derivedOutside = true;
          }
        } else {
          matchedCode = resolveRoleLabelCode(tok);
        }

        if (matchedCode === null) {
          fieldErrors.push({ row: rowNo, field: 'role', reason: `unknown_role_${tok}` });
        } else if (!resolvedRoles.includes(matchedCode)) {
          resolvedRoles.push(matchedCode);
        }
      }
    }

    if (derivedOutside && !vendorCompany) {
      fieldErrors.push({ row: rowNo, field: 'vendor_company', reason: 'outside_user_requires_vendor_company' });
    }

    if (emailCi && resolvedRoles.length > 0) {
      for (const rc of resolvedRoles) {
        const grantKey = `${emailCi}|${rc}|${zoneCode ?? ''}|${cityCode ?? ''}|${clusterCode ?? ''}|${storeCode ?? ''}`;
        if (seenGrantKeys.has(grantKey)) {
          fieldErrors.push({ row: rowNo, field: 'email', reason: 'duplicate_user_role_grant' });
        }
        seenGrantKeys.add(grantKey);
      }
    }

    if (
      isValidEmail(emailCi) &&
      displayName &&
      resolvedRoles.length > 0 &&
      isOutsideParsed !== null &&
      active !== null &&
      (!derivedOutside || vendorCompany !== null)
    ) {
      rows.push({
        row_no: rowNo,
        email_ci: emailCi,
        display_name: displayName,
        phone,
        is_outside: derivedOutside,
        vendor_company: vendorCompany,
        reporting_manager_email: mgrEmail,
        role_codes: resolvedRoles,
        zone_code: zoneCode,
        city_code: cityCode,
        cluster_code: clusterCode,
        store_code: storeCode,
        active,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'People roster (9378)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: 9378,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

// ==============================================================================================
// Geography Hierarchy Workbook Parser (9379, Zone -> City -> Cluster, DM-W460)
// ==============================================================================================

export interface ParseGeographyOptions {
  filename?: string;
  knownZoneCodes?: ReadonlySet<string>;
  knownCityCodes?: ReadonlySet<string>;
}

export interface ParsedZoneRow {
  row_no: number;
  zone_code: string;
  name: string;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedCityGeoRow {
  row_no: number;
  city_code: string;
  name: string;
  zone_code: string | null;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedClusterRow {
  row_no: number;
  cluster_code: string;
  name: string;
  city_code: string;
  store_manager_email: string | null;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedStoreGeoRow {
  row_no: number;
  store_code: string | null;
  property_ref: string | null;
  name: string;
  city_code: string;
  cluster_code: string | null;
  store_manager_email: string | null;
  active: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedGeographyResult {
  status: 'parsed';
  parserKindCode: 9810;
  documentKindCode: 9379;
  workbook_format: WorkbookFormat;
  zones: ParsedZoneRow[];
  cities: ParsedCityGeoRow[];
  clusters: ParsedClusterRow[];
  stores: ParsedStoreGeoRow[];
  extra_columns: string[];
}

export type ParseGeographyOutput =
  | ParsedGeographyResult
  | ValidationFailedResult
  | AiLayoutFallbackResult;

const ZONE_ALIASES = {
  zone_code: ['zone_code', 'zone code', 'code'],
  name: ['zone_name', 'zone name', 'name', 'zone'],
  active: ['active', 'status'],
} as const;

const CITY_GEO_ALIASES = {
  city_code: ['city_code', 'city code', 'code'],
  name: ['city_name', 'city name', 'name', 'city'],
  zone_code: ['zone_code', 'zone code', 'zone'],
  active: ['active', 'status'],
} as const;

const CLUSTER_ALIASES = {
  cluster_code: ['cluster_code', 'cluster code', 'code'],
  name: ['cluster_name', 'cluster name', 'name', 'cluster'],
  city_code: ['city_code', 'city code', 'city'],
  store_manager_email: ['store_manager_email', 'store manager email', 'sm email', 'store manager'],
  active: ['active', 'status'],
} as const;

const STORE_GEO_ALIASES = {
  store_code: ['store_code', 'store code', 'code'],
  property_ref: ['property_ref', 'property ref', 'property_code'],
  name: ['store_name', 'store name', 'name', 'store'],
  city_code: ['city_code', 'city code', 'city'],
  cluster_code: ['cluster_code', 'cluster code', 'cluster'],
  store_manager_email: ['store_manager_email', 'store manager email', 'sm email', 'store manager'],
  active: ['active', 'status'],
} as const;

const FLAT_GEO_ALIASES = {
  zone_code: ['zone_code', 'zone code'],
  zone_name: ['zone_name', 'zone name', 'zone'],
  city_code: ['city_code', 'city code'],
  city_name: ['city_name', 'city name', 'city'],
  cluster_code: ['cluster_code', 'cluster code'],
  cluster_name: ['cluster_name', 'cluster name', 'cluster'],
  store_manager_email: ['store_manager_email', 'store manager email', 'sm email'],
  store_code: ['store_code', 'store code'],
  property_ref: ['property_ref', 'property ref'],
  store_name: ['store_name', 'store name', 'store'],
  active: ['active', 'status'],
} as const;

export function parseGeographyWorkbook(
  input: BinaryInput,
  options?: ParseGeographyOptions,
): ParseGeographyOutput {
  const wb = readWorkbook(input, options?.filename);
  const zones: ParsedZoneRow[] = [];
  const cities: ParsedCityGeoRow[] = [];
  const clusters: ParsedClusterRow[] = [];
  const stores: ParsedStoreGeoRow[] = [];
  const fieldErrors: ParseFieldError[] = [];
  let extraColumns: string[] = [];

  const seenZones = new Set<string>();
  const seenCities = new Set<string>();
  const seenStores = new Set<string>();
  const clusterToCity = new Map<string, string>();
  let matchedAnySheet = false;

  for (const sheet of wb.sheets) {
    if (sheet.rows.length === 0) continue;
    const sheetKey = normalizeHeaderKey(sheet.name);

    // 1. Check flat hierarchy sheet (Zone + City + Cluster columns together)
    const flatHeader = matchHeaderRow(sheet.rows, FLAT_GEO_ALIASES, ['city_code', 'cluster_code']);
    if (flatHeader && (flatHeader.colMap.zone_code !== undefined || flatHeader.colMap.city_name !== undefined)) {
      matchedAnySheet = true;
      extraColumns = mergeExtraColumnLists(extraColumns, flatHeader.extraColumns);
      for (let r = flatHeader.headerRowIndex + 1; r < sheet.rows.length; r++) {
        const rawRow = sheet.rows[r] ?? [];
        if (isRowEmpty(rawRow)) continue;
        const rowNo = r + 1;
        const get = (k: keyof typeof FLAT_GEO_ALIASES) =>
          flatHeader.colMap[k] !== undefined ? rawRow[flatHeader.colMap[k]!] : undefined;

        const zoneCode = cellText(get('zone_code')).toUpperCase() || null;
        const zoneName = cellText(get('zone_name'));
        const cityCode = cellText(get('city_code'));
        const cityName = cellText(get('city_name'));
        const clusterCode = cellText(get('cluster_code')).toUpperCase();
        const clusterName = cellText(get('cluster_name'));
        const smEmailRaw = cellText(get('store_manager_email')).toLowerCase();
        const smEmail = smEmailRaw || null;
        const active =
          flatHeader.colMap.active !== undefined && cellText(get('active')).length > 0
            ? parseBooleanCell(get('active'))
            : true;
        const extra = extractExtraFields(rawRow, flatHeader.extraCols);

        if (active === null) {
          fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
          continue;
        }
        if (zoneCode) {
          if (!ZONE_CODE_RE.test(zoneCode)) {
            fieldErrors.push({ row: rowNo, field: 'zone_code', reason: 'invalid_zone_code' });
          } else if (!seenZones.has(zoneCode)) {
            seenZones.add(zoneCode);
            zones.push({
              row_no: rowNo,
              zone_code: zoneCode,
              name: zoneName || zoneCode,
              active,
              extra_fields_json: extra,
            });
          }
        }
        if (!CITY_CODE_RE.test(cityCode)) {
          fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'invalid_city_code_pattern' });
        } else if (!seenCities.has(cityCode)) {
          seenCities.add(cityCode);
          cities.push({
            row_no: rowNo,
            city_code: cityCode,
            name: cityName || cityCode,
            zone_code: zoneCode,
            active,
            extra_fields_json: extra,
          });
        }
        if (clusterCode) {
          if (!CLUSTER_CODE_RE.test(clusterCode)) {
            fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'invalid_cluster_code' });
          } else if (!clusterName) {
            fieldErrors.push({ row: rowNo, field: 'cluster_name', reason: 'blank_required_cell' });
          } else if (smEmail && !isValidEmail(smEmail)) {
            fieldErrors.push({ row: rowNo, field: 'store_manager_email', reason: 'invalid_email' });
          } else {
            const existingCity = clusterToCity.get(clusterCode);
            if (existingCity && existingCity !== cityCode) {
              fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'cluster_assigned_to_multiple_cities' });
            } else if (!existingCity) {
              clusterToCity.set(clusterCode, cityCode);
              clusters.push({
                row_no: rowNo,
                cluster_code: clusterCode,
                name: clusterName,
                city_code: cityCode,
                store_manager_email: smEmail,
                active,
                extra_fields_json: extra,
              });
            }
          }
        }
        const stCode = cellText(get('store_code')).toUpperCase() || null;
        const stPropRef = cellText(get('property_ref')).toUpperCase() || null;
        const stName = cellText(get('store_name'));
        if (stCode || stPropRef || stName) {
          const dedupeKey = stCode ?? stPropRef ?? `${cityCode}:${stName.toLowerCase()}`;
          if (!stName && !stCode) {
            fieldErrors.push({ row: rowNo, field: 'store_name', reason: 'blank_required_cell' });
          } else if (!seenStores.has(dedupeKey)) {
            seenStores.add(dedupeKey);
            stores.push({
              row_no: rowNo,
              store_code: stCode,
              property_ref: stPropRef,
              name: stName || stCode || stPropRef || '',
              city_code: cityCode,
              cluster_code: clusterCode || null,
              store_manager_email: smEmail,
              active,
              extra_fields_json: extra,
            });
          }
        }
      }
      continue;
    }

    // 2. Separate Zone / City / Cluster / Store tabs
    const isZoneTab = sheetKey.includes('zone');
    const isClusterTab = sheetKey.includes('cluster');
    const isCityTab = sheetKey.includes('cit');
    const isStoreTab = sheetKey.includes('store');

    if (isStoreTab) {
      const sh = matchHeaderRow(sheet.rows, STORE_GEO_ALIASES, ['name', 'city_code']);
      if (sh) {
        matchedAnySheet = true;
        extraColumns = mergeExtraColumnLists(extraColumns, sh.extraColumns);
        for (let r = sh.headerRowIndex + 1; r < sheet.rows.length; r++) {
          const rawRow = sheet.rows[r] ?? [];
          if (isRowEmpty(rawRow)) continue;
          const rowNo = r + 1;
          const stCode =
            sh.colMap.store_code !== undefined
              ? cellText(rawRow[sh.colMap.store_code]).toUpperCase() || null
              : null;
          const stPropRef =
            sh.colMap.property_ref !== undefined
              ? cellText(rawRow[sh.colMap.property_ref]).toUpperCase() || null
              : null;
          const stName = cellText(rawRow[sh.colMap.name!]);
          const cCode = cellText(rawRow[sh.colMap.city_code!]);
          const clCode =
            sh.colMap.cluster_code !== undefined
              ? cellText(rawRow[sh.colMap.cluster_code]).toUpperCase() || null
              : null;
          const stSmEmailRaw =
            sh.colMap.store_manager_email !== undefined
              ? cellText(rawRow[sh.colMap.store_manager_email]).toLowerCase()
              : '';
          const stSmEmail = stSmEmailRaw || null;
          const active =
            sh.colMap.active !== undefined && cellText(rawRow[sh.colMap.active]).length > 0
              ? parseBooleanCell(rawRow[sh.colMap.active])
              : true;
          if (!stName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
          if (!CITY_CODE_RE.test(cCode)) fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'invalid_city_code_pattern' });
          if (clCode && !CLUSTER_CODE_RE.test(clCode)) fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'invalid_cluster_code' });
          if (stSmEmail && !isValidEmail(stSmEmail)) fieldErrors.push({ row: rowNo, field: 'store_manager_email', reason: 'invalid_email' });
          if (active === null) fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
          const dedupeKey = stCode ?? stPropRef ?? `${cCode}:${stName.toLowerCase()}`;
          if (seenStores.has(dedupeKey)) {
            fieldErrors.push({ row: rowNo, field: 'store_code', reason: 'duplicate_store' });
          } else if (
            stName &&
            CITY_CODE_RE.test(cCode) &&
            active !== null &&
            (!clCode || CLUSTER_CODE_RE.test(clCode)) &&
            (!stSmEmail || isValidEmail(stSmEmail))
          ) {
            seenStores.add(dedupeKey);
            stores.push({
              row_no: rowNo,
              store_code: stCode,
              property_ref: stPropRef,
              name: stName,
              city_code: cCode,
              cluster_code: clCode,
              store_manager_email: stSmEmail,
              active,
              extra_fields_json: extractExtraFields(rawRow, sh.extraCols),
            });
          }
        }
        continue;
      }
    }

    if (isZoneTab) {
      const zh = matchHeaderRow(sheet.rows, ZONE_ALIASES, ['zone_code', 'name']);
      if (zh) {
        matchedAnySheet = true;
        extraColumns = mergeExtraColumnLists(extraColumns, zh.extraColumns);
        for (let r = zh.headerRowIndex + 1; r < sheet.rows.length; r++) {
          const rawRow = sheet.rows[r] ?? [];
          if (isRowEmpty(rawRow)) continue;
          const rowNo = r + 1;
          const zCode = cellText(rawRow[zh.colMap.zone_code!]).toUpperCase();
          const zName = cellText(rawRow[zh.colMap.name!]);
          const active =
            zh.colMap.active !== undefined && cellText(rawRow[zh.colMap.active]).length > 0
              ? parseBooleanCell(rawRow[zh.colMap.active])
              : true;
          if (!ZONE_CODE_RE.test(zCode)) fieldErrors.push({ row: rowNo, field: 'zone_code', reason: 'invalid_zone_code' });
          else if (seenZones.has(zCode)) fieldErrors.push({ row: rowNo, field: 'zone_code', reason: 'duplicate_zone_code' });
          else seenZones.add(zCode);
          if (!zName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
          if (active === null) fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
          if (ZONE_CODE_RE.test(zCode) && zName && active !== null) {
            zones.push({
              row_no: rowNo,
              zone_code: zCode,
              name: zName,
              active,
              extra_fields_json: extractExtraFields(rawRow, zh.extraCols),
            });
          }
        }
        continue;
      }
    }

    if (isCityTab) {
      const ch = matchHeaderRow(sheet.rows, CITY_GEO_ALIASES, ['city_code', 'name']);
      if (ch) {
        matchedAnySheet = true;
        extraColumns = mergeExtraColumnLists(extraColumns, ch.extraColumns);
        for (let r = ch.headerRowIndex + 1; r < sheet.rows.length; r++) {
          const rawRow = sheet.rows[r] ?? [];
          if (isRowEmpty(rawRow)) continue;
          const rowNo = r + 1;
          const cCode = cellText(rawRow[ch.colMap.city_code!]);
          const cName = cellText(rawRow[ch.colMap.name!]);
          const zCode =
            ch.colMap.zone_code !== undefined && cellText(rawRow[ch.colMap.zone_code]).length > 0
              ? cellText(rawRow[ch.colMap.zone_code]).toUpperCase()
              : null;
          const active =
            ch.colMap.active !== undefined && cellText(rawRow[ch.colMap.active]).length > 0
              ? parseBooleanCell(rawRow[ch.colMap.active])
              : true;
          if (!CITY_CODE_RE.test(cCode)) {
            fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'invalid_city_code_pattern' });
          } else if (seenCities.has(cCode)) {
            fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'duplicate_city_code' });
          } else seenCities.add(cCode);
          if (!cName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
          if (active === null) fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });
          if (CITY_CODE_RE.test(cCode) && cName && active !== null) {
            cities.push({
              row_no: rowNo,
              city_code: cCode,
              name: cName,
              zone_code: zCode,
              active,
              extra_fields_json: extractExtraFields(rawRow, ch.extraCols),
            });
          }
        }
        continue;
      }
    }

    if (isClusterTab) {
      const clh = matchHeaderRow(sheet.rows, CLUSTER_ALIASES, ['cluster_code', 'name', 'city_code']);
      if (clh) {
        matchedAnySheet = true;
        extraColumns = mergeExtraColumnLists(extraColumns, clh.extraColumns);
        for (let r = clh.headerRowIndex + 1; r < sheet.rows.length; r++) {
          const rawRow = sheet.rows[r] ?? [];
          if (isRowEmpty(rawRow)) continue;
          const rowNo = r + 1;
          const clCode = cellText(rawRow[clh.colMap.cluster_code!]).toUpperCase();
          const clName = cellText(rawRow[clh.colMap.name!]);
          const cCode = cellText(rawRow[clh.colMap.city_code!]);
          const smEmailRaw =
            clh.colMap.store_manager_email !== undefined
              ? cellText(rawRow[clh.colMap.store_manager_email]).toLowerCase()
              : '';
          const smEmail = smEmailRaw || null;
          const active =
            clh.colMap.active !== undefined && cellText(rawRow[clh.colMap.active]).length > 0
              ? parseBooleanCell(rawRow[clh.colMap.active])
              : true;

          if (!CLUSTER_CODE_RE.test(clCode)) {
            fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'invalid_cluster_code' });
          } else if (clusterToCity.has(clCode)) {
            fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'duplicate_cluster_code' });
          } else clusterToCity.set(clCode, cCode);
          if (!clName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
          if (!CITY_CODE_RE.test(cCode)) {
            fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'invalid_city_code_pattern' });
          }
          if (smEmail && !isValidEmail(smEmail)) {
            fieldErrors.push({ row: rowNo, field: 'store_manager_email', reason: 'invalid_email' });
          }
          if (active === null) fieldErrors.push({ row: rowNo, field: 'active', reason: 'invalid_boolean' });

          if (CLUSTER_CODE_RE.test(clCode) && clName && CITY_CODE_RE.test(cCode) && active !== null && (!smEmail || isValidEmail(smEmail))) {
            clusters.push({
              row_no: rowNo,
              cluster_code: clCode,
              name: clName,
              city_code: cCode,
              store_manager_email: smEmail,
              active,
              extra_fields_json: extractExtraFields(rawRow, clh.extraCols),
            });
          }
        }
        continue;
      }
    }

    // Fallback header match for untitled single-sheet Zone/City/Cluster uploads (e.g. CSV)
    const clFallback = matchHeaderRow(sheet.rows, CLUSTER_ALIASES, ['cluster_code', 'name', 'city_code']);
    if (clFallback) {
      matchedAnySheet = true;
      extraColumns = mergeExtraColumnLists(extraColumns, clFallback.extraColumns);
      for (let r = clFallback.headerRowIndex + 1; r < sheet.rows.length; r++) {
        const rawRow = sheet.rows[r] ?? [];
        if (isRowEmpty(rawRow)) continue;
        const rowNo = r + 1;
        const clCode = cellText(rawRow[clFallback.colMap.cluster_code!]).toUpperCase();
        const clName = cellText(rawRow[clFallback.colMap.name!]);
        const cCode = cellText(rawRow[clFallback.colMap.city_code!]);
        const smEmail =
          clFallback.colMap.store_manager_email !== undefined
            ? cellText(rawRow[clFallback.colMap.store_manager_email]).toLowerCase() || null
            : null;
        if (!CLUSTER_CODE_RE.test(clCode)) fieldErrors.push({ row: rowNo, field: 'cluster_code', reason: 'invalid_cluster_code' });
        if (!clName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
        if (!CITY_CODE_RE.test(cCode)) fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'invalid_city_code_pattern' });
        if (smEmail && !isValidEmail(smEmail)) fieldErrors.push({ row: rowNo, field: 'store_manager_email', reason: 'invalid_email' });
        if (CLUSTER_CODE_RE.test(clCode) && clName && CITY_CODE_RE.test(cCode) && (!smEmail || isValidEmail(smEmail))) {
          clusters.push({
            row_no: rowNo,
            cluster_code: clCode,
            name: clName,
            city_code: cCode,
            store_manager_email: smEmail,
            active: true,
            extra_fields_json: extractExtraFields(rawRow, clFallback.extraCols),
          });
        }
      }
      continue;
    }

    const zFallback = matchHeaderRow(sheet.rows, ZONE_ALIASES, ['zone_code', 'name']);
    if (zFallback) {
      matchedAnySheet = true;
      extraColumns = mergeExtraColumnLists(extraColumns, zFallback.extraColumns);
      for (let r = zFallback.headerRowIndex + 1; r < sheet.rows.length; r++) {
        const rawRow = sheet.rows[r] ?? [];
        if (isRowEmpty(rawRow)) continue;
        const rowNo = r + 1;
        const zCode = cellText(rawRow[zFallback.colMap.zone_code!]).toUpperCase();
        const zName = cellText(rawRow[zFallback.colMap.name!]);
        if (!ZONE_CODE_RE.test(zCode)) fieldErrors.push({ row: rowNo, field: 'zone_code', reason: 'invalid_zone_code' });
        if (!zName) fieldErrors.push({ row: rowNo, field: 'name', reason: 'blank_required_cell' });
        if (ZONE_CODE_RE.test(zCode) && zName) {
          seenZones.add(zCode);
          zones.push({
            row_no: rowNo,
            zone_code: zCode,
            name: zName,
            active: true,
            extra_fields_json: extractExtraFields(rawRow, zFallback.extraCols),
          });
        }
      }
    }
  }

  if (!matchedAnySheet) {
    return buildAiLayoutFallback(
      wb,
      'Geography workbook headers did not match Zone, City, or Cluster aliases.',
    );
  }

  // Referential checks across Zone -> City -> Cluster
  const allZones = new Set<string>([...seenZones, ...(options?.knownZoneCodes ?? [])]);
  const allCities = new Set<string>([...seenCities, ...(options?.knownCityCodes ?? [])]);

  if (allZones.size > 0) {
    for (const c of cities) {
      if (c.zone_code && !allZones.has(c.zone_code)) {
        fieldErrors.push({ row: c.row_no, field: 'zone_code', reason: `unknown_zone_${c.zone_code}` });
      }
    }
  }
  if (allCities.size > 0) {
    for (const cl of clusters) {
      if (!allCities.has(cl.city_code)) {
        fieldErrors.push({ row: cl.row_no, field: 'city_code', reason: `unknown_city_${cl.city_code}` });
      }
    }
    for (const st of stores) {
      if (!allCities.has(st.city_code)) {
        fieldErrors.push({ row: st.row_no, field: 'city_code', reason: `unknown_city_${st.city_code}` });
      }
    }
  }
  if (clusterToCity.size > 0) {
    for (const st of stores) {
      if (st.cluster_code) {
        const mappedCity = clusterToCity.get(st.cluster_code);
        if (!mappedCity) {
          fieldErrors.push({ row: st.row_no, field: 'cluster_code', reason: `unknown_cluster_${st.cluster_code}` });
        } else if (mappedCity !== st.city_code) {
          fieldErrors.push({ row: st.row_no, field: 'cluster_code', reason: 'store_cluster_city_mismatch' });
        }
      }
    }
  }

  if (fieldErrors.length > 0) return failValidation(fieldErrors, 'Geography hierarchy (9379)');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: 9379,
    workbook_format: wb.format,
    zones,
    cities,
    clusters,
    stores,
    extra_columns: extraColumns,
  };
}
