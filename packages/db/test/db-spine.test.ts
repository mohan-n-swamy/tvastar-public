// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  ActorMissingError,
  AuditDeltaError,
  DELTA_KEY_ALLOWLIST,
  ROLE_SCOPE_KIND_CODE,
  SCHEMA_BEHIND_EXIT_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  SchemaBehindError,
  StateTransitionError,
  TOOL_ADMIN_ROLE_CODE,
  UnsafeDatabaseError,
  UserScopeError,
  assertIsolatedDatabase,
  assertSchemaVersion,
  createDbPool,
  executeStateTransition,
  invalidateRolePolicyCache,
  loadRolePolicies,
  pii,
  recordAuditEvent,
  refuseAuditMutation,
  requiresIsolatedDatabase,
  resolvePgSslConfig,
  resolveUserScope,
  serializeAuditDelta,
  withRlsTx,
  withWorkerTx,
} from '../src/index.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

class RollbackSentinel extends Error {
  constructor() {
    super('intentional test rollback');
    this.name = 'RollbackSentinel';
  }
}

async function runRolledBack(pool: Pool, fn: (client: PoolClient) => Promise<void>): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = tvastar, public');
    await fn(client);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
  }
}

describe('database-safety', () => {
  it('detects isolated-DB requirement from NODE_ENV, TVASTAR_REQUIRE_TEST_DB, and verify argv', () => {
    expect(requiresIsolatedDatabase({ NODE_ENV: 'test' }, [])).toBe(true);
    expect(requiresIsolatedDatabase({ TVASTAR_REQUIRE_TEST_DB: 'true' }, [])).toBe(true);
    expect(requiresIsolatedDatabase({}, ['node', 'scripts/verify-rls.ts'])).toBe(true);
    expect(requiresIsolatedDatabase({ NODE_ENV: 'production' }, ['node', 'dist/main.js'])).toBe(
      false,
    );
  });

  it('accepts isolated *_test database names and refuses non-test names', () => {
    expect(assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/tvastar_test')).toBe(
      'tvastar_test',
    );
    expect(assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/test')).toBe('test');
    expect(assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/tvastar-test-ci')).toBe(
      'tvastar-test-ci',
    );

    expect(() =>
      assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/tvastar_dev'),
    ).toThrow(/REFUSING DESTRUCTIVE RUN/);
    expect(() =>
      assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/tvastar_prod'),
    ).toThrow(UnsafeDatabaseError);
    expect(() =>
      assertIsolatedDatabase('postgres://u:p@127.0.0.1:54330/latest_db'),
    ).toThrow(/REFUSING DESTRUCTIVE RUN/);
    expect(() => assertIsolatedDatabase('')).toThrow(/REFUSING DESTRUCTIVE RUN/);
    expect(() => assertIsolatedDatabase('not-a-valid-url')).toThrow(/REFUSING DESTRUCTIVE RUN/);
  });
});

describe('pool SSL configuration', () => {
  it('resolves PGSSLMODE=disable, require, and verify-full cleanly', () => {
    expect(resolvePgSslConfig(TEST_DB_URL, 'disable')).toBeUndefined();
    expect(resolvePgSslConfig(TEST_DB_URL, 'require')).toEqual({ rejectUnauthorized: false });
    expect(resolvePgSslConfig(TEST_DB_URL, 'verify-full')).toEqual({ rejectUnauthorized: true });
    expect(resolvePgSslConfig(`${TEST_DB_URL}?sslmode=require`)).toEqual({
      rejectUnauthorized: false,
    });
  });
});

describe('audit-log PII & allowlist guard (E5, E19)', () => {
  it('redacts PiiValue in JSON.stringify, String(), and nested delta payloads', () => {
    const wrapped = pii('synthetic-person@example.test');
    expect(wrapped.toJSON()).toBe('[REDACTED]');
    expect(wrapped.toString()).toBe('[REDACTED]');
    expect(JSON.stringify(wrapped)).toBe('"[REDACTED]"');
    expect(Object.keys(wrapped)).toEqual([]);

    const deltaJson = serializeAuditDelta({
      before: { status_code: 1001, contact: pii('9999999999') },
      after: { status_code: 1002, amount_paise: 125000n },
      reason_code: 'tdd_part_a_submitted',
      meta: { nested: [pii('secret-val')] },
    });
    const parsed = JSON.parse(deltaJson) as Record<string, unknown>;
    expect(deltaJson).not.toContain('9999999999');
    expect(deltaJson).not.toContain('secret-val');
    expect(parsed).toEqual({
      before: { status_code: 1001, contact: '[REDACTED]' },
      after: { status_code: 1002, amount_paise: '125000' },
      reason_code: 'tdd_part_a_submitted',
      meta: { nested: ['[REDACTED]'] },
    });
  });

  it('allows only allowlisted top-level keys and rejects PII/secret/extra_fields_json/non-commercial-money keys at any depth', () => {
    expect(DELTA_KEY_ALLOWLIST).toEqual([
      'before',
      'after',
      'query_scope',
      'row_count',
      'format',
      'corrects_event_id',
      'reason_code',
      'meta',
    ]);

    expect(() => serializeAuditDelta({ raw_body: { store_id: '1' } })).toThrow(AuditDeltaError);
    expect(() => serializeAuditDelta({ reason: 'free text with priya@example.test' })).toThrow(
      AuditDeltaError,
    );
    expect(() =>
      serializeAuditDelta({ after: { monthly_rent_paise: 1500000 } }, 'store'),
    ).toThrow(AuditDeltaError);

    for (const forbidden of [
      { before: { email: 'user@example.test' } },
      { after: { email_ci: 'user@example.test' } },
      { before: { display_name: 'Alice' } },
      { meta: { note: 'free text note' } },
      { meta: { gstin: '29AAAAA0000A1Z5' } },
      { meta: { phone: '9876543210' } },
      { meta: { mobile_no: '9876543210' } },
      { meta: { otp_code: '123456' } },
      { meta: { csrf_token: 'abc' } },
      { after: { extra_fields_json: { custom_col: 'val' } } },
      { before: { nested: { extraFieldsJson: { a: 1 } } } },
    ]) {
      expect(() => serializeAuditDelta(forbidden)).toThrow(AuditDeltaError);
    }

    expect(() => refuseAuditMutation('update')).toThrow(/append-only/);
    expect(() => refuseAuditMutation('delete')).toThrow(/append-only/);
  });
});

describe('live PostgreSQL 18.7 @tvastar/db spine', () => {
  let pool: Pool;

  beforeAll(() => {
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      max: 5,
      statementTimeoutMs: 15_000,
    });
  });

  afterAll(async () => {
    invalidateRolePolicyCache();
    await pool.end();
  });

  it('refuses creating a pool against a non-test DB when TVASTAR_REQUIRE_TEST_DB=true', () => {
    expect(() =>
      createDbPool({
        connectionString: 'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_dev',
        env: { TVASTAR_REQUIRE_TEST_DB: 'true' },
      }),
    ).toThrow(/REFUSING DESTRUCTIVE RUN/);
  });

  it('sets UTC timezone + statement_timeout and passes assertSchemaVersion(pool, 2); throws SCHEMA_BEHIND (code 78) when behind', async () => {
    const settingsRes = await pool.query<{ tz: string; stmt_timeout: string }>(
      "SELECT current_setting('TimeZone') AS tz, current_setting('statement_timeout') AS stmt_timeout",
    );
    expect(settingsRes.rows[0]?.tz).toBe('UTC');
    expect(settingsRes.rows[0]?.stmt_timeout).toBe('15s');

    const maxMigration = await assertSchemaVersion(pool, 2);
    expect(maxMigration).toBeGreaterThanOrEqual(2);

    const logged: Array<{ err_code: string; max_num: number; expected: number }> = [];
    await expect(
      assertSchemaVersion(pool, 9999, {
        logger: (payload) => logged.push(payload),
      }),
    ).rejects.toMatchObject({
      name: 'SchemaBehindError',
      errCode: 'SCHEMA_BEHIND',
      code: SCHEMA_BEHIND_EXIT_CODE,
      exitCode: 78,
      maxNum: maxMigration,
      expected: 9999,
    });
    expect(logged).toEqual([{ err_code: 'SCHEMA_BEHIND', max_num: maxMigration, expected: 9999 }]);

    let caught: unknown;
    try {
      await assertSchemaVersion(pool, 9999);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(SchemaBehindError);
  });

  it('loads all 26 seeded role_policy rows (9001..9025 + CPO reporter 9026) with cache + invalidation (DM-W459)', async () => {
    invalidateRolePolicyCache();
    const policies = await loadRolePolicies(pool);
    expect(policies.size).toBe(26); // 25 base roles + 9026 reporter (0005_cpo_ticketing)

    for (let code = 9001; code <= 9026; code += 1) {
      expect(policies.has(code)).toBe(true);
    }

    const workerPolicy = policies.get(SYSTEM_WORKER_ROLE_CODE);
    expect(workerPolicy).toBeDefined();
    expect(workerPolicy?.commercialAllowed).toBe(false);
    expect(workerPolicy?.scopeKindCode).toBe(ROLE_SCOPE_KIND_CODE.all_stores);
    expect(workerPolicy?.settingsKeeper).toBe(false);

    const adminPolicy = policies.get(TOOL_ADMIN_ROLE_CODE);
    expect(adminPolicy).toBeDefined();
    expect(adminPolicy?.scopeKindCode).toBe(ROLE_SCOPE_KIND_CODE.no_store_scope);
    expect(adminPolicy?.commercialAllowed).toBe(false);
    expect(adminPolicy?.settingsKeeper).toBe(false);

    // Second call returns cached Map reference until invalidated.
    const cached = await loadRolePolicies(pool);
    expect(cached).toBe(policies);

    invalidateRolePolicyCache();
    const reloaded = await loadRolePolicies(pool);
    expect(reloaded).not.toBe(policies);
    expect(reloaded.size).toBe(26);
  });

  it('sets all 10 app.* GUCs in withRlsTx and worker GUCs in withWorkerTx', async () => {
    const rlsCheck = await withRlsTx(
      pool,
      {
        scopeAll: false,
        commercialAllowed: true,
        settingsKeeper: true,
        storeIds: ['101', '202'],
        cityIds: ['11'],
        zoneIds: ['3'],
        clusterIds: ['77'],
        vendorCompanyId: null,
        userId: '501',
        roleCodes: [9002, 9008],
      },
      async (client) => {
        const res = await client.query<{
          scope_all: boolean;
          commercial_allowed: boolean;
          settings_keeper: boolean;
          store_ids: string[];
          city_ids: string[];
          zone_ids: string[];
          cluster_ids: string[];
          vendor_id: string | null;
          user_id: string | null;
          role_codes: number[];
          system_sweep: string;
        }>(
          `SELECT
             app_scope_all() AS scope_all,
             app_commercial_allowed() AS commercial_allowed,
             app_settings_keeper() AS settings_keeper,
             app_store_ids()::text[] AS store_ids,
             app_city_ids()::text[] AS city_ids,
             app_zone_ids()::text[] AS zone_ids,
             app_cluster_ids()::text[] AS cluster_ids,
             app_vendor_id()::text AS vendor_id,
             app_user_id()::text AS user_id,
             app_role_codes() AS role_codes,
             current_setting('app.system_sweep', true) AS system_sweep`,
        );
        return res.rows[0];
      },
    );

    expect(rlsCheck).toEqual({
      scope_all: false,
      commercial_allowed: true,
      settings_keeper: true,
      store_ids: ['101', '202'],
      city_ids: ['11'],
      zone_ids: ['3'],
      cluster_ids: ['77'],
      vendor_id: null,
      user_id: '501',
      role_codes: [9002, 9008],
      system_sweep: 'off',
    });

    const workerFailClosed = await withWorkerTx(pool, { commercial: false }, async (client) => {
      const res = await client.query<{
        scope_all: boolean;
        commercial_allowed: boolean;
        settings_keeper: boolean;
        user_id: string | null;
        role_codes: number[];
        system_sweep: string;
      }>(
        `SELECT
           app_scope_all() AS scope_all,
           app_commercial_allowed() AS commercial_allowed,
           app_settings_keeper() AS settings_keeper,
           app_user_id()::text AS user_id,
           app_role_codes() AS role_codes,
           current_setting('app.system_sweep', true) AS system_sweep`,
      );
      return res.rows[0];
    });
    expect(workerFailClosed).toEqual({
      scope_all: true,
      commercial_allowed: false,
      settings_keeper: false,
      user_id: null,
      role_codes: [9023],
      system_sweep: 'off',
    });

    const workerCommercialSweep = await withWorkerTx(
      pool,
      { commercial: true, systemSweep: true },
      async (client) => {
        const res = await client.query<{
          commercial_allowed: boolean;
          system_sweep: string;
        }>(
          `SELECT
             app_commercial_allowed() AS commercial_allowed,
             current_setting('app.system_sweep', true) AS system_sweep`,
        );
        return res.rows[0];
      },
    );
    expect(workerCommercialSweep).toEqual({
      commercial_allowed: true,
      system_sweep: 'on',
    });
  });

  it('enforces FORCE ROW LEVEL SECURITY on rate_contract_version and v_stakeholder_scorecard_turns', async () => {
    // 1. Commercial WITH CHECK blocks INSERT when app.commercial_allowed = 'off'
    await expect(
      withRlsTx(
        pool,
        {
          scopeAll: true,
          commercialAllowed: false,
          settingsKeeper: true,
          storeIds: [],
          cityIds: [],
          zoneIds: [],
          clusterIds: [],
          vendorCompanyId: null,
          userId: null,
          roleCodes: [9005],
        },
        async (client) => {
          const userRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.app_user (email_ci, display_name)
             VALUES ('rls-test-denied@example.test', 'RLS Denied User')
             RETURNING id::text AS id`,
          );
          const cityRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.city (city_code, name)
             VALUES ('RCD', 'RLS Denied City')
             RETURNING id::text AS id`,
          );
          const vendorRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.vendor_company (kind_code, legal_name)
             VALUES (9731, 'RLS Denied Build Co')
             RETURNING id::text AS id`,
          );
          await client.query(
            `INSERT INTO tvastar.rate_contract_version
               (vendor_company_id, city_id, version_no, start_date, change_reason, created_by)
             VALUES ($1::bigint, $2::bigint, 1, '2026-01-01', 'rls test', $3::bigint)`,
            [vendorRes.rows[0]?.id, cityRes.rows[0]?.id, userRes.rows[0]?.id],
          );
        },
      ),
    ).rejects.toMatchObject({ code: '42501' });

    // 2. Commercial USING hides rate_contract_version when commercial_allowed flips off, and
    //    v_stakeholder_scorecard_turns admits 9003/9016 only (DM-W454). Rolled back via sentinel.
    await expect(
      withRlsTx(
        pool,
        {
          scopeAll: true,
          commercialAllowed: true,
          settingsKeeper: true,
          storeIds: [],
          cityIds: [],
          zoneIds: [],
          clusterIds: [],
          vendorCompanyId: null,
          userId: null,
          roleCodes: [9003],
        },
        async (client) => {
          const mvRes = await client.query<{ id: string }>(
            'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 LIMIT 1',
          );
          const dayLimitsVersionId = mvRes.rows[0]?.id;
          expect(dayLimitsVersionId).toBeDefined();

          const userRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.app_user (email_ci, display_name)
             VALUES ('rls-test-owner@example.test', 'RLS Owner')
             RETURNING id::text AS id`,
          );
          const userId = userRes.rows[0]?.id;

          const cityRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.city (city_code, name)
             VALUES ('RCA', 'RLS Allowed City')
             RETURNING id::text AS id`,
          );
          const cityId = cityRes.rows[0]?.id;

          const vendorRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.vendor_company (kind_code, legal_name)
             VALUES (9731, 'RLS Allowed Build Co')
             RETURNING id::text AS id`,
          );
          const vendorId = vendorRes.rows[0]?.id;

          const rcvRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.rate_contract_version
               (vendor_company_id, city_id, version_no, start_date, change_reason, created_by)
             VALUES ($1::bigint, $2::bigint, 1, '2026-01-01', 'rls test', $3::bigint)
             RETURNING id::text AS id`,
            [vendorId, cityId, userId],
          );
          const rcvId = rcvRes.rows[0]?.id;

          const storeRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.store
               (property_ref, city_id, name, day_limits_version_id, created_by)
             VALUES ('RCA-P-9901', $1::bigint, 'RLS Test Store', $2::bigint, $3::bigint)
             RETURNING id::text AS id`,
            [cityId, dayLimitsVersionId, userId],
          );
          const storeId = storeRes.rows[0]?.id;

          const cycleRes = await client.query<{ id: string }>(
            `INSERT INTO tvastar.approval_cycle
               (store_id, kind_code, subject_table, subject_id, cycle_no)
             VALUES ($1::bigint, 9771, 'store', $1::bigint, 1)
             RETURNING id::text AS id`,
            [storeId],
          );
          const cycleId = cycleRes.rows[0]?.id;

          await client.query(
            `INSERT INTO tvastar.approval_turn
               (approval_cycle_id, approver_role_code, status_code, decided_by, decided_at)
             VALUES ($1::bigint, 9005, 1102, $2::bigint, now())`,
            [cycleId, userId],
          );

          // Commercial=on + role=9003 sees both commercial row and stakeholder scorecard row.
          const visibleCommercial = await client.query<{ cnt: number }>(
            'SELECT count(*)::int AS cnt FROM tvastar.rate_contract_version WHERE id = $1::bigint',
            [rcvId],
          );
          expect(visibleCommercial.rows[0]?.cnt).toBe(1);

          const visibleScorecard = await client.query<{ cnt: number }>(
            'SELECT count(*)::int AS cnt FROM tvastar.v_stakeholder_scorecard_turns WHERE store_id = $1::bigint',
            [storeId],
          );
          expect(visibleScorecard.rows[0]?.cnt).toBe(1);

          // Flip commercial off + role to CEO (9017): commercial row hidden AND scorecard hidden (DM-W454).
          await client.query(
            `SELECT
               set_config('app.commercial_allowed', 'off', true),
               set_config('app.role_codes', '9017', true)`,
          );

          const hiddenCommercial = await client.query<{ cnt: number }>(
            'SELECT count(*)::int AS cnt FROM tvastar.rate_contract_version WHERE id = $1::bigint',
            [rcvId],
          );
          expect(hiddenCommercial.rows[0]?.cnt).toBe(0);

          const hiddenScorecard = await client.query<{ cnt: number }>(
            'SELECT count(*)::int AS cnt FROM tvastar.v_stakeholder_scorecard_turns WHERE store_id = $1::bigint',
            [storeId],
          );
          expect(hiddenScorecard.rows[0]?.cnt).toBe(0);

          throw new RollbackSentinel();
        },
      ),
    ).rejects.toBeInstanceOf(RollbackSentinel);
  });

  it('resolves Zone->City->Cluster->Store hierarchy and keeps tool_admin (9020) strictly isolated', async () => {
    await runRolledBack(pool, async (client) => {
      await client.query("SELECT set_config('app.scope_all', 'on', true)");

      const mvRes = await client.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 LIMIT 1',
      );
      const dayLimitsVersionId = mvRes.rows[0]?.id;

      const zoneRes = await client.query<{ id: string }>(
        `INSERT INTO tvastar.zone (zone_code, name)
         VALUES ('Z_TEST_SOUTH', 'Test South Zone')
         RETURNING id::text AS id`,
      );
      const zoneId = zoneRes.rows[0]?.id ?? '';

      const city1Res = await client.query<{ id: string }>(
        `INSERT INTO tvastar.city (zone_id, city_code, name)
         VALUES ($1::bigint, 'ZTA', 'Zone City Alpha')
         RETURNING id::text AS id`,
        [zoneId],
      );
      const city1Id = city1Res.rows[0]?.id ?? '';

      const city2Res = await client.query<{ id: string }>(
        `INSERT INTO tvastar.city (zone_id, city_code, name)
         VALUES ($1::bigint, 'ZTB', 'Zone City Beta')
         RETURNING id::text AS id`,
        [zoneId],
      );
      const city2Id = city2Res.rows[0]?.id ?? '';

      const rhZoneUser = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name)
           VALUES ('rh-zone@example.test', 'Zone Retail Head')
           RETURNING id::text AS id`,
        )
      ).rows[0]?.id ?? '';

      const rhAllUser = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name)
           VALUES ('rh-all@example.test', 'All India Retail Head')
           RETURNING id::text AS id`,
        )
      ).rows[0]?.id ?? '';

      const smUser = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name)
           VALUES ('sm-cluster@example.test', 'Cluster Store Manager')
           RETURNING id::text AS id`,
        )
      ).rows[0]?.id ?? '';

      const adminUser = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name)
           VALUES ('tool-admin@example.test', 'Tool Admin')
           RETURNING id::text AS id`,
        )
      ).rows[0]?.id ?? '';

      const clusterRes = await client.query<{ id: string }>(
        `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id)
         VALUES ($1::bigint, 'CL_T1', 'Test Cluster 1', $2::bigint)
         RETURNING id::text AS id`,
        [city1Id, smUser],
      );
      const clusterId = clusterRes.rows[0]?.id ?? '';

      const storeInCluster = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.store
             (property_ref, city_id, cluster_id, name, day_limits_version_id, created_by)
           VALUES ('ZTA-P-9001', $1::bigint, $2::bigint, 'Cluster Store', $3::bigint, $4::bigint)
           RETURNING id::text AS id`,
          [city1Id, clusterId, dayLimitsVersionId, rhZoneUser],
        )
      ).rows[0]?.id ?? '';

      const storeOverride = (
        await client.query<{ id: string }>(
          `INSERT INTO tvastar.store
             (property_ref, city_id, name, day_limits_version_id, created_by)
           VALUES ('ZTB-P-9002', $1::bigint, 'Override Store', $2::bigint, $3::bigint)
           RETURNING id::text AS id`,
          [city2Id, dayLimitsVersionId, rhZoneUser],
        )
      ).rows[0]?.id ?? '';

      await client.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id)
         VALUES ($1::bigint, 9005, $2::bigint)`,
        [rhZoneUser, zoneId],
      );
      await client.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code)
         VALUES ($1::bigint, 9005)`,
        [rhAllUser],
      );
      await client.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code)
         VALUES ($1::bigint, 9014)`,
        [smUser],
      );
      await client.query(
        `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code)
         VALUES ($1::bigint, $2::bigint, 9014)`,
        [smUser, storeOverride],
      );
      await client.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id)
         VALUES ($1::bigint, 9020, $2::bigint)`,
        [adminUser, city1Id],
      );
      await client.query(
        `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code)
         VALUES ($1::bigint, $2::bigint, 9020)`,
        [adminUser, storeInCluster],
      );

      // Reset app.scope_all to simulate uninitialized caller context during resolveUserScope.
      await client.query("SELECT set_config('app.scope_all', 'off', true)");

      const zoneRhScope = await resolveUserScope(client, rhZoneUser);
      expect(zoneRhScope.scopeAll).toBe(false);
      expect(zoneRhScope.commercialAllowed).toBe(false);
      expect(zoneRhScope.settingsKeeper).toBe(true);
      expect(zoneRhScope.zoneIds).toEqual([zoneId]);
      expect(zoneRhScope.cityIds).toEqual(
        [city1Id, city2Id].sort((a, b) => Number(BigInt(a) - BigInt(b))),
      );

      const allRhScope = await resolveUserScope(client, rhAllUser);
      expect(allRhScope.scopeAll).toBe(true);
      expect(allRhScope.commercialAllowed).toBe(false);
      expect(allRhScope.settingsKeeper).toBe(true);

      const smScope = await resolveUserScope(client, smUser);
      expect(smScope.scopeAll).toBe(false);
      expect(smScope.commercialAllowed).toBe(false);
      expect(smScope.clusterIds).toEqual([clusterId]);
      expect(smScope.storeIds).toEqual(
        [storeInCluster, storeOverride].sort((a, b) => Number(BigInt(a) - BigInt(b))),
      );

      const adminScope = await resolveUserScope(client, adminUser);
      expect(adminScope.scopeAll).toBe(false);
      expect(adminScope.commercialAllowed).toBe(false);
      expect(adminScope.settingsKeeper).toBe(false);
      expect(adminScope.storeIds).toEqual([]);
      expect(adminScope.cityIds).toEqual([]);
      expect(adminScope.zoneIds).toEqual([]);
      expect(adminScope.clusterIds).toEqual([]);
      expect(adminScope.roleCodes).toEqual([9020]);

      await expect(resolveUserScope(client, '999999999999')).rejects.toBeInstanceOf(UserScopeError);
    });
  });

  it('inserts PII-free audit_event and rejects UPDATE/DELETE as tvastar_app (42501 / 55000)', async () => {
    await runRolledBack(pool, async (client) => {
      // API event without actorUserId fails closed before hitting DB.
      await expect(
        recordAuditEvent(client, {
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
          subjectTable: 'store',
          subjectId: '1',
        }),
      ).rejects.toBeInstanceOf(ActorMissingError);

      // Worker event with actorUserId=null succeeds and returns decimal string id.
      const eventId = await recordAuditEvent(client, {
        actorUserId: null,
        originCode: AUDIT_ORIGIN_CODE.worker,
        eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
        subjectTable: 'store',
        subjectId: '42',
        fromCode: 1001,
        toCode: 1002,
        delta: {
          before: { status_code: 1001, contact: pii('hidden@example.test') },
          after: { status_code: 1002 },
          reason_code: 'spine_test',
        },
      });
      expect(eventId).toMatch(/^[1-9]\d*$/);

      const stored = await client.query<{ delta_json: Record<string, unknown> }>(
        'SELECT delta_json FROM tvastar.audit_event WHERE id = $1::bigint',
        [eventId],
      );
      expect(stored.rows[0]?.delta_json).toEqual({
        before: { status_code: 1001, contact: '[REDACTED]' },
        after: { status_code: 1002 },
        reason_code: 'spine_test',
      });

      // UPDATE must be rejected by PostgreSQL grant revoke (42501) or append_only trigger (55000).
      await client.query('SAVEPOINT sp_audit_update');
      let updateErrCode: string | undefined;
      try {
        await client.query(
          "UPDATE tvastar.audit_event SET subject_table = 'tampered' WHERE id = $1::bigint",
          [eventId],
        );
      } catch (err) {
        updateErrCode = (err as { code?: string }).code;
      }
      await client.query('ROLLBACK TO SAVEPOINT sp_audit_update');
      expect(['42501', '55000']).toContain(updateErrCode);

      // DELETE must also be rejected (42501 or 55000).
      await client.query('SAVEPOINT sp_audit_delete');
      let deleteErrCode: string | undefined;
      try {
        await client.query('DELETE FROM tvastar.audit_event WHERE id = $1::bigint', [eventId]);
      } catch (err) {
        deleteErrCode = (err as { code?: string }).code;
      }
      await client.query('ROLLBACK TO SAVEPOINT sp_audit_delete');
      expect(['42501', '55000']).toContain(deleteErrCode);
    });
  });

  it('validates tvastar.state_transition rows, enforces roles + guards, and records audit_event atomically', async () => {
    await runRolledBack(pool, async (client) => {
      const actorRes = await client.query<{ id: string }>(
        `INSERT INTO tvastar.app_user (email_ci, display_name)
         VALUES ('transition-actor@example.test', 'Transition Actor')
         RETURNING id::text AS id`,
      );
      const actorId = actorRes.rows[0]?.id ?? '';

      // 1. Valid transition (1001 -> 1002, allowed {9001, 9004, 9005}, guard_key = 'tdd_part_a_submitted')
      const okResult = await executeStateTransition(client, {
        fromCode: 1001,
        toCode: 1002,
        roleCodes: [9001],
        subjectTable: 'store',
        subjectId: '999',
        actorUserId: actorId,
        originCode: AUDIT_ORIGIN_CODE.api,
        guardFn: ({ guardKey }) => {
          expect(guardKey).toBe('tdd_part_a_submitted');
          return { ok: true };
        },
        applyProjection: () => ({ moved: true }),
      });

      expect(okResult.fromCode).toBe(1001);
      expect(okResult.toCode).toBe(1002);
      expect(okResult.matchedRoleCodes).toEqual([9001]);
      expect(okResult.projection).toEqual({ moved: true });
      expect(okResult.auditEventId).toMatch(/^[1-9]\d*$/);

      const auditCheck = await client.query<{
        from_code: number;
        to_code: number;
        event_type_code: number;
      }>(
        'SELECT from_code, to_code, event_type_code FROM tvastar.audit_event WHERE id = $1::bigint',
        [okResult.auditEventId],
      );
      expect(auditCheck.rows[0]).toEqual({
        from_code: 1001,
        to_code: 1002,
        event_type_code: AUDIT_EVENT_TYPE_STATE_CHANGE,
      });

      // 2. Illegal transition (1006 -> 1001 does not exist)
      await expect(
        executeStateTransition(client, {
          fromCode: 1006,
          toCode: 1001,
          roleCodes: [9005],
          subjectTable: 'store',
          subjectId: '999',
          actorUserId: actorId,
        }),
      ).rejects.toMatchObject({
        name: 'StateTransitionError',
        code: 'ILLEGAL_TRANSITION',
        httpStatus: 409,
      });

      // 3. Unauthorized role (1001 -> 1008 allows only 9005, not 9001)
      await expect(
        executeStateTransition(client, {
          fromCode: 1001,
          toCode: 1008,
          roleCodes: [9001],
          subjectTable: 'store',
          subjectId: '999',
          actorUserId: actorId,
        }),
      ).rejects.toMatchObject({
        name: 'StateTransitionError',
        code: 'FORBIDDEN_ROLE',
        httpStatus: 403,
      });

      // 4. Failed guard maps to GUARD_FAILED and records zero additional audit rows
      const countBefore = Number(
        (await client.query<{ cnt: number }>('SELECT count(*)::int AS cnt FROM tvastar.audit_event'))
          .rows[0]?.cnt ?? 0,
      );

      let guardErr: unknown;
      try {
        await executeStateTransition(client, {
          fromCode: 1001,
          toCode: 1002,
          roleCodes: [9001],
          subjectTable: 'store',
          subjectId: '999',
          actorUserId: actorId,
          guardFn: () => ({ ok: false, reason: 'tdd_part_a_incomplete' }),
        });
      } catch (err) {
        guardErr = err;
      }
      expect(guardErr).toBeInstanceOf(StateTransitionError);
      expect(guardErr).toMatchObject({
        code: 'GUARD_FAILED',
        httpStatus: 409,
        reason: 'tdd_part_a_incomplete',
      });

      // 5. Fail-closed core guard when guardFn is omitted + retired toCode 6104 -> 422 RETIRED_CODE
      await expect(
        executeStateTransition(client, {
          fromCode: 1001,
          toCode: 1002,
          roleCodes: [9001],
          subjectTable: 'store',
          subjectId: '999',
          actorUserId: actorId,
        }),
      ).rejects.toMatchObject({
        code: 'GUARD_FAILED',
        httpStatus: 409,
      });

      await expect(
        executeStateTransition(client, {
          fromCode: 6102,
          toCode: 6104,
          roleCodes: [9012],
          subjectTable: 'handover_document',
          subjectId: '1',
          actorUserId: actorId,
        }),
      ).rejects.toMatchObject({
        code: 'RETIRED_CODE',
        httpStatus: 422,
      });

      const countAfter = Number(
        (await client.query<{ cnt: number }>('SELECT count(*)::int AS cnt FROM tvastar.audit_event'))
          .rows[0]?.cnt ?? 0,
      );
      expect(countAfter).toBe(countBefore);
    });
  });
});
