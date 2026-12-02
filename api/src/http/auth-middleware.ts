// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { AppError, type BigIntId } from '@tvastar/core';
import { withRlsTx, type PoolLike } from '@tvastar/db';
import type { ApiEnv } from '../config/env.js';
import {
  assertFreshReauth,
  authorizeRoute,
  loadSessionPolicyLimits,
  resolveAccessIdentity,
  resolveToolAdminContact,
  type AccessIdentity,
  type ClientKindCode,
  type SessionKindCode,
} from './access-policy.js';
import { applyStandardHeaders } from './error-handler.js';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  computeRequestSha256,
  extractIdempotencyKey,
  type IdempotentHttpMethod,
} from './idempotency.js';
import type { ApiMetricsRegistry } from './metrics.js';

export const SESSION_COOKIE_HTTPS = '__Host-tvastar_session' as const;
export const SESSION_COOKIE_HTTP = 'tvastar_session' as const;
export const OAUTH_COOKIE_HTTPS = '__Host-tvastar_oauth' as const;
export const OAUTH_COOKIE_HTTP = 'tvastar_oauth' as const;

export const SESSION_KIND = {
  WEB_COOKIE: 9871,
  MOBILE_BEARER: 9872,
} as const;

export const CLIENT_KIND = {
  WEB: 9497,
  ANDROID: 9498,
  IOS: 9499,
} as const;

const OPAQUE_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const HEX_64_RE = /^[0-9a-f]{64}$/;
const SLIDING_IDLE_TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export interface AuthMiddlewareDeps {
  readonly pool: PoolLike;
  readonly env: ApiEnv;
  readonly metrics?: ApiMetricsRegistry;
}

export interface AuthenticatedRequestContext {
  readonly identity: AccessIdentity;
  /** Held strictly in request-local memory so GET /api/v1/auth/me can derive CSRF; never logged (E13). */
  readonly rawSessionToken: string;
  readonly csrfTokenHash: string | null;
}

export interface AuthRouteOptions {
  readonly pool?: PoolLike;
  readonly env?: ApiEnv;
  readonly metrics?: ApiMetricsRegistry;
  /** DB `role_policy.allowed_actions` key (or any-of list) required to enter the handler. */
  readonly action?: string | readonly string[];
  /** DB `role_policy.allowed_screens` key (or any-of list) required to enter the handler. */
  readonly screen?: string | readonly string[];
  /** Allow any active signed-in role without consulting the static route map (e.g. GET /api/v1/auth/me). */
  readonly allowAnyAuthenticated?: boolean;
  /** Require `identity.commercialAllowed` (DM-W307). */
  readonly requireCommercial?: boolean;
  /** Require `identity.settingsKeeper` (DM-W459). */
  readonly requireSettingsKeeper?: boolean;
  /** Require internal staff (`identity.isOutside === false`). */
  readonly requireInternal?: boolean;
  /** Require fresh sign-in within 15 minutes (DM-W47, 13-auth §5.3). */
  readonly requireFreshReauth?: boolean;
  /** Skip sliding `last_seen_at` DB update (mandatory on GET /api/v1/auth/me for zero DB writes). */
  readonly zeroDbWrites?: boolean;
}

export interface AuthenticatedReadHandlerContext {
  readonly auth: AuthenticatedRequestContext;
  readonly req: FastifyRequest;
  readonly reply: FastifyReply;
}

export interface AuthenticatedWriteOptions extends AuthRouteOptions {
  /** Defaults to true on POST/PATCH (16 §2.3, §8); set false on `/auth/*` and Step-1 `/files/uploads`. */
  readonly requireIdempotencyKey?: boolean;
  /** Optional explicit route template for `api_idempotency.route_path`. */
  readonly routePath?: string;
  /** Optional HTTP status to persist on `api_idempotency` (defaults to `reply.statusCode` or 200). */
  readonly status?: number;
  /** Optional explicit payload value hashed for `request_sha256` (defaults to `req.body ?? {}`). */
  readonly idempotencyBody?: unknown;
}

