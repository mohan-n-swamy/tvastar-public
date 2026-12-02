// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 5 Screens 1 & 2 (`specs/015-tvastra-lld/25-ch5.md` §3–§4):
// - `Ch5TakeoverAdminRoute` (`s_ch5_takeover_admin`, Step 5.1)
// - `Ch5TakeoverRetailRoute` (`s_ch5_takeover_retail`, Step 5.2)
// Reads provisional Settings photo groups dynamically from pinned versioned templates (`DM-W448`),
// renders every `extra_fields_json` column with zero code changes (`DM-W458`), displays server-receipt
// 30-day clock stop (`DM-W345`, `DM-W19`) and Admin wait (`DM-W58`), enforces read-only web notice
// for Tier 1 camera capture (`DM-W309`), and wires Retail open-item handover offers (`9014`/`9025`, `DM-W460`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Ch5TakeoverAdmin,
  Ch5TakeoverAdminDesk,
  Ch5TakeoverAdminDeskFixtureProps,
  Ch5TakeoverAdminFixtureProps,
  Ch5TakeoverRetail,
  Ch5TakeoverRetailDesk,
  Ch5TakeoverRetailDeskFixtureProps,
  Ch5TakeoverRetailFixtureProps,
} from '../../generated/ch5';
import {
  apiGet,
  apiPost,
  getFileDownloadUrl,
  generateUuidV7,
  hasAllowedAction,
  isApiClientError,
  submitOrQueueFieldMutation,
  subscribeInvalidations,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import { LiveCameraCapture } from '../ch1/field-camera';
import {
  CARD_STYLE,
  CHECKLIST_ANSWER_RESULT,
  CH5_CAPTURE_NOTICE,
  CH5_ONLINE_ONLY_COPY,
  Ch5ActionNotice,
  Ch5ErrorRetryBanner,
  Ch5ScreenFrame,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  TABLE_CELL_STYLE,
  asArray,
  asBoolean,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  collectCh5ExtraColumns,
  deriveCh5BoardState,
  formatExtraScalar,
} from './shared';

interface TakeoverSharedViewProps {
  readonly kind: 'admin' | 'retail';
  readonly storeId: string;
  readonly data: Record<string, unknown> | null;
  readonly isSettingsKeeper: boolean;
  readonly canWrite?: boolean;
  readonly online?: boolean;
  readonly onChanged?: () => void;
}

function TakeoverDynamicChecklistPanel({
  kind,
  storeId,
  data,
  isSettingsKeeper,
  canWrite = false,
  online = true,
  onChanged,
}: TakeoverSharedViewProps): React.ReactElement {
  const slug = kind === 'admin' ? 'takeover-admin' : 'takeover-retail';
  const screenId = kind === 'admin' ? 's_ch5_takeover_admin' : 's_ch5_takeover_retail';
  const artifactKind = kind === 'admin' ? 9351 : 9352;
  const runVersion = asNumber(data?.['run_version'], 1);
  const [fieldBusy, setFieldBusy] = React.useState(false);
  const [fieldMsg, setFieldMsg] = React.useState<string | null>(null);
  const [fieldErr, setFieldErr] = React.useState<string | null>(null);
  const [itemPhotoById, setItemPhotoById] = React.useState<Record<string, string>>({});

  const fieldMutate = async (
    method: 'POST' | 'PATCH',
    path: string,
    body: unknown,
    label: string,
    okMsg: string,
  ): Promise<void> => {
    if (fieldBusy) return;
    setFieldBusy(true);
    setFieldErr(null);
    setFieldMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(method, path, body, {
        storeId,
        screenId,
        label,
      });
      setFieldMsg(result.queued_offline ? `Saved offline — ${label} will sync when back online.` : okMsg);
      onChanged?.();
    } catch (err) {
      setFieldErr(isApiClientError(err) ? err.message : `${label} failed.`);
    } finally {
      setFieldBusy(false);
    }
  };

  const base = `/stores/${encodeURIComponent(storeId)}/ch5/${slug}`;
  const [selectedZone, setSelectedZone] = React.useState<string>('ALL');
  const [onlyNotOk, setOnlyNotOk] = React.useState<boolean>(false);

  const templateMissing = asBoolean(data?.['template_missing']);
  const runId = asNullableString(data?.['run_id']);
  const submittedAt = asNullableString(data?.['submitted_at_utc']);
  const serverReceivedAt = asNullableString(data?.['server_received_at_utc']);
  const authorisedAt = asNullableString(data?.['authorised_at_utc']);
  const dueAt = asNullableString(data?.['due_at_utc']);
  const zones = asArray<Record<string, unknown>>(data?.['zones']);
  const items = asArray<Record<string, unknown>>(data?.['items']);
  const submitBlockers = asArray<string>(data?.['submit_blockers']);

  // DM-W458: collect EVERY unmapped Excel column dynamically from checklist_template_item.extra_fields_json
  const extraColumns = React.useMemo(() => collectCh5ExtraColumns(items), [items]);

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      if (selectedZone !== 'ALL' && asString(item['zone']) !== selectedZone) return false;
      if (onlyNotOk) {
        const ans = asRecord(item['answer']);
        if (asNumber(ans?.['result_code'], 0) !== CHECKLIST_ANSWER_RESULT.FAIL) return false;
      }
      return true;
    });
  }, [items, selectedZone, onlyNotOk]);

  const listNo = kind === 'admin' ? 20 : 21;
  const keeperLabel = kind === 'admin' ? 'Central FM (List 20)' : 'Retail Head (List 21)';
  const labelTitle = kind === 'admin' ? 'Admin takeover (5.1)' : 'Retail takeover (5.2)';

  return (
    <>
      <section style={CARD_STYLE} aria-label={`${labelTitle} capture policy and run state`}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--sp-3)',
            alignItems: 'center',
            fontSize: 'var(--ft-2)',
          }}
        >
          <strong>{labelTitle}</strong>
          <span>
            Pinned run: <code>{runId ?? 'Unpinned preview (pins on first capture)'}</code>
          </span>
          <span>Dynamic Settings photo groups: {zones.length}</span>
          <span>Checklist items: {items.length}</span>
          {extraColumns.length > 0 ? (
            <span data-testid="ch5-takeover-extra-cols" style={{ color: 'var(--text-accent)' }}>
              Extra Excel columns ({extraColumns.length}): {extraColumns.join(', ')}
            </span>
          ) : null}
          {dueAt ? <span>Due: {dueAt}</span> : null}
          {serverReceivedAt ? (
            <span style={{ color: 'var(--text-success)', fontWeight: 700, marginLeft: 'auto' }}>
              Server received: {serverReceivedAt}
            </span>
          ) : authorisedAt ? (
            <span style={{ color: 'var(--text-accent)', fontWeight: 700, marginLeft: 'auto' }}>
              Pre-authorised ({authorisedAt}) — finalizes when queued photos arrive
            </span>
          ) : submittedAt ? (
            <span style={{ color: 'var(--text-accent)', marginLeft: 'auto' }}>
              Submitted: {submittedAt}
            </span>
          ) : (
            <span style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>Draft / Open</span>
          )}
        </div>

        <p
          data-testid={`ch5-takeover-${kind}-capture-notice`}
          style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}
        >
          {CH5_CAPTURE_NOTICE} Photo groups are provisional and loaded live from Settings List{' '}
          {listNo} (DM-W448).
        </p>

        {templateMissing ? (
          <div
            role="alert"
            data-testid={`ch5-takeover-${kind}-template-missing`}
            style={{
              border: '1px solid var(--border-accent)',
              background: 'var(--surface-accent-soft)',
              padding: 'var(--sp-3)',
              borderRadius: '4px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--sp-3)',
              alignItems: 'center',
              fontSize: 'var(--ft-2)',
            }}
          >
            <strong>
              {labelTitle} checklist is not loaded in Settings. Ask {keeperLabel} to load List {listNo}.
            </strong>
            {isSettingsKeeper ? (
              <Link
                to={`/settings/lists/${listNo}`}
                style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
              >
                Open Settings List {listNo}
              </Link>
            ) : null}
          </div>
        ) : null}

        {submitBlockers.length > 0 ? (
          <div
            data-testid={`ch5-takeover-${kind}-blockers`}
            style={{
              border: '1px solid var(--border-accent)',
              borderRadius: '4px',
              padding: 'var(--sp-2) var(--sp-3)',
              fontSize: 'var(--ft-2)',
            }}
          >
            <strong>Pending before submit ({submitBlockers.length}):</strong>{' '}
            {submitBlockers.slice(0, 8).join(' · ')}
            {submitBlockers.length > 8 ? ` (+${submitBlockers.length - 8} more)` : ''}
          </div>
        ) : null}
      </section>

      {/* Dynamic Provisional Photo Groups / Zones (DM-W448 — zero hardcoded zone counts) */}
      <section style={CARD_STYLE} aria-label="Dynamic takeover photo groups">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--sp-2)',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <strong style={{ color: 'var(--text-heading)' }}>
            Photo groups / zones ({zones.length})
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setSelectedZone('ALL')}
              style={
                selectedZone === 'ALL' ? PRIMARY_BTN_STYLE(false) : SECONDARY_BTN_STYLE(false)
              }
            >
              All zones ({items.length})
            </button>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
              <input
                type="checkbox"
                checked={onlyNotOk}
                onChange={(e) => setOnlyNotOk(e.target.checked)}
              />
              Not OK (4102) only
            </label>
          </div>
        </div>

        {zones.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            {labelTitle} opens after Day-16 handover sign-off (4.L).{' '}
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch4/quality/5`}>
              Open Chapter 4 Quality Stage 5
            </Link>
          </p>
        ) : (
          <div
            data-testid={`ch5-takeover-${kind}-zones`}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 'var(--sp-3)',
            }}
          >
            {zones.map((z) => {
              const zoneName = asString(z['zone']);
              const unlocked = asBoolean(z['unlocked']);
              const photo = asRecord(z['zone_photo']);
              const photoId = asNullableString(photo?.['file_id']);
              const total = asNumber(z['total_items'], 0);
              const answered = asNumber(z['answered_items'], 0);
              const notOk = asNumber(z['not_ok_count'], 0);
              const isActive = selectedZone === zoneName;

              return (
                <div
                  key={zoneName}
                  style={{
                    border: isActive
                      ? '1px solid var(--border-accent)'
                      : '1px solid var(--border-subtle)',
                    background: isActive ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
                    borderRadius: '4px',
                    padding: 'var(--sp-3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedZone(zoneName)}
                    style={{
                      background: 'transparent',
                      border: 0,
                      padding: 0,
                      textAlign: 'left',
                      color: 'var(--text-heading)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      fontSize: 'var(--ft-3)',
                    }}
                  >
                    {zoneName}
                  </button>
                  <span style={{ color: unlocked ? 'var(--text-success)' : 'var(--text-accent)' }}>
                    {unlocked
                      ? 'Camera photo received (9301)'
                      : 'No zone photo received yet — click the live zone photo to unlock'}
                  </span>
                  {canWrite ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <LiveCameraCapture
                        storeId={storeId}
                        screenId={screenId}
                        artifactKindCode={artifactKind}
                        label={`Zone photo ${zoneName}`}
                        buttonLabel={unlocked ? 'Retake zone photo' : 'Click zone photo to unlock'}
                        disabled={fieldBusy}
                        onCaptured={(c) =>
                          void fieldMutate(
                            'POST',
                            `${base}/zones/${encodeURIComponent(zoneName)}/photo`,
                            {
                              client_id: generateUuidV7(),
                              file_id: c.file_id,
                              captured_at_utc: new Date().toISOString(),
                            },
                            `Zone photo ${zoneName}`,
                            `Zone ${zoneName} unlocked.`,
                          )
                        }
                      />
                      {unlocked ? (
                        <button
                          type="button"
                          disabled={fieldBusy}
                          style={SECONDARY_BTN_STYLE(fieldBusy)}
                          onClick={() => {
                            const zoneItems = items.filter((it) => asString(it['zone']) === zoneName);
                            const confirmable = zoneItems
                              .map((it) => ({ it, ans: asRecord(it['answer']) }))
                              .filter(({ ans }) => ans !== null)
                              .map(({ it, ans }) => ({
                                answer_id: asString(ans?.['id'] ?? ans?.['answer_id']),
                                template_item_id: asString(it['template_item_id']),
                              }))
                              .filter((x) => x.answer_id);
                            if (confirmable.length === 0) {
                              setFieldErr(`Answer at least one item in ${zoneName} before confirming OK.`);
                              return;
                            }
                            void fieldMutate(
                              'POST',
                              `${base}/zones/${encodeURIComponent(zoneName)}/confirm-ok`,
                              { items: confirmable, answered_at_utc: new Date().toISOString() },
                              `Confirm zone ${zoneName}`,
                              `Zone ${zoneName} confirmed OK.`,
                            );
                          }}
                        >
                          Confirm zone OK
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  <span>
                    Answered: {answered}/{total}
                    {notOk > 0 ? ` · ${notOk} Not OK` : ''}
                  </span>
                  {photoId ? (
                    <a
                      href={getFileDownloadUrl(photoId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-accent)' }}
                    >
                      Open zone photo
                    </a>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Dynamic Checklist Items Table with automatic `extra_fields_json` columns (DM-W458) */}
      {filteredItems.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Takeover checklist items">
          <strong style={{ color: 'var(--text-heading)' }}>
            Checklist items ({filteredItems.length} shown
            {selectedZone !== 'ALL' ? ` in ${selectedZone}` : ''})
          </strong>
          <div style={{ overflowX: 'auto' }}>
            <table
              data-testid={`ch5-takeover-${kind}-items-table`}
              style={{ width: '100%', borderCollapse: 'collapse' }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                  <th style={TABLE_CELL_STYLE}>Code</th>
                  <th style={TABLE_CELL_STYLE}>Zone / Section</th>
                  <th style={TABLE_CELL_STYLE}>Check</th>
                  <th style={TABLE_CELL_STYLE}>Critical</th>
                  <th style={TABLE_CELL_STYLE}>Result</th>
                  <th style={TABLE_CELL_STYLE}>Value / Remark</th>
                  <th style={TABLE_CELL_STYLE}>Evidence / Snag</th>
                  {canWrite ? <th style={TABLE_CELL_STYLE}>Answer</th> : null}
                  {extraColumns.map((col) => (
                    <th
                      key={`extra:${col}`}
                      data-extra-column={col}
                      style={{ ...TABLE_CELL_STYLE, color: 'var(--text-accent)' }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const itemId = asString(item['template_item_id']);
                  const ans = asRecord(item['answer']);
                  const resultCode = asNumber(ans?.['result_code'], 0);
                  const ansPhoto = asRecord(ans?.['photo']);
                  const ansPhotoId = asNullableString(ansPhoto?.['file_id']);
                  const snagId = asNullableString(ans?.['snag_id']);
                  const extras = asRecord(item['extra_fields_json']) ?? {};

                  return (
                    <tr key={itemId}>
                      <td style={TABLE_CELL_STYLE}>
                        <code>{asString(item['item_code'])}</code>
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <strong>{asString(item['zone'])}</strong>
                        <div style={{ color: 'var(--text-muted)' }}>{asString(item['section'])}</div>
                      </td>
                      <td style={TABLE_CELL_STYLE}>{asString(item['prompt'])}</td>
                      <td style={TABLE_CELL_STYLE}>
                        {asBoolean(item['is_critical']) ? (
                          <strong style={{ color: 'var(--text-danger)' }}>Critical</strong>
                        ) : (
                          'Standard'
                        )}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {ans ? (
                          <span
                            style={{
                              fontWeight: 700,
                              color:
                                resultCode === CHECKLIST_ANSWER_RESULT.FAIL
                                  ? 'var(--text-danger)'
                                  : resultCode === CHECKLIST_ANSWER_RESULT.PASS
                                    ? 'var(--text-success)'
                                    : 'var(--text-muted)',
                            }}
                          >
                            {asString(ans['result_alias'])} ({resultCode})
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Pending</span>
                        )}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {asNullableString(ans?.['numeric_value']) ? (
                          <div>Value: {asString(ans?.['numeric_value'])}</div>
                        ) : null}
                        <div>{asNullableString(ans?.['remark']) ?? '—'}</div>
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {ansPhotoId ? (
                            <a
                              href={getFileDownloadUrl(ansPhotoId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--text-accent)' }}
                            >
                              Item photo
                            </a>
                          ) : null}
                          {snagId ? (
                            <Link
                              to={`/stores/${encodeURIComponent(storeId)}/ch5/snags/${encodeURIComponent(snagId)}`}
                              style={{ color: 'var(--text-danger)', fontWeight: 700 }}
                            >
                              Snag {snagId.slice(0, 8)}
                            </Link>
                          ) : !ansPhotoId ? (
                            '—'
                          ) : null}
                        </div>
                      </td>
                      {canWrite ? (
                        <td style={TABLE_CELL_STYLE}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <LiveCameraCapture
                              storeId={storeId}
                              screenId={screenId}
                              artifactKindCode={artifactKind}
                              label={`Item photo ${asString(item['item_code'])}`}
                              buttonLabel={itemPhotoById[itemId] ? 'Photo ready ✓ (retake)' : 'Click item photo'}
                              disabled={fieldBusy}
                              onCaptured={(c) => setItemPhotoById((prev) => ({ ...prev, [itemId]: c.file_id }))}
                            />
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {([
                                [CHECKLIST_ANSWER_RESULT.PASS, 'Pass'],
                                [CHECKLIST_ANSWER_RESULT.FAIL, 'Fail'],
                              ] as const).map(([code, lbl]) => {
                                const needsPhoto =
                                  code === CHECKLIST_ANSWER_RESULT.FAIL || asBoolean(item['requires_photo']);
                                const blocked = fieldBusy || (needsPhoto && !itemPhotoById[itemId]);
                                return (
                                  <button
                                    key={code}
                                    type="button"
                                    disabled={blocked}
                                    style={SECONDARY_BTN_STYLE(blocked)}
                                    onClick={() =>
                                      void fieldMutate(
                                        'PATCH',
                                        `${base}/items/${encodeURIComponent(itemId)}`,
                                        {
                                          answer_id: asNullableString(ans?.['id']) ?? generateUuidV7(),
                                          result_code: code === CHECKLIST_ANSWER_RESULT.PASS ? 4101 : 4102,
                                          ...(itemPhotoById[itemId] ? { photo_file_id: itemPhotoById[itemId] } : {}),
                                          answered_at_utc: new Date().toISOString(),
                                        },
                                        `Item ${asString(item['item_code'])} ${lbl}`,
                                        `Item ${asString(item['item_code'])} marked ${lbl}.`,
                                      )
                                    }
                                  >
                                    {lbl}
                                    {needsPhoto && !itemPhotoById[itemId] ? ' (photo)' : ''}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </td>
                      ) : null}
                      {extraColumns.map((col) => (
                        <td key={`extra:${itemId}:${col}`} style={TABLE_CELL_STYLE}>
                          {formatExtraScalar(extras[col])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {canWrite ? (
        <section style={CARD_STYLE} aria-label="Submit takeover" data-testid={`ch5-takeover-${kind}-submit`}>
          <button
            type="button"
            disabled={fieldBusy || submitBlockers.length > 0}
            style={PRIMARY_BTN_STYLE(fieldBusy || submitBlockers.length > 0)}
            onClick={() =>
              void fieldMutate(
                'POST',
                `${base}/submit`,
                { mode: 'submit', expected_version: runVersion, submitted_at_utc: new Date().toISOString() },
                `${labelTitle} submit`,
                `${labelTitle} submitted.`,
              )
            }
          >
            {online ? `Submit ${labelTitle}` : `Save ${labelTitle} submit offline`}
          </button>
          {fieldMsg ? <div role="status">{fieldMsg}</div> : null}
          {fieldErr ? <div role="alert">{fieldErr}</div> : null}
        </section>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// 1. `s_ch5_takeover_admin` — Step 5.1 Admin Takeover
// ---------------------------------------------------------------------------

export function Ch5TakeoverAdminRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/takeover-admin`,
      undefined,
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
    if (!storeId) return undefined;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['checklist_run', 'checklist_zone_photo', 'checklist_item_answer', 'snag', 'store'],
    });
  }, [storeId, reload]);

  const zones = asArray<Record<string, unknown>>(data?.['zones']);
  const isEmpty = data !== null && zones.length === 0;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Admin takeover.'
    : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_takeover_admin"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Refreshing Admin takeover progress"
      me={me}
      stageData={data}
      banner={asRecord(data?.['banner'])}
      board={
        isDesktop ? (
          <Ch5TakeoverAdminDesk {...Ch5TakeoverAdminDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5TakeoverAdmin {...Ch5TakeoverAdminFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <TakeoverDynamicChecklistPanel
        kind="admin"
        storeId={storeId}
        data={data}
        isSettingsKeeper={me?.user.effective_permissions.settings_keeper === true}
        canWrite={hasAllowedAction(me, 'ch5.takeover_adm.sub')}
        online={online}
        onChanged={reload}
      />
    </Ch5ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. `s_ch5_takeover_retail` — Step 5.2 Retail Takeover
// ---------------------------------------------------------------------------

export function Ch5TakeoverRetailRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [handoverTargetId, setHandoverTargetId] = React.useState<string>('');
  const [handoverNote, setHandoverNote] = React.useState<string>('');

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/takeover-retail`,
      undefined,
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
    if (!storeId) return undefined;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['checklist_run', 'checklist_zone_photo', 'checklist_item_answer', 'snag', 'task', 'store'],
    });
  }, [storeId, reload]);

  const zones = asArray<Record<string, unknown>>(data?.['zones']);
  const candidates = asArray<Record<string, unknown>>(data?.['handover_candidates']);
  const openOffers = asArray<Record<string, unknown>>(data?.['open_handover_offers']);
  const serverReceivedAt = asNullableString(data?.['server_received_at_utc']);

  React.useEffect(() => {
    if (!handoverTargetId && candidates.length > 0) {
      const firstId = asString(candidates[0]?.['user_id']);
      if (firstId) setHandoverTargetId(firstId);
    }
  }, [candidates, handoverTargetId]);

  const canOfferHandover = hasAllowedAction(me, 'ch5.takeover_ret.sub');

  const handleOfferHandover = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !handoverTargetId || !canOfferHandover) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/takeover-retail/handover-offer`,
        {
          target_user_id: handoverTargetId,
          note: handoverNote.trim() || undefined,
        },
      );
      setHandoverNote('');
      setActionMsg('Open-item handover offer sent (8201 Offered).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = data !== null && zones.length === 0;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Retail takeover.'
    : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_takeover_retail"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Offering Retail handover items"
      me={me}
      stageData={data}
      banner={asRecord(data?.['banner'])}
      board={
        isDesktop ? (
          <Ch5TakeoverRetailDesk {...Ch5TakeoverRetailDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5TakeoverRetail {...Ch5TakeoverRetailFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      <TakeoverDynamicChecklistPanel
        kind="retail"
        storeId={storeId}
        data={data}
        isSettingsKeeper={me?.user.effective_permissions.settings_keeper === true}
      canWrite={hasAllowedAction(me, 'ch5.takeover_ret.sub')}
        online={online}
        onChanged={reload}
      />

      {/* Open-item handover prefill: Cluster/per-store Store Manager (9014) + Opening Team (9025) (DM-W460) */}
      <section style={CARD_STYLE} aria-label="Retail open-item handover" data-testid="ch5-retail-handover">
        <strong style={{ color: 'var(--text-heading)' }}>
          Open-item handover (Store Manager 9014 / Opening team 9025)
        </strong>

        {candidates.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            No Store Manager or Opening team member assigned yet. You can still submit from this device
            and offer handover later.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', fontSize: 'var(--ft-2)' }}>
            {candidates.map((cand) => {
              const role = asRecord(cand['role']);
              return (
                <span
                  key={asString(cand['user_id'])}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    padding: '3px 8px',
                  }}
                >
                  {asString(cand['display_name'])} ({asString(role?.['alias'])}{' '}
                  {asNumber(role?.['code'])})
                </span>
              );
            })}
          </div>
        )}

        {openOffers.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
            {openOffers.map((offer) => {
              const st = asRecord(offer['status']);
              return (
                <div key={asString(offer['task_id'])}>
                  Task #{asString(offer['task_id'])} → User #{asString(offer['offered_to_user_id'])}:{' '}
                  <strong>
                    {asString(st?.['alias'])} ({asNumber(st?.['code'])})
                  </strong>
                </div>
              );
            })}
          </div>
        ) : null}

        {canOfferHandover && serverReceivedAt && candidates.length > 0 ? (
          <form
            onSubmit={(e) => void handleOfferHandover(e)}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
          >
            <select
              aria-label="Handover recipient"
              value={handoverTargetId}
              onChange={(e) => setHandoverTargetId(e.target.value)}
              style={INPUT_STYLE}
            >
              {candidates.map((cand) => {
                const role = asRecord(cand['role']);
                return (
                  <option key={asString(cand['user_id'])} value={asString(cand['user_id'])}>
                    {asString(cand['display_name'])} — {asString(role?.['alias'])}
                  </option>
                );
              })}
            </select>
            <input
              type="text"
              placeholder="Optional handover note"
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
            />
            <button
              type="submit"
              disabled={!online || busy || !handoverTargetId}
              style={PRIMARY_BTN_STYLE(!online || busy || !handoverTargetId)}
            >
              Offer open-item handover
            </button>
            {!online ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {CH5_ONLINE_ONLY_COPY}
              </span>
            ) : null}
          </form>
        ) : null}
      </section>
    </Ch5ScreenFrame>
  );
}
