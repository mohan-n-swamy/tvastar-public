// rigor: small (leaf worker under repo-root .rigor.md)
// Tvastar Web Router — mounts Slice 004 Shell, Slice 012 Settings/Master Lists,
// and Release 1 Chapters 1–5 (`005`–`009`) with DB-driven `role_policy` screen guards (`DM-W459`)
// and Release 1/2/3 feature flags (`DM-W455`).

import * as React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthSessionProvider } from './routes/auth-session';
import { ProtectedScreen } from './routes/guard';

/**
 * Route modules are lazy-loaded (H3) so the entry chunk only carries the router, auth session and
 * guard. Each chapter / settings / shell slice lands in its own chunk (see `vite.config.ts`).
 */
function lazyExport<M, K extends keyof M>(
  load: () => Promise<M>,
  key: K,
): React.LazyExoticComponent<React.ComponentType> {
  return React.lazy(() => load().then((mod) => ({ default: mod[key] as unknown as React.ComponentType })));
}

const loadShell = (): Promise<typeof import('./routes/shell')> => import('./routes/shell');
const loadSettings = (): Promise<typeof import('./routes/settings')> => import('./routes/settings');
const loadCpo = (): Promise<typeof import('./routes/cpo')> => import('./routes/cpo');

const CpoGuestFloorIntakeRoute = lazyExport(loadCpo, 'CpoGuestFloorIntakeRoute');
const CpoGovernanceRoute = lazyExport(loadCpo, 'CpoGovernanceRoute');
const CpoOsTicketStudioRoute = lazyExport(loadCpo, 'CpoOsTicketStudioRoute');

const SignInRoute = lazyExport(loadShell, 'SignInRoute');
const MainTasksRoute = lazyExport(loadShell, 'MainTasksRoute');
const BoardRoute = lazyExport(loadShell, 'BoardRoute');
const StoreRoute = lazyExport(loadShell, 'StoreRoute');
const UsersRoute = lazyExport(loadShell, 'UsersRoute');
const AssignmentsRoute = lazyExport(loadShell, 'AssignmentsRoute');
const DeliveryHistoryRoute = lazyExport(loadShell, 'DeliveryHistoryRoute');
const ProfileRoute = lazyExport(loadShell, 'ProfileRoute');
const ReviewRoute = lazyExport(loadShell, 'ReviewRoute');
const RevisionRoute = lazyExport(loadShell, 'RevisionRoute');

const MasterListRoute = lazyExport(loadSettings, 'MasterListRoute');
const RetiredList6Route = lazyExport(loadSettings, 'RetiredList6Route');
const SettingsBoqRoute = lazyExport(loadSettings, 'SettingsBoqRoute');
const SettingsCalendarRoute = lazyExport(loadSettings, 'SettingsCalendarRoute');
const SettingsChecklistsRoute = lazyExport(loadSettings, 'SettingsChecklistsRoute');
const SettingsDesignRoute = lazyExport(loadSettings, 'SettingsDesignRoute');
const SettingsGeographyRoute = lazyExport(loadSettings, 'SettingsGeographyRoute');
const SettingsHomeRoute = lazyExport(loadSettings, 'SettingsHomeRoute');
const SettingsMoneyRoute = lazyExport(loadSettings, 'SettingsMoneyRoute');
const SettingsRatesRoute = lazyExport(loadSettings, 'SettingsRatesRoute');
const SettingsUpkeepRoute = lazyExport(loadSettings, 'SettingsUpkeepRoute');
const SettingsVendorsRoute = lazyExport(loadSettings, 'SettingsVendorsRoute');

/** Chapters 1–7, Reports and Views — one lazy table so none of it ships in the entry chunk. */
const ChapterRoutes = React.lazy(() =>
  import('./routes/chapter-routes').then((mod) => ({ default: mod.ChapterRoutes })),
);

