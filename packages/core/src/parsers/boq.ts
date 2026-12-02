// packages/core/src/parsers/boq.ts
// Deterministic BOQ workbook parser (.xlsx/.xls/.csv) ported from boqcheck/boq.py.
// Implements DM-W300 cross-store guard, DM-W301 nearest template band, DM-W457 Haiku 9820
// layout fallback + new_item_codes auto-upsert preview, DM-W458 extra_fields_json capture,
// canonical units 9161..9174, packages 9151..9159, and exact BigInt paise math (E3, A1).
// Zero node:fs, database, or HTTP framework imports.

import {
  buildAiLayoutFallback,
  cellText,
  extractExtraFields,
  extractXlsxRowImages,
  isRowEmpty,
  multiplyQtyRatePaise,
  normalizeAlpha,
  normalizeHeaderKey,
  normalizeItemCodeKey,
  normalizeUnit,
  parseMoneyToPaise,
  parseQuantityDecimal,
  parseTaxBp,
  PARSER_KIND_DETERMINISTIC,
  readWorkbook,
  resolveBoqPackageCode,
  RETIRED_DESIGN_PO_TYPE_CODE,
  sanitizeExtraHeader,
  type AiLayoutFallbackResult,
  type BinaryInput,
  type BoqPackageCode,
  type ExtractedRowImage,
  type ExtraFieldsMap,
  type LoadedWorkbook,
  type SheetGrid,
  type UnitCode,
  type UnmappedColumnDef,
  type WorkbookFormat,
} from './workbook.js';

export interface StoreHint {
  storeCode?: string | null;
  storeName?: string | null;
  propertyRef?: string | null;
}

export interface ParseBoqOptions {
  filename?: string;
  /** 9318 Store BOQ (default) or 9312 Template BOQ. */
  documentKindCode?: 9318 | 9312;
  /** Target store hint for DM-W300 cross-store guard. */
  expectedStoreHint?: StoreHint;
  /** Optional known sibling stores to catch cross-store tabs even if target name is sparse. */
  otherStores?: readonly StoreHint[];
  /** Store carpet area override for started_from_sqft calculation (DM-W301). */
  storeCarpetAreaSqft?: number | null;
  /** Known active item_catalogue item_codes (lowercased/trimmed) for DM-W457 preview flagging. */
  knownItemCodes?: ReadonlySet<string>;
  /** Optional lookup from `${tab}|${workCategory}` or `${workCategory}` (lowercased) -> po_type_code. */
  workCategoryPoMap?: ReadonlyMap<string, number>;
  /** Optional lookup from normalized item_code -> default_po_type_code. */
  itemPoTypeMap?: ReadonlyMap<string, number>;
  /** When true (Ch 2 unpriced BOQ), emits a warning if priced cells are populated. */
  expectUnpriced?: boolean;
}

export interface BoqSummaryRow {
  label: string;
  quoted_amount_paise: number | null;
  tax_paise: number | null;
  rc_amount_paise: number | null;
  rate_per_sft_paise: number | null;
  implied_divisor: number | null;
}

export interface OutsideBoqPackageRow {
  label: string;
  po_type_code: number | null;
  amount_paise: number | null;
  tax_paise: number | null;
}

export interface ParsedBoqItem {
  tab: string;
  row_no: number;
  package_code: BoqPackageCode | null;
  work_category: string;
  code: string;
  is_new_catalogue_item: boolean;
  title: string;
  specification: string;
  size_spec: string | null;
  finish_spec: string | null;
  where_to_buy: string | null;
  unit: string;
  schema_unit: string;
  unit_code: UnitCode | null;
  quantity: string;
  quoted_rate_paise: number | null;
  quoted_amount_paise: number | null;
  tax_bp: number | null;
  rc_rate_paise: number | null;
  rc_amount_paise: number | null;
  is_no_rc: boolean;
  po_type_code: number | null;
  store_remarks: string | null;
  extra_fields_json: ExtraFieldsMap;
  warnings: string[];
  /** Populated only by `parseBoqWorkbookWithImages` when an `.xlsx` row image matches. */
  embedded_image?: ExtractedRowImage;
}

export interface BoqParseWarning {
  code: string;
  tab: string;
  row_no?: number;
  message: string;
}

export interface BoqCrossStoreRejection {
  status: 'rejected';
  httpStatus: 422;
  errorCode: 'CROSS_STORE_WORKBOOK';
  sheetName: string;
  foundStoreLabel: string;
  expectedStoreLabel: string;
  message: string;
}

export interface ParsedBoqResult {
  status: 'parsed';
  schema_version: 1;
  parserKindCode: 9810;
  documentKindCode: 9318 | 9312;
  workbook_format: WorkbookFormat;
  layout_mapped_by_ai: false;
  is_priced: boolean;
  currency_code: 'INR';
  location_header: string | null;
  carpet_area_sqft: number | null;
  started_from_sqft: 100 | 200 | 300;
  extra_columns: string[];
  newItemCodes: string[];
  summary: BoqSummaryRow[];
  outside_boq_packages: OutsideBoqPackageRow[];
  items: ParsedBoqItem[];
  warnings: BoqParseWarning[];
}

export type ParseBoqOutput = ParsedBoqResult | BoqCrossStoreRejection | AiLayoutFallbackResult;

// --- Store Header Normalization & DM-W300 Cross-Store Guard -----------------------------------

const EXPLICIT_LOCATION_PREFIX_RE =
  /^(?:location|site(?:\s*name|\s*location)?|store(?:\s*name|\s*code)?|branch|centre|center)\s*(?:[:\-–—]\s*(.*))?$/i;
