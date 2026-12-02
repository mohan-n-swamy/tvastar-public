// packages/core/src/stage-line.ts
// Deterministic stage-line computation, 43-day project line, 30-day site-to-Retail clock,
// rent-free band (zero RAG status codes, DM-W315), SLA escalation resolution (DM-W314, DM-W213),
// and Zone -> City -> Cluster -> Store recipient resolution (DM-W460).
// Sources:
//   - specs/014-tvastra-hld/draft/03-rules-and-clocks.md §3.1-§3.3, §4.3
//   - specs/015-tvastra-lld/14-worker-and-clocks.md §2.3-§2.4
// Pure TypeScript: no wall-clock calls, no I/O, no framework imports (A1, E4).

import type { IsoDate } from './api/envelope.js';
import {
  HANDOVER_CLAIM_STATUS,
  ROLE_CODE,
  STATUS_LIGHT,
  type StatusLightCode,
} from './codes.js';
import { addCalendarDays, diffCalendarDays } from './india-time.js';

// ---------------------------------------------------------------------------
// Versioned day limits (DM-W336, DM-W352, DM-W353, DM-W433)
// ---------------------------------------------------------------------------

export interface DayLimitsV1 {
  readonly versionNo: number;
  readonly projectPlanDays: number; // 43 (10 + 5 + 16 + 7 + 5)
  readonly designUsualDays: number; // 10 (DM-W324, DM-W352)
  readonly designMaxDays: number; // 13 (DM-W327, DM-W352)
  readonly procurementDays: number; // 5 (1d estimate + 1d capex + 3d PO upload)
  readonly constructionUsualDays: number; // 16 (InfraLead Day 1..16, DM-W433, DM-W446)
  readonly snagUsualDays: number; // 7 (DM-W320, DM-W324)
  readonly bufferDays: number; // 5 (43 - 10 - 5 - 16 - 7)
  readonly siteToRetailUsualDays: number | null; // null (single limit 30d; green <=30, amber 31..32, red 33+)
  readonly siteToRetailMaxDays: number; // 30 (DM-W345)
  readonly pmHandoverConfirmUsualDays: number; // 1 (DM-W349)
  readonly pmHandoverConfirmMaxDays: number; // 2 (DM-W349)
  readonly singleLimitAmberGraceDays: number; // 2 (DM-W268, DM-W328)
}

export const DEFAULT_DAY_LIMITS_V1: DayLimitsV1 = {
  versionNo: 1,
  projectPlanDays: 43,
  designUsualDays: 10,
  designMaxDays: 13,
  procurementDays: 5,
  constructionUsualDays: 16,
  snagUsualDays: 7,
  bufferDays: 5,
  siteToRetailUsualDays: null,
  siteToRetailMaxDays: 30,
  pmHandoverConfirmUsualDays: 1,
  pmHandoverConfirmMaxDays: 2,
  singleLimitAmberGraceDays: 2,
};

// ---------------------------------------------------------------------------
// Stage dot calculation (DM-W268, DM-W328, DM-W356, H17)
// ---------------------------------------------------------------------------

export type StageDotVisualState = 'hollow' | 'ringed' | 'filled';

export interface StageDotInput {
  readonly stageCode: number; // E1a SMALLINT
  readonly startDate: IsoDate | null;
  readonly endDate: IsoDate | null; // null while active
  readonly pausedDays?: number; // e.g. Org-held gate pause in Design (DM-W226)
  readonly usualDays: number | null; // set for two-limit stages
  readonly maxDays: number | null; // set for two-limit or single-limit stages
  readonly hasLimit: boolean; // false for DM-W356 no-limit steps
  readonly todayIst: IsoDate;
}

export interface StageDotOutput {
  readonly stageCode: number;
  readonly visualState: StageDotVisualState;
  readonly statusCode: StatusLightCode | null; // 8001 | 8002 | 8003 | 8004 | null when hollow
  readonly elapsedDays: number | null;
  readonly daysOverUsual: number;
  readonly daysOverMax: number;
  readonly labelText: string; // e.g. "", "10d", "+2d", "+1d past max", "12d"
}

