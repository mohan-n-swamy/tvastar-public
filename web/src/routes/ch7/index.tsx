// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 011 Chapter 7 (Live Upkeep and Asset Lifecycle) web routes (`specs/015-tvastra-lld/27-ch7.md` §1.2).
// Thin data-wiring components that mount the compiled `.dc.html` boards from `../../generated/ch7/`
// (`E7`, `U0`, `DM-W444`) for all 7 screens (phone + desk):
//   `Ch7VisitChecklist*` (7.A), `Ch7VisitReview*` (7.A/7.I), `Ch7Action*` (7.B), `Ch7Event*` (7.C-7.E),
//   `Ch7Service*` (7.F), `Ch7ModRequest*` (7.H), `Ch7ModReview*` (7.H).
// Composes `StageLine` and `RulesDrawer`. Every row carries a store / cluster / city label so a multi-store
// Cluster Store Manager (`9014`, `DM-W460`) always sees which store a row belongs to. Write controls follow the
// DB `role_policy` `allowed_actions` (`DM-W459`) and are hidden for the Opening team (`9025`, `DM-W437`).
// `7.H` Review never mounts its board (static estimate rupee markup) unless `commercial_allowed` (`DM-W307`).
// Decision writes are online-only (`16` §11); field camera writes use the offline queue, and camera-only
// proof photos (`9362`, `9363`, `9364` before/after/paint) are live web camera captures that queue offline in IndexedDB (`DM-W309`, `DM-W462`, `DM-W463`).

import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CAPTURE_SOURCE, paiseFromWireNumber, paiseToRupeesString } from '@tvastar/core';
import {
  Ch7Action,
  Ch7ActionDesk,
  Ch7ActionDeskFixtureProps,
  Ch7ActionFixtureProps,
  Ch7Event,
  Ch7EventDesk,
  Ch7EventDeskFixtureProps,
  Ch7EventFixtureProps,
  Ch7ModRequest,
  Ch7ModRequestDesk,
  Ch7ModRequestDeskFixtureProps,
  Ch7ModRequestFixtureProps,
  Ch7ModReview,
  Ch7ModReviewDesk,
  Ch7ModReviewDeskFixtureProps,
  Ch7ModReviewFixtureProps,
  Ch7Service,
  Ch7ServiceDesk,
  Ch7ServiceDeskFixtureProps,
  Ch7ServiceFixtureProps,
  Ch7VisitChecklist,
  Ch7VisitChecklistDesk,
  Ch7VisitChecklistDeskFixtureProps,
  Ch7VisitChecklistFixtureProps,
  Ch7VisitReview,
  Ch7VisitReviewDesk,
  Ch7VisitReviewDeskFixtureProps,
  Ch7VisitReviewFixtureProps,
} from '../../generated/ch7';
import {
  apiGet,
  apiPost,
  hasAllowedAction,
  hasAllowedScreen,
  isApiClientError,
  getStoreDetailApi,
  listBoardStoresApi,
  submitOrQueueFieldMutation,
  subscribeInvalidations,
  uploadFileThreeStep,
  type AuthMePayload,
} from '../../api/client';
import { captureLiveCameraFrameViaWebRtc } from '../../lib/camera-stamp';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell, useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';

// ---------------------------------------------------------------------------
// Chapter 7 canonical codes & copy (`27-ch7.md` §2.2, `10-schema.sql` §15A — E1)
// ---------------------------------------------------------------------------

export const CH7_VISIT_STATUS = {
  DUE: 7001,
  VISITED: 7002,
  OVERDUE: 7003,
  DECLINED: 7004,
  CANCELLED: 7005,
} as const;

export const CH7_ACTION_STATUS = {
  OPEN: 7101,
  CLOSED: 7102,
  AWAITS_SM: 7103,
  REOPENED: 7104,
  AWAITS_CENTRAL_FM: 7105,
} as const;

export const CH7_EVENT_STATUS = { DUE: 7201, DONE: 7202, CANCELLED: 7203 } as const;

export const CH7_MOD_STATUS = {
  REQUESTED: 7310,
  IN_REVIEW: 7320,
  REVISION: 7330,
  APPROVED: 7340,
  PARTIAL: 7350,
  COMPLETE: 7360,
  WITHDRAWN: 7370,
  CANCEL_PENDING: 7380,
  CANCELLED: 7390,
} as const;

export const CH7_ARTIFACT_KIND = {
  VISIT_PHOTO: 9362,
  ACTION_PROOF: 9363,
  EVENT_PROOF: 9364,
  SERVICE_PROOF: 9365,
  MOD_PROOF: 9366,
} as const;

/** Opening team (`9025`) is read-only on every Chapter 7 screen (`DM-W437`). */
const OPENING_TEAM_ROLE_CODE = 9025;

const VISIT_LABEL: Readonly<Record<number, string>> = {
  7001: 'Due',
  7002: 'Visited',
  7003: 'Overdue',
  7004: 'Declined by Store Manager',
  7005: 'Cancelled (store closed)',
};
const ACTION_LABEL: Readonly<Record<number, string>> = {
  7101: 'Open',
  7102: 'Closed by Central FM',
  7103: 'Fix recorded, awaits Store Manager',
  7104: 'Reopened',
  7105: 'Store Manager confirmed, awaits Central FM',
};
const EVENT_KIND_LABEL: Readonly<Record<number, string>> = {
  9610: '180-day deep clean',
  9620: '180-day paint assessment',
  9630: '180-day pest control',
  9635: '90-day optional pest service',
};
const SERVICE_KIND_LABEL: Readonly<Record<number, string>> = {
  9640: '90-day AC servicing',
  9650: '90-day inverter water top-up',
  9660: '24-month inverter battery replacement',
};
const MOD_LABEL: Readonly<Record<number, string>> = {
  7310: 'Requested',
  7320: 'In review',
  7330: 'Revision requested',
  7340: 'Approved, ready to execute',
  7350: 'Partial execution recorded',
  7360: 'Complete',
  7370: 'Withdrawn',
  7380: 'Cancellation pending Project Head',
  7390: 'Cancelled with commitments',
};
const MOD_KIND_OPTIONS: ReadonlyArray<{ readonly code: number; readonly label: string }> = [
  { code: 9631, label: 'Layout or civil modification' },
  { code: 9632, label: 'Add new asset' },
  { code: 9633, label: 'Replace existing asset' },
  { code: 9634, label: 'Relocate or retire asset' },
];
const ASSET_OUTCOME_OPTIONS: ReadonlyArray<{ readonly code: number; readonly label: string }> = [
  { code: 9685, label: 'Retained / upgraded in place' },
  { code: 9686, label: 'Replaced, moved, or retired' },
  { code: 9687, label: 'No register change' },
];
const CONTROL_EVIDENCE_OPTIONS: ReadonlyArray<{ readonly code: number; readonly label: string }> = [
  { code: 9688, label: 'Service slip / challan photo' },
  { code: 9689, label: 'Before & after equipment photo' },
  { code: 9690, label: 'QR audit verification batch' },
];

export const CH7_ONLINE_ONLY_COPY = 'Needs internet connection to record this decision.' as const;
export const CH7_PORTAL_BOUNDARY_NOTICE =
  'Tvastar never generates, numbers, issues, or sends POs or commercial documents (DM-W428–DM-W431). PO and payment status on a modification are read-only reflections; "Not recorded" is never proof of no commitment.' as const;
export const CH7_CAMERA_NOTICE =
  'Visit, repair, event and execution photos are live camera captures with GPS, login and IST time burned in (DM-W309, DM-W18). They queue on this device when offline and sync on reconnect.' as const;
export const CH7_READ_ONLY_NOTICE =
  'Opening team members are read-only in Chapter 7: no visit sign-off, action-item confirmation, event completion or asset modification (DM-W437).' as const;
export const CH7_COMMERCIAL_HIDDEN_COPY =
  'Commercial figures are hidden for your role. You see the estimate version and date only (DM-W307, DM-W459).' as const;

// ---------------------------------------------------------------------------
// Visual tokens (token-only; zero hand-rolled palette)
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
const INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '6px 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};
const PRIMARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '38px',
  padding: '0 14px',
  borderRadius: '4px',
  border: 0,
  background: disabled ? 'var(--border-default)' : 'var(--accent)',
  color: disabled ? 'var(--text-muted)' : 'var(--text-on-accent)',
  fontWeight: 700,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});
const SECONDARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '36px',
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
const MUTED_TEXT: React.CSSProperties = { margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' };
const ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--sp-2)',
  alignItems: 'center',
};
const HEADING_STYLE: React.CSSProperties = { color: 'var(--text-heading)' };

// ---------------------------------------------------------------------------
// Safe runtime readers & formatters
// ---------------------------------------------------------------------------

type Rec = Record<string, unknown>;

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}
function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}
function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function asRecord(v: unknown): Rec | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Rec) : null;
}
function asArray<T = Rec>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

/** Integer paise -> `₹` text with Indian digit grouping (`E3`, zero float math). */
function formatInrPaise(wirePaise: number): string {
  const text = paiseToRupeesString(paiseFromWireNumber(wirePaise));
  const negative = text.startsWith('-');
  const unsigned = negative ? text.slice(1) : text;
  const [whole = '0', frac = '00'] = unsigned.split('.');
  const grouped =
    whole.length > 3
      ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`
      : whole;
  return `${negative ? '-' : ''}₹${grouped}.${frac}`;
}

function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole = '0', frac = ''] = trimmed.split('.');
  const paise = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}

type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function deriveBoardState(online: boolean, error: unknown, isEmpty: boolean): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

function describeError(err: unknown, fallback: string): string {
  return isApiClientError(err) ? `${err.message} (${err.code})` : fallback;
}

function extractStageLine(root: Rec | null): StageLineData | null {
  const raw = asRecord(root?.['stage_line']);
  if (raw && Array.isArray(raw['dots']) && raw['projectLine'] && raw['siteToRetail']) {
    return raw as unknown as StageLineData;
  }
  return null;
}

function istDateInputToUtc(local: string): string | null {
  // `datetime-local` value is wall-clock IST (`DM-W310`); convert to a UTC instant without Date float math on rupees.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const ms = Date.parse(`${local}:00+05:30`);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------------------
// `.dc.html` link resolver (boards link between screens by file name)
// ---------------------------------------------------------------------------

export function resolveCh7DcLink(rawHref: string | null, storeId: string | null): string | null {
  if (!rawHref) return null;
  const base = (rawHref.split('#')[0]?.split('?')[0] ?? '').split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const store = (segment: string): string | null => (sid ? `/stores/${sid}/${segment}` : null);
  switch (base) {
    case 'Ch7VisitChecklist.dc.html':
    case 'Ch7VisitChecklistDesk.dc.html':
    case 'Ch7VisitReview.dc.html':
    case 'Ch7VisitReviewDesk.dc.html':
      return '/visits';
    case 'Ch7Action.dc.html':
    case 'Ch7ActionDesk.dc.html':
      return sid ? `/stores/${sid}/actions` : '/fm/actions';
    case 'Ch7ModRequest.dc.html':
    case 'Ch7ModRequestDesk.dc.html':
      return store('modifications/new');
    case 'Main.dc.html':
    case 'MainDesk.dc.html':
      return '/tasks';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return sid ? `/stores/${sid}` : '/board';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Data hooks
// ---------------------------------------------------------------------------

interface Ch7Read<T> {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

const CH7_TABLES: readonly string[] = [
  'fm_visit',
  'fm_action_item',
  'upkeep_event',
  'upkeep_reminder',
  'asset_modification',
  'task',
];

/** GET wiring with SSE invalidation. A `null` path skips the fetch. */
function useCh7Read<T>(path: string | null, storeId: string | null): Ch7Read<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [loading, setLoading] = React.useState<boolean>(path !== null);
  const [tick, setTick] = React.useState<number>(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (path === null) {
      setData(null);
      setError(null);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    void apiGet<T>(path, undefined, { signal: controller.signal })
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, tick]);

  React.useEffect(() => {
    if (path === null) return undefined;
    return subscribeInvalidations(
      () => reload(),
      storeId ? { storeId, tables: [...CH7_TABLES] } : { tables: [...CH7_TABLES] },
    );
  }, [path, storeId, reload]);

  return { data, error, loading, reload };
}

interface Ch7Actions {
  readonly busy: boolean;
  readonly error: unknown;
  readonly message: string | null;
  readonly run: (fn: () => Promise<unknown>, okMessage: string) => Promise<boolean>;
  readonly fail: (err: unknown) => void;
}

function useCh7Actions(online: boolean, reload: () => void): Ch7Actions {
  const [busy, setBusy] = React.useState<boolean>(false);
  const [error, setError] = React.useState<unknown>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const run = React.useCallback(
    async (fn: () => Promise<unknown>, okMessage: string): Promise<boolean> => {
      if (!online || busy) return false;
      setBusy(true);
      setError(null);
      setMessage(null);
      try {
        await fn();
        setMessage(okMessage);
        reload();
        return true;
      } catch (err) {
        setError(err);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [online, busy, reload],
  );

  return { busy, error, message, run, fail: setError };
}

// ---------------------------------------------------------------------------
// Store / cluster / city labels (`DM-W460`: every row names its store)
// ---------------------------------------------------------------------------

interface StoreLabel {
  readonly text: string;
  readonly clusterId: string | null;
  readonly cityId: string | null;
  readonly clusterName: string | null;
  readonly cityName: string | null;
}

type StoreLabels = ReadonlyMap<string, StoreLabel>;

function toStoreLabel(row: Rec): StoreLabel {
  const code = asString(row['store_code']) || asString(row['property_ref']);
  const name = asString(row['name']) || asString(row['store_name']);
  const clusterName = asNullableString(row['cluster_name']);
  const cityName = asNullableString(row['city_name']);
  const head = [code, name].filter((s) => s.length > 0).join(' ');
  const parts = [
    head.length > 0 ? head : `Store #${asString(row['id'], '?')}`,
    clusterName ? `Cluster ${clusterName}` : null,
    cityName ? `City ${cityName}` : null,
  ].filter((s): s is string => s !== null);
  return {
    text: parts.join(' · '),
    clusterId: asNullableString(row['cluster_id']),
    cityId: asNullableString(row['city_id']),
    clusterName,
    cityName,
  };
}

