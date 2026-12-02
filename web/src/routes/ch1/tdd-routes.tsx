// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 1 web route wrappers (Part 1 of 2):
// - `s_ch1_property_new` (`Ch1PropertyNewRoute`)
// - `s_ch1_tdd_a` (`Ch1TddARoute`)
// - `s_ch1_tdd_b` (`Ch1TddBRoute`)
// - `s_ch1_tdd_c` (`Ch1TddCRoute`)

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  CHECKLIST_ANSWER_RESULT,
  STORE_STATUS,
  rupeesToPaise,
  safePaiseNumber,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
  type Paise,
  type UuidV7,
} from '@tvastar/core';
import {
  Ch1PropertyNew,
  Ch1PropertyNewDesk,
  Ch1PropertyNewDeskFixtureProps,
  Ch1PropertyNewFixtureProps,
  Ch1TddA,
  Ch1TddADesk,
  Ch1TddADeskFixtureProps,
  Ch1TddAFixtureProps,
  Ch1TddB,
  Ch1TddBDesk,
  Ch1TddBDeskFixtureProps,
  Ch1TddBFixtureProps,
  Ch1TddC,
  Ch1TddCDesk,
  Ch1TddCDeskFixtureProps,
  Ch1TddCFixtureProps,
} from '../../generated/ch1';
import {
  apiGet,
  apiGetList,
  apiPatch,
  apiPost,
  generateUuidV7,
  getFileDownloadUrl,
  hasAllowedAction,
  submitOrQueueFieldMutation,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CH1_ARTIFACT_KIND,
  CH1_CAMERA_MOBILE_ONLY_COPY,
  CH1_ENGINEERING_LIMITS_DEFAULTS,
  CH1_ONLINE_ONLY_COPY,
  Ch1BoardFrame,
  DANGER_BTN_STYLE,
  ErrorRetryBanner,
  ExtraFieldsBadges,
  INPUT_STYLE,
  InlineRevisionPanel,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  WebCameraReadOnlyNotice,
  asArray,
  asNumber,
  asRecord,
  asString,
  collectExtraFieldKeys,
  deriveBoardState,
  extractCh1StageLine,
  formatExtraScalar,
  formatInrPaise,
  type ApprovalTurnRow,
  type ChecklistTemplateItemRow,
  type RevisionPointView,
} from './shared';

// ---------------------------------------------------------------------------
// 1. `s_ch1_property_new` — Property Assignment (`/ch1/assignments`, `/stores/:storeId/ch1/assign`)
// ---------------------------------------------------------------------------

interface PendingAssignmentItem {
  readonly id: BigIntId;
  readonly property_ref: string;
  readonly name: string;
  readonly zone_name?: string | null;
  readonly city_id: BigIntId;
  readonly city_name: string;
  readonly cluster_name?: string | null;
  readonly status_code: CodeInt;
  readonly status_alias: string;
  readonly address: string;
  readonly monthly_rent_paise?: Paise | null;
  readonly extra_fields_json?: ExtraFieldsMap;
  readonly version: number;
}

interface PmOptionItem {
  readonly id: BigIntId;
  readonly display_name: string;
  readonly ooo_until?: IsoDate | null;
  readonly open_sites_count?: number | null;
  readonly week_visits_count?: number | null;
}

