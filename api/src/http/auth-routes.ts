// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError, isBigIntId } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, type PoolLike } from '@tvastar/db';
import type { ApiEnv } from '../config/env.js';
import {
  assertFreshReauth,
  loadSessionPolicyLimits,
  resolveAccessIdentity,
  resolveToolAdminContact,
  toAuthUserPresentation,
  type ClientKindCode,
} from './access-policy.js';
import {
  CLIENT_KIND,
  SESSION_KIND,
  authenticateRequest,
  bindAuthMiddlewareDeps,
  deriveWebCsrfToken,
  formatClearOauthStateCookie,
  formatClearSessionCookie,
  formatSessionCookie,
  generateOpaqueToken,
  getOauthCookieName,
  getSessionCookieName,
  readOpaqueCookie,
  resolveVerifiedWebCsrfToken,
  sha256Hex,
  verifyCsrfForCookieWrite,
  withAuthenticatedRead,
  withAuthenticatedWrite,
  type AuthMiddlewareDeps,
} from './auth-middleware.js';
import { replySuccess } from './error-handler.js';
import {
  completeGoogleMobileLogin,
  completeGoogleWebCallback,
  createGoogleOidcClient,
  startGoogleWebLogin,
  type GoogleOidcClient,
} from './google-auth.js';
import { registerHealthRoutes } from './health.js';
import {
  createMetricsRegistry,
  registerMetricsRoutes,
  type ApiMetricsRegistry,
} from './metrics.js';
import {
  OTP_PURPOSE,
  computeRateLimitBucketKey,
  consumeRateLimit,
  createDefaultOtpMailSender,
  requestOutsideOtp,
  verifyOutsideOtp,
  type OtpMailSender,
} from './otp-auth.js';

const HELP_CONTACT_MAX_HITS = 60;
const HELP_CONTACT_WINDOW_SECONDS = 60;
const AUDIT_EVENT_SIGN_IN = 9913 as const;
const AUDIT_EVENT_SESSION_REVOKED = 9993 as const;

export interface AuthAndHealthRoutesDeps {
  readonly pool: PoolLike;
  readonly env: ApiEnv;
  readonly oidc?: GoogleOidcClient;
  readonly otpMailSender?: OtpMailSender;
  readonly metrics?: ApiMetricsRegistry;
  readonly readyzTimeoutMs?: number;
}

const DevLoginAsBodySchema = z
  .object({
    email_ci: z.string().trim().min(3).max(254),
    client_kind_code: z
      .union([
        z.literal(CLIENT_KIND.WEB),
        z.literal(CLIENT_KIND.ANDROID),
        z.literal(CLIENT_KIND.IOS),
      ])
      .default(CLIENT_KIND.WEB),
    device_id: z.string().trim().min(8).max(128).optional(),
    device_label: z.string().trim().min(1).max(160).optional(),
  })
  .strict();

function getClientIp(req: FastifyRequest): string {
  return typeof req.ip === 'string' && req.ip.trim() !== '' ? req.ip.trim() : '127.0.0.1';
}

function isDevAuthMountAllowed(env: ApiEnv): boolean {
  return (
    env.enableDevAuth &&
    (env.tvastarEnv === 'dev' || env.tvastarEnv === 'test') &&
    env.nodeEnv.toLowerCase() !== 'production' &&
    !env.authOrigin.toLowerCase().includes('ops.example.org')
  );
}

/**
 * Registers health/readiness probes, Prometheus metrics, auth middleware bindings,
 * Google OIDC staff login, outside-party OTP login, `/api/v1/auth/me` CSRF bootstrap,
 * session management/revocation, public `/api/v1/auth/help-contact`, and dev-only `/api/v1/dev/login-as`.
 */
