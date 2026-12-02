export type AiRunStatusCode = 8910 | 8920 | 8930 | 8940 | 8950;

// Canonical integer ai_feature_kind codes seeded in tvastar.state_codes (10-schema.sql, E1, E1a)
export type AiFeatureKindCode =
  | 9841 // Parse rate card PDF/image
  | 9842 // Parse uploaded PO PDF/image
  | 9843 // Parse advance PI PDF/image
  | 9844 // Parse final bill / JMR PDF/image
  | 9845 // Parse SDR / checklist PDF/image
  | 9846 // Draft handover conditions from TDD
  | 9847 // Advisory GFC-vs-BOQ check
  | 9848 // Advisory 3D-vs-walkthrough check
  | 9849 // Store & programme assistant Q&A
  | 9850 // MIS pack / store review narrative
  | 9851 // Kaizen pattern suggestion
  | 9852 // Parse lease agreement dates & rent clause
  | 9853 // Parse licence certificate dates
  | 9854 // Parse asset warranty / invoice details
  | 9855 // Draft daily progress summary
  | 9858 // Map unmatched Excel/CSV layout to canonical schema (DM-W457)
  | 9859 // CPO: classify legacy osTicket free-text ticket (Haiku, worker-only, CPO-05)
  | 9860; // CPO: parse repair invoice PDF/image (Haiku, worker-only, CPO-10)

export interface QueryableDb {
  // biome-ignore lint/suspicious/noExplicitAny: structural pg.Client/Pool compatibility across sibling packages
  query(text: string, values?: unknown[]): Promise<{ rows: any[] }>;
}

export interface AiRunInsertInput {
  storeId: bigint | null;
  featureKindCode: AiFeatureKindCode;
  bedrockProfileArn: string;
  promptVersion: string;
  statusCode: AiRunStatusCode;
  stopReason: string | null;
  comparedAgainstJson: Record<string, unknown>;
  rawResponseJson: Record<string, unknown>;
  parsedOutputJson: unknown | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheWriteInputTokens: number;
  estimatedCostMicrousd: bigint;
  latencyMs: number;
  errorCode: string | null;
  errorText: string | null;
  createdBy: bigint | null;
  startedAt: Date;
}

export interface AiRunRecord extends AiRunInsertInput {
  id: bigint;
  recordedAt: Date;
}

export interface AiRunLogger {
  insert(row: AiRunInsertInput): Promise<bigint>;
}

export interface InMemoryAiRunLogger extends AiRunLogger {
  readonly rows: ReadonlyArray<AiRunRecord>;
  clear(): void;
}

const VALID_STATUS_CODES = new Set<number>([8910, 8920, 8930, 8940, 8950]);

function assertNonNegativeInt(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`ai_run CHECK violation: ${name} must be a non-negative integer`);
  }
}

export function validateAiRunRow(row: AiRunInsertInput): void {
  if (!Number.isInteger(row.featureKindCode) || row.featureKindCode < 9841 || row.featureKindCode > 9869) {
    throw new Error(
      `ai_run CHECK violation: feature_kind_code ${String(row.featureKindCode)} must be between 9841 and 9869`,
    );
  }
  if (!VALID_STATUS_CODES.has(row.statusCode)) {
    throw new Error(`ai_run CHECK violation: invalid status_code ${String(row.statusCode)}`);
  }
  if (row.bedrockProfileArn.trim().length === 0) {
    throw new Error('ai_run CHECK violation: bedrock_profile_arn must be non-empty');
  }
  if (row.promptVersion.trim().length === 0) {
    throw new Error('ai_run CHECK violation: prompt_version must be non-empty');
  }

  // Enforces 10-schema.sql Table 18 line 702:
  // CHECK ((status_code IN (8910, 8920)) = (error_text IS NULL))
  const expectsNullError = row.statusCode === 8910 || row.statusCode === 8920;
  if (expectsNullError && row.errorText !== null) {
    throw new Error(
      `ai_run CHECK violation: error_text must be null when status_code is ${String(row.statusCode)}`,
    );
  }
  if (!expectsNullError && (row.errorText === null || row.errorText.trim().length === 0)) {
    throw new Error(
      `ai_run CHECK violation: error_text must be non-null when status_code is ${String(row.statusCode)}`,
    );
  }

  assertNonNegativeInt('input_tokens', row.inputTokens);
  assertNonNegativeInt('output_tokens', row.outputTokens);
  assertNonNegativeInt('cache_read_input_tokens', row.cacheReadInputTokens);
  assertNonNegativeInt('cache_write_input_tokens', row.cacheWriteInputTokens);
  assertNonNegativeInt('latency_ms', row.latencyMs);

  if (row.estimatedCostMicrousd < 0n) {
    throw new Error('ai_run CHECK violation: estimated_cost_microusd must be >= 0');
  }
  if (!(row.startedAt instanceof Date) || Number.isNaN(row.startedAt.getTime())) {
    throw new Error('ai_run CHECK violation: started_at must be a valid Date');
  }
}

