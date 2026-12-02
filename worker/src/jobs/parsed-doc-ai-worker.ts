// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/jobs/parsed-doc-ai-worker.ts
// Job 14 (parsed_document_ai_worker, lock 1014, withWorkerTx { commercial: true }).
// Handles Track B PDF/image parses (9820/9830) AND DM-W457 9858 unmatched Excel/CSV layout
// Haiku column-mapping followed by deterministic @tvastar/core unit/paise math + extra_fields_json (DM-W458).
// On $50 AccessDeniedException (8940): ZERO retries, updates parsed_document -> 8740 with ai_run_id,
// writes audit_event 9978, and opens the manual entry path immediately (DM-W436, I6).

import { createHash } from 'node:crypto';
import { constants as fsConstants, promises as fsp } from 'node:fs';
import path from 'node:path';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  ExcelLayoutMapSchema,
  PROMPTS,
  getPromptByFeatureKind,
  insertAiRun,
  type AiFeatureKindCode,
  type AiRunInsertInput,
  type AiRunLogger,
  type BedrockAttachment,
  type BedrockClient,
  type BedrockInvokeResult,
  type BedrockTier,
} from '@tvastar/ai';
import {
  ExtractedLeaseAgreementSchema,
  ExtractedLicenceSchema,
  ExtractedUploadedPoSchema,
} from '@tvastar/contracts';
import {
  AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
  AI_RUN_STATUS,
  NOTIFICATION_CHANNEL,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  applyMappedColumns,
  normalizeUnit,
  parseMoneyToPaise,
  readWorkbook,
  toStringGrid,
  type ColumnMappingSpec,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  withWorkerTx,
  type PoolLike,
} from '@tvastar/db';
import { z } from 'zod';
import { REQUIRED_S3_PREFIX, type StorageBackend } from '../config.js';
import {
  JOB_LOCK_IDS,
  type JobExecutionContext,
  type RegisteredJobDefinition,
} from '../job-runner.js';
import { NOTICE_KIND_CODE, enqueueOutboxNotification } from './outbox-dispatch.js';

export const AUDIT_EVENT_TYPE_AI_RUN = 9978 as const;
export const BUDGET_HARD_STOP_PARSED_DOC_ERROR =
  'ERR_AI_BUDGET_HARD_STOP: AI assistance is paused because the monthly AI budget is spent. Use manual entry or Excel upload.';

const SPREADSHEET_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'application/csv',
]);

const SPREADSHEET_EXT_RE = /\.(xlsx|xls|csv)$/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

export class ExcelForbiddenInAiWorkerError extends Error {
  readonly code = 'ERR_AI_EXCEL_FORBIDDEN_IN_AI_WORKER' as const;

  constructor(parsedDocId: string) {
    super(
      `ERR_AI_EXCEL_FORBIDDEN_IN_AI_WORKER: parsed_document ${parsedDocId} has parser_kind_code=9810 (deterministic Track A) and cannot run in Job 14 (A1).`,
    );
    this.name = 'ExcelForbiddenInAiWorkerError';
  }
}

export function assertAiWorkerEligibleParserKind(parserKindCode: number, parsedDocId: string): void {
  if (parserKindCode === PARSER_KIND.DETERMINISTIC_EXCEL) {
    throw new ExcelForbiddenInAiWorkerError(parsedDocId);
  }
  if (
    parserKindCode !== PARSER_KIND.BEDROCK_HAIKU &&
    parserKindCode !== PARSER_KIND.BEDROCK_SONNET
  ) {
    throw new Error(`Unsupported parser_kind_code ${parserKindCode} for parsed_document ${parsedDocId}`);
  }
}

/**
 * Worker-scoped append-only `ai_run` logger executing each INSERT inside a short
 * `withWorkerTx(pool, { commercial: true })` transaction so Bedrock calls never hold a DB tx open.
 */
export function createWorkerAiRunLogger(pool: PoolLike): AiRunLogger {
  return {
    async insert(row: AiRunInsertInput): Promise<bigint> {
      return withWorkerTx(pool, { commercial: true }, (tx) => insertAiRun(tx, row));
    },
  };
}

// ---------------------------------------------------------------------------
// File bytes loader (S3 example-ops-bucket/tvastar/ or hardened local storage / test stub)
// ---------------------------------------------------------------------------

export interface FileBytesLoader {
  loadCommittedBytes(sha256: string, expectedSizeBytes: number): Promise<Buffer>;
}

