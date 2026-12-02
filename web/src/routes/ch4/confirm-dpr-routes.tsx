// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 4 Screens 3 & 4 (`specs/015-tvastra-lld/24-ch4.md` §5–§6):
// - `Ch4ConfirmUpdatesRoute` (`s_ch4_confirm_updates`): PM next-day `12:00 IST` batch confirm (`4.D`,
//   explicit `reviewed_evidence: true` DM-W46, delay-reason override preserving vendor cause DM-W129),
//   partial return (`4410`, DM-W31/W32, invalidate false Done DM-W138), Project Head direction on
//   `revision_count >= 2` (`DM-W62`), and `not_yet_reported_today` strip (`G-w2`).
// - `Ch4DprRoute` (`s_ch4_dpr`): Read-only combined DPR (`4.E`), date-picker strip, `v1`/`v2` version
//   switcher (`DM-W26`), missing updates list, shared photo attribution, and RLS-scoped `/api/v1/files/:id`.

import * as React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  DAILY_UPDATE_STATUS,
  SCHEDULE_ACTIVITY_STATUS,
  type BigIntId,
} from '@tvastar/core';
import {
  Ch4ConfirmUpdates,
  Ch4ConfirmUpdatesDesk,
  Ch4ConfirmUpdatesDeskFixtureProps,
  Ch4ConfirmUpdatesFixtureProps,
  Ch4Dpr,
  Ch4DprDesk,
  Ch4DprDeskFixtureProps,
  Ch4DprFixtureProps,
} from '../../generated/ch4';
import {
  apiGet,
  apiPost,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  subscribeInvalidations,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CH4_ONLINE_ONLY_COPY,
  Ch4ActionNotice,
  Ch4ErrorRetryBanner,
  Ch4ScreenFrame,
  DANGER_BTN_STYLE,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  TABLE_CELL_STYLE,
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  deriveCh4BoardState,
} from './shared';

// ---------------------------------------------------------------------------
// 3. `s_ch4_confirm_updates` — Confirm Daily Updates (`4.D`)
// ---------------------------------------------------------------------------