/**
 * Pure stage-dot evaluator (03-rules-and-clocks.md §3.2 Function 2, 14-worker §2.3).
 * - Two-limit: `<= usual` -> 8001; `usual < d <= max` -> 8002; `> max` -> 8003.
 * - Single-limit: `<= max` -> 8001; `max < d <= max + graceDays` -> 8002; `> max + graceDays` -> 8003.
 * - No-limit (`hasLimit === false`): always 8004 Neutral, never amber or red.
 */
export function computeStageDot(input: StageDotInput, graceDays = 2): StageDotOutput {
  if (!Number.isInteger(graceDays) || graceDays < 0) {
    throw new RangeError(`stage-line: graceDays must be a non-negative integer (got ${graceDays})`);
  }
  const pausedDays = input.pausedDays ?? 0;
  if (!Number.isInteger(pausedDays) || pausedDays < 0) {
    throw new RangeError(
      `stage-line: pausedDays must be a non-negative integer (got ${pausedDays})`,
    );
  }

  if (input.startDate === null) {
    return {
      stageCode: input.stageCode,
      visualState: 'hollow',
      statusCode: null,
      elapsedDays: null,
      daysOverUsual: 0,
      daysOverMax: 0,
      labelText: '',
    };
  }

  const visualState: StageDotVisualState = input.endDate === null ? 'ringed' : 'filled';
  const rawDays = diffCalendarDays(input.startDate, input.endDate ?? input.todayIst);
  const elapsedDays = Math.max(0, rawDays - pausedDays);

  if (!input.hasLimit || (input.usualDays === null && input.maxDays === null)) {
    return {
      stageCode: input.stageCode,
      visualState,
      statusCode: STATUS_LIGHT.NEUTRAL,
      elapsedDays,
      daysOverUsual: 0,
      daysOverMax: 0,
      labelText: `${elapsedDays}d`,
    };
  }

  // Two-limit rule (DM-W328)
  if (input.usualDays !== null && input.maxDays !== null) {
    if (elapsedDays <= input.usualDays) {
      return {
        stageCode: input.stageCode,
        visualState,
        statusCode: STATUS_LIGHT.ON_TRACK,
        elapsedDays,
        daysOverUsual: 0,
        daysOverMax: 0,
        labelText: `${elapsedDays}d`,
      };
    }
    if (elapsedDays <= input.maxDays) {
      const daysOverUsual = elapsedDays - input.usualDays;
      return {
        stageCode: input.stageCode,
        visualState,
        statusCode: STATUS_LIGHT.BEHIND,
        elapsedDays,
        daysOverUsual,
        daysOverMax: 0,
        labelText: `+${daysOverUsual}d`,
      };
    }
    const daysOverUsual = elapsedDays - input.usualDays;
    const daysOverMax = elapsedDays - input.maxDays;
    return {
      stageCode: input.stageCode,
      visualState,
      statusCode: STATUS_LIGHT.FLAGGED,
      elapsedDays,
      daysOverUsual,
      daysOverMax,
      labelText: `+${daysOverMax}d past max`,
    };
  }

  // Single-limit rule (DM-W268, DM-W328; rigor: small — covered by repo-root .rigor.md)
  const singleLimit = input.maxDays ?? input.usualDays;
  if (singleLimit === null) {
    return {
      stageCode: input.stageCode,
      visualState,
      statusCode: STATUS_LIGHT.NEUTRAL,
      elapsedDays,
      daysOverUsual: 0,
      daysOverMax: 0,
      labelText: `${elapsedDays}d`,
    };
  }
  if (elapsedDays <= singleLimit) {
    return {
      stageCode: input.stageCode,
      visualState,
      statusCode: STATUS_LIGHT.ON_TRACK,
      elapsedDays,
      daysOverUsual: 0,
      daysOverMax: 0,
      labelText: `${elapsedDays}d`,
    };
  }
  const daysOverMax = elapsedDays - singleLimit;
  if (elapsedDays <= singleLimit + graceDays) {
    return {
      stageCode: input.stageCode,
      visualState,
      statusCode: STATUS_LIGHT.BEHIND,
      elapsedDays,
      daysOverUsual: 0,
      daysOverMax,
      labelText: `+${daysOverMax}d`,
    };
  }
  return {
    stageCode: input.stageCode,
    visualState,
    statusCode: STATUS_LIGHT.FLAGGED,
    elapsedDays,
    daysOverUsual: 0,
    daysOverMax,
    labelText: `+${daysOverMax}d`,
  };
}

