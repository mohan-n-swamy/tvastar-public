// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/jobs/daily-and-housekeeping.ts
// - Job 04: ch4_daily_update_cutoff_sweep (lock 1004, 22:05 IST 4404 miss + 3-consecutive-miss flag, DM-W19/DM-W138)
// - Job 18: auth_token_and_otp_purge (lock 1018, hard-deletes expired ephemeral auth/idempotency/upload rows, E17)
// - Job 19: s3_orphan_upload_sweep (lock 1019, Prefix='tvastar/' ONLY, asserts commercial_allowed='on' BEFORE any S3 delete, 15-files §3.6!)
// - Job 20: worker_deadman_watchdog (lock 1020, monitors active release jobs in job_run, D6/I18)

import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  DAILY_UPDATE_STATUS,
  NOTIFICATION_CHANNEL,
  ROLE_CODE,
  TASK_STATUS,
  addCalendarDays,
  diffCalendarDays,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  recordAuditEvent,
  withWorkerTx,
} from '@tvastar/db';
import { REQUIRED_S3_PREFIX, type WorkerRelease } from '../config.js';
import {
  JOB_LOCK_IDS,
  type JobExecutionContext,
  type RegisteredJobDefinition,
} from '../job-runner.js';
import {
  NOTICE_KIND_CODE,
  enqueueOutboxNotification,
  ensureToolAdminRepairTask,
} from './outbox-dispatch.js';

export const AUDIT_EVENT_TYPE_FILE_ORPHAN_SWEEP = 9915 as const;
export const AUDIT_EVENT_TYPE_SCORE_EVENT = 9919 as const;
export const AUDIT_EVENT_TYPE_SLA_ESCALATED = 9921 as const;
export const AUDIT_EVENT_TYPE_DAILY_UPDATE = 9951 as const;

const SCORE_SUBJECT_BUILD_VENDOR = 9787 as const;
const DAILY_SOURCE_FIELD = 9503 as const;
const DAILY_SOURCE_PM_DESK = 9504 as const;

export class S3PrefixViolationError extends Error {
  readonly code = 'ERR_S3_PREFIX_VIOLATION' as const;

  constructor(detail: string) {
    super(`ERR_S3_PREFIX_VIOLATION: ${detail}`);
    this.name = 'S3PrefixViolationError';
  }
}

export class CommercialRlsAssertionError extends Error {
  readonly code = 'ERR_ORPHAN_SWEEP_COMMERCIAL_RLS_OFF' as const;

  constructor(commercialVal: string | null, scopeAllVal: string | null) {
    super(
      `ERR_ORPHAN_SWEEP_COMMERCIAL_RLS_OFF: Job 19 requires app.commercial_allowed='on' and app.scope_all='on' before deleting S3 orphans (got commercial=${String(commercialVal)}, scope_all=${String(scopeAllVal)}).`,
    );
    this.name = 'CommercialRlsAssertionError';
  }
}

// ---------------------------------------------------------------------------
// Job 04: ch4_daily_update_cutoff_sweep (lock 1004, commercial: true)
// ---------------------------------------------------------------------------

export interface DailyUpdateCutoffSummary {
  readonly missedUpdatesMarked: number;
  readonly threeConsecutiveFlags: number;
  readonly lateActivitiesEvaluated: number;
  readonly scoreEventsInserted: number;
}

