// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 1 Web Routes Barrel (`005-tvastra-ch1`, 9 active screens, 18 compiled `.dc.html` boards).

import type * as React from 'react';
import { AI_BUDGET_EXHAUSTED_MESSAGE } from '../../api/client';
import { RulesDrawer } from '../../components/RulesDrawer';
import {
  Ch1PropertyNewRoute,
  Ch1TddARoute,
  Ch1TddBRoute,
  Ch1TddCRoute,
} from './tdd-routes';
import {
  Ch1BlockerRoute,
  Ch1HandoverConditionsRoute,
} from './blocker-conditions-routes';
import {
  Ch1AgreementStatusRoute,
  Ch1CapexEstimateRoute,
  Ch1SiteHandoverRoute,
} from './agreement-handover-routes';

export * from './shared';
export {
  Ch1PropertyNewRoute,
  Ch1TddARoute,
  Ch1TddBRoute,
  Ch1TddCRoute,
  Ch1BlockerRoute,
  Ch1HandoverConditionsRoute,
  Ch1AgreementStatusRoute,
  Ch1SiteHandoverRoute,
  Ch1CapexEstimateRoute,
  AI_BUDGET_EXHAUSTED_MESSAGE,
  RulesDrawer,
};

export interface Ch1WebRouteManifestEntry {
  readonly screenId: string;
  readonly paths: readonly string[];
  readonly Component: React.ComponentType;
}

export const CH1_WEB_ROUTE_MANIFEST: readonly Ch1WebRouteManifestEntry[] = [
  {
    screenId: 's_ch1_property_new',
    paths: ['/ch1/assignments', '/stores/:storeId/ch1/assign'],
    Component: Ch1PropertyNewRoute,
  },
  {
    screenId: 's_ch1_tdd_a',
    paths: ['/stores/new/tdd-a', '/stores/:storeId/ch1/tdd-a'],
    Component: Ch1TddARoute,
  },
  {
    screenId: 's_ch1_tdd_b',
    paths: ['/stores/:storeId/ch1/tdd-b'],
    Component: Ch1TddBRoute,
  },
  {
    screenId: 's_ch1_tdd_c',
    paths: ['/stores/:storeId/ch1/tdd-c'],
    Component: Ch1TddCRoute,
  },
  {
    screenId: 's_ch1_blocker',
    paths: ['/stores/:storeId/ch1/blockers'],
    Component: Ch1BlockerRoute,
  },
  {
    screenId: 's_ch1_handover_conditions',
    paths: ['/stores/:storeId/ch1/handover-conditions'],
    Component: Ch1HandoverConditionsRoute,
  },
  {
    screenId: 's_ch1_agreement_status',
    paths: ['/stores/:storeId/ch1/agreement'],
    Component: Ch1AgreementStatusRoute,
  },
  {
    screenId: 's_ch1_site_handover',
    paths: ['/stores/:storeId/ch1/site-handover'],
    Component: Ch1SiteHandoverRoute,
  },
  {
    screenId: 's_ch1_org_estimate',
    paths: ['/stores/:storeId/ch1/conditions/:condId/estimate'],
    Component: Ch1CapexEstimateRoute,
  },
];
