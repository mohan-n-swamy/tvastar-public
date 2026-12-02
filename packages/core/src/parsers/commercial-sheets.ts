// packages/core/src/parsers/commercial-sheets.ts
// Deterministic-first parsers for:
// 1. Vendor/City Rate Card Excel/CSV (s_ml_12, 9311, DM-W273, DM-W274, DM-W335, DM-W457, DM-W458)
// 2. Item-wise Uploaded PO Excel/CSV (3.6, 9319, DM-W428, DM-W430, DM-W457, DM-W458) + computeBoqPoCoverage
// 3. 39-activity Schedule Excel/CSV (s_ml_16 / 4.A, 9314, DM-W446, DM-W447, DM-W457, DM-W458)
// Zero node:fs, database, or HTTP framework imports (A1).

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
  parseTaxBp,
  PARSER_KIND_DETERMINISTIC,
  readWorkbook,
  RETIRED_DESIGN_PO_TYPE_CODE,
  type AiLayoutFallbackResult,
  type BinaryInput,
  type ExtraFieldsMap,
  type ParseFieldError,
  type UnitCode,
  type WorkbookFormat,
} from './workbook.js';

// --- Shared PO Type & Role Label Helpers (Data Parsing Only; Not Authorization Maps) ----------

const PO_TYPE_ALIASES: Readonly<Record<string, number>> = {
  civil: 9101,
  civilandinteriors: 9101,
  civilinteriors: 9101,
  gc: 9101,
  generalcontractor: 9101,
  cctv: 9102,
  hvac: 9103,
  ac: 9103,
  airconditioning: 9103,
  signage: 9104,
  signageandvm: 9104,
  signageandvisualmerchandising: 9104,
  vm: 9104,
  stationery: 9105,
  waterdispenser: 9106,
  ro: 9106,
  ups: 9107,
  upsandbattery: 9107,
  bloodmixer: 9108,
  clinicalchemicals: 9109,
  chemicals: 9109,
  itassets: 9110,
  it: 9110,
  ithardware: 9110,
  upkeep: 9111,
  maintenance: 9111,
  design: 9112,
  designpo: 9112,
  osne: 9113,
  operatingsuppliesandequipment: 9113,
};

export function resolvePoTypeCode(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return raw >= 9101 && raw <= 9149 ? raw : null;
  }
  const text = cellText(raw);
  if (!text) return null;
  if (/^91(?:0[1-9]|[1-4][0-9])$/.test(text)) {
    return Number(text);
  }
  const key = normalizeHeaderKey(text);
  return PO_TYPE_ALIASES[key] ?? null;
}

const SCHEDULE_ROLE_ALIASES: Readonly<Record<string, number>> = {
  hunting: 9001,
  huntingteam: 9001,
  pm: 9002,
  projectmanager: 9002,
  projectmanagerpm: 9002,
  projhead: 9003,
  projecthead: 9003,
  cityhead: 9004,
  retailhead: 9005,
  retailcoord: 9006,
  retailcoordinator: 9006,
  retailrep: 9007,
  retailrepresentative: 9007,
  procurement: 9008,
  procurementteam: 9008,
  prochead: 9009,
  procurementhead: 9009,
  finance: 9010,
  compliance: 9011,
  compliancemanager: 9011,
  cityfm: 9012,
  adminrep: 9012,
  centralfm: 9013,
  storemgr: 9014,
  storemanager: 9014,
  cfo: 9015,
  cpo: 9016,
  vpprojects: 9016,
  vpofprojects: 9016,
  ceo: 9017,
  agency: 9018,
  designagency: 9018,
  vendor: 9019,
  buildvendor: 9019,
  buildvendors: 9019,
  contractor: 9019,
  gc: 9019,
  tooladmin: 9020,
  vendorsite: 9021,
  vendorsitesupervisor: 9021,
  sitesupervisor: 9021,
  vpretail: 9024,
  vpofretail: 9024,
  openingteam: 9025,
};

export function resolveRoleLabelCode(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return raw >= 9001 && raw <= 9099 ? raw : null;
  }
  const text = cellText(raw);
  if (!text) return null;
  if (/^90(?:0[1-9]|[1-9][0-9])$/.test(text)) return Number(text);
  const key = normalizeHeaderKey(text);
  return SCHEDULE_ROLE_ALIASES[key] ?? null;
}

// ==============================================================================================
// 1. Vendor/City Rate Card Excel/CSV (s_ml_12, 9311)
// ==============================================================================================

export interface ParseRateCardOptions {
  filename?: string;
  defaultVendorName?: string;
  defaultCityCode?: string;
  defaultStartDate?: string;
  /** Known active item_catalogue item_codes (lowercased/trimmed) for DM-W457 preview flagging. */
  knownItemCodes?: ReadonlySet<string>;
  /** Optional map of uppercased city_code -> Set of active vendor po_type_codes (DM-W274). */
  vendorCityScopes?: ReadonlyMap<string, ReadonlySet<number>>;
  /** Optional prior rates keyed by `${cityCode.toUpperCase()}|${itemCode.toLowerCase()}` (H7). */
  priorRatesPaise?: ReadonlyMap<string, number>;
}

export interface ParsedRateCardRow {
  row_no: number;
  vendor_name: string;
  city_code: string;
  item_code: string;
  default_po_type_code: number | null;
  specification: string;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode;
  rate_paise: number;
  tax_bp: number;
  currency_code: 'INR';
  start_date: string;
  end_date: string | null;
  is_new_item_code: boolean;
  prior_rate_paise: number | null;
  extra_fields_json: ExtraFieldsMap;
}

export interface RateCardParsedResult {
  status: 'parsed';
  parserKindCode: 9810;
  documentKindCode: 9311;
  workbook_format: WorkbookFormat;
  rows: ParsedRateCardRow[];
  extra_columns: string[];
  newItemCodes: string[];
}

export interface ValidationFailedResult {
  status: 'validation_failed';
  httpStatus: 422;
  errorCode: 'VALIDATION_FAILED' | 'RETIRED_CODE';
  field_errors: ParseFieldError[];
  message: string;
}

export interface RetiredCodeRejection {
  status: 'rejected';
  httpStatus: 422;
  errorCode: 'RETIRED_CODE';
  code: 9112;
  row?: number;
  message: string;
}

export type ParseRateCardOutput =
  | RateCardParsedResult
  | ValidationFailedResult
  | RetiredCodeRejection
  | AiLayoutFallbackResult;

