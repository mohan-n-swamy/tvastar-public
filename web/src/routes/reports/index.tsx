// rigor: small (leaf worker under repo-root .rigor.md)
// Slice `013-tvastra-reports` web routes (`specs/015-tvastra-lld/29-reports.md`).
// Thin data-wiring route components mounting compiled `.dc.html` boards from `../../generated/reports/`
// (`E7`, `U0`, `DM-W444`) for all 7 `s_rep_*` screens:
//   1. `ProgrammeProgressRoute` (`/reports/progress`, `s_rep_progress`) — 8 restored InfraLead metrics (`DM-W453`)
//      + commercial redaction notice when `commercial_visible === false` (`DM-W307`)
//   2. `PaymentsReportRoute`    (`/reports/payments`, `s_rep_payments`)
//   3. `BottlenecksRoute`       (`/reports/bottlenecks`, `s_rep_bottlenecks`)
//   4. `PhotoReviewRoute`       (`/reports/photos`, `s_rep_photos`)
//   5. `ProjectTimelineRoute`   (`/reports/timeline/:storeId`, `s_rep_timeline`)
//   6. `SiteDocumentsRoute`     (`/reports/documents/:storeId`, `s_rep_documents`)
//   7. `RiskRegisterRoute`      (`/reports/risks`, `s_rep_risks`)
// Wired with open Zone/City/Cluster/Store filter bar (`DM-W460`), scoped CSV download, 2x DPR PNG chart export,
// and closed-by-default `RulesDrawer` (`DM-W318`, `DM-W366`, `DM-W426`).
// Commercial boards (`ProgrammeProgressDesk`, `PaymentsReportDesk`) gate static rupee fixture markup when
// `commercial_visible === false` / `!commercialAllowed` (`DM-W307`). Zero hardcoded role maps (`DM-W459`).

import * as React from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  indiaDateFromInstant,
  paiseFromWireNumber,
  paiseToRupeesString,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
} from '@tvastar/core';
import {
  BottlenecksDesk,
  BottlenecksDeskFixtureProps,
  PaymentsReportDesk,
  PaymentsReportDeskFixtureProps,
  PhotoReview,
  PhotoReviewDesk,
  PhotoReviewDeskFixtureProps,
  PhotoReviewFixtureProps,
  ProgrammeProgressDesk,
  ProgrammeProgressDeskFixtureProps,
  ProjectTimeline,
  ProjectTimelineDesk,
  ProjectTimelineDeskFixtureProps,
  ProjectTimelineFixtureProps,
  RiskRegisterDesk,
  RiskRegisterDeskFixtureProps,
  SiteDocuments,
  SiteDocumentsDesk,
  SiteDocumentsDeskFixtureProps,
  SiteDocumentsFixtureProps,
} from '../../generated/reports';
import {
  apiGet,
  apiGetList,
  buildApiUrl,
  hasAllowedScreen,
  isApiClientError,
  subscribeInvalidations,
  type AuthMePayload,
} from '../../api/client';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { downloadChartAsPng, formatIstTimestamp } from '../../lib/export/png';
import { CompiledBoardShell, useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';

// ---------------------------------------------------------------------------
// Shared types & report constants (self-contained for parallel wave builds)
// ---------------------------------------------------------------------------

export type ReportScreenId =
  | 's_rep_progress'
  | 's_rep_payments'
  | 's_rep_bottlenecks'
  | 's_rep_photos'
  | 's_rep_timeline'
  | 's_rep_documents'
  | 's_rep_risks';

export type ReportPeriodKey = 'this_month' | 'this_quarter' | 'last_90_days' | 'ytd' | 'all_open' | 'custom';

export interface ReportFilterState {
  readonly zone_id: string;
  readonly city_id: string;
  readonly cluster_id: string;
  readonly store_id: string;
  readonly pm_user_id: string;
  readonly vendor_company_id: string;
  readonly project_type_code: string;
  readonly period: ReportPeriodKey;
  readonly from_date: string;
  readonly to_date: string;
  readonly risk_kind: string;
  readonly report_date: string;
}

interface FilterOptionZone {
  readonly id: BigIntId;
  readonly zone_code: string;
  readonly name: string;
  readonly extra_fields_json?: ExtraFieldsMap;
}
interface FilterOptionCity {
  readonly id: BigIntId;
  readonly zone_id: BigIntId | null;
  readonly city_code: string;
  readonly name: string;
  readonly extra_fields_json?: ExtraFieldsMap;
}
interface FilterOptionCluster {
  readonly id: BigIntId;
  readonly city_id: BigIntId;
  readonly cluster_code: string;
  readonly name: string;
  readonly store_manager_name?: string | null;
  readonly extra_fields_json?: ExtraFieldsMap;
}
interface FilterOptionStore {
  readonly id: BigIntId;
  readonly store_code?: string | null;
  readonly property_ref: string;
  readonly name: string;
  readonly extra_fields_json?: ExtraFieldsMap;
}
interface FilterOptionPm {
  readonly id: BigIntId;
  readonly display_name: string;
}
interface FilterOptionVendor {
  readonly id: BigIntId;
  readonly legal_name: string;
  readonly vendor_kind_code: CodeInt;
}
interface ReportFiltersOptions {
  readonly zones: readonly FilterOptionZone[];
  readonly cities: readonly FilterOptionCity[];
  readonly clusters: readonly FilterOptionCluster[];
  readonly pms: readonly FilterOptionPm[];
  readonly vendors: readonly FilterOptionVendor[];
  readonly stores: readonly FilterOptionStore[];
  readonly project_types: ReadonlyArray<{ readonly code: CodeInt; readonly alias: string }>;
  readonly risk_kinds: ReadonlyArray<{ readonly key: string; readonly label: string }>;
  readonly default_period: ReportPeriodKey;
}

interface ReportMetaPayload {
  readonly screen_id: ReportScreenId;
  readonly data_as_of_utc: string;
  readonly period_label: string;
  readonly audience_roles: ReadonlyArray<{ readonly code: CodeInt; readonly alias: string }>;
  readonly master_versions: ReadonlyArray<{
    readonly kind_code: CodeInt;
    readonly kind_alias: string;
    readonly version_no: number;
    readonly effective_from_utc: string;
  }>;
  readonly omissions: ReadonlyArray<{ readonly code: string; readonly count: number; readonly message: string }>;
  readonly commercial_visible: boolean;
}

interface TripletPayload {
  readonly p50_days: number | null;
  readonly p90_days: number | null;
  readonly store_count: number;
  readonly limit_days: number | null;
  readonly tone: 'green' | 'amber' | 'red' | null;
}

export const REPORT_PERIOD_OPTIONS: ReadonlyArray<{ readonly value: ReportPeriodKey; readonly label: string }> = [
  { value: 'this_month', label: 'This month' },
  { value: 'this_quarter', label: 'This quarter' },
  { value: 'last_90_days', label: 'Last 90 days' },
  { value: 'ytd', label: 'Year to date' },
  { value: 'all_open', label: 'All open' },
  { value: 'custom', label: 'Custom range' },
];

export const REPORT_COMMERCIAL_HIDDEN_COPY =
  'Commercial figures are hidden for your role (DM-W307). Non-commercial schedule, opening, bottleneck, and snag metrics remain visible.' as const;

// ---------------------------------------------------------------------------
// Token-only styles (zero hand-rolled palette)
// ---------------------------------------------------------------------------

const CARD_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

const ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--sp-2)',
  alignItems: 'center',
};

const GRID_STYLE: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: 'var(--sp-3)',
};

const INPUT_STYLE: React.CSSProperties = {
  minHeight: '36px',
  padding: '4px 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-2)',
};

const BTN_STYLE = (disabled: boolean, primary = false): React.CSSProperties => ({
  minHeight: '36px',
  padding: '0 12px',
  borderRadius: '4px',
  border: primary ? 0 : '1px solid var(--border-default)',
  background: disabled ? 'var(--border-subtle)' : primary ? 'var(--accent)' : 'var(--surface-page)',
  color: disabled ? 'var(--text-muted)' : primary ? 'var(--text-on-accent)' : 'var(--text-heading)',
  fontWeight: primary ? 700 : 600,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
  display: 'inline-flex',
  alignItems: 'center',
  textDecoration: 'none',
});

const CELL_STYLE: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border-subtle)',
  textAlign: 'left',
  fontSize: 'var(--ft-2)',
  verticalAlign: 'top',
};

const MUTED_TEXT: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--ft-2)',
  color: 'var(--text-muted)',
};

const LABEL_STYLE: React.CSSProperties = {
  fontSize: 'var(--ft-2)',
  color: 'var(--text-muted)',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
};

// ---------------------------------------------------------------------------
// Safe parsers & formatters
// ---------------------------------------------------------------------------

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}
function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}
function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}
/** Safely unwrap a list response: bare array, `{ items: [] }`, or `{ data: [] }`; anything else → `[]`. */
function unwrapList<T = Record<string, unknown>>(raw: unknown): readonly T[] {
  if (Array.isArray(raw)) return raw as readonly T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    if (Array.isArray(rec['items'])) return rec['items'] as readonly T[];
    if (Array.isArray(rec['data'])) return rec['data'] as readonly T[];
  }
  return [];
}

function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return unwrapList<T>(v);
}

