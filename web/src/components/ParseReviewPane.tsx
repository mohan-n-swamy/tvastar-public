// rigor: small (leaf worker under repo-root .rigor.md)
// Shared ParseReviewPane for 1-tap human confirmation of parsed uploads (place 87).
// - Side-by-side source file download link (`GET /api/v1/files/:fileId`) + parsed rows table.
// - Automatic dynamic columns for `extra_columns` & `row.extra_fields_json` / `row.extra_fields` (DM-W458/459/460).
// - `new_item_codes` badge for Lists 12 & 13 auto-upsert into `item_catalogue` (DM-W457).
// - 1-tap Confirm button + manual row fallback when `8740` or `AiPausedBanner` is active (DM-W436).

import * as React from 'react';
import {
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  indiaDateFromInstant,
  type BigIntId,
  type ExtraFieldsMap,
  type FieldError,
  type IsoDate,
  type UuidV7,
} from '@tvastar/core';
import {
  fetchFileMeta,
  getFileDownloadUrl,
  isApiClientError,
  type ManualRow,
  type ParsedDocumentPreview,
  type ParsedDocumentPreviewRow,
  type UploadedFileReceiptMeta,
} from '../api/client';
import { AiPausedBanner, isAiBudgetPausedError } from './AiPausedBanner';

export interface ParseReviewColumnDef {
  readonly key: string;
  readonly label: string;
}

export interface ParseReviewConfirmPayload {
  readonly parsed_document_id: BigIntId;
  readonly expected_version: number;
  readonly change_reason: string;
  readonly effective_from_ist: IsoDate;
  readonly allow_same_day_supersede?: boolean;
  readonly manual_rows?: readonly ManualRow[];
  readonly new_item_codes?: readonly string[];
  readonly extra_columns?: readonly string[];
}

export interface ParseReviewPaneProps {
  readonly preview: ParsedDocumentPreview | null;
  readonly sourceFilename?: string;
  readonly sourceFileUrl?: string;
  readonly secondaryFileUrl?: string | null;
  readonly canonicalColumns?: readonly ParseReviewColumnDef[];
  readonly aiBudgetPaused?: boolean;
  readonly parseError?: unknown;
  readonly confirmError?: unknown;
  readonly isOffline?: boolean;
  readonly isConfirming?: boolean;
  readonly requireSaveMeta?: boolean;
  readonly defaultChangeReason?: string;
  readonly defaultEffectiveFromIst?: IsoDate;
  readonly templateDownloadUrl?: string;
  readonly onConfirm: (payload: ParseReviewConfirmPayload) => Promise<void> | void;
  readonly onRetryParse?: () => void;
  readonly theme?: 'dark' | 'light';
}

const IGNORED_AUTO_KEYS = new Set<string>([
  'extra_fields_json',
  'extra_fields',
  'is_new_item_code',
  'is_new_catalogue_item',
  'prior_rate_paise',
  'embedded_image',
]);

function readRowExtraFields(row: ParsedDocumentPreviewRow): ExtraFieldsMap {
  const rec = row as Record<string, unknown>;
  const raw = rec['extra_fields_json'] ?? rec['extra_fields'];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const out: ExtraFieldsMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

/** Collect every dynamic extra column header from preview.extra_columns + row.extra_fields_json (DM-W458). */
export function collectDynamicExtraColumns(
  previewExtraColumns: readonly string[] | undefined,
  rows: readonly ParsedDocumentPreviewRow[],
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const col of previewExtraColumns ?? []) {
    const trimmed = col.trim();
    if (trimmed.length > 0 && !seen.has(trimmed)) {
      seen.add(trimmed);
      ordered.push(trimmed);
    }
  }

  for (const row of rows) {
    const extras = readRowExtraFields(row);
    for (const key of Object.keys(extras)) {
      const trimmed = key.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        ordered.push(trimmed);
      }
    }
  }

  return ordered;
}

