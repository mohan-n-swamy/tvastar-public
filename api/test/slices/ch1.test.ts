// rigor: small (leaf worker under repo-root .rigor.md)
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase, resolveUserScope, withRlsTx } from '@tvastar/db';
import { parseApiEnv } from '../../src/config/env.js';
import { generateUuidV7 } from '../../src/http/error-handler.js';
import { registerCh1Routes } from '../../src/modules/ch1/ch1-routes.js';
import { buildApiServer } from '../../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers, type SeededTestUsers } from '../fixtures/seed-users.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const CITY_HEAD = 9004;
const RETAIL_HEAD = 9005;
const PROJECT_HEAD = 9003;
const CFO = 9015;
const SHA = 'ab'.repeat(32);

interface TurnRow {
  id: string;
  approver_role_code: number;
  assigned_user_id: string | null;
  status_code: number;
}

interface WriteBody {
  ok?: boolean;
  data?: Record<string, unknown>;
  error?: { code?: string };
}

function cameraProof(): Record<string, unknown> {
  return {
    file_id: generateUuidV7(),
    sha256: SHA,
    mime: 'image/jpeg',
    size_bytes: 2048,
    capture_source_code: 9301,
    captured_at_utc: '2026-11-28T09:30:00.000Z',
    gps_lat_e6: 12_971_600,
    gps_lng_e6: 77_594_600,
    gps_accuracy_m: 6,
  };
}

function galleryProof(): Record<string, unknown> {
  return {
    file_id: generateUuidV7(),
    sha256: SHA,
    mime: 'image/jpeg',
    size_bytes: 2048,
    capture_source_code: 9302,
  };
}

function pdfProof(): Record<string, unknown> {
  return {
    file_id: generateUuidV7(),
    sha256: SHA,
    mime: 'application/pdf',
    size_bytes: 8192,
    capture_source_code: 9302,
  };
}

async function seedChecklists(client: PoolClient, tag: string): Promise<void> {
  const mv = await client.query<{ id: string }>(
    `INSERT INTO tvastar.master_version (
       kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason
     ) VALUES (
       9708, $1, 2000000000, 9005, now(), 'ch1 slice checklist'
     ) RETURNING id::text AS id`,
    [`ch1-${tag}`],
  );
  const masterId = mv.rows[0]?.id;
  if (!masterId) throw new Error('checklist master_version was not inserted');
  const specs = [
    { key: 'tdd_a', owner: 9001, photo: true, critical: true, blocker: false, na: false, code: 'A1' },
    { key: 'tdd_a_docs', owner: 9001, photo: false, critical: false, blocker: false, na: true, code: 'D1' },
    { key: 'tdd_b', owner: 9002, photo: true, critical: false, blocker: true, na: false, code: 'B1' },
  ];
  for (const spec of specs) {
    const tpl = await client.query<{ id: string }>(
      `INSERT INTO tvastar.checklist_template (
         master_version_id, checklist_key, checklist_kind_code, owner_role_code, stage_or_gate_key, camera_first
       ) VALUES ($1::bigint, $2, 9501, $3::smallint, 'ch1', $4)
       RETURNING id::text AS id`,
      [masterId, spec.key, spec.owner, spec.photo],
    );
    const templateId = tpl.rows[0]?.id;
    if (!templateId) throw new Error(`template ${spec.key} was not inserted`);
    await client.query(
      `INSERT INTO tvastar.checklist_template_item (
         checklist_template_id, item_code, section, prompt, is_critical, is_blocker_item,
         requires_photo, na_allowed, sort_order
       ) VALUES ($1::bigint, $2, 'site', $3, $4, $5, $6, $7, 1)`,
      [templateId, spec.code, spec.code, spec.critical, spec.blocker, spec.photo, spec.na],
    );
  }
}

