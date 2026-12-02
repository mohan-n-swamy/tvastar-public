// packages/core/src/parsers/workbook.ts
// Shared workbook reader (.xlsx/.xls/.csv), canonical unit & package maps,
// integer BigInt paise conversion (E3, A1), extra_fields_json capture (DM-W458),
// and Haiku 9820 layout-fallback contract + deterministic applyMappedColumns (DM-W457).
// Zero node:fs, database, or HTTP framework imports.

import * as XLSX from 'xlsx';
import type { ExtraFieldsMap } from '../api/envelope.js';
import { sniffMime, validateDocumentFile, type BinaryInput } from '../files/validate.js';

const xlsxLib: typeof XLSX = (XLSX as unknown as { default?: typeof XLSX }).default ?? XLSX;

export type ExtraFieldScalar = string | number | boolean | null;
export type { BinaryInput, ExtraFieldsMap };
export type WorkbookFormat = 'xlsx' | 'xls' | 'csv';

export interface ParseFieldError {
  field: string;
  reason: string;
  row?: number;
}

export interface AiLayoutFallbackResult {
  status: 'needs_ai_layout_fallback';
  parserKindCode: 9820;
  featureKindCode: 9858;
  workbookFormat: WorkbookFormat;
  sheetNames: string[];
  rawGrid: string[][];
  sheetGrids: Record<string, string[][]>;
  reason: string;
}

export interface SheetGrid {
  name: string;
  rows: unknown[][];
}

export interface LoadedWorkbook {
  format: WorkbookFormat;
  sheetNames: string[];
  sheets: SheetGrid[];
}

export interface ExtractedRowImage {
  sheetName: string;
  rowNo: number;
  colNo: number;
  extension: string;
  bytes: Uint8Array;
}

export type UnitCode =
  | 9161
  | 9162
  | 9163
  | 9164
  | 9165
  | 9166
  | 9167
  | 9168
  | 9169
  | 9170
  | 9171
  | 9172
  | 9173
  | 9174;

export interface CanonicalUnitInfo {
  unitCode: UnitCode;
  /** Display alias from 10-schema.sql state_codes (e.g. 'Sq.ft', 'Nos'). */
  unit: string;
  /** Schema canonical spelling from item_catalogue.unit (e.g. 'sqft', 'nos'). */
  schemaUnit: string;
}

export type BoqPackageCode = 9151 | 9152 | 9153 | 9154 | 9155 | 9156 | 9157 | 9158 | 9159;

export const PARSER_KIND_DETERMINISTIC = 9810 as const;
export const PARSER_KIND_HAIKU_FALLBACK = 9820 as const;
export const AI_FEATURE_EXCEL_LAYOUT_FALLBACK = 9858 as const;
export const RETIRED_DESIGN_PO_TYPE_CODE = 9112 as const;

const FORBIDDEN_EXTRA_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export const MAX_EXTRA_COLUMNS = 64;
export const MAX_EXTRA_FIELDS_BYTES = 16 * 1024;

const DECIMAL_PLAIN_RE = /^([+-]?)(\d*)(?:\.(\d*))?$/;
const TEN = 10n;

function pow10(exp: number): bigint {
  return TEN ** BigInt(exp);
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n;
  const magnitude = negative ? -numerator : numerator;
  const rounded = (2n * magnitude + denominator) / (2n * denominator);
  return negative ? -rounded : rounded;
}

export function toUint8Array(input: BinaryInput): Uint8Array {
  if (input instanceof Uint8Array) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  return new Uint8Array(input);
}

export function detectWorkbookFormat(input: BinaryInput, filename?: string): WorkbookFormat {
  const u8 = toUint8Array(input);
  if (u8.length >= 4 && u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04) {
    return 'xlsx';
  }
  if (
    u8.length >= 8 &&
    u8[0] === 0xd0 &&
    u8[1] === 0xcf &&
    u8[2] === 0x11 &&
    u8[3] === 0xe0 &&
    u8[4] === 0xa1 &&
    u8[5] === 0xb1 &&
    u8[6] === 0x1a &&
    u8[7] === 0xe1
  ) {
    return 'xls';
  }
  const lower = filename?.trim().toLowerCase() ?? '';
  if (lower.endsWith('.xlsx')) return 'xlsx';
  if (lower.endsWith('.xls')) return 'xls';
  return 'csv';
}

