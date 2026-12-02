// rigor: small (leaf worker under repo-root .rigor.md)
// Ask Tvastar (9849). The model port is HTTP or a dev synthesis. This module does not import a model SDK.
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { AI_BUDGET_EXHAUSTED_MESSAGE, AppError } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, replyWrite, zodErrorToAppError } from '../../http/error-handler.js';
import { claimIdempotencyKey, completeIdempotencyKey, computeRequestSha256, extractIdempotencyKey } from '../../http/idempotency.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  nowOf,
  resolveRequestIdentity,
  toRlsScope,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';
import {
  AssistantContextQuerySchema,
  AssistantQueryBodySchema,
} from '@tvastar/contracts';

const FEATURE_KIND = 9849;
const PROMPT_VERSION = 's_assistant_9849_v1';
const HOUR_MS = 60 * 60 * 1000;
const RATE_LIMIT = 20;

export interface AssistantCitation {
  label: string;
  route: string;
  store_id?: string | null;
  record_id?: string | null;
}

export interface AssistantPrefill {
  label: string;
  route: string;
  prefill_params: Record<string, string>;
}

export interface AssistantToolRows {
  lookup_store: Record<string, unknown>[];
  my_tasks: Record<string, unknown>[];
  store_events: Record<string, unknown>[];
  store_clock: Record<string, unknown> | null;
  stage_plan: Record<string, unknown>[];
}

export interface AssistantModelInput {
  question: string;
  store_id: string | null;
  input_source: 'typed' | 'dictated';
  tool_rows: AssistantToolRows;
  record_ids: string[];
}

export interface AssistantModelOutput {
  answer_text: string;
  citations: AssistantCitation[];
  prefilled_action: AssistantPrefill | null;
  compared_against: string[];
}

export interface AssistantModelPort {
  complete(input: AssistantModelInput): Promise<AssistantModelOutput>;
}

export class AssistantBudgetStop extends Error {
  constructor(message = 'AccessDeniedException') {
    super(message);
    this.name = 'AssistantBudgetStop';
  }
}

export class AssistantUpstreamFault extends Error {
  constructor(message = 'Assistant upstream fault') {
    super(message);
    this.name = 'AssistantUpstreamFault';
  }
}

export type AssistantRouteDeps = ModuleDeps & {
  readonly assistantModel?: AssistantModelPort;
};

function parseStrict<T extends import('zod').ZodTypeAny>(schema: T, input: unknown): import('zod').infer<T> {
  const parsed = schema.safeParse(input ?? {});
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function isBudgetStop(err: unknown): boolean {
  if (err instanceof AssistantBudgetStop) return true;
  if (err instanceof Error) {
    return err.name === 'AccessDeniedException' || err.message.includes('AccessDeniedException');
  }
  return false;
}

function idList(rows: readonly Record<string, unknown>[]): string[] {
  const ids = new Set<string>();
  for (const row of rows) {
    for (const value of Object.values(row)) {
      if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) ids.add(value);
    }
  }
  return [...ids];
}

function routeIds(route: string): string[] {
  return route.match(/[1-9]\d{0,18}/g) ?? [];
}

function citationAllowed(citation: AssistantCitation, known: ReadonlySet<string>): boolean {
  const recordId = citation.record_id ?? null;
  if (recordId && !known.has(recordId)) return false;
  const storeId = citation.store_id ?? null;
  if (storeId && !known.has(storeId)) return false;
  return routeIds(citation.route).every((id) => known.has(id));
}

function stripUnverified(output: AssistantModelOutput, knownIds: readonly string[]): AssistantModelOutput {
  const known = new Set(knownIds);
  const citations = output.citations.filter((citation) => citationAllowed(citation, known));
  let prefilled = output.prefilled_action;
  if (prefilled && !routeIds(prefilled.route).every((id) => known.has(id))) prefilled = null;
  return { ...output, citations, prefilled_action: prefilled };
}

async function readOnly<T>(tx: PoolClient, fn: () => Promise<T>): Promise<T> {
  await tx.query('SAVEPOINT assistant_ro');
  try {
    await tx.query('SET LOCAL transaction_read_only = on');
    return await fn();
  } finally {
    await tx.query('ROLLBACK TO SAVEPOINT assistant_ro');
    await tx.query('RELEASE SAVEPOINT assistant_ro');
  }
}

