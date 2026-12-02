// rigor: small (leaf worker under repo-root .rigor.md)
// worker/src/jobs/outbox-dispatch.ts
// Job 12 (notification_outbox_dispatcher, lock 1012) & Job 13 (external_unread_email_backup_sweep, lock 1013),
// plus assertNoCommercialLeak redaction guard and pluggable Slack/Expo/Email/Dev channel adapters.
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §4.12, §4.13, §5 (D16, I5-I7, DM-W20, DM-W307).

import {
  NOTIFICATION_CHANNEL,
  OUTBOX_STATUS,
  ROLE_CODE,
  TASK_STATUS,
  computeDueAtUtc,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  recordAuditEvent,
  withWorkerTx,
  type Queryable,
} from '@tvastar/db';
import type { TvastarEnvName } from '../config.js';
import {
  JOB_LOCK_IDS,
  type JobExecutionContext,
  type RegisteredJobDefinition,
} from '../job-runner.js';

export const NOTICE_KIND_CODE = {
  TASK_OR_REMINDER: 9525,
  ESCALATION_OR_EXCEPTION: 9526,
  PACK_OR_DIGEST: 9527,
} as const;

export type NoticeKindCode = (typeof NOTICE_KIND_CODE)[keyof typeof NOTICE_KIND_CODE];

export type OutboxTemplateKey =
  | 'task_breach'
  | 'task_escalation'
  | 'task_pre5'
  | 'nolimit_remind'
  | 'late_po_alert'
  | 'dpr_miss'
  | 'dpr_miss_3'
  | 'snag_bill_block'
  | 'retention_due'
  | 'fm_visit_missed'
  | 'ch7_daily_digest'
  | 'licence_expiry'
  | 'rate_renew'
  | 'store_undo_notice'
  | 'golive_promoted'
  | 'golive_promote_blocked'
  | 'pack_weekly'
  | 'pack_monthly'
  | 'kaizen_ready'
  | 'parse_done'
  | 'finance_handoff_failed'
  | 'deadman_alert';

export interface OutboxStageLine {
  readonly headerLine: string;
  readonly dotsLine: string;
  readonly actionLine: string;
}

export interface OutboxDigestGroup {
  readonly storeId: number;
  readonly storeLabel: string;
  readonly items: ReadonlyArray<{
    readonly label: string;
    readonly dueIst: string;
    readonly overdueDays: number;
    readonly url: string;
  }>;
}

export interface OutboxPayloadV1 {
  readonly schemaVersion: 1;
  readonly templateKey: OutboxTemplateKey;
  readonly storeId: number | null;
  readonly storeCode: string | null;
  readonly stepKey: string | null;
  readonly title: string;
  readonly bodyLines: readonly string[];
  readonly deepLinkUrl: string;
  readonly stageLine: OutboxStageLine | null;
  readonly digestGroups?: readonly OutboxDigestGroup[];
}

export class CommercialLeakError extends Error {
  readonly code = 'ERR_NOTIFY_COMMERCIAL_LEAK' as const;

  constructor(message: string) {
    super(`ERR_NOTIFY_COMMERCIAL_LEAK: ${message}`);
    this.name = 'CommercialLeakError';
  }
}

export class DevNotifyForbiddenError extends Error {
  readonly code = 'ERR_DEV_NOTIFY_FORBIDDEN_IN_PROD' as const;

  constructor(env: string) {
    super(`ERR_DEV_NOTIFY_FORBIDDEN_IN_PROD: DevChannelAdapter is forbidden in TVASTAR_ENV="${env}".`);
    this.name = 'DevNotifyForbiddenError';
  }
}

// Commercial & secret leak patterns enforced across EVERY outbound template (DM-W307, DM-W24, E13, E19)
const CURRENCY_LEAK_PATTERNS: readonly RegExp[] = [
  /₹/,
  /\bINR\b/i,
  /\bRs\.?\s*\d/i,
  /\bRs\./i,
  /\bpaise\b/i,
  /\blakhs?\b/i,
  /\bcrores?\b/i,
];

const FORBIDDEN_PAYLOAD_KEY_RE =
  /(?:^|_)(?:password|token|otp|secret|authorization|extra_fields|extra_fields_json)(?:$|_)/i;

function scanPayloadValueForLeaks(value: unknown, path: string, seen: WeakSet<object>): void {
  if (value === null || value === undefined) return;
  if (typeof value === 'string') {
    for (const pat of CURRENCY_LEAK_PATTERNS) {
      if (pat.test(value)) {
        throw new CommercialLeakError(
          `Outbound notification text at "${path}" contains forbidden commercial/currency phrasing (DM-W307).`,
        );
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return;
    seen.add(value);
    for (let i = 0; i < value.length; i++) {
      scanPayloadValueForLeaks(value[i], `${path}[${i}]`, seen);
    }
    return;
  }
  if (typeof value === 'object') {
    if (seen.has(value)) return;
    seen.add(value);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_PAYLOAD_KEY_RE.test(k)) {
        throw new CommercialLeakError(
          `Outbound notification key "${k}" at "${path}.${k}" is forbidden (E13/E19).`,
        );
      }
      scanPayloadValueForLeaks(v, `${path}.${k}`, seen);
    }
  }
}

function assertSafeDeepLink(urlStr: string, appBaseUrl: string): void {
  const trimmed = urlStr.trim();
  if (/^javascript:/i.test(trimmed)) {
    throw new CommercialLeakError('deepLinkUrl must not use javascript: scheme.');
  }
  let base: URL;
  let parsed: URL;
  try {
    base = new URL(appBaseUrl);
    parsed = new URL(trimmed);
  } catch {
    throw new CommercialLeakError(`deepLinkUrl "${trimmed}" is not a valid URL.`);
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new CommercialLeakError('deepLinkUrl must not contain embedded credentials.');
  }
  if (parsed.hash !== '') {
    throw new CommercialLeakError('deepLinkUrl must not contain a URL fragment.');
  }
  if (parsed.origin !== base.origin) {
    throw new CommercialLeakError(
      `deepLinkUrl origin "${parsed.origin}" does not match APP_BASE_URL origin "${base.origin}" (DM-W443).`,
    );
  }
}

