// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 7 deterministic guards (slice 011-tvastra-ch7, 27-ch7 §2.4). Pure TypeScript, no I/O (A1).
 * Money is integer paise in `bigint` (E3); dates are IST calendar dates (E4).
 *
 * - visit-guards:   authority, completeness, fixed 30-day grid, dual-submission reconcile, decline window
 * - action-guards:  executor default resolution, confirm/close eligibility, 2-return escalation
 * - upkeep-guards:  event photo completeness, rolling service due date (7.F)
 * - mod-guards:     cost approver order (DM-W67), revision points, register owner, withdrawal path
 */
import { addCalendarDays, addCalendarMonths, diffCalendarDays, type IsoDate } from '../india-time.js';

// ---------------------------------------------------------------------------
// Codes (E1) — seeded in 10-schema.sql §15A
// ---------------------------------------------------------------------------

export const CH7_VISIT_STATUS = { DUE: 7001, VISITED: 7002, OVERDUE: 7003, DECLINED: 7004, CANCELLED: 7005 } as const;
export const CH7_ACTION_STATUS = {
  OPEN: 7101, CLOSED: 7102, FIX_AWAITS_SM: 7103, REOPENED: 7104, SM_CONFIRMED: 7105,
} as const;
export const CH7_UPKEEP_STATUS = { DUE: 7201, DONE: 7202, CANCELLED: 7203 } as const;
export const CH7_MOD_STATUS = {
  REQUESTED: 7310, IN_REVIEW: 7320, REVISION: 7330, APPROVED: 7340, PARTIAL: 7350,
  COMPLETE: 7360, WITHDRAWN: 7370, CANCEL_PENDING: 7380, CANCELLED: 7390,
} as const;
export const CH7_ROLE = {
  PM: 9002, PROJ_HEAD: 9003, CITY_FM: 9012, CENTRAL_FM: 9013, STORE_MGR: 9014,
  CPO: 9016, CEO: 9017, VENDOR_SITE: 9021, OPENING_TEAM: 9025,
} as const;
/** 12,00,000 INR pre-tax in paise (DM-W67). */
export const CH7_CAPEX_CEO_THRESHOLD_PAISE = 120_000_000n;
export const CH7_ACTION_DUE_DAYS = 7;
export const CH7_VISIT_GRID_DAYS = 30;

const RESULT_FAIL = 4102;
const RESULT_NA = 4103;

// ---------------------------------------------------------------------------
// visit-guards
// ---------------------------------------------------------------------------

export interface VisitAnswerInput {
  readonly templateItemId: string;
  readonly resultCode: number;
  readonly photoFileId?: string | null;
  readonly photoCaptureSourceCode?: number | null;
}

export interface VisitTemplateItem {
  readonly id: string;
  readonly requiresPhoto: boolean;
  readonly naAllowed: boolean;
}

export type VisitCheckResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'MISSING_ANSWERS' | 'INVALID_RESULT' | 'NA_NOT_ALLOWED' | 'PHOTO_REQUIRED' | 'CAMERA_PROOF_REQUIRED'; readonly itemIds: readonly string[] };

/** 7.A: every template item answered; photo required on 4102 and on requires_photo items; camera (9301) only (DM-W309). */
export function checkVisitComplete(
  items: readonly VisitTemplateItem[],
  answers: readonly VisitAnswerInput[],
): VisitCheckResult {
  const byItem = new Map(answers.map((a) => [a.templateItemId, a] as const));
  const missing = items.filter((i) => !byItem.has(i.id)).map((i) => i.id);
  if (missing.length > 0) return { ok: false, reason: 'MISSING_ANSWERS', itemIds: missing };
  const invalid = answers.filter((a) => a.resultCode < 4101 || a.resultCode > 4103).map((a) => a.templateItemId);
  if (invalid.length > 0) return { ok: false, reason: 'INVALID_RESULT', itemIds: invalid };
  const badNa = items.filter((i) => !i.naAllowed && byItem.get(i.id)?.resultCode === RESULT_NA).map((i) => i.id);
  if (badNa.length > 0) return { ok: false, reason: 'NA_NOT_ALLOWED', itemIds: badNa };
  const needsPhoto = items.filter((i) => {
    const a = byItem.get(i.id);
    return a !== undefined && a.resultCode !== RESULT_NA && (a.resultCode === RESULT_FAIL || i.requiresPhoto);
  });
  const noPhoto = needsPhoto.filter((i) => !byItem.get(i.id)?.photoFileId).map((i) => i.id);
  if (noPhoto.length > 0) return { ok: false, reason: 'PHOTO_REQUIRED', itemIds: noPhoto };
  const gallery = needsPhoto.filter((i) => byItem.get(i.id)?.photoCaptureSourceCode !== 9301).map((i) => i.id);
  if (gallery.length > 0) return { ok: false, reason: 'CAMERA_PROOF_REQUIRED', itemIds: gallery };
  return { ok: true };
}