// ---------------------------------------------------------------------------
// Whole-project 43-day line (DM-W268, DM-W316, DM-W317, DM-W433)
// ---------------------------------------------------------------------------

export interface ProjectLineInput {
  readonly designStartDate: IsoDate | null; // M2
  readonly designEndDate: IsoDate | null;
  readonly committedHandoverDate: IsoDate | null;
  readonly confirmedHandoverClaimedDate: IsoDate | null; // T only when 1402, else null
  readonly goLiveDate: IsoDate | null; // 5104 or null
  readonly forecastGoLiveDate: IsoDate | null;
  readonly todayIst: IsoDate;
}

export interface ProjectLineOutput {
  readonly statusCode: 8001 | 8002 | 8003 | null; // null when designStartDate is null
  readonly rawSpanDays: number | null;
  readonly handoverWaitDays: number;
  readonly postDesignLandlordGapDays: number;
  readonly projectsDays: number | null;
  readonly daysOverPlan: number;
  readonly planDays: number;
  readonly labelText: string;
}

/**
 * Pure whole-project 43-day line evaluator (03-rules-and-clocks.md §3.2 Function 3).
 * Excludes post-design landlord handover gap (`DM-W317`) and computes colour independently
 * of individual stage dots (`DM-W268`): `<= 43` Green (8001), `44..45` Amber (8002), `46+` Red (8003).
 */
export function computeProjectLine(
  input: ProjectLineInput,
  limits: DayLimitsV1 = DEFAULT_DAY_LIMITS_V1,
): ProjectLineOutput {
  const handoverEndOrToday = input.confirmedHandoverClaimedDate ?? input.todayIst;
  const handoverWaitDays =
    input.committedHandoverDate !== null
      ? Math.max(0, diffCalendarDays(input.committedHandoverDate, handoverEndOrToday))
      : 0;

  let postDesignLandlordGapDays = 0;
  if (input.designEndDate !== null) {
    const gapEnd = input.confirmedHandoverClaimedDate ?? input.todayIst;
    postDesignLandlordGapDays = Math.max(0, diffCalendarDays(input.designEndDate, gapEnd));
  }

  if (input.designStartDate === null) {
    return {
      statusCode: null,
      rawSpanDays: null,
      handoverWaitDays,
      postDesignLandlordGapDays,
      projectsDays: null,
      daysOverPlan: 0,
      planDays: limits.projectPlanDays,
      labelText: '',
    };
  }

  const effectiveEnd = input.goLiveDate ?? input.forecastGoLiveDate ?? input.todayIst;
  const rawSpanDays = Math.max(0, diffCalendarDays(input.designStartDate, effectiveEnd));
  const projectsDays = Math.max(0, rawSpanDays - postDesignLandlordGapDays);

  if (projectsDays <= limits.projectPlanDays) {
    return {
      statusCode: STATUS_LIGHT.ON_TRACK,
      rawSpanDays,
      handoverWaitDays,
      postDesignLandlordGapDays,
      projectsDays,
      daysOverPlan: 0,
      planDays: limits.projectPlanDays,
      labelText: `${projectsDays}d`,
    };
  }

  const daysOverPlan = projectsDays - limits.projectPlanDays;
  if (projectsDays <= limits.projectPlanDays + limits.singleLimitAmberGraceDays) {
    return {
      statusCode: STATUS_LIGHT.BEHIND,
      rawSpanDays,
      handoverWaitDays,
      postDesignLandlordGapDays,
      projectsDays,
      daysOverPlan,
      planDays: limits.projectPlanDays,
      labelText: `+${daysOverPlan}d`,
    };
  }

  return {
    statusCode: STATUS_LIGHT.FLAGGED,
    rawSpanDays,
    handoverWaitDays,
    postDesignLandlordGapDays,
    projectsDays,
    daysOverPlan,
    planDays: limits.projectPlanDays,
    labelText: `+${daysOverPlan}d`,
  };
}

// ---------------------------------------------------------------------------
// 30-day site-to-Retail clock (DM-W345, DM-W346, DM-W348, DM-W349, DM-W357, DM-W369)
// ---------------------------------------------------------------------------

export interface SiteHandoverClaimInput {
  readonly statusCode: 1401 | 1402 | 1403 | null;
  readonly claimedDate: IsoDate | null; // T
  readonly confirmedDate: IsoDate | null; // T+k when 1402
}

