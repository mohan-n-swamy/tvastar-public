// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 3 Screen 1: `s_ch3_estimate` — BOQ Pricing & Capex Approval (`3.1`, `3.B`, `3.2`, `3.3`, `3.4`).
// Mounts compiled `Ch3Estimate` (phone) and `Ch3EstimateDesk` (desktop) boards from `../../generated/ch3/`.
// Wires:
// - Rate-card pre-match (`POST /stores/:storeId/boq/price`), PM rate overrides (`DM-W78`, `DM-W138`),
// - Priced BOQ `.xlsx`/`.xls`/`.csv` upload (`9318`) + `3.B` No-RC vendor quote upload (`9345`) via
//   `ParseReviewPane` (dynamic `extra_fields_json` columns `DM-W458`) + `AiPausedBanner` (`DM-W436`),
// - Fixed-rate outside-BOQ packages (`3.2`, zero `9112` Design PO `DM-W432`, never `9311` global master),
// - Capex submit/resubmit (`3.3`) and CPO (< Rs 12L) / CEO (>= Rs 12L) decision (`3.4`, zero auto-POs `DM-W428`,
//   waits on OOO `DM-W213`, revision replies with zero ticks `DM-W32`, optional PH direction `G-ch3-04`),
// - Read-only past item price history (`GET /api/v1/ch3/price-history`, `DM-W177`, zero averages `DM-W343`),
// - Server-enforced `proc_head` exceptions-only scope (`DM-W425`) and `DM-W307` commercial redaction.

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CAPTURE_SOURCE,
  STORE_ESTIMATE_STATUS,
  type BigIntId,
} from '@tvastar/core';
import {
  Ch3Estimate,
  Ch3EstimateDesk,
  Ch3EstimateDeskFixtureProps,
  Ch3EstimateFixtureProps,
} from '../../generated/ch3';
import {
  apiGet,
  apiGetList,
  apiPatch,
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
  DEFAULT_CAPEX_CEO_THRESHOLD_PAISE,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  asArray,
  unwrapList,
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

const BOQ_PARSE_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'line_no', label: '#' },
  { key: 'item_code', label: 'Item code' },
  { key: 'title', label: 'Item / Description' },
  { key: 'unit', label: 'Unit' },
  { key: 'quantity', label: 'Qty' },
  { key: 'effective_rate_paise', label: 'Rate (paise)' },
  { key: 'tax_bp', label: 'Tax (bp)' },
];

const NO_RC_QUOTE_COLUMNS: readonly ParseReviewColumnDef[] = [
  { key: 'item_code', label: 'Item code' },
  { key: 'description', label: 'Description' },
  { key: 'unit', label: 'Unit' },
  { key: 'effective_rate_paise', label: 'Quoted rate (paise)' },
  { key: 'tax_bp', label: 'Tax (bp)' },
];