export async function runCh4DailyUpdateCutoff(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string },
): Promise<DailyUpdateCutoffSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  const cutoffUtc = indiaDateTimeToUtc(todayIst, 22, 0, 0);

  // Load threshold (vendor_repeated_miss = 3) + optional points_config_version_id + candidate work sets
  const loaded = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
    const threshRes = await tx.query<{ red_at: string | null }>(
      `SELECT w.red_at::text AS red_at
         FROM tvastar.watched_threshold_row w
         JOIN tvastar.master_version mv ON mv.id = w.master_version_id
        WHERE w.measure_key = 'vendor_repeated_miss'
        ORDER BY mv.version_no DESC
        LIMIT 1`,
    );
    const repeatThreshold = Math.max(1, Math.trunc(Number(threshRes.rows[0]?.red_at ?? '3')) || 3);

    const ptsVerRes = await tx.query<{ id: string }>(
      `SELECT id::text AS id
         FROM tvastar.master_version
        WHERE kind_code IN (9724, 9716)
        ORDER BY version_no DESC
        LIMIT 1`,
    );
    const pointsConfigVersionId = ptsVerRes.rows[0]?.id ?? null;

    const pointsMap = new Map<string, number>([
      ['DAILY_MISSED', -5],
      ['THREE_CONSECUTIVE_MISSES', -20],
      ['ACTIVITY_LATE_DAY', -3],
    ]);
    if (pointsConfigVersionId !== null) {
      const cfgRes = await tx.query<{ rule_key: string; points_delta: number }>(
        `SELECT rule_key, points_delta
           FROM tvastar.agency_points_config
          WHERE master_version_id = $1::bigint`,
        [pointsConfigVersionId],
      );
      for (const r of cfgRes.rows) {
        pointsMap.set(r.rule_key, Number(r.points_delta));
      }
    }

    const missingRes = await tx.query<{
      store_id: string;
      store_code: string | null;
      vendor_company_id: string | null;
      pm_user_id: string | null;
    }>(
      `SELECT DISTINCT
              sa.store_id::text AS store_id,
              s.store_code,
              sa.assigned_vendor_company_id::text AS vendor_company_id,
              s.pm_user_id::text AS pm_user_id
         FROM tvastar.schedule_activity sa
         JOIN tvastar.store s ON s.id = sa.store_id
        WHERE s.status_code NOT IN (1006, 1008, 1009)
          AND s.construction_start_date IS NOT NULL
          AND s.construction_start_date <= $2::date
          AND s.construction_end_date IS NULL
          AND sa.status_code IN (4001, 4002)
          AND sa.planned_start_date <= $2::date
          AND NOT EXISTS (
            SELECT 1 FROM tvastar.daily_update du
             WHERE du.store_id = sa.store_id
               AND du.report_date = $2::date
               AND COALESCE(du.vendor_company_id, 0) = COALESCE(sa.assigned_vendor_company_id, 0)
               AND du.status_code IN (4402, 4403)
               AND du.server_received_at < $1::timestamptz
          )
        ORDER BY sa.store_id::text ASC
        LIMIT 500`,
      [cutoffUtc.toISOString(), todayIst],
    );

    const lateActRes = await tx.query<{
      id: string;
      store_id: string;
      store_code: string | null;
      activity_code: string;
      assigned_vendor_company_id: string | null;
      planned_end_date: Date | string;
      status_code: number;
      pm_user_id: string | null;
    }>(
      `SELECT sa.id::text AS id,
              sa.store_id::text AS store_id,
              s.store_code,
              sa.activity_code,
              sa.assigned_vendor_company_id::text AS assigned_vendor_company_id,
              sa.planned_end_date,
              sa.status_code,
              s.pm_user_id::text AS pm_user_id
         FROM tvastar.schedule_activity sa
         JOIN tvastar.store s ON s.id = sa.store_id
        WHERE s.status_code NOT IN (1006, 1008, 1009)
          AND s.construction_end_date IS NULL
          AND sa.status_code IN (4001, 4002)
          AND sa.planned_end_date < $1::date
        ORDER BY sa.store_id ASC, sa.id ASC
        LIMIT 1000`,
      [todayIst],
    );

    return {
      repeatThreshold,
      pointsConfigVersionId,
      pointsMap,
      missingPackages: missingRes.rows,
      lateActivities: lateActRes.rows,
    };
  });

  let missedUpdatesMarked = 0;
  let threeConsecutiveFlags = 0;
  let lateActivitiesEvaluated = 0;
  let scoreEventsInserted = 0;

  // Pass A: Missing 22:00 IST daily reports (strictly separated from late activity streaks, DM-W138)
  for (const pkg of loaded.missingPackages) {
    await ctx.runItem(`dpr_miss:${pkg.store_id}:${pkg.vendor_company_id ?? 'pm'}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        // Count prior consecutive IST calendar days missed in daily_update ONLY (never combined with late activities)
        const priorRes = await tx.query<{ report_date: Date | string }>(
          `SELECT report_date
             FROM tvastar.daily_update
            WHERE store_id = $1::bigint
              AND COALESCE(vendor_company_id, 0) = COALESCE($2::bigint, 0)
              AND report_date < $3::date
              AND (status_code = 4404 OR received_late = true)
            ORDER BY report_date DESC
            LIMIT 14`,
          [pkg.store_id, pkg.vendor_company_id, todayIst],
        );
        const priorDates = new Set(
          priorRes.rows.map((r) =>
            r.report_date instanceof Date
              ? r.report_date.toISOString().slice(0, 10)
              : String(r.report_date).slice(0, 10),
          ),
        );
        let consecutiveCount = 1;
        let probeDate = addCalendarDays(todayIst, -1);
        while (priorDates.has(probeDate)) {
          consecutiveCount += 1;
          probeDate = addCalendarDays(probeDate, -1);
        }

        const existingDu = await tx.query<{ id: string; status_code: number }>(
          `SELECT id::text AS id, status_code
             FROM tvastar.daily_update
            WHERE store_id = $1::bigint
              AND report_date = $2::date
              AND COALESCE(vendor_company_id, 0) = COALESCE($3::bigint, 0)
            FOR UPDATE`,
          [pkg.store_id, todayIst, pkg.vendor_company_id],
        );

        let dailyUpdateId: string;
        let fromCode: number;

        if (existingDu.rows[0]) {
          dailyUpdateId = existingDu.rows[0].id;
          fromCode = existingDu.rows[0].status_code;
          if (fromCode === DAILY_UPDATE_STATUS.DUE_DRAFT) {
            await executeStateTransition(tx, {
              fromCode: DAILY_UPDATE_STATUS.DUE_DRAFT,
              toCode: DAILY_UPDATE_STATUS.MISSED,
              roleCodes: [SYSTEM_WORKER_ROLE_CODE],
              subjectTable: 'daily_update',
              subjectId: dailyUpdateId,
              storeId: pkg.store_id,
              originCode: AUDIT_ORIGIN_CODE.worker,
              eventTypeCode: AUDIT_EVENT_TYPE_DAILY_UPDATE,
              guardContext: { flags: { worker_cutoff_2200_ist: true } },
              delta: {
                before: { status_code: DAILY_UPDATE_STATUS.DUE_DRAFT },
                after: { status_code: DAILY_UPDATE_STATUS.MISSED },
                reason_code: 'worker_cutoff_2200_ist',
                meta: { consecutive_miss_count: consecutiveCount },
              },
              effectiveAt: ctx.nowUtc,
              applyProjection: async () => {
                await tx.query(
                  `UPDATE tvastar.daily_update
                      SET status_code            = $2::smallint,
                          received_late          = true,
                          consecutive_miss_count = $3::smallint,
                          version                = version + 1
                    WHERE id = $1::uuid`,
                  [dailyUpdateId, DAILY_UPDATE_STATUS.MISSED, consecutiveCount],
                );
              },
            });
          } else {
            // Already 4404 or late 4402/4403: keep received_late = true and updated consecutive count
            await tx.query(
              `UPDATE tvastar.daily_update
                  SET received_late          = true,
                      consecutive_miss_count = GREATEST(consecutive_miss_count, $2::smallint),
                      version                = version + 1
                WHERE id = $1::uuid`,
              [dailyUpdateId, consecutiveCount],
            );
          }
        } else {
          fromCode = 0;
          const inserted = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.daily_update (
               store_id, report_date, vendor_company_id, status_code, source_kind_code,
               received_late, consecutive_miss_count
             )
             VALUES ($1::bigint, $2::date, $3::bigint, $4::smallint, $5::smallint, true, $6::smallint)
             RETURNING id::text AS id`,
            [
              pkg.store_id,
              todayIst,
              pkg.vendor_company_id,
              DAILY_UPDATE_STATUS.MISSED,
              pkg.vendor_company_id !== null ? DAILY_SOURCE_FIELD : DAILY_SOURCE_PM_DESK,
              consecutiveCount,
            ],
          );
          dailyUpdateId = inserted.rows[0]!.id;
        }

        const missAuditId = await recordAuditEvent(tx, {
          storeId: pkg.store_id,
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_DAILY_UPDATE,
          subjectTable: 'daily_update',
          subjectId: dailyUpdateId,
          fromCode,
          toCode: DAILY_UPDATE_STATUS.MISSED,
          delta: {
            reason_code: 'daily_update_missed_2200_ist',
            meta: {
              report_date: todayIst,
              consecutive_miss_count: consecutiveCount,
            },
          },
          effectiveAt: ctx.nowUtc,
        });

        // Score events for build vendor (only when points_config_version_id is seeded)
        if (pkg.vendor_company_id !== null && loaded.pointsConfigVersionId !== null) {
          const missDelta = loaded.pointsMap.get('DAILY_MISSED') ?? -5;
          const missDedupe = `score:daily_miss:${pkg.store_id}:${pkg.vendor_company_id}:${todayIst}`;
          const se1 = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.score_event (
               store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
               rule_key, dedupe_key, scored_for_date, subject_table, subject_id,
               points_delta, points_config_version_id, reason
             )
             VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, 'DAILY_MISSED', $5, $6::date, 'daily_update', $7, $8::smallint, $9::bigint, $10)
             ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
             RETURNING id::text AS id`,
            [
              pkg.store_id,
              pkg.vendor_company_id,
              SCORE_SUBJECT_BUILD_VENDOR,
              missAuditId,
              missDedupe,
              todayIst,
              dailyUpdateId,
              missDelta,
              loaded.pointsConfigVersionId,
              `Daily progress report missed 22:00 IST cutoff for ${todayIst}`,
            ],
          );
          if (se1.rows[0]?.id) {
            scoreEventsInserted += 1;
            await recordAuditEvent(tx, {
              storeId: pkg.store_id,
              actorUserId: null,
              originCode: AUDIT_ORIGIN_CODE.worker,
              eventTypeCode: AUDIT_EVENT_TYPE_SCORE_EVENT,
              subjectTable: 'score_event',
              subjectId: se1.rows[0].id,
              delta: { reason_code: 'DAILY_MISSED', meta: { points_delta: missDelta } },
              effectiveAt: ctx.nowUtc,
            });
          }

          if (consecutiveCount === loaded.repeatThreshold) {
            const miss3Delta = loaded.pointsMap.get('THREE_CONSECUTIVE_MISSES') ?? -20;
            const miss3Dedupe = `score:daily_miss3:${pkg.store_id}:${pkg.vendor_company_id}:${todayIst}`;
            const se3 = await tx.query<{ id: string }>(
              `INSERT INTO tvastar.score_event (
                 store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
                 rule_key, dedupe_key, scored_for_date, subject_table, subject_id,
                 points_delta, points_config_version_id, reason
               )
               VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, 'THREE_CONSECUTIVE_MISSES', $5, $6::date, 'daily_update', $7, $8::smallint, $9::bigint, $10)
               ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
               RETURNING id::text AS id`,
              [
                pkg.store_id,
                pkg.vendor_company_id,
                SCORE_SUBJECT_BUILD_VENDOR,
                missAuditId,
                miss3Dedupe,
                todayIst,
                dailyUpdateId,
                miss3Delta,
                loaded.pointsConfigVersionId,
                `Three consecutive daily progress reports missed through ${todayIst}`,
              ],
            );
            if (se3.rows[0]?.id) {
              scoreEventsInserted += 1;
              await recordAuditEvent(tx, {
                storeId: pkg.store_id,
                actorUserId: null,
                originCode: AUDIT_ORIGIN_CODE.worker,
                eventTypeCode: AUDIT_EVENT_TYPE_SCORE_EVENT,
                subjectTable: 'score_event',
                subjectId: se3.rows[0].id,
                delta: {
                  reason_code: 'THREE_CONSECUTIVE_MISSES',
                  meta: { points_delta: miss3Delta, consecutive_miss_count: consecutiveCount },
                },
                effectiveAt: ctx.nowUtc,
              });
            }
          }
        }

        // Notify PM + Project Head (and Procurement Head + CPO on 3 consecutive misses)
        const flagRoles =
          consecutiveCount >= loaded.repeatThreshold
            ? [ROLE_CODE.PROJECT_HEAD, ROLE_CODE.PROCUREMENT_HEAD, ROLE_CODE.CPO]
            : [ROLE_CODE.PROJECT_HEAD];
        const roleUsers = await tx.query<{ user_id: string }>(
          `SELECT DISTINCT u.id::text AS user_id
             FROM tvastar.user_role_grant urg
             JOIN tvastar.app_user u ON u.id = urg.user_id
            WHERE urg.role_code = ANY($1::smallint[])
              AND urg.revoked_at IS NULL
              AND u.active = true
              AND u.is_outside = false`,
          [flagRoles],
        );
        const slackRecipients = new Set(roleUsers.rows.map((r) => r.user_id));
        if (pkg.pm_user_id !== null) slackRecipients.add(pkg.pm_user_id);

        const isThreeMiss = consecutiveCount >= loaded.repeatThreshold;
        if (isThreeMiss) {
          threeConsecutiveFlags += 1;
          await recordAuditEvent(tx, {
            storeId: pkg.store_id,
            actorUserId: null,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_SLA_ESCALATED,
            subjectTable: 'daily_update',
            subjectId: dailyUpdateId,
            delta: {
              reason_code: 'three_consecutive_daily_misses',
              meta: { consecutive_miss_count: consecutiveCount, report_date: todayIst },
            },
            effectiveAt: ctx.nowUtc,
          });
        }

        for (const userId of slackRecipients) {
          const prefix = isThreeMiss ? 'dprmiss3' : 'dprmiss';
          await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `${prefix}:${pkg.store_id}:${pkg.vendor_company_id ?? '0'}:${todayIst}:${userId}:${NOTIFICATION_CHANNEL.SLACK}`,
              storeId: pkg.store_id,
              recipientUserId: userId,
              channelCode: NOTIFICATION_CHANNEL.SLACK,
              noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
              stepKey: '4.M',
              targetScreenId: 's_ch4_schedule',
              payload: {
                schemaVersion: 1,
                templateKey: isThreeMiss ? 'dpr_miss_3' : 'dpr_miss',
                storeId: Number(pkg.store_id),
                storeCode: pkg.store_code,
                stepKey: '4.M',
                title: isThreeMiss
                  ? `3 consecutive daily updates missed (${todayIst})`
                  : `Daily progress update missed 22:00 IST cutoff (${todayIst})`,
                bodyLines: [
                  isThreeMiss
                    ? `Consecutive daily update misses reached ${consecutiveCount} through ${todayIst}.`
                    : `No daily progress update was received before 22:00 IST for ${todayIst}.`,
                ],
                deepLinkUrl: `${options.appBaseUrl}/stores/${pkg.store_id}/s_ch4_schedule`,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );
        }

        // Notify assigned outside vendor users via Expo Push (9752)
        if (pkg.vendor_company_id !== null) {
          const vendorUsers = await tx.query<{ user_id: string }>(
            `SELECT DISTINCT u.id::text AS user_id
               FROM tvastar.user_store_assignment usa
               JOIN tvastar.app_user u ON u.id = usa.user_id
              WHERE usa.store_id = $1::bigint
                AND usa.revoked_at IS NULL
                AND u.vendor_company_id = $2::bigint
                AND u.active = true
                AND u.is_outside = true`,
            [pkg.store_id, pkg.vendor_company_id],
          );
          for (const vu of vendorUsers.rows) {
            await enqueueOutboxNotification(
              tx,
              {
                dedupeKey: `dprmiss:${pkg.store_id}:${pkg.vendor_company_id}:${todayIst}:${vu.user_id}:${NOTIFICATION_CHANNEL.EXPO_PUSH}`,
                storeId: pkg.store_id,
                recipientUserId: vu.user_id,
                channelCode: NOTIFICATION_CHANNEL.EXPO_PUSH,
                noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
                stepKey: '4.C',
                targetScreenId: 's_ch4_today',
                payload: {
                  schemaVersion: 1,
                  templateKey: 'dpr_miss',
                  storeId: Number(pkg.store_id),
                  storeCode: pkg.store_code,
                  stepKey: '4.C',
                  title: `Daily progress update missed (${todayIst})`,
                  bodyLines: ['Submit your site update in Tvastar now (marked late past 22:00 IST).'],
                  deepLinkUrl: `${options.appBaseUrl}/stores/${pkg.store_id}/s_ch4_today`,
                  stageLine: null,
                },
                nextRetryAt: ctx.nowUtc,
              },
              options.appBaseUrl,
            );
          }
        }

        missedUpdatesMarked += 1;
      });
    });
  }

  // Pass B: Overdue schedule activities (per-activity isolation; scored_for_date = NULL per LLD §4.4)
  for (const act of loaded.lateActivities) {
    await ctx.runItem(`act_late:${act.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        const plannedEndIso =
          act.planned_end_date instanceof Date
            ? act.planned_end_date.toISOString().slice(0, 10)
            : String(act.planned_end_date).slice(0, 10);
        const daysLate = diffCalendarDays(plannedEndIso as `${number}-${number}-${number}`, todayIst);

        const actAuditId = await recordAuditEvent(tx, {
          storeId: act.store_id,
          actorUserId: null,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_DAILY_UPDATE,
          subjectTable: 'schedule_activity',
          subjectId: act.id,
          fromCode: act.status_code,
          toCode: act.status_code,
          delta: {
            reason_code: 'schedule_activity_overdue',
            meta: {
              planned_end_on: plannedEndIso,
              scored_on: todayIst,
              days_late: daysLate,
            },
          },
          effectiveAt: ctx.nowUtc,
        });

        if (act.assigned_vendor_company_id !== null && loaded.pointsConfigVersionId !== null) {
          const lateDelta = loaded.pointsMap.get('ACTIVITY_LATE_DAY') ?? -3;
          const lateDedupe = `score:act_late:${act.id}:${todayIst}`;
          const se = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.score_event (
               store_id, vendor_company_id, subject_kind_code, source_audit_event_id,
               rule_key, dedupe_key, scored_for_date, subject_table, subject_id,
               points_delta, points_config_version_id, reason
             )
             VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, 'ACTIVITY_LATE_DAY', $5, NULL, 'schedule_activity', $6, $7::smallint, $8::bigint, $9)
             ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
             RETURNING id::text AS id`,
            [
              act.store_id,
              act.assigned_vendor_company_id,
              SCORE_SUBJECT_BUILD_VENDOR,
              actAuditId,
              lateDedupe,
              act.id,
              lateDelta,
              loaded.pointsConfigVersionId,
              `Activity ${act.activity_code} overdue past planned end date ${plannedEndIso} on ${todayIst}`,
            ],
          );
          if (se.rows[0]?.id) {
            scoreEventsInserted += 1;
            await recordAuditEvent(tx, {
              storeId: act.store_id,
              actorUserId: null,
              originCode: AUDIT_ORIGIN_CODE.worker,
              eventTypeCode: AUDIT_EVENT_TYPE_SCORE_EVENT,
              subjectTable: 'score_event',
              subjectId: se.rows[0].id,
              delta: { reason_code: 'ACTIVITY_LATE_DAY', meta: { points_delta: lateDelta } },
              effectiveAt: ctx.nowUtc,
            });
          }

          // Ensure one open no-limit 4.J.explain delay-explanation task if no delay_claim exists (DM-W129, DM-W412)
          const existingClaim = await tx.query<{ id: string }>(
            `SELECT id::text AS id
               FROM tvastar.delay_claim
              WHERE schedule_activity_id = $1::bigint
                AND missed_date = $2::date
              LIMIT 1`,
            [act.id, todayIst],
          );
          if (existingClaim.rows.length === 0) {
            const vendorUserRes = await tx.query<{ user_id: string }>(
              `SELECT u.id::text AS user_id
                 FROM tvastar.user_store_assignment usa
                 JOIN tvastar.app_user u ON u.id = usa.user_id
                WHERE usa.store_id = $1::bigint
                  AND usa.revoked_at IS NULL
                  AND u.vendor_company_id = $2::bigint
                  AND u.active = true
                ORDER BY u.id ASC
                LIMIT 1`,
              [act.store_id, act.assigned_vendor_company_id],
            );
            const vendorUserId = vendorUserRes.rows[0]?.user_id;
            if (vendorUserId) {
              const existingPrompt = await tx.query<{ id: string }>(
                `SELECT id::text AS id
                   FROM tvastar.task
                  WHERE store_id = $1::bigint
                    AND step_key = '4.J.explain'
                    AND subject_table = 'schedule_activity'
                    AND subject_id = $2
                    AND status_code IN (8310, 8320)
                  LIMIT 1`,
                [act.store_id, act.id],
              );
              if (existingPrompt.rows.length === 0) {
                await tx.query(
                  `INSERT INTO tvastar.task (
                     store_id, step_key, cycle_no, subject_table, subject_id,
                     target_screen_id, title_summary, owner_user_id, original_owner_user_id,
                     status_code, no_limit, due_at
                   )
                   VALUES ($1::bigint, '4.J.explain', 1, 'schedule_activity', $2, 's_ch4_delay', $3, $4::bigint, $4::bigint, $5::smallint, true, NULL)`,
                  [
                    act.store_id,
                    act.id,
                    `Record delay reason for activity ${act.activity_code}`,
                    vendorUserId,
                    TASK_STATUS.OPEN,
                  ],
                );
              }
            }
          }
        }

        lateActivitiesEvaluated += 1;
      });
    });
  }

  return {
    missedUpdatesMarked,
    threeConsecutiveFlags,
    lateActivitiesEvaluated,
    scoreEventsInserted,
  };
}

export function createDailyUpdateCutoffJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<DailyUpdateCutoffSummary> {
  return {
    jobName: 'ch4_daily_update_cutoff_sweep',
    lockId: JOB_LOCK_IDS.ch4_daily_update_cutoff_sweep,
    maxRuntimeMs: 90_000,
    run: (ctx) => runCh4DailyUpdateCutoff(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 18: auth_token_and_otp_purge (lock 1018, E17)
// ---------------------------------------------------------------------------

export interface AuthPurgeSummary {
  readonly authOtpDeleted: number;
  readonly authSessionDeleted: number;
  readonly authOauthStateDeleted: number;
  readonly authRateLimitDeleted: number;
  readonly apiIdempotencyDeleted: number;
  readonly fileUploadSessionDeleted: number;
}

async function purgeTableInBatches(
  ctx: JobExecutionContext,
  commercial: boolean,
  sql: string,
  params: unknown[],
  maxBatches = 20,
  batchSize = 1000,
): Promise<number> {
  let totalDeleted = 0;
  for (let i = 0; i < maxBatches; i++) {
    const deleted = await withWorkerTx(
      ctx.pool,
      { commercial, systemSweep: true },
      async (tx) => {
        const res = await tx.query(sql, [...params, batchSize]);
        return res.rowCount ?? 0;
      },
    );
    totalDeleted += deleted;
    if (deleted < batchSize) break;
  }
  return totalDeleted;
}

export async function runAuthAndEphemeralPurge(
  ctx: JobExecutionContext,
  options: { readonly batchSize?: number; readonly maxBatches?: number } = {},
): Promise<AuthPurgeSummary> {
  const nowIso = ctx.nowUtc.toISOString();
  const batchSize = options.batchSize ?? 1000;
  const maxBatches = options.maxBatches ?? 20;

  const authOtpDeleted = await purgeTableInBatches(
    ctx,
    false,
    `DELETE FROM tvastar.auth_otp
      WHERE id IN (
        SELECT id FROM tvastar.auth_otp
         WHERE expires_at < $1::timestamptz - INTERVAL '24 hours'
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  const authSessionDeleted = await purgeTableInBatches(
    ctx,
    false,
    `DELETE FROM tvastar.auth_session
      WHERE id IN (
        SELECT id FROM tvastar.auth_session
         WHERE (revoked_at IS NOT NULL AND revoked_at < $1::timestamptz - INTERVAL '30 days')
            OR (expires_at < $1::timestamptz - INTERVAL '30 days')
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  const authOauthStateDeleted = await purgeTableInBatches(
    ctx,
    false,
    `DELETE FROM tvastar.auth_oauth_state
      WHERE state_hash IN (
        SELECT state_hash FROM tvastar.auth_oauth_state
         WHERE expires_at < $1::timestamptz - INTERVAL '24 hours'
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  const authRateLimitDeleted = await purgeTableInBatches(
    ctx,
    false,
    `DELETE FROM tvastar.auth_rate_limit
      WHERE bucket_key IN (
        SELECT bucket_key FROM tvastar.auth_rate_limit
         WHERE last_hit_at < $1::timestamptz - INTERVAL '7 days'
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  const apiIdempotencyDeleted = await purgeTableInBatches(
    ctx,
    false,
    `DELETE FROM tvastar.api_idempotency
      WHERE id IN (
        SELECT id FROM tvastar.api_idempotency
         WHERE expires_at < $1::timestamptz
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  // commercial: true ensures expired commercial file_upload_session rows are visible under FORCE RLS.
  const fileUploadSessionDeleted = await purgeTableInBatches(
    ctx,
    true,
    `DELETE FROM tvastar.file_upload_session
      WHERE upload_id IN (
        SELECT upload_id FROM tvastar.file_upload_session
         WHERE expires_at < $1::timestamptz - INTERVAL '24 hours'
         LIMIT $2::int
      )`,
    [nowIso],
    maxBatches,
    batchSize,
  );

  const total =
    authOtpDeleted +
    authSessionDeleted +
    authOauthStateDeleted +
    authRateLimitDeleted +
    apiIdempotencyDeleted +
    fileUploadSessionDeleted;
  ctx.recordProcessed(total);

  return {
    authOtpDeleted,
    authSessionDeleted,
    authOauthStateDeleted,
    authRateLimitDeleted,
    apiIdempotencyDeleted,
    fileUploadSessionDeleted,
  };
}

export function createAuthPurgeJob(): RegisteredJobDefinition<AuthPurgeSummary> {
  return {
    jobName: 'auth_token_and_otp_purge',
    lockId: JOB_LOCK_IDS.auth_token_and_otp_purge,
    maxRuntimeMs: 60_000,
    run: (ctx) => runAuthAndEphemeralPurge(ctx),
  };
}

// ---------------------------------------------------------------------------
// Job 19: s3_orphan_upload_sweep (lock 1019, Prefix='tvastar/', commercial: true!)
// Source: specs/015-tvastra-lld/15-files-and-parse.md §3.6
// ---------------------------------------------------------------------------

export interface S3ListedObject {
  readonly key: string;
  readonly lastModified: Date;
  readonly sizeBytes: number;
}

export interface OrphanSweepStorageAdapter {
  listByPrefix(
    prefix: string,
    continuationToken?: string,
  ): Promise<{ readonly objects: readonly S3ListedObject[]; readonly nextToken?: string }>;
  deleteKeys(keys: readonly string[]): Promise<number>;
}

export function createAwsS3OrphanSweepAdapter(opts: {
  readonly bucket: string;
  readonly region: string;
  readonly s3Client?: S3Client;
  readonly timeoutMs?: number;
}): OrphanSweepStorageAdapter {
  const client = opts.s3Client ?? new S3Client({ region: opts.region });
  const timeoutMs = opts.timeoutMs ?? 20_000;

  return {
    async listByPrefix(prefix: string, continuationToken?: string) {
      if (prefix !== REQUIRED_S3_PREFIX) {
        throw new S3PrefixViolationError(`Refused S3 ListObjectsV2 outside "${REQUIRED_S3_PREFIX}": got "${prefix}".`);
      }
      const res = await client.send(
        new ListObjectsV2Command({
          Bucket: opts.bucket,
          Prefix: REQUIRED_S3_PREFIX,
          ContinuationToken: continuationToken,
          MaxKeys: 1000,
        }),
        { abortSignal: AbortSignal.timeout(timeoutMs) },
      );
      const objects: S3ListedObject[] = [];
      for (const item of res.Contents ?? []) {
        if (!item.Key) continue;
        objects.push({
          key: item.Key,
          lastModified: item.LastModified ?? new Date(0),
          sizeBytes: Number(item.Size ?? 0),
        });
      }
      return {
        objects,
        ...(res.IsTruncated && res.NextContinuationToken
          ? { nextToken: res.NextContinuationToken }
          : {}),
      };
    },
    async deleteKeys(keys: readonly string[]): Promise<number> {
      if (keys.length === 0) return 0;
      for (const k of keys) {
        if (!k.startsWith(REQUIRED_S3_PREFIX)) {
          throw new S3PrefixViolationError(`Refused S3 DeleteObjects for key outside "${REQUIRED_S3_PREFIX}": "${k}".`);
        }
      }
      let deleted = 0;
      for (let i = 0; i < keys.length; i += 500) {
        const batch = keys.slice(i, i + 500);
        const res = await client.send(
          new DeleteObjectsCommand({
            Bucket: opts.bucket,
            Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: false },
          }),
          { abortSignal: AbortSignal.timeout(timeoutMs) },
        );
        deleted += res.Deleted?.length ?? batch.length;
      }
      return deleted;
    },
  };
}

const COMMITTED_KEY_PATTERN = /^tvastar\/([0-9a-f]{2})\/([0-9a-f]{64})$/;
const STAGING_KEY_PATTERN =
  /^tvastar\/staging\/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface OrphanS3SweepOptions {
  readonly s3Prefix: string;
  readonly storage: OrphanSweepStorageAdapter;
  /** Committed-object grace window in hours (15-files §3.6: 7d = 168h default). */
  readonly committedGraceHours?: number;
  /** Staging-object grace window in hours (default 24h). */
  readonly stagingGraceHours?: number;
}

export interface OrphanS3SweepSummary {
  readonly scannedObjects: number;
  readonly committedOrphansDeleted: number;
  readonly stagingOrphansDeleted: number;
  readonly expiredSessionsPurged: number;
  readonly commercialRlsVerified: boolean;
}

/**
 * Scheduled Job 19 (`15-files-and-parse.md` §3.6):
 * 1. Strictly enforces `Prefix = 'tvastar/'` (throws `ERR_S3_PREFIX_VIOLATION` on foreign prefix).
 * 2. Lists objects with ZERO DB transaction open.
 * 3. Checks `tvastar.file_blob` in 500-hash batches inside `withWorkerTx(pool, { commercial: true })`
 *    and HARD-ASSERTS `current_setting('app.commercial_allowed', true) = 'on'` before any S3 delete!
 * 4. Deletes verified orphans outside DB tx, purges expired `file_upload_session` rows, and logs audit.
 */
export async function runOrphanS3Sweep(
  ctx: JobExecutionContext,
  options: OrphanS3SweepOptions,
): Promise<OrphanS3SweepSummary> {
  if (options.s3Prefix !== REQUIRED_S3_PREFIX) {
    throw new S3PrefixViolationError(
      `Job 19 refuses to run with S3_PREFIX="${options.s3Prefix}" (expected "${REQUIRED_S3_PREFIX}").`,
    );
  }

  const nowMs = ctx.nowUtc.getTime();
  const committedGraceMs = (options.committedGraceHours ?? 168) * 3_600_000;
  const stagingGraceMs = (options.stagingGraceHours ?? 24) * 3_600_000;

  // Phase 1: List S3 objects under Prefix = 'tvastar/' ONLY (zero DB tx open).
  const candidateCommitted: Array<{ key: string; sha256: string }> = [];
  const expiredStagingKeys: string[] = [];
  let scannedObjects = 0;
  let continuationToken: string | undefined;

  do {
    const page = await options.storage.listByPrefix(REQUIRED_S3_PREFIX, continuationToken);
    for (const obj of page.objects) {
      if (!obj.key.startsWith(REQUIRED_S3_PREFIX)) {
        throw new S3PrefixViolationError(
          `S3 list returned key outside "${REQUIRED_S3_PREFIX}": "${obj.key}".`,
        );
      }
      scannedObjects += 1;
      const ageMs = nowMs - obj.lastModified.getTime();

      const committedMatch = COMMITTED_KEY_PATTERN.exec(obj.key);
      if (committedMatch) {
        const shard = committedMatch[1]!;
        const sha256 = committedMatch[2]!;
        if (shard === sha256.slice(0, 2) && ageMs > committedGraceMs) {
          candidateCommitted.push({ key: obj.key, sha256 });
        }
        continue;
      }

      if (STAGING_KEY_PATTERN.test(obj.key) && ageMs > stagingGraceMs) {
        expiredStagingKeys.push(obj.key);
      }
    }
    continuationToken = page.nextToken;
  } while (continuationToken !== undefined);

  // Phase 2: Batch-check file_blob existence under withWorkerTx { commercial: true }.
  // CRITICAL (15-files §3.6): Assert current_setting('app.commercial_allowed', true) = 'on'
  // BEFORE trusting absence from file_blob or issuing any S3 DeleteObjects call!
  const verifiedOrphanCommittedKeys: string[] = [];
  let commercialRlsVerified = false;

  if (candidateCommitted.length === 0) {
    // Still verify commercial=on RLS setting explicitly before deleting staging keys.
    await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
      const check = await tx.query<{ commercial_allowed: string | null; scope_all: string | null }>(
        `SELECT current_setting('app.commercial_allowed', true) AS commercial_allowed,
                current_setting('app.scope_all', true) AS scope_all`,
      );
      const row = check.rows[0];
      if (row?.commercial_allowed !== 'on' || row?.scope_all !== 'on') {
        throw new CommercialRlsAssertionError(
          row?.commercial_allowed ?? null,
          row?.scope_all ?? null,
        );
      }
      commercialRlsVerified = true;
    });
  } else {
    for (let i = 0; i < candidateCommitted.length; i += 500) {
      const batch = candidateCommitted.slice(i, i + 500);
      const hashes = batch.map((b) => b.sha256);

      const presentSet = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        const check = await tx.query<{ commercial_allowed: string | null; scope_all: string | null }>(
          `SELECT current_setting('app.commercial_allowed', true) AS commercial_allowed,
                  current_setting('app.scope_all', true) AS scope_all`,
        );
        const setting = check.rows[0];
        if (setting?.commercial_allowed !== 'on' || setting?.scope_all !== 'on') {
          throw new CommercialRlsAssertionError(
            setting?.commercial_allowed ?? null,
            setting?.scope_all ?? null,
          );
        }
        commercialRlsVerified = true;

        const res = await tx.query<{ sha256: string }>(
          'SELECT sha256 FROM tvastar.file_blob WHERE sha256 = ANY($1::text[])',
          [hashes],
        );
        return new Set(res.rows.map((r) => r.sha256));
      });

      for (const item of batch) {
        if (!presentSet.has(item.sha256)) {
          verifiedOrphanCommittedKeys.push(item.key);
        }
      }
    }
  }

  if (!commercialRlsVerified) {
    throw new CommercialRlsAssertionError(null, null);
  }

  // Phase 3: Delete verified orphans in S3 with ZERO DB tx open.
  const allDeleteKeys = [...verifiedOrphanCommittedKeys, ...expiredStagingKeys];
  for (const k of allDeleteKeys) {
    if (!k.startsWith(REQUIRED_S3_PREFIX)) {
      throw new S3PrefixViolationError(`Refused orphan delete outside "${REQUIRED_S3_PREFIX}": "${k}".`);
    }
  }

  let committedOrphansDeleted = 0;
  let stagingOrphansDeleted = 0;

  if (verifiedOrphanCommittedKeys.length > 0) {
    committedOrphansDeleted = await options.storage.deleteKeys(verifiedOrphanCommittedKeys);
  }
  if (expiredStagingKeys.length > 0) {
    stagingOrphansDeleted = await options.storage.deleteKeys(expiredStagingKeys);
  }

  // Phase 4: Purge expired file_upload_session rows + write audit_event + optional tool_admin alert.
  const expiredSessionsPurged = await withWorkerTx(
    ctx.pool,
    { commercial: true, systemSweep: true },
    async (tx) => {
      const delRes = await tx.query(
        `DELETE FROM tvastar.file_upload_session
          WHERE expires_at < $1::timestamptz - INTERVAL '24 hours'`,
        [ctx.nowUtc.toISOString()],
      );
      const purgedCount = delRes.rowCount ?? 0;

      await recordAuditEvent(tx, {
        storeId: null,
        actorUserId: null,
        originCode: AUDIT_ORIGIN_CODE.worker,
        eventTypeCode: AUDIT_EVENT_TYPE_FILE_ORPHAN_SWEEP,
        subjectTable: 'file_blob',
        subjectId: 'orphan_sweep',
        delta: {
          reason_code: 'orphan_s3_sweep_completed',
          row_count: committedOrphansDeleted + stagingOrphansDeleted,
          meta: {
            scanned_objects: scannedObjects,
            committed_orphans_deleted: committedOrphansDeleted,
            staging_orphans_deleted: stagingOrphansDeleted,
            expired_sessions_purged: purgedCount,
          },
        },
        effectiveAt: ctx.nowUtc,
      });

      if (committedOrphansDeleted > 20) {
        await ensureToolAdminRepairTask(tx, {
          subjectTable: 'file_blob',
          subjectId: `orphan_sweep:${indiaDateFromInstant(ctx.nowUtc)}`,
          storeId: null,
          titleSummary: `Inspect high orphan S3 upload count (${committedOrphansDeleted})`,
          blockedSummary: `Orphan S3 sweep removed ${committedOrphansDeleted} unreferenced objects under tvastar/.`,
          targetScreenId: 's_notifications',
          nowUtc: ctx.nowUtc,
        });
      }

      return purgedCount;
    },
  );

  ctx.recordProcessed(committedOrphansDeleted + stagingOrphansDeleted + expiredSessionsPurged);

  return {
    scannedObjects,
    committedOrphansDeleted,
    stagingOrphansDeleted,
    expiredSessionsPurged,
    commercialRlsVerified,
  };
}

