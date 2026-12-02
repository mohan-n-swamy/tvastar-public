// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/scheduler.ts
// UTC cron & interval scheduler with WORKER_ENABLED_RELEASES gating (DM-W455),
// single-flight in-process guard, and graceful shutdown draining.
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §1.1, §3, §7 (E4, D6, D16).

// rigor: small (leaf worker under repo-root .rigor.md)
import type { BedrockClient } from '@tvastar/ai';
import { JOB_RUN_TRIGGER } from '@tvastar/core';
import type { PoolLike } from '@tvastar/db';
import {
  resolveJob15AiAdvisoryFlags,
  type WorkerEnv,
  type WorkerRelease,
} from './config.js';
import type { MonitoredJobHealthSpec } from './health.js';
import {
  noopWorkerLogger,
  runRegisteredJob,
  type JobRunOutcome,
  type RegisteredJobDefinition,
  type RunRegisteredJobOptions,
  type WorkerLogger,
} from './job-runner.js';
import {
  createAuthPurgeJob,
  createDailyUpdateCutoffJob,
  createDeadmanWatchdogJob,
  createOrphanS3SweepJob,
  type OrphanSweepStorageAdapter,
} from './jobs/daily-and-housekeeping.js';
import {
  createCh3LatePoSweepJob,
  createCh5GoLivePromoteJob,
  createNoLimitReminderJob,
  createStoreUndoFinaliserJob,
  createTaskSlaSweepJob,
} from './jobs/deadline-sweep.js';
import {
  createCpoAiClassifierJob,
  createCpoOsTicketInboundSyncJob,
  createCpoOsTicketOutboxPushJob,
  createCpoPromiseAndSlaSweepJob,
  createCpoWeeklyDigestMondayJob,
  createUnconfiguredCpoDigestSenders,
  createUnconfiguredOsTicketTransport,
  type CpoDigestSenders,
  type OsTicketHttpTransport,
} from './jobs/cpo-jobs.js';
import {
  createFinanceHandoffPushJob,
  createFinanceStatusSyncJob,
  type FinanceTrackerAdapter,
} from './jobs/finance-handoff.js';
import {
  createExternalEmailBackupJob,
  createOutboxDispatchJob,
  type ChannelAdapterRegistry,
} from './jobs/outbox-dispatch.js';
import {
  createParsedDocAiWorkerJob,
  type FileBytesLoader,
} from './jobs/parsed-doc-ai-worker.js';
import {
  createAiAdvisoryWorkerJob,
  createCh5SnagBlockingBillReminderJob,
  createCh6RetentionReleaseSweepJob,
  createCh7DailyUpkeepDigestJob,
  createCh7MissedVisitJob,
  createCh7UpkeepHorizonJob,
  createKaizenMonthlyGeneratorJob,
  createLicenceAndRateExpiryJob,
  createMonthlyMisPackJob,
  createWeeklyMisPackJob,
} from './jobs/r2-r3-jobs.js';

const MIN_MS = 60_000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS = 24 * HOUR_MS;

const JOB_NAME_ALIASES: Readonly<Record<string, string>> = {
  ch5_snag_bill_block_sweep: 'ch5_snag_blocking_bill_reminder',
  worker_deadman_monitor: 'worker_deadman_watchdog',
  weekly_mis_pack: 'programme_pack_weekly',
  monthly_mis_pack: 'programme_pack_monthly',
};

export interface BuildWorkerJobsInput {
  readonly env: WorkerEnv;
  readonly bedrockClient: BedrockClient;
  readonly fileLoader: FileBytesLoader;
  readonly channelAdapters: ChannelAdapterRegistry;
  readonly financeAdapter: FinanceTrackerAdapter;
  readonly orphanStorage: OrphanSweepStorageAdapter;
  readonly getSchedulerStartedAt: () => Date;
  /** CPO osTicket bridge transport (C03); defaults to an unconfigured no-op until env is wired. */
  readonly osticketTransport?: OsTicketHttpTransport;
  /** CPO weekly digest Slack/Email senders (C03); defaults to failing senders (report stays stored, retryable). */
  readonly cpoDigestSenders?: CpoDigestSenders;
}

/**
 * Registers all 29 Tvastar worker jobs: 24 R1/R2/R3 core jobs (`14-worker-and-clocks.md` §3) + 5 R2 CPO jobs (C03).
 * `WorkerScheduler` filters active jobs strictly by `config.enabledReleases` (`DM-W455`),
 * and Job 15 receives resolved E22 feature-flag booleans from `resolveJob15AiAdvisoryFlags(env)`.
 */
