import type { z } from 'zod';
import {
  estimateCostMicroUsd,
  inMemoryAiRunLogger,
  type AiFeatureKindCode,
  type AiRunLogger,
} from './ai-run-logger.js';
import {
  assertNoExcelAttachments,
  BASE_HAIKU_PROFILE_ID,
  BASE_SONNET_PROFILE_ID,
  BedrockProfileForbiddenError,
  BUDGET_EXHAUSTED_MESSAGE,
  validateBedrockProfileId,
  type BedrockClient,
  type BedrockConfigEnv,
  type BedrockInvokeInput,
  type BedrockInvokeResult,
} from './bedrock-client.js';

export type FakeOutcomeKind =
  | 'ok'
  | 'budget_exhausted'
  | 'throttled'
  | 'invalid_json'
  | 'bad_stop_reason';

export type FakePayloadFactory = (input: BedrockInvokeInput<z.ZodTypeAny>) => unknown;

export type FakeOutcomeSpec =
  | {
      kind: 'ok';
      payload?: unknown | FakePayloadFactory;
      stopReason?: 'tool_use' | 'end_turn';
      usage?: {
        inputTokens?: number;
        outputTokens?: number;
        cacheReadTokens?: number;
        cacheWriteTokens?: number;
      };
    }
  | {
      kind: 'budget_exhausted';
    }
  | {
      kind: 'throttled';
      errorName?: string;
      message?: string;
    }
  | {
      kind: 'invalid_json';
      rawPayload?: unknown;
    }
  | {
      kind: 'bad_stop_reason';
      stopReason: 'max_tokens' | 'content_filtered' | 'guardrail_intervened';
    };

export interface FakeBedrockCallRecord {
  index: number;
  startedAt: Date;
  modelId: string;
  input: BedrockInvokeInput<z.ZodTypeAny>;
  result: BedrockInvokeResult<unknown>;
}

export interface FakeBedrockClientOptions {
  env?: BedrockConfigEnv;
  logger?: AiRunLogger;
  haikuProfileArn?: string;
  sonnetProfileArn?: string;
  featureResponses?: Partial<Record<AiFeatureKindCode, unknown | FakePayloadFactory | FakeOutcomeSpec>>;
}

function isOutcomeSpec(value: unknown): value is FakeOutcomeSpec {
  if (!value || typeof value !== 'object' || !('kind' in value)) {
    return false;
  }
  const kind = (value as { kind?: unknown }).kind;
  return (
    kind === 'ok' ||
    kind === 'budget_exhausted' ||
    kind === 'throttled' ||
    kind === 'invalid_json' ||
    kind === 'bad_stop_reason'
  );
}

function formatZodIssues(err: z.ZodError): string {
  return err.issues
    .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('; ');
}

export class FakeBedrockClient implements BedrockClient {
  readonly logger: AiRunLogger;
  private readonly haikuProfileArn: string;
  private readonly sonnetProfileArn: string;
  private readonly featureResponses = new Map<AiFeatureKindCode, FakeOutcomeSpec>();
  private readonly queuedOutcomes: FakeOutcomeSpec[] = [];
  private readonly recordedCalls: FakeBedrockCallRecord[] = [];
  private defaultOutcome: FakeOutcomeSpec | null = null;

  constructor(options: FakeBedrockClientOptions = {}) {
    const env = options.env ?? process.env;
    const rawEnv = (env.TVASTAR_ENV ?? 'dev').trim().toLowerCase();
    if (rawEnv === 'pilot' || rawEnv === 'production') {
      throw new BedrockProfileForbiddenError(
        `FakeBedrockClient cannot be instantiated when TVASTAR_ENV="${rawEnv}" (DM-W419).`,
      );
    }

    this.logger = options.logger ?? inMemoryAiRunLogger();
    this.haikuProfileArn = validateBedrockProfileId(
      options.haikuProfileArn ?? BASE_HAIKU_PROFILE_ID,
      'haiku',
      true,
    );
    this.sonnetProfileArn = validateBedrockProfileId(
      options.sonnetProfileArn ?? BASE_SONNET_PROFILE_ID,
      'sonnet',
      true,
    );

    if (options.featureResponses) {
      for (const [key, value] of Object.entries(options.featureResponses)) {
        if (value !== undefined) {
          const code = Number(key) as AiFeatureKindCode;
          this.setFeatureResponse(code, value);
        }
      }
    }
  }

  get calls(): ReadonlyArray<FakeBedrockCallRecord> {
    return this.recordedCalls;
  }

