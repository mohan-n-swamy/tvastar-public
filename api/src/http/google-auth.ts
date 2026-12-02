// rigor: small (leaf worker under repo-root .rigor.md)
import {
  createHash,
  createPublicKey,
  verify as cryptoVerify,
  type JsonWebKey,
} from 'node:crypto';
import { z } from 'zod';
import { AppError, ROLE_CODE, type BigIntId, type ToolAdminContact, type UtcInstant } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, type PoolLike } from '@tvastar/db';
import type { ApiEnv } from '../config/env.js';
import {
  loadSessionPolicyLimits,
  resolveAccessIdentity,
  resolveToolAdminContact,
  toAuthUserPresentation,
  type AuthUserPresentation,
  type ClientKindCode,
} from './access-policy.js';
import {
  CLIENT_KIND,
  SESSION_KIND,
  deriveWebCsrfToken,
  formatOauthStateCookie,
  formatSessionCookie,
  generateOpaqueToken,
  sha256Hex,
  timingSafeStringEqual,
} from './auth-middleware.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS: ReadonlySet<string> = new Set([
  'https://accounts.google.com',
  'accounts.google.com',
]);

const JWKS_CACHE_TTL_MS = 300_000;
const GOOGLE_FETCH_TIMEOUT_MS = 10_000;
const GOOGLE_MAX_RESPONSE_BYTES = 256 * 1024;
const JWT_MAX_LENGTH = 32_768;
const JWT_SHAPE_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const AUDIT_EVENT_SIGN_IN = 9913 as const;
const AUDIT_EVENT_AUTH_FAIL = 9994 as const;

export interface VerifiedGoogleIdentity {
  readonly sub: string;
  readonly emailCi: string;
  readonly hd: string;
}

export interface VerifyGoogleIdTokenOptions {
  readonly expectedNonce: string | null;
  readonly allowedClientIds: readonly string[];
  readonly allowedDomains: readonly string[];
  readonly nowMs?: number;
}

export interface GoogleOidcClient {
  exchangeCodeForIdToken(code: string, codeVerifier: string, env: ApiEnv): Promise<string>;
  verifyIdToken(idToken: string, opts: VerifyGoogleIdTokenOptions): Promise<VerifiedGoogleIdentity>;
}

export interface GoogleWebStartResult {
  readonly authorizeUrl: string;
  readonly stateCookieHeader: string;
}

export type GoogleWebCallbackResult =
  | {
      readonly kind: 'reauth';
      readonly redirectPath: string;
    }
  | {
      readonly kind: 'login';
      readonly redirectPath: string;
      readonly sessionCookieHeader: string;
      readonly sessionId: BigIntId;
    };

export interface GoogleMobileSignInResult {
  readonly access_token: string;
  readonly session_id: BigIntId;
  readonly expires_at_utc: UtcInstant;
  readonly idle_expires_at_utc: UtcInstant | null;
  readonly trusted_until_utc: UtcInstant | null;
  readonly user: AuthUserPresentation;
  readonly landing_route: string;
}

export const GoogleMobileSignInBodySchema = z
  .object({
    id_token: z.string().min(1).max(JWT_MAX_LENGTH),
    client_kind_code: z.union([z.literal(CLIENT_KIND.ANDROID), z.literal(CLIENT_KIND.IOS)]),
    device_id: z.string().trim().min(8).max(128),
    device_label: z.string().trim().min(1).max(160),
    nonce: z.string().min(1).max(256).optional(),
  })
  .strict();

