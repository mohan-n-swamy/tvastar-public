// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/parsing/parse-pipeline.ts
// Two-track parsed_document pipeline (place 87, DM-W429, DM-W457, DM-W458, DM-W459, DM-W460, A1).
// Track A: deterministic <=500-row .xlsx/.xls/.csv synchronous parse via @tvastar/core (9810, ai_run_id = NULL).
// Fallback / >500 rows / Track B PDF+image: queues 8910 ai_run (when 9820/9830) + 8710 parsed_document
// for worker Job 14 and returns 202 Accepted in <400ms. ZERO direct model SDK calls inside api/.

import {
  AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
  AI_RUN_STATUS,
  AppError,
  CAPTURE_SOURCE,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  cellText,
  checkBoqCrossStore,
  extractExtraFields,
  isRowEmpty,
  matchHeaderRow,
  multiplyQtyRatePaise,
  normalizeUnit,
  parseBoqWorkbookWithImages,
  parseGeographyWorkbook,
  parseMasterListWorkbook,
  parseMoneyToPaise,
  parsePeopleRosterWorkbook,
  parseQuantityDecimal,
  parseRateCardWorkbook,
  parseScheduleWorkbook,
  parseUploadedPoWorkbook,
  readWorkbook,
  type ActiveRoleDescriptor,
  type BigIntId,
  type BoqCrossStoreRejection,
  type BoqLineMatchCandidate,
  type CodeInt,
  type ExtractedRowImage,
  type ExtraFieldsMap,
  type LoadedWorkbook,
  type StoreHint,
  type UuidV7,
} from '@tvastar/core';
import type { Queryable } from '@tvastar/db';
import { createHash, randomBytes } from 'node:crypto';
import { stripImageMetadata } from '../storage/exif-strip.js';
import type { ObjectStore } from '../storage/file-store.js';

export const SYNC_PARSE_ROW_THRESHOLD = 500 as const;

export const DEFAULT_HAIKU_PROFILE_ARN = 'in.anthropic.claude-haiku-4-5-20251001-v1:0';
export const DEFAULT_SONNET_PROFILE_ARN = 'in.anthropic.claude-sonnet-5';
export const DEFAULT_PROMPT_VERSION = 'v1';

/** Always-commercial document kinds enforced by 10-schema.sql CHECK constraints (DM-W77, DM-W307). */
export const ALWAYS_COMMERCIAL_DOCUMENT_KINDS: ReadonlySet<number> = new Set([
  9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345,
]);

/** Spreadsheet MIME types eligible for deterministic Track A parsing first. */
export const SPREADSHEET_MIMES: ReadonlySet<string> = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
]);

/** Document kinds that accept structured .xlsx/.xls/.csv Track A parsing (15-files §7.1). */
export const SPREADSHEET_PARSEABLE_KINDS: ReadonlySet<number> = new Set([
  9311, // Rate card
  9312, // Template BOQ
  9313, // Past BOQ benchmark
  9314, // Schedule template
  9315, // Item catalogue
  9316, // Checklist template
  9318, // Store BOQ Excel
  9319, // Uploaded external PO Excel
  9321, // Vendor final bill
  9322, // Joint measurement record (JMR)
  9342, // Design Rule Book reference sheet
  9372, // Carryover historical import workbook
  9375, // Settings master list workbook
  9378, // People roster Excel
  9379, // Geography hierarchy Excel
]);

/** Track B multi-page/heavy table document kinds routed to Sonnet 5 (9830, 15-files §10.2). */
const SONNET_TRACK_B_KINDS: ReadonlySet<number> = new Set([9311, 9319, 9321, 9322]);

/** Seeded 10-schema.sql ai_feature_kind codes (9841..9855, 9858) per Track B document kind. */
export function resolveTrackBFeatureKindCode(documentKindCode: number): CodeInt {
  switch (documentKindCode) {
    case 9311:
      return 9841; // Parse rate card PDF/image
    case 9319:
      return 9842; // Parse uploaded PO PDF/image
    case 9320:
      return 9843; // Parse advance PI PDF/image
    case 9321:
    case 9322:
      return 9844; // Parse final bill / JMR PDF/image
    case 9316:
    case 9317:
      return 9845; // Parse SDR / checklist PDF/image
    case 9323:
      return 9852; // Parse lease agreement dates & rent clause
    case 9303:
    case 9304:
    case 9305:
    case 9330:
      return 9853; // Parse licence certificate dates
    case 9331:
      return 9854; // Parse asset warranty / invoice details
    default:
      return 9845; // Seeded general document/checklist parse fallback
  }
}

/** Resolve parser kind (9820 Haiku vs 9830 Sonnet) for Track B PDF/image documents. */
export function resolveTrackBParserKindCode(documentKindCode: number): 9820 | 9830 {
  return SONNET_TRACK_B_KINDS.has(documentKindCode)
    ? PARSER_KIND.BEDROCK_SONNET
    : PARSER_KIND.BEDROCK_HAIKU;
}

export interface ParseExecutionContext {
  readonly documentKindCode: CodeInt;
  readonly mime: string;
  readonly filename: string;
  readonly storeId: BigIntId | null;
  readonly masterListNo?: number;
  readonly boqStage?: 'unpriced_ch2' | 'priced_ch3' | 'fixed_packages_ch3';
  readonly carryoverKind?: 'live_stores' | 'open_pos';
  readonly expectedStoreHint?: StoreHint;
  readonly otherStores?: readonly StoreHint[];
  readonly storeCarpetAreaSqft?: number | null;
  readonly knownItemCodes?: ReadonlySet<string>;
  readonly boqLines?: readonly BoqLineMatchCandidate[];
  readonly activeRoles?: readonly ActiveRoleDescriptor[];
  readonly knownZoneCodes?: ReadonlySet<string>;
  readonly knownCityCodes?: ReadonlySet<string>;
  readonly defaultVendorName?: string;
  readonly defaultCityCode?: string;
  readonly defaultStartDate?: string;
  readonly isOccStore?: boolean;
  readonly projectTypeCode?: number;
  readonly maxDurationDays?: number;
  readonly qualityStageDays?: readonly number[];
  readonly callerCommercialAllowed: boolean;
}

export interface PreparedRowImage {
  readonly fileId: UuidV7;
  readonly sha256: string;
  readonly mime: 'image/png' | 'image/jpeg';
  readonly sizeBytes: number;
  readonly originalFilename: string;
  readonly bytes: Buffer;
  readonly tab: string;
  readonly rowNo: number;
}