const RATE_CARD_ALIASES = {
  vendor_name: ['vendor', 'vendor name', 'vendor company', 'supplier', 'company', 'vendor_name'],
  city_code: ['city', 'city code', 'city_code', 'location'],
  item_code: ['item code', 'item_code', 'code', 'boq code', 'sku'],
  trade: ['trade', 'po type', 'po_type', 'po type code', 'default_po_type_code', 'category'],
  specification: ['specification', 'spec', 'description', 'item description', 'title', 'item name'],
  unit: ['unit', 'uom', 'units'],
  rate: ['rate', 'rate without gst', 'rate (without gst)', 'unit rate', 'base rate', 'rate inr', 'price', 'rate_without_gst'],
  tax_bp: ['gst', 'gst %', 'tax', 'tax %', 'tax_bp', 'gst rate', 'tax rate', 'gst_bp'],
  start_date: ['start date', 'start_date', 'effective from', 'effective_from', 'valid from', 'from date'],
  end_date: ['end date', 'end_date', 'effective to', 'effective_to', 'valid to', 'valid till', 'to date', 'expiry date'],
} as const;

export function parseRateCardWorkbook(
  input: BinaryInput,
  options?: ParseRateCardOptions,
): ParseRateCardOutput {
  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) {
    return buildAiLayoutFallback(wb, 'Rate card workbook has no non-empty worksheets.');
  }

  const header = matchHeaderRow(sheet.rows, RATE_CARD_ALIASES, ['item_code', 'unit', 'rate']);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'Rate card headers did not match required aliases (item_code, unit, rate).',
      sheet,
    );
  }

  const knownNormalized = options?.knownItemCodes
    ? new Set(Array.from(options.knownItemCodes, (c) => normalizeItemCodeKey(c)))
    : null;

  const rows: ParsedRateCardRow[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const newItemCodes: string[] = [];
  const seenNewCodes = new Set<string>();
  const seenKeys = new Set<string>();

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;

    const getCell = (k: keyof typeof RATE_CARD_ALIASES): unknown => {
      const idx = header.colMap[k];
      return idx !== undefined ? rawRow[idx] : undefined;
    };

    const vendorName = cellText(getCell('vendor_name')) || options?.defaultVendorName?.trim() || '';
    const cityCode = (cellText(getCell('city_code')) || options?.defaultCityCode?.trim() || '').toUpperCase();
    const itemCode = cellText(getCell('item_code'));
    const rawTrade = getCell('trade');
    const specification = cellText(getCell('specification'));
    const rawUnit = getCell('unit');
    const rawRate = getCell('rate');
    const rawTax = getCell('tax_bp');
    const rawStartDate = getCell('start_date');
    const rawEndDate = getCell('end_date');

    if (!vendorName) fieldErrors.push({ row: rowNo, field: 'vendor_name', reason: 'blank_required_cell' });
    if (!cityCode) fieldErrors.push({ row: rowNo, field: 'city_code', reason: 'blank_required_cell' });
    if (!itemCode) fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'blank_required_cell' });

    let poTypeCode: number | null = null;
    if (cellText(rawTrade).length > 0) {
      poTypeCode = resolvePoTypeCode(rawTrade);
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
      if (poTypeCode === null) {
        fieldErrors.push({ row: rowNo, field: 'default_po_type_code', reason: 'invalid_po_type' });
      }
    }

    const unitInfo = normalizeUnit(rawUnit);
    if (!unitInfo) {
      fieldErrors.push({
        row: rowNo,
        field: 'unit',
        reason: cellText(rawUnit).length === 0 ? 'blank_required_cell' : 'invalid_unit',
      });
    }

    const ratePaise = parseMoneyToPaise(rawRate);
    if (ratePaise === null || ratePaise <= 0) {
      fieldErrors.push({
        row: rowNo,
        field: 'rate_paise',
        reason: cellText(rawRate).length === 0 ? 'blank_required_cell' : 'invalid_rate_paise',
      });
    }

    const taxBp = parseTaxBp(rawTax);
    if (taxBp === null || taxBp < 0 || taxBp > 2800) {
      fieldErrors.push({
        row: rowNo,
        field: 'tax_bp',
        reason: cellText(rawTax).length === 0 ? 'blank_required_cell' : 'invalid_tax_bp',
      });
    }

    const startDate =
      parseIsoDateCell(rawStartDate) ??
      (options?.defaultStartDate ? parseIsoDateCell(options.defaultStartDate) : null);
    if (!startDate) {
      fieldErrors.push({
        row: rowNo,
        field: 'start_date',
        reason: cellText(rawStartDate).length === 0 ? 'blank_required_cell' : 'invalid_date',
      });
    }

    // end_date is THE ONLY OPTIONAL FIELD (DM-W335, DM-W407)
    let endDate: string | null = null;
    if (cellText(rawEndDate).length > 0) {
      endDate = parseIsoDateCell(rawEndDate);
      if (!endDate) {
        fieldErrors.push({ row: rowNo, field: 'end_date', reason: 'invalid_date' });
      } else if (startDate && endDate < startDate) {
        fieldErrors.push({ row: rowNo, field: 'end_date', reason: 'end_date_before_start_date' });
      }
    }

    const normItem = normalizeItemCodeKey(itemCode);
    const isNewItem = Boolean(knownNormalized && normItem.length > 0 && !knownNormalized.has(normItem));
    if (isNewItem && specification.length < 3) {
      fieldErrors.push({
        row: rowNo,
        field: 'specification',
        reason: 'new_item_requires_specification',
      });
    }

    if (poTypeCode !== null && cityCode && options?.vendorCityScopes) {
      const allowedForCity = options.vendorCityScopes.get(cityCode);
      if (allowedForCity && !allowedForCity.has(poTypeCode)) {
        fieldErrors.push({
          row: rowNo,
          field: 'default_po_type_code',
          reason: `trade_not_in_vendor_scope_for_${cityCode}`,
        });
      }
    }

    if (cityCode && normItem) {
      const dedupeKey = `${vendorName.toLowerCase()}|${cityCode}|${normItem}`;
      if (seenKeys.has(dedupeKey)) {
        fieldErrors.push({ row: rowNo, field: 'item_code', reason: 'duplicate_vendor_city_item_code' });
      }
      seenKeys.add(dedupeKey);
    }

    if (isNewItem && normItem && !seenNewCodes.has(normItem)) {
      seenNewCodes.add(normItem);
      newItemCodes.push(itemCode);
    }

    if (unitInfo && ratePaise !== null && ratePaise > 0 && taxBp !== null && startDate) {
      const priorKey = `${cityCode}|${normItem}`;
      const priorRate = options?.priorRatesPaise?.get(priorKey) ?? null;
      rows.push({
        row_no: rowNo,
        vendor_name: vendorName,
        city_code: cityCode,
        item_code: itemCode,
        default_po_type_code: poTypeCode,
        specification,
        unit: unitInfo.unit,
        schema_unit: unitInfo.schemaUnit,
        unit_code: unitInfo.unitCode,
        rate_paise: ratePaise,
        tax_bp: taxBp,
        currency_code: 'INR',
        start_date: startDate,
        end_date: endDate,
        is_new_item_code: isNewItem,
        prior_rate_paise: priorRate,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (rows.length === 0 && fieldErrors.length === 0) {
    fieldErrors.push({ field: 'rows', reason: 'no_data_rows' });
  }

  if (fieldErrors.length > 0) {
    return {
      status: 'validation_failed',
      httpStatus: 422,
      errorCode: 'VALIDATION_FAILED',
      field_errors: fieldErrors,
      message: `Rate card validation failed with ${fieldErrors.length} error(s).`,
    };
  }

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: 9311,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
    newItemCodes,
  };
}

// ==============================================================================================
// 2. Item-wise Uploaded PO Excel/CSV (3.6, 9319) + computeBoqPoCoverage (DM-W430, DM-W428)
// ==============================================================================================

export interface BoqLineMatchCandidate {
  id: string | number;
  item_code?: string | null;
  title?: string;
  specification?: string;
  unit?: string | null;
  package_code?: number | null;
  po_type_code?: number | null;
}

export interface ParseUploadedPoOptions {
  filename?: string;
  poTypeCode?: number;
  defaultTaxBp?: number;
  defaultRetentionBps?: number;
  defaultRetentionMonths?: number;
  /** Optional BOQ lines for deterministic BOQ-line auto-matching (3.6). */
  boqLines?: readonly BoqLineMatchCandidate[];
}

export interface ParsedUploadedPoLine {
  line_no: number;
  row_no: number;
  store_boq_line_id: string | number | null;
  match_kind: 'exact_code_unit' | 'token_score' | 'unmatched';
  item_code: string | null;
  description: string;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode | null;
  quantity: string;
  rate_paise: number;
  tax_bp: number;
  amount_paise: number;
  line_tax_paise: number;
  extra_fields_json: ExtraFieldsMap;
  warnings: string[];
}

export interface ParsedUploadedPoResult {
  status: 'parsed';
  parserKindCode: 9810;
  documentKindCode: 9319;
  workbook_format: WorkbookFormat;
  po_number: string | null;
  issued_date: string | null;
  expected_delivery_date: string | null;
  vendor_name: string | null;
  po_type_code: number | null;
  retention_bps: number;
  retention_months: number;
  base_amount_paise: number;
  tax_paise: number;
  gross_total_paise: number;
  currency_code: 'INR';
  lines: ParsedUploadedPoLine[];
  extra_columns: string[];
  warnings: Array<{ code: string; row_no?: number; message: string }>;
}

export type ParseUploadedPoOutput =
  | ParsedUploadedPoResult
  | ValidationFailedResult
  | RetiredCodeRejection
  | AiLayoutFallbackResult;

const PO_LINE_ALIASES = {
  item_code: ['item code', 'item_code', 'code', 'boq code', 'sku'],
  description: ['description', 'item description', 'item', 'title', 'particulars', 'specification', 'work item'],
  unit: ['unit', 'uom', 'units'],
  quantity: ['qty', 'quantity', 'po qty', 'ordered qty', 'order qty'],
  rate: ['rate', 'unit rate', 'unit price', 'rate without gst', 'price', 'po rate'],
  amount: ['amount', 'line amount', 'total', 'base amount', 'taxable value', 'value'],
  tax_bp: ['gst', 'gst %', 'tax', 'tax %', 'tax_bp', 'gst rate'],
  po_number: ['po number', 'po no', 'po no.', 'po #', 'po_number', 'purchase order no'],
  po_type: ['po type', 'po_type', 'po type code', 'po_type_code', 'trade', 'package'],
  vendor_name: ['vendor', 'vendor name', 'supplier', 'vendor_name'],
  issued_date: ['issued date', 'po date', 'issue date', 'issued_date', 'date'],
} as const;

const MATCH_STOP_WORDS = new Set([
  'providing',
  'fixing',
  'fix',
  'supply',
  'supplying',
  'installation',
  'installing',
  'testing',
  'commissioning',
  'and',
  'the',
  'for',
  'with',
  'of',
  'in',
  'to',
  'as',
  'per',
  'at',
  'on',
  'an',
  'all',
  'type',
  'code',
  'brand',
  'make',
  'size',
  'approved',
  'quality',
  'existing',
  'required',
  'nos',
  'no',
  'set',
  'sq',
  'ft',
  'sft',
  'rft',
  'mm',
  'inch',
]);

function tokenizeForMatch(text: string): Set<string> {
  const cleaned = text
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/(\d+(?:\.\d+)?)\s*(w|tr|kg)\b/g, ' $1$2 ');
  const raw = cleaned.match(/[a-z0-9]+/g) ?? [];
  const out = new Set<string>();
  const combined = [...raw];
  for (let i = 0; i < raw.length - 1; i++) {
    combined.push(`${raw[i]!}${raw[i + 1]!}`);
  }
  for (let tok of combined) {
    for (const suf of ['ing', 'ed', 'es', 's'] as const) {
      if (tok.endsWith(suf) && tok.length - suf.length >= 3) {
        tok = tok.slice(0, -suf.length);
        break;
      }
    }
    if (MATCH_STOP_WORDS.has(tok) || /^\d+$/.test(tok)) continue;
    out.add(tok === 'facade' ? 'exterior' : tok);
  }
  return out;
}