export function Ch3EstimateRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Priced BOQ / Fixed-package upload state (`9318`)
  const [boqUploadMode, setBoqUploadMode] = React.useState<'priced_ch3' | 'fixed_packages_ch3'>(
    'priced_ch3',
  );
  const [boqPreview, setBoqPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [boqFilename, setBoqFilename] = React.useState('');
  const [boqParseError, setBoqParseError] = React.useState<unknown>(null);
  const [boqConfirmError, setBoqConfirmError] = React.useState<unknown>(null);

  // 3.B No-RC Quote upload state (`9345` / `9318`)
  const [noRcPreview, setNoRcPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [noRcFilename, setNoRcFilename] = React.useState('');
  const [noRcParseError, setNoRcParseError] = React.useState<unknown>(null);
  const [noRcConfirmError, setNoRcConfirmError] = React.useState<unknown>(null);
  const [noRcExceptionNote, setNoRcExceptionNote] = React.useState('');
  const [noRcRatesByLine, setNoRcRatesByLine] = React.useState<Record<string, string>>({});
  const [noRcTaxBpByLine, setNoRcTaxBpByLine] = React.useState<Record<string, string>>({});

  // PM rate override drafts (preserved on network retry per 23-ch3.md §3.3)
  const [overrideRateByLine, setOverrideRateByLine] = React.useState<Record<string, string>>({});
  const [overrideReasonByLine, setOverrideReasonByLine] = React.useState<Record<string, string>>({});

  // 3.2 Fixed-rate package form
  const [pkgPoTypeCode, setPkgPoTypeCode] = React.useState<string>('9113');
  const [pkgLabel, setPkgLabel] = React.useState('');
  const [pkgBaseRupees, setPkgBaseRupees] = React.useState('');
  const [pkgTaxRupees, setPkgTaxRupees] = React.useState('0');
  const [pkgNote, setPkgNote] = React.useState('');

  // 3.3 / 3.4 Submit, Approve, Return, Reject, Revision Replies, PH Direction
  const [submitNote, setSubmitNote] = React.useState('');
  const [approvalNote, setApprovalNote] = React.useState('');
  const [returnPartRef, setReturnPartRef] = React.useState('');
  const [returnPointText, setReturnPointText] = React.useState('');
  const [rejectReason, setRejectReason] = React.useState('');
  const [replyByPointId, setReplyByPointId] = React.useState<Record<string, string>>({});
  const [phDirectionNote, setPhDirectionNote] = React.useState('');

  // Read 2: Past item price history (`DM-W177`, zero averages `DM-W343`)
  const [historyItemCode, setHistoryItemCode] = React.useState<string | null>(null);
  const [historyRows, setHistoryRows] = React.useState<readonly Record<string, unknown>[]>([]);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = React.useState(false);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch3/estimate`,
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
      tables: [
        'store_boq_line',
        'store_boq_line_commercial',
        'store_estimate',
        'store_estimate_package',
        'approval_cycle',
        'approval_turn',
        'revision_point',
        'parsed_document',
        'store',
      ],
    });
  }, [storeId, reload]);

  const store = asRecord(data?.['store']);
  const boqPreviewSummary = asRecord(data?.['boq_preview']);
  const estimate = asRecord(data?.['estimate']);
  const boqLines = asArray<Record<string, unknown>>(data?.['boq_lines']);
  const fixedPackages = asArray<Record<string, unknown>>(data?.['fixed_packages']);
  const packageRollups = asArray<Record<string, unknown>>(data?.['package_rollups']);
  const revisionHistory = asArray<Record<string, unknown>>(data?.['revision_history']);
  const pendingParses = asArray<Record<string, unknown>>(data?.['pending_parses']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const isCommercialDenied =
    isApiClientError(error) &&
    (error.code === 'FORBIDDEN_COMMERCIAL' || error.code === 'FORBIDDEN_ROLE');
  const isCrossStoreError =
    (isApiClientError(boqParseError) && boqParseError.code === 'CROSS_STORE_WORKBOOK') ||
    (isApiClientError(noRcParseError) && noRcParseError.code === 'CROSS_STORE_WORKBOOK');
  const crossStoreDetails =
    isApiClientError(boqParseError) && boqParseError.code === 'CROSS_STORE_WORKBOOK'
      ? boqParseError.details?.cross_store
      : isApiClientError(noRcParseError) && noRcParseError.code === 'CROSS_STORE_WORKBOOK'
        ? noRcParseError.details?.cross_store
        : undefined;
  const isVersionConflict = isApiClientError(error) && error.code === 'VERSION_CONFLICT';

  const frozen = isStoreFrozen(data);
  const designReadyDate = asNullableString(store?.['design_ready_date']);
  const startedFromSqft = asNullableNumber(store?.['started_from_sqft']);
  const viewScope = asString(data?.['view_scope'], 'full');
  const capexCeoThresholdPaise = asNumber(
    data?.['capex_ceo_threshold_paise'],
    DEFAULT_CAPEX_CEO_THRESHOLD_PAISE,
  );

  const estimateId = asNullableString(estimate?.['id']);
  const estimateStatusCode = asNumber(estimate?.['status_code'], 0);
  const estimateVersion = asNullableNumber(estimate?.['version']);
  const approverOooUntil = asNullableString(estimate?.['approver_ooo_until']);
  const unpricedNoRcCount = asNumber(boqPreviewSummary?.['unpriced_no_rc_count'], 0);
  const expiredRcCount = asNumber(boqPreviewSummary?.['expired_rc_line_count'], 0);
  const noRcLines = boqLines.filter((l) => l['is_no_rc'] === true);
  const boqExtraCols = React.useMemo(() => collectCh3ExtraColumns(boqLines), [boqLines]);

  const waitingFor2G = data !== null && designReadyDate === null;
  const boardState = deriveBoardState(
    online,
    error,
    waitingFor2G || (boqLines.length === 0 && !estimate),
  );

  // Action 3.1: Pre-match BOQ against active rate cards
  const handleMatchRateCards = async (): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/boq/price`,
        {
          expected_estimate_version: estimateVersion ?? undefined,
          preserve_pm_overrides: true,
        },
      );
      const noRc = asNumber(res.data['no_rc_count'], 0);
      const matched = asNumber(res.data['matched_count'], 0);
      setActionMsg(
        noRc > 0
          ? `Matched ${matched} BOQ lines. ${noRc} No-RC item(s) routed to Procurement (3.B, 2-day window).`
          : `Matched ${matched} BOQ lines. All lines priced and draft estimate opened (3001).`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.2 & 3.5(a): Upload Priced BOQ or Fixed-Package spreadsheet (`9318`)
  const handleUploadBoqSheet = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setBoqParseError(null);
    setBoqConfirmError(null);
    setBoqFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: CH3_DOC_KIND.STORE_BOQ_EXCEL,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        {
          parse: {
            document_kind_code: CH3_DOC_KIND.STORE_BOQ_EXCEL,
            boq_stage: boqUploadMode,
          } as Record<string, unknown> as { document_kind_code: number },
        },
      );
      setBoqPreview(coerceCh3ParsedPreview(done.parsed_document, done.file_id, CH3_DOC_KIND.STORE_BOQ_EXCEL));
      setActionMsg(`Uploaded ${file.name}. Review parsed columns (including extra columns) and confirm in 1 tap.`);
    } catch (err) {
      setBoqParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmBoqSheet = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    setBoqConfirmError(null);
    try {
      await confirmParsedDocument(payload.parsed_document_id, {
        expected_version: payload.expected_version,
        store_id: storeId,
        expected_estimate_version: estimateVersion ?? undefined,
        preserve_pm_overrides: true,
        import_outside_boq_packages: boqUploadMode === 'fixed_packages_ch3',
        manual_rows: payload.manual_rows,
        extra_columns: payload.extra_columns,
      });
      setBoqPreview(null);
      setActionMsg(
        boqUploadMode === 'fixed_packages_ch3'
          ? 'Fixed-rate outside-BOQ packages confirmed (3.2).'
          : 'Priced BOQ confirmed (8730) and totals recomputed in integer paise.',
      );
      reload();
    } catch (err) {
      setBoqConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.3: Override single matched BOQ line rate (`DM-W78`, `DM-W138`)
  const handleOverrideLineRate = async (line: Record<string, unknown>): Promise<void> => {
    const lineId = asString(line['id']);
    const ratePaise = parseRupeesInputToPaise(overrideRateByLine[lineId] ?? '');
    const reason = (overrideReasonByLine[lineId] ?? '').trim();
    if (!online || !storeId || !lineId || ratePaise === null || ratePaise < 0 || reason.length < 5) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPatch(
        `/stores/${encodeURIComponent(storeId)}/boq-lines/${encodeURIComponent(lineId)}/rate`,
        {
          expected_version: asNumber(line['commercial_version'], 0),
          expected_estimate_version: estimateVersion ?? undefined,
          effective_rate_paise: ratePaise,
          tax_bp: asNullableNumber(line['tax_bp']) ?? undefined,
          override_reason: reason,
        },
      );
      setOverrideRateByLine((prev) => ({ ...prev, [lineId]: '' }));
      setOverrideReasonByLine((prev) => ({ ...prev, [lineId]: '' }));
      setActionMsg(`Updated PM override rate on line #${asNumber(line['line_no'], 0)}.`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.4: 3.B Procurement No-RC quote upload (`9345`) + 1-tap confirm (`DM-W429`, `DM-W436`, `DM-W458`)
  const handleUploadNoRcQuote = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    setNoRcParseError(null);
    setNoRcConfirmError(null);
    setNoRcFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: CH3_DOC_KIND.NO_RC_QUOTE,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        { parse: { document_kind_code: CH3_DOC_KIND.NO_RC_QUOTE } },
      );
      const coerced = coerceCh3ParsedPreview(done.parsed_document, done.file_id, CH3_DOC_KIND.NO_RC_QUOTE);
      setNoRcPreview(coerced);
      setActionMsg(`Uploaded No-RC vendor quote ${file.name}. Review parsed rates and confirm in 1 tap.`);
    } catch (err) {
      setNoRcParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmNoRcQuote = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || !storeId) return;
    setBusy(true);
    setNoRcConfirmError(null);
    try {
      const previewRows = noRcPreview?.rows ?? [];
      const items = noRcLines
        .map((line) => {
          const lineId = asString(line['id']);
          const itemCode = asString(line['item_code']);
          const matchedParsed = previewRows.find(
            (r) =>
              asString((r as Record<string, unknown>)['line_id']) === lineId ||
              (itemCode.length > 0 &&
                asString((r as Record<string, unknown>)['item_code']).toLowerCase() ===
                  itemCode.toLowerCase()),
          ) as Record<string, unknown> | undefined;
          const typedRatePaise = parseRupeesInputToPaise(noRcRatesByLine[lineId] ?? '');
          const parsedRatePaise = asNullableNumber(
            matchedParsed?.['effective_rate_paise'] ?? matchedParsed?.['rate_paise'],
          );
          const effectiveRatePaise = typedRatePaise ?? parsedRatePaise;
          if (effectiveRatePaise === null || effectiveRatePaise <= 0) return null;
          const taxBp =
            Number.parseInt(noRcTaxBpByLine[lineId] ?? '', 10) ||
            asNumber(matchedParsed?.['tax_bp'], asNumber(line['tax_bp'], 1800));
          const rowExtras = asRecord(
            matchedParsed?.['extra_fields_json'] ?? matchedParsed?.['extra_fields'],
          );
          return {
            line_id: lineId,
            expected_line_version: asNumber(line['version'], 1),
            effective_rate_paise: effectiveRatePaise,
            tax_bp: taxBp,
            extra_fields_json: rowExtras ?? undefined,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      await confirmParsedDocument(payload.parsed_document_id, {
        expected_version: payload.expected_version,
        store_id: storeId,
        expected_estimate_version: estimateVersion ?? undefined,
        items,
        exception_note: noRcExceptionNote.trim() || undefined,
        manual_rows: payload.manual_rows,
        extra_columns: payload.extra_columns,
      });
      setNoRcPreview(null);
      setNoRcExceptionNote('');
      setActionMsg('Confirmed 3.B No-RC quote rates (8730). Totals recomputed in deterministic paise.');
      reload();
    } catch (err) {
      setNoRcConfirmError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.5(b): Add fixed-rate outside-BOQ package (`3.2`, active 91xx only — zero `9112`)
  const handleAddFixedPackage = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const basePaise = parseRupeesInputToPaise(pkgBaseRupees);
    const taxPaise = parseRupeesInputToPaise(pkgTaxRupees || '0');
    const poTypeCode = Number.parseInt(pkgPoTypeCode, 10);
    if (
      !online ||
      !storeId ||
      !estimateId ||
      estimateVersion === null ||
      !pkgLabel.trim() ||
      basePaise === null ||
      taxPaise === null ||
      poTypeCode === 9112
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/estimates/${encodeURIComponent(estimateId)}/fixed-packages`,
        {
          expected_estimate_version: estimateVersion,
          packages: [
            {
              po_type_code: poTypeCode,
              package_label: pkgLabel.trim(),
              base_amount_paise: basePaise,
              tax_paise: taxPaise,
              active: true,
              note: pkgNote.trim() || null,
            },
          ],
        },
      );
      setPkgLabel('');
      setPkgBaseRupees('');
      setPkgTaxRupees('0');
      setPkgNote('');
      setActionMsg('Fixed-rate outside-BOQ package saved (3.2).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivateFixedPackage = async (pkg: Record<string, unknown>): Promise<void> => {
    const pkgId = asString(pkg['id']);
    if (!online || !storeId || !estimateId || estimateVersion === null || !pkgId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/estimates/${encodeURIComponent(estimateId)}/fixed-packages`,
        {
          expected_estimate_version: estimateVersion,
          packages: [
            {
              id: pkgId,
              po_type_code: asNumber(pkg['po_type_code'], 9113),
              package_label: asString(pkg['package_label'], 'Package'),
              base_amount_paise: asNumber(pkg['base_amount_paise'], 0),
              tax_paise: asNumber(pkg['tax_paise'], 0),
              active: false,
            },
          ],
        },
      );
      setActionMsg('Removed fixed package from current estimate draft (soft-deactivated, E17).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.6: Submit (`3002`), Approve (`3003`, 0 auto-POs), Return (`3004`), Reject (`3005`)
  const handleEstimateTransition = async (
    toCode: 3002 | 3003 | 3004 | 3005,
  ): Promise<void> => {
    if (!online || !storeId || !estimateId || estimateVersion === null) return;
    if ((toCode === 3002 || toCode === 3003) && frozen) return;
    if (toCode === 3004 && returnPointText.trim().length < 5) return;
    if (toCode === 3005 && rejectReason.trim().length < 10) return;

    setBusy(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        to_code: toCode,
        expected_version: estimateVersion,
      };
      if (toCode === 3002) {
        body['payload'] = submitNote.trim() ? { submit_note: submitNote.trim() } : {};
      } else if (toCode === 3003) {
        body['payload'] = approvalNote.trim() ? { approval_note: approvalNote.trim() } : {};
      } else if (toCode === 3004) {
        body['payload'] = {
          revision_points: [
            {
              point_text: returnPointText.trim(),
              part_ref: returnPartRef.trim() || undefined,
            },
          ],
        };
      } else {
        body['reason'] = rejectReason.trim();
        body['payload'] = {};
      }

      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/estimates/${encodeURIComponent(estimateId)}/transitions`,
        body,
      );
      setSubmitNote('');
      setApprovalNote('');
      setReturnPointText('');
      setReturnPartRef('');
      setRejectReason('');
      setActionMsg(
        toCode === 3002
          ? 'Estimate submitted for capex approval (3002).'
          : toCode === 3003
            ? 'Capex approved (3003). Zero POs were auto-generated (DM-W428); PM passes requirements on Procurement tracker next (3.5).'
            : toCode === 3004
              ? 'Estimate returned for revision (3004) with revision point logged.'
              : 'Estimate rejected (3005) with written justification.',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.7: Reply to revision point (`DM-W32`, zero completion checkboxes)
  const handleReplyRevisionPoint = async (pointId: BigIntId): Promise<void> => {
    const replyText = (replyByPointId[pointId] ?? '').trim();
    if (!online || !storeId || !estimateId || estimateVersion === null || replyText.length < 2) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/estimates/${encodeURIComponent(estimateId)}/revision-replies`,
        {
          expected_estimate_version: estimateVersion,
          replies: [{ revision_point_id: pointId, reply_text: replyText }],
        },
      );
      setReplyByPointId((prev) => ({ ...prev, [pointId]: '' }));
      setActionMsg('Saved revision reply (9941).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Action 3.8: Project Head direction after 2 returns (`Proposal` `G-ch3-04`, zero capex authority)
  const handleRecordPhDirection = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !estimateId || estimateVersion === null || phDirectionNote.trim().length < 5) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/estimates/${encodeURIComponent(estimateId)}/proj-head-direction`,
        {
          expected_estimate_version: estimateVersion,
          direction_note: phDirectionNote.trim(),
        },
      );
      setPhDirectionNote('');
      setActionMsg('Project Head direction note recorded.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Read 2: Past item price history (`DM-W177`, zero averages `DM-W343`)
  const handleLoadPriceHistory = async (itemCode: string): Promise<void> => {
    if (!itemCode.trim()) return;
    setHistoryItemCode(itemCode);
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await apiGetList<Record<string, unknown>>('/ch3/price-history', {
        item_code: itemCode,
        limit: 20,
      });
      setHistoryRows(unwrapList<Record<string, unknown>>(res.data));
    } catch (err) {
      setHistoryRows([]);
      setHistoryError(
        isApiClientError(err) ? err.message : 'Could not load past item price history.',
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const historyExtraCols = React.useMemo(() => collectCh3ExtraColumns(historyRows), [historyRows]);

  const canSubmit =
    online &&
    !busy &&
    !frozen &&
    asBoolean(perms['can_submit_estimate']) &&
    estimateId !== null &&
    unpricedNoRcCount === 0 &&
    (estimateStatusCode === STORE_ESTIMATE_STATUS.DRAFT ||
      estimateStatusCode === STORE_ESTIMATE_STATUS.RETURNED);

  const canDecide =
    online &&
    !busy &&
    !frozen &&
    asBoolean(perms['can_decide_capex']) &&
    estimateId !== null &&
    estimateStatusCode === STORE_ESTIMATE_STATUS.SUBMITTED;

  return (
    <Ch3ScreenFrame
      screenId="s_ch3_estimate"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="BOQ pricing, No-RC quote confirm, and capex approval"
      stageData={data}
      isFrozen={frozen}
      frozenDetailText="Pricing edits (3.1, 3.B, 3.2) stay editable, while Submit (3.3) and Approve capex (3.4) stay disabled until the blocker clears."
      board={
        isCommercialDenied ? (
          <div data-testid="ch3-estimate-redacted-board" />
        ) : isDesktop ? (
          <Ch3EstimateDesk {...Ch3EstimateDeskFixtureProps} state={boardState} />
        ) : (
          <Ch3Estimate {...Ch3EstimateFixtureProps} state={boardState} />
        )
      }
    >
      {isCommercialDenied ? (
        <section role="alert" data-testid="ch3-estimate-commercial-denied" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Commercial access required (DM-W307).
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Only permitted commercial roles can read BOQ pricing and capex estimates. View
            non-commercial PO status on{' '}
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
          {waitingFor2G ? (
            <section role="status" data-testid="ch3-estimate-pre-2g" style={CARD_STYLE}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Waiting for Design Pack acceptance (2.G). Unpriced BOQ enters pricing once PM
                accepts the pack.
              </strong>
              <Link
                to={`/stores/${encodeURIComponent(storeId)}/ch2/pack/review`}
                style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
              >
                Open Design Pack Review (2.G)
              </Link>
            </section>
          ) : null}

          {/* Header context badges: template origin (DM-W301), proc_head filter (DM-W425), capex threshold (9714), OOO wait (DM-W213) */}
          <section style={CARD_STYLE} aria-label="Estimate summary and capex routing">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
                {asString(store?.['name'], 'Store')} ({asString(store?.['store_code'], asString(store?.['property_ref'], storeId))})
              </strong>
              {startedFromSqft !== null ? (
                <span
                  data-testid="ch3-template-badge"
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 'var(--ft-2)',
                    color: 'var(--text-heading)',
                  }}
                >
                  Started from {startedFromSqft} sq ft template
                </span>
              ) : null}
              {viewScope === 'proc_head_exceptions_only' ? (
                <span
                  data-testid="ch3-proc-head-scope-badge"
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-accent)',
                    background: 'var(--surface-accent-soft)',
                    fontSize: 'var(--ft-2)',
                    fontWeight: 700,
                    color: 'var(--text-heading)',
                  }}
                >
                  Procurement exceptions &amp; flags only (DM-W425)
                </span>
              ) : null}
              <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                Capex CEO threshold (9714): {formatInrPaise(capexCeoThresholdPaise)} pre-tax · Zero auto-POs (DM-W428)
              </span>
            </div>

            {approverOooUntil ? (
              <div
                role="status"
                data-testid="ch3-capex-ooo-wait"
                style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)', fontWeight: 700 }}
              >
                Waiting for {asString(estimate?.['approver_role_alias'], 'Approver')} (away until{' '}
                {approverOooUntil}) — capex approval never routes on OOO (DM-W213).
              </div>
            ) : null}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 'var(--sp-3)',
                fontSize: 'var(--ft-2)',
              }}
            >
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Estimate status</div>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {estimate
                    ? `v${asNumber(estimate['version_no'], 1)} · ${asString(estimate['status_alias'])} (${estimateStatusCode})`
                    : 'Not opened (clears when No-RC = 0)'}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>BOQ pre-tax / Tax (E3)</div>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {formatInrPaise(
                    asNumber(estimate?.['boq_total_paise'] ?? boqPreviewSummary?.['boq_total_paise'], 0),
                  )}{' '}
                  + tax{' '}
                  {formatInrPaise(
                    asNumber(estimate?.['tax_paise'] ?? boqPreviewSummary?.['boq_tax_paise'], 0),
                  )}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Outside-BOQ fixed packages</div>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {formatInrPaise(asNumber(estimate?.['outside_boq_total_paise'], 0))}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Grand total (pre-tax) &amp; approver</div>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {formatInrPaise(asNumber(estimate?.['grand_total_paise'] ?? boqPreviewSummary?.['boq_total_paise'], 0))}
                  {estimate ? ` · ${asString(estimate['approver_role_alias'])} (${asNumber(estimate['approver_role_code'], 0)})` : ''}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>No-RC / Expired RC</div>
                <strong
                  style={{
                    color: unpricedNoRcCount > 0 ? 'var(--text-danger)' : 'var(--text-success)',
                  }}
                >
                  {unpricedNoRcCount} No-RC · {expiredRcCount} soft-expired RC
                </strong>
              </div>
            </div>
          </section>

          {isCrossStoreError ? (
            <div
              role="alert"
              data-testid="ch3-cross-store-alert"
              style={{
                border: '1px solid var(--text-danger)',
                background: 'var(--surface-danger-soft)',
                borderRadius: 'var(--r-sm, 6px)',
                padding: 'var(--sp-4)',
                fontSize: 'var(--ft-3)',
                color: 'var(--text-heading)',
              }}
            >
              <strong>Wrong-store workbook rejected (DM-W300).</strong>{' '}
              {crossStoreDetails
                ? `Sheet "${crossStoreDetails.sheet_name}" names "${crossStoreDetails.found_store_label}" instead of "${crossStoreDetails.expected_store_label}". Zero BOQ rows were changed.`
                : 'A worksheet tab named another store; upload was discarded.'}
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              data-testid="ch3-estimate-error"
              style={{
                ...CARD_STYLE,
                borderColor: 'var(--text-danger)',
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
                {isApiClientError(error) ? error.message : 'Could not load BOQ estimate.'}
                {isVersionConflict && error.details?.conflict?.updated_by_name
                  ? ` Changed by ${error.details.conflict.updated_by_name}.`
                  : ''}
              </span>
              <button
                type="button"
                onClick={reload}
                style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}
              >
                {isVersionConflict ? 'Reload latest' : 'Retry'}
              </button>
            </div>
          ) : null}

          {actionMsg ? (
            <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
              {actionMsg}
            </div>
          ) : null}

          {/* Pending staged parses (e.g. async Job 14 Haiku 9820/9858 layout fallback) */}
          {pendingParses.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Pending staged spreadsheet or quote parses">
              <strong style={{ color: 'var(--text-heading)' }}>
                Pending parsed uploads ({pendingParses.length})
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                {pendingParses.map((pd) => {
                  const docId = asString(pd['id']);
                  const docKind = asNumber(pd['document_kind_code'], 9318);
                  return (
                    <button
                      key={docId}
                      type="button"
                      disabled={!online || busy}
                      onClick={() => {
                        void fetchParsedDocument(docId)
                          .then((loaded) => {
                            if (docKind === CH3_DOC_KIND.NO_RC_QUOTE) {
                              setNoRcPreview(loaded);
                            } else {
                              setBoqPreview(loaded);
                            }
                          })
                          .catch((err: unknown) => {
                            if (docKind === CH3_DOC_KIND.NO_RC_QUOTE) setNoRcParseError(err);
                            else setBoqParseError(err);
                          });
                      }}
                      style={SECONDARY_BTN_STYLE(!online || busy)}
                    >
                      Open parse #{docId} ({asString(pd['document_kind_alias'], String(docKind))} ·{' '}
                      {asString(pd['status_alias'])})
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* 3.1 PM Rate-Card Pre-Match & Priced BOQ / Fixed-Package Spreadsheet Upload (`9318`) */}
          {!waitingFor2G && asBoolean(perms['can_price_boq']) ? (
            <section style={CARD_STYLE} aria-label="Step 3.1 BOQ rate-card pre-match and spreadsheet upload">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  3.1 Match against city rate cards or upload priced BOQ (9318)
                </strong>
                <button
                  type="button"
                  data-testid="ch3-match-rate-cards-btn"
                  disabled={!online || busy}
                  onClick={() => void handleMatchRateCards()}
                  style={{ ...PRIMARY_BTN_STYLE(!online || busy), marginLeft: 'auto' }}
                >
                  Match against rate cards
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <select
                  aria-label="Spreadsheet upload type"
                  value={boqUploadMode}
                  onChange={(e) =>
                    setBoqUploadMode(e.target.value as 'priced_ch3' | 'fixed_packages_ch3')
                  }
                  style={INPUT_STYLE}
                >
                  <option value="priced_ch3">Priced BOQ Excel / CSV (3.1, 9318)</option>
                  <option value="fixed_packages_ch3">Fixed-rate packages sheet (3.2, 9318)</option>
                </select>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  disabled={!online || busy}
                  onChange={(e) => void handleUploadBoqSheet(e)}
                  aria-label="Upload priced BOQ or fixed-package spreadsheet"
                />
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  Deterministic Excel first (9810), Haiku layout fallback (9820/9858) if headers differ; extra columns preserved automatically (DM-W458).
                </span>
              </div>
              <AiPausedBanner
                aiBudgetPaused={boqPreview?.ai_budget_paused}
                error={boqParseError ?? boqConfirmError}
                parsedDocumentId={boqPreview?.parsed_document_id ?? null}
                aiRunId={boqPreview?.ai_run_id ?? null}
              />
              {boqPreview || boqParseError || boqConfirmError ? (
                <ParseReviewPane
                  preview={boqPreview}
                  sourceFilename={boqFilename}
                  canonicalColumns={BOQ_PARSE_COLUMNS}
                  parseError={boqParseError}
                  confirmError={boqConfirmError}
                  isOffline={!online}
                  isConfirming={busy}
                  requireSaveMeta={false}
                  onConfirm={handleConfirmBoqSheet}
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
              ) : null}
            </section>
          ) : null}

          {/* 3.B Procurement No-RC Vendor Quote Upload & Confirm (`9345`, ParseReviewPane + AiPausedBanner DM-W436 + DM-W458) */}
          {!waitingFor2G && (asBoolean(perms['can_price_no_rc']) || noRcLines.length > 0) ? (
            <section
              style={CARD_STYLE}
              data-testid="ch3-no-rc-section"
              aria-label="Step 3.B Procurement No-RC vendor quote upload and confirm"
            >
              <strong style={{ color: 'var(--text-heading)' }}>
                3.B No-RC item quotes ({noRcLines.length} open — 2-day Procurement window, DM-W429/DM-W430)
              </strong>
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                Upload vendor quote sheet (.xlsx, .xls, .csv, PDF, or image) and confirm parsed
                rates in 1 tap. Extra spreadsheet columns persist in extra_fields_json (DM-W458).
              </span>

              <AiPausedBanner
                aiBudgetPaused={noRcPreview?.ai_budget_paused}
                error={noRcParseError ?? noRcConfirmError}
                parsedDocumentId={noRcPreview?.parsed_document_id ?? null}
                aiRunId={noRcPreview?.ai_run_id ?? null}
              />

              {asBoolean(perms['can_price_no_rc']) ? (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv,.pdf,image/*"
                      disabled={!online || busy}
                      onChange={(e) => void handleUploadNoRcQuote(e)}
                      aria-label="Upload No-RC vendor quote sheet"
                    />
                    <input
                      type="text"
                      placeholder="Optional No-RC price justification note (9875)"
                      value={noRcExceptionNote}
                      onChange={(e) => setNoRcExceptionNote(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                    />
                  </div>

                  {noRcLines.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                      {noRcLines.map((line) => {
                        const lineId = asString(line['id']);
                        return (
                          <div
                            key={lineId}
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 'var(--sp-2)',
                              alignItems: 'center',
                              borderTop: '1px solid var(--border-subtle)',
                              paddingTop: 'var(--sp-2)',
                              fontSize: 'var(--ft-2)',
                            }}
                          >
                            <strong style={{ color: 'var(--text-heading)' }}>
                              {asString(line['item_code'], `#${asNumber(line['line_no'], 0)}`)}
                            </strong>
                            <span>
                              {asString(line['title'])} ({asString(line['quantity'])} {asString(line['unit'])})
                            </span>
                            <input
                              type="text"
                              placeholder="Rate in Rs (optional cell override)"
                              value={noRcRatesByLine[lineId] ?? ''}
                              onChange={(e) =>
                                setNoRcRatesByLine((prev) => ({ ...prev, [lineId]: e.target.value }))
                              }
                              style={{ ...INPUT_STYLE, width: '170px', marginLeft: 'auto' }}
                            />
                            <input
                              type="text"
                              placeholder="Tax bp (1800)"
                              value={noRcTaxBpByLine[lineId] ?? '1800'}
                              onChange={(e) =>
                                setNoRcTaxBpByLine((prev) => ({ ...prev, [lineId]: e.target.value }))
                              }
                              style={{ ...INPUT_STYLE, width: '100px' }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  <ParseReviewPane
                    preview={noRcPreview}
                    sourceFilename={noRcFilename}
                    canonicalColumns={NO_RC_QUOTE_COLUMNS}
                    parseError={noRcParseError}
                    confirmError={noRcConfirmError}
                    isOffline={!online}
                    isConfirming={busy}
                    requireSaveMeta={false}
                    onConfirm={handleConfirmNoRcQuote}
                    onRetryParse={
                      noRcPreview
                        ? () => {
                            void fetchParsedDocument(noRcPreview.parsed_document_id)
                              .then(setNoRcPreview)
                              .catch(setNoRcParseError);
                          }
                        : undefined
                    }
                  />
                </>
              ) : null}
            </section>
          ) : null}

          {/* Priced BOQ Lines Table with dynamic extra_fields_json columns (DM-W458) + PM override (DM-W78) + Price History (DM-W177) */}
          <section style={CARD_STYLE} aria-label="Store BOQ lines with pricing and extra columns">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                BOQ lines ({boqLines.length})
              </strong>
              {boqExtraCols.length > 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                  Extra spreadsheet columns ({boqExtraCols.length}): {boqExtraCols.join(', ')}
                </span>
              ) : null}
            </div>

            {boqLines.length === 0 ? (
              <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                No BOQ lines loaded yet.
              </p>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
                <table
                  data-testid="ch3-estimate-boq-table"
                  style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}
                >
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)' }}>
                      <th style={{ padding: '8px' }}>#</th>
                      <th style={{ padding: '8px' }}>Item / Spec</th>
                      <th style={{ padding: '8px' }}>Package / PO type</th>
                      <th style={{ padding: '8px' }}>Qty / Unit</th>
                      <th style={{ padding: '8px' }}>Rate &amp; status</th>
                      <th style={{ padding: '8px' }}>Base / Tax (E3)</th>
                      {boqExtraCols.map((col) => (
                        <th key={col} data-extra-column={col} style={{ padding: '8px', color: 'var(--text-accent)' }}>
                          {col} (extra)
                        </th>
                      ))}
                      <th style={{ padding: '8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {boqLines.map((line, idx) => {
                      const lineId = asString(line['id'], String(idx));
                      const itemCode = asNullableString(line['item_code']);
                      const isNoRc = line['is_no_rc'] === true;
                      const expiredOn = asNullableString(line['rate_expired_on']);
                      const overridden = line['rate_overridden'] === true;
                      const effectiveRate = asNullableNumber(line['effective_rate_paise']);
                      const lineAmount = asNullableNumber(line['line_amount_paise']);
                      const lineTax = asNullableNumber(line['line_tax_paise']);
                      const extras = asRecord(line['extra_fields_json']) ?? {};
                      const canOverrideThis =
                        asBoolean(perms['can_override_rate']) && !isNoRc && online && !busy;

                      return (
                        <tr key={lineId} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                            {asNumber(line['line_no'], idx + 1)}
                          </td>
                          <td style={{ padding: '8px' }}>
                            <div style={{ color: 'var(--text-heading)', fontWeight: 600 }}>
                              {itemCode ? `${itemCode} — ` : ''}
                              {asString(line['title'], '—')}
                            </div>
                            {asNullableString(line['specification']) ? (
                              <div style={{ color: 'var(--text-muted)' }}>{asString(line['specification'])}</div>
                            ) : null}
                          </td>
                          <td style={{ padding: '8px' }}>
                            <div>{asString(line['package_alias'], String(asNumber(line['package_code'], 0)))}</div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              {asString(line['po_type_alias'], String(asNumber(line['po_type_code'], 0)))}
                            </div>
                          </td>
                          <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                            {asString(line['quantity'], '—')} {asString(line['unit'])}
                          </td>
                          <td style={{ padding: '8px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                              {effectiveRate !== null ? formatInrPaise(effectiveRate) : 'Unpriced'}
                            </div>
                            {isNoRc ? (
                              <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>
                                No RC (3.B)
                              </span>
                            ) : null}
                            {expiredOn ? (
                              <div style={{ color: 'var(--text-accent)' }}>
                                Rate card ran out on {expiredOn} (DM-W335)
                              </div>
                            ) : null}
                            {overridden ? (
                              <div style={{ color: 'var(--text-muted)' }}>
                                PM override: {asString(line['override_reason'])}
                              </div>
                            ) : null}
                          </td>
                          <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                            <div>{lineAmount !== null ? formatInrPaise(lineAmount) : '—'}</div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              Tax: {lineTax !== null ? formatInrPaise(lineTax) : '—'}
                            </div>
                          </td>
                          {boqExtraCols.map((col) => (
                            <td key={col} style={{ padding: '8px' }}>
                              {formatExtraScalar(extras[col])}
                            </td>
                          ))}
                          <td style={{ padding: '8px', minWidth: '210px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {itemCode ? (
                                <button
                                  type="button"
                                  onClick={() => void handleLoadPriceHistory(itemCode)}
                                  style={SECONDARY_BTN_STYLE(false)}
                                >
                                  Past prices
                                </button>
                              ) : null}
                              {asBoolean(perms['can_override_rate']) && !isNoRc ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <input
                                    type="text"
                                    placeholder="Override rate (Rs)"
                                    value={overrideRateByLine[lineId] ?? ''}
                                    onChange={(e) =>
                                      setOverrideRateByLine((prev) => ({
                                        ...prev,
                                        [lineId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                  <input
                                    type="text"
                                    placeholder="Override reason (min 5 chars)"
                                    value={overrideReasonByLine[lineId] ?? ''}
                                    onChange={(e) =>
                                      setOverrideReasonByLine((prev) => ({
                                        ...prev,
                                        [lineId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                  <button
                                    type="button"
                                    disabled={
                                      !canOverrideThis ||
                                      parseRupeesInputToPaise(overrideRateByLine[lineId] ?? '') === null ||
                                      (overrideReasonByLine[lineId] ?? '').trim().length < 5
                                    }
                                    onClick={() => void handleOverrideLineRate(line)}
                                    style={SECONDARY_BTN_STYLE(!canOverrideThis)}
                                  >
                                    Save override
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Read 2: Past Item Price History (`DM-W177`, zero arithmetic means `DM-W343`) */}
          {historyItemCode ? (
            <section style={CARD_STYLE} data-testid="ch3-price-history-panel" aria-label="Past item price history">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  Past approved &amp; benchmark prices for {historyItemCode} (DM-W177, raw records — no averages)
                </strong>
                <button
                  type="button"
                  onClick={() => setHistoryItemCode(null)}
                  style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}
                >
                  Close
                </button>
              </div>
              {historyLoading ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>Loading price history…</span>
              ) : historyError ? (
                <span role="alert" style={{ fontSize: 'var(--ft-2)', color: 'var(--text-danger)' }}>
                  {historyError}
                </span>
              ) : historyRows.length === 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  No prior approved or benchmark prices recorded for {historyItemCode}.
                </span>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                        <th style={{ padding: '6px' }}>Date</th>
                        <th style={{ padding: '6px' }}>Store</th>
                        <th style={{ padding: '6px' }}>City</th>
                        <th style={{ padding: '6px' }}>Vendor</th>
                        <th style={{ padding: '6px' }}>Rate</th>
                        <th style={{ padding: '6px' }}>Source</th>
                        {historyExtraCols.map((col) => (
                          <th key={col} style={{ padding: '6px', color: 'var(--text-accent)' }}>
                            {col} (extra)
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {historyRows.map((row, idx) => {
                        const extras = asRecord(row['extra_fields_json']) ?? {};
                        return (
                          <tr key={asString(row['id'], String(idx))} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                            <td style={{ padding: '6px' }}>{asString(row['recorded_date'], '—')}</td>
                            <td style={{ padding: '6px' }}>{asString(row['store_label'], '—')}</td>
                            <td style={{ padding: '6px' }}>{asString(row['city_name'], '—')}</td>
                            <td style={{ padding: '6px' }}>{asString(row['vendor_name'], '—')}</td>
                            <td style={{ padding: '6px', fontWeight: 700 }}>
                              {formatInrPaise(asNumber(row['rate_paise'], 0))} / {asString(row['unit'], 'unit')}
                            </td>
                            <td style={{ padding: '6px' }}>{asString(row['source_kind'], '—')}</td>
                            {historyExtraCols.map((col) => (
                              <td key={col} style={{ padding: '6px' }}>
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
          ) : null}

          {/* 3.2 Fixed-rate outside-BOQ packages + Package Rollups */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-4)' }}>
            <section style={CARD_STYLE} aria-label="Step 3.2 Fixed-rate outside-BOQ packages">
              <strong style={{ color: 'var(--text-heading)' }}>
                3.2 Fixed-rate outside-BOQ packages ({fixedPackages.length})
              </strong>
              {fixedPackages.length === 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  No fixed-rate packages added yet (AC, IT, OSNE 9113, Display screens, Signage).
                </span>
              ) : (
                fixedPackages.map((pkg) => (
                  <div
                    key={asString(pkg['id'])}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 'var(--sp-2)',
                      alignItems: 'center',
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: 'var(--sp-2)',
                      fontSize: 'var(--ft-2)',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--text-heading)' }}>{asString(pkg['package_label'])}</strong>{' '}
                      ({asString(pkg['po_type_alias'], String(asNumber(pkg['po_type_code'], 0)))})
                      <div style={{ color: 'var(--text-muted)' }}>
                        Base {formatInrPaise(asNumber(pkg['base_amount_paise'], 0))} · Tax{' '}
                        {formatInrPaise(asNumber(pkg['tax_paise'], 0))}
                      </div>
                    </div>
                    {asBoolean(perms['can_manage_fixed_packages']) && estimateId ? (
                      <button
                        type="button"
                        disabled={!online || busy}
                        onClick={() => void handleDeactivateFixedPackage(pkg)}
                        style={{ ...SECONDARY_BTN_STYLE(!online || busy), marginLeft: 'auto' }}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ))
              )}

              {asBoolean(perms['can_manage_fixed_packages']) && estimateId ? (
                <form
                  onSubmit={(e) => void handleAddFixedPackage(e)}
                  style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}
                >
                  <select
                    aria-label="Fixed package PO type"
                    value={pkgPoTypeCode}
                    onChange={(e) => setPkgPoTypeCode(e.target.value)}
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
                    required
                    placeholder="Package label (e.g. OSNE equipment set)"
                    value={pkgLabel}
                    onChange={(e) => setPkgLabel(e.target.value)}
                    style={INPUT_STYLE}
                  />
                  <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      required
                      placeholder="Base amount (Rs)"
                      value={pkgBaseRupees}
                      onChange={(e) => setPkgBaseRupees(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: 1 }}
                    />
                    <input
                      type="text"
                      placeholder="Tax (Rs)"
                      value={pkgTaxRupees}
                      onChange={(e) => setPkgTaxRupees(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: 1 }}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Optional note"
                    value={pkgNote}
                    onChange={(e) => setPkgNote(e.target.value)}
                    style={INPUT_STYLE}
                  />
                  <button
                    type="submit"
                    disabled={!online || busy || !pkgLabel.trim() || parseRupeesInputToPaise(pkgBaseRupees) === null}
                    style={SECONDARY_BTN_STYLE(!online || busy)}
                  >
                    Save fixed-rate package
                  </button>
                </form>
              ) : null}
            </section>

            <section style={CARD_STYLE} aria-label="Package rollups">
              <strong style={{ color: 'var(--text-heading)' }}>
                Package rollups ({packageRollups.length})
              </strong>
              {packageRollups.length === 0 ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  Rollups compute deterministically once lines or packages are priced.
                </span>
              ) : (
                packageRollups.map((r) => (
                  <div
                    key={String(asNumber(r['po_type_code'], 0))}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: 'var(--sp-2)',
                      fontSize: 'var(--ft-2)',
                    }}
                  >
                    <span>
                      <strong>{asString(r['po_type_alias'])}</strong> ({asNumber(r['line_count'], 0)} lines)
                    </span>
                    <span>
                      {formatInrPaise(asNumber(r['base_paise'], 0))} + tax{' '}
                      {formatInrPaise(asNumber(r['tax_paise'], 0))}
                    </span>
                  </div>
                ))
              )}
            </section>
          </div>

          {/* 3.3 Submit / Resubmit & 3.4 Capex Approve / Return / Reject (online-only, zero auto-POs) */}
          {estimateId ? (
            <section style={CARD_STYLE} aria-label="Step 3.3 submit and Step 3.4 capex decision">
              <strong style={{ color: 'var(--text-heading)' }}>
                3.3 / 3.4 Capex submission &amp; approval (online-only, zero auto-POs DM-W428)
              </strong>

              {asBoolean(perms['can_submit_estimate']) ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Optional submission note"
                    value={submitNote}
                    onChange={(e) => setSubmitNote(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                  />
                  <button
                    type="button"
                    data-testid="ch3-submit-estimate-btn"
                    disabled={!canSubmit}
                    onClick={() => void handleEstimateTransition(3002)}
                    style={PRIMARY_BTN_STYLE(!canSubmit)}
                  >
                    {estimateStatusCode === STORE_ESTIMATE_STATUS.RETURNED
                      ? 'Resubmit for capex approval (3002)'
                      : 'Submit for capex approval (3002)'}
                  </button>
                </div>
              ) : null}

              {asBoolean(perms['can_decide_capex']) &&
              estimateStatusCode === STORE_ESTIMATE_STATUS.SUBMITTED ? (
                <div
                  data-testid="ch3-capex-decision-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Optional approval note"
                      value={approvalNote}
                      onChange={(e) => setApprovalNote(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                    />
                    <button
                      type="button"
                      data-testid="ch3-approve-capex-btn"
                      disabled={!canDecide}
                      onClick={() => void handleEstimateTransition(3003)}
                      style={PRIMARY_BTN_STYLE(!canDecide)}
                    >
                      Approve capex (3003 — creates 0 POs)
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Part / BOQ line ref (optional)"
                      value={returnPartRef}
                      onChange={(e) => setReturnPartRef(e.target.value)}
                      style={{ ...INPUT_STYLE, width: '180px' }}
                    />
                    <input
                      type="text"
                      placeholder="Revision point required to return (min 5 chars)"
                      value={returnPointText}
                      onChange={(e) => setReturnPointText(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                    />
                    <button
                      type="button"
                      data-testid="ch3-return-capex-btn"
                      disabled={!canDecide || returnPointText.trim().length < 5}
                      onClick={() => void handleEstimateTransition(3004)}
                      style={SECONDARY_BTN_STYLE(!canDecide || returnPointText.trim().length < 5)}
                    >
                      Return for revision (3004)
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Written justification required to reject (min 10 chars)"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
                    />
                    <button
                      type="button"
                      data-testid="ch3-reject-capex-btn"
                      disabled={!canDecide || rejectReason.trim().length < 10}
                      onClick={() => void handleEstimateTransition(3005)}
                      style={DANGER_BTN_STYLE(!canDecide || rejectReason.trim().length < 10)}
                    >
                      Reject capex (3005)
                    </button>
                  </div>
                </div>
              ) : null}

              {asBoolean(perms['can_record_ph_direction']) ? (
                <form
                  onSubmit={(e) => void handleRecordPhDirection(e)}
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}
                >
                  <input
                    type="text"
                    placeholder="Project Head direction after 2 capex returns (no capex authority)"
                    value={phDirectionNote}
                    onChange={(e) => setPhDirectionNote(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
                  />
                  <button
                    type="submit"
                    disabled={!online || busy || phDirectionNote.trim().length < 5}
                    style={SECONDARY_BTN_STYLE(!online || busy || phDirectionNote.trim().length < 5)}
                  >
                    Record direction note
                  </button>
                </form>
              ) : null}
            </section>
          ) : null}

          {/* Capex Revision History (`DM-W32`: text/file replies only, zero completion ticks) */}
          {revisionHistory.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Capex revision points">
              <strong style={{ color: 'var(--text-heading)' }}>
                Capex revision history (DM-W32 — replies only, zero completion checkboxes)
              </strong>
              {revisionHistory.map((round, rIdx) => {
                const points = asArray<Record<string, unknown>>(round['points']);
                return (
                  <div
                    key={asString(round['turn_id'], String(rIdx))}
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: 'var(--sp-2)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                      fontSize: 'var(--ft-2)',
                    }}
                  >
                    <div style={{ color: 'var(--text-muted)' }}>
                      Cycle {asNumber(round['cycle_no'], 1)} · Round {asNumber(round['round_no'], 1)} ·{' '}
                      {asString(round['turn_status_alias'])}
                      {asNullableString(round['decided_by_name'])
                        ? ` by ${asString(round['decided_by_name'])}`
                        : ''}
                    </div>
                    {points.map((pt) => {
                      const pointId = asString(pt['point_id'] ?? pt['id']);
                      const replyText = asNullableString(pt['reply_text']);
                      return (
                        <div
                          key={pointId}
                          style={{
                            paddingLeft: 'var(--sp-3)',
                            borderLeft: '2px solid var(--border-default)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div style={{ color: 'var(--text-heading)' }}>
                            {asNullableString(pt['part_ref']) ? `[${asString(pt['part_ref'])}] ` : ''}
                            {asString(pt['point_text'])}
                          </div>
                          {replyText ? (
                            <div style={{ color: 'var(--text-success)' }}>Reply: {replyText}</div>
                          ) : estimateStatusCode === STORE_ESTIMATE_STATUS.RETURNED &&
                            (asBoolean(perms['can_submit_estimate']) || asBoolean(perms['can_price_no_rc'])) ? (
                            <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                              <input
                                type="text"
                                placeholder="Write reply to revision point"
                                value={replyByPointId[pointId] ?? ''}
                                onChange={(e) =>
                                  setReplyByPointId((prev) => ({ ...prev, [pointId]: e.target.value }))
                                }
                                style={{ ...INPUT_STYLE, flex: 1 }}
                              />
                              <button
                                type="button"
                                disabled={!online || busy || (replyByPointId[pointId] ?? '').trim().length < 2}
                                onClick={() => void handleReplyRevisionPoint(pointId)}
                                style={SECONDARY_BTN_STYLE(!online || busy)}
                              >
                                Reply
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </section>
          ) : null}
        </>
      )}
    </Ch3ScreenFrame>
  );
}
