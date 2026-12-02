/**
 * @tvastar/contracts — shared request schemas used by every slice.
 *
 * Sources: 16-api-conventions-and-offline.md §4 (StateTransitionRequest), §6.1 (keyset pagination),
 * §10 (one /transitions pattern); 13-auth-and-access.md Table 3a (role_policy);
 * 15-files-and-parse.md §5.1 (three-step presigned upload).
 */
import { z } from 'zod';
import {
  BigIntIdSchema,
  CodeIntSchema,
  EntityIdSchema,
  ExtraFieldsMapSchema,
  RoleCodeSchema,
  ScopeKindCodeSchema,
  UtcInstantSchema,
  UuidV7Schema,
} from '../error-codes.js';
import { DocumentKindCodeSchema } from '../parsed-document.js';

// ---------------------------------------------------------------------------
// POST /api/v1/<resource>/:id/transitions (16 §10)
// ---------------------------------------------------------------------------

/**
 * `to_code` is range-checked here; place/active/retired lookups (422 RETIRED_CODE) happen against
 * `tvastar.state_codes` in the transition engine. `effective_at_utc` is the optional E18 world-event time.
 */
export const StateTransitionRequestSchema = z.object({
  to_code: CodeIntSchema,
  expected_version: z.number().int().min(1),
  effective_at_utc: UtcInstantSchema.optional(),
  reason: z.string().trim().max(2000).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});
export type StateTransitionRequest = z.infer<typeof StateTransitionRequestSchema>;

// ---------------------------------------------------------------------------
// Keyset pagination query (16 §6.1)
// ---------------------------------------------------------------------------

/** Opaque base64url cursor; decoding and tamper checks (422 VALIDATION_FAILED) happen server-side. */
export const CursorSchema = z
  .string()
  .max(2048)
  .regex(/^[A-Za-z0-9_-]+$/, 'cursor must be an opaque base64url string');

/** Query-string values arrive as strings, so `limit` is coerced. Above 100 is rejected, never clamped. */
export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: CursorSchema.optional(),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

// ---------------------------------------------------------------------------
// Role policy update (DB-driven permissions, DM-W459)
// ---------------------------------------------------------------------------

const PolicyKeySchema = z.string().trim().min(1).max(120);

/**
 * Update of one `tvastar.role_policy` row. Structural invariants (no commercial or all-stores scope on
 * outside/admin roles, no PO-issue actions, DM-W428) are enforced in service code, not by a role map here.
 */
export const RolePolicyUpdateSchema = z.object({
  role_code: RoleCodeSchema,
  scope_kind_code: ScopeKindCodeSchema,
  commercial_allowed: z.boolean(),
  settings_keeper: z.boolean(),
  allowed_screens: z.array(PolicyKeySchema).max(500),
  allowed_actions: z.array(PolicyKeySchema).max(500),
  expected_version: z.number().int().min(1),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
});
export type RolePolicyUpdate = z.infer<typeof RolePolicyUpdateSchema>;

// ---------------------------------------------------------------------------
// Three-step presigned upload (15 §5.1)
// ---------------------------------------------------------------------------

/** `ALLOWED_SUBJECT_TABLES` lives in packages/core; here only the shape of a table name is checked. */
export const SubjectTableSchema = z.string().regex(/^[a-z][a-z0-9_]{0,62}$/, 'must be a snake_case table name');

/** 9381..9384 photo slots (E1: integer code only, never a text key). */
export const PhotoSlotCodeSchema = z.union([
  z.literal(9381),
  z.literal(9382),
  z.literal(9383),
  z.literal(9384),
]);
export type PhotoSlotCode = z.infer<typeof PhotoSlotCodeSchema>;

export const BoqStageSchema = z.enum(['unpriced_ch2', 'priced_ch3', 'fixed_packages_ch3']);
export type BoqStage = z.infer<typeof BoqStageSchema>;

export const CarryoverKindSchema = z.enum(['live_stores', 'open_pos']);
export type CarryoverKind = z.infer<typeof CarryoverKindSchema>;