export function readWorkbook(input: BinaryInput, filename?: string): LoadedWorkbook {
  const u8 = toUint8Array(input);
  const format = detectWorkbookFormat(u8, filename);
  let wb: XLSX.WorkBook;
  if (format === 'csv') {
    const rawText = new TextDecoder('utf-8')
      .decode(u8)
      .replace(/^\uFEFF/, '')
      .replace(/^(?:#\s*TVASTAR RECEIVED:[^\r\n]*\r?\n)+/i, '');
    wb = xlsxLib.read(rawText, { type: 'string', raw: true });
  } else {
    wb = xlsxLib.read(u8, { type: 'array', raw: true });
  }
  const nonReceiptNames = wb.SheetNames.filter(
    (name: string) => name.trim().toLowerCase() !== 'tvastar receipt',
  );
  const activeNames = nonReceiptNames.length > 0 ? nonReceiptNames : wb.SheetNames;
  const sheets: SheetGrid[] = activeNames.map((name: string) => {
    const ws = wb.Sheets[name];
    const rows = ws
      ? xlsxLib.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null })
      : [];
    return { name, rows };
  });
  return { format, sheetNames: [...activeNames], sheets };
}

/** Strip EXIF/IPTC/comment/text metadata segments in memory for JPEG and PNG embedded images (E19, §5.3). */
function stripEmbeddedImageMetadata(bytes: Uint8Array, mime: 'image/jpeg' | 'image/png'): Uint8Array {
  if (mime === 'image/jpeg' && bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    const chunks: Uint8Array[] = [bytes.subarray(0, 2)];
    let offset = 2;
    while (offset + 1 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        chunks.push(bytes.subarray(offset));
        break;
      }
      const marker = bytes[offset + 1]!;
      if (marker === 0xda || marker === 0xd9) {
        chunks.push(bytes.subarray(offset));
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        chunks.push(bytes.subarray(offset, offset + 2));
        offset += 2;
        continue;
      }
      if (offset + 4 > bytes.length) break;
      const segLen = ((bytes[offset + 2]! << 8) | bytes[offset + 3]!) + 2;
      if (offset + segLen > bytes.length) break;
      // Strip APP1..APP15 (0xe1..0xef) and COM (0xfe); keep APP0 JFIF (0xe0) and quantization/SOF/DHT
      const isStrippable = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
      if (!isStrippable) {
        chunks.push(bytes.subarray(offset, offset + segLen));
      }
      offset += segLen;
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }

  if (mime === 'image/png' && bytes.length >= 8) {
    const chunks: Uint8Array[] = [bytes.subarray(0, 8)];
    let offset = 8;
    const stripTypes = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);
    while (offset + 12 <= bytes.length) {
      const len =
        ((bytes[offset]! << 24) >>> 0) +
        (bytes[offset + 1]! << 16) +
        (bytes[offset + 2]! << 8) +
        bytes[offset + 3]!;
      const totalChunk = 12 + len;
      if (offset + totalChunk > bytes.length) break;
      const type = String.fromCharCode(
        bytes[offset + 4]!,
        bytes[offset + 5]!,
        bytes[offset + 6]!,
        bytes[offset + 7]!,
      );
      if (!stripTypes.has(type)) {
        chunks.push(bytes.subarray(offset, offset + totalChunk));
      }
      offset += totalChunk;
      if (type === 'IEND') break;
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }

  return bytes;
}

/** Extract, structurally validate (§5.3), and EXIF-strip anchored images from an `.xlsx` workbook via exceljs. */
export async function extractXlsxRowImages(input: BinaryInput): Promise<ExtractedRowImage[]> {
  const u8 = toUint8Array(input);
  if (detectWorkbookFormat(u8) !== 'xlsx') return [];

  const excelPkg = 'exceljs';
  const excelMod = (await import(/* @vite-ignore */ excelPkg)) as {
    default?: typeof import('exceljs');
    Workbook?: typeof import('exceljs').Workbook;
  };
  const WorkbookCtor = excelMod.default?.Workbook ?? excelMod.Workbook;
  if (!WorkbookCtor) return [];
  const wb = new WorkbookCtor();
  const buf = Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength);
  await wb.xlsx.load(buf as unknown as ArrayBuffer);

  const extracted: ExtractedRowImage[] = [];
  wb.eachSheet((ws: import('exceljs').Worksheet) => {
    for (const image of ws.getImages()) {
      const media = wb.getImage(Number(image.imageId));
      if (!media || !media.buffer) continue;
      const rawBuf = media.buffer as Uint8Array | ArrayBuffer | Buffer;
      const rawBytes = toUint8Array(rawBuf);
      const sniffed = sniffMime(rawBytes);
      if (sniffed !== 'image/png' && sniffed !== 'image/jpeg') continue;
      const validated = validateDocumentFile(rawBytes, {
        allowedMimes: ['image/png', 'image/jpeg'],
      });
      if (!validated.ok) continue;
      const cleanBytes = stripEmbeddedImageMetadata(rawBytes, sniffed);
      const rowNo = Math.floor(image.range.tl.nativeRow) + 1;
      const colNo = Math.floor(image.range.tl.nativeCol) + 1;
      extracted.push({
        sheetName: ws.name,
        rowNo,
        colNo,
        extension: sniffed === 'image/png' ? 'png' : 'jpeg',
        bytes: cleanBytes,
      });
    }
  });
  return extracted;
}

