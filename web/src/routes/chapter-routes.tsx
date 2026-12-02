// rigor: small (leaf worker under repo-root .rigor.md)
// Lazy-loaded chapter / report / view route table (Ch1–Ch7, Reports, Views). Mounted from the
// router under a root splat so none of this code is in the initial entry bundle (H3).

import * as React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import type { TvastarReleaseFlags } from '../router';
import { ProtectedScreen } from './guard';
import { CH1_WEB_ROUTE_MANIFEST } from './ch1';
import { CH2_WEB_ROUTE_MANIFEST } from './ch2';
import { CH3_WEB_ROUTE_MANIFEST } from './ch3';
import { CH4_WEB_ROUTE_MANIFEST } from './ch4';
import { CH5_WEB_ROUTE_MANIFEST } from './ch5';
import { CH6_WEB_ROUTE_MANIFEST } from './ch6';
import { CH7_WEB_ROUTE_MANIFEST } from './ch7';
import { CPO_WEB_ROUTE_MANIFEST } from './cpo';
import { REPORTS_WEB_ROUTE_MANIFEST } from './reports';
import { VIEWS_WEB_ROUTE_MANIFEST } from './views';

export function ChapterRoutes({ flags }: { readonly flags: TvastarReleaseFlags }): React.ReactElement {
  return (
    <Routes>
      {/* Slice 005 Chapter 1 */}
      {CH1_WEB_ROUTE_MANIFEST.flatMap((entry) =>
        entry.paths.map((p) => (
          <Route
            key={`${entry.screenId}:${p}`}
            path={p}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        )),
      )}

      {/* Slice 006 Chapter 2 */}
      {CH2_WEB_ROUTE_MANIFEST.map((entry) => (
        <Route
          key={`${entry.screenId}:${entry.path}`}
          path={entry.path}
          element={
            <ProtectedScreen screenId={entry.screenId === 's_ch2_boq' || entry.screenId === 's_ch2_gfc' ? undefined : entry.screenId}>
              <entry.Component />
            </ProtectedScreen>
          }
        />
      ))}

      {/* Slice 007 Chapter 3 */}
      {CH3_WEB_ROUTE_MANIFEST.filter((entry) => entry.release === 'R1' || (flags.r2Enabled && flags.ch3BudgetView)).map(
        (entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ),
      )}

      {/* Slice 008 Chapter 4 */}
      {CH4_WEB_ROUTE_MANIFEST.map((entry) => (
        <Route
          key={`${entry.screenId}:${entry.path}`}
          path={entry.path}
          element={
            <ProtectedScreen screenId={entry.screenId}>
              <entry.Component />
            </ProtectedScreen>
          }
        />
      ))}

      {/* Slice 009 Chapter 5 */}
      {CH5_WEB_ROUTE_MANIFEST.filter((entry) => entry.release === 'R1' || (flags.r3Enabled && flags.ch5DesignCheckR3)).map(
        (entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ),
      )}

      {/* Slice 010 Chapter 6 (Release 2 + Release 3 6.L inside Ch6ClosureRoute) */}
      {flags.r2Enabled &&
        CH6_WEB_ROUTE_MANIFEST.map((entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ))}

      {/* Slice 011 Chapter 7 (Release 2) */}
      {flags.r2Enabled &&
        CH7_WEB_ROUTE_MANIFEST.map((entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ))}

      {/* Pack 016 Phase 2 CPO Ticketing & ServiceHub Decision Suite (Release 2) */}
      {flags.r2Enabled &&
        CPO_WEB_ROUTE_MANIFEST.map((entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ))}

      {/* Slice 013 Programme & Store Reports (Release 2) */}
      {flags.r2Enabled &&
        REPORTS_WEB_ROUTE_MANIFEST.map((entry) => (
          <Route
            key={`${entry.screenId}:${entry.path}`}
            path={entry.path}
            element={
              <ProtectedScreen screenId={entry.screenId}>
                <entry.Component />
              </ProtectedScreen>
            }
          />
        ))}

      {/* Shared Views, Scorecards (DM-W454), Packs (DM-W423), Lessons, Kaizen (DM-W342), & Ask Tvastar (9849) */}
      {VIEWS_WEB_ROUTE_MANIFEST.filter((entry) =>
        entry.release === 'R2' ? flags.r2Enabled : flags.r3Enabled,
      ).map((entry) => (
        <Route
          key={`${entry.screenId}:${entry.path}`}
          path={entry.path}
          element={
            <ProtectedScreen screenId={entry.screenId}>
              <entry.Component />
            </ProtectedScreen>
          }
        />
      ))}

      <Route path="*" element={<Navigate to="/tasks" replace />} />
    </Routes>
  );
}
