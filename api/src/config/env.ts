// rigor: small (leaf worker under repo-root .rigor.md)
import { z } from 'zod';

export const CONFIG_EXIT_CODE = 78 as const;

export type ConfigErrorCode =
  | 'CONFIG_INVALID'
  | 'CONFIG_DEV_AUTH_FORBIDDEN'
  | 'CONFIG_REGION_FORBIDDEN';

export class ConfigError extends Error {
  readonly errCode: ConfigErrorCode;
  readonly exitCode = CONFIG_EXIT_CODE;

  constructor(errCode: ConfigErrorCode, message: string) {
    super(`${errCode}: ${message}`);
    this.name = 'ConfigError';
    this.errCode = errCode;
  }
}

export type TvastarEnvName = 'dev' | 'test' | 'pilot' | 'production';
export type StorageBackend = 'local' | 's3';
export type MailTransport = 'smtp' | 'gmail' | 'ses' | 'dev';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface BootstrapAdminSpec {
  readonly emailCi: string;
  readonly roleCodes: readonly number[];
}

export interface ApiEnv {
  readonly tvastarEnv: TvastarEnvName;
  readonly nodeEnv: string;
  readonly host: string;
  readonly port: number;
  readonly gitSha: string;
  readonly authOrigin: string;
  readonly isHttpsOrigin: boolean;
  readonly databaseUrl: string;
  readonly pgSslMode: string | undefined;
  readonly pgSslRootCert: string | undefined;
  readonly expectedMinMigration: number;
  readonly enableDevAuth: boolean;
  readonly googleWebClientId: string;
  readonly googleWebClientSecret: string;
  readonly googleAndroidClientId: string;
  readonly googleIosClientId: string;
  readonly allowedDomains: readonly string[];
  readonly otpPepper: string;
  readonly csrfSecret: string;
  readonly csrfSecretPrev: string | null;
  readonly bootstrapAdminEmail: string | null;
  readonly bootstrapAdmins: readonly BootstrapAdminSpec[];
  readonly storageBackend: StorageBackend;
  readonly localStorageDir: string;
  readonly awsRegion: string;
  readonly s3Bucket: string;
  readonly s3Prefix: string;
  readonly mailTransport: MailTransport;
  readonly mailFrom: string;
  readonly mailCredentialsJson: string | null;
  readonly logLevel: LogLevel;
}

export interface ParseApiEnvOptions {
  readonly exitOnError?: boolean;
  readonly logger?: (payload: Record<string, unknown>) => void;
}

const DEFAULT_DEV_DATABASE_URL =
  'postgres://tvastar_app:dev_app_password@127.0.0.1:5432/tvastar_dev';
