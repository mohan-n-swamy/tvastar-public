// rigor: small (leaf barrel under repo-root .rigor.md)
import type * as React from 'react';
import { CpoGovernanceRoute, CpoOsTicketStudioRoute } from './admin';
import {
  CpoAdoptionFlyerRoute,
  CpoGuestFloorIntakeRoute,
  CpoIntakeRoute,
  CpoMyIssuesRoute,
  CpoSosWalkRoute,
} from './intake-and-mine';
import { CpoCockpitRoute, CpoIssueDossierRoute } from './cockpit-and-dossier';
import {
  CpoAnalyticsRoute,
  CpoCostTcoRoute,
  CpoHealthMatrixRoute,
  CpoWeeklyDigestRoute,
} from './reports';

export {
  CpoAdoptionFlyerRoute,
  CpoAnalyticsRoute,
  CpoCockpitRoute,
  CpoCostTcoRoute,
  CpoGovernanceRoute,
  CpoGuestFloorIntakeRoute,
  CpoHealthMatrixRoute,
  CpoIntakeRoute,
  CpoIssueDossierRoute,
  CpoMyIssuesRoute,
  CpoOsTicketStudioRoute,
  CpoSosWalkRoute,
  CpoWeeklyDigestRoute,
};

export interface CpoWebRouteEntry {
  readonly screenId: string;
  readonly path: string;
  readonly Component: React.ComponentType;
}

export const CPO_WEB_ROUTE_MANIFEST: readonly CpoWebRouteEntry[] = [
  { screenId: 's_cpo_intake', path: '/issues/new', Component: CpoIntakeRoute },
  { screenId: 's_cpo_sos_checklist', path: '/issues/sos', Component: CpoSosWalkRoute },
  { screenId: 's_cpo_my_tickets', path: '/issues/mine', Component: CpoMyIssuesRoute },
  { screenId: 's_cpo_adoption_flyer', path: '/issues/poster', Component: CpoAdoptionFlyerRoute },
  { screenId: 's_cpo_adoption_flyer', path: '/issues/flyer', Component: CpoAdoptionFlyerRoute },
  { screenId: 's_cpo_cockpit', path: '/issues', Component: CpoCockpitRoute },
  { screenId: 's_cpo_ticket_detail', path: '/issues/:issueId', Component: CpoIssueDossierRoute },
  { screenId: 's_cpo_analytics', path: '/reports/sos', Component: CpoAnalyticsRoute },
  { screenId: 's_cpo_cost_tco', path: '/reports/sos/cost', Component: CpoCostTcoRoute },
  { screenId: 's_cpo_health_matrix', path: '/reports/sos/hotspots', Component: CpoHealthMatrixRoute },
  { screenId: 's_cpo_weekly_digest', path: '/reports/sos/weekly', Component: CpoWeeklyDigestRoute },
];
