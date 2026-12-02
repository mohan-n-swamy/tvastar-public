// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/config.ts
// Typed environment parser for @tvastar/worker (14-worker-and-clocks.md §1.2, 17-repo-build-deploy.md §5).
// Fails fast with exit code 78 on missing/invalid config, dev-auth in pilot/prod, or S3 prefix drift.

import { z } from 'zod';

export const WORKER_CONFIG_EXIT_CODE = 78 as const;
export const REQUIRED_S3_PREFIX = 'tvastar/' as const;
export const INDIA_AWS_REGION = 'ap-south-1' as const;

export type WorkerRelease = 'R1' | 'R2' | 'R3';
export type TvastarEnvName = 'dev' | 'test' | 'pilot' | 'production';
export type StorageBackend = 'local' | 's3';
export type MailProvider = 'gmail' | 'smtp' | 'ses' | 'dev';
export type FinanceTrackerMode = 'manual' | 'google_sheets' | 'webhook';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type WorkerConfigErrorCode =
  | 'CONFIG_INVALID'
  | 'ERR_DEV_AUTH_FORBIDDEN_IN_PROD'
  | 'ERR_DEV_NOTIFY_FORBIDDEN_IN_PROD'
  | 'ERR_S3_PREFIX_VIOLATION'
  | 'CONFIG_REGION_FORBIDDEN';

export class WorkerConfigError extends Error {
  readonly errCode: WorkerConfigErrorCode;
  readonly exitCode = WORKER_CONFIG_EXIT_CODE;

  constructor(errCode: WorkerConfigErrorCode, message: string) {
    super(`${errCode}: ${message}`);
    this.name = 'WorkerConfigError';
    this.errCode = errCode;
  }
}

export interface WorkerFeatureFlags {
  readonly ch6AiBillCheckR2: boolean;
  readonly ch5DesignCheckR3: boolean;
  readonly ch6StoreReviewR3: boolean;
}

export interface Job15AiAdvisoryFlags {
  readonly enableR1HandoverDrafts: boolean;
  readonly enableR2BillCheck: boolean;
  readonly enableR3DesignCheck: boolean;
  readonly enableR3StoreReview: boolean;
}

export interface WorkerEnv {
  readonly tvastarEnv: TvastarEnvName;
  readonly nodeEnv: string;
  readonly host: string;
  readonly healthPort: number;
  readonly gitSha: string;
  readonly databaseUrl: string;
  readonly pgSslMode: string | undefined;
  readonly pgSslRootCert: string | undefined;
  readonly expectedMinMigration: number;
  readonly appBaseUrl: string;
  readonly enabledReleases: ReadonlySet<WorkerRelease>;
  readonly featureFlags: WorkerFeatureFlags;
  readonly FEATURE_CH6_AI_BILL_CHECK_R2: boolean;
  readonly FEATURE_CH5_DESIGN_CHECK_R3: boolean;
  readonly FEATURE_CH6_STORE_REVIEW_R3: boolean;
  readonly enableDevAuth: boolean;
  readonly enableDevNotify: boolean;
  readonly awsRegion: string;
  readonly s3Bucket: string;
  readonly s3Prefix: typeof REQUIRED_S3_PREFIX;
  readonly storageBackend: StorageBackend;
  readonly localStorageDir: string;
  readonly slackBotToken: string | null;
  readonly expoAccessToken: string | null;
  readonly mailProvider: MailProvider;
  readonly mailFromAddress: string;
  readonly mailCredentialsJson: string | null;
  readonly financeTrackerMode: FinanceTrackerMode;
  readonly financeTrackerConfigJson: string | null;
  readonly logLevel: LogLevel;
}

/**
 * Resolves the four injected Job 15 (`ai_advisory_worker`) sub-poll booleans once from
 * `WORKER_ENABLED_RELEASES` and the E22 feature flags (`14-worker-and-clocks.md` §4.15).
 */
export function resolveJob15AiAdvisoryFlags(
  env: Pick<WorkerEnv, 'enabledReleases' | 'featureFlags'>,
): Job15AiAdvisoryFlags {
  return Object.freeze({
    enableR1HandoverDrafts: env.enabledReleases.has('R1'),
    enableR2BillCheck:
      env.enabledReleases.has('R2') && env.featureFlags.ch6AiBillCheckR2 === true,
    enableR3DesignCheck:
      env.enabledReleases.has('R3') && env.featureFlags.ch5DesignCheckR3 === true,
    enableR3StoreReview:
      env.enabledReleases.has('R3') && env.featureFlags.ch6StoreReviewR3 === true,
  });
}

export interface ParseWorkerEnvOptions {
  readonly exitOnError?: boolean;
  readonly logger?: (payload: Record<string, unknown>) => void;
}

