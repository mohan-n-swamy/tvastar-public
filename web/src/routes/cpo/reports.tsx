// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing / C08 — thin data-wiring for S11..S14 (`s_cpo_analytics`, `s_cpo_cost_tco`,
// `s_cpo_health_matrix`, `s_cpo_weekly_digest`). Mounts the compiled `.dc.html` boards inside
// `CompiledBoardShell` with zero hand-rolled UI (E7, U0, U13). Role gating is server-side (DMW-459); no role maps here.

import * as React from 'react';
import {
  CpoAnalyticsDesk,
  CpoAnalyticsDeskFixtureProps,
  CpoCostTcoDesk,
  CpoCostTcoDeskFixtureProps,
  CpoHealthMatrixDesk,
  CpoHealthMatrixDeskFixtureProps,
  CpoWeeklyDigestDesk,
  CpoWeeklyDigestDeskFixtureProps,
} from '../../generated/cpo';
import { apiGet, apiPost } from '../../api/client';
import { CompiledBoardShell, useOnlineStatus } from '../shell';

type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function useLivePayload(path: string): {
  readonly payload: Record<string, unknown> | null;
  readonly error: unknown;
  readonly reload: () => void;
} {
  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(path, undefined, { signal: controller.signal })
      .then((res) => {
        setPayload(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [path, tick]);

  return { payload, error, reload };
}

function nonEmptyArray(v: unknown): boolean {
  return Array.isArray(v) && v.length > 0;
}

function boardStateOf(
  online: boolean,
  error: unknown,
  payload: Record<string, unknown> | null,
  hasData: (p: Record<string, unknown>) => boolean,
): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (payload === null || !hasData(payload)) return 'empty';
  return 'main';
}

export function CpoAnalyticsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error } = useLivePayload('/api/v1/reports/cpo/sla-adherence');
  const state = boardStateOf(
    online,
    error,
    payload,
    (p) => nonEmptyArray(p['adherence_matrix_rows']) || nonEmptyArray(p['worst_open_breaches']),
  );
  return (
    <CompiledBoardShell
      screenId="s_cpo_analytics"
      online={online}
      offlineContext="SLA adherence by entitlement band"
      live={{ state, ...(payload ?? {}) }}
      board={<CpoAnalyticsDesk {...CpoAnalyticsDeskFixtureProps} state={state} />}
    />
  );
}

export function CpoCostTcoRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error, reload } = useLivePayload('/api/v1/reports/cpo/upkeep-tco');
  const state = boardStateOf(
    online,
    error,
    payload,
    (p) =>
      Number(p['closed_maintenance_total'] ?? 0) > 0 ||
      nonEmptyArray(p['finance_handoff_ready_rows']) ||
      nonEmptyArray(p['spend_by_trade']),
  );

  const handOffFinance = async (costIds: readonly string[]): Promise<void> => {
    await apiPost('/api/v1/costs/hand-off-finance', { cost_ids: costIds });
    reload();
  };

  return (
    <CompiledBoardShell
      screenId="s_cpo_cost_tco"
      online={online}
      offlineContext="Upkeep cost, BOQ variance, DLP savings and store TCO"
      live={{ state, ...(payload ?? {}), onHandOffFinance: handOffFinance }}
      board={<CpoCostTcoDesk {...CpoCostTcoDeskFixtureProps} state={state} />}
    />
  );
}

export function CpoHealthMatrixRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error } = useLivePayload('/api/v1/reports/cpo/facility-health-matrix');
  const state = boardStateOf(
    online,
    error,
    payload,
    (p) => nonEmptyArray(p['site_matrix_rows']) || nonEmptyArray(p['store_downtime_scorecards']),
  );

  const loadRecurrenceChain = async (storeId: string, componentId: string): Promise<unknown> => {
    const res = await apiGet<Record<string, unknown>>('/api/v1/reports/cpo/recurrence-chain', {
      storeId,
      componentId,
    });
    return res.data;
  };

  return (
    <CompiledBoardShell
      screenId="s_cpo_health_matrix"
      online={online}
      offlineContext="ServiceHub facility health matrix and recurrence chain"
      live={{ state, ...(payload ?? {}), onLoadRecurrenceChain: loadRecurrenceChain }}
      board={<CpoHealthMatrixDesk {...CpoHealthMatrixDeskFixtureProps} state={state} />}
    />
  );
}

export function CpoWeeklyDigestRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error, reload } = useLivePayload('/api/v1/reports/cpo/weekly-digests');
  const state = boardStateOf(online, error, payload, (p) => nonEmptyArray(p['digests']));

  const sendTest = async (weekStart: string): Promise<void> => {
    await apiPost(`/api/v1/reports/cpo/weekly-digests/${weekStart}/send-test`, {});
    reload();
  };
  const resend = async (weekStart: string): Promise<void> => {
    await apiPost(`/api/v1/reports/cpo/weekly-digests/${weekStart}/resend`, {});
    reload();
  };

  return (
    <CompiledBoardShell
      screenId="s_cpo_weekly_digest"
      online={online}
      offlineContext="Monday 7-section facility digest"
      live={{ state, ...(payload ?? {}), onSendTest: sendTest, onResend: resend }}
      board={<CpoWeeklyDigestDesk {...CpoWeeklyDigestDeskFixtureProps} state={state} />}
    />
  );
}
