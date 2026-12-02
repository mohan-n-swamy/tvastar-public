// rigor: small (leaf worker under repo-root .rigor.md)
// Thin data-wiring route components for Slice 004 Shell screens.
// Mounts compiled `.dc.html` boards from `../../generated/shell/` with live API props merged
// over `FIXTURE_PROPS`, DB-driven `effective_permissions` (DM-W459), online-only offline guard (H6),
// 1-day Store Cancel/Close Undo banner (DM-W438), s_settings_people Excel roster + role_policy editor,
// Cluster Store Manager assignments (DM-W460), StageLine, RulesDrawer, ParseReviewPane, and AiPausedBanner.

import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  STORE_STATUS,
  indiaDateFromInstant,
  paiseFromWireNumber,
  paiseToRupeesString,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
  type UuidV7,
} from '@tvastar/core';
import {
  Assignments,
  AssignmentsFixtureProps,
  Board,
  BoardDesk,
  BoardDeskFixtureProps,
  BoardFixtureProps,
  DeliveryHistory,
  DeliveryHistoryDesk,
  DeliveryHistoryDeskFixtureProps,
  DeliveryHistoryFixtureProps,
  Main,
  MainDesk,
  MainDeskFixtureProps,
  MainFixtureProps,
  Profile,
  ProfileDesk,
  ProfileDeskFixtureProps,
  ProfileFixtureProps,
  Review,
  ReviewDesk,
  ReviewDeskFixtureProps,
  ReviewFixtureProps,
  Revision,
  RevisionDesk,
  RevisionDeskFixtureProps,
  RevisionFixtureProps,
  SignIn,
  SignInDesk,
  SignInDeskFixtureProps,
  SignInFixtureProps,
  Store,
  StoreDesk,
  StoreDeskFixtureProps,
  StoreFixtureProps,
  Users,
  UsersFixtureProps,
} from '../../generated/shell';
import { LiveBoardContext } from '../../dc-runtime';
import { loadDesignSystem } from '../../design-system';
import {
  ackPmMeasuresNoticeApi,
  assignOutsidePersonToStoreApi,
  buildGoogleSignInUrl,
  confirmPeopleRosterApi,
  createRolePolicyApi,
  decideReviewItemApi,
  discardFailedOfflineItems,
  flushOfflineQueue,
  useOfflineQueueStatus,
  decideTaskHandoverApi,
  disableAdminUserApi,
  fetchHelpContact,
  getAssignmentsApi,
  getBoardExportCsvUrl,
  getProfileApi,
  getReviewItemApi,
  getRevisionItemApi,
  getStoreDetailApi,
  hasAllowedAction,
  hasAllowedScreen,
  isApiClientError,
  isBrowserOnline,
  listAdminUsersApi,
  listAuthSessions,
  listBoardStoresApi,
  listClustersApi,
  listNotificationsApi,
  listRolePoliciesApi,
  listTasksApi,
  markNotificationSeenApi,
  offerTaskHandoverApi,
  parsePeopleRosterApi,
  replayDeadLetterNotificationApi,
  requestOutsideOtp,
  resubmitRevisionApi,
  revokeAuthSession,
  revokeOutsidePersonFromStoreApi,
  savePmAssignmentsApi,
  saveProfileOooApi,
  saveRetailOpsAssignmentsApi,
  saveRolePolicyApi,
  signOutAllSessions,
  signOutCurrentSession,
  subscribeInvalidations,
  tagStoreMasterLocationApi,
  transferAssignmentWorkApi,
  transitionStoreLifecycleApi,
  transitionTaskApi,
  uploadFileThreeStep,
  verifyOutsideOtp,
  type AuthMePayload,
  type AuthSessionItem,
  type ClusterRow,
  type ParsedDocumentPreview,
  type RolePolicyRow,
  type ToolAdminContact,
} from '../../api/client';
import { acquireFreshGeoFix } from '../../lib/camera-stamp';
import { AiPausedBanner } from '../../components/AiPausedBanner';
import {
  ParseReviewPane,
  collectDynamicExtraColumns,
  type ParseReviewConfirmPayload,
} from '../../components/ParseReviewPane';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { useAuthSession } from '../auth-session';

// ---------------------------------------------------------------------------
// Shared hooks & shell helpers (reused by routes/settings/index.tsx)
// ---------------------------------------------------------------------------

function formatInrPaise(wirePaise: number): string {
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

export function useOnlineStatus(): boolean {
  const [online, setOnline] = React.useState<boolean>(() => isBrowserOnline());
  React.useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  return online;
}

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = React.useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024,
  );
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isDesktop;
}

export function useDesignSystemReady(): { readonly ready: boolean; readonly error: string | null } {
  const [ready, setReady] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    void loadDesignSystem()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Design system failed to load.');
      });
    return () => {
      active = false;
    };
  }, []);

  return { ready, error };
}

export { useAuthSession };

