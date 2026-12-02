// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 006 Chapter 2 (Design) web routes barrel (`specs/015-tvastra-lld/22-ch2.md` §1.3).
// Exports all 8 active Ch 2 screen wrappers (mounting all 14 compiled `.dc.html` boards from `../../generated/ch2/`),
// plus the 2 retired screen redirects (`s_ch2_boq`, `s_ch2_gfc`, DM-W365) and route manifest.

export {
  Ch2ScreenFrame,
  Ch2NavStrip,
  FrozenStoreBanner,
  DEFAULT_GC_ADVANCE_CAP_PAISE,
  STORE_ID_CODE_RE,
  REQUIRED_VM_SLOTS,
  coerceParsedPreview,
  extractCh2StageLine,
  formatInrPaise,
  renderDynamicBoqLinesTable,
  type Ch2ScreenFrameProps,
} from './shared';

export {
  Ch2SdrRoute,
  Ch2RenderRoute,
  Ch2BoqRetiredRedirectRoute,
  Ch2GfcRetiredRedirectRoute,
  Ch2StoreIdRoute,
} from './screens-a';

export {
  Ch2PiRoute,
  Ch2ScoreRoute,
  Ch2DeviationRoute,
  Ch2PackRoute,
  Ch2PackReviewRoute,
} from './screens-b';

import {
  Ch2BoqRetiredRedirectRoute,
  Ch2GfcRetiredRedirectRoute,
  Ch2RenderRoute,
  Ch2SdrRoute,
  Ch2StoreIdRoute,
} from './screens-a';
import {
  Ch2DeviationRoute,
  Ch2PackReviewRoute,
  Ch2PackRoute,
  Ch2PiRoute,
  Ch2ScoreRoute,
} from './screens-b';

// Convenience aliases matching generated board casing and route paths
export const Ch2StoreidRoute = Ch2StoreIdRoute;
export const Ch2DesignRoute = Ch2RenderRoute;
export const Ch2VendorAdvanceRoute = Ch2PiRoute;
export const Ch2AgencyScoreRoute = Ch2ScoreRoute;
export const Ch2DeviationsRoute = Ch2DeviationRoute;

export const CH2_WEB_ROUTE_MANIFEST = [
  { screenId: 's_ch2_sdr', path: '/stores/:storeId/ch2/sdr', Component: Ch2SdrRoute },
  { screenId: 's_ch2_render', path: '/stores/:storeId/ch2/design', Component: Ch2RenderRoute },
  { screenId: 's_ch2_storeid', path: '/stores/:storeId/ch2/store-id', Component: Ch2StoreIdRoute },
  { screenId: 's_ch2_pi', path: '/stores/:storeId/ch2/vendor-advance', Component: Ch2PiRoute },
  { screenId: 's_ch2_score', path: '/stores/:storeId/ch2/agency-score', Component: Ch2ScoreRoute },
  { screenId: 's_ch2_score', path: '/agency/score', Component: Ch2ScoreRoute },
  { screenId: 's_ch2_deviation', path: '/stores/:storeId/ch2/deviations', Component: Ch2DeviationRoute },
  { screenId: 's_ch2_deviation', path: '/stores/:storeId/ch2/deviations/:deviationId', Component: Ch2DeviationRoute },
  { screenId: 's_ch2_pack', path: '/stores/:storeId/ch2/pack', Component: Ch2PackRoute },
  { screenId: 's_ch2_pack_review', path: '/stores/:storeId/ch2/pack/review', Component: Ch2PackReviewRoute },
  { screenId: 's_ch2_boq', path: '/stores/:storeId/ch2/boq', Component: Ch2BoqRetiredRedirectRoute },
  { screenId: 's_ch2_gfc', path: '/stores/:storeId/ch2/gfc', Component: Ch2GfcRetiredRedirectRoute },
] as const;
