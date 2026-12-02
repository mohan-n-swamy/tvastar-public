// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 5 API contracts & Zod schemas (slice 009-tvastra-ch5).
 * Covers all 8 screens: 5.1 Admin Takeover, 5.2 Retail Takeover, 5.A Snags,
 * 5.3 Guided Walkthrough, 5.4 AI Design Check (R3), 5.5 Virtual Sign-Off,
 * 5.6 Go-Live / 5.C Unfit Recovery, and 5.7 Compliance Section K & Licences.
 *
 * Self-contained against `../error-codes.js`; API keeps local copies of Zod schemas
 * until the parent wave rebuilds `@tvastar/contracts` dist.
 */
import { z } from 'zod';
import {
  BigIntIdSchema,
  CodeIntSchema,
  ExtraFieldsMapSchema,
  IsoDateSchema,
  PaiseSchema,
  UtcInstantSchema,
  UuidV7Schema,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
  type Paise,
  type UtcInstant,
  type UuidV7,
} from '../error-codes.js';

export const FixedDecimalNumericSchema = z
  .string()
  .regex(/^-?\d{1,9}(\.\d{1,3})?$/, 'must be a fixed-decimal NUMERIC(12,3) string');

// ---------------------------------------------------------------------------
// Shared Chapter 5 DTO fragments (25-ch5 §2.3)
// ---------------------------------------------------------------------------

export interface CodePair {
  code: CodeInt;
  alias: string;
}

export interface FileSummaryDto {
  file_id: UuidV7;
  mime: string;
  size_bytes: number;
  capture_source_code: CodeInt;
  captured_at_utc: UtcInstant | null;
  received_at_utc: UtcInstant;
  gps_lat_e6: number | null;
  gps_lng_e6: number | null;
  download_url: string;
}

export interface RevisionPointDto {
  id: BigIntId;
  approval_turn_id: BigIntId | null;
  part_ref: string;
  point_text: string;
  requires_new_photo: boolean;
  raised_by_user_id: BigIntId;
  raised_by_name: string;
  raised_at_utc: UtcInstant;
  reply_text: string | null;
  reply_file: FileSummaryDto | null;
  replied_by_user_id: BigIntId | null;
  replied_at_utc: UtcInstant | null;
  resolved_at_utc: UtcInstant | null;
}

export interface Ch5BannerStateDto {
  store_id: BigIntId;
  store_code: string | null;
  store_name: string;
  store_status: CodePair;
  retail_handover_date: IsoDate | null;
  admin_takeover_wait_started_at_utc: UtcInstant | null;
  admin_takeover_wait_ended_at_utc: UtcInstant | null;
  go_live_status: CodePair;
  go_live_date: IsoDate | null;
  ch5_closed: boolean;
  ch5_closed_at_utc: UtcInstant | null;
  open_retail_critical_snags: number;
  open_admin_critical_snags: number;
  refused_licences_count: number;
  ai_budget_paused: boolean;
}

// ---------------------------------------------------------------------------
// Screens 1 & 2: 5.1 Admin Takeover & 5.2 Retail Takeover
// ---------------------------------------------------------------------------

export interface TakeoverZoneDto {
  zone: string;
  unlocked: boolean;
  zone_photo: FileSummaryDto | null;
  total_items: number;
  answered_items: number;
  not_ok_count: number;
}

export interface TakeoverItemAnswerDto {
  id: UuidV7;
  result_code: CodeInt;
  result_alias: string;
  numeric_value: string | null;
  remark: string | null;
  photo: FileSummaryDto | null;
  snag_category_code: CodeInt | null;
  snag_is_critical: boolean | null;
  snag_id: UuidV7 | null;
  answered_at_utc: UtcInstant;
  server_received_at_utc: UtcInstant;
  version: number;
}

export interface TakeoverItemDto {
  template_item_id: BigIntId;
  item_code: string;
  section: string;
  zone: string;
  prompt: string;
  is_critical: boolean;
  requires_photo: boolean;
  threshold_json: Record<string, unknown> | null;
  extra_fields_json: ExtraFieldsMap;
  answer: TakeoverItemAnswerDto | null;
}

export interface TakeoverHandoverCandidateDto {
  user_id: BigIntId;
  display_name: string;
  role: CodePair;
}