function matchPoLineToBoq(
  itemCode: string | null,
  description: string,
  unitSchema: string,
  boqLines: readonly BoqLineMatchCandidate[],
  boqTokens: ReadonlyMap<string | number, Set<string>>,
  df: ReadonlyMap<string, number>,
): { id: string | number | null; kind: 'exact_code_unit' | 'token_score' | 'unmatched' } {
  if (boqLines.length === 0) return { id: null, kind: 'unmatched' };

  const normCode = itemCode ? normalizeItemCodeKey(itemCode) : '';
  if (normCode) {
    const exactCodeMatches = boqLines.filter((b) => {
      if (!b.item_code) return false;
      return normalizeItemCodeKey(b.item_code) === normCode;
    });
    if (exactCodeMatches.length === 1) {
      const candidate = exactCodeMatches[0]!;
      const bUnit = candidate.unit ? normalizeUnit(candidate.unit)?.schemaUnit ?? '' : '';
      if (!unitSchema || !bUnit || unitSchema === bUnit) {
        return { id: candidate.id, kind: 'exact_code_unit' };
      }
    } else if (exactCodeMatches.length > 1 && unitSchema) {
      const codeUnitMatches = exactCodeMatches.filter(
        (b) => (b.unit ? normalizeUnit(b.unit)?.schemaUnit ?? '' : '') === unitSchema,
      );
      if (codeUnitMatches.length === 1) {
        return { id: codeUnitMatches[0]!.id, kind: 'exact_code_unit' };
      }
    }
  }

  const poToks = tokenizeForMatch(description);
  if (poToks.size === 0) return { id: null, kind: 'unmatched' };

  let bestId: string | number | null = null;
  let bestScore = 0;
  let tied = false;

  for (const b of boqLines) {
    const bUnit = b.unit ? normalizeUnit(b.unit)?.schemaUnit ?? '' : '';
    if (unitSchema && bUnit && unitSchema !== bUnit) continue;
    const bt = boqTokens.get(b.id);
    if (!bt) continue;
    let score = 0;
    for (const t of poToks) {
      if (bt.has(t)) {
        score += 1 / (df.get(t) ?? 1);
      }
    }
    if (score >= 2.0) {
      if (score > bestScore + 1e-9) {
        bestScore = score;
        bestId = b.id;
        tied = false;
      } else if (Math.abs(score - bestScore) <= 1e-9) {
        tied = true;
      }
    }
  }

  if (bestId !== null && !tied) {
    return { id: bestId, kind: 'token_score' };
  }
  return { id: null, kind: 'unmatched' };
}

