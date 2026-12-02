// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing, C02 §5: NOBYPASSRLS security & immutability suite for the 15 CPO/osTicket tables.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CPO_AFFECTED,
  CPO_COST_KIND,
  CPO_ENTITLEMENT_BAND,
  CPO_INTAKE_SOURCE,
  CPO_ISSUE_COST_STATUS,
  CPO_SEVERITY,
  CPO_TRIAGE_STATE,
  MASTER_KIND_CPO,
} from '@tvastar/core';
import {
  type PoolLike,
  type Queryable,
  type UserScopeContext,
  assertIsolatedDatabase,
  createDbPool,
  invalidateRolePolicyCache,
  resolveUserScope,
  seedCpoPhase2Masters,
  withRlsTx,
  withWorkerTx,
} from '@tvastar/db';
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  REPORTER_TEST_ROLE_CODE,
  type SeededTestUsers,
  createSavepointPoolAdapter,
  seedTestUsers,
} from '../fixtures/seed-users.js';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

const SEED_DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../specs/016-tvastra-cpo-ticketing/data',
);

const CPO_TABLES: readonly string[] = [
  'cpo_component',
  'cpo_fault',
  'cpo_issue',
  'cpo_issue_cost',
  'cpo_issue_link',
  'cpo_issue_override',
  'cpo_issue_report',
  'cpo_osticket_sync_run',
  'cpo_policy_matrix_row',
  'cpo_repair_rate_card_row',
  'cpo_taxonomy_proposal',
  'cpo_ticket',
  'cpo_weekly_report',
  'osticket_form_field_map',
  'osticket_sync_map',
];

const RATE_CARD_ROWS = 570;

function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

async function pgErrorCodeOf(fn: () => Promise<unknown>): Promise<string | undefined> {
  try {
    await fn();
  } catch (err) {
    return getPgErrorCode(err) ?? `non-pg:${String(err)}`;
  }
  return undefined;
}

interface CpoWorld {
  readonly seeded: SeededTestUsers;
  readonly storeId: string;
  readonly hydCityFmUserId: string;
  readonly nullStoreTicketId: string;
  readonly storeTicketId: string;
  readonly issueId: string;
  readonly overrideId: string;
  readonly syncRunId: string;
  readonly vendorACostId: string;
  readonly poLineIds: readonly [string, string];
  readonly recordedByUserId: string;
}