export interface TakeoverHandoverOfferDto {
  task_id: BigIntId;
  offered_to_user_id: BigIntId;
  status: CodePair;
}

export interface TakeoverScreenDto {
  banner: Ch5BannerStateDto;
  checklist_key: 'takeover_admin' | 'takeover_retail';
  template_missing: boolean;
  run_id: BigIntId | null;
  run_version: number;
  submitted_at_utc: UtcInstant | null;
  server_received_at_utc: UtcInstant | null;
  authorised_at_utc: UtcInstant | null;
  due_at_utc: UtcInstant | null;
  zones: TakeoverZoneDto[];
  items: TakeoverItemDto[];
  can_edit: boolean;
  can_submit: boolean;
  submit_blockers: string[];
  handover_candidates?: TakeoverHandoverCandidateDto[];
  open_handover_offers?: TakeoverHandoverOfferDto[];
}

export const LinkZonePhotoRequestSchema = z
  .object({
    client_id: UuidV7Schema,
    file_id: UuidV7Schema,
    captured_at_utc: UtcInstantSchema,
  })
  .strict();
export type LinkZonePhotoRequest = z.infer<typeof LinkZonePhotoRequestSchema>;

export const SaveTakeoverItemRequestSchema = z
  .object({
    answer_id: UuidV7Schema,
    result_code: z.union([z.literal(4101), z.literal(4102), z.literal(4103)]),
    numeric_value: FixedDecimalNumericSchema.nullable().optional(),
    remark: z.string().trim().max(500).nullable().optional(),
    photo_file_id: UuidV7Schema.nullable().optional(),
    snag_category_code: z.number().int().min(9531).max(9539).nullable().optional(),
    snag_is_critical: z.boolean().nullable().optional(),
    answered_at_utc: UtcInstantSchema,
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();
export type SaveTakeoverItemRequest = z.infer<typeof SaveTakeoverItemRequestSchema>;

export const ConfirmZoneOkRequestSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            answer_id: UuidV7Schema,
            template_item_id: BigIntIdSchema,
            expected_version: z.number().int().min(1).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(100),
    answered_at_utc: UtcInstantSchema,
  })
  .strict();
export type ConfirmZoneOkRequest = z.infer<typeof ConfirmZoneOkRequestSchema>;

export interface ConfirmZoneOkResponse {
  zone: string;
  confirmed_count: number;
  answered_item_ids: BigIntId[];
  zone_summary: TakeoverZoneDto;
}

export const SubmitTakeoverRequestSchema = z
  .object({
    mode: z.enum(['submit', 'pre_authorise']),
    expected_version: z.number().int().min(1),
    submitted_at_utc: UtcInstantSchema,
    handover_to_user_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();
export type SubmitTakeoverRequest = z.infer<typeof SubmitTakeoverRequestSchema>;

export interface SubmitTakeoverResponse {
  run_id: BigIntId;
  finalized: boolean;
  server_received_at_utc: UtcInstant | null;
  snags_created_count: number;
  created_snag_ids: UuidV7[];
  store_retail_handover_date: IsoDate | null;
  walkthrough_clock_started: boolean;
  virtual_signoff_opened: boolean;
  handover_task_id?: BigIntId | null;
  handover_offered_to_user_id?: BigIntId | null;
  version: number;
}

export const HandoverOfferRequestSchema = z
  .object({
    target_user_id: BigIntIdSchema,
    note: z.string().trim().max(500).optional(),
  })
  .strict();
export type HandoverOfferRequest = z.infer<typeof HandoverOfferRequestSchema>;

// ---------------------------------------------------------------------------
// Screen 3: 5.A Snags
// ---------------------------------------------------------------------------

export const CreateSnagRequestSchema = z
  .object({
    id: UuidV7Schema,
    source_kind_code: z.union([z.literal(9521), z.literal(9522)]),
    zone: z.string().trim().min(2).max(120),
    category_code: z.number().int().min(9531).max(9539),
    caption: z.string().trim().min(5).max(500),
    is_critical: z.boolean(),
    issue_photo_file_id: UuidV7Schema,
    raised_at_utc: UtcInstantSchema,
  })
  .strict();
export type CreateSnagRequest = z.infer<typeof CreateSnagRequestSchema>;

export const PatchSnagRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    correction_reason: z.string().trim().min(5).max(500),
    zone: z.string().trim().min(2).max(120).optional(),
    category_code: z.number().int().min(9531).max(9539).optional(),
    caption: z.string().trim().min(5).max(500).optional(),
    is_critical: z.boolean().optional(),
    issue_photo_file_id: UuidV7Schema.optional(),
  })
  .strict();
