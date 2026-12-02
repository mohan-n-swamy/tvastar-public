import {
  BedrockRuntimeClient,
  ConverseCommand,
  type BedrockRuntimeClientConfig,
  type ContentBlock,
  type ConverseCommandInput,
  type ConverseCommandOutput,
  type ImageFormat,
  type SystemContentBlock,
} from '@aws-sdk/client-bedrock-runtime';
import type { z } from 'zod';
import {
  estimateCostMicroUsd,
  inMemoryAiRunLogger,
  type AiFeatureKindCode,
  type AiRunLogger,
} from './ai-run-logger.js';

export type { AiFeatureKindCode };

export type BedrockTier = 'haiku' | 'sonnet';

export const EXIT_CODE_CONFIG = 78;

export const INDIA_AWS_REGION = 'ap-south-1';

export const PROD_BEDROCK_PROFILE_ARN_REGEX =
  /^arn:aws:bedrock:ap-south-1:000000000000:application-inference-profile\/[A-Za-z0-9._:-]+$/;

export const BASE_HAIKU_PROFILE_ID = 'in.anthropic.claude-haiku-4-5-20251001-v1:0';
export const BASE_SONNET_PROFILE_ID = 'in.anthropic.claude-sonnet-5';

export const BASE_BEDROCK_PROFILE_ID_REGEX =
  /^in\.anthropic\.claude-(haiku-4-5-20251001-v1:0|sonnet-5)$/;

const FORBIDDEN_GEO_PREFIX_REGEX = /^(global|us|eu|apac)\./i;

export const BUDGET_EXHAUSTED_MESSAGE =
  'AI assistance is paused because the monthly AI budget is spent.';

const UPSTREAM_TRANSIENT_MESSAGE =
  'AI assistance is temporarily unavailable. You can retry or complete this manually.';

const INVALID_OUTPUT_MESSAGE =
  'AI could not produce a valid structured result. Complete this manually or retry.';

export interface BedrockAttachment {
  kind: 'pdf' | 'image';
  mime: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  bytes: Uint8Array;
  fileName: string;
}

export interface BedrockInvokeInput<TSchema extends z.ZodTypeAny> {
  storeId: bigint | null;
  actorUserId: bigint | null;
  featureKindCode: AiFeatureKindCode;
  tier: BedrockTier;
  promptVersion: string;
  staticSystemBlocks: string[];
  sessionContextBlocks?: string[];
  volatileUserPrompt: string;
  attachments?: BedrockAttachment[];
  comparedAgainst: Record<string, unknown>;
  outputSchemaName: string;
  outputJsonSchema: Record<string, unknown>;
  zodSchema: TSchema;
  maxOutputTokens?: number;
}

export type BedrockInvokeResult<T> =
  | {
      ok: true;
      aiRunId: bigint;
      statusCode: 8920;
      data: T;
      stopReason: 'tool_use' | 'end_turn';
      usage: {
        inputTokens: number;
        outputTokens: number;
        cacheReadTokens: number;
        cacheWriteTokens: number;
      };
    }
  | {
      ok: false;
      aiRunId: bigint;
      statusCode: 8930 | 8940 | 8950;
      apiErrorCode: 'AI_BUDGET_EXHAUSTED' | 'AI_UPSTREAM_FAILED';
      retryable: boolean;
      workerAutoRetry: boolean;
      details: {
        ai_fallback: {
          manual_path_available: true;
          ai_run_id: string;
          parsed_document_id?: string;
        };
      };
      userMessage: string;
    };

export interface BedrockClient {
  invokeStructured<TSchema extends z.ZodTypeAny>(
    input: BedrockInvokeInput<TSchema>,
  ): Promise<BedrockInvokeResult<z.infer<TSchema>>>;
}

export class BedrockProfileForbiddenError extends Error {
  readonly code = 'AI_PROFILE_FORBIDDEN' as const;
  readonly exitCode = EXIT_CODE_CONFIG;

  constructor(reason: string) {
    super(`AI_PROFILE_FORBIDDEN: ${reason}`);
    this.name = 'BedrockProfileForbiddenError';
  }
}

export class AiExcelForbiddenError extends Error {
  readonly code = 'AI_EXCEL_FORBIDDEN' as const;
  readonly fileName: string;
  readonly mime: string;