async function seedCpoWorld(outerClient: PoolClient, spPool: PoolLike): Promise<CpoWorld> {
  // Full internal commercial worker scope while constructing the world inside the rolled-back tx
  await outerClient.query(`SELECT
    set_config('app.scope_all', 'on', true),
    set_config('app.commercial_allowed', 'on', true),
    set_config('app.settings_keeper', 'on', true),
    set_config('app.role_codes', '9023', true),
    set_config('app.vendor_company_id', '', true),
    set_config('app.user_id', '', true)`);

  const seeded = await seedTestUsers(outerClient, 'cpo');
  const { users, cities, clusters, vendors } = seeded;

  const store = await createStoreAtStage(outerClient, 'ch4', {
    cityCode: 'BLR',
    clusterCode: 'BLR-EAST-cpo',
    createdBy: users.hunting.id,
    pmUserId: users.pm.id,
    agencyUserId: users.designAgency.id,
    vendorUserId: users.vendorA.id,
    retailCoordId: users.retailCoord.id,
    cityHeadId: users.cityHeadBlr.id,
    cpoUserId: users.cpo.id,
    storeName: 'RLS CPO BLR East Store',
  });
  await outerClient.query(
    `UPDATE tvastar.store SET cluster_id = $2::bigint WHERE id = $1::bigint`,
    [store.storeId, clusters.blrEast],
  );
  if (!store.uploadedPoId) {
    throw new Error('createStoreAtStage(ch4) did not return an uploaded PO');
  }

  // Both rival vendors + store manager hold live assignments on the store: only vendor_company_id
  // equality (not store assignment) must distinguish Vendor A from Vendor B.
  const assignments: ReadonlyArray<readonly [string, number, number | null]> = [
    [users.vendorA.id, 9019, 9101],
    [users.vendorB.id, 9019, 9103],
    [users.storeMgr.id, 9014, null],
  ];
  for (const [uid, roleCode, poType] of assignments) {
    await outerClient.query(
      `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
       VALUES ($1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::bigint)`,
      [uid, store.storeId, roleCode, poType, users.projHead.id],
    );
  }

  // Out-of-city City FM (HYD) — covers a different city than the BLR store
  const hydUser = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.app_user (
       email_ci, display_name, is_outside, vendor_company_id, reporting_manager_id, active, extra_fields_json
     ) VALUES ($1, 'Syn City FM HYD', false, NULL, $2::bigint, true, '{"synthetic":true,"fixture":"rls-cpo"}'::jsonb)
     RETURNING id::text AS id`,
    ['syn.cityfm.hyd.cpo@ops.example.invalid', users.centralFm.id],
  );
  const hydCityFmUserId = hydUser.rows[0]?.id;
  if (!hydCityFmUserId) throw new Error('Failed to insert HYD city FM');
  await outerClient.query(
    `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id, granted_by)
     VALUES ($1::bigint, 9012::smallint, $2::bigint, $3::bigint)`,
    [hydCityFmUserId, cities.hyd, users.toolAdmin.id],
  );

  // Masters: idempotent — a no-op when tvastar_test is already seeded, rolled back otherwise.
  await seedCpoPhase2Masters(spPool, SEED_DATA_DIR);

  const policyMv = await outerClient.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.master_version
      WHERE kind_code = $1 AND sub_key = '' AND version_no = 1`,
    [MASTER_KIND_CPO.POLICY_MATRIX],
  );
  const policyMvId = policyMv.rows[0]?.id;
  const comp = await outerClient.query<{ id: string; trade_code: number }>(
    `SELECT id::text AS id, trade_code FROM tvastar.cpo_component WHERE active = true ORDER BY id LIMIT 1`,
  );
  const fault = await outerClient.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.cpo_fault WHERE active = true ORDER BY id LIMIT 1`,
  );
  const compRow = comp.rows[0];
  const faultId = fault.rows[0]?.id;
  if (!policyMvId || !compRow || !faultId) {
    throw new Error('CPO masters missing after seedCpoPhase2Masters');
  }

  // Tickets: one store-less quarantined/underivable (5830) ticket + one store-bound ticket
  const nullTicket = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_ticket (idempotency_key, store_id, triage_state_code, subject)
     VALUES (gen_random_uuid(), NULL, $1::smallint, 'RLS CPO null-store underivable ticket')
     RETURNING id::text AS id`,
    [CPO_TRIAGE_STATE.UNDERIVABLE_SITE],
  );
  const storeTicket = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_ticket (idempotency_key, store_id, triage_state_code, subject)
     VALUES (gen_random_uuid(), $1::bigint, $2::smallint, 'RLS CPO store-bound ticket')
     RETURNING id::text AS id`,
    [store.storeId, CPO_TRIAGE_STATE.CLASSIFIED_AND_ROUTED],
  );
  const nullStoreTicketId = nullTicket.rows[0]?.id;
  const storeTicketId = storeTicket.rows[0]?.id;
  if (!nullStoreTicketId || !storeTicketId) throw new Error('Failed to insert cpo_ticket fixtures');

  // Issue assigned to Vendor A (never Vendor B)
  const issue = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue (
       ticket_id, ordinal, store_id, intake_source_code, trade_code, component_id, fault_id,
       affected_code, policy_master_version_id, severity_code, entitlement_band_code,
       containment_hours, assigned_vendor_company_id
     ) VALUES (
       $1::bigint, 0, $2::bigint, $3::smallint, $4::smallint, $5::bigint, $6::bigint,
       $7::smallint, $8::bigint, $9::smallint, $10::smallint, 168, $11::bigint
     )
     RETURNING id::text AS id`,
    [
      storeTicketId,
      store.storeId,
      CPO_INTAKE_SOURCE.TVASTAR_WEB_PHONE,
      compRow.trade_code,
      compRow.id,
      faultId,
      CPO_AFFECTED.STAFF_WORKING_CONDITIONS,
      policyMvId,
      CPO_SEVERITY.SEV_4_OPERATOR_INCONVENIENCE,
      CPO_ENTITLEMENT_BAND.E4,
      vendors.buildA,
    ],
  );
  const issueId = issue.rows[0]?.id;
  if (!issueId) throw new Error('Failed to insert cpo_issue fixture');

  const override = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue_override (issue_id, store_id, overridden_severity_code, reason, actor_user_id)
     VALUES ($1::bigint, $2::bigint, $3::smallint, 'RLS E5 immutability probe override', $4::bigint)
     RETURNING id::text AS id`,
    [issueId, store.storeId, CPO_SEVERITY.SEV_3_CUSTOMER_IMPRESSION, users.centralFm.id],
  );
  const overrideId = override.rows[0]?.id;
  if (!overrideId) throw new Error('Failed to insert cpo_issue_override fixture');

  const syncRun = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_osticket_sync_run (idempotency_key, action_name, actor_user_id, status_code)
     VALUES (gen_random_uuid(), 'rls_cpo_probe', $1::bigint, 3860::smallint)
     RETURNING id::text AS id`,
    [users.centralFm.id],
  );
  const syncRunId = syncRun.rows[0]?.id;
  if (!syncRunId) throw new Error('Failed to insert cpo_osticket_sync_run fixture');

  // Two uploaded_po_line rows on the store's upkeep/build PO for the DMW-233 dedupe probe
  const poLineIds: string[] = [];
  for (const lineNo of [9001, 9002]) {
    const line = await outerClient.query<{ id: string }>(
      `INSERT INTO tvastar.uploaded_po_line (
         uploaded_po_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise
       ) VALUES ($1::bigint, $2, NULL, 'RLS CPO upkeep line', 'nos', 1, 100000, 1800, 100000)
       RETURNING id::text AS id`,
      [store.uploadedPoId, lineNo],
    );
    const id = line.rows[0]?.id;
    if (!id) throw new Error('Failed to insert uploaded_po_line fixture');
    poLineIds.push(id);
  }

  // Vendor A's own repair-invoice cost on the issue (DMW-185/186 positive/negative probe row)
  const cost = await outerClient.query<{ id: string }>(
    `INSERT INTO tvastar.cpo_issue_cost (
       issue_id, store_id, cost_kind_code, vendor_company_id, gross_paise, recorded_by
     ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, 590000, $5::bigint)
     RETURNING id::text AS id`,
    [issueId, store.storeId, CPO_COST_KIND.REPAIR_INVOICE, vendors.buildA, users.procurement.id],
  );
  const vendorACostId = cost.rows[0]?.id;
  if (!vendorACostId) throw new Error('Failed to insert cpo_issue_cost fixture');

  return {
    seeded,
    storeId: store.storeId,
    hydCityFmUserId,
    nullStoreTicketId,
    storeTicketId,
    issueId,
    overrideId,
    syncRunId,
    vendorACostId,
    poLineIds: [poLineIds[0]!, poLineIds[1]!],
    recordedByUserId: users.procurement.id,
  };
}

