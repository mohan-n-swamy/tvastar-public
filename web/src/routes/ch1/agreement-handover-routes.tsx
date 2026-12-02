// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 1 web route wrappers:
// - `s_ch1_agreement_status` (`Ch1AgreementStatusRoute`)
// - `s_ch1_site_handover` (`Ch1SiteHandoverRoute`)
// - `s_ch1_org_estimate` (`Ch1CapexEstimateRoute`)

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AGREEMENT_STATUS,
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  HANDOVER_CLAIM_STATUS,
  HANDOVER_CONDITION_STATUS,
  indiaDateFromInstant,
  rupeesToPaise,
  safePaiseNumber,
  sumPaise,
  type BigIntId,
  type IsoDate,
  type UuidV7,
} from '@tvastar/core';
import {
  Ch1AgreementStatus,
  Ch1AgreementStatusDesk,
  Ch1AgreementStatusDeskFixtureProps,
  Ch1AgreementStatusFixtureProps,
  Ch1CapexEstimate,
  Ch1CapexEstimateDesk,
  Ch1CapexEstimateDeskFixtureProps,
  Ch1CapexEstimateFixtureProps,
  Ch1SiteHandover,
  Ch1SiteHandoverDesk,
  Ch1SiteHandoverDeskFixtureProps,
  Ch1SiteHandoverFixtureProps,
} from '../../generated/ch1';
import {
  apiGet,
  apiPost,
  getFileDownloadUrl,
  hasAllowedAction,
  submitOrQueueFieldMutation,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
} from '../../api/client';
import { isAiBudgetPausedError } from '../../components/AiPausedBanner';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CH1_AI_FEATURE_KIND,
  CH1_ARTIFACT_KIND,
  Ch1AiPausedSection,
  Ch1BoardFrame,
  DANGER_BTN_STYLE,
  ErrorRetryBanner,
  INPUT_STYLE,
  InlineRevisionPanel,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  WebCameraReadOnlyNotice,
  asArray,
  asNullableNumber,
  asNumber,
  asRecord,
  asString,
  deriveBoardState,
  extractCh1StageLine,
  formatInrPaise,
  type ApprovalTurnRow,
  type RevisionPointView,
} from './shared';

// ---------------------------------------------------------------------------
// 7. `s_ch1_agreement_status` — Agreement Status (`/stores/:storeId/ch1/agreement`)
// ---------------------------------------------------------------------------

