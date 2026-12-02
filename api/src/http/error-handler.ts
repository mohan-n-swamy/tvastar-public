// rigor: small (leaf worker under repo-root .rigor.md)
import { randomBytes } from 'node:crypto';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import {
  AppError,
  isAppError,
  isUuidV7,
  type ApiErrorEnvelope,
  type ApiListSuccess,
  type ApiMeta,
  type ApiSuccess,
  type ApiWriteSuccess,
  type FieldError,
  type PageInfo,
  type UuidV7,
  type WriteReceipt,
} from '@tvastar/core';
import {
  ActorMissingError,
  AuditDeltaError,
  StateTransitionError,
  UserScopeError,
} from '@tvastar/db';

const requestIds = new WeakMap<FastifyRequest, UuidV7>();

/** Generates a lowercase RFC 9562 UUIDv7 (48-bit ms timestamp + version 7 + variant 10). */
export function generateUuidV7(nowMs = Date.now()): UuidV7 {
  const bytes = randomBytes(16);
  const ts = BigInt(Math.max(0, Math.trunc(nowMs)));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function getRequestId(req: FastifyRequest): UuidV7 {
  const existing = requestIds.get(req);
  if (existing !== undefined) return existing;
  const headerVal = req.headers['x-request-id'];
  const candidate = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  const id = candidate !== undefined && isUuidV7(candidate) ? candidate : generateUuidV7();
  requestIds.set(req, id);
  return id;
}

export function buildApiMeta(
  req: FastifyRequest,
  opts?: { readonly idempotentReplay?: boolean; readonly serverTime?: Date },
): ApiMeta {
  const meta: ApiMeta = {
    request_id: getRequestId(req),
    server_time_utc: (opts?.serverTime ?? new Date()).toISOString(),
    api_version: 'v1',
  };
  if (opts?.idempotentReplay === true) {
    meta.idempotent_replay = true;
  }
  return meta;
}

export function isAuthRoutePath(url: string): boolean {
  const pathOnly = url.split('?')[0] ?? url;
  return (
    pathOnly.startsWith('/api/v1/auth/') ||
    pathOnly === '/api/v1/auth' ||
    pathOnly.startsWith('/api/v1/dev/')
  );
}

export function applyStandardHeaders(
  req: FastifyRequest,
  reply: FastifyReply,
  opts?: { readonly noStore?: boolean; readonly serverTime?: Date; readonly etag?: string },
): void {
  const requestId = getRequestId(req);
  const serverTimeUtc = (opts?.serverTime ?? new Date()).toISOString();
  reply.header('X-Request-Id', requestId);
  reply.header('X-Server-Time-Utc', serverTimeUtc);
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.header('Referrer-Policy', 'no-referrer');
  const shouldNoStore = opts?.noStore === true || isAuthRoutePath(req.url);
  if (shouldNoStore) {
    reply.header('Cache-Control', 'no-store');
  } else if (reply.getHeader('cache-control') === undefined) {
    reply.header('Cache-Control', 'private, no-cache');
  }
  if (opts?.etag !== undefined) {
    reply.header('ETag', opts.etag);
  }
}

export function replySuccess<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  data: T,
  opts?: {
    readonly status?: number;
    readonly noStore?: boolean;
    readonly etag?: string;
    readonly idempotentReplay?: boolean;
    readonly serverTime?: Date;
  },
): ApiSuccess<T> {
  const serverTime = opts?.serverTime ?? new Date();
  applyStandardHeaders(req, reply, {
    noStore: opts?.noStore,
    etag: opts?.etag,
    serverTime,
  });
  reply.code(opts?.status ?? 200);
  return {
    ok: true,
    data,
    meta: buildApiMeta(req, { idempotentReplay: opts?.idempotentReplay, serverTime }),
  };
}

export function replyList<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  data: T[],
  page: PageInfo,
  opts?: {
    readonly status?: number;
    readonly noStore?: boolean;
    readonly serverTime?: Date;
  },
): ApiListSuccess<T> {
  const serverTime = opts?.serverTime ?? new Date();
  applyStandardHeaders(req, reply, { noStore: opts?.noStore, serverTime });
  reply.code(opts?.status ?? 200);
  return {
    ok: true,
    data,
    page,
    meta: buildApiMeta(req, { serverTime }),
  };
}

export function replyWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  data: T,
  receipt: WriteReceipt,
  opts?: {
    readonly status?: number;
    readonly idempotentReplay?: boolean;
    readonly serverTime?: Date;
  },
): ApiWriteSuccess<T> {
  const serverTime = opts?.serverTime ?? new Date();
  applyStandardHeaders(req, reply, { serverTime });
  reply.code(opts?.status ?? 200);
  return {
    ok: true,
    data,
    receipt,
    meta: buildApiMeta(req, { idempotentReplay: opts?.idempotentReplay, serverTime }),
  };
}

export function zodErrorToAppError(err: ZodError): AppError {
  const fieldErrors: FieldError[] = err.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    reason: issue.message,
  }));
  return new AppError('VALIDATION_FAILED', 'Request validation failed.', {
    details: { field_errors: fieldErrors },
    cause: err,
  });
}