async function countByIds(
  pool: PoolLike,
  scope: UserScopeContext,
  table: string,
  id: string,
): Promise<number> {
  return withRlsTx(pool, scope, async (tx) => {
    const res = await tx.query<{ cnt: string }>(
      `SELECT count(*)::text AS cnt FROM tvastar.${table} WHERE id = $1::bigint`,
      [id],
    );
    return Number(res.rows[0]?.cnt ?? '0');
  });
}

describe('PostgreSQL CPO ticketing NOBYPASSRLS isolation & immutability (016 C02)', () => {
  let pool: Pool;
  let outerClient: PoolClient;
  let spPool: PoolLike;
  let world: CpoWorld;
  const scopeByRole = new Map<number, UserScopeContext>();
  let hydCityFmScope: UserScopeContext;
  let vendorBScope: UserScopeContext;

  const scopeFor = (roleCode: number): UserScopeContext => {
    const s = scopeByRole.get(roleCode);
    if (!s) throw new Error(`Missing resolved scope for role ${roleCode}`);
    return s;
  };

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      applicationName: 'tvastar-rls-cpo-test',
    });

    outerClient = await pool.connect();
    await outerClient.query('BEGIN');
    await outerClient.query('SET LOCAL search_path = tvastar, public');
    spPool = createSavepointPoolAdapter(outerClient);

    world = await seedCpoWorld(outerClient, spPool);
    invalidateRolePolicyCache();

    const { users, byRoleCode } = world.seeded;
    for (const roleCode of [
      9005, 9008, 9010, 9012, 9013, 9014, 9016, REPORTER_TEST_ROLE_CODE, 9019, 9020,
    ]) {
      const user = byRoleCode.get(roleCode);
      if (!user) throw new Error(`Missing seeded user for role ${roleCode}`);
      scopeByRole.set(
        roleCode,
        await resolveUserScope(outerClient, user.id, { bypassCache: true }),
      );
    }
    hydCityFmScope = await resolveUserScope(outerClient, world.hydCityFmUserId, {
      bypassCache: true,
    });
    vendorBScope = await resolveUserScope(outerClient, users.vendorB.id, { bypassCache: true });
  });

  afterAll(async () => {
    try {
      await outerClient.query('ROLLBACK');
    } finally {
      outerClient.release();
      invalidateRolePolicyCache();
      await pool.end();
    }
  });

  it('fails closed unless tvastar_app is NOSUPERUSER + NOBYPASSRLS, and all 15 CPO tables are ENABLE+FORCE RLS (85 total)', async () => {
    const roleCheck = await pool.query<{
      current_user: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT current_user, r.rolsuper, r.rolbypassrls
         FROM pg_roles r WHERE r.rolname = current_user`,
    );
    expect(roleCheck.rows[0]).toEqual({
      current_user: 'tvastar_app',
      rolsuper: false,
      rolbypassrls: false,
    });

    const res = await pool.query<{
      table_name: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `SELECT c.relname AS table_name, c.relrowsecurity, c.relforcerowsecurity
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'tvastar' AND c.relkind = 'r' AND c.relname = ANY ($1::text[])
        ORDER BY c.relname`,
      [CPO_TABLES],
    );
    expect(res.rows.map((r) => r.table_name)).toEqual([...CPO_TABLES].sort());
    for (const row of res.rows) {
      expect(row.relrowsecurity, `${row.table_name} ENABLE RLS`).toBe(true);
      expect(row.relforcerowsecurity, `${row.table_name} FORCE RLS`).toBe(true);
    }

    const total = await pool.query<{ cnt: string }>(
      `SELECT count(*)::text AS cnt
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'tvastar' AND c.relkind = 'r' AND c.relforcerowsecurity = true`,
    );
    expect(Number(total.rows[0]?.cnt)).toBe(85);
  });

  it('cpo_repair_rate_card_row (DM-W307): 570 rows to procurement/cpo, exact 0 to every non-commercial role + vendor', async () => {
    for (const roleCode of [9008, 9016]) {
      const cnt = await withRlsTx(spPool, scopeFor(roleCode), async (tx) => {
        const res = await tx.query<{ cnt: string }>(
          `SELECT count(*)::text AS cnt FROM tvastar.cpo_repair_rate_card_row`,
        );
        return Number(res.rows[0]?.cnt);
      });
      expect(cnt, `role ${roleCode} must see the full ${RATE_CARD_ROWS}-row rate card`).toBe(
        RATE_CARD_ROWS,
      );
    }

    // city_fm, central_fm, store_mgr, reporter, retail_head, tool_admin, vendor
    for (const roleCode of [9012, 9013, 9014, REPORTER_TEST_ROLE_CODE, 9005, 9020, 9019]) {
      const cnt = await withRlsTx(spPool, scopeFor(roleCode), async (tx) => {
        const res = await tx.query<{ cnt: string }>(
          `SELECT count(*)::text AS cnt FROM tvastar.cpo_repair_rate_card_row`,
        );
        return Number(res.rows[0]?.cnt);
      });
      expect(cnt, `role ${roleCode} must see exactly 0 rate-card rows`).toBe(0);
    }
  });

  it('cpo_issue_cost (DMW-185/186, DM-W307): finance, central_fm, covered city_fm and owning Vendor A see it; peers and others see exactly 0', async () => {
    const visible: ReadonlyArray<readonly [string, UserScopeContext]> = [
      ['finance 9010', scopeFor(9010)],
      ['central_fm 9013', scopeFor(9013)],
      ['covered city_fm 9012', scopeFor(9012)],
      ['owning vendor A 9019', scopeFor(9019)],
    ];
    for (const [label, scope] of visible) {
      expect(await countByIds(spPool, scope, 'cpo_issue_cost', world.vendorACostId), label).toBe(1);
    }

    const hidden: ReadonlyArray<readonly [string, UserScopeContext]> = [
      ['peer vendor B 9019', vendorBScope],
      ['out-of-city city_fm 9012 (HYD)', hydCityFmScope],
      ['store_mgr 9014', scopeFor(9014)],
      ['reporter 9026', scopeFor(REPORTER_TEST_ROLE_CODE)],
      ['retail_head 9005', scopeFor(9005)],
      ['tool_admin 9020', scopeFor(9020)],
    ];
    for (const [label, scope] of hidden) {
      expect(await countByIds(spPool, scope, 'cpo_issue_cost', world.vendorACostId), label).toBe(0);
    }
  });

  it('cpo_ticket store_id IS NULL + triage 5830: visible to central_fm and tool_admin, exact 0 to store_mgr, city_fm and vendor', async () => {
    for (const roleCode of [9013, 9020]) {
      expect(
        await countByIds(spPool, scopeFor(roleCode), 'cpo_ticket', world.nullStoreTicketId),
        `role ${roleCode}`,
      ).toBe(1);
    }
    for (const roleCode of [9014, 9012, 9019]) {
      expect(
        await countByIds(spPool, scopeFor(roleCode), 'cpo_ticket', world.nullStoreTicketId),
        `role ${roleCode}`,
      ).toBe(0);
    }
    expect(await countByIds(spPool, vendorBScope, 'cpo_ticket', world.nullStoreTicketId)).toBe(0);
    expect(await countByIds(spPool, hydCityFmScope, 'cpo_ticket', world.nullStoreTicketId)).toBe(0);
  });

  it('E5: tvastar_app can never UPDATE/DELETE cpo_issue_override or cpo_osticket_sync_run (42501 / 55000)', async () => {
    const privilege = await pool.query<{ table_name: string; upd: boolean; del: boolean }>(
      `SELECT t AS table_name,
              has_table_privilege('tvastar_app', 'tvastar.' || t, 'UPDATE') AS upd,
              has_table_privilege('tvastar_app', 'tvastar.' || t, 'DELETE') AS del
         FROM unnest(ARRAY['cpo_issue_override','cpo_osticket_sync_run']) AS t`,
    );
    for (const row of privilege.rows) {
      expect(row.upd, `${row.table_name} UPDATE privilege`).toBe(false);
      expect(row.del, `${row.table_name} DELETE privilege`).toBe(false);
    }

    const targets: ReadonlyArray<readonly [string, string, string]> = [
      ['cpo_issue_override', 'reason', world.overrideId],
      ['cpo_osticket_sync_run', 'action_name', world.syncRunId],
    ];
    for (const [table, column, id] of targets) {
      const updCode = await pgErrorCodeOf(() =>
        withWorkerTx(spPool, { commercial: true }, (tx) =>
          tx.query(`UPDATE tvastar.${table} SET ${column} = 'tampered-value-xx' WHERE id = $1::bigint`, [
            id,
          ]),
        ),
      );
      expect(['42501', '55000'], `${table} UPDATE must be rejected, got ${updCode}`).toContain(
        updCode,
      );

      const delCode = await pgErrorCodeOf(() =>
        withWorkerTx(spPool, { commercial: true }, (tx) =>
          tx.query(`DELETE FROM tvastar.${table} WHERE id = $1::bigint`, [id]),
        ),
      );
      expect(['42501', '55000'], `${table} DELETE must be rejected, got ${delCode}`).toContain(
        delCode,
      );
    }

    // Rows survive the rejected mutations
    const still = await withWorkerTx(spPool, { commercial: true }, async (tx: Queryable) => {
      const o = await tx.query<{ reason: string }>(
        `SELECT reason FROM tvastar.cpo_issue_override WHERE id = $1::bigint`,
        [world.overrideId],
      );
      const r = await tx.query<{ action_name: string }>(
        `SELECT action_name FROM tvastar.cpo_osticket_sync_run WHERE id = $1::bigint`,
        [world.syncRunId],
      );
      return { reason: o.rows[0]?.reason, action: r.rows[0]?.action_name };
    });
    expect(still).toEqual({
      reason: 'RLS E5 immutability probe override',
      action: 'rls_cpo_probe',
    });
  });

  it('DMW-233: cpo_issue_cost_upkeep_po_line_uidx rejects a 2nd non-5770 cost on the same PO line (23505), allows re-link after 5770', async () => {
    const [lineId] = world.poLineIds;
    const insertUpkeepCost = (tx: Queryable): Promise<{ rows: { id: string }[] }> =>
      tx.query<{ id: string }>(
        `INSERT INTO tvastar.cpo_issue_cost (
           issue_id, store_id, cost_kind_code, uploaded_po_line_id, vendor_company_id, gross_paise, recorded_by
         ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::bigint, 100000, $6::bigint)
         RETURNING id::text AS id`,
        [
          world.issueId,
          world.storeId,
          CPO_COST_KIND.UPKEEP_PO_LINK,
          lineId,
          world.seeded.vendors.buildA,
          world.recordedByUserId,
        ],
      );

    const first = await withWorkerTx(spPool, { commercial: true }, insertUpkeepCost);
    const firstId = first.rows[0]?.id;
    if (!firstId) throw new Error('first upkeep cost insert returned no id');

    const dupCode = await pgErrorCodeOf(() =>
      withWorkerTx(spPool, { commercial: true }, insertUpkeepCost),
    );
    expect(dupCode).toBe('23505');

    // Transition the prior row to Superseded/Refused (5770): the PO line becomes re-linkable
    await withWorkerTx(spPool, { commercial: true }, (tx) =>
      tx.query(`UPDATE tvastar.cpo_issue_cost SET status_code = $2::smallint WHERE id = $1::bigint`, [
        firstId,
        CPO_ISSUE_COST_STATUS.SUPERSEDED_OR_REFUSED,
      ]),
    );
    const relinked = await withWorkerTx(spPool, { commercial: true }, insertUpkeepCost);
    expect(relinked.rows[0]?.id).toBeTruthy();
    expect(relinked.rows[0]?.id).not.toBe(firstId);

    // ...and the re-linked (active) row again blocks a third active claim
    const thirdCode = await pgErrorCodeOf(() =>
      withWorkerTx(spPool, { commercial: true }, insertUpkeepCost),
    );
    expect(thirdCode).toBe('23505');
  });
});
