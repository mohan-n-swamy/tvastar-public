// rigor: small (leaf worker under repo-root .rigor.md)
// C06 web routes (016-tvastra-cpo-ticketing): Smart 3D/BOQ intake, guest floor kiosk, 76-item SOS walk,
// My Issues and the printable adoption flyer. Thin data-wiring components that mount the compiled boards from
// `../../generated/cpo/` (E7, U0, DMW-461 responsive `useIsDesktop()` switch) over live API data, with live
// write panels beneath them. Write controls follow DB `allowed_actions` (DMW-459); no hardcoded role maps.
// Camera-first site photos (DMW-462/464/465): reuses `LiveCameraCapture` (`capture_source_code = 9301`).

import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { CPO_CODE_MAPS } from '@tvastar/contracts';
import { LiveCameraCapture } from '../ch1/field-camera';
import {
  CpoAdoptionFlyer,
  CpoAdoptionFlyerFixtureProps,
  CpoIntake,
  CpoIntakeDesk,
  CpoIntakeDeskFixtureProps,
  CpoIntakeFixtureProps,
  CpoMyIssues,
  CpoMyIssuesDesk,
  CpoMyIssuesDeskFixtureProps,
  CpoMyIssuesFixtureProps,
  CpoSosWalk,
  CpoSosWalkDesk,
  CpoSosWalkDeskFixtureProps,
  CpoSosWalkFixtureProps,
} from '../../generated/cpo';
import {
  apiGet,
  apiPost,
  apiPostSuccess,
  generateUuidV7,
  hasAllowedAction,
  isApiClientError,
  submitOrQueueFieldMutation,
} from '../../api/client';
import {
  CompiledBoardShell,
  BoardErrorBoundary,
  useAuthSession,
  useDesignSystemReady,
  useIsDesktop,
  useOnlineStatus,
} from '../shell';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;
type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback;
}
function num(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}
function rowsOf(v: unknown): Row[] {
  return Array.isArray(v) ? (v as Row[]) : [];
}
function humanize(key: string): string {
  const s = key.replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function errorText(err: unknown): string {
  if (isApiClientError(err)) return err.message;
  return err instanceof Error ? err.message : 'Request failed.';
}

const ZONE_OPTIONS: ReadonlyArray<{ code: number; label: string }> = Object.entries(CPO_CODE_MAPS.zone3d).map(
  ([code, v]) => ({ code: Number(code), label: v.label }),
);
const AFFECTED_OPTIONS: ReadonlyArray<{ code: number; label: string }> = Object.entries(CPO_CODE_MAPS.affected)
  .map(([code, key]) => ({ code: Number(code), label: humanize(String(key)) }))
  .filter((o) => o.code >= 5910 && o.code <= 5924);
const EXTENT_OPTIONS: ReadonlyArray<{ code: number; label: string }> = Object.entries(CPO_CODE_MAPS.extent).map(
  ([code, key]) => ({ code: Number(code), label: humanize(String(key)) }),
);

const panelStyle: React.CSSProperties = {
  background: 'var(--surface-card, transparent)',
  border: '1px solid var(--border-subtle, #8884)',
  borderRadius: 'var(--radius-md, 8px)',
  padding: 'var(--sp-4, 16px)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3, 12px)',
};
const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4 };
const inputStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid var(--border-subtle, #8886)',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
};

function Notice({ kind, children }: { kind: 'ok' | 'error' | 'info'; children: React.ReactNode }): React.ReactElement {
  const colour = kind === 'ok' ? 'var(--text-success, #2e7d32)' : kind === 'error' ? 'var(--text-danger, #c62828)' : 'inherit';
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} style={{ color: colour, fontSize: 14 }}>
      {children}
    </div>
  );
}

function boardState(online: boolean, error: unknown, ready: boolean): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  return ready ? 'main' : 'empty';
}

// ---------------------------------------------------------------------------
// Intake form (authenticated + guest kiosk share it)
// ---------------------------------------------------------------------------

