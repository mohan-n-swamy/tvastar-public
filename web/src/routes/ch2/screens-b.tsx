// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 2 web routes (Screens 4-8):
// - s_ch2_pi          (Ch2Pi / Ch2PiDesk — Rs 6L GC advance PI, ParseReviewPane + AiPausedBanner, zero payment promises DM-W431/432)
// - s_ch2_score       (Ch2Score / Ch2ScoreDesk — append-only ledger, SQL PERCENTILE_CONT summary, zero deadline challenges DM-W422)
// - s_ch2_deviation   (Ch2Deviation / Ch2DeviationDesk — hides rupee fields when !commercial_allowed DM-W77)
// - s_ch2_pack        (Ch2Pack — 2.F append-only VM slots 9515..9519, release 2202)
// - s_ch2_pack_review (Ch2PackReview / Ch2PackReviewDesk — 2.G PM vetting, discrepancy raise, online-only accept 2204)

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ADVANCE_PI_STATUS,
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  DESIGN_PACK_STATUS,
  FINANCE_HANDOFF_STATUS,
  indiaDateFromInstant,
  rupeesToPaise,
  safePaiseNumber,
  type BigIntId,
  type IsoDate,
  type UuidV7,
} from '@tvastar/core';
import {
  Ch2Deviation,
  Ch2DeviationDesk,
  Ch2DeviationDeskFixtureProps,
  Ch2DeviationFixtureProps,
  Ch2Pack,
  Ch2PackFixtureProps,
  Ch2PackReview,
  Ch2PackReviewDesk,
  Ch2PackReviewDeskFixtureProps,
  Ch2PackReviewFixtureProps,
  Ch2Pi,
  Ch2PiDesk,
  Ch2PiDeskFixtureProps,
  Ch2PiFixtureProps,
  Ch2Score,
  Ch2ScoreDesk,
  Ch2ScoreDeskFixtureProps,
  Ch2ScoreFixtureProps,
} from '../../generated/ch2';
import {
  apiGet,
  apiGetList,
  apiPost,
  fetchParsedDocument,
  getFileDownloadUrl,
  hasAllowedScreen,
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
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  Ch2ScreenFrame,
  DEFAULT_GC_ADVANCE_CAP_PAISE,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  REQUIRED_VM_SLOTS,
  SECONDARY_BTN_STYLE,
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  coerceParsedPreview,
  deriveBoardState,
  formatInrPaise,
  isHeaderFrozen,
  renderDynamicBoqLinesTable,
} from './shared';

// ---------------------------------------------------------------------------
// 4. Vendor Advance Track (`s_ch2_pi`, `/stores/:storeId/ch2/vendor-advance`)
// ---------------------------------------------------------------------------

const PI_PREVIEW_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'pi_number', label: 'PI number' },
  { key: 'pi_date', label: 'PI date' },
  { key: 'pi_amount_paise', label: 'Amount (paise)' },
  { key: 'tax_paise', label: 'Tax (paise)' },
];