function extractPoBannerMetadata(rows: readonly (readonly unknown[])[], limitRow: number): {
  po_number: string | null;
  issued_date: string | null;
  expected_delivery_date: string | null;
  vendor_name: string | null;
  po_type_raw: unknown;
  retention_bps: number | null;
  retention_months: number | null;
} {
  let po_number: string | null = null;
  let issued_date: string | null = null;
  let expected_delivery_date: string | null = null;
  let vendor_name: string | null = null;
  let po_type_raw: unknown = null;
  let retention_bps: number | null = null;
  let retention_months: number | null = null;

  const extractVal = (row: readonly unknown[], colIdx: number, matchedTail?: string): unknown => {
    const trimmed = (matchedTail ?? '').trim();
    if (trimmed) return trimmed;
    for (let k = colIdx + 1; k < Math.min(row.length, colIdx + 4); k++) {
      if (cellText(row[k]).length > 0) return row[k];
    }
    return null;
  };

  for (let r = 0; r < limitRow; r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const txt = cellText(row[c]);
      if (!txt) continue;
      let m: RegExpExecArray | null;
      if (
        po_number === null &&
        (m = /^(?:po\s*(?:number|no\.?|#)|purchase\s*order\s*(?:number|no\.?))\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = cellText(extractVal(row, c, m[1]));
        if (v) po_number = v;
      } else if (
        issued_date === null &&
        (m = /^(?:issued?\s*date|po\s*date)\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = extractVal(row, c, m[1]);
        const iso = parseIsoDateCell(v);
        if (iso) issued_date = iso;
      } else if (
        expected_delivery_date === null &&
        (m = /^(?:expected\s*delivery\s*date|delivery\s*date)\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = extractVal(row, c, m[1]);
        const iso = parseIsoDateCell(v);
        if (iso) expected_delivery_date = iso;
      } else if (
        vendor_name === null &&
        (m = /^(?:vendor(?:\s*name|\s*company)?|supplier)\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = cellText(extractVal(row, c, m[1]));
        if (v) vendor_name = v;
      } else if (
        po_type_raw === null &&
        (m = /^(?:po\s*type(?:\s*code)?|trade|package)\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = extractVal(row, c, m[1]);
        if (v !== null && cellText(v).length > 0) po_type_raw = v;
      } else if (
        retention_bps === null &&
        (m = /^retention(?:\s*%|\s*bps)?\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = extractVal(row, c, m[1]);
        const bp = parseTaxBp(v);
        if (bp !== null && bp <= 2000) retention_bps = bp;
      } else if (
        retention_months === null &&
        (m = /^retention\s*months?\s*(?:[:\-–]\s*(.*))?$/i.exec(txt))
      ) {
        const v = Number(cellText(extractVal(row, c, m[1])));
        if (Number.isInteger(v) && v >= 0 && v <= 36) retention_months = v;
      }
    }
  }

  return {
    po_number,
    issued_date,
    expected_delivery_date,
    vendor_name,
    po_type_raw,
    retention_bps,
    retention_months,
  };
}

function computeTaxPaiseBigInt(amountPaise: bigint, taxBp: number): bigint {
  const num = amountPaise * BigInt(taxBp);
  return (2n * num + 10000n) / 20000n;
}

export function parseUploadedPoWorkbook(
  input: BinaryInput,
  options?: ParseUploadedPoOptions,
): ParseUploadedPoOutput {
  if (options?.poTypeCode === RETIRED_DESIGN_PO_TYPE_CODE) {
    return {
      status: 'rejected',
      httpStatus: 422,
      errorCode: 'RETIRED_CODE',
      code: 9112,
      message: 'PO type 9112 (Design) is retired under DM-W428 and cannot be uploaded.',
    };
  }

  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) {
    return buildAiLayoutFallback(wb, 'Uploaded PO workbook has no non-empty worksheets.');
  }

  const header = matchHeaderRow(sheet.rows, PO_LINE_ALIASES, ['description', 'quantity', 'rate'], {
    maxScanRows: 20,
  });
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'Uploaded PO sheet headers did not match required aliases (description, quantity, rate).',
      sheet,
    );
  }

  const banner = extractPoBannerMetadata(sheet.rows, header.headerRowIndex);
  let resolvedPoType: number | null = options?.poTypeCode ?? null;
  if (banner.po_type_raw !== null) {
    const parsed = resolvePoTypeCode(banner.po_type_raw);
    if (parsed === RETIRED_DESIGN_PO_TYPE_CODE) {
      return {
        status: 'rejected',
        httpStatus: 422,
        errorCode: 'RETIRED_CODE',
        code: 9112,
        message: 'PO type 9112 (Design) is retired under DM-W428 and cannot be uploaded.',
      };
    }
    if (resolvedPoType === null) resolvedPoType = parsed;
  }

  const boqLines = options?.boqLines ?? [];
  const boqTokens = new Map<string | number, Set<string>>();
  const df = new Map<string, number>();
  for (const b of boqLines) {
    const toks = tokenizeForMatch(`${b.title ?? ''} ${b.specification ?? ''}`);
    boqTokens.set(b.id, toks);
    for (const t of toks) {
      df.set(t, (df.get(t) ?? 0) + 1);
    }
  }

  const lines: ParsedUploadedPoLine[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const warnings: Array<{ code: string; row_no?: number; message: string }> = [];

  let poNumber = banner.po_number;
  let issuedDate = banner.issued_date;
  let vendorName = banner.vendor_name;
  let baseTotalBi = 0n;
  let taxTotalBi = 0n;
  let lineNo = 0;

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;

    const getCell = (k: keyof typeof PO_LINE_ALIASES): unknown => {
      const idx = header.colMap[k];
      return idx !== undefined ? rawRow[idx] : undefined;
    };

    const desc = cellText(getCell('description'));
    if (/^(?:sub[\s-]*total|grand\s*total|total\b|gst\s*total)/i.test(desc)) {
      continue;
    }

    const rowPoTypeRaw = getCell('po_type');
    if (cellText(rowPoTypeRaw).length > 0) {
      const rowPoType = resolvePoTypeCode(rowPoTypeRaw);
      if (rowPoType === RETIRED_DESIGN_PO_TYPE_CODE) {
        return {
          status: 'rejected',
          httpStatus: 422,
          errorCode: 'RETIRED_CODE',
          code: 9112,
          row: rowNo,
          message: `Row ${rowNo}: PO type 9112 (Design) is retired under DM-W428.`,
        };
      }
      if (resolvedPoType === null && rowPoType !== null) resolvedPoType = rowPoType;
    }

    if (!poNumber && cellText(getCell('po_number'))) {
      poNumber = cellText(getCell('po_number'));
    }
    if (!vendorName && cellText(getCell('vendor_name'))) {
      vendorName = cellText(getCell('vendor_name'));
    }
    if (!issuedDate) {
      const d = parseIsoDateCell(getCell('issued_date'));
      if (d) issuedDate = d;
    }

    const itemCode = cellText(getCell('item_code')) || null;
    const qty = parseQuantityDecimal(getCell('quantity'));
    const ratePaise = parseMoneyToPaise(getCell('rate'));
    const sheetAmountPaise = parseMoneyToPaise(getCell('amount'));
    const rawUnit = getCell('unit');
    const unitInfo = normalizeUnit(rawUnit);
    const taxBp = parseTaxBp(getCell('tax_bp')) ?? options?.defaultTaxBp ?? 1800;

    if (!desc) fieldErrors.push({ row: rowNo, field: 'description', reason: 'blank_required_cell' });
    if (qty === null || Number(qty) <= 0) {
      fieldErrors.push({ row: rowNo, field: 'quantity', reason: 'invalid_quantity' });
    }
    if (ratePaise === null || ratePaise <= 0) {
      fieldErrors.push({ row: rowNo, field: 'rate_paise', reason: 'invalid_rate_paise' });
    }
    if (taxBp < 0 || taxBp > 2800) {
      fieldErrors.push({ row: rowNo, field: 'tax_bp', reason: 'invalid_tax_bp' });
    }

    if (!desc || qty === null || Number(qty) <= 0 || ratePaise === null || ratePaise <= 0) {
      continue;
    }

    lineNo++;
    const computedAmountPaise = multiplyQtyRatePaise(qty, ratePaise);
    const lineWarnings: string[] = [];

    if (sheetAmountPaise !== null && Math.abs(computedAmountPaise - sheetAmountPaise) > 100) {
      lineWarnings.push('LINE_ARITHMETIC_MISMATCH');
      warnings.push({
        code: 'LINE_ARITHMETIC_MISMATCH',
        row_no: rowNo,
        message: `Row ${rowNo}: qty * rate (${computedAmountPaise} paise) differs from sheet amount (${sheetAmountPaise} paise).`,
      });
    }

    if (!unitInfo && cellText(rawUnit).length > 0) {
      lineWarnings.push('UNKNOWN_UNIT');
      warnings.push({
        code: 'UNKNOWN_UNIT',
        row_no: rowNo,
        message: `Row ${rowNo}: unrecognized unit "${cellText(rawUnit)}".`,
      });
    }

    const amountPaise = computedAmountPaise;
    const lineTaxBi = computeTaxPaiseBigInt(BigInt(amountPaise), taxBp);
    baseTotalBi += BigInt(amountPaise);
    taxTotalBi += lineTaxBi;

    const matched = matchPoLineToBoq(
      itemCode,
      desc,
      unitInfo?.schemaUnit ?? '',
      boqLines,
      boqTokens,
      df,
    );

    lines.push({
      line_no: lineNo,
      row_no: rowNo,
      store_boq_line_id: matched.id,
      match_kind: matched.kind,
      item_code: itemCode,
      description: desc,
      unit: unitInfo?.unit ?? cellText(rawUnit),
      schema_unit: unitInfo?.schemaUnit ?? '',
      unit_code: unitInfo?.unitCode ?? null,
      quantity: qty,
      rate_paise: ratePaise,
      tax_bp: taxBp,
      amount_paise: amountPaise,
      line_tax_paise: Number(lineTaxBi),
      extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      warnings: lineWarnings,
    });
  }

  if (lines.length === 0 && fieldErrors.length === 0) {
    fieldErrors.push({ field: 'lines', reason: 'no_po_lines_found' });
  }

  if (fieldErrors.length > 0) {
    return {
      status: 'validation_failed',
      httpStatus: 422,
      errorCode: 'VALIDATION_FAILED',
      field_errors: fieldErrors,
      message: `Uploaded PO validation failed with ${fieldErrors.length} error(s).`,
    };
  }

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: 9319,
    workbook_format: wb.format,
    po_number: poNumber,
    issued_date: issuedDate,
    expected_delivery_date: banner.expected_delivery_date,
    vendor_name: vendorName,
    po_type_code: resolvedPoType,
    retention_bps: banner.retention_bps ?? options?.defaultRetentionBps ?? 500,
    retention_months: banner.retention_months ?? options?.defaultRetentionMonths ?? 6,
    base_amount_paise: Number(baseTotalBi),
    tax_paise: Number(taxTotalBi),
    gross_total_paise: Number(baseTotalBi + taxTotalBi),
    currency_code: 'INR',
    lines,
    extra_columns: header.extraColumns,
    warnings,
  };
}

// --- BOQ-to-PO Coverage Calculator (DM-W430, Non-Commercial Safe) -----------------------------

export interface CoverageBoqLineInput {
  id: string | number;
  item_code?: string | null;
  unit?: string | null;
  package_code?: number | null;
  po_type_code?: number | null;
}

export interface CoveragePoLineInput {
  uploaded_po_id: string | number;
  po_number: string;
  /** Optional PO status: only active confirmed POs (3102/3103 or omitted) count; 3101/3104 ignored. */
  po_status_code?: number;
  store_boq_line_id?: string | number | null;
  item_code?: string | null;
  unit?: string | null;
}

export interface BoqLineCoverageEntry {
  store_boq_line_id: string | number;
  coverage_status: 'po_uploaded' | 'po_not_uploaded';
  po_uploaded: boolean;
  uploaded_po_ids: Array<string | number>;
  po_numbers: string[];
}

export interface BoqPoCoverageResult {
  lines: BoqLineCoverageEntry[];
  total_boq_lines: number;
  po_uploaded_lines: number;
  po_not_uploaded_lines: number;
  all_covered: boolean;
}

/**
 * Computes item-by-item BOQ coverage across confirmed uploaded POs (DM-W430).
 * Emits zero monetary amounts so the projection stays safe for non-commercial roles (DM-W307).
 */
export function computeBoqPoCoverage(
  boqLines: readonly CoverageBoqLineInput[],
  confirmedPoLines: readonly CoveragePoLineInput[],
): BoqPoCoverageResult {
  const activePoLines = confirmedPoLines.filter(
    (p) => p.po_status_code === undefined || p.po_status_code === 3102 || p.po_status_code === 3103,
  );

  const byBoqId = new Map<string, Array<{ poId: string | number; poNumber: string }>>();
  const byCodeKey = new Map<string, Array<{ poId: string | number; poNumber: string; schemaUnit: string }>>();

  for (const poLine of activePoLines) {
    if (poLine.store_boq_line_id !== null && poLine.store_boq_line_id !== undefined) {
      const idKey = String(poLine.store_boq_line_id);
      const list = byBoqId.get(idKey) ?? [];
      list.push({ poId: poLine.uploaded_po_id, poNumber: poLine.po_number });
      byBoqId.set(idKey, list);
    } else if (poLine.item_code) {
      const codeKey = normalizeItemCodeKey(poLine.item_code);
      if (codeKey) {
        const list = byCodeKey.get(codeKey) ?? [];
        const u = poLine.unit ? normalizeUnit(poLine.unit)?.schemaUnit ?? '' : '';
        list.push({ poId: poLine.uploaded_po_id, poNumber: poLine.po_number, schemaUnit: u });
        byCodeKey.set(codeKey, list);
      }
    }
  }

  const entries: BoqLineCoverageEntry[] = [];
  let coveredCount = 0;

  for (const boqLine of boqLines) {
    const idKey = String(boqLine.id);
    const matchedIds: Array<string | number> = [];
    const matchedNumbers: string[] = [];
    const seenPoIds = new Set<string>();

    const addHit = (poId: string | number, poNumber: string): void => {
      const pk = String(poId);
      if (seenPoIds.has(pk)) return;
      seenPoIds.add(pk);
      matchedIds.push(poId);
      matchedNumbers.push(poNumber);
    };

    for (const hit of byBoqId.get(idKey) ?? []) {
      addHit(hit.poId, hit.poNumber);
    }

    if (boqLine.item_code) {
      const codeKey = normalizeItemCodeKey(boqLine.item_code);
      const boqUnit = boqLine.unit ? normalizeUnit(boqLine.unit)?.schemaUnit ?? '' : '';
      for (const hit of byCodeKey.get(codeKey) ?? []) {
        if (!boqUnit || !hit.schemaUnit || boqUnit === hit.schemaUnit) {
          addHit(hit.poId, hit.poNumber);
        }
      }
    }

    const poUploaded = matchedIds.length > 0;
    if (poUploaded) coveredCount++;

    entries.push({
      store_boq_line_id: boqLine.id,
      coverage_status: poUploaded ? 'po_uploaded' : 'po_not_uploaded',
      po_uploaded: poUploaded,
      uploaded_po_ids: matchedIds,
      po_numbers: matchedNumbers,
    });
  }

  return {
    lines: entries,
    total_boq_lines: entries.length,
    po_uploaded_lines: coveredCount,
    po_not_uploaded_lines: entries.length - coveredCount,
    all_covered: entries.length > 0 && coveredCount === entries.length,
  };
}

// ==============================================================================================
// 3. 39-Activity Schedule Excel/CSV (s_ml_16 / 4.A, 9314, DM-W446, DM-W447, DM-W457, DM-W458)
// ==============================================================================================

export const OCC_MAX_SCHEDULE_DAYS = 16 as const;
export const OCC_QUALITY_STAGE_DAYS: readonly [1, 6, 12, 14, 16] = [1, 6, 12, 14, 16] as const;

export interface ParseScheduleOptions {
  filename?: string;
  /** Default true (ServiceHub stores: <= 16 days, quality hold points [1, 6, 12, 14, 16]). */
  isOccStore?: boolean;
  projectTypeCode?: number;
  /** Required for non-ServiceHub project types (DM-W446). */
  maxDurationDays?: number;
  /** Required for non-ServiceHub project types: 5 strictly ascending stage days (DM-W447). */
  qualityStageDays?: readonly number[];
}

export interface ParsedScheduleItem {
  row_no: number;
  sort_order: number;
  activity_code: string;
  phase: string;
  title: string;
  responsible_role_code: number;
  start_day: number;
  end_day: number;
  is_hold_point: boolean;
  quality_stage_no: 1 | 2 | 3 | 4 | 5 | null;
  depends_on_activity_codes: string[];
  extra_fields_json: ExtraFieldsMap;
}

export interface ParsedScheduleResult {
  status: 'parsed';
  parserKindCode: 9810;
  documentKindCode: 9314;
  workbook_format: WorkbookFormat;
  is_occ_store: boolean;
  project_type_code: number;
  max_duration_days: number;
  observed_max_end_day: number;
  quality_stage_days: number[];
  items: ParsedScheduleItem[];
  extra_columns: string[];
}

export type ParseScheduleOutput =
  | ParsedScheduleResult
  | ValidationFailedResult
  | AiLayoutFallbackResult;

const SCHEDULE_ALIASES = {
  activity_code: ['id', 'activity code', 'activity_code', 'sr no', 's no', 'no', 'step', 'code'],
  phase: ['phase', 'stage', 'group', 'section'],
  title: ['activity', 'title', 'task', 'activity name', 'description', 'work'],
  responsible: ['responsible', 'responsible role', 'responsible_role', 'responsible_role_code', 'owner', 'role'],
  start_day: ['start', 'start day', 'start_day', 'from day', 'day start'],
  end_day: ['end', 'end day', 'end_day', 'to day', 'day end'],
  is_hold_point: ['hold point', 'hold_point', 'is_hold_point', 'quality hold', 'quality gate', 'hold'],
  quality_stage_no: ['quality stage', 'quality_stage_no', 'quality stage no', 'stage no', 'hold stage'],
  depends_on: ['depends on', 'depends_on', 'depends_on_activity_codes', 'predecessors', 'dependencies'],
} as const;

function parseDayNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) ? raw : null;
  }
  const text = cellText(raw);
  if (!text) return null;
  const m = /^(?:day\s*|d\s*)?([+-]?\d+)$/i.exec(text);
  if (!m?.[1]) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) ? n : null;
}

