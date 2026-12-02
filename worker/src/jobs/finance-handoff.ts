// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/jobs/finance-handoff.ts
// Job 16 (finance_tracker_handoff_push, lock 1016) & Job 17 (finance_tracker_status_sync, lock 1017).
// Uses withWorkerTx { commercial: true }. Strict integer paise minor units (E3), zero payment promises (DM-W431).
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §4.16 & §4.17.

import {
  ADVANCE_PI_STATUS,
  FINAL_BILL_STATUS,
  FINANCE_HANDOFF_KIND,
  FINANCE_HANDOFF_STATUS,
  NOTIFICATION_CHANNEL,
  PAYMENT_KIND,
  ROLE_CODE,
  TASK_STATUS,
  UPLOADED_PO_STATUS,
  isValidIsoDate,
  rupeesToPaise,
  safePaiseNumber,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  withWorkerTx,
} from '@tvastar/db';
import type { FinanceTrackerMode } from '../config.js';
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

export const AUDIT_EVENT_TYPE_FINANCE_HANDOFF = 9918 as const;

const FINANCE_RETRY_BACKOFF_MINUTES: readonly number[] = [1, 5, 15, 30];
const FINANCE_MAX_ATTEMPTS = 5;

// ---------------------------------------------------------------------------
// Pluggable Finance Tracker Adapter (integer paise only, zero payment promises)
// ---------------------------------------------------------------------------

export interface FinanceHandoffPushPayload {
  readonly idempotency_key: string;
  readonly store_id: string;
  readonly store_code: string | null;
  readonly vendor_company_id: string | null;
  readonly vendor_name: string | null;
  readonly handoff_kind_code: number;
  readonly subject_table: string;
  readonly subject_id: string;
  /** Integer minor-unit paise (E3, never float). */
  readonly base_amount_paise: number;
  readonly tax_paise: number;
  readonly due_now_paise: number;
  readonly currency_code: 'INR';
  readonly file_link_url: string | null;
}

export type FinancePushResult =
  | { readonly outcome: 'manual_queue' }
  | { readonly outcome: 'accepted'; readonly externalTrackerRef: string }
  | { readonly outcome: 'retry'; readonly errorCode: string }
  | { readonly outcome: 'failed'; readonly errorCode: string };

export type FinanceStatusSyncResult =
  | { readonly status: 'pending' }
  | {
      readonly status: 'paid';
      readonly utrRef: string;
      readonly paidOn: string; // YYYY-MM-DD
      /** Integer paise OR exact decimal rupee string parsed via BigInt (E3, zero float). */
      readonly amountPaise?: number | bigint;
      readonly amountRupeesDecimal?: string;
      readonly taxPaise?: number | bigint;
      readonly taxRupeesDecimal?: string;
    }
  | { readonly status: 'transient_error'; readonly errorCode: string };

export interface FinanceTrackerAdapter {
  readonly mode: FinanceTrackerMode;
  pushHandoff(payload: FinanceHandoffPushPayload): Promise<FinancePushResult>;
  fetchStatus(
    externalTrackerRef: string,
    idempotencyKey: string,
  ): Promise<FinanceStatusSyncResult>;
}

/** Pilot fallback adapter when FINANCE_TRACKER_MODE=manual (leaves rows visible in queue without errors). */
export class ManualFinanceTrackerAdapter implements FinanceTrackerAdapter {
  readonly mode = 'manual' as const;

  async pushHandoff(_payload: FinanceHandoffPushPayload): Promise<FinancePushResult> {
    return { outcome: 'manual_queue' };
  }

  async fetchStatus(): Promise<FinanceStatusSyncResult> {
    return { status: 'pending' };
  }
}

export class WebhookFinanceTrackerAdapter implements FinanceTrackerAdapter {
  readonly mode = 'webhook' as const;
  private readonly pushUrl: string;
  private readonly statusBaseUrl: string;
  private readonly authHeader: string | null;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(opts: {
    pushUrl: string;
    statusBaseUrl?: string;
    authHeader?: string | null;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }) {
    this.pushUrl = opts.pushUrl;
    this.statusBaseUrl = opts.statusBaseUrl ?? opts.pushUrl;
    this.authHeader = opts.authHeader ?? null;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 15_000;
  }

