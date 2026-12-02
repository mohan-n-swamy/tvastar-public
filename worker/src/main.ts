// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/main.ts
// @tvastar/worker entrypoint: env/Bedrock/schema boot guards, :3002 health server,
// Release 1 advisory-locked scheduler, and graceful SIGTERM/SIGINT shutdown.
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md & 17-repo-build-deploy.md.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertBedrockConfigOrExit,
  createBedrockClient,
  type BedrockClient,
} from '@tvastar/ai';
import {
  assertSchemaVersion,
  createDbPool,
  pullAndSynchrms_providerToDb,
  sendTransactionalMail,
} from '@tvastar/db';
import type { Pool } from 'pg';
import { parseWorkerEnv, type WorkerEnv } from './config.js';
import { createWorkerHealthServer, type WorkerHealthServerHandle } from './health.js';
import { createWorkerLogger, type WorkerLogger } from './job-runner.js';
// rigor: small (leaf worker under repo-root .rigor.md)
import {
  createAwsS3OrphanSweepAdapter,
  type OrphanSweepStorageAdapter,
} from './jobs/daily-and-housekeeping.js';
import {
  createFinanceTrackerAdapter,
  type FinanceTrackerAdapter,
} from './jobs/finance-handoff.js';
import {
  createDefaultChannelAdapters,
  type ChannelAdapterRegistry,
} from './jobs/outbox-dispatch.js';
import {
  createWorkerAiRunLogger,
  createWorkerFileBytesLoader,
  type FileBytesLoader,
} from './jobs/parsed-doc-ai-worker.js';
import {
  WorkerScheduler,
  buildAllWorkerJobRegistrations,
  type BuildWorkerJobsInput,
  type ScheduledJobRegistration,
} from './scheduler.js';

export const WORKER_SERVICE_NAME = '@tvastar/worker' as const;

export type BuildRelease1JobsInput = BuildWorkerJobsInput;

/**
 * Registers all 29 worker jobs (24 R1/R2/R3 + 5 CPO R2) via `buildAllWorkerJobRegistrations` (`14-worker-and-clocks.md` §3).
 * Active execution is gated cleanly by `WorkerScheduler` using `env.enabledReleases`.
 */
export function buildRelease1JobRegistrations(
  input: BuildRelease1JobsInput,
): ScheduledJobRegistration[] {
  return buildAllWorkerJobRegistrations(input);
}

export interface StartWorkerServiceOptions {
  readonly rawEnv?: NodeJS.ProcessEnv;
  readonly pool?: Pool;
  readonly logger?: WorkerLogger;
  readonly bedrockClient?: BedrockClient;
  readonly fileLoader?: FileBytesLoader;
  readonly channelAdapters?: ChannelAdapterRegistry;
  readonly financeAdapter?: FinanceTrackerAdapter;
  readonly orphanStorage?: OrphanSweepStorageAdapter;
  readonly exitOnConfigOrSchemaError?: boolean;
  readonly startScheduler?: boolean;
}

export interface RunningWorkerService {
  readonly env: WorkerEnv;
  readonly pool: Pool;
  readonly scheduler: WorkerScheduler;
  readonly healthServer: WorkerHealthServerHandle;
  readonly healthAddress: { readonly host: string; readonly port: number };
  shutdown(drainTimeoutMs?: number): Promise<void>;
}