function parseQualityStageNo(raw: unknown): 1 | 2 | 3 | 4 | 5 | null {
  if (typeof raw === 'number') {
    return raw >= 1 && raw <= 5 && Number.isInteger(raw) ? (raw as 1 | 2 | 3 | 4 | 5) : null;
  }
  const text = cellText(raw);
  if (!text) return null;
  const m = /^(?:stage\s*|s|q)?([1-5])$/i.exec(text);
  if (!m?.[1]) return null;
  return Number(m[1]) as 1 | 2 | 3 | 4 | 5;
}

export function parseScheduleWorkbook(
  input: BinaryInput,
  options?: ParseScheduleOptions,
): ParseScheduleOutput {
  const isOcc = options?.isOccStore !== false;
  const projectTypeCode = options?.projectTypeCode ?? (isOcc ? 9736 : 9737);

  let maxDurationDays: number;
  let expectedStageDays: number[];

  if (isOcc) {
    if (options?.maxDurationDays !== undefined && options.maxDurationDays > OCC_MAX_SCHEDULE_DAYS) {
      return {
        status: 'validation_failed',
        httpStatus: 422,
        errorCode: 'VALIDATION_FAILED',
        field_errors: [{ field: 'max_duration_days', reason: 'occ_duration_exceeds_16_days' }],
        message: 'ServiceHub store schedules cannot exceed 16 calendar days under DM-W446.',
      };
    }
    maxDurationDays = options?.maxDurationDays ?? OCC_MAX_SCHEDULE_DAYS;
    expectedStageDays = [...OCC_QUALITY_STAGE_DAYS];
    if (options?.qualityStageDays !== undefined) {
      const matchesOcc =
        options.qualityStageDays.length === 5 &&
        options.qualityStageDays.every((d, i) => d === OCC_QUALITY_STAGE_DAYS[i]);
      if (!matchesOcc) {
        return {
          status: 'validation_failed',
          httpStatus: 422,
          errorCode: 'VALIDATION_FAILED',
          field_errors: [{ field: 'quality_stage_days', reason: 'invalid_occ_quality_stage_days' }],
          message: 'ServiceHub store schedules require quality hold points on Days 1, 6, 12, 14, and 16 under DM-W447.',
        };
      }
    }
  } else {
    if (
      options?.maxDurationDays === undefined ||
      !Number.isInteger(options.maxDurationDays) ||
      options.maxDurationDays < 1
    ) {
      return {
        status: 'validation_failed',
        httpStatus: 422,
        errorCode: 'VALIDATION_FAILED',
        field_errors: [{ field: 'max_duration_days', reason: 'invalid_non_occ_max_duration_days' }],
        message: 'Non-ServiceHub project schedule requires a valid positive integer maxDurationDays.',
      };
    }
    const stageDays = options.qualityStageDays;
    if (
      !stageDays ||
      stageDays.length !== 5 ||
      !stageDays.every(
        (d, idx) =>
          Number.isInteger(d) &&
          d >= 1 &&
          d <= options.maxDurationDays! &&
          (idx === 0 || d > stageDays[idx - 1]!),
      )
    ) {
      return {
        status: 'validation_failed',
        httpStatus: 422,
        errorCode: 'VALIDATION_FAILED',
        field_errors: [{ field: 'quality_stage_days', reason: 'invalid_non_occ_quality_stage_days' }],
        message:
          'Non-ServiceHub project schedule requires 5 strictly ascending integer qualityStageDays within 1..maxDurationDays.',
      };
    }
    maxDurationDays = options.maxDurationDays;
    expectedStageDays = [...stageDays];
  }

  const wb = readWorkbook(input, options?.filename);
  const sheet = wb.sheets.find((s) => s.rows.length > 0);
  if (!sheet) {
    return buildAiLayoutFallback(wb, 'Schedule workbook has no non-empty worksheets.');
  }

  const header = matchHeaderRow(sheet.rows, SCHEDULE_ALIASES, [
    'activity_code',
    'title',
    'start_day',
    'end_day',
  ]);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'Schedule headers did not match required aliases (id, activity, start_day, end_day).',
      sheet,
    );
  }

  const items: ParsedScheduleItem[] = [];
  const fieldErrors: ParseFieldError[] = [];
  const seenCodes = new Set<string>();
  const holdPointsByStage = new Map<number, { rowNo: number; endDay: number }>();
  let observedMaxEndDay = 0;
  let sortOrder = 0;

  for (let r = header.headerRowIndex + 1; r < sheet.rows.length; r++) {
    const rawRow = sheet.rows[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;

    const getCell = (k: keyof typeof SCHEDULE_ALIASES): unknown => {
      const idx = header.colMap[k];
      return idx !== undefined ? rawRow[idx] : undefined;
    };

    const activityCode = cellText(getCell('activity_code'));
    const phase = cellText(getCell('phase'));
    const title = cellText(getCell('title'));
    const rawResp = getCell('responsible');
    const respCode = resolveRoleLabelCode(rawResp);
    const startDay = parseDayNumber(getCell('start_day'));
    const endDay = parseDayNumber(getCell('end_day'));
    const rawHold = getCell('is_hold_point');
    const rawStage = getCell('quality_stage_no');
    const rawDeps = cellText(getCell('depends_on'));

    if (!activityCode) fieldErrors.push({ row: rowNo, field: 'activity_code', reason: 'blank_required_cell' });
    if (activityCode) {
      const key = activityCode.toLowerCase();
      if (seenCodes.has(key)) {
        fieldErrors.push({ row: rowNo, field: 'activity_code', reason: 'duplicate_activity_code' });
      }
      seenCodes.add(key);
    }
    if (!phase) fieldErrors.push({ row: rowNo, field: 'phase', reason: 'blank_required_cell' });
    if (!title) fieldErrors.push({ row: rowNo, field: 'title', reason: 'blank_required_cell' });
    if (respCode === null) {
      fieldErrors.push({
        row: rowNo,
        field: 'responsible_role_code',
        reason: cellText(rawResp).length === 0 ? 'blank_required_cell' : 'invalid_role_code',
      });
    }

    if (startDay === null || startDay < 1) {
      fieldErrors.push({ row: rowNo, field: 'start_day', reason: 'invalid_start_day' });
    }
    if (endDay === null || endDay < 1) {
      fieldErrors.push({ row: rowNo, field: 'end_day', reason: 'invalid_end_day' });
    }
    if (startDay !== null && endDay !== null && endDay < startDay) {
      fieldErrors.push({ row: rowNo, field: 'end_day', reason: 'end_day_before_start_day' });
    }
    if (startDay !== null && startDay > maxDurationDays) {
      fieldErrors.push({
        row: rowNo,
        field: 'start_day',
        reason: isOcc ? 'occ_duration_exceeds_16_days' : 'exceeds_max_duration_days',
      });
    }
    if (endDay !== null && endDay > maxDurationDays) {
      fieldErrors.push({
        row: rowNo,
        field: 'end_day',
        reason: isOcc ? 'occ_duration_exceeds_16_days' : 'exceeds_max_duration_days',
      });
    }

    const stageFromHoldCell = parseQualityStageNo(rawHold);
    const parsedBoolHold = parseBooleanCell(rawHold);
    const stageFromStageCol = parseQualityStageNo(rawStage);
    const isHoldPoint =
      stageFromHoldCell !== null ||
      parsedBoolHold === true ||
      (cellText(rawHold).length === 0 && stageFromStageCol !== null);

    let qualityStageNo: 1 | 2 | 3 | 4 | 5 | null = null;
    if (isHoldPoint) {
      qualityStageNo = stageFromStageCol ?? stageFromHoldCell;
      if (qualityStageNo === null) {
        fieldErrors.push({
          row: rowNo,
          field: 'quality_stage_no',
          reason: 'hold_point_missing_quality_stage_no',
        });
      } else if (endDay !== null) {
        if (holdPointsByStage.has(qualityStageNo)) {
          fieldErrors.push({
            row: rowNo,
            field: 'quality_stage_no',
            reason: 'duplicate_quality_stage_no',
          });
        } else {
          holdPointsByStage.set(qualityStageNo, { rowNo, endDay });
        }
      }
    } else if (cellText(rawHold).length > 0 && parsedBoolHold === null) {
      fieldErrors.push({ row: rowNo, field: 'is_hold_point', reason: 'invalid_boolean' });
    }

    if (endDay !== null && endDay > observedMaxEndDay) {
      observedMaxEndDay = endDay;
    }

    if (
      activityCode &&
      phase &&
      title &&
      respCode !== null &&
      startDay !== null &&
      endDay !== null &&
      startDay >= 1 &&
      endDay >= startDay &&
      endDay <= maxDurationDays
    ) {
      sortOrder++;
      const dependsOn = rawDeps
        ? rawDeps
            .split(/[,;]+/)
            .map((s) => s.trim())
            .filter((s) => s.length > 0)
        : [];
      items.push({
        row_no: rowNo,
        sort_order: sortOrder,
        activity_code: activityCode,
        phase,
        title,
        responsible_role_code: respCode,
        start_day: startDay,
        end_day: endDay,
        is_hold_point: isHoldPoint,
        quality_stage_no: qualityStageNo,
        depends_on_activity_codes: dependsOn,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (items.length === 0 && fieldErrors.length === 0) {
    fieldErrors.push({ field: 'items', reason: 'no_schedule_rows' });
  }

  for (let stage = 1; stage <= 5; stage++) {
    const expectedDay = expectedStageDays[stage - 1]!;
    const found = holdPointsByStage.get(stage);
    if (!found) {
      fieldErrors.push({
        field: 'quality_stage_no',
        reason: `missing_quality_stage_${stage}_day_${expectedDay}`,
      });
    } else if (found.endDay !== expectedDay) {
      fieldErrors.push({
        row: found.rowNo,
        field: 'end_day',
        reason: `invalid_quality_hold_point_day_expected_${expectedDay}_got_${found.endDay}`,
      });
    }
  }

  if (fieldErrors.length > 0) {
    const hasCapError = fieldErrors.some((e) => e.reason === 'occ_duration_exceeds_16_days');
    const message = hasCapError
      ? 'ServiceHub store schedules cannot exceed 16 calendar days under DM-W446.'
      : `Schedule validation failed with ${fieldErrors.length} error(s).`;
    return {
      status: 'validation_failed',
      httpStatus: 422,
      errorCode: 'VALIDATION_FAILED',
      field_errors: fieldErrors,
      message,
    };
  }

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: 9314,
    workbook_format: wb.format,
    is_occ_store: isOcc,
    project_type_code: projectTypeCode,
    max_duration_days: maxDurationDays,
    observed_max_end_day: observedMaxEndDay,
    quality_stage_days: expectedStageDays,
    items,
    extra_columns: header.extraColumns,
  };
}