  constructor(fileName: string, mime: string) {
    super(
      `AI_EXCEL_FORBIDDEN: Raw spreadsheet attachment "${fileName}" (${mime}) cannot be sent to Bedrock (Rule A1). Parse via deterministic Track A or pass extracted text cell grids via feature 9858.`,
    );
    this.name = 'AiExcelForbiddenError';
    this.fileName = fileName;
    this.mime = mime;
  }
}

export type BedrockConfigEnv = Record<string, string | undefined>;

export interface ValidatedBedrockConfig {
  tvastarEnv: 'dev' | 'test' | 'pilot' | 'production';
  region: 'ap-south-1';
  mode: 'aws' | 'fake';
  allowBaseProfiles: boolean;
  haikuProfileArn: string;
  sonnetProfileArn: string;
}

export function validateBedrockProfileId(
  profileId: string | undefined,
  tier: BedrockTier,
  allowBaseProfiles: boolean,
): string {
  const trimmed = (profileId ?? '').trim();
  if (trimmed.length === 0) {
    throw new BedrockProfileForbiddenError(
      `Missing Bedrock profile ARN for tier "${tier}" (DM-W419).`,
    );
  }

  if (FORBIDDEN_GEO_PREFIX_REGEX.test(trimmed)) {
    throw new BedrockProfileForbiddenError(
      `Cross-region/non-India profile "${trimmed}" is forbidden (DM-W419 India residency lock).`,
    );
  }

  if (PROD_BEDROCK_PROFILE_ARN_REGEX.test(trimmed)) {
    return trimmed;
  }

  if (allowBaseProfiles && BASE_BEDROCK_PROFILE_ID_REGEX.test(trimmed)) {
    const expectedBase = tier === 'haiku' ? BASE_HAIKU_PROFILE_ID : BASE_SONNET_PROFILE_ID;
    if (trimmed !== expectedBase) {
      throw new BedrockProfileForbiddenError(
        `Profile "${trimmed}" does not match tier "${tier}" base India profile "${expectedBase}".`,
      );
    }
    return trimmed;
  }

  throw new BedrockProfileForbiddenError(
    `Unapproved Bedrock profile "${trimmed}" for tier "${tier}" (allowBaseProfiles=${String(allowBaseProfiles)}, DM-W419).`,
  );
}

