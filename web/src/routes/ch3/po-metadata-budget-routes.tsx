// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 3 Screens 3 & 4:
// - `s_ch3_po_metadata` (`/stores/:storeId/ch3/pos` and `/stores/:storeId/ch3/pos/:poId`):
//   Mounts compiled `Ch3PoMetadata` & `Ch3PoMetadataDesk`. Strictly view-only for PO lifecycle (`DM-W375` —
//   zero cancel, zero advance-adjust, zero PO-edit, zero PO-generation buttons). Enforces commercial redaction
//   (`commercial_hidden === true`, `DM-W307`) for non-commercial roles while still showing BOQ PO coverage
//   (**PO uploaded (sent)**), dynamic `extra_fields_json` (`DM-W458`), and PM written site instructions /
//   extra work (`3210`/`3220`/`3230`, `DM-W199`, `DM-W234`).
// - `s_ch3_budget` (`/stores/:storeId/ch3/budget`):
//   Release 2 flag-gated (`ch3_budget_view`, `DM-W455`, `E22`). Mounts compiled `Ch3Budget` & `Ch3BudgetDesk`
//   with post-`DM-W428` copy overrides (`OQ-2`), strict `E3` separate base/tax totals, strict `E6` `"Not recorded"`
//   for `null` figures (never `₹0`), zero `AVG(`, and online-only CSV export.

import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CAPTURE_SOURCE, UPLOADED_PO_STATUS, type BigIntId, type UuidV7 } from '@tvastar/core';
import {
  Ch3Budget,
  Ch3BudgetDesk,
  Ch3BudgetDeskFixtureProps,
  Ch3BudgetFixtureProps,
  Ch3PoMetadata,
  Ch3PoMetadataDesk,
  Ch3PoMetadataDeskFixtureProps,
  Ch3PoMetadataFixtureProps,
} from '../../generated/ch3';
import {
  apiGet,
  apiGetList,
  apiPost,
  buildApiUrl,
  getFileDownloadUrl,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CH3_DOC_KIND,
  Ch3ScreenFrame,
  INPUT_STYLE,
  PO_COVERAGE_UPLOADED_LABEL,
  PO_SITE_INSTRUCTION_STATUS,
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
  collectCh3ExtraColumns,
  deriveBoardState,
  formatExtraScalar,
  formatInrPaise,
  formatNullableInrPaise,
  isCh3BudgetFeatureEnabled,
  isStoreFrozen,
  parseRupeesInputToPaise,
} from './shared';

// ---------------------------------------------------------------------------
// 3. PO Metadata & Vendor Scope (`s_ch3_po_metadata`, `/stores/:storeId/ch3/pos[/:poId]`)
// ---------------------------------------------------------------------------