/**
 * Enforces commercial/PII/URL redaction before queueing or dispatching ANY outbox payload
 * (`DM-W307`, `DM-W24`, `E13`, `E19`). Throws `CommercialLeakError` (`ERR_NOTIFY_COMMERCIAL_LEAK`).
 */
export function assertNoCommercialLeak(payload: unknown, appBaseUrl: string): void {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new CommercialLeakError('Outbox payload must be a JSON object.');
  }
  const obj = payload as Record<string, unknown>;
  if (typeof obj.deepLinkUrl !== 'string' || obj.deepLinkUrl.trim() === '') {
    throw new CommercialLeakError('Outbox payload must include a non-empty deepLinkUrl.');
  }
  assertSafeDeepLink(obj.deepLinkUrl, appBaseUrl);

  if (Array.isArray(obj.digestGroups)) {
    for (const group of obj.digestGroups) {
      if (group && typeof group === 'object' && Array.isArray((group as OutboxDigestGroup).items)) {
        for (const item of (group as OutboxDigestGroup).items) {
          if (typeof item.url === 'string') {
            assertSafeDeepLink(item.url, appBaseUrl);
          }
        }
      }
    }
  }

  scanPayloadValueForLeaks(obj, 'payload', new WeakSet<object>());
}

export const assertSafeOutboxPayload = assertNoCommercialLeak;

// ---------------------------------------------------------------------------
// Outbox enqueue & Tool Admin delivery repair task helpers
// ---------------------------------------------------------------------------

export interface EnqueueOutboxInput {
  readonly dedupeKey: string;
  readonly taskId?: string | null;
  readonly storeId?: string | null;
  readonly recipientUserId: string;
  readonly channelCode: number;
  readonly noticeKindCode?: NoticeKindCode;
  readonly stepKey?: string | null;
  readonly targetScreenId: string;
  readonly parentOutboxId?: string | null;
  readonly payload: OutboxPayloadV1;
  readonly nextRetryAt?: Date;
}