function sha256Hex(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function createWorkerFileBytesLoader(opts: {
  backend: StorageBackend;
  s3Bucket?: string;
  s3Prefix?: string;
  awsRegion?: string;
  s3Client?: S3Client;
  localStorageDir?: string;
  timeoutMs?: number;
}): FileBytesLoader {
  const prefix = opts.s3Prefix ?? REQUIRED_S3_PREFIX;
  if (prefix !== REQUIRED_S3_PREFIX) {
    throw new Error(`ERR_S3_PREFIX_VIOLATION: expected "${REQUIRED_S3_PREFIX}", got "${prefix}"`);
  }

  if (opts.backend === 'local') {
    const rootDir = path.resolve(opts.localStorageDir ?? './.local-storage');
    return {
      async loadCommittedBytes(sha256: string, expectedSizeBytes: number): Promise<Buffer> {
        if (!SHA256_RE.test(sha256)) {
          throw new Error(`Invalid committed blob sha256: "${sha256}"`);
        }
        const rel = `${prefix}${sha256.slice(0, 2)}/${sha256}`;
        const fullPath = path.resolve(rootDir, rel);
        if (!fullPath.startsWith(`${rootDir}${path.sep}`)) {
          throw new Error('Resolved file path escapes local storage directory.');
        }
        const fh = await fsp.open(fullPath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
        try {
          const stat = await fh.stat();
          if (!stat.isFile() || stat.size !== expectedSizeBytes) {
            throw new Error(`Committed blob size mismatch for ${sha256}`);
          }
          const buf = Buffer.allocUnsafe(stat.size);
          let offset = 0;
          while (offset < stat.size) {
            const { bytesRead } = await fh.read(buf, offset, stat.size - offset, offset);
            if (bytesRead === 0) break;
            offset += bytesRead;
          }
          if (sha256Hex(buf) !== sha256) {
            throw new Error(`Committed blob SHA-256 verification failed for ${sha256}`);
          }
          return buf;
        } finally {
          await fh.close();
        }
      },
    };
  }

  const bucket = opts.s3Bucket ?? 'example-ops-bucket';
  const s3 = opts.s3Client ?? new S3Client({ region: opts.awsRegion ?? 'ap-south-1' });
  const timeoutMs = opts.timeoutMs ?? 20_000;

  return {
    async loadCommittedBytes(sha256: string, expectedSizeBytes: number): Promise<Buffer> {
      if (!SHA256_RE.test(sha256)) {
        throw new Error(`Invalid committed blob sha256: "${sha256}"`);
      }
      const key = `${prefix}${sha256.slice(0, 2)}/${sha256}`;
      const res = await s3.send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
        { abortSignal: AbortSignal.timeout(timeoutMs) },
      );
      if (!res.Body) {
        throw new Error(`Empty S3 body for ${key}`);
      }
      const arr = await res.Body.transformToByteArray();
      const buf = Buffer.from(arr);
      if (buf.length !== expectedSizeBytes) {
        throw new Error(`S3 committed blob size mismatch for ${key}`);
      }
      if (sha256Hex(buf) !== sha256) {
        throw new Error(`S3 committed blob SHA-256 verification failed for ${key}`);
      }
      return buf;
    },
  };
}

// ---------------------------------------------------------------------------
// Document kind -> Feature kind, prompt definition, and deterministic post-processing
// ---------------------------------------------------------------------------

interface TrackBPromptSpec {
  readonly featureKindCode: AiFeatureKindCode;
  readonly promptVersion: string;
  readonly defaultTier: BedrockTier;
  readonly outputSchemaName: string;
  readonly staticSystemBlocks: string[];
  readonly outputJsonSchema: Record<string, unknown>;
  readonly zodSchema: z.ZodTypeAny;
}

const AssetWarrantyExtractSchema = z.object({
  asset_name: z.string().nullable(),
  serial_number: z.string().nullable(),
  manufacturer: z.string().nullable(),
  invoice_date: z.string().nullable(),
  warranty_expiry_on: z.string().nullable(),
  warnings: z.array(z.string()).default([]),
});

function resolveTrackBFeatureKind(documentKindCode: number): AiFeatureKindCode {
  switch (documentKindCode) {
    case 9311:
      return 9841; // Rate card
    case 9319:
      return 9842; // Uploaded PO
    case 9320:
      return 9843; // Advance PI
    case 9321:
    case 9322:
      return 9844; // Final bill / JMR
    case 9316:
    case 9317:
      return 9845; // SDR / checklist
    case 9323:
      return 9852; // Lease agreement
    case 9330:
      return 9853; // Licence certificate
    case 9331:
      return 9854; // Asset warranty / invoice
    default:
      return 9845;
  }
}

function resolveTrackBPromptSpec(documentKindCode: number): TrackBPromptSpec {
  const featureKindCode = resolveTrackBFeatureKind(documentKindCode);
  const registered = getPromptByFeatureKind(featureKindCode);
  if (registered) {
    return {
      featureKindCode: registered.featureKindCode,
      promptVersion: registered.version,
      defaultTier: registered.defaultTier,
      outputSchemaName: registered.outputSchemaName,
      staticSystemBlocks: [...registered.staticSystemBlocks],
      outputJsonSchema: registered.outputJsonSchema,
      zodSchema: registered.zodSchema,
    };
  }

  if (featureKindCode === 9842) {
    return {
      featureKindCode: 9842,
      promptVersion: 'pdf-parse-po/v1',
      defaultTier: 'sonnet',
      outputSchemaName: 'extract_uploaded_po',
      staticSystemBlocks: [
        'Extract externally issued purchase order header and line fields verbatim. Never generate a PO or compute totals.',
      ],
      outputJsonSchema: {
        type: 'object',
        additionalProperties: false,
        required: [
          'po_number',
          'issued_date',
          'vendor_name',
          'po_type_code',
          'retention_bps',
          'retention_months',
          'base_amount_paise',
          'tax_paise',
          'currency_code',
          'lines',
          'warnings',
        ],
        properties: {
          po_number: { type: ['string', 'null'] },
          issued_date: { type: ['string', 'null'] },
          vendor_name: { type: ['string', 'null'] },
          po_type_code: { type: ['integer', 'null'] },
          retention_bps: { type: ['integer', 'null'] },
          retention_months: { type: ['integer', 'null'] },
          base_amount_paise: { type: ['integer', 'null'] },
          tax_paise: { type: ['integer', 'null'] },
          currency_code: { type: 'string', enum: ['INR'] },
          lines: { type: 'array', items: { type: 'object' } },
          warnings: { type: 'array', items: { type: 'string' } },
        },
      },
      zodSchema: ExtractedUploadedPoSchema,
    };
  }

  if (featureKindCode === 9852) {
    return {
      featureKindCode: 9852,
      promptVersion: 'pdf-parse-lease/v1',
      defaultTier: 'haiku',
      outputSchemaName: 'extract_lease_agreement',
      staticSystemBlocks: [
        'Extract signed lease agreement handover dates, rent-free period, and monthly rent verbatim as structured fields.',
      ],
      outputJsonSchema: {
        type: 'object',
        additionalProperties: false,
        required: [
          'signed_on',
          'committed_handover_date',
          'rent_free_start_date',
          'rent_free_days',
          'rent_start_date',
          'monthly_rent_paise',
          'currency_code',
          'handover_source_clause',
          'rent_source_clause',
          'melento_ref',
          'warnings',
        ],
        properties: {
          signed_on: { type: ['string', 'null'] },
          committed_handover_date: { type: ['string', 'null'] },
          rent_free_start_date: { type: ['string', 'null'] },
          rent_free_days: { type: ['integer', 'null'] },
          rent_start_date: { type: ['string', 'null'] },
          monthly_rent_paise: { type: ['integer', 'null'] },
          currency_code: { type: 'string', enum: ['INR'] },
          handover_source_clause: { type: ['string', 'null'] },
          rent_source_clause: { type: ['string', 'null'] },
          melento_ref: { type: ['string', 'null'] },
          warnings: { type: 'array', items: { type: 'string' } },
        },
      },
      zodSchema: ExtractedLeaseAgreementSchema,
    };
  }

  if (featureKindCode === 9853) {
    return {
      featureKindCode: 9853,
      promptVersion: 'pdf-parse-licence/v1',
      defaultTier: 'haiku',
      outputSchemaName: 'extract_licence_certificate',
      staticSystemBlocks: [
        'Extract statutory licence certificate dates and authority reference verbatim.',
      ],
      outputJsonSchema: {
        type: 'object',
        additionalProperties: false,
        required: [
          'licence_type_code',
          'applied_on',
          'received_on',
          'expiry_on',
          'authority_ref',
          'warnings',
        ],
        properties: {
          licence_type_code: { type: ['integer', 'null'] },
          applied_on: { type: ['string', 'null'] },
          received_on: { type: ['string', 'null'] },
          expiry_on: { type: ['string', 'null'] },
          authority_ref: { type: ['string', 'null'] },
          warnings: { type: 'array', items: { type: 'string' } },
        },
      },
      zodSchema: ExtractedLicenceSchema,
    };
  }

  return {
    featureKindCode: 9854,
    promptVersion: 'pdf-parse-asset/v1',
    defaultTier: 'haiku',
    outputSchemaName: 'extract_asset_warranty',
    staticSystemBlocks: ['Extract asset serial, manufacturer, invoice date, and warranty expiry verbatim.'],
    outputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: [
        'asset_name',
        'serial_number',
        'manufacturer',
        'invoice_date',
        'warranty_expiry_on',
        'warnings',
      ],
      properties: {
        asset_name: { type: ['string', 'null'] },
        serial_number: { type: ['string', 'null'] },
        manufacturer: { type: ['string', 'null'] },
        invoice_date: { type: ['string', 'null'] },
        warranty_expiry_on: { type: ['string', 'null'] },
        warnings: { type: 'array', items: { type: 'string' } },
      },
    },
    zodSchema: AssetWarrantyExtractSchema,
  };
}