const DEFAULT_DEV_DATABASE_URL =
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_dev';
const DEFAULT_DEV_APP_BASE_URL = 'http://127.0.0.1:5173';
const VALID_RELEASES = new Set<WorkerRelease>(['R1', 'R2', 'R3']);

const RawWorkerEnvSchema = z.object({
  TVASTAR_ENV: z.enum(['dev', 'test', 'pilot', 'production']).default('dev'),
  NODE_ENV: z.string().trim().min(1).default('development'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  WORKER_HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(3002),
  GIT_SHA: z.string().trim().min(1).default('dev-local'),
  DATABASE_URL: z.string().trim().optional(),
  PGSSLMODE: z.string().trim().optional(),
  PGSSLROOTCERT: z.string().trim().optional(),
  EXPECTED_MIN_MIGRATION: z.coerce.number().int().min(1).default(1),
  APP_BASE_URL: z.string().trim().optional(),
  APP_ORIGIN: z.string().trim().optional(),
  WORKER_ENABLED_RELEASES: z.string().trim().optional(),
  FEATURE_CH6_AI_BILL_CHECK_R2: z.string().trim().optional(),
  FEATURE_CH5_DESIGN_CHECK_R3: z.string().trim().optional(),
  FEATURE_CH6_STORE_REVIEW_R3: z.string().trim().optional(),
  TVASTAR_ENABLE_DEV_AUTH: z.string().trim().optional(),
  TVASTAR_ENABLE_DEV_NOTIFY: z.string().trim().optional(),
  AWS_REGION: z.string().trim().min(1).default(INDIA_AWS_REGION),
  S3_BUCKET: z.string().trim().min(1).default('example-ops-bucket'),
  S3_PREFIX: z.string().trim().default(REQUIRED_S3_PREFIX),
  STORAGE_BACKEND: z.enum(['local', 's3']).optional(),
  LOCAL_STORAGE_DIR: z.string().trim().min(1).default('./.local-storage'),
  SLACK_BOT_TOKEN: z.string().trim().optional(),
  EXPO_ACCESS_TOKEN: z.string().trim().optional(),
  MAIL_PROVIDER: z.enum(['gmail', 'smtp', 'ses', 'dev']).optional(),
  MAIL_TRANSPORT: z.enum(['gmail', 'smtp', 'ses', 'dev']).optional(),
  MAIL_FROM_ADDRESS: z.string().trim().optional(),
  MAIL_FROM: z.string().trim().optional(),
  MAIL_CREDENTIALS_JSON: z.string().trim().optional(),
  FINANCE_TRACKER_MODE: z.enum(['manual', 'google_sheets', 'webhook']).default('manual'),
  FINANCE_TRACKER_CONFIG_JSON: z.string().trim().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
});

function firstNonEmpty(...values: ReadonlyArray<string | undefined>): string | undefined {
  for (const value of values) {
    if (value !== undefined && value.trim() !== '') {
      return value.trim();
    }
  }
  return undefined;
}

function parseBooleanFlag(raw: string | undefined, defaultValue: boolean, name: string): boolean {
  if (raw === undefined || raw === '') return defaultValue;
  const lowered = raw.toLowerCase();
  if (lowered === 'true' || lowered === '1') return true;
  if (lowered === 'false' || lowered === '0') return false;
  throw new WorkerConfigError('CONFIG_INVALID', `Invalid boolean value for ${name}: "${raw}"`);
}

export function parseWorkerReleases(rawCsv?: string): ReadonlySet<WorkerRelease> {
  const input = rawCsv === undefined || rawCsv.trim() === '' ? 'R1' : rawCsv.trim();
  const tokens = input
    .split(',')
    .map((part) => part.trim().toUpperCase())
    .filter((part) => part.length > 0);

  if (tokens.length === 0) {
    throw new WorkerConfigError(
      'CONFIG_INVALID',
      'WORKER_ENABLED_RELEASES must include at least one release (R1, R2, or R3).',
    );
  }

  const releases = new Set<WorkerRelease>();
  for (const token of tokens) {
    if (!VALID_RELEASES.has(token as WorkerRelease)) {
      throw new WorkerConfigError(
        'CONFIG_INVALID',
        `Unsupported release "${token}" in WORKER_ENABLED_RELEASES (allowed: R1, R2, R3).`,
      );
    }
    releases.add(token as WorkerRelease);
  }
  return releases;
}

function validateOriginUrl(rawUrl: string, requireHttps: boolean): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new WorkerConfigError('CONFIG_INVALID', `APP_BASE_URL is not a valid URL: "${rawUrl}"`);
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new WorkerConfigError('CONFIG_INVALID', 'APP_BASE_URL must not contain credentials.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new WorkerConfigError('CONFIG_INVALID', 'APP_BASE_URL must use http:// or https://.');
  }
  if (requireHttps && parsed.protocol !== 'https:') {
    throw new WorkerConfigError(
      'CONFIG_INVALID',
      'APP_BASE_URL must use https:// in pilot and production.',
    );
  }
  if (parsed.pathname !== '/' || parsed.search !== '' || parsed.hash !== '') {
    throw new WorkerConfigError(
      'CONFIG_INVALID',
      'APP_BASE_URL must be an origin with path / and no query or fragment.',
    );
  }
  return parsed.origin;
}