export function createOrphanS3SweepJob(
  options: OrphanS3SweepOptions,
): RegisteredJobDefinition<OrphanS3SweepSummary> {
  return {
    jobName: 's3_orphan_upload_sweep',
    lockId: JOB_LOCK_IDS.s3_orphan_upload_sweep,
    maxRuntimeMs: 300_000,
    run: (ctx) => runOrphanS3Sweep(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 20: worker_deadman_watchdog (lock 1020, D6 / I18)
// ---------------------------------------------------------------------------

export interface DeadmanWatchedJob {
  readonly jobName: string;
  readonly release: WorkerRelease;
  readonly stalenessBudgetMs: number;
}

export interface DeadmanWatchdogOptions {
  readonly enabledReleases: ReadonlySet<WorkerRelease>;
  readonly watchedJobs: readonly DeadmanWatchedJob[];
  readonly getSchedulerStartedAt: () => Date;
  readonly appBaseUrl: string;
}

export interface DeadmanWatchdogSummary {
  readonly staleJobs: readonly string[];
  readonly alertsQueued: number;
}

export async function runWorkerDeadmanWatchdog(
  ctx: JobExecutionContext,
  options: DeadmanWatchdogOptions,
): Promise<DeadmanWatchdogSummary> {
  const todayIst = indiaDateFromInstant(ctx.nowUtc);
  const nowMs = ctx.nowUtc.getTime();
  const schedulerStartMs = options.getSchedulerStartedAt().getTime();
  const activeJobs = options.watchedJobs.filter(
    (j) =>
      options.enabledReleases.has(j.release) &&
      j.jobName !== 'worker_deadman_watchdog',
  );

  if (activeJobs.length === 0) {
    return { staleJobs: [], alertsQueued: 0 };
  }

  const runsRes = await ctx.pool.query<{
    job_name: string;
    last_ok_at: Date | string | null;
    zombie_count: string;
  }>(
    `SELECT job_name,
            MAX(finished_at) FILTER (WHERE ok = true) AS last_ok_at,
            COUNT(*) FILTER (WHERE ok IS NULL AND started_at < $1::timestamptz - INTERVAL '30 minutes')::text AS zombie_count
       FROM tvastar.job_run
      WHERE started_at >= $1::timestamptz - INTERVAL '35 days'
      GROUP BY job_name`,
    [ctx.nowUtc.toISOString()],
  );
  const byJob = new Map(runsRes.rows.map((r) => [r.job_name, r]));

  const staleJobs: string[] = [];
  for (const job of activeJobs) {
    const stat = byJob.get(job.jobName);
    const zombieCount = Number(stat?.zombie_count ?? 0);
    const lastOk =
      stat?.last_ok_at instanceof Date
        ? stat.last_ok_at
        : typeof stat?.last_ok_at === 'string'
          ? new Date(stat.last_ok_at)
          : null;

    const pastWarmup = nowMs - schedulerStartMs > job.stalenessBudgetMs;
    const isStale =
      zombieCount > 0 ||
      (pastWarmup && (lastOk === null || nowMs - lastOk.getTime() > job.stalenessBudgetMs));

    if (isStale) {
      staleJobs.push(job.jobName);
    }
  }

  let alertsQueued = 0;
  const bucket4h = Math.floor(ctx.nowUtc.getUTCHours() / 4);

  for (const staleJobName of staleJobs) {
    ctx.logger.log({
      level: 'error',
      code: 'ERR_WORKER_DEADMAN_STALE',
      job_name: staleJobName,
      message: `Worker job "${staleJobName}" exceeded staleness budget`,
    });

    await ctx.runItem(`deadman:${staleJobName}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        await ensureToolAdminRepairTask(tx, {
          subjectTable: 'job_run',
          subjectId: staleJobName,
          storeId: null,
          titleSummary: `Investigate stale worker job: ${staleJobName}`,
          blockedSummary: `Job ${staleJobName} has no recent ok=true run within its deadman budget.`,
          targetScreenId: 's_notifications',
          nowUtc: ctx.nowUtc,
        });

        const adminsRes = await tx.query<{ user_id: string }>(
          `SELECT u.id::text AS user_id
             FROM tvastar.user_role_grant urg
             JOIN tvastar.app_user u ON u.id = urg.user_id
            WHERE urg.role_code = $1::smallint
              AND urg.revoked_at IS NULL
              AND u.active = true
              AND u.is_outside = false`,
          [ROLE_CODE.TOOL_ADMIN],
        );

        for (const admin of adminsRes.rows) {
          const inserted = await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `deadman:${staleJobName}:${todayIst}:${bucket4h}:${admin.user_id}:${NOTIFICATION_CHANNEL.SLACK}`,
              storeId: null,
              recipientUserId: admin.user_id,
              channelCode: NOTIFICATION_CHANNEL.SLACK,
              noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
              targetScreenId: 's_notifications',
              payload: {
                schemaVersion: 1,
                templateKey: 'deadman_alert',
                storeId: null,
                storeCode: null,
                stepKey: null,
                title: `Worker deadman alert: ${staleJobName}`,
                bodyLines: [
                  `Job "${staleJobName}" exceeded its expected freshness window on ${todayIst}.`,
                ],
                deepLinkUrl: `${options.appBaseUrl}/s_notifications`,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );
          if (inserted !== null) alertsQueued += 1;
        }
      });
    });
  }

  return { staleJobs, alertsQueued };
}

export function createDeadmanWatchdogJob(
  options: DeadmanWatchdogOptions,
): RegisteredJobDefinition<DeadmanWatchdogSummary> {
  return {
    jobName: 'worker_deadman_watchdog',
    lockId: JOB_LOCK_IDS.worker_deadman_watchdog,
    maxRuntimeMs: 30_000,
    run: (ctx) => runWorkerDeadmanWatchdog(ctx, options),
  };
}
