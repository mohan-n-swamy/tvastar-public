// rigor: small (leaf worker under repo-root .rigor.md)
import { assertIsolatedDatabase, createDbPool } from '@tvastar/db';
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createStoreAtStage } from '../fixtures/store-at.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

// Exact 55 append_only() tables: 51 from specs/015-tvastra-lld/10-schema.sql §16 & 17-repo-build-deploy.md §3.3
// + 4 CPO tables from 0005_cpo_ticketing (cpo_issue_override, cpo_osticket_sync_run, cpo_issue_report, cpo_issue_link)
const EXPECTED_APPEND_ONLY_TABLES: readonly string[] = [
  'accepted_risk_entry',
  'agency_points_config',
  'agreement_record',
  'ai_run',
  'asset_modification_asset_link',
  'asset_modification_estimate',
  'asset_tag_print',
  'asset_verification_scan',
  'audit_event',
  'boq_template_line',
  'checklist_template',
  'checklist_template_item',
  'cpo_issue_override',
  'cpo_osticket_sync_run',
  'cpo_issue_report',
  'cpo_issue_link',
  'daily_update_direction',
  'daily_update_photo_link',
  'daily_update_version',
  'day_limit_row',
  'delay_claim_version',
  'design_pack_vm_file',
  'design_rule_book_row',
  'design_rule_exception',
  'file_blob',
  'file_policy_row',
  'go_live_record',
  'handover_doc_slot',
  'house_rule_row',
  'hr_legal_review_memo',
  'layout_template',
  'lesson_comment',
  'master_version',
  'migration',
  'mis_pack_snapshot',
  'opening_target',
  'payment_record',
  'pm_measures_notice_ack',
  'procurement_exception_note',
  'quality_check_retest_log',
  'rate_contract_line',
  'schedule_template_item',
  'score_event',
  'sdr_format_template',
  'snag_detail_version',
  'store_city_correction',
  'store_file_link',
  'store_review',
  'store_review_section',
  'tdd_assessment',
  'tdd_risk_note_confirmation',
  'unmet_condition_estimate',
  'upkeep_reminder_completion',
  'watched_threshold_row',
  'work_category_po_map',
].sort();

const EXPECTED_EPHEMERAL_DELETE_TABLES: readonly string[] = [
  'api_idempotency',
  'auth_oauth_state',
  'auth_otp',
  'auth_rate_limit',
  'auth_session',
  'boq_line_po_coverage',
  'file_upload_session',
].sort();

function quoteIdent(ident: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(ident)) {
    throw new Error(`Unsafe SQL identifier: ${ident}`);
  }
  return `"${ident}"`;
}

function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

async function runRolledBack(pool: Pool, fn: (client: PoolClient) => Promise<void>): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = tvastar, public');
    await fn(client);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
  }
}

