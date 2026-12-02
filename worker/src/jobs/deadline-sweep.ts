// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/jobs/deadline-sweep.ts
// Release 1 clock & lifecycle sweep jobs:
// - Job 01: task_sla_and_escalation_sweep (lock 1001, 8310->8320, DM-W460 hierarchy, DM-W314 OOO, DM-W213 money-limit)
// - Job 02: no_limit_three_day_reminder (lock 1002, DM-W356, DM-W372)
// - Job 03: ch3_late_po_upload_sweep (lock 1003, 3.6 3d late-PO sweep, DM-W430)
// - Job 11: store_undo_window_finaliser (lock 1011, 1d 1008/1009 undo-window finaliser, DM-W420, DM-W438)
// - Job 24: ch5_golive_date_promote (lock 1024, 5102->5104 go-live promotion + Section K auto-close, DM-W133)
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §2.4, §2.5, §4.1-§4.3, §4.11, §4.24.

import {
  FM_VISIT_STATUS,
  GO_LIVE_STATUS,
  LICENCE_STATUS,
  NOTIFICATION_CHANNEL,
  ROLE_CODE,
  SNAG_SOURCE_KIND,
  SNAG_STATUS,
  STORE_STATUS,
  TASK_STATUS,
  UNFIT_RECOVERY_STATUS,
  UPKEEP_EVENT_STATUS,
  diffCalendarDays,
  evaluateUndoWindow,
  indiaDateFromInstant,
  resolveClusterStoreManagerRecipients,
  resolveEscalationTargets,
  resolveOooTaskOwner,
  resolveRetailHeadRecipients,
  type IsoDate,
  type NamedEscalationRecipient,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  loadRolePolicies,
  recordAuditEvent,
  withWorkerTx,
  type Queryable,
} from '@tvastar/db';
import {
  JOB_LOCK_IDS,
  type JobExecutionContext,
  type RegisteredJobDefinition,
} from '../job-runner.js';
import { NOTICE_KIND_CODE, enqueueOutboxNotification } from './outbox-dispatch.js';

export const AUDIT_EVENT_TYPE_SLA_ESCALATED = 9921 as const;
export const AUDIT_EVENT_TYPE_GOLIVE = 9958 as const;
export const AUDIT_EVENT_TYPE_STORE_CANCELLED = 9990 as const;
export const AUDIT_EVENT_TYPE_STORE_CLOSED = 9991 as const;
export const AUDIT_EVENT_TYPE_OOO_DELEGATION = 9992 as const;

// ---------------------------------------------------------------------------
// Shared DB-driven hierarchy & role recipient resolvers (DM-W459, DM-W460)
// ---------------------------------------------------------------------------

interface ActiveUserGrantRow {
  readonly user_id: string;
  readonly role_code: number;
  readonly zone_id: string | null;
  readonly city_id: string | null;
  readonly cluster_id: string | null;
  readonly active: boolean;
  readonly is_outside: boolean;
}

async function resolveActiveRoleRecipients(
  tx: Queryable,
  roleCodes: readonly number[],
  storeGeo?: { readonly cityId: number; readonly zoneId: number | null },
): Promise<NamedEscalationRecipient[]> {
  if (roleCodes.length === 0) return [];
  const policies = await loadRolePolicies(tx);
  const activeRoleCodes = roleCodes.filter((code) => policies.has(code));
  if (activeRoleCodes.length === 0) return [];

  const grantsRes = await tx.query<ActiveUserGrantRow>(
    `SELECT u.id::text AS user_id,
            urg.role_code,
            urg.zone_id::text AS zone_id,
            urg.city_id::text AS city_id,
            urg.cluster_id::text AS cluster_id,
            u.active,
            u.is_outside
       FROM tvastar.user_role_grant urg
       JOIN tvastar.app_user u ON u.id = urg.user_id
      WHERE urg.role_code = ANY($1::smallint[])
        AND urg.revoked_at IS NULL
        AND u.active = true`,
    [activeRoleCodes],
  );

  const recipients: NamedEscalationRecipient[] = [];

  if (activeRoleCodes.includes(ROLE_CODE.RETAIL_HEAD) && storeGeo) {
    const rhIds = resolveRetailHeadRecipients(
      storeGeo,
      grantsRes.rows
        .filter((r) => Number(r.role_code) === ROLE_CODE.RETAIL_HEAD)
        .map((r) => ({
          userId: Number(r.user_id),
          roleCode: Number(r.role_code),
          zoneId: r.zone_id !== null ? Number(r.zone_id) : null,
          cityId: r.city_id !== null ? Number(r.city_id) : null,
          clusterId: r.cluster_id !== null ? Number(r.cluster_id) : null,
          revokedAt: null,
          userActive: r.active,
          isOutside: r.is_outside,
        })),
    );
    for (const userId of rhIds) {
      recipients.push({ userId, roleCode: ROLE_CODE.RETAIL_HEAD, active: true });
    }
  }

  for (const row of grantsRes.rows) {
    const code = Number(row.role_code);
    if (code === ROLE_CODE.RETAIL_HEAD && storeGeo) continue;
    if (row.is_outside) continue;

    // For city-scoped grants (e.g. City Head 9004 / City FM 9012), honour city/zone scoping when storeGeo is provided.
    if (storeGeo && (row.city_id !== null || row.zone_id !== null)) {
      const cityMatches = row.city_id !== null && Number(row.city_id) === storeGeo.cityId;
      const zoneMatches =
        row.city_id === null &&
        row.zone_id !== null &&
        storeGeo.zoneId !== null &&
        Number(row.zone_id) === storeGeo.zoneId;
      if (!cityMatches && !zoneMatches) continue;
    }

    recipients.push({ userId: Number(row.user_id), roleCode: code, active: true });
  }

  return recipients;
}

async function resolveStoreManagerUsers(
  tx: Queryable,
  storeId: string,
  clusterId: string | null,
): Promise<readonly number[]> {
  const assignRes = await tx.query<{
    store_id: string;
    user_id: string;
    role_code: number;
    active: boolean;
  }>(
    `SELECT usa.store_id::text AS store_id,
            usa.user_id::text AS user_id,
            usa.role_code,
            u.active
       FROM tvastar.user_store_assignment usa
       JOIN tvastar.app_user u ON u.id = usa.user_id
      WHERE usa.store_id = $1::bigint
        AND usa.role_code = $2::smallint
        AND usa.revoked_at IS NULL`,
    [storeId, ROLE_CODE.STORE_MANAGER],
  );

  let clusterRec: {
    id: number;
    active: boolean;
    storeManagerUserId: number | null;
    storeManagerActive: boolean;
  } | null = null;
  let clusterGrants: Array<{
    userId: number;
    roleCode: number;
    clusterId: number | null;
    revokedAt: null;
    userActive: boolean;
  }> = [];

  if (clusterId !== null) {
    const clRes = await tx.query<{
      id: string;
      active: boolean;
      store_manager_user_id: string | null;
      sm_active: boolean | null;
    }>(
      `SELECT cl.id::text AS id,
              cl.active,
              cl.store_manager_user_id::text AS store_manager_user_id,
              u.active AS sm_active
         FROM tvastar.cluster cl
         LEFT JOIN tvastar.app_user u ON u.id = cl.store_manager_user_id
        WHERE cl.id = $1::bigint`,
      [clusterId],
    );
    const cl = clRes.rows[0];
    if (cl) {
      clusterRec = {
        id: Number(cl.id),
        active: cl.active,
        storeManagerUserId:
          cl.store_manager_user_id !== null ? Number(cl.store_manager_user_id) : null,
        storeManagerActive: cl.sm_active ?? false,
      };
    }

    const cgRes = await tx.query<{ user_id: string; role_code: number; active: boolean }>(
      `SELECT urg.user_id::text AS user_id, urg.role_code, u.active
         FROM tvastar.user_role_grant urg
         JOIN tvastar.app_user u ON u.id = urg.user_id
        WHERE urg.role_code = $1::smallint
          AND urg.cluster_id = $2::bigint
          AND urg.revoked_at IS NULL`,
      [ROLE_CODE.STORE_MANAGER, clusterId],
    );
    clusterGrants = cgRes.rows.map((r) => ({
      userId: Number(r.user_id),
      roleCode: Number(r.role_code),
      clusterId: Number(clusterId),
      revokedAt: null,
      userActive: r.active,
    }));
  }

  return resolveClusterStoreManagerRecipients({
    storeId: Number(storeId),
    clusterId: clusterId !== null ? Number(clusterId) : null,
    cluster: clusterRec,
    storeAssignments: assignRes.rows.map((r) => ({
      storeId: Number(r.store_id),
      userId: Number(r.user_id),
      roleCode: Number(r.role_code),
      revokedAt: null,
      userActive: r.active,
    })),
    clusterGrants,
  }).userIds;
}

