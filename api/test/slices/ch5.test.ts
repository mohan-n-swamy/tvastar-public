// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { buildApiServer } from '../../src/server.js';
import { registerCh5Routes } from '../../src/modules/ch5/ch5-routes.js';
import { createSavepointPoolAdapter, seedSyntheticUsers, type SeededTestUsers } from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ?? 'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const NOW = new Date('2026-11-28T16:35:00.000Z'); // 2026-11-28 22:05 IST
const TODAY_IST = '2026-11-28';

interface Injected {
  statusCode: number;
  json: () => unknown;
}

const serverErrors: unknown[] = [];

function take<T>(res: Injected, status: number): T {
  const parsed = res.json();
  if (res.statusCode !== status) {
    const last = serverErrors.at(-1);
    const detail = res.statusCode >= 500 && last instanceof Error ? ` | ${last.stack ?? last.message}` : '';
    throw new Error(`expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(parsed)}${detail}`);
  }
  return parsed as T;
}

function sha(label: string): string {
  return createHash('sha256').update(label).digest('hex');
}

type Obj = Record<string, unknown>;

interface Harness {
  readonly outer: PoolClient;
  readonly storeId: string;
  readonly seeded: SeededTestUsers;
  readonly tokens: Record<string, string>;
  readonly internal: () => Promise<void>;
  readonly sql: <T extends Obj>(text: string, params?: unknown[]) => Promise<T[]>;
  readonly get: (token: string, url: string, status?: number) => Promise<Obj>;
  readonly rawStatus: (token: string, url: string) => Promise<number>;
  readonly send: (method: 'POST' | 'PATCH', token: string, url: string, payload: unknown, status?: number) => Promise<Obj>;
  readonly file: (label: string, opts?: { camera?: boolean; mime?: string; kind?: number; size?: number }) => Promise<string>;
  readonly itemIds: Record<string, string>;
  readonly renderId: string;
}

let rawPool: Pool;