export function validateBedrockConfig(env: BedrockConfigEnv): ValidatedBedrockConfig {
  const rawEnv = (env.TVASTAR_ENV ?? 'dev').trim().toLowerCase();
  if (rawEnv !== 'dev' && rawEnv !== 'test' && rawEnv !== 'pilot' && rawEnv !== 'production') {
    throw new BedrockProfileForbiddenError(
      `Unsupported TVASTAR_ENV "${env.TVASTAR_ENV ?? ''}". Expected dev, test, pilot, or production.`,
    );
  }
  const tvastarEnv = rawEnv;
  const isProdLike = tvastarEnv === 'pilot' || tvastarEnv === 'production';

  const rawRegion = env.AWS_REGION?.trim();
  if (isProdLike) {
    if (rawRegion !== INDIA_AWS_REGION) {
      throw new BedrockProfileForbiddenError(
        `AWS_REGION must be "${INDIA_AWS_REGION}" in ${tvastarEnv}, got "${rawRegion ?? ''}" (DM-W419).`,
      );
    }
  } else if (rawRegion !== undefined && rawRegion !== '' && rawRegion !== INDIA_AWS_REGION) {
    throw new BedrockProfileForbiddenError(
      `AWS_REGION must be "${INDIA_AWS_REGION}", got "${rawRegion}" (DM-W419).`,
    );
  }

  const rawMode = env.BEDROCK_MODE?.trim().toLowerCase();
  let mode: 'aws' | 'fake';
  if (isProdLike) {
    if (rawMode !== 'aws') {
      throw new BedrockProfileForbiddenError(
        `BEDROCK_MODE must be "aws" in ${tvastarEnv}, got "${env.BEDROCK_MODE ?? ''}" (DM-W419).`,
      );
    }
    mode = 'aws';
  } else if (rawMode === undefined || rawMode === '') {
    mode = 'fake';
  } else if (rawMode === 'aws' || rawMode === 'fake') {
    mode = rawMode;
  } else {
    throw new BedrockProfileForbiddenError(
      `Invalid BEDROCK_MODE "${env.BEDROCK_MODE ?? ''}". Expected "aws" or "fake".`,
    );
  }

  const rawAllowBase = env.BEDROCK_ALLOW_BASE_PROFILES?.trim().toLowerCase();
  let allowBaseProfiles: boolean;
  if (isProdLike) {
    if (rawAllowBase !== 'false') {
      throw new BedrockProfileForbiddenError(
        `BEDROCK_ALLOW_BASE_PROFILES must be "false" in ${tvastarEnv}, got "${env.BEDROCK_ALLOW_BASE_PROFILES ?? ''}" (DM-W419).`,
      );
    }
    allowBaseProfiles = false;
  } else if (rawAllowBase === undefined || rawAllowBase === '') {
    allowBaseProfiles = false;
  } else if (rawAllowBase === 'true') {
    allowBaseProfiles = true;
  } else if (rawAllowBase === 'false') {
    allowBaseProfiles = false;
  } else {
    throw new BedrockProfileForbiddenError(
      `Invalid BEDROCK_ALLOW_BASE_PROFILES "${env.BEDROCK_ALLOW_BASE_PROFILES ?? ''}". Expected "true" or "false".`,
    );
  }

  const haikuRaw =
    env.BEDROCK_HAIKU_PROFILE_ARN ??
    (!isProdLike && mode === 'fake' ? BASE_HAIKU_PROFILE_ID : undefined);
  const sonnetRaw =
    env.BEDROCK_SONNET_PROFILE_ARN ??
    (!isProdLike && mode === 'fake' ? BASE_SONNET_PROFILE_ID : undefined);

  const allowBaseForValidation = isProdLike
    ? false
    : allowBaseProfiles || (mode === 'fake' && env.BEDROCK_ALLOW_BASE_PROFILES !== 'false');

  const haikuProfileArn = validateBedrockProfileId(haikuRaw, 'haiku', allowBaseForValidation);
  const sonnetProfileArn = validateBedrockProfileId(sonnetRaw, 'sonnet', allowBaseForValidation);

  return {
    tvastarEnv,
    region: INDIA_AWS_REGION,
    mode,
    allowBaseProfiles,
    haikuProfileArn,
    sonnetProfileArn,
  };
}