describe('Chapter 1 slice 005 against PostgreSQL 18', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-ch1-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it('runs shortlist through M1, freeze/resume, M2, refused handover, and the agency wall', async () => {
    const outer = await rawPool.connect();
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer);
      await outer.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id, granted_by)
         VALUES ($1::bigint, 9002, $2::bigint, $3::bigint)`,
        [seeded.users.pm.id, seeded.cities.blr, seeded.users.toolAdmin.id],
      );
      await seedChecklists(outer, `${Date.now()}`);

      const env = parseApiEnv({
        TVASTAR_ENV: 'test',
        NODE_ENV: 'test',
        TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
        STORAGE_BACKEND: 'local',
        LOCAL_STORAGE_DIR: storageDir,
        AUTH_ALLOWED_DOMAINS: 'ops.example.invalid,tvastar.invalid',
      });
      const { app } = await buildApiServer({
        env,
        pool: spPool,
        extraRegistrars: [(server, ctx) => registerCh1Routes(server, ctx.moduleDeps)],
      });

      try {
        const token = await loginMap(app, seeded);
        const clean = await openToPartC(app, token, seeded, {
          power_load_kw: 5,
          ceiling_height_ft: 10,
          carpet_area_sqft: 350,
          frontage_ft: 12,
        });
        expect(clean.has_risk).toBe(false);
        expect(clean.roles).not.toContain(CFO);
        const retailTurn = clean.turns.find((row) => row.approver_role_code === RETAIL_HEAD);
        expect(retailTurn?.assigned_user_id).toBeNull();

        const westGet = await app.inject({
          method: 'GET',
          url: `/api/v1/stores/${clean.storeId}/ch1/tdd-c`,
          headers: { authorization: `Bearer ${token.west}` },
        });
        expect(westGet.statusCode, westGet.body).toBe(403);
        expect(westGet.json().error.code).toBe('FORBIDDEN_SCOPE');
        const westPost = await write(app, token.west, 'POST', `/api/v1/stores/${clean.storeId}/approval-turns/${retailTurn!.id}/transitions`, {
          to_code: 1102,
          expected_version: 1,
        });
        expect(westPost.statusCode, westPost.body).toBe(403);
        expect(westPost.json().error.code).toBe('FORBIDDEN_SCOPE');

        const city = await approve(app, token.city, clean.storeId, turnId(clean.turns, CITY_HEAD));
        expect(city.store_status_code).toBe(1004);
        const south = await approve(app, token.south, clean.storeId, turnId(clean.turns, RETAIL_HEAD));
        expect(south.store_status_code).toBe(1004);
        const head = await approve(app, token.proj, clean.storeId, turnId(clean.turns, PROJECT_HEAD));
        expect(head.store_status_code).toBe(1005);
        expect(head.m1_emitted).toBe(true);

        const risk = await openToPartC(app, token, seeded, {
          power_load_kw: 3,
          ceiling_height_ft: 10,
          carpet_area_sqft: 350,
          frontage_ft: 12,
        });
        expect(risk.has_risk).toBe(true);
        expect(risk.roles).toContain(CFO);
        expect(risk.turns.find((row) => row.approver_role_code === RETAIL_HEAD)?.assigned_user_id).toBeNull();
        const riskCity = await approve(app, token.city, risk.storeId, turnId(risk.turns, CITY_HEAD));
        expect(riskCity.store_status_code).toBe(1004);
        const riskSouth = await approve(app, token.south, risk.storeId, turnId(risk.turns, RETAIL_HEAD));
        expect(riskSouth.store_status_code).toBe(1004);
        const riskHead = await approve(app, token.proj, risk.storeId, turnId(risk.turns, PROJECT_HEAD));
        expect(riskHead.store_status_code).toBe(1004);
        expect(riskHead.m1_emitted).toBe(false);
        const note = await write(app, token.pm, 'POST', `/api/v1/stores/${risk.storeId}/ch1/risk-note/confirm`, {
          expected_version: riskHead.store_version,
          risk_treatment_text: 'raise_supply',
          remaining_exposure_text: 'power_load_kw_below_limit',
        });
        expect(note.statusCode, note.body).toBe(200);
        expect(note.json().data.status_code).toBe(1004);
        const cfo = await approve(app, token.cfo, risk.storeId, turnId(risk.turns, CFO));
        expect(cfo.store_status_code).toBe(1005);
        expect(cfo.m1_emitted).toBe(true);

        const raised = await write(app, token.pm, 'POST', `/api/v1/stores/${clean.storeId}/hard-blockers`, {
          description: 'structure_open',
          expected_version: head.store_version,
        });
        expect(raised.statusCode, raised.body).toBe(200);
        const raisedData = raised.json().data as Record<string, unknown>;
        expect(raisedData['store_status_code']).toBe(1007);
        expect(raisedData['blocker_status_code']).toBe(1510);
        const blockerId = String(raisedData['blocker_id']);

        const galleryBlock = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/hard-blockers/${blockerId}/transitions`,
          { to_code: 1530, expected_version: 1, camera_proof: galleryProof() },
        );
        expect(galleryBlock.statusCode, galleryBlock.body).toBe(422);
        expect(galleryBlock.json().error.code).toBe('CAMERA_PROOF_REQUIRED');

        const proved = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/hard-blockers/${blockerId}/transitions`,
          { to_code: 1530, expected_version: 1, camera_proof: cameraProof() },
        );
        expect(proved.statusCode, proved.body).toBe(200);
        expect(proved.json().data.blocker_status_code).toBe(1530);
        expect(proved.json().data.store_status_code).toBe(1007);

        const released = await write(
          app,
          token.proj,
          'POST',
          `/api/v1/stores/${clean.storeId}/hard-blockers/${blockerId}/transitions`,
          { to_code: 1540, expected_version: 2 },
        );
        expect(released.statusCode, released.body).toBe(200);
        expect(released.json().data.blocker_status_code).toBe(1540);
        expect(released.json().data.store_status_code).toBe(1005);
        const resumedVersion = Number(released.json().data.store_version);

        const agreement = await write(app, token.hunting, 'POST', `/api/v1/stores/${clean.storeId}/agreements`, {
          expected_version: resumedVersion,
          signed_on: '2026-12-01',
          committed_handover_date: '2026-12-20',
          rent_free_start_date: '2026-12-01',
          rent_free_days: 14,
          rent_start_date: '2026-12-15',
          melento_ref: 'M2-1202',
          signed_file: pdfProof(),
        });
        expect(agreement.statusCode, agreement.body).toBe(200);
        expect(agreement.json().data.status_code).toBe(1202);

        const claim = await write(app, token.hunting, 'POST', `/api/v1/stores/${clean.storeId}/handover-claims`, {
          claimed_date: '2026-12-20',
        });
        expect(claim.statusCode, claim.body).toBe(201);
        expect(claim.json().data.status_code).toBe(1401);
        const claimId = String(claim.json().data.claim_id);

        const galleryRefuse = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/handover-claims/${claimId}/transitions`,
          { to_code: 1403, expected_version: 1, reason: 'site_not_handed', camera_proofs: [galleryProof()] },
        );
        expect(galleryRefuse.statusCode, galleryRefuse.body).toBe(422);
        expect(galleryRefuse.json().error.code).toBe('CAMERA_PROOF_REQUIRED');

        const refused = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/handover-claims/${claimId}/transitions`,
          { to_code: 1403, expected_version: 1, reason: 'site_not_handed', camera_proofs: [cameraProof()] },
        );
        expect(refused.statusCode, refused.body).toBe(200);
        expect(refused.json().data.status_code).toBe(1403);
        expect(refused.json().data.refused_task_owner_user_id).toBe(seeded.users.hunting.id);

        const claimAgain = await write(app, token.hunting, 'POST', `/api/v1/stores/${clean.storeId}/handover-claims`, {
          claimed_date: '2026-12-20',
        });
        expect(claimAgain.statusCode, claimAgain.body).toBe(201);
        const claim2 = String(claimAgain.json().data.claim_id);

        const galleryLock = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/handover-claims/${claim2}/transitions`,
          { to_code: 1402, expected_version: 1, camera_proofs: [galleryProof()] },
        );
        expect(galleryLock.statusCode, galleryLock.body).toBe(422);
        expect(galleryLock.json().error.code).toBe('CAMERA_PROOF_REQUIRED');

        const locked = await write(
          app,
          token.pm,
          'POST',
          `/api/v1/stores/${clean.storeId}/handover-claims/${claim2}/transitions`,
          { to_code: 1402, expected_version: 1, camera_proofs: [cameraProof()] },
        );
        expect(locked.statusCode, locked.body).toBe(200);
        expect(locked.json().data.status_code).toBe(1402);
        expect(String(locked.json().data.effective_handover_date).slice(0, 10)).toBe('2026-12-20');

        const added = await write(app, token.pm, 'POST', `/api/v1/stores/${clean.storeId}/handover-conditions`, {
          condition_text: 'meter_board_pending',
        });
        expect(added.statusCode, added.body).toBe(201);

        const agencyBlockers = await app.inject({
          method: 'GET',
          url: `/api/v1/stores/${clean.storeId}/hard-blockers`,
          headers: { authorization: `Bearer ${token.agency}` },
        });
        expect(agencyBlockers.statusCode, agencyBlockers.body).toBe(403);
        expect(agencyBlockers.json().error.code).toBe('FORBIDDEN_ROLE');
        const agencyConditions = await app.inject({
          method: 'GET',
          url: `/api/v1/stores/${clean.storeId}/handover-conditions`,
          headers: { authorization: `Bearer ${token.agency}` },
        });
        expect(agencyConditions.statusCode, agencyConditions.body).toBe(403);
        expect(agencyConditions.json().error.code).toBe('FORBIDDEN_ROLE');

        const pmList = await app.inject({
          method: 'GET',
          url: `/api/v1/stores/${clean.storeId}/handover-conditions`,
          headers: { authorization: `Bearer ${token.pm}` },
        });
        expect(pmList.statusCode, pmList.body).toBe(200);
        expect((pmList.json().data as unknown[]).length).toBeGreaterThan(0);

        const agencyScope = await resolveUserScope(outer, seeded.users.designAgency.id, { bypassCache: true });
        const hiddenBlockers = await withRlsTx(spPool, agencyScope, async (tx) => {
          const res = await tx.query<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.hard_blocker`);
          return res.rows[0]?.n ?? -1;
        });
        const hiddenConditions = await withRlsTx(spPool, agencyScope, async (tx) => {
          const res = await tx.query<{ n: number }>(`SELECT count(*)::int AS n FROM tvastar.handover_condition`);
          return res.rows[0]?.n ?? -1;
        });
        expect(hiddenBlockers).toBe(0);
        expect(hiddenConditions).toBe(0);

        const task = await outer.query<{
          owner_user_id: string;
          waits_if_ooo: boolean;
          status_code: number;
          escalation_manager_id: string | null;
        }>(
          `SELECT owner_user_id::text AS owner_user_id, waits_if_ooo, status_code,
                  escalation_manager_id::text AS escalation_manager_id
           FROM tvastar.task
           WHERE store_id = $1::bigint AND step_key = '1.7.refused'`,
          [clean.storeId],
        );
        expect(task.rows[0]?.owner_user_id).toBe(seeded.users.hunting.id);
        expect(task.rows[0]?.waits_if_ooo).toBe(true);
        expect(task.rows[0]?.status_code).toBe(8310);
        expect(task.rows[0]?.escalation_manager_id).toBe(seeded.users.hunting.reportingManagerId);

        const pmScope = await resolveUserScope(outer, seeded.users.pm.id, { bypassCache: true });
        const handoverDate = await withRlsTx(spPool, pmScope, async (tx) => {
          const res = await tx.query<{ effective_handover_date: string }>(
            `SELECT effective_handover_date::text AS effective_handover_date
             FROM tvastar.store WHERE id = $1::bigint`,
            [clean.storeId],
          );
          return res.rows[0]?.effective_handover_date;
        });
        expect(handoverDate).toBe('2026-12-20');

        const ch2 = await outer.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM tvastar.task
           WHERE store_id = ANY($1::bigint[]) AND step_key LIKE '2.%'`,
          [[clean.storeId, risk.storeId]],
        );
        expect(ch2.rows[0]?.n).toBe(0);
      } finally {
        await app.close();
      }
    } finally {
      await outer.query('ROLLBACK');
      outer.release();
    }
  }, 60_000);
});

