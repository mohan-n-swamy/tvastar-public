// rigor: small (leaf worker under repo-root .rigor.md)
// Shared helpers, constants, StageLine adapter, read-only camera notice (Tier 1/2),
// `$50` AI hard-stop banner wrapper (features 9846/9852, DM-W436), dynamic `extra_fields_json`
// column collector (DM-W458/459), and inline revision panel (s_ch1_revision folded inline, DM-W385).

import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AI_RUN_STATUS,
  CAPTURE_SOURCE,
  STATUS_LIGHT,
  paiseFromWireNumber,
  paiseToRupeesString,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type Paise,
  type StatusLightCode,
  type UtcInstant,
  type UuidV7,
} from '@tvastar/core';
import {
  apiGetList,
  apiPost,
  getFileDownloadUrl,
  hasAllowedScreen,
  isApiClientError,
  uploadFileThreeStep,
  type AuthMePayload,
} from '../../api/client';
import { AiPausedBanner, isAiBudgetPausedError } from '../../components/AiPausedBanner';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell } from '../shell';
import { LiveCameraCapture, type LiveCameraCaptured } from './field-camera';

// ---------------------------------------------------------------------------
// Chapter 1 constants & xxyy lookup codes
// ---------------------------------------------------------------------------

export const CH1_CAMERA_MOBILE_ONLY_COPY =
  'Click live site camera photo (GPS + IST + login stamped; queues offline in basements)' as const;
export const CH1_AI_MANUAL_GUIDANCE_COPY = 'Complete this check manually below.' as const;
export const CH1_ONLINE_ONLY_COPY = 'Needs internet connection to record this decision' as const;

export const CH1_AI_FEATURE_KIND = {
  HANDOVER_CONDITIONS_DRAFT: 9846,
  LEASE_CLAUSE_CHECK: 9852,
} as const;

export const CH1_ARTIFACT_KIND = {
  SIGNED_AGREEMENT_PDF: 9323,
  REVISION_ATTACHMENT: 9335,
  TDD_A_PHOTO: 9336,
  TDD_B_PHOTO: 9337,
  HARD_BLOCKER_PHOTO: 9338,
  LANDLORD_PROOF: 9339,
  SITE_HANDOVER_PHOTO: 9340,
  ORG_ESTIMATE_SHEET: 9341,
  TDD_A_DOC_FILE: 9374,
  TDD_B_PHOTO_REPORT_PDF: 9376,
  HANDOVER_DRAFT_CLAUSE_DOC: 9377,
} as const;

export const CH1_SHORTFALL_CASE = {
  FIXED_BEFORE_SIGNING: 9765,
  AGREEMENT_CLAUSE_MELENTO: 9766,
  OUTSIDE_UNDERSTANDING: 9767,
  UNCOVERED_GO_AHEAD: 9768,
} as const;

export const CH1_GO_AHEAD_STATUS = {
  PENDING: 9481,
  GRANTED: 9482,
  REFUSED: 9483,
  TAKEN_BACK: 9484,
} as const;

export const CH1_UNDERSTANDING = {
  AGREED: 9781,
  REFUSED: 9782,
} as const;

export const CH1_EVAL_CODE = {
  ACCEPTABLE_LOW_RISK: 9475,
  HIGH_RISK_ESCALATE: 9476,
} as const;

export const CH1_VP_SETTLE_CODE = {
  PROCEED_ORG_COST: 9477,
  HOLD_FOR_LANDLORD: 9478,
  DROP_PROPERTY: 9479,
} as const;

export const CH1_ENGINEERING_LIMITS_DEFAULTS = {
  power_load_kw: 5,
  ceiling_height_ft: 10,
  carpet_area_sqft: 350,
  frontage_ft: 12,
} as const;

// ---------------------------------------------------------------------------
// Shared data normalizers
// ---------------------------------------------------------------------------

export function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

export function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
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

export function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

/** Collect every dynamic `extra_fields_json` column key across rows (`DM-W458`, `DM-W459`). */
export function collectExtraFieldKeys(
  rows: ReadonlyArray<{ readonly extra_fields_json?: ExtraFieldsMap | Record<string, unknown> | null }>,
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const row of rows) {
    const map = asRecord(row.extra_fields_json);
    if (!map) continue;
    for (const key of Object.keys(map)) {
      const trimmed = key.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        ordered.push(trimmed);
      }
    }
  }
  return ordered;
}

const STAGE_META_BY_CODE: Readonly<
  Record<number, { readonly key: string; readonly name: string; readonly shortName: string }>
