// rigor: small (leaf worker under repo-root .rigor.md)
// Shared helpers, frame, navigation strip, StageLine & RulesDrawer composition,
// dynamic `extra_fields_json` column helpers (`DM-W458`, `DM-W459`), ServiceHub 16-day / hold-point
// constants (`DM-W446`, `DM-W447`), and `.dc.html` link resolver for Slice `008-tvastra-ch4`.

import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  OCC_HOLD_POINT_DAYS,
  OCC_MAX_SCHEDULE_DAY,
  PROJECT_TYPE,
  STORE_STATUS,
  indiaDateFromInstant,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
} from '@tvastar/core';
import { hasAllowedScreen, type AuthMePayload } from '../../api/client';
import { collectDynamicExtraColumns } from '../../components/ParseReviewPane';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell } from '../shell';

// ---------------------------------------------------------------------------
// Chapter 4 Canonical Constants (`24-ch4.md` §1–§9)
// ---------------------------------------------------------------------------

export const CH4_OCC_PROJECT_TYPE = PROJECT_TYPE.NEW_STORE_BUILDOUT; // 9736
export const CH4_OCC_MAX_DAYS = OCC_MAX_SCHEDULE_DAY; // 16 (DM-W446)
export const CH4_OCC_HOLD_POINT_DAYS: readonly number[] = OCC_HOLD_POINT_DAYS; // [1, 6, 12, 14, 16] (DM-W447)

/** Quality hold-point metadata (ServiceHub baseline days from DM-W447; non-ServiceHub reads server template baseline_day). */
export const CH4_QUALITY_STAGE_META: ReadonlyArray<{
  readonly stageNo: 1 | 2 | 3 | 4 | 5;
  readonly stepKey: string;
  readonly occBaselineDay: number;
  readonly title: string;
  readonly signersHint: string;
}> = [
  {
    stageNo: 1,
    stepKey: '4.B',
    occBaselineDay: 1,
    title: 'Site start',
    signersHint: 'PM + Main contractor (9101)',
  },
  {
    stageNo: 2,
    stepKey: '4.F',
    occBaselineDay: 6,
    title: 'First fix (Hold point 1)',
    signersHint: 'PM + Main contractor (9101) + CCTV (9102) + AC (9103)',
  },
  {
    stageNo: 3,
    stepKey: '4.G',
    occBaselineDay: 12,
    title: 'Finishes (Hold point 2)',
    signersHint: 'PM + Main contractor (9101) vs approved 3D & GFC',
  },
  {
    stageNo: 4,
    stepKey: '4.H',
    occBaselineDay: 14,
    title: 'Services & testing, joint snag walk (Hold point 3)',
    signersHint: 'PM + all active store build vendors',
  },
  {
    stageNo: 5,
    stepKey: '4.I / 4.L',
    occBaselineDay: 16,
    title: 'Handover + PM completion sign-off (4.L)',
    signersHint: 'PM (authorises completion 4.L) + Main contractor (9101)',
  },
];

/** Quality check correction status codes (`10-schema.sql` Place 45, `24-ch4.md` §2.2). */
export const QUALITY_CORRECTION_STATUS = {
  OPEN: 4510,
  VENDOR_FIX_RECORDED: 4520,
  RETEST_PASSED: 4530,
  RETEST_FAILED: 4540,
} as const;

/** Daily update source kinds (`10-schema.sql` Table 65 `CHECK (source_kind_code IN (9503, 9504))`). */
export const DAILY_UPDATE_SOURCE = {
  FIELD_MOBILE: 9503,
  PM_DESK_ENTRY: 9504,
} as const;

/** Chapter 4 artifact kinds (`24-ch4.md` §2.2). */
export const CH4_ARTIFACT_KIND = {
  DAILY_REPORT_PHOTO: 9347,
  QUALITY_HOLD_POINT_PHOTO: 9348,
  QUALITY_RETEST_PHOTO: 9349,
  DELAY_CLAIM_PROOF: 9350,
} as const;

export const CH4_ONLINE_ONLY_COPY = 'Connection needed to submit' as const;
export const CH4_DAILY_CUTOFF_NOTICE =
  '22:00 IST clock counts server receipt (DM-W19). Live camera photos are clicked on this device (GPS + IST stamped; queued offline).' as const;
export const CH4_WEATHER_PARKED_NOTICE =
  'Automatic weather check (4.K) is parked in Release 1 (DM-W130, DM-W402). Weather (9209) is decided directly by the PM within 2 calendar days (4.J).' as const;
