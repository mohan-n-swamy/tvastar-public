// packages/core/src/parsers/cpo-lists.ts
// Deterministic Track A (9810) parsers + Haiku layout fallback (9820/9858, DMW-457)
// + extra_fields_json preservation (DMW-458) for Settings Master Lists 61, 62, 63
// (016-tvastra-cpo-ticketing, C01). Zero DB/FS/Bedrock imports (A1).

import {
  CPO_ENTITLEMENT_BAND,
  CPO_ENTITLEMENT_HOURS,
  CPO_EXTENT,
  CPO_POLICY_ROW_STATUS,
  CPO_SEVERITY,
  CPO_TRADE,
  CPO_ZONE_3D,
  DOCUMENT_KIND_CPO,
  SITE_KIND,
} from '../codes.js';
import {
  UNIT_CODE_INR_EACH,
  UNIT_CODE_INR_JOB,
  UNIT_CODE_INR_SQFT,
  resolveCanonicalCpoComponentName,
  resolveCpoAffectedCodeFromText,
} from '../cpo/index.js';
import type { ValidationFailedResult } from './commercial-sheets.js';
import {
  buildAiLayoutFallback,
  cellText,
  extractExtraFields,
  isRowEmpty,
  matchHeaderRow,
  normalizeHeaderKey,
  parseBooleanCell,
  parseMoneyToPaiseBigInt,
  readWorkbook,
  PARSER_KIND_DETERMINISTIC,
  type AiLayoutFallbackResult,
  type BinaryInput,
  type ExtraFieldsMap,
  type ParseFieldError,
  type WorkbookFormat,
} from './workbook.js';

export const CPO_MASTER_LIST_NUMBERS = [61, 62, 63] as const;
export type CpoMasterListNo = (typeof CPO_MASTER_LIST_NUMBERS)[number];

export function isCpoMasterListNo(listNo: number): listNo is CpoMasterListNo {
  return listNo === 61 || listNo === 62 || listNo === 63;
}

export interface ParsedList61PolicyRow {
  readonly row_number: number;
  readonly rule_code: string;
  readonly site_kind_code: number;
  readonly trade_code: number;
  readonly component_name: string;
  readonly fault_name: string | null;
  readonly affected_code: number | null;
  readonly extent_code: number | null;
  readonly severity_code: number;
  readonly entitlement_band_code: number;
  readonly containment_hours: number;
  readonly restoration_hours: number | null;
  readonly bis_standard_ref: string | null;
  readonly status_code: number;
  readonly rationale: string | null;
  readonly extra_fields_json: ExtraFieldsMap;
}

export interface ParsedList62RateRow {
  readonly row_number: number;
  readonly rate_code: string;
  readonly city_code: string | null;
  readonly vendor_code: string | null;
  readonly trade_code: number;
  readonly component_name: string;
  readonly fault_name: string;
  readonly fault_subtype: string;
  readonly unit_code: number;
  readonly repair_rate_paise: string | null;
  readonly boq_ceiling_paise: string | null;
  readonly tax_bp: number;
  readonly is_plausible: boolean;
  readonly extra_fields_json: ExtraFieldsMap;
}

export interface ParsedList63TaxonomyRow {
  readonly row_number: number;
  readonly trade_code: number;
  readonly boq_package_code: number;
  readonly build_po_type_code: number;
  readonly asset_category_code: number | null;
  readonly default_zone_3d_code: number;
  readonly component_name: string;
  readonly fault_name: string | null;
  readonly default_affected_code: number | null;
  readonly site_exclusion_mask: number;
  readonly active: boolean;
  readonly extra_fields_json: ExtraFieldsMap;
}

export interface CpoMasterListParsedResult<TRow, TListNo extends CpoMasterListNo = CpoMasterListNo> {
  readonly status: 'parsed';
  readonly parserKindCode: 9810;
  readonly listNo: TListNo;
  readonly documentKindCode: number;
  readonly workbook_format: WorkbookFormat;
  readonly rows: readonly TRow[];
  readonly extra_columns: readonly string[];
}

