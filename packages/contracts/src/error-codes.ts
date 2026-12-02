/**
 * @tvastar/contracts — closed error-code registry, scalar wire schemas, and API envelope helpers.
 *
 * Source of truth: specs/015-tvastra-lld/16-api-conventions-and-offline.md §3 (wire formats),
 * §4 (envelopes) and §5 (fixed error registry). Self-contained: no dependency on packages/core.
 *
 * Wire rule (E9): every JSON key is snake_case.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// §5 Fixed error code registry (closed set of 29 codes, no per-slice additions)
// ---------------------------------------------------------------------------

export const API_ERROR_CODES = [
  'AUTH_REQUIRED',
  'SESSION_REVOKED',
  'AUTH_DOMAIN_DENIED',
  'ACCOUNT_NOT_PROVISIONED',
  'CSRF_INVALID',
  'FORBIDDEN_ROLE',
  'FORBIDDEN_SCOPE',
  'FORBIDDEN_COMMERCIAL',
  'NOT_FOUND',
  'VERSION_CONFLICT',
  'ILLEGAL_TRANSITION',
  'GUARD_FAILED',
  'DUPLICATE_CONFLICT',
  'IDEMPOTENCY_KEY_REUSED_MISMATCH',
  'IDEMPOTENCY_IN_PROGRESS',
  'PRECONDITION_REQUIRED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'VALIDATION_FAILED',
  'CAMERA_PROOF_REQUIRED',
  'CROSS_STORE_WORKBOOK',
  'RETIRED_CODE',
  'PARSE_UNCONFIRMED',
  'RATE_LIMITED',
  'AI_BUDGET_EXHAUSTED',
  'AI_UPSTREAM_FAILED',
  'STORAGE_UNAVAILABLE',
  'DEPENDENCY_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES);

export interface ApiErrorMeta {
  /** HTTP status returned with this code (16 §5). */
  readonly status: number;
  /** Default `retryable` flag; the Expo queue retries ONLY when true (I6). */
  readonly defaultRetryable: boolean;
}

export const API_ERROR_META = {
  AUTH_REQUIRED: { status: 401, defaultRetryable: false },
  SESSION_REVOKED: { status: 401, defaultRetryable: false },
  AUTH_DOMAIN_DENIED: { status: 403, defaultRetryable: false },
  ACCOUNT_NOT_PROVISIONED: { status: 403, defaultRetryable: false },
  CSRF_INVALID: { status: 403, defaultRetryable: false },
  FORBIDDEN_ROLE: { status: 403, defaultRetryable: false },
  FORBIDDEN_SCOPE: { status: 403, defaultRetryable: false },
  FORBIDDEN_COMMERCIAL: { status: 403, defaultRetryable: false },
  NOT_FOUND: { status: 404, defaultRetryable: false },
  VERSION_CONFLICT: { status: 409, defaultRetryable: false },
  ILLEGAL_TRANSITION: { status: 409, defaultRetryable: false },
  GUARD_FAILED: { status: 409, defaultRetryable: false },
  DUPLICATE_CONFLICT: { status: 409, defaultRetryable: false },
  IDEMPOTENCY_KEY_REUSED_MISMATCH: { status: 409, defaultRetryable: false },
  IDEMPOTENCY_IN_PROGRESS: { status: 409, defaultRetryable: true },
  PRECONDITION_REQUIRED: { status: 428, defaultRetryable: false },
  PAYLOAD_TOO_LARGE: { status: 413, defaultRetryable: false },
  UNSUPPORTED_MEDIA_TYPE: { status: 415, defaultRetryable: false },
  VALIDATION_FAILED: { status: 422, defaultRetryable: false },
  CAMERA_PROOF_REQUIRED: { status: 422, defaultRetryable: false },
  CROSS_STORE_WORKBOOK: { status: 422, defaultRetryable: false },
  RETIRED_CODE: { status: 422, defaultRetryable: false },
  PARSE_UNCONFIRMED: { status: 422, defaultRetryable: false },
  RATE_LIMITED: { status: 429, defaultRetryable: true },
  AI_BUDGET_EXHAUSTED: { status: 503, defaultRetryable: false },
  AI_UPSTREAM_FAILED: { status: 503, defaultRetryable: true },
  STORAGE_UNAVAILABLE: { status: 503, defaultRetryable: true },
  DEPENDENCY_UNAVAILABLE: { status: 503, defaultRetryable: true },
  INTERNAL_ERROR: { status: 500, defaultRetryable: true },
} as const satisfies Record<ApiErrorCode, ApiErrorMeta>;

/** Locked user-facing message for the $50 Bedrock hard stop (DM-W436, 16 §5). */
export const AI_BUDGET_EXHAUSTED_MESSAGE =
  'AI assistance is paused because the monthly AI budget is spent.';

// ---------------------------------------------------------------------------
// §3 Scalar wire schemas
// ---------------------------------------------------------------------------