export function Ch4ConfirmUpdatesRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Batch confirm reviewed selections (`reviewed_evidence: true`, DM-W46)
  const [reviewedByUpdateId, setReviewedByUpdateId] = React.useState<Record<string, boolean>>({});
  const [confirmNoteByUpdateId, setConfirmNoteByUpdateId] = React.useState<Record<string, string>>({});
  const [overrideCodeByItemId, setOverrideCodeByItemId] = React.useState<Record<string, number>>({});
  const [overrideNoteByItemId, setOverrideNoteByItemId] = React.useState<Record<string, string>>({});

  // Request correction (`4410`) drafts per update
  const [returnPartByUpdateId, setReturnPartByUpdateId] = React.useState<Record<string, string>>({});
  const [returnPointByUpdateId, setReturnPointByUpdateId] = React.useState<Record<string, string>>({});
  const [invalidateStatusByUpdateId, setInvalidateStatusByUpdateId] = React.useState<
    Record<string, '' | '4002' | '4004'>
  >({});

  // Project Head direction (`revision_count >= 2`, DM-W62)
  const [directionByUpdateId, setDirectionByUpdateId] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      '/ch4/confirm-updates',
      { store_id: storeId || undefined },
      { signal: controller.signal },
    )
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      storeId: storeId || undefined,
      tables: ['daily_update', 'daily_update_direction', 'revision_point'],
    });
  }, [storeId, reload]);

  const counts = asRecord(data?.['counts']);
  const delayReasons = asArray<Record<string, unknown>>(data?.['delay_reasons']);
  const pendingUpdates = asArray<Record<string, unknown>>(data?.['pending_updates']);
  const notYetReported = asArray<Record<string, unknown>>(data?.['not_yet_reported_today']);

  const canConfirm =
    me === null ||
    hasAllowedAction(me, 'ch4.upd.pm_decide') ||
    hasAllowedAction(me, 'ch4.daily.confirm');
  const canDirect =
    hasAllowedAction(me, 'ch4.upd.direction') || hasAllowedAction(me, 'ch4.daily.direct');

  const confirmableSelected = pendingUpdates.filter(
    (u) =>
      asNumber(u['status_code']) === DAILY_UPDATE_STATUS.SUBMITTED &&
      reviewedByUpdateId[asString(u['id'])] === true,
  );

  const isEmpty = data !== null && pendingUpdates.length === 0;
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const handleBatchConfirm = async (): Promise<void> => {
    if (!online || busy || !canConfirm || confirmableSelected.length === 0) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const selections = confirmableSelected.slice(0, 50).map((u) => {
        const uid = asString(u['id']);
        const items = asArray<Record<string, unknown>>(u['items']);
        const overrides = items
          .map((it) => {
            const itemId = asString(it['id']);
            const code = overrideCodeByItemId[itemId];
            if (!code) return null;
            return {
              daily_update_item_id: itemId,
              pm_corrected_delay_cause_code: code,
              pm_corrected_delay_note: (overrideNoteByItemId[itemId] ?? '').trim() || null,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        return {
          store_id: asString(u['store_id']),
          daily_update_id: uid,
          expected_version: asNumber(u['version'], 1),
          reviewed_evidence: true as const,
          delay_reason_overrides: overrides.length > 0 ? overrides : undefined,
          note: (confirmNoteByUpdateId[uid] ?? '').trim() || null,
        };
      });

      const res = await apiPost<Record<string, unknown>>('/ch4/daily-updates/confirm-batch', {
        selections,
      });
      const confirmedCount = asArray(res.data['confirmed']).length;
      setReviewedByUpdateId({});
      setActionMsg(`Confirmed ${confirmedCount} daily update(s) (4402 → 4403).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReturnUpdate = async (u: Record<string, unknown>): Promise<void> => {
    if (!online || busy || !canConfirm) return;
    const sid = asString(u['store_id']);
    const uid = asString(u['id']);
    const pointText = (returnPointByUpdateId[uid] ?? '').trim();
    if (!sid || !uid || pointText.length < 5) return;

    const inv = invalidateStatusByUpdateId[uid] ?? '';
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(sid)}/daily-updates/${encodeURIComponent(uid)}/transitions`,
        {
          to_code: DAILY_UPDATE_STATUS.RETURNED_FOR_CORRECTION,
          expected_version: asNumber(u['version'], 1),
          points: [
            {
              part_ref: (returnPartByUpdateId[uid] ?? '').trim() || 'Daily update',
              point_text: pointText,
              invalidate_done_to_status:
                inv === '4002'
                  ? SCHEDULE_ACTIVITY_STATUS.IN_PROGRESS
                  : inv === '4004'
                    ? SCHEDULE_ACTIVITY_STATUS.BLOCKED
                    : null,
            },
          ],
        },
      );
      setReturnPointByUpdateId((prev) => ({ ...prev, [uid]: '' }));
      setActionMsg(`Returned update ${uid.slice(0, 8)} for correction (4410).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordDirection = async (u: Record<string, unknown>): Promise<void> => {
    if (!online || busy || !canDirect) return;
    const sid = asString(u['store_id']);
    const uid = asString(u['id']);
    const text = (directionByUpdateId[uid] ?? '').trim();
    if (!sid || !uid || text.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(sid)}/daily-updates/${encodeURIComponent(uid)}/directions`,
        {
          expected_version: asNumber(u['version'], 1),
          direction_text: text,
        },
      );
      setDirectionByUpdateId((prev) => ({ ...prev, [uid]: '' }));
      setActionMsg('Project Head direction recorded (status unchanged — PM remains confirmer).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load daily updates awaiting confirmation.'
    : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_confirm_updates"
      storeId={storeId ?? null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Confirming, returning, or directing daily updates"
      me={me}
      stageData={data}
      board={
        isDesktop ? (
          <Ch4ConfirmUpdatesDesk {...Ch4ConfirmUpdatesDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4ConfirmUpdates {...Ch4ConfirmUpdatesFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* Counters & Batch Confirm Bar */}
      <section style={CARD_STYLE} aria-label="Confirmation queue summary">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
          <span>
            <strong>Pending:</strong> {asNumber(counts?.['pending_total'], pendingUpdates.length)}
          </span>
          <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>
            Overdue (&gt;12:00 IST): {asNumber(counts?.['overdue_count'], 0)}
          </span>
          <span>Returned (4410): {asNumber(counts?.['returned_count'], 0)}</span>
          <span>Escalated (≥2 returns): {asNumber(counts?.['escalated_count'], 0)}</span>
          {canConfirm ? (
            <button
              type="button"
              disabled={!online || busy || confirmableSelected.length === 0}
              onClick={() => void handleBatchConfirm()}
              style={{
                ...PRIMARY_BTN_STYLE(!online || busy || confirmableSelected.length === 0),
                marginLeft: 'auto',
              }}
            >
              Confirm reviewed selection ({confirmableSelected.length})
            </button>
          ) : null}
        </div>
        {!online ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            {CH4_ONLINE_ONLY_COPY}
          </span>
        ) : null}
      </section>

      {/* Vendors with active work who have NOT yet reported today (G-w2, G-w4) */}
      {notYetReported.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Not yet reported today" data-testid="ch4-not-yet-reported">
          <strong style={{ color: 'var(--text-heading)' }}>
            Active Vendors Not Yet Reported Today ({notYetReported.length})
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', fontSize: 'var(--ft-2)' }}>
            {notYetReported.map((row, idx) => (
              <span
                key={`${asString(row['store_id'])}-${asString(row['vendor_company_id'])}-${idx}`}
                style={{
                  border: '1px solid var(--border-accent)',
                  borderRadius: '4px',
                  padding: '3px 8px',
                  color: 'var(--text-heading)',
                }}
              >
                {asNullableString(row['store_code']) ?? asString(row['store_name'])} ·{' '}
                {asString(row['vendor_name'])}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {/* Pending / Returned Updates List */}
      {isEmpty ? (
        <section style={CARD_STYLE}>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            All daily updates confirmed — nothing awaiting your review.
          </p>
        </section>
      ) : (
        pendingUpdates.map((u) => {
          const uid = asString(u['id']);
          const sid = asString(u['store_id']);
          const statusCode = asNumber(u['status_code'], DAILY_UPDATE_STATUS.SUBMITTED);
          const isOverdue = asBoolean(u['is_overdue']);
          const revCount = asNumber(u['revision_count'], 0);
          const items = asArray<Record<string, unknown>>(u['items']);
          const directions = asArray<Record<string, unknown>>(u['proj_head_directions']);

          return (
            <section
              key={uid}
              data-testid={`ch4-confirm-card-${uid}`}
              style={{
                ...CARD_STYLE,
                borderColor: isOverdue ? 'var(--text-danger)' : 'var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                {canConfirm && statusCode === DAILY_UPDATE_STATUS.SUBMITTED ? (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={!online || busy}
                      checked={reviewedByUpdateId[uid] === true}
                      onChange={(e) =>
                        setReviewedByUpdateId((prev) => ({ ...prev, [uid]: e.target.checked }))
                      }
                    />
                    <strong>Evidence reviewed</strong>
                  </label>
                ) : null}
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asNullableString(u['store_code']) ?? asString(u['store_name'])} ·{' '}
                  {asString(u['vendor_name'])} · {asString(u['report_date'])}
                </strong>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {asString(u['status_alias'])} ({statusCode}) · v{asNumber(u['version_no'], 1)} ·
                  Manpower {asNullableNumber(u['manpower_count']) ?? 0}
                  {asBoolean(u['received_late']) ? ' · Received late' : ''}
                </span>
                {isOverdue ? (
                  <span style={{ color: 'var(--text-danger)', fontWeight: 700, fontSize: 'var(--ft-2)' }}>
                    Overdue (&gt;12:00 IST)
                  </span>
                ) : null}
                <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>
                  PM held {asNumber(u['pm_held_minutes'], 0)}m · Vendor held{' '}
                  {asNumber(u['vendor_held_minutes'], 0)}m
                </span>
              </div>

              {asNullableString(u['hindrance_note']) ? (
                <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-body)' }}>
                  <strong>Hindrance:</strong> {asString(u['hindrance_note'])}
                </div>
              ) : null}

              {/* Activity items + photo evidence + PM delay-cause override (DM-W129) */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={TABLE_CELL_STYLE}>Activity</th>
                      <th style={TABLE_CELL_STYLE}>Reported</th>
                      <th style={TABLE_CELL_STYLE}>Photos (GPS / Shared)</th>
                      <th style={TABLE_CELL_STYLE}>Vendor Delay Cause</th>
                      {canConfirm ? <th style={TABLE_CELL_STYLE}>PM Override (keeps vendor original)</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => {
                      const itemId = asString(it['id']);
                      const photos = asArray<Record<string, unknown>>(it['photos']);
                      const selectedOverride = overrideCodeByItemId[itemId] ?? 0;
                      return (
                        <tr key={itemId}>
                          <td style={TABLE_CELL_STYLE}>
                            <strong>{asString(it['activity_code'])}</strong> — {asString(it['title'])}
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {asString(it['reported_status_alias'])} ({asNumber(it['reported_status_code'])})
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {photos.map((ph) => (
                              <div key={asString(ph['file_id'])}>
                                <a
                                  href={getFileDownloadUrl(asString(ph['file_id']))}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ color: 'var(--text-accent)' }}
                                >
                                  Photo ({asString(ph['photographer_name'])})
                                </a>
                                {asBoolean(ph['is_shared_capture'])
                                  ? ` [shared: ${asArray<string>(ph['ticked_activity_codes']).join(', ')}]`
                                  : ''}
                              </div>
                            ))}
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {asNullableString(it['vendor_delay_cause_alias']) ?? '—'}
                            {asNullableString(it['vendor_delay_note'])
                              ? `: ${asString(it['vendor_delay_note'])}`
                              : ''}
                          </td>
                          {canConfirm ? (
                            <td style={TABLE_CELL_STYLE}>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <select
                                  disabled={!online || busy || statusCode !== DAILY_UPDATE_STATUS.SUBMITTED}
                                  value={selectedOverride || ''}
                                  onChange={(e) => {
                                    const code = Number.parseInt(e.target.value, 10);
                                    setOverrideCodeByItemId((prev) => ({
                                      ...prev,
                                      [itemId]: Number.isFinite(code) ? code : 0,
                                    }));
                                  }}
                                  style={INPUT_STYLE}
                                >
                                  <option value="">Keep vendor cause</option>
                                  {delayReasons.map((dr) => (
                                    <option key={asNumber(dr['code'])} value={asNumber(dr['code'])}>
                                      {asString(dr['alias'])} ({asNumber(dr['code'])})
                                    </option>
                                  ))}
                                </select>
                                {selectedOverride > 0 ? (
                                  <input
                                    type="text"
                                    placeholder={selectedOverride === 9210 ? 'Required note for Other' : 'Override note'}
                                    disabled={!online || busy}
                                    value={overrideNoteByItemId[itemId] ?? ''}
                                    onChange={(e) =>
                                      setOverrideNoteByItemId((prev) => ({
                                        ...prev,
                                        [itemId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                ) : null}
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {directions.length > 0 ? (
                <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                  {directions.map((d) => (
                    <div key={asString(d['id'])}>
                      <strong>Project Head direction ({asString(d['directed_by_name'])}):</strong>{' '}
                      {asString(d['direction_text'])}
                    </div>
                  ))}
                </div>
              ) : null}

              {/* PM return for correction (`4410`, DM-W31/W32) */}
              {canConfirm && statusCode === DAILY_UPDATE_STATUS.SUBMITTED ? (
                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-2)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-2)',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    placeholder="Optional confirm note"
                    disabled={!online || busy}
                    value={confirmNoteByUpdateId[uid] ?? ''}
                    onChange={(e) =>
                      setConfirmNoteByUpdateId((prev) => ({ ...prev, [uid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, width: '180px' }}
                  />
                  <input
                    type="text"
                    placeholder="Part ref"
                    disabled={!online || busy}
                    value={returnPartByUpdateId[uid] ?? ''}
                    onChange={(e) =>
                      setReturnPartByUpdateId((prev) => ({ ...prev, [uid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, width: '120px' }}
                  />
                  <input
                    type="text"
                    placeholder="Return correction point (min 5 chars)"
                    disabled={!online || busy}
                    value={returnPointByUpdateId[uid] ?? ''}
                    onChange={(e) =>
                      setReturnPointByUpdateId((prev) => ({ ...prev, [uid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                  />
                  <select
                    disabled={!online || busy}
                    value={invalidateStatusByUpdateId[uid] ?? ''}
                    onChange={(e) =>
                      setInvalidateStatusByUpdateId((prev) => ({
                        ...prev,
                        [uid]: e.target.value as '' | '4002' | '4004',
                      }))
                    }
                    style={INPUT_STYLE}
                  >
                    <option value="">Keep Done status</option>
                    <option value="4002">Invalidate Done → In progress (4002)</option>
                    <option value="4004">Invalidate Done → Blocked (4004)</option>
                  </select>
                  <button
                    type="button"
                    disabled={!online || busy || (returnPointByUpdateId[uid] ?? '').trim().length < 5}
                    onClick={() => void handleReturnUpdate(u)}
                    style={DANGER_BTN_STYLE(
                      !online || busy || (returnPointByUpdateId[uid] ?? '').trim().length < 5,
                    )}
                  >
                    Request correction (4410)
                  </button>
                  <Link
                    to={`/stores/${encodeURIComponent(sid)}/ch4/dpr?date=${encodeURIComponent(asString(u['report_date']))}`}
                    style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}
                  >
                    Open DPR
                  </Link>
                </div>
              ) : null}

              {/* Project Head advice-only direction (`revision_count >= 2`, DM-W62) */}
              {canDirect && revCount >= 2 ? (
                <div
                  data-testid={`ch4-ph-direction-${uid}`}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-2)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-2)',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    placeholder="Project Head direction (advice only; PM still confirms)"
                    disabled={!online || busy}
                    value={directionByUpdateId[uid] ?? ''}
                    onChange={(e) =>
                      setDirectionByUpdateId((prev) => ({ ...prev, [uid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, flex: '1 1 280px' }}
                  />
                  <button
                    type="button"
                    disabled={!online || busy || (directionByUpdateId[uid] ?? '').trim().length < 5}
                    onClick={() => void handleRecordDirection(u)}
                    style={SECONDARY_BTN_STYLE(
                      !online || busy || (directionByUpdateId[uid] ?? '').trim().length < 5,
                    )}
                  >
                    Record direction (DM-W62)
                  </button>
                </div>
              ) : null}
            </section>
          );
        })
      )}
    </Ch4ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. `s_ch4_dpr` — Daily Progress Report (`/stores/:storeId/ch4/dpr`, Read-Only)
// ---------------------------------------------------------------------------

export function Ch4DprRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const selectedDateParam = searchParams.get('date') || undefined;
  const selectedVersionParam = searchParams.get('version') || undefined;

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch4/dpr`,
      {
        date: selectedDateParam,
        version: selectedVersionParam,
      },
      { signal: controller.signal },
    )
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, selectedDateParam, selectedVersionParam, tick]);

  React.useEffect(() => {
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['daily_update', 'daily_update_version'],
    });
  }, [storeId, reload]);

  const store = asRecord(data?.['store']);
  const availableDates = asArray<Record<string, unknown>>(data?.['available_dates']);
  const missingUpdates = asArray<Record<string, unknown>>(data?.['missing_updates']);
  const contributions = asArray<Record<string, unknown>>(data?.['contributions']);

  const isEmpty = data !== null && contributions.length === 0;
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const selectDate = (dateIso: string): void => {
    const next = new URLSearchParams(searchParams);
    next.set('date', dateIso);
    next.delete('version');
    setSearchParams(next);
  };

  const selectVersion = (versionNo: number): void => {
    const next = new URLSearchParams(searchParams);
    if (asNullableString(data?.['selected_date'])) {
      next.set('date', asString(data?.['selected_date']));
    }
    next.set('version', String(versionNo));
    setSearchParams(next);
  };

  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Daily Progress Report.'
    : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_dpr"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="DPR is read-only; reconnect to load full-resolution photos"
      me={me}
      stageData={data}
      board={
        isDesktop ? (
          <Ch4DprDesk {...Ch4DprDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Dpr {...Ch4DprFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />

      {/* Header & Date Picker Strip */}
      <section style={CARD_STYLE} aria-label="DPR summary and dates">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            DPR (Read-only 4.E) — {asNullableString(store?.['store_code']) ?? storeId}{' '}
            {asString(store?.['name'])}
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Date: {asNullableString(data?.['selected_date']) ?? '—'} · Build day{' '}
            {asNullableNumber(store?.['build_day_no']) ?? '—'} · Total manpower:{' '}
            {asNumber(data?.['total_manpower'], 0)}
          </span>
          <Link
            to={`/stores/${encodeURIComponent(storeId)}/ch4/schedule`}
            style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}
          >
            Back to schedule
          </Link>
        </div>

        {availableDates.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {availableDates.map((d) => {
              const dt = asString(d['date']);
              const isSelected = dt === asString(data?.['selected_date']);
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => selectDate(dt)}
                  style={{
                    ...SECONDARY_BTN_STYLE(false),
                    borderColor: isSelected
                      ? 'var(--border-accent)'
                      : asBoolean(d['has_missing_flag'])
                        ? 'var(--text-danger)'
                        : 'var(--border-subtle)',
                  }}
                >
                  {dt}
                  {asBoolean(d['has_missing_flag']) ? ' [miss]' : ''}
                  {asBoolean(d['has_unconfirmed']) ? ' [unconfirmed]' : ''}
                </button>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Missing Updates for Date */}
      {missingUpdates.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Missing daily updates" data-testid="ch4-dpr-missing">
          <strong style={{ color: 'var(--text-danger)' }}>
            Missing Daily Updates ({missingUpdates.length})
          </strong>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--ft-2)' }}>
            {missingUpdates.map((m) => (
              <li key={asString(m['vendor_company_id'])}>
                {asString(m['vendor_name'])} — {asString(m['status_alias'])} (
                {asNumber(m['status_code'])}) · Due {asString(m['due_at_utc'])}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Contributions + Immutable Version Switcher (DM-W26) */}
      {isEmpty ? (
        <section style={CARD_STYLE}>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No daily progress contributions recorded for this date yet (4.C due before 22:00 IST).
          </p>
        </section>
      ) : (
        contributions.map((c) => {
          const cid = asString(c['daily_update_id']);
          const activities = asArray<Record<string, unknown>>(c['activities']);
          const versions = asArray<Record<string, unknown>>(c['version_history']);
          const returnedPoints = asArray<Record<string, unknown>>(c['returned_points']);
          const currentVer = asNumber(c['selected_version_no'], asNumber(c['current_version_no'], 1));

          return (
            <section key={cid} style={CARD_STYLE} aria-label={`DPR contribution ${asString(c['contributor_name'])}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asString(c['contributor_name'])}
                </strong>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {asString(c['status_alias'])} ({asNumber(c['status_code'])}) · Source{' '}
                  {asNumber(c['source_kind_code'])} · Manpower {asNullableNumber(c['manpower_count']) ?? 0}
                  {asBoolean(c['received_late']) ? ' · Received late' : ''}
                </span>
                {versions.length > 1 ? (
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>Version:</span>
                    {versions.map((ver) => {
                      const vNo = asNumber(ver['version_no'], 1);
                      return (
                        <button
                          key={vNo}
                          type="button"
                          onClick={() => selectVersion(vNo)}
                          style={{
                            ...SECONDARY_BTN_STYLE(false),
                            borderColor: vNo === currentVer ? 'var(--border-accent)' : 'var(--border-subtle)',
                          }}
                        >
                          v{vNo}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {asNullableString(c['hindrance_note']) ? (
                <div style={{ fontSize: 'var(--ft-2)' }}>
                  <strong>Hindrance:</strong> {asString(c['hindrance_note'])}
                </div>
              ) : null}

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={TABLE_CELL_STYLE}>Activity</th>
                      <th style={TABLE_CELL_STYLE}>Status</th>
                      <th style={TABLE_CELL_STYLE}>Delay Cause</th>
                      <th style={TABLE_CELL_STYLE}>Photos (GPS)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((act) => {
                      const photos = asArray<Record<string, unknown>>(act['photos']);
                      return (
                        <tr key={asString(act['schedule_activity_id'])}>
                          <td style={TABLE_CELL_STYLE}>
                            <strong>{asString(act['activity_code'])}</strong> — {asString(act['title'])}
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {asString(act['reported_status_alias'])}
                            {asBoolean(act['is_pm_confirmed']) ? ' · PM confirmed' : ' · Unconfirmed'}
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {asNullableString(act['vendor_delay_cause_alias']) ?? '—'}
                            {asNullableString(act['pm_corrected_delay_cause_alias'])
                              ? ` (PM override: ${asString(act['pm_corrected_delay_cause_alias'])})`
                              : ''}
                          </td>
                          <td style={TABLE_CELL_STYLE}>
                            {photos.map((ph) => {
                              const fid = asString(ph['file_id']);
                              return (
                                <div key={fid}>
                                  {online ? (
                                    <a
                                      href={asNullableString(ph['download_url']) ?? getFileDownloadUrl(fid)}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{ color: 'var(--text-accent)' }}
                                    >
                                      Photo ({asString(ph['photographer_name'])})
                                    </a>
                                  ) : (
                                    <span>Needs connection to load photo</span>
                                  )}
                                  {asBoolean(ph['is_shared_capture'])
                                    ? ` [shared: ${asArray<string>(ph['ticked_activity_codes']).join(', ')}]`
                                    : ''}
                                </div>
                              );
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {returnedPoints.length > 0 ? (
                <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  <strong>Returned points:</strong>{' '}
                  {returnedPoints
                    .map((rp) => `[${asString(rp['part_ref'])}] ${asString(rp['point_text'])}`)
                    .join(' · ')}
                </div>
              ) : null}
            </section>
          );
        })
      )}
    </Ch4ScreenFrame>
  );
}
