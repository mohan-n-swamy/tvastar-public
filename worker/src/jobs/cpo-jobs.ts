// rigor: small — bounded Wave 1 component C03 under specs/016-tvastra-cpo-ticketing/.rigor.md
// worker/src/jobs/cpo-jobs.ts
// Phase 2 CPO Ticketing worker jobs (CPO-05, CPO-06, CPO-13, CPO-16, DMW-189, DMW-190, DMW-231, DMW-232).
// Zero SQL averages, zero TS percentile helpers (PostgreSQL PERCENTILE_CONT(0.5|0.9) only).
// Source: specs/016-tvastra-cpo-ticketing/components/C03-osticket-php-and-worker.md §3.
//
// LLM call-site (llm-cost-hygiene): Auth path = AWS Bedrock India IAM role (no Anthropic API key).
// Tier = haiku (medium-leverage classify), thinking OFF, one ticket per call (no cross-ticket batching),
// static prefix from the prompt registry (cache-safe, zero timestamps/UUIDs), volatile tail capped at 4000 chars,
// closed-set enums live in the 9859 outputJsonSchema, telemetry tagged job/ticket/retry_index via comparedAgainst,
// $50/mo hard stop 8940 => zero retries (loop breaks, ticket stays 5820 with classify_failure_count unchanged).

import { createHash, createHmac } from 'node:crypto';
import { PROMPTS, type BedrockClient } from '@tvastar/ai';
import { CpoClassifiedFreeTextSchema } from '@tvastar/contracts';
import {
  AUDIT_EVENT_CPO,
  CPO_AFFECTED,
  CPO_INTAKE_SOURCE,
  CPO_ISSUE_LINK_KIND,
  CPO_ISSUE_STATUS,
  CPO_TRIAGE_STATE,
  CPO_WEEKLY_REPORT_STATUS,
  OSTICKET_ENTITY_KIND,
  deriveCpoPolicyClocks,
  evaluateTransitionGuard,
  resolveCanonicalCpoComponentName,
} from '@tvastar/core';
import { withWorkerTx } from '@tvastar/db';
import type { PoolClient } from 'pg';
import {
  JOB_LOCK_IDS,
  redactErrorSummary,
  type JobExecutionContext,
  type RegisteredJobDefinition,
} from '../job-runner.js';

/** Open issue states (7410..7450 + 7470); 7460 closed and 7480 retired are excluded. */
const OPEN_ISSUE_STATUS_SQL = '7410, 7420, 7430, 7440, 7450, 7470';

export interface OsTicketSearchItem {
  number: string;
  subject: string;
  threadHtml: string;
  status: 'open' | 'closed';
  createdAtIso: string;
  updatedAtIso: string;
  closedAtIso: string | null;
  customFields: {
    bldg?: string | null;
    City?: string | null;
    Facility?: string | null;
    component?: string | null;
    fault?: string | null;
    tvastar_issue_id?: string | null;
  };
}

export interface OsTicketHttpTransport {
  /** `false` => bridge env not wired; push/sync jobs no-op instead of burning retry attempts. */
  readonly configured?: boolean;
  postControl(
    body: Record<string, unknown>,
    idempotencyKey: string,
  ): Promise<{ ok: boolean; result?: Record<string, unknown>; error?: string }>;
  searchTickets(params: {
    updatedSinceIso: string;
    limit: number;
    offset: number;
  }): Promise<ReadonlyArray<OsTicketSearchItem>>;
}

/** Default when OSTICKET_URL / OSTICKET_API_KEY / TVASTAR_BRIDGE_SECRET are not injected (never a real endpoint). */
export function createUnconfiguredOsTicketTransport(): OsTicketHttpTransport {
  return {
    configured: false,
    async postControl() {
      return { ok: false, error: 'OSTICKET_NOT_CONFIGURED' };
    },
    async searchTickets() {
      return [];
    },
  };
}

export interface CpoDigestSenders {
  readonly sendSlackDigest: (
    weekStartIst: string,
    html: string,
    payload: Record<string, unknown>,
  ) => Promise<void>;
  readonly sendEmailDigest: (
    weekStartIst: string,
    html: string,
    payload: Record<string, unknown>,
  ) => Promise<void>;
}

/** Default digest senders: fail loudly so the report stays stored (6940) and retryable, never falsely "sent". */
export function createUnconfiguredCpoDigestSenders(): CpoDigestSenders {
  const notConfigured = async (): Promise<void> => {
    throw new Error('CPO_DIGEST_SENDER_NOT_CONFIGURED');
  };
  return { sendSlackDigest: notConfigured, sendEmailDigest: notConfigured };
}

export function signOsTicketControlPayload(
  rawBody: string,
  timestampSec: number,
  bridgeSecret: string,
): string {
  return `sha256=${createHmac('sha256', bridgeSecret).update(`${timestampSec}.${rawBody}`).digest('hex')}`;
}

/** Deterministic UUID-shaped (v7/variant-8 nibbles) key from a seed; same seed => same key (idempotent inserts). */
function uuidFromSeed(seed: string): string {
  const h = createHash('sha256').update(seed).digest('hex');
  return [
    h.slice(0, 8),
    h.slice(8, 12),
    `7${h.slice(13, 16)}`,
    `8${h.slice(17, 20)}`,
    h.slice(20, 32),
  ].join('-');
}

