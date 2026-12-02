// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/health.ts
// Cluster-internal HTTP health & readiness server (:3002 WORKER_HEALTH_PORT).
// Source: specs/015-tvastra-lld/17-repo-build-deploy.md §12.2 (D1, D6, I18).

import { timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { PoolLike } from '@tvastar/db';
import {
  handleInternalAssistantHttp,
  type AssistantBridgeDeps,
} from './assistant-bridge.js';
import type { WorkerRelease } from './config.js';

export const SHORT_INTERVAL_READYZ_CAP_MS = 15 * 60 * 1_000;
const DEFAULT_READYZ_TIMEOUT_MS = 2_000;

export interface MonitoredJobHealthSpec {
  readonly jobName: string;
  readonly release: WorkerRelease;
  readonly intervalMs: number;
  readonly stalenessBudgetMs?: number;
  /** Short-interval R1 jobs gate /readyz by default; daily/weekly/monthly jobs never gate /readyz. */
  readonly gatesReadyz?: boolean;
}

export interface WorkerHealthDeps {
  readonly pool: PoolLike;
  readonly gitSha: string;
  readonly host?: string;
  readonly port: number;
  readonly expectedMinMigration: number;
  readonly enabledReleases: ReadonlySet<WorkerRelease>;
  readonly monitoredJobs: readonly MonitoredJobHealthSpec[];
  readonly getSchedulerStartedAt: () => Date;
  readonly now?: () => Date;
  readonly readyzTimeoutMs?: number;
  readonly startedAt?: Date;
  /** Optional `/internal/assistant` Bedrock Haiku bridge deps (keeps `@tvastar/ai` out of `api/src/`). */
  readonly assistantBridge?: AssistantBridgeDeps;
}

export interface StaleJobEntry {
  readonly job_name: string;
  readonly last_ok_at_utc: string | null;
  readonly threshold_ms: number;
  readonly gating: boolean;
}

export interface WorkerReadinessPayload {
  readonly ok: boolean;
  readonly service: 'worker';
  readonly git_sha: string;
  readonly time_utc: string;
  readonly db_ok: boolean;
  readonly migration_number: number | null;
  readonly expected_min_migration: number;
  readonly stale_jobs: readonly StaleJobEntry[];
}

export interface WorkerReadinessEvaluation {
  readonly statusCode: 200 | 503;
  readonly body: WorkerReadinessPayload;
}

export interface WorkerHealthServerHandle {
  readonly server: Server;
  start(): Promise<{ host: string; port: number }>;
  stop(): Promise<void>;
  markShuttingDown(): void;
  evaluateReadiness(): Promise<WorkerReadinessEvaluation>;
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('readyz probe timeout')), timeoutMs);
    });
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

function isShortIntervalR1GatingJob(job: MonitoredJobHealthSpec): boolean {
  if (job.gatesReadyz === false) return false;
  if (job.release !== 'R1') return false;
  return job.intervalMs <= SHORT_INTERVAL_READYZ_CAP_MS;
}

/**
 * Evaluates worker readiness per `17-repo-build-deploy.md` §12.2:
 * - DB `SELECT 1`
 * - `tvastar.migration` `MAX(number) >= expectedMinMigration`
 * - Short-interval R1 jobs (`interval <= 15m`): fail `/readyz` ONLY when
 *   `now - scheduler_started_at > 2 * interval` AND no `ok = true` row exists within `2 * interval`.
 *   Missing rows are NEVER treated as stale during the `2 * interval` warmup window.
 * - Longer-interval jobs (daily/weekly/monthly) are reported in `stale_jobs` once past their
 *   budget + warmup, but NEVER gate `/readyz` to 503.
 */