const GENERIC_PROJECT_PREFIX_RE = /^project(?:\s*name)?\s*(?:[:\-–—]\s*(.*))?$/i;
const GENERIC_PROJECT_BANNER_RE =
  /^(?:phase\s*\d+|renovation|fit[\s-]*out|interiors?|boq|bill\s+of\s+quantities|civil(?:\s+work)?|new\s+store|pilot|draft|template|v\d+(?:\.\d+)?)$/i;
const STORE_CODE_RE = /\b([A-Z]{2,4}\d{2,4})\b/;
const PROPERTY_REF_RE = /\b([A-Z]{2,4}-P-\d{4})\b/i;

const GENERIC_PLACEHOLDERS = new Set(['', 'na', 'n/a', 'tbd', 'nil', 'none', '-', '--']);

interface StoreCandidateEntry {
  readonly value: string;
  readonly source: 'explicit_location' | 'generic_project' | 'tab_name';
}

function normalizeStoreText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\bnorthstar\s+ops\b/g, ' ')
    .replace(/\b(?:labs?|occ|clinic|centre|center|branch|boq)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractStoreCandidatesFromSheet(sheet: SheetGrid): StoreCandidateEntry[] {
  const candidates: StoreCandidateEntry[] = [];
  const trimmedTab = sheet.name.trim();
  if (trimmedTab.length > 0) {
    candidates.push({ value: trimmedTab, source: 'tab_name' });
  }
  const maxRows = Math.min(sheet.rows.length, 12);
  for (let r = 0; r < maxRows; r++) {
    const row = sheet.rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const txt = cellText(row[c]);
      if (!txt) continue;
      const explicitMatch = EXPLICIT_LOCATION_PREFIX_RE.exec(txt);
      const genericMatch = explicitMatch ? null : GENERIC_PROJECT_PREFIX_RE.exec(txt);
      if (!explicitMatch && !genericMatch) continue;
      let candidate = ((explicitMatch ? explicitMatch[1] : genericMatch?.[1]) ?? '').trim();
      if (!candidate) {
        for (let k = c + 1; k < Math.min(row.length, c + 4); k++) {
          const right = cellText(row[k]);
          if (right) {
            candidate = right;
            break;
          }
        }
      }
      if (!candidate) continue;
      if (GENERIC_PLACEHOLDERS.has(candidate.toLowerCase())) continue;
      candidates.push({
        value: candidate,
        source: explicitMatch ? 'explicit_location' : 'generic_project',
      });
    }
  }
  return candidates;
}