function useStoreLabels(): StoreLabels {
  const [labels, setLabels] = React.useState<StoreLabels>(() => new Map());
  React.useEffect(() => {
    const controller = new AbortController();
    const load = async (limit: number): Promise<readonly Rec[]> =>
      (await listBoardStoresApi({ limit }, controller.signal)).data;
    void load(100)
      .catch((err: unknown) => (controller.signal.aborted ? [] : load(50)))
      .then((rows) => {
        if (controller.signal.aborted) return;
        const next = new Map<string, StoreLabel>();
        for (const row of rows) {
          const id = asNullableString(row['id']);
          if (id) next.set(id, toStoreLabel(row));
        }
        setLabels(next);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  return labels;
}

function labelFor(labels: StoreLabels, row: Rec | null, storeId: string | null): string {
  const id = storeId ?? asNullableString(row?.['store_id']);
  const known = id ? labels.get(id) : undefined;
  if (known) return known.text;
  const parts = [
    id ? `Store #${id}` : 'Store',
    row && asNullableString(row['cluster_id']) ? `Cluster #${asString(row['cluster_id'])}` : null,
    row && asNullableString(row['city_id']) ? `City #${asString(row['city_id'])}` : null,
  ].filter((s): s is string => s !== null);
  return parts.join(' · ');
}

function StoreChip({ text }: { readonly text: string }): React.ReactElement {
  return (
    <span
      data-testid="ch7-store-label"
      style={{
        border: '1px solid var(--border-accent)',
        borderRadius: '4px',
        padding: '1px 8px',
        fontSize: 'var(--ft-2)',
        fontWeight: 700,
        color: 'var(--text-heading)',
      }}
    >
      {text}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Shared presentational pieces
// ---------------------------------------------------------------------------

function ErrorBanner({
  message,
  onRetry,
}: {
  readonly message: string | null;
  readonly onRetry?: () => void;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid="ch7-error-banner"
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
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

function ActionNotice({ message }: { readonly message: string | null }): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="status"
      data-testid="ch7-action-notice"
      style={{
        border: '1px solid var(--text-success)',
        borderRadius: 'var(--r-sm, 6px)',
        padding: 'var(--sp-2) var(--sp-4)',
        fontSize: 'var(--ft-2)',
        color: 'var(--text-heading)',
      }}
    >
      {message}
    </div>
  );
}

function OnlineOnlyHint({ online }: { readonly online: boolean }): React.ReactElement | null {
  return online ? null : <span style={MUTED_TEXT}>{CH7_ONLINE_ONLY_COPY}</span>;
}

function ExtraFieldsBadges({ extra }: { readonly extra: Rec | null }): React.ReactElement | null {
  if (!extra) return null;
  const entries = Object.entries(extra).filter(([, v]) => v !== null && v !== '');
  if (entries.length === 0) return null;
  return (
    <span style={{ ...ROW_STYLE, gap: '4px' }}>
      {entries.map(([k, v]) => (
        <span
          key={k}
          style={{ border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '1px 6px', fontSize: 'var(--ft-2)' }}
        >
          {k}: {formatExtraScalar(v)}
        </span>
      ))}
    </span>
  );
}

function CommercialRestricted({ screenId }: { readonly screenId: string }): React.ReactElement {
  return (
    <div role="alert" data-testid="ch7-commercial-restricted" style={CARD_STYLE}>
      <strong style={HEADING_STYLE}>Commercial figures are hidden for your role.</strong>
      <span style={MUTED_TEXT}>
        Your active DB <code>role_policy</code> does not grant commercial access for <code>{screenId}</code> (DM-W307,
        DM-W459). Estimate amounts stay server-redacted.
      </span>
    </div>
  );
}

function Ch7NavStrip({
  storeId,
  activeScreenId,
}: {
  readonly storeId: string | null;
  readonly activeScreenId: string;
}): React.ReactElement {
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const links: ReadonlyArray<{ readonly id: string; readonly label: string; readonly to: string }> = [
    { id: 's_tasks', label: 'My Tasks', to: '/tasks' },
    { id: 's_ch7_visit_review', label: 'FM visits (7.A / 7.I)', to: '/visits' },
    { id: 's_ch7_action', label: 'Action items (7.B)', to: sid ? `/stores/${sid}/actions` : '/fm/actions' },
    ...(sid
      ? [
          { id: 's_store', label: 'Store home', to: `/stores/${sid}` },
          { id: 's_ch7_mod_request', label: 'New modification (7.H)', to: `/stores/${sid}/modifications/new` },
        ]
      : []),
  ];
  return (
    <nav
      aria-label="Chapter 7 Live Upkeep navigation"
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

interface Ch7FrameProps {
  readonly screenId: string;
  readonly storeId: string | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  /** `true` for boards whose static markup carries fixture rupee figures (`7.H` Review, `DM-W307`). */
  readonly commercial: boolean;
  readonly readOnly: boolean;
  readonly stageData?: Rec | null;
  readonly board: React.ReactNode;
  /** Live API values merged over fixture `renderVals()`. */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}


/** Live store context for compiled boards: real store name / city instead of fixture strings. */
function useStoreLive(storeId: string | null, online: boolean): Record<string, unknown> {
  const [store, setStore] = React.useState<Record<string, unknown> | null>(null);
  React.useEffect(() => {
    if (!storeId || !online) return undefined;
    const controller = new AbortController();
    void getStoreDetailApi(storeId, controller.signal)
      .then((data) => setStore(data as unknown as Record<string, unknown>))
      .catch(() => undefined);
    return () => controller.abort();
  }, [storeId, online]);
  if (!store) return {};
  const name = typeof store['name'] === 'string' ? (store['name'] as string) : '';
  const city = typeof store['city_name'] === 'string' ? (store['city_name'] as string) : '';
  const code =
    typeof store['code'] === 'string' ? (store['code'] as string) : typeof store['store_code'] === 'string' ? (store['store_code'] as string) : '';
  return {
    store,
    storeName: name,
    storeCode: code,
    city,
    ...(name ? { subtitle: city ? `${name}, ${city}` : name } : {}),
  };
}

/** One live camera capture (`artifact_kind_code`) uploaded now or queued offline; returns the client `file_id`. */
async function captureAndUploadProof(
  storeId: string,
  artifactKindCode: number,
  screenId: string,
  label: string,
  photoSlotCode?: 9381 | 9382 | 9383 | 9384,
): Promise<{ fileId: string; queued: boolean } | null> {
  const photo = await captureLiveCameraFrameViaWebRtc();
  if (!photo) return null;
  const up = await uploadFileThreeStep(
    photo,
    { store_id: storeId, artifact_kind_code: artifactKindCode, capture_source_code: CAPTURE_SOURCE.CAMERA, ...(photoSlotCode !== undefined ? { photo_slot_code: photoSlotCode } : {}) },
    {},
    { allowOfflineQueue: true, screenId, label },
  );
  return { fileId: up.file_id, queued: up.queued_offline === true };
}

function Ch7Frame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  me,
  authLoading,
  commercial,
  readOnly,
  stageData = null,
  board,
  live,
  children,
}: Ch7FrameProps): React.ReactElement {
  const navigate = useNavigate();
  const storeLive = useStoreLive(storeId, online);
  const mergedLive: Record<string, unknown> = {
    ...storeLive,
    ...(online ? {} : { state: 'offline' }),
    ...(live ?? {}),
  };
  // `DM-W307`: fail closed. Unknown / loading identity never sees commercial board markup.
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const screenAllowed = me === null || hasAllowedScreen(me, screenId);

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const anchor = (evt.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh7DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  const boardNode: React.ReactNode =
    commercial && !commercialAllowed ? (
      authLoading ? (
        <div style={{ padding: 'var(--sp-4)' }} data-testid="ch7-access-check">
          Checking access…
        </div>
      ) : (
        <CommercialRestricted screenId={screenId} />
      )
    ) : (
      board
    );

  return (
    <CompiledBoardShell
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext={offlineContext}
      showRulesDrawer={false}
      live={mergedLive}
      board={<div onClick={handleBoardClick}>{boardNode}</div>}
    >
      <Ch7NavStrip storeId={storeId} activeScreenId={screenId} />

      <div data-testid={`ch7-stage-line-${screenId}`}>
        <StageLine data={extractStageLine(stageData)} at="live" size={isDesktop ? 'desk' : 'phone'} />
      </div>

      {!screenAllowed ? (
        <div role="alert" data-testid="ch7-role-policy-restricted" style={CARD_STYLE}>
          <strong>Access restricted by role policy.</strong>
          <span>
            Your active DB <code>role_policy</code> does not admit screen <code>{screenId}</code>.
          </span>
        </div>
      ) : null}

      {readOnly ? (
        <div role="note" data-testid="ch7-read-only-notice" style={CARD_STYLE}>
          <strong style={HEADING_STYLE}>Read-only</strong>
          <span style={MUTED_TEXT}>{CH7_READ_ONLY_NOTICE}</span>
        </div>
      ) : null}

      {children}

      <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>{CH7_CAMERA_NOTICE}</p>
      <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>{CH7_PORTAL_BOUNDARY_NOTICE}</p>

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

interface Ch7RouteCtx {
  readonly storeId: string | null;
  readonly visitId: string | null;
  readonly eventId: string | null;
  readonly reminderId: string | null;
  readonly modId: string | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  readonly commercialAllowed: boolean;
  /** Opening-team-only identities never see write controls (`DM-W437`). */
  readonly readOnly: boolean;
  readonly labels: StoreLabels;
  /** DB `allowed_actions` check (`DM-W459`); always `false` for read-only identities. */
  readonly can: (actionKey: string) => boolean;
}

/** Common per-route setup: ids, online status, auth session, DB-driven permissions and store labels. */
function useCh7Route(): Ch7RouteCtx {
  const params = useParams<{
    storeId: string;
    visitId: string;
    eventId: string;
    reminderId: string;
    modId: string;
  }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading } = useAuthSession();
  const labels = useStoreLabels();
  const roles = me?.user.roles ?? [];
  const readOnly = roles.length > 0 && roles.every((r) => r.role_code === OPENING_TEAM_ROLE_CODE);
  return {
    storeId: params.storeId ?? null,
    visitId: params.visitId ?? null,
    eventId: params.eventId ?? null,
    reminderId: params.reminderId ?? null,
    modId: params.modId ?? null,
    online,
    isDesktop,
    me,
    authLoading: loading,
    commercialAllowed: me?.user.effective_permissions.commercial_allowed === true,
    readOnly,
    labels,
    can: (actionKey: string) => !readOnly && hasAllowedAction(me, actionKey),
  };
}

function Field({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}): React.ReactElement {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      {children}
    </label>
  );
}

function Btn({
  label,
  disabled,
  onClick,
  primary = true,
  testId,
}: {
  readonly label: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly primary?: boolean;
  readonly testId?: string;
}): React.ReactElement {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      style={primary ? PRIMARY_BTN_STYLE(disabled) : SECONDARY_BTN_STYLE(disabled)}
    >
      {label}
    </button>
  );
}

function statusText(code: number, table: Readonly<Record<number, string>>, alias: string | null): string {
  return table[code] ?? alias ?? `Status ${code}`;
}

function sp(storeId: string): string {
  return `/stores/${encodeURIComponent(storeId)}`;
}

// ---------------------------------------------------------------------------
// Scope filter for multi-store lists (`DM-W460`: cluster / city filters)
// ---------------------------------------------------------------------------

interface ScopeFilterState {
  readonly clusterId: string;
  readonly cityId: string;
  readonly statusCode: string;
}

function scopeQuery(filter: ScopeFilterState): string {
  const q: string[] = [];
  if (filter.clusterId) q.push(`cluster_id=${encodeURIComponent(filter.clusterId)}`);
  if (filter.cityId) q.push(`city_id=${encodeURIComponent(filter.cityId)}`);
  if (filter.statusCode) q.push(`status_code=${encodeURIComponent(filter.statusCode)}`);
  return q.length > 0 ? `?${q.join('&')}` : '';
}

function ScopeFilter({
  labels,
  filter,
  onChange,
  statuses,
}: {
  readonly labels: StoreLabels;
  readonly filter: ScopeFilterState;
  readonly onChange: (next: ScopeFilterState) => void;
  readonly statuses: Readonly<Record<number, string>>;
}): React.ReactElement {
  const clusters = new Map<string, string>();
  const cities = new Map<string, string>();
  for (const l of labels.values()) {
    if (l.clusterId) clusters.set(l.clusterId, l.clusterName ?? `Cluster #${l.clusterId}`);
    if (l.cityId) cities.set(l.cityId, l.cityName ?? `City #${l.cityId}`);
  }
  return (
    <div style={ROW_STYLE} data-testid="ch7-scope-filter">
      <select
        aria-label="Cluster"
        value={filter.clusterId}
        onChange={(e) => onChange({ ...filter, clusterId: e.target.value })}
        style={INPUT_STYLE}
      >
        <option value="">All clusters</option>
        {[...clusters.entries()].map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="City"
        value={filter.cityId}
        onChange={(e) => onChange({ ...filter, cityId: e.target.value })}
        style={INPUT_STYLE}
      >
        <option value="">All cities</option>
        {[...cities.entries()].map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="Status"
        value={filter.statusCode}
        onChange={(e) => onChange({ ...filter, statusCode: e.target.value })}
        style={INPUT_STYLE}
      >
        <option value="">All statuses</option>
        {Object.entries(statuses).map(([code, label]) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

const EMPTY_FILTER: ScopeFilterState = { clusterId: '', cityId: '', statusCode: '' };

// ---------------------------------------------------------------------------
// 1. Ch7VisitChecklistRoute (`s_ch7_visit_checklist`, 7.A)
// ---------------------------------------------------------------------------

export function Ch7VisitChecklistRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, visitId, online, isDesktop, me, authLoading, labels, can } = ctx;
  const read = useCh7Read<Rec>(
    storeId && visitId ? `${sp(storeId)}/visits/${encodeURIComponent(visitId)}` : null,
    storeId,
  );
  const actions = useCh7Actions(online, read.reload);
  const [smUserId, setSmUserId] = React.useState<string>('');
  const [scope, setScope] = React.useState<'9593' | '9594'>('9593');
  const [declineReason, setDeclineReason] = React.useState<string>('');
  const [newTime, setNewTime] = React.useState<string>('');
  const [draftItemId, setDraftItemId] = React.useState<string>('');
  const [draftPhoto, setDraftPhoto] = React.useState<{ fileId: string; queued: boolean } | null>(null);
  const [draftResult, setDraftResult] = React.useState<4101 | 4102 | 4103>(4101);
  const [draftNote, setDraftNote] = React.useState<string>('');
  const [draftAnswers, setDraftAnswers] = React.useState<
    ReadonlyArray<{ template_item_id: string; result_code: number; photo_file_id: string; remark?: string; fix_needed_text?: string }>
  >([]);
  const [camBusy, setCamBusy] = React.useState<boolean>(false);
  const [fieldNote, setFieldNote] = React.useState<string | null>(null);

  const visit = read.data;
  const statusCode = asNumber(visit?.['status_code']);
  const version = asNumber(visit?.['version'], 1);
  const answers = asArray<Rec>(visit?.['answers']);
  const delegations = asArray<Rec>(visit?.['delegations']);
  const state = deriveBoardState(online, read.error ?? actions.error, read.data === null && !read.loading);
  const base = storeId && visitId ? `${sp(storeId)}/visits/${encodeURIComponent(visitId)}` : null;
  const canDelegate = can('ch7.visit.delegate') && statusCode === CH7_VISIT_STATUS.DUE;
  const canDecline = can('ch7.visit.decline') && statusCode === CH7_VISIT_STATUS.DUE;
  const canReschedule = can('ch7.visit.reschedule') && statusCode === CH7_VISIT_STATUS.DECLINED;
  const rescheduleIso = istDateInputToUtc(newTime);
  const disabled = !online || actions.busy;
  const canExecute = can('ch7.visit.execute') && (statusCode === CH7_VISIT_STATUS.DUE || statusCode === CH7_VISIT_STATUS.OVERDUE);

  const captureItemPhoto = async (): Promise<void> => {
    if (!storeId || camBusy) return;
    setCamBusy(true);
    try {
      setDraftPhoto(await captureAndUploadProof(storeId, 9362, 's_ch7_visit_checklist', 'FM visit checklist photo'));
    } catch (err) {
      actions.fail(err);
    } finally {
      setCamBusy(false);
    }
  };
  const addDraftAnswer = (): void => {
    if (!draftPhoto || !/^\d+$/.test(draftItemId)) return;
    const note = draftNote.trim();
    setDraftAnswers((prev) => [
      ...prev.filter((a) => a.template_item_id !== draftItemId),
      {
        template_item_id: draftItemId,
        result_code: draftResult,
        photo_file_id: draftPhoto.fileId,
        ...(note ? { remark: note } : {}),
        ...(draftResult === 4102 && note ? { fix_needed_text: note } : {}),
      },
    ]);
    setDraftItemId('');
    setDraftPhoto(null);
    setDraftNote('');
    setDraftResult(4101);
  };
  const submitVisit = async (): Promise<void> => {
    if (!base || !storeId || draftAnswers.length === 0 || actions.busy) return;
    try {
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/submit`,
        { expected_version: version, answers: draftAnswers },
        { storeId, screenId: 's_ch7_visit_checklist', label: `FM visit ${asString(visit?.['visit_no'], '')} submit` },
      );
      setDraftAnswers([]);
      setFieldNote(res.queued_offline ? 'Visit answers queued on this device; they sync when you are online.' : 'Visit submitted.');
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load this visit.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch7Frame
      screenId="s_ch7_visit_checklist"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Delegating, declining or rescheduling a visit"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      stageData={visit}
      board={
        isDesktop ? (
          <Ch7VisitChecklistDesk {...Ch7VisitChecklistDeskFixtureProps} state={state} />
        ) : (
          <Ch7VisitChecklist {...Ch7VisitChecklistFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {visit ? (
        <section style={CARD_STYLE} aria-label="Visit summary" data-testid="ch7-visit-summary">
          <div style={ROW_STYLE}>
            <StoreChip text={labelFor(labels, visit, storeId)} />
            <strong style={HEADING_STYLE}>Visit {asString(visit['visit_no'], '—')}</strong>
            <span>{statusText(statusCode, VISIT_LABEL, asNullableString(visit['status_alias']))}</span>
          </div>
          <span style={MUTED_TEXT}>
            Fixed due {asString(visit['due_on'], '—')} (IST, calendar days) · Version {version}
          </span>
          {asNullableString(visit['decline_reason']) ? (
            <span style={MUTED_TEXT}>Declined: {asString(visit['decline_reason'])}</span>
          ) : null}
          {asBoolean(visit['has_unresolved_conflict']) ? (
            <span style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
              Conflicting submissions are waiting for Central FM on the visit record.
            </span>
          ) : null}
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="Checklist answers">
        <strong style={HEADING_STYLE}>Checklist answers ({answers.length})</strong>
        {answers.length === 0 ? (
          <p style={MUTED_TEXT}>
            No answers received yet. Answers are camera-first: take the live photo, then answer. They queue offline on
            this device and close the visit on full server receipt (DM-W19, DM-W309).
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {answers.map((a) => {
                const result = asNumber(a['result_code']);
                return (
                  <tr key={asString(a['id'])}>
                    <td style={{ padding: '6px', fontSize: 'var(--ft-2)' }}>Item #{asString(a['template_item_id'])}</td>
                    <td style={{ padding: '6px', fontSize: 'var(--ft-2)' }}>
                      {result === 4101 ? 'OK' : result === 4102 ? 'Not OK' : result === 4103 ? 'NA' : String(result)}
                    </td>
                    <td style={{ padding: '6px', fontSize: 'var(--ft-2)' }}>
                      {asNullableString(a['photo_file_id']) ? 'Photo received' : 'No photo'}
                    </td>
                    <td style={{ padding: '6px', fontSize: 'var(--ft-2)' }}>{asString(a['remark'])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {canExecute ? (
        <section style={CARD_STYLE} aria-label="Record checklist answer" data-testid="ch7-visit-answer-form">
          <strong style={HEADING_STYLE}>Record checklist answer (camera first)</strong>
          <Field label="Checklist item id">
            <input value={draftItemId} onChange={(e) => setDraftItemId(e.target.value)} style={INPUT_STYLE} inputMode="numeric" />
          </Field>
          <div style={ROW_STYLE}>
            <Btn
              label={draftPhoto ? 'Retake live photo (9362)' : 'Take live photo (9362)'}
              disabled={camBusy}
              primary={false}
              testId="ch7-visit-take-photo"
              onClick={() => void captureItemPhoto()}
            />
            {draftPhoto ? (
              <span style={MUTED_TEXT}>{draftPhoto.queued ? 'Photo saved on this device (queued).' : 'Photo uploaded.'}</span>
            ) : null}
          </div>
          <div style={ROW_STYLE}>
            <Field label="Answer">
              <select
                value={draftResult}
                disabled={!draftPhoto}
                onChange={(e) => setDraftResult(e.target.value === '4102' ? 4102 : e.target.value === '4103' ? 4103 : 4101)}
                style={INPUT_STYLE}
              >
                <option value={4101}>Pass</option>
                <option value={4102}>Needs Action</option>
                <option value={4103}>Not applicable</option>
              </select>
            </Field>
            <Field label="Note">
              <textarea value={draftNote} disabled={!draftPhoto} onChange={(e) => setDraftNote(e.target.value)} rows={2} style={INPUT_STYLE} />
            </Field>
          </div>
          <div style={ROW_STYLE}>
            <Btn
              label="Save answer"
              disabled={!draftPhoto || !/^\d+$/.test(draftItemId)}
              testId="ch7-visit-save-answer"
              onClick={addDraftAnswer}
            />
            <Btn
              label={`Submit visit (${draftAnswers.length} answers)`}
              disabled={draftAnswers.length === 0 || actions.busy}
              testId="ch7-visit-submit"
              onClick={() => void submitVisit()}
            />
          </div>
          {fieldNote ? <span style={MUTED_TEXT} role="status">{fieldNote}</span> : null}
          {draftAnswers.length > 0 ? (
            <span style={MUTED_TEXT}>Drafted items: {draftAnswers.map((a) => `#${a.template_item_id}`).join(', ')}</span>
          ) : null}
        </section>
      ) : null}

      {delegations.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Delegations">
          <strong style={HEADING_STYLE}>Delegations</strong>
          {delegations.map((d) => (
            <span key={asString(d['id'])} style={{ fontSize: 'var(--ft-2)' }}>
              Store Manager #{asString(d['store_mgr_user_id'])} ·{' '}
              {asNumber(d['scope_code']) === 9594 ? 'Recurring visits' : 'One visit only'}
              {asNullableString(d['revoked_at']) ? ` · Revoked ${asString(d['revoked_at'])}` : ' · Active'}
            </span>
          ))}
        </section>
      ) : null}

      {canDelegate ? (
        <section style={CARD_STYLE} aria-label="Delegate visit">
          <strong style={HEADING_STYLE}>Delegate to a Store Manager</strong>
          <div style={ROW_STYLE}>
            <Field label="Store Manager user id">
              <input value={smUserId} onChange={(e) => setSmUserId(e.target.value)} style={INPUT_STYLE} inputMode="numeric" />
            </Field>
            <Field label="Scope">
              <select value={scope} onChange={(e) => setScope(e.target.value === '9594' ? '9594' : '9593')} style={INPUT_STYLE}>
                <option value="9593">One visit only</option>
                <option value="9594">Recurring visits</option>
              </select>
            </Field>
            <Btn
              label="Delegate visit"
              disabled={disabled || !/^\d+$/.test(smUserId) || !base}
              onClick={() => {
                if (!base) return;
                void actions.run(
                  () =>
                    apiPost(`${base}/delegate`, {
                      store_mgr_user_id: smUserId,
                      scope_code: Number(scope),
                      expected_version: version,
                    }),
                  'Visit delegated.',
                );
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}

      {canDecline ? (
        <section style={CARD_STYLE} aria-label="Decline delegated visit">
          <strong style={HEADING_STYLE}>Decline before due</strong>
          <Field label="Reason (City FM sets a new time within 1 calendar day)">
            <textarea value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} rows={2} style={INPUT_STYLE} />
          </Field>
          <div style={ROW_STYLE}>
            <Btn
              label="Decline delegated visit"
              primary={false}
              disabled={disabled || declineReason.trim().length === 0 || !base}
              onClick={() => {
                if (!base) return;
                void actions.run(
                  () => apiPost(`${base}/decline`, { decline_reason: declineReason.trim(), expected_version: version }),
                  'Visit declined. City FM will set a new time.',
                );
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}

      {canReschedule ? (
        <section style={CARD_STYLE} aria-label="Set new visit time">
          <strong style={HEADING_STYLE}>Set a new visit time (IST)</strong>
          <div style={ROW_STYLE}>
            <input type="datetime-local" aria-label="New visit time" value={newTime} onChange={(e) => setNewTime(e.target.value)} style={INPUT_STYLE} />
            <Btn
              label="Set new time"
              disabled={disabled || rescheduleIso === null || !base}
              onClick={() => {
                if (!base || rescheduleIso === null) return;
                void actions.run(
                  () => apiPost(`${base}/reschedule`, { scheduled_for_at: rescheduleIso, expected_version: version }),
                  'New visit time saved.',
                );
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}

      {storeId && visitId ? (
        <Link to={`${sp(storeId)}/visits/${encodeURIComponent(visitId)}/record`} style={{ fontSize: 'var(--ft-2)' }}>
          Open visit record
        </Link>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// 2. Ch7VisitReviewRoute (`s_ch7_visit_review`, 7.A / 7.I) — list at `/visits`, record at `.../record`
// ---------------------------------------------------------------------------

export function Ch7VisitReviewRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, visitId, online, isDesktop, me, authLoading, labels, can } = ctx;
  const [filter, setFilter] = React.useState<ScopeFilterState>(EMPTY_FILTER);
  const listPath = visitId ? null : `/visits${scopeQuery(filter)}`;
  const detailPath = storeId && visitId ? `${sp(storeId)}/visits/${encodeURIComponent(visitId)}` : null;
  const list = useCh7Read<{ readonly visits: readonly Rec[] }>(listPath, storeId);
  const detail = useCh7Read<Rec>(detailPath, storeId);
  const read = visitId ? detail : list;
  const actions = useCh7Actions(online, read.reload);
  const [choice, setChoice] = React.useState<'keep_existing' | 'adopt_submission'>('keep_existing');
  const [note, setNote] = React.useState<string>('');

  const rows = list.data?.visits ?? [];
  const visit = detail.data;
  const conflicts = asArray<Rec>(visit?.['conflicts']);
  const isEmpty = visitId ? false : list.data !== null && rows.length === 0;
  const state = deriveBoardState(online, read.error ?? actions.error, isEmpty);
  const canResolve = can('ch7.visit.conflict');
  const disabled = !online || actions.busy;

  const errorText = read.error
    ? describeError(read.error, 'Could not load FM visits.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch7Frame
      screenId="s_ch7_visit_review"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Resolving a visit conflict"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      stageData={visit}
      board={
        isDesktop ? (
          <Ch7VisitReviewDesk {...Ch7VisitReviewDeskFixtureProps} state={state} />
        ) : (
          <Ch7VisitReview {...Ch7VisitReviewFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {!visitId ? (
        <section style={CARD_STYLE} aria-label="FM visits" data-testid="ch7-visit-list">
          <strong style={HEADING_STYLE}>FM visits ({rows.length})</strong>
          <ScopeFilter labels={labels} filter={filter} onChange={setFilter} statuses={VISIT_LABEL} />
          {rows.length === 0 ? <p style={MUTED_TEXT}>No visits in your scope.</p> : null}
          {rows.map((row) => {
            const rowStore = asString(row['store_id']);
            const code = asNumber(row['status_code']);
            return (
              <div key={`${rowStore}-${asString(row['id'])}`} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                <StoreChip text={labelFor(labels, row, null)} />
                <span>Visit {asString(row['visit_no'], '—')}</span>
                <span>Due {asString(row['due_on'], '—')}</span>
                <strong>{statusText(code, VISIT_LABEL, asNullableString(row['status_alias']))}</strong>
                {code === CH7_VISIT_STATUS.OVERDUE ? (
                  <span style={{ color: 'var(--text-danger)' }}>Missed (7.I)</span>
                ) : null}
                <ExtraFieldsBadges extra={asRecord(row['extra_fields_json'])} />
                <Link to={`${sp(rowStore)}/visits/${encodeURIComponent(asString(row['id']))}/record`}>Record</Link>
              </div>
            );
          })}
        </section>
      ) : visit ? (
        <>
          <section style={CARD_STYLE} aria-label="Visit record" data-testid="ch7-visit-record">
            <div style={ROW_STYLE}>
              <StoreChip text={labelFor(labels, visit, storeId)} />
              <strong style={HEADING_STYLE}>Visit {asString(visit['visit_no'], '—')}</strong>
              <span>
                {statusText(asNumber(visit['status_code']), VISIT_LABEL, asNullableString(visit['status_alias']))}
              </span>
            </div>
            <span style={MUTED_TEXT}>
              Fixed due {asString(visit['due_on'], '—')} · Server received {asString(visit['server_received_at'], 'not yet')}
            </span>
            <span style={MUTED_TEXT}>
              Answers {asArray(visit['answers']).length} · Action items {asArray(visit['action_item_ids']).length}
            </span>
            {storeId && visitId ? (
              <Link to={`${sp(storeId)}/visits/${encodeURIComponent(visitId)}`} style={{ fontSize: 'var(--ft-2)' }}>
                Open visit workspace
              </Link>
            ) : null}
          </section>

          {conflicts.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Conflicting submissions" data-testid="ch7-visit-conflicts">
              <strong style={HEADING_STYLE}>Conflicting submissions ({conflicts.length})</strong>
              <p style={MUTED_TEXT}>Both sets are kept. Central FM picks one and records why (DM-W19).</p>
              {conflicts.map((c) => {
                const resolved = asNullableString(c['resolved_at']);
                return (
                  <div key={asString(c['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                    <span>
                      Submitted by #{asString(c['submitted_by'])} at {asString(c['submitted_at'])}
                    </span>
                    {resolved ? (
                      <span>Resolved {resolved}</span>
                    ) : canResolve ? (
                      <>
                        <select
                          aria-label="Resolution"
                          value={choice}
                          onChange={(e) => setChoice(e.target.value === 'adopt_submission' ? 'adopt_submission' : 'keep_existing')}
                          style={INPUT_STYLE}
                        >
                          <option value="keep_existing">Keep existing record</option>
                          <option value="adopt_submission">Adopt this submission</option>
                        </select>
                        <input
                          aria-label="Resolution note"
                          placeholder="Why"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          style={INPUT_STYLE}
                        />
                        <Btn
                          label="Resolve conflict"
                          disabled={disabled || note.trim().length === 0 || !storeId || !visitId}
                          onClick={() => {
                            if (!storeId || !visitId) return;
                            void actions.run(
                              () =>
                                apiPost(
                                  `${sp(storeId)}/visits/${encodeURIComponent(visitId)}/conflicts/${encodeURIComponent(asString(c['id']))}/resolve`,
                                  { choice, resolution_note: note.trim() },
                                ),
                              'Conflict resolved.',
                            );
                          }}
                        />
                      </>
                    ) : (
                      <span>Waiting for Central FM</span>
                    )}
                  </div>
                );
              })}
              <OnlineOnlyHint online={online} />
            </section>
          ) : null}
        </>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// 3. Ch7ActionRoute (`s_ch7_action`, 7.B) — `/fm/actions` and `/stores/:storeId/actions`
// ---------------------------------------------------------------------------

export function Ch7ActionRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, online, isDesktop, me, authLoading, labels, can } = ctx;
  const navigate = useNavigate();
  const [filter, setFilter] = React.useState<ScopeFilterState>(EMPTY_FILTER);
  const path = storeId ? `${sp(storeId)}/actions` : `/fm/actions${scopeQuery(filter)}`;
  const read = useCh7Read<{ readonly actions: readonly Rec[] }>(path, storeId);
  const defaults = useCh7Read<{ readonly defaults: readonly Rec[] }>(can('ch7.action.executors') ? '/fm/action-defaults' : null, null);
  const actions = useCh7Actions(online, () => {
    read.reload();
    defaults.reload();
  });
  const [text, setText] = React.useState<Record<string, string>>({});
  const [executor, setExecutor] = React.useState<Record<string, string>>({});
  const [promised, setPromised] = React.useState<Record<string, string>>({});
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(() => new Set());
  const [defaultRole, setDefaultRole] = React.useState<string>('9012');
  const [repairPhoto, setRepairPhoto] = React.useState<Record<string, { fileId: string; queued: boolean }>>({});
  const [repairBusy, setRepairBusy] = React.useState<string | null>(null);
  const [repairNote, setRepairNote] = React.useState<string | null>(null);

  const rows = read.data?.actions ?? [];
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && rows.length === 0);
  const disabled = !online || actions.busy;
  const key = (row: Rec): string => `${asString(row['store_id'])}:${asString(row['id'])}`;
  const rowPath = (row: Rec, verb: string): string =>
    `${sp(asString(row['store_id']))}/actions/${encodeURIComponent(asString(row['id']))}/${verb}`;
  const setText1 = (k: string, v: string): void => setText((prev) => ({ ...prev, [k]: v }));

  /** Live repair completion photo (`9363`). */
  const captureRepair = async (row: Rec): Promise<void> => {
    const k = key(row);
    const rowStore = asString(row['store_id']);
    if (!rowStore || repairBusy) return;
    setRepairBusy(k);
    try {
      const got = await captureAndUploadProof(rowStore, 9363, 's_ch7_action', `Repair proof ${asString(row['title'], 'action item')}`);
      if (got) setRepairPhoto((prev) => ({ ...prev, [k]: got }));
    } catch (err) {
      actions.fail(err);
    } finally {
      setRepairBusy(null);
    }
  };
  const submitRepair = async (row: Rec, version: number): Promise<void> => {
    const k = key(row);
    const photo = repairPhoto[k];
    const rowStore = asString(row['store_id']);
    if (!photo || !rowStore) return;
    try {
      const res = await submitOrQueueFieldMutation(
        'POST',
        rowPath(row, 'proof'),
        { photo_file_id: photo.fileId, expected_version: version },
        { storeId: rowStore, screenId: 's_ch7_action', label: `Repair proof ${asString(row['title'], 'action item')}` },
      );
      setRepairPhoto((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
      setRepairNote(res.queued_offline ? 'Repair proof queued on this device; it syncs when you are online.' : 'Repair proof submitted.');
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load action items.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  const acceptable = rows.filter((r) => {
    const c = asNumber(r['status_code']);
    return c === CH7_ACTION_STATUS.AWAITS_CENTRAL_FM || c === CH7_ACTION_STATUS.AWAITS_SM;
  });

  return (
    <Ch7Frame
      screenId="s_ch7_action"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Naming executors, confirming, reopening or accepting repairs"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      board={
        isDesktop ? (
          <Ch7ActionDesk {...Ch7ActionDeskFixtureProps} state={state} />
        ) : (
          <Ch7Action {...Ch7ActionFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />
      {repairNote ? <p style={MUTED_TEXT} role="status">{repairNote}</p> : null}

      <section style={CARD_STYLE} aria-label="Post go-live action items" data-testid="ch7-action-list">
        <strong style={HEADING_STYLE}>Action items ({rows.length})</strong>
        {!storeId ? <ScopeFilter labels={labels} filter={filter} onChange={setFilter} statuses={ACTION_LABEL} /> : null}
        {rows.length === 0 ? <p style={MUTED_TEXT}>No action items in your scope.</p> : null}
        {rows.map((row) => {
          const k = key(row);
          const code = asNumber(row['status_code']);
          const version = asNumber(row['version'], 1);
          const reason = text[k] ?? '';
          const canAssign = can('ch7.action.executors') && (code === 7101 || code === 7104);
          const canConfirm = can('ch7.action.sm_confirm') && code === 7103;
          const canAccept = can('ch7.action.fmh_accept') && (code === 7105 || code === 7103);
          const canReturn = can('ch7.action.return') && code === 7105;
          const canReopen = can('ch7.action.reopen') && code === 7102;
          const needsReason = reason.trim().length === 0;
          return (
            <div key={k} style={{ ...CARD_STYLE, padding: 'var(--sp-3)' }} data-testid="ch7-action-row">
              <div style={ROW_STYLE}>
                {canAccept ? (
                  <input
                    type="checkbox"
                    aria-label={`Select ${asString(row['title'], 'action item')}`}
                    checked={selected.has(k)}
                    onChange={(e) =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(k);
                        else next.delete(k);
                        return next;
                      })
                    }
                  />
                ) : null}
                <StoreChip text={labelFor(labels, row, null)} />
                <strong style={HEADING_STYLE}>{asString(row['title'], 'Action item')}</strong>
                <span>{statusText(code, ACTION_LABEL, asNullableString(row['status_alias']))}</span>
                <span style={MUTED_TEXT}>Due {asString(row['due_on'], '—')}</span>
                <span style={MUTED_TEXT}>
                  Executor {asNullableString(row['assigned_to_user_id']) ? `#${asString(row['assigned_to_user_id'])}` : 'not named'}
                  {asNullableString(row['promised_visit_at']) ? ` · Promised ${asString(row['promised_visit_at'])}` : ''}
                </span>
                <span style={MUTED_TEXT}>
                  Returns {asNumber(row['return_count'])} · Reopens {asNumber(row['reopen_count'])}
                </span>
                <ExtraFieldsBadges extra={asRecord(row['extra_fields_json'])} />
              </div>
              {!ctx.readOnly && (code === 7101 || code === 7104) ? (
                <div style={ROW_STYLE} data-testid="ch7-action-repair-proof">
                  <Btn
                    label={repairPhoto[k] ? 'Retake repair photo (9363)' : 'Take repair completion photo (9363)'}
                    primary={false}
                    disabled={repairBusy !== null}
                    onClick={() => void captureRepair(row)}
                  />
                  {repairPhoto[k] ? (
                    <>
                      <span style={MUTED_TEXT}>{repairPhoto[k]?.queued ? 'Photo saved on this device.' : 'Photo uploaded.'}</span>
                      <Btn label="Submit repair proof" disabled={false} onClick={() => void submitRepair(row, version)} />
                    </>
                  ) : null}
                </div>
              ) : null}
              {canAssign ? (
                <div style={ROW_STYLE}>
                  <input
                    aria-label="Executor user id"
                    placeholder="Executor user id"
                    value={executor[k] ?? ''}
                    onChange={(e) => setExecutor((prev) => ({ ...prev, [k]: e.target.value }))}
                    style={INPUT_STYLE}
                    inputMode="numeric"
                  />
                  <input
                    type="datetime-local"
                    aria-label="Promised visit time"
                    value={promised[k] ?? ''}
                    onChange={(e) => setPromised((prev) => ({ ...prev, [k]: e.target.value }))}
                    style={INPUT_STYLE}
                  />
                  <Btn
                    label="Name executor"
                    disabled={disabled || !/^\d+$/.test(executor[k] ?? '')}
                    onClick={() => {
                      const promisedIso = istDateInputToUtc(promised[k] ?? '');
                      void actions.run(
                        () =>
                          apiPost(rowPath(row, 'executor'), {
                            assigned_to_user_id: executor[k],
                            ...(promisedIso ? { promised_visit_at: promisedIso } : {}),
                            expected_version: version,
                          }),
                        'Executor named.',
                      );
                    }}
                  />
                </div>
              ) : null}
              {canConfirm || canReturn || canReopen ? (
                <div style={ROW_STYLE}>
                  <input
                    aria-label="Reason"
                    placeholder="Reason (needed to refuse, return or reopen)"
                    value={reason}
                    onChange={(e) => setText1(k, e.target.value)}
                    style={{ ...INPUT_STYLE, minWidth: '260px' }}
                  />
                  {canConfirm ? (
                    <>
                      <Btn
                        label="Confirm fix works"
                        disabled={disabled}
                        onClick={() =>
                          void actions.run(() => apiPost(rowPath(row, 'confirm'), { expected_version: version }), 'Fix confirmed.')
                        }
                      />
                      <Btn
                        label="Refuse fix"
                        primary={false}
                        disabled={disabled || needsReason}
                        onClick={() =>
                          void actions.run(
                            () => apiPost(rowPath(row, 'refuse'), { reason: reason.trim(), expected_version: version }),
                            'Fix refused. Executor must repair again.',
                          )
                        }
                      />
                    </>
                  ) : null}
                  {canReturn ? (
                    <Btn
                      label="Return fix"
                      primary={false}
                      disabled={disabled || needsReason}
                      onClick={() =>
                        void actions.run(
                          () => apiPost(rowPath(row, 'return'), { reason: reason.trim(), expected_version: version }),
                          'Fix returned.',
                        )
                      }
                    />
                  ) : null}
                  {canReopen ? (
                    <Btn
                      label="Reopen closed item"
                      primary={false}
                      disabled={disabled || needsReason}
                      onClick={() =>
                        void actions.run(
                          () => apiPost(rowPath(row, 'reopen'), { reason: reason.trim(), expected_version: version }),
                          'Action item reopened.',
                        )
                      }
                    />
                  ) : null}
                </div>
              ) : null}
              {!ctx.readOnly && asString(row['store_id']) && asString(row['id']) ? (
                <div style={ROW_STYLE}>
                  {/* R09: promote needs trade/component/fault taxonomy, so hand off to the CPO issue form
                      (POST .../actions/:actionId/promote-cpo-issue is submitted from there). */}
                  <Btn
                    label="Promote to CPO Issue"
                    primary={false}
                    testId="ch7-promote-cpo-issue"
                    disabled={!online}
                    onClick={() =>
                      navigate(
                        '/issues/new?storeId=' +
                          encodeURIComponent(asString(row['store_id'])) +
                          '&fromActionId=' +
                          encodeURIComponent(asString(row['id'])),
                      )
                    }
                  />
                </div>
              ) : null}
              {canAccept ? (
                <div style={ROW_STYLE}>
                  <Btn
                    label="Accept this repair"
                    disabled={disabled}
                    onClick={() =>
                      void actions.run(() => apiPost(rowPath(row, 'accept'), { expected_version: version }), 'Repair accepted and closed.')
                    }
                  />
                </div>
              ) : null}
            </div>
          );
        })}
        {can('ch7.action.fmh_accept') && acceptable.length > 0 ? (
          <div style={ROW_STYLE}>
            <Btn
              label={`Accept selected repairs (${selected.size})`}
              disabled={disabled || selected.size === 0}
              onClick={() => {
                const items = acceptable
                  .filter((r) => selected.has(key(r)))
                  .map((r) => ({ action_id: asString(r['id']), expected_version: asNumber(r['version'], 1) }));
                void actions
                  .run(() => apiPost('/fm/actions/accept', { items }), 'Selected repairs accepted.')
                  .then((ok) => {
                    if (ok) setSelected(new Set());
                  });
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        ) : null}
      </section>

      {can('ch7.action.executors') ? (
        <section style={CARD_STYLE} aria-label="Standing executor defaults" data-testid="ch7-action-defaults">
          <strong style={HEADING_STYLE}>Standing executor defaults</strong>
          {(defaults.data?.defaults ?? []).map((d) => (
            <span key={asString(d['id'])} style={{ fontSize: 'var(--ft-2)' }}>
              {asNullableString(d['city_id']) ? `City #${asString(d['city_id'])}` : 'All cities'} · Role{' '}
              {asString(String(asNumber(d['default_executor_role_code'])))}
              {asNullableString(d['default_vendor_company_id']) ? ` · Vendor #${asString(d['default_vendor_company_id'])}` : ''}
            </span>
          ))}
          <div style={ROW_STYLE}>
            <select aria-label="Default executor role" value={defaultRole} onChange={(e) => setDefaultRole(e.target.value)} style={INPUT_STYLE}>
              <option value="9012">City FM</option>
              <option value="9014">Store Manager</option>
              <option value="9021">Site vendor</option>
            </select>
            <Btn
              label="Set all-city default"
              primary={false}
              disabled={disabled}
              onClick={() =>
                void actions.run(
                  () => apiPost('/fm/action-defaults', { city_id: null, default_executor_role_code: Number(defaultRole) }),
                  'Standing default saved.',
                )
              }
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// 4. Ch7EventRoute (`s_ch7_event`, 7.C / 7.D / 7.E)
// ---------------------------------------------------------------------------

export function Ch7EventRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, eventId, online, isDesktop, me, authLoading, labels, can } = ctx;
  const base = storeId && eventId ? `${sp(storeId)}/upkeep-events/${encodeURIComponent(eventId)}` : null;
  const read = useCh7Read<Rec>(base, storeId);
  const actions = useCh7Actions(online, read.reload);
  const [paintChoice, setPaintChoice] = React.useState<'9614' | '9615'>('9614');
  const [severity, setSeverity] = React.useState<string>('9512');
  const [note, setNote] = React.useState<string>('');

  const ev = read.data;
  const kind = asNumber(ev?.['event_kind_code']);
  const statusCode = asNumber(ev?.['status_code']);
  const version = asNumber(ev?.['version'], 1);
  const photos = asArray<Rec>(ev?.['photos']);
  const isPaint = kind === 9620;
  const isPest = kind === 9630 || kind === 9635;
  const open = statusCode === CH7_EVENT_STATUS.DUE;
  const state = deriveBoardState(online, read.error ?? actions.error, read.data === null && !read.loading);
  const disabled = !online || actions.busy;

  const [slotBusy, setSlotBusy] = React.useState<number | null>(null);
  const [fieldNote, setFieldNote] = React.useState<string | null>(null);
  const slots: ReadonlyArray<{ readonly code: 9381 | 9382 | 9383 | 9384; readonly label: string }> =
    kind === 9610
      ? [
          { code: 9381, label: 'Before photo' },
          { code: 9382, label: 'After photo' },
        ]
      : kind === 9620
        ? [{ code: 9383, label: 'Paint shade photo' }]
        : isPest
          ? [{ code: 9384, label: 'Pest report photo' }]
          : [];

  /** Live camera capture into an upkeep slot (`9364` + slot `9381`-`9384`), queued offline. */
  const handleSlotCapture = async (slot: 9381 | 9382 | 9383 | 9384, label: string): Promise<void> => {
    if (!storeId || !base || slotBusy !== null) return;
    setSlotBusy(slot);
    try {
      const got = await captureAndUploadProof(storeId, CH7_ARTIFACT_KIND.EVENT_PROOF, 's_ch7_event', `Upkeep ${label}`, slot);
      if (!got) return;
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/photos`,
        { file_id: got.fileId, photo_slot_code: slot },
        { storeId, screenId: 's_ch7_event', label: `Upkeep ${label}` },
      );
      setFieldNote(res.queued_offline || got.queued ? `${label} queued on this device; it syncs when you are online.` : `${label} saved.`);
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    } finally {
      setSlotBusy(null);
    }
  };

  /** Pest certificate may be a PDF: file input is the one allowed gallery path (`data-allow-gallery`). */
  const handlePestFile = async (file: File): Promise<void> => {
    if (!storeId || !base) return;
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: CH7_ARTIFACT_KIND.EVENT_PROOF,
          photo_slot_code: 9384,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        {},
        { allowOfflineQueue: true, screenId: 's_ch7_event', label: 'Upkeep pest certificate' },
      );
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/photos`,
        { file_id: done.file_id, photo_slot_code: 9384 },
        { storeId, screenId: 's_ch7_event', label: 'Upkeep pest certificate' },
      );
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    }
  };

  const completeEvent = async (): Promise<void> => {
    if (!base || !storeId || actions.busy) return;
    try {
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/transitions`,
        {
          to_code: 7202,
          expected_version: version,
          ...(isPaint
            ? {
                paint_choice_code: Number(paintChoice),
                ...(paintChoice === '9615' ? { severity_code: Number(severity) } : {}),
              }
            : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
        { storeId, screenId: 's_ch7_event', label: `Upkeep ${EVENT_KIND_LABEL[kind] ?? 'event'} complete` },
      );
      setFieldNote(res.queued_offline ? 'Completion queued on this device; it syncs when you are online.' : 'Event marked done.');
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load this upkeep event.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch7Frame
      screenId="s_ch7_event"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Confirming proof, paint result or pest booking"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      stageData={ev}
      board={
        isDesktop ? (
          <Ch7EventDesk {...Ch7EventDeskFixtureProps} state={state} />
        ) : (
          <Ch7Event {...Ch7EventFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {ev ? (
        <section style={CARD_STYLE} aria-label="Upkeep event" data-testid="ch7-event-summary">
          <div style={ROW_STYLE}>
            <StoreChip text={labelFor(labels, ev, storeId)} />
            <strong style={HEADING_STYLE}>{EVENT_KIND_LABEL[kind] ?? `Event ${kind}`}</strong>
            <span>{statusCode === CH7_EVENT_STATUS.DONE ? 'Marked done' : statusCode === CH7_EVENT_STATUS.CANCELLED ? 'Cancelled (store closed)' : 'Due'}</span>
          </div>
          <span style={MUTED_TEXT}>
            Due {asString(ev['due_on'], '—')} · Completed {asString(ev['completed_on'], '—')} · Occurrence {asNumber(ev['occurrence_no'], 1)}
          </span>
          {kind === 9635 ? (
            <span style={MUTED_TEXT}>Optional 90-day pest service: {asBoolean(ev['opt_in_booked']) ? 'Booked' : 'Not booked'}</span>
          ) : null}
          {isPaint && asNumber(ev['paint_choice_code']) ? (
            <span style={MUTED_TEXT}>Paint result: {asNumber(ev['paint_choice_code']) === 9615 ? 'Repaint needed' : 'OK'}</span>
          ) : null}
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="Event photos">
        <strong style={HEADING_STYLE}>Photos ({photos.length})</strong>
        {photos.map((p) => (
          <span key={asString(p['file_id'])} style={{ fontSize: 'var(--ft-2)' }}>
            Slot {asNumber(p['photo_slot_code'])} · {asNumber(p['capture_source_code']) === 9301 ? 'Live camera' : 'Uploaded file'}
          </span>
        ))}
        {open && can('ch7.event.photo') && slots.length > 0 ? (
          <div style={ROW_STYLE} data-testid="ch7-event-slots">
            {slots.map((sl) => (
              <Btn
                key={sl.code}
                label={`Take live ${sl.label.toLowerCase()} (${sl.code})`}
                primary={false}
                disabled={slotBusy !== null}
                testId={`ch7-event-slot-${sl.code}`}
                onClick={() => void handleSlotCapture(sl.code, sl.label)}
              />
            ))}
          </div>
        ) : null}
        {isPest && open && can('ch7.event.photo') ? (
          <div style={ROW_STYLE}>
            <input
              type="file"
              accept=".pdf,image/*"
              aria-label="Pest control report"
              data-allow-gallery="true"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePestFile(file);
              }}
            />
          </div>
        ) : null}
        {fieldNote ? <span style={MUTED_TEXT} role="status">{fieldNote}</span> : null}
      </section>

      {kind === 9635 && open && can('ch7.event.pest_cityfm') ? (
        <section style={CARD_STYLE} aria-label="Book optional pest service">
          <div style={ROW_STYLE}>
            <Btn
              label="Book 90-day pest service"
              disabled={disabled || !base}
              onClick={() => {
                if (!base) return;
                void actions.run(() => apiPost(`${base}/book`, { opt_in_booked: true, expected_version: version }), 'Pest service booked.');
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}

      {open && can('ch7.event.complete') ? (
        <section style={CARD_STYLE} aria-label="Confirm event">
          {isPaint ? (
            <div style={ROW_STYLE}>
              <Field label="Paint result">
                <select value={paintChoice} onChange={(e) => setPaintChoice(e.target.value === '9615' ? '9615' : '9614')} style={INPUT_STYLE}>
                  <option value="9614">OK</option>
                  <option value="9615">Repaint needed (opens a 7-day action item)</option>
                </select>
              </Field>
              {paintChoice === '9615' ? (
                <Field label="Severity">
                  <select value={severity} onChange={(e) => setSeverity(e.target.value)} style={INPUT_STYLE}>
                    <option value="9511">9511</option>
                    <option value="9512">9512</option>
                    <option value="9513">9513</option>
                    <option value="9514">9514</option>
                  </select>
                </Field>
              ) : null}
            </div>
          ) : null}
          <Field label="Note">
            <input value={note} onChange={(e) => setNote(e.target.value)} style={INPUT_STYLE} maxLength={2000} />
          </Field>
          <div style={ROW_STYLE}>
            <Btn
              label={isPaint ? 'Submit paint result' : 'Confirm proof'}
              disabled={actions.busy || !base}
              onClick={() => void completeEvent()}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// 5. Ch7ServiceRoute (`s_ch7_service`, 7.F)
// ---------------------------------------------------------------------------

export function Ch7ServiceRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, reminderId, online, isDesktop, me, authLoading, labels, can } = ctx;
  const read = useCh7Read<{ readonly reminders: readonly Rec[] }>(storeId ? `${sp(storeId)}/service-reminders` : null, storeId);
  const actions = useCh7Actions(online, read.reload);
  const [serviceDate, setServiceDate] = React.useState<string>('');
  const [note, setNote] = React.useState<string>('');
  const [evidenceKind, setEvidenceKind] = React.useState<string>('9688');
  const [evidenceReason, setEvidenceReason] = React.useState<string>('');
  const [evidenceFileId, setEvidenceFileId] = React.useState<string | null>(null);

  const reminders = read.data?.reminders ?? [];
  const reminder = reminders.find((r) => asString(r['id']) === reminderId) ?? null;
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && reminder === null);
  const disabled = !online || actions.busy;
  const canDone = can('ch7.service.done');
  const evidenceNeedsReason = evidenceFileId !== null && evidenceReason.trim().length === 0;
  const kind = asNumber(reminder?.['service_kind_code']);

  const handleFile = async (file: File): Promise<void> => {
    if (!online || !storeId) return;
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH7_ARTIFACT_KIND.SERVICE_PROOF,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setEvidenceFileId(done.file_id);
    } catch (err) {
      actions.fail(err);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load service reminders.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch7Frame
      screenId="s_ch7_service"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Marking a service done"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      board={
        isDesktop ? (
          <Ch7ServiceDesk {...Ch7ServiceDeskFixtureProps} state={state} />
        ) : (
          <Ch7Service {...Ch7ServiceFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      <section style={CARD_STYLE} aria-label="Service reminders" data-testid="ch7-service-list">
        <strong style={HEADING_STYLE}>Service reminders ({reminders.length})</strong>
        {reminders.map((r) => {
          const current = asString(r['id']) === reminderId;
          return (
            <div key={asString(r['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
              <StoreChip text={labelFor(labels, r, storeId)} />
              <strong style={current ? HEADING_STYLE : undefined}>
                {SERVICE_KIND_LABEL[asNumber(r['service_kind_code'])] ?? `Service ${asNumber(r['service_kind_code'])}`}
              </strong>
              <span>Last serviced {asString(r['last_serviced_on'], 'never')}</span>
              <span>Next due {asString(r['next_due_on'], '—')}</span>
              {storeId && !current ? (
                <Link to={`${sp(storeId)}/services/${encodeURIComponent(asString(r['id']))}`}>Open</Link>
              ) : null}
            </div>
          );
        })}
      </section>

      {reminder && canDone ? (
        <section style={CARD_STYLE} aria-label="Mark service done" data-testid="ch7-service-done">
          <strong style={HEADING_STYLE}>Mark done: {SERVICE_KIND_LABEL[kind] ?? `Service ${kind}`}</strong>
          <p style={MUTED_TEXT}>Mark done needs a live connection. Optional evidence below uploads now; the phone app queues it offline (DM-W19).</p>
          <div style={ROW_STYLE}>
            <Field label="Service date">
              <input type="date" value={serviceDate} onChange={(e) => setServiceDate(e.target.value)} style={INPUT_STYLE} />
            </Field>
            <Field label="Note">
              <input value={note} onChange={(e) => setNote(e.target.value)} style={INPUT_STYLE} maxLength={2000} />
            </Field>
          </div>
          <div style={ROW_STYLE}>
            <input
              type="file"
              accept=".pdf,image/*"
              aria-label="Service evidence"
              disabled={disabled}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            {evidenceFileId ? (
              <>
                <select value={evidenceKind} onChange={(e) => setEvidenceKind(e.target.value)} style={INPUT_STYLE} aria-label="Evidence kind">
                  {CONTROL_EVIDENCE_OPTIONS.map((o) => (
                    <option key={o.code} value={String(o.code)}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Control this evidence supports"
                  placeholder="Which safety, warranty or money control"
                  value={evidenceReason}
                  onChange={(e) => setEvidenceReason(e.target.value)}
                  style={{ ...INPUT_STYLE, minWidth: '240px' }}
                  maxLength={500}
                />
              </>
            ) : null}
          </div>
          <div style={ROW_STYLE}>
            <Btn
              label="Mark done"
              disabled={disabled || !ISO_DATE_RE.test(serviceDate) || evidenceNeedsReason || !storeId}
              onClick={() => {
                if (!storeId || !reminder) return;
                void actions
                  .run(
                    () =>
                      apiPost(`${sp(storeId)}/service-reminders/${encodeURIComponent(asString(reminder['id']))}/mark-done`, {
                        service_date: serviceDate,
                        expected_version: asNumber(reminder['version'], 1),
                        ...(note.trim() ? { note: note.trim() } : {}),
                        ...(evidenceFileId
                          ? {
                              evidence_file_id: evidenceFileId,
                              control_evidence_kind_code: Number(evidenceKind),
                              control_evidence_reason: evidenceReason.trim(),
                            }
                          : {}),
                      }),
                    'Service marked done. Next due date advanced.',
                  )
                  .then((ok) => {
                    if (ok) {
                      setEvidenceFileId(null);
                      setEvidenceReason('');
                      setNote('');
                    }
                  });
              }}
            />
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// Asset modification shared pieces (7.H)
// ---------------------------------------------------------------------------

function ModSummary({
  mod,
  label,
  commercialAllowed,
}: {
  readonly mod: Rec;
  readonly label: string;
  readonly commercialAllowed: boolean;
}): React.ReactElement {
  const code = asNumber(mod['status_code']);
  const estimate = asRecord(mod['estimate']);
  const versionNo = asNumber(mod['current_estimate_version_no']);
  const points = asArray<Rec>(mod['revision_points']);
  return (
    <section style={CARD_STYLE} aria-label="Modification summary" data-testid="ch7-mod-summary">
      <div style={ROW_STYLE}>
        <StoreChip text={label} />
        <strong style={HEADING_STYLE}>{asString(mod['title'], `Modification #${asString(mod['id'])}`)}</strong>
        <span>{statusText(code, MOD_LABEL, asNullableString(mod['status_alias']))}</span>
      </div>
      <span style={MUTED_TEXT}>
        Version {asNumber(mod['version'], 1)} · Estimate v{versionNo}
        {commercialAllowed && estimate
          ? ` · ${formatInrPaise(asNumber(estimate['pre_tax_amount_paise']))} pre-tax + ${formatInrPaise(asNumber(estimate['tax_paise']))} tax`
          : ''}
      </span>
      {!commercialAllowed ? <span style={MUTED_TEXT}>{CH7_COMMERCIAL_HIDDEN_COPY}</span> : null}
      {points.map((p) => (
        <span key={asString(p['id'])} style={{ fontSize: 'var(--ft-2)' }}>
          Point ({asString(p['part_ref'], 'scope')}): {asString(p['point_text'])}
          {asNullableString(p['reply_text']) ? ` → Reply: ${asString(p['reply_text'])}` : ' → Not answered'}
        </span>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 6. Ch7ModRequestRoute (`s_ch7_mod_request`, 7.H)
// ---------------------------------------------------------------------------

export function Ch7ModRequestRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, modId, online, isDesktop, me, authLoading, labels, commercialAllowed, can } = ctx;
  const navigate = useNavigate();
  const base = storeId && modId ? `${sp(storeId)}/modifications/${encodeURIComponent(modId)}` : null;
  const read = useCh7Read<Rec>(base, storeId);
  const actions = useCh7Actions(online, read.reload);
  const [kind, setKind] = React.useState<string>('9631');
  const [urgent, setUrgent] = React.useState<boolean>(false);
  const [title, setTitle] = React.useState<string>('');
  const [justification, setJustification] = React.useState<string>('');
  const [reason, setReason] = React.useState<string>('');
  const [noCommitment, setNoCommitment] = React.useState<boolean>(false);
  const [replies, setReplies] = React.useState<Record<string, string>>({});
  const [outcome, setOutcome] = React.useState<string>('9687');
  const [linkedAssets, setLinkedAssets] = React.useState<string>('');
  const [estimateRupees, setEstimateRupees] = React.useState<string>('');
  const [taxRupees, setTaxRupees] = React.useState<string>('');
  const [decisionNote, setDecisionNote] = React.useState<string>('');
  const [execPhoto, setExecPhoto] = React.useState<{ fileId: string; queued: boolean } | null>(null);
  const [execNote, setExecNote] = React.useState<string>('');
  const [execBusy, setExecBusy] = React.useState<boolean>(false);
  const [execStatus, setExecStatus] = React.useState<string | null>(null);

  const mod = read.data;
  const statusCode = asNumber(mod?.['status_code']);
  const version = asNumber(mod?.['version'], 1);
  const points = asArray<Rec>(mod?.['revision_points']).filter((p) => asNullableString(p['reply_text']) === null);
  const state = deriveBoardState(online, read.error ?? actions.error, false);
  const disabled = !online || actions.busy;
  const prePaise = parseRupeesToPaise(estimateRupees);
  const taxPaise = taxRupees.trim() === '' ? 0 : parseRupeesToPaise(taxRupees);
  const linkedIds = linkedAssets.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  const linkedOk = linkedIds.every((s) => /^\d+$/.test(s));
  const needsLinked = outcome === '9685' || outcome === '9686';
  const preExecution =
    statusCode === 7310 || statusCode === 7320 || statusCode === 7330 || statusCode === 7340;
  const canWithdraw = can('ch7.mod.withdraw') && (preExecution || statusCode === 7350);
  const commitmentUncertain = !noCommitment;

  /** Live execution proof photo (`9363`). */
  const captureExecProof = async (): Promise<void> => {
    if (!storeId || execBusy) return;
    setExecBusy(true);
    try {
      setExecPhoto(await captureAndUploadProof(storeId, CH7_ARTIFACT_KIND.ACTION_PROOF, 's_ch7_mod_request', 'Modification execution proof'));
    } catch (err) {
      actions.fail(err);
    } finally {
      setExecBusy(false);
    }
  };
  const submitExecution = async (): Promise<void> => {
    if (!base || !storeId || (!execPhoto && !outcome) || actions.busy) return;
    try {
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/execution`,
        {
          expected_version: version,
          asset_outcome_code: Number(outcome),
          ...(execPhoto ? { proof_file_id: execPhoto.fileId } : {}),
          ...(needsLinked ? { linked_asset_ids: linkedIds } : {}),
        },
        { storeId, screenId: 's_ch7_mod_request', label: `Modification execution${execNote.trim() ? `: ${execNote.trim().slice(0, 60)}` : ''}` },
      );
      setExecPhoto(null);
      setExecNote('');
      setExecStatus(res.queued_offline ? 'Execution proof queued on this device; it syncs when you are online.' : 'Execution recorded.');
      if (!res.queued_offline) read.reload();
    } catch (err) {
      actions.fail(err);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load this modification.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  const submitNew = (): void => {
    if (!storeId) return;
    void actions
      .run(
        async () => {
          const res = await apiPost<Rec>(`${sp(storeId)}/modifications`, {
            kind_code: Number(kind),
            urgency_code: urgent ? 9682 : 9681,
            title: title.trim(),
            justification: justification.trim(),
          });
          const created = asNullableString(asRecord(res.data)?.['id']);
          if (created) void navigate(`${sp(storeId)}/modifications/${encodeURIComponent(created)}`);
        },
        'Modification requested. PM will price an estimate.',
      );
  };

  return (
    <Ch7Frame
      screenId="s_ch7_mod_request"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Cost decisions, withdrawals and work-owner changes"
      me={me}
      authLoading={authLoading}
      commercial={false}
      readOnly={ctx.readOnly}
      stageData={mod}
      board={
        isDesktop ? (
          <Ch7ModRequestDesk {...Ch7ModRequestDeskFixtureProps} state={state} />
        ) : (
          <Ch7ModRequest {...Ch7ModRequestFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {!modId ? (
        can('ch7.mod.submit') ? (
          <section style={CARD_STYLE} aria-label="New modification request" data-testid="ch7-mod-new">
            <strong style={HEADING_STYLE}>Request an asset modification</strong>
            {storeId ? <StoreChip text={labelFor(labels, null, storeId)} /> : null}
            <div style={ROW_STYLE}>
              <Field label="Kind">
                <select value={kind} onChange={(e) => setKind(e.target.value)} style={INPUT_STYLE}>
                  {MOD_KIND_OPTIONS.map((o) => (
                    <option key={o.code} value={String(o.code)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <label style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
                Urgent / safety modification
              </label>
            </div>
            <Field label="Title">
              <input value={title} onChange={(e) => setTitle(e.target.value)} style={INPUT_STYLE} maxLength={200} />
            </Field>
            <Field label="Justification">
              <textarea value={justification} onChange={(e) => setJustification(e.target.value)} rows={3} style={INPUT_STYLE} />
            </Field>
            <div style={ROW_STYLE}>
              <Btn
                label="Submit modification"
                disabled={disabled || title.trim().length === 0 || justification.trim().length === 0 || !storeId}
                onClick={submitNew}
              />
              <OnlineOnlyHint online={online} />
            </div>
          </section>
        ) : (
          <p style={MUTED_TEXT} data-testid="ch7-mod-no-submit">
            Your role cannot submit asset modifications.
          </p>
        )
      ) : mod ? (
        <>
          <ModSummary mod={mod} label={labelFor(labels, mod, storeId)} commercialAllowed={commercialAllowed} />

          {storeId && modId ? (
            <Link to={`${sp(storeId)}/modifications/${encodeURIComponent(modId)}/review`} style={{ fontSize: 'var(--ft-2)' }}>
              Open scope review
            </Link>
          ) : null}

          {statusCode === CH7_MOD_STATUS.REVISION && points.length > 0 && can('ch7.mod.resubmit') ? (
            <section style={CARD_STYLE} aria-label="Answer revision points">
              <strong style={HEADING_STYLE}>Answer every revision point</strong>
              {points.map((p) => {
                const pid = asString(p['id']);
                return (
                  <Field key={pid} label={asString(p['point_text'])}>
                    <input
                      value={replies[pid] ?? ''}
                      onChange={(e) => setReplies((prev) => ({ ...prev, [pid]: e.target.value }))}
                      style={INPUT_STYLE}
                    />
                  </Field>
                );
              })}
              <div style={ROW_STYLE}>
                <Btn
                  label="Answer and resubmit"
                  disabled={disabled || !base || points.some((p) => (replies[asString(p['id'])] ?? '').trim().length === 0)}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () =>
                        apiPost(`${base}/answers`, {
                          expected_version: version,
                          replies: points.map((p) => ({
                            revision_point_id: asString(p['id']),
                            reply_text: (replies[asString(p['id'])] ?? '').trim(),
                          })),
                        }),
                      'Answers sent for re-review.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {commercialAllowed && can('ch7.mod.estimate') && (statusCode === 7310 || statusCode === 7330) ? (
            <section style={CARD_STYLE} aria-label="Prepare estimate" data-testid="ch7-mod-estimate">
              <strong style={HEADING_STYLE}>Prepare estimate (pre-tax, rupees)</strong>
              <div style={ROW_STYLE}>
                <Field label="Pre-tax amount (₹)">
                  <input value={estimateRupees} onChange={(e) => setEstimateRupees(e.target.value)} style={INPUT_STYLE} inputMode="decimal" />
                </Field>
                <Field label="Tax (₹)">
                  <input value={taxRupees} onChange={(e) => setTaxRupees(e.target.value)} style={INPUT_STYLE} inputMode="decimal" />
                </Field>
                <Btn
                  label="Submit estimate"
                  disabled={disabled || prePaise === null || taxPaise === null || !base}
                  onClick={() => {
                    if (!base || prePaise === null || taxPaise === null) return;
                    void actions.run(
                      () => apiPost(`${base}/estimate`, { pre_tax_amount_paise: prePaise, tax_paise: taxPaise, expected_version: version }),
                      'Estimate submitted for scope and cost review.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {commercialAllowed && can('ch7.mod.cost_decide') && statusCode === CH7_MOD_STATUS.IN_REVIEW ? (
            <section style={CARD_STYLE} aria-label="Cost decision" data-testid="ch7-mod-cost-decision">
              <strong style={HEADING_STYLE}>Cost decision</strong>
              <Field label="Point to fix (needed to return)">
                <input value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} style={INPUT_STYLE} />
              </Field>
              <div style={ROW_STYLE}>
                <Btn
                  label="Approve cost"
                  disabled={disabled || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(() => apiPost(`${base}/cost-decision`, { decision: 'approve', expected_version: version }), 'Cost approved.');
                  }}
                />
                <Btn
                  label="Return cost"
                  primary={false}
                  disabled={disabled || decisionNote.trim().length === 0 || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () => apiPost(`${base}/cost-decision`, { decision: 'return', point_text: decisionNote.trim(), expected_version: version }),
                      'Cost returned with a point.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {(statusCode === CH7_MOD_STATUS.APPROVED || statusCode === CH7_MOD_STATUS.PARTIAL) && can('ch7.mod.execution') ? (
            <section style={CARD_STYLE} aria-label="Record execution" data-testid="ch7-mod-execution">
              <strong style={HEADING_STYLE}>Record register outcome</strong>
              <p style={MUTED_TEXT}>Execution proof photos are live camera captures; they queue on this device when offline (DM-W309).</p>
              <div style={ROW_STYLE}>
                <Btn
                  label={execPhoto ? 'Retake execution proof (9363)' : 'Take live execution proof (9363)'}
                  primary={false}
                  disabled={execBusy}
                  testId="ch7-mod-exec-photo"
                  onClick={() => void captureExecProof()}
                />
                {execPhoto ? <span style={MUTED_TEXT}>{execPhoto.queued ? 'Photo saved on this device.' : 'Photo uploaded.'}</span> : null}
              </div>
              <Field label="Completion note (kept with the queued entry)">
                <input value={execNote} onChange={(e) => setExecNote(e.target.value)} style={INPUT_STYLE} maxLength={200} />
              </Field>
              {execStatus ? <span style={MUTED_TEXT} role="status">{execStatus}</span> : null}
              <div style={ROW_STYLE}>
                <Field label="Asset outcome">
                  <select value={outcome} onChange={(e) => setOutcome(e.target.value)} style={INPUT_STYLE}>
                    {ASSET_OUTCOME_OPTIONS.map((o) => (
                      <option key={o.code} value={String(o.code)}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
                {needsLinked ? (
                  <Field label="Linked asset ids (comma separated)">
                    <input value={linkedAssets} onChange={(e) => setLinkedAssets(e.target.value)} style={INPUT_STYLE} />
                  </Field>
                ) : null}
                <Btn
                  label={execPhoto ? 'Submit proof and outcome' : 'Save outcome'}
                  disabled={actions.busy || !base || (needsLinked && (linkedIds.length === 0 || !linkedOk))}
                  testId="ch7-mod-exec-submit"
                  onClick={() => void submitExecution()}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {(statusCode === CH7_MOD_STATUS.PARTIAL || statusCode === CH7_MOD_STATUS.COMPLETE) && can('ch7.mod.return_execution') ? (
            <section style={CARD_STYLE} aria-label="Return deficient execution">
              <Field label="Reason for returning execution">
                <input value={reason} onChange={(e) => setReason(e.target.value)} style={INPUT_STYLE} />
              </Field>
              <div style={ROW_STYLE}>
                <Btn
                  label="Return deficient execution"
                  primary={false}
                  disabled={disabled || reason.trim().length === 0 || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () => apiPost(`${base}/return-execution`, { reason: reason.trim(), expected_version: version }),
                      'Execution returned.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {canWithdraw ? (
            <section style={CARD_STYLE} aria-label="Withdraw or request cancellation" data-testid="ch7-mod-withdraw">
              <Field label="Reason">
                <input value={reason} onChange={(e) => setReason(e.target.value)} style={INPUT_STYLE} />
              </Field>
              <label style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                <input type="checkbox" checked={noCommitment} onChange={(e) => setNoCommitment(e.target.checked)} />
                I confirm no execution, PO or payment commitment exists
              </label>
              <div style={ROW_STYLE}>
                <Btn
                  label="Withdraw"
                  primary={false}
                  disabled={disabled || reason.trim().length === 0 || !noCommitment || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () => apiPost(`${base}/withdraw`, { reason: reason.trim(), no_commitment_confirmed: true, expected_version: version }),
                      'Modification withdrawn.',
                    );
                  }}
                />
                <Btn
                  label="Request cancellation (commitment exists or unsure)"
                  primary={false}
                  disabled={disabled || reason.trim().length === 0 || !commitmentUncertain || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () => apiPost(`${base}/request-cancellation`, { reason: reason.trim(), expected_version: version }),
                      'Cancellation sent to Project Head.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// 7. Ch7ModReviewRoute (`s_ch7_mod_review`, 7.H) — Project Head scope + cancellation decisions
// ---------------------------------------------------------------------------

export function Ch7ModReviewRoute(): React.ReactElement {
  const ctx = useCh7Route();
  const { storeId, modId, online, isDesktop, me, authLoading, labels, commercialAllowed, can } = ctx;
  const base = storeId && modId ? `${sp(storeId)}/modifications/${encodeURIComponent(modId)}` : null;
  const read = useCh7Read<Rec>(base ? `${base}/review` : null, storeId);
  const actions = useCh7Actions(online, read.reload);
  const [pointText, setPointText] = React.useState<string>('');
  const [direction, setDirection] = React.useState<string>('');

  const mod = read.data;
  const statusCode = asNumber(mod?.['status_code']);
  const version = asNumber(mod?.['version'], 1);
  const state = deriveBoardState(online, read.error ?? actions.error, read.data === null && !read.loading);
  const disabled = !online || actions.busy;
  const canScope = can('ch7.mod.scope_decide') && statusCode === CH7_MOD_STATUS.IN_REVIEW;
  const canCancel = can('ch7.mod.cancel_approve') && statusCode === CH7_MOD_STATUS.CANCEL_PENDING;
  const approvals = asArray<Rec>(mod?.['approvals']);

  const errorText = read.error
    ? describeError(read.error, 'Could not load this modification.')
    : actions.error
      ? describeError(actions.error, 'Could not record this decision.')
      : null;

  return (
    <Ch7Frame
      screenId="s_ch7_mod_review"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Project Head decisions"
      me={me}
      authLoading={authLoading}
      // `DM-W307`: the compiled review board carries static estimate rupee markup; mounted only when commercial.
      commercial={true}
      readOnly={ctx.readOnly}
      stageData={mod}
      board={
        isDesktop ? (
          <Ch7ModReviewDesk {...Ch7ModReviewDeskFixtureProps} state={state} />
        ) : (
          <Ch7ModReview {...Ch7ModReviewFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {mod ? (
        <>
          <ModSummary mod={mod} label={labelFor(labels, mod, storeId)} commercialAllowed={commercialAllowed} />

          {approvals.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Approval turns">
              <strong style={HEADING_STYLE}>Approvals</strong>
              {approvals.map((a, i) => (
                <span key={`${asNumber(a['cycle_kind_code'])}-${asNumber(a['sequence_order'])}-${i}`} style={{ fontSize: 'var(--ft-2)' }}>
                  Cycle {asNumber(a['cycle_kind_code'])} · Role {asNumber(a['approver_role_code'])} · Turn {asNumber(a['sequence_order'])} · Status{' '}
                  {asNumber(a['status_code'])}
                </span>
              ))}
            </section>
          ) : null}

          {canScope ? (
            <section style={CARD_STYLE} aria-label="Scope decision" data-testid="ch7-mod-scope-decision">
              <strong style={HEADING_STYLE}>Scope decision</strong>
              <Field label="Revision point (needed to request a revision)">
                <input value={pointText} onChange={(e) => setPointText(e.target.value)} style={INPUT_STYLE} />
              </Field>
              <Field label="Direction after 2 revisions (optional)">
                <input value={direction} onChange={(e) => setDirection(e.target.value)} style={INPUT_STYLE} />
              </Field>
              <div style={ROW_STYLE}>
                <Btn
                  label="Approve scope"
                  disabled={disabled || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () =>
                        apiPost(`${base}/scope-decision`, {
                          decision: 'approve',
                          expected_version: version,
                          ...(direction.trim() ? { direction_note: direction.trim() } : {}),
                        }),
                      'Scope approved.',
                    );
                  }}
                />
                <Btn
                  label="Request revision"
                  primary={false}
                  disabled={disabled || pointText.trim().length === 0 || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () =>
                        apiPost(`${base}/scope-decision`, {
                          decision: 'return',
                          point_text: pointText.trim(),
                          expected_version: version,
                          ...(direction.trim() ? { direction_note: direction.trim() } : {}),
                        }),
                      'Revision requested.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}

          {canCancel ? (
            <section style={CARD_STYLE} aria-label="Cancellation decision" data-testid="ch7-mod-cancel-decision">
              <strong style={HEADING_STYLE}>Cancellation with commitments</strong>
              <p style={MUTED_TEXT}>Approving preserves work and commercial recovery records (G-ch7-21).</p>
              <div style={ROW_STYLE}>
                <Btn
                  label="Approve cancellation"
                  disabled={disabled || !base}
                  onClick={() => {
                    if (!base) return;
                    void actions.run(
                      () => apiPost(`${base}/cancellation-decision`, { decision: 'approve', expected_version: version }),
                      'Cancellation approved.',
                    );
                  }}
                />
                <OnlineOnlyHint online={online} />
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </Ch7Frame>
  );
}

// ---------------------------------------------------------------------------
// Route manifest (consumed by the parent orchestrator's router wiring)
// ---------------------------------------------------------------------------

export interface Ch7WebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly Component: React.ComponentType;
}

export const CH7_WEB_ROUTE_MANIFEST: readonly Ch7WebRouteManifestEntry[] = [
  { screenId: 's_ch7_visit_checklist', path: '/stores/:storeId/visits/:visitId', Component: Ch7VisitChecklistRoute },
  { screenId: 's_ch7_visit_review', path: '/visits', Component: Ch7VisitReviewRoute },
  { screenId: 's_ch7_visit_review', path: '/stores/:storeId/visits/:visitId/record', Component: Ch7VisitReviewRoute },
  { screenId: 's_ch7_action', path: '/fm/actions', Component: Ch7ActionRoute },
  { screenId: 's_ch7_action', path: '/stores/:storeId/actions', Component: Ch7ActionRoute },
  { screenId: 's_ch7_event', path: '/stores/:storeId/events/:eventId', Component: Ch7EventRoute },
  { screenId: 's_ch7_service', path: '/stores/:storeId/services/:reminderId', Component: Ch7ServiceRoute },
  { screenId: 's_ch7_mod_request', path: '/stores/:storeId/modifications/new', Component: Ch7ModRequestRoute },
  { screenId: 's_ch7_mod_request', path: '/stores/:storeId/modifications/:modId', Component: Ch7ModRequestRoute },
  { screenId: 's_ch7_mod_review', path: '/stores/:storeId/modifications/:modId/review', Component: Ch7ModReviewRoute },
] as const;