function canonicalFieldsForDocumentKind(documentKindCode: number): {
  readonly canonicalFields: readonly string[];
  readonly moneyFields: readonly string[];
  readonly unitField?: string;
  readonly quantityField?: string;
  readonly rateField?: string;
  readonly amountField?: string;
  readonly taxBpField?: string;
  readonly packageField?: string;
} {
  switch (documentKindCode) {
    case 9311: // Rate card
      return {
        canonicalFields: ['item_code', 'trade', 'specification', 'unit', 'rate_paise', 'tax_bp'],
        moneyFields: ['rate_paise'],
        unitField: 'unit',
        rateField: 'rate_paise',
        taxBpField: 'tax_bp',
      };
    case 9312: // Template BOQ
    case 9318: // Store BOQ
      return {
        canonicalFields: [
          'item_code',
          'package',
          'title',
          'specification',
          'unit',
          'quantity',
          'rate_paise',
          'amount_paise',
          'tax_bp',
        ],
        moneyFields: ['rate_paise', 'amount_paise'],
        unitField: 'unit',
        quantityField: 'quantity',
        rateField: 'rate_paise',
        amountField: 'amount_paise',
        taxBpField: 'tax_bp',
        packageField: 'package',
      };
    case 9319: // Uploaded PO
    case 9321: // Final bill
    case 9322: // JMR
      return {
        canonicalFields: [
          'item_code',
          'description',
          'unit',
          'quantity',
          'rate_paise',
          'amount_paise',
          'tax_bp',
        ],
        moneyFields: ['rate_paise', 'amount_paise'],
        unitField: 'unit',
        quantityField: 'quantity',
        rateField: 'rate_paise',
        amountField: 'amount_paise',
        taxBpField: 'tax_bp',
      };
    case 9378: // People roster Excel (DM-W459)
      return {
        canonicalFields: [
          'email_ci',
          'display_name',
          'phone',
          'role_code',
          'zone_code',
          'city_code',
          'cluster_code',
          'store_code',
          'reporting_manager_email',
        ],
        moneyFields: [],
      };
    case 9379: // Geography hierarchy Excel (DM-W460)
      return {
        canonicalFields: [
          'zone_code',
          'zone_name',
          'city_code',
          'city_name',
          'cluster_code',
          'cluster_name',
          'store_manager_email',
          'store_code',
        ],
        moneyFields: [],
      };
    default:
      return {
        canonicalFields: ['item_code', 'title', 'description', 'unit', 'quantity', 'rate_paise', 'amount_paise'],
        moneyFields: ['rate_paise', 'amount_paise'],
        unitField: 'unit',
        quantityField: 'quantity',
        rateField: 'rate_paise',
        amountField: 'amount_paise',
      };
  }
}