export type PreparedParseOutcome =
  | {
      readonly kind: 'cross_store_rejected';
      readonly rejection: BoqCrossStoreRejection;
    }
  | {
      readonly kind: 'ready_to_persist';
      readonly parserKindCode: 9810 | 9820 | 9830;
      readonly statusCode: 8710 | 8720 | 8740;
      readonly needsAiRun: boolean;
      readonly aiFeatureKindCode: CodeInt | null;
      readonly extractedJson: Record<string, unknown>;
      readonly errorText: string | null;
      readonly forcesCommercial: boolean;
      readonly rowImages: readonly PreparedRowImage[];
    };

export interface PersistedParsedDocument {
  readonly id: BigIntId;
  readonly store_id: BigIntId | null;
  readonly city_id: BigIntId | null;
  readonly file_id: UuidV7;
  readonly document_kind_code: CodeInt;
  readonly document_kind_alias: string;
  readonly is_commercial: boolean;
  readonly vendor_company_id: BigIntId | null;
  readonly parser_kind_code: 9810 | 9820 | 9830;
  readonly parser_kind_alias: string;
  readonly ai_run_id: BigIntId | null;
  readonly status_code: 8710 | 8720 | 8730 | 8740;
  readonly status_alias: string;
  readonly extracted_json: Record<string, unknown>;
  readonly error_text: string | null;
  readonly confirmed_by: BigIntId | null;
  readonly confirmed_at_utc: string | null;
  readonly version: number;
  readonly created_at_utc: string;
}

function mintUuidV7(nowMs = Date.now()): UuidV7 {
  const bytes = randomBytes(16);
  const ts = BigInt(Math.max(0, Math.trunc(nowMs)));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function sha256Hex(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function countNonEmptyWorkbookRows(wb: LoadedWorkbook): number {
  let total = 0;
  for (const sheet of wb.sheets) {
    for (const row of sheet.rows) {
      if (!isRowEmpty(row)) total++;
    }
  }
  return total;
}

/** Fast header-row alias check (rows 1..20, <50ms) for >500-row workbooks (15-files §5.1 step 8). */
function quickCheckSpreadsheetHeadersMatch(
  wb: LoadedWorkbook,
  documentKindCode: CodeInt,
  masterListNo?: number,
): boolean {
  const sampleSheets = wb.sheets.map((s) => ({ name: s.name, rows: s.rows.slice(0, 20) }));
  const nonEmptySheet = sampleSheets.find((s) => s.rows.length > 0);
  if (!nonEmptySheet) return false;

  if (documentKindCode === 9318 || (documentKindCode === 9312 && masterListNo !== 13)) {
    const qtyKeys = new Set(['quantity', 'qty', 'totalqty', 'boqqty', 'defaultqty']);
    return sampleSheets.some((sheet) => {
      if (sheet.name.trim().toLowerCase() === 'summary') return false;
      return sheet.rows.some((row) =>
        row.some((cell) => qtyKeys.has(cellText(cell).toLowerCase().replace(/[^a-z]/g, ''))),
      );
    });
  }
  if (documentKindCode === 9311 || masterListNo === 12) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          item_code: ['item code', 'item_code', 'code', 'boq code', 'sku'],
          unit: ['unit', 'uom', 'units'],
          rate: ['rate', 'rate without gst', 'unit rate', 'base rate', 'price'],
        },
        ['item_code', 'unit', 'rate'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9319) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          description: ['description', 'item description', 'item', 'title', 'particulars', 'specification'],
          quantity: ['qty', 'quantity', 'po qty', 'ordered qty'],
          rate: ['rate', 'unit rate', 'unit price', 'price', 'po rate'],
        },
        ['description', 'quantity', 'rate'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9314 || masterListNo === 16) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          activity_code: ['id', 'activity code', 'activity_code', 'sr no', 'no', 'code'],
          title: ['activity', 'title', 'task', 'description'],
          start_day: ['start', 'start day', 'start_day'],
          end_day: ['end', 'end day', 'end_day'],
        },
        ['activity_code', 'title', 'start_day', 'end_day'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9378) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          email: ['email', 'email_ci', 'work email', 'user email'],
          display_name: ['display_name', 'display name', 'name', 'full name'],
          role: ['role', 'roles', 'role_code', 'role code'],
        },
        ['email', 'display_name', 'role'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9379) {
    return sampleSheets.some(
      (s) =>
        matchHeaderRow(
          s.rows,
          {
            city_code: ['city_code', 'city code', 'code'],
            cluster_code: ['cluster_code', 'cluster code', 'code'],
            zone_code: ['zone_code', 'zone code', 'code'],
            name: ['zone_name', 'city_name', 'cluster_name', 'name'],
          },
          ['name'],
          { maxScanRows: 20 },
        ) !== null,
    );
  }
  if (documentKindCode === 9321 || documentKindCode === 9322) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          description: ['description', 'item description', 'particulars', 'title', 'item'],
          qty: ['billed qty', 'billed_qty', 'jmr qty', 'jmr_qty', 'qty', 'quantity'],
        },
        ['description', 'qty'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9312 && masterListNo === 13) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          item_code: ['item_code', 'item code', 'code'],
          title: ['title', 'work title', 'description', 'item'],
          unit: ['unit', 'uom'],
        },
        ['item_code', 'title', 'unit'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9313 || masterListNo === 15) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          city_code: ['city_code', 'city code', 'city'],
          item_code: ['item_code', 'item code', 'code'],
          rate: ['rate', 'unit rate', 'quoted rate'],
        },
        ['city_code', 'item_code', 'rate'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9315 || masterListNo === 56) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          item_code: ['item_code', 'item code', 'code'],
          unit: ['unit', 'uom'],
          specification: ['specification', 'spec', 'description', 'title'],
        },
        ['item_code', 'unit', 'specification'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9372) {
    return (
      matchHeaderRow(
        nonEmptySheet.rows,
        {
          store_or_po: ['store_code', 'store code', 'property_ref', 'po_number', 'po number', 'store name'],
          city_or_vendor: ['city_code', 'city code', 'city', 'vendor', 'vendor_name'],
        },
        ['store_or_po'],
        { maxScanRows: 20 },
      ) !== null
    );
  }
  if (documentKindCode === 9316 || documentKindCode === 9342 || documentKindCode === 9375) {
    if (masterListNo !== undefined) {
      const sampleBuf = Buffer.from(
        nonEmptySheet.rows
          .slice(0, 5)
          .map((r) => r.map((c) => `"${cellText(c).replace(/"/g, '""')}"`).join(','))
          .join('\n'),
        'utf8',
      );
      const probe = parseMasterListWorkbook(masterListNo, sampleBuf, { filename: 'probe.csv' });
      return probe.status !== 'needs_ai_layout_fallback';
    }
    return nonEmptySheet.rows.some((r) => r.filter((c) => cellText(c).length > 0).length >= 2);
  }
  return false;
}

