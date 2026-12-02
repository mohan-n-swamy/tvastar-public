// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 3 Screen 2: `s_ch3_proc_tracker` — Procurement Tracker (`3.5`, `3.6`, `3.7`).
// Mounts compiled `Ch3ProcTracker` (phone) and `Ch3ProcTrackerDesk` (desktop) boards from `../../generated/ch3/`.
// Enforces:
// - ZERO PO generation buttons (`DM-W428`) — Tvastar only receives externally issued item-wise POs (`9319`).
// - Per-BOQ-line **PO uploaded (sent)** vs **PO not uploaded (not sent)** coverage via `get_boq_po_coverage()`
//   (`DM-W430`) with multi-PO arrays and dynamic `extra_fields_json` columns (`DM-W458`).
// - `ParseReviewPane` + `AiPausedBanner` (`DM-W436`) for item-wise PO uploads (`9319`, Track A `9810` -> `9820`/`9858`
//   or Track B `9842`) and package advance PIs (`9320`, `9843`) with zero payment-date promises (`DM-W431`).
// - Finance advance settlement (`3102 -> 3103`: UTR paid `9572`, zero advance, or Ch 2 GC Rs 6L credit `9571`).
// - Procurement-only Cancel PO (`3104`, `DM-W269`, `DM-W375`) and Mark Cancelled-PO Advance Adjusted (`DM-W374`).

import * as React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ADVANCE_PI_STATUS,
  CAPTURE_SOURCE,
  PO_TYPE,
  UPLOADED_PO_STATUS,
  indiaDateFromInstant,
  paiseFromWireNumber,
  paiseToRupeesString,
  type IsoDate,
} from '@tvastar/core';
import {
  Ch3ProcTracker,
  Ch3ProcTrackerDesk,
  Ch3ProcTrackerDeskFixtureProps,
  Ch3ProcTrackerFixtureProps,
} from '../../generated/ch3';
import {
  apiGet,
  apiPost,
  confirmParsedDocument,
  fetchParsedDocument,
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
  CH3_ACTIVE_PO_TYPES,
  CH3_DOC_KIND,
  Ch3ScreenFrame,
  DANGER_BTN_STYLE,
  INPUT_STYLE,
  PO_COVERAGE_MISSING_LABEL,
  PO_COVERAGE_UPLOADED_LABEL,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  coerceCh3ParsedPreview,
  collectCh3ExtraColumns,
  deriveBoardState,
  formatExtraScalar,
  formatInrPaise,
  isStoreFrozen,
  parseRupeesInputToPaise,
} from './shared';

const PO_EXCEL_PREVIEW_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'line_no', label: '#' },
  { key: 'item_code', label: 'Item code' },
  { key: 'description', label: 'Description' },
  { key: 'unit', label: 'Unit' },
  { key: 'quantity', label: 'Qty' },
  { key: 'rate_paise', label: 'Rate (paise)' },
  { key: 'tax_bp', label: 'Tax (bp)' },
  { key: 'amount_paise', label: 'Amount (paise)' },
];

const ADVANCE_PI_PREVIEW_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'pi_number', label: 'PI number' },
  { key: 'pi_date', label: 'PI date' },
  { key: 'pi_amount_paise', label: 'Amount (paise)' },
  { key: 'tax_paise', label: 'Tax (paise)' },
];