async function bootstrap(outer: PoolClient): Promise<Harness> {
  await outer.query('BEGIN');
  const spPool = createSavepointPoolAdapter(outer);
  const seeded = await seedSyntheticUsers(outer);
  const u = seeded.users;
  const staged = await createStoreAtStage(outer, 'ch5', {
    cityCode: 'BLR',
    createdBy: u.hunting.id,
    pmUserId: u.pm.id,
    storeName: 'Ch5 Handover Store',
    vendorUserId: u.vendorA.id,
  });
  const storeId = staged.storeId;
  const internal = async (): Promise<void> => {
    await outer.query(
      `SELECT set_config('app.scope_all', 'on', true), set_config('app.commercial_allowed', 'on', true),
              set_config('app.settings_keeper', 'on', true), set_config('app.vendor_company_id', '', true),
              set_config('app.user_id', $1, true), set_config('app.role_codes', '9002', true)`,
      [u.pm.id],
    );
  };
  const sql = async <T extends Obj>(text: string, params: unknown[] = []): Promise<T[]> => {
    await internal();
    return (await outer.query(text, params)).rows as T[];
  };
  for (const [user, role] of [
    [u.vendorA, 9019],
    [u.retailRep, 9007],
    [u.openingTeam, 9025],
    [u.storeMgr, 9014],
  ] as const) {
    await sql(
      `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint)`,
      [user.id, storeId, role, u.pm.id],
    );
  }

  const env = parseApiEnv({
    TVASTAR_ENV: 'test',
    NODE_ENV: 'test',
    TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
    DATABASE_URL: TEST_DB_URL,
    TVASTAR_ENABLE_DEV_AUTH: 'true',
    STORAGE_BACKEND: 'local',
    LOCAL_STORAGE_DIR: '/tmp/tvastar-ch5-test',
    AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
  });
  const { app } = await buildApiServer({
    env,
    pool: spPool,
    extraRegistrars: [
      (server, ctx) => {
        server.addHook('onError', async (_req, _reply, err) => {
          serverErrors.push(err);
        });
        registerCh5Routes(server, ctx.moduleDeps);
      },
    ],
    now: () => NOW,
  });
  harnessApps.push(app);

  const tokens: Record<string, string> = {};
  const logins: Record<string, { emailCi: string }> = {
    pm: u.pm,
    cityFm: u.cityFmBlr,
    retailRep: u.retailRep,
    projHead: u.projHead,
    cpo: u.cpo,
    retailCoord: u.retailCoord,
    cityHead: u.cityHeadBlr,
    compliance: u.compliance,
    centralFm: u.centralFm,
    vendorA: u.vendorA,
    openingTeam: u.openingTeam,
    storeMgr: u.storeMgr,
  };
  for (const [name, user] of Object.entries(logins)) {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/dev/login-as',
      payload: { email_ci: user.emailCi, client_kind_code: 9498, device_id: `device-ch5-${name}` },
    });
    tokens[name] = take<{ data: { access_token: string } }>(res, 200).data.access_token;
  }

  const get = async (token: string, url: string, status = 200): Promise<Obj> =>
    take<Obj>(await app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } }), status);
  const rawStatus = async (token: string, url: string): Promise<number> =>
    (await app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } })).statusCode;
  const send = async (
    method: 'POST' | 'PATCH',
    token: string,
    url: string,
    payload: unknown,
    status = 200,
  ): Promise<Obj> =>
    take<Obj>(
      await app.inject({ method, url, headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() }, payload }),
      status,
    );
  const file = async (
    label: string,
    opts: { camera?: boolean; mime?: string; kind?: number; size?: number } = {},
  ): Promise<string> => {
    const camera = opts.camera !== false;
    const rows = await sql<{ id: string }>(
      `INSERT INTO tvastar.file_blob (id, sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
                                      captured_at, gps_lat_e6, gps_lng_e6, store_id, is_commercial, uploaded_by)
       VALUES ($1::uuid, $2, $3, $4::bigint, $5, $6::smallint, $7::smallint, $8::timestamptz, $9::integer, $10::integer, $11::bigint, false, $12::bigint)
       RETURNING id::text AS id`,
      [
        generateUuidV7(),
        sha(`${label}-${storeId}`),
        opts.mime ?? 'image/jpeg',
        opts.size ?? 4096,
        `${label}`,
        opts.kind ?? 9351,
        camera ? 9301 : 9302,
        camera ? NOW.toISOString() : null,
        camera ? 12971599 : null,
        camera ? 77594563 : null,
        storeId,
        u.pm.id,
      ],
    );
    const id = rows[0]?.id;
    if (!id) throw new Error(`file ${label} was not inserted`);
    return id;
  };

  // Versioned Settings checklists (append-only tables): admin 3 items / 2 zones, retail 2 items, Section K 2 items.
  const itemIds: Record<string, string> = {};
  const makeTemplate = async (
    key: string,
    owner: number,
    items: { code: string; zone: string | null; critical?: boolean; photo?: boolean; na?: boolean; extra?: Obj }[],
  ): Promise<void> => {
    const mv = await sql<{ id: string }>(
      `INSERT INTO tvastar.master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
       VALUES (9708, $1, 1, 9013, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Ch5 test checklist') RETURNING id::text AS id`,
      [`ch5-${key}-${storeId}`],
    );
    const tpl = await sql<{ id: string }>(
      `INSERT INTO tvastar.checklist_template (master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first)
       VALUES ($1::bigint, $2, 9501, $3::smallint, $4, $5::boolean) RETURNING id::text AS id`,
      [mv[0]?.id, key, owner, key === 'section_k' ? '5.7' : '5.x', key !== 'section_k'],
    );
    let sort = 1;
    for (const it of items) {
      const row = await sql<{ id: string }>(
        `INSERT INTO tvastar.checklist_template_item
           (checklist_template_id, item_code, section, zone, prompt, is_critical, requires_photo, na_allowed, extra_fields_json, sort_order)
         VALUES ($1::bigint, $2, 'Handover', $3, $4, $5::boolean, $6::boolean, $7::boolean, $8::jsonb, $9::integer) RETURNING id::text AS id`,
        [tpl[0]?.id, it.code, it.zone, `Check ${it.code}`, it.critical === true, it.photo === true, it.na === true, JSON.stringify(it.extra ?? {}), sort],
      );
      sort += 1;
      itemIds[it.code] = row[0]?.id ?? '';
    }
  };
  await makeTemplate('takeover_admin', 9013, [
    { code: 'A1', zone: 'Entrance', extra: { vendor_ref: 'XL-17' } },
    { code: 'A2', zone: 'Entrance', critical: true },
    { code: 'B1', zone: 'Backroom' },
  ]);
  await makeTemplate('takeover_retail', 9013, [
    { code: 'R1', zone: 'Floor' },
    { code: 'R2', zone: 'Floor', critical: true },
  ]);
  await makeTemplate('section_k', 9013, [
    { code: 'K1', zone: null, photo: true },
    { code: 'K2', zone: null, na: true, extra: { is_conditional: true } },
  ]);

  // Two approved 3D views (render files linked to the approved 2004 deliverable).
  const render = await sql<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.design_deliverable WHERE store_id = $1::bigint AND deliverable_kind_code = 9747 AND status_code = 2004`,
    [storeId],
  );
  const renderId = render[0]?.id ?? '';
  for (const n of [1, 2]) {
    const fid = await file(`render-view-${n}`, { camera: false, kind: 9324, mime: 'image/png' });
    await sql(
      `INSERT INTO tvastar.store_file_link (file_id, store_id, artifact_kind_code, subject_table, subject_id, linked_by)
       VALUES ($1::uuid, $2::bigint, 9324, 'design_deliverable', $3, $4::bigint)`,
      [fid, storeId, renderId, u.pm.id],
    );
  }
  return { outer, storeId, seeded, tokens, internal, sql, get, rawStatus, send, file, itemIds, renderId };
}

const harnessApps: { close: () => Promise<unknown> }[] = [];

async function withHarness(fn: (h: Harness) => Promise<void>): Promise<void> {
  const outer = await rawPool.connect();
  try {
    const h = await bootstrap(outer);
    await fn(h);
  } finally {
    for (const app of harnessApps.splice(0)) await app.close();
    await outer.query('ROLLBACK').catch(() => undefined);
    outer.release();
  }
}

const base = (h: Harness): string => `/api/v1/stores/${h.storeId}`;

interface TakeoverPlan {
  /** item_code -> answer */
  readonly answers: Record<string, { result: 4101 | 4102; critical?: boolean }>;
}

/** Drives one takeover (5.1 or 5.2) end to end through the HTTP routes. */
async function runTakeover(h: Harness, which: 'admin' | 'retail', plan: TakeoverPlan): Promise<Obj> {
  const token = which === 'admin' ? h.tokens['cityFm'] ?? '' : h.tokens['retailRep'] ?? '';
  const root = `${base(h)}/ch5/takeover-${which}`;
  const screen = (await h.get(token, root))['data'] as { items: { template_item_id: string; item_code: string; zone: string }[] };
  const zones = [...new Set(screen.items.map((i) => i.zone))];
  for (const zone of zones) {
    const fid = await h.file(`zone-${which}-${zone}`, { kind: which === 'admin' ? 9351 : 9352 });
    await h.send('POST', token, `${root}/zones/${encodeURIComponent(zone)}/photo`, {
      client_id: generateUuidV7(),
      file_id: fid,
      captured_at_utc: NOW.toISOString(),
    });
  }
  for (const item of screen.items) {
    const a = plan.answers[item.item_code] ?? { result: 4101 };
    const body: Obj = { answer_id: generateUuidV7(), result_code: a.result, answered_at_utc: NOW.toISOString() };
    if (a.result === 4102) {
      body['snag_category_code'] = 9531;
      body['snag_is_critical'] = a.critical === true;
      body['remark'] = `Defect at ${item.item_code}`;
      body['photo_file_id'] = await h.file(`snag-${which}-${item.item_code}`, { kind: 9353 });
    }
    await h.send('PATCH', token, `${root}/items/${item.template_item_id}`, body);
  }
  const fresh = (await h.get(token, root))['data'] as { run_version: number };
  return h.send('POST', token, `${root}/submit`, {
    mode: 'submit',
    expected_version: fresh.run_version,
    submitted_at_utc: NOW.toISOString(),
  });
}

async function completeTakeovers(h: Harness, retailCritical: boolean): Promise<{ snagIds: string[] }> {
  const retail = await runTakeover(h, 'retail', { answers: retailCritical ? { R2: { result: 4102, critical: true } } : {} });
  const admin = await runTakeover(h, 'admin', { answers: { A2: { result: 4102, critical: false } } });
  const r = (retail['data'] as { created_snag_ids: string[] }).created_snag_ids;
  const a = (admin['data'] as { created_snag_ids: string[] }).created_snag_ids;
  return { snagIds: [...r, ...a] };
}

function dataOf<T>(body: Obj): T {
  return body['data'] as T;
}

async function snagVersion(h: Harness, token: string, snagId: string): Promise<number> {
  const d = dataOf<{ snag: { version: number } }>(await h.get(token, `${base(h)}/snags/${snagId}`));
  return d.snag.version;
}

async function transition(
  h: Harness,
  token: string,
  snagId: string,
  from: number,
  to: number,
  extra: Obj,
  status = 200,
): Promise<Obj> {
  const expected = await snagVersion(h, h.tokens['pm'] ?? '', snagId);
  return h.send('POST', token, `${base(h)}/snags/${snagId}/transitions`, {
    to_code: to,
    expected_version: expected,
    payload: { from_code: from, to_code: to, ...extra },
  }, status);
}

/** 5001 -> 5004 -> 5002 -> 5005 -> 5003 (verify, rectify, confirm, raiser closes). */
async function driveSnagToClosed(h: Harness, snagId: string, raiserToken: string): Promise<void> {
  const pm = h.tokens['pm'] ?? '';
  await transition(h, pm, snagId, 5001, 5004, { assigned_vendor_company_id: h.seeded.vendors.buildA });
  const fixed = await h.file(`rectified-${snagId}`, { kind: 9353 });
  await transition(h, h.tokens['vendorA'] ?? '', snagId, 5004, 5002, { rectified_photo_file_id: fixed });
  await transition(h, pm, snagId, 5002, 5005, {});
  await transition(h, raiserToken, snagId, 5005, 5003, {});
}

describe('Chapter 5 handover slice (009)', () => {
  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it(
    'takeovers: read-only GET, camera-first unlock, extra fields, Retail/Admin stamps, 5.3 clock, handover offer',
    async () => {
      await withHarness(async (h) => {
        const cityFm = h.tokens['cityFm'] ?? '';
        const retailRep = h.tokens['retailRep'] ?? '';
        const root = `${base(h)}/ch5/takeover-admin`;

        // GET is strictly read-only (DM-W448): no checklist_run is pinned, extra columns are preserved (DM-W458).
        const preview = dataOf<{
          run_id: string | null;
          run_version: number;
          template_missing: boolean;
          items: { item_code: string; extra_fields_json: Obj; template_item_id: string; zone: string }[];
        }>(await h.get(cityFm, root));
        expect(preview.run_id).toBeNull();
        expect(preview.run_version).toBe(0);
        expect(preview.template_missing).toBe(false);
        expect(preview.items.find((i) => i.item_code === 'A1')?.extra_fields_json).toEqual({ vendor_ref: 'XL-17' });
        const none = await h.sql<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.checklist_run WHERE store_id = $1::bigint`, [h.storeId]);
        expect(none[0]?.n).toBe(0);

        // Camera-first: answering before the zone photo is refused; a gallery photo never unlocks a zone (DM-W309).
        const a1 = preview.items.find((i) => i.item_code === 'A1');
        const a2 = preview.items.find((i) => i.item_code === 'A2');
        if (!a1 || !a2) throw new Error('template items missing');
        const early = await h.send('PATCH', cityFm, `${root}/items/${a1.template_item_id}`, {
          answer_id: generateUuidV7(),
          result_code: 4101,
          answered_at_utc: NOW.toISOString(),
        }, 422);
        expect((early['error'] as { code: string }).code).toBe('CAMERA_PROOF_REQUIRED');
        const gallery = await h.file('gallery-zone', { camera: false });
        const refused = await h.send('POST', cityFm, `${root}/zones/Entrance/photo`, {
          client_id: generateUuidV7(),
          file_id: gallery,
          captured_at_utc: NOW.toISOString(),
        }, 422);
        expect((refused['error'] as { code: string }).code).toBe('CAMERA_PROOF_REQUIRED');
        const pinnedStill = await h.sql<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.checklist_run WHERE store_id = $1::bigint`, [h.storeId]);
        expect(pinnedStill[0]?.n).toBe(0);

        const entrance = await h.file('zone-entrance', { kind: 9351 });
        const unlocked = dataOf<{ unlocked: boolean; run_id: string }>(
          await h.send('POST', cityFm, `${root}/zones/Entrance/photo`, {
            client_id: generateUuidV7(),
            file_id: entrance,
            captured_at_utc: NOW.toISOString(),
          }),
        );
        expect(unlocked.unlocked).toBe(true);
        const pinned = await h.sql<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.checklist_run WHERE store_id = $1::bigint`, [h.storeId]);
        expect(pinned[0]?.n).toBe(1);

        // Bulk OK never covers critical items (DM-W410).
        const bulk = await h.send('POST', cityFm, `${root}/zones/Entrance/confirm-ok`, {
          items: [{ answer_id: generateUuidV7(), template_item_id: a2.template_item_id }],
          answered_at_utc: NOW.toISOString(),
        }, 422);
        expect((bulk['error'] as { code: string }).code).toBe('VALIDATION_FAILED');
        const okBulk = dataOf<{ confirmed_count: number }>(
          await h.send('POST', cityFm, `${root}/zones/Entrance/confirm-ok`, {
            items: [{ answer_id: generateUuidV7(), template_item_id: a1.template_item_id }],
            answered_at_utc: NOW.toISOString(),
          }),
        );
        expect(okBulk.confirmed_count).toBe(1);

        // An incomplete takeover cannot be submitted.
        const mid = dataOf<{ run_version: number }>(await h.get(cityFm, root));
        const incomplete = await h.send('POST', cityFm, `${root}/submit`, {
          mode: 'submit',
          expected_version: mid.run_version,
          submitted_at_utc: NOW.toISOString(),
        }, 422);
        expect((incomplete['error'] as { code: string }).code).toBe('VALIDATION_FAILED');

        // 5.2 Retail first: hands over to Store Mgr / Opening team (DM-W437), stamps handover date + Admin wait (DM-W345, DM-W58).
        const retailRoot = `${base(h)}/ch5/takeover-retail`;
        const badTarget = await h.send('POST', retailRep, `${retailRoot}/handover-offer`, { target_user_id: h.seeded.users.pm.id }, 422);
        expect((badTarget['error'] as { code: string }).code).toBe('VALIDATION_FAILED');
        const offer = dataOf<{ task_id: string; status: { code: number } }>(
          await h.send('POST', retailRep, `${retailRoot}/handover-offer`, { target_user_id: h.seeded.users.storeMgr.id }),
        );
        expect(offer.status.code).toBe(8201);
        const offered = await h.sql<{ handover_status_code: number; handover_offered_to_user_id: string }>(
          `SELECT handover_status_code, handover_offered_to_user_id::text AS handover_offered_to_user_id FROM tvastar.task WHERE id = $1::bigint`,
          [offer.task_id],
        );
        expect(offered[0]?.handover_status_code).toBe(8201);
        expect(offered[0]?.handover_offered_to_user_id).toBe(h.seeded.users.storeMgr.id);

        const retail = dataOf<{ snags_created_count: number; store_retail_handover_date: string; virtual_signoff_opened: boolean }>(
          await runTakeover(h, 'retail', { answers: { R2: { result: 4102, critical: true } } }),
        );
        expect(retail.snags_created_count).toBe(1);
        expect(retail.store_retail_handover_date).toBe(TODAY_IST);
        const afterRetail = await h.sql<{ retail_handover_date: string; wait_started: string | null; wait_ended: string | null }>(
          `SELECT retail_handover_date::text AS retail_handover_date, admin_takeover_wait_started_at::text AS wait_started,
                  admin_takeover_wait_ended_at::text AS wait_ended FROM tvastar.store WHERE id = $1::bigint`,
          [h.storeId],
        );
        expect(afterRetail[0]?.retail_handover_date).toBe(TODAY_IST);
        expect(afterRetail[0]?.wait_started).not.toBeNull();
        expect(afterRetail[0]?.wait_ended).toBeNull();
        const retailSnag = await h.sql<{ source_kind_code: number; is_critical: boolean; status_code: number }>(
          `SELECT source_kind_code, is_critical, status_code FROM tvastar.snag WHERE store_id = $1::bigint`,
          [h.storeId],
        );
        expect(retailSnag).toHaveLength(1);
        expect(retailSnag[0]).toMatchObject({ source_kind_code: 9522, is_critical: true, status_code: 5001 });

        // Finish 5.1 Admin: stamps the wait end and starts the 2-day 5.3 clock.
        await h.send('PATCH', cityFm, `${root}/items/${a2.template_item_id}`, {
          answer_id: generateUuidV7(),
          result_code: 4101,
          answered_at_utc: NOW.toISOString(),
        });
        const backroom = await h.file('zone-backroom', { kind: 9351 });
        await h.send('POST', cityFm, `${root}/zones/Backroom/photo`, { client_id: generateUuidV7(), file_id: backroom, captured_at_utc: NOW.toISOString() });
        const b1 = preview.items.find((i) => i.item_code === 'B1');
        if (!b1) throw new Error('B1 missing');
        await h.send('PATCH', cityFm, `${root}/items/${b1.template_item_id}`, { answer_id: generateUuidV7(), result_code: 4101, answered_at_utc: NOW.toISOString() });
        const ready = dataOf<{ run_version: number; can_submit: boolean }>(await h.get(cityFm, root));
        expect(ready.can_submit).toBe(true);
        const admin = dataOf<{ walkthrough_clock_started: boolean; finalized: boolean }>(
          await h.send('POST', cityFm, `${root}/submit`, { mode: 'submit', expected_version: ready.run_version, submitted_at_utc: NOW.toISOString() }),
        );
        expect(admin.finalized).toBe(true);
        expect(admin.walkthrough_clock_started).toBe(true);
        const afterAdmin = await h.sql<{ wait_ended: string | null; retail_handover_date: string }>(
          `SELECT admin_takeover_wait_ended_at::text AS wait_ended, retail_handover_date::text AS retail_handover_date FROM tvastar.store WHERE id = $1::bigint`,
          [h.storeId],
        );
        expect(afterAdmin[0]?.wait_ended).not.toBeNull();
        expect(afterAdmin[0]?.retail_handover_date).toBe(TODAY_IST);
        const clock = await h.sql<{ due_at: string }>(
          `SELECT due_at::text AS due_at FROM tvastar.task WHERE store_id = $1::bigint AND step_key = '5.3'`,
          [h.storeId],
        );
        expect(clock[0]?.due_at).toBeTruthy();
        expect(new Date(String(clock[0]?.due_at)).toISOString()).toBe('2026-11-30T18:29:59.000Z'); // 2026-11-30 23:59:59 IST

        // Submitted takeovers are frozen.
        const again = await h.send('POST', cityFm, `${root}/zones/Entrance/photo`, {
          client_id: generateUuidV7(),
          file_id: await h.file('late-zone'),
          captured_at_utc: NOW.toISOString(),
        }, 409);
        expect((again['error'] as { code: string }).code).toBe('GUARD_FAILED');
      });
    },
    120_000,
  );

  it(
    'DM-W449 blocks go-live early; snag lifecycle enforces separation of duties, OOO and replacement closers',
    async () => {
      await withHarness(async (h) => {
        const cityHead = h.tokens['cityHead'] ?? '';
        const storeVersion = async (): Promise<number> =>
          Number(((await h.sql<{ version: number }>(`SELECT version FROM tvastar.store WHERE id = $1::bigint`, [h.storeId]))[0] ?? { version: 1 }).version);

        const decideUrl = `${base(h)}/ch5/go-live/decide`;
        const fitBody = (): Obj => ({ decision: 'fit', go_live_date: TODAY_IST, accept_open_admin_snags: true, expected_store_version: 1 });
        const unfitBody = (): Obj => ({ decision: 'unfit', reason: 'Not ready for customers yet.', expected_store_version: 1 });
        for (const body of [{ ...fitBody(), expected_store_version: await storeVersion() }, { ...unfitBody(), expected_store_version: await storeVersion() }]) {
          const early = await h.send('POST', cityHead, decideUrl, body, 409);
          const err = early['error'] as { code: string; details: { blocked_by: { guard_key: string } } };
          expect(err.code).toBe('GUARD_FAILED');
          expect(err.details.blocked_by.guard_key).toBe('takeovers_walkthrough_and_vsignoff_complete');
        }

        // Takeovers alone are not enough: 5.3 and 5.5 are still open.
        const { snagIds } = await completeTakeovers(h, true);
        expect(snagIds).toHaveLength(2);
        const stillEarly = await h.send('POST', cityHead, decideUrl, { ...fitBody(), expected_store_version: await storeVersion() }, 409);
        expect((stillEarly['error'] as { code: string }).code).toBe('GUARD_FAILED');

        // Raising rules: Retail Rep raises 9522 only, City FM raises 9521 only.
        const cityFm = h.tokens['cityFm'] ?? '';
        const retailRep = h.tokens['retailRep'] ?? '';
        const snagBody = async (kind: number): Promise<Obj> => ({
          id: generateUuidV7(),
          source_kind_code: kind,
          zone: 'Entrance',
          category_code: 9532,
          caption: 'Light fitting hanging loose',
          is_critical: false,
          issue_photo_file_id: await h.file(`manual-snag-${generateUuidV7()}`, { kind: 9353 }),
          raised_at_utc: NOW.toISOString(),
        });
        const wrong = await h.send('POST', retailRep, `${base(h)}/snags`, await snagBody(9521), 403);
        expect((wrong['error'] as { code: string }).code).toBe('FORBIDDEN_ROLE');
        const gallerySnag = { ...(await snagBody(9521)), issue_photo_file_id: await h.file('gallery-snag', { camera: false, kind: 9353 }) };
        const gal = await h.send('POST', cityFm, `${base(h)}/snags`, gallerySnag, 422);
        expect((gal['error'] as { code: string }).code).toBe('CAMERA_PROOF_REQUIRED');

        const make = async (): Promise<string> => {
          const b = await snagBody(9521);
          const created = dataOf<{ snag: { id: string; status: { code: number } } }>(await h.send('POST', cityFm, `${base(h)}/snags`, b, 201));
          expect(created.snag.status.code).toBe(5001);
          return created.snag.id;
        };
        const pm = h.tokens['pm'] ?? '';
        const vendor = h.tokens['vendorA'] ?? '';
        const toConfirmed = async (snagId: string): Promise<void> => {
          await transition(h, pm, snagId, 5001, 5004, { assigned_vendor_company_id: h.seeded.vendors.buildA });
          await transition(h, vendor, snagId, 5004, 5002, { rectified_photo_file_id: await h.file(`fix-${snagId}`, { kind: 9353 }) });
          await transition(h, pm, snagId, 5002, 5005, {});
        };

        // Revision loop (DM-W32): vendor cannot resubmit until every open point is replied.
        const s1 = await make();
        await transition(h, pm, s1, 5001, 5004, { assigned_vendor_company_id: h.seeded.vendors.buildA });
        await transition(h, vendor, s1, 5004, 5002, { rectified_photo_file_id: await h.file(`fix1-${s1}`, { kind: 9353 }) });
        await transition(h, pm, s1, 5002, 5004, { revision_points: [{ point_text: 'Cover plate still cracked' }] });
        const blockedResubmit = await transition(h, vendor, s1, 5004, 5002, {}, 409);
        expect((blockedResubmit['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const detail = dataOf<{ revision_points: { id: string }[] }>(await h.get(pm, `${base(h)}/snags/${s1}`));
        await h.send('POST', vendor, `${base(h)}/snags/${s1}/revisions/${detail.revision_points[0]?.id}/reply`, { reply_text: 'Cover plate replaced' });
        await transition(h, vendor, s1, 5004, 5002, {});
        await transition(h, pm, s1, 5002, 5005, {});

        // Separation of duties: PM, vendor and Opening team never close; only the raiser (or delegate) does.
        for (const token of [pm, vendor, h.tokens['openingTeam'] ?? '']) {
          const denied = await transition(h, token, s1, 5005, 5003, {}, 403);
          expect((denied['error'] as { code: string }).code).toBe('FORBIDDEN_ROLE');
        }
        const notRaiser = await transition(h, cityHead, s1, 5005, 5003, {}, 403);
        expect((notRaiser['error'] as { code: string }).code).toBe('FORBIDDEN_SCOPE');

        // DM-W38: raiser out of office -> reporting manager (Central FM) closes.
        await h.sql(
          `UPDATE tvastar.app_user SET ooo_active = true, ooo_from = $2::date, ooo_until = $2::date, ooo_set_at = $3::timestamptz WHERE id = $1::bigint`,
          [h.seeded.users.cityFmBlr.id, TODAY_IST, NOW.toISOString()],
        );
        const closedByManager = dataOf<{ snag: { status: { code: number } } }>(await transition(h, h.tokens['centralFm'] ?? '', s1, 5005, 5003, {}));
        expect(closedByManager.snag.status.code).toBe(5003);
        await h.sql(`UPDATE tvastar.app_user SET ooo_active = false, ooo_from = NULL, ooo_until = NULL WHERE id = $1::bigint`, [h.seeded.users.cityFmBlr.id]);

        // DM-W384: Assignments-set replacement closer.
        const s2 = await make();
        await toConfirmed(s2);
        await h.sql(`UPDATE tvastar.snag SET replacement_closer_user_id = $2::bigint WHERE id = $1::uuid`, [s2, h.seeded.users.retailCoord.id]);
        const closedByReplacement = dataOf<{ snag: { status: { code: number } } }>(await transition(h, h.tokens['retailCoord'] ?? '', s2, 5005, 5003, {}));
        expect(closedByReplacement.snag.status.code).toBe(5003);

        // Batch verify / close is for non-critical snags (DM-W410); critical snags need an individual decision.
        const critical = (await h.sql<{ id: string }>(`SELECT id::text AS id FROM tvastar.snag WHERE store_id = $1::bigint AND is_critical`, [h.storeId]))[0]?.id ?? '';
        const critBatch = await h.send('POST', pm, `${base(h)}/snags/batch-transitions`, {
          from_code: 5001,
          to_code: 5004,
          items: [{ snag_id: critical, expected_version: await snagVersion(h, pm, critical) }],
          assigned_vendor_company_id: h.seeded.vendors.buildA,
        }, 422);
        expect((critBatch['error'] as { code: string }).code).toBe('VALIDATION_FAILED');
        const s3 = await make();
        const batchVerify = dataOf<{ transitioned_count: number }>(
          await h.send('POST', pm, `${base(h)}/snags/batch-transitions`, {
            from_code: 5001,
            to_code: 5004,
            items: [{ snag_id: s3, expected_version: await snagVersion(h, pm, s3) }],
            assigned_vendor_company_id: h.seeded.vendors.buildA,
          }),
        );
        expect(batchVerify.transitioned_count).toBe(1);

        const listed = (await h.get(pm, `${base(h)}/snags?limit=2&sort=raised_at:desc`)) as { data: unknown[]; page: { has_more: boolean; next_cursor: string | null }; counts: { total: number } };
        expect(listed.data).toHaveLength(2);
        expect(listed.page.has_more).toBe(true);
        const page2 = (await h.get(pm, `${base(h)}/snags?limit=2&sort=raised_at:desc&cursor=${listed.page.next_cursor}`)) as { data: Obj[] };
        expect(page2.data.length).toBeGreaterThan(0);
        expect(listed.counts.total).toBeGreaterThanOrEqual(5);
      });
    },
    180_000,
  );

  it(
    'walkthrough -> virtual sign-off (video-watch gate) -> blocked Fit -> Live -> Section K closes Chapter 5',
    async () => {
      await withHarness(async (h) => {
        const pm = h.tokens['pm'] ?? '';
        const projHead = h.tokens['projHead'] ?? '';
        const cityHead = h.tokens['cityHead'] ?? '';
        const centralFm = h.tokens['centralFm'] ?? '';
        const retailRep = h.tokens['retailRep'] ?? '';
        const walk = `${base(h)}/ch5/walkthrough`;

        // GET before PM opens capture performs zero inserts.
        const empty = dataOf<{ capture_id: string | null; pairs: Obj[] }>(await h.get(projHead, walk));
        expect(empty.capture_id).toBeNull();
        expect(empty.pairs).toHaveLength(2);
        const noCaptures = await h.sql<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.walkthrough_capture WHERE store_id = $1::bigint`, [h.storeId]);
        expect(noCaptures[0]?.n).toBe(0);

        const { snagIds } = await completeTakeovers(h, true);
        const retailCritical = (await h.sql<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.snag WHERE store_id = $1::bigint AND source_kind_code = 9522 AND is_critical`, [h.storeId]))[0]?.id ?? '';
        expect(snagIds).toContain(retailCritical);

        // 5.3 camera-first video + matched photos; gallery media is refused.
        const gallery = await h.send('POST', pm, `${walk}/video`, {
          file_id: await h.file('gallery-video', { camera: false, mime: 'video/mp4', kind: 9326 }),
          video_duration_sec: 30,
          captured_at_utc: NOW.toISOString(),
        }, 422);
        expect((gallery['error'] as { code: string }).code).toBe('CAMERA_PROOF_REQUIRED');
        const video = await h.file('walkthrough-video', { mime: 'video/mp4', kind: 9326, size: 20_000_000 });
        const v1 = dataOf<{ status_code: number; auto_routed_to: string; missing_view_keys: string[] }>(
          await h.send('POST', pm, `${walk}/video`, { file_id: video, video_duration_sec: 30, captured_at_utc: NOW.toISOString() }),
        );
        expect(v1).toMatchObject({ status_code: 5310, auto_routed_to: 'none' });
        expect(v1.missing_view_keys).toEqual(['view_1', 'view_2']);
        const photoOne = await h.file('wt-photo-1', { kind: 9327 });
        const p1 = dataOf<{ auto_routed_to: string }>(await h.send('POST', pm, `${walk}/pairs/view_1/photo`, { file_id: photoOne, reused: false, captured_at_utc: NOW.toISOString() }));
        expect(p1.auto_routed_to).toBe('none');
        // One store photo may be reused across views without a link collision (DM-W66).
        const p2 = dataOf<{ status_code: number; auto_routed_to: string }>(await h.send('POST', pm, `${walk}/pairs/view_2/photo`, { file_id: photoOne, reused: true }));
        expect(p2).toMatchObject({ status_code: 5320, auto_routed_to: 'virtual_signoff_5_5' });
        const locked = await h.send('POST', pm, `${walk}/pairs/view_1/photo`, { file_id: photoOne, reused: true }, 409);
        expect((locked['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const cycle = await h.sql<{ kind_code: number; turns: number }>(
          `SELECT c.kind_code, (SELECT count(*)::int FROM tvastar.approval_turn t WHERE t.approval_cycle_id = c.id) AS turns
             FROM tvastar.approval_cycle c WHERE c.store_id = $1::bigint AND c.kind_code = 9777`,
          [h.storeId],
        );
        expect(cycle).toHaveLength(1);
        expect(cycle[0]?.turns).toBe(3);

        // DM-W136: Project Head cannot approve before the server saw the video watched.
        const signoff = `${base(h)}/ch5/virtual-signoff`;
        const screen = dataOf<{ turns: { turn_id: string; version: number; approver_role: { code: number } }[]; capture_id: string; capture_version: number }>(
          await h.get(projHead, signoff),
        );
        const turnOf = (role: number): { turn_id: string; version: number } => {
          const t = screen.turns.find((x) => x.approver_role.code === role);
          if (!t) throw new Error(`turn ${role} missing`);
          return t;
        };
        expect(screen.turns.map((t) => t.approver_role.code).sort()).toEqual([9003, 9006, 9016]);
        const approve = (token: string, role: number, status = 200): Promise<Obj> => {
          const t = turnOf(role);
          return h.send('POST', token, `${signoff}/turns/${t.turn_id}/transitions`, { to_code: 1102, expected_version: t.version, payload: { to_code: 1102 } }, status);
        };
        const tooEarly = await approve(projHead, 9003, 409);
        expect((tooEarly['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const watch = dataOf<{ watch_session_id: string; capture_version: number }>(await h.send('POST', projHead, `${signoff}/video-watch/start`, {}));
        const unstreamed = await h.send('POST', projHead, `${signoff}/video-watched`, {
          capture_id: screen.capture_id,
          watch_session_id: watch.watch_session_id,
          max_position_sec: 30,
          expected_capture_version: watch.capture_version,
        }, 409);
        expect((unstreamed['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const streamed = await h.rawStatus(projHead, `${signoff}/video-watch/${watch.watch_session_id}/stream`);
        expect(streamed).toBe(200);
        await h.send('POST', projHead, `${signoff}/video-watched`, {
          capture_id: screen.capture_id,
          watch_session_id: watch.watch_session_id,
          max_position_sec: 30,
          expected_capture_version: watch.capture_version,
        });
        const watchedAt = await h.sql<{ proj_head_video_watched_at: string | null }>(
          `SELECT proj_head_video_watched_at::text AS proj_head_video_watched_at FROM tvastar.walkthrough_capture WHERE id = $1::bigint`,
          [screen.capture_id],
        );
        expect(watchedAt[0]?.proj_head_video_watched_at).not.toBeNull();

        const first = await approve(projHead, 9003);
        expect(dataOf<{ all_three_approved: boolean }>(first).all_three_approved).toBe(false);
        await approve(h.tokens['cpo'] ?? '', 9016);
        const last = dataOf<{ all_three_approved: boolean; go_live_task_opened: boolean }>(await approve(h.tokens['retailCoord'] ?? '', 9006));
        expect(last).toMatchObject({ all_three_approved: true, go_live_task_opened: true });
        const cap = await h.sql<{ status_code: number }>(`SELECT status_code FROM tvastar.walkthrough_capture WHERE id = $1::bigint`, [screen.capture_id]);
        expect(cap[0]?.status_code).toBe(5340);

        // 5.6: open Retail critical snag blocks Fit (DM-W13); refused licence blocks Fit (DM-W330).
        const goLive = `${base(h)}/ch5/go-live`;
        const storeVersion = async (): Promise<number> => dataOf<{ store_version: number }>(await h.get(cityHead, goLive)).store_version;
        const fit = async (status: number): Promise<Obj> =>
          h.send('POST', cityHead, `${goLive}/decide`, { decision: 'fit', go_live_date: TODAY_IST, accept_open_admin_snags: true, expected_store_version: await storeVersion() }, status);
        const blockedBySnag = await fit(409);
        expect((blockedBySnag['error'] as { code: string }).code).toBe('GUARD_FAILED');
        expect((blockedBySnag['error'] as { message: string }).message).toMatch(/Retail critical snag/);
        await driveSnagToClosed(h, retailCritical, retailRep);

        const licence = dataOf<{ licence: { id: string; version: number } }>(
          await h.send('POST', centralFm, `${base(h)}/licences`, { licence_type_code: 9451, status_code: 5201, applied_on: TODAY_IST }, 201),
        );
        const refused = dataOf<{ licence: { version: number } }>(
          await h.send('POST', centralFm, `${base(h)}/licences/${licence.licence.id}/transitions`, {
            to_code: 5203,
            expected_version: licence.licence.version,
            payload: { to_code: 5203, refusal_reason: 'Authority refused: fire NOC pending' },
          }),
        );
        const blockedByLicence = await fit(409);
        expect((blockedByLicence['error'] as { message: string }).message).toMatch(/refused licence/);
        const wrongFile = await h.send('POST', centralFm, `${base(h)}/licences/${licence.licence.id}/transitions`, {
          to_code: 5204,
          expected_version: refused.licence.version,
          payload: { to_code: 5204, resolved_file_id: generateUuidV7(), resolved_kind_code: 9304 },
        }, 422);
        expect((wrongFile['error'] as { code: string }).code).toBe('VALIDATION_FAILED');
        const resolved = dataOf<{ licence: { status: { code: number } }; refused_licence_count: number }>(
          await h.send('POST', centralFm, `${base(h)}/licences/${licence.licence.id}/transitions`, {
            to_code: 5204,
            expected_version: refused.licence.version,
            payload: { to_code: 5204, resolved_file_id: await h.file('authority-letter', { kind: 9304, mime: 'application/pdf', camera: false }), resolved_kind_code: 9304 },
          }),
        );
        expect(resolved.licence.status.code).toBe(5204);
        expect(resolved.refused_licence_count).toBe(0);

        // Fit with today's date records Live (5104) and stamps the store.
        const live = dataOf<{ status_code: number; ch5_auto_closed: boolean; go_live_date: string }>(await fit(200));
        expect(live).toMatchObject({ status_code: 5104, ch5_auto_closed: false, go_live_date: TODAY_IST });
        const storeRow = await h.sql<{ go_live_date: string }>(`SELECT go_live_date::text AS go_live_date FROM tvastar.store WHERE id = $1::bigint`, [h.storeId]);
        expect(storeRow[0]?.go_live_date).toBe(TODAY_IST);
        const bannerBefore = dataOf<{ banner: { ch5_closed: boolean } }>(await h.get(centralFm, `${base(h)}/ch5/compliance`));
        expect(bannerBefore.banner.ch5_closed).toBe(false);

        // 5.7 Section K complete -> Chapter 5 closes (derived live, DM-W133).
        const compliance = h.tokens['compliance'] ?? '';
        const kRoot = `${base(h)}/ch5/compliance/section-k/items`;
        const k1 = await h.send('PATCH', compliance, `${kRoot}/${h.itemIds['K1']}`, {
          result_code: 4101,
          file_id: await h.file('section-k-proof', { kind: 9370, mime: 'application/pdf', camera: false }),
          answered_at_utc: NOW.toISOString(),
        });
        expect(dataOf<{ section_k_complete: boolean }>(k1).section_k_complete).toBe(false);
        const k2 = await h.send('PATCH', compliance, `${kRoot}/${h.itemIds['K2']}`, {
          result_code: 4103,
          attested: true,
          answered_at_utc: NOW.toISOString(),
        });
        expect(dataOf<{ section_k_complete: boolean; ch5_closed: boolean }>(k2)).toMatchObject({ section_k_complete: true, ch5_closed: true });
        const bannerAfter = dataOf<{ banner: { ch5_closed: boolean; go_live_status: { code: number } } }>(await h.get(centralFm, `${base(h)}/ch5/compliance`));
        expect(bannerAfter.banner).toMatchObject({ ch5_closed: true, go_live_status: { code: 5104 } });

        // Central FM invalidates evidence -> compensating reopen; Compliance contests -> closes again.
        const reviewed = dataOf<{ ch5_closed: boolean }>(
          await h.send('POST', centralFm, `${kRoot}/${h.itemIds['K1']}/review`, {
            expected_version: dataOf<{ state_version: number }>(k1).state_version,
            review_status_code: 9510,
            review_note: 'Certificate is expired',
          }),
        );
        expect(reviewed.ch5_closed).toBe(false);
        const points = await h.sql<{ id: string }>(`SELECT id::text AS id FROM tvastar.revision_point WHERE store_id = $1::bigint AND subject_table = 'compliance_item_state'`, [h.storeId]);
        const contested = dataOf<{ ch5_closed: boolean }>(
          await h.send('POST', compliance, `${kRoot}/${h.itemIds['K1']}/contest`, { revision_point_id: points[0]?.id, reply_text: 'Renewed certificate attached' }),
        );
        expect(contested.ch5_closed).toBe(true);
        const flips = await h.sql<{ n: number }>(
          `SELECT count(*)::int AS n FROM tvastar.audit_event WHERE store_id = $1::bigint AND delta_json->>'reason_code' = 'ch5_close_flip'`,
          [h.storeId],
        );
        expect(flips[0]?.n).toBe(3);
      });
    },
    240_000,
  );
  it(
    'sign-off return -> partial re-review, Unfit recovery -> future-dated Fit, gap flags, licence parse queue, R3 gate',
    async () => {
      await withHarness(async (h) => {
        const pm = h.tokens['pm'] ?? '';
        const projHead = h.tokens['projHead'] ?? '';
        const cityHead = h.tokens['cityHead'] ?? '';
        const centralFm = h.tokens['centralFm'] ?? '';
        const retailCoord = h.tokens['retailCoord'] ?? '';
        const walk = `${base(h)}/ch5/walkthrough`;
        const signoff = `${base(h)}/ch5/virtual-signoff`;
        await completeTakeovers(h, false);
        await h.send('POST', pm, `${walk}/video`, {
          file_id: await h.file('wt-video', { mime: 'video/mp4', kind: 9326 }),
          video_duration_sec: 20,
          captured_at_utc: NOW.toISOString(),
        });
        const shot = await h.file('wt-shot', { kind: 9327 });
        await h.send('POST', pm, `${walk}/pairs/view_1/photo`, { file_id: shot, reused: false, captured_at_utc: NOW.toISOString() });
        const routed = dataOf<{ auto_routed_to: string }>(await h.send('POST', pm, `${walk}/pairs/view_2/photo`, { file_id: shot, reused: true }));
        expect(routed.auto_routed_to).toBe('virtual_signoff_5_5');

        type Turn = { turn_id: string; version: number; cycle_no: number; approver_role: { code: number }; status: { code: number } };
        const turns = async (): Promise<{ turns: Turn[]; capture_id: string; capture_version: number }> =>
          dataOf(await h.get(projHead, signoff));
        const decide = (token: string, t: Turn, payload: Obj, status = 200): Promise<Obj> =>
          h.send('POST', token, `${signoff}/turns/${t.turn_id}/transitions`, { to_code: payload['to_code'], expected_version: t.version, payload }, status);
        const roleTurn = (list: Turn[], role: number, cycle: number): Turn => {
          const t = list.find((x) => x.approver_role.code === role && x.cycle_no === cycle);
          if (!t) throw new Error(`turn ${role}/${cycle} missing`);
          return t;
        };

        const first = await turns();
        const watch = dataOf<{ watch_session_id: string; capture_version: number }>(await h.send('POST', projHead, `${signoff}/video-watch/start`, {}));
        expect(await h.rawStatus(projHead, `${signoff}/video-watch/${watch.watch_session_id}/stream`)).toBe(200);
        await h.send('POST', projHead, `${signoff}/video-watched`, {
          capture_id: first.capture_id,
          watch_session_id: watch.watch_session_id,
          max_position_sec: 20,
          expected_capture_version: watch.capture_version,
        });
        await decide(projHead, roleTurn(first.turns, 9003, 1), { to_code: 1102 });
        await decide(h.tokens['cpo'] ?? '', roleTurn(first.turns, 9016, 1), { to_code: 1102 });
        const returned = dataOf<{ status_code: number; return_round_count: number }>(
          await decide(retailCoord, roleTurn(first.turns, 9006, 1), {
            to_code: 1103,
            points: [
              { part_ref: 'view_1', point_text: 'Counter height looks wrong' },
              { part_ref: 'view_2', point_text: 'Signage missing in view' },
            ],
          }),
        );
        expect(returned).toMatchObject({ status_code: 1103, return_round_count: 1 });
        const afterReturn = dataOf<{ capture_version: number; revision_points: { id: string }[]; capture_status: { code: number } }>(await h.get(pm, signoff));
        expect(afterReturn.capture_status.code).toBe(5330);
        const walkState = dataOf<{ version: number; revision_points: { id: string }[] }>(await h.get(pm, walk));
        expect(walkState.revision_points).toHaveLength(2);

        // DM-W32: both points need a reply (text or file) before resubmit.
        const early = await h.send('POST', pm, `${walk}/resubmit`, { expected_version: walkState.version }, 409);
        expect((early['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const neither = await h.send('POST', pm, `${walk}/revisions/${walkState.revision_points[0]?.id}/reply`, {}, 422);
        expect((neither['error'] as { code: string }).code).toBe('VALIDATION_FAILED');
        await h.send('POST', pm, `${walk}/revisions/${walkState.revision_points[0]?.id}/reply`, { reply_text: 'Counter lowered to 900mm' });
        await h.send('POST', pm, `${walk}/revisions/${walkState.revision_points[1]?.id}/reply`, { reply_file_id: await h.file('wt-reply', { kind: 9327 }) });
        const resub = dataOf<{ status_code: number; auto_routed_to: string }>(
          await h.send('POST', pm, `${walk}/resubmit`, { expected_version: (dataOf<{ version: number }>(await h.get(pm, walk))).version }),
        );
        expect(resub).toMatchObject({ status_code: 5320, auto_routed_to: 'virtual_signoff_5_5' });

        // DM-W31: the new cycle opens only the returning role; approved roles carry forward.
        const second = await turns();
        expect(second.turns.filter((t) => t.cycle_no === 2).map((t) => t.approver_role.code)).toEqual([9006]);
        const final = dataOf<{ all_three_approved: boolean }>(await decide(retailCoord, roleTurn(second.turns, 9006, 2), { to_code: 1102 }));
        expect(final.all_three_approved).toBe(true);

        // 5.6 Unfit -> 5.C recovery owned by Project Head / CPO (DM-W382), then future-dated Fit closes it.
        const goLive = `${base(h)}/ch5/go-live`;
        const sv = async (): Promise<number> => dataOf<{ store_version: number }>(await h.get(cityHead, goLive)).store_version;
        const unfit = dataOf<{ go_live_record_id: string; status_code: number }>(
          await h.send('POST', cityHead, `${goLive}/decide`, { decision: 'unfit', reason: 'Counter rework not finished at site.', expected_store_version: await sv() }),
        );
        expect(unfit.status_code).toBe(5103);
        const action = dataOf<{ recovery_action_id: string; due_at_utc: string; version: number }>(
          await h.send('POST', projHead, `${goLive}/recovery`, {
            go_live_record_id: unfit.go_live_record_id,
            directed_to_user_id: h.seeded.users.pm.id,
            action_text: 'Finish counter rework and re-photograph',
            blocks_next_fit_look: true,
          }, 201),
        );
        expect(action.due_at_utc).toBe('2026-11-28T18:29:59.000Z');
        const wrongOwner = await h.send('POST', cityHead, `${base(h)}/recovery-actions/${action.recovery_action_id}/transitions`, { expected_version: action.version, to_code: 5520 }, 403);
        expect((wrongOwner['error'] as { code: string }).code).toBe('FORBIDDEN_SCOPE');
        const jumped = await h.send('POST', pm, `${base(h)}/recovery-actions/${action.recovery_action_id}/transitions`, { expected_version: action.version, to_code: 5540, reason: 'done' }, 409);
        expect((jumped['error'] as { code: string }).code).toBe('ILLEGAL_TRANSITION');
        const acked = dataOf<{ version: number }>(await h.send('POST', pm, `${base(h)}/recovery-actions/${action.recovery_action_id}/transitions`, { expected_version: action.version, to_code: 5520 }));
        await h.send('POST', pm, `${base(h)}/recovery-actions/${action.recovery_action_id}/transitions`, { expected_version: acked.version, to_code: 5540, reason: 'Rework done and photographed' });
        await h.send('POST', pm, `${goLive}/unfit-reply`, { go_live_record_id: unfit.go_live_record_id, reply_text: 'Rework finished, please re-check.' });

        const futureFit = dataOf<{ status_code: number; go_live_date: string }>(
          await h.send('POST', cityHead, `${goLive}/decide`, { decision: 'fit', go_live_date: '2026-12-05', accept_open_admin_snags: true, expected_store_version: await sv() }),
        );
        expect(futureFit).toMatchObject({ status_code: 5102, go_live_date: '2026-12-05' });
        const closedAction = await h.sql<{ status_code: number }>(`SELECT status_code FROM tvastar.unfit_recovery_action WHERE id = $1::bigint`, [action.recovery_action_id]);
        expect(closedAction[0]?.status_code).toBe(5550);
        const noAdminAccept = await h.send('POST', cityHead, `${goLive}/decide`, { decision: 'fit', go_live_date: TODAY_IST, expected_store_version: await sv() }, 409);
        expect((noAdminAccept['error'] as { code: string }).code).toBe('GUARD_FAILED');
        const live = dataOf<{ status_code: number }>(
          await h.send('POST', cityHead, `${goLive}/decide`, { decision: 'fit', go_live_date: TODAY_IST, accept_open_admin_snags: true, expected_store_version: await sv() }),
        );
        expect(live.status_code).toBe(5104);
        const dup = await h.send('POST', cityHead, `${goLive}/decide`, { decision: 'unfit', reason: 'Changed our mind after Live.', expected_store_version: await sv() }, 409);
        expect((dup['error'] as { code: string }).code).toBe('GUARD_FAILED');

        // Q60 gap flags and licence parse queue (A1: the API only queues; no model call).
        const flag = dataOf<{ gap_flag_id: string; version: number }>(
          await h.send('POST', centralFm, `${base(h)}/compliance-gap-flags`, { title: 'Fire NOC missing', detail_text: 'No fire NOC on file for this site.' }, 201),
        );
        const flagTasks = await h.sql<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.task WHERE store_id = $1::bigint AND step_key = '5.7.gap'`, [h.storeId]);
        expect(flagTasks[0]?.n).toBe(2);
        await h.send('POST', centralFm, `${base(h)}/compliance-gap-flags/${flag.gap_flag_id}/transitions`, {
          to_code: 5620,
          expected_version: flag.version,
          payload: { resolution_note: 'Fire NOC uploaded and verified' },
        });
        await h.sql(
          `INSERT INTO tvastar.ai_run (
             store_id, feature_kind_code, bedrock_profile_arn, prompt_version, status_code,
             compared_against_json, raw_response_json, started_at
           ) VALUES ($1::bigint, 9853, 'dev-local', 'ch5-init/v1', 8920, '{}'::jsonb, '{}'::jsonb, now())`,
          [h.storeId],
        );
        const pdf = await h.file('licence-scan', { kind: 9330, mime: 'application/pdf', camera: false });
        const queued = dataOf<{ parsed_document_id: string; ai_run_id: string }>(await h.send('POST', centralFm, `${base(h)}/licences/parse`, { file_id: pdf }, 202));
        const aiRun = await h.sql<{ status_code: number; feature_kind_code: number }>(`SELECT status_code, feature_kind_code FROM tvastar.ai_run WHERE id = $1::bigint`, [queued.ai_run_id]);
        expect(aiRun[0]).toMatchObject({ status_code: 8910, feature_kind_code: 9853 });
        const unconfirmed = await h.send('POST', centralFm, `${base(h)}/licences`, {
          licence_type_code: 9452,
          status_code: 5201,
          applied_on: TODAY_IST,
          parsed_document_id: queued.parsed_document_id,
        }, 422);
        expect((unconfirmed['error'] as { code: string }).code).toBe('PARSE_UNCONFIRMED');

        // 5.4 is Release 3 and flag-gated: GET works, run is refused while the flag is off.
        const dc = dataOf<{ r3_enabled: boolean; capture_id: string }>(await h.get(pm, `${base(h)}/ch5/design-check`));
        expect(dc.r3_enabled).toBe(false);
        const run = await h.send('POST', pm, `${base(h)}/ch5/design-check/run`, { capture_id: dc.capture_id }, 409);
        expect((run['error'] as { code: string }).code).toBe('GUARD_FAILED');
      });
    },
    240_000,
  );
});
