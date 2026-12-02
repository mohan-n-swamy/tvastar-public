// rigor: small (leaf worker under repo-root .rigor.md)
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError, assertAllSchemaGuardsRegistered, isBigIntId } from '@tvastar/core';
import { assertSchemaVersion, createDbPool, withRlsTx, type PoolLike, type UserScopeContext } from '@tvastar/db';
import { parseApiEnv, type ApiEnv } from './config/env.js';
import type { AccessIdentity } from './http/access-policy.js';
import {
  authenticateRequest,
  verifyCsrfForCookieWrite,
  withAuthenticatedRead,
} from './http/auth-middleware.js';
import { registerAuthAndHealthRoutes } from './http/auth-routes.js';
import { registerErrorHandler, replySuccess, zodErrorToAppError } from './http/error-handler.js';
import type { GoogleOidcClient } from './http/google-auth.js';
import type { ApiMetricsRegistry } from './http/metrics.js';
import type { OtpMailSender } from './http/otp-auth.js';
import { registerAdminRoutes } from './modules/admin/admin-routes.js';
import { registerCpoAdminRoutes } from './modules/admin/cpo-admin-routes.js';
import { registerAssistantRoutes, type AssistantModelPort } from './modules/assistant/index.js';
import { registerCh1Routes } from './modules/ch1/ch1-routes.js';
import { registerCh2Routes } from './modules/ch2/ch2-routes.js';
import { registerCh3Routes } from './modules/ch3/ch3-routes.js';
import { registerCh4Routes } from './modules/ch4/ch4-routes.js';
import { registerCh5Routes } from './modules/ch5/ch5-routes.js';
import { registerCh6Routes } from './modules/ch6/index.js';
import { registerCh7Routes } from './modules/ch7/index.js';
import { registerCpoCockpitDossierRoutes } from './modules/cpo/cockpit-dossier-routes.js';
import { registerCpoIntakeRoutes } from './modules/cpo/intake-routes.js';
import { registerReportsRoutes } from './modules/reports/index.js';
import { registerSettingsRoutes } from './modules/settings/index.js';
import { registerShellRoutes, type ModuleDeps, type RequestIdentity } from './modules/shell/shell-routes.js';
import { registerViewsRoutes } from './modules/views/index.js';
import { registerParseRoutes } from './parsing/parse-routes.js';
import { registerFileRoutes, type RouteDeps } from './storage/file-routes.js';
import { createObjectStoreFromEnv, type ObjectStore } from './storage/file-store.js';

export interface BuildApiServerOptions {
  readonly env?: ApiEnv;
  readonly pool?: PoolLike;
  readonly objectStore?: ObjectStore;
  readonly oidc?: GoogleOidcClient;
  readonly otpMailSender?: OtpMailSender;
  readonly metrics?: ApiMetricsRegistry;
  readonly now?: () => Date;
  readonly readyzTimeoutMs?: number;
  readonly skipSchemaVersionCheck?: boolean;
  readonly assistantModel?: AssistantModelPort;
  /** Optional chapter/view registrars mounted cleanly as Waves 2 & 4 land. */
  readonly extraRegistrars?: ReadonlyArray<
    (app: FastifyInstance, ctx: { pool: PoolLike; env: ApiEnv; objectStore: ObjectStore; moduleDeps: ModuleDeps; fileDeps: RouteDeps }) => void | Promise<void>
  >;
}

export interface BuiltApiServer {
  readonly app: FastifyInstance;
  readonly env: ApiEnv;
  readonly pool: PoolLike;
  readonly ownsPool: boolean;
  readonly objectStore: ObjectStore;
  readonly metrics: ApiMetricsRegistry;
}

interface InvalidationRow {
  readonly id: string;
  readonly store_id: string | null;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly event_type_code: number | string;
  readonly occurred_at: Date | string;
}