/** Basename only: no `/`, `\`, control characters, or the bare names `.` and `..`; max 180 chars. */
const OriginalFilenameSchema = z
  .string()
  .min(1)
  .max(180)
  .refine((name) => !/[/\\\u0000-\u001f\u007f]/.test(name), {
    message: 'filename must not contain path separators or control characters',
  })
  .refine((name) => name !== '.' && name !== '..', { message: 'filename must not be . or ..' });

const MimeTypeSchema = z
  .string()
  .regex(/^[A-Za-z0-9][\w!#$&^.+-]*\/[A-Za-z0-9][\w!#$&^.+-]*$/, 'must be a MIME type')
  .max(255);

const Sha256HexSchema = z.string().regex(/^[0-9a-f]{64}$/, 'must be lowercase 64-char hex');

const SubjectRefSchema = z
  .object({
    subject_table: SubjectTableSchema,
    subject_id: EntityIdSchema,
  })
  .strict();

const UploadParseContextSchema = z
  .object({
    boq_stage: BoqStageSchema.optional(),
    carryover_kind: CarryoverKindSchema.optional(),
  })
  .strict();

/**
 * POST /api/v1/files/uploads body. Strict: client-supplied `is_commercial` or `vendor_company_id`
 * are unknown keys and are rejected (server derives both, 15 §4.3).
 * Camera-proof (`CAMERA_PROOF_REQUIRED`), size/MIME caps (413/415) and retired kinds (`RETIRED_CODE`)
 * are server rulings and deliberately not pre-empted here.
 */
export const FileUploadInitRequestSchema = z
  .object({
    file_id: UuidV7Schema.optional(),
    /** null only for global Settings/People/Geography files. */
    store_id: BigIntIdSchema.nullable(),
    /** Active 93xx document/capture kind (10-schema.sql 9301..9399); server checks state_codes. */
    artifact_kind_code: CodeIntSchema.min(9301).max(9399),
    photo_slot_code: PhotoSlotCodeSchema.nullable().optional(),
    subject_ref: SubjectRefSchema.nullable().optional(),
    parse_context: UploadParseContextSchema.nullable().optional(),
    declared_mime: MimeTypeSchema,
    declared_size_bytes: z.number().int().positive().safe(),
    declared_sha256: Sha256HexSchema.optional(),
    original_filename: OriginalFilenameSchema,
    capture_source_code: z.union([z.literal(9301), z.literal(9302)]),
    captured_at_utc: UtcInstantSchema.nullable().optional(),
    gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).nullable().optional(),
    gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).nullable().optional(),
    gps_accuracy_m: z.number().int().min(0).nullable().optional(),
    gps_signal_unavailable: z.boolean().optional(),
    gps_signal_received_at_utc: UtcInstantSchema.nullable().optional(),
  })
  .strict();
export type FileUploadInitRequest = z.infer<typeof FileUploadInitRequestSchema>;

const UploadLinkSchema = z
  .object({
    subject_table: SubjectTableSchema,
    subject_id: EntityIdSchema,
    photo_slot_code: PhotoSlotCodeSchema.nullable().optional(),
  })
  .strict();

const UploadParseSchema = z
  .object({
    document_kind_code: DocumentKindCodeSchema,
    /** Not narrowed to ACTIVE_LIST_NOS: list 6 must reach the server and return 404 NOT_FOUND. */
    master_list_no: z.number().int().min(1).optional(),
    boq_stage: BoqStageSchema.optional(),
    carryover_kind: CarryoverKindSchema.optional(),
  })
  .strict()
  .superRefine((parse, ctx) => {
    if (parse.document_kind_code === 9318 && parse.boq_stage === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boq_stage'],
        message: 'boq_stage is required when document_kind_code is 9318',
      });
    }
    if (parse.document_kind_code === 9372 && parse.carryover_kind === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['carryover_kind'],
        message: 'carryover_kind is required when document_kind_code is 9372',
      });
    }
  });

/**
 * POST /api/v1/files/uploads/:uploadId/complete body. Strict: text keys such as `parse.document_kind`
 * or `link.photo_slot` are forbidden (E1) and fail as unknown keys.
 */
export const FileUploadCompleteRequestSchema = z
  .object({
    link: UploadLinkSchema.optional(),
    parse: UploadParseSchema.optional(),
  })
  .strict();
export type FileUploadCompleteRequest = z.infer<typeof FileUploadCompleteRequestSchema>;
