// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Pure Chapter 1 predicates (A1). Service code loads rows, then these functions
 * decide the boolean passed into executeStateTransition.
 */
import {
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  HANDOVER_CONDITION_STATUS,
  ROLE_CODE,
} from '@tvastar/core';

export const ENGINEERING_LIMITS = {
  power_load_kw: 5,
  ceiling_height_ft: 10,
  carpet_area_sqft: 350,
  frontage_ft: 12,
} as const;

export const PART_C_BASE_ROLE_CODES: readonly number[] = [
  ROLE_CODE.CITY_HEAD,
  ROLE_CODE.RETAIL_HEAD,
  ROLE_CODE.PROJECT_HEAD,
];

export interface EngineeringReadings {
  readonly power_load_kw: number;
  readonly ceiling_height_ft: number;
  readonly carpet_area_sqft: number;
  readonly frontage_ft: number;
}

export interface ChecklistAnswerSignal {
  readonly is_critical: boolean;
  readonly is_blocker_item: boolean;
  readonly result_code: number;
}

export interface PartCTurnSignal {
  readonly role_code: number;
  readonly status_code: number;
}

export interface HandoverConditionSignal {
  readonly status_code: number;
  readonly go_ahead_status_code: number | null;
  readonly proj_head_eval_code: number | null;
  readonly vp_settle_code: number | null;
  readonly org_estimate_approved_id: string | null;
}

export interface CameraProofSignal {
  readonly capture_source_code: number;
  readonly captured_at_utc?: string | null;
  readonly gps_lat_e6?: number | null;
  readonly gps_lng_e6?: number | null;
}

const GO_AHEAD_WITH_CONDITIONS = 9482;
const PROJ_HEAD_EVAL_STOP = 9476;
const VP_SETTLE_ACCEPTED = 9477;
const VP_SETTLE_ORG = 9478;
const VP_SETTLE_LANDLORD = 9479;
const ANSWER_FAIL = 4102;
const ANSWER_BLOCKER = 4104;

/** Readings below the Chapter 1 engineering floor. Slugs are machine tokens. */
export function engineeringBreachSlugs(readings: EngineeringReadings): string[] {
  const slugs: string[] = [];
  if (readings.power_load_kw < ENGINEERING_LIMITS.power_load_kw) slugs.push('power_load_kw_below_limit');
  if (readings.ceiling_height_ft < ENGINEERING_LIMITS.ceiling_height_ft) {
    slugs.push('ceiling_height_ft_below_limit');
  }
  if (readings.carpet_area_sqft < ENGINEERING_LIMITS.carpet_area_sqft) {
    slugs.push('carpet_area_sqft_below_limit');
  }
  if (readings.frontage_ft < ENGINEERING_LIMITS.frontage_ft) slugs.push('frontage_ft_below_limit');
  return slugs;
}

/**
 * CFO joins Part C only when this is true (DM-W439).
 * Critical Part A fails, Part B blocker fails, or a reading under the floor.
 */
export function deriveHasRisk(input: {
  readonly readings?: EngineeringReadings | null;
  readonly answers: readonly ChecklistAnswerSignal[];
}): { readonly hasRisk: boolean; readonly riskSummary: string | null } {
  const slugs = input.readings ? engineeringBreachSlugs(input.readings) : [];
  for (const answer of input.answers) {
    if (answer.is_critical && answer.result_code === ANSWER_FAIL) slugs.push('critical_item_failed');
    if (
      answer.is_blocker_item &&
      (answer.result_code === ANSWER_FAIL || answer.result_code === ANSWER_BLOCKER)
    ) {
      slugs.push('blocker_item_failed');
    }
  }
  if (slugs.length === 0) return { hasRisk: false, riskSummary: null };
  return { hasRisk: true, riskSummary: slugs[0] ?? 'reading_below_limit' };
}

/** Latest Part C round is complete, including CFO iff has_risk (DM-W439). */
export function allPartCTurnsApprovedOrOverruled(input: {
  readonly turns: readonly PartCTurnSignal[];
  readonly hasRisk: boolean;
  readonly riskNoteConfirmed: boolean;
  readonly openBlockerCount: number;
}): boolean {
  if (input.openBlockerCount > 0) return false;
  const byRole = new Map<number, number>();
  for (const turn of input.turns) byRole.set(turn.role_code, turn.status_code);
  for (const roleCode of PART_C_BASE_ROLE_CODES) {
    const status = byRole.get(roleCode);
    if (
      status !== APPROVAL_TURN_STATUS.APPROVED &&
      status !== APPROVAL_TURN_STATUS.OVERRULED_WITH_JUSTIFICATION
    ) {
      return false;
    }
  }
  if (!input.hasRisk) return true;
  return byRole.get(ROLE_CODE.CFO) === APPROVAL_TURN_STATUS.APPROVED && input.riskNoteConfirmed;
}

export function isLiveCameraProof(proof: CameraProofSignal & { readonly gps_signal_unavailable?: boolean | null }): boolean {
  const hasGpsFix = proof.gps_lat_e6 != null && proof.gps_lng_e6 != null;
  const hasIndoorTimeoutFlag =
    proof.gps_signal_unavailable === true && proof.gps_lat_e6 == null && proof.gps_lng_e6 == null;
  return (
    proof.capture_source_code === CAPTURE_SOURCE.CAMERA &&
    proof.captured_at_utc != null &&
    proof.captured_at_utc !== '' &&
    (hasGpsFix || hasIndoorTimeoutFlag)
  );
}

/** 1303, or 1304 with a go-ahead / Org estimate / VP settlement (DM-W346). */
export function handoverConditionAllowsSiteConfirm(row: HandoverConditionSignal): boolean {
  if (row.status_code === HANDOVER_CONDITION_STATUS.MET) return true;
  if (row.status_code !== HANDOVER_CONDITION_STATUS.NOT_MET) return false;
  if (row.org_estimate_approved_id != null) return true;
  if (row.vp_settle_code === VP_SETTLE_ACCEPTED) return true;
  return (
    row.go_ahead_status_code === GO_AHEAD_WITH_CONDITIONS &&
    row.proj_head_eval_code !== PROJ_HEAD_EVAL_STOP &&
    row.vp_settle_code !== VP_SETTLE_ORG &&
    row.vp_settle_code !== VP_SETTLE_LANDLORD
  );
}

export function allHandoverConditionsSettled(rows: readonly HandoverConditionSignal[]): boolean {
  return rows.every(handoverConditionAllowsSiteConfirm);
}
