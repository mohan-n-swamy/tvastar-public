// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 013-tvastra-reports — pure, deterministic report helpers (zero I/O):
//   1. IST period resolver                  (29-reports §2.3 / §3.1; E4, DM-W310)
//   2. Threshold tone evaluator             (DM-W296: blank amber_at/red_at => null tone)
//   3. Formula-safe UTF-8 BOM CSV builder   (29-reports §2.4.2; DM-W458/459 trailing extra columns)
// Percentiles are NEVER computed here — SQL PERCENTILE_CONT only (DM-W343, A1).
import { addCalendarDays, indiaDateFromInstant, isValidIsoDate, type IsoDate } from '../india-time.js';

// ---------------------------------------------------------------------------
// 1. Period resolver
// ---------------------------------------------------------------------------

export const REPORT_PERIOD_KEYS = [
  'this_month',
  'this_quarter',
  'last_90_days',
  'ytd',
  'all_open',
  'custom',
] as const;
export type ReportPeriodKey = (typeof REPORT_PERIOD_KEYS)[number];

export const REPORT_CUSTOM_MAX_DAYS = 730;

export interface ResolvedReportPeriod {
  readonly period: ReportPeriodKey;
  /** Inclusive IST start date; null for `all_open` (no lower bound). */
  readonly from_date: IsoDate | null;
  /** Inclusive IST end date; null for `all_open` (no upper bound). */
  readonly to_date: IsoDate | null;
  readonly period_label: string;
}