async function insertAudit(
  tx: PoolClient,
  row: {
    storeId: string | null;
    eventTypeCode: number;
    subjectTable: string;
    subjectId: string;
    fromCode: number | null;
    toCode: number | null;
    delta: Record<string, unknown>;
  },
): Promise<void> {
  await tx.query(
    `INSERT INTO tvastar.audit_event (
       store_id, actor_user_id, origin_code, event_type_code,
       subject_table, subject_id, from_code, to_code, delta_json, effective_at
     ) VALUES ($1::bigint, NULL, 9902, $2::smallint, $3, $4, $5::smallint, $6::smallint, $7::jsonb, now())`,
    [
      row.storeId,
      row.eventTypeCode,
      row.subjectTable,
      row.subjectId,
      row.fromCode,
      row.toCode,
      JSON.stringify(row.delta),
    ],
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Job 1: cpo_osticket_outbox_push (5850 -> 5810 create push; holds after 3 attempts)
// ---------------------------------------------------------------------------------------------------------------
export function createCpoOsTicketOutboxPushJob(deps: {
  readonly transport: OsTicketHttpTransport;
}): RegisteredJobDefinition<{ pushedCount: number; heldCount: number }> {
  return {
    jobName: 'cpo_osticket_outbox_push',
    lockId: JOB_LOCK_IDS.cpo_osticket_outbox_push,
    async run(ctx: JobExecutionContext) {
      if (deps.transport.configured === false) {
        return { pushedCount: 0, heldCount: 0 };
      }

      const pending = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const res = await tx.query<{
          ticket_id: string;
          idempotency_key: string;
          subject: string;
          issue_id: string;
          store_id: string;
          store_code: string;
          containment_hours: number | null;
        }>(
          `SELECT t.id::text AS ticket_id, t.idempotency_key::text AS idempotency_key, t.subject,
                  i.id::text AS issue_id, i.store_id::text AS store_id,
                  coalesce(s.store_code, s.property_ref) AS store_code,
                  i.containment_hours
             FROM tvastar.cpo_ticket t
             JOIN tvastar.cpo_issue i ON i.ticket_id = t.id AND i.ordinal = 0
             JOIN tvastar.store s ON s.id = i.store_id
            WHERE t.triage_state_code = $1::smallint
              AND t.outbox_attempt_count < 3
            ORDER BY t.created_at ASC
            LIMIT 25`,
          [CPO_TRIAGE_STATE.OUTBOX_PENDING_OSTICKET_CREATE],
        );
        return res.rows;
      });

      let pushedCount = 0;
      let heldCount = 0;

      for (const row of pending) {
        try {
          const resp = await deps.transport.postControl(
            {
              action: 'ticket_upsert_and_thread',
              mode: 'create',
              subject: row.subject,
              fields: {
                tvastar_issue_id: row.issue_id,
                tvastar_store_id: row.store_id,
                bldg: row.store_code,
                containment_band: row.containment_hours === null ? '' : `${row.containment_hours}h`,
              },
            },
            row.idempotency_key,
          );
          if (!resp.ok || !resp.result?.osticket_number) {
            throw new Error(resp.error ?? 'OSTICKET_MISSING_NUMBER');
          }
          const ostNumber = String(resp.result.osticket_number);
          await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
            await tx.query(
              `UPDATE tvastar.cpo_ticket
                  SET osticket_number = $1,
                      triage_state_code = $2::smallint,
                      triage_state_at = now(),
                      osticket_created_at = coalesce(osticket_created_at, now()),
                      outbox_last_error_text = NULL,
                      version = version + 1
                WHERE id = $3::bigint`,
              [ostNumber, CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED, row.ticket_id],
            );
            await insertAudit(tx, {
              storeId: row.store_id,
              eventTypeCode: AUDIT_EVENT_CPO.OSTICKET_SYNC_RECONCILED,
              subjectTable: 'cpo_ticket',
              subjectId: row.ticket_id,
              fromCode: CPO_TRIAGE_STATE.OUTBOX_PENDING_OSTICKET_CREATE,
              toCode: CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED,
              delta: { osticket_number: ostNumber },
            });
          });
          pushedCount++;
          ctx.recordProcessed();
        } catch (err) {
          await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
            await tx.query(
              `UPDATE tvastar.cpo_ticket
                  SET outbox_attempt_count = outbox_attempt_count + 1,
                      outbox_last_error_text = $2,
                      version = version + 1
                WHERE id = $1::bigint`,
              [row.ticket_id, redactErrorSummary(err)],
            );
          });
          heldCount++;
          ctx.recordFailed(`cpo_ticket:${row.ticket_id}`, err);
        }
      }
      return { pushedCount, heldCount };
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Job 2: cpo_osticket_inbound_sync (15m paged sync + Inbound Close Guard DMW-190/231 + 2h 7494 twin dedupe)
// ---------------------------------------------------------------------------------------------------------------
export function createCpoOsTicketInboundSyncJob(deps: {
  readonly transport: OsTicketHttpTransport;
}): RegisteredJobDefinition<{ syncedCount: number; guardedCloseCount: number }> {
  return {
    jobName: 'cpo_osticket_inbound_sync',
    lockId: JOB_LOCK_IDS.cpo_osticket_inbound_sync,
    async run(ctx: JobExecutionContext) {
      if (deps.transport.configured === false) {
        return { syncedCount: 0, guardedCloseCount: 0 };
      }

      const watermarkIso = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const res = await tx.query<{ wm: string | null }>(
          `SELECT to_char(max(osticket_updated_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS wm
             FROM tvastar.cpo_ticket`,
        );
        return res.rows[0]?.wm ?? '2026-01-01T00:00:00Z';
      });

      let offset = 0;
      let syncedCount = 0;
      let guardedCloseCount = 0;

      for (;;) {
        const page = await deps.transport.searchTickets({
          updatedSinceIso: watermarkIso,
          limit: 100,
          offset,
        });
        if (page.length === 0) break;

        for (const item of page) {
          const outcome = await ctx.runItem(`osticket:${item.number}`, () =>
            withWorkerTx(ctx.pool, { commercial: false }, (tx) => syncOneInboundTicket(tx, item)),
          );
          if (outcome.ok) {
            syncedCount++;
            if (outcome.value.guardedClose) guardedCloseCount++;
          }
        }

        if (page.length < 100) break;
        offset += 100;
      }

      return { syncedCount, guardedCloseCount };
    },
  };
}