function hasExactWordSequence(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (haystack === needle) return true;
  const hTokens = haystack.split(' ');
  const nTokens = needle.split(' ');
  if (nTokens.length > hTokens.length) return false;
  for (let i = 0; i <= hTokens.length - nTokens.length; i++) {
    let ok = true;
    for (let j = 0; j < nTokens.length; j++) {
      if (hTokens[i + j] !== nTokens[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      // Do not match "Midtown" against "Midtown store 2" or "Midtown 2"
      const nextTok = hTokens[i + nTokens.length];
      const afterNext = hTokens[i + nTokens.length + 1];
      if (nextTok && /^\d+$/.test(nextTok)) return false;
      if (nextTok === 'store' && afterNext && /^\d+$/.test(afterNext)) return false;
      return true;
    }
  }
  return false;
}

function hintMatchesCandidate(hint: StoreHint, candidate: string): boolean {
  const normCand = normalizeStoreText(candidate);
  const candStoreCodes: string[] = [];
  const candPropRefs: string[] = [];
  const scMatch = STORE_CODE_RE.exec(candidate.toUpperCase());
  if (scMatch?.[1]) candStoreCodes.push(scMatch[1].toLowerCase());
  const prMatch = PROPERTY_REF_RE.exec(candidate);
  if (prMatch?.[1]) candPropRefs.push(prMatch[1].toLowerCase());

  const hintCode = hint.storeCode?.trim().toLowerCase() ?? '';
  const hintRef = hint.propertyRef?.trim().toLowerCase() ?? '';
  const hintName = hint.storeName ? normalizeStoreText(hint.storeName) : '';

  if (hintCode && candStoreCodes.length > 0) {
    return candStoreCodes.includes(hintCode);
  }
  if (hintRef && candPropRefs.length > 0) {
    return candPropRefs.includes(hintRef);
  }
  if (hintCode && hasExactWordSequence(normCand, hintCode)) return true;
  if (hintRef && hasExactWordSequence(normCand, hintRef.replace(/-/g, ' '))) return true;
  if (hintName.length >= 2) {
    // Only match when candidate contains the full store name as whole words (never partial substring "nagar" in "Midtown")
    return hasExactWordSequence(normCand, hintName);
  }
  return false;
}

function formatExpectedStoreLabel(hint: StoreHint): string {
  const parts = [hint.storeCode?.trim(), hint.storeName?.trim(), hint.propertyRef?.trim()].filter(
    (p): p is string => Boolean(p && p.length > 0),
  );
  return parts.join(' - ') || 'target store';
}

/**
 * Synchronous cross-store guard scanning tab names + rows 1..12 of EVERY tab (DM-W300, 15-files §7.2).
 * Refuses when:
 * - any tab name or banner cell names a different `store_code` / `property_ref` or matches `otherStores`, OR
 * - an explicit `Location` / `Store` / `Site` banner cell names a different store (Summary or detail tab),
 * while allowing generic `Project Name: Phase 1 renovation` labels that do not name another store.
 */
export function checkBoqCrossStore(
  wb: LoadedWorkbook,
  expectedStoreHint?: StoreHint,
  otherStores?: readonly StoreHint[],
): BoqCrossStoreRejection | null {
  if (!expectedStoreHint) return null;
  const hasHint = Boolean(
    expectedStoreHint.storeCode?.trim() ||
      expectedStoreHint.storeName?.trim() ||
      expectedStoreHint.propertyRef?.trim(),
  );
  if (!hasHint) return null;

  const expectedLabel = formatExpectedStoreLabel(expectedStoreHint);
  const hintCode = expectedStoreHint.storeCode?.trim().toUpperCase() ?? '';
  const hintRef = expectedStoreHint.propertyRef?.trim().toUpperCase() ?? '';

  for (const sheet of wb.sheets) {
    const entries = extractStoreCandidatesFromSheet(sheet);
    for (const entry of entries) {
      const candidate = entry.value;
      if (hintMatchesCandidate(expectedStoreHint, candidate)) {
        continue;
      }

      const matchedOther = otherStores?.find((other) => hintMatchesCandidate(other, candidate));
      if (matchedOther) {
        const foundLabel = formatExpectedStoreLabel(matchedOther);
        return {
          status: 'rejected',
          httpStatus: 422,
          errorCode: 'CROSS_STORE_WORKBOOK',
          sheetName: sheet.name,
          foundStoreLabel: foundLabel,
          expectedStoreLabel: expectedLabel,
          message: `Worksheet "${sheet.name}" names store "${foundLabel}", expected "${expectedLabel}" (DM-W300).`,
        };
      }

      const scMatch = STORE_CODE_RE.exec(candidate.toUpperCase());
      const prMatch = PROPERTY_REF_RE.exec(candidate.toUpperCase());
      const hasForeignCode =
        (scMatch?.[1] !== undefined && scMatch[1] !== hintCode) ||
        (prMatch?.[1] !== undefined && prMatch[1] !== hintRef);

      const isNamedProjectStore =
        entry.source === 'generic_project' && !GENERIC_PROJECT_BANNER_RE.test(candidate.trim());
      if (hasForeignCode || entry.source === 'explicit_location' || isNamedProjectStore) {
        return {
          status: 'rejected',
          httpStatus: 422,
          errorCode: 'CROSS_STORE_WORKBOOK',
          sheetName: sheet.name,
          foundStoreLabel: candidate,
          expectedStoreLabel: expectedLabel,
          message: `Worksheet "${sheet.name}" names store "${candidate}", expected "${expectedLabel}" (DM-W300).`,
        };
      }
    }
  }

  return null;
}

// --- Header Extraction (Location & Carpet Area) -----------------------------------------------

function extractSheetLocationAndArea(rows: readonly (readonly unknown[])[]): {
  location: string | null;
  carpetAreaSqft: number | null;
} {
  let location: string | null = null;
  let carpetAreaSqft: number | null = null;
  const maxRows = Math.min(rows.length, 12);

  for (let r = 0; r < maxRows; r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const txt = cellText(row[c]);
      if (!txt) continue;
      if (location === null) {
        const m = EXPLICIT_LOCATION_PREFIX_RE.exec(txt) ?? GENERIC_PROJECT_PREFIX_RE.exec(txt);
        if (m) {
          let val = (m[1] ?? '').trim();
          if (!val) {
            for (let k = c + 1; k < Math.min(row.length, c + 4); k++) {
              const right = cellText(row[k]);
              if (right) {
                val = right;
                break;
              }
            }
          }
          if (val && !GENERIC_PLACEHOLDERS.has(val.toLowerCase())) {
            location = val;
          }
        }
      }
      if (carpetAreaSqft === null && /^carpet\s*area\b/i.test(txt)) {
        const areaMatch = /(\d+(?:\.\d+)?)/.exec(txt);
        if (areaMatch?.[1]) {
          carpetAreaSqft = Number(areaMatch[1]);
        } else {
          for (let k = c + 1; k < Math.min(row.length, c + 4); k++) {
            const rightTxt = cellText(row[k]);
            const rm = /(\d+(?:\.\d+)?)/.exec(rightTxt);
            if (rm?.[1]) {
              carpetAreaSqft = Number(rm[1]);
              break;
            }
          }
        }
      }
    }
  }

  return { location, carpetAreaSqft };
}

/** Nearest BOQ template band (DM-W301): <=150 -> 100, 151..250 -> 200, >250 -> 300. */
export function resolveNearestTemplateSqft(areaSqft: number | null | undefined): 100 | 200 | 300 {
  if (areaSqft === null || areaSqft === undefined || !Number.isFinite(areaSqft) || areaSqft <= 0) {
    return 200;
  }
  if (areaSqft <= 150) return 100;
  if (areaSqft <= 250) return 200;
  return 300;
}

// --- Summary Tab Parsing ----------------------------------------------------------------------

const OUTSIDE_BOQ_PO_TYPE_MATCHERS: ReadonlyArray<{ code: number; patterns: readonly RegExp[] }> = [
  { code: 9103, patterns: [/\bhvac\b/i, /\bair\s*cond/i, /\bac\s*unit/i] },
  { code: 9106, patterns: [/\bwater\s*dispenser\b/i, /\bro\s*unit\b/i] },
  { code: 9107, patterns: [/\bups\b/i, /\bbattery\b/i] },
  { code: 9113, patterns: [/\bosne\b/i, /\boperating\s*supplies\b/i] },
  { code: 9108, patterns: [/\bblood\s*mixer\b/i] },
  { code: 9109, patterns: [/\bclinical\s*chemical/i, /\breagent/i] },
  { code: 9105, patterns: [/\bstationery\b/i] },
  { code: 9110, patterns: [/\bprinter\b/i, /\btablet\b/i, /\bcomputer\b/i, /\bit\s*asset/i, /\blaptop\b/i] },
  { code: 9102, patterns: [/\bcctv\b/i, /\bnvr\b/i] },
  { code: 9104, patterns: [/\bsignage\b/i, /\bbranding\b/i] },
];

function matchOutsideBoqPoType(label: string): number | null {
  for (const entry of OUTSIDE_BOQ_PO_TYPE_MATCHERS) {
    if (entry.patterns.some((p) => p.test(label))) return entry.code;
  }
  return null;
}

function parseSummarySheet(
  rows: readonly (readonly unknown[])[],
  carpetAreaSqft: number | null,
  warnings: BoqParseWarning[],
  tabName: string,
): { summary: BoqSummaryRow[]; outsideBoqPackages: OutsideBoqPackageRow[]; hasMoney: boolean } {
  let headerIdx = -1;
  let rateSftCol = -1;
  let quotedAmtCol = -1;
  let rcAmtCol = -1;
  let taxCol = -1;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const norm = normalizeAlpha(row[c]);
      if (norm === 'ratesft' || norm === 'ratepersft' || norm === 'ratepersqft' || norm === 'persft') {
        headerIdx = r;
        rateSftCol = c;
        break;
      }
    }
    if (headerIdx >= 0) break;
  }

  if (headerIdx < 0) {
    return { summary: [], outsideBoqPackages: [], hasMoney: false };
  }

  const headerRow = rows[headerIdx] ?? [];
  for (let c = 0; c < headerRow.length; c++) {
    const norm = normalizeAlpha(headerRow[c]);
    if (norm.includes('rcamount') || norm.includes('ratecontractamount') || norm === 'rccost') {
      rcAmtCol = c;
    } else if (
      quotedAmtCol < 0 &&
      (norm === 'amount' || norm.includes('quotedamount') || norm === 'total' || norm === 'cost')
    ) {
      quotedAmtCol = c;
    } else if (norm === 'gst' || norm === 'tax' || norm.includes('taxamount')) {
      taxCol = c;
    }
  }
  if (quotedAmtCol < 0 && rateSftCol > 0) {
    quotedAmtCol = rateSftCol - 1;
  }

  const summary: BoqSummaryRow[] = [];
  const outsideBoqPackages: OutsideBoqPackageRow[] = [];
  let hasMoney = false;
  let passedBoqSubtotal = false;

  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    if (isRowEmpty(row)) continue;
    const label = cellText(row[1]) || cellText(row[0]);
    if (!label) continue;

    const isTotalRow = /^(?:grand\s*total|boq\s*(?:sub[\s-]*)?total|sub[\s-]*total|total\b)/i.test(label);
    const quotedPaise = quotedAmtCol >= 0 ? parseMoneyToPaise(row[quotedAmtCol]) : null;
    const rcPaise = rcAmtCol >= 0 ? parseMoneyToPaise(row[rcAmtCol]) : null;
    const rateSftPaise = rateSftCol >= 0 ? parseMoneyToPaise(row[rateSftCol]) : null;
    const taxPaise = taxCol >= 0 ? parseMoneyToPaise(row[taxCol]) : null;

    if (quotedPaise !== null || rcPaise !== null || rateSftPaise !== null || taxPaise !== null) {
      hasMoney = true;
    }

    if (isTotalRow) {
      if (!passedBoqSubtotal && quotedPaise !== null && rateSftPaise !== null && rateSftPaise > 0) {
        const divisor = Math.round((quotedPaise / rateSftPaise) * 10) / 10;
        summary.push({
          label,
          quoted_amount_paise: quotedPaise,
          tax_paise: taxPaise,
          rc_amount_paise: rcPaise,
          rate_per_sft_paise: rateSftPaise,
          implied_divisor: divisor,
        });
      }
      passedBoqSubtotal = true;
      continue;
    }

    if (passedBoqSubtotal) {
      const amt = quotedPaise ?? rcPaise;
      const poTypeCode = matchOutsideBoqPoType(label);
      if (amt !== null || poTypeCode !== null) {
        outsideBoqPackages.push({
          label,
          po_type_code: poTypeCode,
          amount_paise: amt,
          tax_paise: taxPaise,
        });
      }
      continue;
    }

    if (quotedPaise !== null || rcPaise !== null) {
      const divisor =
        quotedPaise !== null && rateSftPaise !== null && rateSftPaise > 0
          ? Math.round((quotedPaise / rateSftPaise) * 10) / 10
          : null;
      if (
        divisor !== null &&
        carpetAreaSqft !== null &&
        carpetAreaSqft > 0 &&
        Math.abs(divisor - carpetAreaSqft) > 0.5
      ) {
        warnings.push({
          code: 'SUMMARY_DIVISOR_MISMATCH',
          tab: tabName,
          row_no: r + 1,
          message: `Summary row "${label}" implies carpet area ${divisor} sq.ft vs header ${carpetAreaSqft} sq.ft.`,
        });
      }
      summary.push({
        label,
        quoted_amount_paise: quotedPaise,
        tax_paise: taxPaise,
        rc_amount_paise: rcPaise,
        rate_per_sft_paise: rateSftPaise,
        implied_divisor: divisor,
      });
    }
  }

  return { summary, outsideBoqPackages, hasMoney };
}

