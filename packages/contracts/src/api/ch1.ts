// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 1 request contracts (slice 005).
 * The API module keeps an equivalent Zod copy until the package barrel is rebuilt.
 */
import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, UtcInstantSchema, UuidV7Schema } from '../error-codes.js';

export const Ch1FileProofSchema = z
  .object({
    file_id: UuidV7Schema,
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    mime: z.string().trim().min(1).max(180),
    size_bytes: z.number().int().positive(),
    capture_source_code: z.union([z.literal(9301), z.literal(9302)]),
    captured_at_utc: UtcInstantSchema.optional(),
    gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).nullable().optional(),
    gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).nullable().optional(),
    gps_accuracy_m: z.number().int().nonnegative().nullable().optional(),
    gps_signal_unavailable: z.boolean().optional(),
    gps_signal_received_at_utc: UtcInstantSchema.nullable().optional(),
    artifact_kind_code: z.number().int().min(9301).max(9399).optional(),
  })
  .strict();
export type Ch1FileProof = z.infer<typeof Ch1FileProofSchema>;

export const SubmitTddARequestSchema = z
  .object({
    city_id: BigIntIdSchema,
    name: z.string().trim().min(1).max(200),
    address: z.string().trim().min(1).max(500),
    monthly_rent_paise: z.number().int().nonnegative(),
    carpet_area_sqft: z.number().positive(),
    rent_free_days: z.number().int().nonnegative(),
    landlord_name: z.string().trim().min(1).max(200).optional(),
    cluster_id: BigIntIdSchema.optional(),
    submitted_at_utc: UtcInstantSchema,
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(40),
  })
  .strict();
export type SubmitTddARequest = z.infer<typeof SubmitTddARequestSchema>;

export const AssignPmRequestSchema = z
  .object({
    pm_user_id: BigIntIdSchema,
    expected_version: z.number().int().min(1),
  })
  .strict();
export type AssignPmRequest = z.infer<typeof AssignPmRequestSchema>;

export const SubmitTddBRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    submitted_at_utc: UtcInstantSchema,
    power_load_kw: z.number().nonnegative(),
    ceiling_height_ft: z.number().nonnegative(),
    carpet_area_sqft: z.number().positive(),
    frontage_ft: z.number().nonnegative(),
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(40),
  })
  .strict();
export type SubmitTddBRequest = z.infer<typeof SubmitTddBRequestSchema>;

export const ConfirmRiskNoteRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    risk_treatment_text: z.string().trim().min(1).max(2000),
    remaining_exposure_text: z.string().trim().min(1).max(2000),
  })
  .strict();
export type ConfirmRiskNoteRequest = z.infer<typeof ConfirmRiskNoteRequestSchema>;

export const Ch1TurnTransitionRequestSchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().max(2000).optional(),
  })
  .strict();
export type Ch1TurnTransitionRequest = z.infer<typeof Ch1TurnTransitionRequestSchema>;

export const RaiseHardBlockerRequestSchema = z
  .object({
    description: z.string().trim().min(1).max(2000),
    source_item_ref: z.string().trim().min(1).max(80).optional(),
    expected_version: z.number().int().min(1),
  })
  .strict();
export type RaiseHardBlockerRequest = z.infer<typeof RaiseHardBlockerRequestSchema>;

export const HardBlockerTransitionRequestSchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    camera_proof: Ch1FileProofSchema.optional(),
  })
  .strict();
export type HardBlockerTransitionRequest = z.infer<typeof HardBlockerTransitionRequestSchema>;

export const RecordAgreementRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    signed_on: IsoDateSchema,
    committed_handover_date: IsoDateSchema,
    rent_free_start_date: IsoDateSchema,
    rent_free_days: z.number().int().nonnegative(),
    rent_start_date: IsoDateSchema,
    melento_ref: z.string().trim().min(1).max(80).optional(),
    signed_file: Ch1FileProofSchema,
  })
  .strict();
export type RecordAgreementRequest = z.infer<typeof RecordAgreementRequestSchema>;

export const CreateHandoverClaimRequestSchema = z
  .object({
    claimed_date: IsoDateSchema,
    claim_note: z.string().trim().max(500).optional(),
  })
  .strict();
export type CreateHandoverClaimRequest = z.infer<typeof CreateHandoverClaimRequestSchema>;

export const HandoverClaimTransitionRequestSchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().max(2000).optional(),
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(20),
  })
  .strict();
export type HandoverClaimTransitionRequest = z.infer<typeof HandoverClaimTransitionRequestSchema>;

export const AddHandoverConditionRequestSchema = z
  .object({
    condition_text: z.string().trim().min(1).max(2000),
  })
  .strict();
export type AddHandoverConditionRequest = z.infer<typeof AddHandoverConditionRequestSchema>;

export interface Ch1TurnDto {
  id: string;
  approver_role_code: number;
  assigned_user_id: string | null;
  status_code: number;
  round_no: number;
}

export interface SubmitTddAData {
  store_id: string;
  property_ref: string;
  status_code: number;
  status_alias: string;
  version: number;
  tdd_assessment_id: string;
  version_no: number;
  server_received_at_utc: string;
  assign_pm_task_id: string;
  assign_pm_due_at_utc: string;
}
