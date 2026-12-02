// rigor: small (leaf worker under repo-root .rigor.md)
// Locked AI budget hard-stop banner (DM-W436, 16-api-conventions §5, I6).
// Renders the exact required copy when `AI_BUDGET_EXHAUSTED` or `ai_budget_paused` is active
// and opens the manual entry / standard-header Excel fallback immediately without retrying AI.

import * as React from 'react';
import {
  AI_BUDGET_EXHAUSTED_MESSAGE,
  isApiClientError,
  type BigIntId,
} from '../api/client';

export function isAiBudgetPausedError(error: unknown): boolean {
  return isApiClientError(error) && error.code === 'AI_BUDGET_EXHAUSTED';
}

export interface AiPausedBannerProps {
  /** Show banner directly when `parsed_document.ai_budget_paused` is true. */
  readonly aiBudgetPaused?: boolean;
  /** Optional caught API error; activates automatically on `AI_BUDGET_EXHAUSTED`. */
  readonly error?: unknown;
  /** Opens manual row entry (`8740 -> 8730` fallback). */
  readonly onManualFallback?: () => void;
  readonly manualFallbackLabel?: string;
  /** Optional standard-header `.xlsx` re-upload CTA (deterministic `9810` path). */
  readonly onExcelFallback?: () => void;
  readonly excelTemplateHref?: string;
  readonly excelFallbackLabel?: string;
  readonly parsedDocumentId?: BigIntId | null;
  readonly aiRunId?: BigIntId | null;
  readonly theme?: 'dark' | 'light';
}

export function AiPausedBanner({
  aiBudgetPaused = false,
  error,
  onManualFallback,
  manualFallbackLabel = 'Enter rows manually',
  onExcelFallback,
  excelTemplateHref,
  excelFallbackLabel = 'Download standard Excel template (.xlsx)',
  parsedDocumentId,
  aiRunId,
  theme = 'dark',
}: AiPausedBannerProps): React.ReactElement | null {
  const fromError = isAiBudgetPausedError(error);
  const visible = aiBudgetPaused || fromError;
  if (!visible) return null;

  const fallbackMeta = isApiClientError(error) ? error.aiFallback : undefined;
  const resolvedDocId = parsedDocumentId ?? fallbackMeta?.parsed_document_id ?? null;
  const resolvedRunId = aiRunId ?? fallbackMeta?.ai_run_id ?? null;

  return (
    <div
      role="alert"
      data-theme={theme}
      data-testid="ai-paused-banner"
      style={{
        border: '1px solid var(--border-accent)',
        background: 'var(--surface-accent-soft)',
        color: 'var(--text-heading)',
        fontFamily: 'var(--font-brand)',
        padding: 'var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-3)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-1)' }}>
        <strong style={{ fontSize: 'var(--ft-4)', fontWeight: 700, color: 'var(--text-heading)' }}>
          {AI_BUDGET_EXHAUSTED_MESSAGE}
        </strong>
        <span style={{ fontSize: 'var(--ft-3)', color: 'var(--text-body)', lineHeight: 1.35 }}>
          Manual entry and standard-header Excel (.xlsx / .csv) uploads keep working without AI.
          {resolvedDocId ? ` Reference parse #${resolvedDocId}.` : ''}
          {resolvedRunId ? ` AI run #${resolvedRunId}.` : ''}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
        {onManualFallback ? (
          <button
            type="button"
            data-testid="ai-paused-manual-cta"
            onClick={onManualFallback}
            style={{
              minHeight: '40px',
              padding: '0 var(--sp-4)',
              borderRadius: 'var(--r-sm, 6px)',
              border: '1px solid var(--border-accent)',
              background: 'var(--accent)',
              color: 'var(--text-on-accent)',
              fontWeight: 700,
              fontSize: 'var(--ft-3)',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {manualFallbackLabel}
          </button>
        ) : null}

        {onExcelFallback ? (
          <button
            type="button"
            data-testid="ai-paused-excel-cta"
            onClick={onExcelFallback}
            style={{
              minHeight: '40px',
              padding: '0 var(--sp-4)',
              borderRadius: 'var(--r-sm, 6px)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-page)',
              color: 'var(--text-heading)',
              fontWeight: 600,
              fontSize: 'var(--ft-3)',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {excelFallbackLabel}
          </button>
        ) : null}

        {excelTemplateHref ? (
          <a
            href={excelTemplateHref}
            download
            data-testid="ai-paused-template-link"
            style={{
              minHeight: '40px',
              padding: '0 var(--sp-4)',
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 'var(--r-sm, 6px)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-page)',
              color: 'var(--text-heading)',
              fontWeight: 600,
              fontSize: 'var(--ft-3)',
              textDecoration: 'none',
            }}
          >
            {excelFallbackLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}

export default AiPausedBanner;