function isSpreadsheetDocument(mime: string, originalFilename: string): boolean {
  const loweredMime = mime.trim().toLowerCase();
  return SPREADSHEET_MIMES.has(loweredMime) || SPREADSHEET_EXT_RE.test(originalFilename.trim());
}

/**
 * Deterministic numeric/unit post-processor for Track B PDF/image extractions (A1, E3).
 * Recomputes integer paise and unit codes in code rather than trusting model arithmetic.
 */
function postProcessTrackBExtraction(
  featureKindCode: AiFeatureKindCode,
  data: unknown,
): Record<string, unknown> {
  if (!data || typeof data !== 'object') {
    return { schema_version: 1, layout_mapped_by_ai: false, raw: data ?? null };
  }
  const obj = data as Record<string, unknown>;

  if (featureKindCode === 9843) {
    // Advance PI: parse verbatim rupee strings deterministically into integer paise (E3)
    const basePaise = parseMoneyToPaise(obj.base_amount_rupees);
    const taxPaise = parseMoneyToPaise(obj.tax_amount_rupees);
    const totalPaise =
      basePaise !== null && taxPaise !== null
        ? basePaise + taxPaise
        : parseMoneyToPaise(obj.total_amount_rupees);
    return {
      schema_version: 1,
      ai_feature_kind_code: featureKindCode,
      layout_mapped_by_ai: false,
      vendor_name: obj.vendor_name ?? null,
      gstin: obj.vendor_gstin ?? null,
      pi_number: obj.pi_number ?? null,
      pi_date: obj.pi_date ?? null,
      po_reference: obj.po_reference ?? null,
      pi_amount_paise: basePaise,
      tax_paise: taxPaise,
      total_amount_paise: totalPaise,
      currency_code: 'INR',
      warnings: Array.isArray(obj.warnings) ? obj.warnings : [],
    };
  }

  if (featureKindCode === 9841 && Array.isArray(obj.lines)) {
    const lines = obj.lines.map((rawLine) => {
      const l = rawLine as Record<string, unknown>;
      const unitInfo = normalizeUnit(l.unit);
      const ratePaise = parseMoneyToPaise(l.rate_without_gst_rupees);
      return {
        ...l,
        unit: unitInfo?.unit ?? (typeof l.unit === 'string' ? l.unit : null),
        unit_code: unitInfo?.unitCode ?? null,
        rate_paise: ratePaise,
        currency_code: 'INR',
      };
    });
    return {
      schema_version: 1,
      ai_feature_kind_code: featureKindCode,
      layout_mapped_by_ai: false,
      ...obj,
      lines,
    };
  }

  if (featureKindCode === 9844 && Array.isArray(obj.lines)) {
    let billedBaseBi = 0n;
    const lines = obj.lines.map((rawLine) => {
      const l = rawLine as Record<string, unknown>;
      const unitInfo = normalizeUnit(l.unit);
      const ratePaise = parseMoneyToPaise(l.billed_rate_rupees);
      const amtPaise = parseMoneyToPaise(l.billed_amount_rupees);
      if (amtPaise !== null) billedBaseBi += BigInt(amtPaise);
      return {
        ...l,
        unit: unitInfo?.unit ?? (typeof l.unit === 'string' ? l.unit : null),
        unit_code: unitInfo?.unitCode ?? null,
        billed_rate_paise: ratePaise,
        amount_paise: amtPaise,
      };
    });
    return {
      schema_version: 1,
      ai_feature_kind_code: featureKindCode,
      layout_mapped_by_ai: false,
      ...obj,
      billed_base_paise: Number(billedBaseBi),
      currency_code: 'INR',
      lines,
    };
  }

  return {
    schema_version: 1,
    ai_feature_kind_code: featureKindCode,
    layout_mapped_by_ai: false,
    ...obj,
  };
}

