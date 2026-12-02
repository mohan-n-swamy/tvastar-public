// rigor: small (leaf worker under repo-root .rigor.md)
// Shared helpers, frame, navigation strip, StageLine/RulesDrawer composition,
// dynamic `extra_fields_json` table helpers (`DM-W458`), and R2 budget feature flag (`DM-W455`, `E22`)
// for Slice 007 Chapter 3 web routes (`specs/015-tvastra-lld/23-ch3.md`).

import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PARSED_DOCUMENT_STATUS,
  PO_TYPE,
  STORE_STATUS,
  paiseFromWireNumber,
  paiseToRupeesString,
  rupeesToPaise,
  safePaiseNumber,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type Paise,
  type UuidV7,
} from '@tvastar/core';
import type { ParsedDocumentPreview } from '../../api/client';
import { collectDynamicExtraColumns } from '../../components/ParseReviewPane';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell } from '../shell';

// ---------------------------------------------------------------------------
// Chapter 3 Canonical Constants (`23-ch3.md` §1.2, §2.2, §2.3)
// ---------------------------------------------------------------------------

/** Default pre-tax Capex CEO approval threshold (seed `9714` `md_14`: Rs 12,00,000). */
export const DEFAULT_CAPEX_CEO_THRESHOLD_PAISE = 120_000_000 as const;

/** Exact offline banner copy mandated by `23-ch3.md` §2.3 & §3.3 (`DM-W19`). */
export const CH3_OFFLINE_BANNER_COPY = 'Offline — reconnect to edit or approve' as const;

/** Exact per-BOQ-line PO coverage badges mandated by `DM-W430` (`23-ch3.md` §1.2, §4). */
export const PO_COVERAGE_UPLOADED_LABEL = 'PO uploaded (sent)' as const;
export const PO_COVERAGE_MISSING_LABEL = 'PO not uploaded (not sent)' as const;

/** Active Chapter 3 PO types (91xx only; retired Design PO 9112 is excluded per DM-W432). */
export const CH3_ACTIVE_PO_TYPES: ReadonlyArray<{
  readonly code: CodeInt;
  readonly label: string;
}> = [
  { code: PO_TYPE.CIVIL_AND_INTERIORS, label: 'Civil & interiors (9101)' },
  { code: PO_TYPE.CCTV, label: 'CCTV (9102)' },
  { code: PO_TYPE.HVAC, label: 'HVAC / AC (9103)' },
  { code: PO_TYPE.SIGNAGE_AND_VM, label: 'Signage & VM (9104)' },
  { code: PO_TYPE.STATIONERY, label: 'Stationery (9105)' },
  { code: PO_TYPE.WATER_DISPENSER, label: 'Water dispenser (9106)' },
  { code: PO_TYPE.UPS, label: 'UPS (9107)' },
  { code: PO_TYPE.BLOOD_MIXER, label: 'Blood mixer (9108)' },
  { code: PO_TYPE.CLINICAL_CHEMICALS, label: 'Clinical chemicals (9109)' },
  { code: PO_TYPE.IT_ASSETS, label: 'IT assets (9110)' },
  { code: PO_TYPE.UPKEEP, label: 'Upkeep (9111)' },
  { code: PO_TYPE.OSNE, label: 'OSNE (9113)' },
];

/** Active BOQ packages (`state_codes` `boq_package` 9151..9159). */
export const CH3_BOQ_PACKAGES: ReadonlyArray<{
  readonly code: CodeInt;
  readonly label: string;
}> = [
  { code: 9151, label: 'Civil & interior (9151)' },
  { code: 9152, label: 'Electrical (9152)' },
  { code: 9153, label: 'Plumbing (9153)' },
  { code: 9154, label: 'HVAC (9154)' },
  { code: 9155, label: 'Signage & VM (9155)' },
  { code: 9156, label: 'Furniture & fixtures (9156)' },
  { code: 9157, label: 'Bought-out & other (9157)' },
  { code: 9158, label: 'Services (9158)' },
  { code: 9159, label: 'Washroom work (9159)' },
];

/** Seeded Chapter 3 document / artifact kinds (`23-ch3.md` §2.2; never 9311 global rate card on store screens). */
export const CH3_DOC_KIND = {
  STORE_BOQ_EXCEL: 9318,
  UPLOADED_PO_EXCEL: 9319,
  ADVANCE_PI: 9320,
  PAYMENT_UTR_PROOF: 9333,
  NO_RC_QUOTE: 9345,
  PO_SITE_INSTRUCTION_FILE: 9346,
  CARRYOVER_PO_WORKBOOK: 9372,
} as const;