function toIsoDateOrNull(val: Date | string | null): IsoDate | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10) as IsoDate;
  }
  return val.slice(0, 10) as IsoDate;
}

// ---------------------------------------------------------------------------
// Job 01: task_sla_and_escalation_sweep (lock 1001, commercial: false)
// ---------------------------------------------------------------------------

export interface TaskSlaSweepSummary {
  readonly oooReturned: number;
  readonly oooRouted: number;
  readonly preRemindersSent: number;
  readonly breachedToOverdue: number;
  readonly dailyOverdueReminders: number;
}

interface BreachedTaskRow {
  readonly id: string;
  readonly store_id: string | null;
  readonly store_code: string | null;
  readonly step_key: string;
  readonly cycle_no: number;
  readonly status_code: number;
  readonly owner_user_id: string;
  readonly original_owner_user_id: string;
  readonly escalation_manager_id: string | null;
  readonly due_at: Date | string;
  readonly escalated_at: Date | string | null;
  readonly last_reminded_at: Date | string | null;
  readonly target_screen_id: string;
  readonly is_money_limit_approval: boolean;
  readonly waits_if_ooo: boolean;
  readonly is_outside: boolean;
  readonly reporting_manager_id: string | null;
  readonly ooo_until: Date | string | null;
  readonly owner_active: boolean;
  readonly city_id: string | null;
  readonly zone_id: string | null;
  readonly cluster_id: string | null;
  readonly pm_user_id: string | null;
}

async function resolveNamedEscalationForStep(
  tx: Queryable,
  row: BreachedTaskRow,
): Promise<NamedEscalationRecipient[]> {
  const storeGeo =
    row.city_id !== null
      ? {
          cityId: Number(row.city_id),
          zoneId: row.zone_id !== null ? Number(row.zone_id) : null,
        }
      : undefined;

  switch (row.step_key) {
    case '1.5.esc':
      return resolveActiveRoleRecipients(tx, [ROLE_CODE.CPO, ROLE_CODE.VP_RETAIL], storeGeo);
    case '1.7.refused':
    case '2.A':
      return resolveActiveRoleRecipients(tx, [ROLE_CODE.RETAIL_HEAD], storeGeo);
    case '2.C': {
      const roles = await resolveActiveRoleRecipients(
        tx,
        [ROLE_CODE.PROCUREMENT_HEAD, ROLE_CODE.PROJECT_HEAD],
        storeGeo,
      );
      if (row.pm_user_id !== null) {
        roles.push({ userId: Number(row.pm_user_id), roleCode: ROLE_CODE.PM, active: true });
      }
      return roles;
    }
    case '3.6':
      return resolveActiveRoleRecipients(
        tx,
        [ROLE_CODE.PROCUREMENT_HEAD, ROLE_CODE.PROJECT_HEAD, ROLE_CODE.CPO],
        storeGeo,
      );
    case '6.C':
    case '6.D':
      return resolveActiveRoleRecipients(tx, [ROLE_CODE.PROJECT_HEAD], storeGeo);
    case '6.I': {
      // DM-W434: escalate to city_fm reporting manager + central_fm; NEVER transfer handover_document custodian.
      const centralFm = await resolveActiveRoleRecipients(tx, [ROLE_CODE.CENTRAL_FM], storeGeo);
      if (row.reporting_manager_id !== null) {
        const mgrRes = await tx.query<{ id: string; active: boolean }>(
          'SELECT id::text AS id, active FROM tvastar.app_user WHERE id = $1::bigint',
          [row.reporting_manager_id],
        );
        const mgr = mgrRes.rows[0];
        if (mgr?.active) {
          centralFm.unshift({
            userId: Number(mgr.id),
            roleCode: ROLE_CODE.CITY_FM,
            active: true,
          });
        }
      }
      return centralFm;
    }
    default:
      return [];
  }
}


/**
 * Mirror of api `recomputeStoreBoardHealth` (store-spine-service.ts): same SQL, `storeId = null` sweeps every live store.
 */
export async function recomputeStoreBoardHealth(tx: Queryable, storeId: string | null, now: Date): Promise<number> {
  const res = await tx.query(
    `WITH calc AS (
       SELECT s.id,
              CASE
                WHEN EXISTS (SELECT 1 FROM tvastar.hard_blocker hb
                              WHERE hb.store_id = s.id AND hb.status_code IN (1510, 1530))
                  OR EXISTS (SELECT 1 FROM tvastar.task t
                              WHERE t.store_id = s.id AND t.status_code IN (8310, 8320)
                                AND NOT t.no_limit AND t.due_at IS NOT NULL
                                AND t.due_at <= $2::timestamptz - interval '3 days')
                  OR EXISTS (SELECT 1 FROM tvastar.quality_check_correction qc
                               JOIN tvastar.quality_stage qs ON qs.id = qc.quality_stage_id
                              WHERE qc.store_id = s.id AND qc.status_code IN (4510, 4540)
                                AND qs.due_at IS NOT NULL AND qs.due_at < $2::timestamptz)
                  THEN 8003
                WHEN EXISTS (SELECT 1 FROM tvastar.task t
                              WHERE t.store_id = s.id AND t.status_code IN (8310, 8320)
                                AND NOT t.no_limit AND t.due_at IS NOT NULL
                                AND t.due_at < $2::timestamptz)
                  THEN 8002
                ELSE 8001
              END AS code
         FROM tvastar.store s
        WHERE ($1::bigint IS NULL OR s.id = $1::bigint)
          AND s.status_code NOT IN (1006, 1008, 1009)
          AND s.board_health_code <> 8004
     )
     UPDATE tvastar.store s
        SET board_health_code = c.code
       FROM calc c
      WHERE s.id = c.id AND s.board_health_code IS DISTINCT FROM c.code`,
    [storeId, now.toISOString()],
  );
  return res.rowCount ?? 0;
}