export function Ch1AgreementStatusRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [signedFileId, setSignedFileId] = React.useState<UuidV7 | null>(null);
  const [signedOn, setSignedOn] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [committedHandoverDate, setCommittedHandoverDate] = React.useState<IsoDate>(() =>
    indiaDateFromInstant(new Date()),
  );
  const [rentStartDate, setRentStartDate] = React.useState<IsoDate>(() =>
    indiaDateFromInstant(new Date()),
  );
  const [melentoRef, setMelentoRef] = React.useState('');
  const [isSignedConfirmed, setIsSignedConfirmed] = React.useState(false);
  const [correctionReason, setCorrectionReason] = React.useState('');
  const [aiError, setAiError] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/agreements`,
      );
      setPayload(res.data);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load agreement status.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['agreement_record', 'ai_run', 'store', 'handover_condition'],
      storeId,
    });
  }, [loadData, storeId]);

  const storeRec = asRecord(payload?.['store']);
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const history = asArray<Record<string, unknown>>(payload?.['agreements'] ?? payload?.['history']);
  const latestAiRun = asRecord(payload?.['latest_ai_run']);
  const step15Open = asNumber(
    asRecord(payload?.['step_15_summary'])?.['unresolved_shortfall_count'],
    0,
  );
  const m2HoldReason = asString(payload?.['m2_hold_reason']) || null;

  const canRecordSigned = hasAllowedAction(me, 'ch1.agr.record_signed');
  const canCorrectDates = hasAllowedAction(me, 'ch1.agr.correct_dates');

  const handleUploadSignedPdf = async (file: File): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH1_ARTIFACT_KIND.SIGNED_AGREEMENT_PDF,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setSignedFileId(done.file_id);
      setNotice('Signed Melento PDF uploaded (artifact 9323).');
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Signed PDF upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordSigned = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!storeId || !online || busy || !signedFileId || !isSignedConfirmed) return;
    setBusy(true);
    setErrorMsg(null);
    setAiError(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/agreements`,
        {
          expected_store_version: storeVersion,
          signed_file_id: signedFileId,
          signed_on: signedOn,
          committed_handover_date: committedHandoverDate,
          rent_start_date: rentStartDate,
          melento_ref: melentoRef.trim() || null,
          is_signed_confirmed: true,
          correction_reason: correctionReason.trim() || null,
        },
      );
      setNotice(
        res.data['m2_emitted'] === true
          ? 'Signed agreement recorded (1202) and M2 emitted.'
          : 'Signed agreement recorded (1202).',
      );
      await loadData();
    } catch (err) {
      if (isAiBudgetPausedError(err)) {
        setAiError(err);
      } else {
        setErrorMsg(isApiClientError(err) ? err.message : 'Could not record signed agreement.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCorrectDates = async (): Promise<void> => {
    if (!storeId || !online || busy || correctionReason.trim().length < 5) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/agreements/corrections`, {
        expected_store_version: storeVersion,
        committed_handover_date: committedHandoverDate,
        rent_start_date: rentStartDate,
        correction_reason: correctionReason.trim(),
      });
      setNotice('Agreement dates corrected (append-only version created).');
      setCorrectionReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not correct agreement dates.');
    } finally {
      setBusy(false);
    }
  };

  const handleRetryM2 = async (): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/agreements/retry-m2`, {
        expected_store_version: storeVersion,
      });
      setNotice('M2 re-evaluated.');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not retry M2.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, step15Open > 0 && history.length === 0);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_agreement_status"
      storeId={storeId || null}
      online={online}
      offlineContext="Signed agreement recording and date corrections"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1AgreementStatusDesk {...Ch1AgreementStatusDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1AgreementStatus {...Ch1AgreementStatusFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner message={errorMsg} onRetry={() => void loadData()} />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      <Ch1AiPausedSection
        featureKindCode={CH1_AI_FEATURE_KIND.LEASE_CLAUSE_CHECK}
        aiRunStatusCode={asNullableNumber(latestAiRun?.['status_code'])}
        aiRunId={asString(latestAiRun?.['id']) || null}
        error={aiError}
        manualLabel="Review agreement clauses manually"
      />

      {step15Open > 0 ? (
        <div role="status" style={CARD_STYLE}>
          Waiting for Handover conditions (1.5) to settle ({step15Open} shortfalls open).
        </div>
      ) : null}

      {m2HoldReason ? (
        <div role="status" style={CARD_STYLE}>
          <span>M2 held: {m2HoldReason}</span>
          <button
            type="button"
            disabled={!online || busy}
            onClick={() => void handleRetryM2()}
            style={SECONDARY_BTN_STYLE(!online || busy)}
          >
            Retry M2
          </button>
        </div>
      ) : null}

      {canRecordSigned ? (
        <form onSubmit={(e) => void handleRecordSigned(e)} style={CARD_STYLE} data-testid="ch1-agreement-form">
          <strong style={{ fontSize: 'var(--ft-4)' }}>
            Record signed copy and handover date (online-only, 1202)
          </strong>
          <div style={{ display: 'grid', gridTemplateColumns: isDesktop ? 'repeat(3, 1fr)' : '1fr', gap: 'var(--sp-2)' }}>
            <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              Signed Melento PDF (9323)
              <input
                type="file"
                accept="application/pdf"
                disabled={!online || busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadSignedPdf(f);
                }}
              />
            </label>
            <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              Signed on
              <input
                type="date"
                value={signedOn}
                onChange={(e) => setSignedOn(e.target.value as IsoDate)}
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
            </label>
            <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              Committed handover date
              <input
                type="date"
                value={committedHandoverDate}
                onChange={(e) => setCommittedHandoverDate(e.target.value as IsoDate)}
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
            </label>
            <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              Rent start date (DM-W363)
              <input
                type="date"
                value={rentStartDate}
                onChange={(e) => setRentStartDate(e.target.value as IsoDate)}
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
            </label>
            <input
              type="text"
              value={melentoRef}
              onChange={(e) => setMelentoRef(e.target.value)}
              placeholder="External Melento link / ref (optional)"
              disabled={!online || busy}
              style={INPUT_STYLE}
            />
            <input
              type="text"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Correction reason (required on resubmit / date edit)"
              disabled={!online || busy}
              style={INPUT_STYLE}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)', fontSize: 'var(--ft-3)' }}>
            <input
              type="checkbox"
              checked={isSignedConfirmed}
              onChange={(e) => setIsSignedConfirmed(e.target.checked)}
              disabled={!online || busy}
            />
            I confirm this Melento lease agreement is fully signed by both parties (DM-W56).
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <button
              type="submit"
              disabled={!online || busy || !signedFileId || !isSignedConfirmed || step15Open > 0}
              style={PRIMARY_BTN_STYLE(
                !online || busy || !signedFileId || !isSignedConfirmed || step15Open > 0,
              )}
            >
              Record signed (1202)
            </button>
            {canCorrectDates ? (
              <button
                type="button"
                disabled={!online || busy || correctionReason.trim().length < 5}
                onClick={() => void handleCorrectDates()}
                style={SECONDARY_BTN_STYLE(!online || busy || correctionReason.trim().length < 5)}
              >
                Correct dates (City Head)
              </button>
            ) : null}
          </div>
        </form>
      ) : null}

      <section style={CARD_STYLE} data-testid="ch1-agreement-history">
        <strong style={{ fontSize: 'var(--ft-4)' }}>
          Append-only agreement history ({history.length})
        </strong>
        {history.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>No agreement versions recorded yet.</p>
        ) : (
          history.map((row) => (
            <div
              key={`${asString(row['id'])}-${asNumber(row['version_no'], 1)}`}
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-2)',
                fontSize: 'var(--ft-2)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 'var(--sp-2)',
              }}
            >
              <span>
                v{asNumber(row['version_no'], 1)} · {asString(row['status_alias'], '')} (
                {asNumber(row['status_code'], AGREEMENT_STATUS.NOT_SIGNED)}) · Handover:{' '}
                {asString(row['committed_handover_date'], '—')} · Rent start:{' '}
                {asString(row['rent_start_date'], '—')}
              </span>
              {asString(row['signed_file_id']) ? (
                <a
                  href={getFileDownloadUrl(asString(row['signed_file_id']))}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Download signed PDF
                </a>
              ) : null}
            </div>
          ))
        )}
      </section>
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 8. `s_ch1_site_handover` — Site Handover (`/stores/:storeId/ch1/site-handover`)
// ---------------------------------------------------------------------------