export function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value).trim();
}

export function normalizeAlpha(raw: unknown): string {
  return cellText(raw).toLowerCase().replace(/[^a-z]/g, '');
}

export function normalizeHeaderKey(raw: unknown): string {
  return cellText(raw).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export function normalizeItemCodeKey(code: string): string {
  return code.trim().toLowerCase();
}

export function isRowEmpty(row: readonly unknown[]): boolean {
  for (let i = 0; i < row.length; i++) {
    if (cellText(row[i]).length > 0) return false;
  }
  return true;
}

export function toStringGrid(rows: readonly (readonly unknown[])[], maxRows = 200): string[][] {
  const out: string[][] = [];
  const limit = Math.min(rows.length, maxRows);
  for (let r = 0; r < limit; r++) {
    const row = rows[r] ?? [];
    const mapped = row.map((cell) => cellText(cell));
    let lastNonEmpty = mapped.length - 1;
    while (lastNonEmpty >= 0 && mapped[lastNonEmpty] === '') lastNonEmpty--;
    out.push(mapped.slice(0, lastNonEmpty + 1));
  }
  while (out.length > 0 && (out[out.length - 1]?.length ?? 0) === 0) {
    out.pop();
  }
  return out;
}

export function buildAiLayoutFallback(
  wb: LoadedWorkbook,
  reason: string,
  preferredSheet?: SheetGrid,
): AiLayoutFallbackResult {
  const sourceSheet = preferredSheet ?? wb.sheets.find((s) => s.rows.length > 0) ?? wb.sheets[0];
  const sheetGrids: Record<string, string[][]> = {};
  for (const s of wb.sheets) {
    const grid = toStringGrid(s.rows);
    if (grid.length > 0) {
      sheetGrids[s.name] = grid;
    }
  }
  return {
    status: 'needs_ai_layout_fallback',
    parserKindCode: PARSER_KIND_HAIKU_FALLBACK,
    featureKindCode: AI_FEATURE_EXCEL_LAYOUT_FALLBACK,
    workbookFormat: wb.format,
    sheetNames: [...wb.sheetNames],
    rawGrid: sourceSheet ? toStringGrid(sourceSheet.rows) : [],
    sheetGrids,
    reason,
  };
}

// --- Canonical Units (9161..9174, 10-schema.sql L5616-5629) -----------------------------------

const UNIT_DEFS: ReadonlyArray<{
  info: CanonicalUnitInfo;
  aliases: readonly string[];
}> = [
  {
    info: { unitCode: 9161, unit: 'Sq.ft', schemaUnit: 'sqft' },
    aliases: ['sqft', 'sft', 'sqfeet', 'squareft', 'squarefeet', 'sf'],
  },
  {
    info: { unitCode: 9162, unit: 'Rft', schemaUnit: 'rft' },
    aliases: ['rft', 'runningft', 'runningfeet', 'runft'],
  },
  {
    info: { unitCode: 9163, unit: 'Nos', schemaUnit: 'nos' },
    aliases: ['nos', 'no', 'number', 'numbers', 'pcs', 'pc', 'piece', 'pieces'],
  },
  {
    info: { unitCode: 9164, unit: 'LS', schemaUnit: 'ls' },
    aliases: ['ls', 'lumpsum', 'lumsum'],
  },
  {
    info: { unitCode: 9165, unit: 'Lot', schemaUnit: 'lot' },
    aliases: ['lot', 'lots'],
  },
  {
    info: { unitCode: 9166, unit: 'Set', schemaUnit: 'set' },
    aliases: ['set', 'sets'],
  },
  {
    info: { unitCode: 9167, unit: 'Kg', schemaUnit: 'kg' },
    aliases: ['kg', 'kgs', 'kilogram', 'kilograms'],
  },
  {
    info: { unitCode: 9168, unit: 'Cu.ft', schemaUnit: 'cuft' },
    aliases: ['cuft', 'cft', 'cubicft', 'cubicfeet'],
  },
  {
    info: { unitCode: 9169, unit: 'Points', schemaUnit: 'points' },
    aliases: ['point', 'points', 'pt', 'pts'],
  },
  {
    info: { unitCode: 9170, unit: 'Days', schemaUnit: 'days' },
    aliases: ['day', 'days', 'manday', 'mandays'],
  },
  {
    info: { unitCode: 9171, unit: 'Sq.m', schemaUnit: 'sqm' },
    aliases: ['sqm', 'sqmt', 'sqmtr', 'sqmeter', 'sqmetre', 'squaremeter', 'squaremetre'],
  },
  {
    info: { unitCode: 9172, unit: 'Rmt', schemaUnit: 'rmt' },
    aliases: ['rmt', 'rmts', 'rm', 'mtr', 'mtrs', 'm', 'meter', 'meters', 'metre', 'metres', 'runningmtr', 'runningmeter', 'runningmetre'],
  },
  {
    info: { unitCode: 9173, unit: 'Pair', schemaUnit: 'pair' },
    aliases: ['pair', 'pairs'],
  },
  {
    info: { unitCode: 9174, unit: 'Each', schemaUnit: 'each' },
    aliases: ['each', 'ea'],
  },
];

const UNIT_LOOKUP = new Map<string, CanonicalUnitInfo>();
export const UNIT_CODE_MAP: ReadonlyMap<UnitCode, CanonicalUnitInfo> = new Map(
  UNIT_DEFS.map((d) => [d.info.unitCode, d.info]),
);

for (const def of UNIT_DEFS) {
  for (const alias of def.aliases) {
    UNIT_LOOKUP.set(alias, def.info);
  }
}

export function normalizeUnit(raw: unknown): CanonicalUnitInfo | null {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return UNIT_CODE_MAP.get(raw as UnitCode) ?? null;
  }
  const text = cellText(raw);
  if (!text) return null;
  if (/^91(?:6[1-9]|7[0-4])$/.test(text)) {
    return UNIT_CODE_MAP.get(Number(text) as UnitCode) ?? null;
  }
  const key = text.toLowerCase().replace(/[^a-z]/g, '');
  if (!key) return null;
  return UNIT_LOOKUP.get(key) ?? null;
}