interface Tokens {
  hunting: string;
  pm: string;
  proj: string;
  city: string;
  south: string;
  west: string;
  cfo: string;
  agency: string;
}

async function loginMap(app: Awaited<ReturnType<typeof buildApiServer>>['app'], seeded: SeededTestUsers): Promise<Tokens> {
  const pairs: Array<[keyof Tokens, string]> = [
    ['hunting', seeded.users.hunting.emailCi],
    ['pm', seeded.users.pm.emailCi],
    ['proj', seeded.users.projHead.emailCi],
    ['city', seeded.users.cityHeadBlr.emailCi],
    ['south', seeded.users.retailHeadSouth.emailCi],
    ['west', seeded.users.retailHeadWest.emailCi],
    ['cfo', seeded.users.cfo.emailCi],
    ['agency', seeded.users.designAgency.emailCi],
  ];
  const tokens = {} as Tokens;
  for (const [key, email] of pairs) {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/dev/login-as',
      payload: { email_ci: email, client_kind_code: 9498, device_id: `ch1-device-${key}` },
    });
    expect(res.statusCode, res.body).toBe(200);
    tokens[key] = res.json().data.access_token as string;
  }
  return tokens;
}

async function write(
  app: Awaited<ReturnType<typeof buildApiServer>>['app'],
  token: string,
  method: 'POST',
  url: string,
  payload: Record<string, unknown>,
) {
  return app.inject({
    method,
    url,
    headers: { authorization: `Bearer ${token}`, 'idempotency-key': generateUuidV7() },
    payload,
  });
}