export interface SiteToRetailClockInput {
  readonly handover: SiteHandoverClaimInput;
  readonly designReadyDate: IsoDate | null; // PM design pack accept 2204 (DM-W369)
  readonly retailTakeoverDate: IsoDate | null; // 5.2 server receipt date
  readonly todayIst: IsoDate;
}

export type SiteToRetailClockState =
  | 'not_handed_over'
  | 'awaiting_pm_confirm'
  | 'running'
  | 'completed';

export interface SiteToRetailClockOutput {
  readonly state: SiteToRetailClockState;
  readonly anchorDate: IsoDate | null; // max(T, designReadyDate) once 1402
  readonly claimedDate: IsoDate | null;
  readonly elapsedDays: number | null;
  readonly statusCode: StatusLightCode | null; // 8001 <=30, 8002 31..32, 8003 >=33, null before 1402
  readonly daysOverMax: number;
  readonly labelText: string;
  readonly pmWaitDays: number | null;
  readonly pmConfirmDot: StageDotOutput | null;
}

/**
 * Pure 30-day landlord-handover-to-Retail-takeover clock (03-rules §3.2 Function 4, 14-worker §2.3).
 * Never starts until `handover.statusCode === 1402` (Confirmed by assigned PM).
 * Once confirmed, anchors at `max(claimedDate T, designReadyDate)`:
 * Green `<= 30`, Amber `31..32`, Red `>= 33`.
 */
export function computeSiteToRetailClock(
  input: SiteToRetailClockInput,
  limits: DayLimitsV1 = DEFAULT_DAY_LIMITS_V1,
): SiteToRetailClockOutput {
  const { handover, designReadyDate, retailTakeoverDate, todayIst } = input;

  if (handover.statusCode === HANDOVER_CLAIM_STATUS.CLAIMED && handover.claimedDate !== null) {
    const pmWaitDays = Math.max(0, diffCalendarDays(handover.claimedDate, todayIst));
    const pmConfirmDot = computeStageDot(
      {
        stageCode: HANDOVER_CLAIM_STATUS.CLAIMED,
        startDate: handover.claimedDate,
        endDate: null,
        usualDays: limits.pmHandoverConfirmUsualDays,
        maxDays: limits.pmHandoverConfirmMaxDays,
        hasLimit: true,
        todayIst,
      },
      limits.singleLimitAmberGraceDays,
    );
    return {
      state: 'awaiting_pm_confirm',
      anchorDate: null,
      claimedDate: handover.claimedDate,
      elapsedDays: null,
      statusCode: null,
      daysOverMax: 0,
      labelText: '',
      pmWaitDays,
      pmConfirmDot,
    };
  }

  if (handover.statusCode !== HANDOVER_CLAIM_STATUS.CONFIRMED || handover.claimedDate === null) {
    return {
      state: 'not_handed_over',
      anchorDate: null,
      claimedDate: null,
      elapsedDays: null,
      statusCode: null,
      daysOverMax: 0,
      labelText: '',
      pmWaitDays: null,
      pmConfirmDot: null,
    };
  }

  const anchorDate =
    designReadyDate !== null && diffCalendarDays(handover.claimedDate, designReadyDate) > 0
      ? designReadyDate
      : handover.claimedDate;

  const dot = computeStageDot(
    {
      stageCode: HANDOVER_CLAIM_STATUS.CONFIRMED,
      startDate: anchorDate,
      endDate: retailTakeoverDate,
      usualDays: limits.siteToRetailUsualDays,
      maxDays: limits.siteToRetailMaxDays,
      hasLimit: true,
      todayIst,
    },
    limits.singleLimitAmberGraceDays,
  );

  const pmConfirmDot =
    handover.confirmedDate !== null
      ? computeStageDot(
          {
            stageCode: HANDOVER_CLAIM_STATUS.CLAIMED,
            startDate: handover.claimedDate,
            endDate: handover.confirmedDate,
            usualDays: limits.pmHandoverConfirmUsualDays,
            maxDays: limits.pmHandoverConfirmMaxDays,
            hasLimit: true,
            todayIst,
          },
          limits.singleLimitAmberGraceDays,
        )
      : null;

  const pmWaitDays =
    handover.confirmedDate !== null
      ? Math.max(0, diffCalendarDays(handover.claimedDate, handover.confirmedDate))
      : null;

  return {
    state: retailTakeoverDate !== null ? 'completed' : 'running',
    anchorDate,
    claimedDate: handover.claimedDate,
    elapsedDays: dot.elapsedDays,
    statusCode: dot.statusCode,
    daysOverMax: dot.daysOverMax,
    labelText: dot.labelText,
    pmWaitDays,
    pmConfirmDot,
  };
}

