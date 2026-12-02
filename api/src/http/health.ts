// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance } from 'fastify';
import type { PoolLike } from '@tvastar/db';
import type { ApiEnv } from '../config/env.js';

export interface HealthRouteDeps {
  readonly pool: PoolLike;
  readonly env: ApiEnv;
  readonly readyzTimeoutMs?: number;
}

const DEFAULT_READYZ_TIMEOUT_MS = 2_000;

async function probeDatabase(pool: PoolLike, timeoutMs: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('readyz db probe timeout')), timeoutMs);
    });
    await Promise.race([pool.query('SELECT 1 AS ok'), timeoutPromise]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Registers public Kubernetes probes:
 * - `GET /healthz`: liveness + `git_sha` deploy verification (D1, 16 §2.1)
 * - `GET /readyz`: PostgreSQL 18 `SELECT 1` readiness probe (200 or 503)
 */
export function registerHealthRoutes(app: FastifyInstance, deps: HealthRouteDeps): void {
  const timeoutMs = deps.readyzTimeoutMs ?? DEFAULT_READYZ_TIMEOUT_MS;

  app.get('/healthz', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store');
    return reply.code(200).send({
      ok: true,
      git_sha: deps.env.gitSha,
      service: 'api',
      time_utc: new Date().toISOString(),
    });
  });

  app.get('/readyz', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store');
    const dbOk = await probeDatabase(deps.pool, timeoutMs);
    const timeUtc = new Date().toISOString();
    if (!dbOk) {
      return reply.code(503).send({
        ok: false,
        service: 'api',
        db: 'unavailable',
        time_utc: timeUtc,
      });
    }
    return reply.code(200).send({
      ok: true,
      service: 'api',
      db: 'ok',
      time_utc: timeUtc,
    });
  });
}