export type PatchSnagRequest = z.infer<typeof PatchSnagRequestSchema>;

const SnagRevisionPointInputSchema = z
  .object({
    part_ref: z.string().trim().max(120).optional(),
    point_text: z.string().trim().min(5).max(500),
    requires_new_photo: z.boolean().optional(),
  })
  .strict();

export const SnagTransitionPayloadSchema = z.union([
  z
    .object({
      from_code: z.literal(5001),
      to_code: z.literal(5004),
      assigned_vendor_company_id: BigIntIdSchema,
      is_critical: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5001),
      to_code: z.literal(5006),
      return_to_raiser_reason: z.string().trim().min(10).max(500),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5006),
      to_code: z.literal(5001),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5004),
      to_code: z.literal(5002),
      rectified_photo_file_id: UuidV7Schema.nullable().optional(),
      vendor_note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5002),
      to_code: z.literal(5005),
      pm_note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5002),
      to_code: z.literal(5004),
      revision_points: z.array(SnagRevisionPointInputSchema).min(1).max(20),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5005),
      to_code: z.literal(5003),
      close_note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5005),
      to_code: z.literal(5004),
      revision_points: z.array(SnagRevisionPointInputSchema).min(1).max(20),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5003),
      to_code: z.literal(5001),
      reopen_reason: z.string().trim().min(10).max(500),
    })
    .strict(),
]);
export type SnagTransitionPayload = z.infer<typeof SnagTransitionPayloadSchema>;

export const SnagTransitionRequestSchema = z
  .object({
    to_code: z.union([
      z.literal(5001),
      z.literal(5002),
      z.literal(5003),
      z.literal(5004),
      z.literal(5005),
      z.literal(5006),
    ]),
    expected_version: z.number().int().min(1),
    payload: SnagTransitionPayloadSchema,
  })
  .strict();
export type SnagTransitionRequest = z.infer<typeof SnagTransitionRequestSchema>;

export const RevisionReplyRequestSchema = z
  .object({
    reply_text: z.string().trim().min(5).max(1000).nullable().optional(),
    reply_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();
export type RevisionReplyRequest = z.infer<typeof RevisionReplyRequestSchema>;

export const BatchSnagTransitionRequestSchema = z.union([
  z
    .object({
      from_code: z.literal(5001),
      to_code: z.literal(5004),
      items: z
        .array(
          z
            .object({
              snag_id: UuidV7Schema,
              expected_version: z.number().int().min(1),
            })
            .strict(),
        )
        .min(1)
        .max(50),
      assigned_vendor_company_id: BigIntIdSchema,
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      from_code: z.literal(5005),
      to_code: z.literal(5003),
      items: z
        .array(
          z
            .object({
              snag_id: UuidV7Schema,
              expected_version: z.number().int().min(1),
            })
            .strict(),
        )
        .min(1)
        .max(50),
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
]);
export type BatchSnagTransitionRequest = z.infer<typeof BatchSnagTransitionRequestSchema>;

export const FlagAttributionRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    note: z.string().trim().min(10).max(500),
  })
  .strict();
export type FlagAttributionRequest = z.infer<typeof FlagAttributionRequestSchema>;

export const ReassignVendorRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    assigned_vendor_company_id: BigIntIdSchema,
    reason: z.string().trim().min(5).max(500),
  })
  .strict();
export type ReassignVendorRequest = z.infer<typeof ReassignVendorRequestSchema>;

export const SnagDirectionRequestSchema = z
  .object({
    directed_to_user_id: BigIntIdSchema,
    action_text: z.string().trim().min(10).max(500),
    blocks_next_fit_look: z.boolean().optional(),
    check_date: IsoDateSchema.optional(),
  })
  .strict();
