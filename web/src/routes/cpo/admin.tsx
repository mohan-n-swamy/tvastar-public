// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing / C05 — thin data-wiring for S15 `s_cpo_policy_admin` and S16 `s_cpo_osticket_studio`.
// Mounts the compiled `.dc.html` boards inside `CompiledBoardShell` with zero hand-rolled UI (E7, U0, U13).
// Role gating is enforced server-side from `tvastar.role_policy` (DMW-459); no role maps here.

import * as React from 'react';
import {
  CpoGovernanceDesk,
  CpoGovernanceDeskFixtureProps,
  CpoOsTicketStudioDesk,
  CpoOsTicketStudioDeskFixtureProps,
} from '../../generated/cpo';
import { apiGet, apiPost, generateUuidV7 } from '../../api/client';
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

function boardStateOf(online: boolean, error: unknown, payload: Record<string, unknown> | null): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  return payload === null ? 'empty' : 'main';
}

function hasGovernanceItems(p: Record<string, unknown>): boolean {
  return (
    (Array.isArray(p['proposals']) && p['proposals'].length > 0) ||
    (Array.isArray(p['underivable_tickets']) && p['underivable_tickets'].length > 0) ||
    (Array.isArray(p['quarantined_tickets']) && p['quarantined_tickets'].length > 0) ||
    (Array.isArray(p['conflict_stores']) && p['conflict_stores'].length > 0)
  );
}

export function CpoGovernanceRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error, reload } = useLivePayload('/api/v1/admin/cpo/governance');
  const state: BoardState = !online
    ? 'offline'
    : error
      ? 'failed'
      : payload === null || !hasGovernanceItems(payload)
        ? 'empty'
        : 'main';

  const decideProposal = async (
    proposalId: string,
    body: Record<string, unknown>,
  ): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/proposals/${proposalId}/decide`, body);
    reload();
  };
  const assignStore = async (ticketId: string, body: { store_id: string; reason: string }): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/tickets/${ticketId}/assign-store`, body);
    reload();
  };
  const resetQuarantine = async (ticketId: string): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/tickets/${ticketId}/reset-quarantine`, {});
    reload();
  };
  const confirmSiteKind = async (storeId: string, body: Record<string, unknown>): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/stores/${storeId}/confirm-site-kind`, body);
    reload();
  };

  return (
    <CompiledBoardShell
      screenId="s_cpo_policy_admin"
      online={online}
      offlineContext="CPO policy governance and honesty queue drain"
      live={{
        state,
        ...(payload ?? {}),
        onDecideProposal: decideProposal,
        onAssignStore: assignStore,
        onResetQuarantine: resetQuarantine,
        onConfirmSiteKind: confirmSiteKind,
      }}
      board={<CpoGovernanceDesk {...CpoGovernanceDeskFixtureProps} state={state} />}
    />
  );
}

export function CpoOsTicketStudioRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { payload, error, reload } = useLivePayload('/api/v1/admin/cpo/osticket/introspect');
  const state = boardStateOf(online, error, payload);

  const runAction = async (
    routeSuffix: string,
    mode: 'preview' | 'apply',
    actionPayload: Record<string, unknown> = {},
  ): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/osticket/${routeSuffix}`, {
      mode,
      idempotency_key: generateUuidV7(),
      payload: actionPayload,
    });
    reload();
  };
  const rollbackRun = async (runId: string): Promise<void> => {
    await apiPost(`/api/v1/admin/cpo/osticket/runs/${runId}/rollback`, {
      idempotency_key: generateUuidV7(),
    });
    reload();
  };

  return (
    <CompiledBoardShell
      screenId="s_cpo_osticket_studio"
      online={online}
      offlineContext="Zero-Admin osTicket Form, Store, SLA & Settings Studio"
      live={{
        state,
        ...(payload ?? {}),
        onRunAction: runAction,
        onRollbackRun: rollbackRun,
      }}
      board={<CpoOsTicketStudioDesk {...CpoOsTicketStudioDeskFixtureProps} state={state} />}
    />
  );
}

// Names used by the C05 spec text; the router wiring may import either.
export const CpoGovernanceDeskRoute = CpoGovernanceRoute;
export const CpoOsTicketStudioDeskRoute = CpoOsTicketStudioRoute;