// --- Canonical BOQ Package Mapping (9151..9159, 10-schema.sql L5607-5615) ---------------------

const PACKAGE_MATCHERS: ReadonlyArray<{ code: BoqPackageCode; keywords: readonly string[] }> = [
  { code: 9159, keywords: ['washroom', 'toilet', 'restroom'] },
  { code: 9158, keywords: ['services', 'mep'] },
  { code: 9157, keywords: ['boughtout', 'bought'] },
  { code: 9156, keywords: ['furniture', 'fixtures'] },
  { code: 9155, keywords: ['signage', 'branding', 'communication', 'vm'] },
  { code: 9154, keywords: ['hvac', 'airconditioning'] },
  { code: 9153, keywords: ['plumbing', 'sanitary'] },
  { code: 9152, keywords: ['electrical', 'lighting'] },
  { code: 9151, keywords: ['civil', 'interior', 'interiors'] },
];

export function resolveBoqPackageCode(
  tabOrLabel: unknown,
  workCategory?: string,
): BoqPackageCode | null {
  if (typeof tabOrLabel === 'number' && Number.isInteger(tabOrLabel)) {
    if (tabOrLabel >= 9151 && tabOrLabel <= 9159) return tabOrLabel as BoqPackageCode;
  }
  const rawStr = cellText(tabOrLabel);
  if (/^915[1-9]$/.test(rawStr)) return Number(rawStr) as BoqPackageCode;

  const candidates = [rawStr, workCategory ?? ''].filter((s) => s.length > 0);
  for (const candidate of candidates) {
    const norm = candidate.toLowerCase().replace(/[^a-z]/g, '');
    if (!norm) continue;
    if (norm === 'ac') return 9154;
    for (const matcher of PACKAGE_MATCHERS) {
      for (const kw of matcher.keywords) {
        if (norm === kw || norm.includes(kw)) {
          return matcher.code;
        }
      }
    }
  }
  return null;
}

// --- Pure BigInt Paise & Exact Decimal Parsing (E3, A1) ---------------------------------------

function cleanNumericString(raw: unknown): string | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    const text = String(raw);
    if (/[eE]/.test(text)) return null;
    return text;
  }
  if (typeof raw !== 'string') return null;
  let text = raw.trim();
  if (!text) return null;
  // Strip Indian currency prefixes and grouping commas
  text = text.replace(/^(?:₹|rs\.?|inr)\s*/i, '').replace(/,/g, '').trim();
  if (!text || text === '-' || /^no\s*rc$/i.test(text) || /^n\/?a$/i.test(text)) return null;
  if (!DECIMAL_PLAIN_RE.test(text)) return null;
  return text;
}