interface IssueFormProps {
  readonly storeId: string;
  readonly assetId: string | null;
  readonly components: readonly Row[];
  readonly faults: readonly Row[];
  /** Guest kiosk mode: signed QR token + corporate email, posts to the public route. */
  readonly guestToken?: string;
  readonly canSubmit: boolean;
  readonly online: boolean;
}

function IssueForm({ storeId, assetId, components, faults, guestToken, canSubmit, online }: IssueFormProps): React.ReactElement {
  const [componentId, setComponentId] = React.useState('');
  const [faultId, setFaultId] = React.useState('');
  const [zone, setZone] = React.useState<number>(3620);
  const [affected, setAffected] = React.useState<number>(5921);
  const [extent, setExtent] = React.useState<number>(5983);
  const [safety, setSafety] = React.useState(false);
  const [note, setNote] = React.useState('');
  const [photoFileIds, setPhotoFileIds] = React.useState<readonly string[]>([]);
  const [email, setEmail] = React.useState('');
  const [honeypot, setHoneypot] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [duplicates, setDuplicates] = React.useState<Row[]>([]);
  // One idempotency key per filled-in form; regenerated only after a successful submit.
  const [idemKey, setIdemKey] = React.useState(() => generateUuidV7());

  const component = components.find((c) => str(c['component_id']) === componentId) ?? null;

  React.useEffect(() => {
    if (!component) return;
    const z = num(component['default_zone_3d_code']);
    const a = num(component['default_affected_code']);
    if (z !== null) setZone(z);
    if (a !== null && a >= 5910 && a <= 5924) setAffected(a);
  }, [component]);

  // Duplicate chaser (CPO-03): authenticated sessions only; the kiosk has no read access.
  React.useEffect(() => {
    if (guestToken !== undefined || !componentId || !faultId || !online) {
      setDuplicates([]);
      return;
    }
    let live = true;
    void apiGet<{ duplicates: Row[] }>('/api/v1/issues/duplicates', {
      storeId,
      componentId,
      faultId,
      ...(assetId ? { assetId } : {}),
    })
      .then((res) => {
        if (live) setDuplicates(res.data.duplicates);
      })
      .catch(() => {
        if (live) setDuplicates([]);
      });
    return () => {
      live = false;
    };
  }, [guestToken, storeId, assetId, componentId, faultId, online]);

  const linkReport = async (issueId: string): Promise<void> => {
    setBusy(true);
    setMsg(null);
    try {
      await apiPost(`/api/v1/issues/${issueId}/reports`, {
        idempotency_key: generateUuidV7(),
        safety_risk: safety,
        note_text: note.trim().slice(0, 500),
        photo_file_ids: [...photoFileIds],
        is_component_level_match: assetId === null,
      });
      setMsg({ kind: 'ok', text: 'Your report was added to the existing issue.' });
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!component || !faultId) {
      setMsg({ kind: 'error', text: 'Pick the component and what is wrong with it.' });
      return;
    }
    const tradeCode = num(component['trade_code']);
    if (tradeCode === null) {
      setMsg({ kind: 'error', text: 'Selected component has no trade code.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    const base = {
      store_id: storeId,
      zone_3d_code: zone,
      asset_id: assetId,
      trade_code: tradeCode,
      component_id: componentId,
      fault_id: faultId,
      affected_code: affected,
      extent_code: extent,
      safety_risk: safety,
      note_text: note.trim().slice(0, 240),
      photo_file_ids: [...photoFileIds],
      idempotency_key: idemKey,
    };
    try {
      if (guestToken !== undefined) {
        await apiPostSuccess(
          '/api/v1/public/floor-issues',
          { ...base, store_qr_token: guestToken, reporter_email_ci: email.trim(), website_url_honeypot: honeypot },
          { skipCsrf: true },
        );
        setMsg({ kind: 'ok', text: 'Thanks - your report was received. The facility team has been notified.' });
      } else {
        const res = await submitOrQueueFieldMutation('POST', '/api/v1/issues', { ...base, intake_source_code: 4610 }, {
          storeId,
          screenId: 's_cpo_intake',
          label: 'Raise facility issue',
        });
        setMsg({
          kind: res.queued_offline ? 'info' : 'ok',
          text: res.queued_offline
            ? 'You are offline - the issue is queued on this device and will be sent when you reconnect.'
            : 'Issue raised.',
        });
      }
      setIdemKey(generateUuidV7());
      setNote('');
      setPhotoFileIds([]);
      setSafety(false);
      setComponentId('');
      setFaultId('');
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} style={panelStyle} aria-label="Raise facility issue">
      <strong>Raise a facility issue</strong>
      <label style={fieldStyle}>
        Component
        <select style={inputStyle} value={componentId} onChange={(e) => setComponentId(e.target.value)} required>
          <option value="">Select a component</option>
          {components.map((c) => (
            <option key={str(c['component_id'])} value={str(c['component_id'])}>
              {str(c['component_name'])}
            </option>
          ))}
        </select>
      </label>
      <label style={fieldStyle}>
        What is wrong
        <select style={inputStyle} value={faultId} onChange={(e) => setFaultId(e.target.value)} required>
          <option value="">Select a fault</option>
          {faults.map((f) => (
            <option key={str(f['fault_id'])} value={str(f['fault_id'])}>
              {str(f['fault_name'])}
            </option>
          ))}
        </select>
      </label>
      <label style={fieldStyle}>
        Where in the store
        <select style={inputStyle} value={zone} onChange={(e) => setZone(Number(e.target.value))}>
          {ZONE_OPTIONS.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label style={fieldStyle}>
        What is affected
        <select style={inputStyle} value={affected} onChange={(e) => setAffected(Number(e.target.value))}>
          {AFFECTED_OPTIONS.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label style={fieldStyle}>
        How widespread
        <select style={inputStyle} value={extent} onChange={(e) => setExtent(Number(e.target.value))}>
          {EXTENT_OPTIONS.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={safety} onChange={(e) => setSafety(e.target.checked)} />
        This is a safety risk (shock, fire, fall, contamination)
      </label>
      <label style={fieldStyle}>
        Note (max 240 characters)
        <textarea style={inputStyle} value={note} maxLength={240} rows={3} onChange={(e) => setNote(e.target.value)} />
      </label>
      {guestToken === undefined ? (
        <LiveCameraCapture
          storeId={storeId}
          screenId="s_cpo_intake"
          artifactKindCode={9362}
          label="Facility intake camera photo"
          buttonLabel={`Click live site camera photo (${photoFileIds.length}/3)`}
          disabled={busy || photoFileIds.length >= 3}
          onCaptured={(c) =>
            setPhotoFileIds((prev) => (prev.length >= 3 ? prev : [...prev, c.file_id]))
          }
        />
      ) : null}
      {guestToken !== undefined ? (
        <>
          <label style={fieldStyle}>
            Your work email
            <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          {/* Honeypot (R07): hidden from people, filled by bots. */}
          <input
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }}
            name="website_url_honeypot"
          />
        </>
      ) : null}

      {duplicates.length > 0 ? (
        <div style={{ ...panelStyle, borderColor: 'var(--border-warning, #b26a00)' }}>
          <strong>Already reported - add your report instead?</strong>
          {duplicates.map((d) => (
            <div key={str(d['issue_id'])} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <span>
                {str(d['osticket_number'], 'Pending ticket no.')} - {str(d['match_kind']).replace('_', ' ')} - {str(d['duplicate_report_count'])} report(s)
              </span>
              <button type="button" disabled={busy || !online} onClick={() => void linkReport(str(d['issue_id']))}>
                Add my report
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
      <button type="submit" disabled={busy || !canSubmit}>
        {busy ? 'Sending...' : 'Submit issue'}
      </button>
      {!canSubmit ? <Notice kind="info">Your role cannot raise facility issues.</Notice> : null}
    </form>
  );
}

// ---------------------------------------------------------------------------
// /issues/new
// ---------------------------------------------------------------------------

export function CpoIntakeRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const [params] = useSearchParams();
  const storeId = params.get('storeId');
  const assetId = params.get('assetId');
  const [liveData, setLiveData] = React.useState<Row | null>(null);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    if (!storeId || !online) return;
    let live = true;
    setError(null);
    void Promise.all([
      apiGet<Row>(`/api/v1/stores/${encodeURIComponent(storeId)}/3d-zones-and-boq`),
      apiGet<Row>('/api/v1/issues/intake-options', { storeId, ...(assetId ? { assetId } : {}) }),
    ])
      .then(([zonesRes, optsRes]) => {
        if (live) setLiveData({ ...zonesRes.data, ...optsRes.data });
      })
      .catch((err: unknown) => {
        if (live) setError(err);
      });
    return () => {
      live = false;
    };
  }, [storeId, assetId, online]);

  const state = boardState(online, error, Boolean(storeId && liveData));
  const board = isDesk ? (
    <CpoIntakeDesk {...CpoIntakeDeskFixtureProps} state={state} />
  ) : (
    <CpoIntake {...CpoIntakeFixtureProps} state={state} />
  );

  return (
    <CompiledBoardShell
      screenId="s_cpo_intake"
      storeId={storeId}
      online={online}
      offlineContext="Raise facility issue (two-lane IndexedDB queue active)"
      live={{ state, ...(liveData ?? {}) }}
      board={board}
    >
      {error ? <Notice kind="error">{errorText(error)}</Notice> : null}
      {!storeId ? <Notice kind="info">Open this page from a store (or its asset QR) so the store is known.</Notice> : null}
      {storeId && liveData ? (
        <IssueForm
          storeId={storeId}
          assetId={assetId}
          components={rowsOf(liveData['components'])}
          faults={rowsOf(liveData['faults'])}
          canSubmit={hasAllowedAction(me, 'cpo.issue.create')}
          online={online}
        />
      ) : null}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// /floor/issues/new - shared-kiosk guest route (R07). Deliberately NOT wrapped in CompiledBoardShell, which
// pulls the auth session; the board is mounted directly with only public QR-token-gated data.
// ---------------------------------------------------------------------------

export function CpoGuestFloorIntakeRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const ds = useDesignSystemReady();
  const [params] = useSearchParams();
  const storeId = params.get('storeId');
  const token = params.get('t');
  const [options, setOptions] = React.useState<Row | null>(null);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    if (!storeId || !token || !online) return;
    let live = true;
    setError(null);
    void apiGet<Row>('/api/v1/public/floor-intake-options', { storeId, t: token }, { skipCsrf: true })
      .then((res) => {
        if (live) setOptions(res.data);
      })
      .catch((err: unknown) => {
        if (live) setError(err);
      });
    return () => {
      live = false;
    };
  }, [storeId, token, online]);

  const state = boardState(online, error, Boolean(options));
  const live: Row = {
    __liveRoute: true,
    state,
    ...(options
      ? { storeName: str(options['store_name']), storeCode: str(options['store_code']) }
      : {}),
  };
  const board = isDesk ? (
    <CpoIntakeDesk {...CpoIntakeDeskFixtureProps} state={state} live={live} commercialAllowed={false} />
  ) : (
    <CpoIntake {...CpoIntakeFixtureProps} state={state} live={live} commercialAllowed={false} />
  );

  return (
    <div
      data-theme="dark"
      data-screen-id="s_cpo_intake_guest"
      style={{
        minHeight: '100vh',
        maxWidth: '100vw',
        overflowX: 'hidden',
        background: 'var(--surface-page)',
        color: 'var(--text-body)',
        fontFamily: 'var(--font-brand)',
      }}
    >
      {ds.error ? <Notice kind="error">Design system unavailable: {ds.error}</Notice> : null}
      {ds.ready ? (
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <BoardErrorBoundary screenId="s_cpo_intake_guest">{board}</BoardErrorBoundary>
        </div>
      ) : (
        <div style={{ padding: 16 }}>Loading...</div>
      )}
      <div style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {!storeId || !token ? (
          <Notice kind="error">This kiosk link is incomplete. Scan the store's floor QR poster again.</Notice>
        ) : null}
        {error ? <Notice kind="error">{errorText(error)}</Notice> : null}
        {storeId && token && options ? (
          <IssueForm
            storeId={storeId}
            assetId={null}
            components={rowsOf(options['components'])}
            faults={rowsOf(options['faults'])}
            guestToken={token}
            canSubmit
            online={online}
          />
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// /issues/sos - 76-item, 10-category walk (CPO-04)
// ---------------------------------------------------------------------------

export function CpoSosWalkRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const [params] = useSearchParams();
  const storeId = params.get('storeId');
  const [template, setTemplate] = React.useState<Row | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [checked, setChecked] = React.useState<ReadonlySet<string>>(new Set());
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [categoryPhotos, setCategoryPhotos] = React.useState<Record<string, string[]>>({});
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [idemKey, setIdemKey] = React.useState(() => generateUuidV7());

  React.useEffect(() => {
    if (!storeId || !online) return;
    let live = true;
    setError(null);
    void apiGet<Row>('/api/v1/issues/sos-template', { storeId })
      .then((res) => {
        if (live) setTemplate(res.data);
      })
      .catch((err: unknown) => {
        if (live) setError(err);
      });
    return () => {
      live = false;
    };
  }, [storeId, online]);

  const items = rowsOf(template?.['checklist_items']);
  const tradeLabel = (code: number): string => {
    const t = (CPO_CODE_MAPS.trade as Record<number, unknown>)[code];
    return typeof t === 'string' ? humanize(t) : typeof t === 'object' && t !== null && 'label' in t ? str((t as Row)['label']) : `Trade ${code}`;
  };
  const byTrade = new Map<number, Row[]>();
  for (const it of items) {
    const code = num(it['trade_code']) ?? 0;
    byTrade.set(code, [...(byTrade.get(code) ?? []), it]);
  }
  // Every item is keyed by its component id (always unique and always resolvable server-side).
  const itemKey = (it: Row): string => str(it['component_id']);

  const toggle = (key: string): void => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const submit = async (): Promise<void> => {
    if (!storeId || checked.size === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const categoryNotes: Record<string, string> = {};
      for (const [k, v] of Object.entries(notes)) if (v.trim() !== '') categoryNotes[k] = v.trim().slice(0, 240);
      const res = await submitOrQueueFieldMutation<{ spawned_issue_ids?: string[] }>(
        'POST',
        '/api/v1/issues/sos-walk',
        {
          store_id: storeId,
          idempotency_key: idemKey,
          checked_item_codes: [...checked],
          category_photo_file_ids: categoryPhotos,
          category_notes: categoryNotes,
        },
        { storeId, screenId: 's_cpo_sos_checklist', label: '10-category SOS walk' },
      );
      setMsg({
        kind: res.queued_offline ? 'info' : 'ok',
        text: res.queued_offline
          ? 'Offline - the walk is queued on this device and will be sent when you reconnect.'
          : `Walk submitted - ${res.data.spawned_issue_ids?.length ?? 0} issue(s) raised.`,
      });
      setChecked(new Set());
      setCategoryPhotos({});
      setIdemKey(generateUuidV7());
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const state = boardState(online, error, Boolean(storeId && template));
  const board = isDesk ? (
    <CpoSosWalkDesk {...CpoSosWalkDeskFixtureProps} state={state} />
  ) : (
    <CpoSosWalk {...CpoSosWalkFixtureProps} state={state} />
  );

  return (
    <CompiledBoardShell
      screenId="s_cpo_sos_checklist"
      storeId={storeId}
      online={online}
      offlineContext="10-category 76-item SOS store inspection walk"
      live={{ state, ...(template ?? {}) }}
      board={board}
    >
      {error ? <Notice kind="error">{errorText(error)}</Notice> : null}
      {!storeId ? <Notice kind="info">Open the SOS walk from a store so the store is known.</Notice> : null}
      {storeId && template ? (
        <div style={panelStyle} aria-label="SOS walk checklist">
          <strong>Tick every item that needs attention ({checked.size} selected)</strong>
          {[...byTrade.entries()].map(([code, list]) => (
            <fieldset key={code} style={{ border: '1px solid var(--border-subtle, #8884)', borderRadius: 6 }}>
              <legend>{tradeLabel(code)}</legend>
              {list.map((it) => (
                <label key={itemKey(it)} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '2px 0' }}>
                  <input type="checkbox" checked={checked.has(itemKey(it))} onChange={() => toggle(itemKey(it))} />
                  {str(it['component_name'])}
                </label>
              ))}
              <label style={fieldStyle}>
                Category note (max 240)
                <input
                  style={inputStyle}
                  maxLength={240}
                  value={notes[String(code)] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [String(code)]: e.target.value }))}
                />
              </label>
              <LiveCameraCapture
                storeId={storeId}
                screenId="s_cpo_sos_checklist"
                artifactKindCode={9362}
                label={`SOS ${tradeLabel(code)} photo`}
                buttonLabel={`Click category camera photo (${(categoryPhotos[String(code)] ?? []).length}/3)`}
                disabled={busy || (categoryPhotos[String(code)] ?? []).length >= 3}
                onCaptured={(c) =>
                  setCategoryPhotos((prev) => {
                    const cur = prev[String(code)] ?? [];
                    return cur.length >= 3 ? prev : { ...prev, [String(code)]: [...cur, c.file_id] };
                  })
                }
              />
            </fieldset>
          ))}
          {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
          <button
            type="button"
            disabled={busy || checked.size === 0 || !hasAllowedAction(me, 'cpo.issue.sos_walk')}
            onClick={() => void submit()}
          >
            {busy ? 'Submitting...' : 'Submit SOS walk'}
          </button>
          {!hasAllowedAction(me, 'cpo.issue.sos_walk') ? <Notice kind="info">Your role cannot submit an SOS walk.</Notice> : null}
        </div>
      ) : null}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// /issues/mine
// ---------------------------------------------------------------------------

function MyIssueActions({ item, online, onChanged }: { item: Row; online: boolean; onChanged: () => void }): React.ReactElement | null {
  const { me } = useAuthSession();
  const issueId = str(item['issue_id']);
  const status = num(item['status_code']);
  const version = num(item['version']) ?? 1;
  const promised = typeof item['promised_visit_at'] === 'string' ? Date.parse(item['promised_visit_at']) : NaN;
  const escalated = item['missed_promise_escalated_at'] != null;
  const [reason, setReason] = React.useState('');
  const [reopenPhotos, setReopenPhotos] = React.useState<readonly string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const run = async (path: string, body: unknown, okText: string): Promise<void> => {
    setBusy(true);
    setMsg(null);
    try {
      await apiPost(`/api/v1/issues/${issueId}/${path}`, body);
      setMsg({ kind: 'ok', text: okText });
      onChanged();
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const canEscalate =
    (status === 7420 || status === 7470) && Number.isFinite(promised) && promised < Date.now() && !escalated && hasAllowedAction(me, 'cpo.issue.escalate_promise');
  const canConfirm = status === 7440 && hasAllowedAction(me, 'cpo.issue.confirm_fix');
  const canReopen = status === 7460 && hasAllowedAction(me, 'cpo.issue.reopen');
  if (!canEscalate && !canConfirm && !canReopen) return null;

  return (
    <div style={{ ...panelStyle, padding: 8 }}>
      <span>
        <strong>{str(item['component_name'])}</strong> - {str(item['fault_name'])} ({str(item['osticket_number'], 'ticket pending')})
      </span>
      {(canConfirm || canReopen) && (
        <input
          style={inputStyle}
          placeholder={canReopen ? 'Why is it failing again? (min 5 characters)' : 'Reason (required if you refuse the fix)'}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {canEscalate && (
          <button type="button" disabled={busy || !online} onClick={() => void run('escalate-promise', {}, 'Missed promise escalated.')}>
            Escalate missed visit
          </button>
        )}
        {canConfirm && (
          <>
            <button
              type="button"
              disabled={busy || !online}
              onClick={() => void run('confirm-fix', { accepted: true, expected_version: version }, 'Fix confirmed.')}
            >
              Confirm fixed
            </button>
            <button
              type="button"
              disabled={busy || !online || reason.trim().length < 5}
              onClick={() => void run('confirm-fix', { accepted: false, reason: reason.trim(), expected_version: version }, 'Fix refused - sent back.')}
            >
              Still broken
            </button>
          </>
        )}
        {canReopen && (
          <>
            <LiveCameraCapture
              storeId={str(item['store_id']) || null}
              screenId="s_cpo_my_tickets"
              artifactKindCode={9362}
              label="Reopen failed-fix camera photo"
              buttonLabel={`Click failed-fix camera photo (${reopenPhotos.length}/3)`}
              disabled={busy || reopenPhotos.length >= 3}
              onCaptured={(c) =>
                setReopenPhotos((prev) => (prev.length >= 3 ? prev : [...prev, c.file_id]))
              }
            />
            <button
              type="button"
              disabled={busy || !online || reason.trim().length < 5}
              onClick={() =>
                void run(
                  'reopen',
                  { reason: reason.trim(), photo_file_ids: [...reopenPhotos], expected_version: version },
                  'Issue reopened.',
                )
              }
            >
              Reopen
            </button>
          </>
        )}
      </div>
      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
    </div>
  );
}

export function CpoMyIssuesRoute(): React.ReactElement {
  const isDesk = useIsDesktop();
  const online = useOnlineStatus();
  const [issues, setIssues] = React.useState<readonly Row[] | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    if (!online) return;
    let live = true;
    setError(null);
    void apiGet<{ items: Row[] }>('/api/v1/issues/mine')
      .then((res) => {
        if (live) setIssues(res.data.items);
      })
      .catch((err: unknown) => {
        if (live) setError(err);
      });
    return () => {
      live = false;
    };
  }, [online, reloadTick]);

  const state: BoardState = !online ? 'offline' : error ? 'failed' : !issues || issues.length === 0 ? 'empty' : 'main';
  const board = isDesk ? (
    <CpoMyIssuesDesk {...CpoMyIssuesDeskFixtureProps} state={state} />
  ) : (
    <CpoMyIssues {...CpoMyIssuesFixtureProps} state={state} />
  );

  return (
    <CompiledBoardShell
      screenId="s_cpo_my_tickets"
      online={online}
      offlineContext="My store issues, promised visits, fix confirmation & reopen"
      live={{ state, items: issues ?? [] }}
      board={board}
    >
      {error ? <Notice kind="error">{errorText(error)}</Notice> : null}
      {(issues ?? []).map((it) => (
        <MyIssueActions key={str(it['issue_id'])} item={it} online={online} onChanged={() => setReloadTick((n) => n + 1)} />
      ))}
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// /issues/poster - printable adoption flyer (S20)
// ---------------------------------------------------------------------------

export function CpoAdoptionFlyerRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const [params] = useSearchParams();
  const storeId = params.get('storeId');
  const [meta, setMeta] = React.useState<Row | null>(null);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    if (!storeId || !online) return;
    let live = true;
    setError(null);
    void apiGet<Row>('/api/v1/issues/intake-options', { storeId })
      .then((res) => {
        if (live) setMeta(res.data);
      })
      .catch((err: unknown) => {
        if (live) {
          setMeta(null);
          setError(err);
        }
      });
    return () => {
      live = false;
    };
  }, [storeId, online]);

  const state = boardState(online, error, Boolean(storeId && meta));
  const posterUrl = typeof meta?.['qr_poster_url'] === 'string' ? meta['qr_poster_url'] : null;
  return (
    <CompiledBoardShell
      screenId="s_cpo_adoption_flyer"
      storeId={storeId}
      online={online}
      offlineContext="Printable Store QR & 3D Intake Adoption Poster"
      live={{ state, ...(meta ?? {}) }}
      board={<CpoAdoptionFlyer {...CpoAdoptionFlyerFixtureProps} state={state} />}
    >
      {!storeId ? <Notice kind="info">Open the poster from a store so the QR links to the right floor.</Notice> : null}
      {error ? <Notice kind="error">{errorText(error)}</Notice> : null}
      {storeId && meta && posterUrl === null ? (
        <Notice kind="error">The floor-QR signing secret is not configured, so no kiosk link can be minted for this store.</Notice>
      ) : null}
      {posterUrl ? (
        <div style={panelStyle}>
          <strong>Floor kiosk link for this store</strong>
          <code style={{ wordBreak: 'break-all' }}>{posterUrl}</code>
          <button type="button" onClick={() => window.print()}>
            Print poster
          </button>
        </div>
      ) : null}
    </CompiledBoardShell>
  );
}