  async pushHandoff(payload: FinanceHandoffPushPayload): Promise<FinancePushResult> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Idempotency-Key': payload.idempotency_key,
      };
      if (this.authHeader) headers.Authorization = this.authHeader;

      const res = await this.fetchImpl(this.pushUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (res.status === 429 || res.status >= 500) {
        return { outcome: 'retry', errorCode: `FINANCE_HTTP_${res.status}` };
      }
      if (res.status >= 400) {
        return { outcome: 'failed', errorCode: `FINANCE_HTTP_${res.status}` };
      }

      const body = (await res.json()) as { external_tracker_ref?: string; ref?: string; id?: string };
      const ref = body.external_tracker_ref ?? body.ref ?? body.id;
      if (!ref || typeof ref !== 'string') {
        return { outcome: 'failed', errorCode: 'FINANCE_MISSING_TRACKER_REF' };
      }
      return { outcome: 'accepted', externalTrackerRef: ref.trim() };
    } catch {
      return { outcome: 'retry', errorCode: 'FINANCE_NETWORK_ERROR' };
    }
  }

  async fetchStatus(
    externalTrackerRef: string,
    idempotencyKey: string,
  ): Promise<FinanceStatusSyncResult> {
    try {
      const url = `${this.statusBaseUrl.replace(/\/+$/, '')}/${encodeURIComponent(
        externalTrackerRef,
      )}?idempotency_key=${encodeURIComponent(idempotencyKey)}`;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (this.authHeader) headers.Authorization = this.authHeader;

      const res = await this.fetchImpl(url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (res.status === 429 || res.status >= 500) {
        return { status: 'transient_error', errorCode: `FINANCE_SYNC_HTTP_${res.status}` };
      }
      if (!res.ok) {
        return { status: 'pending' };
      }
      const json = (await res.json()) as {
        paid?: boolean;
        utr_ref?: string;
        paid_on?: string;
        amount_paise?: number;
        amount_rupees?: string;
        tax_paise?: number;
        tax_rupees?: string;
      };
      if (json.paid === true && typeof json.utr_ref === 'string' && typeof json.paid_on === 'string') {
        return {
          status: 'paid',
          utrRef: json.utr_ref.trim(),
          paidOn: json.paid_on.trim(),
          ...(typeof json.amount_paise === 'number' ? { amountPaise: json.amount_paise } : {}),
          ...(typeof json.amount_rupees === 'string' ? { amountRupeesDecimal: json.amount_rupees } : {}),
          ...(typeof json.tax_paise === 'number' ? { taxPaise: json.tax_paise } : {}),
          ...(typeof json.tax_rupees === 'string' ? { taxRupeesDecimal: json.tax_rupees } : {}),
        };
      }
      return { status: 'pending' };
    } catch {
      return { status: 'transient_error', errorCode: 'FINANCE_SYNC_NETWORK_ERROR' };
    }
  }
}

export function createFinanceTrackerAdapter(
  mode: FinanceTrackerMode,
  configJson: string | null,
): FinanceTrackerAdapter {
  if (mode === 'manual') {
    return new ManualFinanceTrackerAdapter();
  }
  if (configJson) {
    try {
      const parsed = JSON.parse(configJson) as {
        push_url?: string;
        status_base_url?: string;
        auth_header?: string;
      };
      if (typeof parsed.push_url === 'string' && parsed.push_url.trim().length > 0) {
        return new WebhookFinanceTrackerAdapter({
          pushUrl: parsed.push_url.trim(),
          statusBaseUrl: parsed.status_base_url?.trim(),
          authHeader: parsed.auth_header ?? null,
        });
      }
    } catch {
      // Fallback handled below
    }
  }
  return new ManualFinanceTrackerAdapter();
}

// ---------------------------------------------------------------------------
// Job 16: finance_tracker_handoff_push (lock 1016, commercial: true)
// ---------------------------------------------------------------------------

interface ClaimedHandoffRow {
  readonly id: string;
  readonly idempotency_key: string;
  readonly store_id: string;
  readonly store_code: string | null;
  readonly pm_user_id: string | null;
  readonly vendor_company_id: string | null;
  readonly vendor_name: string | null;
  readonly handoff_kind_code: number;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly attempt_count: number;
  readonly base_amount_paise: string;
  readonly tax_paise: string;
  readonly due_now_paise: string;
  readonly file_id: string | null;
}

export interface FinanceHandoffPushOptions {
  readonly adapter: FinanceTrackerAdapter;
  readonly appBaseUrl: string;
  readonly maxAttempts?: number;
  readonly batchSize?: number;
}

export interface FinanceHandoffPushSummary {
  readonly claimed: number;
  readonly passed: number;
  readonly deferredManual: number;
  readonly retrying: number;
  readonly failed: number;
}