  clearCalls(): void {
    this.recordedCalls.length = 0;
  }

  reset(): void {
    this.recordedCalls.length = 0;
    this.queuedOutcomes.length = 0;
    this.featureResponses.clear();
    this.defaultOutcome = null;
  }

  setFeatureResponse(
    featureKindCode: AiFeatureKindCode,
    response: unknown | FakePayloadFactory | FakeOutcomeSpec,
  ): void {
    const spec: FakeOutcomeSpec = isOutcomeSpec(response)
      ? response
      : { kind: 'ok', payload: response };
    this.featureResponses.set(featureKindCode, spec);
  }

  setNextOutcome(outcome: FakeOutcomeKind | FakeOutcomeSpec, payload?: unknown): void {
    if (typeof outcome === 'string') {
      if (outcome === 'ok') {
        this.queuedOutcomes.push({ kind: 'ok', payload });
      } else if (outcome === 'budget_exhausted') {
        this.queuedOutcomes.push({ kind: 'budget_exhausted' });
      } else if (outcome === 'throttled') {
        this.queuedOutcomes.push({ kind: 'throttled' });
      } else if (outcome === 'invalid_json') {
        this.queuedOutcomes.push({ kind: 'invalid_json', rawPayload: payload });
      } else {
        this.queuedOutcomes.push({ kind: 'bad_stop_reason', stopReason: 'max_tokens' });
      }
      return;
    }
    this.queuedOutcomes.push(outcome);
  }

  setDefaultOutcome(outcome: FakeOutcomeSpec | null): void {
    this.defaultOutcome = outcome;
  }

  private resolveSpec(featureKindCode: AiFeatureKindCode): FakeOutcomeSpec {
    const queued = this.queuedOutcomes.shift();
    if (queued) {
      return queued;
    }
    const perFeature = this.featureResponses.get(featureKindCode);
    if (perFeature) {
      return perFeature;
    }
    if (this.defaultOutcome) {
      return this.defaultOutcome;
    }
    return { kind: 'ok', payload: {} };
  }

  async invokeStructured<TSchema extends z.ZodTypeAny>(
    input: BedrockInvokeInput<TSchema>,
  ): Promise<BedrockInvokeResult<z.infer<TSchema>>> {
    // Enforce the exact same Rule A1 Excel binary guard as production AwsBedrockClient
    assertNoExcelAttachments(input.attachments);

    const startedAt = new Date();
    const modelId = input.tier === 'haiku' ? this.haikuProfileArn : this.sonnetProfileArn;
    const spec = this.resolveSpec(input.featureKindCode);

    const recordAndReturn = (
      result: BedrockInvokeResult<z.infer<TSchema>>,
    ): BedrockInvokeResult<z.infer<TSchema>> => {
      this.recordedCalls.push({
        index: this.recordedCalls.length,
        startedAt,
        modelId,
        input: input as BedrockInvokeInput<z.ZodTypeAny>,
        result,
      });
      return result;
    };

    if (spec.kind === 'budget_exhausted') {
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8940,
        stopReason: null,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: {
          error_name: 'AccessDeniedException',
          http_status: 403,
          request_id: 'fake-budget-stop',
          message: BUDGET_EXHAUSTED_MESSAGE,
        },
        parsedOutputJson: null,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadInputTokens: 0,
        cacheWriteInputTokens: 0,
        estimatedCostMicrousd: 0n,
        latencyMs: 1,
        errorCode: 'AI_BUDGET_EXHAUSTED',
        errorText: BUDGET_EXHAUSTED_MESSAGE,
        createdBy: input.actorUserId,
        startedAt,
      });

