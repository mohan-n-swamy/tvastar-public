// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 2 web routes (Screens 1-3 + retired redirects):
// - s_ch2_sdr     (Ch2Sdr / Ch2SdrDesk)
// - s_ch2_render  (Ch2Render — clubbed 3D+GFC+BOQ with ParseReviewPane extra_fields_json DM-W458 + new_item_codes DM-W457)
// - s_ch2_boq / s_ch2_gfc retired redirects -> /stores/:storeId/ch2/design#boq|#gfc (DM-W365)
// - s_ch2_storeid (Ch2Storeid / Ch2StoreidDesk — <CITY><4-digit> DM-W341, duplicate refusal DM-W174)

import * as React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  DESIGN_DELIVERABLE_STATUS,
  PARSED_DOCUMENT_STATUS,
  indiaDateFromInstant,
  type BigIntId,
  type IsoDate,
  type UuidV7,
} from '@tvastar/core';
import {
  Ch2Render,
  Ch2RenderFixtureProps,
  Ch2Sdr,
  Ch2SdrDesk,
  Ch2SdrDeskFixtureProps,
  Ch2SdrFixtureProps,
  Ch2Storeid,
  Ch2StoreidDesk,
  Ch2StoreidDeskFixtureProps,
  Ch2StoreidFixtureProps,
} from '../../generated/ch2';
import {
  apiGet,
  apiPatch,
  apiPost,
  confirmParsedDocument,
  fetchParsedDocument,
  getFileDownloadUrl,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
  type ParsedDocumentPreview,
} from '../../api/client';
import { AiPausedBanner } from '../../components/AiPausedBanner';
import {
  ParseReviewPane,
  type ParseReviewColumnDef,
  type ParseReviewConfirmPayload,
} from '../../components/ParseReviewPane';
import { useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  Ch2ScreenFrame,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  STORE_ID_CODE_RE,
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  coerceParsedPreview,
  deriveBoardState,
  isHeaderFrozen,
  renderDynamicBoqLinesTable,
} from './shared';

// ---------------------------------------------------------------------------
// 1. Site Data Report (`s_ch2_sdr`, `/stores/:storeId/ch2/sdr`)
// ---------------------------------------------------------------------------