const FINAL_BILL_SHEET_ALIASES = {
  item_code: ['item code', 'item_code', 'code', 'boq code', 'sr no', 'sno'],
  description: ['description', 'item description', 'particulars', 'title', 'item', 'work item'],
  unit: ['unit', 'uom', 'units'],
  billed_qty: ['billed qty', 'billed_qty', 'bill qty', 'qty', 'quantity'],
  jmr_qty: ['jmr qty', 'jmr_qty', 'measured qty', 'verified qty'],
  billed_rate: ['billed rate', 'billed_rate', 'rate', 'unit rate', 'price'],
  amount: ['amount', 'billed amount', 'line amount', 'total', 'taxable value'],
  tax_bp: ['gst', 'gst %', 'tax', 'tax %', 'tax_bp'],
} as const;

/** Deterministic Track A parser for Final Bill (9321) and Signed JMR (9322) spreadsheets (§7.4). */
function parseFinalBillOrJmrSpreadsheet(
  wb: LoadedWorkbook,
  documentKindCode: 9321 | 9322,
):
  | { status: 'parsed'; extracted: Record<string, unknown> }
  | { status: 'needs_ai_layout_fallback'; reason: string }
  | { status: 'validation_failed'; message: string; field_errors: Array<{ field: string; reason: string; row?: number }> } {
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) {
    return { status: 'needs_ai_layout_fallback', reason: 'Final bill/JMR workbook is empty.' };
  }

  const requiredCols: Array<keyof typeof FINAL_BILL_SHEET_ALIASES> =
    documentKindCode === 9322 ? ['description', 'jmr_qty'] : ['description', 'billed_qty'];

  let header = matchHeaderRow(sheet.rows, FINAL_BILL_SHEET_ALIASES, requiredCols, {
    maxScanRows: 20,
  });
  if (!header && documentKindCode === 9322) {
    header = matchHeaderRow(sheet.rows, FINAL_BILL_SHEET_ALIASES, ['description', 'billed_qty'], {
      maxScanRows: 20,
    });
  }
  if (!header) {
    return {
      status: 'needs_ai_layout_fallback',
      reason: 'Final bill/JMR headers did not match known deterministic aliases.',
    };
  }

  const lines: Array<Record<string, unknown>> = [];
  const fieldErrors: Array<{ field: string; reason: string; row?: number }> = [];
  let billedBaseBi = 0n;
  let billedTaxBi = 0n;
  let lineNo = 0;

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const get = (k: keyof typeof FINAL_BILL_SHEET_ALIASES) =>
      header.colMap[k] !== undefined ? rawRow[header.colMap[k]!] : undefined;

    const description = cellText(get('description'));
    if (!description || /^(?:sub[\s-]*total|grand\s*total|total\b|gst\s*total)/i.test(description)) {
      continue;
    }

    const itemCode = cellText(get('item_code')) || null;
    const unitInfo = normalizeUnit(get('unit'));
    const billedQty = parseQuantityDecimal(get('billed_qty'));
    const jmrQty = parseQuantityDecimal(get('jmr_qty'));
    const effectiveQty = documentKindCode === 9322 ? (jmrQty ?? billedQty) : billedQty;
    const ratePaise = parseMoneyToPaise(get('billed_rate'));
    const sheetAmtPaise = parseMoneyToPaise(get('amount'));
    const rawTaxTxt = cellText(get('tax_bp')).replace(/%/g, '').trim();
    let taxBp = 0;
    if (rawTaxTxt.length > 0) {
      const parsedTax = Number(rawTaxTxt);
      if (!Number.isFinite(parsedTax) || parsedTax < 0) {
        fieldErrors.push({ row: rowNo, field: 'tax_bp', reason: 'invalid_tax_rate' });
        continue;
      }
      // Values <= 100 represent percentages (e.g. 18 -> 1800 bps); > 100 represent basis points directly
      taxBp = parsedTax <= 100 ? Math.round(parsedTax * 100) : Math.round(parsedTax);
      if (taxBp > 5000) {
        fieldErrors.push({ row: rowNo, field: 'tax_bp', reason: 'tax_bp_exceeds_5000' });
        continue;
      }
    }

    if (effectiveQty === null) {
      fieldErrors.push({
        row: rowNo,
        field: documentKindCode === 9322 ? 'jmr_qty' : 'billed_qty',
        reason: 'invalid_quantity',
      });
      continue;
    }

    lineNo++;
    const computedAmountPaise =
      ratePaise !== null ? multiplyQtyRatePaise(effectiveQty, ratePaise) : sheetAmtPaise;
    let lineTaxPaise: number | null = null;
    if (computedAmountPaise !== null) {
      billedBaseBi += BigInt(computedAmountPaise);
      const taxBi = (BigInt(computedAmountPaise) * BigInt(taxBp) + 5000n) / 10000n;
      lineTaxPaise = Number(taxBi);
      billedTaxBi += taxBi;
    }

    const extraFields: ExtraFieldsMap = extractExtraFields(rawRow, header.extraCols);
    lines.push({
      line_no: lineNo,
      row_no: rowNo,
      item_code: itemCode,
      description,
      unit: unitInfo?.unit ?? (cellText(get('unit')) || 'Nos'),
      unit_code: unitInfo?.unitCode ?? null,
      billed_qty: billedQty ?? effectiveQty,
      jmr_qty: jmrQty,
      billed_rate_paise: ratePaise,
      amount_paise: computedAmountPaise,
      tax_bp: taxBp,
      tax_paise: lineTaxPaise,
      extra_fields: extraFields,
      extra_fields_json: extraFields,
    });
  }

  if (lines.length === 0 && fieldErrors.length === 0) {
    fieldErrors.push({ field: 'lines', reason: 'no_bill_lines_found' });
  }
  if (fieldErrors.length > 0) {
    return {
      status: 'validation_failed',
      message: `Final bill/JMR validation failed with ${fieldErrors.length} error(s).`,
      field_errors: fieldErrors,
    };
  }

  return {
    status: 'parsed',
    extracted: {
      schema_version: 1,
      workbook_format: wb.format,
      layout_mapped_by_ai: false,
      currency_code: 'INR',
      billed_base_paise: Number(billedBaseBi),
      billed_tax_paise: Number(billedTaxBi),
      extra_columns: header.extraColumns,
      lines,
      summary: {
        total_rows: lines.length,
        valid_rows: lines.length,
        failing_rows: 0,
        added_count: lines.length,
        changed_count: 0,
        retired_count: 0,
      },
      warnings: [],
    },
  };
}

