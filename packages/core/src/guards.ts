// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0B)
// packages/core/src/guards.ts
// Deterministic state-transition guards covering all 374 rows of `tvastar.state_transition`
// (specs/015-tvastra-lld/10-schema.sql §15B, E12, A1).
// Pure TypeScript: zero DB/HTTP/filesystem imports, zero hardcoded role policy maps (DM-W459).

import type { ApiErrorCode, CodeInt } from './api/envelope.js';
import {
  CAPTURE_SOURCE,
  FINAL_BILL_STATUS,
  HANDOVER_OFFER_STATUS,
  OCC_HOLD_POINT_DAYS,
  OCC_MAX_SCHEDULE_DAY,
  CPO_ISSUE_STATUS,
  ROLE_CODE,
  ROLE_CODE_CPO_REPORTER,
  SITE_KIND,
  UNFIT_RECOVERY_STATUS,
  WALKTHROUGH_STATUS,
  isRetiredCode,
} from './codes.js';
import { evaluateUndoWindow } from './india-time.js';

/** Phase 2 CPO ticketing guard inputs (016-tvastra-cpo-ticketing, C01). */
export interface CpoGuardContextFields {
  readonly siteKindCode?: CodeInt | null;
  readonly reporterUserId?: number | string | null;
  readonly assignedToUserId?: number | string | null;
  readonly needsRestoration?: boolean;
  readonly containedAtUtc?: Date | string | null;
  readonly restorationFloorHours?: number | null;
  readonly cureOverrideApproved?: boolean;
  readonly reasonText?: string | null;
  readonly repairProofFileId?: string | null;
  readonly priorRepairProofFileId?: string | null;
}

export interface GuardContext extends CpoGuardContextFields {
  readonly fromCode?: CodeInt;
  readonly toCode?: CodeInt;
  readonly actorRoleCode?: CodeInt;
  readonly actorRoleCodes?: readonly CodeInt[];
  readonly actorUserId?: number | string | null;

  // Store 1008/1009 1-IST-calendar-day undo window (DM-W420, DM-W438)
  readonly cancelledOrClosedAtUtc?: Date | string | null;
  readonly undoWindowClosedAtUtc?: Date | string | null;
  readonly priorStatusCode?: CodeInt | null;
  readonly nowUtc?: Date | string;

  // Ch 5 readiness before 5.6 Fit/Unfit (DM-W449, DM-W330, DM-W13)
  readonly adminTakeoverComplete?: boolean; // 5.1
  readonly retailTakeoverComplete?: boolean; // 5.2
  readonly walkthroughComplete?: boolean; // 5.3
  readonly virtualSignoffStatusCode?: CodeInt | null; // 5.5 must be 5340
  readonly virtualSignoffComplete?: boolean; // boolean alternative for 5.5
  readonly hasRefusedLicence?: boolean; // 5203 freezes 5104 Live (DM-W330)
  readonly hasOpenRetailCriticalSnag?: boolean; // blocks Fit/Live (DM-W13)

  // Camera-first capture proof (DM-W18, DM-W309)
  readonly cameraPhotoPresent?: boolean;
  readonly captureSourceCode?: CodeInt | null; // 9301 Camera capture

  // Ch 4 construction start gate (DM-W433: M2, 1.7, 2.G, 3.6, 3.7)
  readonly agreementSignedM2?: boolean;
  readonly siteHandoverConfirmed?: boolean;
  readonly designPackAccepted?: boolean;
  readonly allPoUploaded?: boolean;
  readonly packageAdvancesPaid?: boolean;
  readonly storeFrozenByHardBlocker?: boolean;

  // ServiceHub 16-day schedule cap & hold-point days [1, 6, 12, 14, 16] (DM-W446, DM-W447)
  readonly isOccProject?: boolean;
  readonly scheduleMaxDay?: number;
  readonly holdPointDays?: readonly number[];

  // Ch 6 post-payment NDC only (DM-W450: 6008 reachable only from 6007 Paid)
  readonly finalBillStatusCode?: CodeInt | null;
  readonly ndcVerified?: boolean;

  // Place 82/83 handover offer & Opening Team 9025 restriction (DM-W437)
  readonly offeredRecipientUserId?: number | string | null;
  readonly taskHandoverStatusCode?: CodeInt | null;

  // Generic per-guard boolean flags so all 374 state_transition rows evaluate cleanly
  readonly flags?: Readonly<Record<string, boolean | undefined>>;
}

export type GuardVerdict =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly code: ApiErrorCode;
      readonly guardKey: string;
      readonly reason: string;
      readonly message: string;
    };

function allow(): GuardVerdict {
  return { allowed: true };
}

function deny(
  code: ApiErrorCode,
  guardKey: string,
  reason: string,
  message: string,
): GuardVerdict {
  return { allowed: false, code, guardKey, reason, message };
}

/** Guard keys whose camera-first photo proof is checked directly (`DM-W18`, `DM-W309`). */
export const CAMERA_FIRST_GUARD_KEYS: ReadonlySet<string> = new Set([
  'camera_first_photo_required',
  'camera_photo_required',
  'assigned_pm_with_camera_photos_and_conditions',
  'daily_report_has_photo_proof',
  'pm_retest_passed_fresh_photo',
  'pm_retest_failed_fresh_photo',
  'ch7_action_has_photographed_source',
]);