async function collectTools(tx: PoolClient, identity: NormalizedIdentity, storeId: string | null): Promise<{ rows: AssistantToolRows; recordIds: string[]; tables: string[] }> {
  return readOnly(tx, async () => {
    const stores = await tx.query<Record<string, unknown>>(
      `SELECT s.id::text AS id, s.store_code, s.name, s.status_code, s.city_id::text AS city_id, s.go_live_date::text AS go_live_date
       FROM tvastar.store s
       WHERE ($1::bigint IS NULL OR s.id = $1)
       ORDER BY s.id ASC
       LIMIT 20`,
      [storeId],
    );
    const tasks = await tx.query<Record<string, unknown>>(
      `SELECT t.id::text AS id, t.store_id::text AS store_id, t.step_key, t.status_code, t.due_at
       FROM tvastar.task t
       WHERE (t.owner_user_id = $1::bigint OR t.original_owner_user_id = $1::bigint)
         AND ($2::bigint IS NULL OR t.store_id = $2)
       ORDER BY t.due_at NULLS LAST, t.id DESC
       LIMIT 20`,
      [identity.userId, storeId],
    );
    const events = await tx.query<Record<string, unknown>>(
      `SELECT ae.id::text AS id, ae.event_type_code, ae.subject_table, ae.store_id::text AS store_id, ae.recorded_at
       FROM tvastar.audit_event ae
       JOIN tvastar.store s ON s.id = ae.store_id
       WHERE ($1::bigint IS NULL OR ae.store_id = $1)
       ORDER BY ae.recorded_at DESC
       LIMIT 20`,
      [storeId],
    );
    const clock = await tx.query<Record<string, unknown>>(
      `SELECT s.id::text AS id, s.status_code, s.go_live_date::text AS go_live_date,
              s.construction_start_date::text AS construction_start_date,
              s.construction_end_date::text AS construction_end_date,
              s.day_limits_version_id::text AS day_limits_version_id
       FROM tvastar.store s
       WHERE ($1::bigint IS NULL OR s.id = $1)
       ORDER BY s.id ASC
       LIMIT 1`,
      [storeId],
    );
    const plan = await tx.query<Record<string, unknown>>(
      `SELECT t.step_key, t.status_code, COUNT(*)::int AS task_count
       FROM tvastar.task t
       JOIN tvastar.store s ON s.id = t.store_id
       WHERE ($1::bigint IS NULL OR t.store_id = $1)
         AND (t.owner_user_id = $2::bigint OR t.original_owner_user_id = $2::bigint OR s.pm_user_id = $2::bigint)
       GROUP BY t.step_key, t.status_code
       ORDER BY t.step_key ASC
       LIMIT 40`,
      [storeId, identity.userId],
    );
    const toolRows: AssistantToolRows = {
      lookup_store: stores.rows,
      my_tasks: tasks.rows,
      store_events: events.rows,
      store_clock: clock.rows[0] ?? null,
      stage_plan: plan.rows,
    };
    const recordIds = idList([
      ...toolRows.lookup_store,
      ...toolRows.my_tasks,
      ...toolRows.store_events,
      ...(toolRows.store_clock ? [toolRows.store_clock] : []),
    ]);
    return { rows: toolRows, recordIds, tables: ['store', 'task', 'audit_event'] };
  });
}

async function hourCount(tx: PoolClient, userId: string, now: Date): Promise<number> {
  const res = await tx.query<{ n: number | string }>(
    `SELECT COUNT(*)::int AS n
     FROM tvastar.ai_run
     WHERE feature_kind_code = $1::smallint
       AND created_by = $2::bigint
       AND started_at >= $3::timestamptz`,
    [FEATURE_KIND, userId, new Date(now.getTime() - HOUR_MS).toISOString()],
  );
  return Number(res.rows[0]?.n ?? 0);
}

export async function budgetPaused(tx: PoolClient): Promise<{ paused: boolean; aiRunId: string | null }> {
  const res = await tx.query<{ budget_paused: boolean; ai_run_id: string | null }>(
    `SELECT EXISTS (
       SELECT 1 FROM tvastar.ai_run ar
       WHERE ar.recorded_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
         AND (ar.status_code = 8940 OR ar.error_code = 'AccessDeniedException')
         AND NOT EXISTS (
           SELECT 1 FROM tvastar.ai_run ok_run
           WHERE ok_run.recorded_at > ar.recorded_at AND ok_run.status_code = 8920
         )
     ) AS budget_paused,
     (
       SELECT ar.id::text
       FROM tvastar.ai_run ar
       WHERE ar.recorded_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
         AND (ar.status_code = 8940 OR ar.error_code = 'AccessDeniedException')
         AND NOT EXISTS (
           SELECT 1 FROM tvastar.ai_run ok_run
           WHERE ok_run.recorded_at > ar.recorded_at AND ok_run.status_code = 8920
         )
       ORDER BY ar.recorded_at DESC
       LIMIT 1
     ) AS ai_run_id`,
  );
  return { paused: res.rows[0]?.budget_paused === true, aiRunId: res.rows[0]?.ai_run_id ?? null };
}