interface Opened {
  storeId: string;
  has_risk: boolean;
  roles: number[];
  turns: TurnRow[];
  storeVersion: number;
}

async function openToPartC(
  app: Awaited<ReturnType<typeof buildApiServer>>['app'],
  token: Tokens,
  seeded: SeededTestUsers,
  readings: { power_load_kw: number; ceiling_height_ft: number; carpet_area_sqft: number; frontage_ft: number },
): Promise<Opened> {
  const created = await write(app, token.hunting, 'POST', '/api/v1/stores', {
    city_id: seeded.cities.blr,
    name: 'Ch1 test site',
    address: '12 Midtown',
    monthly_rent_paise: 150_000,
    carpet_area_sqft: 400,
    rent_free_days: 0,
    submitted_at_utc: '2026-11-28T09:00:00.000Z',
    camera_proofs: [cameraProof()],
  });
  expect(created.statusCode, created.body).toBe(201);
  const createdData = created.json().data as Record<string, unknown>;
  expect(String(createdData['property_ref'])).toMatch(/^BLR-P-\d{4}$/);
  expect(createdData['status_code']).toBe(1002);
  const storeId = String(createdData['store_id']);
  const version = Number(createdData['version']);

  const assigned = await write(app, token.proj, 'POST', `/api/v1/stores/${storeId}/ch1/assign-pm`, {
    pm_user_id: seeded.users.pm.id,
    expected_version: version,
  });
  expect(assigned.statusCode, assigned.body).toBe(200);
  expect(assigned.json().data.pm_user_id).toBe(seeded.users.pm.id);
  const afterAssign = Number(assigned.json().data.version);

  const partB = await write(app, token.pm, 'POST', `/api/v1/stores/${storeId}/ch1/tdd-b/submit`, {
    expected_version: afterAssign,
    submitted_at_utc: '2026-11-28T09:15:00.000Z',
    ...readings,
    camera_proofs: [cameraProof()],
  });
  expect(partB.statusCode, partB.body).toBe(200);
  const body = partB.json() as WriteBody;
  expect(body.data?.['status_code']).toBe(1004);
  const turns = body.data?.['turns'] as TurnRow[];
  return {
    storeId,
    has_risk: body.data?.['has_risk'] === true,
    roles: (body.data?.['dispatched_role_codes'] as number[]) ?? [],
    turns,
    storeVersion: Number(body.data?.['version']),
  };
}

function turnId(turns: TurnRow[], role: number): string {
  const found = turns.find((row) => row.approver_role_code === role);
  if (!found) throw new Error(`missing turn ${role}: ${JSON.stringify(turns)}`);
  return found.id;
}

async function approve(
  app: Awaited<ReturnType<typeof buildApiServer>>['app'],
  token: string,
  storeId: string,
  id: string,
): Promise<{ store_status_code: number; store_version: number; m1_emitted: boolean }> {
  const res = await write(app, token, 'POST', `/api/v1/stores/${storeId}/approval-turns/${id}/transitions`, {
    to_code: 1102,
    expected_version: 1,
  });
  expect(res.statusCode, res.body).toBe(200);
  const data = res.json().data as Record<string, unknown>;
  return {
    store_status_code: Number(data['store_status_code']),
    store_version: Number(data['store_version']),
    m1_emitted: data['m1_emitted'] === true,
  };
}