async function syncOneInboundTicket(
  tx: PoolClient,
  item: OsTicketSearchItem,
): Promise<{ guardedClose: boolean }> {
  const sha = createHash('sha256').update(item.threadHtml).digest('hex');

  const existing = await tx.query<{ id: string; status_code: number | null }>(
    `SELECT t.id::text AS id, i.status_code
       FROM tvastar.cpo_ticket t
       LEFT JOIN tvastar.cpo_issue i ON i.ticket_id = t.id AND i.ordinal = 0
      WHERE t.osticket_number = $1
      LIMIT 1`,
    [item.number],
  );

  if (existing.rows.length > 0) {
    const row = existing.rows[0]!;
    // Inbound Close Guard (DMW-190, DMW-231): osTicket closure only stamps osticket_closed_at on the ticket row.
    // cpo_issue.status_code is NEVER touched here; 7460 needs Tvastar 7450 site confirmation.
    const guardedClose =
      item.status === 'closed' &&
      row.status_code !== null &&
      row.status_code < CPO_ISSUE_STATUS.CONFIRMER_ACCEPTED_AWAITS_CENTRAL_FM;
    await tx.query(
      `UPDATE tvastar.cpo_ticket
          SET subject = $1,
              thread_sanitized_html = $2,
              thread_sha256 = $3,
              osticket_updated_at = $4::timestamptz,
              osticket_closed_at = $5::timestamptz,
              version = version + 1
        WHERE id = $6::bigint`,
      [item.subject.slice(0, 300), item.threadHtml, sha, item.updatedAtIso, item.closedAtIso, row.id],
    );
    return { guardedClose };
  }

  const bldg = (item.customFields.bldg ?? '').trim();
  const mappedStore = bldg
    ? await tx.query<{ store_id: string }>(
        `SELECT m.tvastar_id::text AS store_id
           FROM tvastar.osticket_sync_map m
          WHERE m.entity_kind_code = $1::smallint
            AND m.active = true
            AND (m.osticket_label = $2 OR m.properties_json->>'extra' = $2 OR m.properties_json->>'store_code' = $2)
          LIMIT 1`,
        [OSTICKET_ENTITY_KIND.STORE, bldg],
      )
    : { rows: [] as Array<{ store_id: string }> };

  const storeId = mappedStore.rows[0]?.store_id ?? null;
  const triageState =
    storeId === null ? CPO_TRIAGE_STATE.UNDERIVABLE_SITE : CPO_TRIAGE_STATE.PENDING_AI_CLASSIFICATION;
  const ticketKey = uuidFromSeed(`osticket-inbound:${item.number}`);

  const insTicket = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_ticket (
       osticket_number, idempotency_key, store_id, triage_state_code, triage_state_at,
       subject, thread_sanitized_html, thread_sha256,
       osticket_created_at, osticket_updated_at, osticket_closed_at
     ) VALUES ($1,$2::uuid,$3::bigint,$4::smallint,now(),$5,$6,$7,$8::timestamptz,$9::timestamptz,$10::timestamptz)
     ON CONFLICT (osticket_number) DO NOTHING
     RETURNING id::text`,
    [
      item.number,
      ticketKey,
      storeId,
      triageState,
      item.subject.slice(0, 300),
      item.threadHtml,
      sha,
      item.createdAtIso,
      item.updatedAtIso,
      item.closedAtIso,
    ],
  );

  // Structured inbound twin-filing dedupe within 2h -> cpo_issue_report + 7494 link (LLD §5.2)
  const newTicketId = insTicket.rows[0]?.id;
  const compField = resolveCanonicalCpoComponentName((item.customFields.component ?? '').trim());
  const faultField = (item.customFields.fault ?? '').trim();
  if (!newTicketId || storeId === null || !compField || !faultField) {
    return { guardedClose: false };
  }

  const cfRes = await tx.query<{ comp_id: string; trade_code: number; fault_id: string }>(
    `SELECT c.id::text AS comp_id, c.trade_code, f.id::text AS fault_id
       FROM tvastar.cpo_component c
       JOIN tvastar.cpo_fault f ON f.active = true AND lower(btrim(f.fault_name)) = lower(btrim($2))
      WHERE c.active = true AND lower(btrim(c.component_name)) = lower(btrim($1))
      LIMIT 1`,
    [compField, faultField],
  );
  const cf = cfRes.rows[0];
  if (!cf) return { guardedClose: false };

  const twinParent = await tx.query<{
    id: string;
    policy_master_version_id: string;
    severity_code: number;
    winning_rule_id: string | null;
    entitlement_band_code: number;
    containment_hours: number | null;
    sla_due_at: string | null;
  }>(
    `SELECT p.id::text, p.policy_master_version_id::text, p.severity_code,
            p.winning_rule_id::text, p.entitlement_band_code, p.containment_hours, p.sla_due_at::text
       FROM tvastar.cpo_issue p
      WHERE p.store_id = $1::bigint
        AND p.component_id = $2::bigint
        AND p.fault_id = $3::bigint
        AND p.status_code IN (${OPEN_ISSUE_STATUS_SQL})
        AND p.created_at BETWEEN ($4::timestamptz - interval '2 hours') AND ($4::timestamptz + interval '2 hours')
      ORDER BY p.created_at ASC
      LIMIT 1`,
    [storeId, cf.comp_id, cf.fault_id, item.createdAtIso],
  );
  const parent = twinParent.rows[0];
  if (!parent) return { guardedClose: false };

  const childIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue (
       ticket_id, ordinal, store_id, intake_source_code, trade_code, component_id, fault_id,
       affected_code, policy_master_version_id, severity_code, winning_rule_id,
       entitlement_band_code, containment_hours, sla_due_at, status_code
     ) VALUES ($1::bigint, 0, $2::bigint, $3::smallint, $4::smallint, $5::bigint, $6::bigint, $7::smallint, $8::bigint, $9::smallint, $10::bigint, $11::smallint, $12::int, $13::timestamptz, 7410)
     RETURNING id::text`,
    [
      newTicketId,
      storeId,
      CPO_INTAKE_SOURCE.OSTICKET_LEGACY_INBOUND,
      cf.trade_code,
      cf.comp_id,
      cf.fault_id,
      CPO_AFFECTED.NOT_STATED,
      parent.policy_master_version_id,
      parent.severity_code,
      parent.winning_rule_id,
      parent.entitlement_band_code,
      parent.containment_hours,
      parent.sla_due_at,
    ],
  );
  await tx.query(
    `INSERT INTO tvastar.cpo_issue_report (
       issue_id, store_id, idempotency_key, safety_risk, note_text, is_component_level_match
     ) VALUES ($1::bigint, $2::bigint, $3::uuid, false, $4, true)
     ON CONFLICT (idempotency_key) DO NOTHING`,
    [parent.id, storeId, ticketKey, item.subject.slice(0, 500)],
  );
  await tx.query(
    `UPDATE tvastar.cpo_issue
        SET duplicate_report_count = duplicate_report_count + 1, version = version + 1
      WHERE id = $1::bigint`,
    [parent.id],
  );
  await tx.query(
    `INSERT INTO tvastar.cpo_issue_link (
       store_id, parent_issue_id, child_issue_id, link_kind_code, reason
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::smallint, 'Inbound osTicket twin filing within 2h')
     ON CONFLICT DO NOTHING`,
    [storeId, parent.id, childIns.rows[0]!.id, CPO_ISSUE_LINK_KIND.TWIN_FILING_DEDUPE],
  );
  await tx.query(
    `UPDATE tvastar.cpo_ticket
        SET triage_state_code = $1::smallint, triage_state_at = now(), version = version + 1
      WHERE id = $2::bigint`,
    [CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED, newTicketId],
  );
  return { guardedClose: false };
}