function buildPreparedRowImages(
  items: ReadonlyArray<{ tab: string; row_no: number; embedded_image?: ExtractedRowImage }>,
): PreparedRowImage[] {
  const out: PreparedRowImage[] = [];
  for (const item of items) {
    const img = item.embedded_image;
    if (!img) continue;
    const mime: 'image/png' | 'image/jpeg' = img.extension === 'png' ? 'image/png' : 'image/jpeg';
    const rawBuf = Buffer.from(img.bytes.buffer, img.bytes.byteOffset, img.bytes.byteLength);
    const cleaned = stripImageMetadata(rawBuf, mime).bytes;
    const fileId = mintUuidV7();
    out.push({
      fileId,
      sha256: sha256Hex(cleaned),
      mime,
      sizeBytes: cleaned.length,
      originalFilename: `boq_row_${item.row_no}.${img.extension === 'png' ? 'png' : 'jpg'}`,
      bytes: cleaned,
      tab: item.tab,
      rowNo: item.row_no,
    });
  }
  return out;
}

/**
 * Pure / in-memory parse preparation step executed OUTSIDE any PostgreSQL transaction.
 * - Runs Track A deterministic parsing synchronously for <=500-row spreadsheets (9810, ai_run_id = NULL).
 * - Enforces DM-W300 cross-store BOQ refusal synchronously before committing bytes or queueing.
 * - Routes unmatched spreadsheet layouts (DM-W457 -> 9820, feature_kind_code = 9858),
 *   >500-row spreadsheets, and Track B PDF/image files into async 8710 queue (202 Accepted, zero model calls).
 */