export type SnagDirectionRequest = z.infer<typeof SnagDirectionRequestSchema>;

// ---------------------------------------------------------------------------
// Screen 4: 5.3 Guided Walkthrough
// ---------------------------------------------------------------------------

export const AttachWalkthroughVideoRequestSchema = z
  .object({
    file_id: UuidV7Schema,
    video_duration_sec: z.number().int().min(5).max(60),
    captured_at_utc: UtcInstantSchema,
    expected_version: z.number().int().min(0).optional(),
  })
  .strict();
export type AttachWalkthroughVideoRequest = z.infer<typeof AttachWalkthroughVideoRequestSchema>;

export const AttachWalkthroughPairPhotoRequestSchema = z
  .object({
    file_id: UuidV7Schema,
    reused: z.boolean(),
    captured_at_utc: UtcInstantSchema.optional(),
    expected_pair_version: z.number().int().min(0).optional(),
  })
  .strict();
export type AttachWalkthroughPairPhotoRequest = z.infer<typeof AttachWalkthroughPairPhotoRequestSchema>;

export const WalkthroughResubmitRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
  })
  .strict();
export type WalkthroughResubmitRequest = z.infer<typeof WalkthroughResubmitRequestSchema>;

export interface WalkthroughMutationResponse {
  capture_id: BigIntId;
  status_code: CodeInt;
  status_alias: string;
  auto_routed_to: 'none' | 'waiting_for_takeovers' | 'design_check_5_4' | 'virtual_signoff_5_5';
  missing_video: boolean;
  missing_view_keys: string[];
  version: number;
}

// ---------------------------------------------------------------------------
// Screen 5: 5.4 AI Design Check (R3 flag-gated)
// ---------------------------------------------------------------------------

export const RunDesignCheckRequestSchema = z
  .object({
    capture_id: BigIntIdSchema,
    pair_ids: z.array(UuidV7Schema).min(1).max(100).optional(),
  })
  .strict();
export type RunDesignCheckRequest = z.infer<typeof RunDesignCheckRequestSchema>;

export const ClearDesignPairPayloadSchema = z.union([
  z
    .object({
      clearance_kind_code: z.literal(9505),
      rectified_photo_file_id: UuidV7Schema,
      clearance_note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      clearance_kind_code: z.literal(9506),
      clearance_note: z.string().trim().min(10).max(500),
    })
    .strict(),
  z
    .object({
      clearance_kind_code: z.literal(9507),
      deviation_description: z.string().trim().min(15).max(1000),
      affected_drawing_refs: z.string().trim().min(2).max(500),
      cost_delta_paise: PaiseSchema,
      currency_code: z.literal('INR'),
      days_delta: z.number().int().min(-365).max(365),
      clearance_note: z.string().trim().max(500).optional(),
    })
    .strict(),
]);
export type ClearDesignPairPayload = z.infer<typeof ClearDesignPairPayloadSchema>;

export const ClearDesignPairRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    payload: ClearDesignPairPayloadSchema,
  })
  .strict();
export type ClearDesignPairRequest = z.infer<typeof ClearDesignPairRequestSchema>;

export const ManualDesignVerdictRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    verdict: z.enum(['clean', 'issue_cleared']),
    note: z.string().trim().min(10).max(500),
    clearance: ClearDesignPairPayloadSchema.optional(),
  })
  .strict();
export type ManualDesignVerdictRequest = z.infer<typeof ManualDesignVerdictRequestSchema>;

export interface ClearDesignPairResponse {
  pair_id: UuidV7;
  pair_status_code: 5460 | 5470;
  pair_status_alias: string;
  design_deviation_id: BigIntId | null;
  all_pairs_cleared: boolean;
  virtual_signoff_opened: boolean;
  version: number;
}

// ---------------------------------------------------------------------------
// Screen 6: 5.5 Virtual Sign-Off
// ---------------------------------------------------------------------------

export const VideoWatchedRequestSchema = z
  .object({
    capture_id: BigIntIdSchema,
    watch_session_id: UuidV7Schema,
    max_position_sec: z.number().int().min(1).max(3600),
    expected_capture_version: z.number().int().min(1),
  })
  .strict();
export type VideoWatchedRequest = z.infer<typeof VideoWatchedRequestSchema>;

