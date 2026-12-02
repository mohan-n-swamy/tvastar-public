// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/storage/file-routes.ts
// 3-step presigned S3/local upload routes, upload limits config, RLS-scoped file download & meta
// with dynamic DM-W153 version stamps, EXIF stripping, PDF signature-safe stamping, and strict
// camera-first enforcement (DM-W309). Zero direct model SDK calls (A1).

import {
  FileUploadCompleteRequestSchema,
  FileUploadInitRequestSchema,
  type FileUploadCompleteRequest,
  type FileUploadInitRequest,
} from '@tvastar/contracts';
import {
  AppError,
  CAPTURE_SOURCE,
  INDIA_OFFSET_MS,
  PARSED_DOCUMENT_STATUS,
  ROLE_CODE,
  isBigIntId,
  isRetiredCode,
  isUuidV7,
  sniffMime,
  validateDocumentFile,
  validateFilename,
  type ActiveRoleDescriptor,
  type ApiMeta,
  type ApiSuccess,
  type ApiWriteSuccess,
  type BigIntId,
  type BoqLineMatchCandidate,
  type CodeInt,
  type StoreHint,
  type UtcInstant,
  type UuidV7,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  recordAuditEvent,
  withRlsTx,
  withWorkerTx,
  type PoolLike,
  type Queryable,
  type UserScopeContext,
} from '@tvastar/db';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import { ZodError } from 'zod';
import {
  ALWAYS_COMMERCIAL_DOCUMENT_KINDS,
  persistPreparedParse,
  prepareParseExecution,
  promotePreparedRowImages,
  type PersistedParsedDocument,
} from '../parsing/parse-pipeline.js';
import { stripImageMetadata } from './exif-strip.js';
import type { ObjectStore } from './file-store.js';
import { watermarkUploadedFileOnServe } from './file-watermark.js';
import {
  FILE_STAMP_STATUS,
  buildFileVersionStamp,
  formatIstDateTimeSecondsLabel,
  formatStampHttpHeader,
  formatUploaderIdentity,
  generateStampSheetPdf,
  toAsciiSafe,
  type FileStampStatusCode,
  type FileVersionStamp,
} from './pdf-stamp.js';

// ---------------------------------------------------------------------------
// Self-contained RouteDeps interface (compiles independently of sibling 1A)
// ---------------------------------------------------------------------------

export interface AuthenticatedCaller {
  readonly userId: BigIntId;
  readonly displayName?: string;
  readonly emailCi?: string;
  readonly scope: UserScopeContext;
}

export type AuthenticateRequestFn = (
  req: FastifyRequest,
  reply: FastifyReply,
) => Promise<AuthenticatedCaller>;

export interface RouteDeps {
  readonly pool: PoolLike;
  readonly objectStore: ObjectStore;
  readonly authenticate: AuthenticateRequestFn;
  readonly bedrockHaikuProfileArn?: string;
  readonly bedrockSonnetProfileArn?: string;
}

// ---------------------------------------------------------------------------
// Seeded upload policies (15-files §5.2), camera-first tiers (§6.1), and
// canonical ALLOWED_SUBJECT_TABLES allowlist (§5.1a)
// ---------------------------------------------------------------------------

export interface FileUploadPolicyLimit {
  readonly document_kind_code: CodeInt;
  readonly max_size_bytes: number;
  readonly allowed_mimes: readonly string[];
  readonly max_video_seconds: number | null;
  readonly photo_max_long_edge_px: number | null;
  readonly retention_days: number;
}

const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const DOC_MIMES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
const DOC_CSV_MIMES = [...DOC_MIMES, 'text/csv'] as const;
const DESIGN_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/acad',
  'application/postscript',
] as const;
const DESIGN_ZIP_MIMES = [...DESIGN_MIMES, 'application/zip'] as const;
const VIDEO_MIMES = ['video/mp4', 'video/quicktime', 'video/webm'] as const;

const PHOTO_POLICY_KINDS = new Set<number>([
  9327, 9332, 9336, 9337, 9338, 9340, 9347, 9348, 9349, 9351, 9352, 9353, 9360, 9361, 9362, 9363,
  9373,
]);
const CSV_ENABLED_DOC_KINDS = new Set<number>([
  9311, 9312, 9313, 9314, 9315, 9316, 9318, 9319, 9321, 9322, 9342, 9372, 9375, 9378, 9379,
]);
const DESIGN_KINDS = new Set<number>([9324, 9325, 9343, 9344, 9355]);
const DESIGN_ZIP_KINDS = new Set<number>([9325, 9343, 9344]);

const ALL_DOCUMENT_KINDS: readonly number[] = [
  9303, 9304, 9305,
  9311, 9312, 9313, 9314, 9315, 9316, 9317, 9318, 9319, 9320, 9321, 9322, 9323, 9324, 9325, 9326,
  9327, 9328, 9329, 9330, 9331, 9332, 9333, 9334, 9335, 9336, 9337, 9338, 9339, 9340, 9341, 9342,
  9343, 9344, 9345, 9346, 9347, 9348, 9349, 9350, 9351, 9352, 9353, 9354, 9355, 9356, 9357, 9358,
  9359, 9360, 9361, 9362, 9363, 9364, 9365, 9366, 9367, 9368, 9370, 9371, 9372, 9373, 9374, 9375,
  9376, 9377, 9378, 9379,
];

export function defaultPolicyForKind(documentKindCode: number): FileUploadPolicyLimit {
  if (documentKindCode === 9326) {
    return {
      document_kind_code: documentKindCode,
      max_size_bytes: 31_457_280,
      allowed_mimes: VIDEO_MIMES,
      max_video_seconds: 60,
      photo_max_long_edge_px: null,
      retention_days: 3650,
    };
  }
  if (DESIGN_KINDS.has(documentKindCode)) {
    return {
      document_kind_code: documentKindCode,
      max_size_bytes: 26_214_400,
      allowed_mimes: DESIGN_ZIP_KINDS.has(documentKindCode) ? DESIGN_ZIP_MIMES : DESIGN_MIMES,
      max_video_seconds: null,
      photo_max_long_edge_px: 2048,
      retention_days: 3650,
    };
  }
  if (PHOTO_POLICY_KINDS.has(documentKindCode)) {
    return {
      document_kind_code: documentKindCode,
      max_size_bytes: 2_097_152,
      allowed_mimes: PHOTO_MIMES,
      max_video_seconds: null,
      photo_max_long_edge_px: 2048,
      retention_days: 3650,
    };
  }
  return {
    document_kind_code: documentKindCode,
    max_size_bytes: 10_485_760,
    allowed_mimes: CSV_ENABLED_DOC_KINDS.has(documentKindCode) ? DOC_CSV_MIMES : DOC_MIMES,
    max_video_seconds: null,
    photo_max_long_edge_px: 2048,
    retention_days: 3650,
  };
}

/** Global null-store Settings/People/Geography artifact kinds (15-files §5.1 step 1). */
export const GLOBAL_NULL_STORE_ARTIFACT_KINDS: ReadonlySet<number> = new Set([
  9311, 9312, 9313, 9314, 9315, 9316, 9342, 9367, 9372, 9375, 9378, 9379,
]);

/** Tier 1 strict camera-first artifact kinds (DM-W309, H14, 15-files §6.1). */
export const CAMERA_ONLY_TIER1_KINDS: ReadonlySet<number> = new Set([
  9326, 9327, 9340, 9348, 9349, 9351, 9352, 9362,
]);

/** Tier 2 camera-only field capture artifact kinds (DM-W18, 15-files §6.1). */
export const CAMERA_ONLY_TIER2_KINDS: ReadonlySet<number> = new Set([
  9332, 9336, 9337, 9338, 9347, 9353, 9360, 9361, 9363,
]);

export function isCameraOnlyArtifact(
  artifactKindCode: number,
  photoSlotCode?: number | null,
): boolean {
  if (CAMERA_ONLY_TIER1_KINDS.has(artifactKindCode) || CAMERA_ONLY_TIER2_KINDS.has(artifactKindCode)) {
    return true;
  }
  // Ch 7 upkeep_event (9364): before/after/paint photos (9381..9383) require camera; pest report (9384) allows file upload
  if (
    artifactKindCode === 9364 &&
    (photoSlotCode === 9381 || photoSlotCode === 9382 || photoSlotCode === 9383)
  ) {
    return true;
  }
  return false;
}

export function classifyIsCommercial(
  artifactKindCode: number,
  parseContext?: {
    boq_stage?: 'unpriced_ch2' | 'priced_ch3' | 'fixed_packages_ch3';
    carryover_kind?: 'live_stores' | 'open_pos';
  } | null,
): boolean {
  if (ALWAYS_COMMERCIAL_DOCUMENT_KINDS.has(artifactKindCode)) return true;
  if (
    artifactKindCode === 9318 &&
    (parseContext?.boq_stage === 'priced_ch3' || parseContext?.boq_stage === 'fixed_packages_ch3')
  ) {
    return true;
  }
  if (artifactKindCode === 9372 && parseContext?.carryover_kind === 'open_pos') {
    return true;
  }
  return false;
}

interface SubjectTableSpec {
  readonly idType: 'bigint' | 'uuidv7';
  readonly allowedKinds: ReadonlySet<number>;
  readonly versioning: 'single' | 'multi' | 'mixed';
  readonly singleSlotKinds?: ReadonlySet<number>;
  readonly requirePhotoSlot?: boolean;
  readonly allowedPhotoSlots?: ReadonlySet<number>;
  readonly vendorColumnTable?: boolean;
}