export async function prepareParseExecution(
  bytes: Buffer | null,
  ctx: ParseExecutionContext,
): Promise<PreparedParseOutcome> {
  if (ctx.masterListNo === 6) {
    throw new AppError(
      'NOT_FOUND',
      'Screen retired under DM-W428. Tvastar never generates or numbers purchase orders.',
    );
  }

  const normalizedMime = ctx.mime.trim().toLowerCase();
  const isSpreadsheet =
    SPREADSHEET_MIMES.has(normalizedMime) && SPREADSHEET_PARSEABLE_KINDS.has(ctx.documentKindCode);

  // Track B: Unstructured PDF / image (or non-spreadsheet kind) -> always async 8710 + 8910 ai_run
  if (!isSpreadsheet) {
    const parserKindCode = resolveTrackBParserKindCode(ctx.documentKindCode);
    const aiFeatureKindCode = resolveTrackBFeatureKindCode(ctx.documentKindCode);
    return {
      kind: 'ready_to_persist',
      parserKindCode,
      statusCode: PARSED_DOCUMENT_STATUS.QUEUED,
      needsAiRun: true,
      aiFeatureKindCode,
      extractedJson: {
        schema_version: 1,
        queued_reason: 'track_b_unstructured',
        mime: normalizedMime,
        boq_stage: ctx.boqStage ?? null,
        carryover_kind: ctx.carryoverKind ?? null,
        master_list_no: ctx.masterListNo ?? null,
        extra_columns: [],
        rows: [],
      },
      errorText: null,
      forcesCommercial: ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode),
      rowImages: [],
    };
  }

  if (!bytes || bytes.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Spreadsheet bytes are required for Track A parsing.', {
      details: { field_errors: [{ field: 'file', reason: 'empty_spreadsheet' }] },
    });
  }

  let wb: LoadedWorkbook;
  try {
    wb = readWorkbook(bytes, ctx.filename);
  } catch (err) {
    throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Unable to read spreadsheet container.', {
      details: { field_errors: [{ field: 'file', reason: 'corrupt_spreadsheet' }] },
      cause: err,
    });
  }

  // DM-W300: Synchronous cross-store guard on Store BOQ (9318) runs BEFORE row-count/layout branching
  if (ctx.documentKindCode === 9318 && ctx.expectedStoreHint) {
    const crossStore = checkBoqCrossStore(wb, ctx.expectedStoreHint, ctx.otherStores);
    if (crossStore) {
      return { kind: 'cross_store_rejected', rejection: crossStore };
    }
  }

  // Large spreadsheet (>500 rows): queue asynchronously (<400ms, 202 Accepted)
  const totalNonEmptyRows = countNonEmptyWorkbookRows(wb);
  if (totalNonEmptyRows > SYNC_PARSE_ROW_THRESHOLD) {
    const headersMatch = quickCheckSpreadsheetHeadersMatch(wb, ctx.documentKindCode, ctx.masterListNo);
    if (headersMatch) {
      // Zero-AI deterministic worker pass keeps parser_kind_code = 9810, ai_run_id = NULL (10-schema.sql L734)
      return {
        kind: 'ready_to_persist',
        parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
        statusCode: PARSED_DOCUMENT_STATUS.QUEUED,
        needsAiRun: false,
        aiFeatureKindCode: null,
        extractedJson: {
          schema_version: 1,
          queued_reason: 'row_count_exceeds_sync_threshold',
          row_count: totalNonEmptyRows,
          workbook_format: wb.format,
          sheet_names: wb.sheetNames,
          boq_stage: ctx.boqStage ?? null,
          carryover_kind: ctx.carryoverKind ?? null,
          master_list_no: ctx.masterListNo ?? null,
          extra_columns: [],
          rows: [],
        },
        errorText: null,
        forcesCommercial:
          ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode) ||
          (ctx.documentKindCode === 9318 &&
            (ctx.boqStage === 'priced_ch3' || ctx.boqStage === 'fixed_packages_ch3')) ||
          (ctx.documentKindCode === 9372 && ctx.carryoverKind === 'open_pos'),
        rowImages: [],
      };
    }

    // Large workbook with unmatched headers -> queue 8910 ai_run (9820, feature_kind_code = 9858)
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.BEDROCK_HAIKU,
      statusCode: PARSED_DOCUMENT_STATUS.QUEUED,
      needsAiRun: true,
      aiFeatureKindCode: AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
      extractedJson: {
        schema_version: 1,
        queued_reason: 'layout_unmatched_large_workbook',
        row_count: totalNonEmptyRows,
        workbook_format: wb.format,
        sheet_names: wb.sheetNames,
        boq_stage: ctx.boqStage ?? null,
        carryover_kind: ctx.carryoverKind ?? null,
        master_list_no: ctx.masterListNo ?? null,
        extra_columns: [],
        rows: [],
      },
      errorText: null,
      forcesCommercial:
        ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode) ||
        (ctx.documentKindCode === 9318 &&
          (ctx.boqStage === 'priced_ch3' || ctx.boqStage === 'fixed_packages_ch3')) ||
        (ctx.documentKindCode === 9372 && ctx.carryoverKind === 'open_pos'),
      rowImages: [],
    };
  }

  // Helper to construct Haiku 9820 layout-fallback queued outcome (DM-W457, feature_kind_code = 9858)
  const queueExcelLayoutFallback = (reason: string, sheetNames: string[]): PreparedParseOutcome => ({
    kind: 'ready_to_persist',
    parserKindCode: PARSER_KIND.BEDROCK_HAIKU,
    statusCode: PARSED_DOCUMENT_STATUS.QUEUED,
    needsAiRun: true,
    aiFeatureKindCode: AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
    extractedJson: {
      schema_version: 1,
      queued_reason: 'layout_unmatched',
      fallback_reason: reason,
      workbook_format: wb.format,
      sheet_names: sheetNames,
      boq_stage: ctx.boqStage ?? null,
      carryover_kind: ctx.carryoverKind ?? null,
      master_list_no: ctx.masterListNo ?? null,
      extra_columns: [],
      rows: [],
    },
    errorText: null,
    forcesCommercial:
      ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode) ||
      (ctx.documentKindCode === 9318 &&
        (ctx.boqStage === 'priced_ch3' || ctx.boqStage === 'fixed_packages_ch3')) ||
      (ctx.documentKindCode === 9372 && ctx.carryoverKind === 'open_pos'),
    rowImages: [],
  });

  // Helper to construct Track A 9810 validation-failed 8740 outcome (ai_run_id = NULL)
  const failedDeterministic = (
    message: string,
    fieldErrors: Array<{ field: string; reason: string; row?: number }>,
  ): PreparedParseOutcome => ({
    kind: 'ready_to_persist',
    parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
    statusCode: PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
    needsAiRun: false,
    aiFeatureKindCode: null,
    extractedJson: {
      schema_version: 1,
      workbook_format: wb.format,
      layout_mapped_by_ai: false,
      field_errors: fieldErrors,
      extra_columns: [],
      rows: [],
      summary: {
        total_rows: 0,
        valid_rows: 0,
        failing_rows: fieldErrors.length,
        added_count: 0,
        changed_count: 0,
        retired_count: 0,
      },
    },
    errorText: message,
    forcesCommercial: ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode),
    rowImages: [],
  });

  // --- Synchronous Track A deterministic parsing (<=500 rows) ---

  // 1. Store BOQ (9318)
  if (ctx.documentKindCode === 9318) {
    const boqRes = await parseBoqWorkbookWithImages(bytes, {
      filename: ctx.filename,
      documentKindCode: 9318,
      expectedStoreHint: ctx.expectedStoreHint,
      otherStores: ctx.otherStores,
      storeCarpetAreaSqft: ctx.storeCarpetAreaSqft,
      knownItemCodes: ctx.knownItemCodes,
      expectUnpriced: ctx.boqStage === 'unpriced_ch2',
    });

    if (boqRes.status === 'rejected') {
      return { kind: 'cross_store_rejected', rejection: boqRes };
    }
    if (boqRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(boqRes.reason, boqRes.sheetNames);
    }

    // §4.3: Refuse priced cells inside Ch 2 unpriced BOQ uploaded by a non-commercial caller
    if (ctx.boqStage === 'unpriced_ch2' && boqRes.is_priced && !ctx.callerCommercialAllowed) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Priced rate or amount cells are not allowed in an unpriced Ch 2 BOQ.',
        {
          details: {
            field_errors: [{ field: 'file', reason: 'priced_cells_not_allowed_in_unpriced_boq' }],
          },
        },
      );
    }

    const rowImages = buildPreparedRowImages(boqRes.items);
    const imgLookup = new Map<string, UuidV7>();
    for (const img of rowImages) {
      imgLookup.set(`${img.tab}|${img.rowNo}`, img.fileId);
    }

    const serializedItems = boqRes.items.map((item, idx) => {
      const { embedded_image: _ignored, ...rest } = item;
      const imageFileId = imgLookup.get(`${item.tab}|${item.row_no}`) ?? null;
      return {
        ...rest,
        line_no: idx + 1,
        image_file_id: imageFileId,
        extra_fields: item.extra_fields_json,
      };
    });

    const forcesCommercial =
      boqRes.is_priced ||
      ctx.boqStage === 'priced_ch3' ||
      ctx.boqStage === 'fixed_packages_ch3';

    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        workbook_format: boqRes.workbook_format,
        layout_mapped_by_ai: false,
        boq_stage: ctx.boqStage ?? (forcesCommercial ? 'priced_ch3' : 'unpriced_ch2'),
        is_priced: boqRes.is_priced,
        currency_code: boqRes.currency_code,
        location_header: boqRes.location_header,
        carpet_area_sqft: boqRes.carpet_area_sqft,
        started_from_sqft: boqRes.started_from_sqft,
        extra_columns: boqRes.extra_columns,
        new_item_codes: boqRes.newItemCodes,
        summary: boqRes.summary,
        outside_boq_packages: boqRes.outside_boq_packages,
        items: serializedItems,
        warnings: boqRes.warnings,
      },
      errorText: null,
      forcesCommercial,
      rowImages,
    };
  }

  // 2. Template BOQ (9312) — supports flat List 13 table or multi-tab BOQ workbook
  if (ctx.documentKindCode === 9312) {
    const mlRes = parseMasterListWorkbook(13, bytes, {
      filename: ctx.filename,
      knownItemCodes: ctx.knownItemCodes,
    });
    if (mlRes.status === 'parsed') {
      const rows = 'rows' in mlRes ? mlRes.rows : [];
      const newItemCodes = 'newItemCodes' in mlRes ? (mlRes.newItemCodes ?? []) : [];
      return {
        kind: 'ready_to_persist',
        parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
        statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
        needsAiRun: false,
        aiFeatureKindCode: null,
        extractedJson: {
          schema_version: 1,
          master_list_no: 13,
          workbook_format: mlRes.workbook_format,
          layout_mapped_by_ai: false,
          extra_columns: mlRes.extra_columns,
          new_item_codes: newItemCodes,
          rows,
          summary: {
            total_rows: rows.length,
            valid_rows: rows.length,
            failing_rows: 0,
            added_count: rows.length,
            changed_count: 0,
            retired_count: 0,
            new_item_code_count: newItemCodes.length,
          },
        },
        errorText: null,
        forcesCommercial: false,
        rowImages: [],
      };
    }
    if (mlRes.status === 'validation_failed') {
      return failedDeterministic(mlRes.message, mlRes.field_errors);
    }
    if (mlRes.status === 'rejected') {
      if (mlRes.errorCode === 'RETIRED_CODE') {
        throw new AppError('RETIRED_CODE', mlRes.message);
      }
      throw new AppError('NOT_FOUND', mlRes.message);
    }

    // Fallback to multi-tab BOQ workbook format for 9312 before Haiku layout fallback
    const boqRes = await parseBoqWorkbookWithImages(bytes, {
      filename: ctx.filename,
      documentKindCode: 9312,
      knownItemCodes: ctx.knownItemCodes,
    });
    if (boqRes.status === 'parsed') {
      const rowImages = buildPreparedRowImages(boqRes.items);
      const imgLookup = new Map<string, UuidV7>();
      for (const img of rowImages) {
        imgLookup.set(`${img.tab}|${img.rowNo}`, img.fileId);
      }
      const items = boqRes.items.map((item, idx) => {
        const { embedded_image: _ignored, ...rest } = item;
        return {
          ...rest,
          line_no: idx + 1,
          image_file_id: imgLookup.get(`${item.tab}|${item.row_no}`) ?? null,
          extra_fields: item.extra_fields_json,
        };
      });
      return {
        kind: 'ready_to_persist',
        parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
        statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
        needsAiRun: false,
        aiFeatureKindCode: null,
        extractedJson: {
          schema_version: 1,
          master_list_no: 13,
          workbook_format: boqRes.workbook_format,
          layout_mapped_by_ai: false,
          started_from_sqft: boqRes.started_from_sqft,
          extra_columns: boqRes.extra_columns,
          new_item_codes: boqRes.newItemCodes,
          items,
          warnings: boqRes.warnings,
        },
        errorText: null,
        forcesCommercial: false,
        rowImages,
      };
    }
    if (boqRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(boqRes.reason, boqRes.sheetNames);
    }
    return queueExcelLayoutFallback(mlRes.reason, mlRes.sheetNames);
  }

  // 3. Vendor/City Rate Card (9311)
  if (ctx.documentKindCode === 9311) {
    const rcRes = parseRateCardWorkbook(bytes, {
      filename: ctx.filename,
      knownItemCodes: ctx.knownItemCodes,
      defaultVendorName: ctx.defaultVendorName,
      defaultCityCode: ctx.defaultCityCode,
      defaultStartDate: ctx.defaultStartDate,
    });
    if (rcRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(rcRes.reason, rcRes.sheetNames);
    }
    if (rcRes.status === 'rejected') {
      throw new AppError('RETIRED_CODE', rcRes.message);
    }
    if (rcRes.status === 'validation_failed') {
      return failedDeterministic(rcRes.message, rcRes.field_errors);
    }
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        master_list_no: 12,
        workbook_format: rcRes.workbook_format,
        layout_mapped_by_ai: false,
        currency_code: 'INR',
        extra_columns: rcRes.extra_columns,
        new_item_codes: rcRes.newItemCodes,
        rows: rcRes.rows.map((r) => ({ ...r, extra_fields: r.extra_fields_json })),
        summary: {
          total_rows: rcRes.rows.length,
          valid_rows: rcRes.rows.length,
          failing_rows: 0,
          added_count: rcRes.rows.length,
          changed_count: 0,
          retired_count: 0,
          new_item_code_count: rcRes.newItemCodes.length,
        },
      },
      errorText: null,
      forcesCommercial: true,
      rowImages: [],
    };
  }

  // 4. Uploaded external PO Excel (9319)
  if (ctx.documentKindCode === 9319) {
    const poRes = parseUploadedPoWorkbook(bytes, {
      filename: ctx.filename,
      boqLines: ctx.boqLines,
    });
    if (poRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(poRes.reason, poRes.sheetNames);
    }
    if (poRes.status === 'rejected') {
      throw new AppError('RETIRED_CODE', poRes.message);
    }
    if (poRes.status === 'validation_failed') {
      return failedDeterministic(poRes.message, poRes.field_errors);
    }
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        workbook_format: poRes.workbook_format,
        layout_mapped_by_ai: false,
        po_number: poRes.po_number,
        issued_date: poRes.issued_date,
        expected_delivery_date: poRes.expected_delivery_date,
        vendor_name: poRes.vendor_name,
        po_type_code: poRes.po_type_code,
        retention_bps: poRes.retention_bps,
        retention_months: poRes.retention_months,
        base_amount_paise: poRes.base_amount_paise,
        tax_paise: poRes.tax_paise,
        gross_total_paise: poRes.gross_total_paise,
        currency_code: poRes.currency_code,
        extra_columns: poRes.extra_columns,
        lines: poRes.lines.map((l) => ({ ...l, extra_fields: l.extra_fields_json })),
        warnings: poRes.warnings,
      },
      errorText: null,
      forcesCommercial: true,
      rowImages: [],
    };
  }

  // 5. Schedule Template (9314)
  if (ctx.documentKindCode === 9314) {
    const schedRes = parseScheduleWorkbook(bytes, {
      filename: ctx.filename,
      isOccStore: ctx.isOccStore,
      projectTypeCode: ctx.projectTypeCode,
      maxDurationDays: ctx.maxDurationDays,
      qualityStageDays: ctx.qualityStageDays,
    });
    if (schedRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(schedRes.reason, schedRes.sheetNames);
    }
    if (schedRes.status === 'validation_failed') {
      return failedDeterministic(schedRes.message, schedRes.field_errors);
    }
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        master_list_no: 16,
        workbook_format: schedRes.workbook_format,
        layout_mapped_by_ai: false,
        is_occ_store: schedRes.is_occ_store,
        project_type_code: schedRes.project_type_code,
        max_duration_days: schedRes.max_duration_days,
        observed_max_end_day: schedRes.observed_max_end_day,
        quality_stage_days: schedRes.quality_stage_days,
        extra_columns: schedRes.extra_columns,
        items: schedRes.items.map((it) => ({ ...it, extra_fields: it.extra_fields_json })),
      },
      errorText: null,
      forcesCommercial: false,
      rowImages: [],
    };
  }

  // 6. People Roster Excel (9378, DM-W459, DM-W460)
  if (ctx.documentKindCode === 9378) {
    const peopleRes = parsePeopleRosterWorkbook(bytes, {
      filename: ctx.filename,
      activeRoles: ctx.activeRoles,
    });
    if (peopleRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(peopleRes.reason, peopleRes.sheetNames);
    }
    if (peopleRes.status === 'validation_failed') {
      return failedDeterministic(peopleRes.message, peopleRes.field_errors);
    }
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        workbook_format: peopleRes.workbook_format,
        layout_mapped_by_ai: false,
        extra_columns: peopleRes.extra_columns,
        rows: peopleRes.rows.map((r) => ({ ...r, extra_fields: r.extra_fields_json })),
        summary: {
          total_rows: peopleRes.rows.length,
          valid_rows: peopleRes.rows.length,
          failing_rows: 0,
          added_count: peopleRes.rows.length,
          changed_count: 0,
          retired_count: 0,
        },
      },
      errorText: null,
      forcesCommercial: false,
      rowImages: [],
    };
  }

  // 7. Geography Hierarchy Excel (9379, DM-W460)
  if (ctx.documentKindCode === 9379) {
    const geoRes = parseGeographyWorkbook(bytes, {
      filename: ctx.filename,
      knownZoneCodes: ctx.knownZoneCodes,
      knownCityCodes: ctx.knownCityCodes,
    });
    if (geoRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(geoRes.reason, geoRes.sheetNames);
    }
    if (geoRes.status === 'validation_failed') {
      return failedDeterministic(geoRes.message, geoRes.field_errors);
    }
    const totalRows =
      geoRes.zones.length + geoRes.cities.length + geoRes.clusters.length + geoRes.stores.length;
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        workbook_format: geoRes.workbook_format,
        layout_mapped_by_ai: false,
        extra_columns: geoRes.extra_columns,
        zones: geoRes.zones.map((z) => ({ ...z, extra_fields: z.extra_fields_json })),
        cities: geoRes.cities.map((c) => ({ ...c, extra_fields: c.extra_fields_json })),
        clusters: geoRes.clusters.map((cl) => ({ ...cl, extra_fields: cl.extra_fields_json })),
        stores: geoRes.stores.map((st) => ({ ...st, extra_fields: st.extra_fields_json })),
        summary: {
          total_rows: totalRows,
          valid_rows: totalRows,
          failing_rows: 0,
          added_count: totalRows,
          changed_count: 0,
          retired_count: 0,
        },
      },
      errorText: null,
      forcesCommercial: false,
      rowImages: [],
    };
  }

  // 8. Final Bill (9321) or Signed JMR (9322) Excel/CSV
  if (ctx.documentKindCode === 9321 || ctx.documentKindCode === 9322) {
    const billRes = parseFinalBillOrJmrSpreadsheet(wb, ctx.documentKindCode);
    if (billRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(billRes.reason, wb.sheetNames);
    }
    if (billRes.status === 'validation_failed') {
      return failedDeterministic(billRes.message, billRes.field_errors);
    }
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: billRes.extracted,
      errorText: null,
      forcesCommercial: true,
      rowImages: [],
    };
  }

  // 9. Master list workbooks (9313 -> List 15, 9315 -> List 56, 9316 / 9342 / 9372 / 9375 via masterListNo)
  const resolvedListNo =
    ctx.masterListNo ??
    (ctx.documentKindCode === 9313
      ? 15
      : ctx.documentKindCode === 9315
        ? 56
        : undefined);

  if (resolvedListNo !== undefined) {
    const mlRes = parseMasterListWorkbook(resolvedListNo, bytes, {
      filename: ctx.filename,
      knownItemCodes: ctx.knownItemCodes,
      knownCityCodes: ctx.knownCityCodes,
    });
    if (mlRes.status === 'needs_ai_layout_fallback') {
      return queueExcelLayoutFallback(mlRes.reason, mlRes.sheetNames);
    }
    if (mlRes.status === 'rejected') {
      if (mlRes.errorCode === 'RETIRED_CODE') {
        throw new AppError('RETIRED_CODE', mlRes.message);
      }
      throw new AppError('NOT_FOUND', mlRes.message);
    }
    if (mlRes.status === 'validation_failed') {
      return failedDeterministic(mlRes.message, mlRes.field_errors);
    }
    const rows = 'rows' in mlRes ? mlRes.rows : 'items' in mlRes ? mlRes.items : [];
    const newItemCodes = 'newItemCodes' in mlRes ? mlRes.newItemCodes : undefined;
    return {
      kind: 'ready_to_persist',
      parserKindCode: PARSER_KIND.DETERMINISTIC_EXCEL,
      statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      needsAiRun: false,
      aiFeatureKindCode: null,
      extractedJson: {
        schema_version: 1,
        master_list_no: resolvedListNo,
        workbook_format: mlRes.workbook_format,
        layout_mapped_by_ai: false,
        extra_columns: mlRes.extra_columns,
        ...(newItemCodes ? { new_item_codes: newItemCodes } : {}),
        rows,
        ...('document_rows' in mlRes && mlRes.document_rows
          ? { document_rows: mlRes.document_rows }
          : {}),
        ...('format_metadata' in mlRes && mlRes.format_metadata
          ? { format_metadata: mlRes.format_metadata }
          : {}),
        summary: {
          total_rows: rows.length,
          valid_rows: rows.length,
          failing_rows: 0,
          added_count: rows.length,
          changed_count: 0,
          retired_count: 0,
        },
      },
      errorText: null,
      forcesCommercial:
        ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(ctx.documentKindCode) ||
        (ctx.documentKindCode === 9372 && ctx.carryoverKind === 'open_pos'),
      rowImages: [],
    };
  }

  // Unmatched/unspecified master-list spreadsheet kind -> queue Haiku 9820 layout fallback (9858)
  return queueExcelLayoutFallback(
    `Spreadsheet for document_kind_code ${ctx.documentKindCode} did not match a fixed deterministic list template.`,
    wb.sheetNames,
  );
}

