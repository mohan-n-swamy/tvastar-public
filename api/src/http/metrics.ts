// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { PoolLike } from '@tvastar/db';

/** Histogram upper bounds in milliseconds (17-repo-build-deploy §12.3). */
export const HTTP_DURATION_BUCKETS_MS = [
  50, 100, 250, 500, 1000, 2000, 3000, 5000, 10000,
] as const;

export type AuthMetricEvent =
  | 'google_ok'
  | 'google_fail'
  | 'otp_request'
  | 'otp_ok'
  | 'otp_fail'
  | 'session_revoked'
  | 'csrf_fail'
  | 'dev_login';

interface HistogramState {
  readonly bucketCounts: number[];
  count: number;
  sum: number;
}

interface PoolStatsLike {
  readonly totalCount?: number;
  readonly idleCount?: number;
  readonly waitingCount?: number;
}

export interface ApiMetricsRegistry {
  observeHttpRequest(route: string, method: string, statusCode: number, durationMs: number): void;
  incrementAuthEvent(event: AuthMetricEvent): void;
  renderPrometheusText(): string;
}

const requestStartTimes = new WeakMap<FastifyRequest, bigint>();

function escapeLabelValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"');
}

function statusClassOf(statusCode: number): string {
  if (statusCode >= 500) return '5xx';
  if (statusCode >= 400) return '4xx';
  if (statusCode >= 300) return '3xx';
  if (statusCode >= 200) return '2xx';
  return '1xx';
}

function normalizeRouteLabel(req: FastifyRequest): string {
  // Always use the parameterized route template so high-cardinality IDs never enter metrics labels (17 §12.3).
  const routePattern = req.routeOptions?.url;
  if (typeof routePattern === 'string' && routePattern.length > 0) {
    return routePattern;
  }
  return 'unmatched';
}

export function createMetricsRegistry(pool?: PoolLike): ApiMetricsRegistry {
  const httpHistograms = new Map<string, HistogramState>();
  const authCounters = new Map<AuthMetricEvent, number>();
  const startedAtMs = Date.now();

  function observeHttpRequest(
    route: string,
    method: string,
    statusCode: number,
    durationMs: number,
  ): void {
    const safeDuration = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;
    const statusClass = statusClassOf(statusCode);
    const key = `${route}\u0000${method.toUpperCase()}\u0000${statusClass}`;
    let state = httpHistograms.get(key);
    if (state === undefined) {
      state = {
        bucketCounts: HTTP_DURATION_BUCKETS_MS.map(() => 0),
        count: 0,
        sum: 0,
      };
      httpHistograms.set(key, state);
    }
    state.count += 1;
    state.sum += safeDuration;
    for (let i = 0; i < HTTP_DURATION_BUCKETS_MS.length; i += 1) {
      const bound = HTTP_DURATION_BUCKETS_MS[i]!;
      if (safeDuration <= bound) {
        state.bucketCounts[i] = (state.bucketCounts[i] ?? 0) + 1;
      }
    }
  }

  function incrementAuthEvent(event: AuthMetricEvent): void {
    authCounters.set(event, (authCounters.get(event) ?? 0) + 1);
  }

  function renderPrometheusText(): string {
    const lines: string[] = [];

    lines.push(
      '# HELP tvastar_http_request_duration_ms HTTP request latency distribution in milliseconds',
    );
    lines.push('# TYPE tvastar_http_request_duration_ms histogram');
    for (const [key, state] of httpHistograms.entries()) {
      const [route = 'unmatched', method = 'GET', statusClass = '2xx'] = key.split('\u0000');
      const baseLabels = `route="${escapeLabelValue(route)}",method="${escapeLabelValue(method)}",status_class="${statusClass}"`;
      for (let i = 0; i < HTTP_DURATION_BUCKETS_MS.length; i += 1) {
        const bound = HTTP_DURATION_BUCKETS_MS[i]!;
        lines.push(
          `tvastar_http_request_duration_ms_bucket{${baseLabels},le="${bound}"} ${state.bucketCounts[i] ?? 0}`,
        );
      }
      lines.push(`tvastar_http_request_duration_ms_bucket{${baseLabels},le="+Inf"} ${state.count}`);
      lines.push(`tvastar_http_request_duration_ms_sum{${baseLabels}} ${state.sum.toFixed(3)}`);
      lines.push(`tvastar_http_request_duration_ms_count{${baseLabels}} ${state.count}`);
    }

    lines.push('# HELP tvastar_db_pool_connections PostgreSQL connection pool counts by state');
    lines.push('# TYPE tvastar_db_pool_connections gauge');
    const poolStats = pool as PoolStatsLike | undefined;
    const total = typeof poolStats?.totalCount === 'number' ? poolStats.totalCount : 0;
    const idle = typeof poolStats?.idleCount === 'number' ? poolStats.idleCount : 0;
    const waiting = typeof poolStats?.waitingCount === 'number' ? poolStats.waitingCount : 0;
    lines.push(`tvastar_db_pool_connections{state="total"} ${total}`);
    lines.push(`tvastar_db_pool_connections{state="idle"} ${idle}`);
    lines.push(`tvastar_db_pool_connections{state="waiting"} ${waiting}`);

    lines.push('# HELP tvastar_auth_events_total Authentication and session security events');
    lines.push('# TYPE tvastar_auth_events_total counter');
    for (const [event, count] of authCounters.entries()) {
      lines.push(`tvastar_auth_events_total{event="${escapeLabelValue(event)}"} ${count}`);
    }

    const uptimeSeconds = ((Date.now() - startedAtMs) / 1000).toFixed(3);
    const rssBytes = process.memoryUsage().rss;
    lines.push('# HELP tvastar_process_uptime_seconds Process uptime in seconds');
    lines.push('# TYPE tvastar_process_uptime_seconds gauge');
    lines.push(`tvastar_process_uptime_seconds ${uptimeSeconds}`);
    lines.push('# HELP tvastar_process_resident_memory_bytes Process resident set size in bytes');
    lines.push('# TYPE tvastar_process_resident_memory_bytes gauge');
    lines.push(`tvastar_process_resident_memory_bytes ${rssBytes}`);

    return `${lines.join('\n')}\n`;
  }

  return {
    observeHttpRequest,
    incrementAuthEvent,
    renderPrometheusText,
  };
}

export interface MetricsRouteDeps {
  readonly pool?: PoolLike;
  readonly registry?: ApiMetricsRegistry;
}

export function registerMetricsRoutes(
  app: FastifyInstance,
  deps?: MetricsRouteDeps,
): ApiMetricsRegistry {
  const registry = deps?.registry ?? createMetricsRegistry(deps?.pool);

  app.addHook('onRequest', async (req) => {
    requestStartTimes.set(req, process.hrtime.bigint());
  });

  app.addHook('onResponse', async (req, reply) => {
    const startNs = requestStartTimes.get(req);
    if (startNs === undefined) return;
    const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    registry.observeHttpRequest(normalizeRouteLabel(req), req.method, reply.statusCode, elapsedMs);
  });

  app.get('/metrics', async (_req, reply) => {
    reply.header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    reply.header('Cache-Control', 'no-store');
    return reply.code(200).send(registry.renderPrometheusText());
  });

  return registry;
}
