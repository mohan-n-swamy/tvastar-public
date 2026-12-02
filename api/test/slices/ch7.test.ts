// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { registerCh7Routes } from '../../src/modules/ch7/index.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

interface Injected {
  statusCode: number;
  body: string;
  json: () => unknown;
}
type Seeded = Awaited<ReturnType<typeof seedSyntheticUsers>>;
type Obj = Record<string, unknown>;
interface Ok<T = Obj> { data: T }
interface Err { error: { code: string; details?: { blocked_by?: { guard_key: string } } } }

function take<T>(res: Injected, status: number): T {
  const parsed = res.json() as T;
  if (res.statusCode !== status) {
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}`);
  }
  return parsed;
}

function indiaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function plusDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map((part) => Number(part));
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

async function insertFile(
  client: PoolClient,
  input: { label: string; kind: number; camera: boolean; storeId: string; uploadedBy: string },
): Promise<string> {
  const sha = createHash('sha256').update(input.label).digest('hex');
  const res = await client.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       captured_at, gps_lat_e6, gps_lng_e6, gps_accuracy_m, store_id, is_commercial, uploaded_by
     ) VALUES (
       $1, 'image/jpeg', 128, $2, $3::smallint, $4::smallint,
       CASE WHEN $5::boolean THEN now() ELSE NULL END, CASE WHEN $5::boolean THEN 13000000 ELSE NULL END,
       CASE WHEN $5::boolean THEN 77500000 ELSE NULL END, CASE WHEN $5::boolean THEN 5 ELSE NULL END,
       $6::bigint, false, $7::bigint
     ) RETURNING id::text AS id`,
    [sha, `${input.label}.jpg`, input.kind, input.camera ? 9301 : 9302, input.camera, input.storeId, input.uploadedBy],
  );
  const id = res.rows[0]?.id;
  if (id === undefined) throw new Error(`file insert failed for ${input.label}`);
  return id;
}

interface World {
  outer: PoolClient;
  app: FastifyInstance;
  seeded: Seeded;
  tokens: Record<'cityFm' | 'centralFm' | 'storeMgr' | 'pm' | 'projHead' | 'cpo' | 'ceo' | 'opening' | 'vendorSite', string>;
  post: (token: string, url: string, payload: unknown) => Promise<Injected>;
  get: (token: string, url: string) => Promise<Injected>;
  scopeAll: (commercial: boolean) => Promise<void>;
  photo: (storeId: string, kind: number, label: string, camera?: boolean) => Promise<string>;
  q: <T extends Obj>(sql: string, params?: unknown[]) => Promise<T[]>;
}

async function withWorld(label: string, body: (w: World) => Promise<void>): Promise<void> {
  const outer = await rawPool.connect();
  try {
    await outer.query('BEGIN');
    const spPool = createSavepointPoolAdapter(outer);
    const seeded = await seedSyntheticUsers(outer);
    const env = parseApiEnv({
      TVASTAR_ENV: 'test',
      NODE_ENV: 'test',
      TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
      DATABASE_URL: TEST_DB_URL,
      TVASTAR_ENABLE_DEV_AUTH: 'true',
      STORAGE_BACKEND: 'local',
      LOCAL_STORAGE_DIR: '/tmp/tvastar-ch7-unused',
      AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
    });
    const { app } = await buildApiServer({
      env,
      pool: spPool,
      extraRegistrars: [(server, ctx) => registerCh7Routes(server, ctx.moduleDeps)],
    });
    try {
      const login = async (email: string, device: string): Promise<string> => {
        const res = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: { email_ci: email, client_kind_code: 9498, device_id: `${device}-${label}` },
        });
        return take<{ data: { access_token: string } }>(res, 200).data.access_token;
      };
      const u = seeded.users;
      const tokens = {
        cityFm: await login(u.cityFmBlr.emailCi, 'ch7-cityfm'),
        centralFm: await login(u.centralFm.emailCi, 'ch7-cfm'),
        storeMgr: await login(u.storeMgr.emailCi, 'ch7-sm'),
        pm: await login(u.pm.emailCi, 'ch7-pm'),
        projHead: await login(u.projHead.emailCi, 'ch7-ph'),
        cpo: await login(u.cpo.emailCi, 'ch7-cpo'),
        ceo: await login(u.ceo.emailCi, 'ch7-ceo'),
        opening: await login(u.openingTeam.emailCi, 'ch7-open'),
        vendorSite: await login(u.vendorSiteA.emailCi, 'ch7-vs'),
      };
      const world: World = {
        outer,
        app,
        seeded,
        tokens,
        post: (token, url, payload) =>
          app.inject({
            method: 'POST',
            url,
            headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
            payload: payload as never,
          }),
        get: (token, url) => app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } }),
        scopeAll: async (commercial) => {
          await outer.query(
            `SELECT set_config('app.scope_all', 'on', true),
                    set_config('app.commercial_allowed', $2, true),
                    set_config('app.user_id', $1, true),
                    set_config('app.role_codes', '9002', true)`,
            [u.pm.id, commercial ? 'on' : 'off'],
          );
        },
        photo: (storeId, kind, name, camera = true) =>
          insertFile(outer, { label: `ch7-${label}-${name}-${storeId}`, kind, camera, storeId, uploadedBy: u.pm.id }),
        q: async (sql, params = []) => (await outer.query(sql, params)).rows as never,
      };
      await world.scopeAll(true);
      await body(world);
    } finally {
      await app.close();
    }
  } finally {
    await outer.query('ROLLBACK');
    outer.release();
  }
}