/** Promote extracted .xlsx row images to committed object store OUTSIDE any DB transaction. */
export async function promotePreparedRowImages(
  objectStore: ObjectStore,
  rowImages: readonly PreparedRowImage[],
): Promise<void> {
  for (const img of rowImages) {
    const existing = await objectStore.headCommitted(img.sha256);
    if (existing && existing.sizeBytes === img.sizeBytes) {
      continue;
    }
    await objectStore.putCommittedBuffer(img.sha256, img.bytes);
  }
}

export interface PersistPreparedParseInput {
  readonly prepared: Extract<PreparedParseOutcome, { kind: 'ready_to_persist' }>;
  readonly fileId: UuidV7;
  readonly storeId: BigIntId | null;
  readonly cityId: BigIntId | null;
  readonly documentKindCode: CodeInt;
  readonly isCommercial: boolean;
  readonly vendorCompanyId: BigIntId | null;
  readonly actorUserId: BigIntId;
  readonly bedrockHaikuProfileArn?: string;
  readonly bedrockSonnetProfileArn?: string;
}

/**
 * Inserts extracted row-image file_blobs (9373), queued 8910 ai_run (iff parser_kind_code IN 9820/9830),
 * and parsed_document row inside the caller's PostgreSQL RLS transaction.
 * Enforces every 10-schema.sql CHECK constraint:
 * - parser_kind_code = 9810 => ai_run_id IS NULL
 * - parser_kind_code IN (9820, 9830) => ai_run_id IS NOT NULL (pointing to newly inserted 8910 ai_run)
 * - status_code = 8910 => error_text IS NULL
 */