export const VirtualSignoffDecisionPayloadSchema = z.union([
  z
    .object({
      to_code: z.literal(1102),
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      to_code: z.literal(1103),
      points: z
        .array(
          z
            .object({
              part_ref: z.string().trim().min(1).max(120),
              point_text: z.string().trim().min(5).max(500),
            })
            .strict(),
        )
        .min(1)
        .max(20),
    })
    .strict(),
]);
export type VirtualSignoffDecisionPayload = z.infer<typeof VirtualSignoffDecisionPayloadSchema>;

export const VirtualSignoffTransitionRequestSchema = z
  .object({
    to_code: z.union([z.literal(1102), z.literal(1103)]),
    expected_version: z.number().int().min(1),
    payload: VirtualSignoffDecisionPayloadSchema,
  })
  .strict();
export type VirtualSignoffTransitionRequest = z.infer<typeof VirtualSignoffTransitionRequestSchema>;

export interface VirtualSignoffTransitionResponse {
  turn_id: BigIntId;
  approver_role_code: CodeInt;
  status_code: 1102 | 1103;
  status_alias: string;
  all_three_approved: boolean;
  go_live_task_opened: boolean;
  return_round_count: number;
  escalated_on_two_returns: boolean;
  version: number;
}

// ---------------------------------------------------------------------------
// Screen 7: 5.6 Go-Live & 5.C Unfit Recovery
// ---------------------------------------------------------------------------

export const GoLiveDecisionRequestSchema = z.union([
  z
    .object({
      decision: z.literal('fit'),
      go_live_date: IsoDateSchema,
      accept_open_admin_snags: z.boolean().optional(),
      expected_store_version: z.number().int().min(1),
    })
    .strict(),
  z
    .object({
      decision: z.literal('unfit'),
      reason: z.string().trim().min(15).max(1000),
      evidence_file_ids: z.array(UuidV7Schema).max(20).optional(),
      expected_store_version: z.number().int().min(1),
    })
    .strict(),
]);
export type GoLiveDecisionRequest = z.infer<typeof GoLiveDecisionRequestSchema>;

export interface GoLiveDecisionResponse {
  go_live_record_id: BigIntId;
  decision_no: number;
  status_code: 5102 | 5103 | 5104;
  status_alias: string;
  go_live_date: IsoDate | null;
  ch5_auto_closed: boolean;
  store_version: number;
}

export const CreateRecoveryActionRequestSchema = z
  .object({
    go_live_record_id: BigIntIdSchema,
    snag_id: UuidV7Schema.nullable().optional(),
    directed_to_user_id: BigIntIdSchema,
    action_text: z.string().trim().min(10).max(500),
    blocks_next_fit_look: z.boolean(),
    check_date: IsoDateSchema.optional(),
  })
  .strict();
export type CreateRecoveryActionRequest = z.infer<typeof CreateRecoveryActionRequestSchema>;

export const RecoveryActionTransitionRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    to_code: z.union([z.literal(5520), z.literal(5530), z.literal(5540)]),
    reason: z.string().trim().max(1000).optional(),
    file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();
export type RecoveryActionTransitionRequest = z.infer<typeof RecoveryActionTransitionRequestSchema>;

export const UnfitReplyRequestSchema = z
  .object({
    go_live_record_id: BigIntIdSchema,
    recovery_action_id: BigIntIdSchema.nullable().optional(),
    reply_text: z.string().trim().min(10).max(1000),
    evidence_file_ids: z.array(UuidV7Schema).max(20).optional(),
  })
  .strict();
export type UnfitReplyRequest = z.infer<typeof UnfitReplyRequestSchema>;

// ---------------------------------------------------------------------------
// Screen 8: 5.7 Compliance Section K & Authority Licences
// ---------------------------------------------------------------------------

export const PatchSectionKItemRequestSchema = z
  .object({
    answer_id: UuidV7Schema.optional(),
    expected_version: z.number().int().min(1).optional(),
    result_code: z.union([z.literal(4101), z.literal(4102), z.literal(4103)]),
    remark: z.string().trim().max(500).nullable().optional(),
    file_id: UuidV7Schema.nullable().optional(),
    attested: z.boolean().optional(),
    linked_licence_id: BigIntIdSchema.nullable().optional(),
    answered_at_utc: UtcInstantSchema,
  })
  .strict();
