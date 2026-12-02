// packages/core/src/export/csv.ts
// Pure RFC4180 CSV serializer with UTF-8 BOM, CRLF line endings, spreadsheet formula-injection
// guard (=, +, -, @ when non-numeric), and automatic extra_fields_json column appending (DM-W458/459/460).
// Zero node:fs, database, HTTP framework, or DOM imports (pure ES2023).

export interface CsvColumn {
  key: string;
  label: string;
}

export interface ToCsvOptions {
  /** Automatically append keys discovered in each row's `extra_fields_json` (default: true). */
  includeExtraFields?: boolean;
  /** Property name holding extra scalar fields on each row (default: 'extra_fields_json'). */
  extraFieldsKey?: string;
  /** Optional preferred ordering for discovered extra columns. */
  extraColumnOrder?: readonly string[];
}

const BOM = '\uFEFF';
const CRLF = '\r\n';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PURE_SIGNED_NUMBER_RE = /^[+-]\d+(?:\.\d+)?$/;
const FORMULA_PREFIX_RE = /^(?:[\t\r\n]*[=+\-@])/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

/**
 * Neutralize spreadsheet formula-injection payloads starting with `=`, `+`, `-`, `@`
 * (including after leading tabs/CR) when non-numeric, then apply RFC4180 quoting.
 */
export function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  const raw = value instanceof Date ? value.toISOString() : String(value);
  let safe = raw;
  if (FORMULA_PREFIX_RE.test(raw) && !PURE_SIGNED_NUMBER_RE.test(raw)) {
    safe = `'${raw}`;
  }
  return /["\r\n,]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function getRowExtraMap(row: Record<string, unknown>, key: string): Record<string, unknown> | null {
  const candidate = row[key];
  if (isPlainRecord(candidate)) return candidate;
  if (key === 'extra_fields_json' && isPlainRecord(row['extra_fields'])) {
    return row['extra_fields'];
  }
  return null;
}

/**
 * Serialize rows to RFC4180 CSV with UTF-8 BOM, CRLF line endings, formula-injection guard,
 * and automatic column expansion for any keys present in `row.extra_fields_json`.
 */
export function toCsv(
  rows: ReadonlyArray<Record<string, unknown>>,
  columns: readonly CsvColumn[],
  options?: ToCsvOptions,
): string {
  const includeExtra = options?.includeExtraFields !== false;
  const extraKeyName = options?.extraFieldsKey ?? 'extra_fields_json';

  const existingKeys = new Set<string>();
  const existingLabels = new Set<string>();
  for (const col of columns) {
    existingKeys.add(col.key);
    existingLabels.add(col.label);
  }

  const extraKeys: string[] = [];
  const seenExtra = new Set<string>();

  if (includeExtra) {
    if (options?.extraColumnOrder) {
      for (const k of options.extraColumnOrder) {
        if (!k || FORBIDDEN_KEYS.has(k) || existingKeys.has(k) || existingLabels.has(k) || seenExtra.has(k)) {
          continue;
        }
        seenExtra.add(k);
        extraKeys.push(k);
      }
    }
    for (const row of rows) {
      const extraMap = getRowExtraMap(row, extraKeyName);
      if (!extraMap) continue;
      for (const k of Object.keys(extraMap)) {
        if (!k || FORBIDDEN_KEYS.has(k) || existingKeys.has(k) || existingLabels.has(k) || seenExtra.has(k)) {
          continue;
        }
        seenExtra.add(k);
        extraKeys.push(k);
      }
    }
  }

  const headerLine = [
    ...columns.map((c) => escapeCsvField(c.label)),
    ...extraKeys.map((k) => escapeCsvField(k)),
  ].join(',');

  const lines: string[] = [headerLine];
  for (const row of rows) {
    const extraMap = includeExtra ? getRowExtraMap(row, extraKeyName) : null;
    const baseCells = columns.map((c) => escapeCsvField(row[c.key]));
    const extraCells = extraKeys.map((k) => escapeCsvField(extraMap ? extraMap[k] : null));
    lines.push([...baseCells, ...extraCells].join(','));
  }

  return BOM + lines.join(CRLF) + CRLF;
}

/** Deterministic slugified export filename `tvastar-<slug>-YYYY-MM-DD.csv` (UTC date by default). */
export function csvFilename(page: string, now: Date = new Date()): string {
  const slug =
    page
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'export';
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `tvastar-${slug}-${y}-${m}-${d}.csv`;
}