/** Integer paise -> Indian-grouped INR string (`E3`, zero float arithmetic). */
function formatInrPaise(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isSafeInteger(paise)) return '—';
  const rupees = paiseToRupeesString(paiseFromWireNumber(paise));
  const negative = rupees.startsWith('-');
  const unsigned = negative ? rupees.slice(1) : rupees;
  const [whole = '0', frac = '00'] = unsigned.split('.');
  const grouped =
    whole.length > 3
      ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`
      : whole;
  return `${negative ? '-' : ''}₹${grouped}.${frac}`;
}

function formatTriplet(t: TripletPayload | null | undefined): string {
  if (!t || t.store_count === 0) return 'No data (n=0)';
  const p50 = t.p50_days !== null ? `${t.p50_days}d` : '—';
  const p90 = t.p90_days !== null ? `${t.p90_days}d` : '—';
  const lim = t.limit_days !== null ? ` · limit ${t.limit_days}d` : '';
  return `P50 ${p50} · P90 ${p90} (n=${t.store_count}${lim})`;
}

function parseTriplet(raw: unknown): TripletPayload {
  const r = asRecord(raw);
  const rawTone = r?.['tone'];
  const tone: TripletPayload['tone'] =
    rawTone === 'green' || rawTone === 'amber' || rawTone === 'red' ? rawTone : null;
  return {
    p50_days: asNullableNumber(r?.['p50_days']),
    p90_days: asNullableNumber(r?.['p90_days']),
    store_count: asNumber(r?.['store_count'], 0),
    limit_days: asNullableNumber(r?.['limit_days']),
    tone,
  };
}

function parseReportMeta(raw: unknown, fallbackScreen: ReportScreenId): ReportMetaPayload | null {
  const r = asRecord(raw);
  if (!r) return null;
  return {
    screen_id: (asNullableString(r['screen_id']) as ReportScreenId | null) ?? fallbackScreen,
    data_as_of_utc: asString(r['data_as_of_utc'], new Date().toISOString()),
    period_label: asString(r['period_label'], ''),
    audience_roles: asArray<Record<string, unknown>>(r['audience_roles']).map((item) => ({
      code: asNumber(item['code'], 0),
      alias: asString(item['alias'], ''),
    })),
    master_versions: asArray<Record<string, unknown>>(r['master_versions']).map((item) => ({
      kind_code: asNumber(item['kind_code'], 0),
      kind_alias: asString(item['kind_alias'], ''),
      version_no: asNumber(item['version_no'], 0),
      effective_from_utc: asString(item['effective_from_utc'], ''),
    })),
    omissions: asArray<Record<string, unknown>>(r['omissions']).map((item) => ({
      code: asString(item['code'], ''),
      count: asNumber(item['count'], 0),
      message: asString(item['message'], ''),
    })),
    commercial_visible: asBoolean(r['commercial_visible'], false),
  };
}

function describeError(err: unknown, fallback: string): string {
  return isApiClientError(err) ? `${err.message} (${err.code})` : fallback;
}

type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function deriveBoardState(online: boolean, error: unknown, isEmpty: boolean): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

function extractStageLine(root: Record<string, unknown> | null): StageLineData | null {
  const raw = asRecord(root?.['stage_line']);
  if (raw && Array.isArray(raw['dots']) && raw['projectLine'] && raw['siteToRetail']) {
    return raw as unknown as StageLineData;
  }
  return null;
}

// ---------------------------------------------------------------------------
// `.dc.html` link interceptor for Reports boards
// ---------------------------------------------------------------------------

export function resolveReportsDcLink(rawHref: string | null, storeId: string | null): string | null {
  if (!rawHref) return null;
  if (rawHref === '#assistant') return '/assistant';
  if (rawHref === '#profile') return '/profile';
  const base = (rawHref.split('#')[0]?.split('?')[0] ?? '').split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;
  switch (base) {
    case 'ProgrammeProgressDesk.dc.html':
      return '/reports/progress';
    case 'PaymentsReportDesk.dc.html':
      return '/reports/payments';
    case 'BottlenecksDesk.dc.html':
      return '/reports/bottlenecks';
    case 'RiskRegisterDesk.dc.html':
      return '/reports/risks';
    case 'PhotoReview.dc.html':
    case 'PhotoReviewDesk.dc.html':
      return '/reports/photos';
    case 'ProjectTimeline.dc.html':
    case 'ProjectTimelineDesk.dc.html':
      return sid ? `/reports/timeline/${sid}` : '/board';
    case 'SiteDocuments.dc.html':
    case 'SiteDocumentsDesk.dc.html':
      return sid ? `/reports/documents/${sid}` : '/board';
    case 'InsightsKaizen.dc.html':
    case 'InsightsKaizenDesk.dc.html':
      return '/insights/kaizen';
    case 'Ch3ProcTracker.dc.html':
    case 'Ch3ProcTrackerDesk.dc.html':
      return sid ? `/stores/${sid}/ch3/procurement` : '/views/procurement';
    case 'Ch4ConfirmUpdates.dc.html':
    case 'Ch4ConfirmUpdatesDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/confirm-updates` : '/tasks';
    case 'Ch4Delay.dc.html':
    case 'Ch4DelayDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/delays` : '/board';
    case 'Ch4Schedule.dc.html':
    case 'Ch4ScheduleDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/schedule` : '/board';
    case 'Ch4Dpr.dc.html':
    case 'Ch4DprDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/dpr` : '/board';
    case 'Ch6HandoverDoc.dc.html':
    case 'Ch6HandoverDocDesk.dc.html':
      return sid ? `/stores/${sid}/ch6/handover-doc` : '/board';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return sid ? `/stores/${sid}` : '/board';
    case 'Assistant.dc.html':
    case 'AssistantDesk.dc.html':
      return '/assistant';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Data & filter hooks (keeps last good payload on offline/refresh fail — 29 §2.5)
// ---------------------------------------------------------------------------