export async function runTaskSlaSweep(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string },
): Promise<TaskSlaSweepSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  let oooReturned = 0;
  let oooRouted = 0;
  let preRemindersSent = 0;
  let breachedToOverdue = 0;
  let dailyOverdueReminders = 0;

  // 1. OOO return handback (DM-W4)
  const oooReturnCandidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      store_id: string | null;
      owner_user_id: string;
      original_owner_user_id: string;
      step_key: string;
    }>(
      `SELECT t.id::text AS id,
              t.store_id::text AS store_id,
              t.owner_user_id::text AS owner_user_id,
              t.original_owner_user_id::text AS original_owner_user_id,
              t.step_key
         FROM tvastar.task t
         JOIN tvastar.app_user orig ON orig.id = t.original_owner_user_id
        WHERE t.status_code IN (8310, 8320)
          AND t.original_owner_user_id IS NOT NULL
          AND t.owner_user_id <> t.original_owner_user_id
          AND orig.active = true
          AND (orig.ooo_until IS NULL OR orig.ooo_until < ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date)
        ORDER BY t.id ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of oooReturnCandidates) {
    await ctx.runItem(`ooo_return:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const upd = await tx.query<{ id: string }>(
          `UPDATE tvastar.task
              SET owner_user_id = original_owner_user_id,
                  version       = version + 1
            WHERE id = $1::bigint
              AND status_code IN (8310, 8320)
              AND owner_user_id <> original_owner_user_id
           RETURNING id::text AS id`,
          [row.id],
        );
        if (upd.rows.length > 0) {
          await recordAuditEvent(tx, {
            storeId: row.store_id,
            actorUserId: null,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_OOO_DELEGATION,
            subjectTable: 'task',
            subjectId: row.id,
            delta: {
              before: { owner_user_id: row.owner_user_id },
              after: { owner_user_id: row.original_owner_user_id },
              reason_code: 'ooo_returned_to_original_owner',
              meta: { step_key: row.step_key },
            },
            effectiveAt: ctx.nowUtc,
          });
          oooReturned += 1;
        }
      });
    });
  }

  // 2. Active OOO routing pass (DM-W4, DM-W213 money-limit guard, DM-W314 away-manager stop)
  const oooRouteCandidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      store_id: string | null;
      step_key: string;
      owner_user_id: string;
      is_money_limit_approval: boolean;
      waits_if_ooo: boolean;
      reporting_manager_id: string | null;
      ooo_until: Date | string | null;
      owner_active: boolean;
      mgr_ooo_until: Date | string | null;
      mgr_active: boolean | null;
    }>(
      `SELECT t.id::text AS id,
              t.store_id::text AS store_id,
              t.step_key,
              t.owner_user_id::text AS owner_user_id,
              t.is_money_limit_approval,
              t.waits_if_ooo,
              u.reporting_manager_id::text AS reporting_manager_id,
              u.ooo_until,
              u.active AS owner_active,
              mgr.ooo_until AS mgr_ooo_until,
              mgr.active AS mgr_active
         FROM tvastar.task t
         JOIN tvastar.app_user u ON u.id = t.owner_user_id
         LEFT JOIN tvastar.app_user mgr ON mgr.id = u.reporting_manager_id
        WHERE t.status_code IN (8310, 8320)
          AND t.owner_user_id = t.original_owner_user_id
          AND u.ooo_until IS NOT NULL
          AND u.ooo_until >= ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
        ORDER BY t.id ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of oooRouteCandidates) {
    const resolution = resolveOooTaskOwner({
      ownerUser: {
        id: Number(row.owner_user_id),
        reportingManagerId:
          row.reporting_manager_id !== null ? Number(row.reporting_manager_id) : null,
        oooUntil: toIsoDateOrNull(row.ooo_until),
        active: row.owner_active,
      },
      reportingManager:
        row.reporting_manager_id !== null
          ? {
              id: Number(row.reporting_manager_id),
              oooUntil: toIsoDateOrNull(row.mgr_ooo_until),
              active: row.mgr_active === true,
            }
          : null,
      isMoneyLimitApproval: row.is_money_limit_approval,
      waitsIfOoo: row.waits_if_ooo,
      todayIst,
    });

    // DM-W213: money-limit approval never reassigns owner_user_id; DM-W314 stops on away/unset manager.
    if (!resolution.routedToManager || String(resolution.effectiveOwnerUserId) === row.owner_user_id) {
      continue;
    }

    await ctx.runItem(`ooo_route:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const upd = await tx.query<{ id: string }>(
          `UPDATE tvastar.task
              SET owner_user_id = $2::bigint,
                  version       = version + 1
            WHERE id = $1::bigint
              AND status_code IN (8310, 8320)
              AND is_money_limit_approval = false
              AND owner_user_id = original_owner_user_id
           RETURNING id::text AS id`,
          [row.id, String(resolution.effectiveOwnerUserId)],
        );
        if (upd.rows.length > 0) {
          await recordAuditEvent(tx, {
            storeId: row.store_id,
            actorUserId: null,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_OOO_DELEGATION,
            subjectTable: 'task',
            subjectId: row.id,
            delta: {
              before: { owner_user_id: row.owner_user_id },
              after: { owner_user_id: String(resolution.effectiveOwnerUserId) },
              reason_code: 'ooo_routed_to_reporting_manager',
              meta: { step_key: row.step_key },
            },
            effectiveAt: ctx.nowUtc,
          });
          oooRouted += 1;
        }
      });
    });
  }

  // 3. Pre-limit Day-5 PM reminder for 6.C / 6.D (DM-W14, G-ch6-05)
  const pre5Rows = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      store_id: string;
      store_code: string | null;
      step_key: string;
      cycle_no: number;
      owner_user_id: string;
      target_screen_id: string;
    }>(
      `SELECT t.id::text AS id,
              t.store_id::text AS store_id,
              s.store_code,
              t.step_key,
              t.cycle_no,
              t.owner_user_id::text AS owner_user_id,
              t.target_screen_id
         FROM tvastar.task t
         JOIN tvastar.store s ON s.id = t.store_id
        WHERE t.status_code = 8310
          AND t.step_key IN ('6.C', '6.D')
          AND s.status_code NOT IN (1006, 1008, 1009)
          AND (($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date) = 5
        ORDER BY t.id ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of pre5Rows) {
    await ctx.runItem(`pre5:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const inserted = await enqueueOutboxNotification(
          tx,
          {
            dedupeKey: `pre5:${row.store_id}:${row.step_key}:${row.cycle_no}:day5:${todayIst}:${row.owner_user_id}:${NOTIFICATION_CHANNEL.SLACK}`,
            taskId: row.id,
            storeId: row.store_id,
            recipientUserId: row.owner_user_id,
            channelCode: NOTIFICATION_CHANNEL.SLACK,
            noticeKindCode: NOTICE_KIND_CODE.TASK_OR_REMINDER,
            stepKey: row.step_key,
            targetScreenId: row.target_screen_id,
            payload: {
              schemaVersion: 1,
              templateKey: 'task_pre5',
              storeId: Number(row.store_id),
              storeCode: row.store_code,
              stepKey: row.step_key,
              title: `Day 5 reminder for Step ${row.step_key}`,
              bodyLines: [`Step ${row.step_key} reaches its 7-day limit in 2 calendar days.`],
              deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/${row.target_screen_id}`,
              stageLine: null,
            },
            nextRetryAt: ctx.nowUtc,
          },
          options.appBaseUrl,
        );
        if (inserted !== null) preRemindersSent += 1;
      });
    });
  }

  // 4. Breached limited tasks (8310 -> 8320 + daily reminders for existing 8320)
  const breachedRows = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<BreachedTaskRow>(
      `SELECT t.id::text AS id,
              t.store_id::text AS store_id,
              s.store_code,
              t.step_key,
              t.cycle_no,
              t.status_code,
              t.owner_user_id::text AS owner_user_id,
              t.original_owner_user_id::text AS original_owner_user_id,
              t.escalation_manager_id::text AS escalation_manager_id,
              t.due_at,
              t.escalated_at,
              t.last_reminded_at,
              t.target_screen_id,
              t.is_money_limit_approval,
              t.waits_if_ooo,
              u.is_outside,
              u.reporting_manager_id::text AS reporting_manager_id,
              u.ooo_until,
              u.active AS owner_active,
              s.city_id::text AS city_id,
              c.zone_id::text AS zone_id,
              s.cluster_id::text AS cluster_id,
              s.pm_user_id::text AS pm_user_id
         FROM tvastar.task t
         JOIN tvastar.app_user u ON u.id = t.owner_user_id
         LEFT JOIN tvastar.store s ON s.id = t.store_id
         LEFT JOIN tvastar.city c ON c.id = s.city_id
        WHERE t.status_code IN (8310, 8320)
          AND t.no_limit = false
          AND t.due_at IS NOT NULL
          AND t.due_at < $1::timestamptz
          AND t.step_key NOT IN ('7.A', '7.B', '7.C', '7.D', '7.E', '7.F', '7.I')
          AND (t.store_id IS NULL OR s.status_code NOT IN (1006, 1008, 1009))
        ORDER BY t.due_at ASC, t.id ASC
        LIMIT 500`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of breachedRows) {
    await ctx.runItem(`task_sla:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const lockRes = await tx.query<{
          status_code: number;
          last_reminded_at: Date | string | null;
        }>(
          'SELECT status_code, last_reminded_at FROM tvastar.task WHERE id = $1::bigint FOR UPDATE',
          [row.id],
        );
        const locked = lockRes.rows[0];
        if (!locked || (locked.status_code !== TASK_STATUS.OPEN && locked.status_code !== TASK_STATUS.OVERDUE)) {
          return;
        }

        const ownerChannel = row.is_outside
          ? NOTIFICATION_CHANNEL.EXPO_PUSH
          : NOTIFICATION_CHANNEL.SLACK;
        const linkPath =
          row.store_id !== null
            ? `${options.appBaseUrl}/stores/${row.store_id}/${row.target_screen_id}`
            : `${options.appBaseUrl}/${row.target_screen_id}`;

        if (locked.status_code === TASK_STATUS.OPEN) {
          let reportingManager: { id: number; oooUntil: IsoDate | null; active: boolean } | null =
            null;
          if (row.reporting_manager_id !== null) {
            const mgrRes = await tx.query<{
              id: string;
              ooo_until: Date | string | null;
              active: boolean;
            }>(
              'SELECT id::text AS id, ooo_until, active FROM tvastar.app_user WHERE id = $1::bigint',
              [row.reporting_manager_id],
            );
            const mgr = mgrRes.rows[0];
            if (mgr) {
              reportingManager = {
                id: Number(mgr.id),
                oooUntil: toIsoDateOrNull(mgr.ooo_until),
                active: mgr.active,
              };
            }
          }

          const namedRecipients = await resolveNamedEscalationForStep(tx, row);
          const escalation = resolveEscalationTargets({
            stepKey: row.step_key,
            triggerKind: 'breach',
            noLimit: false,
            isMoneyLimitApproval: row.is_money_limit_approval,
            ownerUser: {
              id: Number(row.owner_user_id),
              reportingManagerId:
                row.reporting_manager_id !== null ? Number(row.reporting_manager_id) : null,
              oooUntil: toIsoDateOrNull(row.ooo_until),
              active: row.owner_active,
            },
            reportingManager,
            namedRecipients,
            todayIst,
          });

          const firstManagerId =
            escalation.targetUserIds.length > 0 ? String(escalation.targetUserIds[0]!) : null;

          await executeStateTransition(tx, {
            fromCode: TASK_STATUS.OPEN,
            toCode: TASK_STATUS.OVERDUE,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'task',
            subjectId: row.id,
            storeId: row.store_id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
            guardContext: { flags: { past_task_due_at: true } },
            delta: {
              before: { status_code: TASK_STATUS.OPEN },
              after: { status_code: TASK_STATUS.OVERDUE },
              reason_code: 'past_task_due_at',
              meta: { step_key: row.step_key },
            },
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.task
                    SET status_code           = $2::smallint,
                        escalated_at          = $3::timestamptz,
                        escalation_manager_id = $4::bigint,
                        last_reminded_at      = $3::timestamptz,
                        remind_count          = remind_count + 1,
                        version               = version + 1
                  WHERE id = $1::bigint`,
                [row.id, TASK_STATUS.OVERDUE, ctx.nowUtc.toISOString(), firstManagerId],
              );
            },
          });

          await recordAuditEvent(tx, {
            storeId: row.store_id,
            actorUserId: null,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_SLA_ESCALATED,
            subjectTable: 'task',
            subjectId: row.id,
            fromCode: TASK_STATUS.OPEN,
            toCode: TASK_STATUS.OVERDUE,
            delta: {
              reason_code: escalation.displayNote ?? 'task_sla_escalated',
              meta: {
                step_key: row.step_key,
                escalation_user_ids: escalation.targetUserIds.map(String),
                waits_on_away_or_blank_manager: escalation.waitsOnAwayOrBlankManager,
              },
            },
            effectiveAt: ctx.nowUtc,
          });

          // Notify task owner
          await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `sla:${row.store_id ?? '0'}:${row.id}:${row.step_key}:${row.cycle_no}:owner_overdue:${todayIst}:${row.owner_user_id}:${ownerChannel}`,
              taskId: row.id,
              storeId: row.store_id,
              recipientUserId: row.owner_user_id,
              channelCode: ownerChannel,
              noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
              stepKey: row.step_key,
              targetScreenId: row.target_screen_id,
              payload: {
                schemaVersion: 1,
                templateKey: 'task_breach',
                storeId: row.store_id !== null ? Number(row.store_id) : null,
                storeCode: row.store_code,
                stepKey: row.step_key,
                title: `Overdue action: Step ${row.step_key}`,
                bodyLines: [`Step ${row.step_key} is past its due limit.`],
                deepLinkUrl: linkPath,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );

          // Notify escalation targets (skipping owner if already notified as approver)
          for (const targetId of escalation.targetUserIds) {
            const targetStr = String(targetId);
            if (targetStr === row.owner_user_id) continue;
            await enqueueOutboxNotification(
              tx,
              {
                dedupeKey: `sla:${row.store_id ?? '0'}:${row.id}:${row.step_key}:${row.cycle_no}:escalation:${todayIst}:${targetStr}:${NOTIFICATION_CHANNEL.SLACK}`,
                taskId: row.id,
                storeId: row.store_id,
                recipientUserId: targetStr,
                channelCode: NOTIFICATION_CHANNEL.SLACK,
                noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
                stepKey: row.step_key,
                targetScreenId: row.target_screen_id,
                payload: {
                  schemaVersion: 1,
                  templateKey: 'task_escalation',
                  storeId: row.store_id !== null ? Number(row.store_id) : null,
                  storeCode: row.store_code,
                  stepKey: row.step_key,
                  title: `Escalation: Step ${row.step_key} overdue`,
                  bodyLines: [`Step ${row.step_key} exceeded its calendar-day limit and needs attention.`],
                  deepLinkUrl: linkPath,
                  stageLine: null,
                },
                nextRetryAt: ctx.nowUtc,
              },
              options.appBaseUrl,
            );
          }

          breachedToOverdue += 1;
          return;
        }

        // Already 8320 Overdue: send at most one daily overdue reminder per IST calendar day.
        const lastRemindedIst =
          locked.last_reminded_at !== null
            ? indiaDateFromInstant(locked.last_reminded_at)
            : null;
        if (lastRemindedIst !== null && diffCalendarDays(lastRemindedIst, todayIst) <= 0) {
          return;
        }

        await tx.query(
          `UPDATE tvastar.task
              SET last_reminded_at = $2::timestamptz,
                  remind_count     = remind_count + 1,
                  version          = version + 1
            WHERE id = $1::bigint`,
          [row.id, ctx.nowUtc.toISOString()],
        );

        await enqueueOutboxNotification(
          tx,
          {
            dedupeKey: `sla:${row.store_id ?? '0'}:${row.id}:${row.step_key}:${row.cycle_no}:owner_overdue:${todayIst}:${row.owner_user_id}:${ownerChannel}`,
            taskId: row.id,
            storeId: row.store_id,
            recipientUserId: row.owner_user_id,
            channelCode: ownerChannel,
            noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
            stepKey: row.step_key,
            targetScreenId: row.target_screen_id,
            payload: {
              schemaVersion: 1,
              templateKey: 'task_breach',
              storeId: row.store_id !== null ? Number(row.store_id) : null,
              storeCode: row.store_code,
              stepKey: row.step_key,
              title: `Daily reminder: Step ${row.step_key} still overdue`,
              bodyLines: [`Step ${row.step_key} remains open past its deadline.`],
              deepLinkUrl: linkPath,
              stageLine: null,
            },
            nextRetryAt: ctx.nowUtc,
          },
          options.appBaseUrl,
        );
        dailyOverdueReminders += 1;
      });
    });
  }

  await ctx.runItem('board_health_recompute', async () => {
    await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
      await recomputeStoreBoardHealth(tx, null, ctx.nowUtc);
    });
  });

  return {
    oooReturned,
    oooRouted,
    preRemindersSent,
    breachedToOverdue,
    dailyOverdueReminders,
  };
}

export function createTaskSlaSweepJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<TaskSlaSweepSummary> {
  return {
    jobName: 'task_sla_and_escalation_sweep',
    lockId: JOB_LOCK_IDS.task_sla_and_escalation_sweep,
    maxRuntimeMs: 60_000,
    run: (ctx) => runTaskSlaSweep(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 02: no_limit_three_day_reminder (lock 1002, commercial: false)
// ---------------------------------------------------------------------------

export interface NoLimitReminderSummary {
  readonly reminded: number;
}

export async function runNoLimitThreeDayReminder(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string },
): Promise<NoLimitReminderSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  let reminded = 0;

  const candidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      store_id: string;
      store_code: string | null;
      step_key: string;
      cycle_no: number;
      owner_user_id: string;
      target_screen_id: string;
      is_outside: boolean;
    }>(
      `SELECT t.id::text AS id,
              t.store_id::text AS store_id,
              s.store_code,
              t.step_key,
              t.cycle_no,
              t.owner_user_id::text AS owner_user_id,
              t.target_screen_id,
              u.is_outside
         FROM tvastar.task t
         JOIN tvastar.app_user u ON u.id = t.owner_user_id
         JOIN tvastar.store s ON s.id = t.store_id
        WHERE t.status_code = 8310
          AND t.no_limit = true
          AND (
            (t.step_key IN ('1.5', '1.6', '5.7', '6.F', '7.H') AND s.status_code NOT IN (1006, 1008, 1009))
            OR (t.step_key = '7.close_assets' AND s.status_code = 1009)
          )
          AND (
            ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
            - (COALESCE(t.last_reminded_at, t.created_at) AT TIME ZONE 'Asia/Kolkata')::date
          ) >= COALESCE(t.reminder_every_days, 3)
        ORDER BY t.id ASC
        LIMIT 500`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of candidates) {
    await ctx.runItem(`nolimit:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const channelCode = row.is_outside
          ? NOTIFICATION_CHANNEL.EXPO_PUSH
          : NOTIFICATION_CHANNEL.SLACK;

        // Keep status_code = 8310 and escalated_at unchanged (never escalates, DM-W356 / DM-W372).
        await tx.query(
          `UPDATE tvastar.task
              SET last_reminded_at = $2::timestamptz,
                  remind_count     = remind_count + 1,
                  version          = version + 1
            WHERE id = $1::bigint
              AND status_code = 8310
              AND no_limit = true`,
          [row.id, ctx.nowUtc.toISOString()],
        );

        await recordAuditEvent(tx, {
          storeId: row.store_id,
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_SLA_ESCALATED,
          subjectTable: 'task',
          subjectId: row.id,
          delta: {
            reason_code: 'no_limit_three_day_reminder',
            meta: { step_key: row.step_key, status_code: TASK_STATUS.OPEN },
          },
          effectiveAt: ctx.nowUtc,
        });

        const inserted = await enqueueOutboxNotification(
          tx,
          {
            dedupeKey: `nolimit:${row.store_id}:${row.id}:${row.step_key}:${row.cycle_no}:remind3d:${todayIst}:${row.owner_user_id}:${channelCode}`,
            taskId: row.id,
            storeId: row.store_id,
            recipientUserId: row.owner_user_id,
            channelCode,
            noticeKindCode: NOTICE_KIND_CODE.TASK_OR_REMINDER,
            stepKey: row.step_key,
            targetScreenId: row.target_screen_id,
            payload: {
              schemaVersion: 1,
              templateKey: 'nolimit_remind',
              storeId: Number(row.store_id),
              storeCode: row.store_code,
              stepKey: row.step_key,
              title: `Open step check-in: Step ${row.step_key}`,
              bodyLines: [
                `Step ${row.step_key} is still open (no fixed limit; periodic check-in).`,
              ],
              deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/${row.target_screen_id}`,
              stageLine: null,
            },
            nextRetryAt: ctx.nowUtc,
          },
          options.appBaseUrl,
        );
        if (inserted !== null) reminded += 1;
      });
    });
  }

  return { reminded };
}

export function createNoLimitReminderJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<NoLimitReminderSummary> {
  return {
    jobName: 'no_limit_three_day_reminder',
    lockId: JOB_LOCK_IDS.no_limit_three_day_reminder,
    maxRuntimeMs: 60_000,
    run: (ctx) => runNoLimitThreeDayReminder(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 03: ch3_late_po_upload_sweep (lock 1003, commercial: true, DM-W430)
// ---------------------------------------------------------------------------

export interface LatePoSweepSummary {
  readonly storesFlagged: number;
  readonly noticesQueued: number;
}

export async function runCh3LatePoSweep(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string },
): Promise<LatePoSweepSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  let storesFlagged = 0;
  let noticesQueued = 0;

  const lateStores = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
    const res = await tx.query<{
      store_id: string;
      store_code: string | null;
      city_id: string;
      zone_id: string | null;
      uncovered_boq_line_count: string;
      uncovered_po_types: number[];
    }>(
      `WITH active_po_reqs AS (
         SELECT t.store_id, MIN(t.created_at) AS req_passed_at
           FROM tvastar.task t
           JOIN tvastar.store s ON s.id = t.store_id
          WHERE t.step_key = '3.6'
            AND t.status_code IN (8310, 8320)
            AND s.status_code NOT IN (1006, 1008, 1009)
          GROUP BY t.store_id
       ),
       uncovered AS (
         SELECT r.store_id,
                r.req_passed_at,
                COUNT(DISTINCT b.id) AS uncovered_boq_line_count,
                ARRAY_AGG(DISTINCT b.po_type_code ORDER BY b.po_type_code) AS uncovered_po_types
           FROM active_po_reqs r
           JOIN tvastar.store_boq_line b ON b.store_id = r.store_id
           LEFT JOIN tvastar.uploaded_po_line pl ON pl.store_boq_line_id = b.id
           LEFT JOIN tvastar.uploaded_po p
             ON p.id = pl.uploaded_po_id
            AND p.status_code IN (3102, 3103)
          WHERE p.id IS NULL
            AND (($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
                 - (r.req_passed_at AT TIME ZONE 'Asia/Kolkata')::date) > 3
          GROUP BY r.store_id, r.req_passed_at
       )
       SELECT u.store_id::text AS store_id,
              s.store_code,
              s.city_id::text AS city_id,
              c.zone_id::text AS zone_id,
              u.uncovered_boq_line_count::text AS uncovered_boq_line_count,
              u.uncovered_po_types
         FROM uncovered u
         JOIN tvastar.store s ON s.id = u.store_id
         JOIN tvastar.city c ON c.id = s.city_id
        ORDER BY u.req_passed_at ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const row of lateStores) {
    await ctx.runItem(`late_po:${row.store_id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        const uncoveredCount = Number(row.uncovered_boq_line_count);
        const uncoveredTypes = (row.uncovered_po_types ?? []).map(Number);

        await recordAuditEvent(tx, {
          storeId: row.store_id,
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_SLA_ESCALATED,
          subjectTable: 'store',
          subjectId: row.store_id,
          delta: {
            reason_code: 'ch3_late_po_upload_3d',
            row_count: uncoveredCount,
            meta: {
              step_key: '3.6',
              uncovered_po_types: uncoveredTypes,
            },
          },
          effectiveAt: ctx.nowUtc,
        });

        const recipients = await resolveActiveRoleRecipients(
          tx,
          [
            ROLE_CODE.PROCUREMENT_HEAD,
            ROLE_CODE.PROJECT_HEAD,
            ROLE_CODE.CPO,
            ROLE_CODE.PROCUREMENT_TEAM,
            ROLE_CODE.FINANCE,
          ],
          {
            cityId: Number(row.city_id),
            zoneId: row.zone_id !== null ? Number(row.zone_id) : null,
          },
        );
        const uniqueUserIds = [...new Set(recipients.map((r) => String(r.userId)))];

        for (const userId of uniqueUserIds) {
          const id = await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `latepo:${row.store_id}:3.6:${todayIst}:${userId}:${NOTIFICATION_CHANNEL.SLACK}`,
              storeId: row.store_id,
              recipientUserId: userId,
              channelCode: NOTIFICATION_CHANNEL.SLACK,
              noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
              stepKey: '3.6',
              targetScreenId: 's_ch3_proc_tracker',
              payload: {
                schemaVersion: 1,
                templateKey: 'late_po_alert',
                storeId: Number(row.store_id),
                storeCode: row.store_code,
                stepKey: '3.6',
                title: 'Late external PO upload (past 3 calendar days)',
                bodyLines: [
                  `${uncoveredCount} BOQ item(s) remain marked PO not uploaded (not sent) past the 3-day limit.`,
                ],
                deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/s_ch3_proc_tracker`,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );
          if (id !== null) noticesQueued += 1;
        }
        storesFlagged += 1;
      });
    });
  }

  return { storesFlagged, noticesQueued };
}

export function createCh3LatePoSweepJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<LatePoSweepSummary> {
  return {
    jobName: 'ch3_late_po_upload_sweep',
    lockId: JOB_LOCK_IDS.ch3_late_po_upload_sweep,
    maxRuntimeMs: 60_000,
    run: (ctx) => runCh3LatePoSweep(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 11: store_undo_window_finaliser (lock 1011, commercial: false, DM-W420/DM-W438)
// ---------------------------------------------------------------------------

export interface StoreUndoFinaliserSummary {
  readonly storesFinalised: number;
  readonly visitsCancelled: number;
  readonly upkeepEventsCancelled: number;
  readonly upkeepRemindersCancelled: number;
}

export async function runStoreUndoWindowFinaliser(
  ctx: JobExecutionContext,
): Promise<StoreUndoFinaliserSummary> {
  let storesFinalised = 0;
  let visitsCancelled = 0;
  let upkeepEventsCancelled = 0;
  let upkeepRemindersCancelled = 0;

  const candidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      status_code: number;
      cancelled_or_closed_at: Date | string;
      cancelled_or_closed_event_id: string | null;
    }>(
      `SELECT s.id::text AS id,
              s.status_code,
              s.cancelled_or_closed_at,
              s.cancelled_or_closed_event_id::text AS cancelled_or_closed_event_id
         FROM tvastar.store s
        WHERE s.status_code IN (1008, 1009)
          AND s.undo_window_closed_at IS NULL
          AND s.cancelled_or_closed_at IS NOT NULL
          AND (
            ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
            - (s.cancelled_or_closed_at AT TIME ZONE 'Asia/Kolkata')::date
          ) > 1
        ORDER BY s.cancelled_or_closed_at ASC
        LIMIT 100`,
      [ctx.nowUtc.toISOString()],
    );
    return res.rows;
  });

  for (const candidate of candidates) {
    await ctx.runItem(`undo_finalise:${candidate.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const lockRes = await tx.query<{
          id: string;
          status_code: number;
          cancelled_or_closed_at: Date | string | null;
          cancelled_or_closed_event_id: string | null;
          undo_window_closed_at: Date | string | null;
        }>(
          `SELECT id::text AS id,
                  status_code,
                  cancelled_or_closed_at,
                  cancelled_or_closed_event_id::text AS cancelled_or_closed_event_id,
                  undo_window_closed_at
             FROM tvastar.store
            WHERE id = $1::bigint
            FOR UPDATE`,
          [candidate.id],
        );
        const store = lockRes.rows[0];
        if (
          !store ||
          (store.status_code !== STORE_STATUS.CANCELLED &&
            store.status_code !== STORE_STATUS.CLOSED) ||
          store.undo_window_closed_at !== null ||
          store.cancelled_or_closed_at === null
        ) {
          return;
        }

        const verdict = evaluateUndoWindow(store.cancelled_or_closed_at, ctx.nowUtc);
        if (verdict.canUndo) {
          return;
        }

        // 1. Mark undo window permanently closed on store
        await tx.query(
          `UPDATE tvastar.store
              SET undo_window_closed_at = $2::timestamptz,
                  version               = version + 1
            WHERE id = $1::bigint`,
          [store.id, ctx.nowUtc.toISOString()],
        );

        // 2. Retire open Ch 7 fm_visit rows (7001/7003/7004 -> 7005) without deleting history
        const visitsRes = await tx.query<{ id: string; status_code: number }>(
          `SELECT id::text AS id, status_code
             FROM tvastar.fm_visit
            WHERE store_id = $1::bigint
              AND status_code IN (7001, 7003, 7004)
            FOR UPDATE`,
          [store.id],
        );
        for (const visit of visitsRes.rows) {
          await executeStateTransition(tx, {
            fromCode: visit.status_code,
            toCode: FM_VISIT_STATUS.CANCELLED_STORE_CLOSED,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'fm_visit',
            subjectId: visit.id,
            storeId: store.id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
            guardContext: {
              cancelledOrClosedAtUtc: store.cancelled_or_closed_at,
              nowUtc: ctx.nowUtc,
            },
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.fm_visit
                    SET status_code = $2::smallint,
                        version     = version + 1
                  WHERE id = $1::bigint`,
                [visit.id, FM_VISIT_STATUS.CANCELLED_STORE_CLOSED],
              );
            },
          });
          visitsCancelled += 1;
        }

        // 3. Retire open Ch 7 upkeep_event rows (7201 -> 7203)
        const eventsRes = await tx.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.upkeep_event
            WHERE store_id = $1::bigint
              AND status_code = 7201
            FOR UPDATE`,
          [store.id],
        );
        for (const ev of eventsRes.rows) {
          await executeStateTransition(tx, {
            fromCode: UPKEEP_EVENT_STATUS.DUE,
            toCode: UPKEEP_EVENT_STATUS.CANCELLED_STORE_CLOSED,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'upkeep_event',
            subjectId: ev.id,
            storeId: store.id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
            guardContext: {
              cancelledOrClosedAtUtc: store.cancelled_or_closed_at,
              nowUtc: ctx.nowUtc,
            },
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.upkeep_event
                    SET status_code = $2::smallint,
                        version     = version + 1
                  WHERE id = $1::bigint`,
                [ev.id, UPKEEP_EVENT_STATUS.CANCELLED_STORE_CLOSED],
              );
            },
          });
          upkeepEventsCancelled += 1;
        }

        // 4. Retire active Ch 7 upkeep_reminder rows (7201 -> 7203, active = false)
        const remindersRes = await tx.query<{ id: string; status_code: number }>(
          `SELECT id::text AS id, status_code
             FROM tvastar.upkeep_reminder
            WHERE store_id = $1::bigint
              AND active = true
            FOR UPDATE`,
          [store.id],
        );
        for (const rem of remindersRes.rows) {
          if (rem.status_code === UPKEEP_EVENT_STATUS.DUE) {
            await executeStateTransition(tx, {
              fromCode: UPKEEP_EVENT_STATUS.DUE,
              toCode: UPKEEP_EVENT_STATUS.CANCELLED_STORE_CLOSED,
              roleCodes: [SYSTEM_WORKER_ROLE_CODE],
              subjectTable: 'upkeep_reminder',
              subjectId: rem.id,
              storeId: store.id,
              originCode: AUDIT_ORIGIN_CODE.worker,
              eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
              guardContext: {
                cancelledOrClosedAtUtc: store.cancelled_or_closed_at,
                nowUtc: ctx.nowUtc,
              },
              effectiveAt: ctx.nowUtc,
              applyProjection: async () => {
                await tx.query(
                  `UPDATE tvastar.upkeep_reminder
                      SET status_code = $2::smallint,
                          active      = false,
                          updated_at  = $3::timestamptz,
                          version     = version + 1
                    WHERE id = $1::bigint`,
                  [rem.id, UPKEEP_EVENT_STATUS.CANCELLED_STORE_CLOSED, ctx.nowUtc.toISOString()],
                );
              },
            });
          } else {
            await tx.query(
              `UPDATE tvastar.upkeep_reminder
                  SET status_code = $2::smallint,
                      active      = false,
                      updated_at  = $3::timestamptz,
                      version     = version + 1
                WHERE id = $1::bigint`,
              [rem.id, UPKEEP_EVENT_STATUS.CANCELLED_STORE_CLOSED, ctx.nowUtc.toISOString()],
            );
          }
          upkeepRemindersCancelled += 1;
        }

        // 5. Append permanent finalisation audit_event (9990 for 1008, 9991 for 1009)
        const eventTypeCode =
          store.status_code === STORE_STATUS.CANCELLED
            ? AUDIT_EVENT_TYPE_STORE_CANCELLED
            : AUDIT_EVENT_TYPE_STORE_CLOSED;
        await recordAuditEvent(tx, {
          storeId: store.id,
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode,
          subjectTable: 'store',
          subjectId: store.id,
          fromCode: store.status_code,
          toCode: store.status_code,
          delta: {
            reason_code: 'store_undo_window_finalised',
            meta: {
              cancelled_or_closed_event_id: store.cancelled_or_closed_event_id,
              finalised_permanent: true,
            },
          },
          effectiveAt: ctx.nowUtc,
        });

        storesFinalised += 1;
      });
    });
  }

  return {
    storesFinalised,
    visitsCancelled,
    upkeepEventsCancelled,
    upkeepRemindersCancelled,
  };
}