// ---------------------------------------------------------------------------
// Rent-free band — ZERO RAG status codes (DM-W315, DM-W346)
// ---------------------------------------------------------------------------

export interface RentFreeBandInput {
  readonly rentFreeStartDate: IsoDate;
  readonly rentFreeDays: number;
  /** Confirmed at agreement signing (DM-W311); defaults to `rentFreeStartDate + rentFreeDays`. */
  readonly rentStartDate?: IsoDate | null;
  /** `T` only when handover is `1402` Confirmed, never a `1401` claim (DM-W346). */
  readonly confirmedHandoverClaimedDate: IsoDate | null;
  readonly goLiveDate: IsoDate | null;
  readonly forecastGoLiveDate: IsoDate | null;
  readonly todayIst: IsoDate;
}

/**
 * Rent-free band metrics (DM-W315, DM-W346).
 * Emits ZERO RAG status codes: rent start never turns any stage dot or project line amber/red.
 */
export interface RentFreeBandOutput {
  readonly rentFreeStartDate: IsoDate;
  readonly rentFreeDays: number;
  readonly rentStartDate: IsoDate;
  readonly handoverMarkDate: IsoDate | null;
  readonly rentFreeDaysLostBeforeHandover: number;
  readonly daysBuildEndsAfterRentStarts: number;
  readonly rentDaysPaidSoFar: number;
}

export function computeRentFreeBand(input: RentFreeBandInput): RentFreeBandOutput {
  if (!Number.isInteger(input.rentFreeDays) || input.rentFreeDays < 0) {
    throw new RangeError(
      `stage-line: rentFreeDays must be a non-negative integer (got ${input.rentFreeDays})`,
    );
  }
  const rentStartDate =
    input.rentStartDate ?? addCalendarDays(input.rentFreeStartDate, input.rentFreeDays);
  const handoverMarkDate = input.confirmedHandoverClaimedDate;

  const refDate = input.confirmedHandoverClaimedDate ?? input.todayIst;
  const rentFreeDaysLostBeforeHandover = Math.min(
    input.rentFreeDays,
    Math.max(0, diffCalendarDays(input.rentFreeStartDate, refDate)),
  );

  const buildEndRef = input.goLiveDate ?? input.forecastGoLiveDate ?? input.todayIst;
  const daysBuildEndsAfterRentStarts = Math.max(0, diffCalendarDays(rentStartDate, buildEndRef));
  const rentDaysPaidSoFar = Math.max(
    0,
    diffCalendarDays(rentStartDate, input.goLiveDate ?? input.todayIst),
  );

  return {
    rentFreeStartDate: input.rentFreeStartDate,
    rentFreeDays: input.rentFreeDays,
    rentStartDate,
    handoverMarkDate,
    rentFreeDaysLostBeforeHandover,
    daysBuildEndsAfterRentStarts,
    rentDaysPaidSoFar,
  };
}

// ---------------------------------------------------------------------------
// Escalation, money-limit OOO, and hierarchy recipient resolution
// (14-worker-and-clocks.md §2.4: DM-W4, DM-W20, DM-W213, DM-W314, DM-W356, DM-W459, DM-W460)
// ---------------------------------------------------------------------------

export type EscalationTriggerKind =
  | 'breach'
  | 'day_3_overdue'
  | 'second_revision'
  | 'three_consecutive_misses';

export interface EscalationOwnerUser {
  readonly id: number;
  readonly reportingManagerId: number | null;
  readonly oooUntil: IsoDate | null;
  readonly active: boolean;
}

export interface EscalationReportingManager {
  readonly id: number;
  readonly oooUntil: IsoDate | null;
  readonly active: boolean;
}

export interface NamedEscalationRecipient {
  readonly userId: number;
  readonly roleCode: number;
  readonly active?: boolean;
}