export function Ch1SiteHandoverRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [claimedDate, setClaimedDate] = React.useState<IsoDate>(() =>
    indiaDateFromInstant(new Date()),
  );
  const [claimNote, setClaimNote] = React.useState('');
  const [refusalReason, setRefusalReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/handover-claims`,
      );
      setPayload(res.data);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load site handover.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['site_handover_claim', 'handover_condition', 'store'],
      storeId,
    });
  }, [loadData, storeId]);

  const storeRec = asRecord(payload?.['store']);
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const liveClaim = asRecord(payload?.['live_claim']);
  const conditions = asArray<Record<string, unknown>>(payload?.['conditions']);
  const photos = asArray<Record<string, unknown>>(payload?.['photos']);
  const [capturedPhotoIds, setCapturedPhotoIds] = React.useState<string[]>([]);
  const photoIds = [
    ...photos.map((p) => asString(p['file_id'])).filter(Boolean),
    ...capturedPhotoIds,
  ];

  const canClaim = hasAllowedAction(me, 'ch1.handover.claim');
  const canPmDecide = hasAllowedAction(me, 'ch1.handover.pm_decide');

  const handleSayLandlordReady = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/handover-claims`, {
        expected_store_version: storeVersion,
        claimed_date: claimedDate,
        note: claimNote.trim() || null,
      });
      setNotice(`Landlord ready claim recorded for ${claimedDate} (1401).`);
      setClaimNote('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record landlord ready claim.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimDecision = async (toCode: 1402 | 1403): Promise<void> => {
    const claimId = asString(liveClaim?.['id']);
    if (!storeId || !claimId || !online || busy) return;
    if (toCode === HANDOVER_CLAIM_STATUS.REFUSED && refusalReason.trim().length < 10) {
      setErrorMsg('Provide a refusal reason of at least 10 characters (DM-W360).');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const body =
        toCode === HANDOVER_CLAIM_STATUS.CONFIRMED
          ? {
              to_code: toCode,
              expected_version: asNumber(liveClaim?.['version'], 1),
              payload: {
                photo_file_ids: photoIds,
                condition_ticks: conditions.map((c) => ({
                  condition_id: asString(c['id']),
                  to_code:
                    asNumber(c['status_code'], HANDOVER_CONDITION_STATUS.NOT_MET) ===
                    HANDOVER_CONDITION_STATUS.MET
                      ? HANDOVER_CONDITION_STATUS.MET
                      : HANDOVER_CONDITION_STATUS.NOT_MET,
                })),
              },
            }
          : {
              to_code: toCode,
              expected_version: asNumber(liveClaim?.['version'], 1),
              reason: refusalReason.trim(),
              payload: { photo_file_ids: photoIds },
            };
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/handover-claims/${encodeURIComponent(claimId)}/transitions`,
        body,
        { storeId, screenId: 's_ch1_site_handover', label: 'Site handover decision' },
      );
      if (result.queued_offline) {
        setNotice('Saved offline — site handover decision will sync when back online.');
        return;
      }
      setNotice(
        toCode === HANDOVER_CLAIM_STATUS.CONFIRMED
          ? 'Site handover confirmed (1402) — effective handover date locked to T.'
          : 'Site handover refused (1403) — returned to creator.',
      );
      setRefusalReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record site handover decision.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, liveClaim === null && !errorMsg);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_site_handover"
      storeId={storeId || null}
      online={online}
      offlineContext="Site handover claim, confirm, and refuse decisions"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1SiteHandoverDesk {...Ch1SiteHandoverDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1SiteHandover {...Ch1SiteHandoverFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner message={errorMsg} onRetry={() => void loadData()} />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      <WebCameraReadOnlyNotice
        tier={1}
        scopeLabel="site handover condition proof & photos (artifact 9340, DM-W309)"
        storeId={storeId || null}
        screenId="s_ch1_site_handover"
        artifactKindCode={9340}
        disabled={!(canClaim || canPmDecide)}
        onCaptured={(c) => setCapturedPhotoIds((prev) => [...prev, c.file_id])}
      />

      {!liveClaim ? (
        <section style={CARD_STYLE} data-testid="ch1-handover-claim-empty">
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Landlord has not been marked ready yet.
          </p>
          {canClaim ? (
            <form
              onSubmit={(e) => void handleSayLandlordReady(e)}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
            >
              <input
                type="date"
                value={claimedDate}
                onChange={(e) => setClaimedDate(e.target.value as IsoDate)}
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={claimNote}
                onChange={(e) => setClaimNote(e.target.value)}
                placeholder="Optional note"
                disabled={!online || busy}
                style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
              />
              <button
                type="submit"
                disabled={!online || busy}
                style={PRIMARY_BTN_STYLE(!online || busy)}
              >
                Say the landlord is ready
              </button>
            </form>
          ) : null}
        </section>
      ) : (
        <section style={CARD_STYLE} data-testid="ch1-handover-live-claim">
          <div style={{ fontWeight: 700, fontSize: 'var(--ft-4)' }}>
            Live handover claim — {asString(liveClaim['status_alias'], '')} (
            {asNumber(liveClaim['status_code'], HANDOVER_CLAIM_STATUS.CLAIMED)})
          </div>
          <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Claimed handover date (T): {asString(liveClaim['claimed_date'], '—')} · Rent start
            (read-only, DM-W363): {asString(storeRec?.['rent_start_date'], '—')} · Camera photos
            received: {photoIds.length}
          </div>

          {canPmDecide &&
          asNumber(liveClaim['status_code'], 0) === HANDOVER_CLAIM_STATUS.CLAIMED ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <input
                type="text"
                value={refusalReason}
                onChange={(e) => setRefusalReason(e.target.value)}
                placeholder="Refusal reason (min 10 chars if refusing)"
                disabled={!online || busy}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="button"
                disabled={!online || busy || photoIds.length === 0}
                onClick={() => void handleClaimDecision(HANDOVER_CLAIM_STATUS.CONFIRMED)}
                style={PRIMARY_BTN_STYLE(!online || busy || photoIds.length === 0)}
              >
                Confirm site handover (1402)
              </button>
              <button
                type="button"
                disabled={
                  !online || busy || photoIds.length === 0 || refusalReason.trim().length < 10
                }
                onClick={() => void handleClaimDecision(HANDOVER_CLAIM_STATUS.REFUSED)}
                style={DANGER_BTN_STYLE(
                  !online || busy || photoIds.length === 0 || refusalReason.trim().length < 10,
                )}
              >
                Refuse site handover (1403)
              </button>
            </div>
          ) : null}
        </section>
      )}

      {conditions.length > 0 ? (
        <section style={CARD_STYLE} data-testid="ch1-handover-conditions-status">
          <strong style={{ fontSize: 'var(--ft-4)' }}>
            Confirmed conditions ({conditions.length}) — zero impact-notes field (DM-W424)
          </strong>
          {conditions.map((c) => {
            const condId = asString(c['id']);
            const stCode = asNumber(c['status_code'], 0);
            return (
              <div
                key={condId}
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--sp-2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 'var(--sp-2)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <span>
                  #{condId}: {asString(c['condition_text'])} —{' '}
                  {asString(c['status_alias'], String(stCode))}
                </span>
                {stCode === HANDOVER_CONDITION_STATUS.NOT_MET && storeId ? (
                  <Link
                    to={`/stores/${encodeURIComponent(storeId)}/ch1/conditions/${encodeURIComponent(condId)}/estimate`}
                  >
                    Open Org estimate (1.C)
                  </Link>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 9. `s_ch1_org_estimate` — Estimate for Unmet Handover Condition
// ---------------------------------------------------------------------------

interface EstimateLineDraft {
  readonly description: string;
  readonly amountRupees: string;
  readonly taxRupees: string;
}

export function Ch1CapexEstimateRoute(): React.ReactElement {
  const { storeId = '', condId = '' } = useParams<{ storeId: BigIntId; condId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [lines, setLines] = React.useState<readonly EstimateLineDraft[]>([
    { description: '', amountRupees: '', taxRupees: '0' },
  ]);
  const [timingNote, setTimingNote] = React.useState('');
  const [supportingFileIds, setSupportingFileIds] = React.useState<readonly UuidV7[]>([]);
  const [justification, setJustification] = React.useState('');
  const [directionNote, setDirectionNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId || !condId) return;
    setErrorMsg(null);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/estimates`,
      );
      setPayload(res.data);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load Org estimate.');
    }
  }, [storeId, condId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['unmet_condition_estimate', 'approval_cycle', 'approval_turn', 'revision_point'],
      storeId,
    });
  }, [loadData, storeId]);

  const conditionRec = asRecord(payload?.['handover_condition']);
  const condVersion = asNumber(conditionRec?.['version'], 1);
  const estimates = asArray<Record<string, unknown>>(payload?.['estimates']);
  const cycle = asRecord(payload?.['approval_cycle']);
  const turns = asArray<ApprovalTurnRow>(cycle?.['turns'] ?? payload?.['approval_turns']);
  const revisions = asArray<RevisionPointView>(payload?.['revision_points']);

  const canSubmitEst = hasAllowedAction(me, 'ch1.unmet_est.submit');
  const canDecideEst = hasAllowedAction(me, 'ch1.unmet_est.decide');
  const canDirectionEst = hasAllowedAction(me, 'ch1.unmet_est.direction');

  const computedTotalPaise = React.useMemo(() => {
    try {
      const vals: bigint[] = [];
      for (const line of lines) {
        if (line.amountRupees.trim()) vals.push(rupeesToPaise(line.amountRupees.trim()));
        if (line.taxRupees.trim()) vals.push(rupeesToPaise(line.taxRupees.trim()));
      }
      return safePaiseNumber(sumPaise(vals));
    } catch {
      return null;
    }
  }, [lines]);

  const handleUploadEstimateSheet = async (file: File): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH1_ARTIFACT_KIND.ORG_ESTIMATE_SHEET,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setSupportingFileIds((prev) => [...prev, done.file_id]);
      setNotice('Estimate sheet uploaded (artifact 9341).');
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Estimate sheet upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitEstimate = async (mode: 'initial' | 'resubmit'): Promise<void> => {
    if (!storeId || !condId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const parsedLines = lines
        .filter((l) => l.description.trim().length >= 3 && l.amountRupees.trim().length > 0)
        .map((l) => ({
          description: l.description.trim(),
          amount_paise: safePaiseNumber(rupeesToPaise(l.amountRupees.trim())),
          tax_paise: safePaiseNumber(rupeesToPaise(l.taxRupees.trim() || '0')),
        }));
      if (parsedLines.length === 0) {
        setErrorMsg('Enter at least one line item with description (>= 3 chars) and INR amount.');
        setBusy(false);
        return;
      }
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/estimates`,
        {
          expected_condition_version: condVersion,
          mode,
          lines: parsedLines,
          timing_consequence_note: timingNote.trim() || null,
          supporting_file_ids: supportingFileIds,
        },
      );
      setNotice(`Unmet condition estimate ${mode === 'initial' ? 'shared' : 'resubmitted'}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not share estimate.');
    } finally {
      setBusy(false);
    }
  };

  const handleEstimateTurn = async (turn: ApprovalTurnRow, toCode: 1102 | 1103): Promise<void> => {
    if (!storeId || !online || busy) return;
    if (toCode === APPROVAL_TURN_STATUS.APPROVED && justification.trim().length < 10) {
      setErrorMsg('Written cost justification (min 10 chars) is mandatory to approve (DM-W102).');
      return;
    }
    if (toCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION && !justification.trim()) {
      setErrorMsg('Enter at least one revision point.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const body =
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? { to_code: toCode, expected_version: turn.version, reason: justification.trim(), payload: {} }
          : {
              to_code: toCode,
              expected_version: turn.version,
              payload: { points: [{ target_part_code: 9528, point_text: justification.trim() }] },
            };
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/approval-turns/${encodeURIComponent(turn.id)}/transitions`,
        body,
      );
      setNotice(
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? 'Estimate approved by Retail Head (1102).'
          : 'Revision requested on estimate (1103).',
      );
      setJustification('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record estimate decision.');
    } finally {
      setBusy(false);
    }
  };

  const handleEstimateDirection = async (): Promise<void> => {
    if (!storeId || !condId || !online || busy || !directionNote.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/estimates/direction`,
        {
          expected_version: condVersion,
          direction_note: directionNote.trim(),
        },
      );
      setNotice('Project Head direction recorded on estimate.');
      setDirectionNote('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record direction.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, estimates.length === 0 && !errorMsg);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_org_estimate"
      storeId={storeId || null}
      online={online}
      offlineContext="Unmet handover condition estimate share and approval"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1CapexEstimateDesk {...Ch1CapexEstimateDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1CapexEstimate {...Ch1CapexEstimateFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner message={errorMsg} onRetry={() => void loadData()} />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      <section style={CARD_STYLE} data-testid="ch1-org-estimate-panel">
        <strong style={{ fontSize: 'var(--ft-4)' }}>
          Condition #{condId}: {asString(conditionRec?.['condition_text'], 'Unmet condition')}
        </strong>

        {canSubmitEst ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            {lines.map((line, idx) => (
              <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <input
                  type="text"
                  value={line.description}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                    )
                  }
                  placeholder="Line description (min 3 chars)"
                  disabled={!online || busy}
                  style={{ ...INPUT_STYLE, flex: '2 1 200px' }}
                />
                <input
                  type="text"
                  value={line.amountRupees}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, amountRupees: e.target.value } : row)),
                    )
                  }
                  placeholder="Base amount (INR)"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  value={line.taxRupees}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, taxRupees: e.target.value } : row)),
                    )
                  }
                  placeholder="Tax (INR)"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
              </div>
            ))}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <button
                type="button"
                disabled={!online || busy}
                onClick={() =>
                  setLines((prev) => [...prev, { description: '', amountRupees: '', taxRupees: '0' }])
                }
                style={SECONDARY_BTN_STYLE(!online || busy)}
              >
                + Add line
              </button>
              <span style={{ fontSize: 'var(--ft-2)', fontWeight: 700 }}>
                Total (exact integer paise, E3):{' '}
                {computedTotalPaise !== null ? formatInrPaise(computedTotalPaise) : 'Invalid INR'}
              </span>
            </div>

            <input
              type="text"
              value={timingNote}
              onChange={(e) => setTimingNote(e.target.value)}
              placeholder="Optional timing consequence note (no completion date required, G-ch1-20)"
              disabled={!online || busy}
              style={INPUT_STYLE}
            />

            <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              Supporting estimate sheet (Tier 3 upload, 9341)
              <input
                type="file"
                disabled={!online || busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadEstimateSheet(f);
                }}
              />
            </label>

            <div>
              <button
                type="button"
                disabled={!online || busy}
                onClick={() => void handleSubmitEstimate(estimates.length === 0 ? 'initial' : 'resubmit')}
                style={PRIMARY_BTN_STYLE(!online || busy)}
              >
                {estimates.length === 0 ? 'Share estimate here' : 'Answer points and resubmit'}
              </button>
            </div>
          </div>
        ) : null}

        {estimates.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Waiting for PM estimate.</p>
        ) : (
          estimates.map((est) => (
            <div
              key={asString(est['id'])}
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-2)',
                fontSize: 'var(--ft-2)',
              }}
            >
              v{asNumber(est['version_no'], 1)} · Total:{' '}
              {typeof est['total_paise'] === 'number' ? formatInrPaise(est['total_paise']) : '—'} (
              {asString(est['currency_code'], 'INR')})
            </div>
          ))
        )}

        {canDecideEst && turns.length > 0 ? (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)', display: 'grid', gap: 'var(--sp-2)' }}>
            <input
              type="text"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Written cost justification (mandatory min 10 chars for approval, DM-W102)"
              disabled={!online || busy}
              style={INPUT_STYLE}
            />
            {turns
              .filter((t) => t.status_code === APPROVAL_TURN_STATUS.WAITING)
              .map((turn) => (
                <div key={turn.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                  <button
                    type="button"
                    disabled={!online || busy || justification.trim().length < 10}
                    onClick={() => void handleEstimateTurn(turn, APPROVAL_TURN_STATUS.APPROVED)}
                    style={PRIMARY_BTN_STYLE(!online || busy || justification.trim().length < 10)}
                  >
                    Approve estimate (Retail Head)
                  </button>
                  <button
                    type="button"
                    disabled={!online || busy || !justification.trim()}
                    onClick={() =>
                      void handleEstimateTurn(turn, APPROVAL_TURN_STATUS.SENT_FOR_REVISION)
                    }
                    style={SECONDARY_BTN_STYLE(!online || busy || !justification.trim())}
                  >
                    Request revision
                  </button>
                </div>
              ))}
          </div>
        ) : null}

        {canDirectionEst && asNumber(cycle?.['round_no'], 1) >= 2 ? (
          <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
            <input
              type="text"
              value={directionNote}
              onChange={(e) => setDirectionNote(e.target.value)}
              placeholder="Project Head direction (after 2 rounds)"
              disabled={!online || busy}
              style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
            />
            <button
              type="button"
              disabled={!online || busy || !directionNote.trim()}
              onClick={() => void handleEstimateDirection()}
              style={SECONDARY_BTN_STYLE(!online || busy || !directionNote.trim())}
            >
              Record direction
            </button>
          </div>
        ) : null}
      </section>

      {storeId ? (
        <InlineRevisionPanel
          storeId={storeId}
          subjectTable="unmet_condition_estimate"
          online={online}
          initialPoints={revisions}
          onAnswered={() => void loadData()}
        />
      ) : null}
    </Ch1BoardFrame>
  );
}