export function registerAuthAndHealthRoutes(
  app: FastifyInstance,
  deps: AuthAndHealthRoutesDeps,
): { readonly metrics: ApiMetricsRegistry } {
  const metrics = deps.metrics ?? createMetricsRegistry(deps.pool);
  const oidc = deps.oidc ?? createGoogleOidcClient();
  const otpMailSender = deps.otpMailSender ?? createDefaultOtpMailSender(deps.env);

  const authDeps: AuthMiddlewareDeps = {
    pool: deps.pool,
    env: deps.env,
    metrics,
  };
  bindAuthMiddlewareDeps(app, authDeps);

  // 1. Probes & Prometheus metrics
  registerHealthRoutes(app, {
    pool: deps.pool,
    env: deps.env,
    readyzTimeoutMs: deps.readyzTimeoutMs,
  });
  registerMetricsRoutes(app, {
    pool: deps.pool,
    registry: metrics,
  });

  // 2. Public lockout help contact (DM-W381, 13-auth §5.5, 16 §2.1) — 60 req/min/IP
  app.get('/api/v1/auth/help-contact', async (req, reply) => {
    await consumeRateLimit(deps.pool, {
      bucketKey: computeRateLimitBucketKey(deps.env.otpPepper, 'help:ip', getClientIp(req)),
      maxHits: HELP_CONTACT_MAX_HITS,
      windowSeconds: HELP_CONTACT_WINDOW_SECONDS,
    });
    const contact = await resolveToolAdminContact(deps.pool);
    return replySuccess(req, reply, contact, { noStore: true });
  });

  // 3. Staff Google OIDC Web Start (13-auth §3.2)
  app.get<{ Querystring: { redirect?: string; reauth?: string } }>(
    '/api/v1/auth/google/start',
    async (req, reply) => {
      let reauthForUserId: string | null = null;
      if (req.query.reauth === '1' || req.query.reauth === 'true') {
        const authCtx = await authenticateRequest(req, authDeps);
        if (authCtx.identity.isOutside) {
          throw new AppError(
            'FORBIDDEN_ROLE',
            'Outside parties re-authenticate with an emailed one-time code.',
          );
        }
        reauthForUserId = authCtx.identity.userId;
      }

      const priorStateCookie = readOpaqueCookie(req, getOauthCookieName(deps.env));
      const { authorizeUrl, stateCookieHeader } = await startGoogleWebLogin(deps.pool, deps.env, {
        redirectPath: req.query.redirect,
        reauthForUserId,
        priorStateCookie,
      });

      reply.header('Cache-Control', 'no-store');
      reply.header('Set-Cookie', stateCookieHeader);
      return reply.redirect(authorizeUrl, 302);
    },
  );

  // 4. Staff Google OIDC Web Callback (13-auth §3.2)
  app.get<{ Querystring: { code?: string; state?: string } }>(
    '/api/v1/auth/google/callback',
    async (req, reply) => {
      const clearOauthCookie = formatClearOauthStateCookie(deps.env);
      const stateCookie = readOpaqueCookie(req, getOauthCookieName(deps.env));
      const existingSessionToken = readOpaqueCookie(req, getSessionCookieName(deps.env));

      try {
        const result = await completeGoogleWebCallback(deps.pool, deps.env, oidc, {
          queryCode: req.query.code,
          queryState: req.query.state,
          stateCookie,
          existingSessionToken,
        });
        metrics.incrementAuthEvent('google_ok');
        reply.header('Cache-Control', 'no-store');
        if (result.kind === 'login') {
          reply.header('Set-Cookie', [clearOauthCookie, result.sessionCookieHeader]);
        } else {
          reply.header('Set-Cookie', clearOauthCookie);
        }
        return reply.redirect(result.redirectPath, 302);
      } catch (err) {
        metrics.incrementAuthEvent('google_fail');
        reply.header('Set-Cookie', clearOauthCookie);
        throw err;
      }
    },
  );

  // 5. Staff Google Mobile ID-token exchange (13-auth §3.3)
  app.post('/api/v1/auth/google/mobile', async (req, reply) => {
    try {
      const data = await completeGoogleMobileLogin(deps.pool, deps.env, oidc, req.body);
      metrics.incrementAuthEvent('google_ok');
      return replySuccess(req, reply, data, { noStore: true });
    } catch (err) {
      metrics.incrementAuthEvent('google_fail');
      throw err;
    }
  });

  // 6. Outside-party OTP request (anti-enumeration, 13-auth §4.2)
  app.post('/api/v1/auth/otp/request', async (req, reply) => {
    const rawBody = req.body as Record<string, unknown> | undefined;
    let callerIdentity = null;
    if (rawBody !== undefined && rawBody !== null && rawBody['purpose_code'] === OTP_PURPOSE.REAUTH) {
      const authCtx = await authenticateRequest(req, authDeps);
      verifyCsrfForCookieWrite(req, authCtx, deps.env, metrics);
      callerIdentity = authCtx.identity;
    }

    metrics.incrementAuthEvent('otp_request');
    const data = await requestOutsideOtp(deps.pool, deps.env, otpMailSender, {
      rawBody: req.body,
      clientIp: getClientIp(req),
      callerIdentity,
    });
    return replySuccess(req, reply, data, { noStore: true });
  });

  // 7. Outside-party OTP verify (5-try void, 3-void 60m lock, 30d phone DM-W332, 13-auth §4.3)
  app.post('/api/v1/auth/otp/verify', async (req, reply) => {
    const rawBody = req.body as Record<string, unknown> | undefined;
    let callerIdentity = null;
    if (rawBody !== undefined && rawBody !== null && rawBody['purpose_code'] === OTP_PURPOSE.REAUTH) {
      const authCtx = await authenticateRequest(req, authDeps);
      verifyCsrfForCookieWrite(req, authCtx, deps.env, metrics);
      callerIdentity = authCtx.identity;
    }

    try {
      const outcome = await verifyOutsideOtp(deps.pool, deps.env, {
        rawBody: req.body,
        callerIdentity,
      });
      metrics.incrementAuthEvent('otp_ok');

      if (outcome.kind === 'reauth') {
        return replySuccess(req, reply, { reauth_at_utc: outcome.reauth_at_utc }, { noStore: true });
      }
      if (outcome.kind === 'web_login') {
        reply.header('Set-Cookie', outcome.sessionCookieHeader);
        return replySuccess(req, reply, outcome.data, { noStore: true });
      }
      return replySuccess(req, reply, outcome.data, { noStore: true });
    } catch (err) {
      metrics.incrementAuthEvent('otp_fail');
      throw err;
    }
  });

  // 8. Session & web CSRF bootstrap (zero DB writes, Cache-Control: no-store, 13-auth §3.5)
  app.get('/api/v1/auth/me', async (req, reply) => {
    return withAuthenticatedRead(
      req,
      reply,
      { allowAnyAuthenticated: true, zeroDbWrites: true },
      async (_tx, identity, { auth }) => {
        let csrfToken: string | undefined;
        if (identity.sessionKindCode === SESSION_KIND.WEB_COOKIE) {
          if (auth.csrfTokenHash === null) {
            throw new AppError('AUTH_REQUIRED', 'Web session CSRF binding is missing.');
          }
          const verified = resolveVerifiedWebCsrfToken(
            deps.env,
            auth.rawSessionToken,
            auth.csrfTokenHash,
          );
          if (verified === null) {
            throw new AppError('AUTH_REQUIRED', 'Web session CSRF token could not be verified.');
          }
          csrfToken = verified;
        }

        const payload = {
          session_id: identity.sessionId,
          ...(csrfToken !== undefined ? { csrf_token: csrfToken } : {}),
          expires_at_utc: identity.expiresAtUtc,
          idle_expires_at_utc: identity.idleExpiresAtUtc,
          trusted_until_utc: identity.trustedUntilUtc,
          reauth_at_utc: identity.reauthAtUtc,
          user: toAuthUserPresentation(identity),
          roles: identity.roleGrants,
          scope: {
            scope_all: identity.scopeAll,
            commercial_allowed: identity.commercialAllowed,
            settings_keeper: identity.settingsKeeper,
            zone_ids: identity.zoneIds,
            city_ids: identity.cityIds,
            cluster_ids: identity.clusterIds,
            store_ids: identity.storeIds,
            vendor_company_id: identity.vendorCompanyId,
          },
          landing_route: identity.landingRoute,
        };

        return replySuccess(req, reply, payload, { noStore: true });
      },
    );
  });

  // 9. List caller's own active sessions (zero raw token or hash exposure)
  app.get('/api/v1/auth/sessions', async (req, reply) => {
    return withAuthenticatedRead(req, reply, { allowAnyAuthenticated: true }, async (tx, identity) => {
      const res = await tx.query<{
        id: string;
        session_kind_code: number | string;
        client_kind_code: number | string;
        device_id: string | null;
        device_label: string | null;
        is_trusted: boolean;
        trusted_until: Date | string | null;
        created_at: Date | string;
        last_seen_at: Date | string;
        expires_at: Date | string;
      }>(
        `SELECT
           id::text AS id,
           session_kind_code,
           client_kind_code,
           device_id,
           device_label,
           is_trusted,
           trusted_until,
           created_at,
           last_seen_at,
           expires_at
         FROM tvastar.auth_session
         WHERE user_id = $1::bigint
           AND revoked_at IS NULL
           AND expires_at > now()
         ORDER BY last_seen_at DESC, id DESC`,
        [identity.userId],
      );

      const sessions = res.rows.map((r) => ({
        session_id: r.id,
        is_current: r.id === identity.sessionId,
        session_kind_code: Number(r.session_kind_code),
        client_kind_code: Number(r.client_kind_code),
        device_id: r.device_id,
        device_label: r.device_label,
        is_trusted: r.is_trusted,
        trusted_until_utc:
          r.trusted_until === null
            ? null
            : r.trusted_until instanceof Date
              ? r.trusted_until.toISOString()
              : new Date(r.trusted_until).toISOString(),
        created_at_utc:
          r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
        last_seen_at_utc:
          r.last_seen_at instanceof Date
            ? r.last_seen_at.toISOString()
            : new Date(r.last_seen_at).toISOString(),
        expires_at_utc:
          r.expires_at instanceof Date ? r.expires_at.toISOString() : new Date(r.expires_at).toISOString(),
      }));

      return replySuccess(req, reply, { sessions }, { noStore: true });
    });
  });

  // 10. Voluntary sign-out of current session (13-auth §5.4, 20-shared §2.8 A2)
  app.delete('/api/v1/auth/me/session', async (req, reply) => {
    return withAuthenticatedWrite(
      req,
      reply,
      { action: 'profile.session.signout', requireIdempotencyKey: false },
      async (tx, identity) => {
        const revRes = await tx.query<{ id: string }>(
          `UPDATE tvastar.auth_session
           SET revoked_at = now()
           WHERE id = $1::bigint
             AND user_id = $2::bigint
             AND revoked_at IS NULL
           RETURNING id::text AS id`,
          [identity.sessionId, identity.userId],
        );
        await tx.query(
          `UPDATE tvastar.user_push_token
           SET active = false, revoked_at = now(), updated_at = now(), version = version + 1
           WHERE auth_session_id = $1::bigint
             AND revoked_at IS NULL`,
          [identity.sessionId],
        );

        const count = revRes.rows.length;
        await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_SESSION_REVOKED,
          subjectTable: 'auth_session',
          subjectId: identity.sessionId,
          delta: { meta: { revoked_session_count: count } },
        });
        metrics.incrementAuthEvent('session_revoked');

        if (identity.sessionKindCode === SESSION_KIND.WEB_COOKIE) {
          reply.header('Set-Cookie', formatClearSessionCookie(deps.env));
        }
        return replySuccess(
          req,
          reply,
          { signed_out: true, revoked_session_count: count },
          { noStore: true },
        );
      },
    );
  });

  // 11. Revoke one specific device owned by caller (requires fresh sign-in 15m, 13-auth §5.3–§5.4)
  app.delete<{ Params: { sessionId: string } }>(
    '/api/v1/auth/sessions/:sessionId',
    async (req, reply) => {
      const targetSessionId = req.params.sessionId;
      if (!isBigIntId(targetSessionId)) {
        throw new AppError('VALIDATION_FAILED', 'sessionId must be a positive integer string.', {
          details: { field_errors: [{ field: 'sessionId', reason: 'must be a BigIntId' }] },
        });
      }

      return withAuthenticatedWrite(
        req,
        reply,
        {
          action: 'profile.session.revoke',
          requireFreshReauth: true,
          requireIdempotencyKey: false,
        },
        async (tx, identity) => {
          assertFreshReauth(identity.reauthAtUtc);
          const revRes = await tx.query<{ id: string }>(
            `UPDATE tvastar.auth_session
             SET revoked_at = now()
             WHERE id = $1::bigint
               AND user_id = $2::bigint
               AND revoked_at IS NULL
             RETURNING id::text AS id`,
            [targetSessionId, identity.userId],
          );
          if (revRes.rows.length === 0) {
            throw new AppError('NOT_FOUND', 'Active session not found.');
          }
          await tx.query(
            `UPDATE tvastar.user_push_token
             SET active = false, revoked_at = now(), updated_at = now(), version = version + 1
             WHERE auth_session_id = $1::bigint
               AND revoked_at IS NULL`,
            [targetSessionId],
          );

          await recordAuditEvent(tx, {
            actorUserId: identity.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: AUDIT_EVENT_SESSION_REVOKED,
            subjectTable: 'auth_session',
            subjectId: targetSessionId,
            delta: { meta: { revoked_session_count: 1 } },
          });
          metrics.incrementAuthEvent('session_revoked');

          if (
            targetSessionId === identity.sessionId &&
            identity.sessionKindCode === SESSION_KIND.WEB_COOKIE
          ) {
            reply.header('Set-Cookie', formatClearSessionCookie(deps.env));
          }
          return replySuccess(
            req,
            reply,
            { signed_out: true, revoked_session_count: 1 },
            { noStore: true },
          );
        },
      );
    },
  );

  // 12. Sign out all active devices for caller (13-auth §5.4, 20-shared §2.8 A2)
  app.post('/api/v1/auth/logout-all', async (req, reply) => {
    return withAuthenticatedWrite(
      req,
      reply,
      { action: 'profile.session.signout', requireIdempotencyKey: false },
      async (tx, identity) => {
        const revRes = await tx.query<{ id: string }>(
          `UPDATE tvastar.auth_session
           SET revoked_at = now()
           WHERE user_id = $1::bigint
             AND revoked_at IS NULL
           RETURNING id::text AS id`,
          [identity.userId],
        );
        await tx.query(
          `UPDATE tvastar.user_push_token
           SET active = false, revoked_at = now(), updated_at = now(), version = version + 1
           WHERE user_id = $1::bigint
             AND revoked_at IS NULL`,
          [identity.userId],
        );

        const count = revRes.rows.length;
        await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_SESSION_REVOKED,
          subjectTable: 'auth_session',
          subjectId: identity.sessionId,
          delta: { meta: { revoked_session_count: count, all_devices: true } },
        });
        metrics.incrementAuthEvent('session_revoked');

        if (identity.sessionKindCode === SESSION_KIND.WEB_COOKIE) {
          reply.header('Set-Cookie', formatClearSessionCookie(deps.env));
        }
        return replySuccess(
          req,
          reply,
          { signed_out: true, revoked_session_count: count },
          { noStore: true },
        );
      },
    );
  });

  // 13. Dev-only role-switcher login (`POST /api/v1/dev/login-as`, 17-repo-build-deploy §5.3)
  // Never mounted in pilot/production; `parseApiEnv()` already exits 78 if enabled there.
  if (isDevAuthMountAllowed(deps.env)) {
    app.post('/api/v1/dev/login-as', async (req, reply) => {
      const body = DevLoginAsBodySchema.parse(req.body);
      const emailCi = body.email_ci.toLowerCase();
      const limits = await loadSessionPolicyLimits(deps.pool);

      const client = await deps.pool.connect();
      let sessionId: string;
      let userId: string;
      let rawSessionToken: string;
      let csrfToken: string | undefined;
      let expiresAtUtc: string;
      let idleExpiresAtUtc: string | null;
      let trustedUntilUtc: string | null;
      let maxAgeSeconds: number;

      try {
        await client.query('BEGIN');
        const userRes = await client.query<{ id: string; is_outside: boolean }>(
          `SELECT id::text AS id, is_outside
           FROM tvastar.app_user
           WHERE email_ci = $1::text
             AND active = true
           LIMIT 1`,
          [emailCi],
        );
        const user = userRes.rows[0];
        if (user === undefined) {
          await client.query('ROLLBACK');
          throw new AppError('NOT_FOUND', 'Active user not found for dev login.');
        }

        userId = user.id;
        rawSessionToken = generateOpaqueToken();
        const tokenHash = sha256Hex(rawSessionToken);
        const isWeb = body.client_kind_code === CLIENT_KIND.WEB;
        const sessionKindCode = isWeb ? SESSION_KIND.WEB_COOKIE : SESSION_KIND.MOBILE_BEARER;
        const isTrustedOutsidePhone = user.is_outside && !isWeb;

        let csrfTokenHash: string | null = null;
        if (isWeb) {
          csrfToken = deriveWebCsrfToken(deps.env.csrfSecret, rawSessionToken);
          csrfTokenHash = sha256Hex(csrfToken);
        }

        const expiryDays = isTrustedOutsidePhone
          ? limits.outsidePhoneTrustedDays
          : user.is_outside
            ? 1
            : limits.staffMaxDays;
        const idleHours = isTrustedOutsidePhone
          ? null
          : user.is_outside
            ? limits.outsideWebIdleHours
            : limits.staffIdleHours;
        maxAgeSeconds = expiryDays * 24 * 60 * 60;

        const sessRes = await client.query<{
          id: string;
          expires_at: Date | string;
          idle_expires_at: Date | string | null;
          trusted_until: Date | string | null;
        }>(
          `INSERT INTO tvastar.auth_session (
             user_id,
             token_hash,
             csrf_token_hash,
             session_kind_code,
             client_kind_code,
             device_id,
             device_label,
             is_trusted,
             trusted_until,
             reauth_at,
             idle_expires_at,
             expires_at
           )
           VALUES (
             $1::bigint,
             $2::text,
             $3::text,
             $4::smallint,
             $5::smallint,
             $6::text,
             $7::text,
             $8::boolean,
             CASE WHEN $8::boolean THEN now() + make_interval(days => $9::integer) ELSE NULL END,
             now(),
             CASE WHEN $10::integer IS NULL THEN NULL ELSE now() + make_interval(hours => $10::integer) END,
             now() + make_interval(days => $9::integer)
           )
           RETURNING id::text AS id, expires_at, idle_expires_at, trusted_until`,
          [
            userId,
            tokenHash,
            csrfTokenHash,
            sessionKindCode,
            body.client_kind_code,
            isWeb ? null : (body.device_id ?? 'dev-device-0001'),
            body.device_label ?? 'dev-login-as',
            isTrustedOutsidePhone,
            expiryDays,
            idleHours,
          ],
        );
        const sessRow = sessRes.rows[0]!;
        sessionId = sessRow.id;

        await client.query('UPDATE tvastar.app_user SET last_login_at = now() WHERE id = $1::bigint', [
          userId,
        ]);
        await recordAuditEvent(client, {
          actorUserId: userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_SIGN_IN,
          subjectTable: 'auth_session',
          subjectId: sessionId,
          delta: {
            meta: {
              session_kind_code: sessionKindCode,
              client_kind_code: body.client_kind_code,
              dev_auth: true,
            },
          },
        });
        await client.query('COMMIT');

        expiresAtUtc =
          sessRow.expires_at instanceof Date
            ? sessRow.expires_at.toISOString()
            : new Date(sessRow.expires_at).toISOString();
        idleExpiresAtUtc =
          sessRow.idle_expires_at === null
            ? null
            : sessRow.idle_expires_at instanceof Date
              ? sessRow.idle_expires_at.toISOString()
              : new Date(sessRow.idle_expires_at).toISOString();
        trustedUntilUtc =
          sessRow.trusted_until === null
            ? null
            : sessRow.trusted_until instanceof Date
              ? sessRow.trusted_until.toISOString()
              : new Date(sessRow.trusted_until).toISOString();
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }

      metrics.incrementAuthEvent('dev_login');
      const isWeb = body.client_kind_code === CLIENT_KIND.WEB;
      const identity = await resolveAccessIdentity(deps.pool, userId, {
        sessionId,
        sessionKindCode: isWeb ? SESSION_KIND.WEB_COOKIE : SESSION_KIND.MOBILE_BEARER,
        clientKindCode: body.client_kind_code as ClientKindCode,
        reauthAtUtc: new Date().toISOString(),
        expiresAtUtc,
        idleExpiresAtUtc,
        trustedUntilUtc,
      });

      if (isWeb) {
        reply.header('Set-Cookie', formatSessionCookie(deps.env, rawSessionToken, maxAgeSeconds));
        return replySuccess(
          req,
          reply,
          {
            session_id: sessionId,
            csrf_token: csrfToken!,
            expires_at_utc: expiresAtUtc,
            idle_expires_at_utc: idleExpiresAtUtc,
            trusted_until_utc: trustedUntilUtc,
            user: toAuthUserPresentation(identity),
            landing_route: identity.landingRoute,
          },
          { noStore: true },
        );
      }

      return replySuccess(
        req,
        reply,
        {
          access_token: rawSessionToken,
          session_id: sessionId,
          expires_at_utc: expiresAtUtc,
          idle_expires_at_utc: idleExpiresAtUtc,
          trusted_until_utc: trustedUntilUtc,
          user: toAuthUserPresentation(identity),
          landing_route: identity.landingRoute,
        },
        { noStore: true },
      );
    });
  }

  return { metrics };
}
