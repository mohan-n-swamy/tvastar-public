// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
import { readFileSync } from 'node:fs';
import {
  Pool,
  type PoolClient,
  type PoolConfig,
  type QueryConfig,
  type QueryConfigValues,
  type QueryResult,
  type QueryResultRow,
} from 'pg';
import {
  type DatabaseSafetyEnv,
  enforceDatabaseSafetyIfRequired,
} from './database-safety.js';

export interface Queryable {
  query<R extends QueryResultRow = QueryResultRow, I = unknown[]>(
    queryTextOrConfig: string | QueryConfig<I>,
    values?: QueryConfigValues<I>,
  ): Promise<QueryResult<R>>;
}

export interface PoolLike extends Queryable {
  connect(): Promise<PoolClient>;
}

export type PgSslMode =
  | 'disable'
  | 'allow'
  | 'prefer'
  | 'require'
  | 'verify-ca'
  | 'verify-full';

export interface DbPoolEnv extends DatabaseSafetyEnv {
  readonly PGSSLMODE?: string;
  readonly PGSSLROOTCERT?: string;
}

export interface DbPoolConfig {
  readonly connectionString: string;
  readonly max?: number;
  readonly idleTimeoutMillis?: number;
  readonly connectionTimeoutMillis?: number;
  readonly statementTimeoutMs?: number;
  readonly keepAlive?: boolean;
  readonly keepAliveInitialDelayMillis?: number;
  readonly applicationName?: string;
  readonly sslMode?: string;
  readonly sslRootCertPath?: string;
  readonly env?: DbPoolEnv;
  readonly argv?: readonly string[];
  readonly enforceTestDbGuard?: boolean;
}

export const SCHEMA_BEHIND_EXIT_CODE = 78 as const;

export interface SchemaBehindLogPayload {
  readonly err_code: 'SCHEMA_BEHIND';
  readonly max_num: number;
  readonly expected: number;
}

export class SchemaBehindError extends Error {
  readonly errCode = 'SCHEMA_BEHIND' as const;
  readonly code = SCHEMA_BEHIND_EXIT_CODE;
  readonly exitCode = SCHEMA_BEHIND_EXIT_CODE;
  readonly maxNum: number;
  readonly expected: number;

  constructor(maxNum: number, expected: number) {
    super(
      `SCHEMA_BEHIND: database migration level ${maxNum} is behind required minimum ${expected} (D14)`,
    );
    this.name = 'SchemaBehindError';
    this.maxNum = maxNum;
    this.expected = expected;
  }
}

export interface AssertSchemaVersionOptions {
  readonly exitOnBehind?: boolean;
  readonly logger?: (payload: SchemaBehindLogPayload) => void;
}

function readSslModeFromUrl(connectionString: string): string | undefined {
  try {
    const parsed = new URL(connectionString);
    return parsed.searchParams.get('sslmode') ?? undefined;
  } catch {
    return undefined;
  }
}

export function resolvePgSslConfig(
  connectionString: string,
  explicitSslMode?: string,
  sslRootCertPath?: string,
): PoolConfig['ssl'] {
  const rawMode = (explicitSslMode ?? readSslModeFromUrl(connectionString) ?? '')
    .trim()
    .toLowerCase();

  if (rawMode === '' || rawMode === 'disable' || rawMode === 'allow' || rawMode === 'prefer') {
    return undefined;
  }

  if (rawMode === 'require') {
    return { rejectUnauthorized: false };
  }

  if (rawMode === 'verify-ca' || rawMode === 'verify-full') {
    if (sslRootCertPath && sslRootCertPath.trim() !== '') {
      return {
        rejectUnauthorized: true,
        ca: readFileSync(sslRootCertPath, 'utf8'),
      };
    }
    return { rejectUnauthorized: true };
  }

  throw new Error(`Unsupported PGSSLMODE value: "${rawMode}"`);
}

export function createDbPool(config: DbPoolConfig): Pool {
  const env: DbPoolEnv = config.env ?? process.env;
  const argv: readonly string[] = config.argv ?? process.argv;

  if (config.enforceTestDbGuard !== false) {
    enforceDatabaseSafetyIfRequired(config.connectionString, env, argv);
  }

  const max = config.max ?? 10;
  if (!Number.isInteger(max) || max < 1) {
    throw new Error(`Invalid pool max size: ${max}`);
  }

  const statementTimeoutMs = config.statementTimeoutMs ?? 30_000;
  if (!Number.isInteger(statementTimeoutMs) || statementTimeoutMs < 0) {
    throw new Error(`Invalid statement_timeout: ${statementTimeoutMs}`);
  }

  const ssl = resolvePgSslConfig(
    config.connectionString,
    config.sslMode ?? env.PGSSLMODE,
    config.sslRootCertPath ?? env.PGSSLROOTCERT,
  );

  // PostgreSQL startup options enforce UTC timezone synchronously before the first query.
  const poolConfig: PoolConfig = {
    connectionString: config.connectionString,
    max,
    idleTimeoutMillis: config.idleTimeoutMillis ?? 30_000,
    connectionTimeoutMillis: config.connectionTimeoutMillis ?? 10_000,
    statement_timeout: statementTimeoutMs,
    keepAlive: config.keepAlive ?? true,
    keepAliveInitialDelayMillis: config.keepAliveInitialDelayMillis ?? 15_000,
    application_name: config.applicationName ?? 'tvastar',
    options: '-c timezone=UTC',
    ...(ssl !== undefined ? { ssl } : {}),
  };

  return new Pool(poolConfig);
}

export async function assertSchemaVersion(
  pool: Queryable,
  expectedMinMigration: number,
  options?: AssertSchemaVersionOptions,
): Promise<number> {
  if (!Number.isInteger(expectedMinMigration) || expectedMinMigration < 0) {
    throw new Error(`Invalid expectedMinMigration: ${expectedMinMigration}`);
  }

  const result = await pool.query<{ max_num: number | string }>(
    'SELECT COALESCE(MAX(number), 0)::int AS max_num FROM tvastar.migration',
  );
  const maxNum = Number(result.rows[0]?.max_num ?? 0);

  if (maxNum < expectedMinMigration) {
    options?.logger?.({
      err_code: 'SCHEMA_BEHIND',
      max_num: maxNum,
      expected: expectedMinMigration,
    });
    if (options?.exitOnBehind === true) {
      process.exit(SCHEMA_BEHIND_EXIT_CODE);
    }
    throw new SchemaBehindError(maxNum, expectedMinMigration);
  }

  return maxNum;
}