export function Ch3ProcTrackerRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const coverageFilter =
    (searchParams.get('coverage') as 'all' | 'covered' | 'uncovered' | null) ?? 'all';
  const poTypeFilter = searchParams.get('po_type_code') ?? '';

  // 3.5 Pass Requirements state
  const [passPoTypeCode, setPassPoTypeCode] = React.useState<string>('9101');
  const [passNote, setPassNote] = React.useState('');

  // 3.6 External Item-Wise PO Upload (`9319`) state
  const [targetPoId, setTargetPoId] = React.useState<string>('');
  const [replaceMode, setReplaceMode] = React.useState(false);
  const [correctionReason, setCorrectionReason] = React.useState('');
  const [poPreview, setPoPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [poFilename, setPoFilename] = React.useState('');
  const [poParseError, setPoParseError] = React.useState<unknown>(null);
  const [poConfirmError, setPoConfirmError] = React.useState<unknown>(null);
  const [poNumber, setPoNumber] = React.useState('');
  const [poTypeCode, setPoTypeCode] = React.useState<string>('9101');
  const [poVendorId, setPoVendorId] = React.useState('');
  const [poIssuedDate, setPoIssuedDate] = React.useState<IsoDate>(() =>
    indiaDateFromInstant(new Date()),
  );
  const [poExpectedDelivery, setPoExpectedDelivery] = React.useState<string>('');
  const [poBaseRupees, setPoBaseRupees] = React.useState('');
  const [poTaxRupees, setPoTaxRupees] = React.useState('0');
  const [poRetentionBps, setPoRetentionBps] = React.useState('500');
  const [poRetentionMonths, setPoRetentionMonths] = React.useState('12');

  // 3.7 Advance PI Upload (`9320`) state — zero payment-date promises (`DM-W431`)
  const [piTargetPoId, setPiTargetPoId] = React.useState<string>('');
  const [piPreview, setPiPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [piFilename, setPiFilename] = React.useState('');
  const [piParseError, setPiParseError] = React.useState<unknown>(null);
  const [piConfirmError, setPiConfirmError] = React.useState<unknown>(null);
  const [piNumber, setPiNumber] = React.useState('');
  const [piDate, setPiDate] = React.useState<IsoDate>(() => indiaDateFromInstant(new Date()));
  const [piAmountRupees, setPiAmountRupees] = React.useState('');
  const [piTaxRupees, setPiTaxRupees] = React.useState('0');
  const [passToFinanceNow, setPassToFinanceNow] = React.useState(true);

  // Per-PO inline Finance / Procurement actions
  const [utrByPo, setUtrByPo] = React.useState<Record<string, string>>({});
  const [paidOnByPo, setPaidOnByPo] = React.useState<Record<string, string>>({});
  const [paidBaseByPo, setPaidBaseByPo] = React.useState<Record<string, string>>({});
  const [paidTaxByPo, setPaidTaxByPo] = React.useState<Record<string, string>>({});
  const [zeroNoteByPo, setZeroNoteByPo] = React.useState<Record<string, string>>({});
  const [cancelReasonByPo, setCancelReasonByPo] = React.useState<Record<string, string>>({});
  const [cancelReplaceByPo, setCancelReplaceByPo] = React.useState<Record<string, boolean>>({});
  const [adjustNoteByPo, setAdjustNoteByPo] = React.useState<Record<string, string>>({});
  const [rejectPiReasonByPo, setRejectPiReasonByPo] = React.useState<Record<string, string>>({});
  const [discNote, setDiscNote] = React.useState('');
  const [discPiId, setDiscPiId] = React.useState('');
  const [discBuildWaiting, setDiscBuildWaiting] = React.useState(false);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch3/procurement`,
      {
        coverage: coverageFilter !== 'all' ? coverageFilter : undefined,
        po_type_code: poTypeFilter || undefined,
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
  }, [storeId, coverageFilter, poTypeFilter, tick]);

  React.useEffect(() => {
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: [
        'uploaded_po',
        'uploaded_po_commercial',
        'uploaded_po_line',
        'boq_line_po_coverage',
        'po_advance_pi',
        'finance_tracker_handoff',
        'payment_record',
        'advance_discrepancy',
        'parsed_document',
        'store_estimate',
        'store',
      ],
    });
  }, [storeId, reload]);

  const isCommercialDenied =
    isApiClientError(error) &&
    (error.code === 'FORBIDDEN_COMMERCIAL' || error.code === 'FORBIDDEN_ROLE');

  const frozen = isStoreFrozen(data);
  const capexApproved = asBoolean(data?.['capex_approved'], false);
  const approvedEstimateVersion = asNumber(data?.['approved_estimate_version'], 1);
  const approvedCapexPaise = asNullableNumber(data?.['approved_capex_paise']);
  const approvedCapexTaxPaise = asNullableNumber(data?.['approved_capex_tax_paise']);
  const poUploadDueAt = asNullableString(data?.['po_upload_due_at_utc']);
  const isPoUploadOverdue = asBoolean(data?.['is_po_upload_overdue'], false);
  const covSummary = asRecord(data?.['coverage_summary']);
  const ch2GcCredit = asRecord(data?.['ch2_gc_advance_credit']);
  const pos = asArray<Record<string, unknown>>(data?.['pos']);
  const boqCoverage = asArray<Record<string, unknown>>(data?.['boq_coverage']);
  const discrepancies = asArray<Record<string, unknown>>(data?.['discrepancies']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const boqCoverageExtraCols = React.useMemo(
    () => collectCh3ExtraColumns(boqCoverage),
    [boqCoverage],
  );

  const visibleBoqCoverage = React.useMemo(() => {
    if (coverageFilter === 'covered') return boqCoverage.filter((r) => r['po_uploaded'] === true);
    if (coverageFilter === 'uncovered') return boqCoverage.filter((r) => r['po_uploaded'] !== true);
    return boqCoverage;
  }, [boqCoverage, coverageFilter]);

  const boardState = deriveBoardState(
    online,
    error,
    !capexApproved || (pos.length === 0 && boqCoverage.length === 0),
  );

  // Action 4.1: Step 3.5 Pass Requirements (disabled when frozen `1007`)
  const handlePassRequirements = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const code = Number.parseInt(passPoTypeCode, 10);
    if (!online || !storeId || frozen || code === 9112) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch3/pass-requirements`,
        {
          expected_estimate_version: approvedEstimateVersion,
          packages: [{ po_type_code: code, note: passNote.trim() || undefined }],
        },
      );
      setPassNote('');
      setActionMsg(
        `Passed requirements (3.5). 3-calendar-day PO upload clock (3.6) due ${asString(res.data['po_upload_due_at_utc'], 'in 3 days')}.`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.2: Upload External Item-Wise PO (`9319`, Excel/CSV primary + PDF/image Track B fallback)
  const handleUploadPoFile = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setPoParseError(null);
    setPoConfirmError(null);
    setPoFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: CH3_DOC_KIND.UPLOADED_PO_EXCEL,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: CH3_DOC_KIND.UPLOADED_PO_EXCEL } },
      );
      const coerced = coerceCh3ParsedPreview(
        done.parsed_document,
        done.file_id,
        CH3_DOC_KIND.UPLOADED_PO_EXCEL,
      );
      setPoPreview(coerced);
      const rawRec = asRecord(done.parsed_document);
      const extracted = asRecord(rawRec?.['extracted_json']);
      if (asNullableString(extracted?.['po_number'])) {
        setPoNumber(asString(extracted?.['po_number']));
      }
      if (asNullableString(extracted?.['issued_date'])) {
        setPoIssuedDate(asString(extracted?.['issued_date']));
      }
      // rigor: small (deterministic BigInt paise->rupee formatting, E3)
      const extBasePaise = asNullableNumber(extracted?.['base_amount_paise']);
      if (extBasePaise !== null && !poBaseRupees) {
        setPoBaseRupees(paiseToRupeesString(paiseFromWireNumber(extBasePaise)));
      }
      const extTaxPaise = asNullableNumber(extracted?.['tax_paise']);
      if (extTaxPaise !== null) {
        setPoTaxRupees(paiseToRupeesString(paiseFromWireNumber(extTaxPaise)));
      }
      setActionMsg(
        `Uploaded external PO file ${file.name}. Review parsed item lines (with extra columns) and confirm in 1 tap.`,
      );
    } catch (err) {
      setPoParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmUploadedPo = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    const basePaise = parseRupeesInputToPaise(poBaseRupees);
    const taxPaise = parseRupeesInputToPaise(poTaxRupees || '0');
    const code = Number.parseInt(poTypeCode, 10);
    if (!online || !storeId) return;
    if (!poNumber.trim() || !poVendorId.trim() || basePaise === null || taxPaise === null || code === 9112) {
      setPoConfirmError(
        'Enter external PO number, vendor company ID, valid base/tax rupees, and an active PO type (never retired 9112) before confirming.',
      );
      return;
    }
    setBusy(true);
    setPoConfirmError(null);
    try {
      const targetPo = pos.find((p) => asString(p['id']) === targetPoId) ?? null;
      const lines = (poPreview?.rows ?? []).map((row, idx) => {
        const rec = row as Record<string, unknown>;
        return {
          line_no: asNumber(rec['line_no'], idx + 1),
          store_boq_line_id: asNullableString(rec['store_boq_line_id']),
          item_code: asNullableString(rec['item_code']),
          description: asString(rec['description'] ?? rec['title'], `Line ${idx + 1}`),
          unit: asString(rec['unit'], 'Nos'),
          quantity: asString(rec['quantity'], '1.000'),
          rate_paise: asNumber(rec['rate_paise'], 0),
          tax_bp: asNumber(rec['tax_bp'], 1800),
          extra_fields_json: asRecord(rec['extra_fields_json'] ?? rec['extra_fields']) ?? undefined,
        };
      });

      const commonBody = {
        store_id: storeId,
        target_uploaded_po_id: targetPoId || null,
        expected_po_version: targetPo ? asNumber(targetPo['version'], 1) : undefined,
        po_type_code: code,
        vendor_company_id: poVendorId.trim(),
        po_number: poNumber.trim(),
        issued_date: poIssuedDate,
        expected_delivery_date: poExpectedDelivery.trim() || null,
        base_amount_paise: basePaise,
        tax_paise: taxPaise,
        retention_bps: Number.parseInt(poRetentionBps, 10) || 0,
        retention_months: Number.parseInt(poRetentionMonths, 10) || 0,
        lines,
        manual_rows: payload.manual_rows,
        extra_columns: payload.extra_columns,
      };

      if (replaceMode && targetPo) {
        await apiPost(
          `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(asString(targetPo['id']))}/replace-parse`,
          {
            ...commonBody,
            expected_po_version: asNumber(targetPo['version'], 1),
            expected_commercial_version: asNumber(targetPo['commercial_version'], 1),
            parsed_document_id: payload.parsed_document_id,
            expected_parsed_doc_version: payload.expected_version,
            correction_reason: correctionReason.trim() || 'Corrected external PO upload',
          },
        );
        setActionMsg(`Replaced external PO ${poNumber.trim()} (immutable history preserved, E5).`);
      } else {
        await confirmParsedDocument(payload.parsed_document_id, {
          ...commonBody,
          expected_version: payload.expected_version,
        });
        setActionMsg(
          `Confirmed external PO ${poNumber.trim()} (3102). BOQ line coverage updated to "${PO_COVERAGE_UPLOADED_LABEL}".`,
        );
      }

      setPoPreview(null);
      setPoNumber('');
      setCorrectionReason('');
      reload();
    } catch (err) {
      setPoConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.4: Upload & Confirm Package Advance PI (`9320`, zero payment-date promises `DM-W431`)
  const handleUploadAdvancePi = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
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
          artifact_kind_code: CH3_DOC_KIND.ADVANCE_PI,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: CH3_DOC_KIND.ADVANCE_PI } },
      );
      const coerced = coerceCh3ParsedPreview(
        done.parsed_document,
        done.file_id,
        CH3_DOC_KIND.ADVANCE_PI,
      );
      setPiPreview(coerced);
      const firstRow = asRecord(coerced?.rows[0]);
      if (asNullableString(firstRow?.['pi_number'])) setPiNumber(asString(firstRow?.['pi_number']));
      if (asNullableString(firstRow?.['pi_date'])) setPiDate(asString(firstRow?.['pi_date']));
      setActionMsg(`Uploaded package advance PI ${file.name}. Confirm fields below (zero payment-date promises).`);
    } catch (err) {
      setPiParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAdvancePi = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    const targetPo = pos.find((p) => asString(p['id']) === piTargetPoId);
    const amountPaise = parseRupeesInputToPaise(piAmountRupees);
    const taxPaise = parseRupeesInputToPaise(piTaxRupees || '0');
    if (!online || !storeId) return;
    if (!targetPo || !piNumber.trim() || amountPaise === null || taxPaise === null) {
      setPiConfirmError(
        'Select a confirmed PO (3102) and enter PI number, base rupees, and tax rupees before confirming.',
      );
      return;
    }
    setBusy(true);
    setPiConfirmError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(asString(targetPo['id']))}/confirm-advance-pi`,
        {
          expected_po_version: asNumber(targetPo['version'], 1),
          parsed_document_id: payload.parsed_document_id,
          expected_parsed_doc_version: payload.expected_version,
          pi_number: piNumber.trim(),
          pi_date: piDate,
          pi_amount_paise: amountPaise,
          tax_paise: taxPaise,
          pass_to_finance_tracker: passToFinanceNow,
        },
      );
      setPiPreview(null);
      setPiNumber('');
      setPiAmountRupees('');
      setActionMsg(
        passToFinanceNow
          ? 'Package advance PI confirmed (2103) and queued to Finance tracker (9798, zero payment-date promise).'
          : 'Package advance PI confirmed (2102).',
      );
      reload();
    } catch (err) {
      setPiConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.5: Record Advance Paid / Zero Advance / Credit Ch 2 GC Advance (`3102 -> 3103`)
  const handleRecordAdvanceSettlement = async (
    po: Record<string, unknown>,
    mode: 'utr_paid' | 'zero_advance' | 'credit_ch2_gc_advance',
  ): Promise<void> => {
    const poId = asString(po['id']);
    if (!online || !storeId || !poId) return;

    let payload: Record<string, unknown>;
    if (mode === 'utr_paid') {
      const piId = asNullableString(po['advance_pi_id']);
      const utr = (utrByPo[poId] ?? '').trim();
      const paidOn = paidOnByPo[poId] || indiaDateFromInstant(new Date());
      const amountPaise =
        parseRupeesInputToPaise(paidBaseByPo[poId] ?? '') ??
        asNullableNumber(po['pi_amount_paise']);
      const taxPaise =
        parseRupeesInputToPaise(paidTaxByPo[poId] ?? '0') ?? asNumber(po['pi_tax_paise'], 0);
      if (!piId || utr.length < 4 || amountPaise === null || amountPaise <= 0) return;
      payload = {
        mode: 'utr_paid',
        po_advance_pi_id: piId,
        amount_paise: amountPaise,
        tax_paise: taxPaise,
        paid_on: paidOn,
        utr_ref: utr,
      };
    } else if (mode === 'zero_advance') {
      const note = (zeroNoteByPo[poId] ?? '').trim();
      if (note.length < 5) return;
      payload = { mode: 'zero_advance', terms_note: note };
    } else {
      const gcPiId = asNullableString(ch2GcCredit?.['po_advance_pi_id']);
      if (!gcPiId) return;
      payload = { mode: 'credit_ch2_gc_advance', ch2_gc_advance_pi_id: gcPiId };
    }

    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(poId)}/transitions`,
        {
          to_code: UPLOADED_PO_STATUS.ADVANCE_PAID,
          expected_version: asNumber(po['version'], 1),
          payload,
        },
      );
      const gate4sOpen = res.data['construction_gate_4s_open'] === true;
      setActionMsg(
        gate4sOpen
          ? 'Advance settled (3103). Chapter 3 closed and Construction gate 4.S is now open (DM-W433).'
          : 'Advance settled (3103).',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.6: Reject PI (`2102 -> 2105`), Raise Discrepancy (`2810`), Resolve Discrepancy (`2820`)
  const handleRejectAdvancePi = async (po: Record<string, unknown>): Promise<void> => {
    const poId = asString(po['id']);
    const piId = asNullableString(po['advance_pi_id']);
    const reason = (rejectPiReasonByPo[poId] ?? '').trim();
    if (!online || !storeId || !piId || reason.length < 5) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-pis/${encodeURIComponent(piId)}/transitions`,
        {
          to_code: ADVANCE_PI_STATUS.RETURNED_FOR_CORRECTION,
          expected_version: asNumber(po['pi_version'], 1),
          reason,
        },
      );
      setRejectPiReasonByPo((prev) => ({ ...prev, [poId]: '' }));
      setActionMsg('Advance PI returned for correction (2105).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseDiscrepancy = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !discPiId || discNote.trim().length < 5) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/advance-discrepancies`, {
        po_advance_pi_id: discPiId,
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

  const handleResolveDiscrepancy = async (disc: Record<string, unknown>): Promise<void> => {
    const discId = asString(disc['id']);
    if (!online || !storeId || !discId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/advance-discrepancies/${encodeURIComponent(discId)}/transitions`,
        {
          to_code: 2820,
          expected_version: asNumber(disc['version'], 1),
          payload: { resolution_note: 'Resolved by Finance' },
        },
      );
      setActionMsg('Advance discrepancy resolved (2820).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.7: Cancel PO (`3104`, Procurement 9008 ONLY, `DM-W269`, `DM-W375`)
  const handleCancelPo = async (po: Record<string, unknown>): Promise<void> => {
    const poId = asString(po['id']);
    const reason = (cancelReasonByPo[poId] ?? '').trim();
    if (!online || !storeId || !poId || reason.length < 5) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(poId)}/transitions`,
        {
          to_code: UPLOADED_PO_STATUS.CANCELLED,
          expected_version: asNumber(po['version'], 1),
          reason,
          payload: { replace_required: cancelReplaceByPo[poId] === true },
        },
      );
      setCancelReasonByPo((prev) => ({ ...prev, [poId]: '' }));
      setActionMsg(
        `PO cancelled (3104). Solely-covered BOQ lines reverted to "${PO_COVERAGE_MISSING_LABEL}".`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 4.8: Mark Cancelled-PO Advance Adjusted (Procurement 9008 ONLY, `DM-W374`)
  const handleMarkAdvanceAdjusted = async (po: Record<string, unknown>): Promise<void> => {
    const poId = asString(po['id']);
    const note = (adjustNoteByPo[poId] ?? '').trim();
    if (!online || !storeId || !poId || note.length < 3) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(poId)}/mark-advance-adjusted`,
        {
          expected_po_version: asNumber(po['version'], 1),
          adjustment_note: note,
        },
      );
      setAdjustNoteByPo((prev) => ({ ...prev, [poId]: '' }));
      setActionMsg('Cancelled-PO held advance marked adjusted (DM-W374).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Ch3ScreenFrame
      screenId="s_ch3_proc_tracker"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Procurement tracker, PO Excel upload, advance PI, and PO cancel"
      stageData={data}
      isFrozen={frozen}
      frozenDetailText="Pass requirements (3.5) is disabled while frozen; uploading issued POs (3.6), recording paid UTRs (3.7), and cancelling POs (3104) remain enabled."
      board={
        isCommercialDenied ? (
          <div data-testid="ch3-proc-redacted-board" />
        ) : isDesktop ? (
          <Ch3ProcTrackerDesk {...Ch3ProcTrackerDeskFixtureProps} state={boardState} />
        ) : (
          <Ch3ProcTracker {...Ch3ProcTrackerFixtureProps} state={boardState} />
        )
      }
    >
      {isCommercialDenied ? (
        <section role="alert" data-testid="ch3-proc-commercial-denied" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Commercial access required (DM-W307).
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            View non-commercial PO numbers, dates, and BOQ coverage on{' '}
            <Link
              to={`/stores/${encodeURIComponent(storeId)}/ch3/pos`}
              style={{ color: 'var(--text-accent)', fontWeight: 700 }}
            >
              PO metadata &amp; scope
            </Link>
            .
          </span>
        </section>
      ) : (
        <>
          {/* Portal boundary & OQ-3 Finance tracker notice (`DM-W428`, `DM-W431`) */}
          <section style={CARD_STYLE} data-testid="ch3-proc-boundary-notice">
            <strong style={{ color: 'var(--text-heading)' }}>
              External PO upload &amp; advance tracker — zero PO generation (DM-W428) · zero payment-date promises (DM-W431)
            </strong>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              POs are issued outside Tvastar and uploaded here as item-wise spreadsheets (3.6). Package advance PIs hand off via Finance tracker handoff (9798) with manual UTR fallback (OQ-3).
            </span>
            {approvedCapexPaise !== null ? (
              <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-heading)' }}>
                Approved capex: <strong>{formatInrPaise(approvedCapexPaise)}</strong> pre-tax
                {approvedCapexTaxPaise !== null ? ` + tax ${formatInrPaise(approvedCapexTaxPaise)}` : ''}
                {poUploadDueAt ? ` · 3.6 PO upload due (3 calendar days): ${poUploadDueAt}` : ''}
              </div>
            ) : null}
            {isPoUploadOverdue ? (
              <div
                role="alert"
                data-testid="ch3-po-overdue-alert"
                style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)', fontWeight: 700 }}
              >
                Past 3-calendar-day PO upload window (md_37): late alert routes to Procurement Head,
                Project Head, and CPO only (DM-W430, zero amounts in Slack).
              </div>
            ) : null}
          </section>

          {!capexApproved && data !== null ? (
            <section role="status" data-testid="ch3-proc-pre-34" style={CARD_STYLE}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Waiting for Capex approval (3.4). Once approved, PM passes BOQ and estimate
                requirements here (3.5).
              </strong>
              <Link
                to={`/stores/${encodeURIComponent(storeId)}/ch3/estimate`}
                style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
              >
                Open Estimate &amp; Capex Approval (3.1–3.4)
              </Link>
            </section>
          ) : null}

          {error ? (
            <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
              {isApiClientError(error) ? error.message : 'Could not load Procurement tracker.'}
            </div>
          ) : null}
          {actionMsg ? (
            <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
              {actionMsg}
            </div>
          ) : null}

          {/* Coverage summary strip */}
          {covSummary ? (
            <section style={CARD_STYLE} aria-label="Chapter 3 coverage summary">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: 'var(--sp-3)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>BOQ lines — {PO_COVERAGE_UPLOADED_LABEL}</div>
                  <strong style={{ color: 'var(--text-success)' }}>
                    {asNumber(covSummary['po_uploaded_lines'], 0)} / {asNumber(covSummary['total_boq_lines'], 0)}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>BOQ lines — {PO_COVERAGE_MISSING_LABEL}</div>
                  <strong
                    style={{
                      color:
                        asNumber(covSummary['po_not_uploaded_lines'], 0) > 0
                          ? 'var(--text-danger)'
                          : 'var(--text-success)',
                    }}
                  >
                    {asNumber(covSummary['po_not_uploaded_lines'], 0)}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Packages with PO / Advance complete</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {asNumber(covSummary['po_uploaded_packages'], 0)} PO ·{' '}
                    {asNumber(covSummary['advances_complete_packages'], 0)} /{' '}
                    {asNumber(covSummary['total_packages'], 0)} advances
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Chapter 3 close / 4.S gate</div>
                  <strong
                    style={{
                      color:
                        covSummary['ch3_ready_to_close'] === true
                          ? 'var(--text-success)'
                          : 'var(--text-accent)',
                    }}
                  >
                    {covSummary['ch3_ready_to_close'] === true
                      ? 'Ready to close Chapter 3'
                      : 'In progress'}
                  </strong>
                </div>
              </div>
            </section>
          ) : null}

          {/* 3.5 PM Pass Approved Requirements */}
          {capexApproved && asBoolean(perms['can_pass_requirements']) ? (
            <section style={CARD_STYLE} aria-label="Step 3.5 Pass requirements for PO creation">
              <strong style={{ color: 'var(--text-heading)' }}>
                3.5 Pass requirements for external PO creation (starts 3-day 3.6 clock)
              </strong>
              <form
                onSubmit={(e) => void handlePassRequirements(e)}
                style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
              >
                <select
                  aria-label="Package PO type"
                  value={passPoTypeCode}
                  onChange={(e) => setPassPoTypeCode(e.target.value)}
                  style={INPUT_STYLE}
                >
                  {CH3_ACTIVE_PO_TYPES.map((pt) => (
                    <option key={pt.code} value={String(pt.code)}>
                      {pt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Optional handoff note for Procurement"
                  value={passNote}
                  onChange={(e) => setPassNote(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                />
                <button
                  type="submit"
                  data-testid="ch3-pass-requirements-btn"
                  disabled={!online || busy || frozen}
                  style={PRIMARY_BTN_STYLE(!online || busy || frozen)}
                >
                  Pass requirements for PO creation (3.5)
                </button>
              </form>
            </section>
          ) : null}

          {/* 3.6 External Item-Wise PO Upload (`9319`, ParseReviewPane + AiPausedBanner + dynamic extra_fields_json) */}
          {capexApproved && asBoolean(perms['can_upload_po']) ? (
            <section
              style={CARD_STYLE}
              data-testid="ch3-po-upload-section"
              aria-label="Step 3.6 Upload external item-wise PO file"
            >
              <strong style={{ color: 'var(--text-heading)' }}>
                3.6 Upload external item-wise PO (.xlsx / .xls / .csv primary, PDF/image fallback — 9319)
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <select
                  aria-label="Target PO row"
                  value={targetPoId}
                  onChange={(e) => setTargetPoId(e.target.value)}
                  style={INPUT_STYLE}
                >
                  <option value="">New split / direct PO (0 → 3102)</option>
                  {pos.map((p) => (
                    <option key={asString(p['id'])} value={asString(p['id'])}>
                      {asString(p['po_type_alias'])} · {asString(p['po_number'], `Req #${asString(p['id'])}`)} ({asNumber(p['status_code'], 0)})
                    </option>
                  ))}
                </select>
                {targetPoId ? (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                    <input
                      type="checkbox"
                      checked={replaceMode}
                      onChange={(e) => setReplaceMode(e.target.checked)}
                    />
                    Replace/correct confirmed PO (E5)
                  </label>
                ) : null}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  disabled={!online || busy}
                  onChange={(e) => void handleUploadPoFile(e)}
                  aria-label="Upload external item-wise PO file"
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <select
                  aria-label="PO type"
                  value={poTypeCode}
                  onChange={(e) => setPoTypeCode(e.target.value)}
                  style={INPUT_STYLE}
                >
                  {CH3_ACTIVE_PO_TYPES.map((pt) => (
                    <option key={pt.code} value={String(pt.code)}>
                      {pt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="External PO number"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Vendor company ID"
                  value={poVendorId}
                  onChange={(e) => setPoVendorId(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="date"
                  aria-label="PO issued date"
                  value={poIssuedDate}
                  onChange={(e) => setPoIssuedDate(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="date"
                  aria-label="Expected delivery date"
                  value={poExpectedDelivery}
                  onChange={(e) => setPoExpectedDelivery(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Base amount (Rs)"
                  value={poBaseRupees}
                  onChange={(e) => setPoBaseRupees(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Tax (Rs)"
                  value={poTaxRupees}
                  onChange={(e) => setPoTaxRupees(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="Retention bps (500)"
                  value={poRetentionBps}
                  onChange={(e) => setPoRetentionBps(e.target.value)}
                  style={{ ...INPUT_STYLE, width: '130px' }}
                />
                <input
                  type="text"
                  placeholder="Retention months (12)"
                  value={poRetentionMonths}
                  onChange={(e) => setPoRetentionMonths(e.target.value)}
                  style={{ ...INPUT_STYLE, width: '140px' }}
                />
                {replaceMode ? (
                  <input
                    type="text"
                    placeholder="Correction reason (required for replace-parse)"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                  />
                ) : null}
              </div>

              <AiPausedBanner
                aiBudgetPaused={poPreview?.ai_budget_paused}
                error={poParseError ?? poConfirmError}
                parsedDocumentId={poPreview?.parsed_document_id ?? null}
                aiRunId={poPreview?.ai_run_id ?? null}
              />

              <ParseReviewPane
                preview={poPreview}
                sourceFilename={poFilename}
                canonicalColumns={PO_EXCEL_PREVIEW_COLUMNS}
                parseError={poParseError}
                confirmError={poConfirmError}
                isOffline={!online}
                isConfirming={busy}
                requireSaveMeta={false}
                onConfirm={handleConfirmUploadedPo}
                onRetryParse={
                  poPreview
                    ? () => {
                        void fetchParsedDocument(poPreview.parsed_document_id)
                          .then(setPoPreview)
                          .catch(setPoParseError);
                      }
                    : undefined
                }
              />
            </section>
          ) : null}

          {/* Per-BOQ-line PO coverage table (`DM-W430` + `DM-W458` dynamic extra columns) */}
          <section style={CARD_STYLE} aria-label="Per-BOQ-line PO upload coverage">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Item-wise BOQ PO coverage ({visibleBoqCoverage.length} lines)
              </strong>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--sp-2)' }}>
                {(['all', 'covered', 'uncovered'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      if (tab === 'all') next.delete('coverage');
                      else next.set('coverage', tab);
                      setSearchParams(next);
                    }}
                    style={
                      coverageFilter === tab
                        ? PRIMARY_BTN_STYLE(false)
                        : SECONDARY_BTN_STYLE(false)
                    }
                  >
                    {tab === 'all'
                      ? 'All'
                      : tab === 'covered'
                        ? PO_COVERAGE_UPLOADED_LABEL
                        : PO_COVERAGE_MISSING_LABEL}
                  </button>
                ))}
              </div>
            </div>

            {visibleBoqCoverage.length === 0 ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                No BOQ lines match this filter.
              </span>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
                <table
                  data-testid="ch3-boq-coverage-table"
                  style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}
                >
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)' }}>
                      <th style={{ padding: '8px' }}>#</th>
                      <th style={{ padding: '8px' }}>Item</th>
                      <th style={{ padding: '8px' }}>Package / PO type</th>
                      <th style={{ padding: '8px' }}>Qty / Unit</th>
                      <th style={{ padding: '8px' }}>Line amount</th>
                      <th style={{ padding: '8px' }}>PO status (3.6)</th>
                      <th style={{ padding: '8px' }}>PO numbers</th>
                      {boqCoverageExtraCols.map((col) => (
                        <th key={col} data-extra-column={col} style={{ padding: '8px', color: 'var(--text-accent)' }}>
                          {col} (extra)
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBoqCoverage.map((row, idx) => {
                      const uploaded = row['po_uploaded'] === true;
                      const poNums = asArray<string>(row['po_numbers']);
                      const extras = asRecord(row['extra_fields_json']) ?? {};
                      const lineAmount = asNullableNumber(row['line_amount_paise']);
                      return (
                        <tr
                          key={asString(row['store_boq_line_id'], String(idx))}
                          style={{ borderTop: '1px solid var(--border-subtle)' }}
                        >
                          <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                            {asNumber(row['line_no'], idx + 1)}
                          </td>
                          <td style={{ padding: '8px' }}>
                            <strong style={{ color: 'var(--text-heading)' }}>
                              {asNullableString(row['item_code']) ? `${asString(row['item_code'])} — ` : ''}
                              {asString(row['title'])}
                            </strong>
                          </td>
                          <td style={{ padding: '8px' }}>
                            {asString(row['package_alias'])} · {asString(row['po_type_alias'])}
                          </td>
                          <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                            {asString(row['quantity'])} {asString(row['unit'])}
                          </td>
                          <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                            {lineAmount !== null ? formatInrPaise(lineAmount) : '—'}
                          </td>
                          <td style={{ padding: '8px', fontWeight: 700 }}>
                            <span
                              data-testid={uploaded ? 'boq-cov-uploaded' : 'boq-cov-missing'}
                              style={{ color: uploaded ? 'var(--text-success)' : 'var(--text-danger)' }}
                            >
                              {uploaded ? PO_COVERAGE_UPLOADED_LABEL : PO_COVERAGE_MISSING_LABEL}
                            </span>
                          </td>
                          <td style={{ padding: '8px' }}>
                            {poNums.length > 0 ? poNums.join(', ') : '—'}
                          </td>
                          {boqCoverageExtraCols.map((col) => (
                            <td key={col} style={{ padding: '8px' }}>
                              {formatExtraScalar(extras[col])}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3.7 Package Advance PI Upload & Finance Handoff (`9320`, zero payment-date promises `DM-W431`) */}
          {capexApproved && asBoolean(perms['can_upload_advance_pi']) ? (
            <section
              style={CARD_STYLE}
              data-testid="ch3-advance-pi-upload-section"
              aria-label="Step 3.7 Upload package advance PI"
            >
              <strong style={{ color: 'var(--text-heading)' }}>
                3.7 Upload package advance PI (9320) — zero payment-date promises (DM-W431)
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <select
                  aria-label="PO for advance PI"
                  value={piTargetPoId}
                  onChange={(e) => setPiTargetPoId(e.target.value)}
                  style={INPUT_STYLE}
                >
                  <option value="">Choose confirmed PO (3102)…</option>
                  {pos
                    .filter((p) => asNumber(p['status_code'], 0) === UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED)
                    .map((p) => (
                      <option key={asString(p['id'])} value={asString(p['id'])}>
                        {asString(p['po_number'], `PO #${asString(p['id'])}`)} · {asString(p['po_type_alias'])}
                      </option>
                    ))}
                </select>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  disabled={!online || busy}
                  onChange={(e) => void handleUploadAdvancePi(e)}
                  aria-label="Upload package advance PI file"
                />
                <input
                  type="text"
                  placeholder="PI number"
                  value={piNumber}
                  onChange={(e) => setPiNumber(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="date"
                  aria-label="PI date"
                  value={piDate}
                  onChange={(e) => setPiDate(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="PI base amount (Rs)"
                  value={piAmountRupees}
                  onChange={(e) => setPiAmountRupees(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  placeholder="PI tax (Rs)"
                  value={piTaxRupees}
                  onChange={(e) => setPiTaxRupees(e.target.value)}
                  style={INPUT_STYLE}
                />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                  <input
                    type="checkbox"
                    checked={passToFinanceNow}
                    onChange={(e) => setPassToFinanceNow(e.target.checked)}
                  />
                  Pass to Finance tracker now (2103 / 9798)
                </label>
              </div>

              <AiPausedBanner
                aiBudgetPaused={piPreview?.ai_budget_paused}
                error={piParseError ?? piConfirmError}
                parsedDocumentId={piPreview?.parsed_document_id ?? null}
                aiRunId={piPreview?.ai_run_id ?? null}
              />

              <ParseReviewPane
                preview={piPreview}
                sourceFilename={piFilename}
                canonicalColumns={ADVANCE_PI_PREVIEW_COLUMNS}
                parseError={piParseError}
                confirmError={piConfirmError}
                isOffline={!online}
                isConfirming={busy}
                requireSaveMeta={false}
                onConfirm={handleConfirmAdvancePi}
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
            </section>
          ) : null}

          {/* Uploaded PO Lifecycle Rows (3.6 / 3.7 / 3104 Cancel / DM-W374 Held Advance Adjustment) */}
          <section style={CARD_STYLE} aria-label="Uploaded POs and advance settlement">
            <strong style={{ color: 'var(--text-heading)' }}>
              Uploaded POs ({pos.length})
            </strong>
            {pos.length === 0 ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                No PO requirements or uploads recorded yet.
              </span>
            ) : (
              pos.map((po) => {
                const poId = asString(po['id']);
                const statusCode = asNumber(po['status_code'], 0);
                const poType = asNumber(po['po_type_code'], 0);
                const basePaise = asNullableNumber(po['base_amount_paise']);
                const taxPaise = asNullableNumber(po['tax_paise']);
                const heldPaise = asNumber(po['held_advance_paise'], 0);
                const unadjustedFlag = po['unadjusted_advance_flag'] === true;
                const piStatusCode = asNullableNumber(po['pi_status_code']);
                const canCreditCh2Gc =
                  poType === PO_TYPE.CIVIL_AND_INTERIORS &&
                  statusCode === UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED &&
                  ch2GcCredit !== null &&
                  asNullableString(ch2GcCredit['already_linked_po_id']) === null;

                return (
                  <div
                    key={poId}
                    data-testid={`ch3-po-row-${poId}`}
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
                      <strong style={{ color: 'var(--text-heading)' }}>
                        {asString(po['po_number'], `Requested #${poId}`)} · {asString(po['po_type_alias'])}
                      </strong>
                      <span>Vendor: {asString(po['vendor_name'], 'Pending vendor')}</span>
                      <span style={{ fontWeight: 700, color: statusCode === 3104 ? 'var(--text-danger)' : 'var(--text-accent)' }}>
                        {asString(po['status_alias'])} ({statusCode})
                      </span>
                      {basePaise !== null ? (
                        <span>
                          Base {formatInrPaise(basePaise)} · Tax {formatInrPaise(taxPaise ?? 0)}
                        </span>
                      ) : null}
                      {asNullableString(po['utr_ref']) ? (
                        <span style={{ color: 'var(--text-success)' }}>
                          UTR {asString(po['utr_ref'])} ({asString(po['paid_on'])})
                        </span>
                      ) : null}
                      <Link
                        to={`/stores/${encodeURIComponent(storeId)}/ch3/pos/${encodeURIComponent(poId)}`}
                        style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
                      >
                        View PO record
                      </Link>
                    </div>

                    {/* Finance 3.7 settlement controls (`3102 -> 3103`) */}
                    {statusCode === UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED &&
                    asBoolean(perms['can_record_advance_payment']) ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', paddingLeft: 'var(--sp-3)', borderLeft: '2px solid var(--border-default)' }}>
                        {canCreditCh2Gc ? (
                          <button
                            type="button"
                            data-testid={`ch3-credit-ch2-gc-btn-${poId}`}
                            disabled={!online || busy}
                            onClick={() => void handleRecordAdvanceSettlement(po, 'credit_ch2_gc_advance')}
                            style={PRIMARY_BTN_STYLE(!online || busy)}
                          >
                            Credit Ch 2 GC paid advance ({formatInrPaise(asNumber(ch2GcCredit['paid_base_paise'], 0))} + tax{' '}
                            {formatInrPaise(asNumber(ch2GcCredit['paid_tax_paise'], 0))}, no double payment)
                          </button>
                        ) : null}

                        {asNullableString(po['advance_pi_id']) ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                            <input
                              type="text"
                              placeholder="UTR reference (9572)"
                              value={utrByPo[poId] ?? ''}
                              onChange={(e) => setUtrByPo((prev) => ({ ...prev, [poId]: e.target.value }))}
                              style={INPUT_STYLE}
                            />
                            <input
                              type="date"
                              value={paidOnByPo[poId] ?? indiaDateFromInstant(new Date())}
                              onChange={(e) => setPaidOnByPo((prev) => ({ ...prev, [poId]: e.target.value }))}
                              style={INPUT_STYLE}
                            />
                            <input
                              type="text"
                              placeholder="Paid base (Rs)"
                              value={paidBaseByPo[poId] ?? ''}
                              onChange={(e) => setPaidBaseByPo((prev) => ({ ...prev, [poId]: e.target.value }))}
                              style={{ ...INPUT_STYLE, width: '130px' }}
                            />
                            <input
                              type="text"
                              placeholder="Paid tax (Rs)"
                              value={paidTaxByPo[poId] ?? '0'}
                              onChange={(e) => setPaidTaxByPo((prev) => ({ ...prev, [poId]: e.target.value }))}
                              style={{ ...INPUT_STYLE, width: '120px' }}
                            />
                            <button
                              type="button"
                              disabled={!online || busy || (utrByPo[poId] ?? '').trim().length < 4}
                              onClick={() => void handleRecordAdvanceSettlement(po, 'utr_paid')}
                              style={PRIMARY_BTN_STYLE(!online || busy || (utrByPo[poId] ?? '').trim().length < 4)}
                            >
                              Record UTR paid (3103)
                            </button>
                          </div>
                        ) : null}

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                          <input
                            type="text"
                            placeholder="Zero-advance confirmed PO terms note (min 5 chars)"
                            value={zeroNoteByPo[poId] ?? ''}
                            onChange={(e) => setZeroNoteByPo((prev) => ({ ...prev, [poId]: e.target.value }))}
                            style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                          />
                          <button
                            type="button"
                            disabled={!online || busy || (zeroNoteByPo[poId] ?? '').trim().length < 5}
                            onClick={() => void handleRecordAdvanceSettlement(po, 'zero_advance')}
                            style={SECONDARY_BTN_STYLE(!online || busy || (zeroNoteByPo[poId] ?? '').trim().length < 5)}
                          >
                            Confirm zero advance (3103)
                          </button>
                        </div>

                        {piStatusCode === ADVANCE_PI_STATUS.UPLOADED_AWAITING_CHECK ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                            <input
                              type="text"
                              placeholder="Return PI reason (2105, min 5 chars)"
                              value={rejectPiReasonByPo[poId] ?? ''}
                              onChange={(e) =>
                                setRejectPiReasonByPo((prev) => ({ ...prev, [poId]: e.target.value }))
                              }
                              style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                            />
                            <button
                              type="button"
                              disabled={!online || busy || (rejectPiReasonByPo[poId] ?? '').trim().length < 5}
                              onClick={() => void handleRejectAdvancePi(po)}
                              style={SECONDARY_BTN_STYLE(!online || busy)}
                            >
                              Return PI (2105)
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Procurement-only Cancel PO (`3104`, `DM-W269`, `DM-W375`) */}
                    {statusCode !== UPLOADED_PO_STATUS.CANCELLED && asBoolean(perms['can_cancel_po']) ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="Cancel reason (min 5 chars, Procurement only)"
                          value={cancelReasonByPo[poId] ?? ''}
                          onChange={(e) =>
                            setCancelReasonByPo((prev) => ({ ...prev, [poId]: e.target.value }))
                          }
                          style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                        />
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="checkbox"
                            checked={cancelReplaceByPo[poId] === true}
                            onChange={(e) =>
                              setCancelReplaceByPo((prev) => ({ ...prev, [poId]: e.target.checked }))
                            }
                          />
                          Open replacement PO placeholder (3101)
                        </label>
                        <button
                          type="button"
                          data-testid={`ch3-cancel-po-btn-${poId}`}
                          disabled={!online || busy || (cancelReasonByPo[poId] ?? '').trim().length < 5}
                          onClick={() => void handleCancelPo(po)}
                          style={DANGER_BTN_STYLE(!online || busy || (cancelReasonByPo[poId] ?? '').trim().length < 5)}
                        >
                          Cancel PO (3104)
                        </button>
                      </div>
                    ) : null}

                    {/* Cancelled-PO held advance panel & Procurement-only adjustment (`DM-W374`) */}
                    {statusCode === UPLOADED_PO_STATUS.CANCELLED && heldPaise > 0 ? (
                      <div
                        data-testid={`ch3-held-advance-${poId}`}
                        style={{
                          padding: 'var(--sp-2) var(--sp-3)',
                          borderRadius: '4px',
                          border: '1px solid var(--border-accent)',
                          background: 'var(--surface-accent-soft)',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 'var(--sp-2)',
                          alignItems: 'center',
                        }}
                      >
                        <strong>
                          Held advance on cancelled PO: {formatInrPaise(heldPaise)} (
                          {unadjustedFlag ? 'Unadjusted' : 'Adjusted'})
                        </strong>
                        {unadjustedFlag && asBoolean(perms['can_mark_advance_adjusted']) ? (
                          <>
                            <input
                              type="text"
                              placeholder="Adjustment note (Procurement only, DM-W374)"
                              value={adjustNoteByPo[poId] ?? ''}
                              onChange={(e) =>
                                setAdjustNoteByPo((prev) => ({ ...prev, [poId]: e.target.value }))
                              }
                              style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                            />
                            <button
                              type="button"
                              data-testid={`ch3-mark-adjusted-btn-${poId}`}
                              disabled={!online || busy || (adjustNoteByPo[poId] ?? '').trim().length < 3}
                              onClick={() => void handleMarkAdvanceAdjusted(po)}
                              style={PRIMARY_BTN_STYLE(!online || busy || (adjustNoteByPo[poId] ?? '').trim().length < 3)}
                            >
                              Mark advance adjusted
                            </button>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </section>

          {/* Advance discrepancies (Place 28, DM-W49) */}
          <section style={CARD_STYLE} aria-label="Advance payment discrepancies">
            <strong style={{ color: 'var(--text-heading)' }}>
              Advance discrepancies ({discrepancies.length})
            </strong>
            {discrepancies.map((d) => {
              const status = asNumber(d['status_code'], 0);
              return (
                <div
                  key={asString(d['id'])}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-2)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-2)',
                    alignItems: 'center',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <span>
                    {asString(d['note'])} ({asString(d['status_alias'], String(status))})
                    {d['is_build_waiting'] === true ? ' · Build waiting' : ''}
                  </span>
                  {status === 2810 && asBoolean(perms['can_resolve_discrepancy']) ? (
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleResolveDiscrepancy(d)}
                      style={{ ...SECONDARY_BTN_STYLE(!online || busy), marginLeft: 'auto' }}
                    >
                      Resolve discrepancy (2820)
                    </button>
                  ) : null}
                </div>
              );
            })}
            {asBoolean(perms['can_raise_discrepancy']) ? (
              <form
                onSubmit={(e) => void handleRaiseDiscrepancy(e)}
                style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
              >
                <select
                  aria-label="Advance PI for discrepancy"
                  value={discPiId}
                  onChange={(e) => setDiscPiId(e.target.value)}
                  style={INPUT_STYLE}
                >
                  <option value="">Choose advance PI…</option>
                  {pos
                    .filter((p) => asNullableString(p['advance_pi_id']) !== null)
                    .map((p) => (
                      <option
                        key={asString(p['advance_pi_id'])}
                        value={asString(p['advance_pi_id'])}
                      >
                        {asString(p['po_number'], `PO #${asString(p['id'])}`)} · PI #
                        {asString(p['advance_pi_id'])}
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  placeholder="Discrepancy note (min 5 chars)"
                  value={discNote}
                  onChange={(e) => setDiscNote(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                  <input
                    type="checkbox"
                    checked={discBuildWaiting}
                    onChange={(e) => setDiscBuildWaiting(e.target.checked)}
                  />
                  Build is waiting
                </label>
                <button
                  type="submit"
                  disabled={!online || busy || !discPiId || discNote.trim().length < 5}
                  style={SECONDARY_BTN_STYLE(!online || busy || !discPiId || discNote.trim().length < 5)}
                >
                  Raise discrepancy (2810)
                </button>
              </form>
            ) : null}
          </section>
        </>
      )}
    </Ch3ScreenFrame>
  );
}