export async function enqueueOutboxNotification(
  tx: Queryable,
  input: EnqueueOutboxInput,
  appBaseUrl: string,
): Promise<string | null> {
  assertNoCommercialLeak(input.payload, appBaseUrl);

  const res = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.notification_outbox (
       dedupe_key,
       task_id,
       store_id,
       recipient_user_id,
       channel_code,
       notice_kind_code,
       step_key,
       target_screen_id,
       parent_outbox_id,
       status_code,
       next_retry_at,
       payload_json
     )
     VALUES (
       $1,
       $2::bigint,
       $3::bigint,
       $4::bigint,
       $5::smallint,
       $6::smallint,
       $7,
       $8,
       $9::bigint,
       $10::smallint,
       COALESCE($11::timestamptz, now()),
       $12::jsonb
     )
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING id::text AS id`,
    [
      input.dedupeKey,
      input.taskId ?? null,
      input.storeId ?? null,
      input.recipientUserId,
      input.channelCode,
      input.noticeKindCode ?? NOTICE_KIND_CODE.TASK_OR_REMINDER,
      input.stepKey ?? null,
      input.targetScreenId,
      input.parentOutboxId ?? null,
      OUTBOX_STATUS.PENDING,
      input.nextRetryAt ? input.nextRetryAt.toISOString() : null,
      JSON.stringify(input.payload),
    ],
  );
  return res.rows[0]?.id ?? null;
}

export async function ensureToolAdminRepairTask(
  tx: Queryable,
  input: {
    readonly subjectTable: string;
    readonly subjectId: string;
    readonly storeId: string | null;
    readonly titleSummary: string;
    readonly blockedSummary: string;
    readonly targetScreenId?: string;
    readonly nowUtc: Date;
  },
): Promise<string | null> {
  const existingRes = await tx.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.task
      WHERE step_key = 'sys.delivery_repair'
        AND subject_table = $1
        AND subject_id = $2
        AND status_code IN (8310, 8320)
      LIMIT 1`,
    [input.subjectTable, input.subjectId],
  );
  if (existingRes.rows[0]?.id) {
    return existingRes.rows[0].id;
  }

  const adminRes = await tx.query<{ user_id: string }>(
    `SELECT u.id::text AS user_id
       FROM tvastar.user_role_grant urg
       JOIN tvastar.app_user u ON u.id = urg.user_id
      WHERE urg.role_code = $1::smallint
        AND urg.revoked_at IS NULL
        AND u.active = true
        AND u.is_outside = false
      ORDER BY u.id ASC
      LIMIT 1`,
    [ROLE_CODE.TOOL_ADMIN],
  );
  const adminUserId = adminRes.rows[0]?.user_id;
  if (!adminUserId) {
    return null;
  }

  const dueAt = computeDueAtUtc(input.nowUtc, 1, 'calendar_days_from_receipt');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id,
       step_key,
       cycle_no,
       subject_table,
       subject_id,
       target_screen_id,
       title_summary,
       blocked_summary,
       owner_user_id,
       original_owner_user_id,
       status_code,
       no_limit,
       due_at,
       reminder_every_days
     )
     VALUES (
       $1::bigint,
       'sys.delivery_repair',
       1,
       $2,
       $3,
       $4,
       $5,
       $6,
       $7::bigint,
       $7::bigint,
       $8::smallint,
       false,
       $9::timestamptz,
       1
     )
     RETURNING id::text AS id`,
    [
      input.storeId,
      input.subjectTable,
      input.subjectId,
      input.targetScreenId ?? 's_notifications',
      input.titleSummary,
      input.blockedSummary,
      adminUserId,
      TASK_STATUS.OPEN,
      dueAt ? dueAt.toISOString() : null,
    ],
  );
  return inserted.rows[0]?.id ?? null;
}

// ---------------------------------------------------------------------------
// Pluggable Channel Adapters (Slack 9751, Expo Push 9752, Email 9753, Dev)
// ---------------------------------------------------------------------------

export interface OutboxDispatchMessage {
  readonly outboxId: string;
  readonly dedupeKey: string;
  readonly storeId: string | null;
  readonly recipientUserId: string;
  readonly recipientEmail: string;
  readonly recipientSlackUserId: string | null;
  readonly recipientIsOutside: boolean;
  readonly recipientActive: boolean;
  readonly channelCode: number;
  readonly targetScreenId: string;
  readonly payload: OutboxPayloadV1;
  readonly pushTokens: readonly string[];
}

export type SendResult =
  | {
      readonly outcome: 'sent';
      readonly providerMessageId: string;
      readonly resolvedSlackUserId?: string;
      readonly revokeTokens?: readonly string[];
    }
  | {
      readonly outcome: 'retry';
      readonly errorCode: string;
      readonly retryAfterSeconds?: number;
    }
  | {
      readonly outcome: 'failed';
      readonly errorCode: string;
      readonly revokeTokens?: readonly string[];
    }
  | {
      readonly outcome: 'uncertain';
      readonly errorCode: string;
    };

export interface ChannelAdapter {
  send(message: OutboxDispatchMessage): Promise<SendResult>;
}

export interface ChannelAdapterRegistry {
  readonly slack: ChannelAdapter;
  readonly expoPush: ChannelAdapter;
  readonly email: ChannelAdapter;
}

function formatPlainTextBody(payload: OutboxPayloadV1): string {
  const lines: string[] = [payload.title];
  if (payload.stageLine) {
    lines.push(payload.stageLine.headerLine);
    lines.push(payload.stageLine.dotsLine);
    lines.push(payload.stageLine.actionLine);
  }
  for (const line of payload.bodyLines) {
    lines.push(line);
  }
  lines.push(`Open in Tvastar: ${payload.deepLinkUrl}`);
  return lines.join('\n');
}

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export class SlackChannelAdapter implements ChannelAdapter {
  private readonly botToken: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(opts: { botToken: string; fetchImpl?: typeof fetch; timeoutMs?: number }) {
    this.botToken = opts.botToken;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 10_000;
  }

  async send(message: OutboxDispatchMessage): Promise<SendResult> {
    if (!message.recipientActive) {
      return { outcome: 'failed', errorCode: 'SLACK_ACCOUNT_INACTIVE' };
    }
    if (message.recipientIsOutside) {
      return { outcome: 'failed', errorCode: 'SLACK_FORBIDDEN_FOR_OUTSIDE_USER' };
    }

    let slackUserId = message.recipientSlackUserId;
    let resolvedSlackUserId: string | undefined;

    if (!slackUserId) {
      try {
        const lookupUrl = `https://slack.com/api/users.lookupByEmail?email=${encodeURIComponent(
          message.recipientEmail,
        )}`;
        const lookupRes = await this.fetchImpl(lookupUrl, {
          method: 'GET',
          headers: { Authorization: `Bearer ${this.botToken}` },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (lookupRes.status === 429) {
          const retryAfter = Number(lookupRes.headers.get('retry-after') ?? '60');
          return {
            outcome: 'retry',
            errorCode: 'SLACK_RATE_LIMITED',
            retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : 60,
          };
        }
        if (lookupRes.status >= 500) {
          return { outcome: 'retry', errorCode: `SLACK_HTTP_${lookupRes.status}` };
        }
        if (lookupRes.status >= 400) {
          return { outcome: 'failed', errorCode: 'ERR_NOTIFY_TERMINAL_PROVIDER' };
        }
        const lookupJson = (await lookupRes.json()) as {
          ok?: boolean;
          error?: string;
          user?: { id?: string };
        };
        if (!lookupJson.ok || !lookupJson.user?.id) {
          const err = lookupJson.error ?? 'users_not_found';
          if (err === 'users_not_found' || err === 'account_inactive') {
            return { outcome: 'failed', errorCode: 'SLACK_USER_NOT_FOUND' };
          }
          return { outcome: 'failed', errorCode: 'ERR_NOTIFY_TERMINAL_PROVIDER' };
        }
        slackUserId = lookupJson.user.id;
        resolvedSlackUserId = slackUserId;
      } catch {
        return { outcome: 'retry', errorCode: 'SLACK_LOOKUP_NETWORK_ERROR' };
      }
    }

    // Zero file attachments, zero interactive buttons (14-worker §5.1).
    try {
      const postRes = await this.fetchImpl('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.botToken}`,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify({
          channel: slackUserId,
          text: formatPlainTextBody(message.payload),
          unfurl_links: false,
          unfurl_media: false,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (postRes.status === 429) {
        const retryAfter = Number(postRes.headers.get('retry-after') ?? '60');
        return {
          outcome: 'retry',
          errorCode: 'SLACK_RATE_LIMITED',
          retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : 60,
        };
      }
      if (postRes.status >= 500) {
        return { outcome: 'retry', errorCode: `SLACK_HTTP_${postRes.status}` };
      }
      if (postRes.status >= 400) {
        return { outcome: 'failed', errorCode: 'ERR_NOTIFY_TERMINAL_PROVIDER' };
      }

      const postJson = (await postRes.json()) as {
        ok?: boolean;
        ts?: string;
        error?: string;
      };
      if (postJson.ok && postJson.ts) {
        return {
          outcome: 'sent',
          providerMessageId: postJson.ts,
          ...(resolvedSlackUserId ? { resolvedSlackUserId } : {}),
        };
      }
      const errCode = postJson.error ?? 'unknown_slack_error';
      if (
        errCode === 'channel_not_found' ||
        errCode === 'account_inactive' ||
        errCode === 'user_disabled' ||
        errCode === 'invalid_auth' ||
        errCode === 'not_in_channel'
      ) {
        return { outcome: 'failed', errorCode: 'ERR_NOTIFY_TERMINAL_PROVIDER' };
      }
      return { outcome: 'retry', errorCode: `SLACK_${errCode.toUpperCase()}` };
    } catch (err) {
      // Transport uncertain on non-idempotent Slack postMessage -> dead-letter to prevent duplicate DMs (I7)
      const name = err instanceof Error ? err.name : '';
      if (name === 'TimeoutError' || name === 'AbortError') {
        return { outcome: 'retry', errorCode: 'SLACK_TIMEOUT' };
      }
      return { outcome: 'uncertain', errorCode: 'ERR_NOTIFY_TRANSPORT_UNCERTAIN' };
    }
  }
}

export class ExpoPushChannelAdapter implements ChannelAdapter {
  private readonly accessToken: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(opts: { accessToken: string; fetchImpl?: typeof fetch; timeoutMs?: number }) {
    this.accessToken = opts.accessToken;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 10_000;
  }

