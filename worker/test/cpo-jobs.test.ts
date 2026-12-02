// rigor: small (leaf worker under repo-root .rigor.md)
// worker/test/cpo-jobs.test.ts
// Live PostgreSQL 18.7 integration tests for Phase 2 CPO Ticketing worker jobs (Component C03 §4, Pack 016):
//  1. cpo_osticket_outbox_push     5850 -> 5810 + osticket_number; holds after outbox_attempt_count = 3
//  2. cpo_osticket_inbound_sync    Inbound Close Guard (DMW-190/DMW-231) + 2h structured twin filing (7494)
//  3. cpo_ai_classifier            8940 => 0 retries; 3 malformed => 5840; valid => 7410 issue + 7492 + 7494 + 5810
//  4. cpo_promise_and_sla_sweep    DMW-189 overdue promise flag; 1009 closed stores past undo window => 7480
//  5. cpo_weekly_digest_monday     partial channel failure 6930; retry sends Email only (6930 -> 6920)
// Pattern follows worker/test/r2-r3-jobs.test.ts: every fixture is committed through withWorkerTx under a unique run tag,
// then parked/retired in afterAll. Synthetic data only: RFC 2606 `.invalid` addresses, no real secrets.

import { randomBytes, randomUUID } from 'node:crypto';
import { FakeBedrockClient } from '@tvastar/ai';
import {
  CPO_INTAKE_SOURCE,
  CPO_ISSUE_LINK_KIND,
  CPO_TRIAGE_STATE,
  CPO_WEEKLY_REPORT_STATUS,
} from '@tvastar/core';
import { createDbPool, withWorkerTx } from '@tvastar/db';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  noopWorkerLogger,
  runRegisteredJob,
  type JobRunOutcome,
  type RegisteredJobDefinition,
} from '../src/job-runner.js';
import {
  createCpoAiClassifierJob,
  createCpoOsTicketInboundSyncJob,
  createCpoOsTicketOutboxPushJob,
  createCpoPromiseAndSlaSweepJob,
  createCpoWeeklyDigestMondayJob,
  type OsTicketHttpTransport,
  type OsTicketSearchItem,
} from '../src/jobs/cpo-jobs.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const TEST_COMPONENT_NAME = 'Seating (chair / bench)'; // rule SAT-020: wildcard fault, affected 5920, E4 168h, Sev 2