export interface TvastarReleaseFlags {
  readonly r2Enabled: boolean;
  readonly r3Enabled: boolean;
  readonly ch3BudgetView: boolean;
  readonly ch5DesignCheckR3: boolean;
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const DEFAULT_RELEASE_FLAGS: TvastarReleaseFlags = {
  r2Enabled: metaEnv['VITE_TVASTAR_R2'] !== 'false',
  r3Enabled: metaEnv['VITE_TVASTAR_R3'] !== 'false',
  ch3BudgetView: metaEnv['VITE_TVASTAR_CH3_BUDGET'] !== 'false',
  ch5DesignCheckR3: metaEnv['VITE_TVASTAR_CH5_DESIGN_CHECK_R3'] !== 'false',
};

export function TvastarRoutes({
  flags = DEFAULT_RELEASE_FLAGS,
}: {
  readonly flags?: TvastarReleaseFlags;
}): React.ReactElement {
  return (
    <AuthSessionProvider>
      <React.Suspense
        fallback={
          <div data-testid="route-loading" style={{ padding: '24px' }}>
            Loading…
          </div>
        }
      >
        <Routes>
          <Route path="/login" element={<SignInRoute />} />
          <Route path="/" element={<Navigate to="/tasks" replace />} />

          {/* Slice 004 Shell */}
          <Route path="/tasks" element={<ProtectedScreen screenId="s_tasks"><MainTasksRoute /></ProtectedScreen>} />
          <Route path="/board" element={<ProtectedScreen screenId="s_board"><BoardRoute /></ProtectedScreen>} />
          <Route path="/stores/:storeId" element={<ProtectedScreen screenId="s_store"><StoreRoute /></ProtectedScreen>} />
          <Route path="/admin/users" element={<ProtectedScreen screenId="s_users"><UsersRoute /></ProtectedScreen>} />
          <Route path="/settings/people" element={<ProtectedScreen screenId="s_settings_people"><UsersRoute /></ProtectedScreen>} />
          <Route path="/assignments" element={<ProtectedScreen screenId="s_assignments"><AssignmentsRoute /></ProtectedScreen>} />
          <Route path="/notifications" element={<ProtectedScreen screenId="s_notifications"><DeliveryHistoryRoute /></ProtectedScreen>} />
          <Route path="/profile" element={<ProtectedScreen screenId="s_profile"><ProfileRoute /></ProtectedScreen>} />
          <Route path="/reviews/:turnId" element={<ProtectedScreen screenId="s_review"><ReviewRoute /></ProtectedScreen>} />
          <Route path="/stores/:storeId/reviews/:turnId" element={<ProtectedScreen screenId="s_review"><ReviewRoute /></ProtectedScreen>} />
          <Route path="/revisions/:cycleId" element={<ProtectedScreen screenId="s_revision"><RevisionRoute /></ProtectedScreen>} />
          <Route path="/stores/:storeId/revisions/:cycleId" element={<ProtectedScreen screenId="s_revision"><RevisionRoute /></ProtectedScreen>} />

          {/* Slice 012 Settings & Master Lists (retired List 6 redirects cleanly per DM-W428) */}
          <Route path="/settings" element={<ProtectedScreen screenId="s_settings"><SettingsHomeRoute /></ProtectedScreen>} />
          <Route path="/settings/vendors" element={<ProtectedScreen screenId="s_settings_vendors"><SettingsVendorsRoute /></ProtectedScreen>} />
          <Route path="/settings/rates" element={<ProtectedScreen screenId="s_settings_rates"><SettingsRatesRoute /></ProtectedScreen>} />
          <Route path="/settings/boq" element={<ProtectedScreen screenId="s_settings_boq"><SettingsBoqRoute /></ProtectedScreen>} />
          <Route path="/settings/design" element={<ProtectedScreen screenId="s_settings_design"><SettingsDesignRoute /></ProtectedScreen>} />
          <Route path="/settings/checklists" element={<ProtectedScreen screenId="s_settings_checklists"><SettingsChecklistsRoute /></ProtectedScreen>} />
          <Route path="/settings/calendar" element={<ProtectedScreen screenId="s_settings_calendar"><SettingsCalendarRoute /></ProtectedScreen>} />
          <Route path="/settings/money" element={<ProtectedScreen screenId="s_settings_money"><SettingsMoneyRoute /></ProtectedScreen>} />
          <Route path="/settings/upkeep" element={<ProtectedScreen screenId="s_settings_upkeep"><SettingsUpkeepRoute /></ProtectedScreen>} />
          {flags.r2Enabled && (
            <>
              <Route path="/settings/upkeep/ticketing" element={<ProtectedScreen screenId="s_cpo_policy_admin"><CpoGovernanceRoute /></ProtectedScreen>} />
              <Route path="/settings/upkeep/osticket-studio" element={<ProtectedScreen screenId="s_cpo_osticket_studio"><CpoOsTicketStudioRoute /></ProtectedScreen>} />
              <Route path="/floor/issues/new" element={<CpoGuestFloorIntakeRoute />} />
            </>
          )}
          <Route path="/settings/geography" element={<ProtectedScreen screenId="s_settings"><SettingsGeographyRoute /></ProtectedScreen>} />
          <Route path="/settings/lists/6" element={<ProtectedScreen><RetiredList6Route /></ProtectedScreen>} />
          <Route path="/settings/lists/:listNo" element={<ProtectedScreen><MasterListRoute /></ProtectedScreen>} />

          {/* Chapters 1–7, Reports, Views: lazy table (`routes/chapter-routes.tsx`), unknown paths → /tasks */}
          <Route path="*" element={<ChapterRoutes flags={flags} />} />
        </Routes>
      </React.Suspense>
    </AuthSessionProvider>
  );
}

export function TvastarApp({
  flags = DEFAULT_RELEASE_FLAGS,
}: {
  readonly flags?: TvastarReleaseFlags;
}): React.ReactElement {
  return (
    <BrowserRouter>
      <TvastarRoutes flags={flags} />
    </BrowserRouter>
  );
}