/** Online-only / IndexedDB basement queue status banner (`H6`, `DM-W463`). */
export function OfflineGuardBanner({
  online,
  context = 'Desk decisions and writes',
}: {
  readonly online: boolean;
  readonly context?: string;
}): React.ReactElement | null {
  const queue = useOfflineQueueStatus();
  const [syncMsg, setSyncMsg] = React.useState<string | null>(null);

  if (online && queue.pendingCount === 0 && !syncMsg) return null;

  const handleSyncNow = (): void => {
    void flushOfflineQueue({ retryFailed: true }).then((res) => {
      if (res.synced > 0) {
        setSyncMsg(`Synced ${res.synced} queued field item(s) to Tvastar.`);
        setTimeout(() => setSyncMsg(null), 4000);
      }
    });
  };

  const handleDiscardFailed = (): void => {
    void discardFailedOfflineItems().then((removed) => {
      if (removed > 0) {
        setSyncMsg(`Discarded ${removed} failed offline item(s).`);
        setTimeout(() => setSyncMsg(null), 4000);
      }
    });
  };

  return (
    <div
      role="status"
      data-testid="offline-guard-banner"
      style={{
        borderTop: '1px solid var(--border-accent)',
        borderBottom: '1px solid var(--border-accent)',
        background: 'var(--surface-accent-soft)',
        color: 'var(--text-heading)',
        padding: 'var(--sp-3) var(--sp-4)',
        fontFamily: 'var(--font-brand)',
        fontSize: 'var(--ft-3)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--sp-3)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-2)' }}>
        <strong>{online ? (queue.syncing ? 'Syncing queue…' : 'Offline queue:') : 'Offline.'}</strong>
        <span>
          {!online
            ? `${context}: Field camera photos and checklist ticks save in this browser's IndexedDB queue (${queue.pendingCount} waiting) and auto-sync when signal returns. Desk approvals wait for internet.`
            : queue.pendingCount > 0
              ? `${queue.pendingCount} field item(s) (${queue.mediaCount} media, ${queue.mutationCount} updates) waiting in device queue.${queue.lastError ? ` Last error: ${queue.lastError}` : ''}`
              : syncMsg}
        </span>
      </div>
      {online && queue.pendingCount > 0 ? (
        <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={queue.syncing}
            style={{
              padding: 'var(--sp-1) var(--sp-3)',
              borderRadius: 'var(--r-2)',
              border: '1px solid var(--border-strong)',
              background: 'var(--surface-page)',
              color: 'var(--text-heading)',
              fontSize: 'var(--ft-2)',
              fontWeight: 600,
              cursor: queue.syncing ? 'default' : 'pointer',
            }}
          >
            {queue.syncing ? 'Syncing…' : 'Sync now'}
          </button>
          {queue.failedCount > 0 ? (
            <button
              type="button"
              onClick={handleDiscardFailed}
              disabled={queue.syncing}
              style={{
                padding: 'var(--sp-1) var(--sp-3)',
                borderRadius: 'var(--r-2)',
                border: '1px solid var(--text-danger)',
                background: 'transparent',
                color: 'var(--text-danger)',
                fontSize: 'var(--ft-2)',
                fontWeight: 600,
                cursor: queue.syncing ? 'default' : 'pointer',
              }}
            >
              Discard failed ({queue.failedCount})
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const DC_LINK_MAP: Readonly<Record<string, string>> = {
  'SignIn.dc.html': '/login',
  'SignInDesk.dc.html': '/login',
  'Main.dc.html': '/tasks',
  'MainDesk.dc.html': '/tasks',
  'Board.dc.html': '/board',
  'BoardDesk.dc.html': '/board',
  'Users.dc.html': '/admin/users',
  'Assignments.dc.html': '/assignments',
  'DeliveryHistory.dc.html': '/notifications',
  'DeliveryHistoryDesk.dc.html': '/notifications',
  'Profile.dc.html': '/profile',
  'ProfileDesk.dc.html': '/profile',
  'Settings.dc.html': '/settings',
  'MasterHome.dc.html': '/settings',
  'MasterVendors.dc.html': '/settings/vendors',
  'MasterRates.dc.html': '/settings/rates',
  'MasterBoq.dc.html': '/settings/boq',
  'MasterDesign.dc.html': '/settings/design',
  'MasterChecklists.dc.html': '/settings/checklists',
  'MasterCalendar.dc.html': '/settings/calendar',
  'MasterMoney.dc.html': '/settings/money',
  'MasterUpkeep.dc.html': '/settings/upkeep',
  'MasterListTddA.dc.html': '/settings/lists/1',
  'MasterListTddB.dc.html': '/settings/lists/2',
  'MasterListTddC.dc.html': '/settings/lists/3',
  'MasterListPoNumbers.dc.html': '/settings/lists/6',
  'MasterListSdrFormat.dc.html': '/settings/lists/9',
  'MasterList3dChecklists.dc.html': '/settings/lists/10',
  'MasterListRateList.dc.html': '/settings/lists/12',
  'MasterListTemplateBoq.dc.html': '/settings/lists/13',
  'MasterListPastBoq.dc.html': '/settings/lists/15',
  'MasterListSchedule.dc.html': '/settings/lists/16',
  'MasterListQuality.dc.html': '/settings/lists/17',
  'MasterListTakeoverAdmin.dc.html': '/settings/lists/20',
  'MasterListTakeoverRetail.dc.html': '/settings/lists/21',
  'MasterListCompliance.dc.html': '/settings/lists/22',
  'MasterListFmVisit.dc.html': '/settings/lists/23',
  'MasterListVendors.dc.html': '/settings/lists/33',
  'MasterListHandoverDocs.dc.html': '/settings/lists/42',
  'MasterListStoreReview.dc.html': '/settings/lists/43',
  'MasterListCities.dc.html': '/settings/lists/55',
  'MasterListItemCatalogue.dc.html': '/settings/lists/56',
  'MasterListLayoutTemplates.dc.html': '/settings/lists/58',
};

/** Strip dir / query / hash / `.dc.html` and the `Desk` variant suffix from a board href. */
function dcBoardName(rawHref: string | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  if (!base.endsWith('.dc.html')) return null;
  return base.slice(0, -'.dc.html'.length).replace(/Desk$/, '');
}

const DC_REPORT_LINKS: Readonly<Record<string, string>> = {
  ProgrammeProgress: '/reports/progress',
  PaymentsReport: '/reports/payments',
  Bottlenecks: '/reports/bottlenecks',
  PhotoReview: '/reports/photos',
  RiskRegister: '/reports/risks',
  Lessons: '/reports/lessons',
  ProgrammePacks: '/reports/packs',
  Assistant: '/assistant',
  Insights: '/insights',
  InsightsKaizen: '/insights/kaizen',
  ScorecardPm: '/insights/pm',
  ScorecardStakeholder: '/insights/stakeholders',
  ScorecardVendor: '/insights/vendors',
  ViewVendorAgency: '/views/vendors',
  ViewProcurement: '/views/procurement',
  ViewFm: '/views/fm',
  ViewAsset: '/views/assets',
  Ch6CompanyRegister: '/assets',
  Ch7VisitReview: '/visits',
  Ch7Action: '/fm/actions',
};

const DC_STORE_CH6_SEGMENT: Readonly<Record<string, string>> = {
  Ch6Closure: 'closure',
  Ch6FinalBill: 'final-bill',
  Ch6BillCheck: 'bill-check',
  Ch6OverPoApproval: 'over-po',
  Ch6Payment: 'payments',
  Ch6Ndc: 'ndc',
  Ch6Retention: 'retention',
  Ch6HandoverDoc: 'handover-doc',
  Ch6AssetRegister: 'assets',
};

/**
 * Resolve an in-board `*.dc.html` href to an app route. Returns `null` when the board is unknown;
 * the click handler still `preventDefault()`s so no link ever triggers a full page reload (M5).
 */
export function resolveDcHtmlLink(rawHref: string | null, storeId?: string | null): string | null {
  const name = dcBoardName(rawHref);
  if (!name) return null;
  const clean = (rawHref ?? '').split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  const direct = DC_LINK_MAP[base];
  if (direct) return direct;
  const sid = storeId && storeId.length > 0 ? storeId : null;
  if (name === 'Store') return sid ? `/stores/${sid}` : '/board';
  if (name === 'Review' || name === 'Revision') return sid ? `/stores/${sid}` : '/tasks';
  const reportLink = DC_REPORT_LINKS[name];
  if (reportLink) return reportLink;
  if (name === 'ProjectTimeline') return sid ? `/reports/timeline/${sid}` : '/reports/progress';
  if (name === 'SiteDocuments') return sid ? `/reports/documents/${sid}` : '/reports/progress';
  const ch6 = DC_STORE_CH6_SEGMENT[name];
  if (ch6) return sid ? `/stores/${sid}/ch6/${ch6}` : '/board';
  if (name === 'Ch7VisitChecklist') return '/visits';
  if (name === 'Ch7ModRequest') return sid ? `/stores/${sid}/modifications/new` : '/fm/actions';
  if (name.startsWith('Ch7')) return sid ? `/stores/${sid}/actions` : '/fm/actions';
  return null;
}

export interface CompiledBoardShellProps {
  readonly screenId: string;
  readonly storeId?: BigIntId | null;
  readonly theme?: 'dark' | 'light';
  readonly online: boolean;
  readonly offlineContext?: string;
  readonly showRulesDrawer?: boolean;
  readonly board: React.ReactNode;
  /** Live API values merged over static fixture values (`renderVals()` → `live`). */
  readonly live?: Record<string, unknown>;
  readonly children?: React.ReactNode;
}

/**
 * Inject `commercialAllowed` + `live` into every compiled board component element in `node`.
 * Host elements (`div`, ...) and fragments are traversed — never given the props (no DOM attribute leaks).
 */
function injectBoardProps(
  node: React.ReactNode,
  commercialAllowed: boolean,
  live: Record<string, unknown>,
): React.ReactNode {
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<Record<string, unknown>>;
  const props = el.props;
  if (typeof el.type === 'string' || el.type === React.Fragment) {
    if (props['children'] === undefined || props['children'] === null) return el;
    const mapped = React.Children.map(props['children'] as React.ReactNode, (child) =>
      injectBoardProps(child, commercialAllowed, live),
    );
    return React.cloneElement(el, undefined, mapped);
  }
  const existingLive = props['live'];
  const priorLive =
    existingLive && typeof existingLive === 'object' && !Array.isArray(existingLive)
      ? (existingLive as Record<string, unknown>)
      : {};
  return React.cloneElement(el, { commercialAllowed, live: { ...priorLive, ...live } });
}

/** Runtime-throw containment around a generated board (M4): renders an inline fallback instead of unmounting the app. */
export class BoardErrorBoundary extends React.Component<
  { readonly screenId: string; readonly children?: React.ReactNode },
  { readonly error: Error | null }
> {
  override state: { readonly error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown): { readonly error: Error } {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override render(): React.ReactNode {
    if (this.state.error === null) return this.props.children;
    return (
      <section
        role="alert"
        data-testid={`board-error-${this.props.screenId}`}
        style={{
          margin: 'var(--sp-4)',
          padding: 'var(--sp-4)',
          border: '1px solid var(--border-accent)',
          borderRadius: 'var(--r-2)',
          background: 'var(--surface-accent-soft)',
          color: 'var(--text-heading)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-2)',
        }}
      >
        <strong>This view could not be displayed.</strong>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-body)' }}>
          Something went wrong while drawing this screen. The rest of the app is unaffected.
        </span>
        <div>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            style={{
              padding: 'var(--sp-2) var(--sp-3)',
              border: '1px solid var(--border-strong)',
              background: 'transparent',
              color: 'var(--text-heading)',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      </section>
    );
  }
}

/**
 * Shared frame around every compiled `.dc.html` board:
 * - Waits for the vendored ORG design system (`loadDesignSystem()`).
 * - Renders the H6 offline guard banner when offline.
 * - Intercepts `.dc.html` clicks inside the board so navigation stays in React Router.
 * - Injects `commercialAllowed` (DM-W307, fail-closed) and `live` props into the board element.
 * - Contains board render errors in `BoardErrorBoundary`.
 * - Renders live API panels + closed-by-default `RulesDrawer` underneath.
 */
const boardStoreLabelCache = new Map<
  string,
  { readonly storeName: string; readonly city: string; readonly storeCode: string }
>();

function useBoardStoreLabel(
  storeId: BigIntId | null | undefined,
  online: boolean,
): { readonly storeName: string; readonly city: string; readonly storeCode: string } | null {
  const sid = storeId && String(storeId).trim().length > 0 ? String(storeId).trim() : null;
  const [label, setLabel] = React.useState<{
    readonly storeName: string;
    readonly city: string;
    readonly storeCode: string;
  } | null>(() => (sid ? (boardStoreLabelCache.get(sid) ?? null) : null));

  React.useEffect(() => {
    if (!sid) {
      setLabel(null);
      return;
    }
    const cached = boardStoreLabelCache.get(sid);
    if (cached) {
      setLabel(cached);
      return;
    }
    if (!online) return;
    let active = true;
    void getStoreDetailApi(sid)
      .then((detail) => {
        if (!active) return;
        const storeName = asString(detail['name'], asString(detail['property_ref'], `Store #${sid}`));
        const city = asString(detail['city_name']);
        const storeCode = asString(detail['store_code'], asString(detail['code']));
        const entry = { storeName, city, storeCode };
        boardStoreLabelCache.set(sid, entry);
        setLabel(entry);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [sid, online]);

  return label;
}

export function CompiledBoardShell({
  screenId,
  storeId = null,
  theme = 'dark',
  online,
  offlineContext,
  showRulesDrawer = true,
  board,
  live,
  children,
}: CompiledBoardShellProps): React.ReactElement {
  const navigate = useNavigate();
  const ds = useDesignSystemReady();
  const { me } = useAuthSession();
  const commercialAllowed = me !== null && me.user.effective_permissions.commercial_allowed === true;
  const fetchedStoreLabel = useBoardStoreLabel(storeId, online);

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    if (evt.defaultPrevented) return;
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (dcBoardName(href) === null) return;
    evt.preventDefault();
    const mapped = resolveDcHtmlLink(href, storeId);
    if (mapped) void navigate(mapped);
  };

  const mergedLive = React.useMemo(() => {
    const base: Record<string, unknown> = { __liveRoute: screenId !== 's_login' };
    if (fetchedStoreLabel) {
      base['storeName'] = fetchedStoreLabel.storeName;
      if (fetchedStoreLabel.city) base['city'] = fetchedStoreLabel.city;
      if (fetchedStoreLabel.storeCode) base['storeCode'] = fetchedStoreLabel.storeCode;
      const roleAlias = me?.user?.roles?.[0]?.role_alias;
      const loc = fetchedStoreLabel.city
        ? `${fetchedStoreLabel.storeName}, ${fetchedStoreLabel.city}`
        : fetchedStoreLabel.storeName;
      base['subtitle'] = roleAlias ? `${loc} · ${roleAlias}` : loc;
    }
    if (!online && !(live && 'state' in live)) {
      base['state'] = 'offline';
    }
    return { ...base, ...(live ?? {}) };
  }, [fetchedStoreLabel, live, me, online]);

  const decoratedBoard = injectBoardProps(board, commercialAllowed, mergedLive);
  const liveChromeValue = React.useMemo(() => {
    const subtitleOverride =
      typeof mergedLive['subtitle'] === 'string' && mergedLive['subtitle'].trim().length > 0
        ? mergedLive['subtitle']
        : null;
    const footerOverride =
      me?.user?.roles?.[0]?.role_alias && screenId !== 's_login'
        ? me.user.roles[0].role_alias
        : null;
    if (!subtitleOverride && !footerOverride) return null;
    return { subtitleOverride, footerOverride };
  }, [mergedLive, me, screenId]);

  const boardHostRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const host = boardHostRef.current;
    if (!host || !ds.ready) return;
    const controls = host.querySelectorAll<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>(
      'select, input:not([type="hidden"]), textarea',
    );
    for (const el of controls) {
      const hasNonEmptyLabel = el.labels
        ? Array.from(el.labels).some((l) => (l.textContent ?? '').trim().length > 0)
        : false;
      if (
        (el.getAttribute('aria-label') ?? '').trim().length > 0 ||
        el.hasAttribute('aria-labelledby') ||
        hasNonEmptyLabel
      ) {
        continue;
      }
      const fallback =
        el.getAttribute('placeholder') ||
        (el instanceof HTMLSelectElement ? el.options[0]?.text?.trim() || 'Select option' : null) ||
        (el instanceof HTMLInputElement && el.type === 'checkbox' ? 'Select item' : 'Input field');
      el.setAttribute('aria-label', fallback);
    }
  });

  return (
    <div
      data-theme={theme}
      data-screen-id={screenId}
      style={{
        minHeight: '100vh',
        background: 'var(--surface-page)',
        color: 'var(--text-body)',
        fontFamily: 'var(--font-brand)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <OfflineGuardBanner online={online} context={offlineContext} />

      {ds.error ? (
        <div role="alert" style={{ padding: 'var(--sp-4)', color: 'var(--text-danger)' }}>
          Design system unavailable: {ds.error}
        </div>
      ) : null}

      <div ref={boardHostRef} onClick={handleBoardClick} style={{ width: '100%', overflowX: 'auto' }}>
        {ds.ready ? (
          <BoardErrorBoundary screenId={screenId}>
            <LiveBoardContext.Provider value={liveChromeValue}>
              {decoratedBoard}
            </LiveBoardContext.Provider>
          </BoardErrorBoundary>
        ) : (
          <div style={{ padding: 'var(--sp-4)' }}>Loading {screenId}…</div>
        )}
      </div>

      {children ? (
        <div
          data-testid={`live-panel-${screenId}`}
          style={{
            maxWidth: '1280px',
            width: '100%',
            margin: '0 auto',
            padding: 'var(--sp-5) var(--sp-6)',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-4)',
          }}
        >
          {children}
        </div>
      ) : null}

      {showRulesDrawer ? (
        <div
          style={{
            maxWidth: '1280px',
            width: '100%',
            margin: '0 auto',
            padding: '0 var(--sp-6) var(--sp-6)',
            boxSizing: 'border-box',
          }}
        >
          <RulesDrawer screenId={screenId} storeId={storeId} theme={theme} />
        </div>
      ) : null}
    </div>
  );
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

// ---------------------------------------------------------------------------
// Live board props (`renderVals()` keys → real API data; merged AFTER fixtures)
// ---------------------------------------------------------------------------

function buildMainLive(tasks: readonly Record<string, unknown>[]): Record<string, unknown> {
  if (tasks.length === 0) return {};
  const rows = tasks.map((task) => {
    const id = asString(task['id']);
    const late = task['is_overdue'] === true || task['overdue'] === true;
    const storeName = asString(task['store_name']);
    const cityName = asString(task['city_name']);
    return {
      isGroup: false,
      isRow: true,
      late,
      at: asString(task['chapter_key'], 'build'),
      whole: late ? 'r' : 'g',
      icon: 'clipboard-check',
      act: asString(task['title_summary'], asString(task['step_key'], `Task #${id}`)),
      store: cityName ? `${storeName}, ${cityName}` : storeName,
      fact: asString(task['status_alias']),
      due: asString(task['due_label'], asString(task['due_at'])),
      dueInk: late ? 'var(--text-danger)' : 'var(--text-heading)',
      anchor: asString(task['clock_anchor_label'], asString(task['anchor_label'])),
      owner: asString(task['owner_role_alias'], asString(task['owner_name'])),
    };
  });
  return { tasks, taskRows: rows };
}

function buildBoardLive(
  stores: readonly Record<string, unknown>[],
  counts: Record<string, unknown> | null,
): Record<string, unknown> {
  const live: Record<string, unknown> = {};
  if (counts) {
    const line = '1px solid var(--border-subtle)';
    const cell = (i: number): { readonly rule: string; readonly pad: string } => ({
      rule: i === 0 ? '0' : line,
      pad: i === 0 ? '0' : 'var(--sp-4)',
    });
    live['counts'] = [
      { n: String(asNumber(counts['red_count'], 0)), icon: 'triangle-alert', label: 'Flagged', sub: 'Past limit', ink: 'var(--text-danger)', hasTip: false, ...cell(0) },
      { n: String(asNumber(counts['amber_count'], 0)), icon: 'alarm-clock', label: 'Behind', sub: 'Slip shifts handover', ink: 'var(--text-accent)', hasTip: false, ...cell(1) },
      { n: String(asNumber(counts['green_count'], 0)), icon: 'circle-check', label: 'On track', sub: 'Within plan', ink: 'var(--text-success)', hasTip: false, ...cell(2) },
    ];
  }
  if (stores.length > 0) {
    live['stores'] = stores;
    live['storeRows'] = stores.map((store) => {
      const id = asString(store['id']);
      const name = asString(store['name'], `Store #${id}`);
      const cityName = asString(store['city_name']);
      return {
        isGroup: false,
        isRow: true,
        noGate: true,
        gates: [],
        sIcon: 'circle-check',
        ink: 'var(--text-heading)',
        at: 'build',
        whole: 'g',
        store: cityName ? `${name}, ${cityName}` : name,
        chapter: asString(store['stage_alias'], asString(store['status_alias'])),
        state: asString(store['status_alias']),
        detail: asString(store['cluster_name']),
      };
    });
  }
  return live;
}

function buildStoreLive(store: Record<string, unknown> | null): Record<string, unknown> {
  if (!store) return {};
  const name = asString(store['name']);
  return {
    store,
    storeName: name,
    storeCode: asString(store['code'], asString(store['store_code'])),
    city: asString(store['city_name']),
    title: name,
  };
}

function deriveBoardState(online: boolean, error: unknown, isEmpty: boolean): 'main' | 'empty' | 'failed' | 'offline' {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

const STAGE_META_BY_CODE: Record<number, { readonly key: string; readonly name: string; readonly shortName: string }> = {
  9741: { key: 'design', name: 'Design', shortName: 'Des' },
  9744: { key: 'buy', name: 'Buying', shortName: 'Buy' },
  9742: { key: 'build', name: 'Construction', shortName: 'Bld' },
  9743: { key: 'open', name: 'Opening', shortName: 'Opn' },
};

function extractStageLine(obj: Record<string, unknown> | null | undefined): StageLineData | null {
  const raw = obj?.['stage_line'];
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (Array.isArray(rec['dots']) && rec['projectLine'] && rec['siteToRetail']) {
    return raw as StageLineData;
  }
  const serverDots = rec['stage_dots'];
  const projectLine = rec['project_line'];
  const siteToRetail = rec['site_to_retail_clock'];
  if (Array.isArray(serverDots) && projectLine && siteToRetail) {
    const dates = asRecord(obj?.['dates']) ?? obj ?? {};
    const m2Raw = asString(dates['m2_emitted_at_utc'] ?? dates['m2_emitted_at']);
    const startDate = m2Raw ? m2Raw.slice(0, 10) : '';
    const designReady = asString(dates['design_ready_date'] ?? dates['design_accepted_date']);
    const constructionStart = asString(dates['construction_start_date']);
    const constructionEnd = asString(dates['construction_end_date']);
    const goLive = asString(dates['go_live_date']);
    const dateByCode: Record<number, string> = {
      9741: designReady || startDate,
      9744: constructionStart || designReady,
      9742: constructionEnd || constructionStart,
      9743: goLive || constructionEnd,
    };
    const normalizedDots = serverDots.map((item, idx) => {
      const itemRec = asRecord(item) ?? {};
      if (itemRec['dot'] && typeof itemRec['key'] === 'string') {
        return item as unknown as StageLineData['dots'][number];
      }
      const code = asNumber(itemRec['stageCode'] ?? itemRec['stage_code'], 0);
      const meta = STAGE_META_BY_CODE[code] ?? {
        key: `stage-${idx + 1}`,
        name: `Stage ${idx + 1}`,
        shortName: `S${idx + 1}`,
      };
      return {
        key: meta.key,
        name: meta.name,
        shortName: meta.shortName,
        dateLabel: dateByCode[code] || '—',
        dot: item as unknown as StageLineData['dots'][number]['dot'],
      };
    });
    return {
      dots: normalizedDots,
      projectLine: projectLine as StageLineData['projectLine'],
      siteToRetail: siteToRetail as StageLineData['siteToRetail'],
      rentFreeBand: (rec['rent_free_band'] as StageLineData['rentFreeBand']) ?? null,
      startDateLabel: startDate || undefined,
      endDateLabel: goLive || undefined,
    };
  }
  return null;
}

const CARD_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

const INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '0 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};

const PRIMARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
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

const SECONDARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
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

// ---------------------------------------------------------------------------
// 1. SignInRoute (`/login`, `s_login`) — no PhoneHeader, PhoneNav, or Ask Tvastar (DM-W138)
// ---------------------------------------------------------------------------

export function SignInRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();

  const [helpContact, setHelpContact] = React.useState<ToolAdminContact | null>(null);
  const [email, setEmail] = React.useState('');
  const [otpCode, setOtpCode] = React.useState('');
  const [otpSent, setOtpSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchHelpContact(controller.signal)
      .then(setHelpContact)
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const handleRequestOtp = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await requestOutsideOtp(email.trim(), 9494);
      setOtpSent(true);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not send one-time code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const signedIn = await verifyOutsideOtp(email.trim(), otpCode.trim(), 9494);
      void navigate(signedIn.landing_route || '/tasks', { replace: true });
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Sign-in failed. Check your code.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, false);

  return (
    <CompiledBoardShell
      screenId="s_login"
      online={online}
      offlineContext="Sign-in"
      showRulesDrawer={false}
      board={
        isDesktop ? (
          <SignInDesk {...SignInDeskFixtureProps} state={boardState} />
        ) : (
          <SignIn {...SignInFixtureProps} state={boardState} />
        )
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--sp-4)' }}>
        <section style={CARD_STYLE} aria-label="Company staff Google sign-in">
          <strong style={{ color: 'var(--text-heading)' }}>Company staff</strong>
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Internal staff and Tool admin sign in with company Google (PKCE).
          </p>
          <a
            href={online ? buildGoogleSignInUrl('/tasks') : undefined}
            aria-disabled={!online}
            data-testid="signin-google-link"
            style={{
              ...PRIMARY_BTN_STYLE(!online),
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              pointerEvents: online ? 'auto' : 'none',
            }}
          >
            Sign in with company Google
          </a>
        </section>

        <section style={CARD_STYLE} aria-label="Outside party one-time code sign-in">
          <strong style={{ color: 'var(--text-heading)' }}>Outside parties (Agency / Vendor / Site)</strong>
          <form onSubmit={otpSent ? handleVerifyOtp : handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            <input
              type="email"
              required
              placeholder="name@partner-company.example"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={INPUT_STYLE}
            />
            {otpSent ? (
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                placeholder="6-digit emailed code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                style={INPUT_STYLE}
              />
            ) : null}
            <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              <button type="submit" disabled={!online || busy} style={PRIMARY_BTN_STYLE(!online || busy)}>
                {otpSent ? 'Verify & sign in' : 'Send me a code'}
              </button>
              {otpSent ? (
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                  }}
                  style={SECONDARY_BTN_STYLE(!online || busy)}
                >
                  Change email
                </button>
              ) : null}
            </div>
          </form>
        </section>
      </div>

      {errorMsg ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {errorMsg}
          {helpContact
            ? ` Contact ${helpContact.display_name} (${helpContact.company_contact}).`
            : ''}
        </div>
      ) : null}

      {helpContact ? (
        <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Need account help? Contact {helpContact.display_name} ({helpContact.company_contact}).
        </p>
      ) : null}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 2. MainTasksRoute (`/tasks`, `s_tasks`)
// ---------------------------------------------------------------------------

export function MainTasksRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [view, setView] = React.useState<'pending' | 'completed'>('pending');
  const [tasks, setTasks] = React.useState<readonly Record<string, unknown>[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void listTasksApi({ view, limit: 50 }, controller.signal)
      .then((res) => {
        setTasks(res.data);
        setSummary(res.summary ?? null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [view, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), { tables: ['task', 'store'] });
  }, [reload]);

  const pmNotice = asRecord(summary?.['pm_measures_notice']);
  const canHandoverRespond = hasAllowedAction(me, 'tasks.handover.respond');
  const canHandoverOffer = hasAllowedAction(me, 'tasks.handover.offer');
  const canCompleteOpenItem = hasAllowedAction(me, 'tasks.open_item.complete');

  const handleAckPmNotice = async (masterVersionId: BigIntId): Promise<void> => {
    if (!online) return;
    try {
      await ackPmMeasuresNoticeApi(masterVersionId);
      setActionMsg('PM measures notice acknowledged.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleHandoverDecide = async (
    taskId: BigIntId,
    version: number,
    toCode: 8202 | 8203,
  ): Promise<void> => {
    if (!online) return;
    try {
      await decideTaskHandoverApi(taskId, {
        to_code: toCode,
        expected_version: version,
        reason: toCode === 8203 ? 'Returned to original owner' : undefined,
      });
      setActionMsg(toCode === 8202 ? 'Handover accepted.' : 'Handover declined.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleCompleteHandedOver = async (taskId: BigIntId, version: number): Promise<void> => {
    if (!online) return;
    try {
      await transitionTaskApi(taskId, {
        to_code: 8330,
        expected_version: version,
        payload: { note: 'Completed from My Tasks' },
      });
      setActionMsg('Open item marked completed.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const boardState = deriveBoardState(online, error, tasks.length === 0);

  return (
    <CompiledBoardShell
      screenId="s_tasks"
      online={online}
      live={buildMainLive(tasks)}
      offlineContext="Task decisions and handovers"
      board={
        isDesktop ? (
          <MainDesk {...MainDeskFixtureProps} state={boardState} />
        ) : (
          <Main {...MainFixtureProps} state={boardState} />
        )
      }
    >
      {pmNotice && asString(pmNotice['master_version_id']) ? (
        <div
          data-testid="pm-measures-notice"
          style={{
            ...CARD_STYLE,
            borderColor: 'var(--border-accent)',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>PM measures updated (DM-W415). Reference remains on Profile.</span>
          <button
            type="button"
            disabled={!online}
            onClick={() => void handleAckPmNotice(asString(pmNotice['master_version_id']))}
            style={SECONDARY_BTN_STYLE(!online)}
          >
            Acknowledge
          </button>
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => setView('pending')}
          style={view === 'pending' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          Pending ({view === 'pending' ? tasks.length : '…'})
        </button>
        <button
          type="button"
          onClick={() => setView('completed')}
          style={view === 'completed' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          Completed
        </button>
        <button type="button" onClick={reload} style={SECONDARY_BTN_STYLE(false)}>
          Refresh
        </button>
        {actionMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{actionMsg}</span> : null}
      </div>

      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load tasks.'}
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
        {tasks.map((task) => {
          const id = asString(task['id']);
          const storeId = asString(task['store_id']);
          const title = asString(task['title_summary'], asString(task['step_key'], `Task #${id}`));
          const storeName = asString(task['store_name']);
          const statusAlias = asString(task['status_alias']);
          const version = asNumber(task['version'], 1);
          const hoStatus = asNumber(task['handover_status_code'], 0);
          const stageLine = extractStageLine(task);

          return (
            <article key={id} style={CARD_STYLE}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
                <strong style={{ color: 'var(--text-heading)' }}>{title}</strong>
                {storeId ? (
                  <Link to={`/stores/${storeId}`} style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
                    {storeName || `Store #${storeId}`}
                  </Link>
                ) : null}
                <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {statusAlias}
                </span>
              </div>

              {stageLine ? <StageLine data={stageLine} size="row" /> : null}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                {hoStatus === 8201 && canHandoverRespond ? (
                  <>
                    <button
                      type="button"
                      disabled={!online}
                      onClick={() => void handleHandoverDecide(id, version, 8202)}
                      style={PRIMARY_BTN_STYLE(!online)}
                    >
                      Accept handover
                    </button>
                    <button
                      type="button"
                      disabled={!online}
                      onClick={() => void handleHandoverDecide(id, version, 8203)}
                      style={SECONDARY_BTN_STYLE(!online)}
                    >
                      Decline handover
                    </button>
                  </>
                ) : null}
                {hoStatus === 8202 && canCompleteOpenItem ? (
                  <button
                    type="button"
                    disabled={!online}
                    onClick={() => void handleCompleteHandedOver(id, version)}
                    style={PRIMARY_BTN_STYLE(!online)}
                  >
                    Mark open item done
                  </button>
                ) : null}
                {hoStatus === 0 && canHandoverOffer && storeId ? (
                  <button
                    type="button"
                    disabled={!online}
                    onClick={() => {
                      const targetUser = window.prompt('Enter recipient user ID for store handover:');
                      if (targetUser && /^[1-9]\d*$/.test(targetUser.trim())) {
                        void offerTaskHandoverApi(id, {
                          to_user_id: targetUser.trim(),
                          expected_version: version,
                        })
                          .then(() => {
                            setActionMsg('Handover offered.');
                            reload();
                          })
                          .catch((err) => setError(err));
                      }
                    }}
                    style={SECONDARY_BTN_STYLE(!online)}
                  >
                    Offer handover
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </CompiledBoardShell>
  );
}

export const TasksRoute = MainTasksRoute;

// ---------------------------------------------------------------------------
// 3. BoardRoute (`/board`, `s_board`)
// ---------------------------------------------------------------------------

export function BoardRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [healthFilter, setHealthFilter] = React.useState<'' | '8003' | '8002' | '8001'>('');
  const [zoneId, setZoneId] = React.useState('');
  const [cityId, setCityId] = React.useState('');
  const [clusterId, setClusterId] = React.useState('');
  const [stores, setStores] = React.useState<readonly Record<string, unknown>[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void listBoardStoresApi(
      {
        health_code: healthFilter ? Number(healthFilter) : undefined,
        zone_id: zoneId || undefined,
        city_id: cityId || undefined,
        cluster_id: clusterId || undefined,
        limit: 50,
      },
      controller.signal,
    )
      .then((res) => {
        setStores(res.data);
        setSummary(res.summary ?? null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [healthFilter, zoneId, cityId, clusterId, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), { tables: ['store', 'task', 'cluster', 'city', 'zone'] });
  }, [reload]);

  const counts = asRecord(summary?.['counts']);
  const canExportCsv = me ? !me.user.is_outside : false;
  const boardState = deriveBoardState(online, error, stores.length === 0);

  return (
    <CompiledBoardShell
      screenId="s_board"
      online={online}
      live={buildBoardLive(stores, counts)}
      offlineContext="Board export"
      board={
        isDesktop ? (
          <BoardDesk {...BoardDeskFixtureProps} state={boardState} />
        ) : (
          <Board {...BoardFixtureProps} state={boardState} />
        )
      }
    >
      {/* Health counts only — zero rolled-up colour (DM-W302) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => setHealthFilter('')}
          style={healthFilter === '' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          All stores ({stores.length})
        </button>
        <button
          type="button"
          onClick={() => setHealthFilter('8003')}
          style={healthFilter === '8003' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          Flagged (Red): {asNumber(counts?.['red_count'], 0)}
        </button>
        <button
          type="button"
          onClick={() => setHealthFilter('8002')}
          style={healthFilter === '8002' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          Behind (Amber): {asNumber(counts?.['amber_count'], 0)}
        </button>
        <button
          type="button"
          onClick={() => setHealthFilter('8001')}
          style={healthFilter === '8001' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
        >
          On track (Green): {asNumber(counts?.['green_count'], 0)}
        </button>

        <input
          type="text"
          aria-label="Filter by Zone ID"
          placeholder="Zone ID"
          value={zoneId}
          onChange={(e) => setZoneId(e.target.value)}
          style={{ ...INPUT_STYLE, width: '100px' }}
        />
        <input
          type="text"
          aria-label="Filter by City ID"
          placeholder="City ID"
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          style={{ ...INPUT_STYLE, width: '100px' }}
        />
        <input
          type="text"
          aria-label="Filter by Cluster ID"
          placeholder="Cluster ID"
          value={clusterId}
          onChange={(e) => setClusterId(e.target.value)}
          style={{ ...INPUT_STYLE, width: '110px' }}
        />

        {canExportCsv ? (
          <a
            href={
              online
                ? getBoardExportCsvUrl({
                    health_code: healthFilter ? Number(healthFilter) : undefined,
                    zone_id: zoneId || undefined,
                    city_id: cityId || undefined,
                    cluster_id: clusterId || undefined,
                  })
                : undefined
            }
            aria-disabled={!online}
            style={{
              ...SECONDARY_BTN_STYLE(!online),
              marginLeft: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
              pointerEvents: online ? 'auto' : 'none',
            }}
          >
            Export CSV
          </a>
        ) : null}
      </div>

      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not refresh board.'}
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
        {stores.map((store) => {
          const id = asString(store['id']);
          const name = asString(store['name'], `Store #${id}`);
          const cityName = asString(store['city_name']);
          const clusterName = asString(store['cluster_name']);
          const statusAlias = asString(store['status_alias']);
          const stageLine = extractStageLine(store);
          return (
            <article key={id} style={CARD_STYLE}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
                <Link
                  to={`/stores/${id}`}
                  style={{ color: 'var(--text-heading)', fontWeight: 700, textDecoration: 'none' }}
                >
                  {name}
                </Link>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {cityName}
                  {clusterName ? ` · Cluster: ${clusterName}` : ''}
                </span>
                <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {statusAlias}
                </span>
              </div>
              {stageLine ? <StageLine data={stageLine} size="row" /> : null}
            </article>
          );
        })}
      </div>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 4. StoreRoute (`/stores/:storeId`, `s_store`) — incl. 1-day Undo banner (DM-W438)
// ---------------------------------------------------------------------------

export function StoreRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [store, setStore] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [lifecycleReason, setLifecycleReason] = React.useState('');
  const [mapsInput, setMapsInput] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void getStoreDetailApi(storeId, controller.signal)
      .then((data) => {
        setStore(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, tick]);

  React.useEffect(() => {
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), { storeId });
  }, [storeId, reload]);

  const statusCode = asNumber(store?.['status_code'], 0);
  const priorStatusCode = asNumber(store?.['prior_status_code'], 0);
  const version = asNumber(store?.['version'], 1);
  const datesRec = asRecord(store?.['dates']);
  const goLiveDate = asString(datesRec?.['go_live_date'] ?? store?.['go_live_date']);
  const undoInfo = asRecord(store?.['undo_window'] ?? store?.['undo'] ?? store?.['undo_eligibility']);
  const isMarkedCancelOrClose =
    statusCode === STORE_STATUS.CANCELLED || statusCode === STORE_STATUS.CLOSED;
  const canUndoWindow =
    isMarkedCancelOrClose &&
    (undoInfo?.['can_undo'] === true || undoInfo?.['within_window'] === true);
  const unreversed = asRecord(store?.['unreversed_records'] ?? undoInfo?.['unreversed_records']);
  const unreversedPos = asArray(unreversed?.['cancelled_pos']);
  const unreversedAssets = asArray(unreversed?.['moved_or_disposed_assets']);

  const canUndoAction = hasAllowedAction(me, 'store.lifecycle.undo');
  const canCancelAction = hasAllowedAction(me, 'store.lifecycle.cancel');
  const canCloseAction = hasAllowedAction(me, 'store.lifecycle.close');
  const stageLine = extractStageLine(store);
  const commercial = asRecord(store?.['commercial_summary']);

  const runStoreTransition = async (toCode: CodeInt, defaultReason: string): Promise<void> => {
    if (!online || !storeId || busy) return;
    const reason = lifecycleReason.trim() || defaultReason;
    setBusy(true);
    setError(null);
    try {
      await transitionStoreLifecycleApi(storeId, {
        to_code: toCode,
        expected_version: version,
        reason,
      });
      setLifecycleReason('');
      setActionMsg(`Store status moved to ${toCode}.`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, error, store === null && !error);

  return (
    <CompiledBoardShell
      screenId="s_store"
      storeId={storeId || null}
      online={online}
      live={buildStoreLive(store)}
      offlineContext="Store lifecycle, stage plan, and date changes"
      board={
        isDesktop ? (
          <StoreDesk {...StoreDeskFixtureProps} state={boardState} />
        ) : (
          <Store {...StoreFixtureProps} state={boardState} />
        )
      }
    >
      {/* DM-W438: 1-day Cancel/Close Undo banner with unreversed PO/asset disclosure */}
      {isMarkedCancelOrClose ? (
        <section
          role="alert"
          data-testid="store-undo-banner"
          style={{
            ...CARD_STYLE,
            borderColor: 'var(--border-accent)',
            background: 'var(--surface-accent-soft)',
          }}
        >
          <strong style={{ color: 'var(--text-heading)' }}>
            {statusCode === STORE_STATUS.CANCELLED ? 'Store cancelled (1008).' : 'Store closed (1009).'}{' '}
            {canUndoWindow
              ? '1-calendar-day undo window is open (DM-W438).'
              : 'The 1-calendar-day undo window has closed.'}
          </strong>
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-body)' }}>
            Undoing restores the store status and reopens tasks cancelled by this mark, and reverses
            nothing already recorded (cancelled POs and moved/disposed assets stay untouched).
            {unreversedPos.length > 0 || unreversedAssets.length > 0
              ? ` Unreversed records: ${unreversedPos.length} cancelled PO(s), ${unreversedAssets.length} moved/disposed asset(s).`
              : ''}
          </p>
          {canUndoWindow && canUndoAction && priorStatusCode > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Reason to undo cancel or close (5+ chars)"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="button"
                data-testid="store-undo-btn"
                disabled={!online || busy}
                onClick={() => void runStoreTransition(priorStatusCode, 'Undo store cancel/close within 1 day')}
                style={PRIMARY_BTN_STYLE(!online || busy)}
              >
                Undo {statusCode === STORE_STATUS.CANCELLED ? 'cancel' : 'close'}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {stageLine ? <StageLine data={stageLine} size={isDesktop ? 'desk' : 'phone'} /> : null}

      {store ? (
        <section style={CARD_STYLE} aria-label="Live store record">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
            <strong style={{ fontSize: 'var(--ft-5)', color: 'var(--text-heading)' }}>
              {asString(store['name'], `Store #${storeId}`)}
            </strong>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              {asString(store['store_code']) || asString(store['property_ref'])} · Status{' '}
              {asString(store['status_alias'])} ({statusCode}) · v{version}
            </span>
          </div>

          <div
            data-testid="store-actions-bar"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
          >
            <Link
              to={'/issues/new?storeId=' + storeId}
              data-testid="store-report-issue"
              style={{ ...PRIMARY_BTN_STYLE(false), textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              + Report issue
            </Link>
          </div>

          <div
            data-testid="store-master-gps-bar"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center', fontSize: 'var(--ft-2)' }}
          >
            <span style={{ color: 'var(--text-body)' }}>
              Master GPS pin:{' '}
              {typeof store['gps_lat_e6'] === 'number' && typeof store['gps_lng_e6'] === 'number'
                ? `${(store['gps_lat_e6'] / 1_000_000).toFixed(6)}, ${(store['gps_lng_e6'] / 1_000_000).toFixed(6)} (200m camera geofence active)`
                : 'Not tagged yet'}
            </span>
            <button
              type="button"
              disabled={!online || busy}
              onClick={() => {
                if (!storeId) return;
                setBusy(true);
                setError(null);
                void acquireFreshGeoFix()
                  .then((geo) =>
                    tagStoreMasterLocationApi(storeId, {
                      gps_lat_e6: geo.gpsLatE6,
                      gps_lng_e6: geo.gpsLngE6,
                      gps_accuracy_m: geo.gpsAccuracyM,
                      expected_version: version,
                    }),
                  )
                  .then(() => {
                    setActionMsg('Store master GPS tagged from live location.');
                    reload();
                  })
                  .catch((err: unknown) => setError(err))
                  .finally(() => setBusy(false));
              }}
              style={SECONDARY_BTN_STYLE(!online || busy)}
            >
              Tag current GPS here
            </button>
            <input
              type="text"
              aria-label="Google Maps pin link or lat, lng"
              placeholder="Paste Maps pin URL or 12.9784, 77.6408"
              value={mapsInput}
              onChange={(e) => setMapsInput(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
            />
            <button
              type="button"
              disabled={!online || busy || mapsInput.trim().length === 0}
              onClick={() => {
                if (!storeId || !mapsInput.trim()) return;
                setBusy(true);
                setError(null);
                void tagStoreMasterLocationApi(storeId, {
                  maps_url: mapsInput.trim(),
                  expected_version: version,
                })
                  .then(() => {
                    setMapsInput('');
                    setActionMsg('Store master GPS updated from Maps pin.');
                    reload();
                  })
                  .catch((err: unknown) => setError(err))
                  .finally(() => setBusy(false));
              }}
              style={SECONDARY_BTN_STYLE(!online || busy || mapsInput.trim().length === 0)}
            >
              Save pin
            </button>
          </div>

          {commercial &&
          typeof commercial['monthly_rent_paise'] === 'number' &&
          Number.isSafeInteger(commercial['monthly_rent_paise']) ? (
            <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              Monthly rent: {formatInrPaise(commercial['monthly_rent_paise'])}
            </div>
          ) : null}

          {!isMarkedCancelOrClose && (canCancelAction || canCloseAction) ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Reason for cancel or close (10+ chars)"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              {canCancelAction && !goLiveDate ? (
                <button
                  type="button"
                  disabled={!online || busy || lifecycleReason.trim().length < 10}
                  onClick={() => void runStoreTransition(STORE_STATUS.CANCELLED, lifecycleReason)}
                  style={SECONDARY_BTN_STYLE(!online || busy || lifecycleReason.trim().length < 10)}
                >
                  Cancel store (1008)
                </button>
              ) : null}
              {canCloseAction && Boolean(goLiveDate) ? (
                <button
                  type="button"
                  disabled={!online || busy || lifecycleReason.trim().length < 10}
                  onClick={() => void runStoreTransition(STORE_STATUS.CLOSED, lifecycleReason)}
                  style={SECONDARY_BTN_STYLE(!online || busy || lifecycleReason.trim().length < 10)}
                >
                  Close live store (1009)
                </button>
              ) : null}
            </div>
          ) : null}

          {actionMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{actionMsg}</span> : null}
          {error ? (
            <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
              {isApiClientError(error) ? error.message : 'Store action failed.'}
            </span>
          ) : null}
        </section>
      ) : null}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 5. UsersRoute (`/admin/users`, `s_users` / `s_settings_people`)
//    Incl. bulk Excel roster upload (`9378`) + DB-driven `role_policy` editor (`DM-W459`)
// ---------------------------------------------------------------------------

export function UsersRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();

  const [users, setUsers] = React.useState<readonly Record<string, unknown>[]>([]);
  const [rolePolicies, setRolePolicies] = React.useState<readonly RolePolicyRow[]>([]);
  const [selectedRoleCode, setSelectedRoleCode] = React.useState<CodeInt | null>(null);
  const [policyDraft, setPolicyDraft] = React.useState<{
    alias: string;
    meaning: string;
    scope_kind_code: CodeInt;
    commercial_allowed: boolean;
    settings_keeper: boolean;
    allowed_screens: string;
    allowed_actions: string;
  } | null>(null);

  const [rosterPreview, setRosterPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [rosterFilename, setRosterFilename] = React.useState<string>('');
  const [rosterParseError, setRosterParseError] = React.useState<unknown>(null);
  const [rosterConfirmError, setRosterConfirmError] = React.useState<unknown>(null);
  const [uploadingRoster, setUploadingRoster] = React.useState(false);
  const [confirmingRoster, setConfirmingRoster] = React.useState(false);

  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      listAdminUsersApi({ limit: 50 }, controller.signal),
      listRolePoliciesApi(controller.signal).catch(() => [] as readonly RolePolicyRow[]),
    ])
      .then(([userRes, policies]) => {
        setUsers(userRes.data);
        setRolePolicies(policies);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      tables: ['app_user', 'user_role_grant', 'role_policy'],
    });
  }, [reload]);

  const canUploadRoster = hasAllowedAction(me, 'admin.roster.upload');
  const canEditRolePolicy = hasAllowedAction(me, 'admin.role_policy.save');
  const canDisableUser = hasAllowedAction(me, 'admin.user.disable');

  const userExtraCols = React.useMemo(
    () =>
      collectDynamicExtraColumns(
        undefined,
        users as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
      ),
    [users],
  );

  const handleRosterFileSelect = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online) return;
    setUploadingRoster(true);
    setRosterParseError(null);
    setRosterConfirmError(null);
    setRosterFilename(file.name);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: 9378,
        capture_source_code: 9302,
      });
      const parsed = await parsePeopleRosterApi(uploaded.file_id);
      setRosterPreview(parsed.data);
    } catch (err) {
      setRosterParseError(err);
    } finally {
      setUploadingRoster(false);
    }
  };

  const handleConfirmRoster = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online) return;
    setConfirmingRoster(true);
    setRosterConfirmError(null);
    try {
      await confirmPeopleRosterApi({
        parsed_document_id: payload.parsed_document_id,
        expected_version: payload.expected_version,
        change_reason: payload.change_reason,
        manual_rows: payload.manual_rows,
      });
      setStatusMsg('People roster confirmed and synced.');
      setRosterPreview(null);
      reload();
    } catch (err) {
      setRosterConfirmError(err);
    } finally {
      setConfirmingRoster(false);
    }
  };

  const selectPolicyForEdit = (policy: RolePolicyRow): void => {
    setSelectedRoleCode(policy.role_code);
    setPolicyDraft({
      alias: policy.alias,
      meaning: policy.meaning,
      scope_kind_code: policy.scope_kind_code,
      commercial_allowed: policy.commercial_allowed,
      settings_keeper: policy.settings_keeper,
      allowed_screens: policy.allowed_screens.join(', '),
      allowed_actions: policy.allowed_actions.join(', '),
    });
  };

  const handleSaveRolePolicy = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !policyDraft) return;
    const splitCsv = (raw: string): string[] =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    setError(null);
    try {
      if (selectedRoleCode === null) {
        await createRolePolicyApi({
          alias: policyDraft.alias.trim(),
          meaning: policyDraft.meaning.trim(),
          scope_kind_code: policyDraft.scope_kind_code,
          commercial_allowed: policyDraft.commercial_allowed,
          settings_keeper: policyDraft.settings_keeper,
          allowed_screens: splitCsv(policyDraft.allowed_screens),
          allowed_actions: splitCsv(policyDraft.allowed_actions),
        });
        setStatusMsg('New DB role policy created.');
      } else {
        const current = rolePolicies.find((r) => r.role_code === selectedRoleCode);
        await saveRolePolicyApi(selectedRoleCode, {
          role_code: selectedRoleCode,
          alias: policyDraft.alias.trim(),
          meaning: policyDraft.meaning.trim(),
          scope_kind_code: policyDraft.scope_kind_code,
          commercial_allowed: policyDraft.commercial_allowed,
          settings_keeper: policyDraft.settings_keeper,
          allowed_screens: splitCsv(policyDraft.allowed_screens),
          allowed_actions: splitCsv(policyDraft.allowed_actions),
          expected_version: current?.version ?? 1,
        });
        setStatusMsg(`Role policy ${selectedRoleCode} saved.`);
      }
      setPolicyDraft(null);
      setSelectedRoleCode(null);
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const boardState = deriveBoardState(online, error, users.length === 0);

  return (
    <CompiledBoardShell
      screenId="s_users"
      online={online}
      offlineContext="People, roster uploads, and role policies"
      board={<Users {...UsersFixtureProps} state={boardState} />}
    >
      {statusMsg ? <div style={{ color: 'var(--text-success)', fontSize: 'var(--ft-3)' }}>{statusMsg}</div> : null}
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Admin action failed.'}
        </div>
      ) : null}

      {/* Bulk Excel Roster Upload (`s_settings_people`, `document_kind_code = 9378`, DM-W459) */}
      <section style={CARD_STYLE} data-testid="people-roster-upload" aria-label="Bulk Excel roster upload">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-3)' }}>
          <div>
            <strong style={{ color: 'var(--text-heading)' }}>People &amp; Access — Bulk Excel Roster Upload (9378)</strong>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              Deterministic header parsing first (9810), Haiku layout fallback (9820/9858), preserving extra columns into extra_fields_json.
            </p>
          </div>
          <label style={{ ...SECONDARY_BTN_STYLE(!online || !canUploadRoster || uploadingRoster), display: 'inline-flex', alignItems: 'center' }}>
            {uploadingRoster ? 'Parsing roster…' : 'Upload roster Excel (.xlsx / .csv)'}
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!online || !canUploadRoster || uploadingRoster}
              onChange={(e) => void handleRosterFileSelect(e)}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        <ParseReviewPane
          preview={rosterPreview}
          sourceFilename={rosterFilename}
          parseError={rosterParseError}
          confirmError={rosterConfirmError}
          isOffline={!online}
          isConfirming={confirmingRoster}
          onConfirm={handleConfirmRoster}
        />
      </section>

      {/* DB-driven role_policy editor (DM-W459 — zero hardcoded TS role maps) */}
      <section style={CARD_STYLE} data-testid="role-policy-editor" aria-label="DB-driven role policy editor">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-3)' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            DB Role Policies ({rolePolicies.length} loaded from tvastar.role_policy)
          </strong>
          {canEditRolePolicy ? (
            <button
              type="button"
              disabled={!online}
              onClick={() => {
                setSelectedRoleCode(null);
                setPolicyDraft({
                  alias: '',
                  meaning: '',
                  scope_kind_code: 9885,
                  commercial_allowed: false,
                  settings_keeper: false,
                  allowed_screens: 's_tasks, s_board, s_store, s_profile',
                  allowed_actions: 'profile.ooo.save, profile.session.signout',
                });
              }}
              style={SECONDARY_BTN_STYLE(!online)}
            >
              + New role (9026..9099)
            </button>
          ) : null}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '6px' }}>Code</th>
                <th style={{ padding: '6px' }}>Role alias</th>
                <th style={{ padding: '6px' }}>Scope</th>
                <th style={{ padding: '6px' }}>Commercial</th>
                <th style={{ padding: '6px' }}>Keeper</th>
                <th style={{ padding: '6px' }}>Screens</th>
                <th style={{ padding: '6px' }}>Actions</th>
                <th style={{ padding: '6px' }} />
              </tr>
            </thead>
            <tbody>
              {rolePolicies.map((rp) => (
                <tr key={rp.role_code} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '6px', color: 'var(--text-heading)' }}>{rp.role_code}</td>
                  <td style={{ padding: '6px', fontWeight: 600, color: 'var(--text-heading)' }}>{rp.alias}</td>
                  <td style={{ padding: '6px' }}>{rp.scope_kind_alias} ({rp.scope_kind_code})</td>
                  <td style={{ padding: '6px' }}>{rp.commercial_allowed ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '6px' }}>{rp.settings_keeper ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '6px' }}>{rp.allowed_screens.length}</td>
                  <td style={{ padding: '6px' }}>{rp.allowed_actions.length}</td>
                  <td style={{ padding: '6px' }}>
                    {canEditRolePolicy ? (
                      <button
                        type="button"
                        disabled={!online}
                        onClick={() => selectPolicyForEdit(rp)}
                        style={SECONDARY_BTN_STYLE(!online)}
                      >
                        Edit
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {policyDraft ? (
          <form onSubmit={(e) => void handleSaveRolePolicy(e)} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
            <input
              type="text"
              required
              placeholder="Role alias"
              value={policyDraft.alias}
              onChange={(e) => setPolicyDraft({ ...policyDraft, alias: e.target.value })}
              style={INPUT_STYLE}
            />
            <input
              type="text"
              required
              placeholder="Meaning"
              value={policyDraft.meaning}
              onChange={(e) => setPolicyDraft({ ...policyDraft, meaning: e.target.value })}
              style={INPUT_STYLE}
            />
            <input
              type="number"
              min={9881}
              max={9888}
              value={policyDraft.scope_kind_code}
              onChange={(e) =>
                setPolicyDraft({ ...policyDraft, scope_kind_code: Number(e.target.value) })
              }
              style={INPUT_STYLE}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
              <input
                type="checkbox"
                checked={policyDraft.commercial_allowed}
                onChange={(e) =>
                  setPolicyDraft({ ...policyDraft, commercial_allowed: e.target.checked })
                }
              />
              Commercial allowed
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
              <input
                type="checkbox"
                checked={policyDraft.settings_keeper}
                onChange={(e) =>
                  setPolicyDraft({ ...policyDraft, settings_keeper: e.target.checked })
                }
              />
              Settings keeper
            </label>
            <input
              type="text"
              placeholder="allowed_screens (comma separated)"
              value={policyDraft.allowed_screens}
              onChange={(e) => setPolicyDraft({ ...policyDraft, allowed_screens: e.target.value })}
              style={{ ...INPUT_STYLE, gridColumn: '1 / -1' }}
            />
            <input
              type="text"
              placeholder="allowed_actions (comma separated)"
              value={policyDraft.allowed_actions}
              onChange={(e) => setPolicyDraft({ ...policyDraft, allowed_actions: e.target.value })}
              style={{ ...INPUT_STYLE, gridColumn: '1 / -1' }}
            />
            <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              <button type="submit" disabled={!online} style={PRIMARY_BTN_STYLE(!online)}>
                Save role policy
              </button>
              <button
                type="button"
                onClick={() => {
                  setPolicyDraft(null);
                  setSelectedRoleCode(null);
                }}
                style={SECONDARY_BTN_STYLE(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}
      </section>

      {/* Active Users Directory with automatic extra_fields_json columns (DM-W459) */}
      <section style={CARD_STYLE} aria-label="Users directory">
        <strong style={{ color: 'var(--text-heading)' }}>Directory ({users.length})</strong>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '6px' }}>Name</th>
                <th style={{ padding: '6px' }}>Email</th>
                <th style={{ padding: '6px' }}>Type</th>
                <th style={{ padding: '6px' }}>Status</th>
                {userExtraCols.map((col) => (
                  <th key={col} style={{ padding: '6px', color: 'var(--text-accent)' }}>
                    {col}
                  </th>
                ))}
                <th style={{ padding: '6px' }} />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const uid = asString(u['id']);
                const extras = asRecord(u['extra_fields_json']) ?? {};
                const version = asNumber(u['version'], 1);
                return (
                  <tr key={uid} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '6px', color: 'var(--text-heading)', fontWeight: 600 }}>
                      {asString(u['display_name'])}
                    </td>
                    <td style={{ padding: '6px' }}>{asString(u['email_ci'])}</td>
                    <td style={{ padding: '6px' }}>{u['is_outside'] === true ? 'Outside' : 'Staff'}</td>
                    <td style={{ padding: '6px' }}>{u['active'] === false ? 'Inactive' : 'Active'}</td>
                    {userExtraCols.map((col) => (
                      <td key={col} style={{ padding: '6px' }}>
                        {extras[col] === undefined || extras[col] === null ? '—' : String(extras[col])}
                      </td>
                    ))}
                    <td style={{ padding: '6px' }}>
                      {canDisableUser && u['active'] !== false ? (
                        <button
                          type="button"
                          disabled={!online}
                          onClick={() => {
                            void disableAdminUserApi(uid, {
                              expected_version: version,
                              reason: 'Switched off from Users and access',
                            })
                              .then(() => {
                                setStatusMsg('User switched off and sessions revoked.');
                                reload();
                              })
                              .catch((err) => setError(err));
                          }}
                          style={SECONDARY_BTN_STYLE(!online)}
                        >
                          Switch off
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 6. AssignmentsRoute (`/assignments`, `s_assignments`) — incl. Cluster Store Mgr (`DM-W460`)
// ---------------------------------------------------------------------------

export function AssignmentsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [clusters, setClusters] = React.useState<readonly ClusterRow[]>([]);
  const [clusterSmDrafts, setClusterSmDrafts] = React.useState<Record<string, string>>({});
  const [pmStoreId, setPmStoreId] = React.useState('');
  const [pmUserId, setPmUserId] = React.useState('');
  const [pmVersion, setPmVersion] = React.useState('1');
  const [transferFrom, setTransferFrom] = React.useState('');
  const [transferTo, setTransferTo] = React.useState('');
  const [transferRole, setTransferRole] = React.useState('9002');
  const [transferStores, setTransferStores] = React.useState('');
  const [transferReason, setTransferReason] = React.useState('');

  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      getAssignmentsApi(undefined, controller.signal).catch(() => null),
      listClustersApi(undefined, controller.signal).catch(() => [] as readonly ClusterRow[]),
    ])
      .then(([assignData, clusterRows]) => {
        setData(assignData);
        setClusters(clusterRows);
        const initDrafts: Record<string, string> = {};
        for (const cl of clusterRows) {
          initDrafts[cl.id] = cl.store_manager_user_id ?? '';
        }
        setClusterSmDrafts(initDrafts);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      tables: ['user_store_assignment', 'cluster', 'pending_assignment_transfer'],
    });
  }, [reload]);

  const canSavePm = hasAllowedAction(me, 'assign.pm.save');
  const canSaveRetailOps =
    hasAllowedAction(me, 'assign.retail_rep.save') ||
    hasAllowedAction(me, 'assign.opening_team.save');
  const canManageOutside = hasAllowedAction(me, 'assign.outside.manage');
  const canTransfer = hasAllowedAction(me, 'assign.departure.transfer');

  const [outStoreId, setOutStoreId] = React.useState('');
  const [outVendorId, setOutVendorId] = React.useState('');
  const [outName, setOutName] = React.useState('');
  const [outEmail, setOutEmail] = React.useState('');
  const [outRole, setOutRole] = React.useState<'9019' | '9021' | '9018' | '9022'>('9019');
  const [outPoType, setOutPoType] = React.useState('');

  const vendors = asArray<Record<string, unknown>>(data?.['vendors']);
  const outsideAssignments = asArray<Record<string, unknown>>(data?.['outside_assignments']);
  const storeOptions = asArray<Record<string, unknown>>(data?.['stores']);

  const handleAssignOutsidePerson = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online) return;
    setError(null);
    try {
      const poNum = outPoType.trim() ? Number(outPoType.trim()) : null;
      await assignOutsidePersonToStoreApi(outStoreId.trim() as BigIntId, {
        vendor_company_id: outVendorId.trim() as BigIntId,
        display_name: outName.trim(),
        email: outEmail.trim(),
        role_code: Number(outRole) as 9018 | 9019 | 9021 | 9022,
        po_type_code: poNum,
      });
      setStatusMsg(`Assigned ${outEmail.trim()} to store ${outStoreId.trim()} (OTP login active).`);
      setOutName('');
      setOutEmail('');
      setOutPoType('');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleSaveClusterStoreManager = async (cluster: ClusterRow): Promise<void> => {
    if (!online) return;
    const rawUserId = (clusterSmDrafts[cluster.id] ?? '').trim();
    setError(null);
    try {
      await saveRetailOpsAssignmentsApi({
        clusters: [
          {
            cluster_id: cluster.id,
            store_manager_user_id: rawUserId.length > 0 ? rawUserId : null,
            expected_cluster_version: cluster.version,
          },
        ],
      });
      setStatusMsg(`Cluster ${cluster.cluster_code} Store Manager updated.`);
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleSavePm = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online) return;
    setError(null);
    try {
      await savePmAssignmentsApi({
        assignments: [
          {
            store_id: pmStoreId.trim(),
            pm_user_id: pmUserId.trim(),
            expected_store_version: Number(pmVersion) || 1,
          },
        ],
      });
      setStatusMsg('PM assignment saved.');
      setPmStoreId('');
      setPmUserId('');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleTransferWork = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online) return;
    setError(null);
    const storeIds = transferStores
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    try {
      await transferAssignmentWorkApi({
        from_user_id: transferFrom.trim(),
        to_user_id: transferTo.trim(),
        role_code: Number(transferRole),
        store_ids: storeIds,
        reason: transferReason.trim(),
      });
      setStatusMsg('Work transfer submitted.');
      setTransferReason('');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const boardState = deriveBoardState(online, error, data === null && clusters.length === 0);

  return (
    <CompiledBoardShell
      screenId="s_assignments"
      online={online}
      offlineContext="Store and Cluster assignments"
      board={<Assignments {...AssignmentsFixtureProps} state={boardState} />}
    >
      {statusMsg ? <div style={{ color: 'var(--text-success)', fontSize: 'var(--ft-3)' }}>{statusMsg}</div> : null}
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Assignment save failed.'}
        </div>
      ) : null}

      {/* Cluster Store Manager (9014) assignment (DM-W460) */}
      <section style={CARD_STYLE} data-testid="cluster-store-manager-assignments" aria-label="Cluster Store Manager assignments">
        <strong style={{ color: 'var(--text-heading)' }}>
          Cluster Store Manager (9014) Coverage (DM-W460)
        </strong>
        <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Assigning 1 Store Manager (9014) to a Cluster covers every store in that Cluster automatically; per-store overrides remain open.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '6px' }}>Cluster</th>
                <th style={{ padding: '6px' }}>City</th>
                <th style={{ padding: '6px' }}>Current Store Mgr</th>
                <th style={{ padding: '6px' }}>Store Mgr User ID (9014)</th>
                <th style={{ padding: '6px' }} />
              </tr>
            </thead>
            <tbody>
              {clusters.map((cl) => (
                <tr key={cl.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '6px', color: 'var(--text-heading)', fontWeight: 600 }}>
                    {cl.name} ({cl.cluster_code})
                  </td>
                  <td style={{ padding: '6px' }}>{cl.city_name ?? cl.city_code ?? cl.city_id}</td>
                  <td style={{ padding: '6px' }}>{cl.store_manager_name ?? cl.store_manager_user_id ?? 'Unassigned'}</td>
                  <td style={{ padding: '6px' }}>
                    <input
                      type="text"
                      aria-label={`Store Manager user ID for ${cl.cluster_code}`}
                      value={clusterSmDrafts[cl.id] ?? ''}
                      disabled={!online || !canSaveRetailOps}
                      onChange={(e) =>
                        setClusterSmDrafts((prev) => ({ ...prev, [cl.id]: e.target.value }))
                      }
                      placeholder="User ID (blank clears)"
                      style={{ ...INPUT_STYLE, width: '160px' }}
                    />
                  </td>
                  <td style={{ padding: '6px' }}>
                    {canSaveRetailOps ? (
                      <button
                        type="button"
                        disabled={!online}
                        onClick={() => void handleSaveClusterStoreManager(cl)}
                        style={PRIMARY_BTN_STYLE(!online)}
                      >
                        Save
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canSavePm ? (
        <form onSubmit={(e) => void handleSavePm(e)} style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Assign Project Manager to Store</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <input required placeholder="Store ID" value={pmStoreId} onChange={(e) => setPmStoreId(e.target.value)} style={INPUT_STYLE} />
            <input required placeholder="PM User ID" value={pmUserId} onChange={(e) => setPmUserId(e.target.value)} style={INPUT_STYLE} />
            <input required type="number" min={1} placeholder="Store version" value={pmVersion} onChange={(e) => setPmVersion(e.target.value)} style={{ ...INPUT_STYLE, width: '120px' }} />
            <button type="submit" disabled={!online} style={PRIMARY_BTN_STYLE(!online)}>
              Save PM assignment
            </button>
          </div>
        </form>
      ) : null}

      {canTransfer ? (
        <form onSubmit={(e) => void handleTransferWork(e)} style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Departure / Role-change Transfer</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <input required placeholder="From User ID" value={transferFrom} onChange={(e) => setTransferFrom(e.target.value)} style={INPUT_STYLE} />
            <input required placeholder="To User ID" value={transferTo} onChange={(e) => setTransferTo(e.target.value)} style={INPUT_STYLE} />
            <input required type="number" placeholder="Role code" value={transferRole} onChange={(e) => setTransferRole(e.target.value)} style={{ ...INPUT_STYLE, width: '110px' }} />
            <input required placeholder="Store IDs (comma separated)" value={transferStores} onChange={(e) => setTransferStores(e.target.value)} style={INPUT_STYLE} />
            <input required minLength={5} placeholder="Reason" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} style={{ ...INPUT_STYLE, flex: '1 1 200px' }} />
            <button type="submit" disabled={!online} style={PRIMARY_BTN_STYLE(!online)}>
              Transfer work
            </button>
          </div>
        </form>
      ) : null}

      <section style={CARD_STYLE} aria-label="Vendor and agency employee store access">
        <strong style={{ color: 'var(--text-heading)' }}>
          Outside Vendor &amp; Agency Store Logins ({outsideAssignments.length})
        </strong>
        {canManageOutside ? (
          <form onSubmit={(e) => void handleAssignOutsidePerson(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <select required aria-label="Store" value={outStoreId} onChange={(e) => setOutStoreId(e.target.value)} style={INPUT_STYLE}>
              <option value="">Select store…</option>
              {storeOptions.map((s) => (
                <option key={asString(s['id'])} value={asString(s['id'])}>
                  {asString(s['store_code']) || asString(s['property_ref']) || `#${asString(s['id'])}`} — {asString(s['name'])}
                </option>
              ))}
            </select>
            <select required aria-label="Vendor company" value={outVendorId} onChange={(e) => setOutVendorId(e.target.value)} style={INPUT_STYLE}>
              <option value="">Select vendor / agency…</option>
              {vendors.map((v) => (
                <option key={asString(v['id'])} value={asString(v['id'])}>
                  {asString(v['legal_name'])} ({Number(v['kind_code']) === 9732 ? 'Agency' : 'Vendor'})
                </option>
              ))}
            </select>
            <input required placeholder="Employee name" value={outName} onChange={(e) => setOutName(e.target.value)} style={INPUT_STYLE} />
            <input required type="email" placeholder="Employee email (OTP login)" value={outEmail} onChange={(e) => setOutEmail(e.target.value)} style={INPUT_STYLE} />
            <select aria-label="Outside role" value={outRole} onChange={(e) => setOutRole(e.target.value as '9019' | '9021' | '9018' | '9022')} style={INPUT_STYLE}>
              <option value="9019">Build Vendor (9019)</option>
              <option value="9021">Vendor Site Supervisor (9021)</option>
              <option value="9018">Design Agency (9018)</option>
              <option value="9022">External Party (9022)</option>
            </select>
            <input type="number" min={9101} max={9149} placeholder="PO trade (opt, e.g. 9101)" value={outPoType} onChange={(e) => setOutPoType(e.target.value)} style={{ ...INPUT_STYLE, width: '165px' }} />
            <button type="submit" disabled={!online} style={PRIMARY_BTN_STYLE(!online)}>
              Enable store OTP login
            </button>
          </form>
        ) : null}
        {outsideAssignments.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '6px' }}>Store</th>
                  <th style={{ padding: '6px' }}>Company</th>
                  <th style={{ padding: '6px' }}>Employee</th>
                  <th style={{ padding: '6px' }}>Email (OTP)</th>
                  <th style={{ padding: '6px' }}>Role</th>
                  <th style={{ padding: '6px' }} />
                </tr>
              </thead>
              <tbody>
                {outsideAssignments.map((oa) => {
                  const sid = asString(oa['store_id']);
                  const uid = asString(oa['user_id']);
                  const rc = asNumber(oa['role_code'], 9019);
                  const pt = oa['po_type_code'];
                  return (
                    <tr key={`${sid}:${uid}:${rc}:${String(pt ?? '')}`} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '6px' }}>#{sid}</td>
                      <td style={{ padding: '6px', fontWeight: 600 }}>{asString(oa['vendor_name'], '—')}</td>
                      <td style={{ padding: '6px' }}>{asString(oa['display_name'])}</td>
                      <td style={{ padding: '6px' }}>{asString(oa['email_ci'])}</td>
                      <td style={{ padding: '6px' }}>{rc}{pt ? ` (${String(pt)})` : ''}</td>
                      <td style={{ padding: '6px' }}>
                        {canManageOutside ? (
                          <button
                            type="button"
                            disabled={!online}
                            onClick={() => {
                              void revokeOutsidePersonFromStoreApi(sid as BigIntId, uid as BigIntId)
                                .then(() => {
                                  setStatusMsg('Revoked store access and cleared active sessions if unallocated.');
                                  reload();
                                })
                                .catch((err) => setError(err));
                            }}
                            style={SECONDARY_BTN_STYLE(!online)}
                          >
                            Revoke
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 7. DeliveryHistoryRoute (`/notifications`, `s_notifications`)
// ---------------------------------------------------------------------------

export function DeliveryHistoryRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [group, setGroup] = React.useState<'all' | 'failed' | 'open' | 'readonly'>('all');
  const [rows, setRows] = React.useState<readonly Record<string, unknown>[]>([]);
  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void listNotificationsApi({ group, limit: 50 }, controller.signal)
      .then((res) => {
        setRows(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [group, tick]);

  const canRepair = hasAllowedAction(me, 'notifications.repair');
  const boardState = deriveBoardState(online, error, rows.length === 0);

  return (
    <CompiledBoardShell
      screenId="s_notifications"
      online={online}
      offlineContext="Notification replay"
      board={
        isDesktop ? (
          <DeliveryHistoryDesk {...DeliveryHistoryDeskFixtureProps} state={boardState} />
        ) : (
          <DeliveryHistory {...DeliveryHistoryFixtureProps} state={boardState} />
        )
      }
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
        {(['all', 'failed', 'open', 'readonly'] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            style={group === g ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)}
          >
            {g}
          </button>
        ))}
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
      </div>

      {rows.map((row) => {
        const id = asString(row['id']);
        const statusCode = asNumber(row['status_code'], 0);
        const version = asNumber(row['version'], 1);
        const storeId = asString(row['store_id']);
        const stageLine = extractStageLine(row);
        return (
          <article key={id} style={CARD_STYLE}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                {asString(row['notice_kind_alias'], 'Notification')} · {asString(row['channel_alias'])}
              </strong>
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {asString(row['status_alias'])} ({statusCode})
              </span>
              {storeId ? (
                <Link
                  to={`/stores/${storeId}`}
                  onClick={() => {
                    if (online) void markNotificationSeenApi(id).catch(() => undefined);
                  }}
                  style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}
                >
                  Open {asString(row['store_name'], `Store #${storeId}`)}
                </Link>
              ) : null}
              {statusCode === 8440 && canRepair ? (
                <button
                  type="button"
                  disabled={!online}
                  onClick={() => {
                    void replayDeadLetterNotificationApi(id, {
                      expected_version: version,
                      repair_note: 'Replayed after channel check',
                    })
                      .then(() => {
                        setStatusMsg(`Replayed outbox #${id}.`);
                        reload();
                      })
                      .catch((err) => setError(err));
                  }}
                  style={{ ...PRIMARY_BTN_STYLE(!online), marginLeft: 'auto' }}
                >
                  Replay dead-letter
                </button>
              ) : null}
            </div>
            {stageLine ? <StageLine data={stageLine} size="row" /> : null}
          </article>
        );
      })}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 8. ProfileRoute (`/profile`, `s_profile`)
// ---------------------------------------------------------------------------

export function ProfileRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();

  const [profile, setProfile] = React.useState<Record<string, unknown> | null>(null);
  const [sessions, setSessions] = React.useState<readonly AuthSessionItem[]>([]);
  const [oooActive, setOooActive] = React.useState(false);
  const [oooFrom, setOooFrom] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [oooUntil, setOooUntil] = React.useState<string>('');
  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      getProfileApi(controller.signal),
      listAuthSessions(controller.signal).catch(() => [] as readonly AuthSessionItem[]),
    ])
      .then(([prof, sess]) => {
        setProfile(prof);
        setSessions(sess);
        const u = asRecord(prof['user']);
        setOooActive(u?.['ooo_active'] === true);
        if (typeof u?.['ooo_from'] === 'string') setOooFrom(u['ooo_from'] as IsoDate);
        if (typeof u?.['ooo_until'] === 'string') setOooUntil(u['ooo_until']);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [tick]);

  const userRec = asRecord(profile?.['user']);
  const userVersion = asNumber(userRec?.['version'], 1);

  const handleSaveOoo = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online) return;
    setError(null);
    try {
      await saveProfileOooApi({
        ooo_active: oooActive,
        ooo_from: oooActive ? oooFrom : null,
        ooo_until: oooActive && oooUntil.trim().length > 0 ? (oooUntil.trim() as IsoDate) : null,
        expected_version: userVersion,
      });
      setStatusMsg(oooActive ? 'Out-of-office saved.' : 'Returned to office.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleSignOut = async (): Promise<void> => {
    if (!online) return;
    await signOutCurrentSession().catch(() => undefined);
    void navigate('/login', { replace: true });
  };

  const boardState = deriveBoardState(online, error, profile === null && !error);

  return (
    <CompiledBoardShell
      screenId="s_profile"
      online={online}
      offlineContext="Out-of-office and session changes"
      board={
        isDesktop ? (
          <ProfileDesk {...ProfileDeskFixtureProps} state={boardState} />
        ) : (
          <Profile {...ProfileFixtureProps} state={boardState} />
        )
      }
    >
      <form onSubmit={(e) => void handleSaveOoo(e)} style={CARD_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>Out-of-office routing (DM-W4, DM-W213, DM-W314)</strong>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: 'var(--ft-3)' }}>
          <input
            type="checkbox"
            checked={oooActive}
            onChange={(e) => setOooActive(e.target.checked)}
          />
          I am out of office (routes eligible tasks to reporting manager; money-limit approvals stay put)
        </label>
        {oooActive ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
              From (IST)
              <input type="date" required value={oooFrom} onChange={(e) => setOooFrom(e.target.value as IsoDate)} style={INPUT_STYLE} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
              Until (IST, optional)
              <input type="date" value={oooUntil} onChange={(e) => setOooUntil(e.target.value)} style={INPUT_STYLE} />
            </label>
          </div>
        ) : null}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <button type="submit" disabled={!online} style={PRIMARY_BTN_STYLE(!online)}>
            Save absence
          </button>
          <button type="button" disabled={!online} onClick={() => void handleSignOut()} style={SECONDARY_BTN_STYLE(!online)}>
            Sign out
          </button>
          <button
            type="button"
            disabled={!online}
            onClick={() => {
              void signOutAllSessions()
                .then(() => void navigate('/login', { replace: true }))
                .catch((err) => setError(err));
            }}
            style={SECONDARY_BTN_STYLE(!online)}
          >
            Sign out all devices
          </button>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {error ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(error) ? error.message : 'Profile save failed.'}
          </span>
        ) : null}
      </form>

      {sessions.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Active sessions">
          <strong style={{ color: 'var(--text-heading)' }}>Active sessions ({sessions.length})</strong>
          {sessions.map((s) => (
            <div key={s.session_id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              <span>
                {s.device_label ?? `Session #${s.session_id}`} {s.is_current ? '(current)' : ''}
              </span>
              {!s.is_current ? (
                <button
                  type="button"
                  disabled={!online}
                  onClick={() => {
                    void revokeAuthSession(s.session_id)
                      .then(() => reload())
                      .catch((err) => setError(err));
                  }}
                  style={{ ...SECONDARY_BTN_STYLE(!online), marginLeft: 'auto' }}
                >
                  Revoke device
                </button>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 9. ReviewRoute (`/stores/:storeId/review/:itemId`, `s_review`)
// ---------------------------------------------------------------------------

export function ReviewRoute(): React.ReactElement {
  const params = useParams<{ storeId: string; itemId: string; turnId: string }>();
  const storeId = params.storeId ?? '';
  const itemId = params.turnId ?? params.itemId ?? '';
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [item, setItem] = React.useState<Record<string, unknown> | null>(null);
  const [note, setNote] = React.useState('');
  const [returnPartRef, setReturnPartRef] = React.useState('3D render');
  const [returnPointText, setReturnPointText] = React.useState('');
  const [returnRuleRef, setReturnRuleRef] = React.useState('no rule written');
  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!storeId || !itemId) return;
    const controller = new AbortController();
    void getReviewItemApi(storeId, itemId, controller.signal)
      .then((res) => {
        setItem(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, itemId]);

  const [kindRaw, entityIdRaw] = itemId.includes(':') ? itemId.split(':') : ['design_deliverable', itemId];
  const reviewKind: 'design_deliverable' | 'design_pack' =
    kindRaw === 'design_pack' ? 'design_pack' : 'design_deliverable';
  const entityId = entityIdRaw ?? itemId;
  const version = asNumber(item?.['version'], 1);
  const stageLine = extractStageLine(item);

  const handleDecision = async (approve: boolean): Promise<void> => {
    if (!online || !storeId || !entityId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const toCode: CodeInt = approve
        ? reviewKind === 'design_pack'
          ? 2204
          : 2004
        : reviewKind === 'design_pack'
          ? 2203
          : 2003;
      await decideReviewItemApi(storeId, reviewKind, entityId, {
        to_code: toCode,
        expected_version: version,
        payload: approve
          ? { note: note.trim() || undefined }
          : {
              points: [
                {
                  part_ref: returnPartRef.trim(),
                  point_text: returnPointText.trim(),
                  design_rule_ref: returnRuleRef.trim() || 'no rule written',
                  no_rule_written: returnRuleRef.trim().toLowerCase() === 'no rule written',
                },
              ],
            },
      });
      setStatusMsg(approve ? 'Approved.' : 'Returned with revision point.');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, error, item === null && !error);

  return (
    <CompiledBoardShell
      screenId="s_review"
      storeId={storeId || null}
      online={online}
      offlineContext="Approvals and review returns"
      board={
        isDesktop ? (
          <ReviewDesk {...ReviewDeskFixtureProps} state={boardState} />
        ) : (
          <Review {...ReviewFixtureProps} state={boardState} />
        )
      }
    >
      {stageLine ? <StageLine data={stageLine} size={isDesktop ? 'desk' : 'phone'} /> : null}

      <section style={CARD_STYLE} aria-label="Review decision">
        <strong style={{ color: 'var(--text-heading)' }}>Review decision ({itemId})</strong>
        <input
          type="text"
          placeholder="Approval note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={INPUT_STYLE}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <button
            type="button"
            disabled={!online || busy}
            onClick={() => void handleDecision(true)}
            style={PRIMARY_BTN_STYLE(!online || busy)}
          >
            Approve
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
          <input placeholder="Part (e.g. 3D render)" value={returnPartRef} onChange={(e) => setReturnPartRef(e.target.value)} style={INPUT_STYLE} />
          <input placeholder="Rule ref or 'no rule written'" value={returnRuleRef} onChange={(e) => setReturnRuleRef(e.target.value)} style={INPUT_STYLE} />
          <input placeholder="Return point details (5+ chars)" value={returnPointText} onChange={(e) => setReturnPointText(e.target.value)} style={INPUT_STYLE} />
          <button
            type="button"
            disabled={!online || busy || returnPointText.trim().length < 5}
            onClick={() => void handleDecision(false)}
            style={SECONDARY_BTN_STYLE(!online || busy || returnPointText.trim().length < 5)}
          >
            Return with point
          </button>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {error ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(error) ? error.message : 'Decision not saved.'}
          </span>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// 10. RevisionRoute (`/stores/:storeId/revisions/:itemId`, `s_revision`) — no Ask Tvastar (G-w4)
// ---------------------------------------------------------------------------

export function RevisionRoute(): React.ReactElement {
  const params = useParams<{ storeId: string; itemId: string; cycleId: string }>();
  const storeId = params.storeId ?? '';
  const itemId = params.cycleId ?? params.itemId ?? '';
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [item, setItem] = React.useState<Record<string, unknown> | null>(null);
  const [reason, setReason] = React.useState('');
  const [replies, setReplies] = React.useState<Record<string, string>>({});
  const [replacementFileIds, setReplacementFileIds] = React.useState<readonly UuidV7[]>([]);
  const [parsePreview, setParsePreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [parseError, setParseError] = React.useState<unknown>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!storeId || !itemId) return;
    const controller = new AbortController();
    void getRevisionItemApi(storeId, itemId, controller.signal)
      .then((res) => {
        setItem(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, itemId]);

  const points = asArray<Record<string, unknown>>(item?.['revision_points']);
  const version = asNumber(item?.['version'], 1);
  const stageLine = extractStageLine(item);

  const handleUploadReplacement = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setParseError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: 9325,
        capture_source_code: 9302,
      });
      setReplacementFileIds((prev) => [...prev, done.file_id]);
      if (done.parsed_document && typeof done.parsed_document === 'object') {
        setParsePreview(done.parsed_document as ParsedDocumentPreview);
      }
      setStatusMsg(`Uploaded replacement file ${file.name}.`);
    } catch (err) {
      setParseError(err);
    }
  };

  const handleResubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !itemId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await resubmitRevisionApi(storeId, itemId, {
        expected_version: version,
        reason: reason.trim(),
        replacement_file_ids: replacementFileIds,
        parsed_document_id: parsePreview?.parsed_document_id ?? null,
        point_responses: points.map((pt) => {
          const ptId = asString(pt['id']);
          return {
            revision_point_id: ptId,
            reply_text: (replies[ptId] ?? '').trim() || null,
            reply_file_id: replacementFileIds[0] ?? null,
          };
        }),
      });
      setStatusMsg('Corrected work resubmitted.');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, error, item === null && !error);

  return (
    <CompiledBoardShell
      screenId="s_revision"
      storeId={storeId || null}
      online={online}
      offlineContext="Resubmitting revised work"
      board={
        isDesktop ? (
          <RevisionDesk {...RevisionDeskFixtureProps} state={boardState} />
        ) : (
          <Revision {...RevisionFixtureProps} state={boardState} />
        )
      }
    >
      {stageLine ? <StageLine data={stageLine} size={isDesktop ? 'desk' : 'phone'} /> : null}
      <AiPausedBanner error={parseError} />

      <form onSubmit={(e) => void handleResubmit(e)} style={CARD_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>Correct and resubmit ({itemId})</strong>

        <label style={{ ...SECONDARY_BTN_STYLE(!online), display: 'inline-flex', alignItems: 'center', width: 'fit-content' }}>
          Upload replacement file (Excel, PDF, or image)
          <input
            type="file"
            disabled={!online}
            onChange={(e) => void handleUploadReplacement(e)}
            style={{ display: 'none' }}
          />
        </label>

        {parsePreview ? (
          <ParseReviewPane
            preview={parsePreview}
            parseError={parseError}
            isOffline={!online}
            requireSaveMeta={false}
            onConfirm={() => {
              setStatusMsg('Parsed replacement confirmed for resubmission.');
            }}
          />
        ) : null}

        {points.map((pt) => {
          const ptId = asString(pt['id']);
          return (
            <label key={ptId} style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
              <span style={{ color: 'var(--text-heading)' }}>
                {asString(pt['part_ref'])}: {asString(pt['point_text'])}
              </span>
              <input
                type="text"
                placeholder="Reply text (required unless a replacement file is attached)"
                value={replies[ptId] ?? ''}
                onChange={(e) => setReplies((prev) => ({ ...prev, [ptId]: e.target.value }))}
                style={INPUT_STYLE}
              />
            </label>
          );
        })}

        <input
          type="text"
          required
          minLength={5}
          placeholder="Change reason for this new version (5+ chars)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          style={INPUT_STYLE}
        />

        <button type="submit" disabled={!online || busy || reason.trim().length < 5} style={PRIMARY_BTN_STYLE(!online || busy || reason.trim().length < 5)}>
          Confirm &amp; resubmit
        </button>

        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {error ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(error) ? error.message : 'Resubmission not saved.'}
          </span>
        ) : null}
      </form>
    </CompiledBoardShell>
  );
}

// Keep screen visibility helper re-exported for router guards
export { hasAllowedScreen, hasAllowedAction };
