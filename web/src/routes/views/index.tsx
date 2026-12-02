// rigor: small (leaf worker under repo-root .rigor.md)
// Release 2 & 3 Shared Views, Scorecards, Programme Packs, Lessons, Kaizen, and `s_assistant`
// Ask Tvastar web routes (`specs/015-tvastra-lld/20-shared.md` §2.7, §3.1–§3.11).
// Thin data-wiring components mounting compiled `.dc.html` boards from `../../generated/shell/`
// (`E7`, `U0`, `DM-W444`).
// - Commercial boards (`ViewProcurement*`, `ViewVendorAgency*`, `Insights*`, `Scorecard*`, `ProgrammePacks*`,
//   `Lessons*`) gate static rupee fixture markup when `!commercialAllowed` (`DM-W307`).
// - `InsightsPmRoute` and `InsightsStakeholderRoute` strictly enforce Project Head (`9003`) & CPO (`9016`)
//   only (`DM-W454`) — CFO (`9015`), CEO (`9017`), Compliance (`9011`), PM (`9002`) are denied fail-closed.
// - `InsightsKaizenRoute` restricts Accept/Decline decisions strictly to CPO (`9016`, `DM-W342`).
// - `ProgrammePacksRoute` displays automatic Monday/1st-of-month send status with ZERO manual Send button
//   (`DM-W423`) plus staff reader membership request (`DM-W411`, outside users blocked `DM-W401`).
// - `AssistantRoute` + `AssistantDrawer` render `AiPausedBanner` (`DM-W436`), verified internal citation links,
//   and clear transcript automatically on logout/user switch (`G-x_shell-25`).