export type PatchSectionKItemRequest = z.infer<typeof PatchSectionKItemRequestSchema>;

export const ReviewSectionKItemRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    review_status_code: z.union([z.literal(9509), z.literal(9510)]),
    review_note: z.string().trim().max(500).optional(),
  })
  .strict();
export type ReviewSectionKItemRequest = z.infer<typeof ReviewSectionKItemRequestSchema>;

export const ContestSectionKItemRequestSchema = z
  .object({
    revision_point_id: BigIntIdSchema,
    reply_text: z.string().trim().min(5).max(1000).nullable().optional(),
    reply_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();
export type ContestSectionKItemRequest = z.infer<typeof ContestSectionKItemRequestSchema>;

export const ParseLicenceRequestSchema = z
  .object({
    file_id: UuidV7Schema,
  })
  .strict();
export type ParseLicenceRequest = z.infer<typeof ParseLicenceRequestSchema>;

export const CreateLicenceRequestSchema = z
  .object({
    licence_type_code: z.number().int().min(9451).max(9460),
    status_code: z.union([z.literal(5201), z.literal(5202)]),
    applied_on: IsoDateSchema,
    expected_on: IsoDateSchema.nullable().optional(),
    received_on: IsoDateSchema.nullable().optional(),
    expiry_on: IsoDateSchema.nullable().optional(),
    document_file_id: UuidV7Schema.nullable().optional(),
    parsed_document_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();
export type CreateLicenceRequest = z.infer<typeof CreateLicenceRequestSchema>;

export const PatchLicenceRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    expected_on: IsoDateSchema.nullable().optional(),
    expiry_on: IsoDateSchema.nullable().optional(),
    document_file_id: UuidV7Schema.nullable().optional(),
    renewal_note: z.string().trim().max(500).optional(),
  })
  .strict();
export type PatchLicenceRequest = z.infer<typeof PatchLicenceRequestSchema>;

export const LicenceTransitionPayloadSchema = z.union([
  z
    .object({
      to_code: z.literal(5202),
      received_on: IsoDateSchema,
      expiry_on: IsoDateSchema.nullable().optional(),
      document_file_id: UuidV7Schema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      to_code: z.literal(5203),
      refusal_reason: z.string().trim().min(10).max(1000),
      document_file_id: UuidV7Schema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      to_code: z.literal(5204),
      resolved_file_id: UuidV7Schema,
      resolved_kind_code: z.union([z.literal(9303), z.literal(9304), z.literal(9305)]),
      expiry_on: IsoDateSchema.nullable().optional(),
      note: z.string().trim().max(500).optional(),
    })
    .strict(),
]);
export type LicenceTransitionPayload = z.infer<typeof LicenceTransitionPayloadSchema>;

export const LicenceTransitionRequestSchema = z
  .object({
    to_code: z.union([z.literal(5202), z.literal(5203), z.literal(5204)]),
    expected_version: z.number().int().min(1),
    payload: LicenceTransitionPayloadSchema,
  })
  .strict();
export type LicenceTransitionRequest = z.infer<typeof LicenceTransitionRequestSchema>;

export const CreateComplianceGapFlagRequestSchema = z
  .object({
    title: z.string().trim().min(5).max(160),
    detail_text: z.string().trim().min(10).max(1000),
    licence_record_id: BigIntIdSchema.nullable().optional(),
    template_item_id: BigIntIdSchema.nullable().optional(),
    attachment_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();
export type CreateComplianceGapFlagRequest = z.infer<typeof CreateComplianceGapFlagRequestSchema>;

export const CloseComplianceGapFlagRequestSchema = z
  .object({
    to_code: z.literal(5620),
    expected_version: z.number().int().min(1),
    payload: z
      .object({
        resolution_note: z.string().trim().min(10).max(1000),
      })
      .strict(),
  })
  .strict();
export type CloseComplianceGapFlagRequest = z.infer<typeof CloseComplianceGapFlagRequestSchema>;

// Keep Paise and ExtraFieldsMapSchema referenced cleanly
void ExtraFieldsMapSchema;
void CodeIntSchema;
export type { Paise };