// ---------------------------------------------------------------------------
// Job 14: parsed_document_ai_worker (lock 1014, commercial: true)
// ---------------------------------------------------------------------------

interface ClaimedParsedDocRow {
  readonly id: string;
  readonly store_id: string | null;
  readonly city_id: string | null;
  readonly file_id: string;
  readonly document_kind_code: number;
  readonly is_commercial: boolean;
  readonly vendor_company_id: string | null;
  readonly parser_kind_code: number;
  readonly ai_run_id: string | null;
  readonly extracted_json: Record<string, unknown>;
  readonly sha256: string;
  readonly mime: string;
  readonly size_bytes: string;
  readonly original_filename: string;
  readonly uploaded_by: string;
  readonly uploader_is_outside: boolean;
}

export interface ParsedDocAiWorkerOptions {
  readonly bedrockClient: BedrockClient;
  readonly fileLoader: FileBytesLoader;
  readonly appBaseUrl: string;
  readonly batchSize?: number;
  readonly maxTransientRetries?: number;
  readonly transientBackoffMs?: readonly number[];
  readonly sleep?: (ms: number) => Promise<void>;
}

export interface ParsedDocAiWorkerSummary {
  readonly claimed: number;
  readonly parsedReady: number;
  readonly failedManual: number;
  readonly budgetStopped: number;
}

const DEFAULT_TRANSIENT_BACKOFF_MS: readonly number[] = [10_000, 30_000];

async function invokeWithTransientRetry<TSchema extends z.ZodTypeAny>(
  callFn: () => Promise<BedrockInvokeResult<z.infer<TSchema>>>,
  opts: {
    maxTransientRetries: number;
    backoffMs: readonly number[];
    sleep: (ms: number) => Promise<void>;
  },
): Promise<{ result: BedrockInvokeResult<z.infer<TSchema>>; attempts: number }> {
  let attempts = 0;
  while (true) {
    attempts += 1;
    const result = await callFn();
    if (result.ok) {
      return { result, attempts };
    }
    // $50 monthly budget hard stop (8940) and invalid schema/refusal (8950): ZERO retries (DM-W436, I6).
    if (
      result.statusCode === AI_RUN_STATUS.BUDGET_HARD_STOP ||
      result.apiErrorCode === 'AI_BUDGET_EXHAUSTED' ||
      !result.workerAutoRetry
    ) {
      return { result, attempts };
    }
    if (attempts > opts.maxTransientRetries) {
      return { result, attempts };
    }
    const delayMs = opts.backoffMs[Math.min(attempts - 1, opts.backoffMs.length - 1)] ?? 10_000;
    await opts.sleep(delayMs);
  }
}