// --- Package Tab Column Mapping & Row Parsing -------------------------------------------------

interface BoqSheetColumns {
  headerRowIdx: number;
  qcol: number;
  codeCol: number;
  titleCol: number | null;
  specCol: number | null;
  unitCol: number | null;
  quotedRateCol: number | null;
  quotedAmountCol: number | null;
  rcRateCol: number | null;
  rcAmountCol: number | null;
  taxCol: number | null;
  sizeCol: number | null;
  finishCol: number | null;
  whereToBuyCol: number | null;
  remarksCol: number | null;
  imageCol: number | null;
  packageCol: number | null;
  workCategoryCol: number | null;
  extraCols: UnmappedColumnDef[];
}

const QTY_HEADER_KEYS = new Set(['quantity', 'qty', 'totalqty', 'boqqty', 'defaultqty']);

function detectBoqSheetHeader(rows: readonly (readonly unknown[])[]): BoqSheetColumns | null {
  const maxScan = Math.min(rows.length, 20);
  let headerRowIdx = -1;
  let qcol = -1;

  for (let r = 0; r < maxScan; r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const alpha = normalizeAlpha(row[c]);
      if (QTY_HEADER_KEYS.has(alpha)) {
        headerRowIdx = r;
        qcol = c;
        break;
      }
    }
    if (headerRowIdx >= 0) break;
  }

  if (headerRowIdx < 0) return null;

  const headerRow = rows[headerRowIdx] ?? [];
  const mappedIndices = new Set<number>([qcol]);

  let codeCol = 0;
  let titleCol: number | null = null;
  let specCol: number | null = null;
  let unitCol: number | null = null;
  let quotedRateCol: number | null = null;
  let quotedAmountCol: number | null = null;
  let rcRateCol: number | null = null;
  let rcAmountCol: number | null = null;
  let taxCol: number | null = null;
  let sizeCol: number | null = null;
  let finishCol: number | null = null;
  let whereToBuyCol: number | null = null;
  let remarksCol: number | null = null;
  let imageCol: number | null = null;
  let packageCol: number | null = null;
  let workCategoryCol: number | null = null;

  for (let c = 0; c < headerRow.length; c++) {
    if (c === qcol) continue;
    const key = normalizeHeaderKey(headerRow[c]);
    const alpha = normalizeAlpha(headerRow[c]);
    if (!key) continue;

    if (
      ['code', 'itemcode', 'boqcode', 'srno', 'sno', 'slno', 'no', 'number', 'itemno'].includes(key) &&
      c <= 1
    ) {
      codeCol = c;
      mappedIndices.add(c);
    } else if (
      titleCol === null &&
      ['title', 'item', 'worktitle', 'itemname', 'particulars', 'workitem'].includes(alpha)
    ) {
      titleCol = c;
      mappedIndices.add(c);
    } else if (
      specCol === null &&
      ['specification', 'detailedspecification', 'spec', 'description', 'itemdescription', 'details'].includes(alpha)
    ) {
      specCol = c;
      mappedIndices.add(c);
    } else if (unitCol === null && ['unit', 'uom', 'units'].includes(alpha)) {
      unitCol = c;
      mappedIndices.add(c);
    } else if (
      rcRateCol === null &&
      ['rcrate', 'ratecontractrate', 'rcunitrate', 'contractrate'].includes(alpha)
    ) {
      rcRateCol = c;
      mappedIndices.add(c);
    } else if (
      rcAmountCol === null &&
      ['rcamount', 'ratecontractamount', 'rctotal', 'contractamount'].includes(alpha)
    ) {
      rcAmountCol = c;
      mappedIndices.add(c);
    } else if (
      ['ratesft', 'ratepersft', 'ratepersqft', 'persft', 'persqft', 'costpersft'].includes(alpha)
    ) {
      // Derived per-sqft display column; not an extra_fields_json column
      mappedIndices.add(c);
    } else if (
      quotedRateCol === null &&
      ['rate', 'quotedrate', 'unitprice', 'unitrate', 'price', 'vendorrate'].includes(alpha)
    ) {
      quotedRateCol = c;
      mappedIndices.add(c);
    } else if (
      quotedAmountCol === null &&
      ['amount', 'quotedamount', 'total', 'totalamount', 'lineamount', 'vendoramount'].includes(alpha)
    ) {
      quotedAmountCol = c;
      mappedIndices.add(c);
    } else if (
      taxCol === null &&
      ['gst', 'gstpercent', 'tax', 'taxbp', 'gstrate', 'taxrate'].includes(alpha)
    ) {
      taxCol = c;
      mappedIndices.add(c);
    } else if (sizeCol === null && ['size', 'sizespec', 'dimensions'].includes(alpha)) {
      sizeCol = c;
      mappedIndices.add(c);
    } else if (finishCol === null && ['finish', 'finishspec', 'finishes'].includes(alpha)) {
      finishCol = c;
      mappedIndices.add(c);
    } else if (
      whereToBuyCol === null &&
      ['wheretobuy', 'wheretobuyit', 'source', 'buyfrom', 'link', 'purchaselink'].includes(alpha)
    ) {
      whereToBuyCol = c;
      mappedIndices.add(c);
    } else if (
      remarksCol === null &&
      ['remarks', 'remark', 'notes', 'storeremarks', 'comments'].includes(alpha)
    ) {
      remarksCol = c;
      mappedIndices.add(c);
    } else if (imageCol === null && ['image', 'photo', 'picture', 'referenceimage', 'refimage'].includes(alpha)) {
      imageCol = c;
      mappedIndices.add(c);
    } else if (packageCol === null && ['package', 'packagecode', 'boqpackage'].includes(alpha)) {
      packageCol = c;
      mappedIndices.add(c);
    } else if (
      workCategoryCol === null &&
      ['workcategory', 'category', 'trade', 'subhead'].includes(alpha)
    ) {
      workCategoryCol = c;
      mappedIndices.add(c);
    }
  }
  mappedIndices.add(codeCol);

  const extraCols: UnmappedColumnDef[] = [];
  const seenExtra = new Set<string>();
  for (let c = 0; c < headerRow.length; c++) {
    if (mappedIndices.has(c)) continue;
    const header = sanitizeExtraHeader(headerRow[c]);
    if (!header || seenExtra.has(header)) continue;
    seenExtra.add(header);
    extraCols.push({ colIndex: c, header });
  }

  return {
    headerRowIdx,
    qcol,
    codeCol,
    titleCol,
    specCol,
    unitCol,
    quotedRateCol,
    quotedAmountCol,
    rcRateCol,
    rcAmountCol,
    taxCol,
    sizeCol,
    finishCol,
    whereToBuyCol,
    remarksCol,
    imageCol,
    packageCol,
    workCategoryCol,
    extraCols,
  };
}

