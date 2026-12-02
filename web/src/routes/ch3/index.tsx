// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 007 Chapter 3 (Tendering & Procurement) web routes barrel (`specs/015-tvastra-lld/23-ch3.md` §1.3).
// Exports all 3 active R1 screens (`s_ch3_estimate`, `s_ch3_proc_tracker`, `s_ch3_po_metadata`)
// plus the Release 2 flag-gated `s_ch3_budget` (`ch3_budget_view`, `DM-W455`), mounting all 8 compiled
// `.dc.html` boards from `../../generated/ch3/`.

import type * as React from 'react';
import { Ch3EstimateRoute } from './estimate-route';
import { Ch3ProcTrackerRoute } from './procurement-route';
import { Ch3BudgetRoute, Ch3PoMetadataRoute } from './po-metadata-budget-routes';

export {
  CH3_ACTIVE_PO_TYPES,
  CH3_BOQ_PACKAGES,
  CH3_DOC_KIND,
  CH3_OFFLINE_BANNER_COPY,
  DEFAULT_CAPEX_CEO_THRESHOLD_PAISE,
  PO_COVERAGE_MISSING_LABEL,
  PO_COVERAGE_UPLOADED_LABEL,
  PO_SITE_INSTRUCTION_STATUS,
  Ch3FrozenStoreBanner,
  Ch3NavStrip,
  Ch3ScreenFrame,
  coerceCh3ParsedPreview,
  collectCh3ExtraColumns,
  extractCh3StageLine,
  formatInrPaise,
  formatNullableInrPaise,
  isCh3BudgetFeatureEnabled,
  parseRupeesInputToPaise,
  resolveCh3DcLink,
  type Ch3ScreenFrameProps,
} from './shared';

export { Ch3EstimateRoute } from './estimate-route';
export { Ch3ProcTrackerRoute } from './procurement-route';
export {
  Ch3BudgetRoute,
  Ch3PoMetadataRoute,
  type Ch3BudgetRouteProps,
} from './po-metadata-budget-routes';

// Convenience aliases matching route paths & board casing
export const Ch3ProcurementRoute = Ch3ProcTrackerRoute;
export const Ch3PosRoute = Ch3PoMetadataRoute;

export interface Ch3WebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly release: 'R1' | 'R2';
  readonly featureFlag?: 'ch3_budget_view';
  readonly Component: React.ComponentType;
}

export const CH3_WEB_ROUTE_MANIFEST: readonly Ch3WebRouteManifestEntry[] = [
  {
    screenId: 's_ch3_estimate',
    path: '/stores/:storeId/ch3/estimate',
    release: 'R1',
    Component: Ch3EstimateRoute,
  },
  {
    screenId: 's_ch3_proc_tracker',
    path: '/stores/:storeId/ch3/procurement',
    release: 'R1',
    Component: Ch3ProcTrackerRoute,
  },
  {
    screenId: 's_ch3_po_metadata',
    path: '/stores/:storeId/ch3/pos',
    release: 'R1',
    Component: Ch3PoMetadataRoute,
  },
  {
    screenId: 's_ch3_po_metadata',
    path: '/stores/:storeId/ch3/pos/:poId',
    release: 'R1',
    Component: Ch3PoMetadataRoute,
  },
  {
    screenId: 's_ch3_budget',
    path: '/stores/:storeId/ch3/budget',
    release: 'R2',
    featureFlag: 'ch3_budget_view',
    Component: Ch3BudgetRoute,
  },
] as const;
