// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance } from 'fastify';
import type { ModuleDeps } from '../shell/shell-routes.js';
import { registerReportsRoutes as registerBaseReportsRoutes } from './reports-routes.js';
import { registerCpoReportsRoutes } from './cpo-reports-routes.js';

export { registerCpoReportsRoutes };

const CPO_REPORTS_ROUTES_REGISTERED = Symbol.for('tvastar.routes.cpo-reports');

/** Slice 013 reports plus the C08 CPO analytics suite (S6..S9), mounted once per app. */
export function registerReportsRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  registerBaseReportsRoutes(app, deps);
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CPO_REPORTS_ROUTES_REGISTERED]) return;
  bag[CPO_REPORTS_ROUTES_REGISTERED] = true;
  registerCpoReportsRoutes(app, deps);
}