async function liveStore(w: World, name: string, clusterId: string | null, stage: 'ch7' | 'ch2' = 'ch7') {
  const pmId = w.seeded.users.pm.id;
  const store = await createStoreAtStage(w.outer, stage, { cityCode: 'BLR', createdBy: pmId, pmUserId: pmId, storeName: name });
  await w.scopeAll(true);
  if (clusterId !== null) {
    await w.outer.query(`UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`, [store.storeId, clusterId]);
  }
  return store;
}

async function seedChecklist(w: World): Promise<string[]> {
  const mv = await w.q<{ id: string }>(
    `INSERT INTO tvastar.master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json, changed_by)
     VALUES (9708, 'fm_30d', (SELECT COALESCE(MAX(version_no), 0) + 1 FROM tvastar.master_version WHERE kind_code = 9708 AND sub_key = 'fm_30d'),
             9013, now() + interval '3 years', 'ch7_test', '{}'::jsonb, $1::bigint)
     RETURNING id::text AS id`,
    [w.seeded.users.pm.id],
  );
  const tpl = await w.q<{ id: string }>(
    `INSERT INTO tvastar.checklist_template (master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first)
     VALUES ($1::bigint, 'fm_30d', 9501, 9013, '7.A', true) RETURNING id::text AS id`,
    [mv[0]?.id],
  );
  const ids: string[] = [];
  const specs: Array<[string, boolean, boolean]> = [['FM-01', true, false], ['FM-02', true, false], ['FM-03', false, true]];
  for (const [idx, [code, requiresPhoto, na]] of specs.entries()) {
    const item = await w.q<{ id: string }>(
      `INSERT INTO tvastar.checklist_template_item (checklist_template_id, item_code, section, prompt, severity_code, requires_photo, na_allowed, sort_order)
       VALUES ($1::bigint, $2, 'Safety', $3, 9512, $4, $5, $6::int) RETURNING id::text AS id`,
      [tpl[0]?.id, code, `Check ${code}`, requiresPhoto, na, idx + 1],
    );
    ids.push(item[0]?.id ?? '');
  }
  return ids;
}

async function insertVisit(w: World, storeId: string, no: number, dueOn: string): Promise<string> {
  const r = await w.q<{ id: string }>(
    `INSERT INTO tvastar.fm_visit (store_id, visit_no, due_on, status_code) VALUES ($1::bigint, $2::int, $3::date, 7001) RETURNING id::text AS id`,
    [storeId, no, dueOn],
  );
  return r[0]?.id ?? '';
}

async function insertEvent(w: World, storeId: string, kind: number, no: number): Promise<string> {
  const r = await w.q<{ id: string }>(
    `INSERT INTO tvastar.upkeep_event (store_id, event_kind_code, occurrence_no, due_on) VALUES ($1::bigint, $2::smallint, $3::int, $4::date) RETURNING id::text AS id`,
    [storeId, kind, no, indiaToday()],
  );
  return r[0]?.id ?? '';
}

let rawPool: Pool;