export async function startWorkerService(
  options: StartWorkerServiceOptions = {},
): Promise<RunningWorkerService> {
  const rawEnv = options.rawEnv ?? process.env;
  const exitOnError = options.exitOnConfigOrSchemaError === true;

  const env = parseWorkerEnv(rawEnv, {
    exitOnError,
    logger: (payload) => process.stderr.write(`${JSON.stringify(payload)}\n`),
  });

  if (exitOnError) {
    assertBedrockConfigOrExit(rawEnv);
  }

  const logger = options.logger ?? createWorkerLogger({ env: env.tvastarEnv, gitSha: env.gitSha });

  const ownsPool = options.pool === undefined;
  const pool =
    options.pool ??
    createDbPool({
      connectionString: env.databaseUrl,
      max: 10,
      statementTimeoutMs: 30_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 15_000,
      applicationName: 'tvastar-worker',
      sslMode: env.pgSslMode,
      sslRootCertPath: env.pgSslRootCert,
      env: rawEnv,
    });

  try {
    await assertSchemaVersion(pool, env.expectedMinMigration, {
      exitOnBehind: exitOnError,
      logger: (payload) => logger.log({ level: 'error', ...payload }),
    });

    const bedrockClient =
      options.bedrockClient ??
      createBedrockClient({
        env: rawEnv,
        logger: createWorkerAiRunLogger(pool),
      });

    const fileLoader =
      options.fileLoader ??
      createWorkerFileBytesLoader({
        backend: env.storageBackend,
        s3Bucket: env.s3Bucket,
        s3Prefix: env.s3Prefix,
        awsRegion: env.awsRegion,
        localStorageDir: env.localStorageDir,
      });

    const channelAdapters =
      options.channelAdapters ??
      createDefaultChannelAdapters({
        tvastarEnv: env.tvastarEnv,
        slackBotToken: env.slackBotToken,
        expoAccessToken: env.expoAccessToken,
        mailFromAddress: env.mailFromAddress,
        ...(env.mailCredentialsJson
          ? {
              mailTransport: {
                sendMail: (msg) => sendTransactionalMail(env.mailCredentialsJson, msg),
              },
            }
          : {}),
      });

    const financeAdapter =
      options.financeAdapter ??
      createFinanceTrackerAdapter(env.financeTrackerMode, env.financeTrackerConfigJson);

    const orphanStorage: OrphanSweepStorageAdapter =
      options.orphanStorage ??
      (env.storageBackend === 's3'
        ? createAwsS3OrphanSweepAdapter({ bucket: env.s3Bucket, region: env.awsRegion })
        : {
            async listByPrefix() {
              return { objects: [] };
            },
            async deleteKeys() {
              return 0;
            },
          });

    let schedulerRef: WorkerScheduler | null = null;
    const getSchedulerStartedAt = (): Date => schedulerRef?.getStartedAt() ?? new Date();

    // rigor: small — wire all 29 jobs & internal assistant bridge
    const registrations = buildAllWorkerJobRegistrations({
      env,
      bedrockClient,
      fileLoader,
      channelAdapters,
      financeAdapter,
      orphanStorage,
      getSchedulerStartedAt,
    });

    const scheduler = new WorkerScheduler({
      pool,
      enabledReleases: env.enabledReleases,
      registrations,
      logger,
    });
    schedulerRef = scheduler;

    const healthServer = createWorkerHealthServer({
      pool,
      gitSha: env.gitSha,
      host: env.host,
      port: env.healthPort,
      expectedMinMigration: env.expectedMinMigration,
      enabledReleases: env.enabledReleases,
      monitoredJobs: scheduler.getMonitoredHealthSpecs(),
      getSchedulerStartedAt,
      assistantBridge: {
        bedrockClient,
        pool,
      },
    });

    const healthAddress = await healthServer.start();
    if (options.startScheduler !== false) {
      scheduler.start();
    }

    // Optional hrms_provider HR auto-sync on boot + every 24h when hrms_provider_* credentials are supplied
    let hrms_providerTimer: NodeJS.Timeout | null = null;
    const dbxClientId = rawEnv['hrms_provider_CLIENT_ID']?.trim();
    const dbxClientSecret = rawEnv['hrms_provider_CLIENT_SECRET']?.trim();
    const dbxDatasetKey = rawEnv['hrms_provider_DATASET_KEY']?.trim();
    if (options.startScheduler !== false && dbxClientId && dbxClientSecret && dbxDatasetKey) {
      const allowedDomains = (rawEnv['AUTH_ALLOWED_DOMAINS'] ?? 'tvastar.invalid,ops.example.invalid')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const runDbxSync = async (trigger: 'boot' | 'daily'): Promise<void> => {
        try {
          const summary = await pullAndSynchrms_providerToDb(pool, {
            baseUrl: rawEnv['hrms_provider_BASE_URL']?.trim() || 'https://NorthstarOps.hrms_provider.in',
            clientId: dbxClientId,
            clientSecret: dbxClientSecret,
            datasetKey: dbxDatasetKey,
            allowedEmailDomains: allowedDomains,
          });
          logger.log({
            level: 'info',
            code: 'hrms_provider_SYNC_OK',
            trigger,
            mapped_staff: summary.mappedStaffCount,
            upserted_users: summary.upsertedUsers,
            inserted_grants: summary.insertedRoleGrants,
            deactivated_users: summary.deactivatedUsers,
          });
        } catch (err) {
          logger.log({
            level: 'error',
            code: 'hrms_provider_SYNC_FAILED',
            trigger,
            error: err instanceof Error ? err.message : 'hrms_provider_sync_error',
          });
        }
      };
      void runDbxSync('boot');
      hrms_providerTimer = setInterval(() => void runDbxSync('daily'), 24 * 60 * 60 * 1000);
      hrms_providerTimer.unref?.();
    }

    logger.log({
      level: 'info',
      code: 'WORKER_BOOT_READY',
      health_port: healthAddress.port,
      enabled_releases: [...env.enabledReleases],
    });

    let shuttingDown = false;
    const shutdown = async (drainTimeoutMs = 25_000): Promise<void> => {
      if (shuttingDown) return;
      shuttingDown = true;
      if (hrms_providerTimer) clearInterval(hrms_providerTimer);
      healthServer.markShuttingDown();
      await scheduler.stop(drainTimeoutMs);
      await healthServer.stop();
      if (ownsPool) {
        await pool.end();
      }
      logger.log({ level: 'info', code: 'WORKER_SHUTDOWN_COMPLETE' });
    };

    return {
      env,
      pool,
      scheduler,
      healthServer,
      healthAddress,
      shutdown,
    };
  } catch (err) {
    if (ownsPool) {
      await pool.end().catch(() => undefined);
    }
    throw err;
  }
}

export async function bootWorkerFromEnv(): Promise<RunningWorkerService> {
  const running = await startWorkerService({
    rawEnv: process.env,
    exitOnConfigOrSchemaError: true,
    startScheduler: true,
  });

  const handleSignal = (signal: string): void => {
    process.stdout.write(
      `${JSON.stringify({ ts: new Date().toISOString(), level: 'info', service: 'worker', code: 'WORKER_SIGNAL_RECEIVED', signal })}\n`,
    );
    void running
      .shutdown(25_000)
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };

  process.once('SIGTERM', () => handleSignal('SIGTERM'));
  process.once('SIGINT', () => handleSignal('SIGINT'));

  return running;
}

// Only auto-boot when executed directly (never on module import in tests).
const isDirectMain =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectMain) {
  void bootWorkerFromEnv();
}