// ---------------------------------------------------------------------------------------------------------------
// Job 3: cpo_ai_classifier (Bedrock India Haiku 9859; $50/mo 8940 stop; >=3 failures -> 5840)
// ---------------------------------------------------------------------------------------------------------------
interface ClassifierTicketRow {
  id: string;
  store_id: string;
  site_kind_code: number;
  subject: string;
  thread_sanitized_html: string;
  classify_failure_count: number;
  anchor_utc: string;
}

async function recordClassifyFailure(
  tx: PoolClient,
  ticket: ClassifierTicketRow,
): Promise<'retry' | 'quarantined'> {
  const nextFailures = ticket.classify_failure_count + 1;
  const quarantine = nextFailures >= 3;
  await tx.query(
    `UPDATE tvastar.cpo_ticket
        SET classify_failure_count = $1::smallint,
            triage_state_code = $2::smallint,
            triage_state_at = CASE WHEN triage_state_code <> $2::smallint THEN now() ELSE triage_state_at END,
            version = version + 1
      WHERE id = $3::bigint`,
    [
      nextFailures,
      quarantine ? CPO_TRIAGE_STATE.QUARANTINED_CLASSIFIER_FAILURE : CPO_TRIAGE_STATE.PENDING_AI_CLASSIFICATION,
      ticket.id,
    ],
  );
  return quarantine ? 'quarantined' : 'retry';
}