describe('Chapter 7 live upkeep slice (011)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'runs visit 4102 -> action 7101 -> Cluster SM confirm 7105 -> Central FM accept 7102, with delegation, decline, conflict, and 9025 refusal',
    async () => {
      await withWorld('visit', async (w) => {
        const { users, clusters } = w.seeded;
        const store = await liveStore(w, 'Ch7 Visit Store', clusters.blrEast);
        const bare = await liveStore(w, 'Ch7 No-SM Store', clusters.blrSouth);
        const items = await seedChecklist(w);
        await w.outer.query(
          `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by) VALUES ($1::bigint, $2::bigint, 9021, $3::bigint)`,
          [users.vendorSiteA.id, store.storeId, users.pm.id],
        );
        const today = indiaToday();
        const visitId = await insertVisit(w, store.storeId, 1, plusDays(today, 3));
        const base = `/api/v1/stores/${store.storeId}`;
        const camera = (name: string) => w.photo(store.storeId, 9362, name);
        const [p1, p2] = [await camera('p1'), await camera('p2')];
        const gallery = await w.photo(store.storeId, 9362, 'gallery', false);
        const answers = (second: number) => [
          { template_item_id: items[0], result_code: 4101, photo_file_id: p1 },
          { template_item_id: items[1], result_code: second, photo_file_id: p2, remark: 'Extinguisher expired' },
          { template_item_id: items[2], result_code: 4103 },
        ];

        // DM-W437: opening_team refused on every Ch 7 write route.
        const opened = take<Err>(await w.post(w.tokens.opening, `${base}/visits/${visitId}/submit`, { answers: answers(4102) }), 403);
        expect(opened.error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.opening, `${base}/modifications`, { kind_code: 9631, title: 'x', justification: 'y' }), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await w.post(w.tokens.opening, `${base}/service-reminders/1/mark-done`, { service_date: today }), 403).error.code).toBe('FORBIDDEN_ROLE');

        // Camera-first (DM-W309 / DM-W18)
        const noPhoto = answers(4102);
        delete (noPhoto[1] as Obj)['photo_file_id'];
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { answers: noPhoto }), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        const viaGallery = answers(4102);
        (viaGallery[1] as Obj)['photo_file_id'] = gallery;
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { answers: viaGallery }), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { expected_version: 99, answers: answers(4102) }), 409).error.code).toBe('VERSION_CONFLICT');
        // Store Manager without delegation cannot submit.
        expect(take<Err>(await w.post(w.tokens.storeMgr, `${base}/visits/${visitId}/submit`, { answers: answers(4102) }), 403).error.code).toBe('FORBIDDEN_SCOPE');

        // Submit: 7001 -> 7002 and a 7-calendar-day action item for the 4102 answer.
        const submitted = take<Ok<{ outcome: string; action_item_ids: string[]; visit: { status_code: number } }>>(
          await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { answers: answers(4102) }), 200).data;
        expect(submitted.outcome).toBe('submitted');
        expect(submitted.visit.status_code).toBe(7002);
        expect(submitted.action_item_ids).toHaveLength(1);
        const actionId = submitted.action_item_ids[0] ?? '';
        const action = await w.q<{ status_code: number; due_on: string; raised_by: string }>(
          `SELECT status_code, due_on::text AS due_on, raised_by::text AS raised_by FROM tvastar.fm_action_item WHERE id = $1::bigint`, [actionId]);
        expect(action[0]).toMatchObject({ status_code: 7101, due_on: plusDays(today, 7) });

        // Dual submission: identical merges, different set is preserved as a conflict (G-ch7-25).
        const merged = take<Ok<{ outcome: string }>>(await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { answers: answers(4102) }), 200);
        expect(merged.data.outcome).toBe('auto_merged');
        const conflicted = take<Ok<{ outcome: string; conflict_id: string; visit: { has_unresolved_conflict: boolean } }>>(
          await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/submit`, { answers: answers(4101) }), 200).data;
        expect(conflicted.outcome).toBe('conflict');
        expect(conflicted.visit.has_unresolved_conflict).toBe(true);
        const resolved = take<Ok<{ has_unresolved_conflict: boolean }>>(
          await w.post(w.tokens.cityFm, `${base}/visits/${visitId}/conflicts/${conflicted.conflict_id}/resolve`, { choice: 'keep_existing', resolution_note: 'phone clocks drifted' }), 200);
        expect(resolved.data.has_unresolved_conflict).toBe(false);

        // 7.B: Central FM names executor with promised time (DM-W189), standing default (DM-W48).
        const def = take<Ok<{ id: string }>>(await w.post(w.tokens.centralFm, '/api/v1/fm/action-defaults', { city_id: null, default_executor_role_code: 9021 }), 201);
        expect(def.data.id).toBeTruthy();
        const named = take<Ok<{ assigned_to_user_id: string; promised_visit_at: string }>>(
          await w.post(w.tokens.centralFm, `${base}/actions/${actionId}/executor`, {
            assigned_to_user_id: users.vendorSiteA.id, promised_visit_at: new Date(Date.now() + 86_400_000).toISOString(),
          }), 200).data;
        expect(named.assigned_to_user_id).toBe(users.vendorSiteA.id);
        expect(named.promised_visit_at).toBeTruthy();
        const proofFile = await w.photo(store.storeId, 9363, 'repair');
        const galleryProof = await w.photo(store.storeId, 9363, 'repair-gallery', false);
        expect(take<Err>(await w.post(w.tokens.vendorSite, `${base}/actions/${actionId}/proof`, { photo_file_id: galleryProof }), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        const proof = take<Ok<{ status_code: number; version: number }>>(await w.post(w.tokens.vendorSite, `${base}/actions/${actionId}/proof`, { photo_file_id: proofFile }), 200).data;
        expect(proof.status_code).toBe(7103);
        // Central FM cannot skip the Store Manager while the cluster Store Manager (9014) covers the store.
        expect(take<Err>(await w.post(w.tokens.centralFm, `${base}/actions/${actionId}/accept`, {}), 409).error.code).toBe('GUARD_FAILED');
        const confirmed = take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `${base}/actions/${actionId}/confirm`, { expected_version: proof.version }), 200).data;
        expect(confirmed.status_code).toBe(7105);
        const accepted = take<Ok<{ status_code: number; closed_by: string }>>(await w.post(w.tokens.centralFm, `${base}/actions/${actionId}/accept`, {}), 200).data;
        expect(accepted).toMatchObject({ status_code: 7102, closed_by: users.centralFm.id });
        // Reopen keeps original due_on (DM-W190).
        const reopened = take<Ok<{ status_code: number; due_on: string; reopen_count: number }>>(
          await w.post(w.tokens.storeMgr, `${base}/actions/${actionId}/reopen`, { reason: 'leaks again' }), 200).data;
        expect(reopened).toMatchObject({ status_code: 7104, due_on: plusDays(today, 7), reopen_count: 1 });

        // 2-return escalation on Central FM return (H4).
        const spawnAt7105 = async (storeId: string, returns = 0): Promise<string> => (await w.q<{ id: string }>(
          `INSERT INTO tvastar.fm_action_item (store_id, title, description, severity_code, status_code, due_on, raised_by, sm_confirmed_by, sm_confirmed_at, return_count)
           VALUES ($1::bigint, 'a', 'b', 9513, 7105, $2::date, $3::bigint, $4::bigint, now(), $5::int) RETURNING id::text AS id`,
          [storeId, plusDays(today, 7), users.pm.id, users.storeMgr.id, returns]))[0]?.id ?? '';
        const returning = await spawnAt7105(store.storeId, 1);
        const returned = take<Ok<{ status_code: number; return_count: number; sm_escalated_at: string | null }>>(
          await w.post(w.tokens.centralFm, `${base}/actions/${returning}/return`, { reason: 'still broken' }), 200).data;
        expect(returned.status_code).toBe(7101);
        expect(returned.return_count).toBe(2);
        expect(returned.sm_escalated_at).toBeTruthy();

        // Batch accept (7105 -> 7102) and 0-coverage fallback (7103 -> 7102).
        const batchA = await spawnAt7105(store.storeId);
        const batchB = await spawnAt7105(store.storeId);
        const batch = take<Ok<{ accepted_count: number }>>(
          await w.post(w.tokens.centralFm, '/api/v1/fm/actions/accept', { items: [{ action_id: batchA }, { action_id: batchB }] }), 200).data;
        expect(batch.accepted_count).toBe(2);
        const orphan = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.fm_action_item (store_id, title, description, severity_code, status_code, due_on, raised_by)
           VALUES ($1::bigint, 'a', 'b', 9513, 7103, $2::date, $3::bigint) RETURNING id::text AS id`,
          [bare.storeId, plusDays(today, 7), users.pm.id]))[0]?.id ?? '';
        const fallback = take<Ok<{ status_code: number }>>(await w.post(w.tokens.centralFm, `/api/v1/stores/${bare.storeId}/actions/${orphan}/accept`, {}), 200).data;
        expect(fallback.status_code).toBe(7102);

        // Delegation (DM-W460) -> Store Manager decline before due_on (7001 -> 7004) -> City FM reschedule (7004 -> 7001).
        const visit2 = await insertVisit(w, store.storeId, 2, plusDays(today, 2));
        const notCovered = take<Err>(await w.post(w.tokens.cityFm, `${base}/visits/${visit2}/delegate`, { store_mgr_user_id: users.cityHeadBlr.id, scope_code: 9593 }), 409);
        expect(notCovered.error.code).toBe('GUARD_FAILED');
        take<Ok>(await w.post(w.tokens.cityFm, `${base}/visits/${visit2}/delegate`, { store_mgr_user_id: users.storeMgr.id, scope_code: 9593 }), 201);
        const declined = take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `${base}/visits/${visit2}/decline`, { decline_reason: 'on leave' }), 200).data;
        expect(declined.status_code).toBe(7004);
        const revoked = await w.q<{ revoke_reason_code: number }>(`SELECT revoke_reason_code FROM tvastar.fm_visit_delegation WHERE fm_visit_id = $1::bigint`, [visit2]);
        expect(revoked[0]?.revoke_reason_code).toBe(9597);
        const back = take<Ok<{ status_code: number; due_on: string }>>(
          await w.post(w.tokens.cityFm, `${base}/visits/${visit2}/reschedule`, { scheduled_for_at: new Date(Date.now() + 3_600_000).toISOString() }), 200).data;
        expect(back).toMatchObject({ status_code: 7001, due_on: plusDays(today, 2) });
        take<Ok>(await w.post(w.tokens.cityFm, `${base}/visits/${visit2}/delegate`, { store_mgr_user_id: users.storeMgr.id, scope_code: 9594 }), 201);
        const late = await insertVisit(w, store.storeId, 3, plusDays(today, -1));
        expect(take<Err>(await w.post(w.tokens.storeMgr, `${base}/visits/${late}/decline`, { decline_reason: 'too late' }), 409).error.code).toBe('GUARD_FAILED');

        // Closed (1009) store -> 409 GUARD_FAILED.
        await w.outer.query(`UPDATE tvastar.store SET status_code = 1009, cancel_or_close_reason = 'test close' WHERE id = $1::bigint`, [bare.storeId]);
        const closed = take<Err>(await w.post(w.tokens.cityFm, `/api/v1/stores/${bare.storeId}/modifications`, { kind_code: 9631, title: 't', justification: 'j' }), 409);
        expect(closed.error.code).toBe('GUARD_FAILED');
      });
    },
    120_000,
  );

  it(
    'completes upkeep events, spawns an action on 9615, and keeps 7.F reminders at 7201 with audit 9968',
    async () => {
      await withWorld('upkeep', async (w) => {
        const store = await liveStore(w, 'Ch7 Upkeep Store', w.seeded.clusters.blrEast);
        const today = indiaToday();
        const base = `/api/v1/stores/${store.storeId}`;
        const clean = await insertEvent(w, store.storeId, 9610, 1);
        const paint = await insertEvent(w, store.storeId, 9620, 1);
        const pest = await insertEvent(w, store.storeId, 9635, 1);
        const link = (eventId: string, fileId: string, slot: number, token = w.tokens.cityFm) =>
          w.post(token, `${base}/upkeep-events/${eventId}/photos`, { file_id: fileId, photo_slot_code: slot });
        const done = (eventId: string, extra: Obj = {}) =>
          w.post(w.tokens.cityFm, `${base}/upkeep-events/${eventId}/transitions`, { to_code: 7202, ...extra });

        expect(take<Err>(await link(clean, await w.photo(store.storeId, 9364, 'o'), 9381, w.tokens.opening), 403).error.code).toBe('FORBIDDEN_ROLE');
        expect(take<Err>(await done(clean), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        expect(take<Err>(await link(clean, await w.photo(store.storeId, 9364, 'g', false), 9381), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        take<Ok>(await link(clean, await w.photo(store.storeId, 9364, 'before'), 9381), 201);
        expect(take<Err>(await done(clean), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        take<Ok>(await link(clean, await w.photo(store.storeId, 9364, 'after'), 9382), 201);
        const cleaned = take<Ok<{ event: { status_code: number; completed_on: string } }>>(await done(clean), 200).data;
        expect(cleaned.event).toMatchObject({ status_code: 7202, completed_on: today });

        // 9635 needs Central FM booking first.
        take<Ok>(await link(pest, await w.photo(store.storeId, 9364, 'pest'), 9384), 201);
        expect(take<Err>(await done(pest), 409).error.code).toBe('GUARD_FAILED');
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/upkeep-events/${pest}/book`, { opt_in_booked: true }), 403).error.code).toBe('FORBIDDEN_ROLE');
        const booked = take<Ok<{ opt_in_booked: boolean }>>(await w.post(w.tokens.centralFm, `${base}/upkeep-events/${pest}/book`, { opt_in_booked: true }), 200).data;
        expect(booked.opt_in_booked).toBe(true);
        expect(take<Ok<{ event: { status_code: number } }>>(await done(pest), 200).data.event.status_code).toBe(7202);

        // 7.D paint: 9615 Repaint needed spawns a 7-calendar-day 7.B action item.
        take<Ok>(await link(paint, await w.photo(store.storeId, 9364, 'paint'), 9383), 201);
        expect(take<Err>(await done(paint), 422).error.code).toBe('VALIDATION_FAILED');
        const painted = take<Ok<{ event: { paint_choice_code: number }; action_item_id: string }>>(await done(paint, { paint_choice_code: 9615 }), 200).data;
        expect(painted.event.paint_choice_code).toBe(9615);
        const spawned = await w.q<{ status_code: number; due_on: string; upkeep_event_id: string }>(
          `SELECT status_code, due_on::text AS due_on, upkeep_event_id::text AS upkeep_event_id FROM tvastar.fm_action_item WHERE id = $1::bigint`, [painted.action_item_id]);
        expect(spawned[0]).toMatchObject({ status_code: 7101, due_on: plusDays(today, 7), upkeep_event_id: paint });

        // 7.F: rolling, online-only, non-transition command; status stays 7201 and audit is 9968 with NULL codes.
        const reminder = (await w.q<{ id: string }>(
          `INSERT INTO tvastar.upkeep_reminder (store_id, service_kind_code, interval_days, next_due_on, status_code)
           VALUES ($1::bigint, 9640, 90, $2::date, 7201) RETURNING id::text AS id`, [store.storeId, plusDays(today, -5)]))[0]?.id ?? '';
        const svc = `${base}/service-reminders/${reminder}/mark-done`;
        expect(take<Err>(await w.post(w.tokens.cityFm, svc, { service_date: plusDays(today, 2) }), 422).error.code).toBe('VALIDATION_FAILED');
        const first = take<Ok<{ status_code: number; next_due_on: string; days_late: number; version: number }>>(
          await w.post(w.tokens.cityFm, svc, { service_date: plusDays(today, -2) }), 200).data;
        expect(first).toMatchObject({ status_code: 7201, next_due_on: plusDays(today, 90), days_late: 3 });
        const row = await w.q<{ status_code: number; next_due_on: string; last_serviced_on: string }>(
          `SELECT status_code, next_due_on::text AS next_due_on, last_serviced_on::text AS last_serviced_on FROM tvastar.upkeep_reminder WHERE id = $1::bigint`, [reminder]);
        expect(row[0]).toMatchObject({ status_code: 7201, next_due_on: plusDays(today, 90), last_serviced_on: plusDays(today, -2) });
        take<Ok>(await w.post(w.tokens.centralFm, svc, { service_date: today }), 200);
        const log = await w.q<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.upkeep_reminder_completion WHERE upkeep_reminder_id = $1::bigint`, [reminder]);
        expect(log[0]?.n).toBe(2);
        const audit = await w.q<{ event_type_code: number; from_code: number | null; to_code: number | null }>(
          `SELECT event_type_code, from_code, to_code FROM tvastar.audit_event WHERE subject_table = 'upkeep_reminder' AND subject_id = $1 ORDER BY id`, [reminder]);
        expect(audit).toHaveLength(2);
        for (const a of audit) expect(a).toMatchObject({ event_type_code: 9968, from_code: null, to_code: null });
      });
    },
    120_000,
  );

  it(
    'runs asset modifications: H16 request, hidden estimate (RLS), CPO vs CPO+CEO, reauth, execution, withdraw and cancellation',
    async () => {
      await withWorld('mod', async (w) => {
        const { users, clusters } = w.seeded;
        const store = await liveStore(w, 'Ch7 Mod Store', clusters.blrEast);
        const historical = await liveStore(w, 'Ch7 Historical Store', null, 'ch2');
        await w.outer.query(`UPDATE tvastar.store SET is_historical_import = true, go_live_date = NULL WHERE id = $1::bigint`, [historical.storeId]);
        const base = `/api/v1/stores/${store.storeId}/modifications`;
        const request = async (token: string, storeId = store.storeId, title = 'Add counter') =>
          take<Ok<{ id: string; status_code: number; version: number }>>(
            await w.post(token, `/api/v1/stores/${storeId}/modifications`, { kind_code: 9631, title, justification: 'Needed for flow' }), 201).data;

        // H16: a historical store with go_live_date IS NULL still accepts a modification (0 -> 7310).
        const hist = await request(w.tokens.cityFm, historical.storeId);
        expect(hist.status_code).toBe(7310);
        // ... while a pre-live store (no go-live record, not historical) is refused.
        const preLive = await liveStore(w, 'Ch7 Pre-live', null, 'ch2');
        expect(take<Err>(await w.post(w.tokens.cityFm, `/api/v1/stores/${preLive.storeId}/modifications`, { kind_code: 9631, title: 't', justification: 'j' }), 409).error.code).toBe('GUARD_FAILED');

        const small = await request(w.tokens.storeMgr);
        const big = await request(w.tokens.cityFm, store.storeId, 'Rebuild frontage');
        expect(small.status_code).toBe(7310);
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/${small.id}/estimate`, { pre_tax_amount_paise: 100 }), 403).error.code).toBe('FORBIDDEN_ROLE');

        // PM estimate 7310 -> 7320: < 12L -> [9016]; >= 12L -> [9016, 9017]
        const est = (id: string, paise: number) => w.post(w.tokens.pm, `${base}/${id}/estimate`, { pre_tax_amount_paise: paise, tax_paise: Math.floor(paise / 10) });
        const smallEst = take<Ok<{ status_code: number; estimate: { pre_tax_amount_paise: number; approver_sequence_codes: number[] } }>>(await est(small.id, 50_000_000), 200).data;
        expect(smallEst.status_code).toBe(7320);
        expect(smallEst.estimate).toMatchObject({ pre_tax_amount_paise: 50_000_000, approver_sequence_codes: [9016] });
        const bigEst = take<Ok<{ estimate: { approver_sequence_codes: number[] } }>>(await est(big.id, 130_000_000), 200).data;
        expect(bigEst.estimate.approver_sequence_codes).toEqual([9016, 9017]);

        // DM-W307: estimate paise hidden from 9012 / 9013 / 9014 (API) and by RLS at the table.
        for (const token of [w.tokens.cityFm, w.tokens.centralFm, w.tokens.storeMgr]) {
          const view = take<Ok<{ estimate: unknown; current_estimate_version_no: number }>>(await w.get(token, `${base}/${small.id}`), 200).data;
          expect(view.estimate).toBeNull();
          expect(view.current_estimate_version_no).toBe(1);
        }
        const seen = take<Ok<{ estimate: { pre_tax_amount_paise: number } }>>(await w.get(w.tokens.pm, `${base}/${small.id}`), 200).data;
        expect(seen.estimate.pre_tax_amount_paise).toBe(50_000_000);
        await w.scopeAll(false);
        const hidden = await w.q<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.asset_modification_estimate`);
        expect(hidden[0]?.n).toBe(0);
        await w.scopeAll(true);
        const shown = await w.q<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.asset_modification_estimate`);
        expect(shown[0]?.n).toBeGreaterThanOrEqual(2);

        // Cost decision needs re-auth within 15 minutes (13 §5.3).
        await w.outer.query(`UPDATE tvastar.auth_session SET reauth_at = now() - interval '1 hour' WHERE user_id = $1::bigint`, [users.cpo.id]);
        expect(take<Err>(await w.post(w.tokens.cpo, `${base}/${small.id}/cost-decision`, { decision: 'approve' }), 401).error.code).toBe('AUTH_REQUIRED');
        await w.outer.query(`UPDATE tvastar.auth_session SET reauth_at = now() WHERE user_id = $1::bigint`, [users.cpo.id]);

        // < 12L: CPO alone + Project Head scope -> 7340.
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/${small.id}/cost-decision`, { decision: 'approve' }), 403).error.code).toBe('FORBIDDEN_ROLE');
        take<Ok<{ status_code: number }>>(await w.post(w.tokens.cpo, `${base}/${small.id}/cost-decision`, { decision: 'approve' }), 200);
        const smallApproved = take<Ok<{ status_code: number }>>(await w.post(w.tokens.projHead, `${base}/${small.id}/scope-decision`, { decision: 'approve' }), 200).data;
        expect(smallApproved.status_code).toBe(7340);

        // >= 12L: CEO cannot jump the CPO; both approve, then scope.
        await w.outer.query(`UPDATE tvastar.auth_session SET reauth_at = now() WHERE user_id = $1::bigint`, [users.ceo.id]);
        expect(take<Err>(await w.post(w.tokens.ceo, `${base}/${big.id}/cost-decision`, { decision: 'approve' }), 409).error.code).toBe('GUARD_FAILED');
        take<Ok>(await w.post(w.tokens.cpo, `${base}/${big.id}/cost-decision`, { decision: 'approve' }), 200);
        take<Ok>(await w.post(w.tokens.ceo, `${base}/${big.id}/cost-decision`, { decision: 'approve' }), 200);
        expect(take<Ok<{ status_code: number }>>(await w.get(w.tokens.pm, `${base}/${big.id}`), 200).data.status_code).toBe(7320);
        expect(take<Ok<{ status_code: number }>>(await w.post(w.tokens.projHead, `${base}/${big.id}/scope-decision`, { decision: 'approve' }), 200).data.status_code).toBe(7340);

        // Execution: proof alone -> 7350, outcome later -> 7360; Central FM returns deficient work -> 7340.
        const proof = await w.photo(store.storeId, 9366, 'mod-proof');
        const galleryProof = await w.photo(store.storeId, 9366, 'mod-gallery', false);
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/${big.id}/execution`, { proof_file_id: galleryProof }), 422).error.code).toBe('CAMERA_PROOF_REQUIRED');
        const partial = take<Ok<{ status_code: number }>>(await w.post(w.tokens.cityFm, `${base}/${big.id}/execution`, { proof_file_id: proof }), 200).data;
        expect(partial.status_code).toBe(7350);
        const finished = take<Ok<{ status_code: number }>>(await w.post(w.tokens.cityFm, `${base}/${big.id}/execution`, { asset_outcome_code: 9687 }), 200).data;
        expect(finished.status_code).toBe(7360);
        const returnedExec = take<Ok<{ status_code: number; completed_at: string | null }>>(
          await w.post(w.tokens.centralFm, `${base}/${big.id}/return-execution`, { reason: 'photo unclear' }), 200).data;
        expect(returnedExec).toMatchObject({ status_code: 7340, completed_at: null });
        const oneShot = take<Ok<{ status_code: number }>>(
          await w.post(w.tokens.cityFm, `${base}/${small.id}/execution`, { proof_file_id: await w.photo(store.storeId, 9366, 'mod-proof-2'), asset_outcome_code: 9687 }), 200).data;
        expect(oneShot.status_code).toBe(7360);

        // Revision return -> 7330 -> answered -> 7320; then cancellation with commitments (7320 -> 7380 -> 7390).
        const third = await request(w.tokens.storeMgr, store.storeId, 'Move shelf');
        take<Ok>(await est(third.id, 20_000_000), 200);
        const returned = take<Ok<{ status_code: number; revision_points: Array<{ id: string }> }>>(
          await w.post(w.tokens.projHead, `${base}/${third.id}/scope-decision`, { decision: 'return', point_text: 'Show fire exit clearance' }), 200).data;
        expect(returned.status_code).toBe(7330);
        const point = returned.revision_points[0]?.id ?? '';
        const answered = take<Ok<{ all_answered: boolean; modification: { status_code: number } }>>(
          await w.post(w.tokens.storeMgr, `${base}/${third.id}/answers`, { replies: [{ revision_point_id: point, reply_text: 'Clearance is 1.2 m' }] }), 200).data;
        expect(answered).toMatchObject({ all_answered: true, modification: { status_code: 7320 } });
        const pending = take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `${base}/${third.id}/request-cancellation`, { reason: 'PO already raised' }), 200).data;
        expect(pending.status_code).toBe(7380);
        expect(take<Err>(await w.post(w.tokens.cityFm, `${base}/${third.id}/cancellation-decision`, { decision: 'approve' }), 403).error.code).toBe('FORBIDDEN_ROLE');
        const cancelled = take<Ok<{ status_code: number }>>(await w.post(w.tokens.projHead, `${base}/${third.id}/cancellation-decision`, { decision: 'approve' }), 200).data;
        expect(cancelled.status_code).toBe(7390);

        // Direct withdraw only with zero commitment (7310 -> 7370).
        const fourth = await request(w.tokens.storeMgr, store.storeId, 'Extra sign');
        expect(take<Err>(await w.post(w.tokens.storeMgr, `${base}/${fourth.id}/withdraw`, { reason: 'x', no_commitment_confirmed: true, has_po_or_payment: true }), 409).error.code).toBe('GUARD_FAILED');
        const withdrawn = take<Ok<{ status_code: number }>>(await w.post(w.tokens.storeMgr, `${base}/${fourth.id}/withdraw`, { reason: 'not needed', no_commitment_confirmed: true }), 200).data;
        expect(withdrawn.status_code).toBe(7370);
      });
    },
    120_000,
  );
});
