// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/job-runner.ts
// PostgreSQL 18 session advisory-locked singleton job runner with zombie job_run reaper,
// per-item poison-record isolation, and structured PII-scrubbed JSON logging.
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §1.3 & §1.4 (D6, D16, E13).

import { hostname } from 'node:os';
import { JOB_RUN_TRIGGER } from '@tvastar/core';
import { withWorkerTx, type PoolLike } from '@tvastar/db';
import type { PoolClient } from 'pg';

export { withWorkerTx };

/** Fixed advisory lock namespace paired with static int4 job IDs (14-worker §1.3). */
export const TVASTAR_JOB_LOCK_NAMESPACE = 84001 as const;

/** Static int4 registry for all 29 Tvastar worker jobs (24 core + 5 CPO, never runtime-hashed). */
export const JOB_LOCK_IDS = {
  task_sla_and_escalation_sweep: 1001,
  no_limit_three_day_reminder: 1002,
  ch3_late_po_upload_sweep: 1003,
  ch4_daily_update_cutoff_sweep: 1004,
  ch5_snag_blocking_bill_reminder: 1005,
  ch6_retention_release_sweep: 1006,
  ch7_upkeep_horizon_generator: 1007,
  ch7_missed_visit_midnight_sweep: 1008,
  ch7_daily_upkeep_digest_and_escalation: 1009,
  licence_and_rate_expiry_sweep: 1010,
  store_undo_window_finaliser: 1011,
  notification_outbox_dispatcher: 1012,
  external_unread_email_backup_sweep: 1013,
  parsed_document_ai_worker: 1014,
  ai_advisory_worker: 1015,
  finance_tracker_handoff_push: 1016,
  finance_tracker_status_sync: 1017,
  auth_token_and_otp_purge: 1018,
  s3_orphan_upload_sweep: 1019,
  worker_deadman_watchdog: 1020,
  programme_pack_weekly: 1021,
  programme_pack_monthly: 1022,
  kaizen_monthly_generator: 1023,
  ch5_golive_date_promote: 1024,
  cpo_osticket_outbox_push: 1025,
  cpo_osticket_inbound_sync: 1026,
  cpo_ai_classifier: 1027,
  cpo_promise_and_sla_sweep: 1028,
  cpo_weekly_digest_monday: 1029,
} as const;

export type KnownJobName = keyof typeof JOB_LOCK_IDS;
export type JobRunTriggerCode =
  | typeof JOB_RUN_TRIGGER.SCHEDULE
  | typeof JOB_RUN_TRIGGER.MANUAL
  | typeof JOB_RUN_TRIGGER.REPLAY;

export interface WorkerLogRecord {
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly code?: string;
  readonly job_name?: string;
  readonly lock_id?: number;
  readonly pod?: string;
  readonly message?: string;
  readonly [key: string]: unknown;
}

export interface WorkerLogger {
  log(entry: WorkerLogRecord): void;
}

const REDACTED_KEYS = new Set([
  'password',
  'token',
  'otp',
  'email',
  'email_ci',
  'phone',
  'mobile',
  'secret',
  'authorization',
  'utr',
  'utr_ref',
  'prompt',
  'raw_response',
  'extracted_json',
]);

function scrubLogValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map(scrubLogValue);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lowered = k.toLowerCase();
      if (REDACTED_KEYS.has(lowered)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = scrubLogValue(v);
      }
    }
    return out;
  }
  return value;
}

export function createWorkerLogger(meta: { env?: string; gitSha?: string } = {}): WorkerLogger {
  return {
    log(entry: WorkerLogRecord): void {
      const payload = scrubLogValue({
        ts: new Date().toISOString(),
        service: 'worker',
        ...(meta.env ? { env: meta.env } : {}),
        ...(meta.gitSha ? { git_sha: meta.gitSha } : {}),
        ...entry,
      });
      process.stdout.write(`${JSON.stringify(payload)}\n`);
    },
  };
}

export const noopWorkerLogger: WorkerLogger = {
  log(): void {
    // intentionally silent for unit/integration tests unless captured
  },
};

/** Safe bounded error summary suitable for `job_run.error_text` (strips emails & secrets, E13). */
export function redactErrorSummary(err: unknown): string {
  const raw =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : String(err);
  const scrubbed = raw
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/\b(?:xoxb|Bearer|sk|AKIA)[-_A-Za-z0-9+/=]{6,}/gi, '[REDACTED_SECRET]')
    .replace(/\s+/g, ' ')
    .trim();
  return scrubbed.slice(0, 400) || 'ERR_WORKER_UNKNOWN';
}

export interface JobRunItemResult<T> {
  readonly ok: true;
  readonly value: T;
}

export interface JobRunItemFailure {
  readonly ok: false;
  readonly errorSummary: string;
}

