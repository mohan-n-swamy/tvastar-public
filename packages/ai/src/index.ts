import type { AiRunLogger } from './ai-run-logger.js';
import {
  AwsBedrockClient,
  type BedrockClient,
  type BedrockConfigEnv,
  type ConverseSender,
  validateBedrockConfig,
} from './bedrock-client.js';
import { FakeBedrockClient, type FakeBedrockClientOptions } from './fake-bedrock-client.js';

export {
  createDbAiRunLogger,
  estimateCostMicroUsd,
  inMemoryAiRunLogger,
  insertAiRun,
  validateAiRunRow,
  type AiFeatureKindCode,
  type AiRunInsertInput,
  type AiRunLogger,
  type AiRunRecord,
  type AiRunStatusCode,
  type InMemoryAiRunLogger,
  type QueryableDb,
} from './ai-run-logger.js';

export {
  AiExcelForbiddenError,
  assertBedrockConfigOrExit,
  assertNoExcelAttachments,
  AwsBedrockClient,
  BASE_BEDROCK_PROFILE_ID_REGEX,
  BASE_HAIKU_PROFILE_ID,
  BASE_SONNET_PROFILE_ID,
  BedrockProfileForbiddenError,
  BUDGET_EXHAUSTED_MESSAGE,
  EXIT_CODE_CONFIG,
  INDIA_AWS_REGION,
  PROD_BEDROCK_PROFILE_ARN_REGEX,
  sortJsonKeysDeep,
  validateBedrockConfig,
  validateBedrockProfileId,
  type AwsBedrockClientOptions,
  type BedrockAttachment,
  type BedrockClient,
  type BedrockConfigEnv,
  type BedrockInvokeInput,
  type BedrockInvokeResult,
  type BedrockTier,
  type ConverseSender,
  type ValidatedBedrockConfig,
} from './bedrock-client.js';

export {
  FakeBedrockClient,
  type FakeBedrockCallRecord,
  type FakeBedrockClientOptions,
  type FakeOutcomeKind,
  type FakeOutcomeSpec,
  type FakePayloadFactory,
} from './fake-bedrock-client.js';

export {
  AdvancePiExtractSchema,
  CpoClassifiedFreeTextSchema,
  CpoRepairInvoiceParseSchema,
  ExcelLayoutMapSchema,
  FinalBillExtractSchema,
  getPromptByFeatureKind,
  getPromptDefinition,
  HandoverConditionsDraftSchema,
  PROMPT_VERSIONS,
  PROMPTS,
  RateCardExtractSchema,
  SdrExtractSchema,
  type PromptDefinition,
  type PromptVersion,
} from './prompts/index.js';

export interface CreateBedrockClientOptions {
  env?: BedrockConfigEnv;
  logger?: AiRunLogger;
  sender?: ConverseSender;
  fakeOptions?: Omit<FakeBedrockClientOptions, 'env' | 'logger'>;
}

export function createBedrockClient(options: CreateBedrockClientOptions = {}): BedrockClient {
  const env = options.env ?? process.env;
  const config = validateBedrockConfig(env);
  if (config.mode === 'fake') {
    return new FakeBedrockClient({
      ...options.fakeOptions,
      env,
      logger: options.logger,
      haikuProfileArn: config.haikuProfileArn,
      sonnetProfileArn: config.sonnetProfileArn,
    });
  }
  return new AwsBedrockClient({
    config,
    logger: options.logger,
    sender: options.sender,
  });
}