/** Convert rupees cell to exact signed BigInt paise (half-up rounding, zero float math). */
export function parseMoneyToPaiseBigInt(raw: unknown): bigint | null {
  const cleaned = cleanNumericString(raw);
  if (cleaned === null) return null;
  const match = DECIMAL_PLAIN_RE.exec(cleaned);
  if (!match) return null;
  const sign = match[1] ?? '';
  const whole = match[2] ?? '';
  const frac = match[3] ?? '';
  if (whole.length === 0 && frac.length === 0) return null;
  const units = BigInt(`${whole}${frac}` || '0');
  const scale = frac.length;
  const paise = scale <= 2 ? units * pow10(2 - scale) : divRoundHalfUp(units, pow10(scale - 2));
  return sign === '-' && paise !== 0n ? -paise : paise;
}

/** Convert rupees cell to JSON-safe integer paise (`Number.isSafeInteger`), or null. */
export function parseMoneyToPaise(raw: unknown): number | null {
  const bi = parseMoneyToPaiseBigInt(raw);
  if (bi === null) return null;
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('workbook: paise amount exceeds safe JSON integer range');
  }
  return Number(bi);
}

/** Parse quantity into exact decimal string (up to 3 decimal places, zero float math). */
export function parseQuantityDecimal(raw: unknown): string | null {
  const cleaned = cleanNumericString(raw);
  if (cleaned === null) return null;
  const match = DECIMAL_PLAIN_RE.exec(cleaned);
  if (!match) return null;
  const sign = match[1] ?? '';
  const whole = match[2] ?? '0';
  const frac = match[3] ?? '';
  if ((match[2] ?? '').length === 0 && frac.length === 0) return null;
  const scale = frac.length;
  const units = BigInt(`${whole || '0'}${frac}` || '0');
  const scaled = scale <= 3 ? units * pow10(3 - scale) : divRoundHalfUp(units, pow10(scale - 3));
  const negative = sign === '-' && scaled !== 0n;
  const intPart = scaled / 1000n;
  const fracPart = (scaled % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
  const base = fracPart.length > 0 ? `${intPart.toString()}.${fracPart}` : intPart.toString();
  return negative ? `-${base}` : base;
}

/** Deterministic BigInt line total: `round_half_up(qty * ratePaise)`. */
export function multiplyQtyRatePaise(qtyDecimal: string, ratePaise: bigint | number): number {
  const match = DECIMAL_PLAIN_RE.exec(qtyDecimal.trim());
  if (!match) {
    throw new RangeError(`workbook: invalid decimal quantity "${qtyDecimal}"`);
  }
  const sign = match[1] ?? '';
  const whole = match[2] ?? '';
  const frac = match[3] ?? '';
  const units = BigInt(`${whole || '0'}${frac}` || '0');
  const signedUnits = sign === '-' && units !== 0n ? -units : units;
  const rateBi = typeof ratePaise === 'bigint' ? ratePaise : BigInt(ratePaise);
  const total = divRoundHalfUp(signedUnits * rateBi, pow10(frac.length));
  if (total > BigInt(Number.MAX_SAFE_INTEGER) || total < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('workbook: line total paise exceeds safe JSON integer range');
  }
  return Number(total);
}

/** Parse GST rate into integer basis points (`0..2800`: `18%` / `18` / `0.18` / `1800` -> `1800`). */
export function parseTaxBp(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    if (raw === 0) return 0;
    if (raw > 0 && raw < 1) return Math.round(raw * 10_000);
    if (raw <= 100) return Math.round(raw * 100);
    if (Number.isInteger(raw) && raw <= 2800) return raw;
    return null;
  }
  const text = cellText(raw).replace(/%/g, '').trim();
  if (!text) return null;
  const cleaned = cleanNumericString(text);
  if (cleaned === null) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  const hasPercent = typeof raw === 'string' && raw.includes('%');
  if (hasPercent) return Math.round(num * 100);
  if (num === 0) return 0;
  if (num > 0 && num < 1) return Math.round(num * 10_000);
  if (num <= 100) return Math.round(num * 100);
  if (Number.isInteger(num) && num <= 2800) return num;
  return null;
}

