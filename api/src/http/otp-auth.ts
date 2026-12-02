// rigor: small (leaf worker under repo-root .rigor.md)
import { createHmac, randomInt } from 'node:crypto';
import { z } from 'zod';
import { AppError, STORE_STATUS, type BigIntId, type UtcInstant } from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  ROLE_SCOPE_KIND_CODE,
  recordAuditEvent,
  sendTransactionalMail,
  type PoolLike,
  type Queryable,
} from '@tvastar/db';
import type { ApiEnv } from '../config/env.js';
import {
  loadSessionPolicyLimits,
  resolveAccessIdentity,
  resolveToolAdminContact,
  toAuthUserPresentation,
  type AccessIdentity,
  type AuthUserPresentation,
  type ClientKindCode,
} from './access-policy.js';
import {
  CLIENT_KIND,
  SESSION_KIND,
  deriveWebCsrfToken,
  formatSessionCookie,
  generateOpaqueToken,
  sha256Hex,
  timingSafeStringEqual,
} from './auth-middleware.js';

export const OTP_PURPOSE = {
  LOGIN: 9494,
  REAUTH: 9495,
  EMAIL_CHANGE: 9496,
} as const;

export const OTP_TTL_SECONDS = 600;
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_VOIDS_IN_WINDOW = 3;
export const OTP_LOCKOUT_WINDOW_MS = 60 * 60 * 1000;
export const OTP_LOCKOUT_DURATION_SECONDS = 3600;
export const OTP_IP_MAX_HITS = 20;
export const OTP_IP_WINDOW_SECONDS = 15 * 60;
export const OTP_EMAIL_MAX_HITS = 5;
export const OTP_EMAIL_WINDOW_SECONDS = 60 * 60;

const AUDIT_EVENT_SIGN_IN = 9913 as const;
const AUDIT_EVENT_AUTH_FAIL = 9994 as const;
const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIX_DIGIT_OTP_RE = /^[0-9]{6}$/;

export interface OtpMailPayload {
  readonly toEmail: string;
  readonly code: string;
  readonly expiresInMinutes: number;
  readonly purposeCode: 9494 | 9495;
}

export interface OtpMailSender {
  sendOtpEmail(payload: OtpMailPayload): Promise<void>;
}

/**
 * Default mail sender adapter: safe zero-PII no-op in dev/test; sends real SMTPS/STARTTLS/Webhook
 * 6-digit OTP email in pilot/production using `MAIL_CREDENTIALS_JSON` (E13: never logs the OTP code).
 */
export function createDefaultOtpMailSender(env: ApiEnv): OtpMailSender {
  return {
    async sendOtpEmail(payload: OtpMailPayload): Promise<void> {
      if (env.mailTransport === 'dev' && (env.tvastarEnv === 'dev' || env.tvastarEnv === 'test')) {
        return;
      }
      const subject =
        payload.purposeCode === OTP_PURPOSE.REAUTH
          ? 'Tvastar verification code for sensitive action'
          : 'Your Tvastar sign-in code';
      const text = [
        `Your Tvastar one-time verification code is: ${payload.code}`,
        '',
        `This code expires in ${payload.expiresInMinutes} minutes. Do not share this code with anyone.`,
      ].join('\n');
      const res = await sendTransactionalMail(env.mailCredentialsJson, {
        from: env.mailFrom,
        to: payload.toEmail,
        subject,
        text,
      });
      if (!res.ok) {
        throw new AppError(
          'DEPENDENCY_UNAVAILABLE',
          'Email delivery service is temporarily unavailable or not configured yet. Please contact the Tool admin.',
        );
      }
    },
  };
}

export const OtpRequestBodySchema = z
  .object({
    email: z.string().trim().min(3).max(254),
    purpose_code: z
      .number()
      .int()
      .refine((v): v is 9494 | 9495 => v === OTP_PURPOSE.LOGIN || v === OTP_PURPOSE.REAUTH, {
        message: 'purpose_code must be 9494 (login) or 9495 (re-auth)',
      })
      .default(OTP_PURPOSE.LOGIN),
  })
  .strict();

export type OtpRequestBody = z.infer<typeof OtpRequestBodySchema>;

export interface OtpRequestResult {
  readonly sent: true;
  readonly expires_in_seconds: number;
  readonly cooldown_seconds: number;
}