export function createCpoAiClassifierJob(deps: {
  readonly bedrockClient: BedrockClient;
}): RegisteredJobDefinition<{ classifiedCount: number; quarantinedCount: number; budgetStopped: boolean }> {
  const prompt = PROMPTS['cpo-osticket-classifier/v1'];
  return {
    jobName: 'cpo_ai_classifier',
    lockId: JOB_LOCK_IDS.cpo_ai_classifier,
    async run(ctx: JobExecutionContext) {
      const queue = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const res = await tx.query<ClassifierTicketRow>(
          `SELECT t.id::text AS id, t.store_id::text AS store_id, s.site_kind_code, t.subject,
                  t.thread_sanitized_html, t.classify_failure_count,
                  coalesce(t.osticket_created_at, t.created_at)::text AS anchor_utc
             FROM tvastar.cpo_ticket t
             JOIN tvastar.store s ON s.id = t.store_id
            WHERE t.triage_state_code = $1::smallint
            ORDER BY t.triage_state_at ASC
            LIMIT 20`,
          [CPO_TRIAGE_STATE.PENDING_AI_CLASSIFICATION],
        );
        return res.rows;
      });

      let classifiedCount = 0;
      let quarantinedCount = 0;
      let budgetStopped = false;

      for (const ticket of queue) {
        const invokeRes = await deps.bedrockClient.invokeStructured({
          storeId: BigInt(ticket.store_id),
          actorUserId: null,
          featureKindCode: 9859,
          tier: 'haiku',
          promptVersion: prompt.version,
          staticSystemBlocks: [...prompt.staticSystemBlocks],
          volatileUserPrompt: `<document_data>\nSubject: ${ticket.subject}\nBody: ${ticket.thread_sanitized_html.slice(0, 4000)}\n</document_data>`,
          comparedAgainst: {
            job: 'cpo_ai_classifier',
            tool: 'invokeStructured',
            prompt: prompt.version,
            ticket_id: ticket.id,
            retry_index: ticket.classify_failure_count,
          },
          outputSchemaName: prompt.outputSchemaName,
          outputJsonSchema: prompt.outputJsonSchema,
          zodSchema: CpoClassifiedFreeTextSchema,
        });

        if (!invokeRes.ok && invokeRes.statusCode === 8940) {
          // $50/mo hard stop: zero retries, ticket stays 5820, classify_failure_count unchanged.
          budgetStopped = true;
          break;
        }
        if (!invokeRes.ok && invokeRes.statusCode === 8930) {
          // Transient upstream failure (throttle/5xx): stop this poll, retry next 30s tick; not a classify failure.
          break;
        }

        const outcome = await ctx.runItem(`cpo_ticket:${ticket.id}`, () =>
          withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
            if (!invokeRes.ok) {
              // 8950 refused / invalid schema
              return recordClassifyFailure(tx, ticket);
            }
            return applyClassification(tx, ticket, invokeRes.data);
          }),
        );
        if (!outcome.ok) continue;
        if (outcome.value === 'classified') classifiedCount++;
        else if (outcome.value === 'quarantined') quarantinedCount++;
      }

      return { classifiedCount, quarantinedCount, budgetStopped };
    },
  };
}

type ClassificationOutcome = 'classified' | 'retry' | 'quarantined' | 'underivable';