export function parseBooleanCell(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return false;
    return null;
  }
  const norm = cellText(raw).toLowerCase();
  if (!norm) return null;
  if (['true', 'yes', 'y', '1', 'required', 'mandatory', 'active', 'hold'].includes(norm)) return true;
  if (['false', 'no', 'n', '0', 'optional', 'inactive', 'closed'].includes(norm)) return false;
  return null;
}

function isValidIsoDateParts(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

const MONTH_ABBR: Readonly<Record<string, number>> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

export function parseIsoDateCell(raw: unknown): string | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getUTCFullYear();
    const m = String(raw.getUTCMonth() + 1).padStart(2, '0');
    const day = String(raw.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 80000) {
    // Excel serial date (1900 epoch with Lotus leap-year offset)
    const utcMs = Math.round((raw - 25569) * 86_400_000);
    const d = new Date(utcMs);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  const text = cellText(raw);
  if (!text) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(text);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    return isValidIsoDateParts(y, m, d) ? `${iso[1]}-${iso[2]}-${iso[3]}` : null;
  }
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const y = Number(dmy[3]);
    if (!isValidIsoDateParts(y, m, d)) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const dMonY = /^(\d{1,2})[\s/-]([A-Za-z]{3,9})[\s/-](\d{4})$/.exec(text);
  if (dMonY) {
    const d = Number(dMonY[1]);
    const mon = MONTH_ABBR[dMonY[2]!.slice(0, 3).toLowerCase()];
    const y = Number(dMonY[3]);
    if (mon === undefined || !isValidIsoDateParts(y, mon, d)) return null;
    return `${y}-${String(mon).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return null;
}

// --- Extra Fields Capture (DM-W458, DM-W459, DM-W460) -----------------------------------------

export function sanitizeExtraHeader(raw: unknown): string | null {
  const header = cellText(raw);
  if (!header) return null;
  if (FORBIDDEN_EXTRA_KEYS.has(header)) return null;
  return header;
}

export function sanitizeExtraScalar(raw: unknown): ExtraFieldScalar | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  const s = String(raw).trim();
  return s.length > 0 ? s : undefined;
}

export interface UnmappedColumnDef {
  colIndex: number;
  header: string;
}

export function extractExtraFields(
  row: readonly unknown[],
  unmappedColumns: readonly UnmappedColumnDef[],
): ExtraFieldsMap {
  const extra: ExtraFieldsMap = {};
  let keyCount = 0;
  for (const col of unmappedColumns) {
    if (keyCount >= MAX_EXTRA_COLUMNS) break;
    if (FORBIDDEN_EXTRA_KEYS.has(col.header)) continue;
    const val = sanitizeExtraScalar(row[col.colIndex]);
    if (val === undefined) continue;
    extra[col.header] = val;
    keyCount++;
  }
  if (keyCount > 0 && Buffer.byteLength(JSON.stringify(extra), 'utf8') > MAX_EXTRA_FIELDS_BYTES) {
    // Trim keys from the tail until within 16 KiB bound (E14)
    const keys = Object.keys(extra);
    while (keys.length > 0 && Buffer.byteLength(JSON.stringify(extra), 'utf8') > MAX_EXTRA_FIELDS_BYTES) {
      const drop = keys.pop()!;
      delete extra[drop];
    }
  }
  return extra;
}

// --- Header Row Detection ---------------------------------------------------------------------

export interface HeaderMatchResult<K extends string> {
  headerRowIndex: number;
  colMap: Partial<Record<K, number>>;
  extraCols: UnmappedColumnDef[];
  extraColumns: string[];
}

export function matchHeaderRow<T extends Readonly<Record<string, readonly string[]>>>(
  rows: readonly (readonly unknown[])[],
  aliases: T,
  requiredKeys: readonly (keyof T & string)[],
  options?: { maxScanRows?: number; ignoreHeaders?: ReadonlySet<string> },
): HeaderMatchResult<keyof T & string> | null {
  type K = keyof T & string;
  const aliasToField = new Map<string, K>();
  for (const field of Object.keys(aliases) as K[]) {
    for (const alias of aliases[field]!) {
      aliasToField.set(normalizeHeaderKey(alias), field);
    }
  }

  const maxScan = Math.min(rows.length, options?.maxScanRows ?? 15);
  for (let r = 0; r < maxScan; r++) {
    const row = rows[r] ?? [];
    const colMap: Partial<Record<K, number>> = {};
    const mappedIndices = new Set<number>();

    for (let c = 0; c < row.length; c++) {
      const key = normalizeHeaderKey(row[c]);
      if (!key) continue;
      const field = aliasToField.get(key);
      if (field !== undefined && colMap[field] === undefined) {
        colMap[field] = c;
        mappedIndices.add(c);
      }
    }

    const allRequiredMatched = requiredKeys.every((k) => colMap[k] !== undefined);
    if (!allRequiredMatched) continue;

    const extraCols: UnmappedColumnDef[] = [];
    const seenExtra = new Set<string>();
    for (let c = 0; c < row.length; c++) {
      if (mappedIndices.has(c)) continue;
      const header = sanitizeExtraHeader(row[c]);
      if (!header) continue;
      if (options?.ignoreHeaders?.has(normalizeHeaderKey(header))) continue;
      if (seenExtra.has(header)) continue;
      seenExtra.add(header);
      extraCols.push({ colIndex: c, header });
    }

    return {
      headerRowIndex: r,
      colMap,
      extraCols,
      extraColumns: extraCols.map((ec) => ec.header),
    };
  }
  return null;
}

// --- Deterministic applyMappedColumns Helper for Haiku 9820 Fallback (DM-W457, A1, E3) --------

export interface ColumnMappingSpec {
  /** 0-based header row index inside rawGrid (-1 if rawGrid has no header row). */
  headerRowIndex: number;
  /** Optional explicit 0-based data start row (defaults to headerRowIndex + 1). */
  dataStartRowIndex?: number;
  /** Canonical field name -> 0-based column index in rawGrid. */
  columns: Readonly<Record<string, number>>;
  /** Canonical fields to convert from rupees string to deterministic integer paise (E3). */
  moneyFields?: readonly string[];
  /** Canonical field holding raw unit text to normalize into unit + unit_code (9161..9174). */
  unitField?: string;
  /** Canonical field holding quantity decimal. */
  quantityField?: string;
  /** Canonical money field holding unit rate (rupees -> paise) for line math check. */
  rateField?: string;
  /** Canonical money field holding line amount (rupees -> paise) to verify against qty * rate. */
  amountField?: string;
  /** Canonical field holding GST % or basis points. */
  taxBpField?: string;
  /** Canonical field holding BOQ package name/code (9151..9159). */
  packageField?: string;
  /** Optional explicit extra column map; if omitted, unmapped non-empty header cells auto-capture. */
  extraColumns?: Readonly<Record<string, number>>;
}

export interface AppliedMappedRow {
  row_no: number;
  values: Record<string, string | number | boolean | null>;
  unit?: string;
  unit_code?: UnitCode | null;
  package_code?: BoqPackageCode | null;
  quantity?: string | null;
  computed_amount_paise?: number | null;
  arithmetic_mismatch?: boolean;
  extra_fields_json: ExtraFieldsMap;
}

export interface ApplyMappedColumnsResult {
  rows: AppliedMappedRow[];
  extra_columns: string[];
  warnings: Array<{ row_no: number; code: string; message: string }>;
  field_errors: ParseFieldError[];
}

/**
 * Deterministic post-processor for Haiku `9820` (`9858`) mapped layouts (DM-W457, A1, E3).
 * Executes all canonical unit normalization (`9161..9174`), package mapping (`9151..9159`),
 * integer BigInt paise conversion, arithmetic verification, and `extra_fields_json` capture in code.
 */
export function applyMappedColumns(
  rawGrid: readonly (readonly string[])[],
  mapping: ColumnMappingSpec,
): ApplyMappedColumnsResult {
  const moneySet = new Set(mapping.moneyFields ?? []);
  if (mapping.rateField) moneySet.add(mapping.rateField);
  if (mapping.amountField) moneySet.add(mapping.amountField);

  const mappedIndices = new Set<number>(Object.values(mapping.columns));
  const extraCols: UnmappedColumnDef[] = [];
  const seenExtra = new Set<string>();

  if (mapping.extraColumns) {
    for (const [header, colIndex] of Object.entries(mapping.extraColumns)) {
      const safe = sanitizeExtraHeader(header);
      if (!safe || seenExtra.has(safe)) continue;
      seenExtra.add(safe);
      extraCols.push({ colIndex, header: safe });
    }
  } else if (mapping.headerRowIndex >= 0 && mapping.headerRowIndex < rawGrid.length) {
    const headerRow = rawGrid[mapping.headerRowIndex] ?? [];
    for (let c = 0; c < headerRow.length; c++) {
      if (mappedIndices.has(c)) continue;
      const safe = sanitizeExtraHeader(headerRow[c]);
      if (!safe || seenExtra.has(safe)) continue;
      seenExtra.add(safe);
      extraCols.push({ colIndex: c, header: safe });
    }
  }

  const startRow = mapping.dataStartRowIndex ?? Math.max(0, mapping.headerRowIndex + 1);
  const rows: AppliedMappedRow[] = [];
  const warnings: Array<{ row_no: number; code: string; message: string }> = [];
  const fieldErrors: ParseFieldError[] = [];

  for (let r = startRow; r < rawGrid.length; r++) {
    const rawRow = rawGrid[r] ?? [];
    if (isRowEmpty(rawRow)) continue;
    const rowNo = r + 1;
    const values: Record<string, string | number | boolean | null> = {};

    for (const [field, colIndex] of Object.entries(mapping.columns)) {
      const rawCell = rawRow[colIndex] ?? '';
      if (moneySet.has(field)) {
        const paise = parseMoneyToPaise(rawCell);
        values[field] = paise;
        if (cellText(rawCell).length > 0 && paise === null && !/^no\s*rc$/i.test(cellText(rawCell))) {
          fieldErrors.push({ row: rowNo, field, reason: 'invalid_money_value' });
        }
      } else if (field === mapping.taxBpField) {
        const bp = parseTaxBp(rawCell);
        values[field] = bp;
        if (cellText(rawCell).length > 0 && bp === null) {
          fieldErrors.push({ row: rowNo, field, reason: 'invalid_tax_bp' });
        }
      } else if (field === mapping.quantityField) {
        const qty = parseQuantityDecimal(rawCell);
        values[field] = qty;
        if (cellText(rawCell).length > 0 && qty === null) {
          fieldErrors.push({ row: rowNo, field, reason: 'invalid_quantity' });
        }
      } else {
        const txt = cellText(rawCell);
        values[field] = txt.length > 0 ? txt : null;
      }
    }

    const rowOut: AppliedMappedRow = {
      row_no: rowNo,
      values,
      extra_fields_json: extractExtraFields(rawRow, extraCols),
    };

    if (mapping.unitField !== undefined) {
      const unitCol = mapping.columns[mapping.unitField];
      const rawUnit = unitCol !== undefined ? rawRow[unitCol] : undefined;
      const unitInfo = normalizeUnit(rawUnit);
      if (unitInfo) {
        rowOut.unit = unitInfo.unit;
        rowOut.unit_code = unitInfo.unitCode;
        values[mapping.unitField] = unitInfo.unit;
      } else {
        rowOut.unit = cellText(rawUnit);
        rowOut.unit_code = null;
        if (cellText(rawUnit).length > 0) {
          warnings.push({
            row_no: rowNo,
            code: 'UNKNOWN_UNIT',
            message: `Unrecognized unit "${cellText(rawUnit)}" on row ${rowNo}.`,
          });
        }
      }
    }

    if (mapping.packageField !== undefined) {
      const pkgCol = mapping.columns[mapping.packageField];
      const rawPkg = pkgCol !== undefined ? rawRow[pkgCol] : undefined;
      const pkgCode = resolveBoqPackageCode(rawPkg);
      rowOut.package_code = pkgCode;
      if (pkgCode === null && cellText(rawPkg).length > 0) {
        warnings.push({
          row_no: rowNo,
          code: 'UNKNOWN_PACKAGE',
          message: `Unrecognized BOQ package "${cellText(rawPkg)}" on row ${rowNo}.`,
        });
      }
    }

    if (mapping.quantityField !== undefined) {
      const qVal = values[mapping.quantityField];
      rowOut.quantity = typeof qVal === 'string' ? qVal : null;
    }

    if (mapping.quantityField !== undefined && mapping.rateField !== undefined) {
      const qtyStr = rowOut.quantity;
      const rateVal = values[mapping.rateField];
      if (typeof qtyStr === 'string' && typeof rateVal === 'number') {
        const computed = multiplyQtyRatePaise(qtyStr, rateVal);
        rowOut.computed_amount_paise = computed;
        if (mapping.amountField !== undefined) {
          const sheetAmt = values[mapping.amountField];
          if (typeof sheetAmt === 'number' && Math.abs(computed - sheetAmt) > 100) {
            rowOut.arithmetic_mismatch = true;
            warnings.push({
              row_no: rowNo,
              code: 'LINE_ARITHMETIC_MISMATCH',
              message: `Row ${rowNo}: qty * rate (${computed} paise) differs from sheet amount (${sheetAmt} paise).`,
            });
          } else {
            rowOut.arithmetic_mismatch = false;
          }
        }
      }
    }

    rows.push(rowOut);
  }

  return {
    rows,
    extra_columns: extraCols.map((ec) => ec.header),
    warnings,
    field_errors: fieldErrors,
  };
}