      return recordAndReturn({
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
      });
    }

    if (spec.kind === 'throttled') {
      const errorName = spec.errorName ?? 'ThrottlingException';
      const errorMessage = spec.message ?? 'Simulated Bedrock throttling';
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8930,
        stopReason: null,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: {
          error_name: errorName,
          http_status: 429,
          message: errorMessage,
        },
        parsedOutputJson: null,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadInputTokens: 0,
        cacheWriteInputTokens: 0,
        estimatedCostMicrousd: 0n,
        latencyMs: 1,
        errorCode: errorName,
        errorText: errorMessage,
        createdBy: input.actorUserId,
        startedAt,
      });

      return recordAndReturn({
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
        userMessage:
          'AI assistance is temporarily unavailable. You can retry or complete this manually.',
      });
    }

    if (spec.kind === 'bad_stop_reason') {
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason: spec.stopReason,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: {
          stopReason: spec.stopReason,
          simulated: true,
        },
        parsedOutputJson: null,
        inputTokens: 120,
        outputTokens: 40,
        cacheReadInputTokens: 0,
        cacheWriteInputTokens: 0,
        estimatedCostMicrousd: estimateCostMicroUsd(input.tier, {
          inputTokens: 120,
          outputTokens: 40,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
        }),
        latencyMs: 1,
        errorCode: 'BAD_STOP_REASON',
        errorText: `Bedrock stopped with disallowed stopReason: ${spec.stopReason}`,
        createdBy: input.actorUserId,
        startedAt,
      });

      return recordAndReturn({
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
        userMessage:
          'AI could not produce a valid structured result. Complete this manually or retry.',
      });
    }

    if (spec.kind === 'invalid_json') {
      const invalidRaw = spec.rawPayload ?? { __invalid_schema__: true };
      const parsed = input.zodSchema.safeParse(invalidRaw);
      const errorText = parsed.success
        ? 'Simulated invalid structured payload'
        : formatZodIssues(parsed.error);

      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason: 'tool_use',
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: {
          stopReason: 'tool_use',
          toolInput: invalidRaw,
          simulated: true,
        },
        parsedOutputJson: null,
        inputTokens: 100,
        outputTokens: 50,
        cacheReadInputTokens: 0,
        cacheWriteInputTokens: 0,
        estimatedCostMicrousd: estimateCostMicroUsd(input.tier, {
          inputTokens: 100,
          outputTokens: 50,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
        }),
        latencyMs: 1,
        errorCode: 'SCHEMA_VALIDATION_FAILED',
        errorText,
        createdBy: input.actorUserId,
        startedAt,
      });

      return recordAndReturn({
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
        userMessage:
          'AI could not produce a valid structured result. Complete this manually or retry.',
      });
    }

    // spec.kind === 'ok'
    const rawPayload =
      typeof spec.payload === 'function'
        ? (spec.payload as FakePayloadFactory)(input as BedrockInvokeInput<z.ZodTypeAny>)
        : spec.payload;

    const usage = {
      inputTokens: spec.usage?.inputTokens ?? 250,
      outputTokens: spec.usage?.outputTokens ?? 120,
      cacheReadTokens: spec.usage?.cacheReadTokens ?? 180,
      cacheWriteTokens: spec.usage?.cacheWriteTokens ?? 0,
    };
    const estimatedCostMicrousd = estimateCostMicroUsd(input.tier, usage);
    const stopReason = spec.stopReason ?? 'tool_use';

    const parsed = input.zodSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const aiRunId = await this.logger.insert({
        storeId: input.storeId,
        featureKindCode: input.featureKindCode,
        bedrockProfileArn: modelId,
        promptVersion: input.promptVersion,
        statusCode: 8950,
        stopReason,
        comparedAgainstJson: input.comparedAgainst,
        rawResponseJson: {
          stopReason,
          toolInput: rawPayload ?? null,
          simulated: true,
        },
        parsedOutputJson: null,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cacheReadInputTokens: usage.cacheReadTokens,
        cacheWriteInputTokens: usage.cacheWriteTokens,
        estimatedCostMicrousd,
        latencyMs: 1,
        errorCode: 'SCHEMA_VALIDATION_FAILED',
        errorText: formatZodIssues(parsed.error),
        createdBy: input.actorUserId,
        startedAt,
      });

      return recordAndReturn({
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
        userMessage:
          'AI could not produce a valid structured result. Complete this manually or retry.',
      });
    }

    const aiRunId = await this.logger.insert({
      storeId: input.storeId,
      featureKindCode: input.featureKindCode,
      bedrockProfileArn: modelId,
      promptVersion: input.promptVersion,
      statusCode: 8920,
      stopReason,
      comparedAgainstJson: input.comparedAgainst,
      rawResponseJson: {
        stopReason,
        toolInput: rawPayload,
        simulated: true,
      },
      parsedOutputJson: parsed.data,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheReadInputTokens: usage.cacheReadTokens,
      cacheWriteInputTokens: usage.cacheWriteTokens,
      estimatedCostMicrousd,
      latencyMs: 1,
      errorCode: null,
      errorText: null,
      createdBy: input.actorUserId,
      startedAt,
    });

    return recordAndReturn({
      ok: true,
      aiRunId,
      statusCode: 8920,
      data: parsed.data,
      stopReason,
      usage,
    });
  }
}