const DEFAULT_DEV_ORIGIN = 'http://localhost:3001';
const DEFAULT_DEV_OTP_PEPPER = '0'.repeat(64);
const DEFAULT_DEV_CSRF_SEED = 'f'.repeat(64);
const DEFAULT_ALLOWED_DOMAINS_CSV = 'tvastar.invalid,ops.example.invalid';
const HEX_64_RE = /^[0-9a-f]{64,}$/i;
const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const RawEnvSchema = z.object({
  TVASTAR_ENV: z.enum(['dev', 'test', 'pilot', 'production']).default('dev'),
  NODE_ENV: z.string().trim().min(1).default('development'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  GIT_SHA: z.string().trim().min(1).default('dev-local'),
  TVASTAR_AUTH_ORIGIN: z.string().trim().optional(),
  APP_ORIGIN: z.string().trim().optional(),
  DATABASE_URL: z.string().trim().optional(),
  PGSSLMODE: z.string().trim().optional(),
  PGSSLROOTCERT: z.string().trim().optional(),
  EXPECTED_MIN_MIGRATION: z.coerce.number().int().min(1).default(1),
  TVASTAR_ENABLE_DEV_AUTH: z.string().trim().optional(),
  TVASTAR_GOOGLE_WEB_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_WEB_CLIENT_ID: z.string().trim().optional(),
  TVASTAR_GOOGLE_WEB_CLIENT_SECRET: z.string().trim().optional(),
  GOOGLE_WEB_CLIENT_SECRET: z.string().trim().optional(),
  TVASTAR_GOOGLE_ANDROID_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_ANDROID_CLIENT_ID: z.string().trim().optional(),
  TVASTAR_GOOGLE_IOS_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_IOS_CLIENT_ID: z.string().trim().optional(),
  AUTH_ALLOWED_DOMAINS: z.string().trim().optional(),
  TVASTAR_OTP_PEPPER: z.string().trim().optional(),
  TVASTAR_CSRF_SECRET: z.string().trim().optional(),
  SESSION_SIGNING_SECRET: z.string().trim().optional(),
  TVASTAR_CSRF_SECRET_PREV: z.string().trim().optional(),
  SESSION_SIGNING_SECRET_PREV: z.string().trim().optional(),
  TVASTAR_BOOTSTRAP_ADMIN_EMAIL: z.string().trim().optional(),
  STORAGE_BACKEND: z.enum(['local', 's3']).optional(),
  LOCAL_STORAGE_DIR: z.string().trim().min(1).default('./.local-storage'),
  AWS_REGION: z.string().trim().min(1).default('ap-south-1'),
  S3_BUCKET: z.string().trim().min(1).default('example-ops-bucket'),
  S3_PREFIX: z.string().trim().min(1).default('tvastar/'),
  MAIL_TRANSPORT: z.enum(['smtp', 'gmail', 'ses', 'dev']).optional(),
  MAIL_FROM: z.string().trim().min(1).default('noreply@tvastar.invalid'),
  MAIL_CREDENTIALS_JSON: z.string().trim().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
});

function parseBooleanFlag(raw: string | undefined, defaultValue: boolean): boolean {
  if (raw === undefined || raw === '') return defaultValue;
  const lowered = raw.toLowerCase();
  if (lowered === 'true' || lowered === '1') return true;
  if (lowered === 'false' || lowered === '0') return false;
  throw new ConfigError('CONFIG_INVALID', `Invalid boolean env value: "${raw}"`);
}

function validateOrigin(rawOrigin: string, requireHttps: boolean): string {
  let parsed: URL;
  try {
    parsed = new URL(rawOrigin);
  } catch {
    throw new ConfigError('CONFIG_INVALID', `TVASTAR_AUTH_ORIGIN is not a valid URL: "${rawOrigin}"`);
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new ConfigError('CONFIG_INVALID', 'TVASTAR_AUTH_ORIGIN must not contain credentials');
  }
  if (parsed.origin !== rawOrigin) {
    throw new ConfigError(
      'CONFIG_INVALID',
      'TVASTAR_AUTH_ORIGIN must be an exact origin with no trailing slash, path, or query',
    );
  }
  if (requireHttps && parsed.protocol !== 'https:') {
    throw new ConfigError('CONFIG_INVALID', 'TVASTAR_AUTH_ORIGIN must use https:// in pilot/production');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ConfigError('CONFIG_INVALID', 'TVASTAR_AUTH_ORIGIN must use http:// or https://');
  }
  return rawOrigin;
}

function parseAllowedDomains(csv: string): readonly string[] {
  const parts = csv
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
  if (parts.length === 0) {
    throw new ConfigError('CONFIG_INVALID', 'AUTH_ALLOWED_DOMAINS must contain at least one domain');
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const domain of parts) {
    if (!DOMAIN_RE.test(domain)) {
      throw new ConfigError('CONFIG_INVALID', `Invalid domain in AUTH_ALLOWED_DOMAINS: "${domain}"`);
    }
    if (!seen.has(domain)) {
      seen.add(domain);
      unique.push(domain);
    }
  }
  return Object.freeze(unique);
}

function firstNonEmpty(...values: ReadonlyArray<string | undefined>): string | undefined {
  for (const v of values) {
    if (v !== undefined && v.trim() !== '') return v.trim();
  }
  return undefined;
}

function handleFailure(err: ConfigError, options?: ParseApiEnvOptions): never {
  options?.logger?.({
    err_code: err.errCode,
    exit_code: err.exitCode,
    message: err.message,
  });
  if (options?.exitOnError === true) {
    process.exit(err.exitCode);
  }
  throw err;
}

export function parseApiEnv(
  rawEnv: NodeJS.ProcessEnv = process.env,
  options?: ParseApiEnvOptions,
): ApiEnv {
  try {
    const parsed = RawEnvSchema.safeParse(rawEnv);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
        .join('; ');
      throw new ConfigError('CONFIG_INVALID', detail);
    }

    const v = parsed.data;
    const isProdLike = v.TVASTAR_ENV === 'pilot' || v.TVASTAR_ENV === 'production';

    const rawOrigin = firstNonEmpty(
      v.TVASTAR_AUTH_ORIGIN,
      v.APP_ORIGIN,
      isProdLike ? undefined : DEFAULT_DEV_ORIGIN,
    );
    if (rawOrigin === undefined) {
      throw new ConfigError('CONFIG_INVALID', 'TVASTAR_AUTH_ORIGIN is required in pilot/production');
    }
    const authOrigin = validateOrigin(rawOrigin, isProdLike);

    // Hard guard (17-repo-build-deploy §5.3, 13-auth §2.3, 20-shared §1.3):
    // Never allow dev auth in pilot/production, when NODE_ENV=production, or against ops.example.org.
    const enableDevAuth = parseBooleanFlag(v.TVASTAR_ENABLE_DEV_AUTH, false);
    if (
      enableDevAuth &&
      (isProdLike ||
        v.NODE_ENV.toLowerCase() === 'production' ||
        authOrigin.toLowerCase().includes('ops.example.org'))
    ) {
      throw new ConfigError(
        'CONFIG_DEV_AUTH_FORBIDDEN',
        `TVASTAR_ENABLE_DEV_AUTH=true is forbidden when TVASTAR_ENV=${v.TVASTAR_ENV}, NODE_ENV=${v.NODE_ENV}, or origin=${authOrigin}`,
      );
    }

    // India residency lock (DM-W419)
    if (isProdLike && v.AWS_REGION !== 'ap-south-1') {
      throw new ConfigError(
        'CONFIG_REGION_FORBIDDEN',
        `AWS_REGION must be ap-south-1 in ${v.TVASTAR_ENV} (got "${v.AWS_REGION}")`,
      );
    }

    const databaseUrl = firstNonEmpty(
      v.DATABASE_URL,
      isProdLike ? undefined : DEFAULT_DEV_DATABASE_URL,
    );
    if (databaseUrl === undefined) {
      throw new ConfigError('CONFIG_INVALID', 'DATABASE_URL is required in pilot/production');
    }
    try {
      const dbUri = new URL(databaseUrl);
      if (dbUri.protocol !== 'postgres:' && dbUri.protocol !== 'postgresql:') {
        throw new Error('bad protocol');
      }
    } catch {
      throw new ConfigError('CONFIG_INVALID', 'DATABASE_URL must be a valid postgres:// URI');
    }

    const googleWebClientId = firstNonEmpty(
      v.TVASTAR_GOOGLE_WEB_CLIENT_ID,
      v.GOOGLE_WEB_CLIENT_ID,
      isProdLike ? undefined : 'dev-google-web-client-id',
    );
    const googleWebClientSecret = firstNonEmpty(
      v.TVASTAR_GOOGLE_WEB_CLIENT_SECRET,
      v.GOOGLE_WEB_CLIENT_SECRET,
      isProdLike ? undefined : 'dev-google-web-client-secret',
    );
    // DM-W461 retired the separate Android/iOS native app; only Web Google OAuth client ID & secret are required in pilot/prod
    const googleAndroidClientId =
      firstNonEmpty(
        v.TVASTAR_GOOGLE_ANDROID_CLIENT_ID,
        v.GOOGLE_ANDROID_CLIENT_ID,
        isProdLike ? undefined : 'dev-google-android-client-id',
      ) ?? '';
    const googleIosClientId =
      firstNonEmpty(
        v.TVASTAR_GOOGLE_IOS_CLIENT_ID,
        v.GOOGLE_IOS_CLIENT_ID,
        isProdLike ? undefined : 'dev-google-ios-client-id',
      ) ?? '';
    if (googleWebClientId === undefined || googleWebClientSecret === undefined) {
      throw new ConfigError(
        'CONFIG_INVALID',
        'GOOGLE_WEB_CLIENT_ID and GOOGLE_WEB_CLIENT_SECRET are required in pilot/production',
      );
    }

    const allowedDomainsCsv = firstNonEmpty(
      v.AUTH_ALLOWED_DOMAINS,
      isProdLike ? undefined : DEFAULT_ALLOWED_DOMAINS_CSV,
    );
    if (allowedDomainsCsv === undefined) {
      throw new ConfigError('CONFIG_INVALID', 'AUTH_ALLOWED_DOMAINS is required in pilot/production');
    }
    const allowedDomains = parseAllowedDomains(allowedDomainsCsv);

    const otpPepper = firstNonEmpty(
      v.TVASTAR_OTP_PEPPER,
      isProdLike ? undefined : DEFAULT_DEV_OTP_PEPPER,
    );
    if (otpPepper === undefined) {
      throw new ConfigError('CONFIG_INVALID', 'TVASTAR_OTP_PEPPER is required in pilot/production');
    }
    if (isProdLike && !HEX_64_RE.test(otpPepper)) {
      throw new ConfigError(
        'CONFIG_INVALID',
        'TVASTAR_OTP_PEPPER must be at least 32 bytes (64 hex chars) in pilot/production',
      );
    }

    const csrfSecret = firstNonEmpty(
      v.TVASTAR_CSRF_SECRET,
      v.SESSION_SIGNING_SECRET,
      isProdLike ? undefined : DEFAULT_DEV_CSRF_SEED,
    );
    if (csrfSecret === undefined) {
      throw new ConfigError('CONFIG_INVALID', 'TVASTAR_CSRF_SECRET is required in pilot/production');
    }
    if (isProdLike && !HEX_64_RE.test(csrfSecret)) {
      throw new ConfigError(
        'CONFIG_INVALID',
        'TVASTAR_CSRF_SECRET must be at least 32 bytes (64 hex chars) in pilot/production',
      );
    }

    const csrfSecretPrev =
      firstNonEmpty(v.TVASTAR_CSRF_SECRET_PREV, v.SESSION_SIGNING_SECRET_PREV) ?? null;
    if (csrfSecretPrev !== null && isProdLike && !HEX_64_RE.test(csrfSecretPrev)) {
      throw new ConfigError(
        'CONFIG_INVALID',
        'TVASTAR_CSRF_SECRET_PREV must be at least 32 bytes (64 hex chars) when set',
      );
    }

    const storageBackend: StorageBackend = v.STORAGE_BACKEND ?? (isProdLike ? 's3' : 'local');
    if (isProdLike && storageBackend !== 's3') {
      throw new ConfigError('CONFIG_INVALID', 'STORAGE_BACKEND must be s3 in pilot/production');
    }

    const mailTransport: MailTransport = v.MAIL_TRANSPORT ?? (isProdLike ? 'smtp' : 'dev');
    const mailCredentialsJson = firstNonEmpty(v.MAIL_CREDENTIALS_JSON) ?? null;
    const logLevel: LogLevel = v.LOG_LEVEL ?? (isProdLike ? 'info' : 'debug');

    const rawBootstrapCsv = firstNonEmpty(v.TVASTAR_BOOTSTRAP_ADMIN_EMAIL) ?? '';
    const bootstrapAdmins: BootstrapAdminSpec[] = [];
    for (const token of rawBootstrapCsv.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [rawEmail, rawRoles] = token.split(':');
      const emailCi = (rawEmail ?? '').trim().toLowerCase();
      if (!emailCi || !emailCi.includes('@')) continue;
      const parsedRoles = (rawRoles ?? '9020')
        .split('+')
        .map((r) => Number(r.trim()))
        .filter((n) => Number.isInteger(n) && n >= 9001 && n <= 9099);
      const roleCodes = parsedRoles.length > 0 ? [...new Set([9020, ...parsedRoles])] : [9020];
      bootstrapAdmins.push(Object.freeze({ emailCi, roleCodes: Object.freeze(roleCodes) }));
    }
    const bootstrapAdminEmail = bootstrapAdmins[0]?.emailCi ?? null;

    return Object.freeze({
      tvastarEnv: v.TVASTAR_ENV,
      nodeEnv: v.NODE_ENV,
      host: v.HOST,
      port: v.PORT,
      gitSha: v.GIT_SHA,
      authOrigin,
      isHttpsOrigin: authOrigin.startsWith('https://'),
      databaseUrl,
      pgSslMode: firstNonEmpty(v.PGSSLMODE),
      pgSslRootCert: firstNonEmpty(v.PGSSLROOTCERT),
      expectedMinMigration: v.EXPECTED_MIN_MIGRATION,
      enableDevAuth,
      googleWebClientId,
      googleWebClientSecret,
      googleAndroidClientId,
      googleIosClientId,
      allowedDomains,
      otpPepper,
      csrfSecret,
      csrfSecretPrev,
      bootstrapAdminEmail,
      bootstrapAdmins: Object.freeze(bootstrapAdmins),
      storageBackend,
      localStorageDir: v.LOCAL_STORAGE_DIR,
      awsRegion: v.AWS_REGION,
      s3Bucket: v.S3_BUCKET,
      s3Prefix: v.S3_PREFIX,
      mailTransport,
      mailFrom: v.MAIL_FROM,
      mailCredentialsJson,
      logLevel,
    });
  } catch (err) {
    if (err instanceof ConfigError) {
      return handleFailure(err, options);
    }
    return handleFailure(
      new ConfigError('CONFIG_INVALID', err instanceof Error ? err.message : String(err)),
      options,
    );
  }
}