function useReportFilters(
  screenId: ReportScreenId,
  defaultPeriod: ReportPeriodKey,
): {
  readonly filters: ReportFilterState;
  readonly options: ReportFiltersOptions | null;
  readonly setFilter: <K extends keyof ReportFilterState>(key: K, value: ReportFilterState[K]) => void;
  readonly resetFilters: () => void;
  readonly filterSummary: string;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const [options, setOptions] = React.useState<ReportFiltersOptions | null>(null);

  const filters: ReportFilterState = React.useMemo(
    () => ({
      zone_id: searchParams.get('zone_id') ?? '',
      city_id: searchParams.get('city_id') ?? '',
      cluster_id: searchParams.get('cluster_id') ?? '',
      store_id: searchParams.get('store_id') ?? '',
      pm_user_id: searchParams.get('pm_user_id') ?? '',
      vendor_company_id: searchParams.get('vendor_company_id') ?? '',
      project_type_code: searchParams.get('project_type_code') ?? '',
      period: (searchParams.get('period') as ReportPeriodKey | null) ?? defaultPeriod,
      from_date: searchParams.get('from_date') ?? '',
      to_date: searchParams.get('to_date') ?? '',
      risk_kind: searchParams.get('risk_kind') ?? '',
      report_date: searchParams.get('report_date') ?? '',
    }),
    [searchParams, defaultPeriod],
  );

  React.useEffect(() => {
    const controller = new AbortController();
    void apiGet<ReportFiltersOptions>(
      '/reports/filters',
      {
        screen_id: screenId,
        zone_id: filters.zone_id || undefined,
        city_id: filters.city_id || undefined,
        cluster_id: filters.cluster_id || undefined,
      },
      { signal: controller.signal },
    )
      .then((res) => {
        const raw = res.data as unknown as Partial<ReportFiltersOptions> | null;
        setOptions({
          zones: unwrapList(raw?.zones),
          cities: unwrapList(raw?.cities),
          clusters: unwrapList(raw?.clusters),
          pms: unwrapList(raw?.pms),
          vendors: unwrapList(raw?.vendors),
          stores: unwrapList(raw?.stores),
          project_types: unwrapList(raw?.project_types),
          risk_kinds: unwrapList(raw?.risk_kinds),
          default_period: raw?.default_period ?? 'this_quarter',
        });
      })
      .catch(() => {
        // Keep last loaded filter options if offline or transient error
      });
    return () => controller.abort();
  }, [screenId, filters.zone_id, filters.city_id, filters.cluster_id]);

  const setFilter = React.useCallback(
    <K extends keyof ReportFilterState>(key: K, value: ReportFilterState[K]) => {
      const next = new URLSearchParams(searchParams);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      // Cascade open geography resets (Zone -> City -> Cluster -> Store, DM-W460)
      if (key === 'zone_id') {
        next.delete('city_id');
        next.delete('cluster_id');
        next.delete('store_id');
      } else if (key === 'city_id') {
        next.delete('cluster_id');
        next.delete('store_id');
      } else if (key === 'cluster_id') {
        next.delete('store_id');
      }
      if (key === 'period' && value !== 'custom') {
        next.delete('from_date');
        next.delete('to_date');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const resetFilters = React.useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const filterSummary = React.useMemo(() => {
    const parts: string[] = [];
    if (filters.zone_id) {
      const name = options?.zones.find((z) => z.id === filters.zone_id)?.name ?? filters.zone_id;
      parts.push(`Zone: ${name}`);
    }
    if (filters.city_id) {
      const name = options?.cities.find((c) => c.id === filters.city_id)?.name ?? filters.city_id;
      parts.push(`City: ${name}`);
    }
    if (filters.cluster_id) {
      const name = options?.clusters.find((cl) => cl.id === filters.cluster_id)?.name ?? filters.cluster_id;
      parts.push(`Cluster: ${name}`);
    }
    if (filters.store_id) {
      const name = options?.stores.find((s) => s.id === filters.store_id)?.name ?? filters.store_id;
      parts.push(`Store: ${name}`);
    }
    if (filters.pm_user_id) {
      const name = options?.pms.find((p) => p.id === filters.pm_user_id)?.display_name ?? filters.pm_user_id;
      parts.push(`PM: ${name}`);
    }
    if (filters.vendor_company_id) {
      const name =
        options?.vendors.find((v) => v.id === filters.vendor_company_id)?.legal_name ??
        filters.vendor_company_id;
      parts.push(`Vendor: ${name}`);
    }
    if (filters.project_type_code) {
      const alias =
        options?.project_types.find((t) => String(t.code) === filters.project_type_code)?.alias ??
        filters.project_type_code;
      parts.push(`Type: ${alias}`);
    }
    if (filters.risk_kind) {
      const label = options?.risk_kinds.find((k) => k.key === filters.risk_kind)?.label ?? filters.risk_kind;
      parts.push(`Risk: ${label}`);
    }
    if (filters.report_date) {
      parts.push(`Date: ${filters.report_date}`);
    } else {
      parts.push(`Period: ${filters.period}`);
    }
    return parts.join(' · ');
  }, [filters, options]);

  return { filters, options, setFilter, resetFilters, filterSummary };
}

interface ReportReadResult<T> {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

function useReportRead<T>(
  path: string | null,
  query: Record<string, string | number | boolean | null | undefined> | undefined,
  tables: readonly string[],
  storeId?: string | null,
): ReportReadResult<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [loading, setLoading] = React.useState<boolean>(path !== null);
  const [tick, setTick] = React.useState<number>(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);
  const queryKey = JSON.stringify(query ?? {});
  const tablesKey = tables.join(',');

  React.useEffect(() => {
    if (path === null) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    void apiGet<T>(path, query, { signal: controller.signal })
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        // Per 29-reports.md §2.5: keep last good payload on screen if refresh fails
        setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, queryKey, tick]);

  React.useEffect(() => {
    if (path === null) return undefined;
    return subscribeInvalidations(
      () => reload(),
      storeId ? { storeId, tables: tablesKey.split(',') } : { tables: tablesKey.split(',') },
    );
  }, [path, storeId, tablesKey, reload]);

  return { data, error, loading, reload };
}

// ---------------------------------------------------------------------------
// Shared presentational strips: Nav, Filter Bar, Meta Header, Download Actions
// ---------------------------------------------------------------------------

function ReportsNavStrip({
  activeScreenId,
  storeId,
}: {
  readonly activeScreenId: ReportScreenId;
  readonly storeId?: string | null;
}): React.ReactElement {
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const links: ReadonlyArray<{ readonly id: ReportScreenId; readonly label: string; readonly to: string }> = [
    { id: 's_rep_progress', label: 'Programme progress', to: '/reports/progress' },
    { id: 's_rep_payments', label: 'Payments', to: '/reports/payments' },
    { id: 's_rep_bottlenecks', label: 'Bottlenecks', to: '/reports/bottlenecks' },
    { id: 's_rep_risks', label: 'Risk register', to: '/reports/risks' },
    { id: 's_rep_photos', label: 'Daily photos', to: '/reports/photos' },
    ...(sid
      ? [
          { id: 's_rep_timeline' as const, label: 'Project timeline', to: `/reports/timeline/${sid}` },
          { id: 's_rep_documents' as const, label: 'Site documents', to: `/reports/documents/${sid}` },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Reports navigation"
      data-testid="reports-nav-strip"
      style={{ ...ROW_STYLE, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 'var(--sp-3)' }}
    >
      {links.map((item) => {
        const current = item.id === activeScreenId;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={current ? 'page' : undefined}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              border: current ? '1px solid var(--border-accent)' : '1px solid var(--border-subtle)',
              background: current ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
              color: current ? 'var(--text-heading)' : 'var(--text-muted)',
              fontSize: 'var(--ft-2)',
              fontWeight: current ? 700 : 600,
              textDecoration: 'none',
            }}
          >
            {item.label}
          </Link>
        );
      })}
      <Link to="/reports/packs" style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
        Programme packs
      </Link>
      <Link to="/insights" style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
        Insights
      </Link>
    </nav>
  );
}

function ReportFilterBar({
  filters,
  options,
  setFilter,
  resetFilters,
  showProjectType = false,
  showPm = true,
  showVendor = true,
  showStore = false,
  showPeriod = true,
  showRiskKind = false,
  showReportDate = false,
}: {
  readonly filters: ReportFilterState;
  readonly options: ReportFiltersOptions | null;
  readonly setFilter: <K extends keyof ReportFilterState>(key: K, value: ReportFilterState[K]) => void;
  readonly resetFilters: () => void;
  readonly showProjectType?: boolean;
  readonly showPm?: boolean;
  readonly showVendor?: boolean;
  readonly showStore?: boolean;
  readonly showPeriod?: boolean;
  readonly showRiskKind?: boolean;
  readonly showReportDate?: boolean;
}): React.ReactElement {
  return (
    <section
      aria-label="Report filters"
      data-testid="report-filter-bar"
      style={{ ...CARD_STYLE, gap: 'var(--sp-2)' }}
    >
      <div style={ROW_STYLE}>
        <label style={LABEL_STYLE}>
          <span>Zone</span>
          <select
            aria-label="Zone"
            value={filters.zone_id}
            onChange={(e) => setFilter('zone_id', e.target.value)}
            style={INPUT_STYLE}
          >
            <option value="">All zones</option>
            {(options?.zones ?? []).map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} ({z.zone_code})
              </option>
            ))}
          </select>
        </label>

        <label style={LABEL_STYLE}>
          <span>City</span>
          <select
            aria-label="City"
            value={filters.city_id}
            onChange={(e) => setFilter('city_id', e.target.value)}
            style={INPUT_STYLE}
          >
            <option value="">All cities</option>
            {(options?.cities ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.city_code})
              </option>
            ))}
          </select>
        </label>

        <label style={LABEL_STYLE}>
          <span>Cluster</span>
          <select
            aria-label="Cluster"
            value={filters.cluster_id}
            onChange={(e) => setFilter('cluster_id', e.target.value)}
            style={INPUT_STYLE}
          >
            <option value="">All clusters</option>
            {(options?.clusters ?? []).map((cl) => (
              <option key={cl.id} value={cl.id}>
                {cl.name} ({cl.cluster_code})
              </option>
            ))}
          </select>
        </label>

        {showStore ? (
          <label style={LABEL_STYLE}>
            <span>Store</span>
            <select
              aria-label="Store"
              value={filters.store_id}
              onChange={(e) => setFilter('store_id', e.target.value)}
              style={INPUT_STYLE}
            >
              <option value="">All stores</option>
              {(options?.stores ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.store_code ?? s.property_ref} — {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showProjectType ? (
          <label style={LABEL_STYLE}>
            <span>Project type</span>
            <select
              aria-label="Project type"
              value={filters.project_type_code}
              onChange={(e) => setFilter('project_type_code', e.target.value)}
              style={INPUT_STYLE}
            >
              <option value="">All types</option>
              {(options?.project_types ?? []).map((t) => (
                <option key={t.code} value={String(t.code)}>
                  {t.alias}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showPm ? (
          <label style={LABEL_STYLE}>
            <span>PM</span>
            <select
              aria-label="PM"
              value={filters.pm_user_id}
              onChange={(e) => setFilter('pm_user_id', e.target.value)}
              style={INPUT_STYLE}
            >
              <option value="">All PMs</option>
              {(options?.pms ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showVendor ? (
          <label style={LABEL_STYLE}>
            <span>Vendor</span>
            <select
              aria-label="Vendor"
              value={filters.vendor_company_id}
              onChange={(e) => setFilter('vendor_company_id', e.target.value)}
              style={INPUT_STYLE}
            >
              <option value="">All vendors</option>
              {(options?.vendors ?? []).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.legal_name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showRiskKind ? (
          <label style={LABEL_STYLE}>
            <span>Risk kind</span>
            <select
              aria-label="Risk kind"
              value={filters.risk_kind}
              onChange={(e) => setFilter('risk_kind', e.target.value)}
              style={INPUT_STYLE}
            >
              <option value="">All risks</option>
              {(options?.risk_kinds ?? []).map((rk) => (
                <option key={rk.key} value={rk.key}>
                  {rk.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showReportDate ? (
          <label style={LABEL_STYLE}>
            <span>Report date (IST)</span>
            <input
              type="date"
              aria-label="Report date"
              value={filters.report_date}
              onChange={(e) => setFilter('report_date', e.target.value)}
              style={INPUT_STYLE}
            />
          </label>
        ) : null}

        {showPeriod ? (
          <>
            <label style={LABEL_STYLE}>
              <span>Period</span>
              <select
                aria-label="Period"
                value={filters.period}
                onChange={(e) => setFilter('period', e.target.value as ReportPeriodKey)}
                style={INPUT_STYLE}
              >
                {REPORT_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            {filters.period === 'custom' ? (
              <>
                <label style={LABEL_STYLE}>
                  <span>From (IST)</span>
                  <input
                    type="date"
                    aria-label="From date"
                    value={filters.from_date}
                    onChange={(e) => setFilter('from_date', e.target.value)}
                    style={INPUT_STYLE}
                  />
                </label>
                <label style={LABEL_STYLE}>
                  <span>To (IST)</span>
                  <input
                    type="date"
                    aria-label="To date"
                    value={filters.to_date}
                    onChange={(e) => setFilter('to_date', e.target.value)}
                    style={INPUT_STYLE}
                  />
                </label>
              </>
            ) : null}
          </>
        ) : null}

        <button
          type="button"
          onClick={resetFilters}
          style={{ ...BTN_STYLE(false), alignSelf: 'flex-end' }}
        >
          Reset filters
        </button>
      </div>
    </section>
  );
}

function ReportMetaBar({
  meta,
  online,
  csvHref,
  csvDisabled = false,
  onDownloadPng,
  pngBusy,
  pngNotice,
}: {
  readonly meta: ReportMetaPayload | null;
  readonly online: boolean;
  readonly csvHref?: string | null;
  readonly csvDisabled?: boolean;
  readonly onDownloadPng?: () => void;
  readonly pngBusy?: boolean;
  readonly pngNotice?: string | null;
}): React.ReactElement {
  return (
    <section
      aria-label="Report freshness and exports"
      data-testid="report-meta-bar"
      style={{ ...CARD_STYLE, gap: 'var(--sp-2)' }}
    >
      <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <strong style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
            {meta ? `Data as of ${formatIstTimestamp(meta.data_as_of_utc)}` : 'Loading report data…'}
            {meta?.period_label ? ` · ${meta.period_label}` : ''}
          </strong>
          {meta && meta.audience_roles.length > 0 ? (
            <span style={MUTED_TEXT}>
              Audience: {meta.audience_roles.map((r) => `${r.alias} (${r.code})`).join(', ')}
            </span>
          ) : null}
          {meta && meta.master_versions.length > 0 ? (
            <span style={MUTED_TEXT}>
              Master versions:{' '}
              {meta.master_versions.map((mv) => `${mv.kind_alias} v${mv.version_no}`).join(' · ')}
            </span>
          ) : null}
        </div>

        <div style={ROW_STYLE}>
          {onDownloadPng ? (
            <button
              type="button"
              data-testid="export-png-btn"
              disabled={pngBusy === true}
              onClick={onDownloadPng}
              style={BTN_STYLE(pngBusy === true)}
            >
              {pngBusy ? 'Downloading PNG…' : 'Download chart PNG (2x)'}
            </button>
          ) : null}
          {csvHref ? (
            online && !csvDisabled ? (
              <a href={csvHref} download data-testid="export-csv-link" style={BTN_STYLE(false, true)}>
                Download CSV
              </a>
            ) : (
              <button
                type="button"
                disabled
                data-testid="export-csv-disabled"
                style={BTN_STYLE(true)}
              >
                {csvDisabled ? 'CSV restricted' : 'CSV offline'}
              </button>
            )
          ) : null}
        </div>
      </div>

      {pngNotice ? (
        <span role="status" style={MUTED_TEXT}>
          {pngNotice}
        </span>
      ) : null}

      {meta && meta.omissions.length > 0 ? (
        <div style={{ ...ROW_STYLE, gap: 'var(--sp-3)' }} data-testid="report-omissions">
          {meta.omissions.map((o) => (
            <span
              key={o.code}
              style={{
                padding: '2px 8px',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
                fontSize: 'var(--ft-2)',
                color: 'var(--text-muted)',
              }}
            >
              {o.code}: {o.message} ({o.count})
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function CommercialRedactionNotice({ screenId }: { readonly screenId: ReportScreenId }): React.ReactElement {
  return (
    <div
      role="status"
      data-testid="report-commercial-redacted"
      data-screen-id={screenId}
      style={{
        ...CARD_STYLE,
        borderColor: 'var(--border-accent)',
        background: 'var(--surface-accent-soft)',
      }}
    >
      <strong style={{ color: 'var(--text-heading)' }}>Commercial figures are hidden for your role.</strong>
      <span style={MUTED_TEXT}>{REPORT_COMMERCIAL_HIDDEN_COPY}</span>
    </div>
  );
}

function ReportErrorBanner({
  error,
  onRetry,
}: {
  readonly error: unknown;
  readonly onRetry: () => void;
}): React.ReactElement | null {
  if (!error) return null;
  return (
    <div
      role="alert"
      data-testid="report-error-banner"
      style={{
        ...ROW_STYLE,
        border: '1px solid var(--text-danger)',
        color: 'var(--text-danger)',
        background: 'var(--surface-inset)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <span>{describeError(error, 'Could not refresh report. Last loaded figures stay below.')}</span>
      <button type="button" onClick={onRetry} style={{ ...BTN_STYLE(false), marginLeft: 'auto' }}>
        Try again
      </button>
    </div>
  );
}

function MetricCard({
  title,
  value,
  detail,
  testId,
}: {
  readonly title: string;
  readonly value: string;
  readonly detail?: string;
  readonly testId?: string;
}): React.ReactElement {
  return (
    <div style={CARD_STYLE} data-testid={testId}>
      <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)', fontWeight: 600 }}>{title}</span>
      <strong style={{ fontSize: 'var(--ft-4)', color: 'var(--text-heading)' }}>{value}</strong>
      {detail ? <span style={MUTED_TEXT}>{detail}</span> : null}
    </div>
  );
}

function HorizontalBarChartSvg({
  title,
  items,
}: {
  readonly title: string;
  readonly items: ReadonlyArray<{ readonly label: string; readonly value: number; readonly color: string }>;
}): React.ReactElement {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const rowHeight = 28;
  const height = Math.max(84, items.length * rowHeight + 36);
  const width = 560;
  const barStart = 150;
  const maxBarW = 340;

  return (
    <svg
      role="img"
      aria-label={title}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', maxWidth: `${width}px`, height: 'auto', display: 'block' }}
    >
      <text x={0} y={16} fill="var(--text-heading)" fontSize={13} fontWeight={600}>
        {title}
      </text>
      {items.length === 0 ? (
        <text x={0} y={48} fill="var(--text-muted)" fontSize={12}>
          No rows in the selected filter window.
        </text>
      ) : (
        items.map((item, idx) => {
          const y = 32 + idx * rowHeight;
          const barW = Math.max(2, Math.round((item.value / maxVal) * maxBarW));
          return (
            <g key={`${item.label}-${idx}`}>
              <text x={0} y={y + 14} fill="var(--text-body)" fontSize={12}>
                {item.label.slice(0, 22)}
              </text>
              <rect x={barStart} y={y + 2} width={barW} height={16} rx={3} fill={item.color} />
              <text x={barStart + barW + 8} y={y + 14} fill="var(--text-heading)" fontSize={12} fontWeight={600}>
                {item.value}
              </text>
            </g>
          );
        })
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Shared Frame for all 7 Report screens
// ---------------------------------------------------------------------------

function ReportsFrame({
  screenId,
  storeId = null,
  online,
  isDesktop,
  me,
  authLoading,
  commercialBoard,
  commercialVisible,
  board,
  live,
  children,
}: {
  readonly screenId: ReportScreenId;
  readonly storeId?: string | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  /** True when the compiled board contains static fixture rupee figures (`DM-W307`). */
  readonly commercialBoard: boolean;
  readonly commercialVisible: boolean;
  readonly board: React.ReactNode;
  /** Live API values merged over fixture `renderVals()` (keys match the compiled board). */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}): React.ReactElement {
  const navigate = useNavigate();
  const screenAllowed = me === null || hasAllowedScreen(me, screenId);

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const anchor = (evt.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveReportsDcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  // DM-W307 fail-closed gate: never mount static rupee fixture boards for non-commercial viewers
  const boardNode: React.ReactNode =
    commercialBoard && !commercialVisible ? (
      authLoading ? (
        <div style={{ padding: 'var(--sp-4)' }} data-testid="report-access-check">
          Checking access…
        </div>
      ) : (
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: 'var(--sp-4) var(--sp-6)' }}>
          <CommercialRedactionNotice screenId={screenId} />
        </div>
      )
    ) : (
      board
    );

  return (
    <CompiledBoardShell
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext="Report CSV export"
      showRulesDrawer={false}
      live={{
        subtitle: storeId ? `Store #${storeId}` : 'All stores in your scope',
        ...(online ? {} : { state: 'offline' }),
        ...(live ?? {}),
      }}
      board={<div onClick={handleBoardClick}>{boardNode}</div>}
    >
      <ReportsNavStrip activeScreenId={screenId} storeId={storeId} />

      {!screenAllowed ? (
        <div role="alert" data-testid="report-role-policy-restricted" style={CARD_STYLE}>
          <strong>Access restricted by role policy.</strong>
          <span style={MUTED_TEXT}>
            Your active DB <code>role_policy</code> does not admit screen <code>{screenId}</code> (DM-W459).
          </span>
        </div>
      ) : null}

      {children}

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

function usePngDownloadHandler(
  chartRef: React.RefObject<HTMLDivElement | null>,
  options: {
    readonly screenId: ReportScreenId;
    readonly chartSlug: string;
    readonly title: string;
    readonly dataAsOfUtc: string;
    readonly filterSummary: string;
  },
): { readonly busy: boolean; readonly notice: string | null; readonly trigger: () => void } {
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const trigger = React.useCallback(() => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    void downloadChartAsPng(chartRef.current, {
      screenId: options.screenId,
      chartSlug: options.chartSlug,
      title: options.title,
      dataAsOfUtc: options.dataAsOfUtc,
      filterSummary: options.filterSummary,
      dpr: 2,
    })
      .then((filename) => setNotice(`Downloaded ${filename}`))
      .catch((err: unknown) =>
        setNotice(err instanceof Error ? err.message : 'Could not export chart PNG.'),
      )
      .finally(() => setBusy(false));
  }, [busy, chartRef, options.screenId, options.chartSlug, options.title, options.dataAsOfUtc, options.filterSummary]);

  return { busy, notice, trigger };
}

// ---------------------------------------------------------------------------
// 1. `s_rep_progress` — Programme progress (`/reports/progress`)
// ---------------------------------------------------------------------------

export function ProgrammeProgressRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const { filters, options, setFilter, resetFilters, filterSummary } = useReportFilters(
    's_rep_progress',
    'this_quarter',
  );
  const chartRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () => ({
      zone_id: filters.zone_id || undefined,
      city_id: filters.city_id || undefined,
      cluster_id: filters.cluster_id || undefined,
      pm_user_id: filters.pm_user_id || undefined,
      vendor_company_id: filters.vendor_company_id || undefined,
      project_type_code: filters.project_type_code || undefined,
      period: filters.period,
      from_date: filters.period === 'custom' ? filters.from_date || undefined : undefined,
      to_date: filters.period === 'custom' ? filters.to_date || undefined : undefined,
    }),
    [filters],
  );

  const read = useReportRead<Record<string, unknown>>('/reports/programme-progress', query, [
    'store',
    'go_live_record',
    'design_deviation',
    'snag',
    'store_estimate',
    'uploaded_po',
    'payment_record',
  ]);

  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_progress');
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const commercialVisible = commercialAllowed && (meta ? meta.commercial_visible : true);

  const health = asRecord(data?.['health_counts']);
  const openings = asRecord(data?.['openings']);
  const siteToRetail = asRecord(data?.['site_to_retail']);
  const rentMetrics = asRecord(data?.['rent_metrics']);
  const costSummary = commercialVisible ? asRecord(data?.['cost_summary']) : null;

  // DM-W453: 8 restored InfraLead Programme Dashboard metrics
  const signoffToGolive = parseTriplet(data?.['signoff_to_golive']);
  const storesWithin16 = asRecord(data?.['stores_within_16_days']);
  const day16ToGolive = parseTriplet(data?.['day16_to_golive']);
  const funnel = asRecord(data?.['property_funnel']);
  const deviations = asRecord(data?.['design_deviations']);
  const deviationCostDelta = commercialVisible ? asRecord(deviations?.['commercial_cost_delta']) : null;
  const snags = asRecord(data?.['snags_per_store']);
  const criticalSnags = asRecord(snags?.['critical']);
  const nonCriticalSnags = asRecord(snags?.['non_critical']);
  const costPerSqft = commercialVisible ? asRecord(data?.['cost_per_sqft']) : null;
  const aboveCapex = commercialVisible ? asRecord(data?.['stores_above_capex_threshold']) : null;
  const stageBars = asArray<Record<string, unknown>>(data?.['stage_bars']);

  const csvHref = buildApiUrl('/reports/programme-progress/export', { ...query, format: 'csv' });
  const png = usePngDownloadHandler(chartRef, {
    screenId: 's_rep_progress',
    chartSlug: 'stage-distribution',
    title: 'Programme progress — stores by stage',
    dataAsOfUtc: meta?.data_as_of_utc ?? new Date().toISOString(),
    filterSummary,
  });

  const isEmpty = !read.loading && data !== null && asNumber(health?.['total_count'], 0) === 0;
  const boardState = deriveBoardState(online, read.error, isEmpty);
  const progressLive: Record<string, unknown> = data
    ? {
        report: data,
        topSub: `${asNumber(health?.['total_count'], 0)} stores`,
      }
    : {};

  return (
    <ReportsFrame
      screenId="s_rep_progress"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      commercialVisible={commercialVisible}
      live={progressLive}
      board={<ProgrammeProgressDesk {...ProgrammeProgressDeskFixtureProps} state={boardState} />}
    >
      <ReportFilterBar
        filters={filters}
        options={options}
        setFilter={setFilter}
        resetFilters={resetFilters}
        showProjectType
      />
      <ReportMetaBar
        meta={meta}
        online={online}
        csvHref={csvHref}
        onDownloadPng={png.trigger}
        pngBusy={png.busy}
        pngNotice={png.notice}
      />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      {/* Programme health counts only — never one programme colour (DM-W302) */}
      <section aria-label="Programme health counts" style={GRID_STYLE} data-testid="progress-health-counts">
        <MetricCard
          title="Green stores"
          value={String(asNumber(health?.['green_count'], 0))}
          detail="On pace"
        />
        <MetricCard
          title="Amber stores"
          value={String(asNumber(health?.['amber_count'], 0))}
          detail="Up to +2 calendar days"
        />
        <MetricCard
          title="Red stores"
          value={String(asNumber(health?.['red_count'], 0))}
          detail="More than +2 calendar days"
        />
        <MetricCard
          title="Openings vs target"
          value={`${asNumber(openings?.['opened_count'], 0)} / ${asNumber(openings?.['target_count'], 0)}`}
          detail={`Slipping out of quarter: ${asNumber(openings?.['slipping_out_of_quarter_count'], 0)}`}
        />
        <MetricCard
          title="Site to Retail (30d max)"
          value={formatTriplet(parseTriplet(siteToRetail?.['overall']))}
          detail="SQL P50/P90/N (never averages)"
        />
        <MetricCard
          title="Rent-free lost before handover"
          value={formatTriplet(parseTriplet(rentMetrics?.['rent_free_lost_before_handover']))}
          detail={`Rent paid pre-go-live: ${formatTriplet(parseTriplet(rentMetrics?.['rent_paid_before_golive']))}`}
        />
        {commercialVisible && costSummary ? (
          <MetricCard
            title="Programme spend vs estimate"
            value={`${formatInrPaise(asNumber(costSummary['committed_po_paise'], 0))} committed`}
            detail={`Estimate ${formatInrPaise(asNumber(costSummary['approved_estimate_paise'], 0))} · Paid ${formatInrPaise(asNumber(costSummary['paid_paise'], 0))}`}
            testId="progress-cost-summary"
          />
        ) : (
          <MetricCard
            title="Programme spend vs estimate"
            value="Hidden"
            detail="Commercial figures redacted for this role (DM-W307)"
            testId="progress-cost-redacted"
          />
        )}
      </section>

      {/* DM-W453: All 8 restored InfraLead Programme Dashboard metrics */}
      <section aria-label="InfraLead programme metrics" style={CARD_STYLE} data-testid="InfraLead-8-metrics-panel">
        <strong style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
          InfraLead programme dashboard metrics (DM-W453)
        </strong>
        <div style={GRID_STYLE}>
          <MetricCard
            testId="metric-signoff-to-golive"
            title="1. Sign-off (M1) to Go-live"
            value={formatTriplet(signoffToGolive)}
            detail="Property sign-off to live date (IST calendar days)"
          />
          <MetricCard
            testId="metric-stores-within-16-days"
            title="2. Stores within 16-day / template cap"
            value={
              storesWithin16
                ? `${asNumber(storesWithin16['delivered_within_cap_count'], 0)} / ${asNumber(storesWithin16['cap_evaluated_count'], 0)}${asNullableNumber(storesWithin16['share_pct']) !== null ? ` (${asNumber(storesWithin16['share_pct'], 0)}%)` : ''}`
                : '—'
            }
            detail={`ServiceHub <=16d: ${asNumber(storesWithin16?.['occ_within_16_days_count'], 0)}/${asNumber(storesWithin16?.['occ_completed_count'], 0)} · Build P50 ${asNullableNumber(storesWithin16?.['p50_build_days']) ?? '—'}d / P90 ${asNullableNumber(storesWithin16?.['p90_build_days']) ?? '—'}d`}
          />
          <MetricCard
            testId="metric-day16-to-golive"
            title="3. Day 16 (4.L) to Go-live"
            value={formatTriplet(day16ToGolive)}
            detail="Construction completion to live store opening"
          />
          <MetricCard
            testId="metric-property-funnel"
            title="4. Property funnel"
            value={`${asNumber(funnel?.['shortlisted_count'], 0)} shortlisted · ${asNumber(funnel?.['approved_count'], 0)} approved`}
            detail={`Rejected: ${asNumber(funnel?.['rejected_count'], 0)} · In eval: ${asNumber(funnel?.['in_evaluation_count'], 0)} · Rate: ${asNullableNumber(funnel?.['approval_rate_pct']) !== null ? `${asNumber(funnel?.['approval_rate_pct'], 0)}%` : '—'}`}
          />
          <MetricCard
            testId="metric-design-deviations"
            title="5. Design deviations"
            value={`${asNumber(deviations?.['raised_count'], 0)} raised (${asNumber(deviations?.['approved_count'], 0)} approved)`}
            detail={
              `Days delta total ${asNumber(deviations?.['approved_days_delta_total'], 0)}d (P50 ${asNullableNumber(deviations?.['approved_days_delta_p50']) ?? '—'}d)` +
              (commercialVisible && deviationCostDelta
                ? ` · Cost delta ${formatInrPaise(asNumber(deviationCostDelta['approved_cost_delta_total_paise'], 0))}`
                : ' · Cost delta hidden (DM-W307)')
            }
          />
          <MetricCard
            testId="metric-snags-per-store"
            title="6. Snags per store"
            value={`Critical P50 ${asNullableNumber(criticalSnags?.['p50_per_store']) ?? '—'} · Non-crit P50 ${asNullableNumber(nonCriticalSnags?.['p50_per_store']) ?? '—'}`}
            detail={`n=${asNumber(snags?.['store_count'], 0)} stores · Open crit ${asNumber(criticalSnags?.['open_count'], 0)} / non-crit ${asNumber(nonCriticalSnags?.['open_count'], 0)} (Admin ${asNumber(snags?.['admin_snags_total'], 0)}, Retail ${asNumber(snags?.['retail_snags_total'], 0)})`}
          />
          <MetricCard
            testId="metric-cost-per-sqft"
            title="7. Cost per sq ft"
            value={
              commercialVisible && costPerSqft
                ? `PO P50 ${formatInrPaise(asNullableNumber(asRecord(costPerSqft['committed_po'])?.['p50_paise_per_sqft']))}/sqft`
                : 'Hidden (DM-W307)'
            }
            detail={
              commercialVisible && costPerSqft
                ? `Est P50 ${formatInrPaise(asNullableNumber(asRecord(costPerSqft['estimated'])?.['p50_paise_per_sqft']))} · Billed P50 ${formatInrPaise(asNullableNumber(asRecord(costPerSqft['actual_billed'])?.['p50_paise_per_sqft']))}`
                : 'Commercial figures redacted for your role.'
            }
          />
          <MetricCard
            testId="metric-stores-above-12l"
            title="8. Stores above capex threshold"
            value={
              commercialVisible && aboveCapex
                ? `${asNumber(aboveCapex['stores_above_threshold_count'], 0)} / ${asNumber(aboveCapex['evaluated_store_count'], 0)}${asNullableNumber(aboveCapex['share_pct']) !== null ? ` (${asNumber(aboveCapex['share_pct'], 0)}%)` : ''}`
                : 'Hidden (DM-W307)'
            }
            detail={
              commercialVisible && aboveCapex
                ? `Threshold ${formatInrPaise(asNumber(aboveCapex['threshold_paise'], 0))} · Est ${asNumber(aboveCapex['above_by_estimate_count'], 0)} · PO ${asNumber(aboveCapex['above_by_committed_po_count'], 0)} · Billed ${asNumber(aboveCapex['above_by_billed_count'], 0)}`
                : 'Commercial figures redacted for your role.'
            }
          />
        </div>
      </section>

      {/* Live SVG chart container for 2x DPR PNG export */}
      <section ref={chartRef} style={CARD_STYLE} aria-label="Stores by stage chart">
        <HorizontalBarChartSvg
          title="Stores by stage"
          items={stageBars.map((bar) => ({
            label: asString(bar['stage_key'], 'stage'),
            value: asNumber(bar['store_count'], 0),
            color:
              asNumber(bar['red_count'], 0) > 0
                ? 'var(--text-danger)'
                : asNumber(bar['amber_count'], 0) > 0
                  ? 'var(--text-accent)'
                  : 'var(--text-success)',
          }))}
        />
      </section>
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. `s_rep_payments` — Payments report (`/reports/payments`)
// ---------------------------------------------------------------------------

export function PaymentsReportRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const { filters, options, setFilter, resetFilters, filterSummary } = useReportFilters(
    's_rep_payments',
    'all_open',
  );
  const chartRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () => ({
      zone_id: filters.zone_id || undefined,
      city_id: filters.city_id || undefined,
      cluster_id: filters.cluster_id || undefined,
      pm_user_id: filters.pm_user_id || undefined,
      vendor_company_id: filters.vendor_company_id || undefined,
      period: filters.period,
      from_date: filters.period === 'custom' ? filters.from_date || undefined : undefined,
      to_date: filters.period === 'custom' ? filters.to_date || undefined : undefined,
    }),
    [filters],
  );

  const read = useReportRead<Record<string, unknown>>('/reports/payments', query, [
    'store_estimate',
    'uploaded_po',
    'final_bill',
    'payment_record',
    'retention_record',
  ]);
  const [rows, setRows] = React.useState<readonly Record<string, unknown>[]>([]);

  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_payments');
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const commercialVisible = commercialAllowed && (meta ? meta.commercial_visible : true);

  React.useEffect(() => {
    if (!commercialVisible) {
      setRows([]);
      return undefined;
    }
    const controller = new AbortController();
    void apiGetList<Record<string, unknown>>('/reports/payments/rows', query, { signal: controller.signal })
      .then((res) => setRows(unwrapList<Record<string, unknown>>(res.data)))
      .catch(() => undefined);
    return () => controller.abort();
  }, [commercialVisible, query]);

  const tiles = asRecord(data?.['tiles']);
  const watchFlags = asRecord(data?.['watch_flags']);
  const byStore = asArray<Record<string, unknown>>(data?.['paid_vs_due_by_store']);
  const csvHref = buildApiUrl('/reports/payments/export', { ...query, format: 'csv' });
  const png = usePngDownloadHandler(chartRef, {
    screenId: 's_rep_payments',
    chartSlug: 'payments-by-store',
    title: 'Payments report — paid by store (INR)',
    dataAsOfUtc: meta?.data_as_of_utc ?? new Date().toISOString(),
    filterSummary,
  });

  const boardState = deriveBoardState(online, read.error, !read.loading && rows.length === 0 && byStore.length === 0);

  return (
    <ReportsFrame
      screenId="s_rep_payments"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      commercialVisible={commercialVisible}
      board={<PaymentsReportDesk {...PaymentsReportDeskFixtureProps} state={boardState} />}
    >
      <ReportFilterBar filters={filters} options={options} setFilter={setFilter} resetFilters={resetFilters} />
      <ReportMetaBar
        meta={meta}
        online={online}
        csvHref={csvHref}
        csvDisabled={!commercialVisible}
        onDownloadPng={commercialVisible ? png.trigger : undefined}
        pngBusy={png.busy}
        pngNotice={png.notice}
      />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      {!commercialVisible ? (
        <CommercialRedactionNotice screenId="s_rep_payments" />
      ) : (
        <>
          <section aria-label="Payment totals" style={GRID_STYLE} data-testid="payments-tiles">
            <MetricCard title="Approved estimates" value={formatInrPaise(asNumber(tiles?.['approved_estimate_paise'], 0))} />
            <MetricCard title="Committed POs" value={formatInrPaise(asNumber(tiles?.['committed_po_paise'], 0))} />
            <MetricCard title="Billed" value={formatInrPaise(asNumber(tiles?.['billed_paise'], 0))} detail={`${asNumber(tiles?.['billed_count'], 0)} bills`} />
            <MetricCard title="Paid" value={formatInrPaise(asNumber(tiles?.['paid_paise'], 0))} />
            <MetricCard title="Due now" value={formatInrPaise(asNumber(tiles?.['due_now_paise'], 0))} />
            <MetricCard
              title="Retention held"
              value={formatInrPaise(asNumber(tiles?.['retention_held_paise'], 0))}
              detail={`Due in 30d: ${formatInrPaise(asNumber(tiles?.['retention_due_30d_paise'], 0))} (${asNumber(watchFlags?.['retention_due_30d_count'], 0)})`}
            />
            <MetricCard
              title="Bills above PO"
              value={formatInrPaise(asNumber(tiles?.['over_po_paise'], 0))}
              detail={`${asNumber(watchFlags?.['over_po_count'], 0)} over-PO · Paid without NDC: ${asNumber(watchFlags?.['paid_without_ndc_count'], 0)}`}
            />
          </section>

          <section ref={chartRef} style={CARD_STYLE} aria-label="Paid by store chart">
            <HorizontalBarChartSvg
              title="Paid by store (₹ in thousands)"
              items={byStore.slice(0, 10).map((s) => ({
                label: `Store #${asString(s['store_id'], '?')}`,
                value: Math.round(asNumber(s['paid_paise'], 0) / 100_000),
                color: 'var(--accent)',
              }))}
            />
          </section>

          <section style={CARD_STYLE} aria-label="Store payment rows">
            <strong style={{ color: 'var(--text-heading)' }}>Store commercial summary ({rows.length})</strong>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={CELL_STYLE}>Store</th>
                    <th style={CELL_STYLE}>City</th>
                    <th style={CELL_STYLE}>Approved estimate</th>
                    <th style={CELL_STYLE}>Drill-down</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const sid = asString(r['store_id']);
                    return (
                      <tr key={sid}>
                        <td style={CELL_STYLE}>{asNullableString(r['store_code']) ?? `#${sid}`}</td>
                        <td style={CELL_STYLE}>{asString(r['city_name'], '—')}</td>
                        <td style={CELL_STYLE}>{formatInrPaise(asNumber(r['approved_estimate_paise'], 0))}</td>
                        <td style={CELL_STYLE}>
                          <Link to={`/stores/${encodeURIComponent(sid)}/ch6/payments`}>Payments</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 3. `s_rep_bottlenecks` — Bottlenecks (`/reports/bottlenecks`)
// ---------------------------------------------------------------------------

export function BottlenecksRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const { filters, options, setFilter, resetFilters, filterSummary } = useReportFilters(
    's_rep_bottlenecks',
    'this_quarter',
  );
  const chartRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () => ({
      zone_id: filters.zone_id || undefined,
      city_id: filters.city_id || undefined,
      cluster_id: filters.cluster_id || undefined,
      pm_user_id: filters.pm_user_id || undefined,
      vendor_company_id: filters.vendor_company_id || undefined,
      period: filters.period,
      from_date: filters.period === 'custom' ? filters.from_date || undefined : undefined,
      to_date: filters.period === 'custom' ? filters.to_date || undefined : undefined,
    }),
    [filters],
  );

  const read = useReportRead<Record<string, unknown>>('/reports/bottlenecks', query, ['task', 'store']);
  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_bottlenecks');
  const summary = asRecord(data?.['summary']);
  const gates = asArray<Record<string, unknown>>(data?.['ageing_by_gate']);
  const siteToRetail = asRecord(data?.['site_to_retail']);

  const csvHref = buildApiUrl('/reports/bottlenecks/export', { ...query, format: 'csv' });
  const png = usePngDownloadHandler(chartRef, {
    screenId: 's_rep_bottlenecks',
    chartSlug: 'ageing-by-gate',
    title: 'Bottlenecks — open items by gate',
    dataAsOfUtc: meta?.data_as_of_utc ?? new Date().toISOString(),
    filterSummary,
  });

  const boardState = deriveBoardState(online, read.error, !read.loading && data !== null && gates.length === 0);

  return (
    <ReportsFrame
      screenId="s_rep_bottlenecks"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      commercialVisible
      board={<BottlenecksDesk {...BottlenecksDeskFixtureProps} state={boardState} />}
    >
      <ReportFilterBar filters={filters} options={options} setFilter={setFilter} resetFilters={resetFilters} />
      <ReportMetaBar
        meta={meta}
        online={online}
        csvHref={csvHref}
        onDownloadPng={png.trigger}
        pngBusy={png.busy}
        pngNotice={png.notice}
      />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      <section style={GRID_STYLE} aria-label="Bottleneck summary">
        <MetricCard title="Open items" value={String(asNumber(summary?.['open_count'], 0))} />
        <MetricCard title="Late items" value={String(asNumber(summary?.['late_count'], 0))} />
        <MetricCard title="Red (>2d over)" value={String(asNumber(summary?.['red_count'], 0))} />
        <MetricCard
          title="Site to Retail"
          value={formatTriplet(parseTriplet(siteToRetail?.['overall']))}
          detail="See recurring fixes in Kaizen"
        />
      </section>

      <section ref={chartRef} style={CARD_STYLE} aria-label="Bottlenecks chart">
        <HorizontalBarChartSvg
          title="Late items by gate"
          items={gates.slice(0, 12).map((g) => ({
            label: asString(g['step_key'], 'step'),
            value: asNumber(g['item_count'], 0),
            color: asNumber(g['red_count'], 0) > 0 ? 'var(--text-danger)' : 'var(--text-accent)',
          }))}
        />
      </section>

      <section style={CARD_STYLE} aria-label="Ageing by gate table">
        <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
          <strong style={{ color: 'var(--text-heading)' }}>Ageing by gate ({gates.length})</strong>
          <Link to="/insights/kaizen" style={{ fontSize: 'var(--ft-2)' }}>
            Open Kaizen analytics
          </Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={CELL_STYLE}>Gate</th>
                <th style={CELL_STYLE}>Open</th>
                <th style={CELL_STYLE}>Late</th>
                <th style={CELL_STYLE}>Red</th>
                <th style={CELL_STYLE}>P50 wait</th>
                <th style={CELL_STYLE}>P90 wait</th>
                <th style={CELL_STYLE}>Worst over</th>
              </tr>
            </thead>
            <tbody>
              {gates.map((g) => (
                <tr key={asString(g['step_key'])}>
                  <td style={CELL_STYLE}>{asString(g['step_key'], '—')}</td>
                  <td style={CELL_STYLE}>{asNumber(g['item_count'], 0)}</td>
                  <td style={CELL_STYLE}>{asNumber(g['late_count'], 0)}</td>
                  <td style={CELL_STYLE}>{asNumber(g['red_count'], 0)}</td>
                  <td style={CELL_STYLE}>{asNullableNumber(g['p50_waited_days']) ?? '—'}d</td>
                  <td style={CELL_STYLE}>{asNullableNumber(g['p90_waited_days']) ?? '—'}d</td>
                  <td style={CELL_STYLE}>{asNullableNumber(g['worst_days_over']) ?? '—'}d</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. `s_rep_photos` — Daily photos (`/reports/photos`)
// ---------------------------------------------------------------------------

export function PhotoReviewRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const { filters, options, setFilter, resetFilters } = useReportFilters('s_rep_photos', 'all_open');

  const query = React.useMemo(
    () => ({
      report_date: filters.report_date || undefined,
      zone_id: filters.zone_id || undefined,
      city_id: filters.city_id || undefined,
      cluster_id: filters.cluster_id || undefined,
      store_id: filters.store_id || undefined,
      vendor_company_id: filters.vendor_company_id || undefined,
    }),
    [filters],
  );

  const read = useReportRead<Record<string, unknown>>('/reports/photos', query, ['daily_update', 'store']);
  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_photos');
  const counts = asRecord(data?.['counts']);
  const missingRows = asArray<Record<string, unknown>>(data?.['no_report_rows']);
  const cards = asArray<Record<string, unknown>>(data?.['store_cards']);
  const reportDateIst = asString(data?.['report_date_ist'], indiaDateFromInstant(new Date()));

  const boardState = deriveBoardState(
    online,
    read.error,
    !read.loading && data !== null && cards.length === 0 && missingRows.length === 0,
  );

  return (
    <ReportsFrame
      screenId="s_rep_photos"
      storeId={filters.store_id || null}
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      commercialVisible
      board={
        isDesktop ? (
          <PhotoReviewDesk {...PhotoReviewDeskFixtureProps} state={boardState} />
        ) : (
          <PhotoReview {...PhotoReviewFixtureProps} state={boardState} />
        )
      }
    >
      <ReportFilterBar
        filters={filters}
        options={options}
        setFilter={setFilter}
        resetFilters={resetFilters}
        showStore
        showPm={false}
        showPeriod={false}
        showReportDate
      />
      <ReportMetaBar meta={meta} online={online} />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      <section style={GRID_STYLE} aria-label="Daily photo counts">
        <MetricCard title="Report date (IST)" value={reportDateIst} />
        <MetricCard title="Reported" value={String(asNumber(counts?.['reported_count'], 0))} detail={`of ${asNumber(counts?.['eligible_store_count'], 0)} active`} />
        <MetricCard title="Missing" value={String(asNumber(counts?.['missing_count'], 0))} />
        <MetricCard title="Pending PM confirm" value={String(asNumber(counts?.['pending_confirm_count'], 0))} detail={`Confirmed: ${asNumber(counts?.['confirmed_count'], 0)}`} />
      </section>

      {missingRows.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Stores missing daily update">
          <strong style={{ color: 'var(--text-heading)' }}>No report received ({missingRows.length})</strong>
          <div style={ROW_STYLE}>
            {missingRows.map((row) => {
              const sid = asString(row['store_id']);
              return (
                <Link key={sid} to={`/stores/${encodeURIComponent(sid)}/ch4/confirm-updates`} style={BTN_STYLE(false)}>
                  {asNullableString(row['store_code']) ?? `#${sid}`} · {asString(row['store_name'], 'Store')}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="Daily photo store cards">
        <strong style={{ color: 'var(--text-heading)' }}>Store photo status ({cards.length})</strong>
        <div style={GRID_STYLE}>
          {cards.map((card) => {
            const sid = asString(card['store_id']);
            const statusCode = asNullableNumber(card['status_code']);
            return (
              <div key={sid} style={CARD_STYLE}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asNullableString(card['store_code']) ?? `#${sid}`} — {asString(card['store_name'], 'Store')}
                </strong>
                <span style={MUTED_TEXT}>
                  {statusCode !== null ? `Daily update status ${statusCode}` : 'No update submitted'}
                </span>
                <div style={ROW_STYLE}>
                  <Link to={`/reports/timeline/${encodeURIComponent(sid)}`} style={{ fontSize: 'var(--ft-2)' }}>
                    Timeline
                  </Link>
                  <Link to={`/stores/${encodeURIComponent(sid)}/ch4/confirm-updates`} style={{ fontSize: 'var(--ft-2)' }}>
                    Confirm updates
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 5. `s_rep_timeline` — Project timeline (`/reports/timeline/:storeId`)
// ---------------------------------------------------------------------------

export function ProjectTimelineRoute(): React.ReactElement {
  const params = useParams<{ storeId: string }>();
  const storeId = params.storeId ?? '';
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();

  const read = useReportRead<Record<string, unknown>>(
    storeId ? `/reports/timeline/${encodeURIComponent(storeId)}` : null,
    undefined,
    ['store', 'audit_event', 'schedule_activity'],
    storeId || null,
  );
  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_timeline');
  const clocks = asRecord(data?.['clocks']);
  const stages = asArray<Record<string, unknown>>(data?.['stages']);
  const gantt = asRecord(data?.['construction_gantt']);
  const events = asArray<Record<string, unknown>>(data?.['recent_events']);

  const boardState = deriveBoardState(online, read.error, !read.loading && data === null);

  return (
    <ReportsFrame
      screenId="s_rep_timeline"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      commercialVisible
      board={
        isDesktop ? (
          <ProjectTimelineDesk {...ProjectTimelineDeskFixtureProps} state={boardState} />
        ) : (
          <ProjectTimeline {...ProjectTimelineFixtureProps} state={boardState} />
        )
      }
    >
      <ReportMetaBar meta={meta} online={online} />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      {data ? (
        <>
          <section style={CARD_STYLE} aria-label="Store timeline summary">
            <strong style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
              {asNullableString(data['store_code']) ?? `#${storeId}`} — {asString(data['store_name'], 'Store')}
            </strong>
            <span style={MUTED_TEXT}>
              {[
                asNullableString(data['zone_name']),
                asNullableString(data['city_name']),
                asNullableString(data['cluster_name']),
              ]
                .filter((s): s is string => s !== null)
                .join(' / ')}
              {asNullableString(data['cluster_store_manager_name'])
                ? ` · Cluster Store Manager: ${asString(data['cluster_store_manager_name'])}`
                : ''}
            </span>
            <StageLine data={extractStageLine(data)} at="build" size={isDesktop ? 'desk' : 'phone'} />
            <div style={GRID_STYLE}>
              <MetricCard
                title="Site to Retail elapsed"
                value={
                  asNullableNumber(clocks?.['site_to_retail_days']) !== null
                    ? `${asNumber(clocks?.['site_to_retail_days'], 0)} calendar days`
                    : 'Not yet handed over'
                }
              />
              <MetricCard
                title="Construction window (16d ServiceHub cap)"
                value={`${asNullableString(gantt?.['construction_start_date']) ?? '—'} → ${asNullableString(gantt?.['construction_end_date']) ?? 'In progress'}`}
              />
            </div>
            <div style={ROW_STYLE}>
              {stages.map((st) => (
                <span
                  key={asString(st['stage_key'])}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  {asString(st['stage_key'])}: {asBoolean(st['reached']) ? 'Reached' : 'Pending'}
                </span>
              ))}
            </div>
          </section>

          <section style={CARD_STYLE} aria-label="Recent audit timeline">
            <strong style={{ color: 'var(--text-heading)' }}>Recent events ({events.length})</strong>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={CELL_STYLE}>Effective (IST)</th>
                    <th style={CELL_STYLE}>Event code</th>
                    <th style={CELL_STYLE}>Subject</th>
                    <th style={CELL_STYLE}>Transition</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={asString(ev['event_id'])}>
                      <td style={CELL_STYLE}>
                        {asNullableString(ev['effective_at_utc'])
                          ? formatIstTimestamp(asString(ev['effective_at_utc']))
                          : '—'}
                      </td>
                      <td style={CELL_STYLE}>{asNumber(ev['event_type_code'], 0)}</td>
                      <td style={CELL_STYLE}>{asString(ev['subject_table'], '—')}</td>
                      <td style={CELL_STYLE}>
                        {asNullableNumber(ev['from_code']) ?? '—'} → {asNullableNumber(ev['to_code']) ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. `s_rep_documents` — Site documents (`/reports/documents/:storeId`)
// ---------------------------------------------------------------------------

export function SiteDocumentsRoute(): React.ReactElement {
  const params = useParams<{ storeId: string }>();
  const storeId = params.storeId ?? '';
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();

  const read = useReportRead<Record<string, unknown>>(
    storeId ? `/reports/documents/${encodeURIComponent(storeId)}` : null,
    undefined,
    ['store', 'store_file_link', 'handover_document'],
    storeId || null,
  );
  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_documents');
  const custodian = asRecord(data?.['custodian_role']);
  const counts = asRecord(data?.['counts']);
  const commercialSlots = asArray<Record<string, unknown>>(data?.['commercial_slots']);

  const boardState = deriveBoardState(online, read.error, !read.loading && data === null);

  return (
    <ReportsFrame
      screenId="s_rep_documents"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      commercialVisible
      board={
        isDesktop ? (
          <SiteDocumentsDesk {...SiteDocumentsDeskFixtureProps} state={boardState} />
        ) : (
          <SiteDocuments {...SiteDocumentsFixtureProps} state={boardState} />
        )
      }
    >
      <ReportMetaBar meta={meta} online={online} />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      {data ? (
        <>
          <section style={CARD_STYLE} aria-label="Site documents summary">
            <strong style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
              {asNullableString(data['store_code']) ?? `#${storeId}`} — {asString(data['store_name'], 'Store')}
            </strong>
            <span style={MUTED_TEXT}>
              Custodian: {asString(custodian?.['alias'], 'pm')} ({asNumber(custodian?.['code'], 9002)}) · Slots present:{' '}
              {asNumber(counts?.['present_count'], 0)} / {asNumber(counts?.['slot_count'], 0)}
            </span>
            <span style={MUTED_TEXT}>
              City FM handover sign-off uses the 3-calendar-day clock; custody never auto-transfers at Day 7 (DM-W434).
              {meta && !meta.commercial_visible ? ' Commercial slot rupee amounts stay hidden (DM-W307).' : ''}
            </span>
          </section>

          <section style={CARD_STYLE} aria-label="Commercial document slot status">
            <strong style={{ color: 'var(--text-heading)' }}>Document slots (existence &amp; version status)</strong>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={CELL_STYLE}>Slot</th>
                    <th style={CELL_STYLE}>Present</th>
                    <th style={CELL_STYLE}>Version</th>
                    <th style={CELL_STYLE}>Status code</th>
                    <th style={CELL_STYLE}>Recorded (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {commercialSlots.map((slot) => (
                    <tr key={asString(slot['slot_key'])}>
                      <td style={CELL_STYLE}>{asString(slot['slot_key'], '—')}</td>
                      <td style={CELL_STYLE}>{asBoolean(slot['exists_flag']) ? 'Present' : 'Missing'}</td>
                      <td style={CELL_STYLE}>
                        {asNullableNumber(slot['latest_version']) !== null
                          ? `v${asNumber(slot['latest_version'], 0)}`
                          : '—'}
                      </td>
                      <td style={CELL_STYLE}>{asNullableNumber(slot['status_code']) ?? '—'}</td>
                      <td style={CELL_STYLE}>
                        {asNullableString(slot['recorded_at_utc'])
                          ? formatIstTimestamp(asString(slot['recorded_at_utc']))
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// 7. `s_rep_risks` — Risk register (`/reports/risks`)
// ---------------------------------------------------------------------------

export function RiskRegisterRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const { filters, options, setFilter, resetFilters, filterSummary } = useReportFilters(
    's_rep_risks',
    'all_open',
  );
  const chartRef = React.useRef<HTMLDivElement | null>(null);

  const query = React.useMemo(
    () => ({
      zone_id: filters.zone_id || undefined,
      city_id: filters.city_id || undefined,
      cluster_id: filters.cluster_id || undefined,
      risk_kind: filters.risk_kind || undefined,
    }),
    [filters],
  );

  const read = useReportRead<Record<string, unknown>>('/reports/risks', query, ['store', 'final_bill', 'snag']);
  const data = read.data;
  const meta = parseReportMeta(data?.['report_meta'], 's_rep_risks');
  const health = asRecord(data?.['health_counts']);
  const tiles = asArray<Record<string, unknown>>(data?.['tiles']);
  const rows = asArray<Record<string, unknown>>(data?.['rows']);

  const csvHref = buildApiUrl('/reports/risks/export', { ...query, format: 'csv' });
  const png = usePngDownloadHandler(chartRef, {
    screenId: 's_rep_risks',
    chartSlug: 'open-risks-by-kind',
    title: 'Risk register — open risks by kind',
    dataAsOfUtc: meta?.data_as_of_utc ?? new Date().toISOString(),
    filterSummary,
  });

  const boardState = deriveBoardState(online, read.error, !read.loading && data !== null && rows.length === 0);

  return (
    <ReportsFrame
      screenId="s_rep_risks"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      commercialVisible
      board={<RiskRegisterDesk {...RiskRegisterDeskFixtureProps} state={boardState} />}
    >
      <ReportFilterBar
        filters={filters}
        options={options}
        setFilter={setFilter}
        resetFilters={resetFilters}
        showPm={false}
        showVendor={false}
        showPeriod={false}
        showRiskKind
      />
      <ReportMetaBar
        meta={meta}
        online={online}
        csvHref={csvHref}
        onDownloadPng={png.trigger}
        pngBusy={png.busy}
        pngNotice={png.notice}
      />
      <ReportErrorBanner error={read.error} onRetry={read.reload} />

      <section style={GRID_STYLE} aria-label="Risk kind counts">
        <MetricCard
          title="Active store health counts"
          value={`${asNumber(health?.['green_count'], 0)}G · ${asNumber(health?.['amber_count'], 0)}A · ${asNumber(health?.['red_count'], 0)}R`}
          detail="Counts only — never one programme colour (DM-W302)"
        />
        {tiles.map((tile) => (
          <MetricCard
            key={asString(tile['risk_kind'])}
            title={asString(tile['label'], asString(tile['risk_kind']))}
            value={`${asNumber(tile['open_count'], 0)} open`}
            detail={
              asNumber(tile['open_count'], 0) > 0
                ? `P50 ${asNullableNumber(tile['p50_age_days']) ?? '—'}d · P90 ${asNullableNumber(tile['p90_age_days']) ?? '—'}d · Oldest ${asNullableNumber(tile['oldest_age_days']) ?? '—'}d`
                : 'None open'
            }
          />
        ))}
      </section>

      <section ref={chartRef} style={CARD_STYLE} aria-label="Risk counts chart">
        <HorizontalBarChartSvg
          title="Open risks by kind"
          items={tiles.map((t) => ({
            label: asString(t['label'], asString(t['risk_kind'])),
            value: asNumber(t['open_count'], 0),
            color: asNumber(t['open_count'], 0) > 0 ? 'var(--text-danger)' : 'var(--border-strong)',
          }))}
        />
      </section>

      <section style={CARD_STYLE} aria-label="Open risk rows">
        <strong style={{ color: 'var(--text-heading)' }}>Open risk items ({rows.length})</strong>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={CELL_STYLE}>Kind</th>
                <th style={CELL_STYLE}>Store</th>
                <th style={CELL_STYLE}>Status code</th>
                <th style={CELL_STYLE}>Age (days)</th>
                <th style={CELL_STYLE}>Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const href = asString(r['source_href'], '/board');
                return (
                  <tr key={`${asString(r['risk_kind'])}-${asString(r['risk_key'])}`}>
                    <td style={CELL_STYLE}>{asString(r['risk_kind'], '—')}</td>
                    <td style={CELL_STYLE}>
                      {asNullableString(r['store_code']) ?? `#${asString(r['store_id'], '?')}`}
                    </td>
                    <td style={CELL_STYLE}>{asNumber(r['status_code'], 0)}</td>
                    <td style={CELL_STYLE}>{asNumber(r['age_days'], 0)}d</td>
                    <td style={CELL_STYLE}>
                      <Link to={href}>Open record</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </ReportsFrame>
  );
}

// ---------------------------------------------------------------------------
// Route manifest (consumed by the parent orchestrator's router wiring)
// ---------------------------------------------------------------------------

export interface ReportsWebRouteManifestEntry {
  readonly screenId: ReportScreenId;
  readonly path: string;
  readonly release: 'R2';
  readonly Component: React.ComponentType;
}

export const REPORTS_WEB_ROUTE_MANIFEST: readonly ReportsWebRouteManifestEntry[] = [
  { screenId: 's_rep_progress', path: '/reports/progress', release: 'R2', Component: ProgrammeProgressRoute },
  { screenId: 's_rep_progress', path: '/reports/programme-progress', release: 'R2', Component: ProgrammeProgressRoute },
  { screenId: 's_rep_payments', path: '/reports/payments', release: 'R2', Component: PaymentsReportRoute },
  { screenId: 's_rep_bottlenecks', path: '/reports/bottlenecks', release: 'R2', Component: BottlenecksRoute },
  { screenId: 's_rep_photos', path: '/reports/photos', release: 'R2', Component: PhotoReviewRoute },
  { screenId: 's_rep_timeline', path: '/reports/timeline/:storeId', release: 'R2', Component: ProjectTimelineRoute },
  { screenId: 's_rep_documents', path: '/reports/documents/:storeId', release: 'R2', Component: SiteDocumentsRoute },
  { screenId: 's_rep_risks', path: '/reports/risks', release: 'R2', Component: RiskRegisterRoute },
] as const;