export const CH4_POINTS_BOUNDARY_NOTICE =
  'Points never trigger payments (DM-W23). Construction never generates or issues POs (DM-W428).' as const;
export const CH4_TEMPLATE_INVALID_COPY =
  'Construction schedule template not loaded, invalid, or exceeds allowed duration cap; Project Head must fix List 16 in Settings' as const;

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

export const TABLE_CELL_STYLE: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border-subtle)',
  textAlign: 'left',
  fontSize: 'var(--ft-2)',
  verticalAlign: 'top',
};

// ---------------------------------------------------------------------------
// Safe runtime readers & dynamic extra_fields_json helpers (`DM-W458`, `DM-W459`)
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

export function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

export function deriveCh4BoardState(
  online: boolean,
  error: unknown,
  isEmpty: boolean,
): 'main' | 'empty' | 'failed' | 'offline' {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

export function todayIstDate(): IsoDate {
  return indiaDateFromInstant(new Date());
}

export function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export function collectCh4ExtraColumns(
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
    store['active_blocker'] !== null &&
    store['active_blocker'] !== undefined &&
    asNumber(store['status_code'], 0) === STORE_STATUS.FROZEN_BY_HARD_BLOCKER
  ) || asNumber(store['status_code'], 0) === STORE_STATUS.FROZEN_BY_HARD_BLOCKER;
}