function budgetError(aiRunId: string | null): AppError {
  return new AppError('AI_BUDGET_EXHAUSTED', AI_BUDGET_EXHAUSTED_MESSAGE, {
    details: {
      ai_fallback: {
        manual_path_available: true,
        ...(aiRunId ? { ai_run_id: aiRunId } : {}),
      },
    },
  });
}

async function insertRun(
  tx: PoolClient,
  params: {
    storeId: string | null;
    statusCode: number;
    userId: string;
    now: Date;
    tables: string[];
    output: unknown;
    errorCode: string | null;
    errorText: string | null;
    profileArn: string;
  },
): Promise<string> {
  const res = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.ai_run (
       store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
       compared_against_json, raw_response_json, parsed_output_json, error_code, error_text, created_by, started_at
     ) VALUES (
       $1::bigint, $2::smallint, $3, $4, $5::smallint,
       $6::jsonb, $7::jsonb, $8::jsonb, $9, $10, $11::bigint, $12::timestamptz
     ) RETURNING id::text AS id`,
    [
      params.storeId,
      FEATURE_KIND,
      params.profileArn,
      PROMPT_VERSION,
      params.statusCode,
      JSON.stringify({ tables: params.tables }),
      JSON.stringify(params.output ?? {}),
      params.statusCode === 8920 ? JSON.stringify(params.output ?? {}) : null,
      params.errorCode,
      params.errorText,
      params.userId,
      params.now.toISOString(),
    ],
  );
  const id = res.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Assistant run was not recorded.');
  return id;
}

function synthesize(input: AssistantModelInput): AssistantModelOutput {
  const names = input.tool_rows.lookup_store
    .map((row) => (typeof row['name'] === 'string' ? row['name'] : null))
    .filter((name): name is string => name !== null);
  const answer = names.length > 0
    ? `Visible stores: ${names.join(', ')}. Open tasks: ${input.tool_rows.my_tasks.length}.`
    : `Open tasks: ${input.tool_rows.my_tasks.length}. No matching store in your scope.`;
  const first = input.tool_rows.lookup_store[0];
  const storeId = first && typeof first['id'] === 'string' ? first['id'] : null;
  return {
    answer_text: answer,
    citations: storeId ? [{ label: 'Store', route: `/stores/${storeId}`, store_id: storeId, record_id: storeId }] : [],
    prefilled_action: null,
    compared_against: ['store', 'task', 'audit_event'],
  };
}

async function httpComplete(url: string, input: AssistantModelInput): Promise<AssistantModelOutput> {
  const internalToken = process.env['TVASTAR_INTERNAL_WORKER_TOKEN'] ?? '';
  const tvastarEnv = (process.env['TVASTAR_ENV'] ?? '').toLowerCase();
  if ((tvastarEnv === 'production' || tvastarEnv === 'pilot') && internalToken === '') {
    throw new AssistantUpstreamFault('TVASTAR_INTERNAL_WORKER_TOKEN is required in pilot and production.');
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(internalToken !== '' ? { 'x-tvastar-internal-token': internalToken } : {}),
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    throw new AssistantUpstreamFault(err instanceof Error ? err.message : 'Assistant upstream fault');
  }
  const body: unknown = await response.json().catch(() => ({}));
  const rec = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  if (response.status === 403 || rec['error_code'] === 'AccessDeniedException') throw new AssistantBudgetStop();
  if (response.status >= 500) throw new AssistantUpstreamFault(`upstream status ${response.status}`);
  if (!response.ok) throw new AssistantUpstreamFault(`upstream status ${response.status}`);
  return {
    answer_text: typeof rec['answer_text'] === 'string' ? rec['answer_text'] : '',
    citations: Array.isArray(rec['citations']) ? (rec['citations'] as AssistantCitation[]) : [],
    prefilled_action: rec['prefilled_action'] && typeof rec['prefilled_action'] === 'object'
      ? (rec['prefilled_action'] as AssistantPrefill)
      : null,
    compared_against: Array.isArray(rec['compared_against']) ? (rec['compared_against'] as string[]) : ['store', 'task', 'audit_event'],
  };
}

export function createDefaultAssistantModel(env: NodeJS.ProcessEnv = process.env): AssistantModelPort {
  return {
    async complete(input) {
      const url = env['WORKER_ASSISTANT_URL'];
      if (url && url.trim() !== '') return httpComplete(url, input);
      return synthesize(input);
    },
  };
}

async function replayIfComplete(
  tx: PoolClient,
  identity: NormalizedIdentity,
  key: string,
  requestSha: string,
): Promise<{ httpStatus: number; envelope: unknown } | null> {
  const res = await tx.query<{ http_status: number | null; response_json: unknown; request_sha256: string; http_method: string; route_path: string }>(
    `SELECT http_status, response_json, request_sha256, http_method, route_path
     FROM tvastar.api_idempotency
     WHERE user_id = $1::bigint AND idempotency_key = $2`,
    [identity.userId, key],
  );
  const row = res.rows[0];
  if (!row) return null;
  if (row.request_sha256 !== requestSha || row.http_method !== 'POST' || row.route_path !== '/api/v1/assistant/query') {
    throw new AppError('IDEMPOTENCY_KEY_REUSED_MISMATCH', 'Idempotency-Key was already used for a different request.');
  }
  if (row.http_status === null || row.response_json === null) {
    throw new AppError('IDEMPOTENCY_IN_PROGRESS', 'A request with this Idempotency-Key is still in progress.');
  }
  return { httpStatus: Number(row.http_status), envelope: row.response_json };
}

const ASSISTANT_ROUTES_REGISTERED = Symbol.for('tvastar.routes.assistant');
const ASSISTANT_MODEL_HOLDER = Symbol.for('tvastar.routes.assistant.model');

export async function registerAssistantRoutes(app: FastifyInstance, deps: AssistantRouteDeps): Promise<void> {
  const bag = app as unknown as Record<symbol, unknown>;
  if (deps.assistantModel !== undefined || bag[ASSISTANT_MODEL_HOLDER] === undefined) {
    bag[ASSISTANT_MODEL_HOLDER] = deps.assistantModel ?? createDefaultAssistantModel();
  }
  if (bag[ASSISTANT_ROUTES_REGISTERED] === true) return;
  bag[ASSISTANT_ROUTES_REGISTERED] = true;
  const profileArn = process.env['BEDROCK_HAIKU_PROFILE_ARN'] ?? 'dev-local';

  app.get('/api/v1/assistant/context', async (req, reply) => {
    await deps.authenticate?.(req);
    const identity = await resolveRequestIdentity(req, deps);
    const query = parseStrict(AssistantContextQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const runs = await tx.query<Record<string, unknown>>(
        `SELECT ar.id::text AS id, ar.store_id::text AS store_id, ar.feature_kind_code, ar.status_code,
                sc_stat.alias AS status_alias, ar.recorded_at
         FROM tvastar.ai_run ar
         JOIN tvastar.state_codes sc_stat ON sc_stat.code = ar.status_code
         WHERE ar.feature_kind_code = $1::smallint AND ar.created_by = $2::bigint
         ORDER BY ar.recorded_at DESC, ar.id DESC
         LIMIT 5`,
        [FEATURE_KIND, identity.userId],
      );
      const budget = await budgetPaused(tx);
      const store = query.store_id
        ? await tx.query<{ name: string }>(`SELECT name FROM tvastar.store WHERE id = $1::bigint`, [query.store_id])
        : { rows: [] as { name: string }[] };
      const label = store.rows[0]?.name ?? 'this store';
      const suggestions = [
        `What blocks ${label} right now?`,
        'Which of my tasks are due soon?',
        'What is the stage plan?',
        'What happened on my stores recently?',
      ].slice(0, 4);
      return {
        recent_runs: runs.rows.map((row) => ({
          id: row['id'],
          store_id: row['store_id'],
          feature_kind_code: Number(row['feature_kind_code']),
          status_code: Number(row['status_code']),
          status_alias: row['status_alias'],
          recorded_at_utc: row['recorded_at'] instanceof Date ? row['recorded_at'].toISOString() : String(row['recorded_at']),
        })),
        budget_paused: budget.paused,
        suggestions,
      };
    });
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/assistant/query', async (req: FastifyRequest, reply: FastifyReply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(AssistantQueryBodySchema, req.body);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const idempotencyKey = extractIdempotencyKey(req, { required: true });
    if (!idempotencyKey) {
      throw new AppError('PRECONDITION_REQUIRED', 'Idempotency-Key header (UUIDv7) is required on write requests.');
    }
    const requestSha = computeRequestSha256(body);
    const replay = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => replayIfComplete(tx, identity, idempotencyKey, requestSha));
    if (replay) {
      reply.code(replay.httpStatus);
      return replay.envelope;
    }

    const paused = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => budgetPaused(tx));
    if (paused.paused) throw budgetError(paused.aiRunId);

    const tools = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const count = await hourCount(tx, identity.userId, now);
      if (count >= RATE_LIMIT) {
        throw new AppError('RATE_LIMITED', 'Ask Tvastar is limited to 20 questions an hour.', { retryAfterSeconds: 60 });
      }
      return collectTools(tx, identity, body.store_id ?? null);
    });

    let output: AssistantModelOutput;
    try {
      const activeModel =
        ((app as unknown as Record<symbol, AssistantModelPort | undefined>)[ASSISTANT_MODEL_HOLDER]) ??
        createDefaultAssistantModel();
      output = await activeModel.complete({
        question: body.question,
        store_id: body.store_id ?? null,
        input_source: body.input_source,
        tool_rows: tools.rows,
        record_ids: tools.recordIds,
      });
    } catch (err) {
      if (isBudgetStop(err)) {
        const aiRunId = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
          const id = await insertRun(tx, {
            storeId: body.store_id ?? null,
            statusCode: 8940,
            userId: identity.userId,
            now,
            tables: tools.tables,
            output: { error_code: 'AccessDeniedException' },
            errorCode: 'AccessDeniedException',
            errorText: 'Monthly AI budget hard stop reached',
            profileArn,
          });
          await recordAuditEvent(tx, {
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: 9978,
            subjectTable: 'ai_run',
            subjectId: id,
            storeId: body.store_id ?? null,
            actorUserId: identity.userId,
            fromCode: 0,
            toCode: 8940,
            effectiveAt: now,
            delta: { reason_code: 'budget_stop', meta: { feature_kind_code: FEATURE_KIND } },
          });
          return id;
        });
        throw budgetError(aiRunId);
      }
      const message = err instanceof Error ? err.message : 'Assistant upstream fault';
      const aiRunId = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => insertRun(tx, {
        storeId: body.store_id ?? null,
        statusCode: 8930,
        userId: identity.userId,
        now,
        tables: tools.tables,
        output: { error_code: 'upstream' },
        errorCode: 'upstream',
        errorText: message.slice(0, 500),
        profileArn,
      }));
      throw new AppError('AI_UPSTREAM_FAILED', 'Question not sent: Could not reach live data.', {
        details: { ai_fallback: { manual_path_available: true, ai_run_id: aiRunId } },
      });
    }

    const safe = stripUnverified(output, tools.recordIds);
    const envelope = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const claim = await claimIdempotencyKey(tx, {
        userId: identity.userId,
        idempotencyKey,
        httpMethod: 'POST',
        routePath: '/api/v1/assistant/query',
        requestSha256: requestSha,
      });
      if (claim.status === 'replay') {
        return { replay: true as const, httpStatus: claim.httpStatus, envelope: claim.responseJson };
      }
      const aiRunId = await insertRun(tx, {
        storeId: body.store_id ?? null,
        statusCode: 8920,
        userId: identity.userId,
        now,
        tables: safe.compared_against.length > 0 ? safe.compared_against : tools.tables,
        output: safe,
        errorCode: null,
        errorText: null,
        profileArn,
      });
      const data = {
        ai_run_id: aiRunId,
        status_code: 8920,
        status_alias: 'AI run succeeded',
        answer_text: safe.answer_text,
        compared_against: safe.compared_against,
        citations: safe.citations.map((citation) => ({
          label: citation.label,
          route: citation.route,
          store_id: citation.store_id ?? null,
        })),
        prefilled_action: safe.prefilled_action,
        budget_paused: false,
      };
      const bodyEnvelope = replyWrite(req, reply, data, {
        receipt_id: aiRunId,
        received_at_utc: now.toISOString(),
        version: 1,
        next_holder: null,
      }, { serverTime: now });
      await completeIdempotencyKey(tx, claim.recordId, 200, bodyEnvelope);
      return { replay: false as const, envelope: bodyEnvelope };
    });
    if (envelope.replay) {
      reply.code(envelope.httpStatus);
      return envelope.envelope;
    }
    return envelope.envelope;
  });
}