export function assertBedrockConfigOrExit(
  env: BedrockConfigEnv,
  exitFn: (code: number) => never = (code) => process.exit(code),
): ValidatedBedrockConfig {
  try {
    return validateBedrockConfig(env);
  } catch (err: unknown) {
    const code =
      err instanceof BedrockProfileForbiddenError ? err.exitCode : EXIT_CODE_CONFIG;
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${message}\n`);
    return exitFn(code);
  }
}

const EXCEL_EXTENSION_REGEX = /\.(xlsx|xls|xlsm|xlsb|csv)$/i;
const EXCEL_MIME_REGEX = /(spreadsheetml|ms-excel|text\/csv|application\/csv)/i;

export function assertNoExcelAttachments(attachments?: ReadonlyArray<BedrockAttachment>): void {
  if (!attachments || attachments.length === 0) {
    return;
  }
  for (const attachment of attachments) {
    const fileName = String(attachment.fileName ?? '').trim();
    const mime = String(attachment.mime ?? '').trim();
    if (EXCEL_EXTENSION_REGEX.test(fileName) || EXCEL_MIME_REGEX.test(mime)) {
      throw new AiExcelForbiddenError(fileName, mime);
    }
  }
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortJsonKeysDeep(item));
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const entry = record[key];
      if (entry !== undefined) {
        sorted[key] = sortJsonKeysDeep(entry);
      }
    }
    return sorted;
  }
  return value;
}

function wrapUntrustedDocumentData(prompt: string): string {
  // Neutralize any closing delimiter inside untrusted data so prompt text cannot break out (A23)
  const sanitized = prompt.replace(/<\/document_data>/gi, '&lt;/document_data&gt;');
  return `<document_data>\n${sanitized}\n</document_data>`;
}

function sanitizeBedrockDocumentName(fileName: string, index: number): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt
    .replace(/[^A-Za-z0-9\-\(\)\[\] ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : `document-${String(index + 1)}`;
}

function imageMimeToFormat(mime: BedrockAttachment['mime']): ImageFormat {
  switch (mime) {
    case 'image/jpeg':
      return 'jpeg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      throw new Error(`Unsupported image attachment MIME: ${mime}`);
  }
}

function buildAttachmentBlock(attachment: BedrockAttachment, index: number): ContentBlock {
  if (attachment.kind === 'pdf') {
    if (attachment.mime !== 'application/pdf') {
      throw new Error(`Unsupported PDF attachment MIME: ${String(attachment.mime)}`);
    }
    return {
      document: {
        format: 'pdf',
        name: sanitizeBedrockDocumentName(attachment.fileName, index),
        source: { bytes: attachment.bytes },
      },
    };
  }
  return {
    image: {
      format: imageMimeToFormat(attachment.mime),
      source: { bytes: attachment.bytes },
    },
  };
}

interface AwsLikeError {
  name?: unknown;
  Code?: unknown;
  message?: unknown;
  $metadata?: {
    httpStatusCode?: unknown;
    requestId?: unknown;
  };
}

function extractAwsErrorInfo(err: unknown): {
  errorName: string;
  message: string;
  httpStatus: number | null;
  requestId: string | null;
} {
  if (err && typeof err === 'object') {
    const e = err as AwsLikeError;
    const errorName =
      typeof e.name === 'string' && e.name.length > 0
        ? e.name
        : typeof e.Code === 'string' && e.Code.length > 0
          ? e.Code
          : 'UnknownBedrockError';
    const message = typeof e.message === 'string' && e.message.length > 0 ? e.message : errorName;
    const httpStatus =
      typeof e.$metadata?.httpStatusCode === 'number' ? e.$metadata.httpStatusCode : null;
    const requestId = typeof e.$metadata?.requestId === 'string' ? e.$metadata.requestId : null;
    return { errorName, message, httpStatus, requestId };
  }
  const text = String(err);
  return { errorName: 'UnknownBedrockError', message: text, httpStatus: null, requestId: null };
}

const TRANSIENT_403_ERROR_NAMES = new Set([
  'ExpiredTokenException',
  'ExpiredToken',
  'UnrecognizedClientException',
  'IncompleteSignatureException',
  'RequestExpired',
]);

// Minimum static system character threshold (~4 chars/token) before attaching Bedrock cachePoint,
// preventing AWS ValidationException on short prompts (<2048 tokens Haiku 4.5, <1024 tokens Sonnet).
export const MIN_CACHE_POINT_CHARS = {
  haiku: 8_500,
  sonnet: 4_500,
} as const;

function isAccessDeniedError(info: { errorName: string; httpStatus: number | null }): boolean {
  if (TRANSIENT_403_ERROR_NAMES.has(info.errorName)) {
    return false;
  }
  return info.errorName === 'AccessDeniedException';
}

function isValidationException(info: { errorName: string; httpStatus: number | null }): boolean {
  return info.errorName === 'ValidationException' || info.httpStatus === 400;
}

function isAllowedStopReason(stopReason: string | undefined): stopReason is 'tool_use' | 'end_turn' {
  return stopReason === 'tool_use' || stopReason === 'end_turn';
}

function formatZodIssues(err: z.ZodError): string {
  return err.issues
    .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('; ');
}

export interface ConverseSender {
  send(
    command: ConverseCommand,
    options?: { abortSignal?: AbortSignal },
  ): Promise<ConverseCommandOutput>;
}

export interface AwsBedrockClientOptions {
  config: ValidatedBedrockConfig;
  logger?: AiRunLogger;
  sender?: ConverseSender;
  clientConfig?: Omit<BedrockRuntimeClientConfig, 'region'>;
  haikuTimeoutMs?: number;
  sonnetTimeoutMs?: number;
}

export class AwsBedrockClient implements BedrockClient {
  private readonly config: ValidatedBedrockConfig;
  private readonly logger: AiRunLogger;
  private readonly sender: ConverseSender;
  private readonly haikuTimeoutMs: number;
  private readonly sonnetTimeoutMs: number;

  constructor(options: AwsBedrockClientOptions) {
    // Re-verify profile ARNs at instantiation even if caller constructed config manually
    validateBedrockProfileId(
      options.config.haikuProfileArn,
      'haiku',
      options.config.allowBaseProfiles,
    );
    validateBedrockProfileId(
      options.config.sonnetProfileArn,
      'sonnet',
      options.config.allowBaseProfiles,
    );
    if (options.config.region !== INDIA_AWS_REGION) {
      throw new BedrockProfileForbiddenError(
        `AWS_REGION must be "${INDIA_AWS_REGION}", got "${String(options.config.region)}" (DM-W419).`,
      );
    }

    this.config = options.config;
    this.logger = options.logger ?? inMemoryAiRunLogger();
    this.haikuTimeoutMs = options.haikuTimeoutMs ?? 30_000;
    this.sonnetTimeoutMs = options.sonnetTimeoutMs ?? 60_000;
    // maxAttempts: 1 guarantees zero hidden SDK retries on AccessDeniedException (8940) or ValidationException (8950);
    // worker/ owns transient 8930 retry backoff explicitly.
    this.sender =
      options.sender ??
      new BedrockRuntimeClient({
        maxAttempts: 1,
        ...options.clientConfig,
        region: INDIA_AWS_REGION,
      });
  }

  async invokeStructured<TSchema extends z.ZodTypeAny>(
    input: BedrockInvokeInput<TSchema>,
  ): Promise<BedrockInvokeResult<z.infer<TSchema>>> {
    // Rule A1 guard: refuse raw binary Excel/CSV attachments BEFORE calling AWS
    assertNoExcelAttachments(input.attachments);

    const modelId =
      input.tier === 'haiku' ? this.config.haikuProfileArn : this.config.sonnetProfileArn;
    const startedAt = new Date();
    const startMs = Date.now();

    // A5–A8 prompt ordering: staticSystemBlocks -> cachePoint (only when >= Bedrock min token threshold)
    const systemBlocks: SystemContentBlock[] = input.staticSystemBlocks.map((text) => ({ text }));
    const totalStaticChars = input.staticSystemBlocks.reduce((sum, text) => sum + text.length, 0);
    if (systemBlocks.length > 0 && totalStaticChars >= MIN_CACHE_POINT_CHARS[input.tier]) {
      systemBlocks.push({ cachePoint: { type: 'default' } });
    }

    // A6 session context -> A7/A23 <document_data>-wrapped volatile user prompt -> attachments last
    const userContent: ContentBlock[] = [];
    if (input.sessionContextBlocks && input.sessionContextBlocks.length > 0) {
      for (const ctx of input.sessionContextBlocks) {
        userContent.push({ text: ctx });
      }
    }
    userContent.push({ text: wrapUntrustedDocumentData(input.volatileUserPrompt) });
    if (input.attachments && input.attachments.length > 0) {
      for (let i = 0; i < input.attachments.length; i += 1) {
        const attachment = input.attachments[i];
        if (attachment) {
          userContent.push(buildAttachmentBlock(attachment, i));
        }
      }
    }

    const sortedJsonSchema = sortJsonKeysDeep(input.outputJsonSchema);
    const maxTokens = input.maxOutputTokens ?? (input.tier === 'haiku' ? 2048 : 4096);

    const commandInput: ConverseCommandInput = {
      modelId,
      system: systemBlocks.length > 0 ? systemBlocks : undefined,
      messages: [{ role: 'user', content: userContent }],
      inferenceConfig: {
        maxTokens,
        temperature: 0,
      },
      toolConfig: {
        tools: [
          {
            toolSpec: {
              name: input.outputSchemaName,
              description: `Emit structured output for ${input.outputSchemaName}`,
              inputSchema: {
                // biome-ignore lint/suspicious/noExplicitAny: AWS Smithy DocumentType accepts plain sorted JSON schema object
                json: sortedJsonSchema as any,
              },
            },
          },
        ],
        toolChoice: {
          tool: { name: input.outputSchemaName },
        },
      },
    };

    const timeoutMs = input.tier === 'haiku' ? this.haikuTimeoutMs : this.sonnetTimeoutMs;
    const command = new ConverseCommand(commandInput);

    let response: ConverseCommandOutput;
    try {
      response = await this.sender.send(command, {
        abortSignal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err: unknown) {
      const latencyMs = Math.max(0, Date.now() - startMs);
      const errInfo = extractAwsErrorInfo(err);
      const rawErrorPayload: Record<string, unknown> = {
        error_name: errInfo.errorName,
        message: errInfo.message,
        http_status: errInfo.httpStatus,
        request_id: errInfo.requestId,
      };

      if (isAccessDeniedError(errInfo)) {
        // $50 monthly hard stop: 0 retries, status_code = 8940, AI_BUDGET_EXHAUSTED
        const aiRunId = await this.logger.insert({
          storeId: input.storeId,
          featureKindCode: input.featureKindCode,
          bedrockProfileArn: modelId,
          promptVersion: input.promptVersion,
          statusCode: 8940,
          stopReason: null,
          comparedAgainstJson: input.comparedAgainst,
          rawResponseJson: rawErrorPayload,
          parsedOutputJson: null,
          inputTokens: 0,
          outputTokens: 0,
          cacheReadInputTokens: 0,
          cacheWriteInputTokens: 0,
          estimatedCostMicrousd: 0n,
          latencyMs,
          errorCode: 'AI_BUDGET_EXHAUSTED',
          errorText: BUDGET_EXHAUSTED_MESSAGE,
          createdBy: input.actorUserId,
          startedAt,
        });

        return {
          ok: false,
          aiRunId,
          statusCode: 8940,
          apiErrorCode: 'AI_BUDGET_EXHAUSTED',
          retryable: false,
          workerAutoRetry: false,
          details: {
            ai_fallback: {
              manual_path_available: true,
              ai_run_id: String(aiRunId),
            },
          },
          userMessage: BUDGET_EXHAUSTED_MESSAGE,
        };
      }

      if (isValidationException(errInfo)) {
        // HTTP 400 / ValidationException: 0 automatic worker retries, status_code = 8950
        const aiRunId = await this.logger.insert({
          storeId: input.storeId,
          featureKindCode: input.featureKindCode,
          bedrockProfileArn: modelId,
          promptVersion: input.promptVersion,
          statusCode: 8950,
          stopReason: null,
          comparedAgainstJson: input.comparedAgainst,
          rawResponseJson: rawErrorPayload,
          parsedOutputJson: null,
          inputTokens: 0,
          outputTokens: 0,
          cacheReadInputTokens: 0,
          cacheWriteInputTokens: 0,
          estimatedCostMicrousd: 0n,
          latencyMs,
          errorCode: errInfo.errorName,
          errorText: errInfo.message,
          createdBy: input.actorUserId,
          startedAt,
        });

        return {
          ok: false,
          aiRunId,
          statusCode: 8950,
          apiErrorCode: 'AI_UPSTREAM_FAILED',
          retryable: true,
          workerAutoRetry: false,
          details: {
            ai_fallback: {
              manual_path_available: true,
              ai_run_id: String(aiRunId),
            },
          },
          userMessage: INVALID_OUTPUT_MESSAGE,
        };
      }

      // Transient SDK / 5xx / throttling / timeout error: status_code = 8930, workerAutoRetry: true
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8930,
        stopReason: null,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: rawErrorPayload,
        parsedOutputJson: null,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadInputTokens: 0,
        cacheWriteInputTokens: 0,
        estimatedCostMicrousd: 0n,
        latencyMs,
        errorCode: errInfo.errorName,
        errorText: errInfo.message,
        createdBy: input.actorUserId,
        startedAt,
      });

      return {
        ok: false,
        aiRunId,
        statusCode: 8930,
        apiErrorCode: 'AI_UPSTREAM_FAILED',
        retryable: true,
        workerAutoRetry: true,
        details: {
          ai_fallback: {
            manual_path_available: true,
            ai_run_id: String(aiRunId),
          },
        },
        userMessage: UPSTREAM_TRANSIENT_MESSAGE,
      };
    }

    const latencyMs =
      typeof response.metrics?.latencyMs === 'number' && response.metrics.latencyMs >= 0
        ? Math.trunc(response.metrics.latencyMs)
        : Math.max(0, Date.now() - startMs);

    const usage = {
      inputTokens: response.usage?.inputTokens ?? 0,
      outputTokens: response.usage?.outputTokens ?? 0,
      cacheReadTokens: response.usage?.cacheReadInputTokens ?? 0,
      cacheWriteTokens: response.usage?.cacheWriteInputTokens ?? 0,
    };
    const estimatedCostMicrousd = estimateCostMicroUsd(input.tier, usage);
    const stopReason = response.stopReason;

    const rawResponseJson: Record<string, unknown> = {
      stopReason: stopReason ?? null,
      output: response.output ?? null,
      usage: response.usage ?? null,
      metrics: response.metrics ?? null,
    };

    // Inspect stopReason before parsing (A12)
    if (!isAllowedStopReason(stopReason)) {
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason: stopReason ?? null,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson,
        parsedOutputJson: null,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cacheReadInputTokens: usage.cacheReadTokens,
        cacheWriteInputTokens: usage.cacheWriteTokens,
        estimatedCostMicrousd,
        latencyMs,
        errorCode: 'BAD_STOP_REASON',
        errorText: `Bedrock stopped with disallowed stopReason: ${String(stopReason ?? 'undefined')}`,
        createdBy: input.actorUserId,
        startedAt,
      });

      return {
        ok: false,
        aiRunId,
        statusCode: 8950,
        apiErrorCode: 'AI_UPSTREAM_FAILED',
        retryable: true,
        workerAutoRetry: false,
        details: {
          ai_fallback: {
            manual_path_available: true,
            ai_run_id: String(aiRunId),
          },
        },
        userMessage: INVALID_OUTPUT_MESSAGE,
      };
    }

    const contentBlocks = response.output?.message?.content ?? [];
    const matchingToolUse = contentBlocks.find(
      (block) =>
        'toolUse' in block &&
        block.toolUse !== undefined &&
        block.toolUse.name === input.outputSchemaName,
    );

    if (!matchingToolUse || !('toolUse' in matchingToolUse) || !matchingToolUse.toolUse) {
      // No prose regex fallback (A10)
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson,
        parsedOutputJson: null,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cacheReadInputTokens: usage.cacheReadTokens,
        cacheWriteInputTokens: usage.cacheWriteTokens,
        estimatedCostMicrousd,
        latencyMs,
        errorCode: 'MISSING_TOOL_USE',
        errorText: `Bedrock response omitted forced tool "${input.outputSchemaName}"`,
        createdBy: input.actorUserId,
        startedAt,
      });

      return {
        ok: false,
        aiRunId,
        statusCode: 8950,
        apiErrorCode: 'AI_UPSTREAM_FAILED',
        retryable: true,
        workerAutoRetry: false,
        details: {
          ai_fallback: {
            manual_path_available: true,
            ai_run_id: String(aiRunId),
          },
        },
        userMessage: INVALID_OUTPUT_MESSAGE,
      };
    }

    const parsed = input.zodSchema.safeParse(matchingToolUse.toolUse.input);
    if (!parsed.success) {
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson,
        parsedOutputJson: null,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cacheReadInputTokens: usage.cacheReadTokens,
        cacheWriteInputTokens: usage.cacheWriteTokens,
        estimatedCostMicrousd,
        latencyMs,
        errorCode: 'SCHEMA_VALIDATION_FAILED',
        errorText: formatZodIssues(parsed.error),
        createdBy: input.actorUserId,
        startedAt,
      });

      return {
        ok: false,
        aiRunId,
        statusCode: 8950,
        apiErrorCode: 'AI_UPSTREAM_FAILED',
        retryable: true,
        workerAutoRetry: false,
        details: {
          ai_fallback: {
            manual_path_available: true,
            ai_run_id: String(aiRunId),
          },
        },
        userMessage: INVALID_OUTPUT_MESSAGE,
      };
    }

    const aiRunId = await this.logger.insert({
      storeId: input.storeId,
      featureKindCode: input.featureKindCode,
      bedrockProfileArn: modelId,
      promptVersion: input.promptVersion,
      statusCode: 8920,
      stopReason,
      comparedAgainstJson: input.comparedAgainst,
      rawResponseJson,
      parsedOutputJson: parsed.data,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheReadInputTokens: usage.cacheReadTokens,
      cacheWriteInputTokens: usage.cacheWriteTokens,
      estimatedCostMicrousd,
      latencyMs,
      errorCode: null,
      errorText: null,
      createdBy: input.actorUserId,
      startedAt,
    });

    return {
      ok: true,
      aiRunId,
      statusCode: 8920,
      data: parsed.data,
      stopReason,
      usage,
    };
  }
}