export function extractCh4StageLine(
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

// ---------------------------------------------------------------------------
// Compiled Board `.dc.html` Link Interceptor (`24-ch4.md` §1.1 & §3.2)
// ---------------------------------------------------------------------------

export function resolveCh4DcLink(rawHref: string | null, storeId: BigIntId | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;

  switch (base) {
    case 'Ch4Schedule.dc.html':
    case 'Ch4ScheduleDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/schedule` : null;
    case 'Ch4Today.dc.html':
    case 'Ch4TodayDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/today` : '/ch4/today';
    case 'Ch4ConfirmUpdates.dc.html':
    case 'Ch4ConfirmUpdatesDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/confirm-updates` : '/ch4/confirm-updates';
    case 'Ch4Dpr.dc.html':
    case 'Ch4DprDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/dpr` : null;
    case 'Ch4Quality.dc.html':
    case 'Ch4QualityDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/quality/1` : null;
    case 'Ch4Delay.dc.html':
    case 'Ch4DelayDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/delays` : null;
    case 'Ch4Points.dc.html':
    case 'Ch4PointsDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/vendor-points` : '/ch4/vendor-points';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return sid ? `/stores/${sid}` : '/board';
    case 'MasterMoney.dc.html':
      return '/settings/money';
    case 'ViewProcurement.dc.html':
    case 'ViewProcurementDesk.dc.html':
      return '/views/procurement';
    case 'ViewVendorAgency.dc.html':
    case 'ViewVendorAgencyDesk.dc.html':
      return '/views/vendor-agency';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Shared Banners & Frame Components
// ---------------------------------------------------------------------------

export function Ch4ErrorRetryBanner({
  message,
  onRetry,
  actionLabel = 'Retry',
}: {
  readonly message: string | null;
  readonly onRetry?: () => void;
  readonly actionLabel?: string;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid="ch4-error-banner"
      style={{
        border: '1px solid var(--text-danger)',
        background: 'var(--surface-inset)',
        color: 'var(--text-danger)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--sp-3)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} style={SECONDARY_BTN_STYLE(false)}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function Ch4ActionNotice({
  message,
}: {
  readonly message: string | null;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="status"
      data-testid="ch4-action-notice"
      style={{
        border: '1px solid var(--text-success)',
        background: 'var(--surface-inset)',
        color: 'var(--text-heading)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-3)',
        fontWeight: 600,
      }}
    >
      {message}
    </div>
  );
}

export function Ch4ExtraFieldsBadges({
  extraFields,
}: {
  readonly extraFields: ExtraFieldsMap | Record<string, unknown> | null | undefined;
}): React.ReactElement | null {
  const map = asRecord(extraFields);
  if (!map) return null;
  const entries = Object.entries(map).filter(([k]) => k.trim().length > 0);
  if (entries.length === 0) return null;
  return (
    <div
      data-testid="ch4-extra-fields"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', fontSize: 'var(--ft-2)' }}
    >
      {entries.map(([key, val]) => (
        <span
          key={key}
          style={{
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-inset)',
            borderRadius: '4px',
            padding: '2px 8px',
            color: 'var(--text-body)',
          }}
        >
          <strong>{key}:</strong> {formatExtraScalar(val)}
        </span>
      ))}
    </div>
  );
}

export function Ch4FrozenStoreBanner({
  storeId,
  isFrozen,
  blockerDescription,
  detailText = 'Set Day 1, Correct Day 1, Confirm daily updates, Sign stage, 4.L completion, and Delay decide stay disabled until cleared. Inline Request design change stays open (held until blocker clears).',
}: {
  readonly storeId: BigIntId;
  readonly isFrozen: boolean;
  readonly blockerDescription?: string | null;
  readonly detailText?: string;
}): React.ReactElement | null {
  if (!isFrozen) return null;
  return (
    <div
      role="alert"
      data-testid="ch4-frozen-banner"
      style={{
        border: '1px solid var(--text-danger)',
        background: 'var(--surface-danger-soft, var(--surface-inset))',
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
      {blockerDescription ? <span>Active blocker: {blockerDescription}</span> : null}
      <span>{detailText}</span>
      <Link
        to={`/stores/${encodeURIComponent(storeId)}/ch1/blockers`}
        style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
      >
        Open blocker decision
      </Link>
    </div>
  );
}

export function Ch4NavStrip({
  storeId,
  activeScreenId,
  activeStageNo = 1,
}: {
  readonly storeId: BigIntId | null;
  readonly activeScreenId: string;
  readonly activeStageNo?: number;
}): React.ReactElement {
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const links: Array<{ readonly id: string; readonly label: string; readonly to: string }> = sid
    ? [
        { id: 's_store', label: 'Store home', to: `/stores/${sid}` },
        { id: 's_ch4_schedule', label: 'Schedule (4.A)', to: `/stores/${sid}/ch4/schedule` },
        { id: 's_ch4_today', label: 'Today (4.C)', to: `/stores/${sid}/ch4/today` },
        {
          id: 's_ch4_confirm_updates',
          label: 'Confirm updates (4.D)',
          to: `/stores/${sid}/ch4/confirm-updates`,
        },
        { id: 's_ch4_dpr', label: 'DPR (4.E)', to: `/stores/${sid}/ch4/dpr` },
        {
          id: 's_ch4_quality',
          label: `Quality (Stage ${activeStageNo})`,
          to: `/stores/${sid}/ch4/quality/${activeStageNo}`,
        },
        { id: 's_ch4_delay', label: 'Delays (4.J)', to: `/stores/${sid}/ch4/delays` },
        { id: 's_ch4_points', label: 'Vendor points', to: `/stores/${sid}/ch4/vendor-points` },
      ]
    : [
        { id: 's_tasks', label: 'My Tasks', to: '/tasks' },
        { id: 's_ch4_today', label: 'Today (4.C)', to: '/ch4/today' },
        {
          id: 's_ch4_confirm_updates',
          label: 'Confirm updates (4.D)',
          to: '/ch4/confirm-updates',
        },
        { id: 's_ch4_points', label: 'Vendor points', to: '/ch4/vendor-points' },
      ];

  return (
    <nav
      aria-label="Chapter 4 Construction navigation"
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

export interface Ch4ScreenFrameProps {
  readonly screenId: string;
  readonly storeId: BigIntId | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly me?: AuthMePayload | null;
  readonly stageData?: Record<string, unknown> | null;
  readonly isFrozen?: boolean;
  readonly blockerDescription?: string | null;
  readonly activeStageNo?: number;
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

export function Ch4ScreenFrame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  me = null,
  stageData = null,
  isFrozen = false,
  blockerDescription = null,
  activeStageNo = 1,
  board,
  live,
  children,
}: Ch4ScreenFrameProps): React.ReactElement {
  const navigate = useNavigate();

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh4DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  const screenAllowed = me === null || hasAllowedScreen(me, screenId);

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
      <Ch4NavStrip storeId={storeId} activeScreenId={screenId} activeStageNo={activeStageNo} />

      <div data-testid={`ch4-stage-line-${screenId}`}>
        <StageLine
          data={extractCh4StageLine(stageData)}
          at="build"
          size={isDesktop ? 'desk' : 'phone'}
        />
      </div>

      {!screenAllowed ? (
        <div role="alert" data-testid="ch4-role-policy-restricted" style={CARD_STYLE}>
          <strong>Access restricted by role policy.</strong>
          <span>
            Your active DB <code>role_policy</code> does not admit screen <code>{screenId}</code>.
          </span>
        </div>
      ) : null}

      {storeId ? (
        <Ch4FrozenStoreBanner
          storeId={storeId}
          isFrozen={isFrozen}
          blockerDescription={blockerDescription}
        />
      ) : null}

      {children}

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}
