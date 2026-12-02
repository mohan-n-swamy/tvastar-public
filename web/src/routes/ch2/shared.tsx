// rigor: small (leaf worker under repo-root .rigor.md)
// Shared helpers, frame, StageLine/RulesDrawer composition, and BOQ extra_fields_json table
// for Slice 006 Chapter 2 web routes (`specs/015-tvastra-lld/22-ch2.md`).

import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PARSED_DOCUMENT_STATUS,
  STORE_STATUS,
  paiseFromWireNumber,
  paiseToRupeesString,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type Paise,
  type UuidV7,
} from '@tvastar/core';
import { hasAllowedScreen, type ParsedDocumentPreview } from '../../api/client';
import { collectDynamicExtraColumns } from '../../components/ParseReviewPane';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell, useAuthSession } from '../shell';

export const DEFAULT_GC_ADVANCE_CAP_PAISE = 60_000_000 as const; // Rs 6,00,000 excl. tax (9718, DM-W432)
export const STORE_ID_CODE_RE = /^[A-Z]{2,6}\d{4}$/; // <CITY><4-digit>, zero hyphen (DM-W341)

export const REQUIRED_VM_SLOTS: ReadonlyArray<{
  readonly code: 9515 | 9516 | 9517 | 9518 | 9519;
  readonly label: string;
  readonly required: boolean;
}> = [
  { code: 9515, label: 'Exterior / fascia signage print file', required: true },
  { code: 9516, label: 'Interior branding / wall graphics print file', required: true },
  { code: 9517, label: 'Wayfinding & room markers print file', required: true },
  { code: 9518, label: 'Glass frosting / reception vinyl print file', required: true },
  { code: 9519, label: 'Optional supplementary VM artwork', required: false },
];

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
  padding: '0 10px',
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

export function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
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

