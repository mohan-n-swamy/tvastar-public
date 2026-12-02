// rigor: small (leaf worker under repo-root .rigor.md)
import { readFileSync } from 'node:fs';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { AI_BUDGET_EXHAUSTED_MESSAGE } from '@tvastar/core';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { registerAssistantRoutes, AssistantBudgetStop, type AssistantModelPort } from '../../src/modules/assistant/index.js';
import { registerViewsRoutes } from '../../src/modules/views/index.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

interface Injected {
  statusCode: number;
  body: string;
  headers: Record<string, string | string[] | undefined>;
  json: () => unknown;
}

function take<T>(res: Injected, status: number): T {
  const parsed = safeJson(res);
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed).slice(0, 2000)}`);
  }
  return parsed as T;
}

function safeJson(res: Injected): unknown {
  try {
    return res.json();
  } catch {
    return res.body;
  }
}

describe('Release 2 and 3 shared views and Ask Tvastar', () => {
  let rawPool: Pool;

  beforeAll(() => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it('gates scorecards, Kaizen, FM cost, packs, and the assistant budget stop', async () => {
    const outer = await rawPool.connect();
    let app: { close: () => Promise<void>; inject: (opts: unknown) => Promise<Injected> } | undefined;
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer, 'vw4d');
      const mine = await createStoreAtStage(outer, 'live', {
        cityCode: 'BLR',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: 'MineAlpha Layout',
      });
      const secret = await createStoreAtStage(outer, 'live', {
        cityCode: 'BLR',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.projHead.id,
        storeName: 'SecretZed Layout',
      });
      const mum = await createStoreAtStage(outer, 'live', {
        cityCode: 'MUM',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: 'MumFm Store',
      });

      await outer.query(
        `UPDATE tvastar.store
         SET go_live_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
         WHERE id = ANY($1::bigint[])`,
        [[mine.storeId, secret.storeId, mum.storeId]],
      );
      await outer.query(
        `SELECT set_config('app.scope_all', 'on', true),
                set_config('app.commercial_allowed', 'on', true),
                set_config('app.user_id', $1, true),
                set_config('app.role_codes', '9003', true)`,
        [seeded.users.projHead.id],
      );
      const slot = await outer.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.master_version ORDER BY id ASC LIMIT 1`,
      );
      const handover = await outer.query<{ id: string }>(
        `INSERT INTO tvastar.handover_document (
           store_id, slot_master_version_id, status_code, submitted_by, submitted_at, signoff_due_at
         ) VALUES ($1::bigint, $2::bigint, 6102, $3::bigint, now() - interval '5 days', now() - interval '1 day')
         RETURNING id::text AS id`,
        [mine.storeId, slot.rows[0]?.id, seeded.users.pm.id],
      );
      await outer.query(
        `INSERT INTO tvastar.handover_document_po_snapshot (
           handover_document_id, store_id, po_summary_snapshot_json, frozen_by
         ) VALUES ($1::bigint, $2::bigint, $3::jsonb, $4::bigint)`,
        [handover.rows[0]?.id, mine.storeId, JSON.stringify([{ summary_paise: 1234500 }]), seeded.users.projHead.id],
      );
      await outer.query(
        `INSERT INTO tvastar.upkeep_event (store_id, event_kind_code, due_on, estimated_cost_paise)
         VALUES ($1::bigint, 9601, (now() AT TIME ZONE 'Asia/Kolkata')::date, 8800)`,
        [mine.storeId],
      );
      const tag = `${(mine.storeCode ?? 'BLR-TAG').toUpperCase()}-AC-001`;
      await outer.query(
        `INSERT INTO tvastar.asset (store_id, asset_tag_code, category_code, name, created_by, status_code, next_qr_check_due_on)
         VALUES ($1::bigint, $2, 9581, '=HYPERLINK(1)', $3::bigint, 6201, (now() AT TIME ZONE 'Asia/Kolkata')::date)`,
        [mine.storeId, tag, seeded.users.centralFm.id],
      );
      const lesson = await outer.query<{ id: string }>(
        `INSERT INTO tvastar.lesson_learnt (store_id, chapter_code, element_tag, original_finding_text, captured_by)
         VALUES ($1::bigint, 9651, 'floor', 'Original finding stays', $2::bigint)
         RETURNING id::text AS id`,
        [mine.storeId, seeded.users.pm.id],
      );
      const kaizen = await outer.query<{ id: string; version: number }>(
        `INSERT INTO tvastar.kaizen_suggestion (
           title, proposal_text, gate_key, target_master_kind_code, settings_diff_json, proposed_by
         ) VALUES (
           'Shorten desk', 'Apply a shorter desk limit for X.4', 'X.4', 9701,
           '{"day_limit_rows":[{"step_key":"X.4","max_days":1}]}'::jsonb, $1::bigint
         ) RETURNING id::text AS id, version`,
        [seeded.users.cpo.id],
      );
      const declined = await outer.query<{ id: string; version: number }>(
        `INSERT INTO tvastar.kaizen_suggestion (title, proposal_text, proposed_by)
         VALUES ('Skip this', 'Do not apply this suggestion', $1::bigint)
         RETURNING id::text AS id, version`,
        [seeded.users.cpo.id],
      );
      const audit = await outer.query<{ id: string; delta_json: unknown }>(
        `INSERT INTO tvastar.audit_event (
           schema_version, store_id, actor_user_id, origin_code, event_type_code, subject_table, subject_id,
           from_code, to_code, delta_json, effective_at
         ) VALUES (
           1, $1::bigint, $2::bigint, 9901, 9911, 'store', $1, 0, 1001, '{"reason_code":"step_saved"}'::jsonb, now()
         ) RETURNING id::text AS id, delta_json`,
        [mine.storeId, seeded.users.pm.id],
      );
      const dispute = await outer.query<{ id: string }>(
        `INSERT INTO tvastar.event_dispute (store_id, audit_event_id, reported_by, reason)
         VALUES ($1::bigint, $2::bigint, $3::bigint, 'Clock looks wrong on this store')
         RETURNING id::text AS id`,
        [mine.storeId, audit.rows[0]?.id, seeded.users.pm.id],
      );
      const pinned = await outer.query<{ day_limits_version_id: string }>(
        `SELECT day_limits_version_id::text AS day_limits_version_id FROM tvastar.store WHERE id = $1::bigint`,
        [mine.storeId],
      );

      const calls = { n: 0 };
      const assistantModel: AssistantModelPort = {
        async complete(input) {
          calls.n += 1;
          if (input.question.startsWith('BUDGET')) throw new AssistantBudgetStop();
          const known = input.record_ids[0];
          return {
            answer_text: JSON.stringify(input.tool_rows.lookup_store),
            citations: [
              { label: 'fake', route: '/stores/999999991', record_id: '999999991' },
              ...(known ? [{ label: 'real', route: `/stores/${known}`, record_id: known, store_id: known }] : []),
            ],
            prefilled_action: { label: 'bad', route: '/stores/999999992/ch4/delays', prefill_params: {} },
            compared_against: ['store', 'task', 'audit_event'],
          };
        },
      };

      const env = parseApiEnv({
        TVASTAR_ENV: 'test',
        NODE_ENV: 'test',
        TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
        AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
      });
      const built = await buildApiServer({
        env,
        pool: spPool,
        extraRegistrars: [
          (server, ctx) => registerViewsRoutes(server, ctx.moduleDeps),
          (server, ctx) => registerAssistantRoutes(server, { ...ctx.moduleDeps, assistantModel }),
        ],
      });
      app = built.app;

      const login = async (email: string, device: string): Promise<string> => {
        const res = await app!.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: { email_ci: email, client_kind_code: 9498, device_id: device },
        });
        return take<{ data: { access_token: string } }>(res, 200).data.access_token;
      };
      const auth = (token: string) => ({ authorization: `Bearer ${token}` });
      const get = (token: string, url: string) => app!.inject({ method: 'GET', url, headers: auth(token) });
      const post = (token: string, url: string, payload: unknown) =>
        app!.inject({
          method: 'POST',
          url,
          headers: { ...auth(token), 'idempotency-key': generateUuidV7() },
          payload,
        });

      const proj = await login(seeded.users.projHead.emailCi, 'device-vw-proj');
      const cpo = await login(seeded.users.cpo.emailCi, 'device-vw-cpo');
      const cfo = await login(seeded.users.cfo.emailCi, 'device-vw-cfo');
      const ceo = await login(seeded.users.ceo.emailCi, 'device-vw-ceo');
      const pm = await login(seeded.users.pm.emailCi, 'device-vw-pm');
      const compliance = await login(seeded.users.compliance.emailCi, 'device-vw-comp');
      const cityFm = await login(seeded.users.cityFmBlr.emailCi, 'device-vw-cfm');
      const centralFm = await login(seeded.users.centralFm.emailCi, 'device-vw-xfm');
      const procHead = await login(seeded.users.procHead.emailCi, 'device-vw-ph');
      const procurement = await login(seeded.users.procurement.emailCi, 'device-vw-pr');
      const vendor = await login(seeded.users.vendorA.emailCi, 'device-vw-vn');
      const toolAdmin = await login(seeded.users.toolAdmin.emailCi, 'device-vw-ta');

      for (const token of [proj, cpo]) {
        expect(take<{ ok: boolean; data: { rows: unknown[] } }>(await get(token, '/api/v1/insights/pm'), 200).ok).toBe(true);
        expect(take<{ ok: boolean; data: { rows: unknown[] } }>(await get(token, '/api/v1/insights/stakeholders'), 200).ok).toBe(true);
      }
      for (const token of [cfo, ceo, pm, compliance]) {
        expect(take<{ error: { code: string } }>(await get(token, '/api/v1/insights/pm'), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<{ error: { code: string } }>(await get(token, '/api/v1/insights/stakeholders'), 403).error.code).toBe('FORBIDDEN_ROLE');
      }
      expect(take<{ ok: boolean }>(await get(cfo, '/api/v1/insights/vendors'), 200).ok).toBe(true);
      expect(take<{ error: { code: string } }>(await get(pm, '/api/v1/insights/vendors'), 403).error.code).toBe('FORBIDDEN_ROLE');

      const hubCfo = take<{ data: Record<string, unknown> }>(await get(cfo, '/api/v1/insights'), 200);
      expect(hubCfo.data['disputes']).toBeUndefined();
      const hubProj = take<{ data: { disputes: unknown[] } }>(await get(proj, '/api/v1/insights'), 200);
      expect(Array.isArray(hubProj.data.disputes)).toBe(true);

      const deniedKaizen = take<{ error: { code: string } }>(
        await post(proj, `/api/v1/insights/kaizen/${kaizen.rows[0]?.id}/transitions`, {
          to_code: 8102,
          expected_version: kaizen.rows[0]?.version,
        }),
        403,
      );
      expect(deniedKaizen.error.code).toBe('FORBIDDEN_ROLE');

      const applied = take<{ data: { status_code: number; applied_master_version_id: string } }>(
        await post(cpo, `/api/v1/insights/kaizen/${kaizen.rows[0]?.id}/transitions`, {
          to_code: 8102,
          expected_version: kaizen.rows[0]?.version,
          effective_from_utc: '2026-12-01T00:00:00.000Z',
        }),
        200,
      );
      expect(applied.data.status_code).toBe(8102);
      expect(applied.data.applied_master_version_id).not.toBe(pinned.rows[0]?.day_limits_version_id);
      const pinAfter = await outer.query<{ day_limits_version_id: string }>(
        `SELECT day_limits_version_id::text AS day_limits_version_id FROM tvastar.store WHERE id = $1::bigint`,
        [mine.storeId],
      );
      expect(pinAfter.rows[0]?.day_limits_version_id).toBe(pinned.rows[0]?.day_limits_version_id);
      const newLimit = await outer.query<{ max_days: number }>(
        `SELECT max_days FROM tvastar.day_limit_row
         WHERE master_version_id = $1::bigint AND step_key = 'X.4'`,
        [applied.data.applied_master_version_id],
      );
      expect(Number(newLimit.rows[0]?.max_days)).toBe(1);

      expect(
        take<{ error: { code: string } }>(
          await post(cpo, `/api/v1/insights/kaizen/${declined.rows[0]?.id}/transitions`, {
            to_code: 8103,
            expected_version: declined.rows[0]?.version,
          }),
          422,
        ).error.code,
      ).toBe('VALIDATION_FAILED');
      const decline = take<{ data: { status_code: number; applied_master_version_id: string | null } }>(
        await post(cpo, `/api/v1/insights/kaizen/${declined.rows[0]?.id}/transitions`, {
          to_code: 8103,
          expected_version: declined.rows[0]?.version,
          reason: 'Not worth the change',
        }),
        200,
      );
      expect(decline.data.status_code).toBe(8103);
      expect(decline.data.applied_master_version_id).toBeNull();

      const fmSrc = readFileSync(new URL('../../src/modules/views/views-routes.ts', import.meta.url), 'utf8');
      const fmSlice = fmSrc.slice(fmSrc.indexOf('// fm-view-start'), fmSrc.indexOf('// fm-view-end'));
      expect(fmSlice).toContain('handover_document_po_snapshot');
      expect(fmSlice).toContain('estimated_cost_paise');
      expect(fmSlice).not.toContain('uploaded_po_commercial');
      expect(fmSlice).not.toContain('final_bill');
      expect(take<{ error: { code: string } }>(await get(pm, '/api/v1/views/fm'), 403).error.code).toBe('FORBIDDEN_ROLE');
      const fm = take<{ data: { stores: Array<{ city_name: string; store_name: string; handover_po_snapshot_paise: number; upkeep_estimated_cost_paise: number }> } }>(
        await get(centralFm, '/api/v1/views/fm'),
        200,
      );
      const fmMine = fm.data.stores.find((row) => row.store_name === 'MineAlpha Layout');
      expect(fmMine?.handover_po_snapshot_paise).toBe(1234500);
      expect(fmMine?.upkeep_estimated_cost_paise).toBe(8800);
      const order = fm.data.stores.map((row) => ({ city_name: row.city_name, store_name: row.store_name }));
      const sorted = [...order].sort(
        (a, b) => a.city_name.localeCompare(b.city_name) || a.store_name.localeCompare(b.store_name),
      );
      expect(order).toEqual(sorted);
      const cityView = take<{ data: { stores: Array<{ store_name: string }> } }>(await get(cityFm, '/api/v1/views/fm'), 200);
      expect(cityView.data.stores.some((row) => row.store_name === 'MumFm Store')).toBe(false);
      expect(cityView.data.stores.some((row) => row.store_name === 'MineAlpha Layout')).toBe(true);

      expect(take<{ error: { code: string } }>(await get(vendor, '/api/v1/views/vendors'), 403).error.code).toBe('FORBIDDEN_ROLE');
      expect(take<{ ok: boolean }>(await get(proj, '/api/v1/views/vendors'), 200).ok).toBe(true);
      expect(take<{ ok: boolean }>(await get(proj, '/api/v1/views/procurement'), 200).ok).toBe(true);
      expect(
        take<{ error: { code: string } }>(
          await post(procurement, '/api/v1/views/procurement/cause-and-fix', {
            store_id: mine.storeId,
            step_key: '3.B',
            cause_text: 'Rate card slipped',
            owner_user_id: seeded.users.procurement.id,
            fix_by_date: '2026-12-01',
          }),
          403,
        ).error.code,
      ).toBe('FORBIDDEN_ROLE');
      expect(
        take<{ error: { code: string } }>(
          await post(procHead, '/api/v1/views/procurement/cause-and-fix', {
            store_id: mine.storeId,
            step_key: '3.B',
            cause_text: 'Rate card slipped',
            owner_user_id: seeded.users.procurement.id,
            fix_by_date: '2020-01-01',
          }),
          422,
        ).error.code,
      ).toBe('VALIDATION_FAILED');
      expect(
        take<{ data: { note_kind_code: number } }>(
          await post(procHead, '/api/v1/views/procurement/disagreements', {
            store_id: mine.storeId,
            step_key: '3.B',
            attributed_role_code: 9008,
            note_text: 'The late mark on this step is wrong',
          }),
          200,
        ).data.note_kind_code,
      ).toBe(9875);

      const assets = take<{ data: Array<{ asset_tag_code: string; qr_verification_interval_days: number }> }>(
        await get(centralFm, '/api/v1/views/assets'),
        200,
      );
      expect(assets.data.some((row) => row.asset_tag_code === tag && row.qr_verification_interval_days > 0)).toBe(true);
      const assetId = await outer.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.asset WHERE asset_tag_code = $1`,
        [tag],
      );
      const history = take<{ data: { po_number: string | null; warranty_route: string | null } }>(
        await get(cityFm, `/api/v1/views/assets/${assetId.rows[0]?.id}/history`),
        200,
      );
      expect(JSON.stringify(history)).not.toContain('source_file');
      expect(history.data.warranty_route).toBeNull();
      const csv = await get(centralFm, '/api/v1/views/assets/export?format=csv');
      expect(csv.statusCode).toBe(200);
      expect(csv.body).toContain(tag);
      expect(csv.body).toContain("'=HYPERLINK(1)");

      expect(take<{ error: { code: string } }>(await get(vendor, '/api/v1/reports/packs'), 403).error.code).toBe('FORBIDDEN_ROLE');
      const joined = take<{ data: { request_id: string; status_code: number } }>(
        await post(pm, '/api/v1/reports/packs/membership-requests', { action_code: 9879 }),
        200,
      );
      expect(joined.data.status_code).toBe(7810);
      expect(
        take<{ error: { code: string } }>(
          await post(proj, '/api/v1/reports/packs/retry-failed', { cadence_code: 9641, period_key: '2026-11' }),
          409,
        ).error.code,
      ).toBe('GUARD_FAILED');
      await outer.query(
        `INSERT INTO tvastar.job_run (job_name, ok, finished_at, error_text, started_at)
         VALUES ('weekly_mis_pack', false, now(), 'synthetic fail', now())`,
      );
      expect(
        take<{ data: { cadence_code: number } }>(
          await post(toolAdmin, '/api/v1/reports/packs/retry-failed', { cadence_code: 9641, period_key: '2026-11' }),
          200,
        ).data.cadence_code,
      ).toBe(9641);

      const lessons = take<{ data: Array<{ id: string }> }>(await get(proj, '/api/v1/reports/lessons'), 200);
      expect(lessons.data.some((row) => row.id === lesson.rows[0]?.id)).toBe(true);
      expect(
        take<{ data: { comment_id: string } }>(
          await post(pm, `/api/v1/reports/lessons/${lesson.rows[0]?.id}/comments`, { comment_text: 'We will watch this on the next store' }),
          200,
        ).data.comment_id,
      ).toBeTruthy();
      const corrected = take<{ data: { lesson_id: string; replaces_lesson_id: string } }>(
        await post(proj, `/api/v1/reports/lessons/${lesson.rows[0]?.id}/correct`, {
          original_finding_text: 'Corrected finding text',
          element_tag: 'floor',
          reason: 'The captured line was incomplete',
        }),
        200,
      );
      expect(corrected.data.replaces_lesson_id).toBe(lesson.rows[0]?.id);
      const kept = await outer.query<{ original_finding_text: string }>(
        `SELECT original_finding_text FROM tvastar.lesson_learnt WHERE id = $1::bigint`,
        [lesson.rows[0]?.id],
      );
      expect(kept.rows[0]?.original_finding_text).toBe('Original finding stays');
      expect(
        take<{ data: { store_id: string } }>(
          await post(proj, `/api/v1/reports/lessons/stores/${mine.storeId}/finish-review`, {
            lesson_ids: [lesson.rows[0]?.id],
            expected_versions: { [lesson.rows[0]?.id ?? '']: 1 },
          }),
          200,
        ).data.store_id,
      ).toBe(mine.storeId);

      expect(
        take<{ error: { code: string } }>(
          await post(cpo, `/api/v1/insights/disputes/${dispute.rows[0]?.id}/transitions`, {
            to_code: 7620,
            expected_version: 1,
            reason: 'Uphold the recorded clock',
          }),
          403,
        ).error.code,
      ).toBe('FORBIDDEN_ROLE');
      expect(
        take<{ data: { status_code: number } }>(
          await post(proj, `/api/v1/insights/disputes/${dispute.rows[0]?.id}/transitions`, {
            to_code: 7620,
            expected_version: 1,
            reason: 'Uphold the recorded clock',
          }),
          200,
        ).data.status_code,
      ).toBe(7620);
      const auditAfter = await outer.query<{ delta_json: unknown }>(
        `SELECT delta_json FROM tvastar.audit_event WHERE id = $1::bigint`,
        [audit.rows[0]?.id],
      );
      expect(auditAfter.rows[0]?.delta_json).toEqual(audit.rows[0]?.delta_json);

      const assistantSrc = readFileSync(new URL('../../src/modules/assistant/assistant-routes.ts', import.meta.url), 'utf8');
      expect(assistantSrc).not.toContain('@aws-sdk/client-bedrock');
      expect(assistantSrc).not.toContain('@tvastar/ai');
      expect(assistantSrc).not.toContain('uploaded_po_commercial');
      expect(assistantSrc).not.toContain('final_bill');

      const context = take<{ data: { budget_paused: boolean; suggestions: string[] } }>(
        await get(pm, '/api/v1/assistant/context'),
        200,
      );
      expect(context.data.suggestions.length).toBeGreaterThan(0);
      expect(context.data.suggestions.length).toBeLessThanOrEqual(4);

      const asked = await post(pm, '/api/v1/assistant/query', {
        question: 'Why is MineAlpha Layout behind?',
        store_id: mine.storeId,
        input_source: 'typed',
      });
      const askedBody = safeJson(asked) as { data?: { answer_text?: string; citations?: Array<{ record_id?: string }>; prefilled_action?: unknown }; error?: { code: string } };
      expect(JSON.stringify(askedBody)).not.toContain('SecretZed');
      if (!context.data.budget_paused) {
        expect(asked.statusCode).toBe(200);
        expect(askedBody.data?.answer_text).toContain('MineAlpha Layout');
        expect(askedBody.data?.answer_text).not.toContain('SecretZed');
        expect(JSON.stringify(askedBody.data?.citations ?? [])).not.toContain('999999991');
        expect(askedBody.data?.prefilled_action ?? null).toBeNull();
      } else {
        expect(asked.statusCode).toBe(503);
        expect(calls.n).toBe(0);
      }

      const beforeCalls = calls.n;
      const budget = take<{ error: { code: string; message: string; retryable: boolean; details: { ai_fallback: { manual_path_available: boolean; ai_run_id?: string } } } }>(
        await post(pm, '/api/v1/assistant/query', {
          question: 'BUDGET stop this question now',
          input_source: 'typed',
        }),
        503,
      );
      expect(budget.error.code).toBe('AI_BUDGET_EXHAUSTED');
      expect(budget.error.message).toBe(AI_BUDGET_EXHAUSTED_MESSAGE);
      expect(budget.error.retryable).toBe(false);
      expect(budget.error.details.ai_fallback.manual_path_available).toBe(true);
      if (calls.n > beforeCalls) {
        const run = await outer.query<{ status_code: number; error_code: string; feature_kind_code: number }>(
          `SELECT status_code, error_code, feature_kind_code
           FROM tvastar.ai_run
           WHERE id = $1::bigint`,
          [budget.error.details.ai_fallback.ai_run_id],
        );
        expect(Number(run.rows[0]?.status_code)).toBe(8940);
        expect(run.rows[0]?.error_code).toBe('AccessDeniedException');
        expect(Number(run.rows[0]?.feature_kind_code)).toBe(9849);
        const auditBudget = await outer.query<{ n: number }>(
          `SELECT COUNT(*)::int AS n FROM tvastar.audit_event
           WHERE event_type_code = 9978 AND subject_id = $1 AND to_code = 8940`,
          [budget.error.details.ai_fallback.ai_run_id],
        );
        expect(Number(auditBudget.rows[0]?.n)).toBe(1);
      } else {
        expect(budget.error.details.ai_fallback.ai_run_id).toBeTruthy();
      }
    } finally {
      if (app) await app.close();
      await outer.query('ROLLBACK').catch(() => undefined);
      outer.release();
    }
  });
});