export async function evaluateWorkerReadiness(
  deps: Pick<
    WorkerHealthDeps,
    | 'pool'
    | 'gitSha'
    | 'expectedMinMigration'
    | 'enabledReleases'
    | 'monitoredJobs'
    | 'getSchedulerStartedAt'
    | 'now'
    | 'readyzTimeoutMs'
  >,
  shuttingDown = false,
): Promise<WorkerReadinessEvaluation> {
  const nowDate = deps.now ? deps.now() : new Date();
  const nowMs = nowDate.getTime();
  const timeUtc = nowDate.toISOString();
  const timeoutMs = deps.readyzTimeoutMs ?? DEFAULT_READYZ_TIMEOUT_MS;

  if (shuttingDown) {
    return {
      statusCode: 503,
      body: {
        ok: false,
        service: 'worker',
        git_sha: deps.gitSha,
        time_utc: timeUtc,
        db_ok: false,
        migration_number: null,
        expected_min_migration: deps.expectedMinMigration,
        stale_jobs: [],
      },
    };
  }

  let dbOk = false;
  let migrationNumber: number | null = null;
  const lastOkByJob = new Map<string, Date>();

  try {
    await runWithTimeout(deps.pool.query('SELECT 1 AS ok'), timeoutMs);
    dbOk = true;

    const migRes = await runWithTimeout(
      deps.pool.query<{ max_num: number | string }>(
        'SELECT COALESCE(MAX(number), 0)::int AS max_num FROM tvastar.migration',
      ),
      timeoutMs,
    );
    migrationNumber = Number(migRes.rows[0]?.max_num ?? 0);

    const activeJobs = deps.monitoredJobs.filter((j) => deps.enabledReleases.has(j.release));
    if (activeJobs.length > 0) {
      const names = activeJobs.map((j) => j.jobName);
      const runsRes = await runWithTimeout(
        deps.pool.query<{ job_name: string; last_ok_at: Date | string | null }>(
          `SELECT job_name,
                  MAX(finished_at) FILTER (WHERE ok = true) AS last_ok_at
             FROM tvastar.job_run
            WHERE job_name = ANY($1::text[])
              AND started_at >= $2::timestamptz - INTERVAL '35 days'
            GROUP BY job_name`,
          [names, timeUtc],
        ),
        timeoutMs,
      );
      for (const row of runsRes.rows) {
        if (row.last_ok_at !== null) {
          const parsed =
            row.last_ok_at instanceof Date ? row.last_ok_at : new Date(row.last_ok_at);
          if (!Number.isNaN(parsed.getTime())) {
            lastOkByJob.set(row.job_name, parsed);
          }
        }
      }
    }
  } catch {
    return {
      statusCode: 503,
      body: {
        ok: false,
        service: 'worker',
        git_sha: deps.gitSha,
        time_utc: timeUtc,
        db_ok: dbOk,
        migration_number: migrationNumber,
        expected_min_migration: deps.expectedMinMigration,
        stale_jobs: [],
      },
    };
  }

  const migrationOk = migrationNumber !== null && migrationNumber >= deps.expectedMinMigration;
  const schedulerStartedMs = deps.getSchedulerStartedAt().getTime();
  const elapsedSinceStartMs = nowMs - schedulerStartedMs;

  const staleJobs: StaleJobEntry[] = [];
  let hasGatingStaleJob = false;

  for (const job of deps.monitoredJobs) {
    if (!deps.enabledReleases.has(job.release)) continue;

    const gating = isShortIntervalR1GatingJob(job);
    const thresholdMs = gating ? 2 * job.intervalMs : (job.stalenessBudgetMs ?? 2 * job.intervalMs);

    // Warmup rule (17 §12.2): never mark a job stale before its warmup threshold elapses.
    if (elapsedSinceStartMs <= thresholdMs) {
      continue;
    }

    const lastOk = lastOkByJob.get(job.jobName) ?? null;
    const isStale = lastOk === null || nowMs - lastOk.getTime() > thresholdMs;
    if (isStale) {
      staleJobs.push({
        job_name: job.jobName,
        last_ok_at_utc: lastOk ? lastOk.toISOString() : null,
        threshold_ms: thresholdMs,
        gating,
      });
      if (gating) {
        hasGatingStaleJob = true;
      }
    }
  }

  const ready = dbOk && migrationOk && !hasGatingStaleJob;
  return {
    statusCode: ready ? 200 : 503,
    body: {
      ok: ready,
      service: 'worker',
      git_sha: deps.gitSha,
      time_utc: timeUtc,
      db_ok: dbOk,
      migration_number: migrationNumber,
      expected_min_migration: deps.expectedMinMigration,
      stale_jobs: staleJobs,
    },
  };
}

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>): void {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(payload, 'utf8'),
  });
  res.end(payload);
}

