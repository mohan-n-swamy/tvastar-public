export interface DatabaseSafetyEnv {
  readonly NODE_ENV?: string;
  readonly TVASTAR_REQUIRE_TEST_DB?: string;
  readonly DATABASE_URL?: string;
  readonly TEST_DATABASE_URL?: string;
}

export const ISOLATED_TEST_DB_PATTERN = /(?:^|[_-])test(?:$|[_-])/;
const VERIFY_SCRIPT_PATTERN = /(?:^|\/)verify-[^/]+\.(?:ts|js|mjs|cjs)$/;

export class UnsafeDatabaseError extends Error {
  readonly code = 'REFUSING_DESTRUCTIVE_RUN' as const;

  constructor(message: string) {
    super(message);
    this.name = 'UnsafeDatabaseError';
  }
}

export function extractDatabaseName(databaseUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new UnsafeDatabaseError(
      'REFUSING DESTRUCTIVE RUN: DATABASE_URL is invalid; destructive test/verifier commands require an explicit *_test database',
    );
  }

  let name: string;
  try {
    name = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  } catch {
    throw new UnsafeDatabaseError(
      'REFUSING DESTRUCTIVE RUN: DATABASE_URL pathname is malformed; destructive test/verifier commands require an explicit *_test database',
    );
  }

  if (name.trim() === '') {
    throw new UnsafeDatabaseError(
      'REFUSING DESTRUCTIVE RUN: DATABASE_URL has no database name; destructive test/verifier commands require an explicit *_test database',
    );
  }

  return name;
}

export function requiresIsolatedDatabase(
  env: DatabaseSafetyEnv = process.env,
  argv: readonly string[] = process.argv,
): boolean {
  return (
    env.NODE_ENV === 'test' ||
    env.TVASTAR_REQUIRE_TEST_DB === 'true' ||
    argv.some((arg) => VERIFY_SCRIPT_PATTERN.test(arg))
  );
}

export function assertIsolatedDatabase(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): string {
  if (!databaseUrl || databaseUrl.trim() === '') {
    throw new UnsafeDatabaseError(
      'REFUSING DESTRUCTIVE RUN: DATABASE_URL is missing; expected an isolated *_test database',
    );
  }

  const name = extractDatabaseName(databaseUrl);
  if (!ISOLATED_TEST_DB_PATTERN.test(name)) {
    throw new UnsafeDatabaseError(
      `REFUSING DESTRUCTIVE RUN: database "${name}" is not an isolated *_test database`,
    );
  }

  return name;
}

export function enforceDatabaseSafetyIfRequired(
  databaseUrl: string | undefined,
  env: DatabaseSafetyEnv = process.env,
  argv: readonly string[] = process.argv,
): void {
  if (requiresIsolatedDatabase(env, argv)) {
    assertIsolatedDatabase(databaseUrl);
  }
}