> = {
  9741: { key: 'design', name: 'Design', shortName: 'Des' },
  9744: { key: 'buy', name: 'Buying', shortName: 'Buy' },
  9742: { key: 'build', name: 'Construction', shortName: 'Bld' },
  9743: { key: 'open', name: 'Opening', shortName: 'Opn' },
};

function toStatusLightCode(v: unknown): StatusLightCode {
  if (
    v === STATUS_LIGHT.ON_TRACK ||
    v === STATUS_LIGHT.BEHIND ||
    v === STATUS_LIGHT.FLAGGED ||
    v === STATUS_LIGHT.NEUTRAL
  ) {
    return v;
  }
  return STATUS_LIGHT.NEUTRAL;
}

/** Normalizes `StageLineData` or LLD `StageLineDto` (`21-ch1.md` §1.2) for `<StageLine />`. */
export function extractCh1StageLine(
  payload: Record<string, unknown> | null | undefined,
): StageLineData | null {
  const raw = asRecord(payload?.['stage_line']);
  if (!raw) return null;

  if (Array.isArray(raw['dots']) && raw['projectLine'] && raw['siteToRetail']) {
    return raw as unknown as StageLineData;
  }

  const rawStages = asArray<Record<string, unknown>>(raw['stages'] ?? raw['stage_dots']);
  if (rawStages.length === 0) return null;

  const projectHealthCode = toStatusLightCode(raw['project_health_code']);
  const projectLineStatus: 8001 | 8002 | 8003 | null =
    projectHealthCode === STATUS_LIGHT.NEUTRAL ? null : projectHealthCode;

  const dots: StageLineData['dots'] = rawStages.map((s, idx) => {
    const stageCode = asNumber(s['stage_code'] ?? s['stageCode'], 0);
    const meta = STAGE_META_BY_CODE[stageCode] ?? {
      key: `stage-${idx + 1}`,
      name: asString(s['stage_alias'], `Stage ${idx + 1}`),
      shortName: asString(s['stage_alias'], `S${idx + 1}`).slice(0, 3),
    };
    const dotHealth = toStatusLightCode(s['dot_health_code'] ?? s['statusCode']);
    const daysOver = asNumber(s['days_over'] ?? s['daysOver'], 0);
    const plannedDays = asNumber(s['planned_days'], 0);
    const dateLabel = asString(s['date_label']) || '—';
    const visualState: 'hollow' | 'ringed' | 'filled' =
      dateLabel !== '—'
        ? 'filled'
        : dotHealth !== STATUS_LIGHT.NEUTRAL
          ? 'ringed'
          : 'hollow';
    return {
      key: meta.key,
      name: asString(s['stage_alias']) || meta.name,
      shortName: meta.shortName,
      dateLabel,
      dot: {
        stageCode,
        statusCode: dotHealth,
        visualState,
        elapsedDays: plannedDays,
        daysOverUsual: daysOver,
        daysOverMax: daysOver,
        labelText: daysOver > 0 ? `+${daysOver}d` : plannedDays > 0 ? `${plannedDays}d` : '',
      },
    };
  });

  const rfRaw = asRecord(raw['rent_free_band']);
  const rfDays = asNullableNumber(rfRaw?.['rent_free_days']);
  const rfStart = asString(rfRaw?.['rent_free_start_date']);
  const rentStart = asString(rfRaw?.['rent_start_date']);
  const handoverMarkDate = asString(rfRaw?.['effective_handover_date']) || null;
  const rentFreeBand =
    rfRaw && rfDays !== null && rfStart && rentStart
      ? {
          rentFreeDays: rfDays,
          rentFreeStartDate: rfStart,
          rentStartDate: rentStart,
          handoverMarkDate,
          rentFreeDaysLostBeforeHandover: asNumber(
            rfRaw['rent_free_days_lost_before_handover'],
            0,
          ),
          daysBuildEndsAfterRentStarts: asNumber(
            rfRaw['days_build_ends_after_rent_starts'],
            0,
          ),
          rentDaysPaidSoFar: asNumber(rfRaw['rent_days_paid_so_far'], 0),
        }
      : null;

  return {
    dots,
    projectLine: {
      statusCode: projectLineStatus,
      rawSpanDays: null,
      handoverWaitDays: 0,
      postDesignLandlordGapDays: 0,
      projectsDays: null,
      daysOverPlan: 0,
      planDays: 43,
      labelText: asString(raw['project_health_alias'], '43-day plan'),
    },
    siteToRetail: {
      state: handoverMarkDate ? 'running' : 'not_handed_over',
      anchorDate: handoverMarkDate,
      claimedDate: handoverMarkDate,
      statusCode: STATUS_LIGHT.NEUTRAL,
      elapsedDays: null,
      daysOverMax: 0,
      pmWaitDays: null,
      pmConfirmDot: null,
      labelText: 'Waiting for handover',
    },
    rentFreeBand,
  };
}