export interface JobExecutionContext {
  readonly pool: PoolLike;
  readonly nowUtc: Date;
  readonly jobName: string;
  readonly lockId: number;
  readonly jobRunId: string;
  readonly logger: WorkerLogger;
  /**
   * Executes one work item with poison-record isolation (`D6`, `D16`).
   * Increments `itemsProcessed` on success or `itemsFailed` on failure without aborting siblings
   * unless the job sets `failureMode: 'abort'`.
   */
  runItem<T>(itemKey: string, fn: () => Promise<T>): Promise<JobRunItemResult<T> | JobRunItemFailure>;
  recordProcessed(count?: number): void;
  recordFailed(itemKey: string, err: unknown): void;
}

export interface RegisteredJobDefinition<TResult = void> {
  readonly jobName: string;
  readonly lockId: number;
  readonly maxRuntimeMs?: number;
  readonly zombieTimeoutMinutes?: number;
  readonly failureMode?: 'continue' | 'abort';
  run(ctx: JobExecutionContext): Promise<TResult>;
}

export interface RunRegisteredJobDeps {
  readonly pool: PoolLike;
  readonly logger?: WorkerLogger;
  readonly podHostname?: string;
}

export interface RunRegisteredJobOptions {
  readonly nowUtc?: Date;
  readonly triggerCode?: JobRunTriggerCode;
  /** Optional hook invoked right after lock acquire + job_run insert (for concurrency tests). */
  readonly onLockAcquired?: (info: { jobRunId: string; lockId: number }) => Promise<void> | void;
}

export type JobRunOutcome<TResult = void> =
  | {
      readonly status: 'skipped_locked';
      readonly jobName: string;
      readonly lockId: number;
    }
  | {
      readonly status: 'completed';
      readonly jobName: string;
      readonly lockId: number;
      readonly jobRunId: string;
      readonly reapedZombieIds: readonly string[];
      readonly itemsProcessed: number;
      readonly itemsFailed: number;
      readonly result: TResult;
    }
  | {
      readonly status: 'failed';
      readonly jobName: string;
      readonly lockId: number;
      readonly jobRunId: string;
      readonly reapedZombieIds: readonly string[];
      readonly itemsProcessed: number;
      readonly itemsFailed: number;
      readonly errorText: string;
      readonly error: unknown;
    };

/**
 * Acquires a dedicated session advisory lock (`pg_try_advisory_lock(84001, lockId)`),
 * reaps stale crashed `job_run` zombies, inserts a running `job_run` row, executes the job body
 * on separate pooled connections with poison-item isolation, records final `job_run` counts,
 * and always calls `pg_advisory_unlock(84001, lockId)` + releases the lock client in `finally`.
 */