export interface AuthenticatedWriteHandlerContext extends AuthenticatedReadHandlerContext {
  readonly idempotencyKey: string | null;
  readonly idempotencyRecordId: BigIntId | null;
}

const boundAppDeps = new WeakMap<FastifyInstance, AuthMiddlewareDeps>();
const requestAuthCache = new WeakMap<FastifyRequest, AuthenticatedRequestContext>();

export function bindAuthMiddlewareDeps(app: FastifyInstance, deps: AuthMiddlewareDeps): void {
  boundAppDeps.set(app, deps);
}

export function getBoundAuthMiddlewareDeps(app: FastifyInstance): AuthMiddlewareDeps | undefined {
  return boundAppDeps.get(app);
}

export function getSessionCookieName(env: ApiEnv): string {
  return env.isHttpsOrigin ? SESSION_COOKIE_HTTPS : SESSION_COOKIE_HTTP;
}

export function getOauthCookieName(env: ApiEnv): string {
  return env.isHttpsOrigin ? OAUTH_COOKIE_HTTPS : OAUTH_COOKIE_HTTP;
}

export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/**
 * Derives the session-bound 64-hex web CSRF token via HMAC-SHA-256 without storing raw tokens in PostgreSQL (13-auth §2.3, §3.4–§3.5, E13).
 */
export function deriveWebCsrfToken(csrfSecret: string, rawSessionToken: string): string {
  return createHmac('sha256', csrfSecret)
    .update(`csrf:${rawSessionToken}`, 'utf8')
    .digest('hex');
}

/**
 * Re-derives the web CSRF token for `GET /api/v1/auth/me` and verifies its SHA-256 against `auth_session.csrf_token_hash`,
 * supporting graceful key rotation via `TVASTAR_CSRF_SECRET_PREV`.
 */
export function resolveVerifiedWebCsrfToken(
  env: ApiEnv,
  rawSessionToken: string,
  storedCsrfHash: string,
): string | null {
  const primary = deriveWebCsrfToken(env.csrfSecret, rawSessionToken);
  if (timingSafeStringEqual(sha256Hex(primary), storedCsrfHash)) {
    return primary;
  }
  if (env.csrfSecretPrev !== null) {
    const previous = deriveWebCsrfToken(env.csrfSecretPrev, rawSessionToken);
    if (timingSafeStringEqual(sha256Hex(previous), storedCsrfHash)) {
      return previous;
    }
  }
  return null;
}

export function formatCookieHeader(
  name: string,
  value: string,
  maxAgeSeconds: number,
  isHttps: boolean,
): string {
  const parts = [`${name}=${value}`, 'Path=/'];
  if (isHttps) {
    parts.push('Secure');
  }
  parts.push('HttpOnly', 'SameSite=Lax', `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`);
  return parts.join('; ');
}

export function formatSessionCookie(env: ApiEnv, rawToken: string, maxAgeSeconds: number): string {
  return formatCookieHeader(getSessionCookieName(env), rawToken, maxAgeSeconds, env.isHttpsOrigin);
}

export function formatClearSessionCookie(env: ApiEnv): string {
  return formatCookieHeader(getSessionCookieName(env), '', 0, env.isHttpsOrigin);
}

export function formatOauthStateCookie(env: ApiEnv, rawState: string, maxAgeSeconds = 600): string {
  return formatCookieHeader(getOauthCookieName(env), rawState, maxAgeSeconds, env.isHttpsOrigin);
}

export function formatClearOauthStateCookie(env: ApiEnv): string {
  return formatCookieHeader(getOauthCookieName(env), '', 0, env.isHttpsOrigin);
}

export interface CookieReadResult {
  readonly present: boolean;
  readonly validValue: string | undefined;
}

/**
 * Reads a single 43-char base64url cookie value; refuses duplicate cookies (itam-org pattern).
 */