export type ParseList61Output =
  | CpoMasterListParsedResult<ParsedList61PolicyRow, 61>
  | ValidationFailedResult
  | AiLayoutFallbackResult;
export type ParseList62Output =
  | CpoMasterListParsedResult<ParsedList62RateRow, 62>
  | ValidationFailedResult
  | AiLayoutFallbackResult;
export type ParseList63Output =
  | CpoMasterListParsedResult<ParsedList63TaxonomyRow, 63>
  | ValidationFailedResult
  | AiLayoutFallbackResult;

export type ParseCpoMasterListOutput = ParseList61Output | ParseList62Output | ParseList63Output;

const FORBIDDEN_TAXONOMY_BUCKETS = new Set(['other', 'others', 'general', 'miscellaneous', 'unclassified']);

const TRADE_LOOKUP: Readonly<Record<string, number>> = {
  civil: CPO_TRADE.CIVIL,
  plumbing: CPO_TRADE.PLUMBING,
  electrical: CPO_TRADE.ELECTRICAL,
  hvac: CPO_TRADE.HVAC,
  furniture: CPO_TRADE.FURNITURE,
  signage: CPO_TRADE.SIGNAGE,
  it: CPO_TRADE.IT,
  safety: CPO_TRADE.SAFETY,
  housekeeping: CPO_TRADE.HOUSEKEEPING,
  assetmanagement: CPO_TRADE.FURNITURE,
};

const VALID_TRADE_CODES: ReadonlySet<number> = new Set(Object.values(CPO_TRADE));

const SITE_KIND_LOOKUP: Readonly<Record<string, number>> = {
  occ: SITE_KIND.ServiceHub,
  servicehub: SITE_KIND.ServiceHub,
  lab: SITE_KIND.LAB,
  office: SITE_KIND.OFFICE,
  hub: SITE_KIND.HUB,
};

const BAND_LOOKUP: Readonly<Record<string, number>> = {
  e1: CPO_ENTITLEMENT_BAND.E1,
  e2: CPO_ENTITLEMENT_BAND.E2,
  e3: CPO_ENTITLEMENT_BAND.E3,
  e4: CPO_ENTITLEMENT_BAND.E4,
  e5: CPO_ENTITLEMENT_BAND.E5,
};

const EXTENT_LOOKUP: Readonly<Record<string, number>> = {
  one: CPO_EXTENT.ONE_REDUNDANT_OR_HOTSPOT_WORKING,
  '5981': CPO_EXTENT.ONE_REDUNDANT_OR_HOTSPOT_WORKING,
  several: CPO_EXTENT.SEVERAL_UNITS,
  '5982': CPO_EXTENT.SEVERAL_UNITS,
  all: CPO_EXTENT.ALL_OR_SOLE_UNIT_NO_WORKAROUND,
  '5983': CPO_EXTENT.ALL_OR_SOLE_UNIT_NO_WORKAROUND,
};

function parseCpoUnitCode(raw: string): number | null {
  const k = raw.trim().toLowerCase();
  if (k === '9164' || k.includes('/job') || k === 'ls' || k === 'job') return UNIT_CODE_INR_JOB;
  if (k === '9174' || k === '₹/each' || k === 'inr/each' || k === 'each' || k === 'nos') return UNIT_CODE_INR_EACH;
  if (k === '9161' || k.includes('sqft') || k.includes('sq.ft')) return UNIT_CODE_INR_SQFT;
  return null;
}

function validationFailed(errors: ParseFieldError[], context: string): ValidationFailedResult {
  return {
    status: 'validation_failed',
    httpStatus: 422,
    errorCode: 'VALIDATION_FAILED',
    field_errors: errors,
    message: `${context} failed validation with ${errors.length} error(s).`,
  };
}

function emptyWorkbook(listNo: CpoMasterListNo): ValidationFailedResult {
  return validationFailed(
    [{ field: 'sheet', reason: `EMPTY_WORKBOOK: List ${listNo} workbook contains zero data rows.`, row: 1 }],
    `List ${listNo} workbook`,
  );
}

