// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { AppError, isUuidV7, type BigIntId } from '@tvastar/core';
import type { Queryable } from '@tvastar/db';

export type IdempotentHttpMethod = 'POST' | 'PATCH' | 'DELETE';

const IF_MATCH_VERSION_RE = /^W\/"v([1-9][0-9]*)"$/;

/** Deterministic sorted-key JSON serialization for request body hashing (16 §8.3 step 1). */
export function canonicalJsonStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'bigint') {
    return JSON.stringify(value.toString());
  }
  if (value instanceof Date) {
    return JSON.stringify(value.toISOString());
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const serialized = entries.map(
      ([k, v]) => `${JSON.stringify(k)}:${canonicalJsonStringify(v)}`,
    );
    return `{${serialized.join(',')}}`;
  }
  return 'null';
}

export function computeRequestSha256(body: unknown): string {
  const canonical = canonicalJsonStringify(body ?? {});
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

/**
 * Extracts and validates the `Idempotency-Key` header (16 §2.4, §8.1).
 * Missing required key returns `428 PRECONDITION_REQUIRED`; malformed non-UUIDv7 returns `422 VALIDATION_FAILED`.
 */
export function extractIdempotencyKey(
  req: FastifyRequest,
  opts?: { readonly required?: boolean },
): string | null {
  const required = opts?.required !== false;
  const rawHeader = req.headers['idempotency-key'];
  const raw = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const trimmed = raw?.trim() ?? '';

  if (trimmed === '') {
    if (required) {
      throw new AppError(
        'PRECONDITION_REQUIRED',
        'Idempotency-Key header (UUIDv7) is required on write requests.',
      );
    }
    return null;
  }

  if (!isUuidV7(trimmed)) {
    throw new AppError('VALIDATION_FAILED', 'Idempotency-Key header must be a lowercase UUIDv7.', {
      details: {
        field_errors: [
          {
            field: 'Idempotency-Key',
            reason: 'must be a lowercase RFC 9562 UUIDv7 string',
          },
        ],
      },
    });
  }

  return trimmed;
}

/**
 * Extracts optimistic-concurrency `expected_version` from body or `If-Match: W/"v<int>"` (16 §7.2).
 * Both present and differing -> `422 VALIDATION_FAILED`. Neither present when required -> `428 PRECONDITION_REQUIRED`.
 */
export function extractExpectedVersion(
  req: FastifyRequest,
  bodyVersion?: unknown,
  opts?: { readonly required?: boolean },
): number | null {
  const required = opts?.required === true;

  let headerVersion: number | null = null;
  const rawIfMatch = req.headers['if-match'];
  const ifMatchStr = (Array.isArray(rawIfMatch) ? rawIfMatch[0] : rawIfMatch)?.trim() ?? '';
  if (ifMatchStr !== '') {
    const match = IF_MATCH_VERSION_RE.exec(ifMatchStr);
    if (match === null || match[1] === undefined) {
      throw new AppError('VALIDATION_FAILED', 'If-Match header must have format W/"v<integer>".', {
        details: {
          field_errors: [{ field: 'If-Match', reason: 'must match W/"v<positive integer>"' }],
        },
      });
    }
    const parsedHeader = Number(match[1]);
    if (!Number.isSafeInteger(parsedHeader) || parsedHeader < 1) {
      throw new AppError('VALIDATION_FAILED', 'If-Match version must be a positive integer.', {
        details: {
          field_errors: [{ field: 'If-Match', reason: 'must be a positive integer' }],
        },
      });
    }
    headerVersion = parsedHeader;
  }

  let parsedBodyVersion: number | null = null;
  if (bodyVersion !== undefined && bodyVersion !== null) {
    if (typeof bodyVersion !== 'number' || !Number.isInteger(bodyVersion) || bodyVersion < 1) {
      throw new AppError('VALIDATION_FAILED', 'expected_version must be a positive integer.', {
        details: {
          field_errors: [{ field: 'expected_version', reason: 'must be a positive integer' }],
        },
      });
    }
    parsedBodyVersion = bodyVersion;
  }

  if (headerVersion !== null && parsedBodyVersion !== null && headerVersion !== parsedBodyVersion) {
    throw new AppError(
      'VALIDATION_FAILED',
      'If-Match header and body expected_version do not match.',
      {
        details: {
          field_errors: [
            {
              field: 'expected_version',
              reason: 'conflicts with If-Match header',
            },
          ],
        },
      },
    );
  }

  const resolved = parsedBodyVersion ?? headerVersion;
  if (resolved === null && required) {
    throw new AppError(
      'PRECONDITION_REQUIRED',
      'expected_version (or If-Match header) is required for this write.',
    );
  }
  return resolved;
}

export type IdempotencyClaimResult =
  | {
      readonly status: 'claimed';
      readonly recordId: BigIntId;
      readonly requestSha256: string;
    }
  | {
      readonly status: 'replay';
      readonly httpStatus: number;
      readonly responseJson: Record<string, unknown>;
    };

export interface ClaimIdempotencyInput {
  readonly userId: BigIntId;
  readonly idempotencyKey: string;
  readonly httpMethod: IdempotentHttpMethod;
  readonly routePath: string;
  readonly requestSha256: string;
}

interface ExistingIdempotencyRow {
  readonly http_method: string;
  readonly route_path: string;
  readonly request_sha256: string;
  readonly http_status: number | string | null;
  readonly response_json: Record<string, unknown> | null;
}

function attachReplayFlag(stored: Record<string, unknown>): Record<string, unknown> {
  const cloned: Record<string, unknown> = { ...stored };
  const existingMeta = cloned.meta;
  if (typeof existingMeta === 'object' && existingMeta !== null && !Array.isArray(existingMeta)) {
    cloned.meta = {
      ...(existingMeta as Record<string, unknown>),
      idempotent_replay: true,
    };
  }
  return cloned;
}

/**
 * Single-transaction idempotency claim/replay on `tvastar.api_idempotency` (16 §8.3, I5).
 * Must run inside the same PostgreSQL transaction as the domain write.
 */
export async function claimIdempotencyKey(
  tx: Queryable,
  params: ClaimIdempotencyInput,
): Promise<IdempotencyClaimResult> {
  const insertRes = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.api_idempotency (
       user_id,
       idempotency_key,
       http_method,
       route_path,
       request_sha256
     )
     VALUES ($1::bigint, $2::text, $3::text, $4::text, $5::text)
     ON CONFLICT (user_id, idempotency_key) DO NOTHING
     RETURNING id::text AS id`,
    [
      params.userId,
      params.idempotencyKey,
      params.httpMethod,
      params.routePath,
      params.requestSha256,
    ],
  );

  const inserted = insertRes.rows[0];
  if (inserted !== undefined) {
    return {
      status: 'claimed',
      recordId: inserted.id,
      requestSha256: params.requestSha256,
    };
  }

  const existingRes = await tx.query<ExistingIdempotencyRow>(
    `SELECT http_method, route_path, request_sha256, http_status, response_json
     FROM tvastar.api_idempotency
     WHERE user_id = $1::bigint
       AND idempotency_key = $2::text`,
    [params.userId, params.idempotencyKey],
  );

  const existing = existingRes.rows[0];
  if (existing === undefined) {
    throw new AppError(
      'IDEMPOTENCY_IN_PROGRESS',
      'A concurrent request with this Idempotency-Key did not complete. Retry with the same key.',
    );
  }

  if (
    existing.http_method !== params.httpMethod ||
    existing.route_path !== params.routePath ||
    existing.request_sha256 !== params.requestSha256
  ) {
    throw new AppError(
      'IDEMPOTENCY_KEY_REUSED_MISMATCH',
      'Idempotency-Key was already used for a different request method, route, or payload.',
    );
  }

  if (existing.http_status === null || existing.response_json === null) {
    throw new AppError(
      'IDEMPOTENCY_IN_PROGRESS',
      'A request with this Idempotency-Key is still in progress. Retry with the same key.',
    );
  }

  return {
    status: 'replay',
    httpStatus: Number(existing.http_status),
    responseJson: attachReplayFlag(existing.response_json),
  };
}

/** Persists the 2xx response on the claimed `api_idempotency` row before COMMIT (16 §8.3 step 5). */
export async function completeIdempotencyKey(
  tx: Queryable,
  recordId: BigIntId,
  httpStatus: number,
  responseJson: unknown,
): Promise<void> {
  await tx.query(
    `UPDATE tvastar.api_idempotency
     SET http_status = $1::smallint,
         response_json = $2::jsonb
     WHERE id = $3::bigint`,
    [httpStatus, JSON.stringify(responseJson), recordId],
  );
}