export type GoogleMobileSignInBody = z.infer<typeof GoogleMobileSignInBodySchema>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function fetchPinnedJson(
  fetcher: typeof fetch,
  url: string,
  init: RequestInit = {},
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetcher(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'Google authentication service is temporarily unavailable. Please retry.',
      { cause: err },
    );
  }

  if (!response.ok) {
    if (response.status >= 500 || response.status === 429) {
      throw new AppError(
        'DEPENDENCY_UNAVAILABLE',
        'Google authentication service is temporarily unavailable. Please retry.',
      );
    }
    throw new AppError('AUTH_REQUIRED', 'Google sign-in token exchange was refused.');
  }

  if (response.body === null) {
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'Google authentication service returned an empty response.',
    );
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.length;
      if (totalBytes > GOOGLE_MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new AppError(
          'DEPENDENCY_UNAVAILABLE',
          'Google authentication response exceeded the allowed size limit.',
        );
      }
      chunks.push(value);
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'Failed to read Google authentication response. Please retry.',
      { cause: err },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (err) {
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'Google authentication service returned malformed JSON.',
      { cause: err },
    );
  }

  if (!isPlainObject(parsed)) {
    throw new AppError(
      'DEPENDENCY_UNAVAILABLE',
      'Google authentication service returned an unexpected payload.',
    );
  }
  return parsed;
}

/**
 * RS256 Google OIDC JWKS verifier + PKCE token exchanger adapted from `itam-org/src/http/google-auth.ts`.
 * Enforces pinned endpoints, 5-minute JWKS cache with unknown-kid refresh, 256 KB cap, 10s timeout,
 * `redirect: 'error'`, strict `RS256` + `kid`, `iss`/`aud`/`azp`/`exp`/`iat`/`nbf`/`nonce`, `email_verified`,
 * and configurable `AUTH_ALLOWED_DOMAINS` (`DM-W396`).
 */