export const OtpVerifyBodySchema = z
  .object({
    email: z.string().trim().min(3).max(254),
    code: z.string().regex(SIX_DIGIT_OTP_RE, 'code must be a 6-digit number'),
    client_kind_code: z.union([
      z.literal(CLIENT_KIND.WEB),
      z.literal(CLIENT_KIND.ANDROID),
      z.literal(CLIENT_KIND.IOS),
    ]),
    purpose_code: z
      .number()
      .int()
      .refine((v): v is 9494 | 9495 => v === OTP_PURPOSE.LOGIN || v === OTP_PURPOSE.REAUTH, {
        message: 'purpose_code must be 9494 (login) or 9495 (re-auth)',
      })
      .default(OTP_PURPOSE.LOGIN),
    device_id: z.string().trim().min(8).max(128).optional(),
    device_label: z.string().trim().min(1).max(160).optional(),
  })
  .strict();

export type OtpVerifyBody = z.infer<typeof OtpVerifyBodySchema>;

export type OtpVerifyResult =
  | {
      readonly kind: 'reauth';
      readonly reauth_at_utc: UtcInstant;
    }
  | {
      readonly kind: 'web_login';
      readonly sessionCookieHeader: string;
      readonly data: {
        readonly session_id: BigIntId;
        readonly csrf_token: string;
        readonly expires_at_utc: UtcInstant;
        readonly idle_expires_at_utc: UtcInstant;
        readonly trusted_until_utc: null;
        readonly user: AuthUserPresentation;
        readonly landing_route: string;
      };
    }
  | {
      readonly kind: 'mobile_login';
      readonly data: {
        readonly access_token: string;
        readonly session_id: BigIntId;
        readonly expires_at_utc: UtcInstant;
        readonly idle_expires_at_utc: null;
        readonly trusted_until_utc: UtcInstant;
        readonly user: AuthUserPresentation;
        readonly landing_route: string;
      };
    };

export function computeOtpCodeHash(
  pepper: string,
  userId: BigIntId,
  purposeCode: number,
  code: string,
): string {
  return createHmac('sha256', pepper)
    .update(`${userId}:${purposeCode}:${code}`, 'utf8')
    .digest('hex');
}

export function computeRateLimitBucketKey(
  pepper: string,
  prefix: 'otp:email' | 'otp:ip' | 'help:ip',
  rawValue: string,
): string {
  const mac = createHmac('sha256', pepper).update(rawValue, 'utf8').digest('hex');
  return `${prefix}:${mac}`;
}

export interface RateLimitRule {
  readonly bucketKey: string;
  readonly maxHits: number;
  readonly windowSeconds: number;
  readonly cooldownSeconds?: number;
}

/**
 * PostgreSQL-backed rate limiter on `tvastar.auth_rate_limit` (zero Redis, zero PII bucket keys, E9/E13/E17).
 */