function isTotalOrSubtotalLabel(text: string): boolean {
  return /^(?:sub[\s-]*total|grand\s*total|total\b|carried\s*over|brought\s*forward)/i.test(text.trim());
}

function isImageBearingSheet(sheetName: string): boolean {
  const norm = normalizeAlpha(sheetName);
  return (
    norm.includes('furniture') ||
    norm.includes('signage') ||
    norm.includes('boughtout') ||
    norm.includes('bought')
  );
}

function resolvePoTypeForItem(
  tabName: string,
  workCategory: string,
  itemCode: string,
  options?: ParseBoqOptions,
): number | null {
  const normCode = normalizeItemCodeKey(itemCode);
  if (normCode && options?.itemPoTypeMap) {
    const mapped = options.itemPoTypeMap.get(normCode);
    if (mapped !== undefined && mapped !== RETIRED_DESIGN_PO_TYPE_CODE) return mapped;
  }
  if (options?.workCategoryPoMap) {
    const tabCatKey = `${tabName.trim().toLowerCase()}|${workCategory.trim().toLowerCase()}`;
    const exact = options.workCategoryPoMap.get(tabCatKey);
    if (exact !== undefined && exact !== RETIRED_DESIGN_PO_TYPE_CODE) return exact;
    const catOnly = options.workCategoryPoMap.get(workCategory.trim().toLowerCase());
    if (catOnly !== undefined && catOnly !== RETIRED_DESIGN_PO_TYPE_CODE) return catOnly;
  }
  return null;
}

