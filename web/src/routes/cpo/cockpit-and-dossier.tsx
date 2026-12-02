// rigor: small (leaf worker under repo-root .rigor.md)
// 016-tvastra-cpo-ticketing / C07 — thin data-wiring for S07/S08 `s_cpo_cockpit` and S09/S10 `s_cpo_ticket_detail`.
// Mounts the compiled `.dc.html` boards inside `CompiledBoardShell` with a 390px/1280px `useIsDesktop()` switch
// (DMW-461), live WebRTC camera containment/repair proof (`LiveCameraCapture`, `9301`), and zero hand-rolled UI.

import * as React from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  CpoCockpit,
  CpoCockpitDesk,
  CpoCockpitDeskFixtureProps,
  CpoCockpitFixtureProps,
  CpoIssueDossier,
  CpoIssueDossierDesk,
  CpoIssueDossierDeskFixtureProps,
  CpoIssueDossierFixtureProps,
} from '../../generated/cpo';
import { apiGet, hasAllowedAction, isApiClientError, submitOrQueueFieldMutation } from '../../api/client';
import { LiveCameraCapture } from '../ch1/field-camera';
import { CompiledBoardShell, useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';

type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function useLivePayload(path: string | null): {
  readonly payload: Record<string, unknown> | null;
  readonly error: unknown;
  readonly reload: () => void;
} {
  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (path === null) return undefined;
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

export function CpoCockpitRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const [params] = useSearchParams();
  const queryString = params.toString();
  const { payload, error } = useLivePayload(
    queryString ? `/api/v1/issues/cockpit?${queryString}` : '/api/v1/issues/cockpit',
  );

  const rows = Array.isArray(payload?.['rows']) ? (payload['rows'] as unknown[]) : [];
  const state: BoardState = !online ? 'offline' : error ? 'failed' : payload === null || rows.length === 0 ? 'empty' : 'main';
  const board = isDesk ? (
    <CpoCockpitDesk {...CpoCockpitDeskFixtureProps} state={state} />
  ) : (
    <CpoCockpit {...CpoCockpitFixtureProps} state={state} />
  );

  return (
    <CompiledBoardShell
      screenId="s_cpo_cockpit"
      online={online}
      offlineContext="Facility triage cockpit and 14-column issues ledger"
      live={{ state, ...(payload ?? {}) }}
      board={board}
    />
  );
}

export function CpoIssueDossierRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { issueId } = useParams<{ issueId: string }>();
  const { payload: dossier, error, reload } = useLivePayload(
    issueId ? `/api/v1/issues/${encodeURIComponent(issueId)}` : null,
  );
  const [proofMsg, setProofMsg] = React.useState<string | null>(null);
  const [proofErr, setProofErr] = React.useState<string | null>(null);

  const storeId = typeof dossier?.['store_id'] === 'string' ? dossier['store_id'] : null;
  const expectedVersion = typeof dossier?.['version'] === 'number' ? dossier['version'] : 1;
  const canContain = hasAllowedAction(me, 'cpo.issue.mark_contained');
  const canRecordProof = hasAllowedAction(me, 'cpo.issue.record_proof');

  const submitProof = async (kind: 'mark-contained' | 'record-proof', fileId: string): Promise<void> => {
    if (!issueId) return;
    setProofErr(null);
    setProofMsg(null);
    try {
      const body =
        kind === 'mark-contained'
          ? { containment_proof_file_id: fileId, expected_version: expectedVersion }
          : { repair_proof_file_id: fileId, expected_version: expectedVersion };
      const res = await submitOrQueueFieldMutation(
        'POST',
        `/api/v1/issues/${encodeURIComponent(issueId)}/${kind}`,
        body,
        { storeId, screenId: 's_cpo_ticket_detail', label: kind === 'mark-contained' ? 'Mark contained' : 'Record repair proof' },
      );
      setProofMsg(res.queued_offline ? 'Proof queued offline — will submit on reconnect.' : 'Camera proof saved.');
      if (!res.queued_offline) reload();
    } catch (e) {
      setProofErr(isApiClientError(e) ? e.message : e instanceof Error ? e.message : 'Failed to save camera proof.');
    }
  };

  const state: BoardState = !online ? 'offline' : error ? 'failed' : !dossier ? 'empty' : 'main';
  const board = isDesk ? (
    <CpoIssueDossierDesk {...CpoIssueDossierDeskFixtureProps} state={state} />
  ) : (
    <CpoIssueDossier {...CpoIssueDossierFixtureProps} state={state} />
  );

  return (
    <CompiledBoardShell
      screenId="s_cpo_ticket_detail"
      storeId={storeId}
      online={online}
      offlineContext="Facility issue dossier, 3D pin, DLP card & repair costs"
      live={{ state, ...(dossier ?? {}) }}
      board={board}
    >
      {dossier && (canContain || canRecordProof) ? (
        <div aria-label="Camera proof actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          {canContain ? (
            <LiveCameraCapture
              storeId={storeId}
              screenId="s_cpo_ticket_detail"
              artifactKindCode={9362}
              label="Containment camera proof"
              buttonLabel="Click camera photo to mark contained"
              onCaptured={(c) => void submitProof('mark-contained', c.file_id)}
            />
          ) : null}
          {canRecordProof ? (
            <LiveCameraCapture
              storeId={storeId}
              screenId="s_cpo_ticket_detail"
              artifactKindCode={9362}
              label="Repair camera proof"
              buttonLabel="Click camera photo to record repair proof"
              onCaptured={(c) => void submitProof('record-proof', c.file_id)}
            />
          ) : null}
          {proofMsg ? <small role="status">{proofMsg}</small> : null}
          {proofErr ? <small role="alert">{proofErr}</small> : null}
        </div>
      ) : null}
    </CompiledBoardShell>
  );
}