  async send(message: OutboxDispatchMessage): Promise<SendResult> {
    if (message.pushTokens.length === 0) {
      return { outcome: 'failed', errorCode: 'EXPO_DEVICE_NOT_REGISTERED' };
    }

    const bodyText = message.payload.stageLine
      ? `${message.payload.stageLine.headerLine}\n${message.payload.stageLine.actionLine}`
      : message.payload.bodyLines.join('\n').slice(0, 240);

    const deadTokens: string[] = [];
    const ticketIds: string[] = [];

    // Expo Push API accepts batches <= 100 messages per call.
    for (let i = 0; i < message.pushTokens.length; i += 100) {
      const batch = message.pushTokens.slice(i, i + 100);
      const envelopes = batch.map((to) => ({
        to,
        title: message.payload.title,
        body: bodyText,
        data: {
          screenId: message.targetScreenId,
          url: message.payload.deepLinkUrl,
          outboxId: message.outboxId,
        },
      }));

      try {
        const res = await this.fetchImpl('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(envelopes),
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (res.status === 429) {
          const retryAfter = Number(res.headers.get('retry-after') ?? '60');
          return {
            outcome: 'retry',
            errorCode: 'EXPO_RATE_LIMITED',
            retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : 60,
          };
        }
        if (res.status >= 500) {
          return { outcome: 'retry', errorCode: `EXPO_HTTP_${res.status}` };
        }
        if (res.status >= 400) {
          return { outcome: 'failed', errorCode: 'ERR_NOTIFY_TERMINAL_PROVIDER' };
        }

        const json = (await res.json()) as {
          data?: Array<{
            status?: string;
            id?: string;
            details?: { error?: string };
          }>;
        };
        const tickets = json.data ?? [];
        for (let idx = 0; idx < batch.length; idx++) {
          const ticket = tickets[idx];
          const token = batch[idx]!;
          if (ticket?.status === 'ok') {
            ticketIds.push(ticket.id ?? `expo_${message.outboxId}_${idx}`);
          } else if (ticket?.details?.error === 'DeviceNotRegistered') {
            deadTokens.push(token);
          }
        }
      } catch {
        return { outcome: 'retry', errorCode: 'EXPO_NETWORK_ERROR' };
      }
    }

    if (ticketIds.length > 0) {
      return {
        outcome: 'sent',
        providerMessageId: ticketIds[0]!,
        ...(deadTokens.length > 0 ? { revokeTokens: deadTokens } : {}),
      };
    }

    if (deadTokens.length === message.pushTokens.length) {
      return {
        outcome: 'failed',
        errorCode: 'EXPO_DEVICE_NOT_REGISTERED',
        revokeTokens: deadTokens,
      };
    }

    return { outcome: 'retry', errorCode: 'EXPO_PARTIAL_TRANSIENT' };
  }
}

export interface MailTransport {
  sendMail(params: {
    readonly from: string;
    readonly to: string;
    readonly subject: string;
    readonly text: string;
    readonly idempotencyKey: string;
  }): Promise<{ readonly ok: true; readonly messageId: string } | { readonly ok: false; readonly transient: boolean; readonly errorCode: string }>;
}

export class EmailChannelAdapter implements ChannelAdapter {
  private readonly fromAddress: string;
  private readonly transport: MailTransport;

  constructor(opts: { fromAddress: string; transport: MailTransport }) {
    this.fromAddress = stripHeaderNewlines(opts.fromAddress);
    this.transport = opts.transport;
  }

  async send(message: OutboxDispatchMessage): Promise<SendResult> {
    // Email channel is strictly for outside users (DM-W20); never staff reminders.
    if (!message.recipientIsOutside) {
      return { outcome: 'failed', errorCode: 'EMAIL_FORBIDDEN_FOR_INTERNAL_STAFF' };
    }
    const cleanTo = stripHeaderNewlines(message.recipientEmail);
    const cleanSubject = stripHeaderNewlines(message.payload.title);
    const bodyText = formatPlainTextBody(message.payload);

    try {
      const res = await this.transport.sendMail({
        from: this.fromAddress,
        to: cleanTo,
        subject: cleanSubject,
        text: bodyText,
        idempotencyKey: message.dedupeKey,
      });
      if (res.ok) {
        return { outcome: 'sent', providerMessageId: res.messageId };
      }
      return res.transient
        ? { outcome: 'retry', errorCode: res.errorCode }
        : { outcome: 'failed', errorCode: res.errorCode };
    } catch {
      return { outcome: 'retry', errorCode: 'EMAIL_TRANSPORT_ERROR' };
    }
  }
}

export interface DevRecordedDelivery {
  readonly outboxId: string;
  readonly dedupeKey: string;
  readonly channelCode: number;
  readonly recipientUserId: string;
  readonly payload: OutboxPayloadV1;
  readonly sentAt: Date;
}

/** Test/dev-only recording channel adapter; refused in pilot and production (14-worker §1.1 & §1.2). */
export class DevChannelAdapter implements ChannelAdapter {
  readonly delivered: DevRecordedDelivery[] = [];
  private readonly queuedResults: SendResult[] = [];
  private readonly resultHandler: ((msg: OutboxDispatchMessage) => SendResult) | undefined;

  constructor(opts: {
    tvastarEnv: TvastarEnvName;
    handler?: (msg: OutboxDispatchMessage) => SendResult;
  }) {
    if (opts.tvastarEnv === 'pilot' || opts.tvastarEnv === 'production') {
      throw new DevNotifyForbiddenError(opts.tvastarEnv);
    }
    this.resultHandler = opts.handler;
  }

  enqueueResult(result: SendResult): void {
    this.queuedResults.push(result);
  }