export async function runFinanceHandoffPush(
  ctx: JobExecutionContext,
  options: FinanceHandoffPushOptions,
): Promise<FinanceHandoffPushSummary> {
  if (options.adapter.mode === 'manual') {
    return { claimed: 0, passed: 0, deferredManual: 0, retrying: 0, failed: 0 };
  }

  const batchSize = options.batchSize ?? 20;
  const maxAttempts = options.maxAttempts ?? FINANCE_MAX_ATTEMPTS;

  // TX 1: Claim 8810 rows with FOR UPDATE SKIP LOCKED + load integer paise amounts, commit before HTTP.
  const rows = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
    const res = await tx.query<ClaimedHandoffRow>(
      `SELECT h.id::text AS id,
              h.idempotency_key,
              h.store_id::text AS store_id,
              s.store_code,
              s.pm_user_id::text AS pm_user_id,
              h.vendor_company_id::text AS vendor_company_id,
              vc.legal_name AS vendor_name,
              h.handoff_kind_code,
              h.subject_table,
              h.subject_id::text AS subject_id,
              h.attempt_count,
              COALESCE(
                CASE
                  WHEN h.subject_table = 'po_advance_pi' THEN pi.pi_amount_paise
                  WHEN h.subject_table = 'final_bill' THEN COALESCE(fb.payable_base_paise, fb.billed_base_paise)
                  ELSE 0
                END,
                0
              )::text AS base_amount_paise,
              COALESCE(
                CASE
                  WHEN h.subject_table = 'po_advance_pi' THEN pi.tax_paise
                  WHEN h.subject_table = 'final_bill' THEN COALESCE(fb.payable_tax_paise, fb.billed_tax_paise)
                  ELSE 0
                END,
                0
              )::text AS tax_paise,
              COALESCE(
                CASE
                  WHEN h.subject_table = 'po_advance_pi' THEN COALESCE(pi.pi_amount_paise, 0) + COALESCE(pi.tax_paise, 0)
                  WHEN h.subject_table = 'final_bill' THEN COALESCE(fb.due_now_paise, fb.billed_base_paise + fb.billed_tax_paise)
                  ELSE 0
                END,
                0
              )::text AS due_now_paise,
              COALESCE(pi.source_file_id::text, fb.bill_file_id::text) AS file_id
         FROM tvastar.finance_tracker_handoff h
         JOIN tvastar.store s ON s.id = h.store_id
         LEFT JOIN tvastar.vendor_company vc ON vc.id = h.vendor_company_id
         LEFT JOIN tvastar.po_advance_pi pi
           ON h.subject_table = 'po_advance_pi' AND pi.id = h.subject_id
         LEFT JOIN tvastar.final_bill fb
           ON h.subject_table = 'final_bill' AND fb.id = h.subject_id
        WHERE h.status_code = $1::smallint
          AND (h.next_retry_at IS NULL OR h.next_retry_at <= $2::timestamptz)
        ORDER BY h.created_at ASC, h.id ASC
        LIMIT $3::int
        FOR UPDATE OF h SKIP LOCKED`,
      [FINANCE_HANDOFF_STATUS.QUEUED, ctx.nowUtc.toISOString(), batchSize],
    );
    return res.rows;
  });

  let passed = 0;
  let deferredManual = 0;
  let retrying = 0;
  let failed = 0;

  for (const row of rows) {
    await ctx.runItem(`finance_push:${row.id}`, async () => {
      const payload: FinanceHandoffPushPayload = {
        idempotency_key: row.idempotency_key,
        store_id: row.store_id,
        store_code: row.store_code,
        vendor_company_id: row.vendor_company_id,
        vendor_name: row.vendor_name,
        handoff_kind_code: Number(row.handoff_kind_code),
        subject_table: row.subject_table,
        subject_id: row.subject_id,
        base_amount_paise: safePaiseNumber(BigInt(row.base_amount_paise)),
        tax_paise: safePaiseNumber(BigInt(row.tax_paise)),
        due_now_paise: safePaiseNumber(BigInt(row.due_now_paise)),
        currency_code: 'INR',
        file_link_url: row.file_id ? `${options.appBaseUrl}/api/v1/files/${row.file_id}` : null,
      };

      // External I/O outside any DB transaction
      const pushRes = await options.adapter.pushHandoff(payload);
      if (pushRes.outcome === 'manual_queue') {
        deferredManual += 1;
        return;
      }

      const nextAttempt = Number(row.attempt_count) + 1;

      // TX 2: Record outcome
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        if (pushRes.outcome === 'accepted') {
          await executeStateTransition(tx, {
            fromCode: FINANCE_HANDOFF_STATUS.QUEUED,
            toCode: FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE,
            roleCodes: [SYSTEM_WORKER_ROLE_CODE],
            subjectTable: 'finance_tracker_handoff',
            subjectId: row.id,
            storeId: row.store_id,
            originCode: AUDIT_ORIGIN_CODE.worker,
            eventTypeCode: AUDIT_EVENT_TYPE_FINANCE_HANDOFF,
            guardContext: { flags: { finance_connector_accepted: true } },
            delta: {
              before: { status_code: FINANCE_HANDOFF_STATUS.QUEUED },
              after: { status_code: FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE },
              reason_code: 'finance_connector_accepted',
              meta: {
                handoff_kind_code: Number(row.handoff_kind_code),
                base_amount_paise: payload.base_amount_paise,
                tax_paise: payload.tax_paise,
                due_now_paise: payload.due_now_paise,
              },
            },
            effectiveAt: ctx.nowUtc,
            applyProjection: async () => {
              await tx.query(
                `UPDATE tvastar.finance_tracker_handoff
                    SET status_code          = $2::smallint,
                        external_tracker_ref = $3,
                        passed_at            = $4::timestamptz,
                        attempt_count        = $5::smallint,
                        last_error_text      = NULL,
                        version              = version + 1
                  WHERE id = $1::bigint
                    AND status_code = $6::smallint`,
                [
                  row.id,
                  FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE,
                  pushRes.externalTrackerRef,
                  ctx.nowUtc.toISOString(),
                  nextAttempt,
                  FINANCE_HANDOFF_STATUS.QUEUED,
                ],
              );
            },
          });
          passed += 1;
          return;
        }

        if (pushRes.outcome === 'retry' && nextAttempt < maxAttempts) {
          const backoffMin =
            FINANCE_RETRY_BACKOFF_MINUTES[
              Math.min(nextAttempt - 1, FINANCE_RETRY_BACKOFF_MINUTES.length - 1)
            ] ?? 30;
          const nextRetryAt = new Date(ctx.nowUtc.getTime() + backoffMin * 60_000);
          await tx.query(
            `UPDATE tvastar.finance_tracker_handoff
                SET attempt_count   = $2::smallint,
                    next_retry_at   = $3::timestamptz,
                    last_error_text = $4,
                    version         = version + 1
              WHERE id = $1::bigint
                AND status_code = $5::smallint`,
            [
              row.id,
              nextAttempt,
              nextRetryAt.toISOString(),
              pushRes.errorCode.slice(0, 300),
              FINANCE_HANDOFF_STATUS.QUEUED,
            ],
          );
          retrying += 1;
          return;
        }

        // Terminal error or retries exhausted -> 8840 Failed + tool_admin task + Slack alert (no rupee amounts, no payment promises)
        const errorCode =
          pushRes.outcome === 'retry' ? 'ERR_FINANCE_HANDOFF_FAILED' : pushRes.errorCode;

        await executeStateTransition(tx, {
          fromCode: FINANCE_HANDOFF_STATUS.QUEUED,
          toCode: FINANCE_HANDOFF_STATUS.FAILED,
          roleCodes: [SYSTEM_WORKER_ROLE_CODE],
          subjectTable: 'finance_tracker_handoff',
          subjectId: row.id,
          storeId: row.store_id,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_FINANCE_HANDOFF,
          guardContext: { flags: { finance_connector_error: true } },
          delta: {
            before: { status_code: FINANCE_HANDOFF_STATUS.QUEUED },
            after: { status_code: FINANCE_HANDOFF_STATUS.FAILED },
            reason_code: 'ERR_FINANCE_HANDOFF_FAILED',
            meta: { attempt_count: nextAttempt },
          },
          effectiveAt: ctx.nowUtc,
          applyProjection: async () => {
            await tx.query(
              `UPDATE tvastar.finance_tracker_handoff
                  SET status_code     = $2::smallint,
                      attempt_count   = $3::smallint,
                      last_error_text = $4,
                      version         = version + 1
                WHERE id = $1::bigint
                  AND status_code = $5::smallint`,
              [
                row.id,
                FINANCE_HANDOFF_STATUS.FAILED,
                nextAttempt,
                errorCode.slice(0, 300),
                FINANCE_HANDOFF_STATUS.QUEUED,
              ],
            );
          },
        });

        await ensureToolAdminRepairTask(tx, {
          subjectTable: 'finance_tracker_handoff',
          subjectId: row.id,
          storeId: row.store_id,
          titleSummary: `Repair Finance tracker handoff (#${row.id})`,
          blockedSummary: 'Finance tracker push failed; proceed via manual handoff or retry.',
          targetScreenId:
            Number(row.handoff_kind_code) === FINANCE_HANDOFF_KIND.FINAL_BILL
              ? 's_ch6_payment'
              : 's_ch2_pi',
          nowUtc: ctx.nowUtc,
        });

        const alertUsersRes = await tx.query<{ user_id: string }>(
          `SELECT DISTINCT u.id::text AS user_id
             FROM tvastar.user_role_grant urg
             JOIN tvastar.app_user u ON u.id = urg.user_id
            WHERE urg.role_code IN ($1::smallint, $2::smallint)
              AND urg.revoked_at IS NULL
              AND u.active = true
              AND u.is_outside = false`,
          [ROLE_CODE.TOOL_ADMIN, ROLE_CODE.FINANCE],
        );
        const recipients = new Set(alertUsersRes.rows.map((r) => r.user_id));
        if (row.pm_user_id !== null) recipients.add(row.pm_user_id);

        const targetScreen =
          Number(row.handoff_kind_code) === FINANCE_HANDOFF_KIND.FINAL_BILL
            ? 's_ch6_payment'
            : 's_ch2_pi';
        for (const userId of recipients) {
          await enqueueOutboxNotification(
            tx,
            {
              dedupeKey: `finfail:${row.id}:${userId}:${NOTIFICATION_CHANNEL.SLACK}`,
              storeId: row.store_id,
              recipientUserId: userId,
              channelCode: NOTIFICATION_CHANNEL.SLACK,
              noticeKindCode: NOTICE_KIND_CODE.ESCALATION_OR_EXCEPTION,
              targetScreenId: targetScreen,
              payload: {
                schemaVersion: 1,
                templateKey: 'finance_handoff_failed',
                storeId: Number(row.store_id),
                storeCode: row.store_code,
                stepKey: null,
                title: 'Finance tracker handoff needs manual transfer',
                bodyLines: [
                  'Automatic pass-through to the Finance tracker failed. Open the record to pass details manually.',
                ],
                deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/${targetScreen}`,
                stageLine: null,
              },
              nextRetryAt: ctx.nowUtc,
            },
            options.appBaseUrl,
          );
        }

        failed += 1;
      });
    });
  }

  return { claimed: rows.length, passed, deferredManual, retrying, failed };
}

export function createFinanceHandoffPushJob(
  options: FinanceHandoffPushOptions,
): RegisteredJobDefinition<FinanceHandoffPushSummary> {
  return {
    jobName: 'finance_tracker_handoff_push',
    lockId: JOB_LOCK_IDS.finance_tracker_handoff_push,
    maxRuntimeMs: 60_000,
    run: (ctx) => runFinanceHandoffPush(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 17: finance_tracker_status_sync (lock 1017, commercial: true)
// ---------------------------------------------------------------------------

export interface FinanceStatusSyncOptions {
  readonly adapter: FinanceTrackerAdapter;
  readonly appBaseUrl: string;
  readonly batchSize?: number;
}

export interface FinanceStatusSyncSummary {
  readonly checked: number;
  readonly syncedPaid: number;
  readonly transientErrors: number;
}

function parseStrictPaise(
  paiseInput: number | bigint | undefined,
  rupeesDecimal: string | undefined,
  fallbackBigInt: bigint,
): bigint {
  if (typeof paiseInput === 'bigint') return paiseInput;
  if (typeof paiseInput === 'number') {
    if (!Number.isSafeInteger(paiseInput)) {
      throw new RangeError('Finance sync amount_paise must be a safe integer (E3).');
    }
    return BigInt(paiseInput);
  }
  if (typeof rupeesDecimal === 'string' && rupeesDecimal.trim().length > 0) {
    return rupeesToPaise(rupeesDecimal);
  }
  return fallbackBigInt;
}

export async function runFinanceStatusSync(
  ctx: JobExecutionContext,
  options: FinanceStatusSyncOptions,
): Promise<FinanceStatusSyncSummary> {
  if (options.adapter.mode === 'manual') {
    return { checked: 0, syncedPaid: 0, transientErrors: 0 };
  }

  const batchSize = options.batchSize ?? 100;

  const pendingRows = await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
    const res = await tx.query<{
      id: string;
      idempotency_key: string;
      store_id: string;
      store_code: string | null;
      pm_user_id: string | null;
      vendor_company_id: string | null;
      handoff_kind_code: number;
      subject_table: string;
      subject_id: string;
      external_tracker_ref: string;
    }>(
      `SELECT h.id::text AS id,
              h.idempotency_key,
              h.store_id::text AS store_id,
              s.store_code,
              s.pm_user_id::text AS pm_user_id,
              h.vendor_company_id::text AS vendor_company_id,
              h.handoff_kind_code,
              h.subject_table,
              h.subject_id::text AS subject_id,
              h.external_tracker_ref
         FROM tvastar.finance_tracker_handoff h
         JOIN tvastar.store s ON s.id = h.store_id
        WHERE h.status_code = $1::smallint
          AND h.external_tracker_ref IS NOT NULL
        ORDER BY h.synced_at ASC NULLS FIRST, h.id ASC
        LIMIT $2::int`,
      [FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE, batchSize],
    );
    return res.rows;
  });

  let syncedPaid = 0;
  let transientErrors = 0;

  for (const row of pendingRows) {
    await ctx.runItem(`finance_sync:${row.id}`, async () => {
      // External I/O outside DB transaction
      const syncRes = await options.adapter.fetchStatus(
        row.external_tracker_ref,
        row.idempotency_key,
      );

      if (syncRes.status === 'transient_error') {
        transientErrors += 1;
        return;
      }

      if (syncRes.status === 'pending') {
        await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
          await tx.query(
            `UPDATE tvastar.finance_tracker_handoff
                SET synced_at = $2::timestamptz,
                    version   = version + 1
              WHERE id = $1::bigint`,
            [row.id, ctx.nowUtc.toISOString()],
          );
        });
        return;
      }

      const utrRef = syncRes.utrRef.trim();
      const paidOn = syncRes.paidOn.trim();
      if (utrRef.length === 0 || !isValidIsoDate(paidOn)) {
        throw new Error(`Invalid UTR/paid_on from finance tracker for handoff ${row.id}`);
      }

      // TX 2: Lock store, append payment_record, flip 8820 -> 8830, and transition subject (DM-W431).
      await withWorkerTx(ctx.pool, { commercial: true }, async (tx) => {
        await tx.query('SELECT id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE', [
          row.store_id,
        ]);

        const lockHandoff = await tx.query<{ status_code: number }>(
          'SELECT status_code FROM tvastar.finance_tracker_handoff WHERE id = $1::bigint FOR UPDATE',
          [row.id],
        );
        if (lockHandoff.rows[0]?.status_code !== FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE) {
          return;
        }

        const kind = Number(row.handoff_kind_code);
        let paymentKindCode: number;
        let uploadedPoId: string | null = null;
        let poAdvancePiId: string | null = null;
        let finalBillId: string | null = null;
        let vendorCompanyId = row.vendor_company_id;
        let fallbackBasePaise = 0n;
        let fallbackTaxPaise = 0n;

        if (kind === FINANCE_HANDOFF_KIND.GC_ADVANCE_PI || kind === FINANCE_HANDOFF_KIND.CH3_VENDOR_ADVANCE) {
          paymentKindCode =
            kind === FINANCE_HANDOFF_KIND.GC_ADVANCE_PI
              ? PAYMENT_KIND.CH2_GC_EARLY_ADVANCE
              : PAYMENT_KIND.CH3_PACKAGE_ADVANCE;
          poAdvancePiId = row.subject_id;
          const piRes = await tx.query<{
            uploaded_po_id: string | null;
            vendor_company_id: string;
            pi_amount_paise: string | null;
            tax_paise: string;
          }>(
            `SELECT uploaded_po_id::text AS uploaded_po_id,
                    vendor_company_id::text AS vendor_company_id,
                    pi_amount_paise::text AS pi_amount_paise,
                    tax_paise::text AS tax_paise
               FROM tvastar.po_advance_pi
              WHERE id = $1::bigint`,
            [row.subject_id],
          );
          const pi = piRes.rows[0];
          if (!pi) throw new Error(`po_advance_pi ${row.subject_id} not found`);
          uploadedPoId = kind === FINANCE_HANDOFF_KIND.GC_ADVANCE_PI ? null : pi.uploaded_po_id;
          vendorCompanyId = vendorCompanyId ?? pi.vendor_company_id;
          fallbackBasePaise = BigInt(pi.pi_amount_paise ?? '0');
          fallbackTaxPaise = BigInt(pi.tax_paise ?? '0');
        } else {
          paymentKindCode = PAYMENT_KIND.FINAL_BILL_SETTLEMENT;
          finalBillId = row.subject_id;
          const fbRes = await tx.query<{
            uploaded_po_id: string;
            vendor_company_id: string;
            due_now_paise: string | null;
            billed_base_paise: string;
            billed_tax_paise: string;
          }>(
            `SELECT uploaded_po_id::text AS uploaded_po_id,
                    vendor_company_id::text AS vendor_company_id,
                    due_now_paise::text AS due_now_paise,
                    billed_base_paise::text AS billed_base_paise,
                    billed_tax_paise::text AS billed_tax_paise
               FROM tvastar.final_bill
              WHERE id = $1::bigint`,
            [row.subject_id],
          );
          const fb = fbRes.rows[0];
          if (!fb) throw new Error(`final_bill ${row.subject_id} not found`);
          uploadedPoId = fb.uploaded_po_id;
          vendorCompanyId = vendorCompanyId ?? fb.vendor_company_id;
          fallbackBasePaise = BigInt(fb.due_now_paise ?? fb.billed_base_paise);
          fallbackTaxPaise = BigInt(fb.billed_tax_paise ?? '0');
        }

        if (!vendorCompanyId) {
          throw new Error(`vendor_company_id missing for finance handoff ${row.id}`);
        }

        const amountPaise = parseStrictPaise(
          syncRes.amountPaise,
          syncRes.amountRupeesDecimal,
          fallbackBasePaise,
        );
        const taxPaise = parseStrictPaise(
          syncRes.taxPaise,
          syncRes.taxRupeesDecimal,
          fallbackTaxPaise,
        );
        if (amountPaise <= 0n || taxPaise < 0n) {
          throw new RangeError(`Invalid synced payment amounts for handoff ${row.id}`);
        }

        // Insert immutable payment_record (idempotent against handoff+utr unique index)
        const existingPay = await tx.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.payment_record
            WHERE finance_tracker_handoff_id = $1::bigint
              AND lower(btrim(utr_ref)) = lower(btrim($2))
              AND reverses_payment_id IS NULL
            LIMIT 1`,
          [row.id, utrRef],
        );
        if (existingPay.rows.length === 0) {
          await tx.query(
            `INSERT INTO tvastar.payment_record (
               store_id,
               uploaded_po_id,
               vendor_company_id,
               payment_kind_code,
               po_advance_pi_id,
               final_bill_id,
               retention_record_id,
               finance_tracker_handoff_id,
               amount_paise,
               tax_paise,
               currency_code,
               utr_ref,
               paid_on,
               is_reversal,
               reverses_payment_id,
               recorded_by
             )
             VALUES (
               $1::bigint,
               $2::bigint,
               $3::bigint,
               $4::smallint,
               $5::bigint,
               $6::bigint,
               NULL,
               $7::bigint,
               $8::bigint,
               $9::bigint,
               'INR',
               $10,
               $11::date,
               false,
               NULL,
               NULL
             )
             ON CONFLICT DO NOTHING`,
            [
              row.store_id,
              uploadedPoId,
              vendorCompanyId,
              paymentKindCode,
              poAdvancePiId,
              finalBillId,
              row.id,
              amountPaise.toString(),
              taxPaise.toString(),
              utrRef,
              paidOn,
            ],
          );
        }

        // Transition finance_tracker_handoff 8820 -> 8830
        await executeStateTransition(tx, {
          fromCode: FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE,
          toCode: FINANCE_HANDOFF_STATUS.PAID_UTR_REFLECTED,
          roleCodes: [SYSTEM_WORKER_ROLE_CODE],
          subjectTable: 'finance_tracker_handoff',
          subjectId: row.id,
          storeId: row.store_id,
          originCode: AUDIT_ORIGIN_CODE.worker,
          eventTypeCode: AUDIT_EVENT_TYPE_FINANCE_HANDOFF,
          guardContext: { flags: { utr_and_paid_on_received: true } },
          delta: {
            before: { status_code: FINANCE_HANDOFF_STATUS.PASSED_TO_FINANCE },
            after: { status_code: FINANCE_HANDOFF_STATUS.PAID_UTR_REFLECTED },
            reason_code: 'utr_and_paid_on_received',
            meta: {
              paid_on: paidOn,
              amount_paise: safePaiseNumber(amountPaise),
              tax_paise: safePaiseNumber(taxPaise),
            },
          },
          effectiveAt: ctx.nowUtc,
          applyProjection: async () => {
            await tx.query(
              `UPDATE tvastar.finance_tracker_handoff
                  SET status_code = $2::smallint,
                      utr_ref     = $3,
                      paid_on     = $4::date,
                      synced_at   = $5::timestamptz,
                      version     = version + 1
                WHERE id = $1::bigint`,
              [
                row.id,
                FINANCE_HANDOFF_STATUS.PAID_UTR_REFLECTED,
                utrRef,
                paidOn,
                ctx.nowUtc.toISOString(),
              ],
            );
          },
        });

        // Transition domain subject
        if (poAdvancePiId !== null) {
          const piStatusRes = await tx.query<{ status_code: number; uploaded_po_id: string | null }>(
            'SELECT status_code, uploaded_po_id::text AS uploaded_po_id FROM tvastar.po_advance_pi WHERE id = $1::bigint FOR UPDATE',
            [poAdvancePiId],
          );
          const piRow = piStatusRes.rows[0];
          if (piRow?.status_code === ADVANCE_PI_STATUS.VERIFIED_PASSED_TO_FINANCE) {
            await executeStateTransition(tx, {
              fromCode: ADVANCE_PI_STATUS.VERIFIED_PASSED_TO_FINANCE,
              toCode: ADVANCE_PI_STATUS.PAID_UTR_REFLECTED,
              roleCodes: [SYSTEM_WORKER_ROLE_CODE],
              subjectTable: 'po_advance_pi',
              subjectId: poAdvancePiId,
              storeId: row.store_id,
              originCode: AUDIT_ORIGIN_CODE.worker,
              guardContext: { flags: { finance_tracker_utr_synced: true } },
              effectiveAt: ctx.nowUtc,
              applyProjection: async () => {
                await tx.query(
                  `UPDATE tvastar.po_advance_pi
                      SET status_code = $2::smallint,
                          version     = version + 1
                    WHERE id = $1::bigint`,
                  [poAdvancePiId, ADVANCE_PI_STATUS.PAID_UTR_REFLECTED],
                );
              },
            });
          }

          if (kind === FINANCE_HANDOFF_KIND.CH3_VENDOR_ADVANCE && piRow?.uploaded_po_id) {
            const poRes = await tx.query<{ status_code: number }>(
              'SELECT status_code FROM tvastar.uploaded_po WHERE id = $1::bigint FOR UPDATE',
              [piRow.uploaded_po_id],
            );
            if (poRes.rows[0]?.status_code === UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED) {
              await executeStateTransition(tx, {
                fromCode: UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED,
                toCode: UPLOADED_PO_STATUS.ADVANCE_PAID,
                roleCodes: [SYSTEM_WORKER_ROLE_CODE],
                subjectTable: 'uploaded_po',
                subjectId: piRow.uploaded_po_id,
                storeId: row.store_id,
                originCode: AUDIT_ORIGIN_CODE.worker,
                guardContext: { flags: { advance_paid_zero_or_ch2_credited: true } },
                effectiveAt: ctx.nowUtc,
                applyProjection: async () => {
                  await tx.query(
                    `UPDATE tvastar.uploaded_po
                        SET status_code         = $2::smallint,
                            advance_recorded_at = $3::timestamptz,
                            version             = version + 1
                      WHERE id = $1::bigint`,
                    [
                      piRow.uploaded_po_id,
                      UPLOADED_PO_STATUS.ADVANCE_PAID,
                      ctx.nowUtc.toISOString(),
                    ],
                  );
                },
              });
            }
          }
        } else if (finalBillId !== null) {
          const fbLock = await tx.query<{ status_code: number; uploaded_po_id: string }>(
            'SELECT status_code, uploaded_po_id::text AS uploaded_po_id FROM tvastar.final_bill WHERE id = $1::bigint FOR UPDATE',
            [finalBillId],
          );
          const bill = fbLock.rows[0];
          if (bill?.status_code === FINAL_BILL_STATUS.PASSED_TO_FINANCE) {
            await executeStateTransition(tx, {
              fromCode: FINAL_BILL_STATUS.PASSED_TO_FINANCE,
              toCode: FINAL_BILL_STATUS.PAID,
              roleCodes: [SYSTEM_WORKER_ROLE_CODE],
              subjectTable: 'final_bill',
              subjectId: finalBillId,
              storeId: row.store_id,
              originCode: AUDIT_ORIGIN_CODE.worker,
              guardContext: { flags: { 'ch6.bill_due_now_cleared': true } },
              effectiveAt: ctx.nowUtc,
              applyProjection: async () => {
                await tx.query(
                  `UPDATE tvastar.final_bill
                      SET status_code = $2::smallint,
                          version     = version + 1
                    WHERE id = $1::bigint`,
                  [finalBillId, FINAL_BILL_STATUS.PAID],
                );
              },
            });

            // Check if verified signed NDC already exists (6007 -> 6008, DM-W450)
            const ndcRes = await tx.query<{ id: string }>(
              `SELECT id::text AS id
                 FROM tvastar.ndc_record
                WHERE uploaded_po_id = $1::bigint
                  AND verified_at IS NOT NULL
                LIMIT 1`,
              [bill.uploaded_po_id],
            );

            if (ndcRes.rows.length > 0) {
              await executeStateTransition(tx, {
                fromCode: FINAL_BILL_STATUS.PAID,
                toCode: FINAL_BILL_STATUS.NDC_RECEIVED,
                roleCodes: [SYSTEM_WORKER_ROLE_CODE],
                subjectTable: 'final_bill',
                subjectId: finalBillId,
                storeId: row.store_id,
                originCode: AUDIT_ORIGIN_CODE.worker,
                guardContext: {
                  finalBillStatusCode: FINAL_BILL_STATUS.PAID,
                  ndcVerified: true,
                },
                effectiveAt: ctx.nowUtc,
                applyProjection: async () => {
                  await tx.query(
                    `UPDATE tvastar.final_bill
                        SET status_code = $2::smallint,
                            version     = version + 1
                      WHERE id = $1::bigint`,
                    [finalBillId, FINAL_BILL_STATUS.NDC_RECEIVED],
                  );
                },
              });
            } else if (row.pm_user_id !== null) {
              // Open no-limit 6.F NDC upload reminder task for PM + Slack notice (no rupee amounts, no payment promises)
              const existingNdcTask = await tx.query<{ id: string }>(
                `SELECT id::text AS id
                   FROM tvastar.task
                  WHERE store_id = $1::bigint
                    AND step_key = '6.F'
                    AND subject_table = 'final_bill'
                    AND subject_id = $2
                    AND status_code IN (8310, 8320)
                  LIMIT 1`,
                [row.store_id, finalBillId],
              );
              if (existingNdcTask.rows.length === 0) {
                await tx.query(
                  `INSERT INTO tvastar.task (
                     store_id, step_key, cycle_no, subject_table, subject_id,
                     target_screen_id, title_summary, owner_user_id, original_owner_user_id,
                     status_code, no_limit, due_at, reminder_every_days
                   )
                   VALUES ($1::bigint, '6.F', 1, 'final_bill', $2, 's_ch6_ndc', 'Upload signed vendor NDC after final bill payment', $3::bigint, $3::bigint, $4::smallint, true, NULL, 3)`,
                  [row.store_id, finalBillId, row.pm_user_id, TASK_STATUS.OPEN],
                );
              }
              await enqueueOutboxNotification(
                tx,
                {
                  dedupeKey: `finpaid:${row.id}:${row.pm_user_id}:${NOTIFICATION_CHANNEL.SLACK}`,
                  storeId: row.store_id,
                  recipientUserId: row.pm_user_id,
                  channelCode: NOTIFICATION_CHANNEL.SLACK,
                  noticeKindCode: NOTICE_KIND_CODE.TASK_OR_REMINDER,
                  stepKey: '6.F',
                  targetScreenId: 's_ch6_ndc',
                  payload: {
                    schemaVersion: 1,
                    templateKey: 'nolimit_remind',
                    storeId: Number(row.store_id),
                    storeCode: row.store_code,
                    stepKey: '6.F',
                    title: 'Final bill paid — upload signed vendor NDC',
                    bodyLines: [
                      'Finance UTR is recorded. Collect and upload the signed vendor No Dues Certificate.',
                    ],
                    deepLinkUrl: `${options.appBaseUrl}/stores/${row.store_id}/s_ch6_ndc`,
                    stageLine: null,
                  },
                  nextRetryAt: ctx.nowUtc,
                },
                options.appBaseUrl,
              );
            }
          }
        }

        syncedPaid += 1;
      });
    });
  }

  return { checked: pendingRows.length, syncedPaid, transientErrors };
}

export function createFinanceStatusSyncJob(
  options: FinanceStatusSyncOptions,
): RegisteredJobDefinition<FinanceStatusSyncSummary> {
  return {
    jobName: 'finance_tracker_status_sync',
    lockId: JOB_LOCK_IDS.finance_tracker_status_sync,
    maxRuntimeMs: 90_000,
    run: (ctx) => runFinanceStatusSync(ctx, options),
  };
}