/** Answers that spawn a 7-calendar-day action item on submit (4102 only). */
export function failedItemIds(answers: readonly VisitAnswerInput[]): string[] {
  return answers.filter((a) => a.resultCode === RESULT_FAIL).map((a) => a.templateItemId);
}

/** Fixed 30-day grid: visit_no 1 = go_live + 30d (DM-W5, DM-W191). */
export function computeNextFixedVisitDate(goLiveDate: IsoDate, visitNo: number): IsoDate {
  if (!Number.isInteger(visitNo) || visitNo < 1) throw new RangeError('visitNo must be a positive integer.');
  return addCalendarDays(goLiveDate, CH7_VISIT_GRID_DAYS * visitNo);
}

export interface VisitAuthorityInput {
  readonly actorUserId: string;
  readonly actorRoleCodes: readonly number[];
  /** Store City FM with scope over this store (RLS-verified by caller). */
  readonly actorIsCityFmInScope: boolean;
  /** Active, non-revoked delegations: store-manager user ids, with scope code 9593/9594 and optional visit id. */
  readonly delegations: readonly { readonly storeMgrUserId: string; readonly scopeCode: number; readonly fmVisitId: string | null }[];
  readonly visitId: string;
  /** Store Manager covers this store via cluster or per-store override (DM-W460). */
  readonly actorCoversStoreAsSm: boolean;
}

export function checkVisitAuthority(input: VisitAuthorityInput): { readonly allowed: boolean; readonly via: 'city_fm' | 'delegation' | null } {
  if (input.actorRoleCodes.includes(9012) && input.actorIsCityFmInScope) return { allowed: true, via: 'city_fm' };
  if (input.actorRoleCodes.includes(9014) && input.actorCoversStoreAsSm) {
    const ok = input.delegations.some((d) =>
      d.storeMgrUserId === input.actorUserId && (d.scopeCode === 9594 || (d.scopeCode === 9593 && d.fmVisitId === input.visitId)));
    if (ok) return { allowed: true, via: 'delegation' };
  }
  return { allowed: false, via: null };
}

/** Store Manager decline: only while the visit is Due and todayIst <= due_on (DM-W191). */
export function canDeclineVisit(statusCode: number, dueOn: IsoDate, todayIst: IsoDate): boolean {
  return statusCode === CH7_VISIT_STATUS.DUE && diffCalendarDays(todayIst, dueOn) >= 0;
}

/** Dual submission: identical result sets merge silently, any difference is a conflict (G-ch7-25). */
export function reconcileVisitSubmission(
  existing: readonly Pick<VisitAnswerInput, 'templateItemId' | 'resultCode'>[],
  incoming: readonly Pick<VisitAnswerInput, 'templateItemId' | 'resultCode'>[],
): 'auto_merged' | 'conflict' {
  if (existing.length !== incoming.length) return 'conflict';
  const a = new Map(existing.map((x) => [x.templateItemId, x.resultCode] as const));
  for (const row of incoming) if (a.get(row.templateItemId) !== row.resultCode) return 'conflict';
  return 'auto_merged';
}

// ---------------------------------------------------------------------------
// action-guards
// ---------------------------------------------------------------------------

export interface ExecutorDefault {
  readonly cityId: string | null;
  readonly defaultExecutorRoleCode: number;
  readonly defaultVendorCompanyId: string | null;
  readonly active: boolean;
}

/** City-specific standing default wins, else all-cities fallback, else null (DM-W48). */
export function resolveActionExecutorDefault(defaults: readonly ExecutorDefault[], cityId: string): ExecutorDefault | null {
  const live = defaults.filter((d) => d.active);
  return live.find((d) => d.cityId === cityId) ?? live.find((d) => d.cityId === null) ?? null;
}

/**
 * 7103 -> 7105 needs a covering Store Manager; 7105 -> 7102 needs Central FM; 7103 -> 7102 only when
 * the store has zero Store Manager coverage (DM-W460, Proposal #15).
 */
export function canConfirmOrCloseAction(input: {
  readonly statusCode: number;
  readonly actorRoleCodes: readonly number[];
  readonly storeHasStoreMgrCoverage: boolean;
  readonly actorCoversStoreAsSm: boolean;
}): { readonly allowed: boolean; readonly toCode: number | null } {
  const { statusCode, actorRoleCodes } = input;
  if (statusCode === CH7_ACTION_STATUS.FIX_AWAITS_SM && actorRoleCodes.includes(9014) && input.actorCoversStoreAsSm) {
    return { allowed: true, toCode: CH7_ACTION_STATUS.SM_CONFIRMED };
  }
  if (statusCode === CH7_ACTION_STATUS.SM_CONFIRMED && actorRoleCodes.includes(9013)) {
    return { allowed: true, toCode: CH7_ACTION_STATUS.CLOSED };
  }
  if (statusCode === CH7_ACTION_STATUS.FIX_AWAITS_SM && actorRoleCodes.includes(9013) && !input.storeHasStoreMgrCoverage) {
    return { allowed: true, toCode: CH7_ACTION_STATUS.CLOSED };
  }
  return { allowed: false, toCode: null };
}