export function Ch1PropertyNewRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [queue, setQueue] = React.useState<readonly PendingAssignmentItem[]>([]);
  const [detail, setDetail] = React.useState<Record<string, unknown> | null>(null);
  const [zoneFilter, setZoneFilter] = React.useState('');
  const [cityFilter, setCityFilter] = React.useState('');
  const [clusterFilter, setClusterFilter] = React.useState('');
  const [selectedPmId, setSelectedPmId] = React.useState('');
  const [reassignReason, setReassignReason] = React.useState('');
  const [newCityId, setNewCityId] = React.useState('');
  const [cityReason, setCityReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setErrorMsg(null);
    try {
      if (storeId) {
        const res = await apiGet<Record<string, unknown>>(
          `/stores/${encodeURIComponent(storeId)}/ch1/assignment`,
        );
        setDetail(res.data);
      } else {
        const res = await apiGetList<PendingAssignmentItem>('/ch1/assignments', {
          zone_id: zoneFilter || undefined,
          city_id: cityFilter || undefined,
          cluster_id: clusterFilter || undefined,
          sort: 'received_at:asc',
        });
        setQueue(res.data);
      }
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load property assignments.');
    }
  }, [storeId, zoneFilter, cityFilter, clusterFilter]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    return subscribeInvalidations(() => void loadData(), {
      tables: ['store', 'tdd_assessment', 'task', 'hard_blocker'],
      storeId: storeId ?? undefined,
    });
  }, [loadData, storeId]);

  const canAssignPm = hasAllowedAction(me, 'ch1.property.assign_pm');
  const canCorrectCity = hasAllowedAction(me, 'ch1.property.city');

  const storeRec = asRecord(detail?.['store']);
  const cityRec = asRecord(detail?.['city']);
  const pmOptions = asArray<PmOptionItem>(detail?.['pm_options'] ?? detail?.['city_pms']);
  const cityName = asString(cityRec?.['name'] ?? storeRec?.['city_name'], 'this city');
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const hasExistingPm = Boolean(storeRec?.['pm_user_id']);
  const queueExtraCols = React.useMemo(() => collectExtraFieldKeys(queue), [queue]);

  const handleAssignPm = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!storeId || !online || busy || !selectedPmId) return;
    setBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch1/assign-pm`,
        {
          expected_version: storeVersion,
          pm_user_id: selectedPmId,
          reassignment_reason: hasExistingPm ? reassignReason.trim() : null,
        },
      );
      setNotice(`PM assigned (version v${asNumber(res.data['version'], storeVersion + 1)}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not assign PM.');
    } finally {
      setBusy(false);
    }
  };

  const handleCorrectCity = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!storeId || !online || busy || !newCityId || cityReason.trim().length < 5) return;
    setBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      await apiPatch(`/stores/${encodeURIComponent(storeId)}/ch1/city`, {
        expected_version: storeVersion,
        city_id: newCityId,
        reason: cityReason.trim(),
      });
      setNotice('City corrected and recorded in store city history.');
      setCityReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not correct city.');
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = storeId ? detail === null && !errorMsg : queue.length === 0 && !errorMsg;
  const boardState = deriveBoardState(online, errorMsg, isEmpty);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_property_new"
      storeId={storeId ?? null}
      online={online}
      offlineContext="PM assignment and city correction"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(detail)}
      board={
        isDesktop ? (
          <Ch1PropertyNewDesk {...Ch1PropertyNewDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1PropertyNew {...Ch1PropertyNewFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner message={errorMsg} onRetry={() => void loadData()} />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      {!storeId ? (
        <section style={CARD_STYLE} data-testid="ch1-assignments-queue">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <strong style={{ fontSize: 'var(--ft-4)' }}>Pending PM assignments</strong>
            <input
              type="text"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              placeholder="Zone ID"
              style={INPUT_STYLE}
            />
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="City ID"
              style={INPUT_STYLE}
            />
            <input
              type="text"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              placeholder="Cluster ID"
              style={INPUT_STYLE}
            />
            <button type="button" onClick={() => void loadData()} style={SECONDARY_BTN_STYLE(false)}>
              Filter
            </button>
          </div>

          {queue.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              No properties waiting for PM assignment.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Ref</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Property</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Zone / City / Cluster</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Status</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Rent</th>
                    {queueExtraCols.map((col) => (
                      <th key={col} style={{ textAlign: 'left', padding: '6px' }}>
                        {col}
                      </th>
                    ))}
                    <th style={{ textAlign: 'left', padding: '6px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item) => (
                    <tr key={item.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '6px' }}>{item.property_ref}</td>
                      <td style={{ padding: '6px' }}>{item.name}</td>
                      <td style={{ padding: '6px' }}>
                        {[item.zone_name, item.city_name, item.cluster_name]
                          .filter(Boolean)
                          .join(' / ')}
                      </td>
                      <td style={{ padding: '6px' }}>
                        {item.status_alias} ({item.status_code})
                      </td>
                      <td style={{ padding: '6px' }}>
                        {typeof item.monthly_rent_paise === 'number'
                          ? formatInrPaise(item.monthly_rent_paise)
                          : '—'}
                      </td>
                      {queueExtraCols.map((col) => (
                        <td key={col} style={{ padding: '6px' }}>
                          {formatExtraScalar(item.extra_fields_json?.[col])}
                        </td>
                      ))}
                      <td style={{ padding: '6px' }}>
                        <Link to={`/stores/${encodeURIComponent(item.id)}/ch1/assign`}>
                          Assign PM
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section style={CARD_STYLE} data-testid="ch1-assignment-detail">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 'var(--sp-2)' }}>
            <div>
              <strong style={{ fontSize: 'var(--ft-4)' }}>
                {asString(storeRec?.['property_ref'], `Store #${storeId}`)} —{' '}
                {asString(storeRec?.['name'], 'Property')}
              </strong>
              <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                City: {cityName} · Status: {asString(storeRec?.['status_alias'], '—')}
              </div>
            </div>
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch1/blockers`}>
              Open hard blockers
            </Link>
          </div>

          <ExtraFieldsBadges extraFields={asRecord(storeRec?.['extra_fields_json'])} />

          {canAssignPm ? (
            <form
              onSubmit={(e) => void handleAssignPm(e)}
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}
            >
              <label style={{ fontSize: 'var(--ft-2)', fontWeight: 600 }}>
                Assign PM ({cityName})
              </label>
              {pmOptions.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--ft-3)' }}>
                  No active PM in {cityName}. Ask Tool admin to grant PM role for this city.
                </p>
              ) : (
                <select
                  value={selectedPmId}
                  onChange={(e) => setSelectedPmId(e.target.value)}
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                >
                  <option value="">Select active PM…</option>
                  {pmOptions.map((pm) => {
                    const loadCopy =
                      typeof pm.open_sites_count === 'number' &&
                      typeof pm.week_visits_count === 'number'
                        ? ` — ${pm.open_sites_count} open sites, ${pm.week_visits_count} visits this week`
                        : '';
                    const oooCopy = pm.ooo_until ? ` (OOO until ${pm.ooo_until})` : '';
                    return (
                      <option key={pm.id} value={pm.id}>
                        {pm.display_name}
                        {loadCopy}
                        {oooCopy}
                      </option>
                    );
                  })}
                </select>
              )}

              {hasExistingPm ? (
                <input
                  type="text"
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  placeholder="Reason for PM reassignment (required)"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
              ) : null}

              <div>
                <button
                  type="submit"
                  disabled={!online || busy || pmOptions.length === 0 || !selectedPmId}
                  style={PRIMARY_BTN_STYLE(!online || busy || pmOptions.length === 0 || !selectedPmId)}
                >
                  {busy ? 'Assigning…' : 'Assign PM'}
                </button>
                {!online ? (
                  <span style={{ marginLeft: 'var(--sp-2)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                    {CH1_ONLINE_ONLY_COPY}
                  </span>
                ) : null}
              </div>
            </form>
          ) : null}

          {canCorrectCity ? (
            <form
              onSubmit={(e) => void handleCorrectCity(e)}
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--sp-2)',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                value={newCityId}
                onChange={(e) => setNewCityId(e.target.value)}
                placeholder="Corrected City ID"
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={cityReason}
                onChange={(e) => setCityReason(e.target.value)}
                placeholder="Reason for city correction (min 5 chars)"
                disabled={!online || busy}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="submit"
                disabled={!online || busy || !newCityId || cityReason.trim().length < 5}
                style={SECONDARY_BTN_STYLE(!online || busy || !newCityId || cityReason.trim().length < 5)}
              >
                Correct city
              </button>
            </form>
          ) : null}
        </section>
      )}
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. `s_ch1_tdd_a` — TDD Part A: Property Scout (`/stores/new/tdd-a`, `/stores/:storeId/ch1/tdd-a`)
// ---------------------------------------------------------------------------

export function Ch1TddARoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [pastRejections, setPastRejections] = React.useState<readonly Record<string, unknown>[]>([]);
  const [propertyName, setPropertyName] = React.useState('');
  const [cityId, setCityId] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [landlordName, setLandlordName] = React.useState('');
  const [monthlyRentRupees, setMonthlyRentRupees] = React.useState('');
  const [carpetAreaSqft, setCarpetAreaSqft] = React.useState('');
  const [rentFreeDays, setRentFreeDays] = React.useState('');
  const [shortlistFileIds, setShortlistFileIds] = React.useState<readonly UuidV7[]>([]);
  const [docFileIds, setDocFileIds] = React.useState<Record<string, UuidV7>>({});
  const [draftId] = React.useState<UuidV7>(() => generateUuidV7());
  const [dropReason, setDropReason] = React.useState('');
  const [dropReasonCode, setDropReasonCode] = React.useState<
    'landlord_withdrew' | 'commercial_mismatch' | 'other'
  >('landlord_withdrew');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setErrorMsg(null);
    try {
      const path = storeId
        ? `/stores/${encodeURIComponent(storeId)}/ch1/tdd-a`
        : '/ch1/tdd-a/template';
      const res = await apiGet<Record<string, unknown>>(path);
      setPayload(res.data);
      const st = asRecord(res.data['store']);
      if (st) {
        setPropertyName((prev) => prev || asString(st['name']));
        setCityId((prev) => prev || asString(st['city_id']));
        setAddress((prev) => prev || asString(st['address']));
        setLandlordName((prev) => prev || asString(st['landlord_name']));
      }
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load TDD Part A.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    return subscribeInvalidations(() => void loadData(), {
      tables: ['store', 'tdd_assessment', 'tdd_draft', 'revision_point', 'checklist_template'],
      storeId: storeId ?? undefined,
    });
  }, [loadData, storeId]);

  const templateLoaded = payload?.['template_loaded'] !== false;
  const fieldItems = asArray<ChecklistTemplateItemRow>(
    payload?.['items'] ?? asRecord(payload?.['templates'])?.['tdd_a'],
  );
  const docItems = asArray<ChecklistTemplateItemRow>(
    payload?.['documents'] ?? asRecord(payload?.['templates'])?.['tdd_a_docs'],
  );
  const fieldExtraCols = React.useMemo(() => collectExtraFieldKeys(fieldItems), [fieldItems]);
  const docExtraCols = React.useMemo(() => collectExtraFieldKeys(docItems), [docItems]);
  const storeRec = asRecord(payload?.['store']);
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const revisions = asArray<RevisionPointView>(payload?.['revision_points']);
  const canSubmitPartA = hasAllowedAction(me, 'ch1.tdd_a.save_submit');

  const checkPastRejections = async (): Promise<void> => {
    if (!online || (!address.trim() && !landlordName.trim())) return;
    try {
      const res = await apiGetList<Record<string, unknown>>('/ch1/past-rejections', {
        city_id: cityId || undefined,
        address: address.trim() || undefined,
        landlord_name: landlordName.trim() || undefined,
      });
      setPastRejections(res.data);
    } catch {
      // Non-blocking warning (DM-W171).
    }
  };

  const handleUploadShortlistPhoto = async (file: File): Promise<void> => {
    if (!online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId ?? null,
        artifact_kind_code: CH1_ARTIFACT_KIND.TDD_A_PHOTO,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setShortlistFileIds((prev) => [...prev, done.file_id]);
      setNotice('Shortlist photo uploaded (Tier 3).');
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Shortlist photo upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDoc = async (templateItemId: BigIntId, file: File): Promise<void> => {
    if (!online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId ?? null,
        artifact_kind_code: CH1_ARTIFACT_KIND.TDD_A_DOC_FILE,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setDocFileIds((prev) => ({ ...prev, [templateItemId]: done.file_id }));
      setNotice(`Document uploaded for item #${templateItemId}.`);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Document upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async (): Promise<void> => {
    if (!online || busy || !templateLoaded) return;
    setBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const monthlyRentPaise =
        monthlyRentRupees.trim().length > 0
          ? safePaiseNumber(rupeesToPaise(monthlyRentRupees.trim()))
          : null;
      const body = {
        draft_id: draftId,
        property: {
          name: propertyName.trim(),
          city_id: cityId || null,
          address: address.trim(),
          landlord_name: landlordName.trim() || null,
          monthly_rent_paise: monthlyRentPaise,
          currency_code: 'INR' as const,
          carpet_area_sqft: carpetAreaSqft.trim() || null,
          rent_free_days: rentFreeDays.trim() ? Number.parseInt(rentFreeDays.trim(), 10) : null,
          shortlist_photo_file_ids: shortlistFileIds,
        },
        template_version_id: asString(payload?.['template_version_id'], '1'),
        doc_template_version_id: asString(payload?.['doc_template_version_id'], '1'),
        items: [],
        documents: Object.entries(docFileIds).map(([itemId, fileId]) => ({
          answer_id: generateUuidV7(),
          template_item_id: itemId,
          result_code: CHECKLIST_ANSWER_RESULT.PASS,
          file_ids: [fileId],
        })),
      };
      if (storeId) {
        await apiPatch(`/stores/${encodeURIComponent(storeId)}/ch1/tdd-a/draft`, {
          expected_version: storeVersion,
          ...body,
        });
      } else {
        await apiPost('/ch1/tdd-a/drafts', body);
      }
      setNotice('TDD Part A draft saved.');
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not save TDD Part A draft.');
    } finally {
      setBusy(false);
    }
  };

  const handleDropProperty = async (): Promise<void> => {
    if (!storeId || !online || busy || dropReason.trim().length < 5) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/transitions`, {
        to_code: STORE_STATUS.REJECTED,
        expected_version: storeVersion,
        reason: dropReason.trim(),
        payload: { reason_code: dropReasonCode },
      });
      setNotice('Property dropped (1006).');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not drop property.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, !templateLoaded);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_tdd_a"
      storeId={storeId ?? null}
      online={online}
      offlineContext="TDD Part A writes and drop decisions"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1TddADesk {...Ch1TddADeskFixtureProps} state={boardState} />
        ) : (
          <Ch1TddA {...Ch1TddAFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner message={errorMsg} onRetry={() => void loadData()} />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      <WebCameraReadOnlyNotice tier={2} scopeLabel="35 TDD Part A field checks (artifact 9336)"
        storeId={storeId || null}
        screenId="s_ch1_tdd_a"
        artifactKindCode={9336}
        disabled={!canSubmitPartA}
        onCaptured={(c) => setShortlistFileIds((prev) => [...prev, c.file_id])}
      />

      {!templateLoaded ? (
        <div role="status" data-testid="tdd-a-template-missing" style={CARD_STYLE}>
          <strong>TDD Part A checklist not loaded. Retail Head keeps it in Settings.</strong>
        </div>
      ) : (
        <>
          <section style={CARD_STYLE} data-testid="tdd-a-property-section">
            <strong style={{ fontSize: 'var(--ft-4)' }}>Property details & Tier 3 shortlist uploads</strong>
            <div style={{ display: 'grid', gridTemplateColumns: isDesktop ? 'repeat(3, 1fr)' : '1fr', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="Property name"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                placeholder="City ID"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={landlordName}
                onChange={(e) => setLandlordName(e.target.value)}
                onBlur={() => void checkPastRejections()}
                placeholder="Landlord name"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onBlur={() => void checkPastRejections()}
                placeholder="Address"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={monthlyRentRupees}
                onChange={(e) => setMonthlyRentRupees(e.target.value)}
                placeholder="Monthly rent (INR)"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={carpetAreaSqft}
                onChange={(e) => setCarpetAreaSqft(e.target.value)}
                placeholder="Carpet area (sq ft)"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <input
                type="number"
                value={rentFreeDays}
                onChange={(e) => setRentFreeDays(e.target.value)}
                placeholder="Rent-free days (DM-W311)"
                disabled={!online || !canSubmitPartA}
                style={INPUT_STYLE}
              />
              <label style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Shortlist photos (Tier 3 upload, 9336)
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  data-camera-only="true"
                  disabled={!online || !canSubmitPartA || busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadShortlistPhoto(f);
                  }}
                />
              </label>
            </div>

            {pastRejections.length > 0 ? (
              <div role="note" data-testid="past-rejection-warning" style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
                Past rejection warning (non-blocking, DM-W171): {pastRejections.length} earlier
                rejected property match(es) found in this city.
              </div>
            ) : null}

            {canSubmitPartA ? (
              <div>
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => void handleSaveDraft()}
                  style={PRIMARY_BTN_STYLE(!online || busy)}
                >
                  Save Part A draft
                </button>
              </div>
            ) : null}
          </section>

          {fieldItems.length > 0 ? (
            <section style={CARD_STYLE} data-testid="tdd-a-field-checklist">
              <strong style={{ fontSize: 'var(--ft-4)' }}>
                35 Field Checks ({CH1_CAMERA_MOBILE_ONLY_COPY})
              </strong>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Code</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Section</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Prompt</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Camera</th>
                      {fieldExtraCols.map((col) => (
                        <th key={col} style={{ textAlign: 'left', padding: '6px' }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {fieldItems.map((item) => (
                      <tr key={item.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '6px' }}>{item.item_code}</td>
                        <td style={{ padding: '6px' }}>{item.section}</td>
                        <td style={{ padding: '6px' }}>{item.prompt}</td>
                        <td style={{ padding: '6px', color: 'var(--text-muted)' }}>
                          {item.requires_photo ? CH1_CAMERA_MOBILE_ONLY_COPY : 'Optional'}
                        </td>
                        {fieldExtraCols.map((col) => (
                          <td key={col} style={{ padding: '6px' }}>
                            {formatExtraScalar(item.extra_fields_json?.[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {docItems.length > 0 ? (
            <section style={CARD_STYLE} data-testid="tdd-a-docs-checklist">
              <strong style={{ fontSize: 'var(--ft-4)' }}>
                15 Property Documents (Tier 3 upload, artifact 9374)
              </strong>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Code</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Document</th>
                      {docExtraCols.map((col) => (
                        <th key={col} style={{ textAlign: 'left', padding: '6px' }}>
                          {col}
                        </th>
                      ))}
                      <th style={{ textAlign: 'left', padding: '6px' }}>Upload</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docItems.map((doc) => (
                      <tr key={doc.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '6px' }}>{doc.item_code}</td>
                        <td style={{ padding: '6px' }}>{doc.prompt}</td>
                        {docExtraCols.map((col) => (
                          <td key={col} style={{ padding: '6px' }}>
                            {formatExtraScalar(doc.extra_fields_json?.[col])}
                          </td>
                        ))}
                        <td style={{ padding: '6px' }}>
                          <input
                            type="file"
                            disabled={!online || !canSubmitPartA || busy}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadDoc(doc.id, f);
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}

      {storeId ? (
        <>
          <InlineRevisionPanel
            storeId={storeId}
            subjectTable="tdd_assessment"
            online={online}
            initialPoints={revisions}
            onAnswered={() => void loadData()}
          />

          <section style={CARD_STYLE} data-testid="tdd-a-drop-section">
            <strong style={{ fontSize: 'var(--ft-3)' }}>Drop property (online-only, 1006)</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
              <select
                value={dropReasonCode}
                onChange={(e) =>
                  setDropReasonCode(
                    e.target.value as 'landlord_withdrew' | 'commercial_mismatch' | 'other',
                  )
                }
                disabled={!online || busy}
                style={INPUT_STYLE}
              >
                <option value="landlord_withdrew">Landlord withdrew</option>
                <option value="commercial_mismatch">Commercial mismatch</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                value={dropReason}
                onChange={(e) => setDropReason(e.target.value)}
                placeholder="Reason to drop property (min 5 chars)"
                disabled={!online || busy}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="button"
                disabled={!online || busy || dropReason.trim().length < 5}
                onClick={() => void handleDropProperty()}
                style={DANGER_BTN_STYLE(!online || busy || dropReason.trim().length < 5)}
              >
                Drop property
              </button>
            </div>
          </section>
        </>
      ) : null}
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 3. `s_ch1_tdd_b` — TDD Part B: Technical Assessment (`/stores/:storeId/ch1/tdd-b`)
// ---------------------------------------------------------------------------

export function Ch1TddBRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [riskTreatment, setRiskTreatment] = React.useState('');
  const [remainingExposure, setRemainingExposure] = React.useState('');
  const [changeSummary, setChangeSummary] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch1/tdd-b`,
      );
      setPayload(res.data);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load TDD Part B.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['store', 'tdd_assessment', 'tdd_draft', 'tdd_risk_note_confirmation', 'revision_point'],
      storeId,
    });
  }, [loadData, storeId]);

  const templateLoaded = payload?.['template_loaded'] !== false;
  const items = asArray<ChecklistTemplateItemRow>(payload?.['items'] ?? payload?.['template_items']);
  const extraCols = React.useMemo(() => collectExtraFieldKeys(items), [items]);
  const storeRec = asRecord(payload?.['store']);
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const hasRisk = payload?.['has_risk'] === true;
  const riskNoteConfirmed = Boolean(payload?.['latest_risk_note_confirmation']);
  const photoReport = asRecord(payload?.['photo_report']);
  const photoReportId = asString(photoReport?.['file_id']) || null;
  const revisions = asArray<RevisionPointView>(payload?.['revision_points']);
  const canActPartB = hasAllowedAction(me, 'ch1.tdd_b.save_submit');
  const [partBPhotoIds, setPartBPhotoIds] = React.useState<string[]>([]);

  const handleConfirmRiskNote = async (): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/ch1/tdd-b/risk-note/confirm`, {
        expected_version: storeVersion,
        risk_treatment_text: riskTreatment.trim(),
        remaining_exposure_text: remainingExposure.trim(),
      });
      setNotice('Inline risk note confirmed (DM-W138).');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not confirm risk note.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPartB = async (mode: 'initial' | 'send_back' | 'rejected'): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/ch1/tdd-b/submit`,
        {
          expected_version: storeVersion,
          mode,
          submitted_at_utc: new Date().toISOString(),
          change_summary: changeSummary.trim() || null,
          ...(partBPhotoIds.length > 0 ? { photo_file_ids: partBPhotoIds } : {}),
        },
        { storeId, screenId: 's_ch1_tdd_b', label: 'TDD Part B submit' },
      );
      if (result.queued_offline) {
        setNotice('Saved offline — TDD Part B will sync when back online.');
        return;
      }
      setNotice(`TDD Part B submitted (${mode}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not submit TDD Part B.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, !templateLoaded);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_tdd_b"
      storeId={storeId || null}
      online={online}
      offlineContext="TDD Part B risk note confirmation and submit"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1TddBDesk {...Ch1TddBDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1TddB {...Ch1TddBFixtureProps} state={boardState} />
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
        tier={2}
        scopeLabel="58 TDD Part B technical checks (artifact 9337)"
        storeId={storeId || null}
        screenId="s_ch1_tdd_b"
        artifactKindCode={9337}
        disabled={!canActPartB}
        onCaptured={(c) => setPartBPhotoIds((prev) => [...prev, c.file_id])}
      />

      {!templateLoaded ? (
        <div role="status" data-testid="tdd-b-template-missing" style={CARD_STYLE}>
          <strong>TDD Part B checklist not loaded. Project Head keeps it in Settings.</strong>
        </div>
      ) : (
        <>
          <section style={CARD_STYLE} data-testid="tdd-b-summary">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', fontSize: 'var(--ft-2)' }}>
              <span>
                <strong>Limits:</strong> Power &ge; {CH1_ENGINEERING_LIMITS_DEFAULTS.power_load_kw} kW ·
                Ceiling &ge; {CH1_ENGINEERING_LIMITS_DEFAULTS.ceiling_height_ft} ft · Area &ge;{' '}
                {CH1_ENGINEERING_LIMITS_DEFAULTS.carpet_area_sqft} sq ft · Frontage &ge;{' '}
                {CH1_ENGINEERING_LIMITS_DEFAULTS.frontage_ft} ft
              </span>
              <span>
                <strong>CFO Risk Trigger (DM-W439):</strong>{' '}
                {hasRisk ? 'Risk flagged (CFO joins Part C)' : 'Clean'}
              </span>
              {photoReportId ? (
                <a
                  href={getFileDownloadUrl(photoReportId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-accent)', fontWeight: 600 }}
                >
                  Download Part B Photo Report PDF (9376)
                </a>
              ) : null}
            </div>

            {hasRisk && canActPartB ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <strong style={{ fontSize: 'var(--ft-3)' }}>
                  Inline risk note confirmation (online-only, DM-W138)
                  {riskNoteConfirmed ? ' — Confirmed' : ' — Pending'}
                </strong>
                <input
                  type="text"
                  value={riskTreatment}
                  onChange={(e) => setRiskTreatment(e.target.value)}
                  placeholder="Risk treatment plan"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  value={remainingExposure}
                  onChange={(e) => setRemainingExposure(e.target.value)}
                  placeholder="Remaining exposure"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
                <div>
                  <button
                    type="button"
                    disabled={!online || busy || !riskTreatment.trim() || !remainingExposure.trim()}
                    onClick={() => void handleConfirmRiskNote()}
                    style={PRIMARY_BTN_STYLE(
                      !online || busy || !riskTreatment.trim() || !remainingExposure.trim(),
                    )}
                  >
                    Confirm risk note
                  </button>
                  {!online ? (
                    <span style={{ marginLeft: 'var(--sp-2)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      {CH1_ONLINE_ONLY_COPY}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            {canActPartB ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <input
                  type="text"
                  value={changeSummary}
                  onChange={(e) => setChangeSummary(e.target.value)}
                  placeholder="Optional change summary on resubmit"
                  disabled={!online || busy}
                  style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                />
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => void handleSubmitPartB('initial')}
                  style={PRIMARY_BTN_STYLE(!online || busy)}
                >
                  Submit Part B
                </button>
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => void handleSubmitPartB('send_back')}
                  style={SECONDARY_BTN_STYLE(!online || busy)}
                >
                  Resubmit send-back
                </button>
              </div>
            ) : null}
          </section>

          {items.length > 0 ? (
            <section style={CARD_STYLE} data-testid="tdd-b-checklist-table">
              <strong style={{ fontSize: 'var(--ft-4)' }}>
                58 Technical Checks ({CH1_CAMERA_MOBILE_ONLY_COPY})
              </strong>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Code</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Section</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Prompt</th>
                      <th style={{ textAlign: 'left', padding: '6px' }}>Blocker</th>
                      {extraCols.map((col) => (
                        <th key={col} style={{ textAlign: 'left', padding: '6px' }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '6px' }}>{item.item_code}</td>
                        <td style={{ padding: '6px' }}>{item.section}</td>
                        <td style={{ padding: '6px' }}>{item.prompt}</td>
                        <td style={{ padding: '6px' }}>{item.is_blocker_item ? 'Yes' : 'No'}</td>
                        {extraCols.map((col) => (
                          <td key={col} style={{ padding: '6px' }}>
                            {formatExtraScalar(item.extra_fields_json?.[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}

      {storeId ? (
        <InlineRevisionPanel
          storeId={storeId}
          subjectTable="tdd_assessment"
          online={online}
          initialPoints={revisions}
          onAnswered={() => void loadData()}
        />
      ) : null}
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. `s_ch1_tdd_c` — TDD Part C: Decision and Risk (`/stores/:storeId/ch1/tdd-c`)
// ---------------------------------------------------------------------------

export function Ch1TddCRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [reasonByTurn, setReasonByTurn] = React.useState<Record<string, string>>({});
  const [revisionPointText, setRevisionPointText] = React.useState('');
  const [revisionTargetPart, setRevisionTargetPart] = React.useState<9761 | 9762 | 9530>(9762);
  const [directionNote, setDirectionNote] = React.useState('');
  const [reconfirmReason, setReconfirmReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [versionStale, setVersionStale] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    setVersionStale(false);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch1/tdd-c`,
      );
      setPayload(res.data);
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load TDD Part C.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['store', 'approval_cycle', 'approval_turn', 'accepted_risk_entry', 'revision_point'],
      storeId,
    });
  }, [loadData, storeId]);

  const cycle = asRecord(payload?.['approval_cycle']);
  const turns = asArray<ApprovalTurnRow>(cycle?.['turns'] ?? payload?.['approval_turns']);
  const partCItems = asArray<ChecklistTemplateItemRow>(payload?.['part_c_items'] ?? payload?.['items']);
  const extraCols = React.useMemo(() => collectExtraFieldKeys(partCItems), [partCItems]);
  const acceptedRisks = asArray<Record<string, unknown>>(payload?.['accepted_risk_entries']);
  const outsideUnderstandings = asArray<Record<string, unknown>>(payload?.['outside_understandings']);
  const revisions = asArray<RevisionPointView>(payload?.['revision_points']);
  const tddAVersion = asNumber(asRecord(payload?.['tdd_a'])?.['version_no'], 1);
  const tddBVersion = asNumber(asRecord(payload?.['tdd_b'])?.['version_no'], 1);
  const waitingForPartB = !payload?.['tdd_b'] && turns.length === 0;

  const canDecide = hasAllowedAction(me, 'ch1.tdd_c.decide');
  const canOverrule = hasAllowedAction(me, 'ch1.tdd_c.overrule');

  const handleTurnTransition = async (
    turn: ApprovalTurnRow,
    toCode: 1102 | 1103 | 1104 | 1105,
  ): Promise<void> => {
    if (!storeId || !online || busy) return;
    if (
      toCode === APPROVAL_TURN_STATUS.OVERRULED_WITH_JUSTIFICATION &&
      turn.status_code === APPROVAL_TURN_STATUS.WAITING
    ) {
      setErrorMsg(
        'Cannot overrule a waiting (1101) turn. Only revision (1103) or rejected (1105) turns may be overruled.',
      );
      return;
    }
    const reasonText = (reasonByTurn[turn.id] ?? '').trim();
    if (
      (toCode === APPROVAL_TURN_STATUS.REJECTED ||
        toCode === APPROVAL_TURN_STATUS.OVERRULED_WITH_JUSTIFICATION) &&
      reasonText.length < 10
    ) {
      setErrorMsg('Enter at least 10 characters of written reason/justification.');
      return;
    }
    if (toCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION && !revisionPointText.trim()) {
      setErrorMsg('Enter at least one revision point before requesting revision.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const body =
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? {
              to_code: toCode,
              expected_version: turn.version,
              payload: { tdd_a_version_no: tddAVersion, tdd_b_version_no: tddBVersion },
            }
          : toCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION
            ? {
                to_code: toCode,
                expected_version: turn.version,
                payload: {
                  points: [
                    {
                      target_part_code: revisionTargetPart,
                      point_text: revisionPointText.trim(),
                    },
                  ],
                },
              }
            : toCode === APPROVAL_TURN_STATUS.REJECTED
              ? {
                  to_code: toCode,
                  expected_version: turn.version,
                  reason: reasonText,
                  payload: { tdd_a_version_no: tddAVersion, tdd_b_version_no: tddBVersion },
                }
              : {
                  to_code: toCode,
                  expected_version: turn.version,
                  reason: reasonText,
                  payload: {},
                };

      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/approval-turns/${encodeURIComponent(turn.id)}/transitions`,
        body,
      );
      setNotice(
        res.data['m1_emitted'] === true
          ? 'Decision recorded — M1 TDD Sign-off emitted (1005).'
          : `Turn updated to ${toCode}.`,
      );
      setRevisionPointText('');
      await loadData();
    } catch (err) {
      if (isApiClientError(err) && err.code === 'VERSION_CONFLICT') {
        setVersionStale(true);
        setErrorMsg('A newer TDD version arrived.');
      } else {
        setErrorMsg(isApiClientError(err) ? err.message : 'Could not record Part C decision.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDirection = async (): Promise<void> => {
    const cycleId = asString(cycle?.['id']);
    if (!storeId || !cycleId || !online || busy || !directionNote.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/ch1/tdd-c/direction`, {
        approval_cycle_id: cycleId,
        expected_version: asNumber(cycle?.['version'], 1),
        direction_note: directionNote.trim(),
      });
      setDirectionNote('');
      setNotice('Project Head direction recorded.');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record direction.');
    } finally {
      setBusy(false);
    }
  };

  const handleReconfirmRisk = async (
    entryId: BigIntId,
    decision: 'reconfirm' | 'withdraw',
  ): Promise<void> => {
    if (!storeId || !online || busy || reconfirmReason.trim().length < 5) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/ch1/tdd-c/reconfirm-risk`, {
        accepted_risk_entry_id: entryId,
        expected_version: asNumber(asRecord(payload?.['store'])?.['version'], 1),
        decision,
        reason: reconfirmReason.trim(),
      });
      setNotice(`Accepted risk ${decision === 'reconfirm' ? 're-confirmed' : 'withdrawn'}.`);
      setReconfirmReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not update accepted risk.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, waitingForPartB);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_tdd_c"
      storeId={storeId || null}
      online={online}
      offlineContext="TDD Part C approvals, overrule, and risk re-confirmation"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1TddCDesk {...Ch1TddCDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1TddC {...Ch1TddCFixtureProps} state={boardState} />
        )
      }
    >
      <ErrorRetryBanner
        message={errorMsg}
        onRetry={() => void loadData()}
        actionLabel={versionStale ? 'Refresh' : 'Retry'}
      />
      {notice ? (
        <div role="status" style={CARD_STYLE}>
          {notice}
        </div>
      ) : null}

      {waitingForPartB ? (
        <div role="status" style={CARD_STYLE}>
          Waiting for PM to submit TDD Part B.
        </div>
      ) : (
        <section style={CARD_STYLE} data-testid="tdd-c-turns">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <strong style={{ fontSize: 'var(--ft-4)' }}>
              Parallel Part C approval turns (online-only, DM-W19)
            </strong>
            {!online ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                {CH1_ONLINE_ONLY_COPY}
              </span>
            ) : null}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <select
              value={revisionTargetPart}
              onChange={(e) => setRevisionTargetPart(Number(e.target.value) as 9761 | 9762 | 9530)}
              disabled={!online || busy}
              style={INPUT_STYLE}
            >
              <option value={9761}>Revision target: TDD Part A (9761)</option>
              <option value={9762}>Revision target: TDD Part B (9762)</option>
              <option value={9530}>Revision target: Risk note (9530)</option>
            </select>
            <input
              type="text"
              value={revisionPointText}
              onChange={(e) => setRevisionPointText(e.target.value)}
              placeholder="Revision point text (required for Request revision)"
              disabled={!online || busy}
              style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
            />
          </div>

          {turns.map((turn) => {
            const isWaiting = turn.status_code === APPROVAL_TURN_STATUS.WAITING;
            const canOverruleTurn =
              canOverrule &&
              (turn.status_code === APPROVAL_TURN_STATUS.SENT_FOR_REVISION ||
                turn.status_code === APPROVAL_TURN_STATUS.REJECTED);
            return (
              <div
                key={turn.id}
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--sp-2)',
                }}
              >
                <div style={{ fontSize: 'var(--ft-3)', fontWeight: 600 }}>
                  {turn.approver_role_alias} ({turn.approver_role_code}) — {turn.status_alias} (
                  {turn.status_code}) · Round {turn.round_no}
                </div>
                {(canDecide && isWaiting) || canOverruleTurn ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={reasonByTurn[turn.id] ?? ''}
                      onChange={(e) =>
                        setReasonByTurn((prev) => ({ ...prev, [turn.id]: e.target.value }))
                      }
                      placeholder="Written reason / justification (min 10 chars for Reject or Overrule)"
                      disabled={!online || busy}
                      style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
                    />
                    {canDecide && isWaiting ? (
                      <>
                        <button
                          type="button"
                          disabled={!online || busy}
                          onClick={() =>
                            void handleTurnTransition(turn, APPROVAL_TURN_STATUS.APPROVED)
                          }
                          style={PRIMARY_BTN_STYLE(!online || busy)}
                        >
                          Approve TDD
                        </button>
                        <button
                          type="button"
                          disabled={!online || busy}
                          onClick={() =>
                            void handleTurnTransition(turn, APPROVAL_TURN_STATUS.SENT_FOR_REVISION)
                          }
                          style={SECONDARY_BTN_STYLE(!online || busy)}
                        >
                          Request revision
                        </button>
                        <button
                          type="button"
                          disabled={!online || busy}
                          onClick={() =>
                            void handleTurnTransition(turn, APPROVAL_TURN_STATUS.REJECTED)
                          }
                          style={DANGER_BTN_STYLE(!online || busy)}
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                    {canOverruleTurn ? (
                      <button
                        type="button"
                        disabled={!online || busy}
                        onClick={() =>
                          void handleTurnTransition(
                            turn,
                            APPROVAL_TURN_STATUS.OVERRULED_WITH_JUSTIFICATION,
                          )
                        }
                        style={SECONDARY_BTN_STYLE(!online || busy)}
                      >
                        Overrule with justification
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}

          {asNumber(cycle?.['round_no'], 1) >= 2 ? (
            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--sp-2)',
              }}
            >
              <input
                type="text"
                value={directionNote}
                onChange={(e) => setDirectionNote(e.target.value)}
                placeholder="Project Head direction after 2 rounds (H4)"
                disabled={!online || busy}
                style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
              />
              <button
                type="button"
                disabled={!online || busy || !directionNote.trim()}
                onClick={() => void handleDirection()}
                style={SECONDARY_BTN_STYLE(!online || busy || !directionNote.trim())}
              >
                Record direction
              </button>
            </div>
          ) : null}
        </section>
      )}

      {partCItems.length > 0 ? (
        <section style={CARD_STYLE} data-testid="tdd-c-fields">
          <strong style={{ fontSize: 'var(--ft-4)' }}>Part C computed fields</strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--ft-2)' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Code</th>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Field</th>
                  {extraCols.map((col) => (
                    <th key={col} style={{ textAlign: 'left', padding: '6px' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {partCItems.map((item) => (
                  <tr key={item.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '6px' }}>{item.item_code}</td>
                    <td style={{ padding: '6px' }}>{item.prompt}</td>
                    {extraCols.map((col) => (
                      <td key={col} style={{ padding: '6px' }}>
                        {formatExtraScalar(item.extra_fields_json?.[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {acceptedRisks.length > 0 ? (
        <section style={CARD_STYLE} data-testid="tdd-c-accepted-risks">
          <strong style={{ fontSize: 'var(--ft-4)' }}>Accepted risk ledger (append-only)</strong>
          <input
            type="text"
            value={reconfirmReason}
            onChange={(e) => setReconfirmReason(e.target.value)}
            placeholder="Reason to re-confirm or withdraw accepted risk (min 5 chars)"
            disabled={!online || busy}
            style={INPUT_STYLE}
          />
          {acceptedRisks.map((entry) => {
            const id = asString(entry['id']);
            const factChanged = entry['fact_changed'] === true;
            return (
              <div
                key={id}
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--sp-2)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: 'var(--sp-2)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <span>
                  {asString(entry['entry_kind_alias'], 'Accepted risk')} (
                  {asNumber(entry['entry_kind_code'], 9393)}){' '}
                  {factChanged ? '· Underlying fact changed (re-confirm required)' : ''}
                </span>
                {factChanged && canOverrule ? (
                  <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                    <button
                      type="button"
                      disabled={!online || busy || reconfirmReason.trim().length < 5}
                      onClick={() => void handleReconfirmRisk(id, 'reconfirm')}
                      style={PRIMARY_BTN_STYLE(!online || busy || reconfirmReason.trim().length < 5)}
                    >
                      Re-confirm risk
                    </button>
                    <button
                      type="button"
                      disabled={!online || busy || reconfirmReason.trim().length < 5}
                      onClick={() => void handleReconfirmRisk(id, 'withdraw')}
                      style={DANGER_BTN_STYLE(!online || busy || reconfirmReason.trim().length < 5)}
                    >
                      Withdraw M1 risk
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {outsideUnderstandings.length > 0 ? (
        <section style={CARD_STYLE} data-testid="tdd-c-outside-understandings-readonly">
          <strong style={{ fontSize: 'var(--ft-4)' }}>
            Outside understandings (read-only — decided on Handover Conditions, DM-W362)
          </strong>
          {outsideUnderstandings.map((item) => (
            <div key={asString(item['id'])} style={{ fontSize: 'var(--ft-2)' }}>
              {asString(item['condition_text'])} — {asString(item['understanding_alias'], 'Pending')}
            </div>
          ))}
        </section>
      ) : null}

      {storeId ? (
        <InlineRevisionPanel
          storeId={storeId}
          subjectTable="tdd_assessment"
          online={online}
          initialPoints={revisions}
          onAnswered={() => void loadData()}
        />
      ) : null}
    </Ch1BoardFrame>
  );
}