  async send(message: OutboxDispatchMessage): Promise<SendResult> {
    const queued = this.queuedResults.shift();
    if (queued) {
      if (queued.outcome === 'sent') {
        this.delivered.push({
          outboxId: message.outboxId,
          dedupeKey: message.dedupeKey,
          channelCode: message.channelCode,
          recipientUserId: message.recipientUserId,
          payload: message.payload,
          sentAt: new Date(),
        });
      }
      return queued;
    }

    if (this.resultHandler) {
      const res = this.resultHandler(message);
      if (res.outcome === 'sent') {
        this.delivered.push({
          outboxId: message.outboxId,
          dedupeKey: message.dedupeKey,
          channelCode: message.channelCode,
          recipientUserId: message.recipientUserId,
          payload: message.payload,
          sentAt: new Date(),
        });
      }
      return res;
    }

    this.delivered.push({
      outboxId: message.outboxId,
      dedupeKey: message.dedupeKey,
      channelCode: message.channelCode,
      recipientUserId: message.recipientUserId,
      payload: message.payload,
      sentAt: new Date(),
    });
    return {
      outcome: 'sent',
      providerMessageId: `dev_${message.channelCode}_${message.outboxId}`,
    };
  }
}

export function createDefaultChannelAdapters(opts: {
  tvastarEnv: TvastarEnvName;
  slackBotToken: string | null;
  expoAccessToken: string | null;
  mailFromAddress: string;
  mailTransport?: MailTransport;
}): ChannelAdapterRegistry {
  if (opts.tvastarEnv === 'dev' || opts.tvastarEnv === 'test') {
    const devAdapter = new DevChannelAdapter({ tvastarEnv: opts.tvastarEnv });
    return {
      slack: opts.slackBotToken ? new SlackChannelAdapter({ botToken: opts.slackBotToken }) : devAdapter,
      expoPush: opts.expoAccessToken
        ? new ExpoPushChannelAdapter({ accessToken: opts.expoAccessToken })
        : devAdapter,
      email: opts.mailTransport
        ? new EmailChannelAdapter({
            fromAddress: opts.mailFromAddress,
            transport: opts.mailTransport,
          })
        : devAdapter,
    };
  }

  if (!opts.slackBotToken) {
    throw new Error('Slack credentials (SLACK_BOT_TOKEN) are required in pilot/production.');
  }

  const transport: MailTransport = opts.mailTransport ?? {
    async sendMail() {
      return { ok: false, transient: true, errorCode: 'EMAIL_TRANSPORT_UNCONFIGURED' };
    },
  };

  // DM-W461 retired the native Expo mobile app; when EXPO_ACCESS_TOKEN is absent, phone push degrades cleanly
  const expoPush: ChannelAdapter = opts.expoAccessToken
    ? new ExpoPushChannelAdapter({ accessToken: opts.expoAccessToken })
    : {
        async send(message) {
          return {
            outcome: 'sent',
            providerMessageId: `web_only_noop_${message.outboxId}`,
          };
        },
      };

  return {
    slack: new SlackChannelAdapter({ botToken: opts.slackBotToken }),
    expoPush,
    email: new EmailChannelAdapter({ fromAddress: opts.mailFromAddress, transport }),
  };
}

// ---------------------------------------------------------------------------
// Job 12: notification_outbox_dispatcher (lock 1012, commercial: false)
// ---------------------------------------------------------------------------

interface ClaimedOutboxRow {
  readonly id: string;
  readonly dedupe_key: string;
  readonly store_id: string | null;
  readonly recipient_user_id: string;
  readonly channel_code: number;
  readonly status_code: number;
  readonly attempt_count: number;
  readonly target_screen_id: string;
  readonly step_key: string | null;
  readonly payload_json: unknown;
  readonly email_ci: string;
  readonly slack_user_id: string | null;
  readonly is_outside: boolean;
  readonly active: boolean;
}

export interface OutboxDispatchOptions {
  readonly appBaseUrl: string;
  readonly adapters: ChannelAdapterRegistry;
  readonly batchSize?: number;
  readonly maxBatchesPerTick?: number;
  /** Optional override for md_54 retry budget (otherwise read from master_version delivery_retries, fallback 3). */
  readonly maxAttempts?: number;
  /** Optional override for retry backoff schedule in minutes (default [1, 5, 15]). */
  readonly backoffMinutes?: readonly number[];
}

export interface OutboxDispatchSummary {
  readonly claimed: number;
  readonly sent: number;
  readonly retrying: number;
  readonly deadLettered: number;
  readonly repairTasksOpened: number;
}

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_MINUTES: readonly number[] = [1, 5, 15];

function sanitizeReasonToken(raw: string): string {
  const token = raw
    .replace(/[^A-Za-z0-9_.:-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return token || 'ERR_NOTIFY_UNKNOWN';
}

async function loadRetryPolicy(
  tx: Queryable,
  opts: OutboxDispatchOptions,
): Promise<{ maxAttempts: number; backoffMinutes: readonly number[] }> {
  if (opts.maxAttempts !== undefined && opts.backoffMinutes !== undefined) {
    return { maxAttempts: opts.maxAttempts, backoffMinutes: opts.backoffMinutes };
  }

  const res = await tx.query<{ payload_json: Record<string, unknown> | null }>(
    `SELECT payload_json
       FROM tvastar.master_version
      WHERE kind_code = 9734
        AND sub_key = 'delivery_retries'
      ORDER BY version_no DESC
      LIMIT 1`,
  );
  const payload = res.rows[0]?.payload_json ?? null;
  const dbMax =
    typeof payload?.max_attempts === 'number' && Number.isInteger(payload.max_attempts) && payload.max_attempts >= 1
      ? payload.max_attempts
      : DEFAULT_MAX_ATTEMPTS;
  const dbBackoff =
    Array.isArray(payload?.backoff_minutes) &&
    payload.backoff_minutes.every((n) => typeof n === 'number' && n > 0)
      ? (payload.backoff_minutes as number[])
      : DEFAULT_BACKOFF_MINUTES;

  return {
    maxAttempts: opts.maxAttempts ?? dbMax,
    backoffMinutes: opts.backoffMinutes ?? dbBackoff,
  };
}

/**
 * Transitions an outbox row to `8440` Dead-letter strictly via `tvastar.state_transition`
 * (`8410 -> 8430 -> 8440` when terminal on first try, or `8430 -> 8440` when already retrying).
 */
async function moveOutboxRowToDeadLetter(
  tx: Queryable,
  row: ClaimedOutboxRow,
  nextAttempt: number,
  errorCode: string,
  nowUtc: Date,
): Promise<{ repairTaskOpened: boolean }> {
  const reasonToken = sanitizeReasonToken(errorCode);
  const finalErrorText = errorCode.slice(0, 300);

  if (row.status_code === OUTBOX_STATUS.PENDING) {
    // 10-schema.sql state_transition has 8410 -> 8430 and 8430 -> 8440; step cleanly through both edges.
    await executeStateTransition(tx, {
      fromCode: OUTBOX_STATUS.PENDING,
      toCode: OUTBOX_STATUS.RETRYING,
      roleCodes: [SYSTEM_WORKER_ROLE_CODE],
      subjectTable: 'notification_outbox',
      subjectId: row.id,
      storeId: row.store_id,
      originCode: AUDIT_ORIGIN_CODE.worker,
      eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
      guardContext: { flags: { transient_delivery_error: true } },
      delta: {
        before: { status_code: OUTBOX_STATUS.PENDING },
        after: { status_code: OUTBOX_STATUS.RETRYING },
        reason_code: reasonToken,
      },
      effectiveAt: nowUtc,
    });
  }

  await executeStateTransition(tx, {
    fromCode: OUTBOX_STATUS.RETRYING,
    toCode: OUTBOX_STATUS.DEAD_LETTER,
    roleCodes: [SYSTEM_WORKER_ROLE_CODE],
    subjectTable: 'notification_outbox',
    subjectId: row.id,
    storeId: row.store_id,
    originCode: AUDIT_ORIGIN_CODE.worker,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    guardContext: { flags: { retry_budget_exhausted: true } },
    delta: {
      before: { status_code: row.status_code },
      after: { status_code: OUTBOX_STATUS.DEAD_LETTER },
      reason_code: reasonToken,
      meta: { attempt_count: nextAttempt, channel_code: row.channel_code },
    },
    effectiveAt: nowUtc,
    applyProjection: async () => {
      await tx.query(
        `UPDATE tvastar.notification_outbox
            SET status_code     = $2::smallint,
                attempt_count   = $3::smallint,
                last_error_text = $4,
                claimed_at      = NULL,
                version         = version + 1
          WHERE id = $1::bigint`,
        [row.id, OUTBOX_STATUS.DEAD_LETTER, nextAttempt, finalErrorText],
      );
    },
  });

  // Never recurse Slack alerts for delivery_repair itself; in-app s_notifications surfaces it.
  let repairTaskOpened = false;
  if (row.step_key !== 'sys.delivery_repair') {
    const taskId = await ensureToolAdminRepairTask(tx, {
      subjectTable: 'notification_outbox',
      subjectId: row.id,
      storeId: row.store_id,
      titleSummary: `Repair failed notification delivery (#${row.id})`,
      blockedSummary: `Outbox row moved to dead-letter (${reasonToken}). Inspect and replay in s_notifications.`,
      targetScreenId: 's_notifications',
      nowUtc,
    });
    repairTaskOpened = taskId !== null;
  }

  return { repairTaskOpened };
}

export async function runOutboxDispatch(
  ctx: JobExecutionContext,
  options: OutboxDispatchOptions,
): Promise<OutboxDispatchSummary> {
  const batchSize = options.batchSize ?? 25;
  const maxBatches = options.maxBatchesPerTick ?? 4;
  let claimedTotal = 0;
  let sentCount = 0;
  let retryingCount = 0;
  let deadLetteredCount = 0;
  let repairTasksOpened = 0;

  for (let batchIdx = 0; batchIdx < maxBatches; batchIdx++) {
    // TX 1: Claim due rows via FOR UPDATE SKIP LOCKED and commit BEFORE any network I/O.
    const claimedBatch = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
      const policy = await loadRetryPolicy(tx, options);
      const rowsRes = await tx.query<ClaimedOutboxRow>(
        `WITH claimed AS (
           SELECT id
             FROM tvastar.notification_outbox
            WHERE status_code IN (8410, 8430)
              AND (next_retry_at IS NULL OR next_retry_at <= $1::timestamptz)
              AND (claimed_at IS NULL OR claimed_at < $1::timestamptz - INTERVAL '5 minutes')
            ORDER BY created_at ASC, id ASC
            LIMIT $2::int
            FOR UPDATE SKIP LOCKED
         ),
         updated AS (
           UPDATE tvastar.notification_outbox o
              SET claimed_at = $1::timestamptz
             FROM claimed c
            WHERE o.id = c.id
           RETURNING o.id, o.dedupe_key, o.store_id, o.recipient_user_id, o.channel_code,
                     o.status_code, o.attempt_count, o.target_screen_id, o.step_key, o.payload_json
         )
         SELECT u.id::text AS id,
                u.dedupe_key,
                u.store_id::text AS store_id,
                u.recipient_user_id::text AS recipient_user_id,
                u.channel_code,
                u.status_code,
                u.attempt_count,
                u.target_screen_id,
                u.step_key,
                u.payload_json,
                au.email_ci,
                au.slack_user_id,
                au.is_outside,
                au.active
           FROM updated u
           JOIN tvastar.app_user au ON au.id = u.recipient_user_id
          ORDER BY u.id ASC`,
        [ctx.nowUtc.toISOString(), batchSize],
      );

      const expoUserIds = [
        ...new Set(
          rowsRes.rows
            .filter((r) => Number(r.channel_code) === NOTIFICATION_CHANNEL.EXPO_PUSH)
            .map((r) => r.recipient_user_id),
        ),
      ];
      const tokensByUser = new Map<string, string[]>();
      if (expoUserIds.length > 0) {
        const tokRes = await tx.query<{ user_id: string; expo_push_token: string }>(
          `SELECT user_id::text AS user_id, expo_push_token
             FROM tvastar.user_push_token
            WHERE user_id = ANY($1::bigint[])
              AND active = true
              AND revoked_at IS NULL`,
          [expoUserIds],
        );
        for (const tok of tokRes.rows) {
          const list = tokensByUser.get(tok.user_id) ?? [];
          list.push(tok.expo_push_token);
          tokensByUser.set(tok.user_id, list);
        }
      }

      return { rows: rowsRes.rows, tokensByUser, policy };
    });

    if (claimedBatch.rows.length === 0) {
      break;
    }

    claimedTotal += claimedBatch.rows.length;

    for (const row of claimedBatch.rows) {
      await ctx.runItem(`outbox:${row.id}`, async () => {
        const channelCode = Number(row.channel_code);
        const attemptCount = Number(row.attempt_count);
        const nextAttempt = attemptCount + 1;

        // Enforce assertNoCommercialLeak BEFORE any external dispatch (DM-W307, DM-W24, E13, E19).
        let leakError: string | null = null;
        try {
          assertNoCommercialLeak(row.payload_json, options.appBaseUrl);
        } catch (err) {
          leakError =
            err instanceof CommercialLeakError
              ? err.code
              : 'ERR_NOTIFY_COMMERCIAL_LEAK';
        }

        if (leakError !== null) {
          await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
            const { repairTaskOpened } = await moveOutboxRowToDeadLetter(
              tx,
              row,
              nextAttempt,
              leakError,
              ctx.nowUtc,
            );
            deadLetteredCount += 1;
            if (repairTaskOpened) repairTasksOpened += 1;
          });
          return;
        }

        // External I/O outside any PostgreSQL transaction.
        const dispatchMsg: OutboxDispatchMessage = {
          outboxId: row.id,
          dedupeKey: row.dedupe_key,
          storeId: row.store_id,
          recipientUserId: row.recipient_user_id,
          recipientEmail: row.email_ci,
          recipientSlackUserId: row.slack_user_id,
          recipientIsOutside: row.is_outside,
          recipientActive: row.active,
          channelCode,
          targetScreenId: row.target_screen_id,
          payload: row.payload_json as OutboxPayloadV1,
          pushTokens: claimedBatch.tokensByUser.get(row.recipient_user_id) ?? [],
        };

        let sendResult: SendResult;
        if (channelCode === NOTIFICATION_CHANNEL.SLACK) {
          sendResult = await options.adapters.slack.send(dispatchMsg);
        } else if (channelCode === NOTIFICATION_CHANNEL.EXPO_PUSH) {
          sendResult = await options.adapters.expoPush.send(dispatchMsg);
        } else if (channelCode === NOTIFICATION_CHANNEL.EMAIL) {
          sendResult = await options.adapters.email.send(dispatchMsg);
        } else {
          // 9754 in-app inbox is stored locally in DB and marked sent directly.
          sendResult = { outcome: 'sent', providerMessageId: `inapp_${row.id}` };
        }

        // TX 2: Record outcome, backoff, or dead-letter transition.
        await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
          if (
            (sendResult.outcome === 'sent' || sendResult.outcome === 'failed') &&
            sendResult.revokeTokens &&
            sendResult.revokeTokens.length > 0
          ) {
            await tx.query(
              `UPDATE tvastar.user_push_token
                  SET active     = false,
                      revoked_at = $2::timestamptz,
                      updated_at = $2::timestamptz,
                      version    = version + 1
                WHERE expo_push_token = ANY($1::text[])
                  AND active = true`,
              [sendResult.revokeTokens, ctx.nowUtc.toISOString()],
            );
          }

          if (sendResult.outcome === 'sent') {
            if (sendResult.resolvedSlackUserId) {
              await tx.query(
                `UPDATE tvastar.app_user
                    SET slack_user_id = $2,
                        version       = version + 1
                  WHERE id = $1::bigint
                    AND slack_user_id IS NULL`,
                [row.recipient_user_id, sendResult.resolvedSlackUserId],
              );
            }

            await executeStateTransition(tx, {
              fromCode: row.status_code,
              toCode: OUTBOX_STATUS.SENT,
              roleCodes: [SYSTEM_WORKER_ROLE_CODE],
              subjectTable: 'notification_outbox',
              subjectId: row.id,
              storeId: row.store_id,
              originCode: AUDIT_ORIGIN_CODE.worker,
              eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
              guardContext: { flags: { channel_delivery_succeeded: true } },
              delta: {
                before: { status_code: row.status_code },
                after: { status_code: OUTBOX_STATUS.SENT },
                reason_code: 'channel_delivery_succeeded',
              },
              effectiveAt: nowOrDate(ctx.nowUtc),
              applyProjection: async () => {
                await tx.query(
                  `UPDATE tvastar.notification_outbox
                      SET status_code         = $2::smallint,
                          sent_at             = $3::timestamptz,
                          provider_message_id = $4,
                          attempt_count       = $5::smallint,
                          claimed_at          = NULL,
                          last_error_text     = NULL,
                          version             = version + 1
                    WHERE id = $1::bigint`,
                  [
                    row.id,
                    OUTBOX_STATUS.SENT,
                    ctx.nowUtc.toISOString(),
                    sendResult.providerMessageId,
                    nextAttempt,
                  ],
                );
              },
            });
            sentCount += 1;
            return;
          }

          const isRetryable =
            sendResult.outcome === 'retry' ||
            (sendResult.outcome === 'uncertain' && channelCode !== NOTIFICATION_CHANNEL.SLACK);

          if (isRetryable && nextAttempt < claimedBatch.policy.maxAttempts) {
            const backoffSchedule = claimedBatch.policy.backoffMinutes;
            const backoffMin =
              backoffSchedule[Math.min(nextAttempt - 1, backoffSchedule.length - 1)] ?? 15;
            const retryAfterMs =
              sendResult.outcome === 'retry' && sendResult.retryAfterSeconds !== undefined
                ? sendResult.retryAfterSeconds * 1_000
                : 0;
            const delayMs = Math.max(backoffMin * 60_000, retryAfterMs);
            const nextRetryAt = new Date(ctx.nowUtc.getTime() + delayMs);
            const errCode = sendResult.errorCode;

            if (row.status_code === OUTBOX_STATUS.PENDING) {
              await executeStateTransition(tx, {
                fromCode: OUTBOX_STATUS.PENDING,
                toCode: OUTBOX_STATUS.RETRYING,
                roleCodes: [SYSTEM_WORKER_ROLE_CODE],
                subjectTable: 'notification_outbox',
                subjectId: row.id,
                storeId: row.store_id,
                originCode: AUDIT_ORIGIN_CODE.worker,
                eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
                guardContext: { flags: { transient_delivery_error: true } },
                delta: {
                  before: { status_code: OUTBOX_STATUS.PENDING },
                  after: { status_code: OUTBOX_STATUS.RETRYING },
                  reason_code: sanitizeReasonToken(errCode),
                  meta: { attempt_count: nextAttempt },
                },
                effectiveAt: ctx.nowUtc,
                applyProjection: async () => {
                  await tx.query(
                    `UPDATE tvastar.notification_outbox
                        SET status_code     = $2::smallint,
                            attempt_count   = $3::smallint,
                            next_retry_at   = $4::timestamptz,
                            last_error_text = $5,
                            claimed_at      = NULL,
                            version         = version + 1
                      WHERE id = $1::bigint`,
                    [
                      row.id,
                      OUTBOX_STATUS.RETRYING,
                      nextAttempt,
                      nextRetryAt.toISOString(),
                      errCode.slice(0, 300),
                    ],
                  );
                },
              });
            } else {
              await tx.query(
                `UPDATE tvastar.notification_outbox
                    SET attempt_count   = $2::smallint,
                        next_retry_at   = $3::timestamptz,
                        last_error_text = $4,
                        claimed_at      = NULL,
                        version         = version + 1
                  WHERE id = $1::bigint`,
                [row.id, nextAttempt, nextRetryAt.toISOString(), errCode.slice(0, 300)],
              );
              await recordAuditEvent(tx, {
                storeId: row.store_id,
                actorUserId: null,
                originCode: AUDIT_ORIGIN_CODE.worker,
                eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
                subjectTable: 'notification_outbox',
                subjectId: row.id,
                fromCode: OUTBOX_STATUS.RETRYING,
                toCode: OUTBOX_STATUS.RETRYING,
                delta: {
                  before: { status_code: OUTBOX_STATUS.RETRYING },
                  after: { status_code: OUTBOX_STATUS.RETRYING },
                  reason_code: sanitizeReasonToken(errCode),
                  meta: { attempt_count: nextAttempt },
                },
                effectiveAt: ctx.nowUtc,
              });
            }

            retryingCount += 1;
            return;
          }

          // Terminal failure, uncertain Slack delivery, or retry budget exhausted -> 8440 dead-letter.
          const finalCode =
            sendResult.outcome === 'retry' ? 'ERR_NOTIFY_RETRY_EXHAUSTED' : sendResult.errorCode;
          const { repairTaskOpened } = await moveOutboxRowToDeadLetter(
            tx,
            row,
            nextAttempt,
            finalCode,
            ctx.nowUtc,
          );
          deadLetteredCount += 1;
          if (repairTaskOpened) repairTasksOpened += 1;
        });
      });
    }

    if (claimedBatch.rows.length < batchSize) {
      break;
    }
  }

  return {
    claimed: claimedTotal,
    sent: sentCount,
    retrying: retryingCount,
    deadLettered: deadLetteredCount,
    repairTasksOpened,
  };
}