export const ALLOWED_SUBJECT_TABLES: Readonly<Record<string, SubjectTableSpec>> = {
  store: {
    idType: 'bigint',
    allowedKinds: new Set([9335, 9318, 9334, 9372]),
    versioning: 'mixed',
    singleSlotKinds: new Set([9318]),
  },
  tdd_assessment: {
    idType: 'bigint',
    allowedKinds: new Set([9336, 9374, 9337, 9335, 9376]),
    versioning: 'multi',
  },
  hard_blocker: { idType: 'bigint', allowedKinds: new Set([9338, 9335]), versioning: 'single' },
  handover_condition: {
    idType: 'bigint',
    allowedKinds: new Set([9339, 9377]),
    versioning: 'single',
  },
  unmet_condition_estimate: { idType: 'bigint', allowedKinds: new Set([9341]), versioning: 'single' },
  agreement_record: { idType: 'bigint', allowedKinds: new Set([9323]), versioning: 'single' },
  site_handover_claim: { idType: 'bigint', allowedKinds: new Set([9340]), versioning: 'multi' },
  design_deliverable: {
    idType: 'bigint',
    allowedKinds: new Set([9317, 9324, 9325, 9318, 9335]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  design_pack: {
    idType: 'bigint',
    allowedKinds: new Set([9343, 9324, 9325, 9318]),
    versioning: 'single',
  },
  design_pack_vm_file: {
    idType: 'bigint',
    allowedKinds: new Set([9343, 9324, 9325, 9318]),
    versioning: 'single',
  },
  design_deviation: { idType: 'bigint', allowedKinds: new Set([9344, 9335]), versioning: 'single' },
  store_boq_line: { idType: 'bigint', allowedKinds: new Set([9373]), versioning: 'single' },
  store_estimate: { idType: 'bigint', allowedKinds: new Set([9318]), versioning: 'single' },
  store_estimate_package: { idType: 'bigint', allowedKinds: new Set([9318]), versioning: 'single' },
  uploaded_po: {
    idType: 'bigint',
    allowedKinds: new Set([9319, 9333]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  procurement_exception_note: {
    idType: 'bigint',
    allowedKinds: new Set([9345]),
    versioning: 'multi',
  },
  po_site_instruction: {
    idType: 'bigint',
    allowedKinds: new Set([9346]),
    versioning: 'multi',
    vendorColumnTable: true,
  },
  po_advance_pi: {
    idType: 'bigint',
    allowedKinds: new Set([9320]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  payment_record: {
    idType: 'bigint',
    allowedKinds: new Set([9333]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  daily_update: { idType: 'uuidv7', allowedKinds: new Set([9347]), versioning: 'multi' },
  checklist_item_answer: {
    idType: 'uuidv7',
    allowedKinds: new Set([9336, 9337, 9348, 9349, 9351, 9352, 9362, 9332]),
    versioning: 'multi',
  },
  checklist_zone_photo: {
    idType: 'uuidv7',
    allowedKinds: new Set([9351, 9352]),
    versioning: 'single',
  },
  quality_stage: { idType: 'bigint', allowedKinds: new Set([9348, 9349]), versioning: 'multi' },
  quality_check_correction: {
    idType: 'bigint',
    allowedKinds: new Set([9348, 9349]),
    versioning: 'single',
  },
  delay_claim: { idType: 'bigint', allowedKinds: new Set([9350]), versioning: 'multi' },
  snag: { idType: 'uuidv7', allowedKinds: new Set([9353]), versioning: 'multi' },
  walkthrough_capture: {
    idType: 'bigint',
    allowedKinds: new Set([9326, 9327]),
    versioning: 'mixed',
    singleSlotKinds: new Set([9326]),
  },
  unfit_recovery_action: { idType: 'bigint', allowedKinds: new Set([9371]), versioning: 'multi' },
  licence_record: {
    idType: 'bigint',
    allowedKinds: new Set([9330, 9303, 9304, 9305]),
    versioning: 'single',
  },
  compliance_item_state: { idType: 'bigint', allowedKinds: new Set([9370]), versioning: 'multi' },
  final_bill: {
    idType: 'bigint',
    allowedKinds: new Set([9321, 9322]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  ndc_record: {
    idType: 'bigint',
    allowedKinds: new Set([9328]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  handover_document: {
    idType: 'bigint',
    allowedKinds: new Set([9329, 9354, 9355, 9356, 9357, 9358, 9359]),
    versioning: 'single',
  },
  handover_supplier_slot: {
    idType: 'bigint',
    allowedKinds: new Set([9329, 9354, 9355, 9356, 9357, 9358, 9359]),
    versioning: 'single',
  },
  handover_admin_gap: {
    idType: 'bigint',
    allowedKinds: new Set([9329, 9354, 9355, 9356, 9357, 9358, 9359]),
    versioning: 'single',
  },
  asset: {
    idType: 'bigint',
    allowedKinds: new Set([9331, 9360, 9361]),
    versioning: 'multi',
    vendorColumnTable: true,
  },
  asset_change_request: {
    idType: 'bigint',
    allowedKinds: new Set([9360, 9331]),
    versioning: 'single',
  },
  asset_verification_scan: {
    idType: 'uuidv7',
    allowedKinds: new Set([9361]),
    versioning: 'single',
  },
  fm_visit: { idType: 'bigint', allowedKinds: new Set([9362]), versioning: 'multi' },
  fm_action_item: {
    idType: 'bigint',
    allowedKinds: new Set([9363]),
    versioning: 'multi',
    allowedPhotoSlots: new Set([9381, 9382]),
  },
  upkeep_event: {
    idType: 'bigint',
    allowedKinds: new Set([9364]),
    versioning: 'single',
    requirePhotoSlot: true,
    allowedPhotoSlots: new Set([9381, 9382, 9383, 9384]),
  },
  upkeep_reminder_completion: {
    idType: 'bigint',
    allowedKinds: new Set([9365]),
    versioning: 'multi',
  },
  asset_modification: { idType: 'bigint', allowedKinds: new Set([9366]), versioning: 'multi' },
  store_review: { idType: 'bigint', allowedKinds: new Set([9368]), versioning: 'multi' },
  master_version: {
    idType: 'bigint',
    allowedKinds: new Set([9311, 9312, 9313, 9314, 9315, 9316, 9342, 9367, 9372, 9375, 9378, 9379]),
    versioning: 'single',
  },
  rate_contract_version: {
    idType: 'bigint',
    allowedKinds: new Set([9311]),
    versioning: 'single',
    vendorColumnTable: true,
  },
  hr_legal_review_memo: { idType: 'bigint', allowedKinds: new Set([9367]), versioning: 'single' },
  vendor_allocation: {
    idType: 'bigint',
    allowedKinds: new Set([9319, 9320, 9335]),
    versioning: 'multi',
    vendorColumnTable: true,
  },
};

function validateSubjectRef(
  subjectTable: string,
  subjectId: string,
  artifactKindCode: number,
  photoSlotCode?: number | null,
): SubjectTableSpec {
  const spec = ALLOWED_SUBJECT_TABLES[subjectTable];
  if (!spec) {
    throw new AppError('VALIDATION_FAILED', `Unsupported subject_table "${subjectTable}".`, {
      details: { field_errors: [{ field: 'subject_table', reason: 'unlisted_subject_table' }] },
    });
  }
  if (spec.idType === 'bigint' && !isBigIntId(subjectId)) {
    throw new AppError('VALIDATION_FAILED', `subject_id for "${subjectTable}" must be a BigIntId.`, {
      details: { field_errors: [{ field: 'subject_id', reason: 'invalid_bigint_id' }] },
    });
  }
  if (spec.idType === 'uuidv7' && !isUuidV7(subjectId)) {
    throw new AppError('VALIDATION_FAILED', `subject_id for "${subjectTable}" must be a UUIDv7.`, {
      details: { field_errors: [{ field: 'subject_id', reason: 'invalid_uuidv7' }] },
    });
  }
  if (!spec.allowedKinds.has(artifactKindCode)) {
    throw new AppError(
      'VALIDATION_FAILED',
      `artifact_kind_code ${artifactKindCode} is not allowed for subject_table "${subjectTable}".`,
      {
        details: {
          field_errors: [{ field: 'artifact_kind_code', reason: 'kind_not_allowed_for_subject_table' }],
        },
      },
    );
  }
  if (spec.requirePhotoSlot && (photoSlotCode === undefined || photoSlotCode === null)) {
    throw new AppError(
      'VALIDATION_FAILED',
      `photo_slot_code (9381..9384) is required for "${subjectTable}".`,
      {
        details: { field_errors: [{ field: 'photo_slot_code', reason: 'photo_slot_required' }] },
      },
    );
  }
  if (
    photoSlotCode !== undefined &&
    photoSlotCode !== null &&
    spec.allowedPhotoSlots &&
    !spec.allowedPhotoSlots.has(photoSlotCode)
  ) {
    throw new AppError('VALIDATION_FAILED', `photo_slot_code ${photoSlotCode} is not allowed here.`, {
      details: { field_errors: [{ field: 'photo_slot_code', reason: 'invalid_photo_slot_code' }] },
    });
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Local helpers (UUIDv7, canonical JSON hash, Idempotency-Key, envelope, semaphore)
// ---------------------------------------------------------------------------

function generateUuidV7(nowMs = Date.now()): UuidV7 {
  const bytes = randomBytes(16);
  const ts = BigInt(Math.max(0, Math.trunc(nowMs)));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function getRequestId(req: FastifyRequest): UuidV7 {
  const hdr = req.headers['x-request-id'];
  const raw = Array.isArray(hdr) ? hdr[0] : hdr;
  return raw !== undefined && isUuidV7(raw) ? raw : generateUuidV7();
}

function buildMeta(req: FastifyRequest, idempotentReplay = false): ApiMeta {
  const meta: ApiMeta = {
    request_id: getRequestId(req),
    server_time_utc: new Date().toISOString(),
    api_version: 'v1',
  };
  if (idempotentReplay) meta.idempotent_replay = true;
  return meta;
}

function sendSuccess<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  data: T,
  status = 200,
  idempotentReplay = false,
): ApiSuccess<T> {
  reply.code(status);
  return { ok: true, data, meta: buildMeta(req, idempotentReplay) };
}

function sendWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  data: T,
  receipt: WriteReceipt,
  status = 201,
  idempotentReplay = false,
): ApiWriteSuccess<T> {
  reply.code(status);
  return { ok: true, data, receipt, meta: buildMeta(req, idempotentReplay) };
}

function requireIdempotencyKeyHeader(req: FastifyRequest): UuidV7 {
  const rawHdr = req.headers['idempotency-key'];
  const raw = (Array.isArray(rawHdr) ? rawHdr[0] : rawHdr)?.trim() ?? '';
  if (!raw) {
    throw new AppError(
      'PRECONDITION_REQUIRED',
      'Idempotency-Key header (UUIDv7) is required on write requests.',
    );
  }
  if (!isUuidV7(raw)) {
    throw new AppError('VALIDATION_FAILED', 'Idempotency-Key header must be a lowercase UUIDv7.', {
      details: { field_errors: [{ field: 'Idempotency-Key', reason: 'must be a lowercase UUIDv7' }] },
    });
  }
  return raw;
}

function canonicalStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalStringify(v)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(',')}}`;
  }
  return 'null';
}

function sha256Json(value: unknown): string {
  return createHash('sha256').update(canonicalStringify(value), 'utf8').digest('hex');
}

function sha256HexBuf(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function normalizeMime(raw: string): string {
  const lower = raw.trim().toLowerCase().split(';')[0]?.trim() ?? '';
  if (lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'application/csv') return 'text/csv';
  return lower;
}

function parseStrictZod<T>(parseFn: () => T): T {
  try {
    return parseFn();
  } catch (err) {
    if (err instanceof ZodError) {
      throw new AppError('VALIDATION_FAILED', 'Request validation failed.', {
        details: {
          field_errors: err.issues.map((i) => ({
            field: i.path.length > 0 ? i.path.join('.') : 'body',
            reason: i.message,
          })),
        },
        cause: err,
      });
    }
    throw err;
  }
}

// Max 4 concurrent in-memory buffer validations (15-files §5.1 step 4, prevents 512Mi OOM)
class ValidationSemaphore {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(
    private readonly maxConcurrent = 4,
    private readonly maxWaitMs = 5000,
  ) {}

  async acquire(): Promise<() => void> {
    if (this.active < this.maxConcurrent) {
      this.active++;
      return () => this.release();
    }
    return new Promise<() => void>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = this.queue.indexOf(grant);
        if (idx >= 0) this.queue.splice(idx, 1);
        reject(
          new AppError(
            'DEPENDENCY_UNAVAILABLE',
            'File validation workers are temporarily busy. Please retry.',
            { retryAfterSeconds: 2 },
          ),
        );
      }, this.maxWaitMs);

      const grant = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.active++;
        resolve(() => this.release());
      };
      this.queue.push(grant);
    });
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.queue.shift();
    if (next) next();
  }
}

const validationSemaphore = new ValidationSemaphore(4, 5000);

// ---------------------------------------------------------------------------
// DB helper queries
// ---------------------------------------------------------------------------

async function loadActiveUploadPolicies(tx: Queryable): Promise<{
  masterVersionId: BigIntId | null;
  versionNo: number;
  byKind: Map<number, FileUploadPolicyLimit>;
}> {
  const byKind = new Map<number, FileUploadPolicyLimit>();
  for (const kindCode of ALL_DOCUMENT_KINDS) {
    byKind.set(kindCode, defaultPolicyForKind(kindCode));
  }

  const mvRes = await tx.query<{ id: string; version_no: number }>(
    `SELECT id::text AS id, version_no
     FROM tvastar.master_version
     WHERE kind_code = 9722
       AND effective_from <= now()
     ORDER BY effective_from DESC, version_no DESC
     LIMIT 1`,
  );
  const mv = mvRes.rows[0];
  if (!mv) {
    return { masterVersionId: null, versionNo: 0, byKind };
  }

  const rowsRes = await tx.query<{
    document_kind_code: number;
    max_size_bytes: string | number;
    allowed_mimes: string[];
    max_video_seconds: number | null;
    photo_max_long_edge_px: number | null;
    retention_days: number;
  }>(
    `SELECT
       document_kind_code,
       max_size_bytes,
       allowed_mimes,
       max_video_seconds,
       photo_max_long_edge_px,
       retention_days
     FROM tvastar.file_policy_row
     WHERE master_version_id = $1::bigint`,
    [mv.id],
  );

  for (const r of rowsRes.rows) {
    const code = Number(r.document_kind_code);
    byKind.set(code, {
      document_kind_code: code,
      max_size_bytes: Number(r.max_size_bytes),
      allowed_mimes: r.allowed_mimes,
      max_video_seconds: r.max_video_seconds === null ? null : Number(r.max_video_seconds),
      photo_max_long_edge_px:
        r.photo_max_long_edge_px === null ? null : Number(r.photo_max_long_edge_px),
      retention_days: Number(r.retention_days),
    });
  }

  return { masterVersionId: mv.id, versionNo: Number(mv.version_no), byKind };
}

async function resolveVendorCompanyIdServerSide(
  tx: Queryable,
  caller: AuthenticatedCaller,
  subjectRef?: { subject_table: string; subject_id: string } | null,
): Promise<BigIntId | null> {
  // 1. Outside vendor users (9019/9021, NOT 9018 Design agency) always stamp their own vendor_company_id
  if (
    caller.scope.vendorCompanyId !== null &&
    !caller.scope.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY)
  ) {
    return caller.scope.vendorCompanyId;
  }

  // 2. Server-side lookup of subject_ref under caller RLS (table name strictly allowlisted above)
  if (!subjectRef) return null;
  const spec = ALLOWED_SUBJECT_TABLES[subjectRef.subject_table];
  if (!spec || !spec.vendorColumnTable || spec.idType !== 'bigint') return null;

  // Map allowlisted table name to literal SQL (never interpolate unverified identifiers)
  const VENDOR_LOOKUP_SQL: Readonly<Record<string, string>> = {
    uploaded_po: 'SELECT vendor_company_id::text AS id FROM tvastar.uploaded_po WHERE id = $1::bigint',
    po_advance_pi: 'SELECT vendor_company_id::text AS id FROM tvastar.po_advance_pi WHERE id = $1::bigint',
    final_bill: 'SELECT vendor_company_id::text AS id FROM tvastar.final_bill WHERE id = $1::bigint',
    ndc_record: 'SELECT vendor_company_id::text AS id FROM tvastar.ndc_record WHERE id = $1::bigint',
    payment_record: 'SELECT vendor_company_id::text AS id FROM tvastar.payment_record WHERE id = $1::bigint',
    vendor_allocation: 'SELECT vendor_company_id::text AS id FROM tvastar.vendor_allocation WHERE id = $1::bigint',
    rate_contract_version:
      'SELECT vendor_company_id::text AS id FROM tvastar.rate_contract_version WHERE id = $1::bigint',
    asset: 'SELECT vendor_company_id::text AS id FROM tvastar.asset WHERE id = $1::bigint',
    design_deliverable:
      'SELECT vendor_company_id::text AS id FROM tvastar.design_deliverable WHERE id = $1::bigint',
    po_site_instruction:
      'SELECT vendor_company_id::text AS id FROM tvastar.po_site_instruction WHERE id = $1::bigint',
  };
  const sql = VENDOR_LOOKUP_SQL[subjectRef.subject_table];
  if (!sql) return null;
  const res = await tx.query<{ id: string | null }>(sql, [subjectRef.subject_id]);
  return res.rows[0]?.id ?? null;
}

interface StoredIdempotencyRow {
  http_method: string;
  route_path: string;
  request_sha256: string;
  http_status: number | null;
  response_json: Record<string, unknown> | null;
}

async function checkExistingIdempotency(
  tx: Queryable,
  userId: BigIntId,
  idempotencyKey: UuidV7,
  routePath: string,
  requestSha256: string,
): Promise<{ status: number; body: Record<string, unknown> } | null> {
  const res = await tx.query<StoredIdempotencyRow>(
    `SELECT http_method, route_path, request_sha256, http_status, response_json
     FROM tvastar.api_idempotency
     WHERE user_id = $1::bigint AND idempotency_key = $2::text`,
    [userId, idempotencyKey],
  );
  const existing = res.rows[0];
  if (!existing) return null;
  if (
    existing.http_method !== 'POST' ||
    existing.route_path !== routePath ||
    existing.request_sha256 !== requestSha256
  ) {
    throw new AppError(
      'IDEMPOTENCY_KEY_REUSED_MISMATCH',
      'Idempotency-Key was already used for a different route or payload.',
    );
  }
  if (existing.http_status === null || existing.response_json === null) {
    throw new AppError(
      'IDEMPOTENCY_IN_PROGRESS',
      'A request with this Idempotency-Key is still in progress. Retry with the same key.',
    );
  }
  const body = { ...existing.response_json };
  if (body.meta && typeof body.meta === 'object' && !Array.isArray(body.meta)) {
    body.meta = { ...(body.meta as Record<string, unknown>), idempotent_replay: true };
  }
  return { status: Number(existing.http_status), body };
}

async function claimIdempotencyTx(
  tx: Queryable,
  userId: BigIntId,
  idempotencyKey: UuidV7,
  routePath: string,
  requestSha256: string,
): Promise<{ claimed: true; id: BigIntId } | { claimed: false; status: number; body: Record<string, unknown> }> {
  const ins = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.api_idempotency (
       user_id, idempotency_key, http_method, route_path, request_sha256
     )
     VALUES ($1::bigint, $2::text, 'POST', $3::text, $4::text)
     ON CONFLICT (user_id, idempotency_key) DO NOTHING
     RETURNING id::text AS id`,
    [userId, idempotencyKey, routePath, requestSha256],
  );
  if (ins.rows[0]) {
    return { claimed: true, id: ins.rows[0].id };
  }
  const replay = await checkExistingIdempotency(tx, userId, idempotencyKey, routePath, requestSha256);
  if (!replay) {
    throw new AppError(
      'IDEMPOTENCY_IN_PROGRESS',
      'A concurrent request with this Idempotency-Key did not complete. Retry with the same key.',
    );
  }
  return { claimed: false, status: replay.status, body: replay.body };
}

function formatIstCompactSlug(utcIso: string): string {
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return 'rcvd';
  const ist = new Date(d.getTime() + INDIA_OFFSET_MS);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mi = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  return `rcvd_${yyyy}${mm}${dd}_${hh}${mi}${ss}IST`;
}

function sanitizeDownloadFilename(
  originalFilename: string,
  versionNo: number,
  stampCode: FileStampStatusCode,
  receivedAtUtc?: string,
): string {
  const safeBase = originalFilename.replace(/[^A-Za-z0-9._-]/g, '_').replace(/\.+/g, '.');
  const dotIdx = safeBase.lastIndexOf('.');
  const stem = (dotIdx > 0 ? safeBase.slice(0, dotIdx) : safeBase).slice(0, 64) || 'file';
  const ext = dotIdx > 0 ? safeBase.slice(dotIdx).slice(0, 12) : '';
  const tagMap: Record<FileStampStatusCode, string> = {
    7910: 'approved',
    7920: 'pending',
    7930: 'returned',
    7940: 'superseded',
    7950: 'evidence',
  };
  const rcvdTag = receivedAtUtc ? `_${formatIstCompactSlug(receivedAtUtc)}` : '';
  return `${stem}_v${versionNo}${rcvdTag}_${tagMap[stampCode]}${ext}`;
}

interface LoadedFileWithStamp {
  readonly file_id: UuidV7;
  readonly sha256: string;
  readonly mime: string;
  readonly size_bytes: number;
  readonly original_filename: string;
  readonly artifact_kind_code: CodeInt;
  readonly artifact_kind_alias: string;
  readonly capture_source_code: CodeInt;
  readonly captured_at_utc: UtcInstant | null;
  readonly gps_lat_e6: number | null;
  readonly gps_lng_e6: number | null;
  readonly gps_accuracy_m: number | null;
  readonly store_id: BigIntId | null;
  readonly is_commercial: boolean;
  readonly vendor_company_id: BigIntId | null;
  readonly uploaded_by: BigIntId;
  readonly uploaded_by_name: string;
  readonly uploaded_by_email: string | null;
  readonly received_at_utc: UtcInstant;
  readonly received_at_ist: string;
  readonly stamp: FileVersionStamp;
  readonly location_check: {
    readonly has_store_pin: boolean;
    readonly store_gps_lat_e6: number | null;
    readonly store_gps_lng_e6: number | null;
    readonly distance_from_store_m: number | null;
    readonly allowed_radius_m: number | null;
    readonly on_location: boolean | null;
    readonly gps_signal_unavailable?: boolean;
  };
}

function haversineMetresE6(lat1E6: number, lng1E6: number, lat2E6: number, lng2E6: number): number {
  const R = 6_371_000;
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const lat1 = lat1E6 / 1_000_000;
  const lng1 = lng1E6 / 1_000_000;
  const lat2 = lat2E6 / 1_000_000;
  const lng2 = lng2E6 / 1_000_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Math.round(R * c);
}

const APPROVED_PARENT_STATUSES = new Set<number>([1102, 1202, 1402, 2004, 2204, 3003, 3102, 3103, 5202, 5204, 5340, 6005, 6006, 6007, 6008, 6103]);
const RETURNED_PARENT_STATUSES = new Set<number>([1103, 2003, 2203, 3004, 5330, 6003]);
const PENDING_PARENT_STATUSES = new Set<number>([1101, 1201, 1401, 2001, 2002, 2101, 2102, 2201, 2202, 3001, 3002, 3101, 5201, 5310, 5320, 6001, 6002, 6004, 6101, 6102]);

async function loadFileAndStamp(tx: Queryable, fileId: UuidV7): Promise<LoadedFileWithStamp | null> {
  const blobRes = await tx.query<{
    id: string;
    sha256: string;
    mime: string;
    size_bytes: string | number;
    original_filename: string;
    artifact_kind_code: number;
    artifact_kind_alias: string;
    capture_source_code: number;
    captured_at: Date | string | null;
    gps_lat_e6: number | null;
    gps_lng_e6: number | null;
    gps_accuracy_m: number | null;
    store_id: string | null;
    store_gps_lat_e6: number | null;
    store_gps_lng_e6: number | null;
    is_commercial: boolean;
    vendor_company_id: string | null;
    uploaded_by: string;
    uploaded_by_name: string;
    uploaded_by_email: string | null;
    received_at: Date | string;
  }>(
    `SELECT
       fb.id::text AS id,
       fb.sha256,
       fb.mime,
       fb.size_bytes,
       fb.original_filename,
       fb.artifact_kind_code,
       COALESCE(sc.alias, fb.artifact_kind_code::text) AS artifact_kind_alias,
       fb.capture_source_code,
       fb.captured_at,
       fb.gps_lat_e6,
       fb.gps_lng_e6,
       fb.gps_accuracy_m,
       fb.store_id::text AS store_id,
       st.gps_lat_e6 AS store_gps_lat_e6,
       st.gps_lng_e6 AS store_gps_lng_e6,
       fb.is_commercial,
       fb.vendor_company_id::text AS vendor_company_id,
       fb.uploaded_by::text AS uploaded_by,
       COALESCE(u.display_name, 'Staff') AS uploaded_by_name,
       u.email_ci::text AS uploaded_by_email,
       fb.received_at
     FROM tvastar.file_blob fb
     LEFT JOIN tvastar.store st ON st.id = fb.store_id
     LEFT JOIN tvastar.state_codes sc ON sc.code = fb.artifact_kind_code
     LEFT JOIN tvastar.app_user u ON u.id = fb.uploaded_by
     WHERE fb.id = $1::uuid`,
    [fileId],
  );

  const blob = blobRes.rows[0];
  if (!blob) return null;

  const toUtc = (v: Date | string | null): UtcInstant | null =>
    v === null ? null : v instanceof Date ? v.toISOString() : new Date(v).toISOString();

  const receivedAtUtc = toUtc(blob.received_at) ?? new Date().toISOString();

  // Inspect latest store_file_link and check for superseding successor link
  const linkRes = await tx.query<{
    id: string;
    subject_table: string;
    subject_id: string;
    version_no: number;
    successor_version_no: number | null;
    successor_file_id: string | null;
    successor_linked_at: Date | string | null;
  }>(
    `SELECT
       l.id::text AS id,
       l.subject_table,
       l.subject_id,
       l.version_no,
       succ.version_no AS successor_version_no,
       succ.file_id::text AS successor_file_id,
       succ.linked_at AS successor_linked_at
     FROM tvastar.store_file_link l
     LEFT JOIN tvastar.store_file_link succ ON succ.replaces_link_id = l.id
     WHERE l.file_id = $1::uuid
     ORDER BY l.version_no DESC, l.id DESC
     LIMIT 1`,
    [fileId],
  );
  const link = linkRes.rows[0];
  const versionNo = link ? Number(link.version_no) : 1;

  let stampStatusCode: FileStampStatusCode = FILE_STAMP_STATUS.RECORDED_EVIDENCE;
  let approvedByName: string | null = null;
  let approvedAtUtc: UtcInstant | null = null;
  let notApprovedReason: string | null = null;
  let replacedByVersionNo: number | null = null;
  let replacedByFileId: UuidV7 | null = null;
  let replacedAtUtc: UtcInstant | null = null;

  if (link && link.successor_file_id !== null) {
    stampStatusCode = FILE_STAMP_STATUS.SUPERSEDED;
    replacedByVersionNo = Number(link.successor_version_no ?? versionNo + 1);
    replacedByFileId = link.successor_file_id;
    replacedAtUtc = toUtc(link.successor_linked_at);
  } else if (link && isBigIntId(link.subject_id)) {
    const STATUS_LOOKUP_SQL: Readonly<Record<string, string>> = {
      design_deliverable: 'SELECT status_code FROM tvastar.design_deliverable WHERE id = $1::bigint',
      design_pack: 'SELECT status_code FROM tvastar.design_pack WHERE id = $1::bigint',
      store_estimate: 'SELECT status_code FROM tvastar.store_estimate WHERE id = $1::bigint',
      uploaded_po: 'SELECT status_code FROM tvastar.uploaded_po WHERE id = $1::bigint',
      po_advance_pi: 'SELECT status_code FROM tvastar.po_advance_pi WHERE id = $1::bigint',
      final_bill: 'SELECT status_code FROM tvastar.final_bill WHERE id = $1::bigint',
      handover_document: 'SELECT status_code FROM tvastar.handover_document WHERE id = $1::bigint',
      agreement_record: 'SELECT status_code FROM tvastar.agreement_record WHERE id = $1::bigint',
      licence_record: 'SELECT status_code FROM tvastar.licence_record WHERE id = $1::bigint',
    };
    const statusSql = STATUS_LOOKUP_SQL[link.subject_table];
    if (statusSql) {
      const stRes = await tx.query<{ status_code: number }>(statusSql, [link.subject_id]);
      const st = stRes.rows[0]?.status_code;
      if (st !== undefined) {
        const code = Number(st);
        if (RETURNED_PARENT_STATUSES.has(code)) {
          stampStatusCode = FILE_STAMP_STATUS.RETURNED;
          notApprovedReason = 'revision requested';
        } else if (PENDING_PARENT_STATUSES.has(code)) {
          stampStatusCode = FILE_STAMP_STATUS.PENDING;
          notApprovedReason = 'upstream approval';
        } else if (APPROVED_PARENT_STATUSES.has(code)) {
          stampStatusCode = FILE_STAMP_STATUS.APPROVED;
          const approverRes = await tx.query<{
            approver_name: string | null;
            occurred_at: Date | string;
          }>(
            `SELECT u.display_name AS approver_name, ae.occurred_at
             FROM tvastar.audit_event ae
             LEFT JOIN tvastar.app_user u ON u.id = ae.actor_user_id
             WHERE ae.subject_table = $1::text
               AND ae.subject_id = $2::text
               AND ae.to_code = $3::smallint
             ORDER BY ae.occurred_at DESC, ae.id DESC
             LIMIT 1`,
            [link.subject_table, String(link.subject_id), code],
          );
          const approverRow = approverRes.rows[0];
          approvedByName = approverRow?.approver_name ?? null;
          approvedAtUtc = approverRow ? toUtc(approverRow.occurred_at) : null;
        }
      }
    }
  }

  const stamp = buildFileVersionStamp({
    fileId: blob.id,
    versionNo,
    uploadedByName: blob.uploaded_by_name,
    uploadedByEmail: blob.uploaded_by_email,
    uploadedAtUtc: receivedAtUtc,
    stampStatusCode,
    approvedByName,
    approvedAtUtc,
    notApprovedReason,
    replacedByVersionNo,
    replacedByFileId,
    replacedAtUtc,
  });

  const fileLatE6 = blob.gps_lat_e6 === null ? null : Number(blob.gps_lat_e6);
  const fileLngE6 = blob.gps_lng_e6 === null ? null : Number(blob.gps_lng_e6);
  const fileAccM = blob.gps_accuracy_m === null ? null : Number(blob.gps_accuracy_m);
  const storeLatE6 = blob.store_gps_lat_e6 === null ? null : Number(blob.store_gps_lat_e6);
  const storeLngE6 = blob.store_gps_lng_e6 === null ? null : Number(blob.store_gps_lng_e6);
  const hasStorePin = storeLatE6 !== null && storeLngE6 !== null;
  const distM =
    hasStorePin && fileLatE6 !== null && fileLngE6 !== null
      ? haversineMetresE6(fileLatE6, fileLngE6, storeLatE6, storeLngE6)
      : null;
  const allowedRadiusM =
    distM !== null ? 200 + Math.min(Math.max(0, fileAccM ?? 15), 100) : null;

  return {
    file_id: blob.id,
    sha256: blob.sha256,
    mime: blob.mime,
    size_bytes: Number(blob.size_bytes),
    original_filename: blob.original_filename,
    artifact_kind_code: Number(blob.artifact_kind_code),
    artifact_kind_alias: blob.artifact_kind_alias,
    capture_source_code: Number(blob.capture_source_code),
    captured_at_utc: toUtc(blob.captured_at),
    gps_lat_e6: fileLatE6,
    gps_lng_e6: fileLngE6,
    gps_accuracy_m: fileAccM,
    store_id: blob.store_id,
    is_commercial: Boolean(blob.is_commercial),
    vendor_company_id: blob.vendor_company_id,
    uploaded_by: blob.uploaded_by,
    uploaded_by_name: blob.uploaded_by_name,
    uploaded_by_email: blob.uploaded_by_email,
    received_at_utc: receivedAtUtc,
    received_at_ist: formatIstDateTimeSecondsLabel(receivedAtUtc),
    stamp,
    location_check: {
      has_store_pin: hasStorePin,
      store_gps_lat_e6: storeLatE6,
      store_gps_lng_e6: storeLngE6,
      distance_from_store_m: distM,
      allowed_radius_m: allowedRadiusM,
      on_location: distM !== null && allowedRadiusM !== null ? distM <= allowedRadiusM : null,
      gps_signal_unavailable:
        Number(blob.capture_source_code) === CAPTURE_SOURCE.CAMERA && fileLatE6 === null,
    },
  };
}

// ---------------------------------------------------------------------------
// Route registration
// ---------------------------------------------------------------------------

export interface InitUploadData {
  readonly upload_id: UuidV7;
  readonly file_id: UuidV7;
  readonly already_completed: boolean;
  readonly put_url: string | null;
  readonly put_headers: Record<string, string>;
  readonly expires_at_utc: UtcInstant | null;
}

export interface CompleteUploadData {
  readonly file_id: UuidV7;
  readonly sha256: string;
  readonly mime: string;
  readonly size_bytes: number;
  readonly received_at_utc: UtcInstant;
  readonly link: {
    readonly id: BigIntId;
    readonly artifact_kind_code: CodeInt;
    readonly artifact_kind_alias: string;
    readonly photo_slot_code: 9381 | 9382 | 9383 | 9384 | null;
    readonly photo_slot_alias: string | null;
    readonly version_no: number;
    readonly replaces_link_id: BigIntId | null;
  } | null;
  readonly parsed_document: {
    readonly id: BigIntId;
    readonly document_kind_code: CodeInt;
    readonly document_kind_alias: string;
    readonly status_code: CodeInt;
    readonly status_alias: string;
    readonly parser_kind_code: CodeInt;
    readonly parser_kind_alias: string;
    readonly ai_run_id: BigIntId | null;
    readonly version: number;
  } | null;
}

export async function registerFileRoutes(app: FastifyInstance, deps: RouteDeps): Promise<void> {
  // -------------------------------------------------------------------------
  // 1. GET /api/v1/config/upload-limits
  // -------------------------------------------------------------------------
  app.get('/api/v1/config/upload-limits', async (req, reply) => {
    const caller = await deps.authenticate(req, reply);
    const { masterVersionId, versionNo, byKind } = await withRlsTx(
      deps.pool,
      caller.scope,
      (tx) => loadActiveUploadPolicies(tx),
    );

    const limits = [...byKind.values()].sort((a, b) => a.document_kind_code - b.document_kind_code);
    const etagHash = sha256Json({ versionNo, limits }).slice(0, 16);
    const etag = `W/"upload-limits-v${versionNo}-${etagHash}"`;
    reply.header('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      return reply.code(304).send();
    }

    return sendSuccess(req, reply, {
      master_version_id: masterVersionId,
      version_no: versionNo,
      limits,
      camera_only_tier1_codes: [...CAMERA_ONLY_TIER1_KINDS].sort((a, b) => a - b),
      camera_only_tier2_codes: [...CAMERA_ONLY_TIER2_KINDS].sort((a, b) => a - b),
    });
  });

  // -------------------------------------------------------------------------
  // 2. POST /api/v1/files/uploads (Step 1: Init presigned PUT)
  // -------------------------------------------------------------------------
  app.post('/api/v1/files/uploads', async (req, reply) => {
    const caller = await deps.authenticate(req, reply);
    const idempotencyKey = requireIdempotencyKeyHeader(req);

    const body: FileUploadInitRequest = parseStrictZod(() =>
      FileUploadInitRequestSchema.parse(req.body),
    );

    const filenameCheck = validateFilename(body.original_filename);
    if (!filenameCheck.ok) {
      throw new AppError('VALIDATION_FAILED', 'Invalid original_filename.', {
        details: { field_errors: [{ field: 'original_filename', reason: filenameCheck.reason }] },
      });
    }

    if (isRetiredCode(body.artifact_kind_code)) {
      throw new AppError('RETIRED_CODE', `Artifact code ${body.artifact_kind_code} is retired.`);
    }

    // Strict camera-first gate (DM-W309, DM-W462, DM-W464, H14, §6.1)
    const requiresCamera = isCameraOnlyArtifact(body.artifact_kind_code, body.photo_slot_code);
    if (requiresCamera || body.capture_source_code === CAPTURE_SOURCE.CAMERA) {
      const hasCoordinates =
        body.gps_lat_e6 !== undefined &&
        body.gps_lat_e6 !== null &&
        body.gps_lng_e6 !== undefined &&
        body.gps_lng_e6 !== null &&
        body.gps_accuracy_m !== undefined &&
        body.gps_accuracy_m !== null &&
        body.gps_signal_unavailable !== true;
      const hasIndoorSignalTimeout =
        body.gps_signal_unavailable === true &&
        (body.gps_lat_e6 === undefined || body.gps_lat_e6 === null) &&
        (body.gps_lng_e6 === undefined || body.gps_lng_e6 === null);
      const hasCameraProof =
        body.capture_source_code === CAPTURE_SOURCE.CAMERA &&
        body.captured_at_utc !== undefined &&
        body.captured_at_utc !== null &&
        (hasCoordinates || hasIndoorSignalTimeout);
      if (!hasCameraProof) {
        throw new AppError(
          'CAMERA_PROOF_REQUIRED',
          'Live camera capture (9301) with captured_at_utc and GPS coordinates (or verified indoor GPS signal timeout) is required (DM-W309, DM-W464).',
        );
      }
      // H2: server-side skew enforcement (10 min future, 7 day offline-basement past window)
      const capturedMs = Date.parse(String(body.captured_at_utc));
      const nowMs = Date.now();
      if (
        !Number.isFinite(capturedMs) ||
        capturedMs > nowMs + 10 * 60 * 1000 ||
        capturedMs < nowMs - 7 * 24 * 60 * 60 * 1000
      ) {
        throw new AppError(
          'VALIDATION_FAILED',
          'captured_at_utc must be a valid timestamp no more than 10 minutes in the future or 7 days in the past.',
          { details: { field_errors: [{ field: 'captured_at_utc', reason: 'camera_timestamp_skew' }] } },
        );
      }
    }

    if (body.subject_ref) {
      validateSubjectRef(
        body.subject_ref.subject_table,
        body.subject_ref.subject_id,
        body.artifact_kind_code,
        body.photo_slot_code,
      );
    }

    // Global null-store files restricted to Settings/People/Geography kinds + authorized keepers
    if (body.store_id === null) {
      if (!GLOBAL_NULL_STORE_ARTIFACT_KINDS.has(body.artifact_kind_code)) {
        throw new AppError(
          'VALIDATION_FAILED',
          `store_id is required for artifact_kind_code ${body.artifact_kind_code}.`,
          { details: { field_errors: [{ field: 'store_id', reason: 'store_id_required' }] } },
        );
      }
      const canGlobalUpload =
        caller.scope.settingsKeeper ||
        caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN) ||
        (body.artifact_kind_code === 9378 &&
          caller.scope.allowedScreens.includes('s_settings_people')) ||
        (body.artifact_kind_code === 9342 &&
          caller.scope.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY));
      if (!canGlobalUpload) {
        throw new AppError(
          'FORBIDDEN_ROLE',
          'Your role policy does not allow uploading global Settings or roster files.',
        );
      }
    }

    const isCommercial = classifyIsCommercial(body.artifact_kind_code, body.parse_context);
    if (isCommercial) {
      const canCommercial =
        caller.scope.commercialAllowed ||
        (caller.scope.vendorCompanyId !== null &&
          !caller.scope.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY));
      if (!canCommercial) {
        throw new AppError(
          'FORBIDDEN_COMMERCIAL',
          'Your role is not permitted to upload commercial documents (DM-W307).',
        );
      }
    }

    const initOutcome = await withRlsTx(deps.pool, caller.scope, async (tx) => {
      // 1. Validate artifact_kind_code in state_codes
      const codeRes = await tx.query<{ vocabulary: string; active: boolean }>(
        `SELECT vocabulary, active FROM tvastar.state_codes WHERE code = $1::smallint`,
        [body.artifact_kind_code],
      );
      const codeRow = codeRes.rows[0];
      if (!codeRow) {
        throw new AppError('VALIDATION_FAILED', `Unknown artifact_kind_code ${body.artifact_kind_code}.`, {
          details: { field_errors: [{ field: 'artifact_kind_code', reason: 'unknown_artifact_kind_code' }] },
        });
      }
      if (!codeRow.active) {
        throw new AppError('RETIRED_CODE', `Artifact kind code ${body.artifact_kind_code} is retired.`);
      }
      if (codeRow.vocabulary !== 'document_kind' && codeRow.vocabulary !== 'licence_resolution_kind') {
        throw new AppError(
          'VALIDATION_FAILED',
          `Code ${body.artifact_kind_code} is not a document or licence resolution kind.`,
          { details: { field_errors: [{ field: 'artifact_kind_code', reason: 'invalid_vocabulary' }] } },
        );
      }

      // 2. Verify store access under caller RLS if store-scoped
      if (body.store_id !== null) {
        const storeRes = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store WHERE id = $1::bigint`,
          [body.store_id],
        );
        if (!storeRes.rows[0]) {
          throw new AppError('FORBIDDEN_SCOPE', 'You do not have access to this store.');
        }
      }

      // 3. Load active upload policy caps (E14)
      const { byKind } = await loadActiveUploadPolicies(tx);
      const policy = byKind.get(body.artifact_kind_code) ?? defaultPolicyForKind(body.artifact_kind_code);
      if (body.declared_size_bytes > policy.max_size_bytes) {
        throw new AppError(
          'PAYLOAD_TOO_LARGE',
          `File size ${body.declared_size_bytes} exceeds maximum ${policy.max_size_bytes} bytes.`,
          {
            details: {
              file_cap: {
                max_bytes: policy.max_size_bytes,
                actual_bytes: body.declared_size_bytes,
                file_kind: String(body.artifact_kind_code),
              },
            },
          },
        );
      }
      const normDeclaredMime = normalizeMime(body.declared_mime);
      const allowedSet = new Set(policy.allowed_mimes.map(normalizeMime));
      if (!allowedSet.has(normDeclaredMime)) {
        throw new AppError(
          'UNSUPPORTED_MEDIA_TYPE',
          `Media type "${normDeclaredMime}" is not allowed for artifact kind ${body.artifact_kind_code}.`,
          { details: { field_errors: [{ field: 'declared_mime', reason: 'mime_not_allowed' }] } },
        );
      }

      // 4. Derive vendor_company_id server-side (NEVER from client body)
      const vendorCompanyId = await resolveVendorCompanyIdServerSide(tx, caller, body.subject_ref);

      // Derive city_id for null-store city-scoped commercial uploads (DM-W307 RLS)
      const cityId: BigIntId | null =
        body.store_id === null &&
        isCommercial &&
        !caller.scope.scopeAll &&
        caller.scope.cityIds.length === 1
          ? (caller.scope.cityIds[0] ?? null)
          : null;

      // 5. Idempotency check on file_upload_session (Step 1 deduplicates here so Step 3 shares Idempotency-Key)
      const existingRes = await tx.query<{
        upload_id: string;
        file_id: string;
        uploaded_by: string;
        store_id: string | null;
        artifact_kind_code: number;
        declared_mime: string;
        declared_size_bytes: string | number;
        declared_sha256: string | null;
        original_filename: string;
        capture_source_code: number;
        completed_at: Date | string | null;
      }>(
        `SELECT
           upload_id::text AS upload_id,
           file_id::text AS file_id,
           uploaded_by::text AS uploaded_by,
           store_id::text AS store_id,
           artifact_kind_code,
           declared_mime,
           declared_size_bytes,
           declared_sha256,
           original_filename,
           capture_source_code,
           completed_at
         FROM tvastar.file_upload_session
         WHERE idempotency_key = $1::uuid
           AND uploaded_by = $2::bigint`,
        [idempotencyKey, caller.userId],
      );
      const existing = existingRes.rows[0];
      if (existing) {
        const samePayload =
          existing.store_id === body.store_id &&
          Number(existing.artifact_kind_code) === body.artifact_kind_code &&
          normalizeMime(existing.declared_mime) === normDeclaredMime &&
          Number(existing.declared_size_bytes) === body.declared_size_bytes &&
          (existing.declared_sha256 ?? null) === (body.declared_sha256 ?? null) &&
          existing.original_filename === filenameCheck.name &&
          Number(existing.capture_source_code) === body.capture_source_code;

        if (!samePayload) {
          throw new AppError(
            'IDEMPOTENCY_KEY_REUSED_MISMATCH',
            'Idempotency-Key was already used for a different file upload.',
          );
        }

        if (existing.completed_at !== null) {
          return {
            replay: true,
            alreadyCompleted: true,
            uploadId: existing.upload_id,
            fileId: existing.file_id,
          };
        }

        // Refresh expiry so client can retry Step 2 PUT safely
        await tx.query(
          `UPDATE tvastar.file_upload_session
           SET expires_at = now() + interval '15 minutes'
           WHERE upload_id = $1::uuid`,
          [existing.upload_id],
        );
        return {
          replay: true,
          alreadyCompleted: false,
          uploadId: existing.upload_id,
          fileId: existing.file_id,
        };
      }

      // 6. Insert new file_upload_session (15-min TTL)
      const uploadId = generateUuidV7();
      const fileId = body.file_id ?? generateUuidV7();
      await tx.query(
        `INSERT INTO tvastar.file_upload_session (
           upload_id,
           file_id,
           idempotency_key,
           uploaded_by,
           store_id,
           city_id,
           artifact_kind_code,
           is_commercial,
           vendor_company_id,
           declared_mime,
           declared_size_bytes,
           declared_sha256,
           original_filename,
           capture_source_code,
           captured_at,
           gps_lat_e6,
           gps_lng_e6,
           gps_accuracy_m,
           expires_at
         )
         VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4::bigint, $5::bigint, $6::bigint,
           $7::smallint, $8::boolean, $9::bigint,
           $10::text, $11::bigint, $12::text, $13::text,
           $14::smallint, $15::timestamptz, $16::integer, $17::integer, $18::integer,
           now() + interval '15 minutes'
         )`,
        [
          uploadId,
          fileId,
          idempotencyKey,
          caller.userId,
          body.store_id,
          cityId,
          body.artifact_kind_code,
          isCommercial,
          vendorCompanyId,
          normDeclaredMime,
          body.declared_size_bytes,
          body.declared_sha256 ?? null,
          filenameCheck.name,
          body.capture_source_code,
          body.captured_at_utc ?? null,
          body.gps_lat_e6 ?? null,
          body.gps_lng_e6 ?? null,
          body.gps_accuracy_m ?? null,
        ],
      );

      return {
        replay: false,
        alreadyCompleted: false,
        uploadId,
        fileId,
      };
    });

    if (initOutcome.alreadyCompleted) {
      const data: InitUploadData = {
        upload_id: initOutcome.uploadId,
        file_id: initOutcome.fileId,
        already_completed: true,
        put_url: null,
        put_headers: {},
        expires_at_utc: null,
      };
      return sendSuccess(req, reply, data, 200, true);
    }

    // Outside DB tx: sign presigned staging PUT URL (900s TTL)
    const sha256Base64 = body.declared_sha256
      ? Buffer.from(body.declared_sha256, 'hex').toString('base64')
      : undefined;
    const presigned = await deps.objectStore.presignStagingPut({
      uploadId: initOutcome.uploadId,
      sizeBytes: body.declared_size_bytes,
      ...(sha256Base64 !== undefined ? { sha256Base64 } : {}),
      expiresInSeconds: 900,
    });

    const data: InitUploadData = {
      upload_id: initOutcome.uploadId,
      file_id: initOutcome.fileId,
      already_completed: false,
      put_url: presigned.url,
      put_headers: presigned.headers,
      expires_at_utc: presigned.expiresAtUtc,
    };
    return sendSuccess(req, reply, data, initOutcome.replay ? 200 : 201, initOutcome.replay);
  });

  // -------------------------------------------------------------------------
  // 3. PUT /api/v1/files/uploads/:uploadId/local-put (dev/test presigned target)
  // -------------------------------------------------------------------------
  await app.register(async (localScope) => {
    localScope.addContentTypeParser(
      '*',
      { parseAs: 'buffer', bodyLimit: 35 * 1024 * 1024 },
      (_req, payload, done) => {
        done(null, payload);
      },
    );

    localScope.put<{
      Params: { uploadId: string };
      Querystring: { token?: string };
    }>('/api/v1/files/uploads/:uploadId/local-put', async (req, reply) => {
      if (
        deps.objectStore.backend !== 'local' ||
        !deps.objectStore.putStagingBuffer ||
        !deps.objectStore.verifyLocalPutToken
      ) {
        throw new AppError('NOT_FOUND', 'Local upload endpoint is only available with local storage.');
      }

      const { uploadId } = req.params;
      if (!isUuidV7(uploadId)) {
        throw new AppError('VALIDATION_FAILED', 'uploadId must be a valid UUIDv7.', {
          details: { field_errors: [{ field: 'uploadId', reason: 'invalid_uuidv7' }] },
        });
      }

      const hdrToken = req.headers['x-local-upload-token'];
      const token =
        req.query.token ?? (Array.isArray(hdrToken) ? hdrToken[0] : hdrToken) ?? '';

      if (!deps.objectStore.verifyLocalPutToken(uploadId, token)) {
        throw new AppError('CSRF_INVALID', 'Invalid or expired local upload token.');
      }

      const bytes = Buffer.isBuffer(req.body)
        ? req.body
        : typeof req.body === 'string'
          ? Buffer.from(req.body, 'utf8')
          : Buffer.alloc(0);

      if (!deps.objectStore.verifyLocalPutToken(uploadId, token, bytes.length)) {
        throw new AppError(
          'PAYLOAD_TOO_LARGE',
          'Uploaded byte length does not match signed Content-Length.',
          {
            details: {
              file_cap: {
                max_bytes: bytes.length,
                actual_bytes: bytes.length,
                file_kind: 'local_put',
              },
            },
          },
        );
      }

      const expectedChecksumHdr = req.headers['x-amz-checksum-sha256'];
      const expectedChecksum = Array.isArray(expectedChecksumHdr)
        ? expectedChecksumHdr[0]
        : expectedChecksumHdr;
      if (expectedChecksum) {
        const actualBase64 = createHash('sha256').update(bytes).digest('base64');
        if (actualBase64 !== expectedChecksum.trim()) {
          throw new AppError('VALIDATION_FAILED', 'Uploaded bytes failed SHA-256 checksum check.', {
            details: { field_errors: [{ field: 'x-amz-checksum-sha256', reason: 'checksum_mismatch' }] },
          });
        }
      }

      const { etag } = await deps.objectStore.putStagingBuffer(uploadId, bytes);
      reply.header('ETag', `"${etag}"`);
      return reply.code(200).send();
    });
  });

  // -------------------------------------------------------------------------
  // 4. POST /api/v1/files/uploads/:uploadId/complete (Step 3)
  // -------------------------------------------------------------------------
  app.post<{ Params: { uploadId: string } }>(
    '/api/v1/files/uploads/:uploadId/complete',
    async (req, reply) => {
      const caller = await deps.authenticate(req, reply);
      const idempotencyKey = requireIdempotencyKeyHeader(req);
      const { uploadId } = req.params;
      if (!isUuidV7(uploadId)) {
        throw new AppError('VALIDATION_FAILED', 'uploadId must be a valid UUIDv7.', {
          details: { field_errors: [{ field: 'uploadId', reason: 'invalid_uuidv7' }] },
        });
      }

      const body: FileUploadCompleteRequest = parseStrictZod(() =>
        FileUploadCompleteRequestSchema.parse(req.body ?? {}),
      );

      if (body.parse?.master_list_no === 6) {
        throw new AppError(
          'NOT_FOUND',
          'Screen retired under DM-W428. Tvastar never generates or numbers purchase orders.',
        );
      }

      const routePath = `/api/v1/files/uploads/${uploadId}/complete`;
      const requestSha256 = sha256Json(body);

      // --- Phase 1: Short read TX (closed BEFORE any S3 I/O) ---
      const preflight = await withRlsTx(deps.pool, caller.scope, async (tx) => {
        const idemReplay = await checkExistingIdempotency(
          tx,
          caller.userId,
          idempotencyKey,
          routePath,
          requestSha256,
        );
        if (idemReplay) {
          return { kind: 'idempotent_replay' as const, replay: idemReplay };
        }

        const sessRes = await tx.query<{
          upload_id: string;
          file_id: string;
          uploaded_by: string;
          store_id: string | null;
          city_id: string | null;
          artifact_kind_code: number;
          is_commercial: boolean;
          vendor_company_id: string | null;
          declared_mime: string;
          declared_size_bytes: string | number;
          declared_sha256: string | null;
          original_filename: string;
          capture_source_code: number;
          captured_at: Date | string | null;
          gps_lat_e6: number | null;
          gps_lng_e6: number | null;
          gps_accuracy_m: number | null;
          expires_at: Date | string;
          completed_at: Date | string | null;
        }>(
          `SELECT
             upload_id::text AS upload_id,
             file_id::text AS file_id,
             uploaded_by::text AS uploaded_by,
             store_id::text AS store_id,
             city_id::text AS city_id,
             artifact_kind_code,
             is_commercial,
             vendor_company_id::text AS vendor_company_id,
             declared_mime,
             declared_size_bytes,
             declared_sha256,
             original_filename,
             capture_source_code,
             captured_at,
             gps_lat_e6,
             gps_lng_e6,
             gps_accuracy_m,
             expires_at,
             completed_at
           FROM tvastar.file_upload_session
           WHERE upload_id = $1::uuid
             AND uploaded_by = $2::bigint`,
          [uploadId, caller.userId],
        );
        const session = sessRes.rows[0];
        if (!session) {
          throw new AppError('NOT_FOUND', 'Upload session not found.');
        }

        // If already completed, return existing file_blob + link + parsed_document idempotently
        if (session.completed_at !== null) {
          const blobRes = await tx.query<{
            id: string;
            sha256: string;
            mime: string;
            size_bytes: string | number;
            received_at: Date | string;
          }>(
            `SELECT id::text AS id, sha256, mime, size_bytes, received_at
             FROM tvastar.file_blob WHERE id = $1::uuid`,
            [session.file_id],
          );
          const existingBlob = blobRes.rows[0];
          if (!existingBlob) {
            throw new AppError('NOT_FOUND', 'Completed file record not found.');
          }
          const receivedAtUtc =
            existingBlob.received_at instanceof Date
              ? existingBlob.received_at.toISOString()
              : new Date(existingBlob.received_at).toISOString();
          return {
            kind: 'already_completed' as const,
            data: {
              file_id: existingBlob.id,
              sha256: existingBlob.sha256,
              mime: existingBlob.mime,
              size_bytes: Number(existingBlob.size_bytes),
              received_at_utc: receivedAtUtc,
              link: null,
              parsed_document: null,
            } satisfies CompleteUploadData,
          };
        }

        const expiresAtMs =
          session.expires_at instanceof Date
            ? session.expires_at.getTime()
            : new Date(session.expires_at).getTime();
        if (Date.now() > expiresAtMs) {
          throw new AppError('VALIDATION_FAILED', 'Upload session has expired. Start a new upload.', {
            details: { field_errors: [{ field: 'upload_id', reason: 'upload_session_expired' }] },
          });
        }

        const artifactKindCode = Number(session.artifact_kind_code);

        if (body.link) {
          if (session.store_id === null) {
            throw new AppError(
              'VALIDATION_FAILED',
              'store_file_link requires a store-scoped upload session.',
              { details: { field_errors: [{ field: 'link', reason: 'store_id_required_for_link' }] } },
            );
          }
          validateSubjectRef(
            body.link.subject_table,
            body.link.subject_id,
            artifactKindCode,
            body.link.photo_slot_code,
          );
        }

        if (body.parse) {
          if (body.parse.document_kind_code !== artifactKindCode) {
            throw new AppError(
              'VALIDATION_FAILED',
              `parse.document_kind_code (${body.parse.document_kind_code}) must match session artifact_kind_code (${artifactKindCode}).`,
              {
                details: {
                  field_errors: [{ field: 'parse.document_kind_code', reason: 'kind_mismatch' }],
                },
              },
            );
          }
        }

        const { byKind } = await loadActiveUploadPolicies(tx);
        const policy = byKind.get(artifactKindCode) ?? defaultPolicyForKind(artifactKindCode);

        // Load optional Track A parse reference lookups inside this short read TX
        let expectedStoreHint: StoreHint | undefined;
        let storeCarpetAreaSqft: number | null = null;
        let knownItemCodes: Set<string> | undefined;
        let boqLines: BoqLineMatchCandidate[] | undefined;
        let activeRoles: ActiveRoleDescriptor[] | undefined;
        let knownZoneCodes: Set<string> | undefined;
        let knownCityCodes: Set<string> | undefined;

        if (body.parse) {
          if (body.parse.document_kind_code === 9318 && session.store_id !== null) {
            const stRes = await tx.query<{
              store_code: string | null;
              name: string;
              property_ref: string;
              carpet_area_sqft: string | number | null;
            }>(
              `SELECT store_code, name, property_ref, carpet_area_sqft
               FROM tvastar.store WHERE id = $1::bigint`,
              [session.store_id],
            );
            const st = stRes.rows[0];
            if (st) {
              expectedStoreHint = {
                storeCode: st.store_code,
                storeName: st.name,
                propertyRef: st.property_ref,
              };
              storeCarpetAreaSqft =
                st.carpet_area_sqft === null ? null : Number(st.carpet_area_sqft);
            }
          }

          if (
            body.parse.document_kind_code === 9311 ||
            body.parse.document_kind_code === 9312 ||
            body.parse.document_kind_code === 9318
          ) {
            const icRes = await tx.query<{ item_code: string }>(
              `SELECT item_code FROM tvastar.item_catalogue WHERE active = true`,
            );
            knownItemCodes = new Set(icRes.rows.map((r) => r.item_code));
          }

          if (body.parse.document_kind_code === 9319 && session.store_id !== null) {
            const blRes = await tx.query<{
              id: string;
              item_code: string | null;
              title: string;
              specification: string;
              unit: string;
              package_code: number;
              po_type_code: number;
            }>(
              `SELECT id::text AS id, item_code, title, specification, unit, package_code, po_type_code
               FROM tvastar.store_boq_line
               WHERE store_id = $1::bigint
                 AND boq_version_no = (
                   SELECT MAX(boq_version_no) FROM tvastar.store_boq_line WHERE store_id = $1::bigint
                 )`,
              [session.store_id],
            );
            boqLines = blRes.rows;
          }

          if (body.parse.document_kind_code === 9378) {
            const rpRes = await tx.query<{
              role_code: number;
              alias: string;
              scope_kind_code: number;
            }>(
              `SELECT rp.role_code, sc.alias, rp.scope_kind_code
               FROM tvastar.role_policy rp
               JOIN tvastar.state_codes sc ON sc.code = rp.role_code
               WHERE sc.active = true`,
            );
            activeRoles = rpRes.rows.map((r) => ({
              role_code: Number(r.role_code),
              alias: r.alias,
              active: true,
              is_outside: Number(r.scope_kind_code) === 9886 || Number(r.scope_kind_code) === 9887,
            }));
          }

          if (body.parse.document_kind_code === 9379) {
            const zRes = await tx.query<{ zone_code: string }>(
              `SELECT zone_code FROM tvastar.zone WHERE active = true`,
            );
            const cRes = await tx.query<{ city_code: string }>(
              `SELECT city_code FROM tvastar.city WHERE active = true`,
            );
            knownZoneCodes = new Set(zRes.rows.map((r) => r.zone_code));
            knownCityCodes = new Set(cRes.rows.map((r) => r.city_code));
          }
        }

        return {
          kind: 'proceed' as const,
          session,
          policy,
          expectedStoreHint,
          storeCarpetAreaSqft,
          knownItemCodes,
          boqLines,
          activeRoles,
          knownZoneCodes,
          knownCityCodes,
        };
      });

      if (preflight.kind === 'idempotent_replay') {
        return reply.code(preflight.replay.status).send(preflight.replay.body);
      }
      if (preflight.kind === 'already_completed') {
        return sendSuccess(req, reply, preflight.data, 200, true);
      }

      const { session, policy } = preflight;
      const artifactKindCode = Number(session.artifact_kind_code);
      const declaredSizeBytes = Number(session.declared_size_bytes);

      // DM-W300: Load non-commercial store identifiers across all zones/cities so wrong-store BOQ cannot slip past
      let otherStores: StoreHint[] | undefined;
      if (body.parse?.document_kind_code === 9318 && session.store_id !== null) {
        otherStores = await withWorkerTx(deps.pool, { commercial: false }, async (wtx) => {
          const res = await wtx.query<{
            store_code: string | null;
            name: string;
            property_ref: string;
          }>(
            `SELECT store_code, name, property_ref
             FROM tvastar.store
             WHERE id <> $1::bigint`,
            [session.store_id],
          );
          return res.rows.map((r) => ({
            storeCode: r.store_code,
            storeName: r.name,
            propertyRef: r.property_ref,
          }));
        });
      }

      // --- Phase 2: ObjectStore inspection, validation, EXIF strip, Track A pre-parse, promotion (NO DB TX) ---
      const releaseSem = await validationSemaphore.acquire();
      let sniffedMime: string;
      let finalSizeBytes: number;
      let finalSha256: string;
      let finalIsCommercial = Boolean(session.is_commercial);
      let preparedParse: Extract<
        Awaited<ReturnType<typeof prepareParseExecution>>,
        { kind: 'ready_to_persist' }
      > | null = null;

      try {
        const head = await deps.objectStore.headStaging(uploadId);
        if (!head) {
          throw new AppError('NOT_FOUND', 'Staging upload object not found. Upload bytes before completing.');
        }

        if (head.sizeBytes !== declaredSizeBytes || head.sizeBytes > policy.max_size_bytes) {
          await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
          throw new AppError(
            'PAYLOAD_TOO_LARGE',
            `Uploaded size (${head.sizeBytes} bytes) does not match declared size (${declaredSizeBytes}) or exceeds limit (${policy.max_size_bytes}).`,
            {
              details: {
                file_cap: {
                  max_bytes: policy.max_size_bytes,
                  actual_bytes: head.sizeBytes,
                  file_kind: String(artifactKindCode),
                },
              },
            },
          );
        }

        // Layer 2 malware defense: fail-closed GuardDuty tag check when enabled (§5.3)
        if (head.tags !== undefined) {
          const scanStatus = head.tags.GuardDutyMalwareScanStatus;
          if (scanStatus === 'THREATS_FOUND') {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('VALIDATION_FAILED', 'Uploaded file was blocked by malware protection.', {
              details: { field_errors: [{ field: 'file', reason: 'malware_detected' }] },
            });
          }
          if (scanStatus !== 'NO_THREATS_FOUND') {
            throw new AppError(
              'STORAGE_UNAVAILABLE',
              'Malware scan is still pending or incomplete on the uploaded staging object; please retry shortly.',
            );
          }
        }

        const isLargeVideo =
          head.sizeBytes > 10 * 1024 * 1024 &&
          (normalizeMime(session.declared_mime) === 'video/mp4' ||
            normalizeMime(session.declared_mime) === 'video/quicktime' ||
            normalizeMime(session.declared_mime) === 'video/webm');

        if (isLargeVideo) {
          // Constant-RAM video validation via range header + tail mvhd duration check + streaming SHA-256 (§5.3, DM-W309)
          const headChunk = await deps.objectStore.getStagingRange(
            uploadId,
            0,
            Math.min(head.sizeBytes - 1, 262_143),
          );
          const detected = sniffMime(headChunk);
          if (detected !== 'video/mp4' && detected !== 'video/quicktime' && detected !== 'video/webm') {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Video magic bytes did not match MP4/MOV/WebM.', {
              details: { field_errors: [{ field: 'file', reason: 'mime_mismatch' }] },
            });
          }
          const allowedSet = new Set(policy.allowed_mimes.map(normalizeMime));
          if (!allowedSet.has(detected)) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('UNSUPPORTED_MEDIA_TYPE', `Media type ${detected} is not allowed.`, {
              details: { field_errors: [{ field: 'file', reason: 'mime_not_allowed' }] },
            });
          }

          const extractMvhdDurationSec = (buf: Buffer): number | null => {
            for (let idx = 4; idx + 28 <= buf.length; idx++) {
              if (
                buf[idx] === 0x6d && // 'm'
                buf[idx + 1] === 0x76 && // 'v'
                buf[idx + 2] === 0x68 && // 'h'
                buf[idx + 3] === 0x64 // 'd'
              ) {
                const boxStart = idx - 4;
                const boxSize = buf.readUInt32BE(boxStart);
                if (boxSize < 32 || boxStart + Math.min(boxSize, 44) > buf.length) continue;
                const version = buf[boxStart + 8];
                if (version === 0 && boxStart + 28 <= buf.length) {
                  const timescale = buf.readUInt32BE(boxStart + 20);
                  const duration = buf.readUInt32BE(boxStart + 24);
                  if (timescale > 0) return Math.ceil(duration / timescale);
                } else if (version === 1 && boxStart + 40 <= buf.length) {
                  const timescale = buf.readUInt32BE(boxStart + 28);
                  const hi = buf.readUInt32BE(boxStart + 32);
                  const lo = buf.readUInt32BE(boxStart + 36);
                  const duration = hi * 0x100000000 + lo;
                  if (timescale > 0) return Math.ceil(duration / timescale);
                }
              }
            }
            return null;
          };

          let durationSec = extractMvhdDurationSec(headChunk);
          if (durationSec === null && head.sizeBytes > headChunk.length) {
            const tailStart = Math.max(0, head.sizeBytes - 524_288);
            const tailChunk = await deps.objectStore.getStagingRange(
              uploadId,
              tailStart,
              head.sizeBytes - 1,
            );
            durationSec = extractMvhdDurationSec(tailChunk);
          }
          if (durationSec === null) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'MP4/MOV container is missing a readable mvhd duration header.', {
              details: { field_errors: [{ field: 'file', reason: 'corrupt_video_missing_mvhd' }] },
            });
          }
          if (policy.max_video_seconds !== null && durationSec > policy.max_video_seconds) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError(
              'VALIDATION_FAILED',
              `Video duration ${durationSec}s exceeds maximum ${policy.max_video_seconds}s.`,
              { details: { field_errors: [{ field: 'file', reason: 'video_too_long' }] } },
            );
          }

          const stream = await deps.objectStore.getStagingStream(uploadId);
          const hash = createHash('sha256');
          let streamedBytes = 0;
          for await (const chunk of stream) {
            const buf = Buffer.isBuffer(chunk) ? chunk : typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk);
            streamedBytes += buf.length;
            hash.update(buf);
          }
          finalSha256 = hash.digest('hex');
          finalSizeBytes = streamedBytes;
          sniffedMime = detected;

          if (session.declared_sha256 && finalSha256 !== session.declared_sha256) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('VALIDATION_FAILED', 'Uploaded file SHA-256 does not match declared_sha256.', {
              details: { field_errors: [{ field: 'declared_sha256', reason: 'sha256_mismatch' }] },
            });
          }

          const headAfterStream = await deps.objectStore.headStaging(uploadId);
          if (
            !headAfterStream ||
            headAfterStream.sizeBytes !== finalSizeBytes ||
            (head.etag !== null && headAfterStream.etag !== head.etag)
          ) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('VALIDATION_FAILED', 'Staging object changed concurrently during validation.', {
              details: { field_errors: [{ field: 'file', reason: 'concurrent_staging_modification' }] },
            });
          }

          const existingCommitted = await deps.objectStore.headCommitted(finalSha256);
          if (!existingCommitted || existingCommitted.sizeBytes !== finalSizeBytes) {
            await deps.objectStore.copyStagingToCommitted(uploadId, finalSha256, head.etag);
          }
        } else {
          // Standard in-memory validation + EXIF stripping + optional Track A parse
          const rawBytes = await deps.objectStore.getStagingBuffer(uploadId, policy.max_size_bytes);
          const validation = validateDocumentFile(rawBytes, {
            allowedMimes: policy.allowed_mimes,
            maxBytes: policy.max_size_bytes,
            ...(policy.max_video_seconds !== null
              ? { maxVideoSeconds: policy.max_video_seconds }
              : {}),
          });

          if (!validation.ok) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            if (validation.errorCode === 'PAYLOAD_TOO_LARGE') {
              throw new AppError('PAYLOAD_TOO_LARGE', validation.message, {
                details: {
                  file_cap: {
                    max_bytes: policy.max_size_bytes,
                    actual_bytes: rawBytes.length,
                    file_kind: String(artifactKindCode),
                  },
                },
              });
            }
            throw new AppError(validation.errorCode, validation.message, {
              details: { field_errors: [{ field: 'file', reason: validation.reason }] },
            });
          }

          sniffedMime = validation.mime;
          const exifResult = stripImageMetadata(rawBytes, sniffedMime);
          const finalBytes = exifResult.bytes;
          finalSizeBytes = finalBytes.length;
          finalSha256 = sha256HexBuf(finalBytes);

          if (session.declared_sha256 && !exifResult.stripped && finalSha256 !== session.declared_sha256) {
            await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
            throw new AppError('VALIDATION_FAILED', 'Uploaded file SHA-256 does not match declared_sha256.', {
              details: { field_errors: [{ field: 'declared_sha256', reason: 'sha256_mismatch' }] },
            });
          }

          // Optional Track A / Track B parse preparation BEFORE promoting bytes (catches DM-W300 wrong store!)
          if (body.parse) {
            const parseOutcome = await prepareParseExecution(finalBytes, {
              documentKindCode: body.parse.document_kind_code,
              mime: sniffedMime,
              filename: session.original_filename,
              storeId: session.store_id,
              masterListNo: body.parse.master_list_no,
              boqStage: body.parse.boq_stage,
              carryoverKind: body.parse.carryover_kind,
              expectedStoreHint: preflight.expectedStoreHint,
              otherStores,
              storeCarpetAreaSqft: preflight.storeCarpetAreaSqft,
              knownItemCodes: preflight.knownItemCodes,
              boqLines: preflight.boqLines,
              activeRoles: preflight.activeRoles,
              knownZoneCodes: preflight.knownZoneCodes,
              knownCityCodes: preflight.knownCityCodes,
              callerCommercialAllowed: caller.scope.commercialAllowed,
            });

            if (parseOutcome.kind === 'cross_store_rejected') {
              await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
              // Standalone PII-free refusal audit_event (zero committed blobs, zero BOQ rows)
              await withRlsTx(deps.pool, caller.scope, async (atx) => {
                await recordAuditEvent(atx, {
                  storeId: session.store_id,
                  actorUserId: caller.userId,
                  originCode: AUDIT_ORIGIN_CODE.api,
                  eventTypeCode: 9915,
                  subjectTable: 'file_upload_session',
                  subjectId: uploadId,
                  delta: {
                    reason_code: 'cross_store_workbook_refused',
                    after: {
                      artifact_kind_code: artifactKindCode,
                      sha256: finalSha256,
                    },
                  },
                });
              }).catch(() => undefined);

              throw new AppError('CROSS_STORE_WORKBOOK', parseOutcome.rejection.message, {
                details: {
                  cross_store: {
                    sheet_name: parseOutcome.rejection.sheetName,
                    found_store_label: parseOutcome.rejection.foundStoreLabel,
                    expected_store_label: parseOutcome.rejection.expectedStoreLabel,
                  },
                },
              });
            }

            preparedParse = parseOutcome;
            if (parseOutcome.forcesCommercial) {
              finalIsCommercial = true;
            }
            if (
              finalIsCommercial &&
              !caller.scope.commercialAllowed &&
              !(
                caller.scope.vendorCompanyId !== null &&
                !caller.scope.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY)
              )
            ) {
              await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);
              throw new AppError(
                'FORBIDDEN_COMMERCIAL',
                'This file contains commercial pricing and cannot be committed by a non-commercial role (DM-W307).',
              );
            }

            if (parseOutcome.rowImages.length > 0) {
              await promotePreparedRowImages(deps.objectStore, parseOutcome.rowImages);
            }
          }

          // Promote validated in-memory bytes directly via putCommittedBuffer (zero staging TOCTOU)
          const existingCommitted = await deps.objectStore.headCommitted(finalSha256);
          if (!existingCommitted || existingCommitted.sizeBytes !== finalSizeBytes) {
            await deps.objectStore.putCommittedBuffer(finalSha256, finalBytes);
          }
        }
      } finally {
        releaseSem();
      }

      // --- Phase 3: Atomic PostgreSQL commit TX (ZERO S3 / model calls) ---
      const commitResult = await withRlsTx(deps.pool, caller.scope, async (tx) => {
        const claim = await claimIdempotencyTx(
          tx,
          caller.userId,
          idempotencyKey,
          routePath,
          requestSha256,
        );
        if (!claim.claimed) {
          return { replay: true as const, status: claim.status, body: claim.body };
        }

        // Lock order: store (if scoped) -> file_upload_session FOR UPDATE (16 §9.1)
        if (session.store_id !== null) {
          await tx.query(`SELECT id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`, [
            session.store_id,
          ]);
        }

        const lockedSessRes = await tx.query<{ completed_at: Date | string | null }>(
          `SELECT completed_at FROM tvastar.file_upload_session WHERE upload_id = $1::uuid FOR UPDATE`,
          [uploadId],
        );
        if (!lockedSessRes.rows[0]) {
          throw new AppError('NOT_FOUND', 'Upload session not found.');
        }
        if (lockedSessRes.rows[0].completed_at !== null) {
          throw new AppError('DUPLICATE_CONFLICT', 'Upload session has already been completed.');
        }

        // Insert immutable file_blob (DM-W19 server received_at)
        const blobIns = await tx.query<{ received_at: Date | string }>(
          `INSERT INTO tvastar.file_blob (
             id,
             sha256,
             mime,
             size_bytes,
             original_filename,
             upload_key,
             artifact_kind_code,
             capture_source_code,
             captured_at,
             gps_lat_e6,
             gps_lng_e6,
             gps_accuracy_m,
             store_id,
             city_id,
             is_commercial,
             vendor_company_id,
             uploaded_by,
             received_at
           )
           VALUES (
             $1::uuid, $2::text, $3::text, $4::bigint, $5::text, $6::uuid,
             $7::smallint, $8::smallint, $9::timestamptz,
             $10::integer, $11::integer, $12::integer,
             $13::bigint, $14::bigint, $15::boolean, $16::bigint, $17::bigint, now()
           )
           RETURNING received_at`,
          [
            session.file_id,
            finalSha256,
            sniffedMime,
            finalSizeBytes,
            session.original_filename,
            idempotencyKey,
            artifactKindCode,
            Number(session.capture_source_code),
            session.captured_at,
            session.gps_lat_e6,
            session.gps_lng_e6,
            session.gps_accuracy_m,
            session.store_id,
            session.city_id,
            finalIsCommercial,
            session.vendor_company_id,
            caller.userId,
          ],
        );
        const receivedAtRaw = blobIns.rows[0]?.received_at ?? new Date();
        const receivedAtDate =
          receivedAtRaw instanceof Date ? receivedAtRaw : new Date(receivedAtRaw);
        const receivedAtUtc = receivedAtDate.toISOString();

        // Optional store_file_link with single-slot chain versioning vs multi-photo
        let linkData: CompleteUploadData['link'] = null;
        if (body.link && session.store_id !== null) {
          const spec = ALLOWED_SUBJECT_TABLES[body.link.subject_table]!;
          const isSingleSlot =
            spec.versioning === 'single' ||
            (spec.versioning === 'mixed' && spec.singleSlotKinds?.has(artifactKindCode) === true);

          let versionNo = 1;
          let replacesLinkId: BigIntId | null = null;
          if (isSingleSlot) {
            const prevRes = await tx.query<{ id: string; version_no: number }>(
              `SELECT id::text AS id, version_no
               FROM tvastar.store_file_link
               WHERE store_id = $1::bigint
                 AND subject_table = $2::text
                 AND subject_id = $3::text
                 AND artifact_kind_code = $4::smallint
                 AND (($5::smallint IS NULL AND photo_slot_code IS NULL) OR photo_slot_code = $5::smallint)
               ORDER BY version_no DESC, id DESC
               LIMIT 1`,
              [
                session.store_id,
                body.link.subject_table,
                body.link.subject_id,
                artifactKindCode,
                body.link.photo_slot_code ?? null,
              ],
            );
            const prev = prevRes.rows[0];
            if (prev) {
              versionNo = Number(prev.version_no) + 1;
              replacesLinkId = prev.id;
            }
          }

          const linkIns = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.store_file_link (
               file_id,
               store_id,
               artifact_kind_code,
               photo_slot_code,
               subject_table,
               subject_id,
               version_no,
               replaces_link_id,
               linked_by,
               linked_at
             )
             VALUES (
               $1::uuid, $2::bigint, $3::smallint, $4::smallint,
               $5::text, $6::text, $7::integer, $8::bigint, $9::bigint, now()
             )
             RETURNING id::text AS id`,
            [
              session.file_id,
              session.store_id,
              artifactKindCode,
              body.link.photo_slot_code ?? null,
              body.link.subject_table,
              body.link.subject_id,
              versionNo,
              replacesLinkId,
              caller.userId,
            ],
          );

          const aliasRes = await tx.query<{ code: number; alias: string }>(
            `SELECT code, alias FROM tvastar.state_codes WHERE code = ANY($1::smallint[])`,
            [
              body.link.photo_slot_code
                ? [artifactKindCode, body.link.photo_slot_code]
                : [artifactKindCode],
            ],
          );
          const aliasMap = new Map(aliasRes.rows.map((r) => [Number(r.code), r.alias]));

          linkData = {
            id: linkIns.rows[0]!.id,
            artifact_kind_code: artifactKindCode,
            artifact_kind_alias: aliasMap.get(artifactKindCode) ?? String(artifactKindCode),
            photo_slot_code: body.link.photo_slot_code ?? null,
            photo_slot_alias: body.link.photo_slot_code
              ? (aliasMap.get(body.link.photo_slot_code) ?? String(body.link.photo_slot_code))
              : null,
            version_no: versionNo,
            replaces_link_id: replacesLinkId,
          };
        }

        // Optional parsed_document + queued 8910 ai_run (for 9820/9830)
        let persistedDoc: PersistedParsedDocument | null = null;
        if (preparedParse && body.parse) {
          persistedDoc = await persistPreparedParse(tx, {
            prepared: preparedParse,
            fileId: session.file_id,
            storeId: session.store_id,
            cityId: session.city_id,
            documentKindCode: body.parse.document_kind_code,
            isCommercial: finalIsCommercial,
            vendorCompanyId: session.vendor_company_id,
            actorUserId: caller.userId,
            bedrockHaikuProfileArn: deps.bedrockHaikuProfileArn,
            bedrockSonnetProfileArn: deps.bedrockSonnetProfileArn,
          });
        }

        await tx.query(
          `UPDATE tvastar.file_upload_session SET completed_at = now() WHERE upload_id = $1::uuid`,
          [uploadId],
        );

        // Compute optional clock skew for camera captures (§6.2)
        let clockSkewSec: number | undefined;
        if (session.captured_at !== null) {
          const capMs =
            session.captured_at instanceof Date
              ? session.captured_at.getTime()
              : new Date(session.captured_at).getTime();
          const diffSec = Math.round((receivedAtDate.getTime() - capMs) / 1000);
          if (diffSec < -600 || diffSec > 86_400) {
            clockSkewSec = diffSec;
          }
        }

        // Append PII-free audit_event (9915) strictly adhering to DELTA_KEY_ALLOWLIST
        const auditEventId = await recordAuditEvent(tx, {
          storeId: session.store_id,
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9915,
          subjectTable: 'file_blob',
          subjectId: session.file_id,
          delta: {
            after: {
              artifact_kind_code: artifactKindCode,
              size_bytes: finalSizeBytes,
              is_commercial: finalIsCommercial,
              ...(linkData ? { version_no: linkData.version_no, link_id: linkData.id } : {}),
              ...(persistedDoc
                ? {
                    parsed_document_id: persistedDoc.id,
                    parser_kind_code: persistedDoc.parser_kind_code,
                    status_code: persistedDoc.status_code,
                  }
                : {}),
              ...(clockSkewSec !== undefined ? { clock_skew_sec: clockSkewSec } : {}),
            },
          },
        });

        const data: CompleteUploadData = {
          file_id: session.file_id,
          sha256: finalSha256,
          mime: sniffedMime,
          size_bytes: finalSizeBytes,
          received_at_utc: receivedAtUtc,
          link: linkData,
          parsed_document: persistedDoc
            ? {
                id: persistedDoc.id,
                document_kind_code: persistedDoc.document_kind_code,
                document_kind_alias: persistedDoc.document_kind_alias,
                status_code: persistedDoc.status_code,
                status_alias: persistedDoc.status_alias,
                parser_kind_code: persistedDoc.parser_kind_code,
                parser_kind_alias: persistedDoc.parser_kind_alias,
                ai_run_id: persistedDoc.ai_run_id,
                version: persistedDoc.version,
              }
            : null,
        };

        const receipt: WriteReceipt = {
          receipt_id: auditEventId,
          received_at_utc: receivedAtUtc,
          version: persistedDoc?.version ?? linkData?.version_no ?? 1,
          next_holder: null,
        };

        const httpStatus =
          persistedDoc && persistedDoc.status_code === PARSED_DOCUMENT_STATUS.QUEUED ? 202 : 201;
        const envelope: ApiWriteSuccess<CompleteUploadData> = {
          ok: true,
          data,
          receipt,
          meta: buildMeta(req, false),
        };

        await tx.query(
          `UPDATE tvastar.api_idempotency
           SET http_status = $1::smallint, response_json = $2::jsonb
           WHERE id = $3::bigint`,
          [httpStatus, JSON.stringify(envelope), claim.id],
        );

        return { replay: false as const, status: httpStatus, envelope };
      });

      // Best-effort staging cleanup after commit (1-day S3 lifecycle rule backs it up)
      await deps.objectStore.deleteStaging(uploadId).catch(() => undefined);

      if (commitResult.replay) {
        return reply.code(commitResult.status).send(commitResult.body);
      }
      return sendWrite(
        req,
        reply,
        commitResult.envelope.data,
        commitResult.envelope.receipt,
        commitResult.status,
      );
    },
  );

  // -------------------------------------------------------------------------
  // 5. GET /api/v1/files/:fileId (RLS-scoped stream + dynamic stamp + PDF stamp)
  // -------------------------------------------------------------------------
  app.get<{
    Params: { fileId: string };
    Querystring: { disposition?: string; stamped?: string };
  }>('/api/v1/files/:fileId', async (req, reply) => {
    const caller = await deps.authenticate(req, reply);
    const { fileId } = req.params;
    if (!isUuidV7(fileId)) {
      throw new AppError('VALIDATION_FAILED', 'fileId must be a valid UUIDv7.', {
        details: { field_errors: [{ field: 'fileId', reason: 'invalid_uuidv7' }] },
      });
    }

    const file = await withRlsTx(deps.pool, caller.scope, async (tx) => {
      const loaded = await loadFileAndStamp(tx, fileId);
      if (!loaded) return null;

      if (loaded.is_commercial) {
        await recordAuditEvent(tx, {
          storeId: loaded.store_id,
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9915,
          subjectTable: 'file_blob',
          subjectId: loaded.file_id,
          delta: {
            reason_code: 'commercial_file_downloaded',
            after: {
              artifact_kind_code: loaded.artifact_kind_code,
              version_no: loaded.stamp.version_no,
            },
          },
        });
      }
      return loaded;
    });

    // Never return 403 on RLS miss — avoid file-ID existence leaks (§5.4)
    if (!file) {
      throw new AppError('NOT_FOUND', 'File not found.');
    }

    const inlineAllowed =
      req.query.disposition === 'inline' &&
      (file.mime === 'image/jpeg' ||
        file.mime === 'image/png' ||
        file.mime === 'image/webp' ||
        file.mime === 'video/mp4' ||
        file.mime === 'video/webm');

    const safeName = sanitizeDownloadFilename(
      file.original_filename,
      file.stamp.version_no,
      file.stamp.stamp_status_code,
      file.received_at_utc,
    );

    const uploaderHeader = toAsciiSafe(
      formatUploaderIdentity(file.uploaded_by_name, file.uploaded_by_email),
    ).slice(0, 240);

    reply.header('Content-Type', file.mime);
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Content-Security-Policy', "default-src 'none'; sandbox");
    reply.header('Cache-Control', 'private, no-store');
    reply.header(
      'Content-Disposition',
      `${inlineAllowed ? 'inline' : 'attachment'}; filename="${safeName}"`,
    );
    reply.header('X-Tvastar-File-Id', file.file_id);
    reply.header('X-Tvastar-Version', String(file.stamp.version_no));
    reply.header('X-Tvastar-Received-At-Utc', file.received_at_utc);
    reply.header('X-Tvastar-Received-At-Ist', toAsciiSafe(file.received_at_ist));
    reply.header('X-Tvastar-Uploaded-By', uploaderHeader);
    reply.header('X-Tvastar-Stamp', formatStampHttpHeader(file.stamp));

    // Universal Tvastar Receipt Watermark on all supported document/image/sheet/archive formats (DM-W465).
    // Large video/CAD streams (> 26 MiB) stream directly with receipt HTTP headers + companion /stamp-sheet.pdf.
    const normMime = (file.mime.split(';')[0] ?? '').trim().toLowerCase();
    const WATERMARKABLE_MIMES = new Set<string>([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/zip',
      'application/x-zip-compressed',
    ]);
    // 32 MiB ceiling exceeds the 30 MiB (31,457,280) maximum upload policy across all non-video kinds (M5)
    if (WATERMARKABLE_MIMES.has(normMime) && file.size_bytes <= 33_554_432) {
      const rawBytes = await deps.objectStore.getCommittedBuffer(file.sha256, file.size_bytes);
      const stamped = await watermarkUploadedFileOnServe(rawBytes, normMime, file.stamp, {
        originalFilename: file.original_filename,
        sha256: file.sha256,
        camera: {
          captureSourceCode: file.capture_source_code,
          capturedAtUtc: file.captured_at_utc,
          gpsLatE6: file.gps_lat_e6,
          gpsLngE6: file.gps_lng_e6,
          gpsAccuracyM: file.gps_accuracy_m,
          onLocation: file.location_check.on_location,
          distanceFromStoreM: file.location_check.distance_from_store_m,
        },
      });
      reply.header('X-Tvastar-Watermarked', stamped.watermarked ? 'true' : 'false');
      reply.header('X-Tvastar-Watermark-Kind', stamped.kind);
      if (normMime === 'application/pdf') {
        reply.header('X-Tvastar-Pdf-Signed', stamped.pdfSigned ? 'true' : 'false');
        reply.header('X-Tvastar-Pdf-Stamped', stamped.watermarked ? 'true' : 'false');
      }
      return reply.code(200).send(stamped.bytes);
    }

    reply.header('X-Tvastar-Watermarked', 'headers_only');
    reply.header('X-Tvastar-Watermark-Kind', 'headers_only');
    const stream = await deps.objectStore.getCommittedStream(file.sha256);
    return reply.code(200).send(stream);
  });

  // -------------------------------------------------------------------------
  // 6. GET /api/v1/files/:fileId/meta (RLS-scoped metadata + version stamp)
  // -------------------------------------------------------------------------
  app.get<{ Params: { fileId: string } }>('/api/v1/files/:fileId/meta', async (req, reply) => {
    const caller = await deps.authenticate(req, reply);
    const { fileId } = req.params;
    if (!isUuidV7(fileId)) {
      throw new AppError('VALIDATION_FAILED', 'fileId must be a valid UUIDv7.', {
        details: { field_errors: [{ field: 'fileId', reason: 'invalid_uuidv7' }] },
      });
    }

    const file = await withRlsTx(deps.pool, caller.scope, (tx) => loadFileAndStamp(tx, fileId));
    if (!file) {
      throw new AppError('NOT_FOUND', 'File not found.');
    }

    const etag = `W/"file-${file.file_id}-v${file.stamp.version_no}-${file.stamp.stamp_status_code}"`;
    reply.header('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      return reply.code(304).send();
    }

    return sendSuccess(req, reply, file);
  });

  // -------------------------------------------------------------------------
  // 7. GET /api/v1/files/:fileId/stamp-sheet.pdf (standalone printable cover for signed PDFs)
  // -------------------------------------------------------------------------
  app.get<{ Params: { fileId: string } }>(
    '/api/v1/files/:fileId/stamp-sheet.pdf',
    async (req, reply) => {
      const caller = await deps.authenticate(req, reply);
      const { fileId } = req.params;
      if (!isUuidV7(fileId)) {
        throw new AppError('VALIDATION_FAILED', 'fileId must be a valid UUIDv7.', {
          details: { field_errors: [{ field: 'fileId', reason: 'invalid_uuidv7' }] },
        });
      }

      const file = await withRlsTx(deps.pool, caller.scope, async (tx) => {
        const loaded = await loadFileAndStamp(tx, fileId);
        if (!loaded) return null;
        if (loaded.is_commercial) {
          await recordAuditEvent(tx, {
            storeId: loaded.store_id,
            actorUserId: caller.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: 9915,
            subjectTable: 'file_blob',
            subjectId: loaded.file_id,
            delta: {
              reason_code: 'commercial_stamp_sheet_downloaded',
              after: { artifact_kind_code: loaded.artifact_kind_code },
            },
          });
        }
        return loaded;
      });
      if (!file) {
        throw new AppError('NOT_FOUND', 'File not found.');
      }

      const sheetPdf = await generateStampSheetPdf(file.stamp, {
        originalFilename: file.original_filename,
        sha256: file.sha256,
        mime: file.mime,
      });

      reply.header('Content-Type', 'application/pdf');
      reply.header('X-Content-Type-Options', 'nosniff');
      reply.header('Content-Security-Policy', "default-src 'none'; sandbox");
      reply.header('Cache-Control', 'private, no-store');
      reply.header(
        'Content-Disposition',
        `attachment; filename="stamp_${file.file_id}_v${file.stamp.version_no}.pdf"`,
      );
      return reply.code(200).send(sheetPdf);
    },
  );
}