export function buildAllWorkerJobRegistrations(
  input: BuildWorkerJobsInput,
): ScheduledJobRegistration[] {
  const aiFlags = resolveJob15AiAdvisoryFlags(input.env);
  const osticketTransport = input.osticketTransport ?? createUnconfiguredOsTicketTransport();
  const cpoDigestSenders = input.cpoDigestSenders ?? createUnconfiguredCpoDigestSenders();

  const coreRegistrations: ScheduledJobRegistration[] = [
    {
      job: createTaskSlaSweepJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '0,15,30,45 * * * *',
      istDescription: 'Every 15m IST (:00,:15,:30,:45)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createNoLimitReminderJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '30 3 * * *',
      istDescription: 'Daily 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh3LatePoSweepJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '45 3 * * *',
      istDescription: 'Daily 09:15 IST (03:45 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createDailyUpdateCutoffJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '35 16 * * *',
      istDescription: 'Daily 22:05 IST (16:35 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh5SnagBlockingBillReminderJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '30 3 * * *',
      istDescription: 'Daily 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh6RetentionReleaseSweepJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '30 3 * * *',
      istDescription: 'Daily 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh7UpkeepHorizonJob(),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '45 18 * * *',
      istDescription: 'Daily 00:15 IST (18:45 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh7MissedVisitJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '35 18 * * *',
      istDescription: 'Daily 00:05 IST (18:35 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCh7DailyUpkeepDigestJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '30 3 * * *',
      istDescription: 'Daily 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createLicenceAndRateExpiryJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '0 3 * * *',
      istDescription: 'Daily 08:30 IST (03:00 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createStoreUndoFinaliserJob(),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '5,20,35,50 * * * *',
      istDescription: 'Every 15m IST (:05,:20,:35,:50)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createOutboxDispatchJob({
        appBaseUrl: input.env.appBaseUrl,
        adapters: input.channelAdapters,
      }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 1 * MIN_MS,
      cronUtc: '* * * * *',
      istDescription: 'Every 1m IST',
      stalenessBudgetMs: 5 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createExternalEmailBackupJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '7,22,37,52 * * * *',
      istDescription: 'Every 15m IST (:07,:22,:37,:52)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: false,
    },
    {
      job: createParsedDocAiWorkerJob({
        bedrockClient: input.bedrockClient,
        fileLoader: input.fileLoader,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R1',
      scheduleKind: 'interval',
      intervalMs: 30_000,
      istDescription: 'Every 30s poll loop',
      stalenessBudgetMs: 5 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createAiAdvisoryWorkerJob({
        bedrockClient: input.bedrockClient,
        fileLoader: input.fileLoader,
        appBaseUrl: input.env.appBaseUrl,
        ...aiFlags,
      }),
      release: 'R1',
      scheduleKind: 'interval',
      intervalMs: 30_000,
      istDescription: 'Every 30s poll loop (R1/R2/R3 fenced)',
      stalenessBudgetMs: 5 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createFinanceHandoffPushJob({
        adapter: input.financeAdapter,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 2 * MIN_MS,
      cronUtc: '*/2 * * * *',
      istDescription: 'Every 2m IST',
      stalenessBudgetMs: 10 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createFinanceStatusSyncJob({
        adapter: input.financeAdapter,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '10,25,40,55 * * * *',
      istDescription: 'Every 15m IST (:10,:25,:40,:55)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: false,
    },
    {
      job: createAuthPurgeJob(),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '0 21 * * *',
      istDescription: 'Daily 02:30 IST (21:00 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createOrphanS3SweepJob({
        s3Prefix: input.env.s3Prefix,
        storage: input.orphanStorage,
      }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '30 21 * * *',
      istDescription: 'Daily 03:00 IST (21:30 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createWeeklyMisPackJob({
        bedrockClient: input.bedrockClient,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: 7 * DAY_MS,
      cronUtc: '30 3 * * 1',
      istDescription: 'Monday 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 8 * DAY_MS,
      gatesReadyz: false,
    },
    {
      job: createMonthlyMisPackJob({
        bedrockClient: input.bedrockClient,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: 31 * DAY_MS,
      cronUtc: '30 3 1 * *',
      istDescription: '1st of month 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 33 * DAY_MS,
      gatesReadyz: false,
    },
    {
      job: createKaizenMonthlyGeneratorJob({
        bedrockClient: input.bedrockClient,
        appBaseUrl: input.env.appBaseUrl,
      }),
      release: 'R3',
      scheduleKind: 'cron_utc',
      intervalMs: 31 * DAY_MS,
      cronUtc: '0 4 1 * *',
      istDescription: '1st of month 09:30 IST (04:00 UTC)',
      stalenessBudgetMs: 33 * DAY_MS,
      gatesReadyz: false,
    },
    {
      job: createCh5GoLivePromoteJob({ appBaseUrl: input.env.appBaseUrl }),
      release: 'R1',
      scheduleKind: 'cron_utc',
      intervalMs: DAY_MS,
      cronUtc: '35 18 * * *',
      istDescription: 'Daily 00:05 IST (18:35 UTC)',
      stalenessBudgetMs: 26 * HOUR_MS,
      gatesReadyz: false,
    },
    {
      job: createCpoOsTicketOutboxPushJob({ transport: osticketTransport }),
      release: 'R2',
      scheduleKind: 'interval',
      intervalMs: 30_000,
      istDescription: 'Every 30s poll loop',
      stalenessBudgetMs: 5 * MIN_MS,
      gatesReadyz: true,
    },
    {
      job: createCpoOsTicketInboundSyncJob({ transport: osticketTransport }),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '2,17,32,47 * * * *',
      istDescription: 'Every 15m IST (:02,:17,:32,:47)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: false,
    },
    {
      job: createCpoAiClassifierJob({ bedrockClient: input.bedrockClient }),
      release: 'R2',
      scheduleKind: 'interval',
      intervalMs: 30_000,
      istDescription: 'Every 30s poll loop',
      stalenessBudgetMs: 5 * MIN_MS,
      gatesReadyz: false,
    },
    {
      job: createCpoPromiseAndSlaSweepJob(),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: 15 * MIN_MS,
      cronUtc: '4,19,34,49 * * * *',
      istDescription: 'Every 15m IST (:04,:19,:34,:49)',
      stalenessBudgetMs: 30 * MIN_MS,
      gatesReadyz: false,
    },
    {
      job: createCpoWeeklyDigestMondayJob(cpoDigestSenders),
      release: 'R2',
      scheduleKind: 'cron_utc',
      intervalMs: 7 * DAY_MS,
      cronUtc: '30 3 * * 1',
      istDescription: 'Monday 09:00 IST (03:30 UTC)',
      stalenessBudgetMs: 8 * DAY_MS,
      gatesReadyz: false,
    },
  ];

  const watchedJobs = coreRegistrations.map((reg) => ({
    jobName: reg.job.jobName,
    release: reg.release,
    stalenessBudgetMs: reg.stalenessBudgetMs,
  }));

  coreRegistrations.push({
    job: createDeadmanWatchdogJob({
      enabledReleases: input.env.enabledReleases,
      watchedJobs,
      getSchedulerStartedAt: input.getSchedulerStartedAt,
      appBaseUrl: input.env.appBaseUrl,
    }),
    release: 'R1',
    scheduleKind: 'cron_utc',
    intervalMs: 5 * MIN_MS,
    cronUtc: '*/5 * * * *',
    istDescription: 'Every 5m IST',
    stalenessBudgetMs: 15 * MIN_MS,
    gatesReadyz: false,
  });

  return coreRegistrations;
}

export interface ScheduledJobRegistration {
  readonly job: RegisteredJobDefinition<unknown>;
  readonly release: WorkerRelease;
  readonly scheduleKind: 'interval' | 'cron_utc';
  /** Poll interval or nominal cadence in milliseconds (used for /readyz 2x interval check). */
  readonly intervalMs: number;
  /** 5-field UTC cron expression (`min hour dom month dow`); required when scheduleKind='cron_utc'. */
  readonly cronUtc?: string;
  /** Human-readable IST schedule annotation (14-worker §3). */
  readonly istDescription: string;
  readonly stalenessBudgetMs: number;
  readonly gatesReadyz: boolean;
}

function matchCronField(field: string, value: number, min: number, max: number): boolean {
  const parts = field.split(',');
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (part === '*') return true;

    const [rangePart, stepPart] = part.split('/');
    const step = stepPart !== undefined ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid cron step in field "${field}"`);
    }

    if (rangePart === '*' || rangePart === '') {
      if ((value - min) % step === 0) return true;
      continue;
    }

    if (rangePart !== undefined && rangePart.includes('-')) {
      const [startStr, endStr] = rangePart.split('-');
      const start = Number(startStr);
      const end = Number(endStr);
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < min ||
        end > max ||
        start > end
      ) {
        throw new Error(`Invalid cron range "${rangePart}" in field "${field}"`);
      }
      if (value >= start && value <= end && (value - start) % step === 0) return true;
      continue;
    }

    const exact = Number(rangePart);
    if (!Number.isInteger(exact) || exact < min || exact > max) {
      throw new Error(`Invalid cron value "${String(rangePart)}" in field "${field}"`);
    }
    if (stepPart !== undefined) {
      if (value >= exact && (value - exact) % step === 0) return true;
    } else if (value === exact) {
      return true;
    }
  }
  return false;
}

/** Evaluates a standard 5-field UTC cron expression (`minute hour dayOfMonth month dayOfWeek`). */
export function matchesUtcCron(cronExpr: string, utcDate: Date): boolean {
  const fields = cronExpr.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error(`Invalid 5-field UTC cron expression: "${cronExpr}"`);
  }
  const [minField, hourField, domField, monthField, dowField] = fields as [
    string,
    string,
    string,
    string,
    string,
  ];

  const minute = utcDate.getUTCMinutes();
  const hour = utcDate.getUTCHours();
  const dayOfMonth = utcDate.getUTCDate();
  const month = utcDate.getUTCMonth() + 1;
  const dayOfWeek = utcDate.getUTCDay(); // 0 = Sunday .. 6 = Saturday

  return (
    matchCronField(minField, minute, 0, 59) &&
    matchCronField(hourField, hour, 0, 23) &&
    matchCronField(domField, dayOfMonth, 1, 31) &&
    matchCronField(monthField, month, 1, 12) &&
    matchCronField(dowField, dayOfWeek, 0, 6)
  );
}

export interface WorkerSchedulerDeps {
  readonly pool: PoolLike;
  readonly enabledReleases: ReadonlySet<WorkerRelease>;
  readonly registrations: readonly ScheduledJobRegistration[];
  readonly logger?: WorkerLogger;
  readonly podHostname?: string;
  readonly now?: () => Date;
}

export class WorkerScheduler {
  private readonly pool: PoolLike;
  private readonly enabledReleases: ReadonlySet<WorkerRelease>;
  private readonly activeRegistrations: readonly ScheduledJobRegistration[];
  private readonly allRegistrations: readonly ScheduledJobRegistration[];
  private readonly logger: WorkerLogger;
  private readonly podHostname: string | undefined;
  private readonly now: () => Date;

  private startedAt: Date;
  private running = false;
  private lastCronMinuteKey: string | null = null;
  private cronTimer: ReturnType<typeof setInterval> | null = null;
  private readonly intervalTimers: ReturnType<typeof setInterval>[] = [];
  private readonly inFlight = new Map<string, Promise<JobRunOutcome<unknown>>>();

  constructor(deps: WorkerSchedulerDeps) {
    this.pool = deps.pool;
    this.enabledReleases = deps.enabledReleases;
    this.allRegistrations = [...deps.registrations];
    this.activeRegistrations = deps.registrations.filter((reg) =>
      deps.enabledReleases.has(reg.release),
    );
    this.logger = deps.logger ?? noopWorkerLogger;
    this.podHostname = deps.podHostname;
    this.now = deps.now ?? (() => new Date());
    this.startedAt = this.now();
  }

  getStartedAt(): Date {
    return this.startedAt;
  }

  getActiveJobs(): readonly ScheduledJobRegistration[] {
    return this.activeRegistrations;
  }

  getMonitoredHealthSpecs(): readonly MonitoredJobHealthSpec[] {
    return this.allRegistrations.map((reg) => ({
      jobName: reg.job.jobName,
      release: reg.release,
      intervalMs: reg.intervalMs,
      stalenessBudgetMs: reg.stalenessBudgetMs,
      gatesReadyz: reg.gatesReadyz,
    }));
  }

  private launchSingleFlight(
    reg: ScheduledJobRegistration,
    options?: RunRegisteredJobOptions,
  ): Promise<JobRunOutcome<unknown>> | null {
    if (this.inFlight.has(reg.job.jobName)) {
      this.logger.log({
        level: 'debug',
        code: 'SCHEDULER_IN_FLIGHT_SKIP',
        job_name: reg.job.jobName,
        lock_id: reg.job.lockId,
      });
      return null;
    }

    const promise = runRegisteredJob(
      {
        pool: this.pool,
        logger: this.logger,
        ...(this.podHostname !== undefined ? { podHostname: this.podHostname } : {}),
      },
      reg.job,
      {
        nowUtc: options?.nowUtc ?? this.now(),
        triggerCode: options?.triggerCode ?? JOB_RUN_TRIGGER.SCHEDULE,
        ...(options?.onLockAcquired ? { onLockAcquired: options.onLockAcquired } : {}),
      },
    ).finally(() => {
      this.inFlight.delete(reg.job.jobName);
    });

    this.inFlight.set(reg.job.jobName, promise);
    return promise;
  }

  /** Evaluates UTC cron jobs for the given minute; executes at most once per minute key. */
  tickCronAt(utcDate: Date): readonly Promise<JobRunOutcome<unknown>>[] {
    const minuteKey = utcDate.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm
    if (minuteKey === this.lastCronMinuteKey) {
      return [];
    }
    this.lastCronMinuteKey = minuteKey;

    const launched: Promise<JobRunOutcome<unknown>>[] = [];
    for (const reg of this.activeRegistrations) {
      if (reg.scheduleKind !== 'cron_utc' || !reg.cronUtc) continue;
      if (matchesUtcCron(reg.cronUtc, utcDate)) {
        const p = this.launchSingleFlight(reg, { nowUtc: utcDate });
        if (p) launched.push(p);
      }
    }
    return launched;
  }

  // rigor: small — resolve canonical aliases while respecting release gating
  /** Manually triggers a registered job (respecting release gating unless `allowInactiveRelease=true`). */
  async triggerJobByName(
    jobName: string,
    options: RunRegisteredJobOptions & { readonly allowInactiveRelease?: boolean } = {},
  ): Promise<JobRunOutcome<unknown>> {
    const canonicalName = JOB_NAME_ALIASES[jobName] ?? jobName;
    const poolList =
      options.allowInactiveRelease === true ? this.allRegistrations : this.activeRegistrations;
    const reg = poolList.find((r) => r.job.jobName === canonicalName);
    if (!reg) {
      throw new Error(`ERR_JOB_NOT_REGISTERED: job "${jobName}" is not registered or not enabled.`);
    }
    return runRegisteredJob(
      {
        pool: this.pool,
        logger: this.logger,
        ...(this.podHostname !== undefined ? { podHostname: this.podHostname } : {}),
      },
      reg.job,
      {
        nowUtc: options.nowUtc ?? this.now(),
        triggerCode: options.triggerCode ?? JOB_RUN_TRIGGER.MANUAL,
        ...(options.onLockAcquired ? { onLockAcquired: options.onLockAcquired } : {}),
      },
    );
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.startedAt = this.now();

    for (const reg of this.activeRegistrations) {
      if (reg.scheduleKind === 'interval') {
        const timer = setInterval(() => {
          if (!this.running) return;
          void this.launchSingleFlight(reg);
        }, reg.intervalMs);
        timer.unref();
        this.intervalTimers.push(timer);
      }
    }

    // Poll every 15s for UTC minute transitions; minuteKey guarantees each cron minute executes once.
    this.cronTimer = setInterval(() => {
      if (!this.running) return;
      void this.tickCronAt(this.now());
    }, 15_000);
    this.cronTimer.unref();

    this.logger.log({
      level: 'info',
      code: 'WORKER_SCHEDULER_STARTED',
      enabled_releases: [...this.enabledReleases],
      active_job_count: this.activeRegistrations.length,
    });
  }

  async stop(drainTimeoutMs = 25_000): Promise<void> {
    this.running = false;
    if (this.cronTimer !== null) {
      clearInterval(this.cronTimer);
      this.cronTimer = null;
    }
    for (const timer of this.intervalTimers) {
      clearInterval(timer);
    }
    this.intervalTimers.length = 0;

    if (this.inFlight.size === 0) return;

    const pending = [...this.inFlight.values()];
    let drainTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.allSettled(pending),
        new Promise<void>((resolve) => {
          drainTimer = setTimeout(resolve, drainTimeoutMs);
          drainTimer.unref();
        }),
      ]);
    } finally {
      if (drainTimer !== undefined) {
        clearTimeout(drainTimer);
      }
    }
  }
}