export function createGoogleOidcClient(fetcher: typeof fetch = fetch): GoogleOidcClient {
  let cachedJwks: { keys: JsonWebKey[]; expiresAtMs: number } | undefined;

  async function loadJwksKeys(requiredKid: string, nowMs: number): Promise<readonly JsonWebKey[]> {
    if (
      cachedJwks === undefined ||
      cachedJwks.expiresAtMs <= nowMs ||
      !cachedJwks.keys.some((k) => (k as Record<string, unknown>)['kid'] === requiredKid)
    ) {
      const payload = await fetchPinnedJson(fetcher, GOOGLE_JWKS_ENDPOINT);
      if (!Array.isArray(payload['keys'])) {
        throw new AppError(
          'DEPENDENCY_UNAVAILABLE',
          'Google signing keys payload is malformed. Please retry.',
        );
      }
      const validKeys = payload['keys'].filter(isPlainObject) as JsonWebKey[];
      cachedJwks = { keys: validKeys, expiresAtMs: nowMs + JWKS_CACHE_TTL_MS };
    }
    return cachedJwks.keys;
  }

  return {
    async exchangeCodeForIdToken(
      code: string,
      codeVerifier: string,
      env: ApiEnv,
    ): Promise<string> {
      const body = new URLSearchParams({
        code,
        code_verifier: codeVerifier,
        client_id: env.googleWebClientId,
        client_secret: env.googleWebClientSecret,
        redirect_uri: `${env.authOrigin}/api/v1/auth/google/callback`,
        grant_type: 'authorization_code',
      });

      const tokenPayload = await fetchPinnedJson(fetcher, GOOGLE_TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      const idToken = tokenPayload['id_token'];
      if (typeof idToken !== 'string' || idToken.length === 0) {
        throw new AppError('AUTH_REQUIRED', 'Google did not return an ID token.');
      }
      return idToken;
    },

    async verifyIdToken(
      idToken: string,
      opts: VerifyGoogleIdTokenOptions,
    ): Promise<VerifiedGoogleIdentity> {
      const nowMs = opts.nowMs ?? Date.now();
      if (idToken.length > JWT_MAX_LENGTH || !JWT_SHAPE_RE.test(idToken)) {
        throw new AppError('AUTH_REQUIRED', 'Invalid Google ID token format.');
      }

      const parts = idToken.split('.');
      const head = parts[0]!;
      const body = parts[1]!;
      const signature = parts[2]!;

      let header: unknown;
      let claims: unknown;
      try {
        header = JSON.parse(Buffer.from(head, 'base64url').toString('utf8'));
        claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      } catch {
        throw new AppError('AUTH_REQUIRED', 'Malformed Google ID token payload.');
      }

      if (
        !isPlainObject(header) ||
        header['alg'] !== 'RS256' ||
        typeof header['kid'] !== 'string' ||
        header['kid'].length === 0 ||
        !isPlainObject(claims)
      ) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token header must use RS256 with a key ID.');
      }

      const kid = header['kid'];
      const keys = await loadJwksKeys(kid, nowMs);
      const matchingKeys = keys.filter((k) => {
        const rec = k as Record<string, unknown>;
        return (
          rec['kid'] === kid &&
          rec['kty'] === 'RSA' &&
          rec['alg'] === 'RS256' &&
          rec['use'] === 'sig'
        );
      });
      if (matchingKeys.length !== 1) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token signing key could not be verified.');
      }

      let signatureOk = false;
      try {
        const publicKey = createPublicKey({ key: matchingKeys[0]!, format: 'jwk' });
        signatureOk = cryptoVerify(
          'RSA-SHA256',
          Buffer.from(`${head}.${body}`, 'utf8'),
          publicKey,
          Buffer.from(signature, 'base64url'),
        );
      } catch {
        signatureOk = false;
      }
      if (!signatureOk) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token signature verification failed.');
      }

      const nowSec = nowMs / 1000;
      const iss = claims['iss'];
      const aud = claims['aud'];
      const azp = claims['azp'];
      const exp = claims['exp'];
      const iat = claims['iat'];
      const nbf = claims['nbf'];
      const nonce = claims['nonce'];
      const emailVerified = claims['email_verified'];
      const hd = claims['hd'];
      const email = claims['email'];
      const sub = claims['sub'];

      if (typeof iss !== 'string' || !GOOGLE_ISSUERS.has(iss)) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token issuer is invalid.');
      }
      if (typeof aud !== 'string' || !opts.allowedClientIds.includes(aud)) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token audience is not allowed.');
      }
      if (azp !== undefined && (typeof azp !== 'string' || !opts.allowedClientIds.includes(azp))) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token authorized party is not allowed.');
      }
      if (typeof exp !== 'number' || !Number.isFinite(exp) || exp <= nowSec) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token has expired.');
      }
      if (typeof iat !== 'number' || !Number.isFinite(iat) || iat > nowSec + 60) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token issued-at timestamp is invalid.');
      }
      if (nbf !== undefined && (typeof nbf !== 'number' || !Number.isFinite(nbf) || nbf > nowSec)) {
        throw new AppError('AUTH_REQUIRED', 'Google ID token is not yet valid.');
      }
      if (opts.expectedNonce !== null) {
        if (typeof nonce !== 'string' || !timingSafeStringEqual(nonce, opts.expectedNonce)) {
          throw new AppError('AUTH_REQUIRED', 'Google ID token nonce mismatch.');
        }
      }
      if (emailVerified !== true) {
        throw new AppError('AUTH_REQUIRED', 'Google account email address is not verified.');
      }
      if (typeof sub !== 'string' || sub.length < 1 || sub.length > 255) {
        throw new AppError('AUTH_REQUIRED', 'Google account subject identifier is invalid.');
      }

      const allowedSet = new Set(opts.allowedDomains.map((d) => d.toLowerCase()));
      const hdLower = typeof hd === 'string' ? hd.trim().toLowerCase() : '';
      if (hdLower === '' || !allowedSet.has(hdLower)) {
        throw new AppError(
          'AUTH_DOMAIN_DENIED',
          'Your Google account domain is not permitted to sign in to Tvastar.',
        );
      }

      if (typeof email !== 'string') {
        throw new AppError('AUTH_DOMAIN_DENIED', 'Google account email is missing.');
      }
      const emailCi = email.trim().toLowerCase();
      const emailParts = emailCi.split('@');
      if (
        emailParts.length !== 2 ||
        emailParts[0] === '' ||
        emailParts[1] !== hdLower ||
        !allowedSet.has(emailParts[1])
      ) {
        throw new AppError(
          'AUTH_DOMAIN_DENIED',
          'Your Google account email domain does not match an allowed company domain.',
        );
      }

      return { sub, emailCi, hd: hdLower };
    },
  };
}