/** CPO guard keys with dedicated deterministic evaluators (C01, CPO-06/07, DMW-188/190/231). */
export const CPO_SPECIALIZED_GUARD_KEYS: ReadonlySet<string> = new Set([
  'cpo_camera_proof_required',
  'cpo_bis_cure_restoration_floor',
  'cpo_site_confirmer_or_reporter',
  'cpo_rework_reason_min_10',
  'cpo_reopen_fresh_proof',
  'cpo_refuse_reason_min_5',
  'cpo_store_closed_past_undo',
]);

/** Guard keys handled by dedicated deterministic evaluators before generic flag fallback. */
export const SPECIALIZED_GUARD_KEYS: ReadonlySet<string> = new Set([
  'retail_head_undo_within_1_day',
  'store_cancel_or_close_undo',
  'resume_to_prior_state',
  'ch7_store_closed_past_undo',
  'takeovers_walkthrough_and_vsignoff_complete',
  'ch5_golive_fit',
  'ch5_golive_unfit',
  'ch4_start_gate_clear',
  'ch4_entry_gate_cleared',
  'occ_schedule_within_16d',
  'ndc_requires_paid_bill',
  'ch6.bill_ndc_verified',
  'offered_recipient_accepts',
  'offered_recipient_declines',
  'action_completed',
  ...CAMERA_FIRST_GUARD_KEYS,
  ...CPO_SPECIALIZED_GUARD_KEYS,
]);