export function resolveCh1DcLink(rawHref: string | null, storeId?: BigIntId | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;
  switch (base) {
    case 'Ch1PropertyNew.dc.html':
    case 'Ch1PropertyNewDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/assign` : '/ch1/assignments';
    case 'Ch1TddA.dc.html':
    case 'Ch1TddADesk.dc.html':
      return sid ? `/stores/${sid}/ch1/tdd-a` : '/stores/new/tdd-a';
    case 'Ch1TddB.dc.html':
    case 'Ch1TddBDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/tdd-b` : null;
    case 'Ch1TddC.dc.html':
    case 'Ch1TddCDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/tdd-c` : null;
    case 'Ch1Blocker.dc.html':
    case 'Ch1BlockerDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/blockers` : null;
    case 'Ch1HandoverConditions.dc.html':
    case 'Ch1HandoverConditionsDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/handover-conditions` : null;
    case 'Ch1AgreementStatus.dc.html':
    case 'Ch1AgreementStatusDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/agreement` : null;
    case 'Ch1SiteHandover.dc.html':
    case 'Ch1SiteHandoverDesk.dc.html':
    case 'Ch1CapexEstimate.dc.html':
    case 'Ch1CapexEstimateDesk.dc.html':
      return sid ? `/stores/${sid}/ch1/site-handover` : null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Shared visual styles & composite primitives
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

export function ErrorRetryBanner({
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
      data-testid="ch1-error-banner"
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

/** Live-camera capture card on Tier 1/2 field capture screens (`15-files` §6.1, `DM-W462`, `DM-W463`). */
export function WebCameraReadOnlyNotice({
  tier,
  scopeLabel,
  storeId = null,
  screenId = 'ch1',
  artifactKindCode,
  disabled = false,
  onCaptured,
}: {
  readonly tier: 1 | 2;
  readonly scopeLabel: string;
  readonly storeId?: BigIntId | null;
  readonly screenId?: string;
  readonly artifactKindCode?: number;
  readonly disabled?: boolean;
  readonly onCaptured?: (captured: LiveCameraCaptured) => void;
}): React.ReactElement {
  const [count, setCount] = React.useState(0);
  return (
    <div
      role="note"
      data-testid="web-camera-capture-card"
      data-capture-tier={tier}
      style={{
        border: '1px solid var(--border-accent)',
        background: 'var(--surface-accent-soft)',
        color: 'var(--text-heading)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-3)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--sp-2)',
      }}
    >
      <strong>Tier {tier} live camera ({scopeLabel})</strong>
      {artifactKindCode !== undefined ? (
        <LiveCameraCapture
          storeId={storeId}
          screenId={screenId}
          artifactKindCode={artifactKindCode}
          label={`Site photo ${artifactKindCode}`}
          buttonLabel={CH1_CAMERA_MOBILE_ONLY_COPY}
          disabled={disabled}
          onCaptured={(c) => {
            setCount((n) => n + 1);
            onCaptured?.(c);
          }}
        />
      ) : (
        <span style={{ color: 'var(--text-body)' }}>{CH1_CAMERA_MOBILE_ONLY_COPY}</span>
      )}
      {count > 0 ? <span>{count} photo(s) captured this session</span> : null}
    </div>
  );
}

/** Composes `AiPausedBanner` + separate manual guidance for Bedrock features `9846` & `9852` (`DM-W436`). */
export function Ch1AiPausedSection({
  featureKindCode,
  aiRunStatusCode,
  aiRunId,
  error,
  onOpenManual,
  manualLabel = 'Add condition by hand',
}: {
  readonly featureKindCode: 9846 | 9852;
  readonly aiRunStatusCode?: CodeInt | null;
  readonly aiRunId?: BigIntId | null;
  readonly error?: unknown;
  readonly onOpenManual?: () => void;
  readonly manualLabel?: string;
}): React.ReactElement | null {
  const pausedByRun = aiRunStatusCode === AI_RUN_STATUS.BUDGET_HARD_STOP;
  const pausedByErr = isAiBudgetPausedError(error);
  if (!pausedByRun && !pausedByErr) return null;

  return (
    <div
      data-testid={`ch1-ai-paused-${featureKindCode}`}
      data-feature-kind-code={featureKindCode}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}
    >
      <AiPausedBanner
        aiBudgetPaused={pausedByRun}
        error={error}
        aiRunId={aiRunId}
        onManualFallback={onOpenManual}
        manualFallbackLabel={manualLabel}
      />
      <p
        data-testid="ch1-ai-manual-guidance"
        style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-heading)', fontWeight: 600 }}
      >
        {CH1_AI_MANUAL_GUIDANCE_COPY}
      </p>
    </div>
  );
}

export function ExtraFieldsBadges({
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
      data-testid="extra-fields-badges"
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

export interface Ch1BoardFrameProps {
  readonly screenId: string;
  readonly storeId?: BigIntId | null;
  readonly online: boolean;
  readonly offlineContext: string;
  readonly board: React.ReactNode;
  readonly stageLine?: StageLineData | null;
  readonly live?: Record<string, unknown>;
  readonly stageAt?: 'site' | 'design' | 'buy' | 'build' | 'open' | 'close' | 'live';
  readonly isDesktop: boolean;
  readonly me: AuthMePayload | null;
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

export function Ch1BoardFrame({
  screenId,
  storeId = null,
  online,
  offlineContext,
  board,
  stageLine,
  stageAt = 'site',
  isDesktop,
  me,
  live,
  children,
}: Ch1BoardFrameProps): React.ReactElement {
  const navigate = useNavigate();

  const handleCh1BoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh1DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      void navigate(mapped);
    }
  };

  const screenAllowed = me === null || hasAllowedScreen(me, screenId);
  const commercialBoardBlocked =
    me !== null &&
    !me.user.effective_permissions.commercial_allowed &&
    (screenId === 's_ch1_blocker' ||
      screenId === 's_ch1_org_estimate' ||
      screenId === 's_ch1_property_new' ||
      screenId === 's_ch1_site_handover' ||
      screenId === 's_ch1_tdd_a' ||
      screenId === 's_ch1_tdd_c');

  return (
    <CompiledBoardShell
      live={deriveChLive(stageLine as unknown as Record<string, unknown> | null | undefined, online, live)}
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext={offlineContext}
      showRulesDrawer
      board={
        commercialBoardBlocked ? (
          <div data-testid={`ch1-non-commercial-board-${screenId}`} />
        ) : (
          <div onClick={handleCh1BoardClick}>{board}</div>
        )
      }
    >
      {!screenAllowed ? (
        <div role="alert" style={CARD_STYLE}>
          <strong>Access restricted.</strong>
          <span>
            Your active DB role policy does not include screen <code>{screenId}</code>.
          </span>
        </div>
      ) : null}

      <div data-testid={`ch1-stage-line-${screenId}`}>
        <StageLine data={stageLine ?? null} size={isDesktop ? 'desk' : 'phone'} at={stageAt} />
      </div>

      {children}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// Shared Inline Revision Panel (`s_ch1_revision` folded inline, DM-W32, DM-W385)
// ---------------------------------------------------------------------------

export interface ChecklistTemplateItemRow {
  readonly id: BigIntId;
  readonly item_code: string;
  readonly section: string;
  readonly prompt: string;
  readonly is_critical?: boolean;
  readonly is_blocker_item?: boolean;
  readonly requires_photo?: boolean;
  readonly na_allowed?: boolean;
  readonly extra_fields_json?: ExtraFieldsMap;
}

export interface ApprovalTurnRow {
  readonly id: BigIntId;
  readonly round_no: number;
  readonly approver_role_code: CodeInt;
  readonly approver_role_alias: string;
  readonly status_code: CodeInt;
  readonly status_alias: string;
  readonly version: number;
  readonly allowed_next_codes?: readonly CodeInt[];
  readonly due_at_utc?: UtcInstant | null;
  readonly justification?: string | null;
  readonly rejection_reason?: string | null;
}

export interface RevisionPointView {
  readonly id: BigIntId;
  readonly round_no: number;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly target_part_code: CodeInt | null;
  readonly target_part_alias: string | null;
  readonly part_ref: string;
  readonly point_text: string;
  readonly raised_by?: { readonly display_name?: string; readonly role_alias?: string };
  readonly raised_at_utc?: UtcInstant;
  readonly reply_text: string | null;
  readonly reply_file?: { readonly file_id: UuidV7; readonly download_path?: string } | null;
  readonly resolved_at_utc: UtcInstant | null;
  readonly version: number;
}

export function InlineRevisionPanel({
  storeId,
  subjectTable,
  subjectId,
  online,
  initialPoints,
  onAnswered,
}: {
  readonly storeId: BigIntId;
  readonly subjectTable: string;
  readonly subjectId?: string | null;
  readonly online: boolean;
  readonly initialPoints?: readonly RevisionPointView[];
  readonly onAnswered?: () => void;
}): React.ReactElement | null {
  const [points, setPoints] = React.useState<readonly RevisionPointView[]>(initialPoints ?? []);
  const [draftReplies, setDraftReplies] = React.useState<Record<string, string>>({});
  const [replyFiles, setReplyFiles] = React.useState<Record<string, UuidV7 | null>>({});
  const [busyId, setBusyId] = React.useState<BigIntId | null>(null);
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const loadPoints = React.useCallback(async () => {
    try {
      const res = await apiGetList<RevisionPointView>(
        `/stores/${encodeURIComponent(storeId)}/revisions`,
        {
          subject_table: subjectTable,
          subject_id: subjectId ?? undefined,
        },
      );
      setPoints(res.data);
    } catch {
      // Retain initial points if endpoint is empty.
    }
  }, [storeId, subjectTable, subjectId]);

  React.useEffect(() => {
    if (initialPoints && initialPoints.length > 0) {
      setPoints(initialPoints);
    } else {
      void loadPoints();
    }
  }, [initialPoints, loadPoints]);

  if (points.length === 0) return null;

  const handleUploadAttachment = async (pointId: BigIntId, file: File): Promise<void> => {
    if (!online) return;
    setBusyId(pointId);
    setErrMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH1_ARTIFACT_KIND.REVISION_ATTACHMENT,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setReplyFiles((prev) => ({ ...prev, [pointId]: done.file_id }));
    } catch (err) {
      setErrMsg(isApiClientError(err) ? err.message : 'Could not upload revision attachment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAnswer = async (pt: RevisionPointView): Promise<void> => {
    if (!online || busyId !== null) return;
    const replyText = (draftReplies[pt.id] ?? '').trim();
    const replyFileId = replyFiles[pt.id] ?? null;
    if (!replyText && !replyFileId) {
      setErrMsg('Add a reply note or upload an attachment before answering.');
      return;
    }
    setBusyId(pt.id);
    setErrMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/revisions/${encodeURIComponent(pt.id)}/answer`,
        {
          expected_version: pt.version,
          reply_text: replyText || null,
          reply_file_id: replyFileId,
        },
      );
      await loadPoints();
      onAnswered?.();
    } catch (err) {
      setErrMsg(isApiClientError(err) ? err.message : 'Could not save revision answer.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Inline revision points"
      data-testid="ch1-inline-revisions"
      style={CARD_STYLE}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 'var(--ft-4)', color: 'var(--text-heading)' }}>
          Revision points ({points.length})
        </strong>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Answer with text or attachment — zero per-point tick (DM-W32)
        </span>
      </div>

      <ErrorRetryBanner message={errMsg} />

      {points.map((pt) => {
        const answered = Boolean(pt.reply_text || pt.reply_file);
        const disabled = !online || busyId === pt.id;
        return (
          <div
            key={pt.id}
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 'var(--sp-3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--sp-2)',
            }}
          >
            <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              Round {pt.round_no}
              {pt.target_part_alias ? ` · ${pt.target_part_alias}` : ''}
              {pt.part_ref ? ` · Ref ${pt.part_ref}` : ''}
              {pt.raised_by?.display_name ? ` · Raised by ${pt.raised_by.display_name}` : ''}
              {pt.resolved_at_utc ? ' · Resolved' : answered ? ' · Answered' : ' · Open'}
            </div>
            <div style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
              {pt.point_text}
            </div>
            {pt.reply_text ? (
              <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-body)' }}>
                <strong>Reply:</strong> {pt.reply_text}
              </div>
            ) : null}
            {pt.reply_file ? (
              <a
                href={pt.reply_file.download_path ?? getFileDownloadUrl(pt.reply_file.file_id)}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}
              >
                Download reply attachment
              </a>
            ) : null}
            {!pt.resolved_at_utc ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <input
                  type="text"
                  value={draftReplies[pt.id] ?? ''}
                  onChange={(e) =>
                    setDraftReplies((prev) => ({ ...prev, [pt.id]: e.target.value }))
                  }
                  placeholder="Write reply for this point..."
                  disabled={disabled}
                  style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                />
                <input
                  type="file"
                  aria-label={`Attach file for revision ${pt.id}`}
                  disabled={disabled}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadAttachment(pt.id, file);
                  }}
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void handleAnswer(pt)}
                  style={PRIMARY_BTN_STYLE(disabled)}
                >
                  {busyId === pt.id ? 'Saving…' : 'Answer point'}
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