export class ReportPeriodError extends Error {
  readonly field: string;
  constructor(field: string, message: string) {
    super(message);
    this.name = 'ReportPeriodError';
    this.field = field;
  }
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function ymd(date: IsoDate): { y: number; m: number; d: number } {
  return { y: Number(date.slice(0, 4)), m: Number(date.slice(5, 7)), d: Number(date.slice(8, 10)) };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function iso(y: number, m: number, d: number): IsoDate {
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
}

function lastDayOfMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function labelDate(date: IsoDate): string {
  const { y, m, d } = ymd(date);
  return `${pad2(d)} ${MONTH_ABBR[m - 1]} ${y}`;
}

function dayDiff(from: IsoDate, to: IsoDate): number {
  const a = ymd(from);
  const b = ymd(to);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

export interface ResolveReportPeriodInput {
  readonly period?: ReportPeriodKey | undefined;
  readonly from_date?: string | null | undefined;
  readonly to_date?: string | null | undefined;
  /** Instant used to derive the IST "today"; defaults to `new Date()`. */
  readonly now?: Date | undefined;
  /** Default period when `period` is omitted (progress/bottlenecks: this_quarter, payments: all_open). */
  readonly defaultPeriod?: ReportPeriodKey | undefined;
}

/**
 * Resolves a report period to inclusive IST calendar dates. Uses fixed UTC+05:30 arithmetic
 * (never host timezone, never CURRENT_DATE; zero holiday list).
 */
export function resolveReportPeriod(input: ResolveReportPeriodInput = {}): ResolvedReportPeriod {
  const period: ReportPeriodKey = input.period ?? input.defaultPeriod ?? 'this_quarter';
  const today = indiaDateFromInstant(input.now ?? new Date());
  const { y, m } = ymd(today);

  if (period !== 'custom' && (input.from_date != null || input.to_date != null)) {
    throw new ReportPeriodError('period', 'from_date/to_date are only allowed when period=custom.');
  }

  switch (period) {
    case 'this_month': {
      const from = iso(y, m, 1);
      const to = iso(y, m, lastDayOfMonth(y, m));
      return { period, from_date: from, to_date: to, period_label: `${MONTH_ABBR[m - 1]} ${y} (${labelDate(from)} to ${labelDate(to)})` };
    }
    case 'this_quarter': {
      const q = Math.floor((m - 1) / 3);
      const startMonth = q * 3 + 1;
      const endMonth = startMonth + 2;
      const from = iso(y, startMonth, 1);
      const to = iso(y, endMonth, lastDayOfMonth(y, endMonth));
      return { period, from_date: from, to_date: to, period_label: `Q${q + 1} ${y} (${labelDate(from)} to ${labelDate(to)})` };
    }
    case 'last_90_days': {
      const from = addCalendarDays(today, -89);
      return { period, from_date: from, to_date: today, period_label: `Last 90 days (${labelDate(from)} to ${labelDate(today)})` };
    }
    case 'ytd': {
      const from = iso(y, 1, 1);
      return { period, from_date: from, to_date: today, period_label: `Year to date ${y} (${labelDate(from)} to ${labelDate(today)})` };
    }
    case 'all_open':
      return { period, from_date: null, to_date: null, period_label: 'All open' };
    case 'custom': {
      const from = input.from_date;
      const to = input.to_date;
      if (from == null || to == null) {
        throw new ReportPeriodError('from_date', 'period=custom requires from_date and to_date.');
      }
      if (!isValidIsoDate(from)) throw new ReportPeriodError('from_date', 'from_date must be a valid YYYY-MM-DD date.');
      if (!isValidIsoDate(to)) throw new ReportPeriodError('to_date', 'to_date must be a valid YYYY-MM-DD date.');
      if (from > to) throw new ReportPeriodError('from_date', 'from_date must not be after to_date.');
      if (dayDiff(from, to) > REPORT_CUSTOM_MAX_DAYS) {
        throw new ReportPeriodError('to_date', `Custom range must not exceed ${REPORT_CUSTOM_MAX_DAYS} days.`);
      }
      return { period, from_date: from, to_date: to, period_label: `Custom (${labelDate(from)} to ${labelDate(to)})` };
    }
    default: {
      const never: never = period;
      throw new ReportPeriodError('period', `Unknown period ${String(never)}.`);
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Threshold tone (DM-W296)
// ---------------------------------------------------------------------------

export type ThresholdTone = 'green' | 'amber' | 'red' | null;

export interface ThresholdRow {
  readonly amber_at: number | string | null | undefined;
  readonly red_at: number | string | null | undefined;
}

function toFiniteOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Higher-is-worse tone. Returns `null` (neutral) when the threshold row is missing or when
 * `amber_at` or `red_at` is blank (DM-W296) — never invents fallback red/amber limits.
 */
export function evaluateThresholdTone(
  value: number | string | null | undefined,
  threshold: ThresholdRow | null | undefined,
): ThresholdTone {
  if (!threshold) return null;
  const v = toFiniteOrNull(value);
  const amber = toFiniteOrNull(threshold.amber_at);
  const red = toFiniteOrNull(threshold.red_at);
  if (v === null || amber === null || red === null) return null;
  if (v >= red) return 'red';
  if (v >= amber) return 'amber';
  return 'green';
}

// ---------------------------------------------------------------------------
// 3. Formula-safe CSV builder (UTF-8 BOM, CRLF)
// ---------------------------------------------------------------------------

export interface ReportCsvColumn {
  readonly key: string;
  readonly label: string;
}

export interface BuildReportCsvOptions {
  /** Row property holding the `extra_fields_json` map (default `extra_fields_json`). */
  readonly extraFieldsKey?: string;
  /** Metadata rows written above the header (Report / Data as of / Filters). */
  readonly metaRows?: ReadonlyArray<readonly string[]>;
}

const BOM = '\uFEFF';
const CRLF = '\r\n';
const FORMULA_LEAD = /^[=+\-@\t\r]/;
const FORBIDDEN_EXTRA_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

/** Prefix cells starting with `=`, `+`, `-`, `@`, TAB or CR with `'`, then RFC 4180 quote. */
export function escapeReportCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text: string;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return String(value);
  } else if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  } else if (typeof value === 'bigint') {
    return value.toString();
  } else if (value instanceof Date) {
    text = value.toISOString();
  } else if (typeof value === 'object') {
    text = JSON.stringify(value);
  } else {
    text = String(value);
  }
  if (FORMULA_LEAD.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Sorted union of non-colliding `extra_fields_json` keys across rows (DM-W458/459). */
export function collectExtraFieldKeys(
  rows: ReadonlyArray<Record<string, unknown>>,
  reservedKeys: ReadonlySet<string>,
  extraFieldsKey = 'extra_fields_json',
): string[] {
  const keys = new Set<string>();
  for (const row of rows) {
    const extra = row[extraFieldsKey];
    if (!isPlainRecord(extra)) continue;
    for (const k of Object.keys(extra)) {
      if (k.length === 0 || FORBIDDEN_EXTRA_KEYS.has(k) || reservedKeys.has(k)) continue;
      keys.add(k);
    }
  }
  return [...keys].sort();
}

/**
 * Builds a UTF-8 BOM, CRLF CSV. Fixed columns first, then sorted `extra_fields_json` keys as trailing
 * columns. Every string cell is formula-escaped. Caller decides which rows/columns it may expose
 * (commercial columns and commercial extra keys must be dropped upstream when `commercialAllowed` is false).
 */
export function buildReportCsv(
  rows: ReadonlyArray<Record<string, unknown>>,
  columns: readonly ReportCsvColumn[],
  options: BuildReportCsvOptions = {},
): { csv: string; extraKeys: string[] } {
  const extraFieldsKey = options.extraFieldsKey ?? 'extra_fields_json';
  const reserved = new Set<string>();
  for (const c of columns) {
    reserved.add(c.key);
    reserved.add(c.label);
  }
  const extraKeys = collectExtraFieldKeys(rows, reserved, extraFieldsKey);

  const lines: string[] = [];
  for (const meta of options.metaRows ?? []) {
    lines.push(meta.map((cell) => escapeReportCsvCell(cell)).join(','));
  }
  lines.push([...columns.map((c) => escapeReportCsvCell(c.label)), ...extraKeys.map((k) => escapeReportCsvCell(k))].join(','));
  for (const row of rows) {
    const extra = row[extraFieldsKey];
    const extraMap = isPlainRecord(extra) ? extra : null;
    lines.push(
      [
        ...columns.map((c) => escapeReportCsvCell(row[c.key])),
        ...extraKeys.map((k) => escapeReportCsvCell(extraMap ? extraMap[k] : null)),
      ].join(','),
    );
  }
  return { csv: BOM + lines.join(CRLF) + CRLF, extraKeys };
}

/** `tvastar-<screen>-<YYYYMMDD-HHmm>IST.csv` (IST wall clock, no host timezone). */
export function reportCsvFilename(screen: string, now: Date): string {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const stamp = `${ist.getUTCFullYear()}${pad2(ist.getUTCMonth() + 1)}${pad2(ist.getUTCDate())}-${pad2(ist.getUTCHours())}${pad2(ist.getUTCMinutes())}`;
  return `tvastar-${screen.replace(/^s_rep_/, '').replace(/[^a-z0-9]+/gi, '-')}-${stamp}IST.csv`;
}