export interface EscalationResolutionInput {
  readonly stepKey: string;
  readonly triggerKind: EscalationTriggerKind;
  /** True on no-limit tasks (`1.5`, `1.6`, `5.7`, `6.F`, `7.H`, `7.close_assets`): never escalates (DM-W356, DM-W372). */
  readonly noLimit?: boolean;
  /** True on money-limit approvals (`3.4`, `7.H.cost`): never reassigns owner on OOO (DM-W213). */
  readonly isMoneyLimitApproval?: boolean;
  readonly ownerUser: EscalationOwnerUser;
  readonly reportingManager: EscalationReportingManager | null;
  readonly namedRecipients: readonly NamedEscalationRecipient[];
  readonly todayIst: IsoDate;
}

export type EscalationDisplayNote =
  | 'reporting_manager_ooo'
  | 'reporting_manager_unset'
  | 'money_limit_approver_ooo'
  | null;

export interface EscalationResolution {
  readonly targetUserIds: readonly number[]; // empty if noLimit or reporting_manager_id is NULL/inactive
  readonly waitsOnAwayOrBlankManager: boolean; // true when DM-W314 or DM-W213 stops upward climb
  readonly displayNote: EscalationDisplayNote;
  /** Always null on money-limit approvals (DM-W213); escalation never rewrites owner_user_id. */
  readonly reassignTaskOwnerToUserId: number | null;
}

function isUserOooOnDate(oooUntil: IsoDate | null, todayIst: IsoDate): boolean {
  return oooUntil !== null && diffCalendarDays(todayIst, oooUntil) >= 0;
}