export async function persistPreparedParse(
  tx: Queryable,
  input: PersistPreparedParseInput,
): Promise<PersistedParsedDocument> {
  const { prepared } = input;

  // 1. Insert extracted BOQ row-image file_blob rows (artifact_kind_code = 9373, non-commercial)
  for (const img of prepared.rowImages) {
    await tx.query(
      `INSERT INTO tvastar.file_blob (
         id, sha256, mime, size_bytes, original_filename,
         artifact_kind_code, capture_source_code,
         store_id, is_commercial, uploaded_by, received_at
       )
       VALUES (
         $1::uuid, $2::text, $3::text, $4::bigint, $5::text,
         9373::smallint, $6::smallint,
         $7::bigint, false, $8::bigint, now()
       )
       ON CONFLICT (id) DO NOTHING`,
      [
        img.fileId,
        img.sha256,
        img.mime,
        img.sizeBytes,
        img.originalFilename,
        CAPTURE_SOURCE.UPLOADED_FILE,
        input.storeId,
        input.actorUserId,
      ],
    );
  }

  // 2. Insert queued append-only ai_run (8910) iff parser_kind_code IN (9820, 9830)
  let aiRunId: BigIntId | null = null;
  if (
    prepared.parserKindCode === PARSER_KIND.BEDROCK_HAIKU ||
    prepared.parserKindCode === PARSER_KIND.BEDROCK_SONNET
  ) {
    const featureKindCode =
      prepared.aiFeatureKindCode ?? resolveTrackBFeatureKindCode(input.documentKindCode);
    const profileArn =
      prepared.parserKindCode === PARSER_KIND.BEDROCK_SONNET
        ? (input.bedrockSonnetProfileArn ??
            process.env.BEDROCK_SONNET_PROFILE_ARN ??
            DEFAULT_SONNET_PROFILE_ARN)
        : (input.bedrockHaikuProfileArn ??
            process.env.BEDROCK_HAIKU_PROFILE_ARN ??
            DEFAULT_HAIKU_PROFILE_ARN);

    const aiRes = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.ai_run (
         store_id,
         feature_kind_code,
         bedrock_profile_arn,
         prompt_version,
         status_code,
         compared_against_json,
         raw_response_json,
         error_text,
         created_by,
         started_at
       )
       VALUES (
         $1::bigint,
         $2::smallint,
         $3::text,
         $4::text,
         $5::smallint,
         $6::jsonb,
         '{}'::jsonb,
         NULL,
         $7::bigint,
         now()
       )
       RETURNING id::text AS id`,
      [
        input.storeId,
        featureKindCode,
        profileArn,
        DEFAULT_PROMPT_VERSION,
        AI_RUN_STATUS.RUNNING,
        JSON.stringify({ file_id: input.fileId, document_kind_code: input.documentKindCode }),
        input.actorUserId,
      ],
    );
    aiRunId = aiRes.rows[0]?.id ?? null;
    if (!aiRunId) {
      throw new AppError('INTERNAL_ERROR', 'Failed to allocate queued AI run record.');
    }
  }

  // Defensive invariant check matching 10-schema.sql L734-L735 before SQL INSERT
  if (prepared.parserKindCode === PARSER_KIND.DETERMINISTIC_EXCEL && aiRunId !== null) {
    throw new AppError('INTERNAL_ERROR', 'Deterministic parser 9810 cannot carry an ai_run_id.');
  }
  if (prepared.parserKindCode !== PARSER_KIND.DETERMINISTIC_EXCEL && aiRunId === null) {
    throw new AppError('INTERNAL_ERROR', 'AI parser 9820/9830 requires a queued ai_run_id.');
  }

  // 3. Insert parsed_document row
  const insertRes = await tx.query<{
    id: string;
    store_id: string | null;
    city_id: string | null;
    file_id: string;
    document_kind_code: number;
    is_commercial: boolean;
    vendor_company_id: string | null;
    parser_kind_code: number;
    ai_run_id: string | null;
    status_code: number;
    extracted_json: Record<string, unknown>;
    error_text: string | null;
    confirmed_by: string | null;
    confirmed_at: Date | string | null;
    version: number;
    created_at: Date | string;
  }>(
    `INSERT INTO tvastar.parsed_document (
       store_id,
       city_id,
       file_id,
       document_kind_code,
       is_commercial,
       vendor_company_id,
       parser_kind_code,
       ai_run_id,
       status_code,
       extracted_json,
       error_text
     )
     VALUES (
       $1::bigint,
       $2::bigint,
       $3::uuid,
       $4::smallint,
       $5::boolean,
       $6::bigint,
       $7::smallint,
       $8::bigint,
       $9::smallint,
       $10::jsonb,
       $11::text
     )
     RETURNING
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
       confirmed_by::text AS confirmed_by,
       confirmed_at,
       version,
       created_at`,
    [
      input.storeId,
      input.cityId,
      input.fileId,
      input.documentKindCode,
      input.isCommercial,
      input.vendorCompanyId,
      prepared.parserKindCode,
      aiRunId,
      prepared.statusCode,
      JSON.stringify(prepared.extractedJson),
      prepared.errorText,
    ],
  );

  const row = insertRes.rows[0];
  if (!row) {
    throw new AppError('INTERNAL_ERROR', 'Failed to persist parsed_document record.');
  }

  const aliasRes = await tx.query<{ code: number; alias: string }>(
    `SELECT code, alias
     FROM tvastar.state_codes
     WHERE code = ANY($1::smallint[])`,
    [[row.document_kind_code, row.parser_kind_code, row.status_code]],
  );
  const aliasMap = new Map<number, string>();
  for (const a of aliasRes.rows) {
    aliasMap.set(Number(a.code), a.alias);
  }

  const toUtc = (v: Date | string | null): string | null =>
    v === null ? null : v instanceof Date ? v.toISOString() : new Date(v).toISOString();

  return {
    id: row.id,
    store_id: row.store_id,
    city_id: row.city_id,
    file_id: row.file_id,
    document_kind_code: Number(row.document_kind_code),
    document_kind_alias: aliasMap.get(Number(row.document_kind_code)) ?? String(row.document_kind_code),
    is_commercial: Boolean(row.is_commercial),
    vendor_company_id: row.vendor_company_id,
    parser_kind_code: Number(row.parser_kind_code) as 9810 | 9820 | 9830,
    parser_kind_alias: aliasMap.get(Number(row.parser_kind_code)) ?? String(row.parser_kind_code),
    ai_run_id: row.ai_run_id,
    status_code: Number(row.status_code) as 8710 | 8720 | 8730 | 8740,
    status_alias: aliasMap.get(Number(row.status_code)) ?? String(row.status_code),
    extracted_json: row.extracted_json ?? {},
    error_text: row.error_text,
    confirmed_by: row.confirmed_by,
    confirmed_at_utc: toUtc(row.confirmed_at),
    version: Number(row.version),
    created_at_utc: toUtc(row.created_at) ?? new Date().toISOString(),
  };
}