const SyncChangesQuerySchema = z
  .object({
    since_id: z.string().trim().optional(),
    store_id: z.string().trim().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();

function toUserScopeContext(identity: AccessIdentity): UserScopeContext {
  return {
    scopeAll: identity.scopeAll,
    commercialAllowed: identity.commercialAllowed,
    settingsKeeper: identity.settingsKeeper,
    storeIds: identity.storeIds,
    cityIds: identity.cityIds,
    zoneIds: identity.zoneIds,
    clusterIds: identity.clusterIds,
    vendorCompanyId: identity.vendorCompanyId,
    userId: identity.userId,
    roleCodes: identity.roleCodes,
    isOutside: identity.isOutside,
    storeAssignments: identity.storeAssignments,
    oooStoreIds: identity.oooStoreIds,
    allowedScreens: [...identity.allowedScreens],
    allowedActions: [...identity.allowedActions],
  };
}

export async function buildApiServer(options: BuildApiServerOptions = {}): Promise<BuiltApiServer> {
  const env = options.env ?? parseApiEnv(process.env);
  const ownsPool = options.pool === undefined;
  const pool: PoolLike =
    options.pool ??
    createDbPool({
      connectionString: env.databaseUrl,
      sslMode: env.pgSslMode,
      sslRootCertPath: env.pgSslRootCert,
      applicationName: 'tvastar-api',
      enforceTestDbGuard: false,
    });

  if (options.skipSchemaVersionCheck !== true) {
    await assertSchemaVersion(pool, env.expectedMinMigration);
    const guardsRes = await pool.query<{ guard_key: string | null }>(
      `SELECT DISTINCT guard_key FROM tvastar.state_transition WHERE guard_key IS NOT NULL`,
    );
    assertAllSchemaGuardsRegistered(guardsRes.rows.map((r) => r.guard_key));
  }

  const objectStore =
    options.objectStore ??
    createObjectStoreFromEnv({
      STORAGE_BACKEND: env.storageBackend,
      LOCAL_STORAGE_DIR: env.localStorageDir,
      S3_BUCKET: env.s3Bucket,
      S3_PREFIX: env.s3Prefix,
      AWS_REGION: env.awsRegion,
      NODE_ENV: env.nodeEnv,
      TVASTAR_ENV: env.tvastarEnv,
    });

  const app = Fastify({
    logger: env.tvastarEnv === 'test' ? false : { level: env.logLevel },
    bodyLimit: 2 * 1024 * 1024,
    trustProxy: env.isHttpsOrigin,
  });

  registerErrorHandler(app);

  const { metrics } = registerAuthAndHealthRoutes(app, {
    pool,
    env,
    oidc: options.oidc,
    otpMailSender: options.otpMailSender,
    metrics: options.metrics,
    readyzTimeoutMs: options.readyzTimeoutMs,
  });

  const authDeps = { pool, env, metrics };
  const reqIdentityCache = new WeakMap<FastifyRequest, RequestIdentity>();

  const fileDeps: RouteDeps = {
    pool,
    objectStore,
    authenticate: async (req) => {
      const auth = await authenticateRequest(req, authDeps);
      verifyCsrfForCookieWrite(req, auth, env, metrics);
      return {
        userId: auth.identity.userId,
        displayName: auth.identity.displayName,
        emailCi: auth.identity.emailCi,
        scope: toUserScopeContext(auth.identity),
      };
    },
  };

  const moduleDeps: ModuleDeps = {
    pool,
    objectStore,
    now: options.now,
    otpPepper: env.otpPepper,
    authenticate: async (req) => {
      const auth = await authenticateRequest(req, authDeps);
      verifyCsrfForCookieWrite(req, auth, env, metrics);
      const userScope = toUserScopeContext(auth.identity);
      reqIdentityCache.set(req, {
        userId: auth.identity.userId,
        sessionId: auth.identity.sessionId,
        reauthAtUtc: auth.identity.reauthAtUtc,
        emailCi: auth.identity.emailCi,
        displayName: auth.identity.displayName,
        isOutside: auth.identity.isOutside,
        scopeAll: auth.identity.scopeAll,
        commercialAllowed: auth.identity.commercialAllowed,
        settingsKeeper: auth.identity.settingsKeeper,
        storeIds: auth.identity.storeIds,
        cityIds: auth.identity.cityIds,
        zoneIds: auth.identity.zoneIds,
        clusterIds: auth.identity.clusterIds,
        vendorCompanyId: auth.identity.vendorCompanyId,
        roleCodes: auth.identity.roleCodes,
        allowedScreens: userScope.allowedScreens,
        allowedActions: userScope.allowedActions,
        scope: userScope,
      });
    },
    getIdentity: (req) => reqIdentityCache.get(req),
  };

  const settingsDeps = {
    pool,
    objectStore,
    now: options.now,
    authenticate: async (req: FastifyRequest) => {
      const auth = await authenticateRequest(req, authDeps);
      verifyCsrfForCookieWrite(req, auth, env, metrics);
      return {
        userId: auth.identity.userId,
        scope: toUserScopeContext(auth.identity),
      };
    },
  };

  // Mount Wave 1 routes
  await registerFileRoutes(app, fileDeps);
  registerParseRoutes(app, fileDeps);
  registerShellRoutes(app, moduleDeps);
  registerAdminRoutes(app, moduleDeps);
  registerSettingsRoutes(app, settingsDeps);

  // Mount Wave 2 (Release 1: Chapters 1..5) routes
  registerCh1Routes(app, moduleDeps);
  registerCh2Routes(app, moduleDeps);
  registerCh3Routes(app, moduleDeps);
  registerCh4Routes(app, moduleDeps);
  registerCh5Routes(app, moduleDeps);

  // Mount Wave 4 (Release 2 & Release 3: Chapters 6..7, CPO Ticketing, Reports, Views/Scorecards/Packs/Kaizen, Assistant) routes
  registerCh6Routes(app, moduleDeps);
  registerCh7Routes(app, moduleDeps);
  registerCpoAdminRoutes(app, moduleDeps);
  registerCpoIntakeRoutes(app, moduleDeps);
  registerCpoCockpitDossierRoutes(app, moduleDeps);
  registerReportsRoutes(app, moduleDeps);
  await registerViewsRoutes(app, moduleDeps);
  await registerAssistantRoutes(app, {
    ...moduleDeps,
    ...(options.assistantModel !== undefined ? { assistantModel: options.assistantModel } : {}),
  });

  // Real-time invalidation SSE (`/api/v1/events/stream`, 16-api-conventions §10)
  app.get<{ Querystring: { once?: string } }>('/api/v1/events/stream', async (req, reply) => {
    const auth = await authenticateRequest(req, authDeps, { zeroDbWrites: true });
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    const readyPayload = JSON.stringify({
      user_id: auth.identity.userId,
      server_time_utc: new Date().toISOString(),
    });
    reply.raw.write(`event: ready\ndata: ${readyPayload}\n\n`);

    if (req.query.once === '1' || req.query.once === 'true' || env.tvastarEnv === 'test') {
      reply.raw.end();
      return reply;
    }

    const heartbeat = setInterval(() => {
      if (!reply.raw.writableEnded) {
        reply.raw.write(`: keepalive ${new Date().toISOString()}\n\n`);
      }
    }, 25_000);
    heartbeat.unref?.();

    // Zero-PII invalidation hints: poll RLS-scoped audit_event rows newer than the connect-time
    // high-water mark (or Last-Event-ID on reconnect) and emit `event: invalidate` frames (M1).
    const sseScope = toUserScopeContext(auth.identity);
    const lastEventHeader = req.headers['last-event-id'];
    let sinceId: string | null =
      typeof lastEventHeader === 'string' && isBigIntId(lastEventHeader) ? lastEventHeader : null;
    let polling = false;
    let closed = false;
    const pollInvalidations = async (): Promise<void> => {
      if (polling || closed || reply.raw.writableEnded) return;
      polling = true;
      try {
        const rows = await withRlsTx(pool, sseScope, async (tx) => {
          if (sinceId === null) {
            const head = await tx.query<{ max_id: string | null }>(
              `SELECT max(id)::text AS max_id FROM tvastar.audit_event`,
            );
            return { init: head.rows[0]?.max_id ?? '0', events: [] as InvalidationRow[] };
          }
          const res = await tx.query<InvalidationRow>(
            `SELECT id::text AS id, store_id::text AS store_id, subject_table, subject_id,
                    event_type_code, recorded_at AS occurred_at
               FROM tvastar.audit_event
              WHERE id > $1::bigint
              ORDER BY id ASC
              LIMIT $2::integer`,
            [sinceId, 100],
          );
          return { init: null, events: res.rows };
        });
        if (closed || reply.raw.writableEnded) return;
        if (rows.init !== null) {
          sinceId = rows.init;
          return;
        }
        for (const r of rows.events) {
          const frame = JSON.stringify({
            event_id: r.id,
            store_id: r.store_id,
            subject_table: r.subject_table,
            subject_id: r.subject_id,
            event_type_code: Number(r.event_type_code),
            occurred_at_utc: new Date(r.occurred_at).toISOString(),
          });
          reply.raw.write(`id: ${r.id}\nevent: invalidate\ndata: ${frame}\n\n`);
          sinceId = r.id;
        }
      } catch {
        // Transient DB errors must not tear down the stream; the next tick retries.
      } finally {
        polling = false;
      }
    };
    const invalidationPoll = setInterval(() => {
      void pollInvalidations();
    }, 3_000);
    invalidationPoll.unref?.();
    void pollInvalidations();

    req.raw.on('close', () => {
      closed = true;
      clearInterval(heartbeat);
      clearInterval(invalidationPoll);
    });
    return reply;
  });

  // Incremental change feed for Expo foreground / SSE reconnect (`/api/v1/sync/changes`, 16-api §10)
  app.get('/api/v1/sync/changes', async (req, reply) => {
    return withAuthenticatedRead(
      req,
      reply,
      { ...authDeps, allowAnyAuthenticated: true, zeroDbWrites: true },
      async (tx) => {
        const parsed = SyncChangesQuerySchema.safeParse(req.query ?? {});
        if (!parsed.success) {
          throw zodErrorToAppError(parsed.error);
        }
        const q = parsed.data;
        if (q.since_id !== undefined && q.since_id !== '0' && !isBigIntId(q.since_id)) {
          throw new AppError('VALIDATION_FAILED', 'since_id must be a non-negative integer string.', {
            details: { field_errors: [{ field: 'since_id', reason: 'invalid_bigint_id' }] },
          });
        }
        if (q.store_id !== undefined && !isBigIntId(q.store_id)) {
          throw new AppError('VALIDATION_FAILED', 'store_id must be a positive integer string.', {
            details: { field_errors: [{ field: 'store_id', reason: 'invalid_bigint_id' }] },
          });
        }

        const sinceId = q.since_id ?? '0';
        const res = await tx.query<{
          id: string;
          store_id: string | null;
          subject_table: string;
          subject_id: string;
          event_type_code: number;
          from_code: number | null;
          to_code: number | null;
          occurred_at: Date | string;
        }>(
          `SELECT
             id::text AS id,
             store_id::text AS store_id,
             subject_table,
             subject_id,
             event_type_code,
             from_code,
             to_code,
             recorded_at AS occurred_at
           FROM tvastar.audit_event
           WHERE id > $1::bigint
             AND ($2::bigint IS NULL OR store_id = $2::bigint)
           ORDER BY id ASC
           LIMIT $3::integer`,
          [sinceId, q.store_id ?? null, q.limit],
        );

        const items = res.rows.map((r) => ({
          event_id: r.id,
          store_id: r.store_id,
          subject_table: r.subject_table,
          subject_id: r.subject_id,
          event_type_code: Number(r.event_type_code),
          from_code: r.from_code === null ? null : Number(r.from_code),
          to_code: r.to_code === null ? null : Number(r.to_code),
          occurred_at_utc:
            r.occurred_at instanceof Date
              ? r.occurred_at.toISOString()
              : new Date(r.occurred_at).toISOString(),
        }));
        const nextSinceId = items.length > 0 ? items[items.length - 1]!.event_id : sinceId;
        return replySuccess(req, reply, { items, next_since_id: nextSinceId }, { noStore: true });
      },
    );
  });

  if (options.extraRegistrars) {
    for (const registerExtra of options.extraRegistrars) {
      await registerExtra(app, { pool, env, objectStore, moduleDeps, fileDeps });
    }
  }

  app.addHook('onClose', async () => {
    if (ownsPool && 'end' in pool && typeof (pool as { end?: () => Promise<void> }).end === 'function') {
      await (pool as { end: () => Promise<void> }).end();
    }
  });

  return { app, env, pool, ownsPool, objectStore, metrics };
}