// --- List 61: Policy Matrix (9755) --------------------------------------------------------------

const SPEC_61 = {
  rule_code: ['rulecode', 'code', 'ruleid'],
  site_kind: ['location', 'sitekind', 'facilitytype'],
  trade: ['department', 'trade', 'departmenttrade'],
  component: ['component', 'item'],
  failure: ['failure', 'fault'],
  impact: ['impact', 'affected'],
  extent: ['extent'],
  severity: ['severity', 'sev'],
  entitlement: ['entitlement', 'entitlementband', 'band'],
  containment_hours: ['entitlementhours', 'containmenthours', 'hours'],
  restoration_hours: ['restorationhours', 'curehours'],
  bis_standard_ref: ['bisstandard', 'isstandard', 'bisstandardref'],
  decision: ['acceptchange', 'decision'],
  new_value: ['newvalue'],
  reason: ['reason', 'rationale'],
} as const;

export function parsePolicyMatrixWorkbook61(input: BinaryInput, filename = 'list-61.xlsx'): ParseList61Output {
  const wb = readWorkbook(input, filename);
  const sheet = wb.sheets[0];
  if (!sheet || sheet.rows.length < 2) return emptyWorkbook(61);

  const header = matchHeaderRow(sheet.rows, SPEC_61, ['site_kind', 'component', 'severity', 'entitlement']);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'List 61 (Policy Matrix) header row not recognised; Haiku layout fallback required (9820/9858).',
      sheet,
    );
  }

  const errors: ParseFieldError[] = [];
  const rows: ParsedList61PolicyRow[] = [];

  for (let rIdx = header.headerRowIndex + 1; rIdx < sheet.rows.length; rIdx++) {
    const rawRow = sheet.rows[rIdx] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = rIdx + 1;
    const get = (k: keyof typeof SPEC_61): string => {
      const c = header.colMap[k];
      return c !== undefined ? cellText(rawRow[c]) : '';
    };

    const siteKindCode = SITE_KIND_LOOKUP[normalizeHeaderKey(get('site_kind'))] ?? null;
    const tradeCode = TRADE_LOOKUP[normalizeHeaderKey(get('trade'))] ?? CPO_TRADE.CIVIL;
    const componentName = resolveCanonicalCpoComponentName(get('component'));
    const bandCode = BAND_LOOKUP[get('entitlement').trim().toLowerCase()] ?? null;
    const hrsText = get('containment_hours').trim();
    const sevNum = Number(get('severity').trim());
    const sevCode =
      sevNum >= 1 && sevNum <= 5
        ? 4800 + sevNum * 10
        : sevNum >= 4810 && sevNum <= 4850 && sevNum % 10 === 0
          ? sevNum
          : null;

    if (siteKindCode === null) {
      errors.push({ field: 'Location', reason: `INVALID_SITE_KIND: unknown site kind "${get('site_kind')}".`, row: rowNo });
    }
    if (!componentName || FORBIDDEN_TAXONOMY_BUCKETS.has(componentName.toLowerCase())) {
      errors.push({
        field: 'Component',
        reason: `FORBIDDEN_COMPONENT: invalid or forbidden catch-all component "${get('component')}".`,
        row: rowNo,
      });
    }
    // Strict swap / typo check (CPO-15, R05): reject swapped Entitlement Hours='E1' cells
    if (/^e[1-5]$/i.test(hrsText)) {
      errors.push({
        field: 'Entitlement Hours',
        reason: `SWAPPED_BAND_AND_HOURS: Entitlement Hours contains band "${hrsText}" (swapped columns).`,
        row: rowNo,
      });
    }
    if (bandCode === null) {
      errors.push({
        field: 'Entitlement',
        reason: `INVALID_BAND: entitlement band "${get('entitlement')}" must be E1..E5.`,
        row: rowNo,
      });
    }
    if (sevCode === null) {
      errors.push({
        field: 'Severity',
        reason: `INVALID_SEVERITY: severity "${get('severity')}" must be 1..5 or 4810..4850.`,
        row: rowNo,
      });
    }

    const canonicalHrs = bandCode !== null ? (CPO_ENTITLEMENT_HOURS[bandCode] ?? 0) : 0;
    if (hrsText && bandCode !== null && !/^e[1-5]$/i.test(hrsText)) {
      const parsedHrs = Number(hrsText);
      if (!Number.isInteger(parsedHrs) || parsedHrs !== canonicalHrs) {
        errors.push({
          field: 'Entitlement Hours',
          reason: `BAND_HOURS_MISMATCH: containment hours "${hrsText}" do not match R05 band ${get('entitlement')} (${canonicalHrs}h); put 672h cure strictly in Restoration Hours.`,
          row: rowNo,
        });
      }
    }

    const decision = get('decision').trim().toUpperCase();
    if (decision === 'CHANGE' && (!get('new_value').trim() || !get('reason').trim())) {
      errors.push({
        field: 'Accept/Change',
        reason: 'CHANGE_MISSING_REASON: CHANGE rows require both New value and Reason.',
        row: rowNo,
      });
    }

    if (siteKindCode !== null && bandCode !== null && sevCode !== null) {
      const restRaw = get('restoration_hours').trim();
      const restHrs = restRaw ? Number(restRaw) : null;
      rows.push({
        row_number: rowNo,
        rule_code: get('rule_code') || `USR-${String(rowNo).padStart(4, '0')}`,
        site_kind_code: siteKindCode,
        trade_code: tradeCode,
        component_name: componentName,
        fault_name: get('failure') || null,
        affected_code: resolveCpoAffectedCodeFromText(get('impact')),
        extent_code: EXTENT_LOOKUP[get('extent').trim().toLowerCase()] ?? null,
        severity_code: sevCode ?? CPO_SEVERITY.SEV_3_CUSTOMER_IMPRESSION,
        entitlement_band_code: bandCode,
        containment_hours: canonicalHrs,
        restoration_hours: restHrs !== null && Number.isInteger(restHrs) && restHrs > 0 ? restHrs : null,
        bis_standard_ref: get('bis_standard_ref') || null,
        status_code: CPO_POLICY_ROW_STATUS.RATIFIED_ACTIVE,
        rationale: get('reason') || null,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (errors.length > 0) return validationFailed(errors, 'List 61 Policy Matrix');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 61,
    documentKindCode: DOCUMENT_KIND_CPO.POLICY_AND_TAXONOMY_WORKBOOK,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

// --- List 62: Repair Rate Card (9756) -----------------------------------------------------------

const SPEC_62 = {
  rate_code: ['ratecode', 'code'],
  city_code: ['city', 'citycode'],
  vendor_code: ['vendor', 'vendorcode'],
  trade: ['trade', 'department'],
  component: ['component'],
  failure: ['failure', 'fault'],
  unit: ['unit', 'uom'],
  repair_rate: ['repairrate', 'servicerate', 'rateinr'],
  boq_ceiling: ['ceilingrate', 'boqceiling', 'ceilinginr'],
  tax_bp: ['taxbp', 'gstbp'],
} as const;

export function parseRepairRateCardWorkbook62(input: BinaryInput, filename = 'list-62.xlsx'): ParseList62Output {
  const wb = readWorkbook(input, filename);
  const sheet = wb.sheets[0];
  if (!sheet || sheet.rows.length < 2) return emptyWorkbook(62);

  const header = matchHeaderRow(sheet.rows, SPEC_62, ['trade', 'component', 'failure', 'unit']);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'List 62 (Repair Rate Card) header row not recognised; Haiku layout fallback required (9820/9858).',
      sheet,
    );
  }

  const errors: ParseFieldError[] = [];
  const rows: ParsedList62RateRow[] = [];

  for (let rIdx = header.headerRowIndex + 1; rIdx < sheet.rows.length; rIdx++) {
    const rawRow = sheet.rows[rIdx] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = rIdx + 1;
    const get = (k: keyof typeof SPEC_62): string => {
      const c = header.colMap[k];
      return c !== undefined ? cellText(rawRow[c]) : '';
    };

    const tradeCode = TRADE_LOOKUP[normalizeHeaderKey(get('trade'))] ?? null;
    const unitCode = parseCpoUnitCode(get('unit'));
    const rawFailure = get('failure').trim();
    const isRefrig = rawFailure.toLowerCase().includes('refrigerant');
    const faultName = isRefrig ? 'Needs servicing' : rawFailure;
    const faultSubtype = isRefrig ? 'refrigerant_recharge' : '';

    if (tradeCode === null) {
      errors.push({ field: 'Trade', reason: `INVALID_TRADE: unknown trade "${get('trade')}".`, row: rowNo });
    }
    if (unitCode === null) {
      errors.push({ field: 'Unit', reason: `INVALID_UNIT: unknown unit "${get('unit')}".`, row: rowNo });
    }

    const repairPaise = get('repair_rate') ? parseMoneyToPaiseBigInt(get('repair_rate')) : null;
    const ceilingPaise = get('boq_ceiling') ? parseMoneyToPaiseBigInt(get('boq_ceiling')) : null;
    if (get('repair_rate') && repairPaise === null) {
      errors.push({ field: 'Repair rate', reason: `INVALID_MONEY: "${get('repair_rate')}" is not a rupee amount.`, row: rowNo });
    }
    if (get('boq_ceiling') && ceilingPaise === null) {
      errors.push({ field: 'Ceiling rate', reason: `INVALID_MONEY: "${get('boq_ceiling')}" is not a rupee amount.`, row: rowNo });
    }

    // Guardrail: never allow unit-replacement BOQ ceiling on a servicing row (CPO-15)
    if (faultName.toLowerCase().includes('servicing') && unitCode === UNIT_CODE_INR_EACH && ceilingPaise !== null) {
      errors.push({
        field: 'Unit',
        reason:
          'REPLACEMENT_UNIT_ON_SERVICING_FAULT: unit-replacement INR_EACH BOQ ceiling cannot be assigned to a servicing/refrigerant job (CPO-15).',
        row: rowNo,
      });
    }

    if (tradeCode !== null && unitCode !== null) {
      const taxBp = get('tax_bp') ? Number(get('tax_bp')) : 1800;
      rows.push({
        row_number: rowNo,
        rate_code: get('rate_code') || `RC-${String(rowNo).padStart(4, '0')}`,
        city_code: get('city_code') || null,
        vendor_code: get('vendor_code') || null,
        trade_code: tradeCode,
        component_name: resolveCanonicalCpoComponentName(get('component')),
        fault_name: faultName,
        fault_subtype: faultSubtype,
        unit_code: unitCode,
        repair_rate_paise: repairPaise !== null ? repairPaise.toString() : null,
        boq_ceiling_paise: ceilingPaise !== null ? ceilingPaise.toString() : null,
        tax_bp: Number.isInteger(taxBp) && taxBp >= 0 ? taxBp : 1800,
        is_plausible: true,
        extra_fields_json: extractExtraFields(rawRow, header.extraCols),
      });
    }
  }

  if (errors.length > 0) return validationFailed(errors, 'List 62 Repair Rate Card');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 62,
    documentKindCode: DOCUMENT_KIND_CPO.REPAIR_RATE_CARD_WORKBOOK,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

// --- List 63: Ticketing Taxonomy - Trade x BOQ package x PO type x 3D zone (9757) ---------------

const SPEC_63 = {
  trade: ['trade', 'department'],
  boq_package_code: ['boqpackagecode', 'boqpackage'],
  build_po_type_code: ['buildpotypecode', 'potypecode'],
  asset_category_code: ['assetcategorycode', 'assetcategory'],
  default_zone_3d_code: ['zonecode', 'defaultzone3dcode', 'zone3d'],
  component_name: ['component', 'componentname'],
  fault_name: ['fault', 'faultname', 'failure'],
  default_affected_code: ['defaultaffectedcode', 'affectedcode'],
  site_exclusion_mask: ['siteexclusionmask', 'exclusionmask'],
  active: ['active'],
} as const;

export function parseTicketingTaxonomyWorkbook63(input: BinaryInput, filename = 'list-63.xlsx'): ParseList63Output {
  const wb = readWorkbook(input, filename);
  const sheet = wb.sheets[0];
  if (!sheet || sheet.rows.length < 2) return emptyWorkbook(63);

  const header = matchHeaderRow(sheet.rows, SPEC_63, ['trade', 'component_name']);
  if (!header) {
    return buildAiLayoutFallback(
      wb,
      'List 63 (Ticketing Taxonomy) header row not recognised; Haiku layout fallback required (9820/9858).',
      sheet,
    );
  }

  const errors: ParseFieldError[] = [];
  const rows: ParsedList63TaxonomyRow[] = [];

  for (let rIdx = header.headerRowIndex + 1; rIdx < sheet.rows.length; rIdx++) {
    const rawRow = sheet.rows[rIdx] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = rIdx + 1;
    const get = (k: keyof typeof SPEC_63): string => {
      const c = header.colMap[k];
      return c !== undefined ? cellText(rawRow[c]) : '';
    };

    const tradeRaw = get('trade');
    const tradeCode = TRADE_LOOKUP[normalizeHeaderKey(tradeRaw)] ?? Number(tradeRaw);
    const compName = get('component_name').trim();
    if (!compName || FORBIDDEN_TAXONOMY_BUCKETS.has(compName.toLowerCase())) {
      errors.push({
        field: 'Component',
        reason: `FORBIDDEN_CATCHALL_BUCKET: component "${compName}" violates the zero-catchall taxonomy rule (CPO-02).`,
        row: rowNo,
      });
      continue;
    }
    if (!VALID_TRADE_CODES.has(tradeCode)) {
      errors.push({ field: 'Trade', reason: `INVALID_TRADE: unknown trade "${tradeRaw}".`, row: rowNo });
      continue;
    }
    rows.push({
      row_number: rowNo,
      trade_code: tradeCode,
      boq_package_code: Number(get('boq_package_code')) || 9151,
      build_po_type_code: Number(get('build_po_type_code')) || 9101,
      asset_category_code: get('asset_category_code') ? Number(get('asset_category_code')) : null,
      default_zone_3d_code: Number(get('default_zone_3d_code')) || CPO_ZONE_3D.WHOLE_FACILITY,
      component_name: compName,
      fault_name: get('fault_name') || null,
      default_affected_code: get('default_affected_code') ? Number(get('default_affected_code')) : null,
      site_exclusion_mask: Number(get('site_exclusion_mask')) || 0,
      active: get('active') ? (parseBooleanCell(get('active')) ?? true) : true,
      extra_fields_json: extractExtraFields(rawRow, header.extraCols),
    });
  }

  if (errors.length > 0) return validationFailed(errors, 'List 63 Taxonomy');

  return {
    status: 'parsed',
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    listNo: 63,
    documentKindCode: DOCUMENT_KIND_CPO.POLICY_AND_TAXONOMY_WORKBOOK,
    workbook_format: wb.format,
    rows,
    extra_columns: header.extraColumns,
  };
}

/** Dispatcher for Settings Master Lists 61 / 62 / 63 (wired into `parseMasterListWorkbook`). */
export function parseCpoMasterListWorkbook(
  listNo: CpoMasterListNo,
  input: BinaryInput,
  filename = `list-${listNo}.xlsx`,
): ParseCpoMasterListOutput {
  if (listNo === 61) return parsePolicyMatrixWorkbook61(input, filename);
  if (listNo === 62) return parseRepairRateCardWorkbook62(input, filename);
  return parseTicketingTaxonomyWorkbook63(input, filename);
}