export function inspectOpaqueCookie(req: FastifyRequest, cookieName: string): CookieReadResult {
  const rawCookieHeader = req.headers.cookie;
  if (typeof rawCookieHeader !== 'string' || rawCookieHeader.trim() === '') {
    return { present: false, validValue: undefined };
  }
  const prefix = `${cookieName}=`;
  const matches = rawCookieHeader
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(prefix));
  if (matches.length === 0) {
    return { present: false, validValue: undefined };
  }
  if (matches.length !== 1) {
    return { present: true, validValue: undefined };
  }
  const value = matches[0]!.slice(prefix.length);
  return {
    present: true,
    validValue: OPAQUE_TOKEN_RE.test(value) ? value : undefined,
  };
}

export function readOpaqueCookie(req: FastifyRequest, cookieName: string): string | undefined {
  return inspectOpaqueCookie(req, cookieName).validValue;
}

export interface ExtractedCredential {
  readonly transport: 'cookie' | 'bearer';
  readonly rawToken: string;
}

/**
 * Extracts either web session cookie or Expo Bearer token.
 * Rejects any request carrying BOTH with `422 VALIDATION_FAILED` (13-auth §5.1, §7.4).
 */
export function extractAuthCredential(
  req: FastifyRequest,
  env: ApiEnv,
): ExtractedCredential | null {
  const cookieRes = inspectOpaqueCookie(req, getSessionCookieName(env));
  const rawAuthHeader = req.headers.authorization;
  const authHeader = Array.isArray(rawAuthHeader) ? rawAuthHeader[0] : rawAuthHeader;
  const hasBearer =
    typeof authHeader === 'string' && authHeader.trim().toLowerCase().startsWith('bearer ');

  if (cookieRes.present && hasBearer) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Send either a session cookie or an Authorization Bearer token, never both.',
      {
        details: {
          field_errors: [
            {
              field: 'authorization',
              reason: 'cannot be combined with session cookie',
            },
          ],
        },
      },
    );
  }

  if (hasBearer && typeof authHeader === 'string') {
    const token = authHeader.trim().slice('bearer '.length).trim();
    if (!OPAQUE_TOKEN_RE.test(token)) {
      throw new AppError('AUTH_REQUIRED', 'Invalid or malformed bearer token.');
    }
    return { transport: 'bearer', rawToken: token };
  }

  if (cookieRes.present) {
    if (cookieRes.validValue === undefined) {
      throw new AppError('AUTH_REQUIRED', 'Invalid or malformed session cookie.');
    }
    return { transport: 'cookie', rawToken: cookieRes.validValue };
  }

  return null;
}

interface LiveSessionRow {
  readonly session_id: string;
  readonly user_id: string;
  readonly csrf_token_hash: string | null;
  readonly session_kind_code: number | string;
  readonly client_kind_code: number | string;
  readonly reauth_at: Date | string;
  readonly idle_expires_at: Date | string | null;
  readonly expires_at: Date | string;
  readonly trusted_until: Date | string | null;
  readonly last_seen_at: Date | string;
  readonly revoked_at: Date | string | null;
  readonly user_active: boolean;
  readonly locked_until: Date | string | null;
}