// rigor: small (DB-driven commercial redaction via useAuthSession, DM-W307/DM-W459)
export function Ch3PoMetadataRoute(): React.ReactElement {
  const { storeId = '', poId: routePoId } = useParams<{ storeId: string; poId?: string }>();
  const navigate = useNavigate();
  const { me } = useAuthSession();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();

  const [pos, setPos] = React.useState<readonly Record<string, unknown>[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
  const [listError, setListError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);

  const [selectedPoId, setSelectedPoId] = React.useState<string | null>(routePoId ?? null);
  const [recordData, setRecordData] = React.useState<Record<string, unknown> | null>(null);
  const [recordError, setRecordError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // PM written site instruction / extra-work form (`DM-W199`, `DM-W234`)
  const [instKind, setInstKind] = React.useState<3210 | 3220>(
    PO_SITE_INSTRUCTION_STATUS.WITHIN_PO_SCOPE,
  );
  const [instText, setInstText] = React.useState('');
  const [instExtraRupees, setInstExtraRupees] = React.useState('');
  const [instAttachmentId, setInstAttachmentId] = React.useState<UuidV7 | null>(null);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    setSelectedPoId(routePoId ?? null);
  }, [routePoId]);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGetList<Record<string, unknown>, Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch3/pos`,
      { limit: 50 },
      { signal: controller.signal },
    )
      .then((res) => {
        setPos(unwrapList<Record<string, unknown>>(res.data));
        setSummary(res.summary ?? null);
        setListError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setListError(err);
      });
    return () => controller.abort();
  }, [storeId, tick]);

  React.useEffect(() => {
    if (!storeId || !selectedPoId) {
      setRecordData(null);
      setRecordError(null);
      return;
    }
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(selectedPoId)}/record`,
      undefined,
      { signal: controller.signal },
    )
      .then((res) => {
        setRecordData(res.data);
        setRecordError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setRecordError(err);
      });
    return () => controller.abort();
  }, [storeId, selectedPoId, tick]);

  React.useEffect(() => {
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: [
        'uploaded_po',
        'uploaded_po_commercial',
        'uploaded_po_line',
        'boq_line_po_coverage',
        'po_site_instruction',
        'po_site_instruction_commercial',
        'payment_record',
        'store',
      ],
    });
  }, [storeId, reload]);

  // rigor: small (enforce DB-driven commercial redaction even on empty lists, DM-W307/DM-W459)
  const callerCommercialBlocked =
    me !== null &&
    !me.user.effective_permissions.commercial_allowed &&
    !(me.user.is_outside && me.user.vendor_company_id);
  const anyCommercialHidden =
    callerCommercialBlocked || pos.some((p) => p['commercial_hidden'] === true);
  const recordCommercialHidden =
    callerCommercialBlocked ||
    (recordData ? recordData['commercial_hidden'] === true : anyCommercialHidden);
  const recordPo = asRecord(recordData?.['po'] ?? recordData);
  const recordCommercial = !recordCommercialHidden ? asRecord(recordData?.['commercial']) : null;
  const recordHeldAdvance = !recordCommercialHidden ? asRecord(recordData?.['held_advance']) : null;
  const recordLines = !recordCommercialHidden
    ? asArray<Record<string, unknown>>(recordData?.['lines'])
    : [];
  const coveredBoqLines = asArray<Record<string, unknown>>(recordData?.['covered_boq_lines']);
  const recordPayments = !recordCommercialHidden
    ? asArray<Record<string, unknown>>(recordData?.['payments'])
    : [];
  const instructions = asArray<Record<string, unknown>>(recordData?.['instructions']);
  const recordPerms = asRecord(recordData?.['permissions']) ?? {};

  const recordLineExtraCols = React.useMemo(
    () => collectCh3ExtraColumns(recordLines),
    [recordLines],
  );
  const coveredBoqExtraCols = React.useMemo(
    () => collectCh3ExtraColumns(coveredBoqLines),
    [coveredBoqLines],
  );

  const boardState = deriveBoardState(online, listError, pos.length === 0);

  const handleOpenPo = (poId: BigIntId): void => {
    setSelectedPoId(poId);
    void navigate(`/stores/${encodeURIComponent(storeId)}/ch3/pos/${encodeURIComponent(poId)}`);
  };

  const handleUploadInstructionAttachment = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !storeId) return;
    setBusy(true);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH3_DOC_KIND.PO_SITE_INSTRUCTION_FILE,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setInstAttachmentId(done.file_id);
      setActionMsg(`Attached ${file.name} to site instruction.`);
    } catch (err) {
      setRecordError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateInstruction = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !storeId || !selectedPoId || instText.trim().length < 5) return;
    setBusy(true);
    setRecordError(null);
    try {
      const extraPaise =
        instKind === PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_AWAITING_PH
          ? parseRupeesInputToPaise(instExtraRupees)
          : null;
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/uploaded-pos/${encodeURIComponent(selectedPoId)}/instructions`,
        {
          status_code: instKind,
          instruction_text: instText.trim(),
          estimated_extra_paise: extraPaise,
          attachment_file_id: instAttachmentId,
        },
      );
      setInstText('');
      setInstExtraRupees('');
      setInstAttachmentId(null);
      setActionMsg(
        instKind === PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_AWAITING_PH
          ? 'Extra work instruction logged (3220) and routed to Project Head.'
          : 'Written site instruction logged within PO scope (3210).',
      );
      reload();
    } catch (err) {
      setRecordError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveExtraWork = async (inst: Record<string, unknown>): Promise<void> => {
    const instId = asString(inst['id']);
    if (!online || !storeId || !instId) return;
    setBusy(true);
    setRecordError(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/po-instructions/${encodeURIComponent(instId)}/transitions`,
        {
          to_code: PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_APPROVED,
          expected_version: asNumber(inst['version'], 1),
          payload: {},
        },
      );
      setActionMsg('Extra work approved by Project Head (3230).');
      reload();
    } catch (err) {
      setRecordError(err);
    } finally {
      setBusy(false);
    }
  };

  const recordStatusCode = asNumber(recordPo?.['status_code'], 0);
  const canWriteInstruction =
    online &&
    !busy &&
    asBoolean(recordPerms['can_create_instruction']) &&
    (recordStatusCode === UPLOADED_PO_STATUS.UPLOADED_AND_CONFIRMED ||
      recordStatusCode === UPLOADED_PO_STATUS.ADVANCE_PAID);

  return (
    <Ch3ScreenFrame
      screenId="s_ch3_po_metadata"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="PO file downloads and PM site instructions"
      stageData={summary}
      board={
        anyCommercialHidden ? (
          <div data-testid="ch3-po-metadata-non-commercial-board" />
        ) : isDesktop ? (
          <Ch3PoMetadataDesk {...Ch3PoMetadataDeskFixtureProps} state={boardState} />
        ) : (
          <Ch3PoMetadata {...Ch3PoMetadataFixtureProps} state={boardState} />
        )
      }
    >
      {/* Strict view-only PO lifecycle boundary (`DM-W375`) + Commercial redaction (`DM-W307`) */}
      <section style={CARD_STYLE} data-testid="ch3-po-metadata-boundary">
        <strong style={{ color: 'var(--text-heading)' }}>
          PO metadata &amp; vendor scope — view-only PO lifecycle (DM-W375)
        </strong>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Zero PO generation (DM-W428), zero PO cancellation, and zero advance adjustment actions
          exist on this screen.
          {anyCommercialHidden
            ? ' Commercial amounts, rates, and PO file downloads are hidden for your role (DM-W307).'
            : ''}
        </span>
        {summary && asNullableNumber(summary['total_boq_lines']) !== null ? (
          <div data-testid="ch3-po-metadata-boq-cov" style={{ fontSize: 'var(--ft-2)', color: 'var(--text-heading)' }}>
            BOQ coverage: <strong>{asNumber(summary['po_uploaded_lines'], 0)}</strong> of{' '}
            <strong>{asNumber(summary['total_boq_lines'], 0)}</strong> lines marked{' '}
            <strong>{PO_COVERAGE_UPLOADED_LABEL}</strong>
          </div>
        ) : null}
      </section>

      {listError ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(listError) ? listError.message : 'Could not load PO metadata.'}
        </div>
      ) : null}
      {actionMsg ? (
        <div role="status" style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
          {actionMsg}
        </div>
      ) : null}

      {/* PO Metadata List (Redacts all money columns whenever commercial_hidden === true) */}
      <section style={CARD_STYLE} aria-label="Store PO metadata list">
        <strong style={{ color: 'var(--text-heading)' }}>Recorded POs ({pos.length})</strong>
        {pos.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            No POs recorded for this store yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
            <table
              data-testid="ch3-po-metadata-table"
              style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)' }}>
                  <th style={{ padding: '8px' }}>PO number</th>
                  <th style={{ padding: '8px' }}>Package</th>
                  <th style={{ padding: '8px' }}>Vendor</th>
                  <th style={{ padding: '8px' }}>Status</th>
                  <th style={{ padding: '8px' }}>Issued / Expected</th>
                  <th style={{ padding: '8px' }}>Covered BOQ lines</th>
                  {!anyCommercialHidden ? <th style={{ padding: '8px' }}>Base / Tax (E3)</th> : null}
                  {!anyCommercialHidden ? <th style={{ padding: '8px' }}>Held advance (read-only)</th> : null}
                  <th style={{ padding: '8px' }}>Detail</th>
                </tr>
              </thead>
              <tbody>
                {pos.map((po) => {
                  const poId = asString(po['id']);
                  const hidden = po['commercial_hidden'] === true;
                  const comm = !hidden ? asRecord(po['commercial']) : null;
                  const held = !hidden ? asRecord(po['held_advance']) : null;
                  return (
                    <tr key={poId} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px', fontWeight: 700, color: 'var(--text-heading)' }}>
                        {asString(po['po_number'], `Requested #${poId}`)}
                      </td>
                      <td style={{ padding: '8px' }}>{asString(po['po_type_alias'])}</td>
                      <td style={{ padding: '8px' }}>{asString(po['vendor_name'], '—')}</td>
                      <td style={{ padding: '8px' }}>
                        {asString(po['status_alias'])} ({asNumber(po['status_code'], 0)})
                        {po['unadjusted_advance_flag'] === true ? ' · Unadjusted advance' : ''}
                      </td>
                      <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                        {asString(po['issued_date'], '—')} / {asString(po['expected_delivery_date'], '—')}
                      </td>
                      <td style={{ padding: '8px' }}>{asNumber(po['covered_boq_line_count'], 0)}</td>
                      {!anyCommercialHidden ? (
                        <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                          {comm ? (
                            <>
                              {formatInrPaise(asNumber(comm['base_amount_paise'], 0))} + tax{' '}
                              {formatInrPaise(asNumber(comm['tax_paise'], 0))}
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      ) : null}
                      {!anyCommercialHidden ? (
                        <td style={{ padding: '8px' }}>
                          {held ? (
                            <span>
                              {formatInrPaise(asNumber(held['held_advance_paise'], 0))}{' '}
                              ({held['is_adjusted'] === true ? 'Adjusted' : 'Unadjusted'})
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      ) : null}
                      <td style={{ padding: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenPo(poId)}
                          style={SECONDARY_BTN_STYLE(false)}
                        >
                          Open record
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Single PO Record Detail Drawer (Read 2 + Action 5.1 Site Instructions) */}
      {selectedPoId ? (
        <section style={CARD_STYLE} data-testid="ch3-po-record-drawer" aria-label="Single PO record detail">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
            <strong style={{ color: 'var(--text-heading)', fontSize: 'var(--ft-4)' }}>
              PO Record: {asString(recordPo?.['po_number'], `#${selectedPoId}`)}
            </strong>
            {!recordCommercialHidden && asNullableString(recordCommercial?.['source_file_id']) && online ? (
              <a
                href={getFileDownloadUrl(asString(recordCommercial?.['source_file_id']))}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
              >
                Download uploaded PO file (9319)
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setSelectedPoId(null);
                void navigate(`/stores/${encodeURIComponent(storeId)}/ch3/pos`);
              }}
              style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}
            >
              Close record
            </button>
          </div>

          {recordError ? (
            <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
              {isApiClientError(recordError) ? recordError.message : 'Could not load PO record.'}
            </div>
          ) : null}

          {recordCommercialHidden ? (
            <div
              data-testid="ch3-po-record-commercial-redacted"
              style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}
            >
              Commercial values, PO file downloads, and rate lines are redacted for non-commercial
              roles (DM-W307). Non-commercial BOQ scope covered by this PO is shown below.
            </div>
          ) : (
            <>
              {recordCommercial ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', fontSize: 'var(--ft-2)' }}>
                  <span>
                    Base: <strong>{formatInrPaise(asNumber(recordCommercial['base_amount_paise'], 0))}</strong>
                  </span>
                  <span>
                    Tax: <strong>{formatInrPaise(asNumber(recordCommercial['tax_paise'], 0))}</strong>
                  </span>
                  <span>
                    Retention: {(asNumber(recordCommercial['retention_bps'], 0) / 100).toFixed(2)}% for{' '}
                    {asNumber(recordCommercial['retention_months'], 0)}m
                  </span>
                  {recordCommercial['is_zero_advance'] === true ? (
                    <span>Zero advance ({asString(recordCommercial['advance_terms_note'])})</span>
                  ) : null}
                </div>
              ) : null}

              {/* Read-only held advance panel (`DM-W374`, zero action buttons `DM-W375`) */}
              {recordHeldAdvance ? (
                <div
                  data-testid="ch3-po-metadata-held-advance-readonly"
                  style={{
                    padding: 'var(--sp-2) var(--sp-3)',
                    borderRadius: '4px',
                    border: '1px solid var(--border-accent)',
                    background: 'var(--surface-accent-soft)',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <strong>
                    Held advance (read-only):{' '}
                    {formatInrPaise(asNumber(recordHeldAdvance['held_advance_paise'], 0))} ·{' '}
                    {recordHeldAdvance['is_adjusted'] === true ? 'Adjusted' : 'Unadjusted'}
                  </strong>
                  {asNullableString(recordHeldAdvance['advance_adjusted_note'])
                    ? ` — ${asString(recordHeldAdvance['advance_adjusted_note'])}`
                    : ''}
                </div>
              ) : null}

              {/* Commercial PO line items with dynamic extra_fields_json (`DM-W458`) */}
              {recordLines.length > 0 ? (
                <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)' }}>
                        <th style={{ padding: '6px' }}>#</th>
                        <th style={{ padding: '6px' }}>Description</th>
                        <th style={{ padding: '6px' }}>Qty / Unit</th>
                        <th style={{ padding: '6px' }}>Rate</th>
                        <th style={{ padding: '6px' }}>Amount</th>
                        {recordLineExtraCols.map((col) => (
                          <th key={col} data-extra-column={col} style={{ padding: '6px', color: 'var(--text-accent)' }}>
                            {col} (extra)
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {recordLines.map((line, idx) => {
                        const extras = asRecord(line['extra_fields_json']) ?? {};
                        return (
                          <tr key={asString(line['id'], String(idx))} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                            <td style={{ padding: '6px' }}>{asNumber(line['line_no'], idx + 1)}</td>
                            <td style={{ padding: '6px' }}>{asString(line['description'])}</td>
                            <td style={{ padding: '6px' }}>
                              {asString(line['quantity'])} {asString(line['unit'])}
                            </td>
                            <td style={{ padding: '6px' }}>{formatInrPaise(asNumber(line['rate_paise'], 0))}</td>
                            <td style={{ padding: '6px', fontWeight: 700 }}>
                              {formatInrPaise(asNumber(line['amount_paise'], 0))}
                            </td>
                            {recordLineExtraCols.map((col) => (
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
              ) : null}

              {/* Recorded payments / UTRs (zero future payment dates `DM-W431`) */}
              {recordPayments.length > 0 ? (
                <div style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    Recorded UTR payments (no future payment-date promises)
                  </strong>
                  {recordPayments.map((p) => (
                    <div key={asString(p['id'])}>
                      {formatInrPaise(asNumber(p['amount_paise'], 0))} + tax{' '}
                      {formatInrPaise(asNumber(p['tax_paise'], 0))} · UTR {asString(p['utr_ref'])} ·
                      Paid {asString(p['paid_on'])}
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          )}

          {/* Non-commercial covered BOQ scope lines (for non-commercial staff & commercial staff) */}
          {coveredBoqLines.length > 0 ? (
            <div style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Covered BOQ scope ({coveredBoqLines.length} lines — {PO_COVERAGE_UPLOADED_LABEL})
              </strong>
              {coveredBoqLines.map((bl, idx) => {
                const extras = asRecord(bl['extra_fields_json']) ?? {};
                return (
                  <div key={asString(bl['id'], String(idx))} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '4px' }}>
                    {asString(bl['title'])} ({asString(bl['quantity'])} {asString(bl['unit'])})
                    {coveredBoqExtraCols.length > 0
                      ? ` · ${coveredBoqExtraCols.map((c) => `${c}: ${formatExtraScalar(extras[c])}`).join(' · ')}`
                      : ''}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* PM Written Site Instructions & Extra Work (`3210`/`3220`/`3230`, `DM-W199`, `DM-W234`) */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            <strong style={{ color: 'var(--text-heading)' }}>
              PM written site instructions &amp; extra work ({instructions.length})
            </strong>
            {instructions.map((inst) => {
              const status = asNumber(inst['status_code'], 0);
              const extraPaise = !recordCommercialHidden
                ? asNullableNumber(inst['estimated_extra_paise'])
                : null;
              return (
                <div
                  key={asString(inst['id'])}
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
                  <div>
                    <strong style={{ color: 'var(--text-heading)' }}>
                      {asString(inst['status_alias'], String(status))} ({status})
                    </strong>
                    : {asString(inst['instruction_text'])}
                    {extraPaise !== null ? ` · Est. extra ${formatInrPaise(extraPaise)}` : ''}
                  </div>
                  {status === PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_AWAITING_PH &&
                  asBoolean(recordPerms['can_approve_extra_work']) ? (
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleApproveExtraWork(inst)}
                      style={{ ...PRIMARY_BTN_STYLE(!online || busy), marginLeft: 'auto' }}
                    >
                      Approve extra work (3230)
                    </button>
                  ) : null}
                </div>
              );
            })}

            {asBoolean(recordPerms['can_create_instruction']) ? (
              <form
                onSubmit={(e) => void handleCreateInstruction(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', paddingTop: 'var(--sp-2)' }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                  <select
                    aria-label="Instruction scope kind"
                    value={String(instKind)}
                    onChange={(e) =>
                      setInstKind(
                        Number.parseInt(e.target.value, 10) === 3220
                          ? PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_AWAITING_PH
                          : PO_SITE_INSTRUCTION_STATUS.WITHIN_PO_SCOPE,
                      )
                    }
                    style={INPUT_STYLE}
                  >
                    <option value="3210">Within PO scope (3210)</option>
                    <option value="3220">Extra work awaiting Project Head (3220)</option>
                  </select>
                  {instKind === PO_SITE_INSTRUCTION_STATUS.EXTRA_WORK_AWAITING_PH &&
                  !recordCommercialHidden ? (
                    <input
                      type="text"
                      placeholder="Estimated extra cost (Rs, optional)"
                      value={instExtraRupees}
                      onChange={(e) => setInstExtraRupees(e.target.value)}
                      style={INPUT_STYLE}
                    />
                  ) : null}
                  <input
                    type="file"
                    disabled={!online || busy}
                    onChange={(e) => void handleUploadInstructionAttachment(e)}
                    aria-label="Attach site instruction file (9346)"
                  />
                </div>
                <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                  <input
                    type="text"
                    placeholder="Written site instruction (min 5 chars)"
                    value={instText}
                    onChange={(e) => setInstText(e.target.value)}
                    style={{ ...INPUT_STYLE, flex: 1 }}
                  />
                  <button
                    type="submit"
                    disabled={!canWriteInstruction || instText.trim().length < 5}
                    style={PRIMARY_BTN_STYLE(!canWriteInstruction || instText.trim().length < 5)}
                  >
                    Log instruction
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </section>
      ) : null}
    </Ch3ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. Store Capex Budget (`s_ch3_budget`, `/stores/:storeId/ch3/budget`, R2 Flag-Gated `ch3_budget_view`)
// ---------------------------------------------------------------------------

export interface Ch3BudgetRouteProps {
  readonly featureFlagOverride?: boolean;
}

export function Ch3BudgetRoute({
  featureFlagOverride,
}: Ch3BudgetRouteProps = {}): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const flagEnabled = isCh3BudgetFeatureEnabled(featureFlagOverride);

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId || !flagEnabled) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch3/budget`,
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
  }, [storeId, flagEnabled, tick]);

  React.useEffect(() => {
    if (!storeId || !flagEnabled) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: [
        'store_estimate',
        'uploaded_po',
        'uploaded_po_commercial',
        'payment_record',
        'design_deviation_commercial',
        'store',
      ],
    });
  }, [storeId, flagEnabled, reload]);

  const isFlagOff =
    !flagEnabled || (isApiClientError(error) && error.code === 'NOT_FOUND');
  const isCommercialDenied =
    isApiClientError(error) &&
    (error.code === 'FORBIDDEN_COMMERCIAL' || error.code === 'FORBIDDEN_ROLE');

  const headline = asRecord(data?.['headline']);
  const packages = asArray<Record<string, unknown>>(data?.['packages']);
  const sourceEvents = asArray<Record<string, unknown>>(data?.['source_events']);
  const frozen = isStoreFrozen(data);

  const boardState = deriveBoardState(
    online,
    error,
    isFlagOff || (headline !== null && asNullableNumber(headline['approved_capex_paise']) === null),
  );

  const csvExportUrl = storeId
    ? buildApiUrl(`/stores/${encodeURIComponent(storeId)}/ch3/budget/export.csv`)
    : '';

  return (
    <Ch3ScreenFrame
      screenId="s_ch3_budget"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Budget CSV export"
      stageData={data}
      isFrozen={frozen}
      budgetFlagEnabled={flagEnabled}
      board={
        isFlagOff || isCommercialDenied ? (
          <div data-testid="ch3-budget-redacted-board" />
        ) : isDesktop ? (
          <Ch3BudgetDesk {...Ch3BudgetDeskFixtureProps} state={boardState} />
        ) : (
          <Ch3Budget {...Ch3BudgetFixtureProps} state={boardState} />
        )
      }
    >
      {isFlagOff ? (
        <section role="status" data-testid="ch3-budget-flag-off" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Store Capex Budget (s_ch3_budget) is Release 2 flag-gated (ch3_budget_view = off, DM-W455, E22).
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            In Release 1 Pilot, track approved capex on{' '}
            <Link
              to={`/stores/${encodeURIComponent(storeId)}/ch3/estimate`}
              style={{ color: 'var(--text-accent)', fontWeight: 700 }}
            >
              Estimate &amp; Capex Approval
            </Link>{' '}
            and PO commitments on{' '}
            <Link
              to={`/stores/${encodeURIComponent(storeId)}/ch3/procurement`}
              style={{ color: 'var(--text-accent)', fontWeight: 700 }}
            >
              Procurement tracker
            </Link>
            .
          </span>
        </section>
      ) : isCommercialDenied ? (
        <section role="alert" data-testid="ch3-budget-commercial-denied" style={CARD_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Commercial access required (DM-W307).
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Only commercial roles can access Store Capex Budget figures.
          </span>
        </section>
      ) : (
        <>
          {/* Post-DM-W428 copy override notice (`23-ch3.md` §6, OQ-2) */}
          <section style={CARD_STYLE} data-testid="ch3-budget-post-dm428-notice">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Store Capex Budget (read-only, E3 base &amp; tax separate, E6 null = &ldquo;Not recorded&rdquo;)
              </strong>
              {online && csvExportUrl ? (
                <a
                  href={csvExportUrl}
                  download
                  data-testid="ch3-budget-csv-link"
                  style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
                >
                  Export Budget CSV
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  style={{ ...SECONDARY_BTN_STYLE(true), marginLeft: 'auto' }}
                >
                  Export Budget CSV (offline)
                </button>
              )}
            </div>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              POs are made outside Tvastar and uploaded as item-wise spreadsheets · Capex approved by
              CPO / CEO · Requirements passed, awaiting PO upload (post-DM-W428 copy override, OQ-2).
            </span>
            {!online ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)', fontWeight: 700 }}>
                Offline — figures may be behind.
              </span>
            ) : null}
          </section>

          {error ? (
            <div role="alert" style={{ ...CARD_STYLE, borderColor: 'var(--text-danger)', flexDirection: 'row', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
                {isApiClientError(error) ? error.message : 'Could not load Store Capex Budget.'}
              </span>
              <button type="button" onClick={reload} style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}>
                Retry
              </button>
            </div>
          ) : null}

          {headline ? (
            <section style={CARD_STYLE} aria-label="Budget headline figures">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: 'var(--sp-3)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Planned at M2</div>
                  <strong data-testid="ch3-budget-planned-m2" style={{ color: 'var(--text-heading)' }}>
                    {formatNullableInrPaise(asNullableNumber(headline['planned_m2_paise']))}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Approved capex (pre-tax / tax)</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {formatNullableInrPaise(asNullableNumber(headline['approved_capex_paise']))}
                    {asNullableNumber(headline['approved_capex_tax_paise']) !== null
                      ? ` + tax ${formatInrPaise(asNumber(headline['approved_capex_tax_paise'], 0))}`
                      : ''}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Committed PO (base / tax)</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {formatInrPaise(asNumber(headline['committed_po_base_paise'], 0))} + tax{' '}
                    {formatInrPaise(asNumber(headline['committed_po_tax_paise'], 0))}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Net paid (base / tax / total)</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {formatInrPaise(asNumber(headline['net_paid_base_paise'], 0))} + tax{' '}
                    {formatInrPaise(asNumber(headline['net_paid_tax_paise'], 0))} ={' '}
                    {formatInrPaise(asNumber(headline['net_paid_total_paise'], 0))}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Uncommitted / Held advance</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {formatNullableInrPaise(asNullableNumber(headline['uncommitted_paise']))} · Held{' '}
                    {formatInrPaise(asNumber(headline['unadjusted_held_advance_paise'], 0))}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Variance vs M2</div>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {formatNullableInrPaise(asNullableNumber(headline['variance_vs_m2_paise']))}
                  </strong>
                </div>
              </div>
            </section>
          ) : null}

          {packages.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Package budget breakdown">
              <strong style={{ color: 'var(--text-heading)' }}>Package breakdown</strong>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th style={{ padding: '6px' }}>Package</th>
                      <th style={{ padding: '6px' }}>Estimated</th>
                      <th style={{ padding: '6px' }}>Committed (base / tax)</th>
                      <th style={{ padding: '6px' }}>POs uploaded / pending</th>
                      <th style={{ padding: '6px' }}>Held advance</th>
                      <th style={{ padding: '6px' }}>Drilldown</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.map((pkg) => {
                      const code = asNumber(pkg['po_type_code'], 0);
                      return (
                        <tr key={String(code)} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '6px', fontWeight: 600 }}>{asString(pkg['po_type_alias'])}</td>
                          <td style={{ padding: '6px' }}>
                            {formatNullableInrPaise(asNullableNumber(pkg['estimated_paise']))}
                          </td>
                          <td style={{ padding: '6px' }}>
                            {formatInrPaise(asNumber(pkg['committed_base_paise'], 0))} + tax{' '}
                            {formatInrPaise(asNumber(pkg['committed_tax_paise'], 0))}
                          </td>
                          <td style={{ padding: '6px' }}>
                            {asNumber(pkg['uploaded_po_count'], 0)} uploaded ·{' '}
                            {asNumber(pkg['pending_upload_count'], 0)} awaiting PO upload
                          </td>
                          <td style={{ padding: '6px' }}>
                            {formatInrPaise(asNumber(pkg['unadjusted_held_paise'], 0))}
                          </td>
                          <td style={{ padding: '6px' }}>
                            <Link
                              to={
                                asNullableString(pkg['drilldown_route']) ??
                                `/stores/${encodeURIComponent(storeId)}/ch3/procurement?po_type_code=${code}`
                              }
                              style={{ color: 'var(--text-accent)', fontWeight: 700 }}
                            >
                              Open tracker
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {sourceEvents.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Budget provenance source events">
              <strong style={{ color: 'var(--text-heading)' }}>
                Source events &amp; provenance (H3)
              </strong>
              {sourceEvents.map((evt, idx) => (
                <div
                  key={`${asString(evt['recorded_at_utc'])}-${idx}`}
                  style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '6px', fontSize: 'var(--ft-2)' }}
                >
                  <strong>{asString(evt['label'])}</strong> · {asString(evt['actor_name'])} ·{' '}
                  {asString(evt['recorded_at_utc'])}
                </div>
              ))}
            </section>
          ) : null}
        </>
      )}
    </Ch3ScreenFrame>
  );
}