/** Place 32 site instruction statuses (`23-ch3.md` §2.2, §5.2). */
export const PO_SITE_INSTRUCTION_STATUS = {
  WITHIN_PO_SCOPE: 3210,
  EXTRA_WORK_AWAITING_PH: 3220,
  EXTRA_WORK_APPROVED: 3230,
} as const;

/**
 * Release 2 feature flag `ch3_budget_view` (`DM-W455`, `E22`, `23-ch3.md` §6).
 * Strictly `false` by default in Release 1 Pilot.
 */
export function isCh3BudgetFeatureEnabled(explicitOverride?: boolean): boolean {
  if (typeof explicitOverride === 'boolean') return explicitOverride;
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
  if (metaEnv?.['VITE_FEATURE_CH3_BUDGET_VIEW'] === 'true') return true;
  if (typeof window !== 'undefined') {
    const flags = (window as unknown as { __TVASTAR_FLAGS__?: Record<string, boolean> })
      .__TVASTAR_FLAGS__;
    if (flags?.['ch3_budget_view'] === true) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Shared visual styles (token-only, zero hand-rolled palette overrides)
// ---------------------------------------------------------------------------

export const CARD_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

export const INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '6px 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};

export const PRIMARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '40px',
  padding: '0 14px',
  borderRadius: '4px',
  border: 0,
  background: disabled ? 'var(--border-default)' : 'var(--accent)',
  color: disabled ? 'var(--text-muted)' : 'var(--text-on-accent)',
  fontWeight: 700,
  fontSize: 'var(--ft-3)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

export const SECONDARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '38px',
  padding: '0 12px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: disabled ? 'var(--text-muted)' : 'var(--text-heading)',
  fontWeight: 600,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

export const DANGER_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '38px',
  padding: '0 12px',
  borderRadius: '4px',
  border: '1px solid var(--text-danger)',
  background: 'transparent',
  color: disabled ? 'var(--text-muted)' : 'var(--text-danger)',
  fontWeight: 700,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

// ---------------------------------------------------------------------------
// Safe runtime readers & deterministic money helpers (`E3`, `E6`)
// ---------------------------------------------------------------------------

export function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

export function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

export function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

/** Safely unwrap a list response: bare array, `{ items: [] }`, or `{ data: [] }`; anything else → `[]`. */
export function unwrapList<T = Record<string, unknown>>(raw: unknown): readonly T[] {
  if (Array.isArray(raw)) return raw as readonly T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    if (Array.isArray(rec['items'])) return rec['items'] as readonly T[];
    if (Array.isArray(rec['data'])) return rec['data'] as readonly T[];
  }
  return [];
}

export function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return unwrapList<T>(v);
}

