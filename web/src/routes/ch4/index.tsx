// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 008 Chapter 4 (Construction) web routes barrel (`specs/015-tvastra-lld/24-ch4.md` §1.1).
// Exports all 7 active Release 1 Chapter 4 screen wrappers mounting all 14 compiled `.dc.html`
// boards from `../../generated/ch4/` (`Ch4Schedule[Desk]`, `Ch4Today[Desk]`,
// `Ch4ConfirmUpdates[Desk]`, `Ch4Dpr[Desk]`, `Ch4Quality[Desk]`, `Ch4Delay[Desk]`,
// `Ch4Points[Desk]`), composing `StageLine` & `RulesDrawer`.

import type * as React from 'react';
import { Ch4ScheduleRoute, Ch4TodayRoute } from './schedule-today-routes';
import { Ch4ConfirmUpdatesRoute, Ch4DprRoute } from './confirm-dpr-routes';
import { Ch4DelayRoute, Ch4PointsRoute, Ch4QualityRoute } from './quality-delay-points-routes';

export {
  CH4_ARTIFACT_KIND,
  CH4_DAILY_CUTOFF_NOTICE,
  CH4_OCC_HOLD_POINT_DAYS,
  CH4_OCC_MAX_DAYS,
  CH4_OCC_PROJECT_TYPE,
  CH4_ONLINE_ONLY_COPY,
  CH4_POINTS_BOUNDARY_NOTICE,
  CH4_QUALITY_STAGE_META,
  CH4_TEMPLATE_INVALID_COPY,
  CH4_WEATHER_PARKED_NOTICE,
  DAILY_UPDATE_SOURCE,
  QUALITY_CORRECTION_STATUS,
  Ch4ActionNotice,
  Ch4ErrorRetryBanner,
  Ch4ExtraFieldsBadges,
  Ch4FrozenStoreBanner,
  Ch4NavStrip,
  Ch4ScreenFrame,
  collectCh4ExtraColumns,
  extractCh4StageLine,
  resolveCh4DcLink,
  type Ch4ScreenFrameProps,
} from './shared';

export { Ch4ScheduleRoute, Ch4TodayRoute } from './schedule-today-routes';
export { Ch4ConfirmUpdatesRoute, Ch4DprRoute } from './confirm-dpr-routes';
export { Ch4DelayRoute, Ch4PointsRoute, Ch4QualityRoute } from './quality-delay-points-routes';

// Convenience aliases matching route paths & generated board names
export const Ch4VendorPointsRoute = Ch4PointsRoute;
export const Ch4DelaysRoute = Ch4DelayRoute;
export const Ch4QualityStageRoute = Ch4QualityRoute;

export interface Ch4WebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly Component: React.ComponentType;
}

export const CH4_WEB_ROUTE_MANIFEST: readonly Ch4WebRouteManifestEntry[] = [
  {
    screenId: 's_ch4_schedule',
    path: '/stores/:storeId/ch4/schedule',
    Component: Ch4ScheduleRoute,
  },
  {
    screenId: 's_ch4_today',
    path: '/ch4/today',
    Component: Ch4TodayRoute,
  },
  {
    screenId: 's_ch4_today',
    path: '/stores/:storeId/ch4/today',
    Component: Ch4TodayRoute,
  },
  {
    screenId: 's_ch4_confirm_updates',
    path: '/ch4/confirm-updates',
    Component: Ch4ConfirmUpdatesRoute,
  },
  {
    screenId: 's_ch4_confirm_updates',
    path: '/stores/:storeId/ch4/confirm-updates',
    Component: Ch4ConfirmUpdatesRoute,
  },
  {
    screenId: 's_ch4_dpr',
    path: '/stores/:storeId/ch4/dpr',
    Component: Ch4DprRoute,
  },
  {
    screenId: 's_ch4_quality',
    path: '/stores/:storeId/ch4/quality/:stageNo',
    Component: Ch4QualityRoute,
  },
  {
    screenId: 's_ch4_delay',
    path: '/stores/:storeId/ch4/delays',
    Component: Ch4DelayRoute,
  },
  {
    screenId: 's_ch4_delay',
    path: '/stores/:storeId/ch4/delays/:claimId',
    Component: Ch4DelayRoute,
  },
  {
    screenId: 's_ch4_points',
    path: '/ch4/vendor-points',
    Component: Ch4PointsRoute,
  },
  {
    screenId: 's_ch4_points',
    path: '/stores/:storeId/ch4/vendor-points',
    Component: Ch4PointsRoute,
  },
] as const;