function inferCanonicalColumns(rows: readonly ParsedDocumentPreviewRow[]): ParseReviewColumnDef[] {
  const seen = new Set<string>();
  const cols: ParseReviewColumnDef[] = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (IGNORED_AUTO_KEYS.has(key) || seen.has(key)) continue;
      seen.add(key);
      cols.push({ key, label: key.replace(/_/g, ' ') });
    }
  }
  return cols;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((v) => String(v)).join(', ');
  return JSON.stringify(value);
}

function parserBadgeLabel(code: number, alias: string): string {
  if (code === PARSER_KIND.DETERMINISTIC_EXCEL) return `Deterministic (${code})`;
  if (code === PARSER_KIND.BEDROCK_HAIKU) return `Haiku layout map (${code})`;
  if (code === PARSER_KIND.BEDROCK_SONNET) return `Sonnet parse (${code})`;
  return `${alias} (${code})`;
}

interface EditableManualRow {
  readonly id: string;
  readonly values: Record<string, string>;
  readonly extras: Record<string, string>;
}

function buildEmptyManualRow(
  cols: readonly ParseReviewColumnDef[],
  extraCols: readonly string[],
  idx: number,
): EditableManualRow {
  const values: Record<string, string> = {};
  for (const c of cols) {
    values[c.key] = '';
  }
  if (cols.length === 0) {
    values['item_code'] = '';
    values['description'] = '';
    values['value'] = '';
  }
  const extras: Record<string, string> = {};
  for (const e of extraCols) {
    extras[e] = '';
  }
  return { id: `manual-${idx}`, values, extras };
}