function toIsoUtc(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

function toMs(val: Date | string): number {
  return val instanceof Date ? val.getTime() : Date.parse(val);
}

/**
 * Loads live session + user + DB `role_policy` + open `Zone -> City -> Cluster -> Store` scope from PostgreSQL.
 * Enforces all 5 live-session guards (13-auth §7.4, 20-shared §1.3) with zero JWT grace window.
 */
export async function authenticateRequest(
  req: FastifyRequest,
  deps: AuthMiddlewareDeps,
  opts?: { readonly zeroDbWrites?: boolean },
): Promise<AuthenticatedRequestContext> {
  const cached = requestAuthCache.get(req);
  if (cached !== undefined) {
    return cached;
  }

  const cred = extractAuthCredential(req, deps.env);
  if (cred === null) {
    throw new AppError('AUTH_REQUIRED', 'Authentication is required.');
  }

  const tokenHash = sha256Hex(cred.rawToken);
  const res = await deps.pool.query<LiveSessionRow>(
    `SELECT
       s.id::text AS session_id,
       s.user_id::text AS user_id,
       s.csrf_token_hash,
       s.session_kind_code,
       s.client_kind_code,
       s.reauth_at,
       s.idle_expires_at,
       s.expires_at,
       s.trusted_until,
       s.last_seen_at,
       s.revoked_at,
       u.active AS user_active,
       u.locked_until
     FROM tvastar.auth_session s
     JOIN tvastar.app_user u ON u.id = s.user_id
     WHERE s.token_hash = $1::text
     LIMIT 1`,
    [tokenHash],
  );

  const row = res.rows[0];
  if (row === undefined) {
    throw new AppError('AUTH_REQUIRED', 'Session not found or expired.');
  }

  const sessionKindCode = Number(row.session_kind_code) as SessionKindCode;
  const clientKindCode = Number(row.client_kind_code) as ClientKindCode;

  if (
    (cred.transport === 'cookie' && sessionKindCode !== SESSION_KIND.WEB_COOKIE) ||
    (cred.transport === 'bearer' && sessionKindCode !== SESSION_KIND.MOBILE_BEARER)
  ) {
    throw new AppError('AUTH_REQUIRED', 'Session transport does not match session kind.');
  }

  const nowMs = Date.now();

  // Guard 1 & 2: Instant revocation on session revoke or user deactivation (DM-W321, DM-W332)
  if (row.revoked_at !== null || !row.user_active) {
    deps.metrics?.incrementAuthEvent('session_revoked');
    const toolAdmin = await resolveToolAdminContact(deps.pool);
    throw new AppError(
      'SESSION_REVOKED',
      'Your session has been revoked or your account access has ended.',
      { details: { tool_admin: toolAdmin } },
    );
  }

  // Guard 3: Absolute session expiry
  if (toMs(row.expires_at) <= nowMs) {
    throw new AppError('AUTH_REQUIRED', 'Your session has expired. Please sign in again.');
  }

  // Guard 4: Sliding idle timeout (NULL for 30-day outside trusted Expo phones per DM-W332)
  if (row.idle_expires_at !== null && toMs(row.idle_expires_at) <= nowMs) {
    throw new AppError('AUTH_REQUIRED', 'Your session timed out due to inactivity. Please sign in again.');
  }

  // Guard 5: Account OTP lockout
  if (row.locked_until !== null && toMs(row.locked_until) > nowMs) {
    const toolAdmin = await resolveToolAdminContact(deps.pool);
    throw new AppError('AUTH_REQUIRED', 'Your account is temporarily locked.', {
      details: { tool_admin: toolAdmin },
    });
  }

  let effectiveIdleIso = row.idle_expires_at !== null ? toIsoUtc(row.idle_expires_at) : null;

  // Throttled 5-minute sliding idle touch (never runs on zeroDbWrites routes such as GET /api/v1/auth/me)
  if (opts?.zeroDbWrites !== true && nowMs - toMs(row.last_seen_at) >= SLIDING_IDLE_TOUCH_INTERVAL_MS) {
    const limits = await loadSessionPolicyLimits(deps.pool);
    const touchRes = await deps.pool.query<{ idle_expires_at: Date | string | null }>(
      `UPDATE tvastar.auth_session
       SET last_seen_at = now(),
           idle_expires_at = CASE
             WHEN idle_expires_at IS NULL THEN NULL
             ELSE LEAST(expires_at, now() + make_interval(hours => $2::integer))
           END
       WHERE id = $1::bigint
         AND revoked_at IS NULL
       RETURNING idle_expires_at`,
      [row.session_id, limits.staffIdleHours],
    );
    const touchedIdle = touchRes.rows[0]?.idle_expires_at;
    if (touchedIdle !== undefined) {
      effectiveIdleIso = touchedIdle !== null ? toIsoUtc(touchedIdle) : null;
    }
  }

  const identity = await resolveAccessIdentity(deps.pool, row.user_id, {
    sessionId: row.session_id,
    sessionKindCode,
    clientKindCode,
    reauthAtUtc: toIsoUtc(row.reauth_at),
    expiresAtUtc: toIsoUtc(row.expires_at),
    idleExpiresAtUtc: effectiveIdleIso,
    trustedUntilUtc: row.trusted_until !== null ? toIsoUtc(row.trusted_until) : null,
  });

  const authCtx: AuthenticatedRequestContext = {
    identity,
    rawSessionToken: cred.rawToken,
    csrfTokenHash: row.csrf_token_hash,
  };
  requestAuthCache.set(req, authCtx);
  return authCtx;
}

/**
 * Enforces `Origin === TVASTAR_AUTH_ORIGIN` and `timingSafeEqual(sha256(X-CSRF-Token), csrf_token_hash)`
 * on every non-GET/HEAD cookie-authenticated request (13-auth §5.1, §7.4, 16 §2.4).
 */
export function verifyCsrfForCookieWrite(
  req: FastifyRequest,
  authCtx: AuthenticatedRequestContext,
  env: ApiEnv,
  metrics?: ApiMetricsRegistry,
): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return;
  }
  if (authCtx.identity.sessionKindCode !== SESSION_KIND.WEB_COOKIE) {
    return;
  }

  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const rawCsrfHeader = req.headers['x-csrf-token'];
  const csrfHeader = Array.isArray(rawCsrfHeader) ? rawCsrfHeader[0] : rawCsrfHeader;

  if (
    origin !== env.authOrigin ||
    typeof csrfHeader !== 'string' ||
    !HEX_64_RE.test(csrfHeader) ||
    authCtx.csrfTokenHash === null ||
    !timingSafeStringEqual(sha256Hex(csrfHeader), authCtx.csrfTokenHash)
  ) {
    metrics?.incrementAuthEvent('csrf_fail');
    throw new AppError('CSRF_INVALID', 'Missing or invalid CSRF token or request origin.');
  }
}