export async function consumeRateLimit(pool: PoolLike, rule: RateLimitRule): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingRes = await client.query<{
      hit_count: number | string;
      window_start: Date | string;
      last_hit_at: Date | string;
    }>(
      `SELECT hit_count, window_start, last_hit_at
       FROM tvastar.auth_rate_limit
       WHERE bucket_key = $1::text
       FOR UPDATE`,
      [rule.bucketKey],
    );

    const nowMs = Date.now();
    const row = existingRes.rows[0];
    if (row !== undefined) {
      const windowStartMs =
        row.window_start instanceof Date ? row.window_start.getTime() : Date.parse(row.window_start);
      const lastHitMs =
        row.last_hit_at instanceof Date ? row.last_hit_at.getTime() : Date.parse(row.last_hit_at);
      const windowEndsAtMs = windowStartMs + rule.windowSeconds * 1000;

      if (windowEndsAtMs > nowMs) {
        if (rule.cooldownSeconds !== undefined && rule.cooldownSeconds > 0) {
          const cooldownEndsAtMs = lastHitMs + rule.cooldownSeconds * 1000;
          if (cooldownEndsAtMs > nowMs) {
            await client.query('ROLLBACK');
            const retryAfter = Math.max(1, Math.ceil((cooldownEndsAtMs - nowMs) / 1000));
            throw new AppError(
              'RATE_LIMITED',
              'Please wait before requesting another one-time code.',
              { retryAfterSeconds: retryAfter },
            );
          }
        }

        if (Number(row.hit_count) >= rule.maxHits) {
          await client.query('ROLLBACK');
          const retryAfter = Math.max(1, Math.ceil((windowEndsAtMs - nowMs) / 1000));
          throw new AppError(
            'RATE_LIMITED',
            'Too many requests. Please wait and try again later.',
            { retryAfterSeconds: retryAfter },
          );
        }

        await client.query(
          `UPDATE tvastar.auth_rate_limit
           SET hit_count = hit_count + 1,
               last_hit_at = now()
           WHERE bucket_key = $1::text`,
          [rule.bucketKey],
        );
        await client.query('COMMIT');
        return;
      }
    }

    await client.query(
      `INSERT INTO tvastar.auth_rate_limit (bucket_key, hit_count, window_start, last_hit_at)
       VALUES ($1::text, 1, now(), now())
       ON CONFLICT (bucket_key) DO UPDATE
       SET hit_count = 1,
           window_start = now(),
           last_hit_at = now()`,
      [rule.bucketKey],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

interface OutsideUserRow {
  readonly id: string;
  readonly email_ci: string;
  readonly active: boolean;
  readonly is_outside: boolean;
  readonly vendor_company_id: string | null;
  readonly vendor_active: boolean | null;
  readonly failed_otp_window_at: Date | string | null;
  readonly voided_otp_count: number | string;
  readonly locked_until: Date | string | null;
}

/**
 * Checks all 4 outside-user provisioning prerequisites (13-auth §4.1):
 * 1. active `vendor_company`
 * 2. active `app_user` (`is_outside = true`, matching `vendor_company_id`)
 * 3. active outside `user_role_grant` (joined to live `role_policy` with scope_kind_code IN (9886, 9887))
 * 4. >= 1 active `user_store_assignment` on a non-rejected store (`status_code <> 1006`).
 *
 * Caller must invoke inside an open transaction so `SET LOCAL app.scope_all` stays strictly scoped to the count check.
 */
async function checkOutsidePrerequisitesInTx(
  tx: Queryable,
  user: OutsideUserRow,
): Promise<boolean> {
  if (!user.active || !user.is_outside || user.vendor_company_id === null || user.vendor_active !== true) {
    return false;
  }

  const roleRes = await tx.query<{ has_outside_role: boolean }>(
    `SELECT EXISTS (
       SELECT 1
       FROM tvastar.user_role_grant g
       JOIN tvastar.role_policy rp ON rp.role_code = g.role_code
       JOIN tvastar.state_codes sc ON sc.code = g.role_code AND sc.active = true
       WHERE g.user_id = $1::bigint
         AND g.revoked_at IS NULL
         AND rp.scope_kind_code IN ($2::smallint, $3::smallint)
     ) AS has_outside_role`,
    [
      user.id,
      ROLE_SCOPE_KIND_CODE.outside_agency_stores,
      ROLE_SCOPE_KIND_CODE.outside_vendor_stores,
    ],
  );
  if (!roleRes.rows[0]?.has_outside_role) {
    return false;
  }

  // tvastar.store enforces FORCE ROW LEVEL SECURITY; set narrowly scoped local GUC solely for the boolean EXISTS check.
  await tx.query("SELECT set_config('app.scope_all', 'on', true)");
  try {
    const storeRes = await tx.query<{ has_active_store: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM tvastar.user_store_assignment usa
         JOIN tvastar.store s ON s.id = usa.store_id
         WHERE usa.user_id = $1::bigint
           AND usa.revoked_at IS NULL
           AND s.status_code <> $2::smallint
       ) AS has_active_store`,
      [user.id, STORE_STATUS.REJECTED],
    );
    return Boolean(storeRes.rows[0]?.has_active_store);
  } finally {
    // rigor: small (leaf worker under repo-root .rigor.md) — avoid masking original tx error
    await tx.query("SELECT set_config('app.scope_all', 'off', true)").catch(() => undefined);
  }
}

async function logOtpAuthFailure(
  client: Queryable,
  userId: BigIntId,
  meta: Record<string, string | number | boolean>,
): Promise<void> {
  await recordAuditEvent(client, {
    actorUserId: userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_AUTH_FAIL,
    subjectTable: 'app_user',
    subjectId: userId,
    delta: { meta },
  });
}

function normalizeAndValidateEmail(rawEmail: string): { readonly emailCi: string; readonly domain: string } {
  const emailCi = rawEmail.trim().toLowerCase();
  if (emailCi.length > 254 || !BASIC_EMAIL_RE.test(emailCi)) {
    throw new AppError('VALIDATION_FAILED', 'Please enter a valid email address.', {
      details: { field_errors: [{ field: 'email', reason: 'must be a valid email address' }] },
    });
  }
  const parts = emailCi.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError('VALIDATION_FAILED', 'Please enter a valid email address.', {
      details: { field_errors: [{ field: 'email', reason: 'must be a valid email address' }] },
    });
  }
  return { emailCi, domain: parts[1] };
}

/**
 * Requests an outside-party 6-digit email OTP (`POST /api/v1/auth/otp/request`, 13-auth §4.2).
 * Enforces anti-enumeration: unknown, inactive, unassigned, or locked emails return the exact same 200 payload.
 */
export async function requestOutsideOtp(
  pool: PoolLike,
  env: ApiEnv,
  mailSender: OtpMailSender,
  input: {
    readonly rawBody: unknown;
    readonly clientIp: string;
    readonly callerIdentity: AccessIdentity | null;
  },
): Promise<OtpRequestResult> {
  const body = OtpRequestBodySchema.parse(input.rawBody);
  const { emailCi, domain } = normalizeAndValidateEmail(body.email);

  if (body.purpose_code === OTP_PURPOSE.REAUTH) {
    if (input.callerIdentity === null) {
      throw new AppError('AUTH_REQUIRED', 'Sign in first before requesting a re-auth code.');
    }
    if (!input.callerIdentity.isOutside || input.callerIdentity.emailCi !== emailCi) {
      throw new AppError(
        'FORBIDDEN_ROLE',
        'Re-authentication codes can only be requested for your signed-in outside account.',
      );
    }
  }

  // Staff emails must sign in with Google (13-auth §4.2 step 3)
  if (env.allowedDomains.includes(domain)) {
    throw new AppError('VALIDATION_FAILED', 'Company staff sign in with Google.', {
      details: {
        field_errors: [{ field: 'email', reason: 'Company staff sign in with Google.' }],
      },
    });
  }

  // PostgreSQL rate limits (IP: 20/15m, Email: 5/60m + 60s cooldown)
  await consumeRateLimit(pool, {
    bucketKey: computeRateLimitBucketKey(env.otpPepper, 'otp:ip', input.clientIp),
    maxHits: OTP_IP_MAX_HITS,
    windowSeconds: OTP_IP_WINDOW_SECONDS,
  });
  await consumeRateLimit(pool, {
    bucketKey: computeRateLimitBucketKey(env.otpPepper, 'otp:email', emailCi),
    maxHits: OTP_EMAIL_MAX_HITS,
    windowSeconds: OTP_EMAIL_WINDOW_SECONDS,
    cooldownSeconds: OTP_COOLDOWN_SECONDS,
  });

  const uniformResponse: OtpRequestResult = {
    sent: true,
    expires_in_seconds: OTP_TTL_SECONDS,
    cooldown_seconds: OTP_COOLDOWN_SECONDS,
  };

  let generatedCode: string | null = null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userRes = await client.query<OutsideUserRow>(
      `SELECT
         u.id::text AS id,
         u.email_ci,
         u.active,
         u.is_outside,
         u.vendor_company_id::text AS vendor_company_id,
         vc.active AS vendor_active,
         u.failed_otp_window_at,
         u.voided_otp_count,
         u.locked_until
       FROM tvastar.app_user u
       LEFT JOIN tvastar.vendor_company vc ON vc.id = u.vendor_company_id
       WHERE u.email_ci = $1::text
       ORDER BY u.active DESC, u.id DESC
       LIMIT 1
       FOR UPDATE OF u`,
      [emailCi],
    );
    const user = userRes.rows[0];
    if (user === undefined) {
      await client.query('COMMIT');
      return uniformResponse;
    }

    const nowMs = Date.now();
    const isLocked =
      user.locked_until !== null &&
      (user.locked_until instanceof Date
        ? user.locked_until.getTime()
        : Date.parse(user.locked_until)) > nowMs;
    const eligible = !isLocked && (await checkOutsidePrerequisitesInTx(client, user));

    if (!eligible) {
      await logOtpAuthFailure(client, user.id, {
        purpose_code: body.purpose_code,
        failure_code: isLocked ? 10 : 11,
      });
      await client.query('COMMIT');
      return uniformResponse;
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codeHash = computeOtpCodeHash(env.otpPepper, user.id, body.purpose_code, code);

    // Invalidate any prior unconsumed codes for (user_id, purpose_code) so only the newest works
    await client.query(
      `UPDATE tvastar.auth_otp
       SET consumed_at = now()
       WHERE user_id = $1::bigint
         AND purpose_code = $2::smallint
         AND consumed_at IS NULL`,
      [user.id, body.purpose_code],
    );

    await client.query(
      `INSERT INTO tvastar.auth_otp (user_id, code_hash, purpose_code, expires_at)
       VALUES ($1::bigint, $2::text, $3::smallint, now() + interval '10 minutes')`,
      [user.id, codeHash, body.purpose_code],
    );

    await client.query('COMMIT');
    generatedCode = code;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }

  if (generatedCode !== null) {
    await mailSender.sendOtpEmail({
      toEmail: emailCi,
      code: generatedCode,
      expiresInMinutes: 10,
      purposeCode: body.purpose_code,
    });
  }

  return uniformResponse;
}

/**
 * Verifies an outside-party 6-digit OTP (`POST /api/v1/auth/otp/verify`, 13-auth §4.3).
 * Enforces 5-try code void, 3-void 60-minute lockout, 30-day trusted Expo phone (`DM-W332`),
 * and 12h idle / 24h cap untrusted web browser session.
 */
export async function verifyOutsideOtp(
  pool: PoolLike,
  env: ApiEnv,
  input: {
    readonly rawBody: unknown;
    readonly callerIdentity: AccessIdentity | null;
  },
): Promise<OtpVerifyResult> {
  const body = OtpVerifyBodySchema.parse(input.rawBody);
  const { emailCi } = normalizeAndValidateEmail(body.email);

  const isMobile =
    body.client_kind_code === CLIENT_KIND.ANDROID || body.client_kind_code === CLIENT_KIND.IOS;
  if (body.purpose_code === OTP_PURPOSE.LOGIN && isMobile && body.device_id === undefined) {
    throw new AppError('VALIDATION_FAILED', 'device_id is required for Expo mobile sign-in.', {
      details: { field_errors: [{ field: 'device_id', reason: 'required for mobile sign-in' }] },
    });
  }
  if (body.purpose_code === OTP_PURPOSE.REAUTH && input.callerIdentity === null) {
    throw new AppError('AUTH_REQUIRED', 'Active session is required for re-authentication.');
  }

  const toolAdmin = await resolveToolAdminContact(pool);
  const limits = await loadSessionPolicyLimits(pool);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query<OutsideUserRow>(
      `SELECT
         u.id::text AS id,
         u.email_ci,
         u.active,
         u.is_outside,
         u.vendor_company_id::text AS vendor_company_id,
         vc.active AS vendor_active,
         u.failed_otp_window_at,
         u.voided_otp_count,
         u.locked_until
       FROM tvastar.app_user u
       LEFT JOIN tvastar.vendor_company vc ON vc.id = u.vendor_company_id
       WHERE u.email_ci = $1::text
       ORDER BY u.active DESC, u.id DESC
       LIMIT 1
       FOR UPDATE OF u`,
      [emailCi],
    );
    const user = userRes.rows[0];

    if (
      user === undefined ||
      !(await checkOutsidePrerequisitesInTx(client, user)) ||
      (body.purpose_code === OTP_PURPOSE.REAUTH && input.callerIdentity?.userId !== user.id)
    ) {
      if (user !== undefined) {
        await logOtpAuthFailure(client, user.id, {
          purpose_code: body.purpose_code,
          failure_code: 20,
        });
        await client.query('COMMIT');
      } else {
        await client.query('ROLLBACK');
      }
      throw new AppError('AUTH_REQUIRED', 'Invalid or expired code.', {
        details: { tool_admin: toolAdmin },
      });
    }

    const nowMs = Date.now();

    // Check active 60-minute lockout only when failed_otp_window_at is set and locked_until > now (13-auth §4.3 step 5)
    if (user.failed_otp_window_at !== null && user.locked_until !== null) {
      const lockedUntilMs =
        user.locked_until instanceof Date
          ? user.locked_until.getTime()
          : Date.parse(user.locked_until);
      if (lockedUntilMs > nowMs) {
        const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000));
        await logOtpAuthFailure(client, user.id, {
          purpose_code: body.purpose_code,
          failure_code: 21,
          locked: true,
        });
        await client.query('COMMIT');
        throw new AppError(
          'RATE_LIMITED',
          `Sign-in is temporarily locked until ${new Date(lockedUntilMs).toISOString()} after repeated failed codes. Contact the Tool admin to unlock early.`,
          {
            retryAfterSeconds,
            details: { tool_admin: toolAdmin },
          },
        );
      }
    }

    const otpRes = await client.query<{
      id: string;
      code_hash: string;
      attempts: number | string;
      expires_at: Date | string;
    }>(
      `SELECT id::text AS id, code_hash, attempts, expires_at
       FROM tvastar.auth_otp
       WHERE user_id = $1::bigint
         AND purpose_code = $2::smallint
         AND consumed_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT 1
       FOR UPDATE`,
      [user.id, body.purpose_code],
    );
    const otpRow = otpRes.rows[0];
    const otpExpired =
      otpRow === undefined ||
      (otpRow.expires_at instanceof Date ? otpRow.expires_at.getTime() : Date.parse(otpRow.expires_at)) <=
        nowMs;

    if (otpRow === undefined || otpExpired) {
      await logOtpAuthFailure(client, user.id, {
        purpose_code: body.purpose_code,
        failure_code: 22,
      });
      await client.query('COMMIT');
      throw new AppError('AUTH_REQUIRED', 'Invalid or expired code.', {
        details: { tool_admin: toolAdmin },
      });
    }

    const expectedHash = computeOtpCodeHash(env.otpPepper, user.id, body.purpose_code, body.code);
    const codeMatches = timingSafeStringEqual(expectedHash, otpRow.code_hash);

    // Mismatch path: 5th wrong try voids code; 3 voided codes inside 60m lock account for 60m (13-auth §4.3 step 8)
    if (!codeMatches) {
      const newAttempts = Number(otpRow.attempts) + 1;
      const attemptsRemaining = Math.max(0, OTP_MAX_ATTEMPTS - newAttempts);
      const voidedNow = newAttempts >= OTP_MAX_ATTEMPTS;

      await client.query(
        `UPDATE tvastar.auth_otp
         SET attempts = $2::smallint,
             consumed_at = CASE WHEN $3::boolean THEN now() ELSE consumed_at END
         WHERE id = $1::bigint`,
        [otpRow.id, newAttempts, voidedNow],
      );

      if (voidedNow) {
        const prevWindowMs =
          user.failed_otp_window_at === null
            ? null
            : user.failed_otp_window_at instanceof Date
              ? user.failed_otp_window_at.getTime()
              : Date.parse(user.failed_otp_window_at);
        const startNewWindow =
          prevWindowMs === null || nowMs - prevWindowMs >= OTP_LOCKOUT_WINDOW_MS;
        const newVoidedCount = startNewWindow ? 1 : Number(user.voided_otp_count) + 1;
        const shouldLock = newVoidedCount >= OTP_MAX_VOIDS_IN_WINDOW;

        if (shouldLock) {
          const lockRes = await client.query<{ locked_until: Date | string }>(
            `UPDATE tvastar.app_user
             SET failed_otp_window_at = CASE WHEN $2::boolean THEN now() ELSE failed_otp_window_at END,
                 voided_otp_count = $3::smallint,
                 locked_until = now() + interval '60 minutes',
                 version = version + 1
             WHERE id = $1::bigint
             RETURNING locked_until`,
            [user.id, startNewWindow, newVoidedCount],
          );
          const lockedUntil = lockRes.rows[0]?.locked_until;
          const lockedUntilIso =
            lockedUntil instanceof Date
              ? lockedUntil.toISOString()
              : lockedUntil !== undefined
                ? new Date(lockedUntil).toISOString()
                : new Date(nowMs + OTP_LOCKOUT_DURATION_SECONDS * 1000).toISOString();

          await logOtpAuthFailure(client, user.id, {
            purpose_code: body.purpose_code,
            attempts_count: newAttempts,
            voided_count: newVoidedCount,
            locked: true,
          });
          await client.query('COMMIT');
          throw new AppError(
            'RATE_LIMITED',
            `Too many incorrect codes. Sign-in is locked for 60 minutes until ${lockedUntilIso}. Contact the Tool admin if you need early recovery.`,
            {
              retryAfterSeconds: OTP_LOCKOUT_DURATION_SECONDS,
              details: { tool_admin: toolAdmin },
            },
          );
        }

        await client.query(
          `UPDATE tvastar.app_user
           SET failed_otp_window_at = CASE WHEN $2::boolean THEN now() ELSE failed_otp_window_at END,
               voided_otp_count = $3::smallint,
               version = version + 1
           WHERE id = $1::bigint`,
          [user.id, startNewWindow, newVoidedCount],
        );
        await logOtpAuthFailure(client, user.id, {
          purpose_code: body.purpose_code,
          attempts_count: newAttempts,
          voided_count: newVoidedCount,
          locked: false,
        });
        await client.query('COMMIT');
        throw new AppError(
          'AUTH_REQUIRED',
          'This code is now void (0 attempts remaining). Request a new one-time code.',
          { details: { tool_admin: toolAdmin } },
        );
      }

      await logOtpAuthFailure(client, user.id, {
        purpose_code: body.purpose_code,
        attempts_count: newAttempts,
      });
      await client.query('COMMIT');
      throw new AppError(
        'AUTH_REQUIRED',
        `Incorrect code. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`,
        { details: { tool_admin: toolAdmin } },
      );
    }

    // Match path (13-auth §4.3 step 9)
    await client.query('UPDATE tvastar.auth_otp SET consumed_at = now() WHERE id = $1::bigint', [
      otpRow.id,
    ]);
    await client.query(
      `UPDATE tvastar.app_user
       SET voided_otp_count = 0,
           failed_otp_window_at = NULL,
           locked_until = NULL,
           last_login_at = now(),
           version = version + 1
       WHERE id = $1::bigint`,
      [user.id],
    );

    if (body.purpose_code === OTP_PURPOSE.REAUTH && input.callerIdentity !== null) {
      const reauthRes = await client.query<{ reauth_at: Date | string }>(
        `UPDATE tvastar.auth_session
         SET reauth_at = now(),
             last_seen_at = now()
         WHERE id = $1::bigint
           AND user_id = $2::bigint
           AND revoked_at IS NULL
         RETURNING reauth_at`,
        [input.callerIdentity.sessionId, user.id],
      );
      const updated = reauthRes.rows[0];
      if (updated === undefined) {
        await client.query('ROLLBACK');
        throw new AppError('SESSION_REVOKED', 'Your session has been revoked.', {
          details: { tool_admin: toolAdmin },
        });
      }

      await recordAuditEvent(client, {
        actorUserId: user.id,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_EVENT_SIGN_IN,
        subjectTable: 'auth_session',
        subjectId: input.callerIdentity.sessionId,
        delta: {
          meta: {
            session_kind_code: input.callerIdentity.sessionKindCode,
            client_kind_code: body.client_kind_code,
            purpose_code: OTP_PURPOSE.REAUTH,
          },
        },
      });
      await client.query('COMMIT');

      const reauthAtUtc =
        updated.reauth_at instanceof Date
          ? updated.reauth_at.toISOString()
          : new Date(updated.reauth_at).toISOString();
      return { kind: 'reauth', reauth_at_utc: reauthAtUtc };
    }

    // Login session creation (purpose_code = 9494)
    const rawSessionToken = generateOpaqueToken();
    const tokenHash = sha256Hex(rawSessionToken);

    if (isMobile) {
      // Expo phone: 30-day trusted device, no idle expiry (DM-W332, md_53)
      const sessRes = await client.query<{
        id: string;
        expires_at: Date | string;
        trusted_until: Date | string;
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
           NULL,
           $3::smallint,
           $4::smallint,
           $5::text,
           $6::text,
           true,
           now() + make_interval(days => $7::integer),
           now(),
           NULL,
           now() + make_interval(days => $7::integer)
         )
         RETURNING id::text AS id, expires_at, trusted_until`,
        [
          user.id,
          tokenHash,
          SESSION_KIND.MOBILE_BEARER,
          body.client_kind_code,
          body.device_id ?? null,
          body.device_label ?? null,
          limits.outsidePhoneTrustedDays,
        ],
      );
      const sessRow = sessRes.rows[0]!;

      await recordAuditEvent(client, {
        actorUserId: user.id,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_EVENT_SIGN_IN,
        subjectTable: 'auth_session',
        subjectId: sessRow.id,
        delta: {
          meta: {
            session_kind_code: SESSION_KIND.MOBILE_BEARER,
            client_kind_code: body.client_kind_code,
            purpose_code: OTP_PURPOSE.LOGIN,
          },
        },
      });
      await client.query('COMMIT');

      const expiresAtUtc =
        sessRow.expires_at instanceof Date
          ? sessRow.expires_at.toISOString()
          : new Date(sessRow.expires_at).toISOString();
      const trustedUntilUtc =
        sessRow.trusted_until instanceof Date
          ? sessRow.trusted_until.toISOString()
          : new Date(sessRow.trusted_until).toISOString();

      const identity = await resolveAccessIdentity(pool, user.id, {
        sessionId: sessRow.id,
        sessionKindCode: SESSION_KIND.MOBILE_BEARER,
        clientKindCode: body.client_kind_code as ClientKindCode,
        reauthAtUtc: new Date().toISOString(),
        expiresAtUtc,
        idleExpiresAtUtc: null,
        trustedUntilUtc,
      });

      return {
        kind: 'mobile_login',
        data: {
          access_token: rawSessionToken,
          session_id: sessRow.id,
          expires_at_utc: expiresAtUtc,
          idle_expires_at_utc: null,
          trusted_until_utc: trustedUntilUtc,
          user: toAuthUserPresentation(identity),
          landing_route: identity.landingRoute,
        },
      };
    }

    // Outside web browser: untrusted 12h idle / 24h cap (13-auth §4.3 step 9)
    const csrfToken = deriveWebCsrfToken(env.csrfSecret, rawSessionToken);
    const csrfTokenHash = sha256Hex(csrfToken);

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
         NULL,
         $6::text,
         false,
         NULL,
         now(),
         now() + make_interval(hours => $7::integer),
         now() + make_interval(hours => $8::integer)
       )
       RETURNING id::text AS id, expires_at, idle_expires_at`,
      [
        user.id,
        tokenHash,
        csrfTokenHash,
        SESSION_KIND.WEB_COOKIE,
        CLIENT_KIND.WEB,
        body.device_label ?? null,
        limits.outsideWebIdleHours,
        limits.outsideWebMaxHours,
      ],
    );
    const sessRow = sessRes.rows[0]!;

    await recordAuditEvent(client, {
      actorUserId: user.id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_SIGN_IN,
      subjectTable: 'auth_session',
      subjectId: sessRow.id,
      delta: {
        meta: {
          session_kind_code: SESSION_KIND.WEB_COOKIE,
          client_kind_code: CLIENT_KIND.WEB,
          purpose_code: OTP_PURPOSE.LOGIN,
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

    const identity = await resolveAccessIdentity(pool, user.id, {
      sessionId: sessRow.id,
      sessionKindCode: SESSION_KIND.WEB_COOKIE,
      clientKindCode: CLIENT_KIND.WEB,
      reauthAtUtc: new Date().toISOString(),
      expiresAtUtc,
      idleExpiresAtUtc,
      trustedUntilUtc: null,
    });

    return {
      kind: 'web_login',
      sessionCookieHeader: formatSessionCookie(
        env,
        rawSessionToken,
        limits.outsideWebMaxHours * 60 * 60,
      ),
      data: {
        session_id: sessRow.id,
        csrf_token: csrfToken,
        expires_at_utc: expiresAtUtc,
        idle_expires_at_utc: idleExpiresAtUtc,
        trusted_until_utc: null,
        user: toAuthUserPresentation(identity),
        landing_route: identity.landingRoute,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