function nowOrDate(d: Date): Date {
  return d;
}

export function createOutboxDispatchJob(
  options: OutboxDispatchOptions,
): RegisteredJobDefinition<OutboxDispatchSummary> {
  return {
    jobName: 'notification_outbox_dispatcher',
    lockId: JOB_LOCK_IDS.notification_outbox_dispatcher,
    maxRuntimeMs: 50_000,
    run: (ctx) => runOutboxDispatch(ctx, options),
  };
}

// ---------------------------------------------------------------------------
// Job 13: external_unread_email_backup_sweep (lock 1013, commercial: false)
// ---------------------------------------------------------------------------

export interface ExternalEmailBackupSummary {
  readonly queued: number;
}

export async function runExternalUnreadEmailBackup(
  ctx: JobExecutionContext,
  options: { readonly appBaseUrl: string; readonly waitHours?: number },
): Promise<ExternalEmailBackupSummary> {
  const waitHours = options.waitHours ?? 4;
  let queued = 0;

  const candidates = await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
    const res = await tx.query<{
      id: string;
      store_id: string | null;
      task_id: string | null;
      recipient_user_id: string;
      step_key: string | null;
      target_screen_id: string;
      notice_kind_code: number;
      payload_json: OutboxPayloadV1;
    }>(
      `SELECT o.id::text AS id,
              o.store_id::text AS store_id,
              o.task_id::text AS task_id,
              o.recipient_user_id::text AS recipient_user_id,
              o.step_key,
              o.target_screen_id,
              o.notice_kind_code,
              o.payload_json
         FROM tvastar.notification_outbox o
         JOIN tvastar.app_user u ON u.id = o.recipient_user_id
        WHERE o.channel_code = 9752
          AND o.status_code = 8420
          AND o.read_at IS NULL
          AND u.is_outside = true
          AND u.active = true
          AND o.sent_at <= ($1::timestamptz - make_interval(hours => $2::int))
          AND o.sent_at >= ($1::timestamptz - INTERVAL '48 hours')
          AND NOT EXISTS (
            SELECT 1 FROM tvastar.auth_session sess
             WHERE sess.user_id = o.recipient_user_id
               AND sess.revoked_at IS NULL
               AND sess.last_seen_at > o.sent_at
          )
          AND NOT EXISTS (
            SELECT 1 FROM tvastar.notification_outbox b
             WHERE b.parent_outbox_id = o.id
               AND b.channel_code = 9753
          )
        ORDER BY o.sent_at ASC
        LIMIT 200`,
      [ctx.nowUtc.toISOString(), waitHours],
    );
    return res.rows;
  });

  for (const row of candidates) {
    await ctx.runItem(`email_backup:${row.id}`, async () => {
      await withWorkerTx(ctx.pool, { commercial: false }, async (tx) => {
        const insertedId = await enqueueOutboxNotification(
          tx,
          {
            dedupeKey: `emailbak:${row.id}:${row.recipient_user_id}:${NOTIFICATION_CHANNEL.EMAIL}`,
            taskId: row.task_id,
            storeId: row.store_id,
            recipientUserId: row.recipient_user_id,
            channelCode: NOTIFICATION_CHANNEL.EMAIL,
            noticeKindCode: row.notice_kind_code as NoticeKindCode,
            stepKey: row.step_key,
            targetScreenId: row.target_screen_id,
            parentOutboxId: row.id,
            payload: row.payload_json,
            nextRetryAt: ctx.nowUtc,
          },
          options.appBaseUrl,
        );
        if (insertedId !== null) {
          queued += 1;
        }
      });
    });
  }

  return { queued };
}

export function createExternalEmailBackupJob(options: {
  readonly appBaseUrl: string;
}): RegisteredJobDefinition<ExternalEmailBackupSummary> {
  return {
    jobName: 'external_unread_email_backup_sweep',
    lockId: JOB_LOCK_IDS.external_unread_email_backup_sweep,
    maxRuntimeMs: 45_000,
    run: (ctx) => runExternalUnreadEmailBackup(ctx, options),
  };
}