export function createWorkerHealthServer(deps: WorkerHealthDeps): WorkerHealthServerHandle {
  const bootMs = (deps.startedAt ?? new Date()).getTime();
  let shuttingDown = false;

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const pathName = rawUrl.split('?')[0] ?? '/';

    if (pathName === '/internal/assistant') {
      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
        return;
      }
      const expectedToken = process.env['TVASTAR_INTERNAL_WORKER_TOKEN'] ?? '';
      const tvastarEnv = (process.env['TVASTAR_ENV'] ?? '').toLowerCase();
      if ((tvastarEnv === 'production' || tvastarEnv === 'pilot') && expectedToken === '') {
        sendJson(res, 503, {
          ok: false,
          error: {
            code: 'INTERNAL_TOKEN_UNCONFIGURED',
            message: 'TVASTAR_INTERNAL_WORKER_TOKEN is required in pilot and production.',
            retryable: false,
          },
        });
        return;
      }
      if (expectedToken !== '') {
        const rawHeader = req.headers['x-tvastar-internal-token'];
        const presented = Array.isArray(rawHeader) ? (rawHeader[0] ?? '') : (rawHeader ?? '');
        const a = Buffer.from(presented);
        const b = Buffer.from(expectedToken);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          sendJson(res, 403, {
            ok: false,
            error: { code: 'FORBIDDEN', message: 'Internal token missing or invalid.', retryable: false },
          });
          return;
        }
      }
      if (!deps.assistantBridge) {
        sendJson(res, 503, {
          ok: false,
          error: {
            code: 'AI_UPSTREAM_FAILED',
            message: 'Internal assistant bridge is not configured on this worker instance.',
            retryable: false,
          },
        });
        return;
      }
      await handleInternalAssistantHttp(req, res, deps.assistantBridge);
      return;
    }

    if (method !== 'GET') {
      sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
      return;
    }

    if (pathName === '/healthz') {
      const nowDate = deps.now ? deps.now() : new Date();
      const uptimeSeconds = Math.max(0, Math.floor((nowDate.getTime() - bootMs) / 1_000));
      if (shuttingDown) {
        sendJson(res, 503, {
          ok: false,
          service: 'worker',
          git_sha: deps.gitSha,
          time_utc: nowDate.toISOString(),
          uptime_s: uptimeSeconds,
          shutting_down: true,
        });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        service: 'worker',
        git_sha: deps.gitSha,
        time_utc: nowDate.toISOString(),
        uptime_s: uptimeSeconds,
      });
      return;
    }

    if (pathName === '/readyz') {
      const readiness = await evaluateWorkerReadiness(deps, shuttingDown);
      sendJson(res, readiness.statusCode, readiness.body as unknown as Record<string, unknown>);
      return;
    }

    sendJson(res, 404, { ok: false, error: 'not_found' });
  };

  const server = createServer((req, res) => {
    void handler(req, res).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: 'internal_error' });
      } else {
        res.end();
      }
    });
  });

  return {
    server,
    async start(): Promise<{ host: string; port: number }> {
      const host = deps.host ?? '0.0.0.0';
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(deps.port, host, () => {
          server.off('error', reject);
          resolve();
        });
      });
      const address = server.address() as AddressInfo | null;
      return {
        host: address?.address ?? host,
        port: address?.port ?? deps.port,
      };
    },
    async stop(): Promise<void> {
      shuttingDown = true;
      if (!server.listening) return;
      await new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    },
    markShuttingDown(): void {
      shuttingDown = true;
    },
    evaluateReadiness(): Promise<WorkerReadinessEvaluation> {
      return evaluateWorkerReadiness(deps, shuttingDown);
    },
  };
}