/** Exact set of all 222 non-null `guard_key` values seeded in `tvastar.state_transition` (`10-schema.sql` §15B). */
export const SCHEMA_TRANSITION_GUARD_KEYS: ReadonlySet<string> = new Set([
  'action_completed', 'advance_paid_zero_or_ch2_credited', 'agency_proposes_design_rule',
  'agency_resubmits_all_points_replied', 'all_part_c_turns_approved_or_overruled',
  'all_quality_checks_and_signers_complete', 'all_revision_points_answered',
  'all_revision_points_replied', 'all_three_deliverables_2004', 'assigned_approver_or_ooo_manager',
  'assigned_pm_with_camera_photos_and_conditions', 'assigned_pm_with_reason_site_not_handed_over',
  'bedrock_50_usd_monthly_hard_stop', 'bedrock_invoke_failed', 'bedrock_invoke_started',
  'bedrock_invoke_succeeded', 'bedrock_refused_or_invalid_schema', 'boq_lines_priced_and_no_rc_cleared',
  'both_deviation_turns_approved_same_version', 'capex_approver_matches_threshold_and_not_frozen',
  'capex_return_has_revision_points', 'carryover_or_direct_po_upload_confirmed', 'ch4_entry_gate_cleared',
  'ch4_stage1_open_on_day1', 'ch4_stage_bootstrap', 'ch5_design_check_ai_result',
  'ch5_design_check_clear', 'ch5_design_check_manual', 'ch5_gap_flag_close', 'ch5_golive_fit',
  'ch5_golive_unfit', 'ch5_licence_create', 'ch5_licence_receive', 'ch5_licence_refuse',
  'ch5_licence_resolve', 'ch5_recovery_ack', 'ch5_recovery_done', 'ch5_snag_pm_confirm_fix',
  'ch5_snag_pm_reopen', 'ch5_snag_pm_request_revision', 'ch5_snag_pm_return', 'ch5_snag_pm_verify',
  'ch5_snag_raise', 'ch5_snag_raiser_close', 'ch5_snag_raiser_dispute', 'ch5_snag_raiser_resubmit',
  'ch5_snag_vendor_rectify', 'ch5_vsignoff_all_approved', 'ch5_vsignoff_return',
  'ch5_walkthrough_complete', 'ch5_walkthrough_resubmit', 'ch6.asset_change_approved',
  'ch6.asset_change_completed', 'ch6.asset_change_requested', 'ch6.asset_change_resubmitted',
  'ch6.asset_change_returned', 'ch6.asset_change_withdrawn', 'ch6.asset_create_owner',
  'ch6.asset_disposal_proof_complete', 'ch6.asset_exception_returned', 'ch6.asset_proof_exception',
  'ch6.asset_transfer_proof_complete', 'ch6.bill_check_started', 'ch6.bill_due_now_cleared',
  'ch6.bill_ndc_verified', 'ch6.bill_pass_to_finance', 'ch6.bill_payment_reversed',
  'ch6.bill_ratify_over_po', 'ch6.bill_ratify_within_po', 'ch6.bill_return_points_present',
  'ch6.bill_revision_replied', 'ch6.bill_upload_allowed', 'ch6.handover_after_golive',
  'ch6.handover_fm_sign', 'ch6.handover_return_points_present', 'ch6.handover_slot_na',
  'ch6.handover_slot_returned', 'ch6.handover_slot_uploaded', 'ch6.handover_submit_ready',
  'ch6.over_po_both_approved', 'ch6.over_po_returned', 'ch6.retention_created_on_ratify',
  'ch6.retention_due_date_reached', 'ch6.retention_fully_released', 'ch6.retention_hold_lifted',
  'ch6.retention_hold_reason_present', 'ch6.verification_incomplete_decl', 'ch6.verification_opened',
  'ch6.verification_variance_closed', 'ch6.verification_zero_variance', 'ch7_action_evidence_reviewed',
  'ch7_action_has_photographed_source', 'ch7_action_no_store_mgr_assigned',
  'ch7_action_proof_and_executor_ok', 'ch7_action_refuse_has_reason', 'ch7_action_reopen_has_reason',
  'ch7_action_return_has_reason', 'ch7_action_sm_assigned_to_store', 'ch7_event_or_service_complete',
  'ch7_mod_all_points_answered', 'ch7_mod_cancel_approved_by_ph', 'ch7_mod_commitment_exists_or_uncertain',
  'ch7_mod_estimate_valid', 'ch7_mod_no_commitment_verified', 'ch7_mod_one_completion_part_valid',
  'ch7_mod_proof_and_outcome_complete', 'ch7_mod_return_execution_has_reason',
  'ch7_mod_return_has_points', 'ch7_mod_scope_and_all_cost_approved', 'ch7_mod_store_live_verified',
  'ch7_store_closed_past_undo', 'ch7_store_live_has_golive', 'ch7_visit_complete_and_authorised',
  'ch7_visit_delegated_before_due', 'ch7_visit_new_time_valid', 'ch7_visit_past_midnight_ist',
  'ch7_visit_reschedule_missed', 'channel_delivery_succeeded', 'daily_report_complete_and_scoped',
  'daily_report_has_photo_proof', 'daily_update_due_row', 'decision_note_required',
  'delay_post_miss_valid_reason', 'deliverable_file_uploaded_no_cross_store_boq',
  'deviation_cycle_approved', 'escalated_after_two_revisions', 'estimate_all_lines_priced_and_not_frozen',
  'finance_confirmed_zero_advance', 'finance_connector_accepted', 'finance_connector_error',
  'finance_or_worker_retry', 'finance_records_earlier_or_zero_advance',
  'finance_returns_wrong_signed_record', 'finance_tracker_utr_synced', 'gc_cap_or_uploaded_po_valid',
  'hard_blocker_open', 'head_accepts_evidence', 'head_rejects_removal_evidence',
  'historical_live_store_import', 'human_confirms_manual_values', 'human_confirms_parsed_values',
  'late_daily_report_preserves_late_flag', 'm1_suspended_by_withdrawal_or_edit', 'm2_reached',
  'offered_recipient_accepts', 'offered_recipient_declines', 'pack_has_all_required_files',
  'parser_error_or_ai_budget_stop', 'parser_extracted_draft', 'part_c_cycle_opened',
  'past_task_due_at', 'pi_parsed_and_confirmed', 'pi_verified_or_bill_finance_checked',
  'pm_accepts_released_pack_no_open_issues', 'pm_acknowledges_sdr_no_open_rfi',
  'pm_attaches_deviation_impacts', 'pm_invalidated_done_on_return', 'pm_online_confirm_reviewed',
  'pm_online_delay_decision', 'pm_online_delay_reject_with_reason',
  'pm_or_finance_passes_pi_to_finance_tracker', 'pm_own_daily_report_complete',
  'pm_own_late_report_preserves_late_flag', 'pm_raises_pack_issue', 'pm_retest_failed_fresh_photo',
  'pm_retest_passed_fresh_photo', 'pm_return_has_revision_points', 'po_excel_parsed_and_confirmed',
  'prior_quality_stage_signed', 'procurement_cancel_with_reason', 'proj_head_approves_extra_work',
  'proj_head_confirms_vendor_allocation', 'proj_head_decides_challenge', 'proj_head_direction_to_agency',
  'proj_head_direction_to_retail_coord', 'proj_head_dispute_decision',
  'proj_head_requests_cost_days_correction', 'property_rejected_with_reason',
  'quality_check_marked_not_ok', 'removal_evidence_attached', 'reopened_by_affected_part_change',
  'requester_is_reporting_manager', 'requester_resubmits_same_impacts_reopens_both',
  'requester_resubmits_with_impact_change', 'requires_discrepancy_note', 'requires_revision_point',
  'requires_written_justification', 'resume_to_prior_state', 'retail_coord_approves_with_store_id',
  'retail_coord_clears_pack_issues', 'retail_coord_refuses_design',
  'retail_coord_returns_pack_discrepancy', 'retail_coord_returns_with_rules',
  'retail_head_decides_rule', 'retail_head_overrule_with_justification',
  'retail_head_undo_within_1_day', 'retail_head_with_reason', 'retail_head_with_reason_live_store',
  'retail_takeover_open_items_offered', 'retry_budget_exhausted', 'retry_parse_requested',
  'revised_pi_parsed_and_confirmed', 'shortfall_resolved_or_verified', 'signed_pdf_and_handover_date',
  'store_cancel_or_close_undo', 'store_estimate_3003_or_upkeep', 'superseded_by_approved_newer_version',
  'takeovers_walkthrough_and_vsignoff_complete', 'tdd_part_a_submitted', 'tdd_part_b_submitted',
  'tdd_resubmit_after_rejection', 'tool_admin_decision', 'tool_admin_grants_ready',
  'tool_admin_pack_reader', 'tool_admin_replay', 'transient_delivery_error', 'utr_and_paid_on_received',
  'vendor_fix_recorded', 'vp_projects_accept_and_apply', 'vp_shortfall_drop', 'worker_cutoff_2200_ist',
  'workflow_bypass_or_store_cancel_close',
  // Phase 2 CPO ticketing (migration 0005; 016-tvastra-cpo-ticketing)
  'cpo_bis_cure_restoration_floor', 'cpo_camera_proof_required', 'cpo_over_ceiling_decision_reason',
  'cpo_refuse_reason_min_5', 'cpo_reopen_fresh_proof', 'cpo_rework_reason_min_10',
  'cpo_site_confirmer_or_reporter', 'cpo_store_closed_past_undo',
]);