export function deriveBoardState(
  online: boolean,
  error: unknown,
  isEmpty: boolean,
): 'main' | 'empty' | 'failed' | 'offline' {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

/** Format integer wire paise as Indian rupee currency (`E3`). */
export function formatInrPaise(wirePaise: Paise): string {
  const rupeesStr = paiseToRupeesString(paiseFromWireNumber(wirePaise));
  const negative = rupeesStr.startsWith('-');
  const unsigned = negative ? rupeesStr.slice(1) : rupeesStr;
  const [whole = '0', frac = '00'] = unsigned.split('.');
  const formattedWhole =
    whole.length > 3
      ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`
      : whole;
  return `${negative ? '-' : ''}₹${formattedWhole}.${frac}`;
}

/** Format nullable paise strictly honoring `E6`: `null` is `"Not recorded"`, never `₹0`. */
export function formatNullableInrPaise(wirePaise: Paise | null | undefined): string {
  if (wirePaise === null || wirePaise === undefined) return 'Not recorded';
  return formatInrPaise(wirePaise);
}

/** Parse a rupee decimal text input deterministically into integer paise (`E3`, zero floats). */
export function parseRupeesInputToPaise(raw: string): Paise | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!trimmed) return null;
  try {
    return safePaiseNumber(rupeesToPaise(trimmed));
  } catch {
    return null;
  }
}

export function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export function collectCh3ExtraColumns(
  rows: readonly Record<string, unknown>[],
  declared?: readonly string[],
): string[] {
  return collectDynamicExtraColumns(
    declared,
    rows as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
  );
}

export function isStoreFrozen(root: Record<string, unknown> | null | undefined): boolean {
  const store = asRecord(root?.['store']);
  if (!store) return false;
  return (
    store['is_frozen'] === true ||
    asNumber(store['status_code'], 0) === STORE_STATUS.FROZEN_BY_HARD_BLOCKER
  );
}

export function extractCh3StageLine(
  root: Record<string, unknown> | null | undefined,
): StageLineData | null {
  const container = asRecord(root?.['header']) ?? root;
  const raw = container?.['stage_line'];
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (Array.isArray(rec['dots']) && rec['projectLine'] && rec['siteToRetail']) {
    return raw as StageLineData;
  }
  const serverDots = rec['stage_dots'];
  const projectLine = rec['project_line'];
  const siteToRetail = rec['site_to_retail_clock'];
  if (Array.isArray(serverDots) && projectLine && siteToRetail) {
    const stageMeta: Record<
      number,
      { readonly key: string; readonly name: string; readonly shortName: string }
    > = {
      9741: { key: 'design', name: 'Design', shortName: 'Des' },
      9744: { key: 'buy', name: 'Buying', shortName: 'Buy' },
      9742: { key: 'build', name: 'Construction', shortName: 'Bld' },
      9743: { key: 'open', name: 'Opening', shortName: 'Opn' },
    };
    const dots = serverDots.map((item, idx) => {
      const itemRec = asRecord(item) ?? {};
      if (itemRec['dot'] && typeof itemRec['key'] === 'string') {
        return item as unknown as StageLineData['dots'][number];
      }
      const code = asNumber(itemRec['stageCode'] ?? itemRec['stage_code'], 0);
      const meta = stageMeta[code] ?? {
        key: `stage-${idx + 1}`,
        name: `Stage ${idx + 1}`,
        shortName: `S${idx + 1}`,
      };
      return {
        key: meta.key,
        name: meta.name,
        shortName: meta.shortName,
        dateLabel: asString(itemRec['date_label'], '—'),
        dot: item as unknown as StageLineData['dots'][number]['dot'],
      };
    });
    return {
      dots,
      projectLine: projectLine as StageLineData['projectLine'],
      siteToRetail: siteToRetail as StageLineData['siteToRetail'],
      rentFreeBand: (rec['rent_free_band'] as StageLineData['rentFreeBand']) ?? null,
    };
  }
  return null;
}

/** Normalize raw `parsed_document` payloads from upload `complete` into `ParsedDocumentPreview`. */
export function coerceCh3ParsedPreview(
  raw: unknown,
  fallbackFileId: UuidV7,
  fallbackDocKindCode: CodeInt,
): ParsedDocumentPreview | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const docId = asString(rec['parsed_document_id'] ?? rec['id']);
  if (!docId) return null;

  const extracted = asRecord(rec['extracted_json']);
  const rawRows = Array.isArray(rec['rows'])
    ? rec['rows']
    : Array.isArray(extracted?.['rows'])
      ? (extracted['rows'] as unknown[])
      : Array.isArray(extracted?.['lines'])
        ? (extracted['lines'] as unknown[])
        : Array.isArray(extracted?.['items'])
          ? (extracted['items'] as unknown[])
          : extracted && Object.keys(extracted).length > 0
            ? [extracted]
            : [];
  const rows = rawRows
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => item !== null) as ParsedDocumentPreview['rows'];

  const rawExtraCols = Array.isArray(rec['extra_columns'])
    ? rec['extra_columns']
    : Array.isArray(extracted?.['extra_columns'])
      ? (extracted['extra_columns'] as unknown[])
      : [];
  const extraColumns = rawExtraCols.filter((c): c is string => typeof c === 'string');

  const rawNewCodes = Array.isArray(rec['new_item_codes'])
    ? rec['new_item_codes']
    : Array.isArray(extracted?.['new_item_codes'])
      ? (extracted['new_item_codes'] as unknown[])
      : [];
  const newItemCodes = rawNewCodes.filter((c): c is string => typeof c === 'string');

  const summaryRec = asRecord(rec['summary']);
  const rawFieldErrors = asArray<Record<string, unknown>>(rec['field_errors']);
  const fieldErrors = rawFieldErrors
    .map((fe) => ({
      field: asString(fe['field'], 'file'),
      reason: asString(fe['reason'], 'Validation error'),
      row: asNullableNumber(fe['row']) ?? undefined,
    }))
    .filter((fe) => fe.reason.length > 0);

  const statusCode = asNumber(rec['status_code'], PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION);
  const validStatus: 8710 | 8720 | 8730 | 8740 =
    statusCode === 8710 || statusCode === 8720 || statusCode === 8730 || statusCode === 8740
      ? statusCode
      : 8720;

  const parserKind = asNumber(rec['parser_kind_code'], 9810);
  const validParser: 9810 | 9820 | 9830 =
    parserKind === 9810 || parserKind === 9820 || parserKind === 9830 ? parserKind : 9810;

  return {
    parsed_document_id: docId,
    file_id: asString(rec['file_id'], fallbackFileId),
    secondary_file_id: asNullableString(rec['secondary_file_id']),
    document_kind_code: asNumber(rec['document_kind_code'], fallbackDocKindCode),
    document_kind_alias: asString(rec['document_kind_alias'], `Kind ${fallbackDocKindCode}`),
    parser_kind_code: validParser,
    parser_kind_alias: asString(
      rec['parser_kind_alias'],
      validParser === 9810 ? 'Deterministic Excel' : validParser === 9830 ? 'Bedrock Sonnet' : 'Bedrock Haiku',
    ),
    ai_run_id: asNullableString(rec['ai_run_id']),
    status_code: validStatus,
    status_alias: asString(
      rec['status_alias'],
      validStatus === 8710
        ? 'Queued'
        : validStatus === 8730
          ? 'Confirmed'
          : validStatus === 8740
            ? 'Failed (manual path)'
            : 'Awaiting confirmation',
    ),
    version: asNumber(rec['version'], 1),
    ai_budget_paused:
      rec['ai_budget_paused'] === true || asNumber(rec['ai_run_status_code'], 0) === 8940,
    error_text: asNullableString(rec['error_text']),
    summary: {
      total_rows: asNumber(summaryRec?.['total_rows'], rows.length),
      valid_rows: asNumber(summaryRec?.['valid_rows'], Math.max(0, rows.length - fieldErrors.length)),
      failing_rows: asNumber(summaryRec?.['failing_rows'], fieldErrors.length),
      added_count: asNumber(summaryRec?.['added_count'], rows.length),
      changed_count: asNumber(summaryRec?.['changed_count'], 0),
      retired_count: asNumber(summaryRec?.['retired_count'], 0),
      new_item_code_count: newItemCodes.length > 0 ? newItemCodes.length : undefined,
    },
    extra_columns: extraColumns,
    new_item_codes: newItemCodes.length > 0 ? newItemCodes : undefined,
    field_errors: fieldErrors,
    rows,
  };
}

// ---------------------------------------------------------------------------
// Board Link Interceptor & Shared Chapter 3 Frame
// ---------------------------------------------------------------------------

export function resolveCh3DcLink(rawHref: string | null, storeId: BigIntId | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  if (base === 'MasterListRateList.dc.html') return '/settings/lists/12';
  if (!storeId) return null;
  const sid = encodeURIComponent(storeId);
  const map: Readonly<Record<string, string>> = {
    'Ch3Estimate.dc.html': `/stores/${sid}/ch3/estimate`,
    'Ch3EstimateDesk.dc.html': `/stores/${sid}/ch3/estimate`,
    'Ch3ProcTracker.dc.html': `/stores/${sid}/ch3/procurement`,
    'Ch3ProcTrackerDesk.dc.html': `/stores/${sid}/ch3/procurement`,
    'Ch3PoMetadata.dc.html': `/stores/${sid}/ch3/pos`,
    'Ch3PoMetadataDesk.dc.html': `/stores/${sid}/ch3/pos`,
    'Ch3Budget.dc.html': `/stores/${sid}/ch3/budget`,
    'Ch3BudgetDesk.dc.html': `/stores/${sid}/ch3/budget`,
    'Store.dc.html': `/stores/${sid}`,
    'StoreDesk.dc.html': `/stores/${sid}`,
  };
  return map[base] ?? null;
}

export interface Ch3ScreenFrameProps {
  readonly screenId: string;
  readonly storeId: BigIntId | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly stageData?: Record<string, unknown> | null;
  readonly isFrozen?: boolean;
  readonly frozenDetailText?: string;
  readonly budgetFlagEnabled?: boolean;
  readonly board: React.ReactNode;
  /** Optional live board props merged over derived store name/subtitle. */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}

function deriveChLive(
  source: Record<string, unknown> | null | undefined,
  online: boolean,
  live: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const rec = (v: unknown): Record<string, unknown> | null =>
    v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  const str = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;
  const store = rec(source?.['store']);
  const storeName = str(source?.['store_name']) ?? str(store?.['name']) ?? str(store?.['store_name']);
  const city = str(source?.['city']) ?? str(store?.['city']);
  const subtitle = storeName ? `${storeName}${city ? `, ${city}` : ''}` : undefined;
  const answerLead = str(source?.['answer_lead']);
  const answerRest = str(source?.['answer_rest']);
  const state = !online ? 'offline' : source ? 'main' : 'empty';
  return {
    ...(storeName ? { storeName } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(answerLead ? { answerLead } : {}),
    ...(answerRest ? { answerRest } : {}),
    state,
    ...(live ?? {}),
  };
}

export function Ch3ScreenFrame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  stageData = null,
  isFrozen = false,
  frozenDetailText,
  budgetFlagEnabled = false,
  board,
  live,
  children,
}: Ch3ScreenFrameProps): React.ReactElement {
  const navigate = useNavigate();

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh3DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  return (
    <CompiledBoardShell
      live={deriveChLive(stageData as Record<string, unknown> | null | undefined, online, live)}
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext={offlineContext}
      showRulesDrawer={false}
      board={<div onClick={handleBoardClick}>{board}</div>}
    >
      {!online ? (
        <div
          role="status"
          data-testid="ch3-offline-banner"
          style={{
            border: '1px solid var(--border-accent)',
            background: 'var(--surface-accent-soft)',
            color: 'var(--text-heading)',
            borderRadius: 'var(--r-sm, 6px)',
            padding: 'var(--sp-3) var(--sp-4)',
            fontSize: 'var(--ft-3)',
            fontWeight: 700,
          }}
        >
          {CH3_OFFLINE_BANNER_COPY}
        </div>
      ) : null}

      {storeId ? (
        <Ch3NavStrip
          storeId={storeId}
          activeScreenId={screenId}
          showBudgetTab={budgetFlagEnabled}
        />
      ) : null}

      <StageLine
        data={extractCh3StageLine(stageData)}
        at="buy"
        size={isDesktop ? 'desk' : 'phone'}
      />

      {storeId ? (
        <Ch3FrozenStoreBanner
          storeId={storeId}
          isFrozen={isFrozen}
          detailText={frozenDetailText}
        />
      ) : null}

      {children}

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

export function Ch3NavStrip({
  storeId,
  activeScreenId,
  showBudgetTab = false,
}: {
  readonly storeId: BigIntId;
  readonly activeScreenId: string;
  readonly showBudgetTab?: boolean;
}): React.ReactElement {
  const sid = encodeURIComponent(storeId);
  const links: Array<{ readonly id: string; readonly label: string; readonly to: string }> = [
    { id: 's_store', label: 'Store home', to: `/stores/${sid}` },
    { id: 's_ch3_estimate', label: '3.1–3.4 Estimate & Capex', to: `/stores/${sid}/ch3/estimate` },
    { id: 's_ch3_proc_tracker', label: '3.5–3.7 Procurement tracker', to: `/stores/${sid}/ch3/procurement` },
    { id: 's_ch3_po_metadata', label: 'PO metadata & scope', to: `/stores/${sid}/ch3/pos` },
  ];
  if (showBudgetTab) {
    links.push({ id: 's_ch3_budget', label: 'Capex budget (R2)', to: `/stores/${sid}/ch3/budget` });
  }

  return (
    <nav
      aria-label="Chapter 3 Procurement navigation"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--sp-2)',
        alignItems: 'center',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: 'var(--sp-3)',
      }}
    >
      {links.map((item) => {
        const isCurrent = item.id === activeScreenId;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={isCurrent ? 'page' : undefined}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              border: isCurrent
                ? '1px solid var(--border-accent)'
                : '1px solid var(--border-subtle)',
              background: isCurrent ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
              color: isCurrent ? 'var(--text-heading)' : 'var(--text-muted)',
              fontSize: 'var(--ft-2)',
              fontWeight: isCurrent ? 700 : 600,
              textDecoration: 'none',
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Ch3FrozenStoreBanner({
  storeId,
  isFrozen,
  detailText = 'Submit for capex approval (3.3), Approve capex (3.4), and Pass requirements (3.5) stay disabled until cleared.',
}: {
  readonly storeId: BigIntId;
  readonly isFrozen: boolean;
  readonly detailText?: string;
}): React.ReactElement | null {
  if (!isFrozen) return null;
  return (
    <div
      role="alert"
      data-testid="ch3-frozen-banner"
      style={{
        border: '1px solid var(--text-danger)',
        background: 'var(--surface-danger-soft)',
        color: 'var(--text-heading)',
        borderRadius: 'var(--r-sm, 6px)',
        padding: 'var(--sp-3) var(--sp-4)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--sp-3)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <strong>Store frozen by hard blocker (1007).</strong>
      <span>{detailText}</span>
      <Link
        to={`/stores/${encodeURIComponent(storeId)}/ch1/blockers`}
        style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
      >
        Open Hard Blocker
      </Link>
    </div>
  );
}