/** H4: the 2nd Central FM return escalates (SLA escalated, 9921). */
export function checkActionReturnEscalation(returnCountAfter: number, maxReturns = 2): { readonly escalate: boolean } {
  return { escalate: returnCountAfter >= maxReturns };
}

// ---------------------------------------------------------------------------
// upkeep-guards
// ---------------------------------------------------------------------------

export interface EventPhotoLink {
  readonly photoSlotCode: number | null;
  readonly captureSourceCode: number;
}

/** Default per-kind minimum photo counts (Settings md_47 may override via the third argument). */
export const CH7_DEFAULT_EVENT_MIN_COUNTS: Readonly<Record<number, Readonly<Record<number, number>>>> = {
  9610: { 9381: 1, 9382: 1 },
  9620: { 9383: 1 },
  9630: { 9384: 1 },
  9635: { 9384: 1 },
};

export function checkEventPhotosComplete(
  kindCode: number,
  links: readonly EventPhotoLink[],
  minCounts: Readonly<Record<number, Readonly<Record<number, number>>>> = CH7_DEFAULT_EVENT_MIN_COUNTS,
): { readonly ok: true } | { readonly ok: false; readonly reason: 'CAMERA_PROOF_REQUIRED' | 'PHOTOS_MISSING'; readonly missingSlots: readonly number[] } {
  const need = minCounts[kindCode];
  if (need === undefined) return { ok: false, reason: 'PHOTOS_MISSING', missingSlots: [] };
  if (links.some((l) => l.captureSourceCode !== 9301)) return { ok: false, reason: 'CAMERA_PROOF_REQUIRED', missingSlots: [] };
  const missing = Object.entries(need)
    .filter(([slot, n]) => links.filter((l) => l.photoSlotCode === Number(slot)).length < n)
    .map(([slot]) => Number(slot));
  return missing.length === 0 ? { ok: true } : { ok: false, reason: 'PHOTOS_MISSING', missingSlots: missing };
}

/**
 * 7.F rolling reminder: next due date counts from the SERVER-received IST date, never the phone date
 * (DM-W19). 9640/9650 +90 calendar days; 9660 battery +24 calendar months; 9670 QR +180 days.
 */
export function computeNextServiceDueDate(
  kindCode: number,
  serverReceivedIstDate: IsoDate,
  serviceDate?: IsoDate,
): IsoDate {
  if (serviceDate !== undefined && diffCalendarDays(serverReceivedIstDate, serviceDate) > 0) {
    throw new RangeError('service date cannot be after the server receipt date.');
  }
  switch (kindCode) {
    case 9640:
    case 9650:
      return addCalendarDays(serverReceivedIstDate, 90);
    case 9660:
      return addCalendarMonths(serverReceivedIstDate, 24);
    case 9670:
      return addCalendarDays(serverReceivedIstDate, 180);
    default:
      throw new RangeError(`Unsupported service kind ${kindCode}.`);
  }
}

// ---------------------------------------------------------------------------
// mod-guards
// ---------------------------------------------------------------------------

/**
 * Cost approvers (DM-W67): pre-tax < 12,00,000 INR -> CPO (9016) only; >= threshold -> CPO then CEO (9017).
 * `prevPaise` is the earlier estimate (null on the first); crossing is judged on the NEW estimate alone.
 */
export function resolveModCostApprovers(
  prevPaise: bigint | null,
  nextPaise: bigint,
  thresholdPaise: bigint = CH7_CAPEX_CEO_THRESHOLD_PAISE,
): readonly [9016] | readonly [9016, 9017] {
  if (nextPaise < 0n || thresholdPaise <= 0n || (prevPaise !== null && prevPaise < 0n)) {
    throw new RangeError('Estimate and threshold must be non-negative paise.');
  }
  return nextPaise >= thresholdPaise ? [9016, 9017] : [9016];
}

export function checkAllRevisionPointsAnswered(points: readonly { readonly replyText: string | null }[]): boolean {
  return points.length > 0 && points.every((p) => p.replyText !== null && p.replyText.trim() !== '');
}

/** PM owns the asset register until handover is signed (6103); then City FM (DM-W434). */
export function resolveRegisterOwnerRole(handoverSigned: boolean): 9002 | 9012 {
  return handoverSigned ? 9012 : 9002;
}

export function evaluateWithdrawalPath(
  hasExecution: boolean,
  hasPoOrPayment: boolean,
  noCommitmentConfirmed: boolean,
): 'direct_withdraw' | 'request_cancellation' {
  return !hasExecution && !hasPoOrPayment && noCommitmentConfirmed ? 'direct_withdraw' : 'request_cancellation';
}