export const REGISTERED_GUARD_KEYS: ReadonlySet<string> = new Set([
  ...SPECIALIZED_GUARD_KEYS,
  ...SCHEMA_TRANSITION_GUARD_KEYS,
]);

/**
 * Boot-time guard coverage assertion (`16-api-conventions-and-offline.md` §10):
 * fails startup immediately if any non-null `guard_key` in `tvastar.state_transition`
 * is missing from `REGISTERED_GUARD_KEYS`.
 */
export function assertAllSchemaGuardsRegistered(dbGuardKeys: Iterable<string | null>): void {
  const missing: string[] = [];
  for (const key of dbGuardKeys) {
    if (key !== null && !REGISTERED_GUARD_KEYS.has(key)) {
      missing.push(key);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `UNREGISTERED_STATE_TRANSITION_GUARDS: missing guard evaluator(s) for [${[...new Set(missing)].sort().join(', ')}]`,
    );
  }
}

export interface OccScheduleValidation {
  readonly valid: boolean;
  readonly reason: 'OCC_SCHEDULE_EXCEEDS_16_DAYS' | 'OCC_HOLD_POINTS_INVALID' | null;
}

/**
 * Validates an ServiceHub construction schedule against the hard 16-day cap (`DM-W446`)
 * and mandatory hold-point days `[1, 6, 12, 14, 16]` (`DM-W447`).
 */
export function validateOccSchedule(
  maxDay: number,
  holdPointDays: readonly number[],
): OccScheduleValidation {
  if (!Number.isInteger(maxDay) || maxDay < 1 || maxDay > OCC_MAX_SCHEDULE_DAY) {
    return { valid: false, reason: 'OCC_SCHEDULE_EXCEEDS_16_DAYS' };
  }
  const uniqueSorted = [...new Set(holdPointDays)].sort((a, b) => a - b);
  if (
    uniqueSorted.length !== OCC_HOLD_POINT_DAYS.length ||
    uniqueSorted.some((day, idx) => day !== OCC_HOLD_POINT_DAYS[idx] || day > maxDay)
  ) {
    return { valid: false, reason: 'OCC_HOLD_POINTS_INVALID' };
  }
  return { valid: true, reason: null };
}

function getActorRoles(ctx: GuardContext): readonly CodeInt[] {
  if (ctx.actorRoleCodes !== undefined && ctx.actorRoleCodes.length > 0) {
    return ctx.actorRoleCodes;
  }
  if (ctx.actorRoleCode !== undefined) {
    return [ctx.actorRoleCode];
  }
  return [];
}

function isActingAsOpeningTeamOnly(ctx: GuardContext): boolean {
  const roles = getActorRoles(ctx);
  return roles.length > 0 && roles.every((r) => r === ROLE_CODE.OPENING_TEAM);
}

function evaluateCh5Readiness(guardKey: string, ctx: GuardContext): GuardVerdict {
  const missing: string[] = [];
  if (ctx.adminTakeoverComplete !== true) missing.push('5.1');
  if (ctx.retailTakeoverComplete !== true) missing.push('5.2');
  if (ctx.walkthroughComplete !== true) missing.push('5.3');
  // E1/DM-W449: when integer status code is supplied, 5340 is authoritative and cannot be bypassed by boolean
  const vsignoffDone =
    ctx.virtualSignoffStatusCode !== undefined && ctx.virtualSignoffStatusCode !== null
      ? ctx.virtualSignoffStatusCode === WALKTHROUGH_STATUS.VIRTUALLY_SIGNED_OFF
      : ctx.virtualSignoffComplete === true;
  if (!vsignoffDone) missing.push('5.5');

  if (missing.length > 0) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'CH5_PREREQUISITES_INCOMPLETE',
      `Steps ${missing.join(', ')} must be complete before go-live decision 5.6 (DM-W449).`,
    );
  }
  return allow();
}

