// rigor: small (leaf worker under repo-root .rigor.md)
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

describe('HTTP route ACL, CSRF, anti-enumeration OTP, List 6 404, and DM-W307/DM-W460 gates', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-acl-test-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it('refuses TVASTAR_ENABLE_DEV_AUTH=true in pilot/production with exitCode 78', () => {
    expect(() =>
      parseApiEnv({
        TVASTAR_ENV: 'production',
        NODE_ENV: 'production',
        TVASTAR_AUTH_ORIGIN: 'https://tvastar.ops.example.org',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
      }),
    ).toThrow(/CONFIG_DEV_AUTH_FORBIDDEN/);
  });

  it('enforces unauth 401, web CSRF 403, List 6 404 (DM-W428), commercial wall 403 (DM-W307), and zone-scoped geography (DM-W460)', async () => {
    const outer = await rawPool.connect();
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer);

      const env = parseApiEnv({
        TVASTAR_ENV: 'test',
        NODE_ENV: 'test',
        TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
        STORAGE_BACKEND: 'local',
        LOCAL_STORAGE_DIR: storageDir,
        AUTH_ALLOWED_DOMAINS: 'ops.example.invalid,tvastar.invalid',
      });

      const { app } = await buildApiServer({
        env,
        pool: spPool,
        skipSchemaVersionCheck: false,
      });

      try {
        // 1. Health & readiness probes
        const healthRes = await app.inject({ method: 'GET', url: '/healthz' });
        expect(healthRes.statusCode).toBe(200);
        const readyRes = await app.inject({ method: 'GET', url: '/readyz' });
        expect(readyRes.statusCode).toBe(200);

        // 2. Unauthenticated protected route -> 401 AUTH_REQUIRED
        const unauthTasks = await app.inject({ method: 'GET', url: '/api/v1/tasks' });
        expect(unauthTasks.statusCode).toBe(401);
        expect(unauthTasks.json().error.code).toBe('AUTH_REQUIRED');

        // 3. Anti-enumeration outside OTP request returns 200 for unknown email
        const otpUnknown = await app.inject({
          method: 'POST',
          url: '/api/v1/auth/otp/request',
          payload: { email: 'nobody@unknown.invalid', purpose_code: 9494 },
        });
        expect(otpUnknown.statusCode).toBe(200);
        expect(otpUnknown.json().ok).toBe(true);

        // 4. Web cookie login via dev/login-as -> verify CSRF enforcement on mutating route
        const webLogin = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: { email_ci: seeded.users.pm.emailCi, client_kind_code: 9497 },
        });
        expect(webLogin.statusCode).toBe(200);
        const setCookieHdr = webLogin.headers['set-cookie'];
        const rawCookie = (Array.isArray(setCookieHdr) ? setCookieHdr[0] : setCookieHdr) ?? '';
        const sessionCookiePair = rawCookie.split(';')[0]!;
        const csrfToken = webLogin.json().data.csrf_token as string;
        expect(csrfToken).toMatch(/^[0-9a-f]{64}$/);

        // GET /api/v1/auth/me returns same CSRF token with Cache-Control: no-store
        const meRes = await app.inject({
          method: 'GET',
          url: '/api/v1/auth/me',
          headers: { cookie: sessionCookiePair },
        });
        expect(meRes.statusCode).toBe(200);
        expect(meRes.headers['cache-control']).toContain('no-store');
        expect(meRes.json().data.csrf_token).toBe(csrfToken);

        // Missing X-CSRF-Token on cookie write -> 403 CSRF_INVALID
        const missingCsrf = await app.inject({
          method: 'POST',
          url: '/api/v1/auth/logout-all',
          headers: {
            cookie: sessionCookiePair,
            origin: 'http://127.0.0.1:5173',
          },
        });
        expect(missingCsrf.statusCode).toBe(403);
        expect(missingCsrf.json().error.code).toBe('CSRF_INVALID');

        // 5. Mobile bearer login for South Retail Head (9005, non-commercial, zone-scoped SOUTH)
        const southRhLogin = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: {
            email_ci: seeded.users.retailHeadSouth.emailCi,
            client_kind_code: 9498,
            device_id: 'device-south-rh-01',
          },
        });
        expect(southRhLogin.statusCode).toBe(200);
        const southToken = southRhLogin.json().data.access_token as string;

        // DM-W428: Retired List 6 returns 404 NOT_FOUND
        const list6Res = await app.inject({
          method: 'GET',
          url: '/api/v1/settings/lists/6',
          headers: { authorization: `Bearer ${southToken}` },
        });
        expect(list6Res.statusCode).toBe(404);
        expect(list6Res.json().error.code).toBe('NOT_FOUND');

        // DM-W307: Non-commercial 9005 blocked from commercial List 12 (Rate Card) with 403 FORBIDDEN_COMMERCIAL
        const list12Res = await app.inject({
          method: 'GET',
          url: '/api/v1/settings/lists/12',
          headers: { authorization: `Bearer ${southToken}` },
        });
        expect(list12Res.statusCode).toBe(403);
        expect(list12Res.json().error.code).toBe('FORBIDDEN_COMMERCIAL');

        // DM-W460: Zone-scoped South Retail Head sees SOUTH cities (BLR, HYD) and 0 WEST cities (MUM)
        const citiesRes = await app.inject({
          method: 'GET',
          url: '/api/v1/settings/cities',
          headers: { authorization: `Bearer ${southToken}` },
        });
        expect(citiesRes.statusCode).toBe(200);
        const cityCodes = (citiesRes.json().data.cities as Array<{ city_code: string }>).map(
          (c) => c.city_code,
        );
        expect(cityCodes).toContain('BLR');
        expect(cityCodes).not.toContain('MUM');

        // 6. Tool Admin (9020) cannot read /api/v1/stores (no-store scope 9888) and cannot grant commercial_allowed to 9018
        const adminLogin = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: {
            email_ci: seeded.users.toolAdmin.emailCi,
            client_kind_code: 9498,
            device_id: 'device-tool-admin-01',
          },
        });
        const adminToken = adminLogin.json().data.access_token as string;

        const badPolicyRes = await app.inject({
          method: 'PATCH',
          url: '/api/v1/admin/role-policies/9018',
          headers: {
            authorization: `Bearer ${adminToken}`,
            'idempotency-key': generateUuidV7(),
          },
          payload: {
            expected_version: 1,
            scope_kind_code: 9886,
            commercial_allowed: true,
            settings_keeper: false,
            allowed_screens: ['s_tasks'],
            allowed_actions: ['ch2.3d.upload'],
            change_reason: 'Attempt illegal commercial grant to Design Agency',
          },
        });
        expect(badPolicyRes.statusCode).toBe(422);

        // SSE /api/v1/events/stream & /api/v1/sync/changes respond cleanly
        const sseRes = await app.inject({
          method: 'GET',
          url: '/api/v1/events/stream?once=1',
          headers: { authorization: `Bearer ${southToken}` },
        });
        expect(sseRes.statusCode).toBe(200);
        expect(sseRes.body).toContain('event: ready');

        const syncRes = await app.inject({
          method: 'GET',
          url: '/api/v1/sync/changes?since_id=0&limit=5',
          headers: { authorization: `Bearer ${southToken}` },
        });
        expect(syncRes.statusCode).toBe(200);
        expect(syncRes.json().ok).toBe(true);
      } finally {
        await app.close();
      }
    } finally {
      await outer.query('ROLLBACK');
      outer.release();
    }
  }, 60_000);
});