export function ParseReviewPane({
  preview,
  sourceFilename,
  sourceFileUrl,
  secondaryFileUrl = null,
  canonicalColumns,
  aiBudgetPaused = false,
  parseError,
  confirmError,
  isOffline = false,
  isConfirming = false,
  requireSaveMeta = true,
  defaultChangeReason = '',
  defaultEffectiveFromIst,
  templateDownloadUrl,
  onConfirm,
  onRetryParse,
  theme = 'dark',
}: ParseReviewPaneProps): React.ReactElement {
  const todayIst = React.useMemo(
    () => defaultEffectiveFromIst ?? indiaDateFromInstant(new Date()),
    [defaultEffectiveFromIst],
  );

  const [changeReason, setChangeReason] = React.useState(defaultChangeReason);
  const [effectiveFromIst, setEffectiveFromIst] = React.useState<IsoDate>(todayIst);
  const [allowSameDaySupersede, setAllowSameDaySupersede] = React.useState(false);
  const [manualFallbackOpen, setManualFallbackOpen] = React.useState(false);
  const [manualRows, setManualRows] = React.useState<EditableManualRow[]>([]);

  const rows = preview?.rows ?? [];
  const resolvedCanonicalCols = React.useMemo<readonly ParseReviewColumnDef[]>(() => {
    if (canonicalColumns && canonicalColumns.length > 0) return canonicalColumns;
    return inferCanonicalColumns(rows);
  }, [canonicalColumns, rows]);

  const resolvedExtraColumns = React.useMemo(
    () => collectDynamicExtraColumns(preview?.extra_columns, rows),
    [preview?.extra_columns, rows],
  );

  const isFailedStatus = preview?.status_code === PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH;
  const isQueuedStatus = preview?.status_code === PARSED_DOCUMENT_STATUS.QUEUED;
  const isConfirmedStatus = preview?.status_code === PARSED_DOCUMENT_STATUS.CONFIRMED;
  const isBudgetPaused =
    aiBudgetPaused ||
    preview?.ai_budget_paused === true ||
    isAiBudgetPausedError(parseError) ||
    isAiBudgetPausedError(confirmError);

  const showManualFallback = isFailedStatus || manualFallbackOpen;

  React.useEffect(() => {
    if (showManualFallback && manualRows.length === 0) {
      setManualRows([buildEmptyManualRow(resolvedCanonicalCols, resolvedExtraColumns, 1)]);
    }
  }, [showManualFallback, manualRows.length, resolvedCanonicalCols, resolvedExtraColumns]);

  const allFieldErrors: readonly FieldError[] = React.useMemo(() => {
    const out: FieldError[] = [...(preview?.field_errors ?? [])];
    if (isApiClientError(parseError)) {
      out.push(...parseError.fieldErrors);
    }
    if (isApiClientError(confirmError)) {
      out.push(...confirmError.fieldErrors);
    }
    return out;
  }, [preview?.field_errors, parseError, confirmError]);

  const isSameDayConflict =
    isApiClientError(confirmError) && confirmError.code === 'DUPLICATE_CONFLICT';

  const newItemCodes = preview?.new_item_codes ?? [];
  const effectiveSourceUrl =
    sourceFileUrl ?? (preview ? getFileDownloadUrl(preview.file_id as UuidV7) : undefined);

  const [receiptMeta, setReceiptMeta] = React.useState<UploadedFileReceiptMeta | null>(null);
  React.useEffect(() => {
    const fid = preview?.file_id;
    if (!fid || isOffline) {
      setReceiptMeta(null);
      return;
    }
    const ctrl = new AbortController();
    void fetchFileMeta(fid as UuidV7, ctrl.signal)
      .then((m) => setReceiptMeta(m))
      .catch(() => setReceiptMeta(null));
    return () => ctrl.abort();
  }, [preview?.file_id, isOffline]);

  const manualColumns: readonly ParseReviewColumnDef[] =
    resolvedCanonicalCols.length > 0
      ? resolvedCanonicalCols
      : [
          { key: 'item_code', label: 'Code / Key' },
          { key: 'description', label: 'Description' },
          { key: 'value', label: 'Value' },
        ];

  const handleManualCellChange = (
    rowId: string,
    kind: 'values' | 'extras',
    fieldKey: string,
    nextVal: string,
  ): void => {
    setManualRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        return {
          ...row,
          [kind]: {
            ...row[kind],
            [fieldKey]: nextVal,
          },
        };
      }),
    );
  };

  const handleAddManualRow = (): void => {
    setManualRows((prev) => [
      ...prev,
      buildEmptyManualRow(manualColumns, resolvedExtraColumns, prev.length + 1),
    ]);
  };

  const handleRemoveManualRow = (rowId: string): void => {
    setManualRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const buildSubmittedManualRows = (): ManualRow[] => {
    return manualRows
      .map((row) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row.values)) {
          const trimmed = v.trim();
          if (trimmed.length > 0) {
            out[k] = trimmed;
          }
        }
        const extraFields: ExtraFieldsMap = {};
        for (const [k, v] of Object.entries(row.extras)) {
          const trimmed = v.trim();
          if (trimmed.length > 0) {
            extraFields[k] = trimmed;
          }
        }
        if (Object.keys(extraFields).length > 0) {
          out['extra_fields_json'] = extraFields;
        }
        return out as ManualRow;
      })
      .filter((r) => Object.keys(r).length > 0);
  };

  const canConfirm =
    preview !== null &&
    !isOffline &&
    !isConfirming &&
    !isQueuedStatus &&
    !isConfirmedStatus &&
    (!requireSaveMeta || changeReason.trim().length >= 3) &&
    (showManualFallback ? buildSubmittedManualRows().length > 0 : allFieldErrors.length === 0);

  const handleSubmitConfirm = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!preview || !canConfirm) return;
    const submittedManualRows = showManualFallback ? buildSubmittedManualRows() : undefined;
    void onConfirm({
      parsed_document_id: preview.parsed_document_id,
      expected_version: preview.version,
      change_reason: changeReason.trim() || 'Confirmed parsed upload',
      effective_from_ist: effectiveFromIst,
      allow_same_day_supersede: allowSameDaySupersede || undefined,
      manual_rows: submittedManualRows,
      new_item_codes: newItemCodes.length > 0 ? newItemCodes : undefined,
      extra_columns: resolvedExtraColumns.length > 0 ? resolvedExtraColumns : undefined,
    });
  };

  return (
    <section
      data-theme={theme}
      data-testid="parse-review-pane"
      aria-label="Uploaded file parse preview and confirmation"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-4)',
        borderTop: '1px solid var(--border-default)',
        paddingTop: 'var(--sp-4)',
        fontFamily: 'var(--font-brand)',
        color: 'var(--text-body)',
      }}
    >
      <AiPausedBanner
        aiBudgetPaused={isBudgetPaused}
        error={parseError ?? confirmError}
        onManualFallback={() => setManualFallbackOpen(true)}
        excelTemplateHref={templateDownloadUrl}
        parsedDocumentId={preview?.parsed_document_id ?? null}
        aiRunId={preview?.ai_run_id ?? null}
        theme={theme}
      />

      {parseError && !isAiBudgetPausedError(parseError) ? (
        <div
          role="alert"
          style={{
            border: '1px solid var(--text-danger)',
            background: 'var(--surface-danger-soft)',
            color: 'var(--text-heading)',
            padding: 'var(--sp-3)',
            borderRadius: 'var(--r-sm, 6px)',
            fontSize: 'var(--ft-3)',
          }}
        >
          <strong>Could not read this file:</strong>{' '}
          {isApiClientError(parseError) ? parseError.message : String(parseError)}
        </div>
      ) : null}

      {confirmError && !isAiBudgetPausedError(confirmError) ? (
        <div
          role="alert"
          style={{
            border: '1px solid var(--text-danger)',
            background: 'var(--surface-danger-soft)',
            color: 'var(--text-heading)',
            padding: 'var(--sp-3)',
            borderRadius: 'var(--r-sm, 6px)',
            fontSize: 'var(--ft-3)',
          }}
        >
          <strong>Confirm did not save:</strong>{' '}
          {isApiClientError(confirmError) ? confirmError.message : String(confirmError)}
        </div>
      ) : null}

      {preview === null ? (
        <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
          Upload an Excel (.xlsx, .xls, .csv), PDF, or image to inspect parsed rows side by side
          before confirming in one tap.
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(240px, 0.85fr) minmax(0, 2.15fr)',
            gap: 'var(--sp-5)',
            alignItems: 'start',
          }}
        >
          {/* Left column: Source file link + Parse metadata + DM-W457 new_item_codes */}
          <aside
            aria-label="Source file and parse details"
            style={{
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              borderRadius: 'var(--r-sm, 6px)',
              padding: 'var(--sp-4)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--sp-3)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-1)' }}>
              <span
                style={{
                  fontSize: 'var(--ft-2)',
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                }}
              >
                Source file
              </span>
              {effectiveSourceUrl ? (
                <a
                  href={effectiveSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="parse-source-file-link"
                  style={{
                    color: 'var(--text-heading)',
                    fontWeight: 700,
                    fontSize: 'var(--ft-3)',
                    wordBreak: 'break-word',
                  }}
                >
                  {sourceFilename || `File ${preview.file_id.slice(0, 8)}`}
                </a>
              ) : (
                <span style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
                  {sourceFilename || preview.file_id}
                </span>
              )}
              {secondaryFileUrl ? (
                <a
                  href={secondaryFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}
                >
                  Open paired secondary file
                </a>
              ) : null}
              {receiptMeta ? (
                <div
                  data-testid="parse-tvastar-receipt-stamp"
                  style={{
                    marginTop: '6px',
                    padding: '6px 8px',
                    borderRadius: 'var(--r-sm, 4px)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-page)',
                    fontSize: 'var(--ft-1, 12px)',
                    lineHeight: 1.45,
                    color: 'var(--text-body)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--text-heading)' }}>Tvastar received:</strong>{' '}
                    {receiptMeta.received_at_ist}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-heading)' }}>Uploaded by:</strong>{' '}
                    {receiptMeta.uploaded_by_name}
                    {receiptMeta.uploaded_by_email ? ` (${receiptMeta.uploaded_by_email})` : ''}
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    v{receiptMeta.stamp.version_no} · Watermarked on download
                  </div>
                </div>
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--sp-1)',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
                fontSize: 'var(--ft-2)',
              }}
            >
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Parse status: </span>
                <strong
                  style={{
                    color: isFailedStatus
                      ? 'var(--text-danger)'
                      : isQueuedStatus
                        ? 'var(--text-accent)'
                        : 'var(--text-success)',
                  }}
                >
                  {preview.status_alias} ({preview.status_code})
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Parser: </span>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {parserBadgeLabel(preview.parser_kind_code, preview.parser_kind_alias)}
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Rows: </span>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {preview.summary.valid_rows} valid / {preview.summary.total_rows} total
                </strong>
                {preview.summary.failing_rows > 0 ? (
                  <span style={{ color: 'var(--text-danger)' }}>
                    {' '}
                    · {preview.summary.failing_rows} failing
                  </span>
                ) : null}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                +{preview.summary.added_count} added · {preview.summary.changed_count} changed ·{' '}
                {preview.summary.retired_count} retired
              </div>
              {resolvedExtraColumns.length > 0 ? (
                <div data-testid="parse-extra-columns-badge" style={{ color: 'var(--text-accent)' }}>
                  Preserved extra columns ({resolvedExtraColumns.length}):{' '}
                  {resolvedExtraColumns.join(', ')}
                </div>
              ) : null}
            </div>

            {/* DM-W457: New item codes flagged for auto-upsert into item_catalogue */}
            {newItemCodes.length > 0 ? (
              <div
                data-testid="new-item-codes-badge"
                style={{
                  border: '1px solid var(--border-accent)',
                  background: 'var(--surface-accent-soft)',
                  borderRadius: 'var(--r-sm, 6px)',
                  padding: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-1)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <strong style={{ color: 'var(--text-heading)' }}>
                  {newItemCodes.length} new item code{newItemCodes.length === 1 ? '' : 's'} — will
                  auto-upsert into Item Catalogue on confirm
                </strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-1)' }}>
                  {newItemCodes.map((code) => (
                    <span
                      key={code}
                      style={{
                        padding: '2px 6px',
                        borderRadius: 'var(--r-sm, 4px)',
                        border: '1px solid var(--border-accent)',
                        background: 'var(--surface-page)',
                        color: 'var(--text-heading)',
                        fontWeight: 600,
                      }}
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {preview.error_text ? (
              <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-danger)' }}>
                {preview.error_text}
              </p>
            ) : null}

            {onRetryParse && (isFailedStatus || isQueuedStatus) ? (
              <button
                type="button"
                disabled={isOffline}
                onClick={onRetryParse}
                style={{
                  minHeight: '38px',
                  borderRadius: 'var(--r-sm, 6px)',
                  border: '1px solid var(--border-default)',
                  background: 'var(--surface-page)',
                  color: 'var(--text-heading)',
                  fontSize: 'var(--ft-2)',
                  fontWeight: 600,
                  cursor: isOffline ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {isQueuedStatus ? 'Refresh parse status' : 'Re-read file'}
              </button>
            ) : null}
          </aside>

          {/* Right column: Validation errors + Parsed rows table (with dynamic extra columns) + Manual fallback + 1-tap Confirm */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', minWidth: 0 }}>
            {allFieldErrors.length > 0 ? (
              <div
                data-testid="parse-field-errors"
                style={{
                  border: '1px solid var(--text-danger)',
                  background: 'var(--surface-danger-soft)',
                  borderRadius: 'var(--r-sm, 6px)',
                  padding: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-2)',
                }}
              >
                <strong style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
                  {allFieldErrors.length} required cell or validation error
                  {allFieldErrors.length === 1 ? '' : 's'} — fix and re-upload
                </strong>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-default)' }}>
                        <th style={{ padding: '4px 8px 4px 0' }}>Row</th>
                        <th style={{ padding: '4px 8px' }}>Column / Field</th>
                        <th style={{ padding: '4px 0 4px 8px' }}>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allFieldErrors.map((fe, idx) => (
                        <tr key={`${fe.row ?? 'h'}-${fe.field}-${idx}`}>
                          <td style={{ padding: '4px 8px 4px 0', color: 'var(--text-heading)' }}>
                            {fe.row !== undefined ? `Row ${fe.row}` : 'Header'}
                          </td>
                          <td style={{ padding: '4px 8px', fontWeight: 600 }}>{fe.field}</td>
                          <td style={{ padding: '4px 0 4px 8px' }}>{fe.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {/* Parsed rows table with automatic dynamic extra columns (DM-W458/DM-W459/DM-W460) */}
            {!showManualFallback && rows.length > 0 ? (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-sm, 6px)' }}>
                <table
                  data-testid="parse-preview-table"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 'var(--ft-2)',
                    textAlign: 'left',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        borderBottom: '1px solid var(--border-default)',
                        background: 'var(--surface-card)',
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                      }}
                    >
                      <th style={{ padding: '10px 8px' }}>#</th>
                      {resolvedCanonicalCols.map((col) => (
                        <th key={col.key} style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                          {col.label}
                        </th>
                      ))}
                      {resolvedExtraColumns.map((extraCol) => (
                        <th
                          key={`extra:${extraCol}`}
                          data-extra-column={extraCol}
                          style={{
                            padding: '10px 8px',
                            whiteSpace: 'nowrap',
                            color: 'var(--text-accent)',
                          }}
                        >
                          {extraCol} <span style={{ fontWeight: 400 }}>(extra)</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, rowIdx) => {
                      const rec = row as Record<string, unknown>;
                      const extras = readRowExtraFields(row);
                      const isNewItem =
                        rec['is_new_item_code'] === true || rec['is_new_catalogue_item'] === true;
                      return (
                        <tr
                          key={rowIdx}
                          style={{
                            borderTop: '1px solid var(--border-subtle)',
                            background: isNewItem ? 'var(--surface-accent-soft)' : 'transparent',
                          }}
                        >
                          <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                            {rowIdx + 1}
                          </td>
                          {resolvedCanonicalCols.map((col) => (
                            <td
                              key={col.key}
                              style={{ padding: '8px', color: 'var(--text-heading)' }}
                            >
                              {formatCellValue(rec[col.key])}
                              {col.key === 'item_code' && isNewItem ? (
                                <span
                                  style={{
                                    marginLeft: '6px',
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    border: '1px solid var(--border-accent)',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    color: 'var(--text-accent)',
                                  }}
                                >
                                  New
                                </span>
                              ) : null}
                            </td>
                          ))}
                          {resolvedExtraColumns.map((extraCol) => (
                            <td
                              key={`extra:${extraCol}`}
                              style={{ padding: '8px', color: 'var(--text-body)' }}
                            >
                              {formatCellValue(extras[extraCol])}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}

            {/* Manual row fallback (`8740 -> 8730` when parse failed or AI budget paused, DM-W436) */}
            {showManualFallback ? (
              <div
                data-testid="parse-manual-fallback"
                style={{
                  border: '1px solid var(--border-default)',
                  background: 'var(--surface-card)',
                  borderRadius: 'var(--r-sm, 6px)',
                  padding: 'var(--sp-4)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
                    Manual row fallback (8740 → 8730)
                  </strong>
                  <button
                    type="button"
                    onClick={handleAddManualRow}
                    style={{
                      minHeight: '36px',
                      padding: '0 12px',
                      borderRadius: 'var(--r-sm, 6px)',
                      border: '1px solid var(--border-default)',
                      background: 'var(--surface-page)',
                      color: 'var(--text-heading)',
                      fontSize: 'var(--ft-2)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    + Add row
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                        {manualColumns.map((col) => (
                          <th key={col.key} style={{ padding: '6px 4px' }}>
                            {col.label}
                          </th>
                        ))}
                        {resolvedExtraColumns.map((extraCol) => (
                          <th key={`m-extra:${extraCol}`} style={{ padding: '6px 4px', color: 'var(--text-accent)' }}>
                            {extraCol}
                          </th>
                        ))}
                        <th style={{ padding: '6px 4px' }} />
                      </tr>
                    </thead>
                    <tbody>
                      {manualRows.map((mRow) => (
                        <tr key={mRow.id}>
                          {manualColumns.map((col) => (
                            <td key={col.key} style={{ padding: '4px' }}>
                              <input
                                type="text"
                                aria-label={col.label}
                                value={mRow.values[col.key] ?? ''}
                                onChange={(e) =>
                                  handleManualCellChange(mRow.id, 'values', col.key, e.target.value)
                                }
                                style={{
                                  width: '100%',
                                  minWidth: '90px',
                                  boxSizing: 'border-box',
                                  padding: '6px 8px',
                                  borderRadius: '4px',
                                  border: '1px solid var(--border-default)',
                                  background: 'var(--surface-page)',
                                  color: 'var(--text-heading)',
                                  fontFamily: 'inherit',
                                  fontSize: 'var(--ft-2)',
                                }}
                              />
                            </td>
                          ))}
                          {resolvedExtraColumns.map((extraCol) => (
                            <td key={`m-extra:${extraCol}`} style={{ padding: '4px' }}>
                              <input
                                type="text"
                                aria-label={extraCol}
                                value={mRow.extras[extraCol] ?? ''}
                                onChange={(e) =>
                                  handleManualCellChange(mRow.id, 'extras', extraCol, e.target.value)
                                }
                                style={{
                                  width: '100%',
                                  minWidth: '90px',
                                  boxSizing: 'border-box',
                                  padding: '6px 8px',
                                  borderRadius: '4px',
                                  border: '1px solid var(--border-default)',
                                  background: 'var(--surface-page)',
                                  color: 'var(--text-heading)',
                                  fontFamily: 'inherit',
                                  fontSize: 'var(--ft-2)',
                                }}
                              />
                            </td>
                          ))}
                          <td style={{ padding: '4px' }}>
                            <button
                              type="button"
                              onClick={() => handleRemoveManualRow(mRow.id)}
                              style={{
                                background: 'transparent',
                                border: 0,
                                color: 'var(--text-danger)',
                                cursor: 'pointer',
                                fontSize: 'var(--ft-2)',
                              }}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {/* 1-tap Confirm bar */}
            <form
              onSubmit={handleSubmitConfirm}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                gap: 'var(--sp-3)',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
              }}
            >
              {requireSaveMeta ? (
                <>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 220px' }}>
                    <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      Reason for version (required)
                    </span>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={500}
                      value={changeReason}
                      onChange={(e) => setChangeReason(e.target.value)}
                      placeholder="e.g. Initial pilot upload"
                      style={{
                        minHeight: '40px',
                        padding: '0 10px',
                        borderRadius: 'var(--r-sm, 6px)',
                        border: '1px solid var(--border-default)',
                        background: 'var(--surface-page)',
                        color: 'var(--text-heading)',
                        fontFamily: 'inherit',
                        fontSize: 'var(--ft-3)',
                      }}
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      Effective date (IST)
                    </span>
                    <input
                      type="date"
                      required
                      value={effectiveFromIst}
                      onChange={(e) => setEffectiveFromIst(e.target.value as IsoDate)}
                      style={{
                        minHeight: '40px',
                        padding: '0 10px',
                        borderRadius: 'var(--r-sm, 6px)',
                        border: '1px solid var(--border-default)',
                        background: 'var(--surface-page)',
                        color: 'var(--text-heading)',
                        fontFamily: 'inherit',
                        fontSize: 'var(--ft-3)',
                      }}
                    />
                  </label>
                </>
              ) : null}

              {isSameDayConflict ? (
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--ft-2)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={allowSameDaySupersede}
                    onChange={(e) => setAllowSameDaySupersede(e.target.checked)}
                  />
                  Supersede today&apos;s version
                </label>
              ) : null}

              <button
                type="submit"
                data-testid="parse-confirm-btn"
                disabled={!canConfirm}
                title={isOffline ? 'Needs internet connection to record this decision' : undefined}
                style={{
                  minHeight: '42px',
                  padding: '0 var(--sp-5)',
                  borderRadius: 'var(--r-sm, 6px)',
                  border: 0,
                  background: canConfirm ? 'var(--accent)' : 'var(--border-default)',
                  color: canConfirm ? 'var(--text-on-accent)' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: 'var(--ft-3)',
                  cursor: canConfirm ? 'pointer' : 'not-allowed',
                  fontFamily: 'inherit',
                }}
              >
                {isConfirming
                  ? 'Saving…'
                  : isConfirmedStatus
                    ? 'Confirmed (8730)'
                    : showManualFallback
                      ? 'Confirm manual rows'
                      : 'Confirm & save'}
              </button>

              {isOffline ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                  Needs internet connection to record this decision
                </span>
              ) : null}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default ParseReviewPane;