function evaluateUndoGuard(guardKey: string, ctx: GuardContext): GuardVerdict {
  if (ctx.undoWindowClosedAtUtc !== null && ctx.undoWindowClosedAtUtc !== undefined) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'UNDO_WINDOW_EXPIRED',
      'The 1-calendar-day IST undo window has already closed.',
    );
  }
  if (ctx.cancelledOrClosedAtUtc === null || ctx.cancelledOrClosedAtUtc === undefined) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'UNDO_WINDOW_INPUT_REQUIRED',
      'Store cancel/close timestamp is required to evaluate the undo window.',
    );
  }
  if (ctx.nowUtc === undefined) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'UNDO_WINDOW_INPUT_REQUIRED',
      'Current server UTC time is required to evaluate the undo window.',
    );
  }
  if (guardKey === 'retail_head_undo_within_1_day') {
    if (
      ctx.priorStatusCode === null ||
      ctx.priorStatusCode === undefined ||
      ctx.toCode === undefined
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'UNDO_PRIOR_STATE_REQUIRED',
        'Recorded prior store status code and target status code are required for undo.',
      );
    }
    if (ctx.toCode !== ctx.priorStatusCode) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'UNDO_TARGET_STATE_MISMATCH',
        'Undo must restore the store to its recorded prior status code.',
      );
    }
  }

  const verdict = evaluateUndoWindow(ctx.cancelledOrClosedAtUtc, ctx.nowUtc);
  if (!verdict.canUndo) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      verdict.guardReason ?? 'UNDO_WINDOW_EXPIRED',
      `The 1-calendar-day IST undo window expired after ${verdict.lastUndoDateIst}.`,
    );
  }
  if (ctx.flags?.[guardKey] === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_FLAG_FALSE',
      `Transition guard "${guardKey}" failed.`,
    );
  }
  return allow();
}

function evaluateCameraFirstGuard(guardKey: string, ctx: GuardContext): GuardVerdict {
  if (ctx.cameraPhotoPresent !== true) {
    return deny(
      'CAMERA_PROOF_REQUIRED',
      guardKey,
      'CAMERA_PHOTO_REQUIRED',
      'A live camera-captured photo is required before submitting this step (DM-W309).',
    );
  }
  if (ctx.captureSourceCode !== CAPTURE_SOURCE.CAMERA) {
    return deny(
      'CAMERA_PROOF_REQUIRED',
      guardKey,
      'CAMERA_SOURCE_REQUIRED',
      'Gallery uploads or missing capture source are not accepted for camera-first checks; capture live with the camera (9301).',
    );
  }
  if (ctx.flags?.[guardKey] === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_FLAG_FALSE',
      `Transition guard "${guardKey}" failed.`,
    );
  }
  return allow();
}

function evaluateCh4StartGate(guardKey: string, ctx: GuardContext): GuardVerdict {
  if (ctx.storeFrozenByHardBlocker === true) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'STORE_FROZEN_BY_HARD_BLOCKER',
      'Construction cannot start while the store is frozen by an open hard blocker (1007).',
    );
  }
  const missing: string[] = [];
  if (ctx.agreementSignedM2 !== true) missing.push('M2');
  if (ctx.siteHandoverConfirmed !== true) missing.push('1.7');
  if (ctx.designPackAccepted !== true) missing.push('2.G');
  if (ctx.allPoUploaded !== true) missing.push('3.6');
  if (ctx.packageAdvancesPaid !== true) missing.push('3.7');

  if (missing.length > 0) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'CH4_START_GATE_BLOCKED',
      `Construction start requires ${missing.join(', ')} to be complete (DM-W433).`,
    );
  }
  if (ctx.flags?.[guardKey] === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_FLAG_FALSE',
      `Transition guard "${guardKey}" failed.`,
    );
  }
  return allow();
}

function evaluateOccScheduleGuard(guardKey: string, ctx: GuardContext): GuardVerdict {
  const isOcc = ctx.isOccProject !== false;
  if (!isOcc) {
    if (
      ctx.scheduleMaxDay !== undefined &&
      (!Number.isInteger(ctx.scheduleMaxDay) || ctx.scheduleMaxDay < 1)
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'SCHEDULE_MAX_DAY_INVALID',
        'Schedule length must be a positive integer number of calendar days.',
      );
    }
    if (ctx.flags?.[guardKey] === false) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'GUARD_FLAG_FALSE',
        `Transition guard "${guardKey}" failed.`,
      );
    }
    return allow();
  }

  if (ctx.scheduleMaxDay === undefined || ctx.holdPointDays === undefined) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'OCC_SCHEDULE_INPUT_REQUIRED',
      'ServiceHub schedule validation requires scheduleMaxDay and holdPointDays (DM-W446, DM-W447).',
    );
  }

  const check = validateOccSchedule(ctx.scheduleMaxDay, ctx.holdPointDays);
  if (!check.valid) {
    const message =
      check.reason === 'OCC_SCHEDULE_EXCEEDS_16_DAYS'
        ? `ServiceHub construction schedule cannot exceed ${OCC_MAX_SCHEDULE_DAY} calendar days (DM-W446).`
        : `ServiceHub quality hold points must fall on Days ${OCC_HOLD_POINT_DAYS.join(', ')} (DM-W447).`;
    return deny('GUARD_FAILED', guardKey, check.reason ?? 'OCC_SCHEDULE_INVALID', message);
  }

  if (ctx.flags?.[guardKey] === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_FLAG_FALSE',
      `Transition guard "${guardKey}" failed.`,
    );
  }
  return allow();
}