function parseBoqLoadedWorkbook(wb: LoadedWorkbook, options?: ParseBoqOptions): ParseBoqOutput {
  const docKind = options?.documentKindCode ?? 9318;

  // Step A: DM-W300 Cross-store workbook check across ALL tabs before parsing any item rows
  const crossStoreRejection = checkBoqCrossStore(
    wb,
    options?.expectedStoreHint,
    options?.otherStores,
  );
  if (crossStoreRejection) {
    return crossStoreRejection;
  }

  let locationHeader: string | null = null;
  let carpetAreaSqft: number | null = null;
  let summary: BoqSummaryRow[] = [];
  let outsideBoqPackages: OutsideBoqPackageRow[] = [];
  const items: ParsedBoqItem[] = [];
  const warnings: BoqParseWarning[] = [];
  const extraColumnsOrdered: string[] = [];
  const seenExtraCols = new Set<string>();
  const newItemCodes: string[] = [];
  const seenNewItemCodes = new Set<string>();
  const knownNormalized = options?.knownItemCodes
    ? new Set(Array.from(options.knownItemCodes, (c) => normalizeItemCodeKey(c)))
    : null;

  let isPriced = false;
  let matchedDataSheets = 0;
  const unmatchedPackageSheets: SheetGrid[] = [];
  const NON_PACKAGE_META_TABS = new Set(['notes', 'terms', 'instructions', 'legend', 'cover', 'readme']);

  for (const sheet of wb.sheets) {
    const tabName = sheet.name.trim();
    const { location, carpetAreaSqft: sheetArea } = extractSheetLocationAndArea(sheet.rows);
    if (locationHeader === null && location !== null) locationHeader = location;
    if (carpetAreaSqft === null && sheetArea !== null) carpetAreaSqft = sheetArea;

    if (tabName.toLowerCase() === 'summary') {
      const parsedSummary = parseSummarySheet(sheet.rows, carpetAreaSqft, warnings, tabName);
      summary = parsedSummary.summary;
      outsideBoqPackages = parsedSummary.outsideBoqPackages;
      if (parsedSummary.hasMoney) isPriced = true;
      continue;
    }

    const cols = detectBoqSheetHeader(sheet.rows);
    if (!cols) {
      const nonEmptyRowCount = sheet.rows.filter((r) => !isRowEmpty(r)).length;
      if (nonEmptyRowCount >= 2 && !NON_PACKAGE_META_TABS.has(tabName.toLowerCase())) {
        unmatchedPackageSheets.push(sheet);
      }
      continue;
    }
    matchedDataSheets++;

    for (const ec of cols.extraCols) {
      if (!seenExtraCols.has(ec.header)) {
        seenExtraCols.add(ec.header);
        extraColumnsOrdered.push(ec.header);
      }
    }

    if (wb.format === 'xls' && isImageBearingSheet(tabName) && cols.imageCol !== null) {
      warnings.push({
        code: 'XLS_ROW_IMAGES_UNSUPPORTED',
        tab: tabName,
        message:
          'Save this workbook as .xlsx so Tvastar keeps the Furniture, Signage, and Bought-out row photos.',
      });
    }

    const extraColIndices = new Set(cols.extraCols.map((ec) => ec.colIndex));
    let currentWorkCategory = tabName;

    for (let r = cols.headerRowIdx + 1; r < sheet.rows.length; r++) {
      const row = sheet.rows[r] ?? [];
      if (isRowEmpty(row)) continue;

      const rowNo = r + 1;
      const firstCell = cellText(row[cols.codeCol]);
      const secondCell = cellText(row[cols.codeCol + 1]);

      if (isTotalOrSubtotalLabel(firstCell) || isTotalOrSubtotalLabel(secondCell)) {
        continue;
      }

      // Ported boqcheck/boq.py shifted unit/quantity detection across all 14 canonical units
      let unitIdx: number | null = null;
      if (cols.unitCol !== null && normalizeUnit(row[cols.unitCol]) !== null) {
        unitIdx = cols.unitCol;
      } else {
        for (let c = 2; c < row.length; c++) {
          if (extraColIndices.has(c)) continue;
          if (c === cols.remarksCol || c === cols.whereToBuyCol) continue;
          if (typeof row[c] === 'string' && normalizeUnit(row[c]) !== null) {
            unitIdx = c;
            break;
          }
        }
      }

      let qtyIdx: number | null = null;
      if (unitIdx !== null) {
        if (unitIdx - 1 >= 0 && parseQuantityDecimal(row[unitIdx - 1]) !== null) {
          qtyIdx = unitIdx - 1;
        } else if (unitIdx + 1 < row.length && parseQuantityDecimal(row[unitIdx + 1]) !== null) {
          qtyIdx = unitIdx + 1;
        } else if (parseQuantityDecimal(row[cols.qcol]) !== null) {
          qtyIdx = cols.qcol;
        }
      } else if (parseQuantityDecimal(row[cols.qcol]) !== null) {
        qtyIdx = cols.qcol;
      }

      if (qtyIdx === null) {
        // Section / work-category header row
        const sectionLabel = firstCell && secondCell ? `${firstCell} ${secondCell}` : firstCell || secondCell;
        if (sectionLabel && !isTotalOrSubtotalLabel(sectionLabel)) {
          currentWorkCategory = sectionLabel.replace(/\s+/g, ' ').trim();
        }
        continue;
      }

      const qtyDecimal = parseQuantityDecimal(row[qtyIdx]);
      if (qtyDecimal === null) continue;

      const cut = unitIdx !== null ? Math.min(unitIdx, qtyIdx) : qtyIdx;
      const last = unitIdx !== null ? Math.max(unitIdx, qtyIdx) : qtyIdx;

      const code = firstCell;
      let title = cols.titleCol !== null ? cellText(row[cols.titleCol]).replace(/\s+/g, ' ') : '';
      let spec = cols.specCol !== null ? cellText(row[cols.specCol]).replace(/\s+/g, ' ') : '';

      if (!title && !spec) {
        const texts: string[] = [];
        for (let c = 1; c < cut; c++) {
          if (
            c === cols.sizeCol ||
            c === cols.finishCol ||
            c === cols.imageCol ||
            c === cols.packageCol ||
            c === cols.workCategoryCol ||
            extraColIndices.has(c)
          ) {
            continue;
          }
          const t = cellText(row[c]).replace(/\s+/g, ' ');
          if (t) texts.push(t);
        }
        title = texts[0] ?? '';
        spec = texts.slice(1).join(' ');
      } else if (!title && spec) {
        title = spec;
        spec = '';
      }

      if (!code && !title && !spec) continue;

      const rowWarnings: string[] = [];
      const unitInfo = unitIdx !== null ? normalizeUnit(row[unitIdx]) : null;
      if (!unitInfo) {
        rowWarnings.push('UNKNOWN_UNIT');
        warnings.push({
          code: 'UNKNOWN_UNIT',
          tab: tabName,
          row_no: rowNo,
          message: `Row ${rowNo} on "${tabName}" has missing or unrecognized unit.`,
        });
      }

      const rowWorkCategory =
        (cols.workCategoryCol !== null ? cellText(row[cols.workCategoryCol]) : '') || currentWorkCategory;
      const explicitPkg = cols.packageCol !== null ? row[cols.packageCol] : tabName;
      const packageCode = resolveBoqPackageCode(explicitPkg, rowWorkCategory);
      if (packageCode === null) {
        rowWarnings.push('UNKNOWN_PACKAGE');
        warnings.push({
          code: 'UNKNOWN_PACKAGE',
          tab: tabName,
          row_no: rowNo,
          message: `Row ${rowNo} on "${tabName}" could not be mapped to package_code 9151..9159.`,
        });
      }

      const quotedRateCell =
        cols.quotedRateCol !== null ? row[cols.quotedRateCol] : row[last + 1];
      const quotedAmountCell =
        cols.quotedAmountCol !== null ? row[cols.quotedAmountCol] : row[last + 2];
      const rcRateCell = cols.rcRateCol !== null ? row[cols.rcRateCol] : null;
      const rcAmountCell = cols.rcAmountCol !== null ? row[cols.rcAmountCol] : null;

      const quotedRatePaise = parseMoneyToPaise(quotedRateCell);
      const quotedAmountPaise = parseMoneyToPaise(quotedAmountCell);
      const rcRatePaise = parseMoneyToPaise(rcRateCell);
      const rcAmountPaise = parseMoneyToPaise(rcAmountCell);
      const taxBp = cols.taxCol !== null ? parseTaxBp(row[cols.taxCol]) : null;

      if (
        quotedRatePaise !== null ||
        quotedAmountPaise !== null ||
        rcRatePaise !== null ||
        rcAmountPaise !== null
      ) {
        isPriced = true;
      }

      const isExplicitNoRc =
        /^no\s*rc$/i.test(cellText(rcRateCell)) || /^no\s*rc$/i.test(cellText(rcAmountCell));
      const isNoRc =
        isExplicitNoRc ||
        (cols.rcRateCol !== null && rcRatePaise === null && Number(qtyDecimal) > 0);

      if (quotedRatePaise !== null && quotedAmountPaise !== null) {
        const calc = multiplyQtyRatePaise(qtyDecimal, quotedRatePaise);
        if (Math.abs(calc - quotedAmountPaise) > 100) {
          rowWarnings.push('LINE_ARITHMETIC_MISMATCH');
          warnings.push({
            code: 'LINE_ARITHMETIC_MISMATCH',
            tab: tabName,
            row_no: rowNo,
            message: `Row ${rowNo} on "${tabName}": qty * quoted_rate (${calc} paise) differs from quoted_amount (${quotedAmountPaise} paise).`,
          });
        }
      }

      if (rcRatePaise !== null && rcAmountPaise !== null) {
        const calcRc = multiplyQtyRatePaise(qtyDecimal, rcRatePaise);
        if (Math.abs(calcRc - rcAmountPaise) > 100) {
          rowWarnings.push('RC_ARITHMETIC_MISMATCH');
          warnings.push({
            code: 'RC_ARITHMETIC_MISMATCH',
            tab: tabName,
            row_no: rowNo,
            message: `Row ${rowNo} on "${tabName}": qty * rc_rate (${calcRc} paise) differs from rc_amount (${rcAmountPaise} paise).`,
          });
        }
      }

      let remarks: string | null = null;
      if (cols.remarksCol !== null) {
        const rm = cellText(row[cols.remarksCol]).replace(/\s+/g, ' ');
        remarks = rm || null;
      } else {
        const trailing: string[] = [];
        for (let c = last + 3; c < row.length; c++) {
          if (
            extraColIndices.has(c) ||
            c === cols.rcRateCol ||
            c === cols.rcAmountCol ||
            c === cols.whereToBuyCol
          ) {
            continue;
          }
          const t = cellText(row[c]).replace(/\s+/g, ' ');
          if (t && parseMoneyToPaise(t) === null) trailing.push(t);
        }
        remarks = trailing.length > 0 ? trailing.join(' | ') : null;
      }

      const sizeSpec = cols.sizeCol !== null ? cellText(row[cols.sizeCol]) || null : null;
      const finishSpec = cols.finishCol !== null ? cellText(row[cols.finishCol]) || null : null;
      const whereToBuy = cols.whereToBuyCol !== null ? cellText(row[cols.whereToBuyCol]) || null : null;

      // DM-W457: Flag unknown item_codes for 1-tap auto-upsert into item_catalogue (never reject)
      let isNewCatalogueItem = false;
      const normCode = normalizeItemCodeKey(code);
      if (knownNormalized && normCode.length > 0 && !knownNormalized.has(normCode)) {
        isNewCatalogueItem = true;
        if (!seenNewItemCodes.has(normCode)) {
          seenNewItemCodes.add(normCode);
          newItemCodes.push(code);
        }
      }

      const extraFieldsJson = extractExtraFields(row, cols.extraCols);

      items.push({
        tab: tabName,
        row_no: rowNo,
        package_code: packageCode,
        work_category: rowWorkCategory,
        code,
        is_new_catalogue_item: isNewCatalogueItem,
        title,
        specification: spec,
        size_spec: sizeSpec,
        finish_spec: finishSpec,
        where_to_buy: whereToBuy,
        unit: unitInfo?.unit ?? '',
        schema_unit: unitInfo?.schemaUnit ?? '',
        unit_code: unitInfo?.unitCode ?? null,
        quantity: qtyDecimal,
        quoted_rate_paise: quotedRatePaise,
        quoted_amount_paise: quotedAmountPaise,
        tax_bp: taxBp,
        rc_rate_paise: rcRatePaise,
        rc_amount_paise: rcAmountPaise,
        is_no_rc: isNoRc,
        po_type_code: resolvePoTypeForItem(tabName, rowWorkCategory, code, options),
        store_remarks: remarks,
        extra_fields_json: extraFieldsJson,
        warnings: rowWarnings,
      });
    }
  }

  // DM-W457: Unrecognized sheet headers on ANY non-empty package tab -> return Haiku 9820 layout-fallback signal instead of silently dropping tabs
  if (matchedDataSheets === 0 || unmatchedPackageSheets.length > 0) {
    const preferred =
      unmatchedPackageSheets[0] ??
      wb.sheets.find((s) => s.name.trim().toLowerCase() !== 'summary' && s.rows.length > 0);
    const reason =
      unmatchedPackageSheets.length > 0
        ? `Worksheet(s) [${unmatchedPackageSheets.map((s) => s.name).join(', ')}] did not match deterministic BOQ headers (layout_unmatched).`
        : 'No BOQ worksheet matched known deterministic quantity/unit/item headers.';
    return buildAiLayoutFallback(wb, reason, preferred);
  }

  if (options?.expectUnpriced && isPriced) {
    warnings.push({
      code: 'PRICED_CELLS_IN_UNPRICED_BOQ',
      tab: 'Workbook',
      message: 'Unpriced Ch 2 BOQ contains populated rate or amount cells.',
    });
  }

  const effectiveArea = options?.storeCarpetAreaSqft ?? carpetAreaSqft;

  return {
    status: 'parsed',
    schema_version: 1,
    parserKindCode: PARSER_KIND_DETERMINISTIC,
    documentKindCode: docKind,
    workbook_format: wb.format,
    layout_mapped_by_ai: false,
    is_priced: isPriced,
    currency_code: 'INR',
    location_header: locationHeader,
    carpet_area_sqft: carpetAreaSqft,
    started_from_sqft: resolveNearestTemplateSqft(effectiveArea),
    extra_columns: extraColumnsOrdered,
    newItemCodes,
    summary,
    outside_boq_packages: outsideBoqPackages,
    items,
    warnings,
  };
}

/** Deterministic-first BOQ workbook parser (`.xlsx`, `.xls`, `.csv`). */
export function parseBoqWorkbook(input: BinaryInput, options?: ParseBoqOptions): ParseBoqOutput {
  const wb = readWorkbook(input, options?.filename);
  return parseBoqLoadedWorkbook(wb, options);
}

/** Async BOQ workbook parser that also attaches anchored `.xlsx` row images via `exceljs`. */
export async function parseBoqWorkbookWithImages(
  input: BinaryInput,
  options?: ParseBoqOptions,
): Promise<ParseBoqOutput> {
  const result = parseBoqWorkbook(input, options);
  if (result.status !== 'parsed' || result.workbook_format !== 'xlsx') {
    return result;
  }
  const images = await extractXlsxRowImages(input);
  for (const img of images) {
    const sheetName = img.sheetName.trim();
    const match =
      result.items.find((it) => it.tab === sheetName && it.row_no === img.rowNo && !it.embedded_image) ??
      result.items.find(
        (it) => it.tab === sheetName && Math.abs(it.row_no - img.rowNo) <= 1 && !it.embedded_image,
      );
    if (match) {
      match.embedded_image = img;
    }
  }
  return result;
}
