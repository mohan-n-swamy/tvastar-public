// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 009 Chapter 5 (Handover, Snags, Walkthrough, Sign-Off, Go-Live & Compliance) web routes barrel
// (`specs/015-tvastra-lld/25-ch5.md` §1.3).
// Exports all 8 Chapter 5 screen wrappers mounting all 16 compiled `.dc.html` boards from
// `../../generated/ch5/` (`Ch5TakeoverAdmin[Desk]`, `Ch5TakeoverRetail[Desk]`, `Ch5Snag[Desk]`,
// `Ch5Walkthrough[Desk]`, `Ch5DesignCheck[Desk]`, `Ch5VirtualSignoff[Desk]`, `Ch5Golive[Desk]`,
// `Ch5Compliance[Desk]`), composing `StageLine`, `RulesDrawer`, `ParseReviewPane`, and `AiPausedBanner`.

import type * as React from 'react';
import { Ch5TakeoverAdminRoute, Ch5TakeoverRetailRoute } from './takeover-routes';
import { Ch5SnagRoute, Ch5WalkthroughRoute } from './snag-walkthrough-routes';
import {
  Ch5DesignCheckRoute,
  Ch5VirtualSignoffRoute,
  type Ch5DesignCheckRouteProps,
} from './design-signoff-routes';
import { Ch5ComplianceRoute, Ch5GoliveRoute } from './golive-compliance-routes';

export {
  CH5_ARTIFACT_KIND,
  CH5_LICENCE_TYPE_OPTIONS,
  CH5_CAPTURE_NOTICE,
  CH5_ONLINE_ONLY_COPY,
  CH5_PORTAL_BOUNDARY_NOTICE,
  CH5_R3_DISABLED_COPY,
  CH5_SNAG_CATEGORY_OPTIONS,
  CH5_SNAG_CLOSER_DENIED_ROLE_CODES,
  CH5_VIDEO_WATCH_MIN_RATIO,
  COMPLIANCE_GAP_FLAG_STATUS,
  DESIGN_CHECK_CLEARANCE_KIND,
  LICENCE_RESOLUTION_KIND,
  SECTION_K_REVIEW_STATUS,
  WALKTHROUGH_PAIR_STATUS,
  Ch5ActionNotice,
  Ch5BannerStrip,
  Ch5ErrorRetryBanner,
  Ch5ExtraFieldsBadges,
  Ch5FrozenStoreBanner,
  Ch5NavStrip,
  Ch5ScreenFrame,
  coerceCh5ParsedPreview,
  collectCh5ExtraColumns,
  extractCh5StageLine,
  isCh5DesignCheckR3Enabled,
  parseRupeesInputToPaise,
  resolveCh5DcLink,
  type Ch5ScreenFrameProps,
} from './shared';

export { Ch5TakeoverAdminRoute, Ch5TakeoverRetailRoute } from './takeover-routes';
export { Ch5SnagRoute, Ch5WalkthroughRoute } from './snag-walkthrough-routes';
export {
  Ch5DesignCheckRoute,
  Ch5VirtualSignoffRoute,
  type Ch5DesignCheckRouteProps,
} from './design-signoff-routes';
export { Ch5ComplianceRoute, Ch5GoliveRoute } from './golive-compliance-routes';

// Convenience aliases matching route paths & generated board casing
export const Ch5SnagsRoute = Ch5SnagRoute;
export const Ch5GoLiveRoute = Ch5GoliveRoute;
export const Ch5SignoffRoute = Ch5VirtualSignoffRoute;

export interface Ch5WebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly release: 'R1' | 'R3';
  readonly featureFlag?: 'ch5_design_check_r3';
  readonly Component: React.ComponentType;
}

export const CH5_WEB_ROUTE_MANIFEST: readonly Ch5WebRouteManifestEntry[] = [
  {
    screenId: 's_ch5_takeover_admin',
    path: '/stores/:storeId/ch5/takeover-admin',
    release: 'R1',
    Component: Ch5TakeoverAdminRoute,
  },
  {
    screenId: 's_ch5_takeover_retail',
    path: '/stores/:storeId/ch5/takeover-retail',
    release: 'R1',
    Component: Ch5TakeoverRetailRoute,
  },
  {
    screenId: 's_ch5_snag',
    path: '/stores/:storeId/ch5/snags',
    release: 'R1',
    Component: Ch5SnagRoute,
  },
  {
    screenId: 's_ch5_snag',
    path: '/stores/:storeId/ch5/snags/:snagId',
    release: 'R1',
    Component: Ch5SnagRoute,
  },
  {
    screenId: 's_ch5_walkthrough',
    path: '/stores/:storeId/ch5/walkthrough',
    release: 'R1',
    Component: Ch5WalkthroughRoute,
  },
  {
    screenId: 's_ch5_design_check',
    path: '/stores/:storeId/ch5/design-check',
    release: 'R3',
    featureFlag: 'ch5_design_check_r3',
    Component: Ch5DesignCheckRoute,
  },
  {
    screenId: 's_ch5_virtual_signoff',
    path: '/stores/:storeId/ch5/virtual-signoff',
    release: 'R1',
    Component: Ch5VirtualSignoffRoute,
  },
  {
    screenId: 's_ch5_golive',
    path: '/stores/:storeId/ch5/go-live',
    release: 'R1',
    Component: Ch5GoliveRoute,
  },
  {
    screenId: 's_ch5_compliance',
    path: '/stores/:storeId/ch5/compliance',
    release: 'R1',
    Component: Ch5ComplianceRoute,
  },
] as const;