function evaluateNdcPaidBillGuard(guardKey: string, ctx: GuardContext): GuardVerdict {
  const billStatus = ctx.finalBillStatusCode ?? ctx.fromCode;
  if (billStatus !== FINAL_BILL_STATUS.PAID) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'NDC_REQUIRES_PAID_BILL',
      'Signed NDC (6008) can only be recorded strictly after the final bill is Paid (6007) (DM-W450).',
    );
  }
  if (ctx.ndcVerified === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'NDC_NOT_VERIFIED',
      'Signed vendor No Dues Certificate must be verified before closing the bill.',
    );
  }
  if (ctx.flags?.[guardKey] === false) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_FLAG_FALSE',
      `Transition guard "${guardKey}" failed.`,
    );
  }
  return allow();
}

function evaluateCpoGuard(guardKey: string, ctx: GuardContext): GuardVerdict | null {
  if (guardKey === 'cpo_camera_proof_required') {
    return evaluateCameraFirstGuard(guardKey, ctx);
  }

  if (guardKey === 'cpo_bis_cure_restoration_floor') {
    const proofVerdict = evaluateCameraFirstGuard(guardKey, ctx);
    if (!proofVerdict.allowed) return proofVerdict;
    if (
      ctx.needsRestoration === true &&
      typeof ctx.restorationFloorHours === 'number' &&
      ctx.restorationFloorHours > 0 &&
      ctx.cureOverrideApproved !== true
    ) {
      if (!ctx.containedAtUtc || !ctx.nowUtc) {
        return deny(
          'GUARD_FAILED',
          guardKey,
          'BIS_CURE_TIMESTAMPS_REQUIRED',
          'Containment timestamp and current UTC time are required to verify BIS substrate cure floor.',
        );
      }
      const elapsedHours =
        (new Date(ctx.nowUtc).getTime() - new Date(ctx.containedAtUtc).getTime()) / 3_600_000;
      if (!Number.isFinite(elapsedHours) || elapsedHours < ctx.restorationFloorHours) {
        return deny(
          'GUARD_FAILED',
          guardKey,
          'BIS_CURE_FLOOR_NOT_ELAPSED',
          `BIS restoration cure floor requires ${ctx.restorationFloorHours}h after containment; only ${Number.isFinite(elapsedHours) ? elapsedHours.toFixed(1) : 'unknown'}h elapsed (CPO-06, R05).`,
        );
      }
    }
    return allow();
  }

  if (guardKey === 'cpo_site_confirmer_or_reporter') {
    const roles = getActorRoles(ctx);
    if (
      ctx.actorUserId != null &&
      ctx.assignedToUserId != null &&
      String(ctx.actorUserId) === String(ctx.assignedToUserId)
    ) {
      return deny(
        'FORBIDDEN_ROLE',
        guardKey,
        'EXECUTOR_CANNOT_SELF_CONFIRM',
        'Repair executor cannot self-confirm site fix verification (DMW-190, R08).',
      );
    }
    if (ctx.siteKindCode === SITE_KIND.ServiceHub) {
      if (!roles.includes(ROLE_CODE.STORE_MANAGER)) {
        return deny(
          'FORBIDDEN_ROLE',
          guardKey,
          'OCC_REQUIRES_STORE_MGR_CONFIRMATION',
          'ServiceHub fixes (4710) require Store Manager (9014) confirmation before closure (DMW-190).',
        );
      }
      return allow();
    }
    // Lab (4720), Office (4730), Hub (4740) per R08:
    if (ctx.reporterUserId != null) {
      if (
        ctx.actorUserId != null &&
        String(ctx.actorUserId) === String(ctx.reporterUserId) &&
        (roles.includes(ROLE_CODE_CPO_REPORTER) ||
          roles.includes(ROLE_CODE.STORE_MANAGER) ||
          roles.includes(ROLE_CODE.CITY_FM) ||
          roles.includes(ROLE_CODE.CENTRAL_FM))
      ) {
        return allow();
      }
      return deny(
        'FORBIDDEN_ROLE',
        guardKey,
        'REPORTER_CONFIRMATION_REQUIRED',
        'Non-ServiceHub fix verification requires the signed-in reporter (9026) who raised the fault (R08).',
      );
    }
    // Guest-reported non-ServiceHub issue (reporterUserId == null): City FM 9012 or Central FM 9013 distinct from executor
    if (roles.includes(ROLE_CODE.CITY_FM) || roles.includes(ROLE_CODE.CENTRAL_FM)) {
      return allow();
    }
    return deny(
      'FORBIDDEN_ROLE',
      guardKey,
      'SITE_LEAD_CONFIRMATION_REQUIRED',
      'Guest-raised non-ServiceHub fixes require City FM (9012) or Central FM (9013) distinct from the executor (R08).',
    );
  }

  if (guardKey === 'cpo_rework_reason_min_10') {
    const trimmed = (ctx.reasonText ?? '').trim();
    if (trimmed.length < 10) {
      return deny(
        'VALIDATION_FAILED',
        guardKey,
        'REWORK_REASON_TOO_SHORT',
        'Returning a confirmed fix for rework (7450 -> 7420) requires a reason of at least 10 characters (DMW-231).',
      );
    }
    return allow();
  }

  if (guardKey === 'cpo_refuse_reason_min_5') {
    const trimmed = (ctx.reasonText ?? '').trim();
    if (trimmed.length < 5) {
      return deny(
        'VALIDATION_FAILED',
        guardKey,
        'REFUSE_REASON_TOO_SHORT',
        'Refusing a recorded fix (7440 -> 7420) requires a reason of at least 5 characters (DMW-190).',
      );
    }
    return allow();
  }

  if (guardKey === 'cpo_reopen_fresh_proof') {
    if (
      ctx.fromCode === CPO_ISSUE_STATUS.CLOSED_AND_ACCEPTED &&
      ctx.toCode === CPO_ISSUE_STATUS.REOPENED_FAILED_FIX
    ) {
      const trimmed = (ctx.reasonText ?? '').trim();
      if (trimmed.length < 5 || trimmed.length > 500) {
        return deny(
          'VALIDATION_FAILED',
          guardKey,
          'REOPEN_REASON_OUT_OF_RANGE',
          'Reopening a closed issue (7460 -> 7470) requires a reason between 5 and 500 characters (DMW-188).',
        );
      }
      return allow();
    }
    const camVerdict = evaluateCameraFirstGuard(guardKey, ctx);
    if (!camVerdict.allowed) return camVerdict;
    if (!ctx.repairProofFileId) {
      return deny(
        'CAMERA_PROOF_REQUIRED',
        guardKey,
        'FRESH_REPAIR_PROOF_REQUIRED',
        'Reopened fault requires a new camera-captured repair proof file ID (DMW-188).',
      );
    }
    if (
      ctx.priorRepairProofFileId != null &&
      ctx.repairProofFileId === ctx.priorRepairProofFileId
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'STALE_REPAIR_PROOF_REUSED',
        'Reopened fault cannot reuse the prior closed repair_proof_file_id; capture a fresh photo (DMW-188).',
      );
    }
    return allow();
  }

  if (guardKey === 'cpo_store_closed_past_undo') {
    return evaluateTransitionGuard('ch7_store_closed_past_undo', ctx);
  }

  return null;
}