export function Ch2PiRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading: authLoading } = useAuthSession();
  const canViewCommercialPi =
    me !== null &&
    (me.user.effective_permissions.commercial_allowed === true || hasAllowedScreen(me, 's_ch2_pi'));

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [selectedVendorId, setSelectedVendorId] = React.useState('');
  const [requestNote, setRequestNote] = React.useState('');

  const [piPreview, setPiPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [piFilename, setPiFilename] = React.useState('');
  const [piParseError, setPiParseError] = React.useState<unknown>(null);
  const [piConfirmError, setPiConfirmError] = React.useState<unknown>(null);
  const [piNumber, setPiNumber] = React.useState('');
  const [piDate, setPiDate] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [piAmountRupees, setPiAmountRupees] = React.useState('');
  const [piTaxRupees, setPiTaxRupees] = React.useState('');

  const [payMode, setPayMode] = React.useState<'paid_now' | 'happened_earlier'>('paid_now');
  const [paidOn, setPaidOn] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [payAmountRupees, setPayAmountRupees] = React.useState('');
  const [payTaxRupees, setPayTaxRupees] = React.useState('');
  const [utrRef, setUtrRef] = React.useState('');
  const [zeroAdvanceNote, setZeroAdvanceNote] = React.useState('');
  const [rejectReason, setRejectReason] = React.useState('');

  const [discNote, setDiscNote] = React.useState('');
  const [discBuildWaiting, setDiscBuildWaiting] = React.useState(false);
  const [discResolutionById, setDiscResolutionById] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId || authLoading || !canViewCommercialPi) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/advance-pis`,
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
  }, [storeId, tick, authLoading, canViewCommercialPi]);

  React.useEffect(() => {
    if (!storeId || !canViewCommercialPi) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['po_advance_pi', 'vendor_allocation', 'finance_tracker_handoff', 'payment_record', 'advance_discrepancy', 'parsed_document'],
    });
  }, [storeId, reload, canViewCommercialPi]);

  const gcCapPaise = asNumber(data?.['gc_advance_cap_paise'], DEFAULT_GC_ADVANCE_CAP_PAISE);
  const eligibleVendors = asArray<Record<string, unknown>>(data?.['eligible_gc_vendors']);
  const pis = asArray<Record<string, unknown>>(data?.['pis'] ?? data?.['advance_pis']);
  const payments = asArray<Record<string, unknown>>(data?.['payments']);
  const discrepancies = asArray<Record<string, unknown>>(data?.['discrepancies']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const activePi = pis[0] ?? null;
  const activePiId = asNullableString(activePi?.['id']);
  const activePiStatus = asNumber(activePi?.['status_code'], 0);
  const activePiVersion = asNumber(activePi?.['version'], 1);
  const handoffStatus = asNumber(activePi?.['handoff_status_code'], 0);

  React.useEffect(() => {
    if (!activePi) return;
    const amtPaise = asNullableNumber(activePi['pi_amount_paise'] ?? activePi['amount_paise']);
    const txPaise = asNullableNumber(activePi['tax_paise']);
    if (amtPaise !== null && !payAmountRupees) {
      setPayAmountRupees(String(amtPaise / 100));
    }
    if (txPaise !== null && !payTaxRupees) {
      setPayTaxRupees(String(txPaise / 100));
    }
  }, [activePi, payAmountRupees, payTaxRupees]);

  const isCommercialDenied =
    (!authLoading && !canViewCommercialPi) ||
    (isApiClientError(error) && (error.code === 'FORBIDDEN_COMMERCIAL' || error.code === 'NOT_FOUND'));
  const boardState = deriveBoardState(online, error, pis.length === 0 && !piPreview);

  const handleRequestGcAdvance = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !selectedVendorId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/advance-pis`, {
        vendor_company_id: selectedVendorId,
        expected_amount_paise: gcCapPaise,
        note: requestNote.trim() || undefined,
      });
      setRequestNote('');
      setActionMsg(`GC vendor selected and ${formatInrPaise(gcCapPaise)} advance PI requested (2101).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPi = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setPiParseError(null);
    setPiConfirmError(null);
    setPiFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: 9320,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: 9320 } },
      );
      const coerced = coerceParsedPreview(done.parsed_document, done.file_id, 9320);
      setPiPreview(coerced);
      const firstRow = asRecord(coerced?.rows[0]);
      if (firstRow) {
        if (asString(firstRow['pi_number'])) setPiNumber(asString(firstRow['pi_number']));
        if (asString(firstRow['pi_date'])) setPiDate(asString(firstRow['pi_date']));
        const parsedAmt = asNullableNumber(firstRow['pi_amount_paise']);
        if (parsedAmt !== null) setPiAmountRupees(String(parsedAmt / 100));
        const parsedTax = asNullableNumber(firstRow['tax_paise']);
        if (parsedTax !== null) setPiTaxRupees(String(parsedTax / 100));
      }
      setActionMsg(`Uploaded ${file.name}. Confirm parsed PI header below.`);
    } catch (err) {
      setPiParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmPi = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || !storeId || !activePiId) return;
    setBusy(true);
    setPiConfirmError(null);
    try {
      const manualFirst = payload.manual_rows?.[0] as Record<string, unknown> | undefined;
      const manualAmtPaise = asNullableNumber(manualFirst?.['pi_amount_paise']);
      const manualTaxPaise = asNullableNumber(manualFirst?.['tax_paise']);
      const enteredAmountPaise =
        manualAmtPaise !== null
          ? manualAmtPaise
          : safePaiseNumber(rupeesToPaise(piAmountRupees.trim() || '0'));
      const taxPaise =
        manualTaxPaise !== null
          ? manualTaxPaise
          : safePaiseNumber(rupeesToPaise(piTaxRupees.trim() || '0'));
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(activePiId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.UPLOADED_AWAITING_CHECK,
          expected_version: activePiVersion,
          payload: {
            parsed_document_id: payload.parsed_document_id,
            pi_number: asString(manualFirst?.['pi_number']) || piNumber.trim(),
            pi_date: (asString(manualFirst?.['pi_date']) || piDate) as IsoDate,
            pi_amount_paise: enteredAmountPaise,
            tax_paise: taxPaise,
          },
        },
      );
      setPiPreview(null);
      setActionMsg('GC advance PI confirmed (2102). Ready for PM verification & Finance pass.');
      reload();
    } catch (err) {
      setPiConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePassToFinance = async (): Promise<void> => {
    if (!online || !storeId || !activePiId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(activePiId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.VERIFIED_PASSED_TO_FINANCE,
          expected_version: activePiVersion,
          payload: {},
        },
      );
      setActionMsg('PI passed to Finance payment tracker (2103). No payment date is promised.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !activePiId || !utrRef.trim() || !payAmountRupees.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const amountPaise = safePaiseNumber(rupeesToPaise(payAmountRupees.trim()));
      const taxPaise = safePaiseNumber(rupeesToPaise(payTaxRupees.trim() || '0'));
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(activePiId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.PAID_UTR_REFLECTED,
          expected_version: activePiVersion,
          payload: {
            mode: payMode,
            paid_on: paidOn,
            amount_paise: amountPaise,
            tax_paise: taxPaise,
            utr_ref: utrRef.trim(),
          },
        },
      );
      setUtrRef('');
      setActionMsg('GC advance payment recorded with UTR (2104).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordZeroAdvance = async (): Promise<void> => {
    if (!online || !storeId || !activePiId || !zeroAdvanceNote.trim()) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(activePiId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.PAID_UTR_REFLECTED,
          expected_version: activePiVersion,
          payload: {
            is_zero_advance: true,
            confirmed_terms_note: zeroAdvanceNote.trim(),
          },
        },
      );
      setZeroAdvanceNote('');
      setActionMsg('Zero-advance terms recorded (2104).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReturnPi = async (): Promise<void> => {
    if (!online || !storeId || !activePiId || !rejectReason.trim()) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(activePiId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.RETURNED_FOR_CORRECTION,
          expected_version: activePiVersion,
          payload: { reason: rejectReason.trim() },
        },
      );
      setRejectReason('');
      setActionMsg('PI returned for correction (2105). Replacement version opened.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseDiscrepancy = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !activePiId || !discNote.trim()) return;
    setBusy(true);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/advance-discrepancies`, {
        po_advance_pi_id: activePiId,
        note: discNote.trim(),
        is_build_waiting: discBuildWaiting,
      });
      setDiscNote('');
      setActionMsg('Advance discrepancy raised (2810).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleResolveDiscrepancy = async (discId: BigIntId, version: number): Promise<void> => {
    const resNote = (discResolutionById[discId] ?? '').trim();
    if (!online || !storeId || resNote.length < 3) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-discrepancies/${encodeURIComponent(discId)}/transitions`,
        {
          to_code: 2820,
          expected_version: version,
          payload: { resolution_note: resNote },
        },
      );
      setDiscResolutionById((prev) => ({ ...prev, [discId]: '' }));
      setActionMsg('Advance discrepancy resolved (2820).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_pi"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Vendor advance PI actions"
      stageData={data}
      board={
        authLoading || isCommercialDenied ? (
          <div data-testid="ch2-pi-redacted-board" />
        ) : isDesktop ? (
          <Ch2PiDesk {...Ch2PiDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2Pi {...Ch2PiFixtureProps} state={boardState} />
        )
      }
    >
      {authLoading ? null : isCommercialDenied ? (
        <section role="alert" data-testid="ch2-pi-commercial-denied" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Commercial access required (DM-W307).</strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Only permitted commercial roles and the owning Civil &amp; Interiors (GC) vendor can read this track.
          </span>
        </section>
      ) : (
        <>
          {data ? (
            <section style={CARD_STYLE} data-testid="ch2-pi-boundary-notice" aria-label="GC early advance boundary">
              <strong style={{ color: 'var(--text-heading)' }}>
                Single {formatInrPaise(gcCapPaise)} (excl. tax) Civil &amp; Interiors (GC) early advance PI (DM-W432)
              </strong>
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                Passed through to Finance&apos;s payment tracker with zero payment-date promises (DM-W431).
                Does not start construction ahead of Chapter 3 (DM-W433).
              </span>
            </section>
          ) : null}

          {error ? (
            <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
              {isApiClientError(error) ? error.message : 'Could not load Vendor Advance Track.'}
            </div>
          ) : null}
          {actionMsg ? (
            <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
              {actionMsg}
            </div>
          ) : null}

          <AiPausedBanner
            aiBudgetPaused={piPreview?.ai_budget_paused}
            error={piParseError ?? piConfirmError}
            parsedDocumentId={piPreview?.parsed_document_id ?? null}
            aiRunId={piPreview?.ai_run_id ?? null}
          />

          {!activePi && asBoolean(perms['can_request_gc_advance']) ? (
            <section style={CARD_STYLE} aria-label="Step 2.B select GC vendor">
              <strong style={{ color: 'var(--text-heading)' }}>
                2.B Select GC vendor &amp; request {formatInrPaise(gcCapPaise)} advance PI
              </strong>
              {eligibleVendors.length === 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  No GC vendor loaded for this city yet.
                </span>
              ) : (
                <form onSubmit={(e) => void handleRequestGcAdvance(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                  >
                    <option value="">Choose eligible city GC vendor…</option>
                    {eligibleVendors.map((v) => (
                      <option key={asString(v['vendor_company_id'])} value={asString(v['vendor_company_id'])}>
                        {asString(v['vendor_name'])}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Optional note"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: '1 1 180px' }}
                  />
                  <button type="submit" disabled={!online || busy || !selectedVendorId} style={PRIMARY_BTN_STYLE(!online || busy || !selectedVendorId)}>
                    Request GC advance PI
                  </button>
                </form>
              )}
            </section>
          ) : null}

          {activePi ? (
            <section style={CARD_STYLE} aria-label="Active GC advance PI">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  PI v{asNumber(activePi['version_no'], 1)} — {asString(activePi['vendor_name'])}
                </strong>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)', fontWeight: 700 }}>
                  {asString(activePi['status_alias'])} ({activePiStatus})
                </span>
                {handoffStatus > 0 ? (
                  <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: handoffStatus === FINANCE_HANDOFF_STATUS.FAILED ? 'var(--text-danger)' : 'var(--text-muted)' }}>
                    Finance handoff: {handoffStatus}
                    {asNullableString(activePi['external_tracker_ref'])
                      ? ` · Ref ${asString(activePi['external_tracker_ref'])}`
                      : ''}
                    {handoffStatus === FINANCE_HANDOFF_STATUS.FAILED
                      ? ' (Connector retryable — manual Finance 2.E available)'
                      : ''}
                  </span>
                ) : null}
              </div>

              {(activePiStatus === ADVANCE_PI_STATUS.REQUESTED ||
                activePiStatus === ADVANCE_PI_STATUS.RETURNED_FOR_CORRECTION) &&
              asBoolean(perms['can_upload_pi']) ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.pdf,image/*"
                    disabled={!online || busy}
                    onChange={(e) => void handleUploadPi(e)}
                    aria-label="Upload GC advance PI file"
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                    <input type="text" placeholder="PI number" value={piNumber} onChange={(e) => setPiNumber(e.target.value)} style={INPUT_STYLE} />
                    <input type="date" value={piDate} onChange={(e) => setPiDate(e.target.value)} style={INPUT_STYLE} />
                    <input
                      type="text"
                      placeholder="PI base amount in rupees"
                      value={piAmountRupees}
                      onChange={(e) => setPiAmountRupees(e.target.value)}
                      style={INPUT_STYLE}
                    />
                    <input
                      type="text"
                      placeholder="Tax in rupees"
                      value={piTaxRupees}
                      onChange={(e) => setPiTaxRupees(e.target.value)}
                      style={INPUT_STYLE}
                    />
                    <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)', alignSelf: 'center' }}>
                      Expected cap: {formatInrPaise(gcCapPaise)} excl. tax
                    </span>
                  </div>
                  <ParseReviewPane
                    preview={piPreview}
                    sourceFilename={piFilename}
                    canonicalColumns={PI_PREVIEW_COLUMNS}
                    parseError={piParseError}
                    confirmError={piConfirmError}
                    isOffline={!online}
                    isConfirming={busy}
                    requireSaveMeta={false}
                    onConfirm={handleConfirmPi}
                    onRetryParse={
                      piPreview
                        ? () => {
                            void fetchParsedDocument(piPreview.parsed_document_id)
                              .then(setPiPreview)
                              .catch(setPiParseError);
                          }
                        : undefined
                    }
                  />
                </div>
              ) : null}

              {activePiStatus === ADVANCE_PI_STATUS.UPLOADED_AWAITING_CHECK &&
              asBoolean(perms['can_pass_to_finance']) ? (
                <div>
                  <button
                    type="button"
                    data-testid="ch2-pi-pass-finance-btn"
                    disabled={!online || busy}
                    onClick={() => void handlePassToFinance()}
                    style={PRIMARY_BTN_STYLE(!online || busy)}
                  >
                    Pass verified PI to Finance tracker (2103)
                  </button>
                </div>
              ) : null}

              {(activePiStatus === ADVANCE_PI_STATUS.UPLOADED_AWAITING_CHECK ||
                activePiStatus === ADVANCE_PI_STATUS.VERIFIED_PASSED_TO_FINANCE) &&
              asBoolean(perms['can_record_payment']) ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
                  <strong style={{ fontSize: 'var(--ft-2)', color: 'var(--text-heading)' }}>
                    2.E Finance settlement (no payment-date promises)
                  </strong>
                  <form onSubmit={(e) => void handleRecordPayment(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                    <select
                      value={payMode}
                      onChange={(e) => setPayMode(e.target.value as 'paid_now' | 'happened_earlier')}
                      style={INPUT_STYLE}
                    >
                      <option value="paid_now">Paid now (requires 2103)</option>
                      <option value="happened_earlier">Happened earlier (allowed from 2102/2103)</option>
                    </select>
                    <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} style={INPUT_STYLE} />
                    <input
                      type="text"
                      placeholder="Paid base amount (Rs)"
                      value={payAmountRupees}
                      onChange={(e) => setPayAmountRupees(e.target.value)}
                      style={INPUT_STYLE}
                    />
                    <input
                      type="text"
                      placeholder="Paid tax (Rs)"
                      value={payTaxRupees}
                      onChange={(e) => setPayTaxRupees(e.target.value)}
                      style={INPUT_STYLE}
                    />
                    <input type="text" placeholder="UTR reference" value={utrRef} onChange={(e) => setUtrRef(e.target.value)} style={INPUT_STYLE} />
                    <button
                      type="submit"
                      disabled={!online || busy || !utrRef.trim() || !payAmountRupees.trim()}
                      style={PRIMARY_BTN_STYLE(!online || busy || !utrRef.trim() || !payAmountRupees.trim())}
                    >
                      Record UTR paid (2104)
                    </button>
                  </form>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      placeholder="Zero-advance confirmed terms note"
                      value={zeroAdvanceNote}
                      onChange={(e) => setZeroAdvanceNote(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || !zeroAdvanceNote.trim()}
                      onClick={() => void handleRecordZeroAdvance()}
                      style={SECONDARY_BTN_STYLE(!online || busy || !zeroAdvanceNote.trim())}
                    >
                      Confirm zero advance (2104)
                    </button>
                  </div>

                  {activePiStatus === ADVANCE_PI_STATUS.UPLOADED_AWAITING_CHECK ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      <input
                        type="text"
                        placeholder="Return / discrepancy reason"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                      />
                      <button
                        type="button"
                        disabled={!online || busy || !rejectReason.trim()}
                        onClick={() => void handleReturnPi()}
                        style={SECONDARY_BTN_STYLE(!online || busy || !rejectReason.trim())}
                      >
                        Return PI (2105)
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--sp-4)' }}>
            <section style={CARD_STYLE} aria-label="GC advance payments ledger">
              <strong style={{ color: 'var(--text-heading)' }}>Payments recorded (9571, append-only)</strong>
              {payments.length === 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>No payment recorded yet.</span>
              ) : (
                payments.map((p) => (
                  <div key={asString(p['id'])} style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                    <strong>{formatInrPaise(asNumber(p['amount_paise'], 0))}</strong> + tax{' '}
                    {formatInrPaise(asNumber(p['tax_paise'], 0))} · UTR {asString(p['utr_ref'])} · Paid{' '}
                    {asString(p['paid_on'])}
                    {p['is_reversal'] === true ? ' [REVERSAL]' : ''}
                  </div>
                ))
              )}
            </section>

            <section style={CARD_STYLE} aria-label="Advance discrepancies">
              <strong style={{ color: 'var(--text-heading)' }}>Discrepancies (DM-W49)</strong>
              {discrepancies.map((d) => {
                const discId = asString(d['id']);
                const status = asNumber(d['status_code'], 0);
                const resNote = (discResolutionById[discId] ?? '').trim();
                return (
                  <div key={discId} style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <span>
                      {asString(d['note'])} (code {status})
                    </span>
                    {status === 2810 && asBoolean(perms['can_resolve_discrepancy']) ? (
                      <>
                        <input
                          type="text"
                          placeholder="Resolution note (3+ chars)"
                          value={discResolutionById[discId] ?? ''}
                          onChange={(e) => setDiscResolutionById((prev) => ({ ...prev, [discId]: e.target.value }))}
                          style={{ ...INPUT_STYLE, flex: '1 1 160px' }}
                        />
                        <button
                          type="button"
                          disabled={!online || busy || resNote.length < 3}
                          onClick={() => void handleResolveDiscrepancy(discId, asNumber(d['version'], 1))}
                          style={{ ...SECONDARY_BTN_STYLE(!online || busy || resNote.length < 3), marginLeft: 'auto' }}
                        >
                          Resolve (2820)
                        </button>
                      </>
                    ) : null}
                  </div>
                );
              })}
              {activePiId && asBoolean(perms['can_raise_discrepancy']) ? (
                <form onSubmit={(e) => void handleRaiseDiscrepancy(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                  <input
                    type="text"
                    placeholder="Raise advance discrepancy note"
                    value={discNote}
                    onChange={(e) => setDiscNote(e.target.value)}
                    style={INPUT_STYLE}
                  />
                  <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
                    <input type="checkbox" checked={discBuildWaiting} onChange={(e) => setDiscBuildWaiting(e.target.checked)} />
                    Build is waiting (same-day IST limit)
                  </label>
                  <button type="submit" disabled={!online || busy || !discNote.trim()} style={SECONDARY_BTN_STYLE(!online || busy || !discNote.trim())}>
                    Raise discrepancy (2810)
                  </button>
                </form>
              ) : null}
            </section>
          </div>
        </>
      )}
    </Ch2ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 5. Design Agency Score (`s_ch2_score`, `/stores/:storeId/ch2/agency-score` & `/agency/score`)
// ---------------------------------------------------------------------------

export function Ch2ScoreRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [events, setEvents] = React.useState<readonly Record<string, unknown>[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [cursor, setCursor] = React.useState<string | undefined>(undefined);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [challengeReasons, setChallengeReasons] = React.useState<Record<string, string>>({});
  const [decisionNotes, setDecisionNotes] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => {
    setCursor(undefined);
    setTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    void apiGetList<Record<string, unknown>, Record<string, unknown>>(
      '/agency-scores',
      { store_id: storeId, limit: 50, cursor },
      { signal: controller.signal },
    )
      .then((res) => {
        setEvents((prev) => (cursor ? [...prev, ...res.data] : res.data));
        setSummary(res.summary ?? null);
        setNextCursor(res.page.next_cursor);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, cursor, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      storeId: storeId ?? undefined,
      tables: ['score_event', 'score_challenge'],
    });
  }, [storeId, reload]);

  const perms = asRecord(summary?.['permissions']) ?? {};
  const storeCount = asNumber(summary?.['store_count'], 0);
  const netPoints = asNumber(summary?.['net_points'], 0);
  const medianDays = asNullableNumber(summary?.['median_design_days']);
  const p90Days = asNullableNumber(summary?.['p90_design_days']);
  const medianRevs = asNullableNumber(summary?.['median_revisions']);
  const p90Revs = asNullableNumber(summary?.['p90_revisions']);
  const rulesInForce = asArray<Record<string, unknown>>(summary?.['point_rules_in_force']);

  const boardState = deriveBoardState(online, error, events.length === 0);

  const handleChallenge = async (scoreEventId: BigIntId): Promise<void> => {
    const reason = (challengeReasons[scoreEventId] ?? '').trim();
    if (!online || !reason) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost('/agency-score-challenges', { score_event_id: scoreEventId, reason });
      setChallengeReasons((prev) => ({ ...prev, [scoreEventId]: '' }));
      setActionMsg('Challenge opened (2410) for Project Head review.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDecideChallenge = async (
    challengeId: BigIntId,
    version: number,
    toCode: 2420 | 2430,
  ): Promise<void> => {
    const reason =
      (decisionNotes[challengeId] ?? '').trim() ||
      (toCode === 2430 ? 'Overturned by Project Head' : 'Upheld by Project Head');
    if (!online) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/agency-score-challenges/${encodeURIComponent(challengeId)}/transitions`, {
        to_code: toCode,
        expected_version: version,
        reason,
      });
      setActionMsg(
        toCode === 2430
          ? 'Challenge overturned (2430). Append-only reversing score event added.'
          : 'Challenge upheld (2420). Deduction stands.',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_score"
      storeId={storeId ?? null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Design agency score challenges and decisions"
      stageData={summary}
      showStageLine={Boolean(storeId)}
      board={
        isDesktop ? (
          <Ch2ScoreDesk {...Ch2ScoreDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2Score {...Ch2ScoreFixtureProps} state={boardState} />
        )
      }
    >
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load design agency score.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      <section style={CARD_STYLE} aria-label="Agency score summary">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-5)', fontSize: 'var(--ft-3)' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Net points: </span>
            <strong style={{ color: 'var(--text-heading)' }}>{netPoints}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Design turnaround (median / p90): </span>
            <strong style={{ color: 'var(--text-heading)' }}>
              {storeCount > 0 && medianDays !== null && p90Days !== null
                ? `${medianDays}d / ${p90Days}d (${storeCount} stores)`
                : '— (0 stores)'}
            </strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Revisions (median / p90): </span>
            <strong style={{ color: 'var(--text-heading)' }}>
              {storeCount > 0 && medianRevs !== null && p90Revs !== null
                ? `${medianRevs} / ${p90Revs}`
                : '— (0 stores)'}
            </strong>
          </div>
        </div>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          SDR is never scored (DM-W138). Points never affect invoices (DM-W23). Deductions carry zero alert and
          zero challenge deadline (DM-W422).
        </span>
        {rulesInForce.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            {rulesInForce.map((rule) => (
              <span key={asString(rule['rule_key'])}>
                {asString(rule['rule_key'])}: <strong>{asNumber(rule['points_delta'], 0)}</strong>
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section style={CARD_STYLE} aria-label="Append-only score ledger">
        <strong style={{ color: 'var(--text-heading)' }}>Score ledger ({events.length})</strong>
        {events.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            No design score events yet. SDR is never scored.
          </p>
        ) : (
          events.map((ev) => {
            const evId = asString(ev['id']);
            const delta = asNumber(ev['points_delta'], 0);
            const challengeId = asNullableString(ev['challenge_id']);
            const challengeStatus = asNumber(ev['challenge_status_code'], 0);
            const challengeVersion = asNumber(ev['challenge_version'], 1);
            const canChallengeRow =
              asBoolean(perms['can_challenge']) &&
              delta < 0 &&
              !challengeId &&
              asNullableString(ev['reverses_score_event_id']) === null;
            const canDecideRow =
              asBoolean(perms['can_decide_challenge']) &&
              challengeId !== null &&
              challengeStatus === 2410;

            return (
              <article
                key={evId}
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-2)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                  <strong style={{ color: delta >= 0 ? 'var(--text-success)' : 'var(--text-danger)' }}>
                    {delta >= 0 ? `+${delta}` : delta} pts
                  </strong>
                  <strong style={{ color: 'var(--text-heading)' }}>{asString(ev['rule_key'])}</strong>
                  <span>
                    {asString(ev['store_code'] ?? ev['property_ref'])} — {asString(ev['store_name'])}
                  </span>
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>{asString(ev['recorded_at'])}</span>
                </div>
                {asNullableString(ev['reason']) ? (
                  <span style={{ color: 'var(--text-muted)' }}>{asString(ev['reason'])}</span>
                ) : null}
                {challengeId ? (
                  <span style={{ color: 'var(--text-accent)' }}>
                    Challenge #{challengeId}: {asString(ev['challenge_status_alias'], String(challengeStatus))}
                    {asNullableString(ev['challenge_reason']) ? ` — ${asString(ev['challenge_reason'])}` : ''}
                  </span>
                ) : null}

                {canChallengeRow ? (
                  <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      placeholder="Challenge reason (no deadline per DM-W422)"
                      value={challengeReasons[evId] ?? ''}
                      onChange={(e) => setChallengeReasons((prev) => ({ ...prev, [evId]: e.target.value }))}
                      style={{ ...INPUT_STYLE, flex: 1 }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || !(challengeReasons[evId] ?? '').trim()}
                      onClick={() => void handleChallenge(evId)}
                      style={SECONDARY_BTN_STYLE(!online || busy || !(challengeReasons[evId] ?? '').trim())}
                    >
                      Challenge deduction
                    </button>
                  </div>
                ) : null}

                {canDecideRow && challengeId ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      placeholder="Project Head decision note"
                      value={decisionNotes[challengeId] ?? ''}
                      onChange={(e) => setDecisionNotes((prev) => ({ ...prev, [challengeId]: e.target.value }))}
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleDecideChallenge(challengeId, challengeVersion, 2430)}
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Overturn &amp; reverse (2430)
                    </button>
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleDecideChallenge(challengeId, challengeVersion, 2420)}
                      style={SECONDARY_BTN_STYLE(!online || busy)}
                    >
                      Uphold deduction (2420)
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })
        )}

        {nextCursor ? (
          <button type="button" disabled={!online || busy} onClick={() => setCursor(nextCursor)} style={SECONDARY_BTN_STYLE(!online || busy)}>
            Load more events
          </button>
        ) : null}
      </section>
    </Ch2ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. Design Change Request (`s_ch2_deviation`, `/stores/:storeId/ch2/deviations[/:deviationId]`)
//    Strictly hides ALL rupee/cost fields when `!commercial_allowed` (`DM-W77`, `E20`)
// ---------------------------------------------------------------------------

export function Ch2DeviationRoute(): React.ReactElement {
  const { storeId = '', deviationId } = useParams<{ storeId: string; deviationId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [description, setDescription] = React.useState('');
  const [affectedRefs, setAffectedRefs] = React.useState('');
  const [supersedesId, setSupersedesId] = React.useState('');

  const [impactCostRupees, setImpactCostRupees] = React.useState('0');
  const [impactDays, setImpactDays] = React.useState('0');
  const [impactRefs, setImpactRefs] = React.useState('');

  const [pointReplies, setPointReplies] = React.useState<Record<string, string>>({});
  const [impactsChanged, setImpactsChanged] = React.useState(false);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/design-deviations`,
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
      tables: ['design_deviation', 'approval_cycle', 'approval_turn', 'revision_point'],
    });
  }, [storeId, reload]);

  const commercialAllowed =
    me?.user.effective_permissions.commercial_allowed === true && data?.['cost_hidden'] !== true;

  const frozen = isHeaderFrozen(data);
  const deviations = asArray<Record<string, unknown>>(data?.['deviations'] ?? data?.['items']);
  const turns = asArray<Record<string, unknown>>(data?.['approval_turns'] ?? data?.['cycles']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const focusedDeviations = deviationId
    ? deviations.filter((d) => asString(d['id']) === deviationId)
    : deviations;

  const boardState = deriveBoardState(online, error, deviations.length === 0);

  const handleCreateDeviation = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !description.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/design-deviations`, {
        description: description.trim(),
        affected_drawing_refs: affectedRefs.trim() || undefined,
        supersedes_deviation_id: supersedesId.trim() || undefined,
      });
      setDescription('');
      setAffectedRefs('');
      setSupersedesId('');
      setActionMsg(
        frozen
          ? 'Design change request recorded (2310 — held until blocker clears).'
          : 'Design change request created (2310) and routed to PM for impacts.',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAttachImpacts = async (devId: BigIntId, version: number): Promise<void> => {
    if (!online || !storeId || !commercialAllowed) return;
    setBusy(true);
    setError(null);
    try {
      const costPaise = safePaiseNumber(rupeesToPaise(impactCostRupees.trim() || '0'));
      const daysDelta = Number.parseInt(impactDays.trim() || '0', 10) || 0;
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deviations/${encodeURIComponent(devId)}/transitions`,
        {
          to_code: 2320,
          expected_version: version,
          payload: {
            cost_delta_paise: costPaise,
            days_delta: daysDelta,
            affected_drawing_refs: impactRefs.trim() || 'See request',
          },
        },
      );
      setActionMsg('Impacts attached (2320). Parallel same-day approval turns opened.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const [turnNotesById, setTurnNotesById] = React.useState<Record<string, string>>({});
  const [turnRuleIdsById, setTurnRuleIdsById] = React.useState<Record<string, string>>({});
  const [turnNoRuleById, setTurnNoRuleById] = React.useState<Record<string, boolean>>({});

  const handleDecideTurn = async (
    turnId: BigIntId,
    turnVersion: number,
    toCode: 1102 | 1103 | 1105,
  ): Promise<void> => {
    const noteText = (turnNotesById[turnId] ?? '').trim();
    if (!online || !storeId || frozen || noteText.length < 3) return;
    const ruleIdVal = turnNoRuleById[turnId] ? null : (turnRuleIdsById[turnId] ?? '').trim() || null;
    if (toCode === 1105 && (ruleIdVal !== null) === Boolean(turnNoRuleById[turnId])) {
      setError(new Error('Enter a Design Rule Book ID or mark "No rule written" on refusal (DM-W112).'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload =
        toCode === 1102
          ? { justification: noteText }
          : toCode === 1103
            ? { points: [{ point_text: noteText }] }
            : { design_rule_id: ruleIdVal, no_rule_written: Boolean(turnNoRuleById[turnId]), rejection_reason: noteText };
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/approval-turns/${encodeURIComponent(turnId)}/transitions`,
        { to_code: toCode, expected_version: turnVersion, payload },
      );
      setTurnNotesById((prev) => ({ ...prev, [turnId]: '' }));
      setActionMsg(`Approval turn recorded (${toCode}).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleResubmitDeviation = async (
    devId: BigIntId,
    version: number,
    openPoints: readonly Record<string, unknown>[],
  ): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-deviations/${encodeURIComponent(devId)}/transitions`,
        {
          to_code: impactsChanged ? 2310 : 2320,
          expected_version: version,
          payload: {
            impacts_changed: impactsChanged,
            replies: openPoints.map((pt) => {
              const ptId = asString(pt['point_id'] ?? pt['id']);
              return {
                revision_point_id: ptId,
                reply_text: (pointReplies[ptId] ?? '').trim() || undefined,
              };
            }),
          },
        },
      );
      setActionMsg('Corrected design change request resubmitted (DM-W54).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_deviation"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Design change request actions"
      stageData={data}
      isFrozen={frozen}
      board={
        !commercialAllowed ? (
          <div data-testid="ch2-deviation-non-commercial-board" />
        ) : isDesktop ? (
          <Ch2DeviationDesk {...Ch2DeviationDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2Deviation {...Ch2DeviationFixtureProps} state={boardState} />
        )
      }
    >
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load design change requests.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      {asBoolean(perms['can_create']) ? (
        <section style={CARD_STYLE} aria-label="Create design change request">
          <strong style={{ color: 'var(--text-heading)' }}>
            New design change request{frozen ? ' (Held until blocker clears)' : ''}
          </strong>
          <form onSubmit={(e) => void handleCreateDeviation(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            <input
              type="text"
              required
              placeholder="Describe the requested design change"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={INPUT_STYLE}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                placeholder="Affected drawing refs (e.g. A-04, EL-02)"
                value={affectedRefs}
                onChange={(e) => setAffectedRefs(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
              />
              <input
                type="text"
                placeholder="Supersedes accepted deviation ID (optional)"
                value={supersedesId}
                onChange={(e) => setSupersedesId(e.target.value)}
                style={{ ...INPUT_STYLE, width: '240px' }}
              />
              <button type="submit" disabled={!online || busy} style={PRIMARY_BTN_STYLE(!online || busy)}>
                Raise design change
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section style={CARD_STYLE} aria-label="Design change requests list">
        <strong style={{ color: 'var(--text-heading)' }}>
          Design change requests ({focusedDeviations.length})
        </strong>
        {focusedDeviations.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            No design change requests raised for this store yet.
          </p>
        ) : (
          focusedDeviations.map((dev) => {
            const devId = asString(dev['id']);
            const devStatus = asNumber(dev['status_code'], 0);
            const devVersion = asNumber(dev['version'], 1);
            const rowShowsCost =
              commercialAllowed &&
              dev['cost_hidden'] !== true &&
              asNullableNumber(dev['cost_delta_paise']) !== null;
            const devTurns = turns.filter((t) => asString(t['deviation_id'] ?? t['subject_id']) === devId);
            const openPts = devTurns.flatMap((t) =>
              asArray<Record<string, unknown>>(t['points']).filter(
                (pt) => asNullableString(pt['replied_at']) === null,
              ),
            );

            return (
              <article
                key={devId}
                data-testid={`ch2-deviation-row-${devId}`}
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-2)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                  <Link
                    to={`/stores/${storeId}/ch2/deviations/${devId}`}
                    style={{ color: 'var(--text-heading)', fontWeight: 700, textDecoration: 'none' }}
                  >
                    #{devId} (v{asNumber(dev['version_no'], 1)})
                  </Link>
                  <span style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
                    {asString(dev['status_alias'])} ({devStatus})
                  </span>
                  <span>Days impact: {asNullableNumber(dev['days_delta']) ?? '—'}d</span>
                  {rowShowsCost ? (
                    <span data-testid={`ch2-deviation-cost-${devId}`} style={{ fontWeight: 700 }}>
                      Cost impact: {formatInrPaise(asNumber(dev['cost_delta_paise'], 0))}
                    </span>
                  ) : null}
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
                    By {asString(dev['requested_by_name'], 'Requester')}
                  </span>
                </div>

                <div>{asString(dev['description'])}</div>

                {devStatus === 2310 && asBoolean(perms['can_assess_impacts']) && commercialAllowed ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      aria-label="Cost delta in rupees"
                      placeholder="Cost delta (Rs, 0 allowed)"
                      value={impactCostRupees}
                      onChange={(e) => setImpactCostRupees(e.target.value)}
                      style={{ ...INPUT_STYLE, width: '170px' }}
                    />
                    <input
                      type="number"
                      aria-label="Days delta"
                      placeholder="Days delta"
                      value={impactDays}
                      onChange={(e) => setImpactDays(e.target.value)}
                      style={{ ...INPUT_STYLE, width: '110px' }}
                    />
                    <input
                      type="text"
                      placeholder="Affected drawing refs"
                      value={impactRefs}
                      onChange={(e) => setImpactRefs(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 180px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleAttachImpacts(devId, devVersion)}
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Confirm impacts (2320)
                    </button>
                  </div>
                ) : null}

                {devTurns
                  .filter((t) => asNumber(t['status_code'], 0) === APPROVAL_TURN_STATUS.WAITING)
                  .map((turn) => {
                    const turnId = asString(turn['turn_id'] ?? turn['id']);
                    const turnVer = asNumber(turn['turn_version'] ?? turn['version'], 1);
                    const approverRole = asNumber(turn['approver_role_code'], 0);
                    const noteVal = (turnNotesById[turnId] ?? '').trim();
                    const canReturnTurn = asBoolean(turn['can_request_correction']) || approverRole === 9003;
                    return (
                      <div key={turnId} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-muted)' }}>
                          Waiting turn #{turnId} (role {approverRole})
                        </span>
                        {asBoolean(turn['can_decide'] ?? perms['can_decide_turn']) ? (
                          <>
                            <input
                              type="text"
                              placeholder="Justification, correction point, or refusal reason (3+ chars)"
                              value={turnNotesById[turnId] ?? ''}
                              onChange={(e) => setTurnNotesById((prev) => ({ ...prev, [turnId]: e.target.value }))}
                              style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                            />
                            {!canReturnTurn ? (
                              <>
                                <input
                                  type="text"
                                  disabled={Boolean(turnNoRuleById[turnId])}
                                  placeholder="Design Rule ID"
                                  value={turnRuleIdsById[turnId] ?? ''}
                                  onChange={(e) => setTurnRuleIdsById((prev) => ({ ...prev, [turnId]: e.target.value }))}
                                  style={{ ...INPUT_STYLE, width: '130px' }}
                                />
                                <label style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={Boolean(turnNoRuleById[turnId])}
                                    onChange={(e) => setTurnNoRuleById((prev) => ({ ...prev, [turnId]: e.target.checked }))}
                                  />
                                  No rule written
                                </label>
                              </>
                            ) : null}
                            <button
                              type="button"
                              disabled={!online || busy || frozen || noteVal.length < 3}
                              onClick={() => void handleDecideTurn(turnId, turnVer, 1102)}
                              style={PRIMARY_BTN_STYLE(!online || busy || frozen || noteVal.length < 3)}
                            >
                              Approve (1102)
                            </button>
                            <button
                              type="button"
                              disabled={!online || busy || frozen || noteVal.length < 3}
                              onClick={() =>
                                void handleDecideTurn(turnId, turnVer, canReturnTurn ? 1103 : 1105)
                              }
                              style={SECONDARY_BTN_STYLE(!online || busy || frozen || noteVal.length < 3)}
                            >
                              {canReturnTurn ? 'Request correction (1103)' : 'Refuse (1105)'}
                            </button>
                          </>
                        ) : null}
                      </div>
                    );
                  })}

                {devStatus === 2330 && asBoolean(dev['can_resubmit'] ?? perms['can_resubmit']) ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                    {openPts.map((pt) => {
                      const ptId = asString(pt['point_id'] ?? pt['id']);
                      return (
                        <input
                          key={ptId}
                          type="text"
                          placeholder={`Reply to: ${asString(pt['point_text'])}`}
                          value={pointReplies[ptId] ?? ''}
                          onChange={(e) => setPointReplies((prev) => ({ ...prev, [ptId]: e.target.value }))}
                          style={INPUT_STYLE}
                        />
                      );
                    })}
                    <div style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'center' }}>
                      <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                        <input type="checkbox" checked={impactsChanged} onChange={(e) => setImpactsChanged(e.target.checked)} />
                        Impacts changed (return to PM 2310)
                      </label>
                      <button
                        type="button"
                        disabled={!online || busy}
                        onClick={() => void handleResubmitDeviation(devId, devVersion, openPts)}
                        style={PRIMARY_BTN_STYLE(!online || busy)}
                      >
                        Resubmit corrected request
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </Ch2ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 7. Design Pack (`s_ch2_pack`, `/stores/:storeId/ch2/pack`)
// ---------------------------------------------------------------------------

export function Ch2PackRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [issueAnswerById, setIssueAnswerById] = React.useState<Record<string, string>>({});
  const [openNewVersionById, setOpenNewVersionById] = React.useState<Record<string, boolean>>({});
  const [issueRuleIdById, setIssueRuleIdById] = React.useState<Record<string, string>>({});
  const [issueNoRuleById, setIssueNoRuleById] = React.useState<Record<string, boolean>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/design-packs`,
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
      tables: ['design_pack', 'design_pack_vm_file', 'design_pack_issue', 'design_deliverable'],
    });
  }, [storeId, reload]);

  const frozen = isHeaderFrozen(data);
  const packs = asArray<Record<string, unknown>>(data?.['packs']);
  const currentPack = asRecord(data?.['current_pack']) ?? packs[0] ?? null;
  const packId = asNullableString(currentPack?.['id']);
  const packVersion = asNumber(currentPack?.['version'], 1);
  const packStatus = asNumber(currentPack?.['status_code'], 0);
  const vmFiles = asArray<Record<string, unknown>>(data?.['vm_files'] ?? currentPack?.['vm_files']);
  const missingSlots = asArray<number>(data?.['missing_required_slots']);
  const issues = asArray<Record<string, unknown>>(data?.['issues']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const vmBySlot = new Map<number, Record<string, unknown>>();
  for (const row of vmFiles) {
    vmBySlot.set(asNumber(row['vm_slot_code'], 0), row);
  }
  const openIssues = issues.filter((i) => {
    const code = asNumber(i['status_code'], 0);
    return code === 2510 || code === 2520;
  });

  const boardState = deriveBoardState(online, error, currentPack === null);

  const handleAttachVmFile = async (
    slotCode: 9515 | 9516 | 9517 | 9518 | 9519,
    e: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId || !packId) return;
    setBusy(true);
    setError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: 9343,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-packs/${encodeURIComponent(packId)}/vm-files`,
        { expected_version: packVersion, vm_slot_code: slotCode, file_id: done.file_id },
      );
      setActionMsg(`Attached print-ready VM file for slot ${slotCode} (append-only, E5).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReleasePack = async (): Promise<void> => {
    if (!online || !storeId || !packId || frozen || missingSlots.length > 0 || openIssues.length > 0) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-packs/${encodeURIComponent(packId)}/transitions`,
        { to_code: DESIGN_PACK_STATUS.RELEASED_TO_PM, expected_version: packVersion },
      );
      setActionMsg('Design Pack released to PM (2202). 3-calendar-day Step 2.G review opened.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAnswerIssue = async (issueId: BigIntId, issueVersion: number): Promise<void> => {
    const text = (issueAnswerById[issueId] ?? '').trim();
    if (!online || !storeId || !text) return;
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-pack-issues/${encodeURIComponent(issueId)}/transitions`,
        {
          to_code: 2530,
          expected_version: issueVersion,
          payload: { answer_text: text, opens_new_pack_version: openNewVersionById[issueId] === true },
        },
      );
      setActionMsg('PM issue answered (2530).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReturnOn3d = async (issueId: BigIntId, issueVersion: number): Promise<void> => {
    const text = (issueAnswerById[issueId] ?? '').trim();
    if (!online || !storeId || !text) return;
    const noRule = Boolean(issueNoRuleById[issueId]);
    const ruleIdVal = noRule ? null : (issueRuleIdById[issueId] ?? '').trim() || null;
    if ((ruleIdVal !== null) === noRule) {
      setError(new Error('Provide a Design Rule ID or check "No rule written" before returning on 3D (DM-W112, DM-W117).'));
      return;
    }
    setBusy(true);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-pack-issues/${encodeURIComponent(issueId)}/transitions`,
        {
          to_code: 2520,
          expected_version: issueVersion,
          payload: { part_ref: '3d', point_text: text, design_rule_id: ruleIdVal, no_rule_written: noRule },
        },
      );
      setActionMsg('Returned to Agency on 3D render (2520).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const canRelease =
    online &&
    !busy &&
    !frozen &&
    asBoolean(perms['can_release_pack']) &&
    packId !== null &&
    packStatus === DESIGN_PACK_STATUS.NOT_RELEASED &&
    missingSlots.length === 0 &&
    openIssues.length === 0;

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_pack"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Design Pack VM uploads and release"
      stageData={data}
      isFrozen={frozen}
      board={<Ch2Pack {...Ch2PackFixtureProps} state={boardState} />}
    >
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load Design Pack.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      {!currentPack ? (
        <section style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Design Pack opens after Step 2.3 approval (2004).</strong>
          <Link to={`/stores/${storeId}/ch2/design`} style={{ color: 'var(--text-accent)', fontWeight: 700 }}>
            Open 2.3 Design set
          </Link>
        </section>
      ) : (
        <>
          <section style={CARD_STYLE} aria-label="Print-ready VM slots and pack release">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Design Pack v{asNumber(currentPack['version_no'], 1)} — {asString(currentPack['status_alias'])} ({packStatus})
              </strong>
              {asBoolean(perms['can_release_pack']) ? (
                <button
                  type="button"
                  data-testid="ch2-pack-release-btn"
                  disabled={!canRelease}
                  onClick={() => void handleReleasePack()}
                  style={{ ...PRIMARY_BTN_STYLE(!canRelease), marginLeft: 'auto' }}
                >
                  Release Design Pack to PM (2202)
                </button>
              ) : null}
            </div>

            {missingSlots.length > 0 ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                Missing required print-ready VM slot(s): {missingSlots.join(', ')}
              </span>
            ) : null}

            {REQUIRED_VM_SLOTS.map((slot) => {
              const active = vmBySlot.get(slot.code);
              const fileId = asNullableString(active?.['file_id']);
              return (
                <div
                  key={slot.code}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-2)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-3)',
                    alignItems: 'center',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {slot.code} · {slot.label} {slot.required ? '(Required)' : '(Optional)'}
                  </strong>
                  {fileId ? (
                    <a
                      href={getFileDownloadUrl(fileId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-success)', fontWeight: 600 }}
                    >
                      Download attached file
                    </a>
                  ) : (
                    <span style={{ color: slot.required ? 'var(--text-accent)' : 'var(--text-muted)' }}>
                      Not attached
                    </span>
                  )}
                  {asBoolean(perms['can_attach_vm']) ? (
                    <input
                      type="file"
                      disabled={!online || busy}
                      onChange={(e) => void handleAttachVmFile(slot.code, e)}
                      style={{ marginLeft: 'auto' }}
                      aria-label={`Upload VM file for slot ${slot.code}`}
                    />
                  ) : null}
                </div>
              );
            })}
          </section>

          {issues.length > 0 ? (
            <section style={CARD_STYLE} aria-label="PM pack discrepancies and change requests">
              <strong style={{ color: 'var(--text-heading)' }}>PM issues ({issues.length})</strong>
              {issues.map((issue) => {
                const issueId = asString(issue['id']);
                const status = asNumber(issue['status_code'], 0);
                const ver = asNumber(issue['version'], 1);
                return (
                  <div key={issueId} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--ft-2)' }}>
                    <div>
                      <strong>#{issueId}</strong> (code {status}): {asString(issue['note'])}
                    </div>
                    {status === 2510 && asBoolean(perms['can_answer_issue']) ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="Answer note or 3D return point"
                          value={issueAnswerById[issueId] ?? ''}
                          onChange={(e) => setIssueAnswerById((prev) => ({ ...prev, [issueId]: e.target.value }))}
                          style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                        />
                        <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <input
                            type="checkbox"
                            checked={openNewVersionById[issueId] === true}
                            onChange={(e) => setOpenNewVersionById((prev) => ({ ...prev, [issueId]: e.target.checked }))}
                          />
                          Open new pack version
                        </label>
                        <input
                          type="text"
                          disabled={Boolean(issueNoRuleById[issueId])}
                          placeholder="Design Rule ID (for 3D return)"
                          value={issueRuleIdById[issueId] ?? ''}
                          onChange={(e) => setIssueRuleIdById((prev) => ({ ...prev, [issueId]: e.target.value }))}
                          style={{ ...INPUT_STYLE, width: '180px' }}
                        />
                        <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(issueNoRuleById[issueId])}
                            onChange={(e) => setIssueNoRuleById((prev) => ({ ...prev, [issueId]: e.target.checked }))}
                          />
                          No rule written
                        </label>
                        <button
                          type="button"
                          disabled={!online || busy || !(issueAnswerById[issueId] ?? '').trim()}
                          onClick={() => void handleAnswerIssue(issueId, ver)}
                          style={PRIMARY_BTN_STYLE(!online || busy || !(issueAnswerById[issueId] ?? '').trim())}
                        >
                          Answer (2530)
                        </button>
                        <button
                          type="button"
                          disabled={!online || busy || !(issueAnswerById[issueId] ?? '').trim()}
                          onClick={() => void handleReturnOn3d(issueId, ver)}
                          style={SECONDARY_BTN_STYLE(!online || busy || !(issueAnswerById[issueId] ?? '').trim())}
                        >
                          Return on 3D render (2520)
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ) : null}
        </>
      )}
    </Ch2ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 8. Design Pack Review (`s_ch2_pack_review`, `/stores/:storeId/ch2/pack/review`)
// ---------------------------------------------------------------------------

export function Ch2PackReviewRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [issueKindCode, setIssueKindCode] = React.useState<9523 | 9524>(9523);
  const [issueNote, setIssueNote] = React.useState('');
  const [issuePhotoFileId, setIssuePhotoFileId] = React.useState<UuidV7 | null>(null);

  const [siteVisitDate, setSiteVisitDate] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [acceptNote, setAcceptNote] = React.useState('');

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/design-packs/latest-review`,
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
      tables: ['design_pack', 'design_pack_vm_file', 'design_pack_issue', 'store'],
    });
  }, [storeId, reload]);

  const frozen = isHeaderFrozen(data);
  const pack = asRecord(data?.['design_pack'] ?? data?.['pack']);
  const packId = asNullableString(pack?.['id']);
  const packStatus = asNumber(pack?.['status_code'], 0);
  const packVersion = asNumber(pack?.['version'], 1);
  const boqLines = asArray<Record<string, unknown>>(data?.['boq_lines']);
  const vmFiles = asArray<Record<string, unknown>>(data?.['vm_files']);
  const issues = asArray<Record<string, unknown>>(data?.['issues']);
  const openIssueCount = asNumber(data?.['open_issue_count'], 0);
  const perms = asRecord(data?.['permissions']) ?? {};

  const boardState = deriveBoardState(
    online,
    error,
    pack === null || packStatus === DESIGN_PACK_STATUS.NOT_RELEASED,
  );

  const handleUploadDesktopIssueFile = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: 9335,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setIssuePhotoFileId(done.file_id);
      setActionMsg(`Attached ${file.name} to issue draft.`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseIssue = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !packId || !issueNote.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/design-pack-issues`, {
        design_pack_id: packId,
        expected_pack_version: packVersion,
        issue_kind_code: issueKindCode,
        note: issueNote.trim(),
        site_photo_file_id: issuePhotoFileId ?? undefined,
      });
      setIssueNote('');
      setIssuePhotoFileId(null);
      setActionMsg('Discrepancy / site change raised (2510). Design Pack returned to Retail Coordinator (2203).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptPack = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !packId || frozen || openIssueCount > 0) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/design-packs/${encodeURIComponent(packId)}/transitions`,
        {
          to_code: DESIGN_PACK_STATUS.ACCEPTED_BY_PM,
          expected_version: packVersion,
          payload: { site_visit_date: siteVisitDate, note: acceptNote.trim() || undefined },
        },
      );
      setAcceptNote('');
      setActionMsg('Design Pack accepted (2204). Store is Design ready; Chapter 3 (3.1) opened.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const canAcceptPack =
    online &&
    !busy &&
    !frozen &&
    asBoolean(perms['can_accept_pack']) &&
    packId !== null &&
    packStatus === DESIGN_PACK_STATUS.RELEASED_TO_PM &&
    openIssueCount === 0;

  return (
    <Ch2ScreenFrame
      screenId="s_ch2_pack_review"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Accepting the Design Pack"
      stageData={data}
      isFrozen={frozen}
      board={
        isDesktop ? (
          <Ch2PackReviewDesk {...Ch2PackReviewDeskFixtureProps} state={boardState} />
        ) : (
          <Ch2PackReview {...Ch2PackReviewFixtureProps} state={boardState} />
        )
      }
    >
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Could not load Design Pack Review.'}
          {isApiClientError(error) && error.code === 'VERSION_CONFLICT' ? (
            <button type="button" onClick={reload} style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: '10px' }}>
              Reload latest version
            </button>
          ) : null}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>
          {actionMsg}
        </div>
      ) : null}

      {!pack || packStatus === DESIGN_PACK_STATUS.NOT_RELEASED ? (
        <section style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Design Pack is not released yet (2201).</strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            PM review unlocks once Retail Coordinator releases all required print-ready VM files in Step 2.F.
          </span>
        </section>
      ) : (
        <>
          <section style={CARD_STYLE} aria-label="Released Design Pack files and unpriced BOQ">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Pack v{asNumber(pack['version_no'], 1)} — {asString(pack['status_alias'])} ({packStatus})
              </strong>
              <span>VM files attached: {vmFiles.length}</span>
              <span>Open issues: {openIssueCount}</span>
              {asNullableString(pack['review_due_at_utc']) ? (
                <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
                  3-day review due: {asString(pack['review_due_at_utc'])}
                </span>
              ) : null}
            </div>
            {renderDynamicBoqLinesTable(boqLines)}
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-4)' }}>
            {asBoolean(perms['can_accept_pack']) ? (
              <section style={CARD_STYLE} aria-label="Accept Design Pack">
                <strong style={{ color: 'var(--text-heading)' }}>
                  Accept the Design Pack — closes Chapter 2 (2204, online-only)
                </strong>
                <form onSubmit={(e) => void handleAcceptPack(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                  <label style={{ fontSize: 'var(--ft-2)' }}>
                    Site visit date (IST):{' '}
                    <input
                      type="date"
                      required
                      value={siteVisitDate}
                      onChange={(e) => setSiteVisitDate(e.target.value)}
                      style={INPUT_STYLE}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Optional acceptance note"
                    value={acceptNote}
                    onChange={(e) => setAcceptNote(e.target.value)}
                    style={INPUT_STYLE}
                  />
                  <button type="submit" data-testid="ch2-pack-accept-btn" disabled={!canAcceptPack} style={PRIMARY_BTN_STYLE(!canAcceptPack)}>
                    Accept the pack (Design ready)
                  </button>
                  {!online ? (
                    <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      Needs internet connection to record this decision.
                    </span>
                  ) : null}
                </form>
              </section>
            ) : null}

            {asBoolean(perms['can_raise_issue']) &&
            (packStatus === DESIGN_PACK_STATUS.RELEASED_TO_PM ||
              packStatus === DESIGN_PACK_STATUS.CHANGE_REQUESTED) ? (
              <section style={CARD_STYLE} aria-label="Raise discrepancy or site change">
                <strong style={{ color: 'var(--text-heading)' }}>Raise discrepancy or site change (2510)</strong>
                <form onSubmit={(e) => void handleRaiseIssue(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                  <select
                    value={issueKindCode}
                    onChange={(e) => setIssueKindCode(Number(e.target.value) as 9523 | 9524)}
                    style={INPUT_STYLE}
                  >
                    <option value={9523}>Drawing / BOQ discrepancy (9523)</option>
                    <option value={9524}>Site change request (9524)</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Describe site mismatch or change needed"
                    value={issueNote}
                    onChange={(e) => setIssueNote(e.target.value)}
                    style={INPUT_STYLE}
                  />
                  <input
                    type="file"
                    disabled={!online || busy}
                    onChange={(e) => void handleUploadDesktopIssueFile(e)}
                    aria-label="Optional supporting file"
                  />
                  <button
                    type="submit"
                    disabled={!online || busy || !issueNote.trim()}
                    style={SECONDARY_BTN_STYLE(!online || busy || !issueNote.trim())}
                  >
                    Raise discrepancy / change
                  </button>
                </form>
              </section>
            ) : null}
          </div>

          {issues.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Pack review issue history">
              <strong style={{ color: 'var(--text-heading)' }}>Discrepancies &amp; changes ({issues.length})</strong>
              {issues.map((item) => (
                <div key={asString(item['id'])} style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                  <strong>#{asString(item['id'])}</strong> (code {asNumber(item['status_code'], 0)}):{' '}
                  {asString(item['note'])}
                  {asNullableString(item['answer_text']) ? ` · Answer: ${asString(item['answer_text'])}` : ''}
                </div>
              ))}
            </section>
          ) : null}
        </>
      )}
    </Ch2ScreenFrame>
  );
}