export async function runRegisteredJob<TResult = void>(
  deps: RunRegisteredJobDeps,
  job: RegisteredJobDefinition<TResult>,
  options: RunRegisteredJobOptions = {},
): Promise<JobRunOutcome<TResult>> {
  if (!Number.isInteger(job.lockId) || job.lockId < 1) {
    throw new RangeError(`Invalid job advisory lockId: ${String(job.lockId)}`);
  }

  const logger = deps.logger ?? noopWorkerLogger;
  const pod = deps.podHostname ?? hostname();
  const nowUtc = options.nowUtc ?? new Date();
  const triggerCode: JobRunTriggerCode = options.triggerCode ?? JOB_RUN_TRIGGER.SCHEDULE;
  const failureMode = job.failureMode ?? 'continue';
  const zombieTimeoutMinutes =
    job.zombieTimeoutMinutes ?? Math.max(5, Math.ceil((job.maxRuntimeMs ?? 60_000) / 60_000) * 2);

  let lockClient: PoolClient | null = null;
  let lockAcquired = false;

  try {
    lockClient = await deps.pool.connect();
    const lockRes = await lockClient.query<{ acquired: boolean }>(
      'SELECT pg_try_advisory_lock($1::int4, $2::int4) AS acquired',
      [TVASTAR_JOB_LOCK_NAMESPACE, job.lockId],
    );
    lockAcquired = lockRes.rows[0]?.acquired === true;

    if (!lockAcquired) {
      logger.log({
        level: 'info',
        code: 'ERR_JOB_LOCK_CONTENDED',
        job_name: job.jobName,
        lock_id: job.lockId,
        pod,
      });
      return {
        status: 'skipped_locked',
        jobName: job.jobName,
        lockId: job.lockId,
      };
    }

    // Reap zombie job_run rows left behind by crashed pods (separate pooled query, not lockClient).
    const zombieRes = await deps.pool.query<{ id: string }>(
      `UPDATE tvastar.job_run
          SET finished_at = $2::timestamptz,
              ok          = false,
              error_text  = 'ERR_WORKER_CRASHED_OR_TIMED_OUT',
              version     = version + 1
        WHERE job_name = $1
          AND finished_at IS NULL
          AND started_at < $2::timestamptz - make_interval(mins => $3::int)
       RETURNING id::text AS id`,
      [job.jobName, nowUtc.toISOString(), zombieTimeoutMinutes],
    );
    const reapedZombieIds = zombieRes.rows.map((r) => r.id);
    if (reapedZombieIds.length > 0) {
      logger.log({
        level: 'warn',
        code: 'ERR_WORKER_CRASHED_OR_TIMED_OUT',
        job_name: job.jobName,
        lock_id: job.lockId,
        pod,
        reaped_zombie_count: reapedZombieIds.length,
      });
    }

    // Insert running job_run row (ok = NULL until finished).
    const insertRes = await deps.pool.query<{ id: string }>(
      `INSERT INTO tvastar.job_run (job_name, run_trigger_code, pod_hostname, started_at)
       VALUES ($1, $2::smallint, $3, $4::timestamptz)
       RETURNING id::text AS id`,
      [job.jobName, triggerCode, pod, nowUtc.toISOString()],
    );
    const jobRunId = insertRes.rows[0]?.id;
    if (!jobRunId) {
      throw new Error(`job_run INSERT returned no id for job "${job.jobName}"`);
    }

    if (options.onLockAcquired) {
      await options.onLockAcquired({ jobRunId, lockId: job.lockId });
    }

    let itemsProcessed = 0;
    let itemsFailed = 0;
    const itemErrorSummaries: string[] = [];

    const ctx: JobExecutionContext = {
      pool: deps.pool,
      nowUtc,
      jobName: job.jobName,
      lockId: job.lockId,
      jobRunId,
      logger,
      async runItem<T>(
        itemKey: string,
        fn: () => Promise<T>,
      ): Promise<JobRunItemResult<T> | JobRunItemFailure> {
        try {
          const value = await fn();
          itemsProcessed += 1;
          return { ok: true, value };
        } catch (err) {
          itemsFailed += 1;
          const summary = redactErrorSummary(err);
          if (itemErrorSummaries.length < 5) {
            itemErrorSummaries.push(`${itemKey}: ${summary}`);
          }
          logger.log({
            level: 'error',
            code: 'ERR_JOB_ITEM_QUARANTINED',
            job_name: job.jobName,
            lock_id: job.lockId,
            job_run_id: jobRunId,
            item_key: itemKey,
            message: summary,
          });
          if (failureMode === 'abort') {
            throw err;
          }
          return { ok: false, errorSummary: summary };
        }
      },
      recordProcessed(count = 1): void {
        if (Number.isInteger(count) && count > 0) {
          itemsProcessed += count;
        }
      },
      recordFailed(itemKey: string, err: unknown): void {
        itemsFailed += 1;
        const summary = redactErrorSummary(err);
        if (itemErrorSummaries.length < 5) {
          itemErrorSummaries.push(`${itemKey}: ${summary}`);
        }
        logger.log({
          level: 'error',
          code: 'ERR_JOB_ITEM_QUARANTINED',
          job_name: job.jobName,
          lock_id: job.lockId,
          job_run_id: jobRunId,
          item_key: itemKey,
          message: summary,
        });
      },
    };

    try {
      const result = await job.run(ctx);
      const itemErrText =
        itemErrorSummaries.length > 0 ? itemErrorSummaries.join(' | ').slice(0, 500) : null;
      await deps.pool.query(
        `UPDATE tvastar.job_run
            SET finished_at     = now(),
                ok              = true,
                items_processed = $2::int,
                items_failed    = $3::int,
                error_text      = $4,
                version         = version + 1
          WHERE id = $1::bigint`,
        [jobRunId, itemsProcessed, itemsFailed, itemErrText],
      );
      logger.log({
        level: itemsFailed > 0 ? 'warn' : 'info',
        job_name: job.jobName,
        lock_id: job.lockId,
        job_run_id: jobRunId,
        pod,
        items_processed: itemsProcessed,
        items_failed: itemsFailed,
        ok: true,
      });
      return {
        status: 'completed',
        jobName: job.jobName,
        lockId: job.lockId,
        jobRunId,
        reapedZombieIds,
        itemsProcessed,
        itemsFailed,
        result,
      };
    } catch (err) {
      const errorText = redactErrorSummary(err);
      await deps.pool
        .query(
          `UPDATE tvastar.job_run
              SET finished_at     = now(),
                  ok              = false,
                  items_processed = $2::int,
                  items_failed    = $3::int,
                  error_text      = $4,
                  version         = version + 1
            WHERE id = $1::bigint`,
          [jobRunId, itemsProcessed, itemsFailed, errorText],
        )
        .catch(() => undefined);

      logger.log({
        level: 'error',
        code: 'ERR_JOB_FAILED',
        job_name: job.jobName,
        lock_id: job.lockId,
        job_run_id: jobRunId,
        pod,
        items_processed: itemsProcessed,
        items_failed: itemsFailed,
        ok: false,
        message: errorText,
      });

      return {
        status: 'failed',
        jobName: job.jobName,
        lockId: job.lockId,
        jobRunId,
        reapedZombieIds,
        itemsProcessed,
        itemsFailed,
        errorText,
        error: err,
      };
    }
  } finally {
    if (lockClient !== null) {
      if (lockAcquired) {
        await lockClient
          .query('SELECT pg_advisory_unlock($1::int4, $2::int4)', [
            TVASTAR_JOB_LOCK_NAMESPACE,
            job.lockId,
          ])
          .catch(() => undefined);
      }
      lockClient.release();
    }
  }
}