function handleFailure(err: WorkerConfigError, options?: ParseWorkerEnvOptions): never {
  options?.logger?.({
    level: 'error',
    service: 'worker',
    err_code: err.errCode,
    exit_code: err.exitCode,
    message: err.message,
  });
  if (options?.exitOnError === true) {
    process.exit(err.exitCode);
  }
  throw err;
}

export function parseWorkerEnv(
  rawEnv: NodeJS.ProcessEnv = process.env,
  options?: ParseWorkerEnvOptions,
): WorkerEnv {
  try {
    const parsed = RawWorkerEnvSchema.safeParse(rawEnv);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
        .join('; ');
      throw new WorkerConfigError('CONFIG_INVALID', detail);
    }

    const v = parsed.data;
    const isProdLike = v.TVASTAR_ENV === 'pilot' || v.TVASTAR_ENV === 'production';

    const rawAppBaseUrl = firstNonEmpty(
      v.APP_BASE_URL,
      v.APP_ORIGIN,
      isProdLike ? undefined : DEFAULT_DEV_APP_BASE_URL,
    );
    if (rawAppBaseUrl === undefined) {
      throw new WorkerConfigError('CONFIG_INVALID', 'APP_BASE_URL is required in pilot/production.');
    }
    const appBaseUrl = validateOriginUrl(rawAppBaseUrl, isProdLike);

    // Hard guard: refuse TVASTAR_ENABLE_DEV_AUTH=true in pilot/production with exit 78.
    const enableDevAuth = parseBooleanFlag(
      v.TVASTAR_ENABLE_DEV_AUTH,
      false,
      'TVASTAR_ENABLE_DEV_AUTH',
    );
    if (
      enableDevAuth &&
      (isProdLike ||
        v.NODE_ENV.toLowerCase() === 'production' ||
        appBaseUrl.toLowerCase().includes('ops.example.org'))
    ) {
      throw new WorkerConfigError(
        'ERR_DEV_AUTH_FORBIDDEN_IN_PROD',
        `TVASTAR_ENABLE_DEV_AUTH=true is forbidden when TVASTAR_ENV=${v.TVASTAR_ENV}, NODE_ENV=${v.NODE_ENV}, or APP_BASE_URL=${appBaseUrl}`,
      );
    }

    // Hard guard: refuse TVASTAR_ENABLE_DEV_NOTIFY=true in pilot/production with exit 78.
    const enableDevNotify = parseBooleanFlag(
      v.TVASTAR_ENABLE_DEV_NOTIFY,
      false,
      'TVASTAR_ENABLE_DEV_NOTIFY',
    );
    if (enableDevNotify && isProdLike) {
      throw new WorkerConfigError(
        'ERR_DEV_NOTIFY_FORBIDDEN_IN_PROD',
        `TVASTAR_ENABLE_DEV_NOTIFY=true is forbidden in ${v.TVASTAR_ENV}.`,
      );
    }

    // India residency lock (DM-W419)
    if (isProdLike && v.AWS_REGION !== INDIA_AWS_REGION) {
      throw new WorkerConfigError(
        'CONFIG_REGION_FORBIDDEN',
        `AWS_REGION must be "${INDIA_AWS_REGION}" in ${v.TVASTAR_ENV} (got "${v.AWS_REGION}").`,
      );
    }

    // Strict S3 prefix lock (14-worker §1.2, 15-files §3.6, DevOps 26 Nov)
    if (v.S3_PREFIX !== REQUIRED_S3_PREFIX) {
      throw new WorkerConfigError(
        'ERR_S3_PREFIX_VIOLATION',
        `S3_PREFIX must be strictly "${REQUIRED_S3_PREFIX}" (got "${v.S3_PREFIX}").`,
      );
    }

    const databaseUrl = firstNonEmpty(
      v.DATABASE_URL,
      isProdLike ? undefined : DEFAULT_DEV_DATABASE_URL,
    );
    if (databaseUrl === undefined) {
      throw new WorkerConfigError('CONFIG_INVALID', 'DATABASE_URL is required in pilot/production.');
    }
    try {
      const dbUri = new URL(databaseUrl);
      if (dbUri.protocol !== 'postgres:' && dbUri.protocol !== 'postgresql:') {
        throw new Error('bad protocol');
      }
    } catch {
      throw new WorkerConfigError('CONFIG_INVALID', 'DATABASE_URL must be a valid postgres:// URI.');
    }

    const enabledReleases = parseWorkerReleases(v.WORKER_ENABLED_RELEASES);

    const featureFlags: WorkerFeatureFlags = Object.freeze({
      ch6AiBillCheckR2: parseBooleanFlag(
        v.FEATURE_CH6_AI_BILL_CHECK_R2,
        false,
        'FEATURE_CH6_AI_BILL_CHECK_R2',
      ),
      ch5DesignCheckR3: parseBooleanFlag(
        v.FEATURE_CH5_DESIGN_CHECK_R3,
        false,
        'FEATURE_CH5_DESIGN_CHECK_R3',
      ),
      ch6StoreReviewR3: parseBooleanFlag(
        v.FEATURE_CH6_STORE_REVIEW_R3,
        false,
        'FEATURE_CH6_STORE_REVIEW_R3',
      ),
    });

    const storageBackend: StorageBackend = v.STORAGE_BACKEND ?? (isProdLike ? 's3' : 'local');
    if (isProdLike && storageBackend !== 's3') {
      throw new WorkerConfigError('CONFIG_INVALID', 'STORAGE_BACKEND must be s3 in pilot/production.');
    }

    const slackBotToken = firstNonEmpty(v.SLACK_BOT_TOKEN) ?? null;
    const expoAccessToken = firstNonEmpty(v.EXPO_ACCESS_TOKEN) ?? null;
    const mailProvider: MailProvider =
      v.MAIL_PROVIDER ?? v.MAIL_TRANSPORT ?? (isProdLike ? 'smtp' : 'dev');
    const mailFromAddress =
      firstNonEmpty(v.MAIL_FROM_ADDRESS, v.MAIL_FROM) ?? 'noreply@tvastar.invalid';
    const mailCredentialsJson = firstNonEmpty(v.MAIL_CREDENTIALS_JSON) ?? null;

    if (isProdLike) {
      if (slackBotToken === null) {
        throw new WorkerConfigError('CONFIG_INVALID', 'SLACK_BOT_TOKEN is required in pilot/production.');
      }
      if (mailProvider === 'dev') {
        throw new WorkerConfigError(
          'ERR_DEV_NOTIFY_FORBIDDEN_IN_PROD',
          `MAIL_PROVIDER="dev" is forbidden in ${v.TVASTAR_ENV}.`,
        );
      }
      if (v.GIT_SHA === 'dev-local') {
        throw new WorkerConfigError('CONFIG_INVALID', 'GIT_SHA is required in pilot/production.');
      }
    }

    const financeTrackerConfigJson = firstNonEmpty(v.FINANCE_TRACKER_CONFIG_JSON) ?? null;
    if (v.FINANCE_TRACKER_MODE !== 'manual' && financeTrackerConfigJson === null) {
      throw new WorkerConfigError(
        'CONFIG_INVALID',
        `FINANCE_TRACKER_CONFIG_JSON is required when FINANCE_TRACKER_MODE="${v.FINANCE_TRACKER_MODE}".`,
      );
    }

    const logLevel: LogLevel = v.LOG_LEVEL ?? (isProdLike ? 'info' : 'debug');

    return Object.freeze({
      tvastarEnv: v.TVASTAR_ENV,
      nodeEnv: v.NODE_ENV,
      host: v.HOST,
      healthPort: v.WORKER_HEALTH_PORT,
      gitSha: v.GIT_SHA,
      databaseUrl,
      pgSslMode: firstNonEmpty(v.PGSSLMODE),
      pgSslRootCert: firstNonEmpty(v.PGSSLROOTCERT),
      expectedMinMigration: v.EXPECTED_MIN_MIGRATION,
      appBaseUrl,
      enabledReleases,
      featureFlags,
      FEATURE_CH6_AI_BILL_CHECK_R2: featureFlags.ch6AiBillCheckR2,
      FEATURE_CH5_DESIGN_CHECK_R3: featureFlags.ch5DesignCheckR3,
      FEATURE_CH6_STORE_REVIEW_R3: featureFlags.ch6StoreReviewR3,
      enableDevAuth,
      enableDevNotify,
      awsRegion: v.AWS_REGION,
      s3Bucket: v.S3_BUCKET,
      s3Prefix: REQUIRED_S3_PREFIX,
      storageBackend,
      localStorageDir: v.LOCAL_STORAGE_DIR,
      slackBotToken,
      expoAccessToken,
      mailProvider,
      mailFromAddress,
      mailCredentialsJson,
      financeTrackerMode: v.FINANCE_TRACKER_MODE,
      financeTrackerConfigJson,
      logLevel,
    });
  } catch (err) {
    if (err instanceof WorkerConfigError) {
      return handleFailure(err, options);
    }
    return handleFailure(
      new WorkerConfigError('CONFIG_INVALID', err instanceof Error ? err.message : String(err)),
      options,
    );
  }
}