export async function runParsedDocAiWorker(
  ctx: JobExecutionContext,
  options: ParsedDocAiWorkerOptions,
): Promise<ParsedDocAiWorkerSummary> {
  const batchSize = options.batchSize ?? 5;
  const maxTransientRetries = options.maxTransientRetries ?? 2;
  const backoffMs = options.transientBackoffMs ?? DEFAULT_TRANSIENT_BACKOFF_MS;
  const sleep =
    options.sleep ??
    ((ms: number) =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
      }));

  // TX 1: Claim queued 8710 rows via FOR UPDATE SKIP LOCKED and close DB tx BEFORE external I/O.
  const claimedRows = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
    const res = await tx.query<ClaimedParsedDocRow>(
      `SELECT pd.id::text AS id,
              pd.store_id::text AS store_id,
              pd.city_id::text AS city_id,
              pd.file_id::text AS file_id,
              pd.document_kind_code,
              pd.is_commercial,
              pd.vendor_company_id::text AS vendor_company_id,
              pd.parser_kind_code,
              pd.ai_run_id::text AS ai_run_id,
              pd.extracted_json,
              fb.sha256,
              fb.mime,
              fb.size_bytes::text AS size_bytes,
              fb.original_filename,
              fb.uploaded_by::text AS uploaded_by,
              u.is_outside AS uploader_is_outside
         FROM tvastar.parsed_document pd
         JOIN tvastar.file_blob fb ON fb.id = pd.file_id
         JOIN tvastar.app_user u ON u.id = fb.uploaded_by
        WHERE pd.status_code = $1::smallint
          AND pd.parser_kind_code IN ($2::smallint, $3::smallint)
        ORDER BY pd.created_at ASC, pd.id ASC
        LIMIT $4::int
        FOR UPDATE OF pd SKIP LOCKED`,
      [
        PARSED_DOCUMENT_STATUS.QUEUED,
        PARSER_KIND.BEDROCK_HAIKU,
        PARSER_KIND.BEDROCK_SONNET,
        batchSize,
      ],
    );
    return res.rows;
  });

  let parsedReady = 0;
  let failedManual = 0;
  let budgetStopped = 0;

  for (const row of claimedRows) {
    await ctx.runItem(`parsed_doc:${row.id}`, async () => {
      const parserKindCode = Number(row.parser_kind_code);
      const docKindCode = Number(row.document_kind_code);
      assertAiWorkerEligibleParserKind(parserKindCode, row.id);

      // External I/O Phase (ZERO DB tx open): load verified file bytes + call BedrockClient.
      const bytes = await options.fileLoader.loadCommittedBytes(
        row.sha256,
        Number(row.size_bytes),
      );

      const isSpreadsheet = isSpreadsheetDocument(row.mime, row.original_filename);
      const storeBigInt = row.store_id !== null ? BigInt(row.store_id) : null;
      const actorBigInt = BigInt(row.uploaded_by);

      let featureKindCode: AiFeatureKindCode;
      let aiResult: BedrockInvokeResult<unknown>;
      let builtExtractedJson: Record<string, unknown> | null = null;

      if (isSpreadsheet) {
        // DM-W457: Unmatched Excel/CSV layout fallback ALWAYS uses feature_kind_code = 9858 on Haiku
        // and passes ONLY bounded text cell grids (never binary workbook attachments, A1).
        featureKindCode = AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK;
        const wb = readWorkbook(bytes, row.original_filename);
        const sampleSheets: Record<string, string[][]> = {};
        for (const sheet of wb.sheets.slice(0, 3)) {
          sampleSheets[sheet.name] = toStringGrid(sheet.rows, 30);
        }
        const fieldSpec = canonicalFieldsForDocumentKind(docKindCode);
        const layoutPrompt = PROMPTS['excel-layout-map/v1'];

        const { result } = await invokeWithTransientRetry(
          () =>
            options.bedrockClient.invokeStructured({
              storeId: storeBigInt,
              actorUserId: actorBigInt,
              featureKindCode: AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
              tier: 'haiku',
              promptVersion: layoutPrompt.version,
              staticSystemBlocks: [...layoutPrompt.staticSystemBlocks],
              volatileUserPrompt: JSON.stringify({
                document_kind_code: docKindCode,
                workbook_format: wb.format,
                canonical_fields: fieldSpec.canonicalFields,
                sheet_names: wb.sheetNames,
                sample_sheets: sampleSheets,
              }),
              comparedAgainst: {
                parsed_document_id: row.id,
                file_id: row.file_id,
                sha256: row.sha256,
                document_kind_code: docKindCode,
              },
              outputSchemaName: layoutPrompt.outputSchemaName,
              outputJsonSchema: layoutPrompt.outputJsonSchema,
              zodSchema: ExcelLayoutMapSchema,
            }),
          { maxTransientRetries, backoffMs, sleep },
        );
        aiResult = result;

        if (result.ok) {
          const layout = result.data;
          const targetSheet =
            wb.sheets.find((s) => s.name === layout.sheet_name) ??
            wb.sheets.find((s) => s.rows.length > 0) ??
            wb.sheets[0];
          const fullGrid = targetSheet ? toStringGrid(targetSheet.rows, 50_000) : [];

          const extraColsMap: Record<string, number> = {};
          for (const ec of layout.extra_columns) {
            extraColsMap[ec.header_label] = ec.column_index;
          }

          const mappingSpec: ColumnMappingSpec = {
            headerRowIndex: layout.header_row_index,
            dataStartRowIndex: layout.data_start_row_index,
            columns: layout.canonical_column_map,
            moneyFields: fieldSpec.moneyFields,
            ...(fieldSpec.unitField !== undefined ? { unitField: fieldSpec.unitField } : {}),
            ...(fieldSpec.quantityField !== undefined ? { quantityField: fieldSpec.quantityField } : {}),
            ...(fieldSpec.rateField !== undefined ? { rateField: fieldSpec.rateField } : {}),
            ...(fieldSpec.amountField !== undefined ? { amountField: fieldSpec.amountField } : {}),
            ...(fieldSpec.taxBpField !== undefined ? { taxBpField: fieldSpec.taxBpField } : {}),
            ...(fieldSpec.packageField !== undefined ? { packageField: fieldSpec.packageField } : {}),
            ...(Object.keys(extraColsMap).length > 0 ? { extraColumns: extraColsMap } : {}),
          };

          // Deterministic @tvastar/core unit normalization, BigInt paise math, & extra_fields_json (DM-W457, DM-W458).
          const applied = applyMappedColumns(fullGrid, mappingSpec);
          let totalComputedPaise = 0n;
          for (const appliedRow of applied.rows) {
            if (typeof appliedRow.computed_amount_paise === 'number') {
              totalComputedPaise += BigInt(appliedRow.computed_amount_paise);
            }
          }

          builtExtractedJson = {
            schema_version: 1,
            workbook_format: wb.format,
            layout_mapped_by_ai: true,
            ai_feature_kind_code: AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
            sheet_name: targetSheet?.name ?? layout.sheet_name,
            header_row_index: layout.header_row_index,
            canonical_column_map: layout.canonical_column_map,
            extra_columns: applied.extra_columns,
            currency_code: 'INR',
            total_computed_amount_paise: Number(totalComputedPaise),
            rows: applied.rows,
            warnings: [...layout.warnings, ...applied.warnings.map((w) => w.message)],
            field_errors: applied.field_errors,
            summary: {
              total_rows: applied.rows.length,
              valid_rows: Math.max(0, applied.rows.length - applied.field_errors.length),
              failing_rows: applied.field_errors.length,
              added_count: applied.rows.length,
              changed_count: 0,
              retired_count: 0,
            },
          };
        }
      } else {
        // Track B unstructured PDF / image parse (9820 Haiku or 9830 Sonnet)
        const spec = resolveTrackBPromptSpec(docKindCode);
        featureKindCode = spec.featureKindCode;
        const tier: BedrockTier =
          parserKindCode === PARSER_KIND.BEDROCK_SONNET ? 'sonnet' : 'haiku';

        const mime = row.mime.trim().toLowerCase();
        const attachment: BedrockAttachment =
          mime === 'application/pdf'
            ? {
                kind: 'pdf',
                mime: 'application/pdf',
                bytes: new Uint8Array(bytes),
                fileName: row.original_filename,
              }
            : {
                kind: 'image',
                mime:
                  mime === 'image/png' || mime === 'image/webp' ? mime : 'image/jpeg',
                bytes: new Uint8Array(bytes),
                fileName: row.original_filename,
              };

        const { result } = await invokeWithTransientRetry(
          () =>
            options.bedrockClient.invokeStructured({
              storeId: storeBigInt,
              actorUserId: actorBigInt,
              featureKindCode: spec.featureKindCode,
              tier,
              promptVersion: spec.promptVersion,
              staticSystemBlocks: spec.staticSystemBlocks,
              volatileUserPrompt: `Extract canonical fields for document_kind_code=${docKindCode} from attached document "${row.original_filename}".`,
              attachments: [attachment],
              comparedAgainst: {
                parsed_document_id: row.id,
                file_id: row.file_id,
                sha256: row.sha256,
                document_kind_code: docKindCode,
              },
              outputSchemaName: spec.outputSchemaName,
              outputJsonSchema: spec.outputJsonSchema,
              zodSchema: spec.zodSchema,
            }),
          { maxTransientRetries, backoffMs, sleep },
        );
        aiResult = result;

        if (result.ok) {
          builtExtractedJson = postProcessTrackBExtraction(spec.featureKindCode, result.data);
        }
      }

      // TX 2: Update parsed_document (8710 -> 8720 or 8740), write audit_event 9978, and enqueue uploader notice.
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        const aiRunIdStr = aiResult.aiRunId.toString();

        if (aiResult.ok && builtExtractedJson !== null) {
          await executeStateTransition(tx, {
            fromCode: PARSED_DOCUMENT_STATUS.QUEUED,
            toCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'parsed_document',
            subjectId: row.id,
            storeId: row.store_id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_AI_RUN,
            guardContext: { flags: { parser_extracted_draft: true } },
            delta: {
              before: { status_code: PARSED_DOCUMENT_STATUS.QUEUED },
              after: { status_code: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION },
              reason_code: 'parser_extracted_draft',
              meta: {
                ai_run_id: aiRunIdStr,
                ai_run_status_code: AI_RUN_STATUS.SUCCEEDED,
                feature_kind_code: featureKindCode,
                parser_kind_code: parserKindCode,
              },
            },
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.parsed_document
                    SET status_code    = $2::smallint,
                        ai_run_id      = $3::bigint,
                        extracted_json = $4::jsonb,
                        error_text     = NULL,
                        version        = version + 1
                  WHERE id = $1::bigint
                    AND status_code = $5::smallint`,
                [
                  row.id,
                  PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
                  aiRunIdStr,
                  JSON.stringify(builtExtractedJson),
                  PARSED_DOCUMENT_STATUS.QUEUED,
                ],
              );
            },
          });

          parsedReady += 1;
          await enqueueParseDoneNotice(tx, {
            row,
            statusCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
            budgetPaused: false,
            appBaseUrl: options.appBaseUrl,
            nowUtc: ctx.nowUtc,
          });
          return;
        }

        const isBudgetStop =
          !aiResult.ok &&
          (aiResult.statusCode === AI_RUN_STATUS.BUDGET_HARD_STOP ||
            aiResult.apiErrorCode === 'AI_BUDGET_EXHAUSTED');

        const reasonCode = isBudgetStop
          ? 'ERR_AI_BUDGET_HARD_STOP'
          : !aiResult.ok && aiResult.statusCode === AI_RUN_STATUS.REFUSED_OR_INVALID_SCHEMA
            ? 'ERR_AI_SCHEMA_INVALID'
            : 'ERR_AI_UPSTREAM_FAILED';

        const errorText = isBudgetStop
          ? BUDGET_HARD_STOP_PARSED_DOC_ERROR
          : `${reasonCode}: ${!aiResult.ok ? aiResult.userMessage : 'Parse failed; complete manually.'}`;

        const fallbackExtractedJson = {
          ...(row.extracted_json ?? {}),
          ai_budget_paused: isBudgetStop,
          manual_path_available: true,
          api_error_code: !aiResult.ok ? aiResult.apiErrorCode : 'AI_UPSTREAM_FAILED',
          ai_run_id: aiRunIdStr,
          ai_run_status_code: !aiResult.ok ? aiResult.statusCode : AI_RUN_STATUS.FAILED,
          ai_feature_kind_code: featureKindCode,
        };

        await executeStateTransition(tx, {
          fromCode: PARSED_DOCUMENT_STATUS.QUEUED,
          toCode: PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
          roleCodes: [SYSTEM_WORKER_ROLE_CODE],
          subjectTable: 'parsed_document',
          subjectId: row.id,
          storeId: row.store_id,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_AI_RUN,
          guardContext: { flags: { parser_error_or_ai_budget_stop: true } },
          delta: {
            before: { status_code: PARSED_DOCUMENT_STATUS.QUEUED },
            after: { status_code: PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH },
            reason_code: reasonCode,
            meta: {
              ai_run_id: aiRunIdStr,
              ai_run_status_code: !aiResult.ok ? aiResult.statusCode : AI_RUN_STATUS.FAILED,
              feature_kind_code: featureKindCode,
              manual_path_available: true,
            },
          },
          effectiveAt: ctx.nowUtc,
          applyProjection: async () => {
            await tx.query(
              `UPDATE tvastar.parsed_document
                  SET status_code    = $2::smallint,
                      ai_run_id      = $3::bigint,
                      extracted_json = $4::jsonb,
                      error_text     = $5,
                      version        = version + 1
                WHERE id = $1::bigint
                  AND status_code = $6::smallint`,
              [
                row.id,
                PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
                aiRunIdStr,
                JSON.stringify(fallbackExtractedJson),
                errorText,
                PARSED_DOCUMENT_STATUS.QUEUED,
              ],
            );
          },
        });

        failedManual += 1;
        if (isBudgetStop) {
          budgetStopped += 1;
        }

        await enqueueParseDoneNotice(tx, {
          row,
          statusCode: PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
          budgetPaused: isBudgetStop,
          appBaseUrl: options.appBaseUrl,
          nowUtc: ctx.nowUtc,
        });
      });
    });
  }

  return {
    claimed: claimedRows.length,
    parsedReady,
    failedManual,
    budgetStopped,
  };
}

async function enqueueParseDoneNotice(
  tx: Parameters<typeof enqueueOutboxNotification>[0],
  input: {
    readonly row: ClaimedParsedDocRow;
    readonly statusCode: number;
    readonly budgetPaused: boolean;
    readonly appBaseUrl: string;
    readonly nowUtc: Date;
  },
): Promise<void> {
  const channelCode = input.row.uploader_is_outside
    ? NOTIFICATION_CHANNEL.EXPO_PUSH
    : NOTIFICATION_CHANNEL.SLACK;
  const storeIdNum = input.row.store_id !== null ? Number(input.row.store_id) : null;
  const title =
    input.statusCode === PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION
      ? 'Document parse ready for confirmation'
      : input.budgetPaused
        ? 'AI parsing paused: manual entry ready'
        : 'Document parse needs manual entry';
  const bodyLine =
    input.statusCode === PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION
      ? 'Review extracted values side-by-side and confirm in one tap.'
      : input.budgetPaused
        ? 'AI assistance is paused because the monthly AI budget is spent. Complete values manually or upload a standard Excel file.'
        : 'Automatic extraction could not complete. Open the record to enter values manually or retry.';

  await enqueueOutboxNotification(
    tx,
    {
      dedupeKey: `parse_done:${input.row.id}:${input.statusCode}:${input.row.uploaded_by}:${channelCode}`,
      storeId: input.row.store_id,
      recipientUserId: input.row.uploaded_by,
      channelCode,
      noticeKindCode:
        input.statusCode === PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION
          ? NOTICE_KIND_CODE.TASK_OR_REMINDER
          : NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
      targetScreenId: 's_parsed_document',
      payload: {
        schemaVersion: 1,
        templateKey: 'parse_done',
        storeId: storeIdNum,
        storeCode: null,
        stepKey: null,
        title,
        bodyLines: [bodyLine],
        deepLinkUrl: `${input.appBaseUrl}/parsed-documents/${input.row.id}`,
        stageLine: null,
      },
      nextRetryAt: input.nowUtc,
    },
    input.appBaseUrl,
  );
}

export function createParsedDocAiWorkerJob(
  options: ParsedDocAiWorkerOptions,
): RegisteredJobDefinition<ParsedDocAiWorkerSummary> {
  return {
    jobName: 'parsed_document_ai_worker',
    lockId: JOB_LOCK_IDS.parsed_document_ai_worker,
    maxRuntimeMs: 120_000,
    run: (ctx) => runParsedDocAiWorker(ctx, options),
  };
}