export function Ch2SdrRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const [preview, setPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [uploadedName, setUploadedName] = React.useState('');
  const [parseError, setParseError] = React.useState<unknown>(null);
  const [confirmError, setConfirmError] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);

  const [rfiQuestion, setRfiQuestion] = React.useState('');
  const [accessNote, setAccessNote] = React.useState('');
  const [accessDate, setAccessDate] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [missingLabel, setMissingLabel] = React.useState('');
  const [missingRoleCode, setMissingRoleCode] = React.useState('9002');
  const [selectedRfiIds, setSelectedRfiIds] = React.useState<readonly BigIntId[]>([]);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(`/stores/${encodeURIComponent(storeId)}/sdrs`, undefined, {
      signal: controller.signal,
    })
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
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['design_deliverable', 'sdr_rfi', 'sdr_access_request', 'sdr_missing_input', 'parsed_document', 'store'],
    });
  }, [storeId, reload]);

  const m2Open = asBoolean(data?.['m2_open'], true);
  const frozen = isHeaderFrozen(data);
  const sdrFormat = asRecord(data?.['sdr_format']);
  const designClock = asRecord(data?.['design_clock']);
  const tddReuse = asRecord(data?.['tdd_reuse']);
  const accessReq = asRecord(data?.['access_request']);
  const versions = asArray<Record<string, unknown>>(data?.['versions']);
  const rfis = asArray<Record<string, unknown>>(data?.['rfis']);
  const missingInputs = asArray<Record<string, unknown>>(data?.['missing_inputs']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const latestVersion = versions[0] ?? null;
  const openRfis = rfis.filter((r) => asNumber(r['status_code'], 0) === 2610);
  const boardState = deriveBoardState(online, error, !m2Open || (versions.length === 0 && !preview));

  const handleUploadSdr = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setParseError(null);
    setConfirmError(null);
    setUploadedName(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: 9317,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: 9317 } },
      );
      setPreview(coerceParsedPreview(done.parsed_document, done.file_id, 9317));
      setActionMsg(`Uploaded ${file.name}. Review parsed fields and confirm below.`);
    } catch (err) {
      setParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSdr = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    setConfirmError(null);
    try {
      const confirmedFields: Record<string, unknown> =
        payload.manual_rows && payload.manual_rows.length > 0
          ? { manual_rows: payload.manual_rows }
          : { rows: preview?.rows ?? [], extra_columns: payload.extra_columns ?? [] };
      await apiPost(`/stores/${encodeURIComponent(storeId)}/sdrs`, {
        parsed_document_id: payload.parsed_document_id,
        confirmed_fields: confirmedFields,
        answering_rfi_ids: selectedRfiIds.length > 0 ? [...selectedRfiIds] : undefined,
      });
      setPreview(null);
      setSelectedRfiIds([]);
      setActionMsg('SDR submitted (2002) and routed to PM for acknowledgement.');
      reload();
    } catch (err) {
      setConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReuseTdd = async (): Promise<void> => {
    const tddId = asString(tddReuse?.['tdd_part_b_id']);
    if (!online || !storeId || !tddId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/sdrs/reuse-tdd`, {
        tdd_assessment_id: tddId,
      });
      setActionMsg('Reused TDD Part B capture as SDR (2002). PM acknowledgement is still required.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestAccess = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !accessNote.trim()) return;
    setBusy(true);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/sdr-access-requests`, {
        note: accessNote.trim(),
      });
      setAccessNote('');
      setActionMsg('Occupied-store access requested (2710). Design clock pauses until PM confirms.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAccess = async (): Promise<void> => {
    const reqId = asString(accessReq?.['id']);
    if (!online || !storeId || !reqId) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/sdr-access-requests/${encodeURIComponent(reqId)}/transitions`,
        {
          to_code: 2720,
          expected_version: asNumber(accessReq?.['version'], 1),
          payload: { access_date: accessDate },
        },
      );
      setActionMsg('Occupied-store access confirmed (2720).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAskRfi = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const delivId = asString(latestVersion?.['id']);
    if (!online || !storeId || !delivId || !rfiQuestion.trim()) return;
    setBusy(true);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/sdr-rfis`, {
        sdr_deliverable_id: delivId,
        question_text: rfiQuestion.trim(),
      });
      setRfiQuestion('');
      setActionMsg('SDR RFI raised (2610).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAcknowledgeSdr = async (): Promise<void> => {
    const delivId = asString(latestVersion?.['id']);
    if (!online || !storeId || !delivId || frozen || openRfis.length > 0) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deliverables/${encodeURIComponent(delivId)}/transitions`,
        {
          to_code: DESIGN_DELIVERABLE_STATUS.SDR_ACKNOWLEDGED,
          expected_version: asNumber(latestVersion?.['version'], 1),
        },
      );
      setActionMsg('SDR acknowledged (2006). Step 2.3 clubbed design set is now open.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReportMissingInput = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !missingLabel.trim()) return;
    setBusy(true);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/sdr-missing-inputs`, {
        input_label: missingLabel.trim(),
        owed_by_role_code: Number.parseInt(missingRoleCode, 10) || 9002,
      });
      setMissingLabel('');
      setActionMsg('Missing input logged (DM-W196).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleResolveMissingInput = async (inputId: BigIntId, version: number): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    try {
      await apiPatch(
        `/stores/${encodeURIComponent(storeId)}/sdr-missing-inputs/${encodeURIComponent(inputId)}`,
        { expected_version: version, resolved: true },
      );
      setActionMsg('Missing input marked resolved.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const canAck =
    online &&
    !busy &&
    !frozen &&
    asBoolean(perms['can_acknowledge_sdr']) &&
    latestVersion !== null &&
    asNumber(latestVersion['status_code'], 0) === DESIGN_DELIVERABLE_STATUS.SUBMITTED &&
    openRfis.length === 0;

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_sdr"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="SDR upload, RFI, and PM acknowledgement"
      stageData={data}
      isFrozen={frozen}
      board={
        isDesktop ? (
          <Ch2SdrDesk {...Ch2SdrDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2Sdr {...Ch2SdrFixtureProps} state={boardState} />
        )
      }
    >
      {!m2Open ? (
        <section role="status" data-testid="sdr-pre-m2-notice" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Design starts at M2 (agreement signed, 1202 — DM-W95, DM-W440).
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            SDR upload, TDD reuse, and occupied-store access unlock once M2 is recorded.
          </span>
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="SDR format template and design clock">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', alignItems: 'center' }}>
          <div>
            <strong style={{ color: 'var(--text-heading)' }}>SDR format template (md_9): </strong>
            {sdrFormat?.['loaded'] === true && asNullableString(sdrFormat['file_id']) ? (
              <a
                href={asNullableString(sdrFormat['download_url']) ?? getFileDownloadUrl(asString(sdrFormat['file_id']))}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-accent)', fontWeight: 700 }}
              >
                Download SDR format
              </a>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>Awaited from Project Head</span>
            )}
          </div>
          {designClock ? (
            <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              First-version design clock: {asNumber(designClock['first_version_days'], 0)}d / 10d usual
              (SDR included, pauses on Org gates)
            </span>
          ) : null}
        </div>
      </section>

      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load Site Data Report.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      {m2Open && (asBoolean(perms['can_upload_sdr']) || asBoolean(perms['can_reuse_tdd'])) ? (
        <section style={CARD_STYLE} aria-label="Upload SDR or reuse TDD Part B">
          <strong style={{ color: 'var(--text-heading)' }}>Upload SDR (Excel / CSV / PDF / Image)</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
            {asBoolean(perms['can_upload_sdr']) ? (
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,image/*"
                disabled={!online || busy}
                onChange={(e) => void handleUploadSdr(e)}
                aria-label="Upload SDR file"
              />
            ) : null}
            {asBoolean(perms['can_reuse_tdd']) && asBoolean(tddReuse?.['available']) ? (
              <button
                type="button"
                disabled={!online || busy}
                onClick={() => void handleReuseTdd()}
                style={SECONDARY_BTN_STYLE(!online || busy)}
              >
                Reuse TDD Part B photo capture
              </button>
            ) : null}
          </div>

          {openRfis.length > 0 && preview ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-1)', fontSize: 'var(--ft-2)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>Link open RFIs answered by this upload:</strong>
              {openRfis.map((rfi) => {
                const rfiId = asString(rfi['id']);
                const checked = selectedRfiIds.includes(rfiId);
                return (
                  <label key={rfiId} style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedRfiIds((prev) =>
                          e.target.checked ? [...prev, rfiId] : prev.filter((id) => id !== rfiId),
                        )
                      }
                    />
                    <span>{asString(rfi['question_text'])}</span>
                  </label>
                );
              })}
            </div>
          ) : null}

          <AiPausedBanner
            error={parseError ?? confirmError}
            aiBudgetPaused={preview?.ai_budget_paused}
            parsedDocumentId={preview?.parsed_document_id ?? null}
            aiRunId={preview?.ai_run_id ?? null}
          />

          <ParseReviewPane
            preview={preview}
            sourceFilename={uploadedName}
            parseError={parseError}
            confirmError={confirmError}
            isOffline={!online}
            isConfirming={busy}
            requireSaveMeta={false}
            onConfirm={handleConfirmSdr}
            onRetryParse={
              preview
                ? () => {
                    void fetchParsedDocument(preview.parsed_document_id)
                      .then(setPreview)
                      .catch(setParseError);
                  }
                : undefined
            }
          />
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="SDR versions and PM acknowledgement">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <strong style={{ color: 'var(--text-heading)' }}>SDR versions ({versions.length})</strong>
          {asBoolean(perms['can_acknowledge_sdr']) ? (
            <button
              type="button"
              data-testid="ch2-sdr-ack-btn"
              disabled={!canAck}
              onClick={() => void handleAcknowledgeSdr()}
              style={{ ...PRIMARY_BTN_STYLE(!canAck), marginLeft: 'auto' }}
            >
              Acknowledge SDR (2006)
            </button>
          ) : null}
        </div>
        {openRfis.length > 0 && asBoolean(perms['can_acknowledge_sdr']) ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
            {openRfis.length} open RFI(s) must be answered before acknowledging SDR.
          </span>
        ) : null}
        {versions.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            No SDR version submitted yet.
          </p>
        ) : (
          versions.map((ver) => (
            <div
              key={asString(ver['id'])}
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-2)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--sp-3)',
                fontSize: 'var(--ft-2)',
              }}
            >
              <strong style={{ color: 'var(--text-heading)' }}>v{asNumber(ver['version_no'], 1)}</strong>
              <span>
                {asString(ver['status_alias'])} ({asNumber(ver['status_code'], 0)})
              </span>
              {asNullableString(ver['submitted_by_name']) ? (
                <span style={{ color: 'var(--text-muted)' }}>By {asString(ver['submitted_by_name'])}</span>
              ) : null}
              {asNullableString(ver['acked_by_name']) ? (
                <span style={{ color: 'var(--text-success)' }}>Acked by {asString(ver['acked_by_name'])}</span>
              ) : null}
            </div>
          ))
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--sp-4)' }}>
        <section style={CARD_STYLE} aria-label="Occupied-store access request">
          <strong style={{ color: 'var(--text-heading)' }}>Occupied-store access (DM-W377)</strong>
          {accessReq ? (
            <div style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <span>
                Status: <strong>{asString(accessReq['status_alias'], String(asNumber(accessReq['status_code'], 0)))}</strong>
              </span>
              <span>{asString(accessReq['note'])}</span>
              {asNumber(accessReq['status_code'], 0) === 2710 && asBoolean(perms['can_confirm_occupied_access']) ? (
                <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
                  <input type="date" value={accessDate} onChange={(e) => setAccessDate(e.target.value)} style={INPUT_STYLE} />
                  <button
                    type="button"
                    disabled={!online || busy}
                    onClick={() => void handleConfirmAccess()}
                    style={PRIMARY_BTN_STYLE(!online || busy)}
                  >
                    Confirm access (2720)
                  </button>
                </div>
              ) : null}
            </div>
          ) : asBoolean(perms['can_request_occupied_access']) && m2Open ? (
            <form onSubmit={(e) => void handleRequestAccess(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                placeholder="Note for PM (tenant access timing)"
                value={accessNote}
                onChange={(e) => setAccessNote(e.target.value)}
                style={INPUT_STYLE}
              />
              <button type="submit" disabled={!online || busy} style={SECONDARY_BTN_STYLE(!online || busy)}>
                Request access (2710)
              </button>
            </form>
          ) : (
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>No access wait logged.</span>
          )}
        </section>

        <section style={CARD_STYLE} aria-label="SDR RFIs">
          <strong style={{ color: 'var(--text-heading)' }}>SDR RFIs ({rfis.length})</strong>
          {rfis.map((rfi) => (
            <div key={asString(rfi['id'])} style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              <div>{asString(rfi['question_text'])}</div>
              <div style={{ color: 'var(--text-muted)' }}>
                Code {asNumber(rfi['status_code'], 0)}
                {asNullableString(rfi['answer_text']) ? ` · ${asString(rfi['answer_text'])}` : ''}
              </div>
            </div>
          ))}
          {asBoolean(perms['can_ask_rfi']) && latestVersion ? (
            <form onSubmit={(e) => void handleAskRfi(e)} style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                placeholder="Ask a missing site measurement question"
                value={rfiQuestion}
                onChange={(e) => setRfiQuestion(e.target.value)}
                style={{ ...INPUT_STYLE, flex: 1 }}
              />
              <button type="submit" disabled={!online || busy} style={SECONDARY_BTN_STYLE(!online || busy)}>
                Ask RFI
              </button>
            </form>
          ) : null}
        </section>

        <section style={CARD_STYLE} aria-label="Missing inputs owed">
          <strong style={{ color: 'var(--text-heading)' }}>Missing inputs owed (DM-W196)</strong>
          {missingInputs.map((mi) => {
            const resolved = asNullableString(mi['resolved_at']) !== null;
            return (
              <div
                key={asString(mi['id'])}
                style={{
                  fontSize: 'var(--ft-2)',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-2)',
                }}
              >
                <span>{asString(mi['input_label'])}</span>
                {resolved ? (
                  <span style={{ marginLeft: 'auto', color: 'var(--text-success)' }}>Resolved</span>
                ) : (
                  <button
                    type="button"
                    disabled={!online || busy}
                    onClick={() => void handleResolveMissingInput(asString(mi['id']), asNumber(mi['version'], 1))}
                    style={{ ...SECONDARY_BTN_STYLE(!online || busy), marginLeft: 'auto' }}
                  >
                    Mark resolved
                  </button>
                )}
              </div>
            );
          })}
          {asBoolean(perms['can_report_missing_input']) && m2Open ? (
            <form onSubmit={(e) => void handleReportMissingInput(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                placeholder="Missing input needed from the company"
                value={missingLabel}
                onChange={(e) => setMissingLabel(e.target.value)}
                style={INPUT_STYLE}
              />
              <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                <input
                  type="text"
                  aria-label="Owed by role code"
                  value={missingRoleCode}
                  onChange={(e) => setMissingRoleCode(e.target.value)}
                  style={{ ...INPUT_STYLE, width: '100px' }}
                />
                <button type="submit" disabled={!online || busy} style={SECONDARY_BTN_STYLE(!online || busy)}>
                  Log missing input
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </Ch2ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. Design Set — Clubbed 3D, GFC, Unpriced BOQ (`s_ch2_render`, `/stores/:storeId/ch2/design`)
//    + Retired redirects for `s_ch2_boq` and `s_ch2_gfc` (`DM-W365`)
// ---------------------------------------------------------------------------

const BOQ_PREVIEW_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'line_no', label: '#' },
  { key: 'item_code', label: 'Item code' },
  { key: 'package_code', label: 'Package' },
  { key: 'title', label: 'Title' },
  { key: 'unit', label: 'Unit' },
  { key: 'quantity', label: 'Qty' },
];

export function Ch2RenderRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);
  const [busy, setBusy] = React.useState(false);

  const [renderFileIds, setRenderFileIds] = React.useState<readonly UuidV7[]>([]);
  const [checklistFileIds, setChecklistFileIds] = React.useState<readonly UuidV7[]>([]);
  const [gfcPdfFileIds, setGfcPdfFileIds] = React.useState<readonly UuidV7[]>([]);
  const [gfcCadFileIds, setGfcCadFileIds] = React.useState<readonly UuidV7[]>([]);
  const [boqPreview, setBoqPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [boqFilename, setBoqFilename] = React.useState('');
  const [boqParseError, setBoqParseError] = React.useState<unknown>(null);
  const [boqConfirmedDocId, setBoqConfirmedDocId] = React.useState<BigIntId | null>(null);
  const [submitNote, setSubmitNote] = React.useState('');

  const [replyTextByPoint, setReplyTextByPoint] = React.useState<Record<string, string>>({});
  const [revPartRef, setRevPartRef] = React.useState<'3d' | 'fixture_layout' | 'gfc' | 'boq'>('3d');
  const [revPointText, setRevPointText] = React.useState('');
  const [revRuleId, setRevRuleId] = React.useState('');
  const [revNoRuleWritten, setRevNoRuleWritten] = React.useState(false);
  const [revNeedsException, setRevNeedsException] = React.useState(false);
  const [directionText, setDirectionText] = React.useState('');

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/design-sets`,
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
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['design_deliverable', 'store_boq_line', 'approval_cycle', 'approval_turn', 'revision_point', 'parsed_document', 'store'],
    });
  }, [storeId, reload]);

  const frozen = isHeaderFrozen(data);
  const prereqs = asRecord(data?.['prerequisites']) ?? {};
  const sdrAcked = asBoolean(prereqs['sdr_acked'], true);
  const storeIdAssigned = asBoolean(prereqs['store_id_assigned'], false);
  const storeCode = asNullableString(prereqs['store_code']);
  const bundle = asRecord(data?.['current_bundle']);
  const designClock = asRecord(data?.['design_clock']);
  const designRules = asArray<Record<string, unknown>>(data?.['design_rules']);
  const checklists = asArray<Record<string, unknown>>(data?.['checklists']);
  const revHistory = asArray<Record<string, unknown>>(data?.['revision_history']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const sectionBoq = asRecord(bundle?.['section_boq']);
  const committedBoqLines = asArray<Record<string, unknown>>(sectionBoq?.['lines'] ?? data?.['boq_lines']);
  const bundleStatusCode = asNumber(bundle?.['status_code'], 0);
  const primaryDeliverableId = asNullableString(bundle?.['primary_deliverable_id'] ?? bundle?.['id']);
  const bundleVersion = asNumber(bundle?.['version'], 1);

  const openRevisionPoints = revHistory.flatMap((cycle) =>
    asArray<Record<string, unknown>>(cycle['points']).filter(
      (pt) => asNullableString(pt['replied_at']) === null,
    ),
  );
  const openExceptionTurns = revHistory.filter(
    (turn) =>
      asNumber(turn['kind_code'], 0) === 9783 &&
      asNumber(turn['status_code'], 0) === APPROVAL_TURN_STATUS.WAITING,
  );

  const boardState = deriveBoardState(online, error, !sdrAcked || (!bundle && !boqPreview));

  const handleUploadSectionFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    artifactKindCode: 9324 | 9325 | 9335,
    setter: React.Dispatch<React.SetStateAction<readonly UuidV7[]>>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: artifactKindCode,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setter((prev) => [...prev, done.file_id]);
      setActionMsg(`Uploaded ${file.name}.`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadBoq = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setBoqParseError(null);
    setBoqConfirmedDocId(null);
    setBoqFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: 9318,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: 9318 } },
      );
      const preview = coerceParsedPreview(done.parsed_document, done.file_id, 9318);
      setBoqPreview(preview);
      setActionMsg(
        preview?.status_code === PARSED_DOCUMENT_STATUS.QUEUED
          ? `Uploaded ${file.name}. Mapping non-standard spreadsheet layout (9858)…`
          : `Parsed ${file.name}. Review dynamic extra columns and confirm below.`,
      );
    } catch (err) {
      setBoqPreview(null);
      setBoqParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const [exceptionNotes, setExceptionNotes] = React.useState<Record<string, string>>({});

  const handleConfirmBoqPreview = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      if (payload.manual_rows && payload.manual_rows.length > 0) {
        await confirmParsedDocument(payload.parsed_document_id, {
          expected_version: payload.expected_version,
          change_reason: payload.change_reason,
          manual_rows: payload.manual_rows,
        });
      }
      setBoqConfirmedDocId(payload.parsed_document_id);
      setActionMsg(
        `BOQ parse #${payload.parsed_document_id} confirmed and ready to submit with 3D + GFC in one combined set.`,
      );
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDesignSet = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !boqConfirmedDocId) return;
    setBusy(true);
    setError(null);
    try {
      const revisionReplies = openRevisionPoints.map((pt) => {
        const ptId = asString(pt['point_id'] ?? pt['id']);
        return {
          revision_point_id: ptId,
          reply_text: (replyTextByPoint[ptId] ?? '').trim() || undefined,
        };
      });
      await apiPost(`/stores/${encodeURIComponent(storeId)}/design-sets`, {
        render_file_ids: [...renderFileIds],
        checklist_file_ids: [...checklistFileIds],
        gfc_pdf_file_ids: [...gfcPdfFileIds],
        gfc_cad_file_ids: [...gfcCadFileIds],
        boq_parsed_document_id: boqConfirmedDocId,
        expected_prior_bundle_version: bundle ? bundleVersion : undefined,
        revision_replies: revisionReplies.length > 0 ? revisionReplies : undefined,
        note: submitNote.trim() || undefined,
      });
      setRenderFileIds([]);
      setChecklistFileIds([]);
      setGfcPdfFileIds([]);
      setGfcCadFileIds([]);
      setBoqPreview(null);
      setBoqConfirmedDocId(null);
      setSubmitNote('');
      setActionMsg('Combined 3D + GFC + unpriced BOQ design set submitted (2002).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !primaryDeliverableId || frozen || !revPointText.trim()) return;
    const ruleIdVal = revNoRuleWritten ? null : revRuleId.trim() || null;
    if ((ruleIdVal !== null) === revNoRuleWritten) {
      setError(new Error('Pick a Design Rule Book row OR mark "No rule written" (DM-W112, DM-W117).'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deliverables/${encodeURIComponent(primaryDeliverableId)}/transitions`,
        {
          to_code: DESIGN_DELIVERABLE_STATUS.SENT_BACK,
          expected_version: bundleVersion,
          payload: {
            points: [
              {
                part_ref: revPartRef,
                point_text: revPointText.trim(),
                design_rule_id: ruleIdVal,
                no_rule_written: revNoRuleWritten,
                needs_rule_exception: revNeedsException,
              },
            ],
          },
        },
      );
      setRevPointText('');
      setActionMsg('Revision requested (2003). Agency notified.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveDesignSet = async (): Promise<void> => {
    if (!online || !storeId || !primaryDeliverableId || frozen || !storeIdAssigned || openExceptionTurns.length > 0) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deliverables/${encodeURIComponent(primaryDeliverableId)}/transitions`,
        {
          to_code: DESIGN_DELIVERABLE_STATUS.ACCEPTED,
          expected_version: bundleVersion,
        },
      );
      setActionMsg('Final design set approved (2004). Design Pack v1 opened for Step 2.F.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleEscalationDirection = async (toCode: 2002 | 2003): Promise<void> => {
    if (!online || !storeId || !primaryDeliverableId || !directionText.trim()) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deliverables/${encodeURIComponent(primaryDeliverableId)}/transitions`,
        {
          to_code: toCode,
          expected_version: bundleVersion,
          payload: { direction_text: directionText.trim() },
        },
      );
      setDirectionText('');
      setActionMsg('Project Head escalation direction recorded (DM-W373).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDecideRuleException = async (
    turnId: BigIntId,
    turnVersion: number,
    toCode: 1102 | 1105,
  ): Promise<void> => {
    const note = (exceptionNotes[turnId] ?? '').trim();
    if (!online || !storeId || frozen || note.length < 3) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/approval-turns/${encodeURIComponent(turnId)}/transitions`,
        {
          to_code: toCode,
          expected_version: turnVersion,
          payload:
            toCode === 1102
              ? { justification: note }
              : { rejection_reason: note },
        },
      );
      setExceptionNotes((prev) => ({ ...prev, [turnId]: '' }));
      setActionMsg(toCode === 1102 ? 'Rule exception approved (1102).' : 'Rule exception refused (1105).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const canApproveDesign =
    online &&
    !busy &&
    !frozen &&
    storeIdAssigned &&
    openExceptionTurns.length === 0 &&
    asBoolean(perms['can_approve_design']) &&
    primaryDeliverableId !== null &&
    bundleStatusCode === DESIGN_DELIVERABLE_STATUS.SUBMITTED;

  const crossStoreDetail = isApiClientError(boqParseError)
    ? boqParseError.details?.cross_store
    : undefined;

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_render"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Clubbed design set submission and approval"
      stageData={data}
      isFrozen={frozen}
      board={<Ch2Render {...Ch2RenderFixtureProps} state={boardState} />}
    >
      <section style={CARD_STYLE} aria-label="Clubbed design prerequisites and clock">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', fontSize: 'var(--ft-2)' }}>
          <span>
            SDR ack (2006):{' '}
            <strong style={{ color: sdrAcked ? 'var(--text-success)' : 'var(--text-accent)' }}>
              {sdrAcked ? 'Complete' : 'Waiting on 2.1'}
            </strong>
          </span>
          <span>
            Store ID (2.A):{' '}
            {storeIdAssigned && storeCode ? (
              <strong style={{ color: 'var(--text-success)' }}>{storeCode}</strong>
            ) : (
              <Link to={`/stores/${storeId}/ch2/store-id`} style={{ color: 'var(--text-accent)', fontWeight: 700 }}>
                Missing — blocks 2004 approval (DM-W40)
              </Link>
            )}
          </span>
          {asNullableNumber(data?.['started_from_sqft']) ? (
            <span>
              Nearest template band: <strong>{asNumber(data?.['started_from_sqft'])} sq ft</strong>
            </span>
          ) : null}
          {designClock ? (
            <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
              1st version {asNumber(designClock['first_version_days'], 0)}/10d · Back-and-forth{' '}
              {asNumber(designClock['back_and_forth_days'], 0)}/3d max
            </span>
          ) : null}
        </div>
        {asNullableNumber(data?.['agency_points_per_revision']) !== null ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Revision score rule (DM-W392): {asNumber(data?.['agency_points_per_revision'], -2)} pts per return
            (including no rule written). Escalates to Project Head after 2 revisions (2005).
          </span>
        ) : null}
      </section>

      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load Design Set.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmitDesignSet(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
        <section id="3d" style={CARD_STYLE} aria-label="Section 1: 3D renders and flat fixture layout checklist">
          <strong style={{ color: 'var(--text-heading)' }}>
            1. 3D renders &amp; flat fixture checklist (9324 · DM-W445)
          </strong>
          {asBoolean(perms['can_submit_design_set']) ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              <label>
                3D renders ({renderFileIds.length} uploaded):{' '}
                <input
                  type="file"
                  disabled={!online || busy || !sdrAcked}
                  onChange={(e) => void handleUploadSectionFile(e, 9324, setRenderFileIds)}
                />
              </label>
              <label>
                Checklist attachment ({checklistFileIds.length}):{' '}
                <input
                  type="file"
                  disabled={!online || busy || !sdrAcked}
                  onChange={(e) => void handleUploadSectionFile(e, 9335, setChecklistFileIds)}
                />
              </label>
            </div>
          ) : null}
          {checklists.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              {checklists.map((item, idx) => (
                <li key={asString(item['id'], String(idx))}>
                  {asString(item['label'] ?? item['title'] ?? item['text'])}
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section id="gfc" style={CARD_STYLE} aria-label="Section 2: GFC drawings PDF and CAD">
          <strong style={{ color: 'var(--text-heading)' }}>2. GFC drawings — PDF + CAD (9325)</strong>
          {asBoolean(perms['can_submit_design_set']) ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              <label>
                GFC PDF ({gfcPdfFileIds.length} uploaded):{' '}
                <input
                  type="file"
                  accept=".pdf"
                  disabled={!online || busy || !sdrAcked}
                  onChange={(e) => void handleUploadSectionFile(e, 9325, setGfcPdfFileIds)}
                />
              </label>
              <label>
                GFC CAD ({gfcCadFileIds.length} uploaded):{' '}
                <input
                  type="file"
                  accept=".dwg,.dxf,.zip"
                  disabled={!online || busy || !sdrAcked}
                  onChange={(e) => void handleUploadSectionFile(e, 9325, setGfcCadFileIds)}
                />
              </label>
            </div>
          ) : null}
        </section>

        <section id="boq" style={CARD_STYLE} aria-label="Section 3: Unpriced BOQ Excel/CSV">
          <strong style={{ color: 'var(--text-heading)' }}>
            3. Unpriced BOQ Excel / CSV (9318 · DM-W457, DM-W458)
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Upload real-world .xlsx, .xls, or .csv as-is. Unmapped columns stay preserved in extra_fields_json;
            new item codes flag automatically for catalogue upsert; prices are ignored in Chapter 2 (DM-W430).
          </span>

          {asBoolean(perms['can_submit_design_set']) ? (
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!online || busy || !sdrAcked}
              onChange={(e) => void handleUploadBoq(e)}
              aria-label="Upload unpriced BOQ workbook"
            />
          ) : null}

          {crossStoreDetail ? (
            <div
              role="alert"
              data-testid="ch2-cross-store-alert"
              style={{
                border: '1px solid var(--text-danger)',
                background: 'var(--surface-danger-soft)',
                padding: 'var(--sp-3)',
                borderRadius: '4px',
                fontSize: 'var(--ft-2)',
              }}
            >
              <strong>Wrong-store workbook rejected (DM-W300):</strong> Sheet &quot;{crossStoreDetail.sheet_name}&quot; names &quot;
              {crossStoreDetail.found_store_label}&quot; instead of &quot;{crossStoreDetail.expected_store_label}&quot;.
            </div>
          ) : null}

          <ParseReviewPane
            preview={boqPreview}
            sourceFilename={boqFilename}
            canonicalColumns={BOQ_PREVIEW_COLUMNS}
            parseError={boqParseError}
            isOffline={!online}
            isConfirming={busy}
            requireSaveMeta={false}
            onConfirm={handleConfirmBoqPreview}
            onRetryParse={
              boqPreview
                ? () => {
                    void fetchParsedDocument(boqPreview.parsed_document_id)
                      .then(setBoqPreview)
                      .catch(setBoqParseError);
                  }
                : undefined
            }
          />

          {committedBoqLines.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <strong style={{ fontSize: 'var(--ft-2)', color: 'var(--text-heading)' }}>
                Committed unpriced BOQ lines ({committedBoqLines.length})
              </strong>
              {renderDynamicBoqLinesTable(
                committedBoqLines,
                Array.isArray(sectionBoq?.['extra_columns'])
                  ? (sectionBoq['extra_columns'] as readonly string[])
                  : undefined,
              )}
            </div>
          ) : null}
        </section>

        {asBoolean(perms['can_submit_design_set']) && sdrAcked ? (
          <section style={CARD_STYLE} aria-label="Submit combined 3D + GFC + BOQ set">
            {openRevisionPoints.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  Answer every open revision point before resubmitting (DM-W32)
                </strong>
                {openRevisionPoints.map((pt) => {
                  const ptId = asString(pt['point_id'] ?? pt['id']);
                  return (
                    <div key={ptId} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontSize: 'var(--ft-2)' }}>
                        [{asString(pt['part_ref'])}] {asString(pt['point_text'])}
                      </span>
                      <input
                        type="text"
                        placeholder="Type correction reply for this point"
                        value={replyTextByPoint[ptId] ?? ''}
                        onChange={(e) =>
                          setReplyTextByPoint((prev) => ({ ...prev, [ptId]: e.target.value }))
                        }
                        style={INPUT_STYLE}
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Submission note (optional)"
                value={submitNote}
                onChange={(e) => setSubmitNote(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="submit"
                data-testid="ch2-submit-design-set-btn"
                disabled={
                  !online ||
                  busy ||
                  renderFileIds.length === 0 ||
                  gfcPdfFileIds.length === 0 ||
                  gfcCadFileIds.length === 0 ||
                  !boqConfirmedDocId
                }
                style={PRIMARY_BTN_STYLE(
                  !online ||
                    busy ||
                    renderFileIds.length === 0 ||
                    gfcPdfFileIds.length === 0 ||
                    gfcCadFileIds.length === 0 ||
                    !boqConfirmedDocId,
                )}
              >
                {bundle ? 'Resubmit combined design set' : 'Submit combined design set (2.3)'}
              </button>
            </div>
          </section>
        ) : null}
      </form>

      {primaryDeliverableId && (asBoolean(perms['can_approve_design']) || asBoolean(perms['can_request_revision'])) ? (
        <section style={CARD_STYLE} aria-label="Retail Coordinator review">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
            <strong style={{ color: 'var(--text-heading)' }}>Retail Coordinator decision (2.3)</strong>
            <button
              type="button"
              data-testid="ch2-approve-design-btn"
              disabled={!canApproveDesign}
              onClick={() => void handleApproveDesignSet()}
              style={{ ...PRIMARY_BTN_STYLE(!canApproveDesign), marginLeft: 'auto' }}
            >
              Approve final design (2004)
            </button>
          </div>
          {asBoolean(perms['can_request_revision']) ? (
            <form onSubmit={(e) => void handleRequestRevision(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <select
                  value={revPartRef}
                  onChange={(e) => setRevPartRef(e.target.value as '3d' | 'fixture_layout' | 'gfc' | 'boq')}
                  style={INPUT_STYLE}
                >
                  <option value="3d">3D render</option>
                  <option value="fixture_layout">Fixture layout</option>
                  <option value="gfc">GFC drawings</option>
                  <option value="boq">Unpriced BOQ</option>
                </select>
                <input
                  type="text"
                  placeholder="Revision point text"
                  value={revPointText}
                  onChange={(e) => setRevPointText(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                />
                <select
                  disabled={revNoRuleWritten}
                  value={revRuleId}
                  onChange={(e) => setRevRuleId(e.target.value)}
                  style={INPUT_STYLE}
                >
                  <option value="">Select Design Rule Book row…</option>
                  {designRules.map((r) => (
                    <option key={asString(r['id'])} value={asString(r['id'])}>
                      {asString(r['rule_code'] ?? r['id'])} — {asString(r['title'] ?? r['rule_text'])}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', fontSize: 'var(--ft-2)' }}>
                <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                  <input type="checkbox" checked={revNoRuleWritten} onChange={(e) => setRevNoRuleWritten(e.target.checked)} />
                  No rule written (still deducts revision points per DM-W117)
                </label>
                <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                  <input type="checkbox" checked={revNeedsException} onChange={(e) => setRevNeedsException(e.target.checked)} />
                  Needs Retail Head rule exception (9783)
                </label>
                <button
                  type="submit"
                  disabled={!online || busy || frozen}
                  style={{ ...SECONDARY_BTN_STYLE(!online || busy || frozen), marginLeft: 'auto' }}
                >
                  Request revision (2003)
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}

      {bundleStatusCode === DESIGN_DELIVERABLE_STATUS.ESCALATED_AFTER_2_REVISIONS &&
      asBoolean(perms['can_record_escalation_direction']) ? (
        <section style={CARD_STYLE} aria-label="Project Head escalation direction">
          <strong style={{ color: 'var(--text-heading)' }}>
            Escalated after 2 revisions (2005) — Project Head direction (DM-W373)
          </strong>
          <input
            type="text"
            placeholder="Record direction to Agency or Retail Coordinator"
            value={directionText}
            onChange={(e) => setDirectionText(e.target.value)}
            style={INPUT_STYLE}
          />
          <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
            <button
              type="button"
              disabled={!online || busy || !directionText.trim()}
              onClick={() => void handleEscalationDirection(2003)}
              style={SECONDARY_BTN_STYLE(!online || busy || !directionText.trim())}
            >
              Send back to Agency (2003)
            </button>
            <button
              type="button"
              disabled={!online || busy || !directionText.trim()}
              onClick={() => void handleEscalationDirection(2002)}
              style={PRIMARY_BTN_STYLE(!online || busy || !directionText.trim())}
            >
              Return to Retail Coordinator review (2002)
            </button>
          </div>
        </section>
      ) : null}

      {openExceptionTurns.length > 0 && asBoolean(perms['can_decide_rule_exception']) ? (
        <section style={CARD_STYLE} aria-label="Retail Head rule exception decisions">
          <strong style={{ color: 'var(--text-heading)' }}>Open rule exceptions (9783, DM-W114)</strong>
          {openExceptionTurns.map((turn) => {
            const turnId = asString(turn['turn_id'] ?? turn['id']);
            const turnVer = asNumber(turn['turn_version'] ?? turn['version'], 1);
            const noteVal = (exceptionNotes[turnId] ?? '').trim();
            return (
              <div key={turnId} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--ft-2)' }}>Exception turn #{turnId}</span>
                <input
                  type="text"
                  placeholder="Justification or refusal reason (3+ chars)"
                  value={exceptionNotes[turnId] ?? ''}
                  onChange={(e) => setExceptionNotes((prev) => ({ ...prev, [turnId]: e.target.value }))}
                  style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                />
                <button
                  type="button"
                  disabled={!online || busy || frozen || noteVal.length < 3}
                  onClick={() => void handleDecideRuleException(turnId, turnVer, 1102)}
                  style={PRIMARY_BTN_STYLE(!online || busy || frozen || noteVal.length < 3)}
                >
                  Approve exception (1102)
                </button>
                <button
                  type="button"
                  disabled={!online || busy || frozen || noteVal.length < 3}
                  onClick={() => void handleDecideRuleException(turnId, turnVer, 1105)}
                  style={SECONDARY_BTN_STYLE(!online || busy || frozen || noteVal.length < 3)}
                >
                  Refuse (1105)
                </button>
              </div>
            );
          })}
        </section>
      ) : null}
    </Ch2ScreenFrame>
  );
}

/** Retired `s_ch2_boq` redirect -> `/stores/:storeId/ch2/design#boq` (`DM-W365`). */
export function Ch2BoqRetiredRedirectRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId: string }>();
  return <Navigate to={storeId ? `/stores/${encodeURIComponent(storeId)}/ch2/design#boq` : '/board'} replace />;
}

/** Retired `s_ch2_gfc` redirect -> `/stores/:storeId/ch2/design#gfc` (`DM-W365`). */
export function Ch2GfcRetiredRedirectRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId: string }>();
  return <Navigate to={storeId ? `/stores/${encodeURIComponent(storeId)}/ch2/design#gfc` : '/board'} replace />;
}

// ---------------------------------------------------------------------------
// 3. Store ID (`s_ch2_storeid`, `/stores/:storeId/ch2/store-id`)
// ---------------------------------------------------------------------------

export function Ch2StoreIdRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [confirmedCheck, setConfirmedCheck] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/store-code`,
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
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), { storeId, tables: ['store', 'city'] });
  }, [storeId, reload]);

  const m2Open = asBoolean(data?.['m2_open'], true);
  const assigned = asRecord(data?.['assigned']);
  const assignedCode = asNullableString(assigned?.['store_code']);
  const previewCode = asNullableString(data?.['preview_next_store_code']);
  const previewConflict = asRecord(data?.['preview_conflict']);
  const missedBlock = asRecord(data?.['missed_store_ids']);
  const missedItems = asArray<Record<string, unknown>>(missedBlock?.['items']);
  const perms = asRecord(data?.['permissions']) ?? {};
  const storeName = asString(asRecord(data?.['header'])?.['store_name'], asString(data?.['store_name']));
  const storeVersion = asNumber(asRecord(data?.['header'])?.['version'] ?? data?.['version'], 1);

  const boardState = deriveBoardState(online, error, !m2Open);

  const handleConfirmStoreId = async (): Promise<void> => {
    if (!online || !storeId || !previewCode || !confirmedCheck || assignedCode) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/store-code/confirm`,
        {
          expected_version: storeVersion,
          confirmed_store_name: storeName,
          previewed_store_code: previewCode,
        },
      );
      setActionMsg(`Store ID ${asString(res.data['store_code'], previewCode)} assigned permanently (9932).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_storeid"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Confirming Store ID"
      stageData={data}
      board={
        isDesktop ? (
          <Ch2StoreidDesk {...Ch2StoreidDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2Storeid {...Ch2StoreidFixtureProps} state={boardState} />
        )
      }
    >
      {error ? (
        <div role="alert" data-testid="ch2-storeid-error" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load or confirm Store ID.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      <section style={CARD_STYLE} aria-label="Store ID assignment">
        <strong style={{ color: 'var(--text-heading)' }}>
          Store ID (&lt;CITY&gt;&lt;4-digit&gt;, zero hyphen — DM-W341)
        </strong>

        {assignedCode ? (
          <div data-testid="ch2-storeid-assigned" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: 'var(--ft-5)', fontWeight: 700, color: 'var(--text-success)' }}>
              {assignedCode}
            </span>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              Assigned permanently (zero edit route per DM-W308)
              {asNullableString(assigned?.['assigned_by_name'])
                ? ` by ${asString(assigned?.['assigned_by_name'])}`
                : ''}
              {asNullableString(assigned?.['assigned_at_utc'])
                ? ` at ${asString(assigned?.['assigned_at_utc'])}`
                : ''}
              .
            </span>
          </div>
        ) : !m2Open ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Locked until M2 (agreement signed, 1202) is recorded.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
            <div>
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>Next server preview ID: </span>
              <strong data-testid="ch2-storeid-preview" style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
                {previewCode ?? '—'}
              </strong>
              {previewCode && !STORE_ID_CODE_RE.test(previewCode) ? (
                <span style={{ marginLeft: '8px', color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
                  (Expected &lt;CITY&gt;&lt;4-digit&gt; format)
                </span>
              ) : null}
            </div>

            {previewConflict ? (
              <div
                role="alert"
                data-testid="ch2-storeid-conflict"
                style={{
                  border: '1px solid var(--text-danger)',
                  background: 'var(--surface-danger-soft)',
                  padding: 'var(--sp-3)',
                  borderRadius: '4px',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <strong>Duplicate Store ID blocked (DM-W174):</strong> Held by{' '}
                {asString(previewConflict['property_ref'])} — {asString(previewConflict['store_name'])}.
              </div>
            ) : null}

            {asBoolean(perms['can_confirm_store_id']) ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
                  <input
                    type="checkbox"
                    checked={confirmedCheck}
                    disabled={!online || busy || !previewCode || previewConflict !== null}
                    onChange={(e) => setConfirmedCheck(e.target.checked)}
                  />
                  Confirm {previewCode ?? 'next Store ID'} for {storeName || `Store #${storeId}`}
                </label>
                <button
                  type="button"
                  data-testid="ch2-storeid-confirm-btn"
                  disabled={!online || busy || !confirmedCheck || !previewCode || previewConflict !== null}
                  onClick={() => void handleConfirmStoreId()}
                  style={PRIMARY_BTN_STYLE(!online || busy || !confirmedCheck || !previewCode || previewConflict !== null)}
                >
                  Confirm &amp; assign Store ID
                </button>
              </div>
            ) : null}
          </div>
        )}
      </section>

      <section style={CARD_STYLE} aria-label="Cross-store missed Store IDs">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Missed Store IDs (&gt; 1 IST calendar day past M2): {asNumber(missedBlock?.['total_count'], missedItems.length)}
          </strong>
          {asNullableString(missedBlock?.['data_as_of_utc']) ? (
            <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              As of {asString(missedBlock?.['data_as_of_utc'])}
            </span>
          ) : null}
        </div>
        {missedItems.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Zero overdue Store IDs in your scope.
          </p>
        ) : (
          missedItems.map((item) => (
            <div key={asString(item['store_id'])} style={{ fontSize: 'var(--ft-2)', display: 'flex', gap: 'var(--sp-3)' }}>
              <Link to={`/stores/${asString(item['store_id'])}/ch2/store-id`} style={{ color: 'var(--text-accent)', fontWeight: 700 }}>
                {asString(item['property_ref'])} — {asString(item['store_name'])}
              </Link>
              <span style={{ color: 'var(--text-muted)' }}>{asString(item['city_code'])}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--text-danger)', fontWeight: 700 }}>
                {asNumber(item['days_since_m2'], 0)}d since M2
              </span>
            </div>
          ))
        )}
      </section>
    </Ch2ScreenFrame>
  );
}