export function validateSafeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/tasks';
  const trimmed = raw.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 512 ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return '/tasks';
  }
  return trimmed;
}

function attachToolAdminToError(err: AppError, toolAdmin: ToolAdminContact): AppError {
  return new AppError(err.code, err.message, {
    details: { ...(err.details ?? {}), tool_admin: toolAdmin },
    retryAfterSeconds: err.retryAfterSeconds,
    cause: err,
  });
}

/** Starts Web Google OAuth 2.0 PKCE + state + nonce flow (`GET /api/v1/auth/google/start`, 13-auth §3.2). */
export async function startGoogleWebLogin(
  pool: PoolLike,
  env: ApiEnv,
  input: {
    readonly redirectPath?: unknown;
    readonly reauthForUserId: BigIntId | null;
    readonly priorStateCookie?: string;
  },
): Promise<GoogleWebStartResult> {
  const redirectPath = validateSafeRedirectPath(input.redirectPath);
  const state = generateOpaqueToken();
  const codeVerifier = generateOpaqueToken();
  const nonce = generateOpaqueToken();
  const stateHash = sha256Hex(state);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM tvastar.auth_oauth_state WHERE expires_at <= now()');
    if (input.priorStateCookie !== undefined) {
      await client.query('DELETE FROM tvastar.auth_oauth_state WHERE state_hash = $1::text', [
        sha256Hex(input.priorStateCookie),
      ]);
    }
    await client.query(
      `INSERT INTO tvastar.auth_oauth_state (
         state_hash,
         code_verifier,
         nonce,
         redirect_path,
         reauth_for,
         expires_at
       )
       VALUES ($1::text, $2::text, $3::text, $4::text, $5::bigint, now() + interval '10 minutes')`,
      [stateHash, codeVerifier, nonce, redirectPath, input.reauthForUserId],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }

  const codeChallenge = createHash('sha256').update(codeVerifier, 'utf8').digest('base64url');
  const params = new URLSearchParams({
    client_id: env.googleWebClientId,
    redirect_uri: `${env.authOrigin}/api/v1/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  if (env.allowedDomains.length === 1) {
    params.set('hd', env.allowedDomains[0]!);
  }
  if (input.reauthForUserId !== null) {
    params.set('prompt', 'select_account');
    params.set('max_age', '0');
  }

  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.search = params.toString();

  return {
    authorizeUrl: url.toString(),
    stateCookieHeader: formatOauthStateCookie(env, state, 600),
  };
}

interface StaffUserRow {
  readonly id: string;
  readonly is_outside: boolean;
  readonly active: boolean;
}

interface GoogleIdentityRow {
  readonly user_id: string;
  readonly google_sub: string;
}

interface CreatedStaffSession {
  readonly sessionId: BigIntId;
  readonly rawSessionToken: string;
  readonly expiresAtUtc: UtcInstant;
  readonly idleExpiresAtUtc: UtcInstant;
  readonly maxAgeSeconds: number;
  readonly userId: BigIntId;
  readonly roleCodes: readonly number[];
}

async function logStaffAuthFailureAndCommit(
  pool: PoolLike,
  userId: BigIntId,
  failureCode: number,
  clientKindCode: ClientKindCode,
): Promise<void> {
  try {
    await recordAuditEvent(pool, {
      actorUserId: userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_AUTH_FAIL,
      subjectTable: 'app_user',
      subjectId: userId,
      delta: {
        meta: {
          client_kind_code: clientKindCode,
          failure_code: failureCode,
        },
      },
    });
  } catch {
    // Failure audit logging must not mask the auth refusal
  }
}

async function bindGoogleIdentityAndMintStaffSession(
  pool: PoolLike,
  env: ApiEnv,
  verified: VerifiedGoogleIdentity,
  opts: {
    readonly clientKindCode: ClientKindCode;
    readonly deviceId: string | null;
    readonly deviceLabel: string | null;
    readonly reauthForUserId: BigIntId | null;
    readonly existingSessionToken: string | undefined;
  },
): Promise<{ readonly kind: 'reauth' } | { readonly kind: 'session'; readonly session: CreatedStaffSession }> {
  const toolAdmin = await resolveToolAdminContact(pool);
  const limits = await loadSessionPolicyLimits(pool);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let userRes = await client.query<StaffUserRow>(
      `SELECT id::text AS id, is_outside, active
       FROM tvastar.app_user
       WHERE email_ci = $1::text
         AND active = true
       LIMIT 1
       FOR UPDATE`,
      [verified.emailCi],
    );
    let user = userRes.rows[0];

    // Auto-bootstrap initial Tool Admin / Key Player on first Google SSO sign-in when listed in TVASTAR_BOOTSTRAP_ADMIN_EMAIL
    const bootstrapMatch =
      user === undefined && opts.reauthForUserId === null
        ? env.bootstrapAdmins.find((b) => b.emailCi === verified.emailCi)
        : undefined;
    if (bootstrapMatch !== undefined) {
      await client.query(`SET LOCAL app.scope_all = 'on'`);
      await client.query(`SET LOCAL app.role_codes = '9020'`);
      const defaultDisplayName = verified.emailCi.split('@')[0] ?? 'Tvastar Admin';
      const existingAny = await client.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.app_user
          WHERE email_ci = $1::text
          ORDER BY active DESC, id DESC
          LIMIT 1
          FOR UPDATE`,
        [verified.emailCi],
      );
      let newUserId: string;
      if (existingAny.rows[0]) {
        newUserId = existingAny.rows[0].id;
        await client.query(
          `UPDATE tvastar.app_user
              SET active = true,
                  deactivated_at = NULL,
                  is_outside = false,
                  version = version + 1
            WHERE id = $1::bigint`,
          [newUserId],
        );
      } else {
        const insUser = await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, active)
           VALUES ($1::text, $2::text, false, true)
           RETURNING id::text AS id`,
          [verified.emailCi, defaultDisplayName],
        );
        newUserId = insUser.rows[0]!.id;
      }
      for (const rc of bootstrapMatch.roleCodes) {
        await client.query(
          `INSERT INTO tvastar.user_role_grant (user_id, role_code)
           SELECT $1::bigint, $2::smallint
           WHERE NOT EXISTS (
             SELECT 1 FROM tvastar.user_role_grant
              WHERE user_id = $1::bigint AND role_code = $2::smallint AND revoked_at IS NULL
           )`,
          [newUserId, rc],
        );
      }
      await recordAuditEvent(client, {
        actorUserId: newUserId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9922,
        subjectTable: 'app_user',
        subjectId: newUserId,
        delta: {
          after: {
            role_codes: [...bootstrapMatch.roleCodes],
            bootstrap: true,
          },
        },
      });
      userRes = await client.query<StaffUserRow>(
        `SELECT id::text AS id, is_outside, active
         FROM tvastar.app_user
         WHERE id = $1::bigint
         LIMIT 1
         FOR UPDATE`,
        [newUserId],
      );
      user = userRes.rows[0];
    }

    if (user === undefined) {
      await client.query('ROLLBACK');
      throw new AppError(
        'ACCOUNT_NOT_PROVISIONED',
        'No active Tvastar staff account exists for this Google email. Contact the Tool admin.',
        { details: { tool_admin: toolAdmin } },
      );
    }

    if (user.is_outside) {
      await client.query('ROLLBACK');
      await logStaffAuthFailureAndCommit(pool, user.id, 1, opts.clientKindCode);
      throw new AppError(
        'FORBIDDEN_ROLE',
        'Outside parties sign in with an emailed one-time code.',
        { details: { tool_admin: toolAdmin } },
      );
    }

    // Bind or verify permanent google_sub (E2, 13-auth §3.4 step 6)
    const bindRes = await client.query<GoogleIdentityRow>(
      `SELECT user_id::text AS user_id, google_sub
       FROM tvastar.user_google_identity
       WHERE user_id = $1::bigint OR google_sub = $2::text
       FOR UPDATE`,
      [user.id, verified.sub],
    );
    if (bindRes.rows.length === 0) {
      await client.query(
        `INSERT INTO tvastar.user_google_identity (user_id, google_sub)
         VALUES ($1::bigint, $2::text)`,
        [user.id, verified.sub],
      );
    } else {
      const matched =
        bindRes.rows.length === 1 &&
        bindRes.rows[0]!.user_id === user.id &&
        bindRes.rows[0]!.google_sub === verified.sub;
      if (!matched) {
        await client.query('ROLLBACK');
        await logStaffAuthFailureAndCommit(pool, user.id, 2, opts.clientKindCode);
        throw new AppError(
          'AUTH_REQUIRED',
          'This Google account does not match your bound Tvastar identity. Contact the Tool admin to rebind.',
          { details: { tool_admin: toolAdmin } },
        );
      }
    }

    // Require at least one active role grant joined to live role_policy + state_codes
    const grantRes = await client.query<{ role_code: number | string }>(
      `SELECT g.role_code
       FROM tvastar.user_role_grant g
       JOIN tvastar.role_policy rp ON rp.role_code = g.role_code
       JOIN tvastar.state_codes sc ON sc.code = g.role_code AND sc.active = true
       WHERE g.user_id = $1::bigint
         AND g.revoked_at IS NULL`,
      [user.id],
    );
    const roleCodes = [...new Set(grantRes.rows.map((r) => Number(r.role_code)))].sort(
      (a, b) => a - b,
    );
    if (roleCodes.length === 0) {
      await client.query('ROLLBACK');
      await logStaffAuthFailureAndCommit(pool, user.id, 3, opts.clientKindCode);
      throw new AppError(
        'ACCOUNT_NOT_PROVISIONED',
        'No active Tvastar role is assigned to your account. Contact the Tool admin.',
        { details: { tool_admin: toolAdmin } },
      );
    }

    // Sensitive-action re-auth path: refresh reauth_at on the existing web session only (13-auth §3.2 step 2)
    if (opts.reauthForUserId !== null) {
      if (opts.reauthForUserId !== user.id || opts.existingSessionToken === undefined) {
        await client.query('ROLLBACK');
        await logStaffAuthFailureAndCommit(pool, user.id, 4, opts.clientKindCode);
        throw new AppError(
          'AUTH_REQUIRED',
          'Fresh sign-in must use the same account as your current session.',
          { details: { tool_admin: toolAdmin } },
        );
      }

      const reauthRes = await client.query<{ id: string }>(
        `UPDATE tvastar.auth_session
         SET reauth_at = now(),
             last_seen_at = now()
         WHERE token_hash = $1::text
           AND user_id = $2::bigint
           AND revoked_at IS NULL
           AND expires_at > now()
         RETURNING id::text AS id`,
        [sha256Hex(opts.existingSessionToken), user.id],
      );
      const updatedSession = reauthRes.rows[0];
      if (updatedSession === undefined) {
        await client.query('ROLLBACK');
        throw new AppError('AUTH_REQUIRED', 'Current session is no longer active.');
      }

      await recordAuditEvent(client, {
        actorUserId: user.id,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_EVENT_SIGN_IN,
        subjectTable: 'auth_session',
        subjectId: updatedSession.id,
        delta: {
          meta: {
            session_kind_code: SESSION_KIND.WEB_COOKIE,
            client_kind_code: opts.clientKindCode,
            reauth: true,
          },
        },
      });
      await client.query('COMMIT');
      return { kind: 'reauth' };
    }

    // Fresh staff session minting
    const isWeb = opts.clientKindCode === CLIENT_KIND.WEB;
    const sessionKindCode = isWeb ? SESSION_KIND.WEB_COOKIE : SESSION_KIND.MOBILE_BEARER;
    const rawSessionToken = generateOpaqueToken();
    const tokenHash = sha256Hex(rawSessionToken);
    const csrfTokenHash = isWeb
      ? sha256Hex(deriveWebCsrfToken(env.csrfSecret, rawSessionToken))
      : null;

    const sessRes = await client.query<{
      id: string;
      expires_at: Date | string;
      idle_expires_at: Date | string;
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
         false,
         NULL,
         now(),
         now() + make_interval(hours => $8::integer),
         now() + make_interval(days => $9::integer)
       )
       RETURNING id::text AS id, expires_at, idle_expires_at`,
      [
        user.id,
        tokenHash,
        csrfTokenHash,
        sessionKindCode,
        opts.clientKindCode,
        opts.deviceId,
        opts.deviceLabel,
        limits.staffIdleHours,
        limits.staffMaxDays,
      ],
    );
    const sessRow = sessRes.rows[0]!;

    await client.query('UPDATE tvastar.app_user SET last_login_at = now() WHERE id = $1::bigint', [
      user.id,
    ]);

    await recordAuditEvent(client, {
      actorUserId: user.id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_SIGN_IN,
      subjectTable: 'auth_session',
      subjectId: sessRow.id,
      delta: {
        meta: {
          session_kind_code: sessionKindCode,
          client_kind_code: opts.clientKindCode,
        },
      },
    });

    await client.query('COMMIT');

    const expiresAtUtc =
      sessRow.expires_at instanceof Date
        ? sessRow.expires_at.toISOString()
        : new Date(sessRow.expires_at).toISOString();
    const idleExpiresAtUtc =
      sessRow.idle_expires_at instanceof Date
        ? sessRow.idle_expires_at.toISOString()
        : new Date(sessRow.idle_expires_at).toISOString();

    return {
      kind: 'session',
      session: {
        sessionId: sessRow.id,
        rawSessionToken,
        expiresAtUtc,
        idleExpiresAtUtc,
        maxAgeSeconds: limits.staffMaxDays * 24 * 60 * 60,
        userId: user.id,
        roleCodes,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/** Completes Web Google OAuth callback (`GET /api/v1/auth/google/callback`, 13-auth §3.2). */
export async function completeGoogleWebCallback(
  pool: PoolLike,
  env: ApiEnv,
  oidc: GoogleOidcClient,
  input: {
    readonly queryCode: unknown;
    readonly queryState: unknown;
    readonly stateCookie: string | undefined;
    readonly existingSessionToken: string | undefined;
  },
): Promise<GoogleWebCallbackResult> {
  if (
    input.stateCookie === undefined ||
    typeof input.queryState !== 'string' ||
    !timingSafeStringEqual(input.stateCookie, input.queryState) ||
    typeof input.queryCode !== 'string' ||
    input.queryCode.length < 1 ||
    input.queryCode.length > 4096
  ) {
    throw new AppError('AUTH_REQUIRED', 'Invalid or expired Google sign-in state.');
  }

  const consumeRes = await pool.query<{
    code_verifier: string;
    nonce: string;
    redirect_path: string;
    reauth_for: string | null;
  }>(
    `UPDATE tvastar.auth_oauth_state
     SET consumed_at = now()
     WHERE state_hash = $1::text
       AND consumed_at IS NULL
       AND expires_at > now()
     RETURNING code_verifier, nonce, redirect_path, reauth_for::text AS reauth_for`,
    [sha256Hex(input.stateCookie)],
  );
  const pending = consumeRes.rows[0];
  if (pending === undefined) {
    throw new AppError('AUTH_REQUIRED', 'Google sign-in state has expired or was already used.');
  }

  const idToken = await oidc.exchangeCodeForIdToken(input.queryCode, pending.code_verifier, env);

  let verified: VerifiedGoogleIdentity;
  try {
    verified = await oidc.verifyIdToken(idToken, {
      expectedNonce: pending.nonce,
      allowedClientIds: [env.googleWebClientId],
      allowedDomains: env.allowedDomains,
    });
  } catch (err) {
    if (err instanceof AppError && (err.code === 'AUTH_DOMAIN_DENIED' || err.code === 'AUTH_REQUIRED')) {
      const toolAdmin = await resolveToolAdminContact(pool);
      throw attachToolAdminToError(err, toolAdmin);
    }
    throw err;
  }

  const outcome = await bindGoogleIdentityAndMintStaffSession(pool, env, verified, {
    clientKindCode: CLIENT_KIND.WEB,
    deviceId: null,
    deviceLabel: null,
    reauthForUserId: pending.reauth_for,
    existingSessionToken: input.existingSessionToken,
  });

  const safeRedirect = validateSafeRedirectPath(pending.redirect_path);
  if (outcome.kind === 'reauth') {
    return { kind: 'reauth', redirectPath: safeRedirect };
  }

  const isSoleToolAdmin =
    outcome.session.roleCodes.length === 1 && outcome.session.roleCodes[0] === ROLE_CODE.TOOL_ADMIN;
  const finalRedirect = isSoleToolAdmin && safeRedirect === '/tasks' ? '/admin/users' : safeRedirect;

  return {
    kind: 'login',
    redirectPath: finalRedirect,
    sessionCookieHeader: formatSessionCookie(
      env,
      outcome.session.rawSessionToken,
      outcome.session.maxAgeSeconds,
    ),
    sessionId: outcome.session.sessionId,
  };
}

/** Completes Expo mobile native Google ID-token sign-in (`POST /api/v1/auth/google/mobile`, 13-auth §3.3). */
export async function completeGoogleMobileLogin(
  pool: PoolLike,
  env: ApiEnv,
  oidc: GoogleOidcClient,
  rawBody: unknown,
): Promise<GoogleMobileSignInResult> {
  const body = GoogleMobileSignInBodySchema.parse(rawBody);

  let verified: VerifiedGoogleIdentity;
  try {
    verified = await oidc.verifyIdToken(body.id_token, {
      expectedNonce: body.nonce ?? null,
      allowedClientIds: [
        env.googleWebClientId,
        env.googleAndroidClientId,
        env.googleIosClientId,
      ],
      allowedDomains: env.allowedDomains,
    });
  } catch (err) {
    if (err instanceof AppError && (err.code === 'AUTH_DOMAIN_DENIED' || err.code === 'AUTH_REQUIRED')) {
      const toolAdmin = await resolveToolAdminContact(pool);
      throw attachToolAdminToError(err, toolAdmin);
    }
    throw err;
  }

  const outcome = await bindGoogleIdentityAndMintStaffSession(pool, env, verified, {
    clientKindCode: body.client_kind_code,
    deviceId: body.device_id,
    deviceLabel: body.device_label,
    reauthForUserId: null,
    existingSessionToken: undefined,
  });

  if (outcome.kind !== 'session') {
    throw new AppError('INTERNAL_ERROR', 'Unexpected re-auth outcome during mobile sign-in.');
  }

  const nowIso = new Date().toISOString();
  const identity = await resolveAccessIdentity(pool, outcome.session.userId, {
    sessionId: outcome.session.sessionId,
    sessionKindCode: SESSION_KIND.MOBILE_BEARER,
    clientKindCode: body.client_kind_code,
    reauthAtUtc: nowIso,
    expiresAtUtc: outcome.session.expiresAtUtc,
    idleExpiresAtUtc: outcome.session.idleExpiresAtUtc,
    trustedUntilUtc: null,
  });

  return {
    access_token: outcome.session.rawSessionToken,
    session_id: outcome.session.sessionId,
    expires_at_utc: outcome.session.expiresAtUtc,
    idle_expires_at_utc: outcome.session.idleExpiresAtUtc,
    trusted_until_utc: null,
    user: toAuthUserPresentation(identity),
    landing_route: identity.landingRoute,
  };
}