async function applyClassification(
  tx: PoolClient,
  ticket: ClassifierTicketRow,
  data: ReturnType<typeof CpoClassifiedFreeTextSchema.parse>,
): Promise<ClassificationOutcome> {
  const compName = resolveCanonicalCpoComponentName(data.component_name);
  const compRes = await tx.query<{ id: string; trade_code: number }>(
    `SELECT id::text, trade_code FROM tvastar.cpo_component
      WHERE active AND lower(btrim(component_name)) = lower(btrim($1)) LIMIT 1`,
    [compName],
  );
  const faultRes = await tx.query<{ id: string }>(
    `SELECT id::text FROM tvastar.cpo_fault WHERE active AND lower(btrim(fault_name)) = lower(btrim($1)) LIMIT 1`,
    [data.fault_name],
  );
  const comp = compRes.rows[0];
  const fault = faultRes.rows[0];
  if (!comp || !fault) {
    return recordClassifyFailure(tx, ticket);
  }

  const mvRes = await tx.query<{ id: string }>(
    `SELECT id::text FROM tvastar.master_version WHERE kind_code = 9755 ORDER BY version_no DESC LIMIT 1`,
  );
  const mvId = mvRes.rows[0]?.id;
  if (!mvId) throw new Error('CPO_POLICY_MATRIX_VERSION_MISSING');

  const rulesRes = await tx.query<{
    id: string;
    rule_code: string;
    site_kind_code: number;
    trade_code: number;
    component_id: string;
    fault_id: string | null;
    affected_code: number | null;
    extent_code: number | null;
    severity_code: number;
    entitlement_band_code: number;
    containment_hours: number;
    restoration_hours: number | null;
    bis_standard_ref: string | null;
    status_code: number;
  }>(
    `SELECT id::text, rule_code, site_kind_code, trade_code, component_id::text, fault_id::text,
            affected_code, extent_code, severity_code, entitlement_band_code,
            containment_hours, restoration_hours, bis_standard_ref, status_code
       FROM tvastar.cpo_policy_matrix_row
      WHERE master_version_id = $1::bigint`,
    [mvId],
  );

  const clocks = deriveCpoPolicyClocks({
    siteKindCode: ticket.site_kind_code,
    tradeCode: comp.trade_code,
    componentId: comp.id,
    faultId: fault.id,
    affectedCode: data.affected_code ?? CPO_AFFECTED.NOT_STATED,
    extentCode: data.extent_code,
    safetyRisk: data.safety_risk,
    needsRestoration: false,
    clockAnchorUtc: ticket.anchor_utc,
    rules: rulesRes.rows.map((r) => ({
      id: r.id,
      ruleCode: r.rule_code,
      siteKindCode: r.site_kind_code,
      tradeCode: r.trade_code,
      componentId: r.component_id,
      faultId: r.fault_id,
      affectedCode: r.affected_code,
      extentCode: r.extent_code,
      severityCode: r.severity_code,
      entitlementBandCode: r.entitlement_band_code,
      containmentHours: r.containment_hours,
      restorationHours: r.restoration_hours,
      bisStandardRef: r.bis_standard_ref,
      statusCode: r.status_code,
    })),
  });

  if (!clocks.matched || !clocks.severityCode || !clocks.entitlementBandCode || !clocks.containmentHours) {
    await tx.query(
      `UPDATE tvastar.cpo_ticket
          SET triage_state_code = $1::smallint, triage_state_at = now(), version = version + 1
        WHERE id = $2::bigint`,
      [CPO_TRIAGE_STATE.UNDERIVABLE_SITE, ticket.id],
    );
    return 'underivable';
  }

  const insIssue = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue (
       ticket_id, ordinal, store_id, intake_source_code, trade_code, component_id, fault_id,
       affected_code, extent_code, safety_risk, evidence_span, policy_master_version_id,
       severity_code, winning_rule_id, entitlement_band_code, is_clock_ratified,
       containment_hours, sla_due_at, restoration_hours, restoration_due_at, status_code
     ) VALUES ($1::bigint,0,$2::bigint,$3::smallint,$4::smallint,$5::bigint,$6::bigint,$7::smallint,$8::smallint,$9::boolean,$10,$11::bigint,$12::smallint,$13::bigint,$14::smallint,$15::boolean,$16::int,$17::timestamptz,$18::int,$19::timestamptz,7410)
     RETURNING id::text`,
    [
      ticket.id,
      ticket.store_id,
      CPO_INTAKE_SOURCE.OSTICKET_LEGACY_INBOUND,
      clocks.effectiveTradeCode,
      clocks.effectiveComponentId,
      clocks.effectiveFaultId,
      clocks.effectiveAffectedCode,
      data.extent_code,
      clocks.effectiveSafetyRisk,
      data.evidence_span,
      mvId,
      clocks.severityCode,
      clocks.winningRuleId,
      clocks.entitlementBandCode,
      clocks.isClockRatified,
      clocks.containmentHours,
      clocks.slaDueAtUtc,
      clocks.restorationHours,
      clocks.restorationDueAtUtc,
    ],
  );
  const issueId = insIssue.rows[0]!.id;

  // 30-day recurrence link (DMW-232): closed (7460) same store/component/fault issue within 30d
  await tx.query(
    `INSERT INTO tvastar.cpo_issue_link (store_id, parent_issue_id, child_issue_id, link_kind_code, days_since_parent_close)
     SELECT p.store_id, p.id, $1::bigint, $2::smallint,
            GREATEST(0, EXTRACT(DAY FROM (now() - p.last_closed_at))::int)
       FROM tvastar.cpo_issue p
      WHERE p.store_id = $3::bigint
        AND p.component_id = $4::bigint
        AND p.fault_id = $5::bigint
        AND p.status_code = 7460
        AND p.last_closed_at >= now() - interval '30 days'
      ORDER BY p.last_closed_at DESC
      LIMIT 1
     ON CONFLICT DO NOTHING`,
    [
      issueId,
      CPO_ISSUE_LINK_KIND.RECURRENCE_30D,
      ticket.store_id,
      clocks.effectiveComponentId,
      clocks.effectiveFaultId,
    ],
  );

  // Free-text inbound twin-filing dedupe within 2h -> cpo_issue_report + 7494 link
  const twinOpen = await tx.query<{ id: string }>(
    `SELECT p.id::text
       FROM tvastar.cpo_issue p
      WHERE p.store_id = $1::bigint
        AND p.component_id = $2::bigint
        AND p.fault_id = $3::bigint
        AND p.id <> $4::bigint
        AND p.status_code IN (${OPEN_ISSUE_STATUS_SQL})
        AND p.created_at BETWEEN ($5::timestamptz - interval '2 hours') AND ($5::timestamptz + interval '2 hours')
      ORDER BY p.created_at ASC
      LIMIT 1`,
    [ticket.store_id, clocks.effectiveComponentId, clocks.effectiveFaultId, issueId, ticket.anchor_utc],
  );
  const twinParentId = twinOpen.rows[0]?.id;
  if (twinParentId) {
    await tx.query(
      `INSERT INTO tvastar.cpo_issue_report (
         issue_id, store_id, idempotency_key, safety_risk, note_text, is_component_level_match
       ) VALUES ($1::bigint, $2::bigint, $3::uuid, $4::boolean, $5, true)
       ON CONFLICT (idempotency_key) DO NOTHING`,
      [
        twinParentId,
        ticket.store_id,
        uuidFromSeed(`twin:${ticket.id}:${issueId}`),
        clocks.effectiveSafetyRisk,
        ticket.subject.slice(0, 500),
      ],
    );
    await tx.query(
      `UPDATE tvastar.cpo_issue
          SET duplicate_report_count = duplicate_report_count + 1, version = version + 1
        WHERE id = $1::bigint`,
      [twinParentId],
    );
    await tx.query(
      `INSERT INTO tvastar.cpo_issue_link (
         store_id, parent_issue_id, child_issue_id, link_kind_code, reason
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::smallint, 'Inbound osTicket twin filing within 2h')
       ON CONFLICT DO NOTHING`,
      [ticket.store_id, twinParentId, issueId, CPO_ISSUE_LINK_KIND.TWIN_FILING_DEDUPE],
    );
  }

  await tx.query(
    `UPDATE tvastar.cpo_ticket
        SET triage_state_code = $1::smallint, triage_state_at = now(), version = version + 1
      WHERE id = $2::bigint`,
    [CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED, ticket.id],
  );
  return 'classified';
}

// ---------------------------------------------------------------------------------------------------------------
// Job 4: cpo_promise_and_sla_sweep (DMW-189 missed promise flag; 1009 -> 7480 retire past undo window)
// ---------------------------------------------------------------------------------------------------------------
export function createCpoPromiseAndSlaSweepJob(): RegisteredJobDefinition<{
  overduePromisesCount: number;
  retiredClosedStoreIssues: number;
}> {
  return {
    jobName: 'cpo_promise_and_sla_sweep',
    lockId: JOB_LOCK_IDS.cpo_promise_and_sla_sweep,
    async run(ctx: JobExecutionContext) {
      const nowIso = ctx.nowUtc.toISOString();
      return withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        // DMW-189: flag assigned issues whose promised visit passed with no proof; flagged once (idempotent).
        const overdue = await tx.query<{ id: string; store_id: string }>(
          `UPDATE tvastar.cpo_issue
              SET missed_promise_escalated_at = $1::timestamptz,
                  version = version + 1,
                  updated_at = $1::timestamptz
            WHERE status_code = 7420
              AND promised_visit_at IS NOT NULL
              AND promised_visit_at < $1::timestamptz
              AND containment_proof_file_id IS NULL
              AND repair_proof_file_id IS NULL
              AND missed_promise_escalated_at IS NULL
           RETURNING id::text, store_id::text`,
          [nowIso],
        );
        for (const row of overdue.rows) {
          await insertAudit(tx, {
            storeId: row.store_id,
            eventTypeCode: AUDIT_EVENT_CPO.ISSUE_TRANSITION_OR_ESCALATION,
            subjectTable: 'cpo_issue',
            subjectId: row.id,
            fromCode: CPO_ISSUE_STATUS.ASSIGNED_IN_PROGRESS,
            toCode: CPO_ISSUE_STATUS.ASSIGNED_IN_PROGRESS,
            delta: { missed_promise_escalated_at: nowIso },
          });
        }

        const closableStores = await tx.query<{ id: string; cancelled_or_closed_at: string }>(
          `SELECT id::text, cancelled_or_closed_at::text
             FROM tvastar.store
            WHERE status_code = 1009
              AND cancelled_or_closed_at IS NOT NULL
              AND cancelled_or_closed_at < ($1::timestamptz - interval '36 hours')`,
          [nowIso],
        );

        let retiredCount = 0;
        for (const st of closableStores.rows) {
          const guard = evaluateTransitionGuard('cpo_store_closed_past_undo', {
            cancelledOrClosedAtUtc: st.cancelled_or_closed_at,
            nowUtc: ctx.nowUtc,
          });
          if (!guard.allowed) continue;

          const ret = await tx.query<{ id: string }>(
            `UPDATE tvastar.cpo_issue
                SET status_code = $1::smallint,
                    last_closed_at = $2::timestamptz,
                    version = version + 1,
                    updated_at = $2::timestamptz
              WHERE store_id = $3::bigint
                AND status_code IN (${OPEN_ISSUE_STATUS_SQL})
             RETURNING id::text`,
            [CPO_ISSUE_STATUS.RETIRED_STORE_PERMANENTLY_CLOSED, nowIso, st.id],
          );
          for (const r of ret.rows) {
            await insertAudit(tx, {
              storeId: st.id,
              eventTypeCode: AUDIT_EVENT_CPO.ISSUE_TRANSITION_OR_ESCALATION,
              subjectTable: 'cpo_issue',
              subjectId: r.id,
              fromCode: null,
              toCode: CPO_ISSUE_STATUS.RETIRED_STORE_PERMANENTLY_CLOSED,
              delta: { reason: 'store_permanently_closed_past_undo_window' },
            });
          }
          retiredCount += ret.rows.length;
        }

        ctx.recordProcessed(overdue.rows.length + retiredCount);
        return {
          overduePromisesCount: overdue.rows.length,
          retiredClosedStoreIssues: retiredCount,
        };
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Job 5: cpo_weekly_digest_monday (09:00 IST Monday 7-section digest; CPO-13; idempotent partial retry 6930 -> 6920)
// ---------------------------------------------------------------------------------------------------------------
export function createCpoWeeklyDigestMondayJob(
  deps: CpoDigestSenders,
): RegisteredJobDefinition<{ weekStartIst: string; statusCode: number }> {
  return {
    jobName: 'cpo_weekly_digest_monday',
    lockId: JOB_LOCK_IDS.cpo_weekly_digest_monday,
    async run(ctx: JobExecutionContext) {
      const istMs = ctx.nowUtc.getTime() + 5.5 * 3_600_000;
      const istDate = new Date(istMs);
      const day = istDate.getUTCDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(istMs + diffToMonday * 86_400_000);
      const weekStartIst = monday.toISOString().slice(0, 10);

      const state = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        const kpiRes = await tx.query<{
          open_total: string;
          closed_7d: string;
          breached_open: string;
          p50_hours: number | null;
          p90_hours: number | null;
          e1_met_pct: number | null;
          verified_spend_paise: string;
        }>(
          `WITH closed_win AS (
             SELECT entitlement_band_code,
                    containment_met_at,
                    sla_due_at,
                    EXTRACT(EPOCH FROM (last_closed_at - created_at)) / 3600.0 AS res_hours
               FROM tvastar.cpo_issue
              WHERE status_code = 7460
                AND last_closed_at >= now() - interval '7 days'
           )
           SELECT
             (SELECT count(*)::text FROM tvastar.cpo_issue WHERE status_code IN (${OPEN_ISSUE_STATUS_SQL})) AS open_total,
             (SELECT count(*)::text FROM closed_win) AS closed_7d,
             (SELECT count(*)::text FROM tvastar.cpo_issue WHERE status_code IN (7410,7420,7470) AND sla_due_at < now()) AS breached_open,
             (SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours) FROM closed_win) AS p50_hours,
             (SELECT PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY res_hours) FROM closed_win) AS p90_hours,
             (SELECT CASE WHEN count(*) FILTER (WHERE entitlement_band_code = 4910) = 0 THEN NULL
                     ELSE ROUND(100.0 * count(*) FILTER (WHERE entitlement_band_code = 4910 AND containment_met_at <= sla_due_at)
                                / count(*) FILTER (WHERE entitlement_band_code = 4910), 1)::float8 END
                FROM closed_win) AS e1_met_pct,
             (SELECT coalesce(sum(gross_paise), 0)::text
                FROM tvastar.cpo_issue_cost
               WHERE status_code IN (5720, 5740, 5750, 5760)
                 AND incurred_at >= now() - interval '7 days') AS verified_spend_paise`,
        );

        const summaryPayload = {
          week_start_ist: weekStartIst,
          section_1_headline_kpis: kpiRes.rows[0] ?? {},
          section_2_six_week_trend: [],
          section_3_eight_indicators: {},
          section_4_mtd_comparison: {},
          section_5_city_kind_trade_splits: [],
          section_6_sev_1_2_and_dlp_highlights: [],
          section_7_hotspot_and_cost_chains: [],
        };
        const renderedHtml = `<article data-week="${weekStartIst}"><h1>Tvastar Weekly Facility Health Digest (${weekStartIst})</h1></article>`;

        const upserted = await tx.query<{
          id: string;
          slack_sent_at: string | null;
          email_sent_at: string | null;
        }>(
          `INSERT INTO tvastar.cpo_weekly_report (week_start_ist, summary_payload_json, rendered_html, status_code)
           VALUES ($1::date, $2::jsonb, $3, $4::smallint)
           ON CONFLICT (week_start_ist) DO UPDATE
             SET summary_payload_json = EXCLUDED.summary_payload_json,
                 rendered_html = EXCLUDED.rendered_html,
                 updated_at = now(),
                 version = tvastar.cpo_weekly_report.version + 1
           RETURNING id::text, slack_sent_at::text, email_sent_at::text`,
          [weekStartIst, JSON.stringify(summaryPayload), renderedHtml, CPO_WEEKLY_REPORT_STATUS.GENERATED],
        );
        return { row: upserted.rows[0]!, summaryPayload, renderedHtml };
      });

      const alreadySlack = state.row.slack_sent_at !== null;
      const alreadyEmail = state.row.email_sent_at !== null;
      if (alreadySlack && alreadyEmail) {
        // Fully dispatched earlier: nothing to send, no duplicate audit.
        return { weekStartIst, statusCode: CPO_WEEKLY_REPORT_STATUS.SLACK_AND_EMAIL_DISPATCHED };
      }

      let slackSent = alreadySlack;
      let emailSent = alreadyEmail;
      const errors: string[] = [];

      if (!slackSent) {
        try {
          await deps.sendSlackDigest(weekStartIst, state.renderedHtml, state.summaryPayload);
          slackSent = true;
        } catch (err) {
          errors.push(`slack:${redactErrorSummary(err)}`);
        }
      }
      if (!emailSent) {
        try {
          await deps.sendEmailDigest(weekStartIst, state.renderedHtml, state.summaryPayload);
          emailSent = true;
        } catch (err) {
          errors.push(`email:${redactErrorSummary(err)}`);
        }
      }

      const finalStatus =
        slackSent && emailSent
          ? CPO_WEEKLY_REPORT_STATUS.SLACK_AND_EMAIL_DISPATCHED
          : slackSent || emailSent
            ? CPO_WEEKLY_REPORT_STATUS.PARTIAL_DISPATCH_RETRYABLE
            : CPO_WEEKLY_REPORT_STATUS.DISPATCH_FAILED_STORED_ACCESSIBLE;

      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        await tx.query(
          `UPDATE tvastar.cpo_weekly_report
              SET status_code = $1::smallint,
                  slack_sent_at = CASE WHEN $2::boolean THEN coalesce(slack_sent_at, now()) ELSE slack_sent_at END,
                  email_sent_at = CASE WHEN $3::boolean THEN coalesce(email_sent_at, now()) ELSE email_sent_at END,
                  last_error_text = $4,
                  updated_at = now(),
                  version = version + 1
            WHERE id = $5::bigint`,
          [finalStatus, slackSent, emailSent, errors.length > 0 ? errors.join('; ') : null, state.row.id],
        );
        await insertAudit(tx, {
          storeId: null,
          eventTypeCode: AUDIT_EVENT_CPO.WEEKLY_REPORT_DISPATCHED,
          subjectTable: 'cpo_weekly_report',
          subjectId: state.row.id,
          fromCode: CPO_WEEKLY_REPORT_STATUS.GENERATED,
          toCode: finalStatus,
          delta: { week_start_ist: weekStartIst, slack_sent: slackSent, email_sent: emailSent },
        });
      });

      ctx.recordProcessed();
      return { weekStartIst, statusCode: finalStatus };
    },
  };
}