function makeRunTag(): string {
  return `c03_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
}

function randomCityCode(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i++) out += letters[randomBytes(1)[0]! % letters.length]!;
  return out;
}

function completed<T>(outcome: JobRunOutcome<T>): T {
  if (outcome.status !== 'completed') {
    throw new Error(`job ${outcome.jobName} did not complete: ${outcome.status}`);
  }
  return outcome.result;
}

describe('live PostgreSQL 18.7 Phase 2 CPO ticketing worker jobs (C03)', () => {
  const runTag = makeRunTag();
  let pool: Pool;

  let pmUserId: string;
  let cityId: string;
  let dayLimitsVersionId: string;
  let policyVersionId: string;
  let componentId: string;
  let componentTradeCode: number;
  let faultId: string;
  let faultName: string;

  const createdStoreIds: string[] = [];
  const createdTicketIds: string[] = [];
  const createdIssueIds: string[] = [];
  const createdSyncMapIds: string[] = [];
  let createdUserId: string | null = null;

  function run<T>(
    job: RegisteredJobDefinition<T>,
    nowUtc: Date = new Date(),
  ): Promise<JobRunOutcome<T>> {
    return runRegisteredJob({ pool, logger: noopWorkerLogger }, job, { nowUtc });
  }

  async function createStore(opts: {
    suffix: string;
    statusCode?: number;
    closedAtIso?: string | null;
  }): Promise<string> {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const closed = opts.statusCode === 1009;
      const res = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.store (
           property_ref, store_code, project_type_code, city_id, name, address,
           status_code, pm_user_id, day_limits_version_id, created_by,
           cancel_or_close_reason, cancelled_or_closed_at
         ) VALUES (
           $1, $2, 9736, $3::bigint, $4, '42 Test Lane',
           $5::smallint, $6::bigint, $7::bigint, $6::bigint,
           $8, $9::timestamptz
         ) RETURNING id::text AS id`,
        [
          `P-${runTag}-${opts.suffix}`.slice(0, 48),
          `C${randomBytes(5).toString('hex')}`.slice(0, 20),
          cityId,
          `CPO Store ${opts.suffix} ${runTag}`,
          opts.statusCode ?? 1005,
          pmUserId,
          dayLimitsVersionId,
          closed ? 'C03 test: permanently closed' : null,
          closed ? (opts.closedAtIso ?? null) : null,
        ],
      );
      const id = res.rows[0]!.id;
      createdStoreIds.push(id);
      return id;
    });
  }

  async function createTicket(opts: {
    storeId: string | null;
    state: number;
    subject?: string;
    osticketNumber?: string | null;
    outboxAttempts?: number;
    triageAtIso?: string;
    osticketCreatedAtIso?: string | null;
    threadHtml?: string;
  }): Promise<{ id: string; key: string }> {
    const key = randomUUID();
    const id = await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.cpo_ticket (
           osticket_number, idempotency_key, store_id, triage_state_code, triage_state_at,
           subject, thread_sanitized_html, outbox_attempt_count, osticket_created_at
         ) VALUES ($1, $2::uuid, $3::bigint, $4::smallint, COALESCE($5::timestamptz, now()),
                   $6, $7, $8::smallint, $9::timestamptz)
         RETURNING id::text AS id`,
        [
          opts.osticketNumber ?? null,
          key,
          opts.storeId,
          opts.state,
          opts.triageAtIso ?? null,
          opts.subject ?? `C03 synthetic ticket ${runTag}`,
          opts.threadHtml ?? '<p>Synthetic seating complaint at the front desk.</p>',
          opts.outboxAttempts ?? 0,
          opts.osticketCreatedAtIso ?? null,
        ],
      );
      return res.rows[0]!.id;
    });
    createdTicketIds.push(id);
    return { id, key };
  }

  async function createIssue(opts: {
    ticketId: string;
    storeId: string;
    status: number;
    promisedVisitAtIso?: string | null;
    lastClosedAtIso?: string | null;
  }): Promise<string> {
    const closed = opts.status === 7460;
    const id = await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.cpo_issue (
           ticket_id, ordinal, store_id, intake_source_code, trade_code, component_id, fault_id,
           affected_code, policy_master_version_id, severity_code, entitlement_band_code,
           containment_hours, sla_due_at, status_code, promised_visit_at,
           closed_by, first_closed_at, last_closed_at
         ) VALUES (
           $1::bigint, 0, $2::bigint, 4610, $3::smallint, $4::bigint, $5::bigint,
           5920, $6::bigint, 4820, 4940,
           168, now() + interval '7 days', $7::smallint, $8::timestamptz,
           $9::bigint, $10::timestamptz, $10::timestamptz
         ) RETURNING id::text AS id`,
        [
          opts.ticketId,
          opts.storeId,
          componentTradeCode,
          componentId,
          faultId,
          policyVersionId,
          opts.status,
          opts.promisedVisitAtIso ?? null,
          closed ? pmUserId : null,
          closed ? (opts.lastClosedAtIso ?? new Date().toISOString()) : null,
        ],
      );
      return res.rows[0]!.id;
    });
    createdIssueIds.push(id);
    return id;
  }

  async function ticketRow(ticketId: string) {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{
        triage_state_code: number;
        osticket_number: string | null;
        outbox_attempt_count: number;
        outbox_last_error_text: string | null;
        classify_failure_count: number;
        osticket_closed_at: string | null;
      }>(
        `SELECT triage_state_code, osticket_number, outbox_attempt_count, outbox_last_error_text,
                classify_failure_count, osticket_closed_at::text AS osticket_closed_at
           FROM tvastar.cpo_ticket WHERE id = $1::bigint`,
        [ticketId],
      );
      return res.rows[0]!;
    });
  }

  async function issueRow(issueId: string) {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{
        status_code: number;
        duplicate_report_count: number;
        missed_promise_escalated_at: string | null;
      }>(
        `SELECT status_code, duplicate_report_count, missed_promise_escalated_at::text AS missed_promise_escalated_at
           FROM tvastar.cpo_issue WHERE id = $1::bigint`,
        [issueId],
      );
      return res.rows[0]!;
    });
  }

  async function linksFor(parentIssueId: string) {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{
        child_issue_id: string;
        link_kind_code: number;
        days_since_parent_close: number | null;
      }>(
        `SELECT child_issue_id::text AS child_issue_id, link_kind_code, days_since_parent_close
           FROM tvastar.cpo_issue_link WHERE parent_issue_id = $1::bigint ORDER BY id`,
        [parentIssueId],
      );
      return res.rows;
    });
  }

  async function reportCount(issueId: string): Promise<number> {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM tvastar.cpo_issue_report WHERE issue_id = $1::bigint`,
        [issueId],
      );
      return Number(res.rows[0]!.n);
    });
  }

  async function ticketIdByOsticketNumber(num: string): Promise<string | null> {
    return withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.cpo_ticket WHERE osticket_number = $1`,
        [num],
      );
      const id = res.rows[0]?.id ?? null;
      if (id) createdTicketIds.push(id);
      return id;
    });
  }

  /** Moves test tickets out of the polled queues (5820 / 5850) so later suites never see them. */
  async function parkTickets(ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return;
    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      await tx.query(
        `UPDATE tvastar.cpo_ticket
            SET triage_state_code = 5810, triage_state_at = now(), version = version + 1
          WHERE id = ANY($1::bigint[]) AND triage_state_code IN (5820, 5850)`,
        [ids],
      );
    });
  }

  function validClassification(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      trade_code: componentTradeCode,
      component_name: TEST_COMPONENT_NAME,
      fault_name: faultName,
      affected_code: 5920,
      extent_code: 5983,
      safety_risk: false,
      evidence_span: 'front desk chair is broken',
      ...overrides,
    };
  }

  function makeTransport(
    scripted: Map<string, 'ok' | 'fail'>,
    calls: Array<{ key: string; body: Record<string, unknown> }>,
    items: OsTicketSearchItem[] = [],
  ): OsTicketHttpTransport {
    return {
      configured: true,
      async postControl(body, idempotencyKey) {
        calls.push({ key: idempotencyKey, body });
        const mode = scripted.get(idempotencyKey);
        if (mode === 'ok') {
          return { ok: true, result: { osticket_number: `OST-${runTag}-${calls.length}` } };
        }
        return { ok: false, error: 'TEST_BRIDGE_UNAVAILABLE' };
      },
      async searchTickets({ limit, offset }) {
        return items.slice(offset, offset + limit);
      },
    };
  }

  beforeAll(async () => {
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      max: 8,
      statementTimeoutMs: 20_000,
      applicationName: `tvastar-c03-test-${runTag}`,
      env: { ...process.env, TVASTAR_REQUIRE_TEST_DB: 'true' },
    });

    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const ver = await tx.query<{ v: string }>('SELECT current_setting(\'server_version\') AS v');
      expect(ver.rows[0]!.v).toMatch(/^18\./);

      const dl = await tx.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9701 ORDER BY version_no DESC LIMIT 1',
      );
      dayLimitsVersionId = dl.rows[0]!.id;
      const pv = await tx.query<{ id: string }>(
        'SELECT id::text AS id FROM tvastar.master_version WHERE kind_code = 9755 ORDER BY version_no DESC LIMIT 1',
      );
      policyVersionId = pv.rows[0]!.id;

      const comp = await tx.query<{ id: string; trade_code: number }>(
        `SELECT id::text AS id, trade_code FROM tvastar.cpo_component
          WHERE active AND lower(btrim(component_name)) = lower($1) LIMIT 1`,
        [TEST_COMPONENT_NAME],
      );
      expect(comp.rows.length).toBe(1);
      componentId = comp.rows[0]!.id;
      componentTradeCode = comp.rows[0]!.trade_code;
      const fault = await tx.query<{ id: string; fault_name: string }>(
        `SELECT id::text AS id, fault_name FROM tvastar.cpo_fault WHERE active ORDER BY id LIMIT 1`,
      );
      expect(fault.rows.length).toBe(1);
      faultId = fault.rows[0]!.id;
      faultName = fault.rows[0]!.fault_name;

      const zone = await tx.query<{ id: string }>(
        'INSERT INTO tvastar.zone (zone_code, name) VALUES ($1, $2) RETURNING id::text AS id',
        [`ZC3_${runTag}`.slice(0, 28), `Zone C03 ${runTag}`],
      );
      for (let i = 0; i < 10; i++) {
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.city (zone_id, city_code, name)
           VALUES ($1::bigint, $2, $3)
           ON CONFLICT (city_code) WHERE active DO NOTHING
           RETURNING id::text AS id`,
          [zone.rows[0]!.id, randomCityCode(), `City C03 ${runTag}`],
        );
        if (res.rows[0]?.id) {
          cityId = res.rows[0].id;
          break;
        }
      }
      const user = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, active)
         VALUES ($1, $2, false, true) RETURNING id::text AS id`,
        [`pm.${runTag}@example.invalid`, `C03 PM ${runTag}`],
      );
      pmUserId = user.rows[0]!.id;
      createdUserId = pmUserId;
    });
  });

  afterAll(async () => {
    if (pool) {
      await withWorkerTx(pool, { commercial: true, systemSweep: true }, async (tx) => {
        if (createdTicketIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.cpo_ticket
                SET triage_state_code = 5810, triage_state_at = now(), version = version + 1
              WHERE id = ANY($1::bigint[]) AND triage_state_code IN (5820, 5850)`,
            [createdTicketIds],
          );
        }
        if (createdIssueIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.cpo_issue
                SET status_code = 7480, version = version + 1
              WHERE id = ANY($1::bigint[]) AND status_code IN (7410, 7420, 7430, 7440, 7450, 7470)`,
            [createdIssueIds],
          );
        }
        if (createdSyncMapIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.osticket_sync_map SET active = false WHERE id = ANY($1::bigint[])`,
            [createdSyncMapIds],
          );
        }
        if (createdStoreIds.length > 0) {
          await tx.query(
            `UPDATE tvastar.store
                SET status_code = 1006, undo_window_closed_at = COALESCE(undo_window_closed_at, now()),
                    version = version + 1
              WHERE id = ANY($1::bigint[])`,
            [createdStoreIds],
          );
        }
        if (createdUserId) {
          await tx.query(
            `UPDATE tvastar.app_user SET active = false, deactivated_at = now(), version = version + 1
              WHERE id = $1::bigint`,
            [createdUserId],
          );
        }
      }).catch((err: unknown) => {
        // eslint-disable-next-line no-console
        console.warn('c03 cpo-jobs test cleanup failed (fixtures keep unique run tag):', err);
      });
    }
    await pool?.end();
  });

  // -------------------------------------------------------------------------------------------------------------
  it('Job 1 cpo_osticket_outbox_push: 5850 -> 5810 stores osticket_number; holds safely after outbox_attempt_count = 3', async () => {
    const storeId = await createStore({ suffix: 'ob' });
    const okTicket = await createTicket({ storeId, state: 5850, subject: `OK push ${runTag}`, triageAtIso: '2001-01-01T00:00:00Z' });
    await createIssue({ ticketId: okTicket.id, storeId, status: 7410 });
    const failTicket = await createTicket({ storeId, state: 5850, subject: `Fail push ${runTag}`, outboxAttempts: 2 });
    await createIssue({ ticketId: failTicket.id, storeId, status: 7410 });
    const heldTicket = await createTicket({ storeId, state: 5850, subject: `Held push ${runTag}`, outboxAttempts: 3 });
    await createIssue({ ticketId: heldTicket.id, storeId, status: 7410 });

    const calls: Array<{ key: string; body: Record<string, unknown> }> = [];
    const scripted = new Map<string, 'ok' | 'fail'>([
      [okTicket.key, 'ok'],
      [failTicket.key, 'fail'],
    ]);
    const job = createCpoOsTicketOutboxPushJob({ transport: makeTransport(scripted, calls) });

    try {
      const first = completed(await run(job));
      expect(first.pushedCount).toBeGreaterThanOrEqual(1);
      expect(first.heldCount).toBeGreaterThanOrEqual(1);

      const pushed = await ticketRow(okTicket.id);
      expect(pushed.triage_state_code).toBe(5810);
      expect(pushed.osticket_number).toMatch(new RegExp(`^OST-${runTag}-`));
      expect(pushed.outbox_last_error_text).toBeNull();

      const okCall = calls.find((c) => c.key === okTicket.key)!;
      expect(okCall.body.action).toBe('ticket_upsert_and_thread');
      expect(okCall.body.mode).toBe('create');

      // Failing push bumps 2 -> 3, stays 5850 with a recorded (redacted) error.
      const failed = await ticketRow(failTicket.id);
      expect(failed.triage_state_code).toBe(5850);
      expect(failed.outbox_attempt_count).toBe(3);
      expect(failed.osticket_number).toBeNull();
      expect(failed.outbox_last_error_text).toContain('TEST_BRIDGE_UNAVAILABLE');

      // Ticket already at 3 attempts is never selected: no bridge call, untouched.
      expect(calls.some((c) => c.key === heldTicket.key)).toBe(false);
      const heldFirst = await ticketRow(heldTicket.id);
      expect(heldFirst.triage_state_code).toBe(5850);
      expect(heldFirst.outbox_attempt_count).toBe(3);

      // Second run: nothing of ours is picked up again (3 attempts => hold), counters frozen.
      const callsBefore = calls.length;
      completed(await run(job));
      expect(calls.slice(callsBefore).some((c) => c.key === failTicket.key || c.key === heldTicket.key || c.key === okTicket.key)).toBe(false);
      expect((await ticketRow(failTicket.id)).outbox_attempt_count).toBe(3);
      expect((await ticketRow(heldTicket.id)).outbox_attempt_count).toBe(3);
      expect((await ticketRow(heldTicket.id)).triage_state_code).toBe(5850);
    } finally {
      await parkTickets([okTicket.id, failTicket.id, heldTicket.id]);
    }
  });

  // -------------------------------------------------------------------------------------------------------------
  it('Job 2 cpo_osticket_inbound_sync: Inbound Close Guard (DMW-190/231) leaves status_code 7420 and only stamps osticket_closed_at', async () => {
    const storeId = await createStore({ suffix: 'cg' });
    const ostNumber = `CG-${runTag}`;
    const ticket = await createTicket({ storeId, state: 5810, osticketNumber: ostNumber });
    const issueId = await createIssue({ ticketId: ticket.id, storeId, status: 7420 });

    const closedIso = new Date(Date.now() - 60_000).toISOString();
    const items: OsTicketSearchItem[] = [
      {
        number: ostNumber,
        subject: 'Chair repaired per osTicket agent',
        threadHtml: '<p>Agent closed this thread.</p>',
        status: 'closed',
        createdAtIso: new Date(Date.now() - 3_600_000).toISOString(),
        updatedAtIso: closedIso,
        closedAtIso: closedIso,
        customFields: {},
      },
    ];
    const job = createCpoOsTicketInboundSyncJob({
      transport: makeTransport(new Map(), [], items),
    });

    const out = completed(await run(job));
    expect(out.syncedCount).toBeGreaterThanOrEqual(1);
    expect(out.guardedCloseCount).toBeGreaterThanOrEqual(1);

    const t = await ticketRow(ticket.id);
    expect(t.osticket_closed_at).not.toBeNull();
    const issue = await issueRow(issueId);
    expect(issue.status_code).toBe(7420); // never 7460 without Tvastar 7450 site confirmation
    expect(issue.status_code).not.toBe(7460);
  });

  it('Job 2 cpo_osticket_inbound_sync: structured twin filing within 2h appends cpo_issue_report, bumps duplicate_report_count and links 7494', async () => {
    const storeId = await createStore({ suffix: 'tw' });
    const bldg = `BLDG-${randomBytes(4).toString('hex')}`;
    await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.osticket_sync_map (entity_kind_code, tvastar_id, osticket_id, osticket_label)
         VALUES (3847, $1::bigint, $2::int, $3) RETURNING id::text AS id`,
        [storeId, 100_000 + (randomBytes(3).readUIntBE(0, 3) % 1_000_000_000), bldg],
      );
      createdSyncMapIds.push(res.rows[0]!.id);
    });

    // Existing open parent issue (created now) for the same (store, component, fault).
    const parentTicket = await createTicket({ storeId, state: 5810 });
    const parentIssueId = await createIssue({ ticketId: parentTicket.id, storeId, status: 7410 });
    expect((await issueRow(parentIssueId)).duplicate_report_count).toBe(1);

    const twinNumber = `TW-${runTag}`;
    const farNumber = `TF-${runTag}`;
    const nowMs = Date.now();
    const mkItem = (number: string, createdMs: number): OsTicketSearchItem => ({
      number,
      subject: `Chair broken at desk (${number})`,
      threadHtml: `<p>Synthetic thread ${number}</p>`,
      status: 'open',
      createdAtIso: new Date(createdMs).toISOString(),
      updatedAtIso: new Date(createdMs).toISOString(),
      closedAtIso: null,
      customFields: { bldg, component: TEST_COMPONENT_NAME, fault: faultName },
    });
    const items = [mkItem(twinNumber, nowMs + 30 * 60_000), mkItem(farNumber, nowMs + 3 * 3_600_000)];
    const job = createCpoOsTicketInboundSyncJob({ transport: makeTransport(new Map(), [], items) });

    let twinTicketId: string | null = null;
    let farTicketId: string | null = null;
    try {
      const out = completed(await run(job));
      expect(out.syncedCount).toBeGreaterThanOrEqual(2);

      twinTicketId = await ticketIdByOsticketNumber(twinNumber);
      farTicketId = await ticketIdByOsticketNumber(farNumber);
      expect(twinTicketId).not.toBeNull();
      expect(farTicketId).not.toBeNull();

      // Twin (within 2h): report appended, count incremented, 7494 link parent -> child.
      expect(await reportCount(parentIssueId)).toBe(1);
      expect((await issueRow(parentIssueId)).duplicate_report_count).toBe(2);
      const links = await linksFor(parentIssueId);
      expect(links.length).toBe(1);
      expect(links[0]!.link_kind_code).toBe(CPO_ISSUE_LINK_KIND.TWIN_FILING_DEDUPE);
      expect(links[0]!.link_kind_code).toBe(7494);
      const childId = links[0]!.child_issue_id;
      createdIssueIds.push(childId);
      const child = await withWorkerTx(pool, { commercial: true }, async (tx) => {
        const res = await tx.query<{ ticket_id: string; status_code: number; intake_source_code: number }>(
          `SELECT ticket_id::text AS ticket_id, status_code, intake_source_code FROM tvastar.cpo_issue WHERE id = $1::bigint`,
          [childId],
        );
        return res.rows[0]!;
      });
      expect(child.ticket_id).toBe(twinTicketId);
      expect(child.status_code).toBe(7410);
      expect((await ticketRow(twinTicketId!)).triage_state_code).toBe(5810);

      // 3h apart (outside the 2h window): no new report/link/increment, ticket stays pending AI classification.
      expect(await reportCount(parentIssueId)).toBe(1);
      expect((await ticketRow(farTicketId!)).triage_state_code).toBe(5820);

      // Idempotent re-sync of the same payload does not double-count the twin.
      completed(await run(job));
      expect(await reportCount(parentIssueId)).toBe(1);
      expect((await issueRow(parentIssueId)).duplicate_report_count).toBe(2);
      expect((await linksFor(parentIssueId)).length).toBe(1);
    } finally {
      await parkTickets([twinTicketId, farTicketId].filter((v): v is string => v !== null));
    }
  });

  // -------------------------------------------------------------------------------------------------------------
  it('Job 3 cpo_ai_classifier: Bedrock 8940 BUDGET_STOPPED performs 0 retries and keeps 5820 with classify_failure_count = 0', async () => {
    const storeId = await createStore({ suffix: 'bs' });
    const t1 = await createTicket({ storeId, state: 5820, triageAtIso: '2000-01-01T00:00:00Z' });
    const t2 = await createTicket({ storeId, state: 5820, triageAtIso: '2000-01-01T00:00:01Z' });
    const bedrock = new FakeBedrockClient({ env: { TVASTAR_ENV: 'test' } });
    bedrock.setNextOutcome('budget_exhausted');

    try {
      const out = completed(await run(createCpoAiClassifierJob({ bedrockClient: bedrock })));
      expect(out.budgetStopped).toBe(true);
      expect(out.classifiedCount).toBe(0);
      expect(out.quarantinedCount).toBe(0);
      // Exactly one invocation: loop breaks on 8940, no retry and no second ticket attempted.
      expect(bedrock.calls.length).toBe(1);
      expect(bedrock.calls[0]!.result.ok).toBe(false);
      for (const t of [t1, t2]) {
        const row = await ticketRow(t.id);
        expect(row.triage_state_code).toBe(5820);
        expect(row.classify_failure_count).toBe(0);
      }
    } finally {
      await parkTickets([t1.id, t2.id]);
    }
  });

  it('Job 3 cpo_ai_classifier: 3 consecutive malformed schema outputs move 5820 -> 5840 (Quarantined)', async () => {
    const storeId = await createStore({ suffix: 'mf' });
    const ticket = await createTicket({ storeId, state: 5820, triageAtIso: '2000-01-02T00:00:00Z' });
    const bedrock = new FakeBedrockClient({ env: { TVASTAR_ENV: 'test' } });
    for (let i = 0; i < 3; i++) bedrock.setNextOutcome('invalid_json', { not: 'the classifier schema' });
    const job = createCpoAiClassifierJob({ bedrockClient: bedrock });

    try {
      completed(await run(job));
      let row = await ticketRow(ticket.id);
      expect(row.triage_state_code).toBe(5820);
      expect(row.classify_failure_count).toBe(1);

      completed(await run(job));
      row = await ticketRow(ticket.id);
      expect(row.triage_state_code).toBe(5820);
      expect(row.classify_failure_count).toBe(2);

      const third = completed(await run(job));
      expect(third.quarantinedCount).toBe(1);
      row = await ticketRow(ticket.id);
      expect(row.triage_state_code).toBe(5840);
      expect(row.classify_failure_count).toBe(3);
      expect(bedrock.calls.length).toBe(3);

      // Quarantined ticket leaves the 5820 queue: a further run makes no new Bedrock call for it.
      completed(await run(job));
      expect(bedrock.calls.length).toBe(3);
      expect((await ticketRow(ticket.id)).classify_failure_count).toBe(3);
    } finally {
      await parkTickets([ticket.id]);
    }
  });

  it('Job 3 cpo_ai_classifier: valid classification inserts cpo_issue (4640, 7410), links 30d 7492 + 2h 7494 twin, and moves 5820 -> 5810', async () => {
    const storeId = await createStore({ suffix: 'ok' });

    // 30d recurrence parent: same (store, component, fault) closed 5 days ago.
    const closedTicket = await createTicket({ storeId, state: 5810 });
    const closedIssueId = await createIssue({
      ticketId: closedTicket.id,
      storeId,
      status: 7460,
      lastClosedAtIso: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    });
    // 2h twin parent: same (store, component, fault) still open, created now.
    const openTicket = await createTicket({ storeId, state: 5810 });
    const openIssueId = await createIssue({ ticketId: openTicket.id, storeId, status: 7410 });

    const ticket = await createTicket({
      storeId,
      state: 5820,
      triageAtIso: '2000-01-03T00:00:00Z',
      osticketCreatedAtIso: new Date().toISOString(),
      subject: 'Front desk chair broken again',
    });
    const bedrock = new FakeBedrockClient({ env: { TVASTAR_ENV: 'test' } });
    bedrock.setNextOutcome('ok', validClassification());

    try {
      const out = completed(await run(createCpoAiClassifierJob({ bedrockClient: bedrock })));
      expect(out.classifiedCount).toBe(1);
      expect(out.budgetStopped).toBe(false);
      expect(bedrock.calls.length).toBe(1);

      const t = await ticketRow(ticket.id);
      expect(t.triage_state_code).toBe(5810);
      expect(t.classify_failure_count).toBe(0);

      const newIssue = await withWorkerTx(pool, { commercial: true }, async (tx) => {
        const res = await tx.query<{
          id: string;
          intake_source_code: number;
          status_code: number;
          component_id: string;
          fault_id: string;
          severity_code: number;
          entitlement_band_code: number;
          containment_hours: number;
        }>(
          `SELECT id::text AS id, intake_source_code, status_code, component_id::text AS component_id,
                  fault_id::text AS fault_id, severity_code, entitlement_band_code, containment_hours
             FROM tvastar.cpo_issue WHERE ticket_id = $1::bigint AND ordinal = 0`,
          [ticket.id],
        );
        return res.rows;
      });
      expect(newIssue.length).toBe(1);
      const issue = newIssue[0]!;
      createdIssueIds.push(issue.id);
      expect(issue.intake_source_code).toBe(CPO_INTAKE_SOURCE.OSTICKET_LEGACY_INBOUND);
      expect(issue.intake_source_code).toBe(4640);
      expect(issue.status_code).toBe(7410);
      expect(issue.component_id).toBe(componentId);
      expect(issue.fault_id).toBe(faultId);
      expect(issue.severity_code).toBe(4820);
      expect(issue.entitlement_band_code).toBe(4940);
      expect(issue.containment_hours).toBe(168);

      // 7492 recurrence (DMW-232) from the closed issue, with days_since_parent_close ~5.
      const recurrence = await linksFor(closedIssueId);
      expect(recurrence.length).toBe(1);
      expect(recurrence[0]!.link_kind_code).toBe(CPO_ISSUE_LINK_KIND.RECURRENCE_30D);
      expect(recurrence[0]!.link_kind_code).toBe(7492);
      expect(recurrence[0]!.child_issue_id).toBe(issue.id);
      expect(recurrence[0]!.days_since_parent_close).toBeGreaterThanOrEqual(4);
      expect(recurrence[0]!.days_since_parent_close).toBeLessThanOrEqual(5);

      // 7494 twin filing within 2h: cpo_issue_report appended to the open parent + duplicate count bumped.
      const twin = await linksFor(openIssueId);
      expect(twin.length).toBe(1);
      expect(twin[0]!.link_kind_code).toBe(CPO_ISSUE_LINK_KIND.TWIN_FILING_DEDUPE);
      expect(twin[0]!.link_kind_code).toBe(7494);
      expect(twin[0]!.child_issue_id).toBe(issue.id);
      expect(await reportCount(openIssueId)).toBe(1);
      expect((await issueRow(openIssueId)).duplicate_report_count).toBe(2);
      // Closed parent is not a twin: no report, count untouched.
      expect(await reportCount(closedIssueId)).toBe(0);
    } finally {
      await parkTickets([ticket.id]);
    }
  });

  // -------------------------------------------------------------------------------------------------------------
  it('Job 4 cpo_promise_and_sla_sweep: flags overdue promised_visit_at once (DMW-189) and retires open issues on 1009 stores past the undo window (7480)', async () => {
    const now = new Date();
    const storeId = await createStore({ suffix: 'sw' });
    const overdueTicket = await createTicket({ storeId, state: 5810 });
    const overdueId = await createIssue({
      ticketId: overdueTicket.id,
      storeId,
      status: 7420,
      promisedVisitAtIso: new Date(now.getTime() - 2 * 3_600_000).toISOString(),
    });
    const futureTicket = await createTicket({ storeId, state: 5810 });
    const futureId = await createIssue({
      ticketId: futureTicket.id,
      storeId,
      status: 7420,
      promisedVisitAtIso: new Date(now.getTime() + 24 * 3_600_000).toISOString(),
    });

    // Closed store (1009) 3 days ago => past the 1-calendar-day IST undo window.
    const closedStoreId = await createStore({
      suffix: 'cs',
      statusCode: 1009,
      closedAtIso: new Date(now.getTime() - 3 * 86_400_000).toISOString(),
    });
    const retireTicketA = await createTicket({ storeId: closedStoreId, state: 5810 });
    const retireA = await createIssue({ ticketId: retireTicketA.id, storeId: closedStoreId, status: 7410 });
    const retireTicketB = await createTicket({ storeId: closedStoreId, state: 5810 });
    const retireB = await createIssue({ ticketId: retireTicketB.id, storeId: closedStoreId, status: 7420 });
    const doneTicket = await createTicket({ storeId: closedStoreId, state: 5810 });
    const doneId = await createIssue({
      ticketId: doneTicket.id,
      storeId: closedStoreId,
      status: 7460,
      lastClosedAtIso: new Date(now.getTime() - 10 * 86_400_000).toISOString(),
    });

    // Closed store (1009) only 1h ago => still inside the undo window, must NOT be retired.
    const freshStoreId = await createStore({
      suffix: 'fs',
      statusCode: 1009,
      closedAtIso: new Date(now.getTime() - 3_600_000).toISOString(),
    });
    const freshTicket = await createTicket({ storeId: freshStoreId, state: 5810 });
    const freshIssue = await createIssue({ ticketId: freshTicket.id, storeId: freshStoreId, status: 7410 });

    const job = createCpoPromiseAndSlaSweepJob();
    const first = completed(await run(job, now));
    expect(first.overduePromisesCount).toBeGreaterThanOrEqual(1);
    expect(first.retiredClosedStoreIssues).toBeGreaterThanOrEqual(2);

    const overdue = await issueRow(overdueId);
    expect(overdue.missed_promise_escalated_at).not.toBeNull();
    expect(overdue.status_code).toBe(7420);
    expect((await issueRow(futureId)).missed_promise_escalated_at).toBeNull();

    const audit = await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM tvastar.audit_event
          WHERE subject_table = 'cpo_issue' AND subject_id = $1`,
        [overdueId],
      );
      return Number(res.rows[0]!.n);
    });
    expect(audit).toBe(1);

    expect((await issueRow(retireA)).status_code).toBe(7480);
    expect((await issueRow(retireB)).status_code).toBe(7480);
    expect((await issueRow(doneId)).status_code).toBe(7460); // closed issues are never retired
    expect((await issueRow(freshIssue)).status_code).toBe(7410); // inside undo window

    // Idempotent: second sweep neither re-flags the promise nor re-audits.
    const stamp = overdue.missed_promise_escalated_at;
    completed(await run(job, new Date(now.getTime() + 60_000)));
    expect((await issueRow(overdueId)).missed_promise_escalated_at).toBe(stamp);
    const auditAfter = await withWorkerTx(pool, { commercial: true }, async (tx) => {
      const res = await tx.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM tvastar.audit_event
          WHERE subject_table = 'cpo_issue' AND subject_id = $1`,
        [overdueId],
      );
      return Number(res.rows[0]!.n);
    });
    expect(auditAfter).toBe(1);
  });

  // -------------------------------------------------------------------------------------------------------------
  it('Job 5 cpo_weekly_digest_monday: Email failure after Slack success records 6930; retry sends Email only without re-posting Slack (6930 -> 6920)', async () => {
    // Far-future Monday 09:00 IST (03:30Z) with a random week offset so week_start_ist (UNIQUE) never collides.
    const base = new Date(Date.UTC(2100, 0, 1));
    const toMonday = (8 - base.getUTCDay()) % 7; // days until the next Monday (0 if already Monday)
    const weekOffset = randomBytes(2).readUInt16BE(0) % 30_000;
    const monday = new Date(base.getTime() + (toMonday + weekOffset * 7) * 86_400_000);
    const weekStartIst = monday.toISOString().slice(0, 10);
    const nowUtc = new Date(`${weekStartIst}T03:30:00Z`);
    expect(new Date(nowUtc.getTime() + 5.5 * 3_600_000).getUTCDay()).toBe(1);

    const slackCalls: string[] = [];
    const emailCalls: string[] = [];
    let emailShouldFail = true;
    const job = createCpoWeeklyDigestMondayJob({
      sendSlackDigest: async (week) => {
        slackCalls.push(week);
      },
      sendEmailDigest: async (week) => {
        emailCalls.push(week);
        if (emailShouldFail) throw new Error('TEST_SMTP_DOWN');
      },
    });

    const reportState = () =>
      withWorkerTx(pool, { commercial: true }, async (tx) => {
        const res = await tx.query<{
          status_code: number;
          slack_sent_at: string | null;
          email_sent_at: string | null;
          last_error_text: string | null;
        }>(
          `SELECT status_code, slack_sent_at::text AS slack_sent_at, email_sent_at::text AS email_sent_at, last_error_text
             FROM tvastar.cpo_weekly_report WHERE week_start_ist = $1::date`,
          [weekStartIst],
        );
        return res.rows[0]!;
      });

    const first = completed(await run(job, nowUtc));
    expect(first.weekStartIst).toBe(weekStartIst);
    expect(first.statusCode).toBe(CPO_WEEKLY_REPORT_STATUS.PARTIAL_DISPATCH_RETRYABLE);
    expect(first.statusCode).toBe(6930);
    let state = await reportState();
    expect(state.status_code).toBe(6930);
    expect(state.slack_sent_at).not.toBeNull();
    expect(state.email_sent_at).toBeNull();
    expect(state.last_error_text).toContain('email:');
    expect(slackCalls.length).toBe(1);
    expect(emailCalls.length).toBe(1);
    const slackStamp = state.slack_sent_at;

    // Retry with Email healthy: Email only; Slack must not be re-posted.
    emailShouldFail = false;
    const retry = completed(await run(job, nowUtc));
    expect(retry.statusCode).toBe(CPO_WEEKLY_REPORT_STATUS.SLACK_AND_EMAIL_DISPATCHED);
    expect(retry.statusCode).toBe(6920);
    expect(slackCalls.length).toBe(1);
    expect(emailCalls.length).toBe(2);
    state = await reportState();
    expect(state.status_code).toBe(6920);
    expect(state.slack_sent_at).toBe(slackStamp);
    expect(state.email_sent_at).not.toBeNull();
    expect(state.last_error_text).toBeNull();

    // Fully dispatched week: a further run sends nothing and stays 6920.
    const third = completed(await run(job, nowUtc));
    expect(third.statusCode).toBe(6920);
    expect(slackCalls.length).toBe(1);
    expect(emailCalls.length).toBe(2);
  });
});
