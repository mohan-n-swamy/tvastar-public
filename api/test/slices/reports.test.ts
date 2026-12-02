// rigor: small (leaf worker under repo-root .rigor.md)
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { ProgrammeProgressResponseSchema } from '../../../packages/contracts/src/api/reports.js';
import { parseApiEnv } from '../../src/config/env.js';
import { buildApiServer } from '../../src/server.js';
import { registerReportsRoutes } from '../../src/modules/reports/index.js';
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

function take<T>(res: Injected, status: number): T {
  const parsed = res.statusCode === 200 || res.statusCode === 403 || res.statusCode === 422 ? safeJson(res) : safeJson(res);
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

describe('Release 2 reports (013)', () => {
  let rawPool: Pool;

  beforeAll(() => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
  });

  afterAll(async () => {
    await rawPool.end();
  });

  it('serves all 7 report screens, 8 InfraLead metrics, commercial redaction, and CSV export', async () => {
    const outer = await rawPool.connect();
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer, 'rep4c');
      const blr = await createStoreAtStage(outer, 'live', {
        cityCode: 'BLR',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: 'Report BLR Live',
      });
      const mum = await createStoreAtStage(outer, 'live', {
        cityCode: 'MUM',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: 'Report MUM Live',
      });

      await outer.query(
        `SELECT set_config('app.scope_all', 'on', true),
                set_config('app.commercial_allowed', 'on', true),
                set_config('app.user_id', $1, true),
                set_config('app.role_codes', '9003', true)`,
        [seeded.users.projHead.id],
      );
      await outer.query(
        `UPDATE tvastar.store_estimate
            SET boq_total_paise = 150000000,
                outside_boq_total_paise = 0,
                grand_total_paise = 150000000
          WHERE id = $1::bigint`,
        [blr.storeEstimateId],
      );
      await outer.query(
        `UPDATE tvastar.store
            SET extra_fields_json = extra_fields_json || '{"lane":"=HYPERLINK(1)"}'::jsonb
          WHERE id = $1::bigint`,
        [blr.storeId],
      );
      const deviation = await outer.query<{ id: string }>(
        `INSERT INTO tvastar.design_deviation (
           store_id, version_no, status_code, requested_by, description, days_delta
         ) VALUES ($1::bigint, 1, 2340, $2::bigint, 'Synthetic canopy shift', 3)
         RETURNING id::text AS id`,
        [blr.storeId, seeded.users.pm.id],
      );
      await outer.query(
        `INSERT INTO tvastar.design_deviation_commercial (
           design_deviation_id, store_id, cost_delta_paise, assessed_by
         ) VALUES ($1::bigint, $2::bigint, 500000, $3::bigint)`,
        [deviation.rows[0]?.id, blr.storeId, seeded.users.projHead.id],
      );

      const env = parseApiEnv({
        TVASTAR_ENV: 'test',
        NODE_ENV: 'test',
        TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
        AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
      });
      const { app } = await buildApiServer({
        env,
        pool: spPool,
        extraRegistrars: [(server, ctx) => registerReportsRoutes(server, ctx.moduleDeps)],
      });

      try {
        const login = async (email: string, device: string): Promise<string> => {
          const res = await app.inject({
            method: 'POST',
            url: '/api/v1/dev/login-as',
            payload: { email_ci: email, client_kind_code: 9498, device_id: device },
          });
          const body = take<{ data: { access_token: string } }>(res, 200);
          return body.data.access_token;
        };
        const get = (token: string, url: string) =>
          app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });

        const proj = await login(seeded.users.projHead.emailCi, 'device-rep-proj');
        const south = await login(seeded.users.retailHeadSouth.emailCi, 'device-rep-south');
        const allIndia = await login(seeded.users.retailHeadAllIndia.emailCi, 'device-rep-all');
        const west = await login(seeded.users.retailHeadWest.emailCi, 'device-rep-west');
        const vp = await login(seeded.users.vpRetail.emailCi, 'device-rep-vp');
        const pm = await login(seeded.users.pm.emailCi, 'device-rep-pm');
        const cityFm = await login(seeded.users.cityFmBlr.emailCi, 'device-rep-fm');
        const centralFm = await login(seeded.users.centralFm.emailCi, 'device-rep-cfm');

        const deniedProgress = take<{ error: { code: string } }>(
          await get(pm, '/api/v1/reports/programme-progress'),
          403,
        );
        expect(deniedProgress.error.code).toBe('FORBIDDEN_ROLE');

        const deniedPayments = take<{ error: { code: string } }>(
          await get(south, '/api/v1/reports/payments'),
          403,
        );
        expect(deniedPayments.error.code).toBe('FORBIDDEN_ROLE');

        const unknown = take<{ error: { code: string } }>(
          await get(proj, '/api/v1/reports/programme-progress?foo=1'),
          422,
        );
        expect(unknown.error.code).toBe('VALIDATION_FAILED');

        const progressUrl = `/api/v1/reports/programme-progress?city_id=${blr.cityId}`;
        const aliasUrl = `/api/v1/reports/progress?city_id=${blr.cityId}`;
        const projBody = take<{ data: Record<string, unknown> }>(await get(proj, progressUrl), 200);
        const aliasBody = take<{ data: Record<string, unknown> }>(await get(proj, aliasUrl), 200);
        const parsed = ProgrammeProgressResponseSchema.safeParse(projBody.data);
        if (!parsed.success) {
          throw new Error(parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n'));
        }
        expect(ProgrammeProgressResponseSchema.safeParse(aliasBody.data).success).toBe(true);
        const data = parsed.data;
        expect(data.report_meta.commercial_visible).toBe(true);
        expect(data.health_counts).toEqual({ green_count: 0, amber_count: 0, red_count: 0, total_count: 0 });
        expect(data.cost_summary).not.toBeNull();
        expect(data.cost_summary?.approved_estimate_paise).toBeGreaterThanOrEqual(150_000_000);
        expect(data.cost_per_sqft).not.toBeNull();
        expect(data.cost_per_sqft?.estimated.total_paise).toBeGreaterThanOrEqual(150_000_000);
        expect(data.stores_above_capex_threshold?.stores_above_threshold_count).toBeGreaterThanOrEqual(1);
        expect(data.stores_above_capex_threshold?.threshold_paise).toBeGreaterThan(0);
        expect(data.signoff_to_golive.store_count).toBeGreaterThanOrEqual(1);
        expect(data.signoff_to_golive.unit).toBe('calendar_days');
        expect(data.stores_within_16_days.occ_cap_days).toBe(16);
        expect(data.stores_within_16_days.completed_count).toBeGreaterThanOrEqual(1);
        expect(data.day16_to_golive.store_count).toBeGreaterThanOrEqual(1);
        expect(data.property_funnel.shortlisted_count).toBeGreaterThanOrEqual(1);
        expect(data.design_deviations.approved_count).toBeGreaterThanOrEqual(1);
        expect(data.design_deviations.commercial_cost_delta?.approved_cost_delta_total_paise).toBeGreaterThanOrEqual(500_000);
        expect(data.snags_per_store.store_count).toBeGreaterThanOrEqual(1);
        expect(data.site_to_retail.overall.store_count).toBeGreaterThanOrEqual(1);
        if (data.site_to_retail.overall.store_count === 1) {
          expect(data.site_to_retail.overall.p50_days).toBe(7);
          expect(data.site_to_retail.overall.p90_days).toBe(7);
        }
        if (data.stores_within_16_days.completed_count === 1) {
          expect(data.stores_within_16_days.p50_build_days).toBe(16);
          expect(data.stores_within_16_days.share_pct).toBe(100);
          expect(data.stores_within_16_days.delivered_within_cap_count).toBe(1);
        }
        if (data.day16_to_golive.store_count === 1) expect(data.day16_to_golive.p50_days).toBe(1);
        if (data.design_deviations.approved_count === 1) expect(data.design_deviations.approved_days_delta_p50).toBe(3);

        const southBody = take<{ data: { report_meta: { commercial_visible: boolean; omissions: Array<{ code: string }> }; property_funnel: { shortlisted_count: number }; cost_summary: unknown; cost_per_sqft: unknown; stores_above_capex_threshold: unknown; design_deviations: { commercial_cost_delta: unknown; approved_count: number }; signoff_to_golive: { store_count: number } } }>(
          await get(south, '/api/v1/reports/programme-progress'),
          200,
        );
        expect(southBody.data.report_meta.commercial_visible).toBe(false);
        expect(southBody.data.report_meta.omissions.map((item) => item.code)).toContain('COMMERCIAL_HIDDEN');
        expect(southBody.data.cost_summary).toBeNull();
        expect(southBody.data.cost_per_sqft).toBeNull();
        expect(southBody.data.stores_above_capex_threshold).toBeNull();
        expect(southBody.data.design_deviations.commercial_cost_delta).toBeNull();
        expect(southBody.data.design_deviations.approved_count).toBeGreaterThanOrEqual(1);
        expect(southBody.data.property_funnel.shortlisted_count).toBeGreaterThanOrEqual(1);
        expect(southBody.data.signoff_to_golive.store_count).toBeGreaterThanOrEqual(1);

        const allBody = take<{ data: { property_funnel: { shortlisted_count: number } } }>(
          await get(allIndia, '/api/v1/reports/progress'),
          200,
        );
        const westBody = take<{ data: { property_funnel: { shortlisted_count: number }; cost_summary: unknown } }>(
          await get(west, '/api/v1/reports/programme-progress'),
          200,
        );
        expect(westBody.data.property_funnel.shortlisted_count).toBeGreaterThanOrEqual(1);
        expect(westBody.data.cost_summary).toBeNull();
        expect(allBody.data.property_funnel.shortlisted_count).toBeGreaterThan(southBody.data.property_funnel.shortlisted_count);
        expect(allBody.data.property_funnel.shortlisted_count).toBeGreaterThan(westBody.data.property_funnel.shortlisted_count);

        const southFilters = take<{ data: { zones: Array<{ id: string; zone_code: string; extra_fields_json: Record<string, unknown> }>; cities: Array<{ id: string }>; default_period: string } }>(
          await get(south, '/api/v1/reports/filters?screen_id=s_rep_progress'),
          200,
        );
        expect(southFilters.data.default_period).toBe('this_quarter');
        expect(southFilters.data.zones.length).toBeGreaterThan(0);
        expect(southFilters.data.zones.every((zone) => zone.id === seeded.zones.south)).toBe(true);
        expect(southFilters.data.cities.every((city) => city.id !== seeded.cities.mum)).toBe(true);
        expect(southFilters.data.zones[0]?.extra_fields_json).toBeTypeOf('object');

        const payFilters = take<{ data: { default_period: string } }>(
          await get(proj, '/api/v1/reports/filters?screen_id=s_rep_payments'),
          200,
        );
        expect(payFilters.data.default_period).toBe('all_open');

        const vpPay = take<{ data: { report_meta: { commercial_visible: boolean; omissions: Array<{ code: string }> }; tiles: Record<string, number>; held_cancelled_po_advances: unknown[]; paid_vs_due_by_store: unknown[] } }>(
          await get(vp, '/api/v1/reports/payments'),
          200,
        );
        expect(vpPay.data.report_meta.commercial_visible).toBe(false);
        expect(vpPay.data.report_meta.omissions.map((item) => item.code)).toContain('COMMERCIAL_HIDDEN');
        expect(Object.values(vpPay.data.tiles).every((value) => value === 0)).toBe(true);
        expect(vpPay.data.held_cancelled_po_advances).toEqual([]);
        expect(vpPay.data.paid_vs_due_by_store).toEqual([]);
        const vpRows = take<{ data: unknown[] }>(await get(vp, '/api/v1/reports/payments/rows'), 200);
        expect(vpRows.data).toEqual([]);
        const vpExport = take<{ error: { code: string } }>(
          await get(vp, '/api/v1/reports/payments/export?format=csv'),
          403,
        );
        expect(vpExport.error.code).toBe('FORBIDDEN_COMMERCIAL');

        const projPay = take<{ data: { tiles: { approved_estimate_paise: number }; currency_code: string } }>(
          await get(proj, '/api/v1/reports/payments'),
          200,
        );
        expect(projPay.data.currency_code).toBe('INR');
        expect(projPay.data.tiles.approved_estimate_paise).toBeGreaterThanOrEqual(150_000_000);
        expect(Number.isInteger(projPay.data.tiles.approved_estimate_paise)).toBe(true);

        const bottlenecks = take<{ data: { kaizen_href: string; site_to_retail: { overall: { store_count: number } } } }>(
          await get(proj, '/api/v1/reports/bottlenecks'),
          200,
        );
        expect(bottlenecks.data.kaizen_href).toBe('/insights/kaizen');
        expect(bottlenecks.data.site_to_retail.overall.store_count).toBeGreaterThanOrEqual(1);
        const vpBottlenecks = take<{ ok: boolean }>(await get(vp, '/api/v1/reports/bottlenecks'), 200);
        expect(vpBottlenecks.ok).toBe(true);

        const photos = take<{ data: { counts: Record<string, number>; report_date_ist: string; review_due_at_utc: string; primary_action_href: string } }>(
          await get(proj, '/api/v1/reports/photos'),
          200,
        );
        expect(photos.data.primary_action_href).toBe('/reports/photos');
        expect(Object.values(photos.data.counts).every((value) => Number.isInteger(value))).toBe(true);
        expect(photos.data.review_due_at_utc.endsWith('Z')).toBe(true);
        expect(/^\d{4}-\d{2}-\d{2}$/.test(photos.data.report_date_ist)).toBe(true);
        const pmPhotos = take<{ ok: boolean }>(await get(pm, '/api/v1/reports/photos'), 200);
        expect(pmPhotos.ok).toBe(true);
        const fmPhotos = take<{ error: { code: string } }>(await get(cityFm, '/api/v1/reports/photos'), 403);
        expect(fmPhotos.error.code).toBe('FORBIDDEN_ROLE');

        const timeline = take<{ data: { stages: unknown[]; store_id: string } }>(
          await get(proj, `/api/v1/reports/timeline/${blr.storeId}`),
          200,
        );
        expect(timeline.data.stages).toHaveLength(7);
        expect(timeline.data.store_id).toBe(blr.storeId);
        const pmTimeline = take<{ data: { stages: unknown[] } }>(
          await get(pm, `/api/v1/reports/timeline/${blr.storeId}`),
          200,
        );
        expect(pmTimeline.data.stages).toHaveLength(7);
        const hiddenTimeline = take<{ error: { code: string } }>(
          await get(south, `/api/v1/reports/timeline/${blr.storeId}`),
          403,
        );
        expect(hiddenTimeline.error.code).toBe('FORBIDDEN_ROLE');

        const fmDocs = take<{ data: { stages: unknown[]; commercial_slots: Array<{ slot_key: string; exists_flag: boolean }> } }>(
          await get(cityFm, `/api/v1/reports/documents/${blr.storeId}`),
          200,
        );
        expect(fmDocs.data.stages).toHaveLength(4);
        expect(fmDocs.data.commercial_slots).toHaveLength(2);
        expect(fmDocs.data.commercial_slots.map((slot) => slot.slot_key).sort()).toEqual(['final_bill', 'store_estimate']);
        const estimateSlot = fmDocs.data.commercial_slots.find((slot) => slot.slot_key === 'store_estimate');
        expect(estimateSlot?.exists_flag).toBe(true);
        expect(JSON.stringify(fmDocs.data)).not.toContain('_paise');
        const centralDocs = take<{ data: { commercial_slots: unknown[] } }>(
          await get(centralFm, `/api/v1/reports/documents/${blr.storeId}`),
          200,
        );
        expect(centralDocs.data.commercial_slots).toHaveLength(2);

        const southRisks = take<{ data: { tiles: Array<{ risk_kind: string; open_count: number; p50_age_days: number | null }>; rows: unknown[] } }>(
          await get(south, '/api/v1/reports/risks'),
          200,
        );
        expect(southRisks.data.tiles.map((tile) => tile.risk_kind)).toEqual([
          'tdd_risk',
          'hard_blocker',
          'late_store',
          'unfit_store',
          'bill_over_po',
          'compliance_gap',
        ]);
        expect(JSON.stringify(southRisks.data)).not.toContain('_paise');
        const vpRisks = take<{ ok: boolean }>(await get(vp, '/api/v1/reports/risks'), 200);
        expect(vpRisks.ok).toBe(true);
        const projRisks = take<{ data: { tiles: unknown[] } }>(await get(proj, '/api/v1/reports/risks'), 200);
        expect(projRisks.data.tiles).toHaveLength(6);

        const csvRes = await get(south, '/api/v1/reports/progress/export?format=csv');
        expect(csvRes.statusCode).toBe(200);
        const csv = csvRes.body;
        expect(csv.charCodeAt(0)).toBe(0xfeff);
        expect(csv).toContain("'=HYPERLINK");
        expect(csv).not.toContain('150000000');
        expect(String(csvRes.headers['content-type'])).toContain('text/csv');
        expect(String(csvRes.headers['cache-control'])).toContain('no-store');

        const audit = await outer.query<{
          event_type_code: number;
          actor_user_id: string;
          store_id: string | null;
          subject_table: string;
          subject_id: string;
          origin_code: number;
          delta_json: { reason_code?: string; row_count?: number; format?: string };
        }>(
          `SELECT event_type_code, actor_user_id::text, store_id::text, subject_table, subject_id, origin_code, delta_json
             FROM tvastar.audit_event
            WHERE event_type_code = 9987
              AND actor_user_id = $1::bigint
            ORDER BY id DESC
            LIMIT 1`,
          [seeded.users.retailHeadSouth.id],
        );
        const event = audit.rows[0];
        expect(event?.origin_code).toBe(9901);
        expect(event?.store_id).toBeNull();
        expect(event?.subject_table).toBe('report_export');
        expect(event?.subject_id).toBe('s_rep_progress');
        expect(event?.delta_json.reason_code).toBe('report_exported');
        expect(event?.delta_json.format).toBe('csv');
        expect(event?.delta_json.row_count).toBeGreaterThanOrEqual(1);
        expect(JSON.stringify(event?.delta_json)).not.toContain('@');
        expect(JSON.stringify(event?.delta_json)).not.toContain('HYPERLINK');

        const riskCsv = await get(proj, '/api/v1/reports/risks/export?format=csv');
        expect(riskCsv.statusCode).toBe(200);
        expect(riskCsv.body.charCodeAt(0)).toBe(0xfeff);
        const bottleCsv = await get(vp, '/api/v1/reports/bottlenecks/export?format=csv');
        expect(bottleCsv.statusCode).toBe(200);

        expect(mum.storeId).not.toBe(blr.storeId);
      } finally {
        await app.close();
      }
    } finally {
      await outer.query('ROLLBACK');
      outer.release();
    }
  }, 180_000);
});