export function createStoreUndoFinaliserJob(): RegisteredJobDefinition<StoreUndoFinaliserSummary> {
  return {
    jobName: 'store_undo_window_finaliser',
    lockId: JOB_LOCK_IDS.store_undo_window_finaliser,
    maxRuntimeMs: 45_000,
    run: (ctx) => runStoreUndoWindowFinaliser(ctx),
  };
}

// ---------------------------------------------------------------------------
// Job 24: ch5_golive_date_promote (lock 1024, commercial: false, 5102 -> 5104)
// ---------------------------------------------------------------------------

export interface GoLivePromoteSummary {
  readonly promoted: number;
  readonly blocked: number;
  readonly recoveryActionsClosed: number;
}

export async function runCh5GoLiveDatePromote(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string },
): Promise<GoLivePromoteSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  let promoted = 0;
  let blocked = 0;
  let recoveryActionsClosed = 0;

  const candidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      prior_record_id: string;
      store_id: string;
      store_code: string | null;
      decision_no: number;
      decided_by: string;
      go_live_date: Date | string;
      city_id: string;
      zone_id: string | null;
      cluster_id: string | null;
      pm_user_id: string | null;
    }>(
      `WITH latest_golive AS (
         SELECT DISTINCT ON (g.store_id)
                g.id, g.store_id, g.decision_no, g.status_code, g.decided_by, g.go_live_date
           FROM tvastar.go_live_record g
          ORDER BY g.store_id, g.decision_no DESC
       )
       SELECT lg.id::text AS prior_record_id,
              lg.store_id::text AS store_id,
              s.store_code,
              lg.decision_no,
              lg.decided_by::text AS decided_by,
              lg.go_live_date,
              s.city_id::text AS city_id,
              c.zone_id::text AS zone_id,
              s.cluster_id::text AS cluster_id,
              s.pm_user_id::text AS pm_user_id
         FROM latest_golive lg
         JOIN tvastar.store s ON s.id = lg.store_id
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE lg.status_code = $2::smallint
          AND lg.go_live_date IS NOT NULL
          AND lg.go_live_date <= ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
          AND s.status_code NOT IN (1006, 1007, 1008, 1009)
        ORDER BY lg.go_live_date ASC, lg.store_id ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString(), GO_LIVE_STATUS.FIT],
    );
    return res.rows;
  });

  for (const row of candidates) {
    await ctx.runItem(`golive_promote:${row.store_id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const storeLock = await tx.query<{ status_code: number }>(
          'SELECT status_code FROM tvastar.store WHERE id = $1::bigint FOR UPDATE',
          [row.store_id],
        );
        const currentStore = storeLock.rows[0];
        if (
          !currentStore ||
          currentStore.status_code === STORE_STATUS.REJECTED ||
          currentStore.status_code === STORE_STATUS.FROZEN_BY_HARD_BLOCKER ||
          currentStore.status_code === STORE_STATUS.CANCELLED ||
          currentStore.status_code === STORE_STATUS.CLOSED
        ) {
          return;
        }

        // Re-check latest go_live_record under store lock for idempotency
        const latestRes = await tx.query<{
          id: string;
          decision_no: number;
          status_code: number;
          decided_by: string;
          go_live_date: Date | string | null;
        }>(
          `SELECT id::text AS id, decision_no, status_code, decided_by::text AS decided_by, go_live_date
             FROM tvastar.go_live_record
            WHERE store_id = $1::bigint
            ORDER BY decision_no DESC
            LIMIT 1`,
          [row.store_id],
        );
        const latest = latestRes.rows[0];
        if (!latest || latest.status_code !== GO_LIVE_STATUS.FIT || latest.go_live_date === null) {
          return;
        }

        const goLiveDateIso = toIsoDateOrNull(latest.go_live_date);
        if (goLiveDateIso === null || diffCalendarDays(goLiveDateIso, todayIst) < 0) {
          return;
        }

        // Deterministic blocker check: Retail critical snags (DM-W13) + Refused licences 5203 (DM-W330)
        const snagRes = await tx.query<{
          open_retail_critical: string;
          open_retail_non_critical: string;
          open_admin_critical: string;
          open_admin_non_critical: string;
        }>(
          `SELECT
             COUNT(*) FILTER (WHERE source_kind_code = $2::smallint AND is_critical = true  AND status_code <> $4::smallint)::text AS open_retail_critical,
             COUNT(*) FILTER (WHERE source_kind_code = $2::smallint AND is_critical = false AND status_code <> $4::smallint)::text AS open_retail_non_critical,
             COUNT(*) FILTER (WHERE source_kind_code = $3::smallint AND is_critical = true  AND status_code <> $4::smallint)::text AS open_admin_critical,
             COUNT(*) FILTER (WHERE source_kind_code = $3::smallint AND is_critical = false AND status_code <> $4::smallint)::text AS open_admin_non_critical
             FROM tvastar.snag
            WHERE store_id = $1::bigint`,
          [
            row.store_id,
            SNAG_SOURCE_KIND.RETAIL_TAKEOVER,
            SNAG_SOURCE_KIND.ADMIN_TAKEOVER,
            SNAG_STATUS.CLOSED_BY_RAISER,
          ],
        );
        const snagCounts = snagRes.rows[0];
        const openRetailCritical = Number(snagCounts?.open_retail_critical ?? 0);
        const openRetailNonCritical = Number(snagCounts?.open_retail_non_critical ?? 0);
        const openAdminCritical = Number(snagCounts?.open_admin_critical ?? 0);
        const openAdminNonCritical = Number(snagCounts?.open_admin_non_critical ?? 0);

        const licRes = await tx.query<{ refused_count: string }>(
          `SELECT COUNT(*)::text AS refused_count
             FROM tvastar.licence_record
            WHERE store_id = $1::bigint
              AND status_code = $2::smallint`,
          [row.store_id, LICENCE_STATUS.REFUSED],
        );
        const refusedLicenceCount = Number(licRes.rows[0]?.refused_count ?? 0);

        const storeGeo = {
          cityId: Number(row.city_id),
          zoneId: row.zone_id !== null ? Number(row.zone_id) : null,
        };

        if (openRetailCritical > 0 || refusedLicenceCount > 0) {
          await recordAuditEvent(tx, {
            storeId: row.store_id,
            actorUserId: null,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_SLA_ESCALATED,
            subjectTable: 'go_live_record',
            subjectId: latest.id,
            fromCode: GO_LIVE_STATUS.FIT,
            toCode: GO_LIVE_STATUS.FIT,
            delta: {
              reason_code: 'golive_promotion_blocked',
              meta: {
                open_retail_critical_snag_count: openRetailCritical,
                refused_licence_count: refusedLicenceCount,
              },
            },
            effectiveAt: ctx.nowUtc,
          });

          const alertRecipients = await resolveActiveRoleRecipients(
            tx,
            [ROLE_CODE.CITY_HEAD, ROLE_CODE.CENTRAL_FM],
            storeGeo,
          );
          const recipientIds = new Set(alertRecipients.map((r) => String(r.userId)));
          if (row.pm_user_id !== null) recipientIds.add(row.pm_user_id);

          const targetScreen = refusedLicenceCount > 0 ? 's_ch5_compliance' : 's_ch5_golive';
          for (const userId of recipientIds) {
            await enqueueOutboxNotification(
              tx,
              {
                dedupeKey: `golive_blocked:${row.store_id}:${todayIst}:${userId}:${NOTIFICATION_CHANNEL.SLACK}`,
                storeId: row.store_id,
                recipientUserId: userId,
                channelCode: NOTIFICATION_CHANNEL.SLACK,
                noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
                stepKey: '5.6',
                targetScreenId: targetScreen,
                payload: {
                  schemaVersion: 1,
                  templateKey: 'golive_promote_blocked',
                  storeId: Number(row.store_id),
                  storeCode: row.store_code,
                  stepKey: '5.6',
                  title: 'Go-live promotion blocked',
                  bodyLines: [
                    `Store could not promote to Live on ${goLiveDateIso} (open Retail critical snags: ${openRetailCritical}, refused licences: ${refusedLicenceCount}).`,
                  ],
                  deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/${targetScreen}`,
                  stageLine: null,
                },
                nextRetryAt: ctx.nowUtc,
              },
              options.appBaseUrl,
            );
          }

          blocked += 1;
          return;
        }

        // Clear to promote: append immutable go_live_record 5104 carrying decided_by (E5)
        const nextDecisionNo = Number(latest.decision_no) + 1;
        const snagSnapshot = {
          open_retail_critical: 0,
          open_retail_non_critical: openRetailNonCritical,
          open_admin_critical: openAdminCritical,
          open_admin_non_critical: openAdminNonCritical,
          promoted_by_worker: true,
        };

        const insertGl = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.go_live_record (
             store_id, decision_no, status_code, decided_by, decided_at, go_live_date, snag_snapshot_json
           )
           VALUES ($1::bigint, $2::smallint, $3::smallint, $4::bigint, $5::timestamptz, $6::date, $7::jsonb)
           RETURNING id::text AS id`,
          [
            row.store_id,
            nextDecisionNo,
            GO_LIVE_STATUS.LIVE,
            latest.decided_by,
            ctx.nowUtc.toISOString(),
            goLiveDateIso,
            JSON.stringify(snagSnapshot),
          ],
        );
        const newRecordId = insertGl.rows[0]?.id;
        if (!newRecordId) {
          throw new Error(`Failed to append go_live_record 5104 for store ${row.store_id}`);
        }

        // Evaluate Ch 5 Section K auto-close (DM-W133): all compliance_item_state rows reviewed 9509
        const secKRes = await tx.query<{ total: string; unaccepted: string }>(
          `SELECT COUNT(*)::text AS total,
                  COUNT(*) FILTER (WHERE review_status_code <> 9509)::text AS unaccepted
             FROM tvastar.compliance_item_state
            WHERE store_id = $1::bigint`,
          [row.store_id],
        );
        const secKTotal = Number(secKRes.rows[0]?.total ?? 0);
        const secKUnaccepted = Number(secKRes.rows[0]?.unaccepted ?? 0);
        const ch5AutoClosed = secKTotal > 0 && secKUnaccepted === 0;

        await executeStateTransition(tx, {
          fromCode: GO_LIVE_STATUS.FIT,
          toCode: GO_LIVE_STATUS.LIVE,
          roleCodes: [SYSTEM_WORKER_ROLE_CODE],
          subjectTable: 'go_live_record',
          subjectId: newRecordId,
          storeId: row.store_id,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_GOLIVE,
          guardContext: {
            adminTakeoverComplete: true,
            retailTakeoverComplete: true,
            walkthroughComplete: true,
            virtualSignoffComplete: true,
            hasRefusedLicence: false,
            hasOpenRetailCriticalSnag: false,
          },
          delta: {
            before: { status_code: GO_LIVE_STATUS.FIT },
            after: { status_code: GO_LIVE_STATUS.LIVE },
            reason_code: 'golive_date_promoted',
            meta: {
              go_live_on: goLiveDateIso,
              ch5_auto_closed: ch5AutoClosed,
            },
          },
          effectiveAt: ctx.nowUtc,
          applyProjection: async () => {
            await tx.query(
              `UPDATE tvastar.store
                  SET go_live_date = $2::date,
                      version      = version + 1
                WHERE id = $1::bigint`,
              [row.store_id, goLiveDateIso],
            );
          },
        });

        // Close still-open unfit_recovery_action rows (5510..5540 -> 5550)
        const recRes = await tx.query<{ id: string; status_code: number }>(
          `SELECT id::text AS id, status_code
             FROM tvastar.unfit_recovery_action
            WHERE store_id = $1::bigint
              AND status_code IN (5510, 5520, 5530, 5540)
            FOR UPDATE`,
          [row.store_id],
        );
        for (const rec of recRes.rows) {
          await executeStateTransition(tx, {
            fromCode: rec.status_code,
            toCode: UNFIT_RECOVERY_STATUS.CLOSED_ON_FIT,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'unfit_recovery_action',
            subjectId: rec.id,
            storeId: row.store_id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_GOLIVE,
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.unfit_recovery_action
                    SET status_code = $2::smallint,
                        version     = version + 1
                  WHERE id = $1::bigint`,
                [rec.id, UNFIT_RECOVERY_STATUS.CLOSED_ON_FIT],
              );
            },
          });
          recoveryActionsClosed += 1;
        }

        // Fan out Live Slack notices (hierarchy-aware 9005 + cluster/override 9014 + store roles)
        const roleRecipients = await resolveActiveRoleRecipients(
          tx,
          [
            ROLE_CODE.RETAIL_HEAD,
            ROLE_CODE.CITY_HEAD,
            ROLE_CODE.PROJECT_HEAD,
            ROLE_CODE.CPO,
            ROLE_CODE.CENTRAL_FM,
            ROLE_CODE.CITY_FM,
            ROLE_CODE.COMPLIANCE_MANAGER,
            ROLE_CODE.OPENING_TEAM,
          ],
          storeGeo,
        );
        const storeMgrIds = await resolveStoreManagerUsers(tx, row.store_id, row.cluster_id);

        const recipientIds = new Set<string>(roleRecipients.map((r) => String(r.userId)));
        for (const smId of storeMgrIds) recipientIds.add(String(smId));
        if (row.pm_user_id !== null) recipientIds.add(row.pm_user_id);

        for (const userId of recipientIds) {
          await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `golive_live:${row.store_id}:${newRecordId}:${userId}:${NOTIFICATION_CHANNEL.SLACK}`,
              storeId: row.store_id,
              recipientUserId: userId,
              channelCode: NOTIFICATION_CHANNEL.SLACK,
              noticeKindCode: NOTICE_KIND_CODE.TASK_OR_REMINDER,
              stepKey: '5.6',
              targetScreenId: 's_ch5_golive',
              payload: {
                schemaVersion: 1,
                templateKey: 'golive_promoted',
                storeId: Number(row.store_id),
                storeCode: row.store_code,
                stepKey: '5.6',
                title: `Store is now Live (${goLiveDateIso})`,
                bodyLines: [
                  `Store promoted from Fit to Live on ${goLiveDateIso}.${ch5AutoClosed ? ' Chapter 5 statutory compliance is complete.' : ''}`,
                ],
                deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/s_ch5_golive`,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );
        }

        promoted += 1;
      });
    });
  }

  return { promoted, blocked, recoveryActionsClosed };
}

export function createCh5GoLivePromoteJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<GoLivePromoteSummary> {
  return {
    jobName: 'ch5_golive_date_promote',
    lockId: JOB_LOCK_IDS.ch5_golive_date_promote,
    maxRuntimeMs: 60_000,
    run: (ctx) => runCh5GoLiveDatePromote(ctx, options),
  };
}