function dedupePositiveIds(ids: readonly number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * Deterministic SLA escalation target resolver (14-worker-and-clocks.md §2.4).
 * Precedence:
 * 1. `noLimit === true` -> empty targets, never escalates (`DM-W356`, `DM-W372`).
 * 2. `isMoneyLimitApproval === true` and owner is OOO -> stays on named approver,
 *    never reassigns or climbs to reporting manager (`DM-W213`).
 * 3. Active `namedRecipients` -> exact named users, never substituted by reporting manager.
 * 4. Default reporting manager (`DM-W20`, `DM-W314`):
 *    - null or inactive -> `targetUserIds: []`, `waitsOnAwayOrBlankManager: true`, `'reporting_manager_unset'`.
 *    - OOO (`todayIst <= oooUntil`) -> `targetUserIds: [manager.id]`, `waitsOnAwayOrBlankManager: true`,
 *      `'reporting_manager_ooo'` (stops upward climb).
 *    - active & available -> `targetUserIds: [manager.id]`, `waitsOnAwayOrBlankManager: false`.
 */
export function resolveEscalationTargets(input: EscalationResolutionInput): EscalationResolution {
  if (input.noLimit === true) {
    return {
      targetUserIds: [],
      waitsOnAwayOrBlankManager: false,
      displayNote: null,
      reassignTaskOwnerToUserId: null,
    };
  }

  // DM-W213: Money-limit approval stays on the named approver while OOO; never climbs or reassigns.
  if (
    input.isMoneyLimitApproval === true &&
    isUserOooOnDate(input.ownerUser.oooUntil, input.todayIst)
  ) {
    return {
      targetUserIds: input.ownerUser.active ? [input.ownerUser.id] : [],
      waitsOnAwayOrBlankManager: true,
      displayNote: 'money_limit_approver_ooo',
      reassignTaskOwnerToUserId: null,
    };
  }

  // Named escalation recipients take precedence over reporting manager.
  const activeNamedIds = dedupePositiveIds(
    input.namedRecipients.filter((r) => r.active !== false).map((r) => r.userId),
  );
  if (activeNamedIds.length > 0) {
    return {
      targetUserIds: activeNamedIds,
      waitsOnAwayOrBlankManager: false,
      displayNote: null,
      reassignTaskOwnerToUserId: null,
    };
  }

  // Default reporting manager rule (DM-W20, DM-W314).
  const manager = input.reportingManager;
  if (
    input.ownerUser.reportingManagerId === null ||
    manager === null ||
    !manager.active ||
    manager.id !== input.ownerUser.reportingManagerId
  ) {
    return {
      targetUserIds: [],
      waitsOnAwayOrBlankManager: true,
      displayNote: 'reporting_manager_unset',
      reassignTaskOwnerToUserId: null,
    };
  }

  if (isUserOooOnDate(manager.oooUntil, input.todayIst)) {
    return {
      targetUserIds: [manager.id],
      waitsOnAwayOrBlankManager: true,
      displayNote: 'reporting_manager_ooo',
      reassignTaskOwnerToUserId: null,
    };
  }

  return {
    targetUserIds: [manager.id],
    waitsOnAwayOrBlankManager: false,
    displayNote: null,
    reassignTaskOwnerToUserId: null,
  };
}

// ---------------------------------------------------------------------------
// OOO Task Owner Routing (DM-W4, DM-W213, DM-W314)
// ---------------------------------------------------------------------------

export interface OooTaskOwnerInput {
  readonly ownerUser: EscalationOwnerUser;
  readonly reportingManager: EscalationReportingManager | null;
  readonly isMoneyLimitApproval: boolean;
  readonly waitsIfOoo?: boolean;
  readonly todayIst: IsoDate;
}

export interface OooTaskOwnerResolution {
  readonly effectiveOwnerUserId: number;
  readonly routedToManager: boolean;
  readonly waitsOnAwayOrBlankHolder: boolean;
  readonly reason:
    | 'money_limit_approver_ooo'
    | 'owner_ooo_waits'
    | 'routed_to_reporting_manager'
    | 'reporting_manager_ooo'
    | 'reporting_manager_unset'
    | null;
}

/**
 * Resolves effective task owner when the assigned user may be out of office:
 * - Money-limit approvals (`3.4`, `7.H.cost`): NEVER reassign (`DM-W213`).
 * - Tasks flagged `waitsIfOoo` (e.g. `1.7.refused` on `store.created_by`): wait with owner (`DM-W314`).
 * - Other tasks: route to active, non-OOO reporting manager (`DM-W4`), stopping without upward climb
 *   if manager is blank, inactive, or also OOO (`DM-W314`).
 */
export function resolveOooTaskOwner(input: OooTaskOwnerInput): OooTaskOwnerResolution {
  if (!isUserOooOnDate(input.ownerUser.oooUntil, input.todayIst)) {
    return {
      effectiveOwnerUserId: input.ownerUser.id,
      routedToManager: false,
      waitsOnAwayOrBlankHolder: false,
      reason: null,
    };
  }

  if (input.isMoneyLimitApproval) {
    return {
      effectiveOwnerUserId: input.ownerUser.id,
      routedToManager: false,
      waitsOnAwayOrBlankHolder: true,
      reason: 'money_limit_approver_ooo',
    };
  }

  if (input.waitsIfOoo === true) {
    return {
      effectiveOwnerUserId: input.ownerUser.id,
      routedToManager: false,
      waitsOnAwayOrBlankHolder: true,
      reason: 'owner_ooo_waits',
    };
  }

  const manager = input.reportingManager;
  if (
    input.ownerUser.reportingManagerId === null ||
    manager === null ||
    !manager.active ||
    manager.id !== input.ownerUser.reportingManagerId
  ) {
    return {
      effectiveOwnerUserId: input.ownerUser.id,
      routedToManager: false,
      waitsOnAwayOrBlankHolder: true,
      reason: 'reporting_manager_unset',
    };
  }

  if (isUserOooOnDate(manager.oooUntil, input.todayIst)) {
    return {
      effectiveOwnerUserId: input.ownerUser.id,
      routedToManager: false,
      waitsOnAwayOrBlankHolder: true,
      reason: 'reporting_manager_ooo',
    };
  }

  return {
    effectiveOwnerUserId: manager.id,
    routedToManager: true,
    waitsOnAwayOrBlankHolder: false,
    reason: 'routed_to_reporting_manager',
  };
}

// ---------------------------------------------------------------------------
// Hierarchy Recipient Resolution (DM-W460: Zone -> City -> Cluster -> Store)
// ---------------------------------------------------------------------------

export interface StoreGeographyRef {
  readonly cityId: number;
  readonly zoneId: number | null;
}

export interface RetailHeadGrantRecord {
  readonly userId: number;
  readonly roleCode: number;
  readonly zoneId: number | null;
  readonly cityId: number | null;
  readonly clusterId: number | null;
  readonly revokedAt: string | Date | null;
  readonly userActive: boolean;
  readonly isOutside: boolean;
}

/**
 * Multi-Retail-Head (`9005`) fan-out resolver (14-worker §2.4, DM-W460).
 * Matches ALL active internal users holding a live `9005` `user_role_grant` where:
 * 1. `grant.cityId === store.cityId`, OR
 * 2. `grant.cityId === null && grant.zoneId !== null && grant.zoneId === store.zoneId`, OR
 * 3. `grant.zoneId === null && grant.cityId === null && grant.clusterId === null` (all-India).
 */
export function resolveRetailHeadRecipients(
  storeGeo: StoreGeographyRef,
  grants: readonly RetailHeadGrantRecord[],
): readonly number[] {
  const matched: number[] = [];
  for (const grant of grants) {
    if (
      grant.roleCode !== ROLE_CODE.RETAIL_HEAD ||
      grant.revokedAt !== null ||
      !grant.userActive ||
      grant.isOutside
    ) {
      continue;
    }
    const matchesCity = grant.cityId !== null && grant.cityId === storeGeo.cityId;
    const matchesZone =
      grant.cityId === null &&
      grant.zoneId !== null &&
      storeGeo.zoneId !== null &&
      grant.zoneId === storeGeo.zoneId;
    const matchesAllIndia =
      grant.zoneId === null && grant.cityId === null && grant.clusterId === null;

    if (matchesCity || matchesZone || matchesAllIndia) {
      matched.push(grant.userId);
    }
  }
  return dedupePositiveIds(matched).sort((a, b) => a - b);
}

export interface StoreAssignmentOverrideRecord {
  readonly storeId: number;
  readonly userId: number;
  readonly roleCode: number;
  readonly revokedAt: string | Date | null;
  readonly userActive: boolean;
}

export interface ClusterRecord {
  readonly id: number;
  readonly active: boolean;
  readonly storeManagerUserId: number | null;
  readonly storeManagerActive?: boolean;
}

export interface ClusterGrantRecord {
  readonly userId: number;
  readonly roleCode: number;
  readonly clusterId: number | null;
  readonly revokedAt: string | Date | null;
  readonly userActive: boolean;
}

export interface ClusterStoreManagerInput {
  readonly storeId: number;
  readonly clusterId: number | null;
  readonly cluster: ClusterRecord | null;
  readonly storeAssignments: readonly StoreAssignmentOverrideRecord[];
  readonly clusterGrants: readonly ClusterGrantRecord[];
}

export interface ClusterStoreManagerResolution {
  readonly userIds: readonly number[];
  readonly source: 'store_override' | 'cluster' | 'none';
}

/**
 * 1 Store Manager (`9014`) per Cluster with per-store override resolver (14-worker §2.4, DM-W460).
 * Checks active per-store `user_store_assignment` overrides first; otherwise resolves
 * active `cluster.storeManagerUserId` plus any live cluster-scoped `9014` `user_role_grant`.
 */
export function resolveClusterStoreManagerRecipients(
  input: ClusterStoreManagerInput,
): ClusterStoreManagerResolution {
  const overrideIds = dedupePositiveIds(
    input.storeAssignments
      .filter(
        (a) =>
          a.storeId === input.storeId &&
          a.roleCode === ROLE_CODE.STORE_MANAGER &&
          a.revokedAt === null &&
          a.userActive,
      )
      .map((a) => a.userId),
  ).sort((a, b) => a - b);

  if (overrideIds.length > 0) {
    return { userIds: overrideIds, source: 'store_override' };
  }

  if (input.clusterId === null) {
    return { userIds: [], source: 'none' };
  }

  const clusterIds: number[] = [];
  if (
    input.cluster !== null &&
    input.cluster.id === input.clusterId &&
    input.cluster.active &&
    input.cluster.storeManagerUserId !== null &&
    input.cluster.storeManagerActive !== false
  ) {
    clusterIds.push(input.cluster.storeManagerUserId);
  }

  for (const grant of input.clusterGrants) {
    if (
      grant.roleCode === ROLE_CODE.STORE_MANAGER &&
      grant.clusterId === input.clusterId &&
      grant.revokedAt === null &&
      grant.userActive
    ) {
      clusterIds.push(grant.userId);
    }
  }

  const resolved = dedupePositiveIds(clusterIds).sort((a, b) => a - b);
  return {
    userIds: resolved,
    source: resolved.length > 0 ? 'cluster' : 'none',
  };
}