function mapStateTransitionError(err: StateTransitionError): AppError {
  switch (err.code) {
    case 'RETIRED_CODE':
      return new AppError('RETIRED_CODE', err.message, { cause: err });
    case 'CAMERA_PROOF_REQUIRED':
      return new AppError('CAMERA_PROOF_REQUIRED', err.message, { cause: err });
    case 'ILLEGAL_TRANSITION':
      return new AppError('ILLEGAL_TRANSITION', err.message, {
        details: {
          conflict: {
            current_version: 0,
            current_status_code: err.fromCode,
            current_status_alias: null,
            allowed_to_codes: [],
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
        cause: err,
      });
    case 'FORBIDDEN_ROLE':
      return new AppError('FORBIDDEN_ROLE', 'Your role does not permit this transition.', {
        cause: err,
      });
    case 'GUARD_FAILED':
      return new AppError('GUARD_FAILED', err.message, {
        details: {
          blocked_by: {
            guard_key: err.guardKey ?? 'transition_guard',
            subject_table: 'unknown',
            subject_id: null,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
        cause: err,
      });
  }
}

function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

function getFastifyErrorProps(err: unknown): { code?: string; statusCode?: number } {
  if (typeof err !== 'object' || err === null) return {};
  const f = err as Partial<FastifyError>;
  return {
    code: typeof f.code === 'string' ? f.code : undefined,
    statusCode: typeof f.statusCode === 'number' ? f.statusCode : undefined,
  };
}

export function mapUnknownErrorToAppError(err: unknown): AppError {
  if (isAppError(err)) return err;
  if (err instanceof ZodError) return zodErrorToAppError(err);
  if (err instanceof StateTransitionError) return mapStateTransitionError(err);
  if (err instanceof UserScopeError) {
    if (err.code === 'USER_NOT_ACTIVE') {
      return new AppError('SESSION_REVOKED', 'Your account is no longer active.', { cause: err });
    }
    return new AppError('VALIDATION_FAILED', 'Invalid access scope parameter.', {
      details: { field_errors: [{ field: 'scope', reason: err.message }] },
      cause: err,
    });
  }
  if (err instanceof AuditDeltaError || err instanceof ActorMissingError) {
    return new AppError('INTERNAL_ERROR', 'Audit log constraint error.', { cause: err });
  }

  const fastifyErr = getFastifyErrorProps(err);
  if (fastifyErr.code === 'FST_ERR_CTP_BODY_TOO_LARGE' || fastifyErr.statusCode === 413) {
    return new AppError('PAYLOAD_TOO_LARGE', 'Request payload exceeds the maximum allowed size.', {
      details: { file_cap: { max_bytes: 0, actual_bytes: 0, file_kind: 'request_body' } },
      cause: err,
    });
  }
  if (fastifyErr.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE' || fastifyErr.statusCode === 415) {
    return new AppError('UNSUPPORTED_MEDIA_TYPE', 'Unsupported content type.', { cause: err });
  }
  if (
    fastifyErr.code === 'FST_ERR_CTP_INVALID_JSON_BODY' ||
    fastifyErr.code === 'FST_ERR_CTP_EMPTY_JSON_BODY' ||
    fastifyErr.statusCode === 400
  ) {
    return new AppError('VALIDATION_FAILED', 'Malformed request body.', {
      details: { field_errors: [{ field: 'body', reason: 'Malformed JSON request body' }] },
      cause: err,
    });
  }
  if (fastifyErr.statusCode === 404) {
    return new AppError('NOT_FOUND', 'Route or record not found.', { cause: err });
  }

  const pgCode = getPgErrorCode(err);
  if (pgCode !== undefined) {
    switch (pgCode) {
      case '23505':
        return new AppError('DUPLICATE_CONFLICT', 'A matching active record already exists.', {
          cause: err,
        });
      case '22P02':
      case '23503':
      case '23514':
        return new AppError('VALIDATION_FAILED', 'Request failed database validation.', {
          details: { field_errors: [{ field: 'body', reason: 'Invalid or out-of-range value' }] },
          cause: err,
        });
      case '42501':
        return new AppError('FORBIDDEN_SCOPE', 'Action denied by row-level security policy.', {
          cause: err,
        });
      case '53300':
      case '57P03':
      case '08001':
      case '08006':
      case '57014':
        return new AppError(
          'DEPENDENCY_UNAVAILABLE',
          'Database is temporarily unavailable. Please retry.',
          { cause: err },
        );
    }
  }

  return new AppError('INTERNAL_ERROR', 'An unexpected server error occurred.', { cause: err });
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.addHook('onRequest', async (req) => {
    getRequestId(req);
  });

  app.addHook('onSend', async (req, reply, payload) => {
    const pathOnly = req.url.split('?')[0] ?? req.url;
    if (pathOnly.startsWith('/api/')) {
      applyStandardHeaders(req, reply);
    } else if (pathOnly === '/healthz' || pathOnly === '/readyz' || pathOnly === '/metrics') {
      reply.header('X-Request-Id', getRequestId(req));
      reply.header('X-Content-Type-Options', 'nosniff');
      reply.header('Cache-Control', 'no-store');
    }
    return payload;
  });

  app.setErrorHandler((err, req, reply) => {
    const appError = mapUnknownErrorToAppError(err);
    const serverTime = new Date();
    applyStandardHeaders(req, reply, { serverTime });
    if (appError.retryAfterSeconds !== undefined) {
      reply.header('Retry-After', String(Math.max(1, Math.ceil(appError.retryAfterSeconds))));
    }
    if (appError.httpStatus >= 500) {
      req.log.error(
        {
          request_id: getRequestId(req),
          error_code: appError.code,
          http_status: appError.httpStatus,
          cause_name: err instanceof Error ? err.name : typeof err,
        },
        'API server error',
      );
    }
    const envelope: ApiErrorEnvelope = appError.toEnvelope(buildApiMeta(req, { serverTime }));
    return reply.code(appError.httpStatus).send(envelope);
  });

  app.setNotFoundHandler((req, reply) => {
    const serverTime = new Date();
    applyStandardHeaders(req, reply, { serverTime });
    const appError = new AppError('NOT_FOUND', 'Route not found.');
    const envelope: ApiErrorEnvelope = appError.toEnvelope(buildApiMeta(req, { serverTime }));
    return reply.code(404).send(envelope);
  });
}