export function extractCh2StageLine(root: Record<string, unknown> | null | undefined): StageLineData | null {
  const header = asRecord(root?.['header']) ?? root;
  const raw = header?.['stage_line'];
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (Array.isArray(rec['dots']) && rec['projectLine'] && rec['siteToRetail']) {
    return raw as StageLineData;
  }
  const serverDots = rec['stage_dots'];
  const projectLine = rec['project_line'];
  const siteToRetail = rec['site_to_retail_clock'];
  if (Array.isArray(serverDots) && projectLine && siteToRetail) {
    const stageMeta: Record<number, { readonly key: string; readonly name: string; readonly shortName: string }> = {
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

export function isHeaderFrozen(root: Record<string, unknown> | null | undefined): boolean {
  const header = asRecord(root?.['header']);
  if (!header) return false;
  return (
    header['is_frozen'] === true ||
    asNumber(header['status_code'], 0) === STORE_STATUS.FROZEN_BY_HARD_BLOCKER
  );
}

/** Normalize raw `parsed_document` objects from upload `complete` into `ParsedDocumentPreview`. */
export function coerceParsedPreview(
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
      validParser === 9810 ? 'Deterministic' : 'Bedrock Haiku',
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

function resolveCh2DcLink(rawHref: string | null, storeId: BigIntId | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  if (base === 'Ch2Score.dc.html' || base === 'Ch2ScoreDesk.dc.html') {
    return storeId ? `/stores/${storeId}/ch2/agency-score` : '/agency/score';
  }
  if (!storeId) return null;
  const map: Readonly<Record<string, string>> = {
    'Ch2Sdr.dc.html': `/stores/${storeId}/ch2/sdr`,
    'Ch2SdrDesk.dc.html': `/stores/${storeId}/ch2/sdr`,
    'Ch2Render.dc.html': `/stores/${storeId}/ch2/design`,
    'Ch2Storeid.dc.html': `/stores/${storeId}/ch2/store-id`,
    'Ch2StoreidDesk.dc.html': `/stores/${storeId}/ch2/store-id`,
    'Ch2Pi.dc.html': `/stores/${storeId}/ch2/vendor-advance`,
    'Ch2PiDesk.dc.html': `/stores/${storeId}/ch2/vendor-advance`,
    'Ch2Deviation.dc.html': `/stores/${storeId}/ch2/deviations`,
    'Ch2DeviationDesk.dc.html': `/stores/${storeId}/ch2/deviations`,
    'Ch2Pack.dc.html': `/stores/${storeId}/ch2/pack`,
    'Ch2PackReview.dc.html': `/stores/${storeId}/ch2/pack/review`,
    'Ch2PackReviewDesk.dc.html': `/stores/${storeId}/ch2/pack/review`,
    'Store.dc.html': `/stores/${storeId}`,
    'StoreDesk.dc.html': `/stores/${storeId}`,
  };
  return map[base] ?? null;
}

export interface Ch2ScreenFrameProps {
  readonly screenId: string;
  readonly storeId: BigIntId | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly stageData?: Record<string, unknown> | null;
  readonly showStageLine?: boolean;
  readonly isFrozen?: boolean;
  readonly board: React.ReactNode;
  /** Optional live board props merged over derived store name/subtitle. */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}

/** Shared Chapter 2 frame composing compiled board, Ch2NavStrip, StageLine, FrozenStoreBanner, and RulesDrawer. */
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

export function Ch2ScreenFrame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  stageData = null,
  showStageLine = true,
  isFrozen = false,
  board,
  live,
  children,
}: Ch2ScreenFrameProps): React.ReactElement {
  const navigate = useNavigate();

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh2DcLink(anchor.getAttribute('href'), storeId);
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
      {storeId ? <Ch2NavStrip storeId={storeId} activeScreenId={screenId} /> : null}
      {showStageLine ? (
        <StageLine data={extractCh2StageLine(stageData)} at="design" size={isDesktop ? 'desk' : 'phone'} />
      ) : null}
      {storeId ? <FrozenStoreBanner storeId={storeId} isFrozen={isFrozen} /> : null}
      {children}
      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

export function Ch2NavStrip({
  storeId,
  activeScreenId,
}: {
  readonly storeId: BigIntId;
  readonly activeScreenId: string;
}): React.ReactElement {
  const { me } = useAuthSession();
  const canSeePi =
    me?.user.effective_permissions.commercial_allowed === true || hasAllowedScreen(me, 's_ch2_pi');
  const allLinks: ReadonlyArray<{ readonly id: string; readonly label: string; readonly to: string }> = [
    { id: 's_store', label: 'Store home', to: `/stores/${storeId}` },
    { id: 's_ch2_sdr', label: '2.1 SDR', to: `/stores/${storeId}/ch2/sdr` },
    { id: 's_ch2_render', label: '2.3 Design set', to: `/stores/${storeId}/ch2/design` },
    { id: 's_ch2_storeid', label: '2.A Store ID', to: `/stores/${storeId}/ch2/store-id` },
    ...(canSeePi
      ? [{ id: 's_ch2_pi', label: '2.B–2.E Vendor advance', to: `/stores/${storeId}/ch2/vendor-advance` }]
      : []),
    { id: 's_ch2_score', label: 'Agency score', to: `/stores/${storeId}/ch2/agency-score` },
    { id: 's_ch2_deviation', label: 'Deviations', to: `/stores/${storeId}/ch2/deviations` },
    { id: 's_ch2_pack', label: '2.F Design pack', to: `/stores/${storeId}/ch2/pack` },
    { id: 's_ch2_pack_review', label: '2.G Pack review', to: `/stores/${storeId}/ch2/pack/review` },
  ];
  const links = allLinks;

  return (
    <nav
      aria-label="Chapter 2 Design navigation"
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
              border: isCurrent ? '1px solid var(--border-accent)' : '1px solid var(--border-subtle)',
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

export function FrozenStoreBanner({
  storeId,
  isFrozen,
}: {
  readonly storeId: BigIntId;
  readonly isFrozen: boolean;
}): React.ReactElement | null {
  if (!isFrozen) return null;
  return (
    <div
      role="alert"
      data-testid="ch2-frozen-banner"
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
      <span>Uploads and drafts are held; formal approvals and releases stay disabled until cleared.</span>
      <Link
        to={`/stores/${storeId}/ch1/blockers`}
        style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
      >
        Open Hard Blocker
      </Link>
    </div>
  );
}

/** Render unpriced store_boq_line rows with dynamic `extra_fields_json` columns (`DM-W458`, zero money columns `DM-W77`). */
export function renderDynamicBoqLinesTable(
  lines: readonly Record<string, unknown>[],
  declaredExtraColumns?: readonly string[],
): React.ReactElement {
  const extraCols = collectDynamicExtraColumns(
    declaredExtraColumns,
    lines as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
  );

  if (lines.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
        No unpriced BOQ lines submitted yet.
      </p>
    );
  }

  return (
    <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
      <table
        data-testid="ch2-boq-lines-table"
        style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}
      >
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)' }}>
            <th style={{ padding: '8px' }}>#</th>
            <th style={{ padding: '8px' }}>Item code</th>
            <th style={{ padding: '8px' }}>Package</th>
            <th style={{ padding: '8px' }}>Title / Spec</th>
            <th style={{ padding: '8px' }}>Unit</th>
            <th style={{ padding: '8px' }}>Qty</th>
            <th style={{ padding: '8px' }}>Remarks</th>
            {extraCols.map((col) => (
              <th key={col} data-extra-column={col} style={{ padding: '8px', color: 'var(--text-accent)' }}>
                {col} (extra)
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line, idx) => {
            const extras = asRecord(line['extra_fields_json'] ?? line['extra_fields']) ?? {};
            return (
              <tr key={asString(line['id'], String(idx))} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                  {asNumber(line['line_no'], idx + 1)}
                </td>
                <td style={{ padding: '8px', fontWeight: 600, color: 'var(--text-heading)' }}>
                  {asString(line['item_code'], '—')}
                </td>
                <td style={{ padding: '8px' }}>
                  {asString(line['work_category'], String(asNumber(line['package_code'], 0) || '—'))}
                </td>
                <td style={{ padding: '8px' }}>
                  <div style={{ color: 'var(--text-heading)', fontWeight: 600 }}>
                    {asString(line['title'], '—')}
                  </div>
                  {asString(line['specification']) ? (
                    <div style={{ color: 'var(--text-muted)' }}>{asString(line['specification'])}</div>
                  ) : null}
                </td>
                <td style={{ padding: '8px' }}>{asString(line['unit'], '—')}</td>
                <td style={{ padding: '8px', fontWeight: 600 }}>{asString(line['quantity'], '—')}</td>
                <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                  {asString(line['store_remarks'], '—')}
                </td>
                {extraCols.map((col) => {
                  const val = extras[col];
                  return (
                    <td key={col} style={{ padding: '8px' }}>
                      {val === null || val === undefined || val === '' ? '—' : String(val)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
