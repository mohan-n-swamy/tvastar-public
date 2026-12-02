// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance } from 'fastify';
import { registerGeographyRoutes } from './geography-routes.js';
import { registerMasterListsRoutes } from './master-lists-routes.js';
import type { SettingsRouteDeps } from './settings-helpers.js';
import { registerSettingsScreensRoutes } from './settings-screens-routes.js';
import { registerSettingsSummaryRoute } from './settings-summary-routes.js';

export {
  ALLOWED_REVIEW_SOURCE_LINKS,
  MASTER_CATALOGUE_MANIFEST,
  SCREEN_STEP_MAP,
  assertCityInCallerScope,
  assertKeeperRole,
  assertSettingsReader,
  autoUpsertCatalogueItems,
  buildXlsxTemplateBuffer,
  insertMasterVersionWithSameDayGuard,
  loadActiveMasterVersion,
  queryCityReadiness,
  resolveCaller,
  type ActiveMasterVersionRow,
  type AutoUpsertCatalogueItemInput,
  type AutoUpsertCatalogueOptions,
  type AutoUpsertCatalogueResult,
  type CityReadinessRow,
  type InsertMasterVersionInput,
  type KeeperCheckOptions,
  type MasterCatalogueEntryDef,
  type MasterVersionSummary,
  type SettingsAuthenticatedCaller,
  type SettingsRouteDeps,
} from './settings-helpers.js';

export { registerGeographyRoutes } from './geography-routes.js';
export { registerMasterListsRoutes } from './master-lists-routes.js';
export { registerSettingsScreensRoutes } from './settings-screens-routes.js';

/**
 * Registers all Slice `012-tvastra-master` HTTP routes on the Fastify instance:
 * - Rules Drawer (`GET /api/v1/settings/rules-drawer`)
 * - 9 Settings screens (`/api/v1/settings/{home,vendors,rates,boq,design,checklists,calendar,money,upkeep}`)
 * - Go-live Cutovers `H16` (`/cutover/open-stores/*`) and `H18` (`/cutover/carryover-pos/*`)
 * - 20 active Master Lists Engine (`/api/v1/settings/lists/:listNo/*`; List 6 returns 404 NOT_FOUND)
 * - Open Geography (`Zone -> City -> Cluster -> Store` CRUD + `9379` Excel parse/confirm)
 */
export function registerSettingsRoutes(app: FastifyInstance, deps: SettingsRouteDeps): void {
  registerSettingsScreensRoutes(app, deps);
  registerMasterListsRoutes(app, deps);
  registerGeographyRoutes(app, deps);
  registerSettingsSummaryRoute(app, deps);
}