function resolveMiddlewareDeps(req: FastifyRequest, opts?: AuthRouteOptions): AuthMiddlewareDeps {
  const bound = getBoundAuthMiddlewareDeps(req.server);
  const pool = opts?.pool ?? bound?.pool;
  const env = opts?.env ?? bound?.env;
  const metrics = opts?.metrics ?? bound?.metrics;
  if (pool === undefined || env === undefined) {
    throw new AppError(
      'INTERNAL_ERROR',
      'Authentication middleware dependencies are not bound to this Fastify instance.',
    );
  }
  return { pool, env, metrics };
}

function enforceRouteOptions(
  req: FastifyRequest,
  identity: AccessIdentity,
  opts?: AuthRouteOptions,
): void {
  if (opts?.requireFreshReauth === true) {
    assertFreshReauth(identity.reauthAtUtc);
  }
  if (opts?.requireInternal === true && identity.isOutside) {
    throw new AppError('FORBIDDEN_ROLE', 'This route is restricted to internal staff.');
  }
  if (opts?.requireCommercial === true && !identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
  }
  if (opts?.requireSettingsKeeper === true && !identity.settingsKeeper) {
    throw new AppError('FORBIDDEN_ROLE', 'This route requires a Settings keeper role.');
  }

  if (opts?.action !== undefined) {
    const actions = typeof opts.action === 'string' ? [opts.action] : opts.action;
    if (!actions.some((a) => identity.allowedActions.has(a))) {
      throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
    }
    return;
  }

  if (opts?.screen !== undefined) {
    const screens = typeof opts.screen === 'string' ? [opts.screen] : opts.screen;
    if (!screens.some((s) => identity.allowedScreens.has(s))) {
      throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit viewing this screen.');
    }
    return;
  }

  if (opts?.allowAnyAuthenticated === true) {
    return;
  }

  const routePattern = req.routeOptions?.url ?? req.url;
  if (!authorizeRoute(identity, req.method, routePattern)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit access to this route.');
  }
}

