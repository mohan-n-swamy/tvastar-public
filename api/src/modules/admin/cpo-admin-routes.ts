// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing / C05 — CPO Governance (S15 `s_cpo_policy_admin`) and
// Zero-Admin osTicket Studio (S16 `s_cpo_osticket_studio` -> tvastar-control.php bridge).
// Permissions resolve strictly from `tvastar.role_policy` via the request identity (DMW-459).
// Audit deltas use only allow-listed keys under `meta`; free-text rationales are never copied into audit_event.

import { createHmac } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '@tvastar/core';
import { BigIntIdSchema } from '@tvastar/contracts';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, replyWrite, zodErrorToAppError } from '../../http/error-handler.js';
import { getPgErrorCode, loadActiveMasterVersion, makeWriteReceipt } from '../settings/settings-helpers.js';
import {
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type ModuleDeps,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';

const AUDIT_EVENT_PROPOSAL_DECIDED = 9947;
const AUDIT_EVENT_OSTICKET_CONTROL = 9949;

const PROPOSAL_PENDING = 6710;
const RUN_PREVIEW = 3860;
const RUN_APPLIED = 3870;
const RUN_ROLLED_BACK = 3880;
const RUN_FAILED = 3890;

const TRIAGE_PENDING_AI = 5820;
const TRIAGE_UNDERIVABLE = 5830;
const TRIAGE_QUARANTINED = 5840;

const CATCH_ALL_NAME = /^(other|others|general|misc|miscellaneous|unclassified|unknown|na|n\/a)$/i;

const ProposalDecideBodySchema = z
  .object({
    to_status_code: z.union([z.literal(6720), z.literal(6730), z.literal(6740)]),
    merged_into_component_id: BigIntIdSchema.optional(),
    boq_package_code: z.number().int().min(9151).max(9159).optional(),
    build_po_type_code: z.number().int().min(9101).max(9113).optional(),
    default_zone_3d_code: z.number().int().min(3610).max(3670).optional(),
    reason: z.string().trim().min(5).max(500),
    expected_version: z.number().int().positive(),
  })
  .strict();

const AssignStoreBodySchema = z
  .object({
    store_id: BigIntIdSchema,
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

const ConfirmSiteKindBodySchema = z
  .object({
    site_kind_code: z.union([z.literal(4710), z.literal(4720), z.literal(4730), z.literal(4740)]),
    conflict_rationale: z.string().trim().min(5).max(500),
    expected_version: z.number().int().positive(),
  })
  .strict();

const StudioActionBodySchema = z
  .object({
    mode: z.enum(['preview', 'apply']).default('preview'),
    idempotency_key: z.string().uuid(),
    payload: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();

const RollbackBodySchema = z.object({ idempotency_key: z.string().uuid() }).strict();

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return identity.allowedActions.includes(action);
}

function hasScreen(identity: NormalizedIdentity, screen: string): boolean {
  return identity.allowedScreens.includes(screen);
}

function rethrowCpoPg(err: unknown): never {
  if (err instanceof AppError) throw err;
  const code = getPgErrorCode(err);
  if (code === '23505') {
    throw new AppError('DUPLICATE_CONFLICT', 'This change conflicts with an existing taxonomy or rate row.');
  }
  if (code === '23514' || code === '23503' || code === '22P02') {
    throw new AppError('VALIDATION_FAILED', 'A CPO constraint rejected this change.', {
      details: { field_errors: [{ field: 'body', reason: 'constraint_rejected' }] },
    });
  }
  throw err;
}

export function signOsticketBridgePayload(
  rawBody: string,
  timestampSec: string,
  bridgeSecret: string,
): string {
  const mac = createHmac('sha256', bridgeSecret)
    .update(`${timestampSec}.${rawBody}`, 'utf8')
    .digest('hex');
  return `sha256=${mac}`;
}

interface StudioRunResult {
  readonly receipt_id: string;
  readonly run_id: string;
  readonly status_code: number;
  readonly replayed: boolean;
  readonly diff_summary_json: Record<string, unknown>;
  readonly after_snapshot_json: Record<string, unknown>;
}

interface BridgeResponse {
  ok?: boolean;
  before_snapshot?: Record<string, unknown>;
  after_snapshot?: Record<string, unknown>;
  diff_summary?: Record<string, unknown>;
  error?: string;
}

export function registerCpoAdminRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  // 1. GET /api/v1/admin/cpo/governance (S15 s_cpo_policy_admin)
  app.get('/api/v1/admin/cpo/governance', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    if (!hasScreen(identity, 's_cpo_policy_admin')) {
      throw new AppError('FORBIDDEN_ROLE', 'Access to CPO Governance requires s_cpo_policy_admin.');
    }
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const proposals = await tx.query(
        `SELECT p.id::text AS proposal_id, p.proposed_trade_code, p.proposed_name,
                p.status_code, p.version, p.created_at,
                (SELECT COUNT(*)::int
                   FROM tvastar.cpo_policy_matrix_row pmr
                   JOIN tvastar.cpo_component cc ON cc.id = pmr.component_id
                  WHERE cc.trade_code = p.proposed_trade_code
                    AND lower(btrim(cc.component_name)) = lower(btrim(p.proposed_name))
                    AND pmr.status_code = 6820) AS referencing_rule_count
           FROM tvastar.cpo_taxonomy_proposal p
          WHERE p.status_code = $1::smallint
          ORDER BY p.created_at ASC`,
        [PROPOSAL_PENDING],
      );
      const underivable = await tx.query(
        `SELECT id::text AS ticket_id, osticket_number, subject, triage_state_at, version
           FROM tvastar.cpo_ticket WHERE triage_state_code = $1::smallint
          ORDER BY triage_state_at ASC LIMIT 100`,
        [TRIAGE_UNDERIVABLE],
      );
      const quarantined = await tx.query(
        `SELECT id::text AS ticket_id, osticket_number, subject, classify_failure_count, triage_state_at, version
           FROM tvastar.cpo_ticket WHERE triage_state_code = $1::smallint
          ORDER BY triage_state_at ASC LIMIT 100`,
        [TRIAGE_QUARANTINED],
      );
      const conflictStores = await tx.query(
        `SELECT s.id::text AS store_id, s.store_code, s.name, s.site_kind_code,
                s.site_kind_conflict_rationale AS conflict_rationale, s.version
           FROM tvastar.store s
          WHERE s.site_kind_has_conflict = true
             OR (s.site_kind_confirmed_by IS NULL AND s.site_kind_code = 4740)
          ORDER BY s.name ASC`,
      );
      return {
        proposals: proposals.rows,
        underivable_tickets: underivable.rows,
        quarantined_tickets: quarantined.rows,
        conflict_stores: conflictStores.rows,
      };
    });
    return replySuccess(req, reply, data);
  });

  // 2. POST /api/v1/admin/cpo/proposals/:proposalId/decide (6710 -> 6720 | 6730 | 6740)
  app.post('/api/v1/admin/cpo/proposals/:proposalId/decide', { preHandler }, async (req, reply) => {
    const { proposalId } = parseStrict(z.object({ proposalId: BigIntIdSchema }), req.params);
    const body = parseStrict(ProposalDecideBodySchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/admin/cpo/proposals/${proposalId}/decide`,
        parsedBody: body,
      },
      async (tx, identity) => {
        if (!hasAction(identity, 'cpo.governance.manage')) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role cannot decide taxonomy proposals.');
        }
        try {
          const locked = await tx.query<{
            proposed_trade_code: number;
            proposed_name: string;
            status_code: number;
            version: number;
          }>(
            `SELECT proposed_trade_code, proposed_name, status_code, version
               FROM tvastar.cpo_taxonomy_proposal WHERE id = $1::bigint FOR UPDATE`,
            [proposalId],
          );
          const prop = locked.rows[0];
          if (!prop) throw new AppError('NOT_FOUND', 'Proposal not found.');
          if (prop.version !== body.expected_version) {
            throw new AppError('VERSION_CONFLICT', 'Proposal version changed.', {
              details: {
                conflict: {
                  current_version: prop.version,
                  current_status_code: prop.status_code,
                  current_status_alias: null,
                  updated_at_utc: null,
                  updated_by_name: null,
                },
              },
            });
          }
          if (prop.status_code !== PROPOSAL_PENDING) {
            throw new AppError('ILLEGAL_TRANSITION', 'Proposal was already decided.', {
              details: {
                conflict: {
                  current_version: prop.version,
                  current_status_code: prop.status_code,
                  current_status_alias: null,
                  updated_at_utc: null,
                  updated_by_name: null,
                },
              },
            });
          }

          let mintedComponentId: string | null = null;
          if (body.to_status_code === 6720) {
            if (CATCH_ALL_NAME.test(prop.proposed_name.trim())) {
              throw new AppError('VALIDATION_FAILED', 'Catch-all taxonomy names are forbidden.', {
                details: { field_errors: [{ field: 'proposed_name', reason: 'catch_all_name_forbidden' }] },
              });
            }
            const list63 = await loadActiveMasterVersion(tx, 9757, '');
            if (!list63) {
              throw new AppError('VALIDATION_FAILED', 'An active List 63 version (9757) is required before minting.', {
                details: { field_errors: [{ field: 'master_version', reason: 'list_63_not_active' }] },
              });
            }
            const minted = await tx.query<{ id: string }>(
              `INSERT INTO tvastar.cpo_component (
                 master_version_id, trade_code, component_name, boq_package_code,
                 build_po_type_code, default_zone_3d_code, active
               ) VALUES ($1::bigint, $2::smallint, $3::text, $4::smallint, $5::smallint, $6::smallint, true)
               RETURNING id::text AS id`,
              [
                list63.id,
                prop.proposed_trade_code,
                prop.proposed_name.trim(),
                body.boq_package_code ?? 9151,
                body.build_po_type_code ?? 9101,
                body.default_zone_3d_code ?? 3620,
              ],
            );
            mintedComponentId = minted.rows[0]!.id;
          } else if (body.to_status_code === 6730) {
            if (!body.merged_into_component_id) {
              throw new AppError('VALIDATION_FAILED', 'merged_into_component_id is required on merge.', {
                details: { field_errors: [{ field: 'merged_into_component_id', reason: 'required_on_merge' }] },
              });
            }
            const target = await tx.query<{ id: string }>(
              `SELECT id::text AS id FROM tvastar.cpo_component WHERE id = $1::bigint AND active = true`,
              [body.merged_into_component_id],
            );
            if (!target.rows[0]) {
              throw new AppError('NOT_FOUND', 'The merge target component was not found or is not active.');
            }
            // Re-anchor policy (9755) and rate-card (9756) rows that reference a same-named duplicate, so no rule is orphaned (0018).
            await tx.query(
              `UPDATE tvastar.cpo_policy_matrix_row
                  SET component_id = $1::bigint
                WHERE component_id IN (
                  SELECT id FROM tvastar.cpo_component
                   WHERE trade_code = $2::smallint
                     AND lower(btrim(component_name)) = lower(btrim($3::text))
                     AND id <> $1::bigint)`,
              [body.merged_into_component_id, prop.proposed_trade_code, prop.proposed_name],
            );
            await tx.query(
              `UPDATE tvastar.cpo_repair_rate_card_row
                  SET component_id = $1::bigint
                WHERE component_id IN (
                  SELECT id FROM tvastar.cpo_component
                   WHERE trade_code = $2::smallint
                     AND lower(btrim(component_name)) = lower(btrim($3::text))
                     AND id <> $1::bigint)`,
              [body.merged_into_component_id, prop.proposed_trade_code, prop.proposed_name],
            );
          }

          const upd = await tx.query<{ version: number }>(
            `UPDATE tvastar.cpo_taxonomy_proposal
                SET status_code = $2::smallint, minted_component_id = $3::bigint,
                    merged_into_component_id = $4::bigint, reason = $5::text,
                    decided_by = $6::bigint, decided_at = now(), version = version + 1
              WHERE id = $1::bigint
              RETURNING version`,
            [
              proposalId,
              body.to_status_code,
              mintedComponentId,
              body.merged_into_component_id ?? null,
              body.reason,
              identity.userId,
            ],
          );
          const auditId = await recordAuditEvent(tx, {
            actorUserId: identity.userId,
            originCode: AUDIT_ORIGIN_CODE.api,
            eventTypeCode: AUDIT_EVENT_PROPOSAL_DECIDED,
            subjectTable: 'cpo_taxonomy_proposal',
            subjectId: proposalId,
            fromCode: PROPOSAL_PENDING,
            toCode: body.to_status_code,
            delta: {
              meta: {
                proposal_status: body.to_status_code,
                rationale_recorded: true,
                minted_component_id: mintedComponentId,
                merged_into_component_id: body.merged_into_component_id ?? null,
              },
            },
          });
          const version = upd.rows[0]!.version;
          return {
            data: {
              proposal_id: proposalId,
              status_code: body.to_status_code,
              minted_component_id: mintedComponentId,
              version,
            },
            receipt: makeWriteReceipt(auditId, version),
          };
        } catch (err) {
          rethrowCpoPg(err);
        }
      },
    );
  });

  // 3. POST /api/v1/admin/cpo/tickets/:ticketId/assign-store (5830 -> 5820, drains underivable honesty queue)
  app.post('/api/v1/admin/cpo/tickets/:ticketId/assign-store', { preHandler }, async (req, reply) => {
    const { ticketId } = parseStrict(z.object({ ticketId: BigIntIdSchema }), req.params);
    const body = parseStrict(AssignStoreBodySchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/admin/cpo/tickets/${ticketId}/assign-store`,
        parsedBody: body,
      },
      async (tx, identity) => {
        if (!hasAction(identity, 'cpo.governance.manage')) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role cannot drain underivable tickets.');
        }
        const store = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store WHERE id = $1::bigint`,
          [body.store_id],
        );
        if (!store.rows[0]) throw new AppError('NOT_FOUND', 'Store not found.');
        const upd = await tx.query<{ version: number }>(
          `UPDATE tvastar.cpo_ticket
              SET store_id = $2::bigint, triage_state_code = $3::smallint, triage_state_at = now(), version = version + 1
            WHERE id = $1::bigint AND triage_state_code = $4::smallint
            RETURNING version`,
          [ticketId, body.store_id, TRIAGE_PENDING_AI, TRIAGE_UNDERIVABLE],
        );
        const row = upd.rows[0];
        if (!row) throw new AppError('NOT_FOUND', 'Underivable ticket not found.');
        const auditId = await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          storeId: body.store_id,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_OSTICKET_CONTROL,
          subjectTable: 'cpo_ticket',
          subjectId: ticketId,
          fromCode: TRIAGE_UNDERIVABLE,
          toCode: TRIAGE_PENDING_AI,
          delta: { meta: { store_id: body.store_id, rationale_recorded: true } },
        });
        return {
          data: { ticket_id: ticketId, triage_state_code: TRIAGE_PENDING_AI, version: row.version },
          receipt: makeWriteReceipt(auditId, row.version),
        };
      },
    );
  });

  // 4. POST /api/v1/admin/cpo/tickets/:ticketId/reset-quarantine (5840 -> 5820)
  app.post('/api/v1/admin/cpo/tickets/:ticketId/reset-quarantine', { preHandler }, async (req, reply) => {
    const { ticketId } = parseStrict(z.object({ ticketId: BigIntIdSchema }), req.params);
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/admin/cpo/tickets/${ticketId}/reset-quarantine`,
        parsedBody: {},
      },
      async (tx, identity) => {
        if (!hasAction(identity, 'cpo.governance.manage')) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role cannot reset quarantined tickets.');
        }
        const upd = await tx.query<{ store_id: string | null; version: number }>(
          `UPDATE tvastar.cpo_ticket
              SET triage_state_code = $2::smallint, classify_failure_count = 0,
                  triage_state_at = now(), version = version + 1
            WHERE id = $1::bigint AND triage_state_code = $3::smallint
            RETURNING store_id::text AS store_id, version`,
          [ticketId, TRIAGE_PENDING_AI, TRIAGE_QUARANTINED],
        );
        const row = upd.rows[0];
        if (!row) throw new AppError('NOT_FOUND', 'Quarantined ticket not found.');
        const auditId = await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          storeId: row.store_id,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_OSTICKET_CONTROL,
          subjectTable: 'cpo_ticket',
          subjectId: ticketId,
          fromCode: TRIAGE_QUARANTINED,
          toCode: TRIAGE_PENDING_AI,
          delta: { meta: { classify_failure_count: 0 } },
        });
        return {
          data: { ticket_id: ticketId, triage_state_code: TRIAGE_PENDING_AI, version: row.version },
          receipt: makeWriteReceipt(auditId, row.version),
        };
      },
    );
  });

  // 5. POST /api/v1/admin/cpo/stores/:storeId/confirm-site-kind (conflict / unconfirmed Hub 4740)
  app.post('/api/v1/admin/cpo/stores/:storeId/confirm-site-kind', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(z.object({ storeId: BigIntIdSchema }), req.params);
    const body = parseStrict(ConfirmSiteKindBodySchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/admin/cpo/stores/${storeId}/confirm-site-kind`,
        parsedBody: body,
      },
      async (tx, identity) => {
        if (!hasAction(identity, 'cpo.governance.manage')) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role cannot confirm a store site kind.');
        }
        const upd = await tx.query<{ version: number }>(
          `UPDATE tvastar.store
              SET site_kind_code = $2::smallint,
                  site_kind_has_conflict = false,
                  site_kind_confirmed_by = $3::bigint,
                  site_kind_confirmed_at = now(),
                  site_kind_conflict_rationale = $4::text,
                  version = version + 1
            WHERE id = $1::bigint AND version = $5::int
            RETURNING version`,
          [storeId, body.site_kind_code, identity.userId, body.conflict_rationale, body.expected_version],
        );
        const row = upd.rows[0];
        if (!row) throw new AppError('VERSION_CONFLICT', 'Store version changed or the store was not found.', {
          details: {
            conflict: {
              current_version: body.expected_version,
              current_status_code: 0,
              current_status_alias: null,
              updated_at_utc: null,
              updated_by_name: null,
            },
          },
        });
        const auditId = await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          storeId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: AUDIT_EVENT_OSTICKET_CONTROL,
          subjectTable: 'store',
          subjectId: storeId,
          toCode: body.site_kind_code,
          delta: { meta: { site_kind_confirmed: true, rationale_recorded: true } },
        });
        return {
          data: { store_id: storeId, site_kind_code: body.site_kind_code, version: row.version },
          receipt: makeWriteReceipt(auditId, row.version),
        };
      },
    );
  });

  // 6..12. Zero-Admin osTicket Studio (S16 s_cpo_osticket_studio -> tvastar-control.php)

  async function invokeStudioAction(
    identity: NormalizedIdentity,
    actionName: string,
    mode: 'preview' | 'apply',
    idempotencyKey: string,
    payload: Record<string, unknown>,
    rolledBackFromRunId: string | null,
  ): Promise<StudioRunResult> {
    if (!hasScreen(identity, 's_cpo_osticket_studio') || !hasAction(identity, 'cpo.osticket.studio')) {
      throw new AppError('FORBIDDEN_ROLE', 'Access to the osTicket Studio requires cpo.osticket.studio.');
    }
    const scope = toRlsScope(identity);

    // Replay: a repeated idempotency key returns the stored run and never re-calls the bridge.
    const prior = await withRlsTx(deps.pool, scope, async (tx) => {
      const res = await tx.query<{
        id: string;
        status_code: number;
        diff_summary_json: Record<string, unknown>;
        after_snapshot_json: Record<string, unknown>;
      }>(
        `SELECT id::text AS id, status_code, diff_summary_json, after_snapshot_json
           FROM tvastar.cpo_osticket_sync_run WHERE idempotency_key = $1::uuid`,
        [idempotencyKey],
      );
      return res.rows[0] ?? null;
    });
    if (prior) {
      return {
        receipt_id: prior.id,
        run_id: prior.id,
        status_code: prior.status_code,
        replayed: true,
        diff_summary_json: prior.diff_summary_json,
        after_snapshot_json: prior.after_snapshot_json,
      };
    }

    const baseUrl = process.env.OSTICKET_URL ?? '';
    const apiKey = process.env.OSTICKET_API_KEY ?? '';
    const bridgeSecret = process.env.TVASTAR_BRIDGE_SECRET ?? '';
    if (baseUrl === '' || apiKey === '' || bridgeSecret === '') {
      throw new AppError('DEPENDENCY_UNAVAILABLE', 'osTicket control-plane credentials are not configured.');
    }
    const bridgeUrl = `${baseUrl.replace(/\/$/, '')}/api/tvastar-control.php`;

    const rawBody = JSON.stringify({ action: actionName, mode, idempotency_key: idempotencyKey, payload });
    const tsSec = String(Math.floor(Date.now() / 1000));
    let bridgeJson: BridgeResponse = {};
    let runStatus: number =
      mode === 'preview' ? RUN_PREVIEW : rolledBackFromRunId !== null ? RUN_ROLLED_BACK : RUN_APPLIED;
    let errText: string | null = null;

    try {
      const resp = await fetch(bridgeUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'x-tvastar-timestamp': tsSec,
          'x-tvastar-signature': signOsticketBridgePayload(rawBody, tsSec, bridgeSecret),
          'idempotency-key': idempotencyKey,
        },
        body: rawBody,
        signal: AbortSignal.timeout(15_000),
      });
      bridgeJson = (await resp.json()) as BridgeResponse;
      if (!resp.ok || bridgeJson.ok !== true) {
        runStatus = RUN_FAILED;
        errText = bridgeJson.error ?? `HTTP ${resp.status}`;
      }
    } catch (err) {
      runStatus = RUN_FAILED;
      errText = err instanceof Error ? err.message : String(err);
    }

    // The ledger row is committed even for failed (3890) runs; the error is raised after commit.
    const stored = await withRlsTx(deps.pool, scope, async (tx) => {
      const ins = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.cpo_osticket_sync_run (
           idempotency_key, action_name, actor_user_id, status_code,
           request_payload_json, before_snapshot_json, after_snapshot_json,
           diff_summary_json, rolled_back_from_run_id, error_text
         ) VALUES ($1::uuid, $2::text, $3::bigint, $4::smallint, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::bigint, $10::text)
         RETURNING id::text AS id`,
        [
          idempotencyKey,
          actionName,
          identity.userId,
          runStatus,
          JSON.stringify(payload),
          JSON.stringify(bridgeJson.before_snapshot ?? {}),
          JSON.stringify(bridgeJson.after_snapshot ?? {}),
          JSON.stringify(bridgeJson.diff_summary ?? {}),
          rolledBackFromRunId,
          errText,
        ],
      );
      const runId = ins.rows[0]!.id;
      const auditId = await recordAuditEvent(tx, {
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: AUDIT_EVENT_OSTICKET_CONTROL,
        subjectTable: 'cpo_osticket_sync_run',
        subjectId: runId,
        toCode: runStatus,
        delta: { meta: { studio_op: actionName, mode, rolled_back_from_run_id: rolledBackFromRunId } },
      });
      return { runId, auditId };
    });

    if (runStatus === RUN_FAILED) {
      throw new AppError('DEPENDENCY_UNAVAILABLE', 'The osTicket control-plane call failed; the run was recorded as failed (3890).');
    }
    return {
      receipt_id: stored.auditId,
      run_id: stored.runId,
      status_code: runStatus,
      replayed: false,
      diff_summary_json: bridgeJson.diff_summary ?? {},
      after_snapshot_json: bridgeJson.after_snapshot ?? {},
    };
  }

  app.get('/api/v1/admin/cpo/osticket/introspect', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    if (!hasScreen(identity, 's_cpo_osticket_studio')) {
      throw new AppError('FORBIDDEN_ROLE', 'Access to the osTicket Studio requires s_cpo_osticket_studio.');
    }
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const runs = await tx.query(
        `SELECT id::text AS run_id, action_name, status_code, diff_summary_json,
                rolled_back_from_run_id::text AS rolled_back_from_run_id, created_at
           FROM tvastar.cpo_osticket_sync_run ORDER BY id DESC LIMIT 25`,
      );
      const formFields = await tx.query(
        `SELECT id::text AS id, ost_form_id, ost_field_id, variable_name, label_text, ost_field_type,
                visibility_preset_code, flags_int, sort_order
           FROM tvastar.osticket_form_field_map ORDER BY ost_form_id ASC, sort_order ASC`,
      );
      return { runs: runs.rows, form_fields: formFields.rows };
    });
    return replySuccess(req, reply, data);
  });

  for (const [routeSuffix, actionName] of [
    ['sync-lists-and-stores', 'sync_lists_and_stores'],
    ['sync-form-schema', 'sync_form_schema'],
    ['sync-sla-and-topics', 'sync_sla_and_topics'],
    ['sync-filters', 'sync_filters'],
    ['update-settings', 'update_settings'],
  ] as const) {
    app.post(`/api/v1/admin/cpo/osticket/${routeSuffix}`, { preHandler }, async (req, reply) => {
      const body = parseStrict(StudioActionBodySchema, req.body ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const res = await invokeStudioAction(identity, actionName, body.mode, body.idempotency_key, body.payload, null);
      return replyStudio(req, reply, res);
    });
  }

  app.post('/api/v1/admin/cpo/osticket/runs/:runId/rollback', { preHandler }, async (req, reply) => {
    const { runId } = parseStrict(z.object({ runId: BigIntIdSchema }), req.params);
    const { idempotency_key: idempotencyKey } = parseStrict(RollbackBodySchema, req.body ?? {});
    const identity = await resolveRequestIdentity(req, deps);
    if (!hasScreen(identity, 's_cpo_osticket_studio') || !hasAction(identity, 'cpo.osticket.studio')) {
      throw new AppError('FORBIDDEN_ROLE', 'Access to the osTicket Studio requires cpo.osticket.studio.');
    }
    const prior = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const r = await tx.query<{
        action_name: string;
        before_snapshot_json: Record<string, unknown>;
        status_code: number;
      }>(
        `SELECT action_name, before_snapshot_json, status_code
           FROM tvastar.cpo_osticket_sync_run WHERE id = $1::bigint`,
        [runId],
      );
      return r.rows[0];
    });
    if (!prior) throw new AppError('NOT_FOUND', 'osTicket control-plane run not found.');
    if (prior.status_code !== RUN_APPLIED) {
      throw new AppError('ILLEGAL_TRANSITION', 'Only an applied (3870) osTicket control-plane run can be rolled back.', {
        details: {
          conflict: {
            current_version: 1,
            current_status_code: prior.status_code,
            current_status_alias: null,
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
      });
    }
    const res = await invokeStudioAction(
      identity,
      prior.action_name,
      'apply',
      idempotencyKey,
      { restore_snapshot: prior.before_snapshot_json },
      runId,
    );
    return replyStudio(req, reply, res);
  });

  function replyStudio(
    req: Parameters<typeof replyWrite>[0],
    reply: Parameters<typeof replyWrite>[1],
    res: StudioRunResult,
  ): unknown {
    const { receipt_id: receiptId, ...data } = res;
    return replyWrite(req, reply, data, makeWriteReceipt(receiptId, 1));
  }
}