describe('PostgreSQL 18.7 append-only immutability security gate (E5, DM-W452)', () => {
  let pool: Pool;

  beforeAll(() => {
    assertIsolatedDatabase(TEST_DB_URL);
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      applicationName: 'tvastar-audit-immutability-test',
    });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('connects strictly as non-owner NOBYPASSRLS role tvastar_app', async () => {
    const res = await pool.query<{
      current_user: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT
         current_user,
         r.rolsuper,
         r.rolbypassrls
       FROM pg_roles r
       WHERE r.rolname = current_user`,
    );
    expect(res.rows[0]).toEqual({
      current_user: 'tvastar_app',
      rolsuper: false,
      rolbypassrls: false,
    });
  });

  it('verifies all 55 append_only() triggers exist in tvastar and UPDATE/DELETE/TRUNCATE are revoked from tvastar_app', async () => {
    const trigRes = await pool.query<{ table_name: string }>(
      `SELECT DISTINCT c.relname AS table_name
         FROM pg_trigger t
         JOIN pg_class c ON c.oid = t.tgrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         JOIN pg_proc p ON p.oid = t.tgfoid
        WHERE n.nspname = 'tvastar'
          AND p.proname = 'append_only'
          AND NOT t.tgisinternal
        ORDER BY c.relname ASC`,
    );

    const actualTables = trigRes.rows.map((r) => r.table_name);
    expect(actualTables).toHaveLength(55);
    expect(actualTables).toEqual(EXPECTED_APPEND_ONLY_TABLES);

    const privRes = await pool.query<{
      table_name: string;
      can_update: boolean;
      can_delete: boolean;
      can_truncate: boolean;
    }>(
      `SELECT
         t.table_name,
         has_table_privilege('tvastar_app', 'tvastar.' || quote_ident(t.table_name), 'UPDATE') AS can_update,
         has_table_privilege('tvastar_app', 'tvastar.' || quote_ident(t.table_name), 'DELETE') AS can_delete,
         has_table_privilege('tvastar_app', 'tvastar.' || quote_ident(t.table_name), 'TRUNCATE') AS can_truncate
       FROM unnest($1::text[]) AS t(table_name)
       ORDER BY t.table_name ASC`,
      [actualTables],
    );

    for (const row of privRes.rows) {
      expect(row.can_update, `${row.table_name} must not grant UPDATE to tvastar_app`).toBe(false);
      expect(row.can_delete, `${row.table_name} must not grant DELETE to tvastar_app`).toBe(false);
      expect(row.can_truncate, `${row.table_name} must not grant TRUNCATE to tvastar_app`).toBe(
        false,
      );
    }

    // Verify DELETE is granted ONLY on the 7 ephemeral/rebuild tables (E17, 10-schema.sql §16)
    const delRes = await pool.query<{ table_name: string }>(
      `SELECT c.relname AS table_name
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'tvastar'
          AND c.relkind = 'r'
          AND has_table_privilege('tvastar_app', c.oid, 'DELETE')
        ORDER BY c.relname ASC`,
    );
    expect(delRes.rows.map((r) => r.table_name)).toEqual(EXPECTED_EPHEMERAL_DELETE_TABLES);

    // Verify v_stakeholder_scorecard_turns is read-only for tvastar_app (DM-W454)
    const viewPrivRes = await pool.query<{
      can_select: boolean;
      can_insert: boolean;
      can_update: boolean;
      can_delete: boolean;
    }>(
      `SELECT
         has_table_privilege('tvastar_app', 'tvastar.v_stakeholder_scorecard_turns', 'SELECT') AS can_select,
         has_table_privilege('tvastar_app', 'tvastar.v_stakeholder_scorecard_turns', 'INSERT') AS can_insert,
         has_table_privilege('tvastar_app', 'tvastar.v_stakeholder_scorecard_turns', 'UPDATE') AS can_update,
         has_table_privilege('tvastar_app', 'tvastar.v_stakeholder_scorecard_turns', 'DELETE') AS can_delete`,
    );
    expect(viewPrivRes.rows[0]).toEqual({
      can_select: true,
      can_insert: false,
      can_update: false,
      can_delete: false,
    });
  });

  it('dynamically rejects UPDATE and DELETE as tvastar_app across ALL 55 append_only() tables (42501 or 55000)', async () => {
    await runRolledBack(pool, async (client) => {
      // Enable full scope GUCs so FORCE RLS does not short-circuit before privilege/trigger enforcement.
      await client.query(`SELECT
        set_config('app.scope_all', 'on', true),
        set_config('app.commercial_allowed', 'on', true),
        set_config('app.settings_keeper', 'on', true),
        set_config('app.role_codes', '9003,9005,9008,9016,9020,9023', true)`);

      const tablesRes = await client.query<{ table_name: string; sample_col: string }>(
        `SELECT DISTINCT ON (c.relname)
           c.relname AS table_name,
           a.attname AS sample_col
         FROM pg_trigger t
         JOIN pg_class c ON c.oid = t.tgrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         JOIN pg_proc p ON p.oid = t.tgfoid
         JOIN pg_attribute a ON a.attrelid = c.oid
        WHERE n.nspname = 'tvastar'
          AND p.proname = 'append_only'
          AND NOT t.tgisinternal
          AND a.attnum > 0
          AND NOT a.attisdropped
          AND a.attidentity = ''
          AND a.attgenerated = ''
        ORDER BY c.relname ASC, a.attnum ASC`,
      );

      expect(tablesRes.rows).toHaveLength(55);

      let checkedUpdate = 0;
      let checkedDelete = 0;

      for (const { table_name: tableName, sample_col: sampleCol } of tablesRes.rows) {
        const tblSql = `tvastar.${quoteIdent(tableName)}`;
        const colSql = quoteIdent(sampleCol);

        // Dynamic UPDATE probe
        await client.query('SAVEPOINT sp_upd');
        let updCode: string | undefined;
        try {
          await client.query(`UPDATE ${tblSql} SET ${colSql} = ${colSql}`);
        } catch (err) {
          updCode = getPgErrorCode(err);
        } finally {
          await client.query('ROLLBACK TO SAVEPOINT sp_upd');
          await client.query('RELEASE SAVEPOINT sp_upd');
        }
        expect(
          ['42501', '55000'],
          `UPDATE on append-only ${tableName} must fail with 42501 or 55000 (got ${String(updCode)})`,
        ).toContain(updCode);
        checkedUpdate += 1;

        // Dynamic DELETE probe
        await client.query('SAVEPOINT sp_del');
        let delCode: string | undefined;
        try {
          await client.query(`DELETE FROM ${tblSql}`);
        } catch (err) {
          delCode = getPgErrorCode(err);
        } finally {
          await client.query('ROLLBACK TO SAVEPOINT sp_del');
          await client.query('RELEASE SAVEPOINT sp_del');
        }
        expect(
          ['42501', '55000'],
          `DELETE on append-only ${tableName} must fail with 42501 or 55000 (got ${String(delCode)})`,
        ).toContain(delCode);
        checkedDelete += 1;
      }

      expect(checkedUpdate).toBe(55);
      expect(checkedDelete).toBe(55);
    });
  });

  it('blocks asset DELETE and asset_tag_code UPDATE so minted asset_tag_code values are never reused (DM-W452)', async () => {
    await runRolledBack(pool, async (client) => {
      // Verify trigger asset_immutable_tag_code_trg exists on tvastar.asset
      const trgRes = await client.query<{ tgname: string }>(
        `SELECT t.tgname
           FROM pg_trigger t
           JOIN pg_class c ON c.oid = t.tgrelid
           JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'tvastar'
            AND c.relname = 'asset'
            AND t.tgname = 'asset_immutable_tag_code_trg'
            AND NOT t.tgisinternal`,
      );
      expect(trgRes.rows).toHaveLength(1);

      await client.query(`SELECT
        set_config('app.scope_all', 'on', true),
        set_config('app.commercial_allowed', 'on', true),
        set_config('app.role_codes', '9002,9012,9023', true)`);

      const fixture = await createStoreAtStage(client, 'ch2', { cityCode: 'BLR' });
      const userRes = await client.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.app_user WHERE email_ci = 'ts.pm@ops.example.invalid' LIMIT 1`,
      );
      const actorId = userRes.rows[0]?.id;
      expect(actorId).toBeDefined();

      const tagCode = `${fixture.storeCode ?? 'BLR0999'}-HVAC-001`;
      const assetRes = await client.query<{ id: string }>(
        `INSERT INTO tvastar.asset (
           store_id, asset_tag_code, category_code, name, cost_paise, currency_code, status_code, created_by
         ) VALUES (
           $1::bigint, $2, 9581::smallint, 'Synthetic Split AC', 4500000, 'INR', 6201::smallint, $3::bigint
         )
         RETURNING id::text AS id`,
        [fixture.storeId, tagCode, actorId],
      );
      const assetId = assetRes.rows[0]?.id;
      expect(assetId).toBeDefined();

      // 1. DELETE on asset must be blocked (42501 privilege revoke + 55000 asset_immutable_tag_code_trg defense-in-depth)
      await client.query('SAVEPOINT sp_asset_del');
      let deleteErrCode: string | undefined;
      try {
        await client.query(`DELETE FROM tvastar.asset WHERE id = $1::bigint`, [assetId]);
      } catch (err) {
        deleteErrCode = getPgErrorCode(err);
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT sp_asset_del');
        await client.query('RELEASE SAVEPOINT sp_asset_del');
      }
      expect(['42501', '55000']).toContain(deleteErrCode);

      // 2. Updating asset_tag_code must be rejected by asset_immutable_tag_code_trg (23514)
      await client.query('SAVEPOINT sp_asset_tag_upd');
      let tagUpdateErrCode: string | undefined;
      try {
        await client.query(
          `UPDATE tvastar.asset SET asset_tag_code = $2 WHERE id = $1::bigint`,
          [assetId, `${fixture.storeCode ?? 'BLR0999'}-HVAC-002`],
        );
      } catch (err) {
        tagUpdateErrCode = getPgErrorCode(err);
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT sp_asset_tag_upd');
        await client.query('RELEASE SAVEPOINT sp_asset_tag_upd');
      }
      expect(tagUpdateErrCode).toBe('23514');

      // 3. Retiring asset via status_code = 6203 without changing asset_tag_code succeeds cleanly
      const retireRes = await client.query<{ status_code: number }>(
        `UPDATE tvastar.asset
            SET status_code = 6203::smallint,
                disposition_note = 'Synthetic retirement test (DM-W452)',
                disposition_at = now(),
                disposition_by = $2::bigint,
                version = version + 1
          WHERE id = $1::bigint
          RETURNING status_code`,
        [assetId, actorId],
      );
      expect(Number(retireRes.rows[0]?.status_code)).toBe(6203);
    });
  });
});