/** Server-created BIGINT PK as a base-10 positive integer string (E2, E16). */
export const BigIntIdSchema = z.string().regex(/^[1-9][0-9]{0,18}$/, 'must be a positive BigIntId string');
export type BigIntId = z.infer<typeof BigIntIdSchema>;

/** Lowercase RFC 9562 UUIDv7 (phone-offline PKs, Idempotency-Key, request_id). */
export const UuidV7Schema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    'must be a lowercase UUIDv7',
  );
export type UuidV7 = z.infer<typeof UuidV7Schema>;

/** Polymorphic subject id: BigIntId or UuidV7. */
export const EntityIdSchema = z.union([BigIntIdSchema, UuidV7Schema]);
export type EntityId = z.infer<typeof EntityIdSchema>;

/** ISO-8601 UTC instant with milliseconds and `Z`, e.g. "2026-11-26T13:12:04.123Z" (E4, E18). */
export const UtcInstantSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, 'must be YYYY-MM-DDTHH:mm:ss.sssZ')
  .refine((value) => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value, {
    message: 'must be a real UTC instant',
  });
export type UtcInstant = z.infer<typeof UtcInstantSchema>;

/** IST calendar business day "YYYY-MM-DD" (E4). Rejects impossible dates such as 2026-02-30. */
export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine(
    (value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    },
    { message: 'must be a real calendar date' },
  );
export type IsoDate = z.infer<typeof IsoDateSchema>;

/** Integer minor units (paise). Safe-integer JSON number, never a float (E3). */
export const PaiseSchema = z.number().int().safe();
export type Paise = z.infer<typeof PaiseSchema>;

/** 4-digit `xxyy` state/lookup code (SMALLINT 1000..9999, E1). */
export const CodeIntSchema = z.number().int().min(1000).max(9999);
export type CodeInt = z.infer<typeof CodeIntSchema>;

/** `role_policy.role_code` / `user_role_grant.role_code` (9001..9099, DM-W459). Range only, no role map. */
export const RoleCodeSchema = z.number().int().min(9001).max(9099);
export type RoleCode = z.infer<typeof RoleCodeSchema>;

/** `role_policy.scope_kind_code` (9881..9888, E1, DM-W459). */
export const ScopeKindCodeSchema = z.number().int().min(9881).max(9888);
export type ScopeKindCode = z.infer<typeof ScopeKindCodeSchema>;

/** Flat scalar value allowed inside `extra_fields_json` (DM-W458, DM-W459, DM-W460). */
export const ExtraFieldValueSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);
export type ExtraFieldValue = z.infer<typeof ExtraFieldValueSchema>;

/** Header limits for preserved extra columns (15 §7.1: <= 64 columns, <= 16 KiB serialized per row). */
export const EXTRA_FIELDS_MAX_COLUMNS = 64;
export const EXTRA_FIELDS_MAX_BYTES = 16 * 1024;
const EXTRA_FIELD_FORBIDDEN_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** Trimmed, non-empty header key that cannot pollute prototypes (15 §7.1). */
const ExtraFieldKeySchema = z
  .string()
  .min(1)
  .max(200)
  .refine((key) => key === key.trim(), { message: 'extra field header must be trimmed' })
  .refine((key) => !EXTRA_FIELD_FORBIDDEN_KEYS.has(key), {
    message: 'extra field header is a forbidden key',
  });

/**
 * `extra_fields_json` wire type. Flat scalars only: nested arrays/objects are rejected.
 * Keys `__proto__` / `constructor` / `prototype` are rejected; <= 64 keys and <= 16 KiB serialized.
 */
export const ExtraFieldsMapSchema = z
  .record(ExtraFieldKeySchema, ExtraFieldValueSchema)
  .superRefine((map, ctx) => {
    if (Object.keys(map).length > EXTRA_FIELDS_MAX_COLUMNS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `at most ${EXTRA_FIELDS_MAX_COLUMNS} extra columns are allowed`,
      });
    }
    if (new TextEncoder().encode(JSON.stringify(map)).length > EXTRA_FIELDS_MAX_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `extra fields exceed ${EXTRA_FIELDS_MAX_BYTES} bytes serialized`,
      });
    }
  });
export type ExtraFieldsMap = z.infer<typeof ExtraFieldsMapSchema>;

// ---------------------------------------------------------------------------
// §4 Envelope building blocks
// ---------------------------------------------------------------------------

export const FieldErrorSchema = z.object({
  field: z.string(),
  reason: z.string(),
  /** 1-based workbook row for Excel/master-list refusals (DM-W407). */
  row: z.number().int().min(1).optional(),
});
export type FieldError = z.infer<typeof FieldErrorSchema>;

export const ApiMetaSchema = z.object({
  request_id: UuidV7Schema,
  server_time_utc: UtcInstantSchema,
  api_version: z.literal('v1'),
  idempotent_replay: z.boolean().optional(),
});
export type ApiMeta = z.infer<typeof ApiMetaSchema>;