/**
 * Wraps an authenticated read handler with live session auth, DB `role_policy` route check,
 * and `withRlsTx` setting all 10 `app.*` PostgreSQL RLS GUCs.
 */
export async function withAuthenticatedRead<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  opts: AuthRouteOptions,
  fn: (
    tx: PoolClient,
    identity: AccessIdentity,
    ctx: AuthenticatedReadHandlerContext,
  ) => Promise<T>,
): Promise<T> {
  const deps = resolveMiddlewareDeps(req, opts);
  const auth = await authenticateRequest(req, deps, { zeroDbWrites: opts.zeroDbWrites });
  enforceRouteOptions(req, auth.identity, opts);
  return withRlsTx(deps.pool, auth.identity, (tx) => fn(tx, auth.identity, { auth, req, reply }));
}

function toIdempotentMethod(method: string): IdempotentHttpMethod {
  const upper = method.toUpperCase();
  if (upper === 'PATCH') return 'PATCH';
  if (upper === 'DELETE') return 'DELETE';
  return 'POST';
}

/**
 * Wraps an authenticated mutating handler with live session auth, web CSRF check, DB `role_policy` check,
 * `Idempotency-Key` claim/replay on `tvastar.api_idempotency` inside the same `withRlsTx` transaction,
 * and automatic 2xx response persistence before COMMIT (16-api §§8–9).
 */
export async function withAuthenticatedWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  opts: AuthenticatedWriteOptions,
  fn: (
    tx: PoolClient,
    identity: AccessIdentity,
    ctx: AuthenticatedWriteHandlerContext,
  ) => Promise<T>,
): Promise<T> {
  const deps = resolveMiddlewareDeps(req, opts);
  const auth = await authenticateRequest(req, deps);
  verifyCsrfForCookieWrite(req, auth, deps.env, deps.metrics);
  enforceRouteOptions(req, auth.identity, opts);

  const upperMethod = req.method.toUpperCase();
  const defaultRequireIdem = upperMethod === 'POST' || upperMethod === 'PATCH';
  const requireIdempotencyKey = opts.requireIdempotencyKey ?? defaultRequireIdem;
  const idempotencyKey = extractIdempotencyKey(req, { required: requireIdempotencyKey });
  const routePath = opts.routePath ?? req.routeOptions?.url ?? (req.url.split('?')[0] ?? req.url);

  if (idempotencyKey === null) {
    return withRlsTx(deps.pool, auth.identity, (tx) =>
      fn(tx, auth.identity, {
        auth,
        req,
        reply,
        idempotencyKey: null,
        idempotencyRecordId: null,
      }),
    );
  }

  const requestSha256 = computeRequestSha256(
    opts.idempotencyBody !== undefined ? opts.idempotencyBody : (req.body ?? {}),
  );

  return withRlsTx(deps.pool, auth.identity, async (tx) => {
    const claim = await claimIdempotencyKey(tx, {
      userId: auth.identity.userId,
      idempotencyKey,
      httpMethod: toIdempotentMethod(upperMethod),
      routePath,
      requestSha256,
    });

    if (claim.status === 'replay') {
      applyStandardHeaders(req, reply);
      reply.code(claim.httpStatus);
      return claim.responseJson as T;
    }

    const responsePayload = await fn(tx, auth.identity, {
      auth,
      req,
      reply,
      idempotencyKey,
      idempotencyRecordId: claim.recordId,
    });

    const resolvedStatus =
      opts.status ??
      (reply.statusCode >= 200 && reply.statusCode < 300 ? reply.statusCode : 200);
    if (resolvedStatus >= 200 && resolvedStatus < 300) {
      await completeIdempotencyKey(tx, claim.recordId, resolvedStatus, responsePayload);
    }
    return responsePayload;
  });
}
