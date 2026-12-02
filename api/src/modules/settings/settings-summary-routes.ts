// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * `GET /api/v1/settings` — Settings landing summary for the web shell (`/settings` route).
 * Returns `{ sections, active_versions }`; commercial masters are redacted for callers without
 * commercial access (DM-W307). Reads are RLS-scoped through `withSettingsReadTx`.
 */
import type { FastifyInstance } from 'fastify';
import { replySuccess } from '../../http/error-handler.js';
import { nowOf } from '../shell/store-spine-service.js';
import {
  MASTER_CATALOGUE_MANIFEST,
  assertSettingsReader,
  resolveCaller,
  withSettingsReadTx,
  type SettingsRouteDeps,
} from './settings-helpers.js';

const SETTINGS_SECTIONS: ReadonlyArray<{ readonly key: string; readonly title: string; readonly path: string }> = [
  { key: 'home', title: 'Master home', path: '/settings/home' },
  { key: 'vendors', title: 'Vendors & agencies', path: '/settings/vendors' },
  { key: 'rates', title: 'Rate contracts', path: '/settings/rates' },
  { key: 'boq', title: 'BOQ templates', path: '/settings/boq' },
  { key: 'design', title: 'Design & rule book', path: '/settings/design' },
  { key: 'checklists', title: 'Checklists', path: '/settings/checklists' },
  { key: 'calendar', title: 'Calendar & day limits', path: '/settings/calendar' },
  { key: 'money', title: 'Money limits', path: '/settings/money' },
  { key: 'upkeep', title: 'Upkeep', path: '/settings/upkeep' },
  { key: 'zones', title: 'Zones', path: '/settings/zones' },
  { key: 'cities', title: 'Cities', path: '/settings/cities' },
  { key: 'clusters', title: 'Clusters', path: '/settings/clusters' },
];

interface ActiveVersionRow {
  readonly kind_code: number | string;
  readonly sub_key: string;
  readonly version_no: number | string;
  readonly effective_from: Date | string;
}

export function registerSettingsSummaryRoute(app: FastifyInstance, deps: SettingsRouteDeps): void {
  if (app.hasRoute({ method: 'GET', url: '/api/v1/settings' })) return;
  app.get('/api/v1/settings', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const now = nowOf(deps);
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      const ctx = await assertSettingsReader(tx, caller);
      const res = await tx.query<ActiveVersionRow>(
        `SELECT DISTINCT ON (mv.kind_code, mv.sub_key)
                mv.kind_code, mv.sub_key, mv.version_no, mv.effective_from
           FROM tvastar.master_version mv
          WHERE mv.effective_from <= $1::timestamptz
            AND (mv.effective_to IS NULL OR mv.effective_to > $1::timestamptz)
          ORDER BY mv.kind_code, mv.sub_key, mv.version_no DESC`,
        [now.toISOString()],
      );
      const byKey = new Map<string, ActiveVersionRow>();
      for (const row of res.rows) byKey.set(`${Number(row.kind_code)}:${row.sub_key}`, row);
      const commercialOk = caller.scope.commercialAllowed === true;
      const activeVersions = MASTER_CATALOGUE_MANIFEST.filter((entry) => commercialOk || !entry.is_commercial).map((entry) => {
        const hit = byKey.get(`${entry.kind_code}:${entry.sub_key}`);
        return {
          key: entry.key,
          title: entry.title,
          kind: entry.kind,
          list_no: entry.list_no,
          kind_code: entry.kind_code,
          sub_key: entry.sub_key,
          keeper_role_code: entry.keeper_role_code,
          route: entry.route,
          loaded: hit !== undefined,
          version_no: hit === undefined ? null : Number(hit.version_no),
          effective_from_utc:
            hit === undefined
              ? null
              : new Date(hit.effective_from).toISOString(),
        };
      });
      void ctx;
      return {
        sections: SETTINGS_SECTIONS,
        active_versions: activeVersions,
        summary: {
          total: activeVersions.length,
          loaded: activeVersions.filter((v) => v.loaded).length,
          owed: activeVersions.filter((v) => !v.loaded).length,
        },
      };
    });
    return replySuccess(req, reply, data, { serverTime: now });
  });
}