export const PageInfoSchema = z.object({
  /** Up to 100 on growing tables; up to 200 on small bounded master tables (16 §6.1). */
  limit: z.number().int().min(1).max(200),
  has_more: z.boolean(),
  next_cursor: z.string().nullable(),
  /** Bounded lists only (e.g. /stores); omitted on growing logs (D13). */
  total_count: z.number().int().min(0).optional(),
});
export type PageInfo = z.infer<typeof PageInfoSchema>;

export const NextHolderSchema = z.object({
  role_code: CodeIntSchema,
  role_alias: z.string(),
  user_id: BigIntIdSchema.nullable(),
  display_name: z.string().nullable(),
  /** null on the 5 no-limit steps (DM-W356). */
  due_at_utc: UtcInstantSchema.nullable(),
});
export type NextHolder = z.infer<typeof NextHolderSchema>;

export const LateReceiptNoticeSchema = z.object({
  cutoff_utc: UtcInstantSchema,
  received_at_utc: UtcInstantSchema,
  marked_late: z.literal(true),
});
export type LateReceiptNotice = z.infer<typeof LateReceiptNoticeSchema>;

export const WriteReceiptSchema = z.object({
  /** audit_event.id committed in the same transaction (E5). */
  receipt_id: BigIntIdSchema,
  received_at_utc: UtcInstantSchema,
  /** New optimistic-concurrency version of the mutated entity. */
  version: z.number().int().min(1),
  next_holder: NextHolderSchema.nullable(),
  late_receipt_notice: LateReceiptNoticeSchema.optional(),
});
export type WriteReceipt = z.infer<typeof WriteReceiptSchema>;

export const ConflictDetailSchema = z.object({
  current_version: z.number().int().min(0),
  current_status_code: CodeIntSchema.nullable(),
  current_status_alias: z.string().nullable(),
  allowed_to_codes: z.array(CodeIntSchema).optional(),
  existing_id: EntityIdSchema.optional(),
  updated_at_utc: UtcInstantSchema.nullable(),
  updated_by_name: z.string().nullable(),
});
export type ConflictDetail = z.infer<typeof ConflictDetailSchema>;

export const BlockedByDetailSchema = z.object({
  guard_key: z.string(),
  subject_table: z.string(),
  subject_id: EntityIdSchema.nullable(),
  holder_role_code: CodeIntSchema.nullable(),
  holder_role_alias: z.string().nullable(),
  holder_name: z.string().nullable(),
});
export type BlockedByDetail = z.infer<typeof BlockedByDetailSchema>;

export const AiFallbackDetailSchema = z.object({
  manual_path_available: z.literal(true),
  parsed_document_id: BigIntIdSchema.optional(),
  ai_run_id: BigIntIdSchema.optional(),
});
export type AiFallbackDetail = z.infer<typeof AiFallbackDetailSchema>;

export const ToolAdminContactSchema = z.object({
  display_name: z.string(),
  company_contact: z.string(),
});
export type ToolAdminContact = z.infer<typeof ToolAdminContactSchema>;

export const CrossStoreDetailSchema = z.object({
  sheet_name: z.string(),
  found_store_label: z.string(),
  expected_store_label: z.string(),
});
export type CrossStoreDetail = z.infer<typeof CrossStoreDetailSchema>;

export const FileCapDetailSchema = z.object({
  max_bytes: z.number().int().min(0),
  actual_bytes: z.number().int().min(0),
  file_kind: z.string(),
});
export type FileCapDetail = z.infer<typeof FileCapDetailSchema>;

export const ApiErrorDetailsSchema = z.object({
  field_errors: z.array(FieldErrorSchema).optional(),
  conflict: ConflictDetailSchema.optional(),
  blocked_by: BlockedByDetailSchema.optional(),
  ai_fallback: AiFallbackDetailSchema.optional(),
  tool_admin: ToolAdminContactSchema.optional(),
  cross_store: CrossStoreDetailSchema.optional(),
  file_cap: FileCapDetailSchema.optional(),
});
export type ApiErrorDetails = z.infer<typeof ApiErrorDetailsSchema>;

export const ApiErrorBodySchema = z.object({
  code: ApiErrorCodeSchema,
  /** Plain English safe for UI display; zero stack traces or PII (E13). */
  message: z.string().min(1),
  /** Expo queue retries ONLY when true (I6). */
  retryable: z.boolean(),
  details: ApiErrorDetailsSchema.optional(),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

export const ApiErrorEnvelopeSchema = z.object({
  ok: z.literal(false),
  error: ApiErrorBodySchema,
  meta: ApiMetaSchema,
});
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;

/** `ApiSuccess<T>` factory (16 §4). */
export function apiSuccessSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({ ok: z.literal(true), data, meta: ApiMetaSchema });
}

/** `ApiListSuccess<T>` factory (16 §4, keyset pagination §6). */
export function apiListSuccessSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({ ok: z.literal(true), data: z.array(item), page: PageInfoSchema, meta: ApiMetaSchema });
}

/** `ApiWriteSuccess<T>` factory (16 §4): carries the same-transaction receipt (E5, H5). */
export function apiWriteSuccessSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({ ok: z.literal(true), data, receipt: WriteReceiptSchema, meta: ApiMetaSchema });
}