/**
 * Pure deterministic transition guard evaluator (E12, A1).
 * Evaluates retired target codes, null guards, specialized domain guards (`DM-W309`,
 * `DM-W420`, `DM-W433`, `DM-W437`, `DM-W438`, `DM-W446`, `DM-W447`, `DM-W449`, `DM-W450`),
 * and falls back to `ctx.flags?.[guardKey] !== false` across all 374 `state_transition` rows.
 */
export function evaluateTransitionGuard(
  guardKey: string | null,
  ctx: GuardContext = {},
): GuardVerdict {
  if (ctx.toCode !== undefined && isRetiredCode(ctx.toCode)) {
    return deny(
      'RETIRED_CODE',
      guardKey ?? 'retired_code',
      'RETIRED_CODE',
      `State code ${ctx.toCode} is retired and cannot be transitioned into (E1).`,
    );
  }

  if (guardKey === null) {
    return allow();
  }

  // 1. Store cancel/close 1-IST-calendar-day undo window (DM-W420, DM-W438)
  if (guardKey === 'retail_head_undo_within_1_day' || guardKey === 'store_cancel_or_close_undo') {
    return evaluateUndoGuard(guardKey, ctx);
  }

  if (guardKey === 'resume_to_prior_state') {
    if (
      ctx.priorStatusCode === null ||
      ctx.priorStatusCode === undefined ||
      ctx.toCode === undefined ||
      ctx.toCode !== ctx.priorStatusCode
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'PRIOR_STATE_MISMATCH',
        'Frozen store (1007) may only resume to its recorded prior status code.',
      );
    }
    return ctx.flags?.[guardKey] === false
      ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
      : allow();
  }

  if (guardKey === 'ch7_store_closed_past_undo') {
    if (ctx.cancelledOrClosedAtUtc == null || ctx.nowUtc === undefined) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'UNDO_WINDOW_INPUT_REQUIRED',
        'Store close timestamp and current server UTC time are required before retiring Ch 7 schedules.',
      );
    }
    const verdict = evaluateUndoWindow(ctx.cancelledOrClosedAtUtc, ctx.nowUtc);
    if (verdict.canUndo) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'UNDO_WINDOW_STILL_OPEN',
        'Ch 7 visits and upkeep cannot be cancelled until the 1-calendar-day IST undo window expires.',
      );
    }
    return ctx.flags?.[guardKey] === false
      ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
      : allow();
  }

  // 2. Ch 5 readiness before 5.6 Fit/Unfit (DM-W449, DM-W330, DM-W13)
  if (guardKey === 'takeovers_walkthrough_and_vsignoff_complete') {
    const readiness = evaluateCh5Readiness(guardKey, ctx);
    if (!readiness.allowed) return readiness;
    return ctx.flags?.[guardKey] === false
      ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
      : allow();
  }

  const gName = guardKey;
  if (gName === 'ch5_golive_unfit') {
    const readiness = evaluateCh5Readiness(gName, ctx);
    if (!readiness.allowed) return readiness;
    return ctx.flags?.[gName] === false
      ? deny('GUARD_FAILED', gName, 'GUARD_FLAG_FALSE', `Transition guard "${gName}" failed.`)
      : allow();
  }

  if (gName === 'ch5_golive_fit') {
    // Place 55 unfit_recovery_action (5510..5540 -> 5550) closes when store becomes Fit.
    if (ctx.toCode === UNFIT_RECOVERY_STATUS.CLOSED_ON_FIT) {
      return ctx.flags?.[gName] === false
        ? deny(
            'GUARD_FAILED',
            gName,
            'GUARD_FLAG_FALSE',
            `Transition guard "${gName}" failed.`,
          )
        : allow();
    }
    const readiness = evaluateCh5Readiness(gName, ctx);
    if (!readiness.allowed) return readiness;
    if (ctx.hasRefusedLicence === true) {
      return deny(
        'GUARD_FAILED',
        gName,
        'LICENCE_REFUSED_FREEZES_GOLIVE',
        'A refused licence (5203) freezes go-live until resolved with proof (5204) (DM-W330).',
      );
    }
    if (ctx.hasOpenRetailCriticalSnag === true) {
      return deny(
        'GUARD_FAILED',
        gName,
        'OPEN_RETAIL_CRITICAL_SNAG',
        'Open Retail critical snags must be closed before Fit/Live go-live decision (DM-W13).',
      );
    }
    return ctx.flags?.[gName] === false
      ? deny('GUARD_FAILED', gName, 'GUARD_FLAG_FALSE', `Transition guard "${gName}" failed.`)
      : allow();
  }

  // 3. Camera-first capture proof (DM-W18, DM-W309)
  if (CAMERA_FIRST_GUARD_KEYS.has(gName)) {
    return evaluateCameraFirstGuard(gName, ctx);
  }

  // 4. Ch 4 start gate (DM-W433)
  if (gName === 'ch4_start_gate_clear' || gName === 'ch4_entry_gate_cleared') {
    return evaluateCh4StartGate(gName, ctx);
  }

  // 5. ServiceHub 16-day schedule cap & hold points [1, 6, 12, 14, 16] (DM-W446, DM-W447)
  if (gName === 'occ_schedule_within_16d') {
    return evaluateOccScheduleGuard(gName, ctx);
  }

  // 6. Post-payment NDC only (DM-W450)
  if (gName === 'ndc_requires_paid_bill' || gName === 'ch6.bill_ndc_verified') {
    return evaluateNdcPaidBillGuard(gName, ctx);
  }

  // 7. Handover offer & Opening team 9025 restriction (DM-W437)
  if (guardKey === 'offered_recipient_accepts' || guardKey === 'offered_recipient_declines') {
    if (
      ctx.taskHandoverStatusCode !== undefined &&
      ctx.taskHandoverStatusCode !== null &&
      ctx.taskHandoverStatusCode !== HANDOVER_OFFER_STATUS.OFFERED
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'HANDOVER_NOT_OFFERED',
        'Only an open item in Offered state (8201) can be accepted or declined.',
      );
    }
    if (
      ctx.offeredRecipientUserId !== undefined &&
      ctx.offeredRecipientUserId !== null &&
      ctx.actorUserId !== undefined &&
      ctx.actorUserId !== null &&
      String(ctx.offeredRecipientUserId) !== String(ctx.actorUserId)
    ) {
      return deny(
        'GUARD_FAILED',
        guardKey,
        'NOT_OFFERED_RECIPIENT',
        'Only the offered recipient may accept or decline this handed-over open item.',
      );
    }
    return ctx.flags?.[guardKey] === false
      ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
      : allow();
  }

  if (guardKey === 'action_completed') {
    if (
      isActingAsOpeningTeamOnly(ctx) &&
      ctx.taskHandoverStatusCode !== HANDOVER_OFFER_STATUS.ACCEPTED
    ) {
      return deny(
        'FORBIDDEN_ROLE',
        guardKey,
        'OPENING_TEAM_RESTRICTED_TO_ACCEPTED_ITEMS',
        'Opening team members (9025) may only complete handed-over open items they have accepted (8202) (DM-W437).',
      );
    }
    return ctx.flags?.[guardKey] === false
      ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
      : allow();
  }

  // 7b. Phase 2 CPO ticketing guards (CPO-06, CPO-07, DMW-188, DMW-190, DMW-231, R05, R08)
  if (CPO_SPECIALIZED_GUARD_KEYS.has(guardKey)) {
    const cpoVerdict = evaluateCpoGuard(guardKey, ctx);
    if (cpoVerdict !== null) {
      return cpoVerdict.allowed && ctx.flags?.[guardKey] === false
        ? deny('GUARD_FAILED', guardKey, 'GUARD_FLAG_FALSE', `Transition guard "${guardKey}" failed.`)
        : cpoVerdict;
    }
  }

  // 8. Fail-closed registry & predicate lookup covering all 222 state_transition guard keys
  if (!REGISTERED_GUARD_KEYS.has(guardKey)) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'UNREGISTERED_GUARD_KEY',
      `Transition guard "${guardKey}" is not registered in REGISTERED_GUARD_KEYS.`,
    );
  }
  if (ctx.flags?.[guardKey] !== true) {
    return deny(
      'GUARD_FAILED',
      guardKey,
      'GUARD_PREDICATE_NOT_SATISFIED',
      `Transition guard "${guardKey}" failed (predicate not satisfied).`,
    );
  }
  return allow();
}