import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  paiseFromWireNumber,
  paiseToRupeesString,
  type BigIntId,
  type CodeInt,
  type IsoDate,
} from '@tvastar/core';
import {
  Assistant,
  AssistantDesk,
  AssistantDeskFixtureProps,
  AssistantFixtureProps,
  Insights,
  InsightsDesk,
  InsightsDeskFixtureProps,
  InsightsFixtureProps,
  InsightsKaizen,
  InsightsKaizenDesk,
  InsightsKaizenDeskFixtureProps,
  InsightsKaizenFixtureProps,
  Lessons,
  LessonsDesk,
  LessonsDeskFixtureProps,
  LessonsFixtureProps,
  ProgrammePacks,
  ProgrammePacksDesk,
  ProgrammePacksDeskFixtureProps,
  ProgrammePacksFixtureProps,
  ScorecardPm,
  ScorecardPmDesk,
  ScorecardPmDeskFixtureProps,
  ScorecardPmFixtureProps,
  ScorecardStakeholder,
  ScorecardStakeholderDesk,
  ScorecardStakeholderDeskFixtureProps,
  ScorecardStakeholderFixtureProps,
  ScorecardVendor,
  ScorecardVendorDesk,
  ScorecardVendorDeskFixtureProps,
  ScorecardVendorFixtureProps,
  ViewAsset,
  ViewAssetDesk,
  ViewAssetDeskFixtureProps,
  ViewAssetFixtureProps,
  ViewFm,
  ViewFmDesk,
  ViewFmDeskFixtureProps,
  ViewFmFixtureProps,
  ViewProcurement,
  ViewProcurementDesk,
  ViewProcurementDeskFixtureProps,
  ViewProcurementFixtureProps,
  ViewVendorAgency,
  ViewVendorAgencyDesk,
  ViewVendorAgencyDeskFixtureProps,
  ViewVendorAgencyFixtureProps,
} from '../../generated/shell';
import {
  apiGet,
  apiGetList,
  apiPost,
  buildApiUrl,
  hasAllowedScreen,
  isApiClientError,
  subscribeInvalidations,
  type AuthMePayload,
} from '../../api/client';
import { AiPausedBanner, isAiBudgetPausedError } from '../../components/AiPausedBanner';
import { RulesDrawer } from '../../components/RulesDrawer';
import { formatIstTimestamp } from '../../lib/export/png';
import { CompiledBoardShell, useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';

// ---------------------------------------------------------------------------
// Constants & domain guards (`DM-W454`, `DM-W342`, `DM-W423`, `DM-W436`)
// ---------------------------------------------------------------------------

const PROJECT_HEAD_ROLE_CODE = 9003 as const;
const CPO_ROLE_CODE = 9016 as const;
const PROC_HEAD_ROLE_CODE = 9009 as const;

export const DM_W454_SCORECARD_DENIED_COPY =
  'PM and Stakeholder scorecards are visible to Project Head (9003) and CPO / VP of Projects (9016) only (DM-W454). CFO and CEO retain read-only access to Vendor scorecards.' as const;

export const PACK_AUTO_SEND_COPY =
  'Programme packs build and send automatically every Monday 09:00 IST (weekly) and day 1 09:00 IST (monthly) to active pack readers — zero manual Send button or approval gate (DM-W423).' as const;

export const KAIZEN_DECIDER_COPY =
  'VP of Projects / CPO (9016) decides Kaizen suggestions; Project Head (9003) reads only (DM-W342).' as const;

export function hasRoleCode(me: AuthMePayload | null | undefined, code: number): boolean {
  if (!me) return false;
  return me.user.roles.some((r) => r.role_code === code);
}

/** Strict `DM-W454` guard: ONLY Project Head (9003) and CPO (9016) may view PM & Stakeholder scorecards. */
export function canViewPmOrStakeholderScorecard(
  me: AuthMePayload | null | undefined,
  screenId: 's_x_views_insights_pm' | 's_x_views_insights_stakeholder',
): boolean {
  if (!me) return false;
  const roleOk = hasRoleCode(me, PROJECT_HEAD_ROLE_CODE) || hasRoleCode(me, CPO_ROLE_CODE);
  const policyOk = hasAllowedScreen(me, screenId);
  return roleOk && policyOk && me.user.effective_permissions.commercial_allowed === true;
}

/** Validates an internal citation route so untrusted model outputs cannot inject external or script URLs. */
export function isSafeInternalRoute(route: unknown): route is string {
  return (
    typeof route === 'string' &&
    route.startsWith('/') &&
    !route.startsWith('//') &&
    !/[\r\n]/.test(route)
  );
}

// ---------------------------------------------------------------------------
// Token-only styles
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
  padding: '6px 10px',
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

// ---------------------------------------------------------------------------
// Runtime safe helpers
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

// ---------------------------------------------------------------------------
// `.dc.html` link interceptor for Views, Packs, Lessons, Insights, Assistant
// ---------------------------------------------------------------------------

export function resolveViewsDcLink(rawHref: string | null): string | null {
  if (!rawHref) return null;
  if (rawHref === '#assistant') return '/assistant';
  if (rawHref === '#profile') return '/profile';
  const base = (rawHref.split('#')[0]?.split('?')[0] ?? '').split('/').pop() ?? '';
  switch (base) {
    case 'ViewVendorAgency.dc.html':
    case 'ViewVendorAgencyDesk.dc.html':
      return '/views/vendors';
    case 'ViewProcurement.dc.html':
    case 'ViewProcurementDesk.dc.html':
      return '/views/procurement';
    case 'ViewFm.dc.html':
    case 'ViewFmDesk.dc.html':
      return '/views/fm';
    case 'ViewAsset.dc.html':
    case 'ViewAssetDesk.dc.html':
      return '/views/assets';
    case 'ProgrammePacks.dc.html':
    case 'ProgrammePacksDesk.dc.html':
      return '/reports/packs';
    case 'Lessons.dc.html':
    case 'LessonsDesk.dc.html':
      return '/reports/lessons';
    case 'Insights.dc.html':
    case 'InsightsDesk.dc.html':
      return '/insights';
    case 'ScorecardPm.dc.html':
    case 'ScorecardPmDesk.dc.html':
      return '/insights/pm';
    case 'ScorecardStakeholder.dc.html':
    case 'ScorecardStakeholderDesk.dc.html':
      return '/insights/stakeholders';
    case 'ScorecardVendor.dc.html':
    case 'ScorecardVendorDesk.dc.html':
      return '/insights/vendors';
    case 'InsightsKaizen.dc.html':
    case 'InsightsKaizenDesk.dc.html':
      return '/insights/kaizen';
    case 'Assistant.dc.html':
    case 'AssistantDesk.dc.html':
      return '/assistant';
    case 'ProgrammeProgressDesk.dc.html':
      return '/reports/progress';
    case 'BottlenecksDesk.dc.html':
      return '/reports/bottlenecks';
    case 'Main.dc.html':
    case 'MainDesk.dc.html':
      return '/tasks';
    case 'Board.dc.html':
    case 'BoardDesk.dc.html':
      return '/board';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return '/board';
    case 'DeliveryHistory.dc.html':
    case 'DeliveryHistoryDesk.dc.html':
      return '/notifications';
    case 'MasterHome.dc.html':
      return '/settings';
    case 'MasterListRateList.dc.html':
      return '/settings/lists/12';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Generic read & mutation hooks
// ---------------------------------------------------------------------------

function useViewGet<T>(
  path: string | null,
  query: Record<string, string | number | boolean | null | undefined> | undefined,
  tables: readonly string[],
): {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
} {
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
    return subscribeInvalidations(() => reload(), { tables: tablesKey.split(',') });
  }, [path, tablesKey, reload]);

  return { data, error, loading, reload };
}

function useViewList<T>(
  path: string | null,
  query: Record<string, string | number | boolean | null | undefined> | undefined,
  tables: readonly string[],
): {
  readonly items: readonly T[];
  readonly summary: Record<string, unknown> | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
} {
  const [items, setItems] = React.useState<readonly T[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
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
    void apiGetList<T, Record<string, unknown>>(path, query, { signal: controller.signal })
      .then((res) => {
        setItems(unwrapList<T>(res.data));
        setSummary(res.summary ?? null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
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
    return subscribeInvalidations(() => reload(), { tables: tablesKey.split(',') });
  }, [path, tablesKey, reload]);

  return { items, summary, error, loading, reload };
}

function useViewAction(online: boolean, reload: () => void): {
  readonly busy: boolean;
  readonly error: unknown;
  readonly notice: string | null;
  readonly run: (fn: () => Promise<unknown>, okText: string) => Promise<boolean>;
} {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const run = React.useCallback(
    async (fn: () => Promise<unknown>, okText: string): Promise<boolean> => {
      if (!online || busy) return false;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        await fn();
        setNotice(okText);
        reload();
        return true;
      } catch (err: unknown) {
        setError(err);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [online, busy, reload],
  );

  return { busy, error, notice, run };
}

// ---------------------------------------------------------------------------
// Shared Frame for Views, Packs, Lessons, Insights & Assistant
// ---------------------------------------------------------------------------

function ViewsNavStrip({
  activeScreenId,
  me,
}: {
  readonly activeScreenId: string;
  readonly me: AuthMePayload | null;
}): React.ReactElement {
  const showPmStakeholder =
    canViewPmOrStakeholderScorecard(me, 's_x_views_insights_pm') ||
    canViewPmOrStakeholderScorecard(me, 's_x_views_insights_stakeholder');

  const links: ReadonlyArray<{ readonly id: string; readonly label: string; readonly to: string }> = [
    { id: 's_x_views_vendor_agency', label: 'Vendors', to: '/views/vendors' },
    { id: 's_x_views_procurement', label: 'Procurement', to: '/views/procurement' },
    { id: 's_x_views_fm', label: 'FM view', to: '/views/fm' },
    { id: 's_x_views_asset', label: 'Assets', to: '/views/assets' },
    { id: 's_x_views_mis', label: 'Packs', to: '/reports/packs' },
    { id: 's_x_views_lessons', label: 'Lessons', to: '/reports/lessons' },
    { id: 's_x_views_insights', label: 'Insights', to: '/insights' },
    ...(showPmStakeholder
      ? [
          { id: 's_x_views_insights_pm', label: 'PM scorecard', to: '/insights/pm' },
          { id: 's_x_views_insights_stakeholder', label: 'Stakeholders', to: '/insights/stakeholders' },
        ]
      : []),
    { id: 's_x_views_insights_vendor', label: 'Vendor scorecards', to: '/insights/vendors' },
    { id: 's_x_views_insights_kaizen', label: 'Kaizen', to: '/insights/kaizen' },
    { id: 's_assistant', label: 'Ask Tvastar', to: '/assistant' },
  ];

  return (
    <nav
      aria-label="Views and Insights navigation"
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
    </nav>
  );
}

function ErrorBox({ error, onRetry }: { readonly error: unknown; readonly onRetry?: () => void }): React.ReactElement | null {
  if (!error) return null;
  return (
    <div
      role="alert"
      data-testid="views-error-banner"
      style={{
        ...ROW_STYLE,
        border: '1px solid var(--text-danger)',
        color: 'var(--text-danger)',
        background: 'var(--surface-inset)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-2)',
      }}
    >
      <span>{describeError(error, 'Could not complete request.')}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} style={{ ...BTN_STYLE(false), marginLeft: 'auto' }}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

function NoticeBox({ text }: { readonly text: string | null }): React.ReactElement | null {
  if (!text) return null;
  return (
    <div
      role="status"
      data-testid="views-status-notice"
      style={{
        border: '1px solid var(--text-success)',
        borderRadius: 'var(--r-sm, 6px)',
        padding: 'var(--sp-2) var(--sp-4)',
        fontSize: 'var(--ft-2)',
        color: 'var(--text-heading)',
      }}
    >
      {text}
    </div>
  );
}

function CommercialGateNotice({ screenId }: { readonly screenId: string }): React.ReactElement {
  return (
    <div
      role="status"
      data-testid="views-commercial-redacted"
      data-screen-id={screenId}
      style={{
        ...CARD_STYLE,
        borderColor: 'var(--border-accent)',
        background: 'var(--surface-accent-soft)',
      }}
    >
      <strong style={{ color: 'var(--text-heading)' }}>Commercial figures are hidden for your role.</strong>
      <span style={MUTED_TEXT}>
        Your active DB <code>role_policy</code> does not grant commercial access for <code>{screenId}</code>{' '}
        (DM-W307, DM-W459).
      </span>
    </div>
  );
}

function ViewsFrame({
  screenId,
  online,
  isDesktop,
  me,
  authLoading,
  commercialBoard,
  board,
  live,
  children,
}: {
  readonly screenId: string;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  readonly commercialBoard: boolean;
  readonly board: React.ReactNode;
  /** Live API values merged over fixture `renderVals()`. */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}): React.ReactElement {
  const navigate = useNavigate();
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const anchor = (evt.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveViewsDcLink(anchor.getAttribute('href'));
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  const boardNode: React.ReactNode =
    commercialBoard && !commercialAllowed ? (
      authLoading ? (
        <div style={{ padding: 'var(--sp-4)' }}>Checking access…</div>
      ) : (
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: 'var(--sp-4) var(--sp-6)' }}>
          <CommercialGateNotice screenId={screenId} />
        </div>
      )
    ) : (
      board
    );

  return (
    <CompiledBoardShell
      screenId={screenId}
      online={online}
      offlineContext="View actions"
      showRulesDrawer={false}
      live={{
        subtitle: me?.user.roles?.[0]?.role_alias ? `${me.user.roles[0].role_alias} · your assigned scope` : 'Your assigned scope',
        ...(online ? {} : { state: 'offline' }),
        ...(live ?? {}),
      }}
      board={<div onClick={handleBoardClick}>{boardNode}</div>}
    >
      <ViewsNavStrip activeScreenId={screenId} me={me} />
      {children}
      <RulesDrawer screenId={screenId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 1. `s_x_views_vendor_agency` (`/views/vendors`)
// ---------------------------------------------------------------------------

export function ViewVendorAgencyRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const [kindCode, setKindCode] = React.useState<string>('');
  const [selectedVendorId, setSelectedVendorId] = React.useState<BigIntId | null>(null);

  const list = useViewList<Record<string, unknown>>(
    commercialAllowed ? '/views/vendors' : null,
    { kind_code: kindCode ? Number(kindCode) : undefined },
    ['vendor_company', 'score_event', 'daily_update', 'snag', 'final_bill'],
  );

  const detail = useViewGet<Record<string, unknown>>(
    commercialAllowed && selectedVendorId ? `/views/vendors/${encodeURIComponent(selectedVendorId)}` : null,
    undefined,
    ['vendor_company', 'score_event', 'final_bill'],
  );

  const state = deriveBoardState(online, list.error, !list.loading && list.items.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_vendor_agency"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ViewVendorAgencyDesk {...ViewVendorAgencyDeskFixtureProps} state={state} />
        ) : (
          <ViewVendorAgency {...ViewVendorAgencyFixtureProps} state={state} />
        )
      }
    >
      <div style={ROW_STYLE}>
        <select
          aria-label="Vendor kind"
          value={kindCode}
          onChange={(e) => setKindCode(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">All vendors &amp; agencies</option>
          <option value="9731">Build vendors (9731)</option>
          <option value="9732">Design agencies (9732)</option>
        </select>
        <span style={MUTED_TEXT}>Read-only operational view across assigned stores.</span>
      </div>

      <ErrorBox error={list.error} onRetry={list.reload} />

      {commercialAllowed ? (
        <section style={CARD_STYLE} aria-label="Vendor and agency rows">
          <strong style={{ color: 'var(--text-heading)' }}>Vendors &amp; agencies ({list.items.length})</strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={CELL_STYLE}>Legal name</th>
                  <th style={CELL_STYLE}>Kind</th>
                  <th style={CELL_STYLE}>Net points</th>
                  <th style={CELL_STYLE}>Missed updates</th>
                  <th style={CELL_STYLE}>Open snags</th>
                  <th style={CELL_STYLE}>Billed (pre-tax)</th>
                  <th style={CELL_STYLE}>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((row) => {
                  const vid = asString(row['vendor_company_id']);
                  return (
                    <tr key={vid}>
                      <td style={CELL_STYLE}>{asString(row['legal_name'], '—')}</td>
                      <td style={CELL_STYLE}>
                        {asString(row['kind_alias'], String(asNumber(row['kind_code'], 0)))}
                      </td>
                      <td style={CELL_STYLE}>{asNumber(row['net_points'], 0)}</td>
                      <td style={CELL_STYLE}>
                        {asNumber(row['missed_update_count'], 0)} (3+ streaks: {asNumber(row['repeated_miss_store_count'], 0)})
                      </td>
                      <td style={CELL_STYLE}>{asNumber(row['open_snag_count'], 0)}</td>
                      <td style={CELL_STYLE}>{formatInrPaise(asNumber(row['total_billed_base_paise'], 0))}</td>
                      <td style={CELL_STYLE}>
                        <button
                          type="button"
                          onClick={() => setSelectedVendorId(vid === selectedVendorId ? null : vid)}
                          style={BTN_STYLE(false)}
                        >
                          {vid === selectedVendorId ? 'Hide' : 'Inspect'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selectedVendorId && detail.data ? (
            <div style={{ ...CARD_STYLE, background: 'var(--surface-page)' }} data-testid="vendor-detail-pane">
              <strong style={{ color: 'var(--text-heading)' }}>
                Vendor detail #{selectedVendorId}
              </strong>
              <span style={MUTED_TEXT}>
                Pre-tax billing &amp; scope summary loaded from live RLS-scoped records.
              </span>
            </div>
          ) : null}
        </section>
      ) : null}
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. `s_x_views_procurement` (`/views/procurement`)
// ---------------------------------------------------------------------------

export function ViewProcurementRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const isProcHead = hasRoleCode(me, PROC_HEAD_ROLE_CODE);

  const [section, setSection] = React.useState<'all' | 'overdue_po' | 'non_rc' | 'expired_rates'>('all');
  const [storeId, setStoreId] = React.useState('');
  const [stepKey, setStepKey] = React.useState<'3.B' | '3.5' | '3.6' | '3.7'>('3.6');
  const [disagreeRole, setDisagreeRole] = React.useState('9008');
  const [disagreeText, setDisagreeText] = React.useState('');
  const [causeText, setCauseText] = React.useState('');
  const [ownerUserId, setOwnerUserId] = React.useState('');
  const [fixByDate, setFixByDate] = React.useState('');

  const read = useViewGet<Record<string, unknown>>(
    commercialAllowed ? '/views/procurement' : null,
    { section },
    ['uploaded_po', 'store_boq_line', 'rate_contract_version', 'procurement_exception_note', 'task'],
  );
  const actions = useViewAction(online, read.reload);

  const data = read.data;
  const overduePo = asArray<Record<string, unknown>>(data?.['overdue_po']);
  const nonRc = asArray<Record<string, unknown>>(data?.['non_rc']);
  const expiredRates = asArray<Record<string, unknown>>(data?.['expired_rates']);
  const state = deriveBoardState(
    online,
    read.error,
    !read.loading && data !== null && overduePo.length === 0 && nonRc.length === 0 && expiredRates.length === 0,
  );

  return (
    <ViewsFrame
      screenId="s_x_views_procurement"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ViewProcurementDesk {...ViewProcurementDeskFixtureProps} state={state} />
        ) : (
          <ViewProcurement {...ViewProcurementFixtureProps} state={state} />
        )
      }
    >
      <div style={ROW_STYLE}>
        {(['all', 'overdue_po', 'non_rc', 'expired_rates'] as const).map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSection(sec)}
            style={BTN_STYLE(false, section === sec)}
          >
            {sec === 'all'
              ? 'All sections'
              : sec === 'overdue_po'
                ? 'Overdue PO Excel (3d)'
                : sec === 'non_rc'
                  ? 'Non-RC pricing (2d)'
                  : 'Expired rate cards'}
          </button>
        ))}
      </div>

      <ErrorBox error={read.error ?? actions.error} onRetry={read.reload} />
      <NoticeBox text={actions.notice} />

      {commercialAllowed && data ? (
        <>
          <section style={GRID_STYLE} aria-label="Procurement SLA summary">
            <div style={CARD_STYLE}>
              <span style={MUTED_TEXT}>PO Excel upload SLA</span>
              <strong style={{ color: 'var(--text-heading)' }}>
                P50 {asNullableNumber(data['p50_po_upload_days']) ?? '—'}d · P90{' '}
                {asNullableNumber(data['p90_po_upload_days']) ?? '—'}d (n={asNumber(data['po_upload_n'], 0)})
              </strong>
            </div>
            <div style={CARD_STYLE}>
              <span style={MUTED_TEXT}>Overdue PO stores</span>
              <strong style={{ color: 'var(--text-heading)' }}>{overduePo.length}</strong>
            </div>
            <div style={CARD_STYLE}>
              <span style={MUTED_TEXT}>Open non-RC tasks</span>
              <strong style={{ color: 'var(--text-heading)' }}>{nonRc.length}</strong>
            </div>
            <div style={CARD_STYLE}>
              <span style={MUTED_TEXT}>Expired rate cards (DM-W335)</span>
              <strong style={{ color: 'var(--text-heading)' }}>{expiredRates.length}</strong>
            </div>
          </section>

          {isProcHead ? (
            <section style={CARD_STYLE} aria-label="Procurement Head exception actions">
              <strong style={{ color: 'var(--text-heading)' }}>
                Procurement Head actions (DM-W180 / DM-W258)
              </strong>
              <div style={ROW_STYLE}>
                <input
                  aria-label="Store ID"
                  placeholder="Store ID"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  style={INPUT_STYLE}
                />
                <select
                  aria-label="Step key"
                  value={stepKey}
                  onChange={(e) => setStepKey(e.target.value as '3.B' | '3.5' | '3.6' | '3.7')}
                  style={INPUT_STYLE}
                >
                  <option value="3.B">3.B</option>
                  <option value="3.5">3.5</option>
                  <option value="3.6">3.6</option>
                  <option value="3.7">3.7</option>
                </select>
              </div>
              <div style={ROW_STYLE}>
                <input
                  aria-label="Attributed role code"
                  placeholder="Attributed role code (e.g. 9008)"
                  value={disagreeRole}
                  onChange={(e) => setDisagreeRole(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  aria-label="Disagreement note"
                  placeholder="Note disagreement (min 10 chars)"
                  value={disagreeText}
                  onChange={(e) => setDisagreeText(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                />
                <button
                  type="button"
                  disabled={!online || actions.busy || !storeId || disagreeText.trim().length < 10}
                  onClick={() => {
                    void actions
                      .run(
                        () =>
                          apiPost('/views/procurement/disagreements', {
                            store_id: storeId.trim(),
                            step_key: stepKey,
                            attributed_role_code: Number(disagreeRole),
                            note_text: disagreeText.trim(),
                          }),
                        'Disagreement noted alongside derived late party (DM-W180).',
                      )
                      .then((ok) => {
                        if (ok) setDisagreeText('');
                      });
                  }}
                  style={BTN_STYLE(!online || actions.busy || !storeId || disagreeText.trim().length < 10)}
                >
                  Note disagreement
                </button>
              </div>
              <div style={ROW_STYLE}>
                <input
                  aria-label="Cause text"
                  placeholder="Root cause (min 5 chars)"
                  value={causeText}
                  onChange={(e) => setCauseText(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                />
                <input
                  aria-label="Owner user ID"
                  placeholder="Owner user ID"
                  value={ownerUserId}
                  onChange={(e) => setOwnerUserId(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="date"
                  aria-label="Fix-by date"
                  value={fixByDate}
                  onChange={(e) => setFixByDate(e.target.value)}
                  style={INPUT_STYLE}
                />
                <button
                  type="button"
                  disabled={!online || actions.busy || !storeId || causeText.trim().length < 5 || !ownerUserId || !fixByDate}
                  onClick={() => {
                    void actions
                      .run(
                        () =>
                          apiPost('/views/procurement/cause-and-fix', {
                            store_id: storeId.trim(),
                            step_key: stepKey,
                            cause_text: causeText.trim(),
                            owner_user_id: ownerUserId.trim(),
                            fix_by_date: fixByDate as IsoDate,
                          }),
                        'Cause and fix recorded (DM-W258).',
                      )
                      .then((ok) => {
                        if (ok) setCauseText('');
                      });
                  }}
                  style={BTN_STYLE(
                    !online || actions.busy || !storeId || causeText.trim().length < 5 || !ownerUserId || !fixByDate,
                    true,
                  )}
                >
                  Record cause and fix
                </button>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 3. `s_x_views_fm` (`/views/fm`) — Strictly read-only, unranked (`DM-W413`, `DM-W387`)
// ---------------------------------------------------------------------------

export function ViewFmRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();

  const read = useViewGet<Record<string, unknown>>('/views/fm', undefined, [
    'fm_visit',
    'handover_document',
    'licence_record',
    'fm_action_item',
    'upkeep_event',
    'asset_modification',
  ]);
  const data = read.data;
  const stores = asArray<Record<string, unknown>>(data?.['stores']);
  const state = deriveBoardState(online, read.error, !read.loading && data !== null && stores.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_fm"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      board={
        isDesktop ? <ViewFmDesk {...ViewFmDeskFixtureProps} state={state} /> : <ViewFm {...ViewFmFixtureProps} state={state} />
      }
    >
      <ErrorBox error={read.error} onRetry={read.reload} />
      <section style={CARD_STYLE} aria-label="FM live stores">
        <strong style={{ color: 'var(--text-heading)' }}>
          Live stores (alphabetical, unranked — DM-W387, read-only DM-W413)
        </strong>
        <span style={MUTED_TEXT}>
          Handover custody uses the 3-calendar-day City FM clock (zero Day-7 auto-transfer, DM-W434). Upkeep figures
          come strictly from frozen handover snapshots and upkeep event estimates (DM-W307).
        </span>
        {stores.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={CELL_STYLE}>Store</th>
                  <th style={CELL_STYLE}>City</th>
                  <th style={CELL_STYLE}>Open actions</th>
                  <th style={CELL_STYLE}>Handover 6102</th>
                  <th style={CELL_STYLE}>Upkeep estimate</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((st) => {
                  const sid = asString(st['store_id']);
                  return (
                    <tr key={sid}>
                      <td style={CELL_STYLE}>
                        <Link to={`/stores/${encodeURIComponent(sid)}`}>
                          {asNullableString(st['store_code']) ?? `#${sid}`} — {asString(st['store_name'], 'Store')}
                        </Link>
                      </td>
                      <td style={CELL_STYLE}>{asString(st['city_name'], '—')}</td>
                      <td style={CELL_STYLE}>{asNumber(st['open_action_count'], 0)}</td>
                      <td style={CELL_STYLE}>{asBoolean(st['handover_pending']) ? 'Awaiting City FM (3d)' : 'Signed'}</td>
                      <td style={CELL_STYLE}>{formatInrPaise(asNumber(st['upkeep_estimated_paise'], 0))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. `s_x_views_asset` (`/views/assets`)
// ---------------------------------------------------------------------------

export function ViewAssetRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const [q, setQ] = React.useState('');
  const [statusCode, setStatusCode] = React.useState('');
  const [qrDueOnly, setQrDueOnly] = React.useState(false);

  const query = React.useMemo(
    () => ({
      q: q.trim() || undefined,
      status_code: statusCode ? Number(statusCode) : undefined,
      qr_check_due_only: qrDueOnly ? 'true' : undefined,
    }),
    [q, statusCode, qrDueOnly],
  );

  const list = useViewList<Record<string, unknown>>('/views/assets', query, ['asset', 'asset_change_request']);
  const csvHref = buildApiUrl('/views/assets/export', { ...query, format: 'csv' });
  const state = deriveBoardState(online, list.error, !list.loading && list.items.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_asset"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      board={
        isDesktop ? (
          <ViewAssetDesk {...ViewAssetDeskFixtureProps} state={state} />
        ) : (
          <ViewAsset {...ViewAssetFixtureProps} state={state} />
        )
      }
    >
      <div style={ROW_STYLE}>
        <input
          aria-label="Search assets"
          placeholder="Search tag, name, model, serial, vendor, store…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
        />
        <select
          aria-label="Asset status"
          value={statusCode}
          onChange={(e) => setStatusCode(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">All statuses</option>
          <option value="6201">Active (6201)</option>
          <option value="6202">Transferred (6202)</option>
          <option value="6203">Disposed (6203)</option>
        </select>
        <label style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)', color: 'var(--text-body)' }}>
          <input
            type="checkbox"
            checked={qrDueOnly}
            onChange={(e) => setQrDueOnly(e.target.checked)}
          />
          QR recheck due only (DM-W451)
        </label>
        {online ? (
          <a href={csvHref} download style={BTN_STYLE(false, true)}>
            Download CSV
          </a>
        ) : (
          <button type="button" disabled style={BTN_STYLE(true)}>
            CSV offline
          </button>
        )}
      </div>

      <ErrorBox error={list.error} onRetry={list.reload} />

      <section style={CARD_STYLE} aria-label="Asset register">
        <strong style={{ color: 'var(--text-heading)' }}>Assets ({list.items.length})</strong>
        <span style={MUTED_TEXT}>
          Immutable tags: <code>&lt;store_code&gt;-&lt;category_code&gt;-&lt;running_number&gt;</code> (DM-W452).
          QR recheck dates follow Settings master version 9735 (DM-W451).
        </span>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={CELL_STYLE}>Tag</th>
                <th style={CELL_STYLE}>Asset</th>
                <th style={CELL_STYLE}>Store</th>
                <th style={CELL_STYLE}>Status</th>
                <th style={CELL_STYLE}>Next QR due</th>
                <th style={CELL_STYLE}>Cost</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((a) => (
                <tr key={asString(a['id'])}>
                  <td style={CELL_STYLE}>{asString(a['asset_tag_code'], '—')}</td>
                  <td style={CELL_STYLE}>
                    {asString(a['name'], '—')} {asNullableString(a['make_model']) ? `(${asString(a['make_model'])})` : ''}
                  </td>
                  <td style={CELL_STYLE}>{asNullableString(a['store_code']) ?? asString(a['store_name'], '—')}</td>
                  <td style={CELL_STYLE}>
                    {asString(a['status_alias'], String(asNumber(a['status_code'], 0)))}
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableString(a['next_qr_check_due_on']) ?? '—'}
                    {asBoolean(a['qr_recheck_due']) ? ' (Due)' : ''}
                  </td>
                  <td style={CELL_STYLE}>{formatInrPaise(asNullableNumber(a['cost_paise']))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 5. `s_x_views_mis` — Programme packs (`/reports/packs`, `DM-W423`, `DM-W411`)
// ---------------------------------------------------------------------------

export function ProgrammePacksRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const [cadenceCode, setCadenceCode] = React.useState<string>('');
  const [reason, setReason] = React.useState('');

  const list = useViewList<Record<string, unknown>>(
    '/reports/packs',
    { cadence_code: cadenceCode ? Number(cadenceCode) : undefined },
    ['mis_pack_snapshot', 'pack_reader', 'pack_reader_request'],
  );
  const actions = useViewAction(online, list.reload);

  const summary = list.summary;
  const isMember = asBoolean(summary?.['is_member'], false);
  const hasPendingRequest = asBoolean(summary?.['has_pending_request'], false);
  const failedJob = asRecord(summary?.['latest_failed_job']);
  const aiPaused = list.items.some((p) => asBoolean(p['ai_budget_paused'], false));
  const isOutside = me?.user.is_outside === true;

  const state = deriveBoardState(online, list.error, !list.loading && list.items.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_mis"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ProgrammePacksDesk {...ProgrammePacksDeskFixtureProps} state={state} />
        ) : (
          <ProgrammePacks {...ProgrammePacksFixtureProps} state={state} />
        )
      }
    >
      <section style={CARD_STYLE} data-testid="pack-auto-send-status">
        <strong style={{ color: 'var(--text-heading)' }}>Automatic delivery schedule (DM-W423)</strong>
        <span style={MUTED_TEXT}>{PACK_AUTO_SEND_COPY}</span>
      </section>

      <AiPausedBanner aiBudgetPaused={aiPaused} />
      <ErrorBox error={list.error ?? actions.error} onRetry={list.reload} />
      <NoticeBox text={actions.notice} />

      <div style={ROW_STYLE}>
        <select
          aria-label="Pack cadence"
          value={cadenceCode}
          onChange={(e) => setCadenceCode(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">All cadences</option>
          <option value="9641">Weekly — Monday 09:00 IST (9641)</option>
          <option value="9642">Monthly — Day 1 09:00 IST (9642)</option>
        </select>

        {!isOutside ? (
          <>
            <input
              aria-label="Membership request note"
              placeholder="Optional note (max 300 chars)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={INPUT_STYLE}
            />
            <button
              type="button"
              data-testid="pack-membership-btn"
              disabled={!online || actions.busy || hasPendingRequest}
              onClick={() => {
                const actionCode = isMember ? 9880 : 9879;
                void actions
                  .run(
                    () =>
                      apiPost('/reports/packs/membership-requests', {
                        action_code: actionCode,
                        ...(reason.trim() ? { reason: reason.trim() } : {}),
                      }),
                    isMember
                      ? 'Leave request submitted to Tool Admin (DM-W411).'
                      : 'Join request submitted to Tool Admin (DM-W411).',
                  )
                  .then((ok) => {
                    if (ok) setReason('');
                  });
              }}
              style={BTN_STYLE(!online || actions.busy || hasPendingRequest, !isMember)}
            >
              {hasPendingRequest ? 'Request pending (7810)' : isMember ? 'Leave group' : 'Join group'}
            </button>
          </>
        ) : (
          <span style={MUTED_TEXT} data-testid="pack-outside-blocked">
            Outside users cannot join Programme pack readers (DM-W401).
          </span>
        )}

        {/* Retry-failed exposed ONLY after a failed scheduled cron run (G-x_views-06, DM-W423) */}
        {failedJob ? (
          <button
            type="button"
            data-testid="pack-retry-failed-btn"
            disabled={!online || actions.busy}
            onClick={() => {
              void actions.run(
                () =>
                  apiPost('/reports/packs/retry-failed', {
                    cadence_code: asNumber(failedJob['cadence_code'], 9641),
                    period_key: asString(failedJob['period_key']),
                  }),
                'Idempotent pack retry triggered.',
              );
            }}
            style={BTN_STYLE(!online || actions.busy)}
          >
            Retry failed scheduled run
          </button>
        ) : null}
      </div>

      <section style={CARD_STYLE} aria-label="Sent programme packs">
        <strong style={{ color: 'var(--text-heading)' }}>Sent packs ({list.items.length})</strong>
        {list.items.map((pack) => (
          <article key={asString(pack['id'])} style={{ ...CARD_STYLE, background: 'var(--surface-page)' }}>
            <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                {asString(pack['cadence_alias'], String(asNumber(pack['cadence_code'], 9641)))} ·{' '}
                {asString(pack['period_key'], '—')}
              </strong>
              <span style={MUTED_TEXT}>
                {asNullableString(pack['sent_at'])
                  ? `Sent ${formatIstTimestamp(asString(pack['sent_at']))}`
                  : 'Scheduled'}
              </span>
            </div>
            {asNullableString(pack['narrative_markdown']) ? (
              <p style={{ margin: 0, fontSize: 'var(--ft-2)', whiteSpace: 'pre-wrap' }}>
                {asString(pack['narrative_markdown'])}
              </p>
            ) : null}
          </article>
        ))}
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. `s_x_views_lessons` — Lessons learnt library (`/reports/lessons`)
// ---------------------------------------------------------------------------

export function LessonsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const isProjHead = hasRoleCode(me, PROJECT_HEAD_ROLE_CODE);

  const [q, setQ] = React.useState('');
  const [recurringOnly, setRecurringOnly] = React.useState(false);
  const [commentByLesson, setCommentByLesson] = React.useState<Record<string, string>>({});

  const list = useViewList<Record<string, unknown>>(
    '/reports/lessons',
    {
      q: q.trim() || undefined,
      recurring_only: recurringOnly ? 'true' : undefined,
    },
    ['lesson_learnt', 'lesson_comment'],
  );
  const actions = useViewAction(online, list.reload);
  const state = deriveBoardState(online, list.error, !list.loading && list.items.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_lessons"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <LessonsDesk {...LessonsDeskFixtureProps} state={state} />
        ) : (
          <Lessons {...LessonsFixtureProps} state={state} />
        )
      }
    >
      <div style={ROW_STYLE}>
        <input
          aria-label="Search lessons"
          placeholder="Search findings or follow-up actions…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
        />
        <label style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
          <input
            type="checkbox"
            checked={recurringOnly}
            onChange={(e) => setRecurringOnly(e.target.checked)}
          />
          Recurring only
        </label>
        <span style={MUTED_TEXT}>Original findings stay immutable; comments and replacements append only (E5).</span>
      </div>

      <ErrorBox error={list.error ?? actions.error} onRetry={list.reload} />
      <NoticeBox text={actions.notice} />

      <section style={CARD_STYLE} aria-label="Lessons list">
        <strong style={{ color: 'var(--text-heading)' }}>Lessons learnt ({list.items.length})</strong>
        {list.items.map((lesson) => {
          const lid = asString(lesson['id']);
          const sid = asString(lesson['store_id']);
          const version = asNumber(lesson['version'], 1);
          const reviewedAt = asNullableString(lesson['reviewed_at']);
          const comments = asArray<Record<string, unknown>>(lesson['comments']);
          const draft = commentByLesson[lid] ?? '';
          return (
            <article key={lid} style={{ ...CARD_STYLE, background: 'var(--surface-page)' }}>
              <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asNullableString(lesson['store_code']) ?? `#${sid}`} · {asString(lesson['element_tag'], 'general')}
                  {asBoolean(lesson['is_recurring']) ? ' (Recurring)' : ''}
                </strong>
                <span style={MUTED_TEXT}>
                  {reviewedAt ? `Reviewed ${formatIstTimestamp(reviewedAt)}` : 'Unreviewed'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 'var(--ft-3)' }}>{asString(lesson['original_finding_text'])}</p>
              {asNullableString(lesson['follow_up_action_text']) ? (
                <span style={MUTED_TEXT}>Follow-up: {asString(lesson['follow_up_action_text'])}</span>
              ) : null}

              {comments.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {comments.map((cm) => (
                    <span key={asString(cm['id'])} style={MUTED_TEXT}>
                      <strong>{asString(cm['author_name'], 'Member')}:</strong> {asString(cm['comment_text'])}
                    </span>
                  ))}
                </div>
              ) : null}

              <div style={ROW_STYLE}>
                <input
                  aria-label={`Comment on lesson ${lid}`}
                  placeholder="Add append-only comment (min 5 chars)"
                  value={draft}
                  onChange={(e) => setCommentByLesson((prev) => ({ ...prev, [lid]: e.target.value }))}
                  style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                />
                <button
                  type="button"
                  disabled={!online || actions.busy || draft.trim().length < 5}
                  onClick={() => {
                    void actions
                      .run(
                        () =>
                          apiPost(`/reports/lessons/${encodeURIComponent(lid)}/comments`, {
                            comment_text: draft.trim(),
                          }),
                        'Comment added.',
                      )
                      .then((ok) => {
                        if (ok) setCommentByLesson((prev) => ({ ...prev, [lid]: '' }));
                      });
                  }}
                  style={BTN_STYLE(!online || actions.busy || draft.trim().length < 5)}
                >
                  Add comment
                </button>
                {isProjHead && !reviewedAt && sid ? (
                  <button
                    type="button"
                    disabled={!online || actions.busy}
                    onClick={() => {
                      void actions.run(
                        () =>
                          apiPost(`/reports/lessons/stores/${encodeURIComponent(sid)}/finish-review`, {
                            lesson_ids: [lid],
                            expected_versions: { [lid]: version },
                          }),
                        'Lesson review stamped.',
                      );
                    }}
                    style={BTN_STYLE(!online || actions.busy, true)}
                  >
                    Finish review
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 7. `s_x_views_insights` — Insights hub & disputed PM events (`/insights`)
// ---------------------------------------------------------------------------

export function InsightsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const isProjHead = hasRoleCode(me, PROJECT_HEAD_ROLE_CODE);
  const [reasonByDispute, setReasonByDispute] = React.useState<Record<string, string>>({});

  const read = useViewGet<Record<string, unknown>>(
    commercialAllowed ? '/insights' : null,
    undefined,
    ['store', 'task', 'event_dispute', 'final_bill'],
  );
  const actions = useViewAction(online, read.reload);
  const data = read.data;
  const disputes = asArray<Record<string, unknown>>(data?.['disputes']);
  const missAhead = asArray<Record<string, unknown>>(data?.['miss_ahead']);
  const state = deriveBoardState(online, read.error, !read.loading && data !== null && missAhead.length === 0 && disputes.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_insights"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <InsightsDesk {...InsightsDeskFixtureProps} state={state} />
        ) : (
          <Insights {...InsightsFixtureProps} state={state} />
        )
      }
    >
      <ErrorBox error={read.error ?? actions.error} onRetry={read.reload} />
      <NoticeBox text={actions.notice} />

      {commercialAllowed && data ? (
        <>
          <section style={CARD_STYLE} aria-label="Miss-ahead watches">
            <strong style={{ color: 'var(--text-heading)' }}>Miss-ahead queue ({missAhead.length})</strong>
            {missAhead.slice(0, 10).map((item) => (
              <div key={asString(item['task_id'], asString(item['id']))} style={ROW_STYLE}>
                <span>{asString(item['title_summary'], asString(item['step_key'], 'Task'))}</span>
                <span style={MUTED_TEXT}>{asString(item['store_name'], '')}</span>
              </div>
            ))}
          </section>

          {isProjHead ? (
            <section style={CARD_STYLE} aria-label="Disputed store events" data-testid="insights-disputes">
              <strong style={{ color: 'var(--text-heading)' }}>
                Open disputed PM events ({disputes.length})
              </strong>
              {disputes.map((d) => {
                const did = asString(d['id']);
                const version = asNumber(d['version'], 1);
                const note = reasonByDispute[did] ?? '';
                const canDecide = online && !actions.busy && note.trim().length >= 10;
                return (
                  <article key={did} style={{ ...CARD_STYLE, background: 'var(--surface-page)' }}>
                    <strong>
                      {asNullableString(d['store_code']) ?? `#${asString(d['store_id'])}`} —{' '}
                      {asString(d['event_type_alias'], 'Event')}
                    </strong>
                    <span style={MUTED_TEXT}>
                      Reported by {asString(d['reported_by_name'], 'User')}: {asString(d['reason'])}
                    </span>
                    <div style={ROW_STYLE}>
                      <input
                        aria-label={`Decision note for dispute ${did}`}
                        placeholder="Decision note (min 10 chars)"
                        value={note}
                        onChange={(e) => setReasonByDispute((prev) => ({ ...prev, [did]: e.target.value }))}
                        style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                      />
                      <button
                        type="button"
                        disabled={!canDecide}
                        onClick={() => {
                          void actions.run(
                            () =>
                              apiPost(`/insights/disputes/${encodeURIComponent(did)}/transitions`, {
                                to_code: 7620,
                                expected_version: version,
                                reason: note.trim(),
                              }),
                            'Dispute upheld and correction task opened.',
                          );
                        }}
                        style={BTN_STYLE(!canDecide, true)}
                      >
                        Uphold (7620)
                      </button>
                      <button
                        type="button"
                        disabled={!canDecide}
                        onClick={() => {
                          void actions.run(
                            () =>
                              apiPost(`/insights/disputes/${encodeURIComponent(did)}/transitions`, {
                                to_code: 7630,
                                expected_version: version,
                                reason: note.trim(),
                              }),
                            'Dispute dismissed.',
                          );
                        }}
                        style={BTN_STYLE(!canDecide)}
                      >
                        Dismiss (7630)
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : null}
        </>
      ) : null}
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 8. `s_x_views_insights_pm` — PM scorecard (`/insights/pm`, `DM-W454` 9003/9016 ONLY)
// ---------------------------------------------------------------------------

export function InsightsPmRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const allowed = canViewPmOrStakeholderScorecard(me, 's_x_views_insights_pm');

  const read = useViewGet<Record<string, unknown>>(
    allowed ? '/insights/pm' : null,
    undefined,
    ['store', 'task', 'store_estimate', 'final_bill', 'snag'],
  );
  const rows = asArray<Record<string, unknown>>(read.data?.['rows'] ?? read.data?.['pms']);
  const state = deriveBoardState(online, read.error, !read.loading && read.data !== null && rows.length === 0);

  if (authLoading) {
    return (
      <div style={{ padding: 'var(--sp-5)', fontFamily: 'var(--font-brand)' }} data-testid="pm-scorecard-loading">
        Checking scorecard access…
      </div>
    );
  }

  if (!allowed) {
    return (
      <div
        role="alert"
        data-testid="dm-w454-restricted"
        data-screen-id="s_x_views_insights_pm"
        style={{ maxWidth: '720px', margin: 'var(--sp-6) auto', ...CARD_STYLE }}
      >
        <strong style={{ color: 'var(--text-heading)' }}>Access restricted (403 FORBIDDEN_ROLE)</strong>
        <span style={MUTED_TEXT}>{DM_W454_SCORECARD_DENIED_COPY}</span>
        <div style={ROW_STYLE}>
          <Link to="/insights/vendors" style={BTN_STYLE(false, true)}>
            Open Vendor scorecards
          </Link>
          <Link to="/insights" style={BTN_STYLE(false)}>
            Back to Insights
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ViewsFrame
      screenId="s_x_views_insights_pm"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ScorecardPmDesk {...ScorecardPmDeskFixtureProps} state={state} />
        ) : (
          <ScorecardPm {...ScorecardPmFixtureProps} state={state} />
        )
      }
    >
      <ErrorBox error={read.error} onRetry={read.reload} />
      <section style={CARD_STYLE} aria-label="PM scorecard table">
        <strong style={{ color: 'var(--text-heading)' }}>PM scorecards ({rows.length})</strong>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={CELL_STYLE}>PM</th>
                <th style={CELL_STYLE}>Active / Live</th>
                <th style={CELL_STYLE}>Open days (P50 / P90)</th>
                <th style={CELL_STYLE}>Build days (P50 / P90)</th>
                <th style={CELL_STYLE}>Variance (INR)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={asString(row['pm_user_id'])}>
                  <td style={CELL_STYLE}>{asString(row['display_name'], asString(row['pm_name'], 'PM'))}</td>
                  <td style={CELL_STYLE}>
                    {asNumber(row['active_store_count'], 0)} / {asNumber(row['live_store_count'], 0)}
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableNumber(row['p50_open_days']) ?? '—'}d / {asNullableNumber(row['p90_open_days']) ?? '—'}d
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableNumber(row['p50_build_days']) ?? '—'}d / {asNullableNumber(row['p90_build_days']) ?? '—'}d
                  </td>
                  <td style={CELL_STYLE}>{formatInrPaise(asNullableNumber(row['variance_paise']))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 9. `s_x_views_insights_stakeholder` — Stakeholder scorecards (`/insights/stakeholders`, `DM-W454` 9003/9016 ONLY)
// ---------------------------------------------------------------------------

export function InsightsStakeholderRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const allowed = canViewPmOrStakeholderScorecard(me, 's_x_views_insights_stakeholder');

  const read = useViewGet<Record<string, unknown>>(
    allowed ? '/insights/stakeholders' : null,
    undefined,
    ['approval_turn', 'task', 'handover_document'],
  );
  const rows = asArray<Record<string, unknown>>(read.data?.['rows'] ?? read.data?.['roles']);
  const state = deriveBoardState(online, read.error, !read.loading && read.data !== null && rows.length === 0);

  if (authLoading) {
    return (
      <div style={{ padding: 'var(--sp-5)', fontFamily: 'var(--font-brand)' }} data-testid="stakeholder-scorecard-loading">
        Checking scorecard access…
      </div>
    );
  }

  if (!allowed) {
    return (
      <div
        role="alert"
        data-testid="dm-w454-restricted"
        data-screen-id="s_x_views_insights_stakeholder"
        style={{ maxWidth: '720px', margin: 'var(--sp-6) auto', ...CARD_STYLE }}
      >
        <strong style={{ color: 'var(--text-heading)' }}>Access restricted (403 FORBIDDEN_ROLE)</strong>
        <span style={MUTED_TEXT}>{DM_W454_SCORECARD_DENIED_COPY}</span>
        <div style={ROW_STYLE}>
          <Link to="/insights/vendors" style={BTN_STYLE(false, true)}>
            Open Vendor scorecards
          </Link>
          <Link to="/insights" style={BTN_STYLE(false)}>
            Back to Insights
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ViewsFrame
      screenId="s_x_views_insights_stakeholder"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ScorecardStakeholderDesk {...ScorecardStakeholderDeskFixtureProps} state={state} />
        ) : (
          <ScorecardStakeholder {...ScorecardStakeholderFixtureProps} state={state} />
        )
      }
    >
      <ErrorBox error={read.error} onRetry={read.reload} />
      <section style={CARD_STYLE} aria-label="Stakeholder scorecard table">
        <strong style={{ color: 'var(--text-heading)' }}>Stakeholder response scorecards ({rows.length})</strong>
        <span style={MUTED_TEXT}>
          Excludes the 5 no-limit steps (DM-W356) and Finance external payout steps 2.E / 6.E (DM-W431). City FM
          6.I measures against the 3-day handover clock (DM-W434).
        </span>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={CELL_STYLE}>Role</th>
                <th style={CELL_STYLE}>Approval P50 / P90 (n)</th>
                <th style={CELL_STYLE}>Task P50 / P90 (n)</th>
                <th style={CELL_STYLE}>On-time share</th>
                <th style={CELL_STYLE}>Missing inputs</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={String(asNumber(row['role_code'], 0))}>
                  <td style={CELL_STYLE}>
                    {asString(row['role_alias'], 'Role')} ({asNumber(row['role_code'], 0)})
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableNumber(row['p50_approval_days']) ?? '—'}d /{' '}
                    {asNullableNumber(row['p90_approval_days']) ?? '—'}d ({asNumber(row['approval_n'], 0)})
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableNumber(row['p50_task_days']) ?? '—'}d /{' '}
                    {asNullableNumber(row['p90_task_days']) ?? '—'}d ({asNumber(row['task_n'], 0)})
                  </td>
                  <td style={CELL_STYLE}>
                    {asNullableNumber(row['on_time_pct']) !== null ? `${asNumber(row['on_time_pct'], 0)}%` : '—'}
                  </td>
                  <td style={CELL_STYLE}>{asNumber(row['missing_input_count'], 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 10. `s_x_views_insights_vendor` — Vendor scorecards (`/insights/vendors`)
// ---------------------------------------------------------------------------

export function InsightsVendorRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const [kindCode, setKindCode] = React.useState('');

  const read = useViewGet<Record<string, unknown>>(
    commercialAllowed ? '/insights/vendors' : null,
    { vendor_kind_code: kindCode ? Number(kindCode) : undefined },
    ['final_bill', 'snag', 'daily_update', 'score_event'],
  );
  const rows = asArray<Record<string, unknown>>(read.data?.['rows'] ?? read.data?.['vendors']);
  const state = deriveBoardState(online, read.error, !read.loading && read.data !== null && rows.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_insights_vendor"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard
      board={
        isDesktop ? (
          <ScorecardVendorDesk {...ScorecardVendorDeskFixtureProps} state={state} />
        ) : (
          <ScorecardVendor {...ScorecardVendorFixtureProps} state={state} />
        )
      }
    >
      <div style={ROW_STYLE}>
        <select
          aria-label="Vendor kind"
          value={kindCode}
          onChange={(e) => setKindCode(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">All vendors &amp; agencies</option>
          <option value="9731">Build vendors (9731)</option>
          <option value="9732">Design agencies (9732)</option>
        </select>
      </div>
      <ErrorBox error={read.error} onRetry={read.reload} />
      {commercialAllowed ? (
        <section style={CARD_STYLE} aria-label="Vendor scorecard table">
          <strong style={{ color: 'var(--text-heading)' }}>Vendor scorecards ({rows.length})</strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={CELL_STYLE}>Vendor</th>
                  <th style={CELL_STYLE}>Bill variance P50 / P90 (n)</th>
                  <th style={CELL_STYLE}>Snags/store P50 / P90 (n)</th>
                  <th style={CELL_STYLE}>Net points</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={asString(row['vendor_company_id'])}>
                    <td style={CELL_STYLE}>{asString(row['legal_name'], '—')}</td>
                    <td style={CELL_STYLE}>
                      {asNullableNumber(row['p50_bill_variance_pct']) ?? '—'}% /{' '}
                      {asNullableNumber(row['p90_bill_variance_pct']) ?? '—'}% ({asNumber(row['bill_n'], 0)})
                    </td>
                    <td style={CELL_STYLE}>
                      {asNullableNumber(row['p50_snags_per_store']) ?? '—'} /{' '}
                      {asNullableNumber(row['p90_snags_per_store']) ?? '—'} ({asNumber(row['store_n'], 0)})
                    </td>
                    <td style={CELL_STYLE}>{asNumber(row['net_points'], 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 11. `s_x_views_insights_kaizen` — Kaizen analytics (`/insights/kaizen`, `DM-W342`)
// ---------------------------------------------------------------------------

export function InsightsKaizenRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const isCpo = hasRoleCode(me, CPO_ROLE_CODE);
  const [statusFilter, setStatusFilter] = React.useState('');
  const [declineNote, setDeclineNote] = React.useState<Record<string, string>>({});

  const read = useViewGet<Record<string, unknown>>(
    '/insights/kaizen',
    { status_code: statusFilter ? Number(statusFilter) : undefined },
    ['kaizen_suggestion', 'master_version', 'ai_run'],
  );
  const actions = useViewAction(online, read.reload);
  const data = read.data;
  const suggestions = asArray<Record<string, unknown>>(data?.['suggestions']);
  const aiPaused = asBoolean(data?.['ai_budget_paused'], false);
  const state = deriveBoardState(online, read.error, !read.loading && data !== null && suggestions.length === 0);

  return (
    <ViewsFrame
      screenId="s_x_views_insights_kaizen"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      board={
        isDesktop ? (
          <InsightsKaizenDesk {...InsightsKaizenDeskFixtureProps} state={state} />
        ) : (
          <InsightsKaizen {...InsightsKaizenFixtureProps} state={state} />
        )
      }
    >
      <section style={CARD_STYLE} data-testid="kaizen-authority-notice">
        <strong style={{ color: 'var(--text-heading)' }}>Decision authority (DM-W342)</strong>
        <span style={MUTED_TEXT}>{KAIZEN_DECIDER_COPY}</span>
      </section>

      <AiPausedBanner
        aiBudgetPaused={aiPaused}
        manualFallbackLabel="Edit day limits in Settings"
        onManualFallback={() => {
          window.location.assign('/settings');
        }}
      />
      <ErrorBox error={read.error ?? actions.error} onRetry={read.reload} />
      <NoticeBox text={actions.notice} />

      <div style={ROW_STYLE}>
        <select
          aria-label="Kaizen status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">All suggestions</option>
          <option value="8101">Proposed (8101)</option>
          <option value="8102">Accepted &amp; applied (8102)</option>
          <option value="8103">Declined (8103)</option>
        </select>
        <Link to="/settings" style={BTN_STYLE(false)}>
          Change by hand in Settings
        </Link>
      </div>

      <section style={CARD_STYLE} aria-label="Kaizen suggestions">
        <strong style={{ color: 'var(--text-heading)' }}>Kaizen suggestions ({suggestions.length})</strong>
        {suggestions.map((sug) => {
          const sid = asString(sug['id']);
          const statusCode = asNumber(sug['status_code'], 8101);
          const version = asNumber(sug['version'], 1);
          const note = declineNote[sid] ?? '';
          const beforeAfter = asRecord(sug['before_after_json'] ?? sug['before_after']);
          const hasEnough = asBoolean(beforeAfter?.['has_enough_stores'], true);

          return (
            <article key={sid} style={{ ...CARD_STYLE, background: 'var(--surface-page)' }}>
              <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asString(sug['title'], 'Suggestion')} · {asString(sug['gate_key'], '')}
                </strong>
                <span style={MUTED_TEXT}>
                  {asString(sug['status_alias'], String(statusCode))} ({statusCode})
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 'var(--ft-3)' }}>{asString(sug['proposal_text'])}</p>
              {statusCode === 8102 && !hasEnough ? (
                <span style={MUTED_TEXT} data-testid="kaizen-too-few">
                  Too few for conclusion (fewer than 5 post-change stores).
                </span>
              ) : null}

              {statusCode === 8101 && isCpo ? (
                <div style={ROW_STYLE}>
                  <button
                    type="button"
                    data-testid={`kaizen-accept-${sid}`}
                    disabled={!online || actions.busy}
                    onClick={() => {
                      void actions.run(
                        () =>
                          apiPost(`/insights/kaizen/${encodeURIComponent(sid)}/transitions`, {
                            to_code: 8102,
                            expected_version: version,
                          }),
                        'Kaizen suggestion accepted and applied prospectively.',
                      );
                    }}
                    style={BTN_STYLE(!online || actions.busy, true)}
                  >
                    Accept &amp; apply (8102)
                  </button>
                  <input
                    aria-label={`Decline reason for ${sid}`}
                    placeholder="Decline reason (min 5 chars)"
                    value={note}
                    onChange={(e) => setDeclineNote((prev) => ({ ...prev, [sid]: e.target.value }))}
                    style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                  />
                  <button
                    type="button"
                    data-testid={`kaizen-decline-${sid}`}
                    disabled={!online || actions.busy || note.trim().length < 5}
                    onClick={() => {
                      void actions.run(
                        () =>
                          apiPost(`/insights/kaizen/${encodeURIComponent(sid)}/transitions`, {
                            to_code: 8103,
                            expected_version: version,
                            reason: note.trim(),
                          }),
                        'Kaizen suggestion declined.',
                      );
                    }}
                    style={BTN_STYLE(!online || actions.busy || note.trim().length < 5)}
                  >
                    Decline (8103)
                  </button>
                </div>
              ) : statusCode === 8101 ? (
                <span style={MUTED_TEXT}>Read-only: only CPO (9016) may accept or decline (DM-W342).</span>
              ) : null}
            </article>
          );
        })}
      </section>
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// 12. `s_assistant` — Ask Tvastar (`/assistant` + signed-in `AssistantDrawer`)
// ---------------------------------------------------------------------------

export interface AssistantCitation {
  readonly label: string;
  readonly route: string;
  readonly store_id?: BigIntId | null;
}

export interface AssistantPrefilledAction {
  readonly label: string;
  readonly route: string;
  readonly prefill_params: Readonly<Record<string, string>>;
}

export interface AssistantTurnItem {
  readonly id: string;
  readonly question: string;
  readonly answer_text: string;
  readonly compared_against: readonly string[];
  readonly citations: readonly AssistantCitation[];
  readonly prefilled_action: AssistantPrefilledAction | null;
  readonly ai_run_id: string | null;
}

interface AssistantContextPayload {
  readonly suggestions?: readonly string[];
  readonly budget_paused?: boolean;
  readonly recent_runs?: readonly Record<string, unknown>[];
}

function parseAssistantResponse(raw: unknown, question: string): AssistantTurnItem {
  const rec = asRecord(raw);
  const rawCitations = asArray<Record<string, unknown>>(rec?.['citations']);
  const verifiedCitations: AssistantCitation[] = [];
  for (const item of rawCitations) {
    const route = item['route'];
    const label = asNullableString(item['label']);
    if (isSafeInternalRoute(route) && label) {
      verifiedCitations.push({
        label,
        route,
        store_id: asNullableString(item['store_id']),
      });
    }
  }
  const rawPrefill = asRecord(rec?.['prefilled_action']);
  let prefilledAction: AssistantPrefilledAction | null = null;
  if (rawPrefill && isSafeInternalRoute(rawPrefill['route']) && asNullableString(rawPrefill['label'])) {
    const rawParams = asRecord(rawPrefill['prefill_params']) ?? {};
    const safeParams: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawParams)) {
      if (typeof v === 'string') safeParams[k] = v;
    }
    prefilledAction = {
      label: asString(rawPrefill['label']),
      route: asString(rawPrefill['route']),
      prefill_params: safeParams,
    };
  }
  return {
    id: asString(rec?.['ai_run_id'], `turn-${Date.now()}`),
    question,
    answer_text: asString(rec?.['answer_text'], ''),
    compared_against: asArray<string>(rec?.['compared_against']).filter((s) => typeof s === 'string'),
    citations: verifiedCitations,
    prefilled_action: prefilledAction,
    ai_run_id: asNullableString(rec?.['ai_run_id']),
  };
}

function buildPrefillHref(action: AssistantPrefilledAction): string {
  const entries = Object.entries(action.prefill_params);
  if (entries.length === 0) return action.route;
  const qs = new URLSearchParams(entries).toString();
  return `${action.route}${action.route.includes('?') ? '&' : '?'}${qs}`;
}

function useAssistantConversation(
  userId: string | null,
  currentScreenId: string | undefined,
  storeId: string | null | undefined,
  online: boolean,
): {
  readonly suggestions: readonly string[];
  readonly budgetPaused: boolean;
  readonly turns: readonly AssistantTurnItem[];
  readonly question: string;
  readonly setQuestion: (next: string) => void;
  readonly inputSource: 'typed' | 'dictated';
  readonly setInputSource: (src: 'typed' | 'dictated') => void;
  readonly busy: boolean;
  readonly error: unknown;
  readonly submit: (overrideQuestion?: string) => void;
  readonly clearTranscript: () => void;
} {
  const [turns, setTurns] = React.useState<readonly AssistantTurnItem[]>([]);
  const [question, setQuestion] = React.useState('');
  const [inputSource, setInputSource] = React.useState<'typed' | 'dictated'>('typed');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [context, setContext] = React.useState<AssistantContextPayload | null>(null);
  const [budgetPaused, setBudgetPaused] = React.useState(false);

  // Clear transcript automatically on logout or user switch (`G-x_shell-25`).
  React.useEffect(() => {
    setTurns([]);
    setQuestion('');
    setError(null);
  }, [userId]);

  React.useEffect(() => {
    if (!userId) {
      setContext(null);
      setBudgetPaused(false);
      return undefined;
    }
    const controller = new AbortController();
    void apiGet<AssistantContextPayload>(
      '/assistant/context',
      {
        current_screen_id: currentScreenId,
        store_id: storeId ?? undefined,
      },
      { signal: controller.signal },
    )
      .then((res) => {
        setContext(res.data);
        setBudgetPaused(res.data.budget_paused === true);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [userId, currentScreenId, storeId]);

  const submit = React.useCallback(
    (overrideQuestion?: string) => {
      const text = (overrideQuestion ?? question).trim();
      if (!online || busy || budgetPaused || text.length < 3) return;
      setBusy(true);
      setError(null);
      void apiPost<Record<string, unknown>>('/assistant/query', {
        question: text,
        store_id: storeId ?? null,
        input_source: inputSource,
      })
        .then((res) => {
          const item = parseAssistantResponse(res.data, text);
          setTurns((prev) => [...prev, item]);
          setQuestion('');
          setInputSource('typed');
          if (asBoolean(res.data['budget_paused'], false)) {
            setBudgetPaused(true);
          }
        })
        .catch((err: unknown) => {
          setError(err);
          // DM-W436: freeze immediately on AI_BUDGET_EXHAUSTED, never retry
          if (isAiBudgetPausedError(err)) {
            setBudgetPaused(true);
          }
        })
        .finally(() => setBusy(false));
    },
    [online, busy, budgetPaused, question, storeId, inputSource],
  );

  const clearTranscript = React.useCallback(() => {
    setTurns([]);
    setQuestion('');
    setError(null);
  }, []);

  return {
    suggestions: context?.suggestions ?? [],
    budgetPaused,
    turns,
    question,
    setQuestion,
    inputSource,
    setInputSource,
    busy,
    error,
    submit,
    clearTranscript,
  };
}

function AssistantChatPanel({
  userId,
  currentScreenId,
  storeId,
  online,
}: {
  readonly userId: string | null;
  readonly currentScreenId?: string;
  readonly storeId?: string | null;
  readonly online: boolean;
}): React.ReactElement {
  const conv = useAssistantConversation(userId, currentScreenId, storeId, online);

  const handleSubmit = (evt: React.FormEvent): void => {
    evt.preventDefault();
    conv.submit();
  };

  return (
    <section style={CARD_STYLE} aria-label="Ask Tvastar conversation" data-testid="assistant-panel">
      <AiPausedBanner
        aiBudgetPaused={conv.budgetPaused}
        error={conv.error}
        manualFallbackLabel="Open My Tasks"
        onManualFallback={() => {
          window.location.assign('/tasks');
        }}
      />

      {!online ? (
        <div role="status" style={MUTED_TEXT} data-testid="assistant-offline">
          Ask Tvastar needs a connection. Send and Dictate are disabled offline.
        </div>
      ) : null}

      {conv.error && !isAiBudgetPausedError(conv.error) ? (
        <ErrorBox error={conv.error} onRetry={() => conv.submit()} />
      ) : null}

      {conv.suggestions.length > 0 ? (
        <div style={ROW_STYLE} aria-label="Suggested questions">
          {conv.suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              disabled={!online || conv.busy || conv.budgetPaused}
              onClick={() => {
                conv.setQuestion(sug);
                conv.submit(sug);
              }}
              style={BTN_STYLE(!online || conv.busy || conv.budgetPaused)}
            >
              {sug}
            </button>
          ))}
        </div>
      ) : null}

      {conv.turns.length === 0 ? (
        <p style={MUTED_TEXT} data-testid="assistant-empty">
          No question asked yet: Type a question or select a suggestion. Read-only through your RLS session.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }} data-testid="assistant-transcript">
          {conv.turns.map((turn) => (
            <article key={turn.id} style={{ ...CARD_STYLE, background: 'var(--surface-page)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>Q: {turn.question}</strong>
              <p style={{ margin: 0, fontSize: 'var(--ft-3)', whiteSpace: 'pre-wrap' }}>{turn.answer_text}</p>
              {turn.compared_against.length > 0 ? (
                <span style={MUTED_TEXT}>Checked against: {turn.compared_against.join(' · ')}</span>
              ) : null}
              {turn.citations.length > 0 ? (
                <div style={ROW_STYLE} data-testid="assistant-citations">
                  {turn.citations.map((c) => (
                    <Link key={`${c.route}-${c.label}`} to={c.route} style={BTN_STYLE(false)}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : null}
              {turn.prefilled_action ? (
                <div style={ROW_STYLE}>
                  <Link
                    to={buildPrefillHref(turn.prefilled_action)}
                    data-testid="assistant-prefilled-action"
                    style={BTN_STYLE(false, true)}
                  >
                    {turn.prefilled_action.label}
                  </Link>
                  <span style={MUTED_TEXT}>Opens normal form for human submit (zero DB writes).</span>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} style={ROW_STYLE}>
        <input
          aria-label="Ask Tvastar question"
          placeholder="Ask about stores, tasks, clocks, or rules (min 3 chars)…"
          value={conv.question}
          onChange={(e) => {
            conv.setQuestion(e.target.value);
            conv.setInputSource('typed');
          }}
          disabled={!online || conv.busy || conv.budgetPaused}
          style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
        />
        <button
          type="submit"
          data-testid="assistant-send-btn"
          disabled={!online || conv.busy || conv.budgetPaused || conv.question.trim().length < 3}
          style={BTN_STYLE(!online || conv.busy || conv.budgetPaused || conv.question.trim().length < 3, true)}
        >
          {conv.busy ? 'Checking…' : 'Send'}
        </button>
        {conv.turns.length > 0 ? (
          <button type="button" onClick={conv.clearTranscript} style={BTN_STYLE(false)}>
            Clear
          </button>
        ) : null}
      </form>
    </section>
  );
}

/**
 * Signed-in Ask Tvastar slide-over drawer (`20-shared.md` §2.7).
 * Hidden automatically on `/login` (`DM-W138`), `/revisions/*` (`G-w4`), and when signed out.
 */
export function AssistantDrawer({
  currentScreenId,
  storeId = null,
}: {
  readonly currentScreenId?: string;
  readonly storeId?: string | null;
}): React.ReactElement | null {
  const { pathname } = useLocation();
  const { me } = useAuthSession();
  const online = useOnlineStatus();
  const [open, setOpen] = React.useState(false);

  // Hidden on s_login (DM-W138) and s_revision (G-w4) and when unauthenticated
  const hidden =
    !me ||
    pathname === '/login' ||
    pathname.startsWith('/revisions/') ||
    pathname.includes('/revisions/');

  React.useEffect(() => {
    if (!me) setOpen(false);
  }, [me]);

  if (hidden) return null;

  return (
    <aside
      aria-label="Ask Tvastar drawer"
      data-testid="assistant-drawer"
      style={{
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: 40,
        maxWidth: open ? '460px' : 'auto',
        width: open ? 'calc(100vw - 32px)' : 'auto',
      }}
    >
      {open ? (
        <div style={{ ...CARD_STYLE, boxShadow: '0 8px 28px rgba(0, 0, 0, 0.35)' }}>
          <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
            <strong style={{ color: 'var(--text-heading)' }}>Ask Tvastar</strong>
            <div style={ROW_STYLE}>
              <Link to="/assistant" style={{ fontSize: 'var(--ft-2)' }}>
                Full screen
              </Link>
              <button type="button" onClick={() => setOpen(false)} style={BTN_STYLE(false)}>
                Close
              </button>
            </div>
          </div>
          <AssistantChatPanel
            userId={me.user.id}
            currentScreenId={currentScreenId}
            storeId={storeId}
            online={online}
          />
        </div>
      ) : (
        <button
          type="button"
          data-testid="assistant-drawer-toggle"
          onClick={() => setOpen(true)}
          style={BTN_STYLE(false, true)}
        >
          Ask Tvastar
        </button>
      )}
    </aside>
  );
}

export function AssistantRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const state: BoardState = online ? 'main' : 'offline';

  return (
    <ViewsFrame
      screenId="s_assistant"
      online={online}
      isDesktop={isDesktop}
      me={me}
      authLoading={authLoading}
      commercialBoard={false}
      board={
        isDesktop ? (
          <AssistantDesk {...AssistantDeskFixtureProps} state={state} />
        ) : (
          <Assistant {...AssistantFixtureProps} state={state} />
        )
      }
    >
      <AssistantChatPanel userId={me?.user.id ?? null} currentScreenId="s_assistant" online={online} />
    </ViewsFrame>
  );
}

// ---------------------------------------------------------------------------
// Route manifest (consumed by the parent orchestrator's router wiring)
// ---------------------------------------------------------------------------

export interface ViewsWebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly release: 'R2' | 'R3';
  readonly Component: React.ComponentType;
}

export const VIEWS_WEB_ROUTE_MANIFEST: readonly ViewsWebRouteManifestEntry[] = [
  { screenId: 's_x_views_vendor_agency', path: '/views/vendors', release: 'R2', Component: ViewVendorAgencyRoute },
  { screenId: 's_x_views_procurement', path: '/views/procurement', release: 'R2', Component: ViewProcurementRoute },
  { screenId: 's_x_views_fm', path: '/views/fm', release: 'R2', Component: ViewFmRoute },
  { screenId: 's_x_views_asset', path: '/views/assets', release: 'R2', Component: ViewAssetRoute },
  { screenId: 's_x_views_mis', path: '/reports/packs', release: 'R2', Component: ProgrammePacksRoute },
  { screenId: 's_x_views_lessons', path: '/reports/lessons', release: 'R3', Component: LessonsRoute },
  { screenId: 's_x_views_insights', path: '/insights', release: 'R2', Component: InsightsRoute },
  { screenId: 's_x_views_insights_pm', path: '/insights/pm', release: 'R2', Component: InsightsPmRoute },
  {
    screenId: 's_x_views_insights_stakeholder',
    path: '/insights/stakeholders',
    release: 'R2',
    Component: InsightsStakeholderRoute,
  },
  { screenId: 's_x_views_insights_vendor', path: '/insights/vendors', release: 'R2', Component: InsightsVendorRoute },
  { screenId: 's_x_views_insights_kaizen', path: '/insights/kaizen', release: 'R3', Component: InsightsKaizenRoute },
  { screenId: 's_assistant', path: '/assistant', release: 'R3', Component: AssistantRoute },
] as const;