function serializeJsonSafe(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v === 'bigint') {
      return v.toString();
    }
    if (v instanceof Uint8Array) {
      return { type: 'Uint8Array', byteLength: v.byteLength };
    }
    return v;
  });
}

const INSERT_AI_RUN_SQL = `
INSERT INTO tvastar.ai_run (
  store_id,
  feature_kind_code,
  bedrock_profile_arn,
  prompt_version,
  status_code,
  stop_reason,
  compared_against_json,
  raw_response_json,
  parsed_output_json,
  input_tokens,
  output_tokens,
  cache_read_input_tokens,
  cache_write_input_tokens,
  estimated_cost_microusd,
  latency_ms,
  error_code,
  error_text,
  created_by,
  started_at
) VALUES (
  $1, $2, $3, $4, $5, $6,
  $7::jsonb, $8::jsonb, $9::jsonb,
  $10, $11, $12, $13, $14, $15,
  $16, $17, $18, $19
)
RETURNING id
`.trim();

export async function insertAiRun(db: QueryableDb, row: AiRunInsertInput): Promise<bigint> {
  validateAiRunRow(row);

  const values: unknown[] = [
    row.storeId === null ? null : row.storeId.toString(),
    row.featureKindCode,
    row.bedrockProfileArn,
    row.promptVersion,
    row.statusCode,
    row.stopReason,
    serializeJsonSafe(row.comparedAgainstJson),
    serializeJsonSafe(row.rawResponseJson),
    row.parsedOutputJson === null ? null : serializeJsonSafe(row.parsedOutputJson),
    row.inputTokens,
    row.outputTokens,
    row.cacheReadInputTokens,
    row.cacheWriteInputTokens,
    row.estimatedCostMicrousd.toString(),
    row.latencyMs,
    row.errorCode,
    row.errorText,
    row.createdBy === null ? null : row.createdBy.toString(),
    row.startedAt.toISOString(),
  ];

  const result = await db.query(INSERT_AI_RUN_SQL, values);
  const firstRow = result.rows[0] as { id?: string | number | bigint } | undefined;
  if (!firstRow || firstRow.id === undefined || firstRow.id === null) {
    throw new Error('insertAiRun failed: INSERT INTO tvastar.ai_run did not return an id');
  }
  return BigInt(firstRow.id);
}

export function createDbAiRunLogger(db: QueryableDb): AiRunLogger {
  return {
    insert: (row: AiRunInsertInput) => insertAiRun(db, row),
  };
}

export function inMemoryAiRunLogger(startId = 1n): InMemoryAiRunLogger {
  let nextId = startId;
  const records: AiRunRecord[] = [];

  return {
    get rows(): ReadonlyArray<AiRunRecord> {
      return records;
    },
    async insert(row: AiRunInsertInput): Promise<bigint> {
      validateAiRunRow(row);
      const id = nextId;
      nextId += 1n;
      records.push({
        ...row,
        id,
        recordedAt: new Date(),
      });
      return id;
    },
    clear(): void {
      records.length = 0;
      nextId = startId;
    },
  };
}

// Integer micro-USD cost estimator (A24, E3 — never float; AWS Billing remains authoritative)
// Rates expressed in micro-USD per 1,000,000 tokens (1 USD = 1_000_000 micro-USD).
const TIER_MICROUSD_PER_MILLION = {
  haiku: {
    input: 1_000_000n,
    output: 5_000_000n,
    cacheRead: 100_000n,
    cacheWrite: 1_250_000n,
  },
  sonnet: {
    input: 3_000_000n,
    output: 15_000_000n,
    cacheRead: 300_000n,
    cacheWrite: 3_750_000n,
  },
} as const;

export function estimateCostMicroUsd(
  tier: 'haiku' | 'sonnet',
  usage: {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
  },
): bigint {
  const rates = TIER_MICROUSD_PER_MILLION[tier];
  const input = BigInt(Math.max(0, Math.trunc(usage.inputTokens)));
  const output = BigInt(Math.max(0, Math.trunc(usage.outputTokens)));
  const cacheRead = BigInt(Math.max(0, Math.trunc(usage.cacheReadTokens)));
  const cacheWrite = BigInt(Math.max(0, Math.trunc(usage.cacheWriteTokens)));

  const numerator =
    input * rates.input +
    output * rates.output +
    cacheRead * rates.cacheRead +
    cacheWrite * rates.cacheWrite;

  if (numerator === 0n) {
    return 0n;
  }
  // Round half-up to integer micro-USD
  return (numerator + 500_000n) / 1_000_000n;
}
