// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 4 Screens 5, 6 & 7 (`specs/015-tvastra-lld/24-ch4.md` §7–§9):
// - `Ch4QualityRoute` (`s_ch4_quality`): 5 quality hold points (ServiceHub Days `1, 6, 12, 14, 16`, DM-W447),
//   dynamic `extra_fields_json` checklist columns (`DM-W458`), collapsible draft SOP (`DM-W160`),
//   Stage 3 approved 3D/GFC/VM refs (`DM-W103`), Not OK correction lifecycle (`4510`–`4540`, `H4`),
//   Stage 1–4 sign + Stage 5 GC sign + Stage 5 PM `4.L` completion (`authorise-completion`).
// - `Ch4DelayRoute` (`s_ch4_delay`): 2-day PM decision (`4.J`, DM-W306), weather auto-check `4.K` parked
//   (`DM-W130`, `DM-W402`, zero `4302`), post-miss vendor submission (`DM-W412`), return/resubmit (`DM-W32`).
// - `Ch4PointsRoute` (`s_ch4_points`): Read-only vendor points ledger (`score_event`), Zone/City/Cluster
//   filters (`DM-W460`), keyset pagination (`16` §6.1), `POST /ch4/vendor-points/export` CSV (`9987`),
//   and `"Points never trigger payments"` boundary notice (`DM-W23`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CAPTURE_SOURCE,
  DELAY_CLAIM_STATUS,
  QUALITY_STAGE_STATUS,
  type BigIntId,
  type UuidV7,
} from '@tvastar/core';
import {
  Ch4Delay,
  Ch4DelayDesk,
  Ch4DelayDeskFixtureProps,
  Ch4DelayFixtureProps,
  Ch4Points,
  Ch4PointsDesk,
  Ch4PointsDeskFixtureProps,
  Ch4PointsFixtureProps,
  Ch4Quality,
  Ch4QualityDesk,
  Ch4QualityDeskFixtureProps,
  Ch4QualityFixtureProps,
} from '../../generated/ch4';
import {
  apiGet,
  apiPatch,
  apiPost,
  buildApiUrl,
  generateUuidV7,
  getCsrfToken,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  submitOrQueueFieldMutation,
  subscribeInvalidations,
  uploadFileThreeStep,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import { LiveCameraCapture } from '../ch1/field-camera';
import {
  CARD_STYLE,
  CH4_ARTIFACT_KIND,
  CH4_ONLINE_ONLY_COPY,
  CH4_POINTS_BOUNDARY_NOTICE,
  CH4_QUALITY_STAGE_META,
  CH4_WEATHER_PARKED_NOTICE,
  Ch4ActionNotice,
  Ch4ErrorRetryBanner,
  Ch4ScreenFrame,
  DANGER_BTN_STYLE,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  QUALITY_CORRECTION_STATUS,
  SECONDARY_BTN_STYLE,
  TABLE_CELL_STYLE,
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  collectCh4ExtraColumns,
  deriveCh4BoardState,
  formatExtraScalar,
  isStoreFrozen,
  todayIstDate,
} from './shared';

// ---------------------------------------------------------------------------
// 5. `s_ch4_quality` — Quality Stage (`/stores/:storeId/ch4/quality/:stageNo`)
// ---------------------------------------------------------------------------

export function Ch4QualityRoute(): React.ReactElement {
  const { storeId = '', stageNo: rawStageNo = '1' } = useParams<{
    storeId: string;
    stageNo?: string;
  }>();
  const parsedStage = Number.parseInt(rawStageNo, 10);
  const stageNo: 1 | 2 | 3 | 4 | 5 =
    parsedStage === 2 || parsedStage === 3 || parsedStage === 4 || parsedStage === 5
      ? parsedStage
      : 1;

  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [openHowToId, setOpenHowToId] = React.useState<string | null>(null);
  const [signNote, setSignNote] = React.useState('');

  // Vendor fix note & optional fix photo per correction
  const [fixNoteByCorrId, setFixNoteByCorrId] = React.useState<Record<string, string>>({});
  const [retestPhotoByCorrId, setRetestPhotoByCorrId] = React.useState<Record<string, UuidV7 | null>>({});
  const [retestNoteByCorrId, setRetestNoteByCorrId] = React.useState<Record<string, string>>({});
  const [fixPhotoByCorrId, setFixPhotoByCorrId] = React.useState<Record<string, UuidV7 | null>>({});

  // PM exception assignee override per correction
  const [reassignVendorByCorrId, setReassignVendorByCorrId] = React.useState<Record<string, string>>({});
  const [reassignPoTypeByCorrId, setReassignPoTypeByCorrId] = React.useState<Record<string, string>>({});
  const [reassignReasonByCorrId, setReassignReasonByCorrId] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch4/quality/${stageNo}`,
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
  }, [storeId, stageNo, tick]);

  React.useEffect(() => {
    if (!storeId) return;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: [
        'quality_stage',
        'quality_stage_signature',
        'quality_check_correction',
        'checklist_item_answer',
        'store',
      ],
    });
  }, [storeId, reload]);

  const stageRail = asArray<Record<string, unknown>>(data?.['stage_rail']);
  const stage = asRecord(data?.['stage']);
  const template = asRecord(data?.['template']);
  const checks = asArray<Record<string, unknown>>(data?.['checks']);
  const discrepancies = asArray<Record<string, unknown>>(data?.['activity_discrepancies']);
  const designRef = asRecord(data?.['approved_design_ref']);
  const signing = asRecord(data?.['signing']);
  const slots = asArray<Record<string, unknown>>(signing?.['slots']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const stageStatus = asNumber(stage?.['status_code'], QUALITY_STAGE_STATUS.LOCKED);
  const stageVersion = asNumber(stage?.['version'], 1);
  const templateLoaded = asBoolean(template?.['loaded'], false);
  const howToIsDraft = asBoolean(template?.['how_to_is_draft'], false);
  const signingEnabled = asBoolean(signing?.['signing_enabled'], false);
  const frozen = isStoreFrozen(data);

  const extraCheckCols = React.useMemo(() => collectCh4ExtraColumns(checks), [checks]);
  const stageMeta = CH4_QUALITY_STAGE_META[stageNo - 1] ?? CH4_QUALITY_STAGE_META[0]!;

  const isEmpty = data !== null && (!templateLoaded || checks.length === 0);
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const handleUploadFixPhoto = async (corrId: BigIntId, file: File): Promise<void> => {
    if (!online || busy || !storeId) return;
    setBusy(true);
    setError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH4_ARTIFACT_KIND.QUALITY_RETEST_PHOTO,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setFixPhotoByCorrId((prev) => ({ ...prev, [corrId]: done.file_id }));
      setActionMsg(`Uploaded optional fix proof (${file.name}).`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRetest = async (corr: Record<string, unknown>, passed: boolean): Promise<void> => {
    const corrId = asString(corr['id']);
    const photoId = retestPhotoByCorrId[corrId];
    if (!busy && storeId && corrId && photoId) {
      setBusy(true);
      setError(null);
      setActionMsg(null);
      try {
        const result = await submitOrQueueFieldMutation(
          'POST',
          `/stores/${encodeURIComponent(storeId)}/corrections/${encodeURIComponent(corrId)}/transitions`,
          {
            to_code: passed
              ? QUALITY_CORRECTION_STATUS.RETEST_PASSED
              : QUALITY_CORRECTION_STATUS.RETEST_FAILED,
            expected_version: asNumber(corr['version'], 1),
            retest_photo_file_id: photoId,
            ...((retestNoteByCorrId[corrId] ?? '').trim()
              ? { retest_note: (retestNoteByCorrId[corrId] ?? '').trim() }
              : {}),
          },
          { storeId, screenId: 's_ch4_quality', label: `PM retest for correction ${corrId}` },
        );
        setActionMsg(
          result.queued_offline
            ? 'Saved offline — PM retest will sync when back online.'
            : passed
              ? 'Retest passed (4530).'
              : 'Retest failed (4540) — returned to vendor.',
        );
        reload();
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    }
  };

  const handleRecordVendorFix = async (corr: Record<string, unknown>): Promise<void> => {
    const corrId = asString(corr['id']);
    const note = (fixNoteByCorrId[corrId] ?? '').trim();
    if (!online || busy || !storeId || !corrId || note.length < 3) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/corrections/${encodeURIComponent(corrId)}/transitions`,
        {
          to_code: QUALITY_CORRECTION_STATUS.VENDOR_FIX_RECORDED,
          expected_version: asNumber(corr['version'], 1),
          fix_note: note,
          fix_photo_file_id: fixPhotoByCorrId[corrId] ?? null,
        },
        { storeId, screenId: 's_ch4_quality', label: `Vendor fix for correction ${corrId}` },
      );
      setFixNoteByCorrId((prev) => ({ ...prev, [corrId]: '' }));
      setActionMsg(
        result.queued_offline
          ? 'Saved offline — vendor fix will sync when back online.'
          : 'Vendor fix recorded (4520). Routed to PM for fresh camera retest.',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReassignCorrection = async (corr: Record<string, unknown>): Promise<void> => {
    const corrId = asString(corr['id']);
    const vendorId = (reassignVendorByCorrId[corrId] ?? '').trim();
    const poType = Number.parseInt(reassignPoTypeByCorrId[corrId] ?? '9101', 10);
    const reason = (reassignReasonByCorrId[corrId] ?? '').trim();
    if (!online || busy || !storeId || !corrId || !vendorId || reason.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPatch<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/quality-stages/${stageNo}/corrections/${encodeURIComponent(corrId)}/assignee`,
        {
          expected_version: asNumber(corr['version'], 1),
          assigned_vendor_company_id: vendorId,
          assigned_po_type_code: poType,
          reason,
        },
      );
      setReassignReasonByCorrId((prev) => ({ ...prev, [corrId]: '' }));
      setActionMsg('Correction reassigned to selected vendor.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSignStage = async (authorisesCompletion: boolean): Promise<void> => {
    if (!online || busy || !storeId || frozen || !signingEnabled) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      // Stage 5 PM completion strictly uses `/quality-stages/5/authorise-completion` (4.L, DM-W433).
      const path =
        stageNo === 5 && authorisesCompletion
          ? `/stores/${encodeURIComponent(storeId)}/quality-stages/5/authorise-completion`
          : `/stores/${encodeURIComponent(storeId)}/quality-stages/${stageNo}/sign`;
      const res = await apiPost<Record<string, unknown>>(path, {
        expected_version: stageVersion,
        note: signNote.trim() || null,
      });
      setSignNote('');
      const completed = asBoolean(res.data['construction_completed']);
      const nextStage = asNullableNumber(res.data['next_stage_opened']);
      setActionMsg(
        completed
          ? 'Stage 5 & 4.L completion signed. Construction accepted — Ch 5 takeovers and Ch 6 15-day final bill clock opened.'
          : nextStage
            ? `Stage ${stageNo} signed (4203). Stage ${nextStage} is now open (4202).`
            : `Signature recorded on Stage ${stageNo}. Waiting on remaining required signers.`,
      );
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
      : 'Could not load quality hold-point stage.'
    : null;

  const sid = encodeURIComponent(storeId);

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_quality"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Signing quality stages, 4.L completion, and recording fixes"
      me={me}
      stageData={data}
      isFrozen={frozen}
      activeStageNo={stageNo}
      board={
        isDesktop ? (
          <Ch4QualityDesk {...Ch4QualityDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Quality {...Ch4QualityFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* 5 Hold-Point Stage Rail (`4.B`, `4.F`, `4.G`, `4.H`, `4.I` / `4.L`) */}
      <section style={CARD_STYLE} aria-label="Quality stage switcher">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          {CH4_QUALITY_STAGE_META.map((meta) => {
            const railRow = stageRail.find((r) => asNumber(r['stage_no']) === meta.stageNo);
            const bDay = asNumber(railRow?.['baseline_day'], meta.occBaselineDay);
            const stCode = asNumber(railRow?.['status_code'], QUALITY_STAGE_STATUS.LOCKED);
            const isCurrent = meta.stageNo === stageNo;
            return (
              <Link
                key={meta.stageNo}
                to={`/stores/${sid}/ch4/quality/${meta.stageNo}`}
                aria-current={isCurrent ? 'page' : undefined}
                style={{
                  padding: '6px 10px',
                  borderRadius: '4px',
                  border: isCurrent
                    ? '1px solid var(--border-accent)'
                    : '1px solid var(--border-subtle)',
                  background: isCurrent ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
                  color: isCurrent ? 'var(--text-heading)' : 'var(--text-muted)',
                  fontSize: 'var(--ft-2)',
                  fontWeight: isCurrent ? 700 : 600,
                  textDecoration: 'none',
                }}
              >
                Stage {meta.stageNo} ({meta.stepKey}) · D{bDay} ·{' '}
                {asString(railRow?.['status_alias'], stCode === 4203 ? 'Signed' : stCode === 4202 ? 'Open' : 'Locked')}
              </Link>
            );
          })}
          {asBoolean(perms['can_open_checklist_settings']) ? (
            <Link
              to="/settings/lists/17"
              style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}
            >
              Open checklist Settings (List 17)
            </Link>
          ) : null}
        </div>

        <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Stage {stageNo}: {stageMeta.title} ({stageMeta.stepKey})
          </strong>{' '}
          · Baseline Day {asNumber(stage?.['baseline_day'], stageMeta.occBaselineDay)} ·{' '}
          {asString(stage?.['status_alias'], 'Locked')} ({stageStatus}) · Signers:{' '}
          {stageMeta.signersHint}
          {asBoolean(stage?.['first_time_pass_eligible']) ? ' · First-time pass eligible (+10)' : ' · Retest recorded (0 first-time bonus)'}
        </div>
      </section>

      {/* Locked Stage Banner (DM-W11) */}
      {stageStatus === QUALITY_STAGE_STATUS.LOCKED ? (
        <section style={CARD_STYLE} role="status" data-testid="ch4-quality-locked">
          <strong style={{ color: 'var(--text-accent)' }}>
            Stage {stageNo} locked until Stage {Math.max(1, stageNo - 1)} is signed.
          </strong>
          {asNullableString(stage?.['locked_reason']) ? (
            <span style={{ fontSize: 'var(--ft-2)' }}>{asString(stage?.['locked_reason'])}</span>
          ) : null}
          {stageNo > 1 ? (
            <Link
              to={`/stores/${sid}/ch4/quality/${stageNo - 1}`}
              style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
            >
              Jump to Stage {stageNo - 1}
            </Link>
          ) : null}
        </section>
      ) : null}

      {/* Camera-first web notice (DM-W309) */}
      <div
        role="note"
        data-testid="ch4-quality-camera-notice"
        style={{
          border: '1px solid var(--border-accent)',
          background: 'var(--surface-accent-soft)',
          padding: 'var(--sp-3) var(--sp-4)',
          borderRadius: 'var(--r-sm, 6px)',
          fontSize: 'var(--ft-2)',
          color: 'var(--text-heading)',
        }}
      >
        <strong>Strict camera-first inspection (DM-W309):</strong> Field check photos (9348) and
        fresh PM retest photos (9349) are clicked live from this device camera (GPS + IST + login
        stamped; queued offline in basements and synced when back online).
      </div>

      {/* Stage 3 Approved 3D Renders, GFC & VM Files Inline (DM-W103) */}
      {stageNo === 3 && designRef ? (
        <section style={CARD_STYLE} aria-label="Approved design references" data-testid="ch4-stage3-design-ref">
          <strong style={{ color: 'var(--text-heading)' }}>
            Approved Design Pack v{asNumber(designRef['design_pack_version_no'], 1)} (DM-W103)
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
            {asNullableString(designRef['render_file_id']) ? (
              <a
                href={getFileDownloadUrl(asString(designRef['render_file_id']))}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--text-accent)', fontWeight: 600 }}
              >
                Open 3D Render
              </a>
            ) : null}
            {asNullableString(designRef['gfc_file_id']) ? (
              <a
                href={getFileDownloadUrl(asString(designRef['gfc_file_id']))}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--text-accent)', fontWeight: 600 }}
              >
                Open GFC Drawing
              </a>
            ) : null}
            {asArray<Record<string, unknown>>(designRef['vm_files']).map((vm, i) => (
              <a
                key={`${asString(vm['file_id'])}-${i}`}
                href={getFileDownloadUrl(asString(vm['file_id']))}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--text-accent)' }}
              >
                VM: {asString(vm['vm_slot_alias'])}
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {/* Non-blocking Activity Discrepancies Warning (G-ch4-12) */}
      {discrepancies.length > 0 ? (
        <section style={CARD_STYLE} role="note" data-testid="ch4-quality-discrepancies">
          <strong style={{ color: 'var(--text-accent)' }}>
            Schedule Discrepancy Warning (non-blocking, G-ch4-12)
          </strong>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--ft-2)' }}>
            {discrepancies.map((d) => (
              <li key={asString(d['activity_id'])}>
                <strong>{asString(d['activity_code'])}</strong> — {asString(d['title'])} (planned{' '}
                {asString(d['planned_end_date'])}, currently {asString(d['status_alias'])})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Checklist Table with Dynamic extra_fields_json Columns (DM-W458) */}
      {!templateLoaded && data !== null ? (
        <section style={CARD_STYLE} role="status" data-testid="ch4-quality-no-template">
          <strong style={{ color: 'var(--text-danger)' }}>
            No quality checklist loaded for Stage {stageNo} — Project Head must upload List 17 in
            Settings.
          </strong>
        </section>
      ) : checks.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Stage quality checks" data-testid="ch4-quality-checks">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
            <strong style={{ color: 'var(--text-heading)' }}>
              Quality Checks ({checks.length} items · List 17 v
              {asNullableNumber(template?.['master_version_no']) ?? 1})
            </strong>
            {howToIsDraft ? (
              <span
                style={{
                  fontSize: 'var(--ft-2)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-accent)',
                  color: 'var(--text-accent)',
                }}
              >
                Draft SOP — awaiting Projects confirmation (DM-W160)
              </span>
            ) : null}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={TABLE_CELL_STYLE}>Item</th>
                  <th style={TABLE_CELL_STYLE}>Check Prompt &amp; SOP</th>
                  <th style={TABLE_CELL_STYLE}>NA</th>
                  <th style={TABLE_CELL_STYLE}>Answer &amp; Camera Proof (9301)</th>
                  <th style={TABLE_CELL_STYLE}>Correction / Retest</th>
                  {extraCheckCols.map((col) => (
                    <th key={col} style={TABLE_CELL_STYLE}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {checks.map((chk) => {
                  const itemId = asString(chk['template_item_id']);
                  const howTo = asRecord(chk['how_to']);
                  const answer = asRecord(chk['answer']);
                  const corr = asRecord(chk['correction']);
                  const extraMap = asRecord(chk['extra_fields_json']);
                  const corrId = asNullableString(corr?.['id']);
                  const corrStatus = asNumber(corr?.['status_code'], 0);
                  const corrOpen =
                    corrStatus === QUALITY_CORRECTION_STATUS.OPEN ||
                    corrStatus === QUALITY_CORRECTION_STATUS.RETEST_FAILED;

                  return (
                    <tr key={itemId}>
                      <td style={TABLE_CELL_STYLE}>
                        <strong>{asString(chk['item_code'])}</strong>
                        <div style={{ color: 'var(--text-muted)' }}>{asString(chk['section'])}</div>
                        {asBoolean(chk['is_critical']) ? (
                          <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>Critical</span>
                        ) : null}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <div>{asString(chk['prompt'])}</div>
                        {howTo ? (
                          <div style={{ marginTop: '4px' }}>
                            <button
                              type="button"
                              onClick={() => setOpenHowToId(openHowToId === itemId ? null : itemId)}
                              style={{ ...SECONDARY_BTN_STYLE(false), minHeight: '28px', padding: '0 8px' }}
                            >
                              {openHowToId === itemId ? 'Hide how-to' : 'How to check'}
                            </button>
                            {openHowToId === itemId ? (
                              <div style={{ marginTop: '6px', color: 'var(--text-muted)' }}>
                                <div>{asString(howTo['how_to_check'])}</div>
                                <div>
                                  <strong>Pass when:</strong> {asString(howTo['pass_when'])}
                                </div>
                                <div>
                                  <strong>Evidence:</strong> {asString(howTo['evidence'])}
                                </div>
                                <div>
                                  <strong>If fails:</strong> {asString(howTo['if_it_fails'])}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {asBoolean(chk['allow_na']) ? 'Allowed' : 'No'}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {answer ? (
                          <div>
                            <strong>
                              {asString(answer['result_alias'])} ({asNumber(answer['result_code'])})
                            </strong>
                            <div>
                              <a
                                href={getFileDownloadUrl(asString(answer['photo_file_id']))}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: 'var(--text-accent)' }}
                              >
                                Camera photo ({asString(answer['answered_by_name'])})
                              </a>
                            </div>
                            {asNullableString(answer['remark']) ? (
                              <div style={{ color: 'var(--text-muted)' }}>{asString(answer['remark'])}</div>
                            ) : null}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Not captured yet</span>
                        )}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {corr && corrId ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div>
                              <strong>
                                {asString(corr['status_alias'])} ({corrStatus})
                              </strong>{' '}
                              · {asNullableString(corr['assigned_vendor_name']) ?? 'Assigned vendor'}
                              {asNumber(corr['retest_round'], 0) > 0
                                ? ` · Retest #${asNumber(corr['retest_round'])}`
                                : ''}
                              {asNullableString(corr['escalated_at']) ? (
                                <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>
                                  {' '}
                                  · Escalated to Project Head (H4)
                                </span>
                              ) : null}
                            </div>
                            {asNullableString(corr['finding_note']) ? (
                              <div style={{ color: 'var(--text-muted)' }}>
                                Finding: {asString(corr['finding_note'])}
                              </div>
                            ) : null}
                            {corrOpen &&
                            (hasAllowedAction(me, 'ch4.qual.sign') ||
                              hasAllowedAction(me, 'ch4.quality.fix')) ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <input
                                  type="text"
                                  placeholder="Vendor fix note"
                                  disabled={!online || busy}
                                  value={fixNoteByCorrId[corrId] ?? ''}
                                  onChange={(e) =>
                                    setFixNoteByCorrId((prev) => ({
                                      ...prev,
                                      [corrId]: e.target.value,
                                    }))
                                  }
                                  style={INPUT_STYLE}
                                />
                                <LiveCameraCapture
                                  storeId={storeId ?? null}
                                  screenId="s_ch4_quality"
                                  artifactKindCode={CH4_ARTIFACT_KIND.QUALITY_RETEST_PHOTO}
                                  label={`Fix proof for correction ${corrId}`}
                                  disabled={busy}
                                  onCaptured={(c) =>
                                    setFixPhotoByCorrId((prev) => ({ ...prev, [corrId]: c.file_id as UuidV7 }))
                                  }
                                />
                                <button
                                  type="button"
                                  disabled={!online || busy || (fixNoteByCorrId[corrId] ?? '').trim().length < 3}
                                  onClick={() => void handleRecordVendorFix(corr)}
                                  style={SECONDARY_BTN_STYLE(
                                    !online || busy || (fixNoteByCorrId[corrId] ?? '').trim().length < 3,
                                  )}
                                >
                                  Record fix (4520)
                                </button>
                              </div>
                            ) : null}
                            {corrStatus === QUALITY_CORRECTION_STATUS.VENDOR_FIX_RECORDED &&
                            (asBoolean(perms['can_inspect']) || asBoolean(perms['can_capture_quality'])) ? (
                              <div
                                data-testid={`ch4-pm-retest-${corrId}`}
                                style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}
                              >
                                <LiveCameraCapture
                                  storeId={storeId ?? null}
                                  screenId="s_ch4_quality"
                                  artifactKindCode={CH4_ARTIFACT_KIND.QUALITY_RETEST_PHOTO}
                                  label={`PM retest photo for correction ${corrId}`}
                                  buttonLabel="Click fresh PM retest photo (9349)"
                                  disabled={busy}
                                  onCaptured={(c) =>
                                    setRetestPhotoByCorrId((prev) => ({ ...prev, [corrId]: c.file_id as UuidV7 }))
                                  }
                                />
                                <input
                                  type="text"
                                  placeholder="Retest note (optional)"
                                  value={retestNoteByCorrId[corrId] ?? ''}
                                  onChange={(e) =>
                                    setRetestNoteByCorrId((prev) => ({ ...prev, [corrId]: e.target.value }))
                                  }
                                  style={INPUT_STYLE}
                                />
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    type="button"
                                    disabled={busy || !retestPhotoByCorrId[corrId]}
                                    onClick={() => void handleRetest(corr, true)}
                                    style={PRIMARY_BTN_STYLE(busy || !retestPhotoByCorrId[corrId])}
                                  >
                                    Retest pass (4530)
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy || !retestPhotoByCorrId[corrId]}
                                    onClick={() => void handleRetest(corr, false)}
                                    style={DANGER_BTN_STYLE(busy || !retestPhotoByCorrId[corrId])}
                                  >
                                    Retest fail (4540)
                                  </button>
                                </div>
                              </div>
                            ) : null}
                            {corrStatus !== QUALITY_CORRECTION_STATUS.RETEST_PASSED &&
                            asBoolean(perms['can_inspect']) ? (
                              <details>
                                <summary style={{ cursor: 'pointer', color: 'var(--text-muted)' }}>
                                  Exception: reassign vendor
                                </summary>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                                  <input
                                    type="text"
                                    placeholder="Vendor company ID"
                                    disabled={!online || busy}
                                    value={reassignVendorByCorrId[corrId] ?? ''}
                                    onChange={(e) =>
                                      setReassignVendorByCorrId((prev) => ({
                                        ...prev,
                                        [corrId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                  <input
                                    type="number"
                                    placeholder="PO type (e.g. 9101)"
                                    disabled={!online || busy}
                                    value={reassignPoTypeByCorrId[corrId] ?? '9101'}
                                    onChange={(e) =>
                                      setReassignPoTypeByCorrId((prev) => ({
                                        ...prev,
                                        [corrId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                  <input
                                    type="text"
                                    placeholder="Reassignment reason (min 5 chars)"
                                    disabled={!online || busy}
                                    value={reassignReasonByCorrId[corrId] ?? ''}
                                    onChange={(e) =>
                                      setReassignReasonByCorrId((prev) => ({
                                        ...prev,
                                        [corrId]: e.target.value,
                                      }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                  <button
                                    type="button"
                                    disabled={
                                      !online ||
                                      busy ||
                                      !(reassignVendorByCorrId[corrId] ?? '').trim() ||
                                      (reassignReasonByCorrId[corrId] ?? '').trim().length < 5
                                    }
                                    onClick={() => void handleReassignCorrection(corr)}
                                    style={SECONDARY_BTN_STYLE(
                                      !online ||
                                        busy ||
                                        !(reassignVendorByCorrId[corrId] ?? '').trim() ||
                                        (reassignReasonByCorrId[corrId] ?? '').trim().length < 5,
                                    )}
                                  >
                                    Reassign
                                  </button>
                                </div>
                              </details>
                            ) : null}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      {extraCheckCols.map((col) => (
                        <td key={col} style={TABLE_CELL_STYLE}>
                          {formatExtraScalar(extraMap?.[col])}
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

      {/* Required Signature Slots & 4.L Day-16 Completion (online-only H6) */}
      <section style={CARD_STYLE} aria-label="Stage signing" data-testid="ch4-quality-signing">
        <strong style={{ color: 'var(--text-heading)' }}>
          Stage {stageNo} Signatures (Online-Only)
        </strong>
        {!signingEnabled && asNullableString(signing?.['blocking_summary']) ? (
          <div role="status" style={{ fontSize: 'var(--ft-2)', color: 'var(--text-danger)' }}>
            {asString(signing?.['blocking_summary'])}
          </div>
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-2)' }}>
          {slots.map((slot) => {
            const signed = asBoolean(slot['signed']);
            const callerCanSign = asBoolean(slot['caller_can_sign']);
            const authComp = asBoolean(slot['authorises_completion']);
            const disabled = !online || busy || frozen || !signingEnabled || signed;

            return (
              <div
                key={asString(slot['slot_id'])}
                style={{
                  border: `1px solid ${signed ? 'var(--text-success)' : 'var(--border-default)'}`,
                  borderRadius: '4px',
                  padding: 'var(--sp-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asString(slot['signer_role_alias'])}
                  {asNullableString(slot['vendor_name']) ? ` — ${asString(slot['vendor_name'])}` : ''}
                </strong>
                <span>
                  {signed
                    ? `Signed by ${asNullableString(slot['signed_by_name']) ?? 'Signer'} at ${asNullableString(slot['signed_at']) ?? '—'}`
                    : 'Unsigned'}
                </span>
                {callerCanSign && !signed ? (
                  <>
                    <input
                      type="text"
                      placeholder="Optional sign-off note"
                      disabled={disabled}
                      value={signNote}
                      onChange={(e) => setSignNote(e.target.value)}
                      style={INPUT_STYLE}
                    />
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void handleSignStage(authComp)}
                      style={PRIMARY_BTN_STYLE(disabled)}
                    >
                      {stageNo === 5 && authComp
                        ? 'Sign Stage 5 & authorise completion (4.L)'
                        : `Sign Stage ${stageNo}`}
                    </button>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
        {!online ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            {CH4_ONLINE_ONLY_COPY}
          </span>
        ) : null}
      </section>
    </Ch4ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. `s_ch4_delay` — Delay Record (`4.J`, `4.K` Weather Parked DM-W402)
// ---------------------------------------------------------------------------

export function Ch4DelayRoute(): React.ReactElement {
  const { storeId = '', claimId } = useParams<{ storeId: string; claimId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Action 1: Vendor submit delay reason (`4.J`)
  const [selectedActivityId, setSelectedActivityId] = React.useState<string>('');
  const [missedDate, setMissedDate] = React.useState<string>(() => todayIstDate());
  const [delayCauseCode, setDelayCauseCode] = React.useState<number>(9201);
  const [vendorReasonText, setVendorReasonText] = React.useState<string>('');
  const [daysClaimed, setDaysClaimed] = React.useState<string>('1');
  const [evidenceFileIds, setEvidenceFileIds] = React.useState<UuidV7[]>([]);

  // Action 2: PM decide / return / reject per claim
  const [approveDaysByClaim, setApproveDaysByClaim] = React.useState<Record<string, string>>({});
  const [pmOverrideCodeByClaim, setPmOverrideCodeByClaim] = React.useState<Record<string, number>>({});
  const [pmOverrideTextByClaim, setPmOverrideTextByClaim] = React.useState<Record<string, string>>({});
  const [pmNoteByClaim, setPmNoteByClaim] = React.useState<Record<string, string>>({});
  const [rejectReasonByClaim, setRejectReasonByClaim] = React.useState<Record<string, string>>({});
  const [returnPointByClaim, setReturnPointByClaim] = React.useState<Record<string, string>>({});

  // Action 3: Vendor resubmit returned claim (`4310 -> 4301`, DM-W32)
  const [resubmitReplyByPointId, setResubmitReplyByPointId] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch4/delays`,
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
      tables: ['delay_claim', 'delay_claim_version', 'revision_point'],
    });
  }, [storeId, reload]);

  const delayReasons = asArray<Record<string, unknown>>(data?.['delay_reasons']);
  const unexplainedMisses = asArray<Record<string, unknown>>(data?.['unexplained_misses']);
  const claims = asArray<Record<string, unknown>>(data?.['claims']);
  const pmDecisionLimitDays = asNumber(data?.['pm_decision_limit_days'], 2);
  const frozen = isStoreFrozen(data);

  const canSubmitDelay =
    hasAllowedAction(me, 'ch4.delay.submit') || me === null;
  const canDecideDelay =
    hasAllowedAction(me, 'ch4.delay.pm_decide') || hasAllowedAction(me, 'ch4.delay.decide');

  const focusedClaim = claimId
    ? claims.find((c) => asString(c['id']) === claimId) ?? null
    : null;
  const focusedDecided =
    focusedClaim !== null &&
    (asNumber(focusedClaim['status_code']) === DELAY_CLAIM_STATUS.APPROVED_BY_PM ||
      asNumber(focusedClaim['status_code']) === DELAY_CLAIM_STATUS.NOT_APPROVED);

  const isEmpty = data !== null && claims.length === 0 && unexplainedMisses.length === 0;
  const baseBoardState = deriveCh4BoardState(online, error, isEmpty);
  const boardState: 'main' | 'decided' | 'empty' | 'failed' | 'offline' =
    baseBoardState === 'main' && focusedDecided ? 'decided' : baseBoardState;

  const selectedReasonMeta = delayReasons.find((r) => asNumber(r['code']) === delayCauseCode);
  const noteRequired = asBoolean(selectedReasonMeta?.['note_required'], delayCauseCode === 9210);

  const handleUploadEvidence = async (file: File): Promise<void> => {
    if (!online || busy || !storeId) return;
    setBusy(true);
    setError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH4_ARTIFACT_KIND.DELAY_CLAIM_PROOF,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setEvidenceFileIds((prev) => [...prev, done.file_id]);
      setActionMsg(`Attached delay proof (${file.name}).`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDelay = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const days = Number.parseInt(daysClaimed, 10);
    if (
      !online ||
      busy ||
      !storeId ||
      !Number.isFinite(days) ||
      days < 1 ||
      (noteRequired && vendorReasonText.trim().length < 5)
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/delay-claims`,
        {
          schedule_activity_id: selectedActivityId || null,
          missed_date: missedDate,
          delay_cause_code: delayCauseCode,
          vendor_reason_text: vendorReasonText.trim(),
          days_claimed: days,
          evidence_file_ids: evidenceFileIds.length > 0 ? evidenceFileIds : undefined,
        },
      );
      setVendorReasonText('');
      setEvidenceFileIds([]);
      setActionMsg(
        `Delay reason submitted (4301). PM 2-calendar-day decision clock (${pmDecisionLimitDays}d) started.`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // Strictly only 4303 (Approve), 4304 (Reject), or 4310 (Return) — NEVER parked 4302 (`DM-W402`).
  const handlePmDecide = async (
    claim: Record<string, unknown>,
    toCode: 4303 | 4304 | 4310,
  ): Promise<void> => {
    const cid = asString(claim['id']);
    if (!online || busy || !storeId || !cid || frozen) return;

    let body: Record<string, unknown>;
    if (toCode === DELAY_CLAIM_STATUS.APPROVED_BY_PM) {
      const daysApproved =
        Number.parseInt(approveDaysByClaim[cid] ?? String(asNumber(claim['days_claimed'], 1)), 10) || 1;
      const overrideCode = pmOverrideCodeByClaim[cid] || null;
      body = {
        to_code: 4303,
        expected_version: asNumber(claim['version'], 1),
        days_approved: daysApproved,
        pm_corrected_cause_code: overrideCode,
        pm_corrected_reason_text: (pmOverrideTextByClaim[cid] ?? '').trim() || null,
        pm_decision_note: (pmNoteByClaim[cid] ?? '').trim() || null,
      };
    } else if (toCode === DELAY_CLAIM_STATUS.NOT_APPROVED) {
      const reason = (rejectReasonByClaim[cid] ?? '').trim();
      if (reason.length < 5) return;
      body = {
        to_code: 4304,
        expected_version: asNumber(claim['version'], 1),
        rejection_reason: reason,
      };
    } else {
      const point = (returnPointByClaim[cid] ?? '').trim();
      if (point.length < 5) return;
      body = {
        to_code: 4310,
        expected_version: asNumber(claim['version'], 1),
        points: [{ part_ref: 'Delay reason', point_text: point }],
      };
    }

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/delay-claims/${encodeURIComponent(cid)}/transitions`,
        body,
      );
      setActionMsg(
        toCode === 4303
          ? 'Delay claim approved by PM (4303). Baseline planned dates stay unchanged.'
          : toCode === 4304
            ? 'Delay claim not approved (4304) with written reason.'
            : 'Delay claim returned to vendor for correction (4310).',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleVendorResubmit = async (claim: Record<string, unknown>): Promise<void> => {
    const cid = asString(claim['id']);
    if (!online || busy || !storeId || !cid) return;
    const pts = asArray<Record<string, unknown>>(claim['revision_points']);
    const replies = pts.map((pt) => {
      const ptId = asString(pt['id']);
      return {
        revision_point_id: ptId,
        reply_text: (resubmitReplyByPointId[ptId] ?? asString(pt['reply_text'])).trim() || null,
        reply_file_id: asNullableString(pt['reply_file_id']),
      };
    });
    if (replies.some((r) => !r.reply_text && !r.reply_file_id)) {
      setError(new Error('Answer every returned point before resubmitting (DM-W32).'));
      return;
    }

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/delay-claims/${encodeURIComponent(cid)}/transitions`,
        {
          to_code: DELAY_CLAIM_STATUS.REQUESTED,
          expected_version: asNumber(claim['version'], 1),
          replies,
        },
      );
      setActionMsg('Corrected delay claim resubmitted to PM (4310 → 4301).');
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
      : error instanceof Error
        ? error.message
        : 'Could not load delay records.'
    : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_delay"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Submitting or deciding delay claims"
      me={me}
      stageData={data}
      isFrozen={frozen}
      board={
        isDesktop ? (
          <Ch4DelayDesk {...Ch4DelayDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Delay {...Ch4DelayFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* Parked 4.K Weather Auto-Check Notice (DM-W130, DM-W402) */}
      <div
        role="note"
        data-testid="ch4-weather-parked-notice"
        style={{
          border: '1px solid var(--border-accent)',
          background: 'var(--surface-accent-soft)',
          padding: 'var(--sp-3) var(--sp-4)',
          borderRadius: 'var(--r-sm, 6px)',
          fontSize: 'var(--ft-2)',
          color: 'var(--text-heading)',
        }}
      >
        <strong>4.J PM Decision ({pmDecisionLimitDays} calendar days):</strong>{' '}
        {CH4_WEATHER_PARKED_NOTICE}
      </div>

      {/* Unexplained Misses Strip (DM-W129, DM-W412) */}
      {unexplainedMisses.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Unexplained missed activities">
          <strong style={{ color: 'var(--text-heading)' }}>
            Unexplained Missed Activities ({unexplainedMisses.length})
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Waiting on vendor reason (no submission limit; miss counts against vendor until approved).
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            {unexplainedMisses.map((miss) => {
              const actId = asString(miss['schedule_activity_id']);
              return (
                <button
                  key={actId}
                  type="button"
                  onClick={() => {
                    setSelectedActivityId(actId);
                    setMissedDate(asString(miss['planned_end_date'], todayIstDate()));
                  }}
                  style={SECONDARY_BTN_STYLE(false)}
                >
                  Prefill: {asString(miss['activity_code'])} ({asString(miss['planned_end_date'])})
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Submit Delay Reason (Vendor, online-only) */}
      {canSubmitDelay ? (
        <section style={CARD_STYLE} aria-label="Submit delay reason">
          <strong style={{ color: 'var(--text-heading)' }}>Submit Post-Miss Delay Reason (4.J)</strong>
          <form
            onSubmit={handleSubmitDelay}
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
              <input
                type="date"
                required
                max={todayIstDate()}
                disabled={!online || busy}
                value={missedDate}
                onChange={(e) => setMissedDate(e.target.value)}
                style={INPUT_STYLE}
              />
              <select
                disabled={!online || busy}
                value={delayCauseCode}
                onChange={(e) => setDelayCauseCode(Number.parseInt(e.target.value, 10))}
                style={INPUT_STYLE}
              >
                {(delayReasons.length > 0
                  ? delayReasons
                  : [
                      { code: 9201, alias: 'Vendor manpower shortfall' },
                      { code: 9209, alias: 'Weather (PM decides — 4.K parked)' },
                      { code: 9210, alias: 'Other (note required)' },
                    ]
                ).map((dr) => (
                  <option key={asNumber(dr['code'])} value={asNumber(dr['code'])}>
                    {asString(dr['alias'])} ({asNumber(dr['code'])})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                required
                disabled={!online || busy}
                value={daysClaimed}
                onChange={(e) => setDaysClaimed(e.target.value)}
                style={{ ...INPUT_STYLE, width: '100px' }}
              />
              <input
                type="file"
                disabled={!online || busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadEvidence(file);
                }}
              />
            </div>
            <input
              type="text"
              placeholder={
                noteRequired
                  ? 'Explain delay cause (required min 5 chars for 9210 Other)'
                  : 'Explain delay cause and supporting facts'
              }
              required={noteRequired}
              disabled={!online || busy}
              value={vendorReasonText}
              onChange={(e) => setVendorReasonText(e.target.value)}
              style={INPUT_STYLE}
            />
            <div>
              <button
                type="submit"
                disabled={
                  !online || busy || (noteRequired && vendorReasonText.trim().length < 5)
                }
                style={PRIMARY_BTN_STYLE(
                  !online || busy || (noteRequired && vendorReasonText.trim().length < 5),
                )}
              >
                Submit delay reason (4301)
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Delay Claims List */}
      {isEmpty ? (
        <section style={CARD_STYLE}>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No delay records yet — missed activity dates appear here for vendor explanation and PM
            decision.
          </p>
        </section>
      ) : (
        claims.map((claim) => {
          const cid = asString(claim['id']);
          const statusCode = asNumber(claim['status_code']);
          const isRequested = statusCode === DELAY_CLAIM_STATUS.REQUESTED;
          const isReturned = statusCode === DELAY_CLAIM_STATUS.RETURNED_FOR_CORRECTION;
          const evidence = asArray<Record<string, unknown>>(claim['evidence_files']);
          const pts = asArray<Record<string, unknown>>(claim['revision_points']);
          const versions = asArray<Record<string, unknown>>(claim['versions']);

          return (
            <section
              key={cid}
              data-testid={`ch4-delay-claim-${cid}`}
              style={{
                ...CARD_STYLE,
                borderColor:
                  claimId === cid
                    ? 'var(--border-accent)'
                    : asBoolean(claim['is_overdue'])
                      ? 'var(--text-danger)'
                      : 'var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-heading)' }}>
                  {asString(claim['vendor_name'])} · Missed {asString(claim['missed_date'])}
                  {asNullableString(claim['activity_code'])
                    ? ` · ${asString(claim['activity_code'])}`
                    : ''}
                </strong>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {asString(claim['status_alias'])} ({statusCode}) · Claimed {asNumber(claim['days_claimed'], 1)}d
                  {asNullableNumber(claim['days_approved']) !== null
                    ? ` · Approved ${asNumber(claim['days_approved'])}d`
                    : ''}
                </span>
                {asBoolean(claim['is_overdue']) ? (
                  <span style={{ color: 'var(--text-danger)', fontWeight: 700, fontSize: 'var(--ft-2)' }}>
                    PM decision overdue (&gt;{pmDecisionLimitDays}d)
                  </span>
                ) : null}
              </div>

              <div style={{ fontSize: 'var(--ft-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>
                  <strong>Vendor cause:</strong> {asString(claim['delay_cause_alias'])} (
                  {asNumber(claim['delay_cause_code'])}) — {asString(claim['vendor_reason_text'])}
                </div>
                {asNullableNumber(claim['pm_corrected_cause_code']) !== null ? (
                  <div style={{ color: 'var(--text-accent)' }}>
                    <strong>PM override (original preserved, DM-W129):</strong>{' '}
                    {asString(claim['pm_corrected_cause_alias'])} (
                    {asNumber(claim['pm_corrected_cause_code'])})
                    {asNullableString(claim['pm_corrected_reason_text'])
                      ? ` — ${asString(claim['pm_corrected_reason_text'])}`
                      : ''}
                  </div>
                ) : null}
                {asNullableString(claim['pm_decision_note']) ? (
                  <div>
                    <strong>PM note:</strong> {asString(claim['pm_decision_note'])}
                  </div>
                ) : null}
                {asNullableString(claim['rejection_reason']) ? (
                  <div style={{ color: 'var(--text-danger)' }}>
                    <strong>Rejection reason:</strong> {asString(claim['rejection_reason'])}
                  </div>
                ) : null}
              </div>

              {evidence.length > 0 ? (
                <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap', fontSize: 'var(--ft-2)' }}>
                  {evidence.map((ev) => (
                    <a
                      key={asString(ev['file_id'])}
                      href={getFileDownloadUrl(asString(ev['file_id']))}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--text-accent)' }}
                    >
                      Proof ({asString(ev['mime'])})
                    </a>
                  ))}
                </div>
              ) : null}

              {/* PM Decision Controls (`4303` / `4310` / `4304`, online-only H6) */}
              {canDecideDelay && isRequested ? (
                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--sp-2)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="number"
                      min={1}
                      disabled={!online || busy || frozen}
                      value={approveDaysByClaim[cid] ?? String(asNumber(claim['days_claimed'], 1))}
                      onChange={(e) =>
                        setApproveDaysByClaim((prev) => ({ ...prev, [cid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, width: '90px' }}
                    />
                    <select
                      disabled={!online || busy || frozen}
                      value={pmOverrideCodeByClaim[cid] ?? ''}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        setPmOverrideCodeByClaim((prev) => ({
                          ...prev,
                          [cid]: Number.isFinite(val) ? val : 0,
                        }));
                      }}
                      style={INPUT_STYLE}
                    >
                      <option value="">Keep vendor cause</option>
                      {delayReasons.map((dr) => (
                        <option key={asNumber(dr['code'])} value={asNumber(dr['code'])}>
                          Override: {asString(dr['alias'])} ({asNumber(dr['code'])})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="PM override / decision note"
                      disabled={!online || busy || frozen}
                      value={pmNoteByClaim[cid] ?? ''}
                      onChange={(e) =>
                        setPmNoteByClaim((prev) => ({ ...prev, [cid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    {pmOverrideCodeByClaim[cid] ? (
                      <input
                        type="text"
                        placeholder="Override reason text"
                        disabled={!online || busy || frozen}
                        value={pmOverrideTextByClaim[cid] ?? ''}
                        onChange={(e) =>
                          setPmOverrideTextByClaim((prev) => ({ ...prev, [cid]: e.target.value }))
                        }
                        style={{ ...INPUT_STYLE, flex: '1 1 180px' }}
                      />
                    ) : null}
                    <button
                      type="button"
                      disabled={!online || busy || frozen}
                      onClick={() => void handlePmDecide(claim, DELAY_CLAIM_STATUS.APPROVED_BY_PM)}
                      style={PRIMARY_BTN_STYLE(!online || busy || frozen)}
                    >
                      Approve (4303)
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Return correction point (min 5 chars)"
                      disabled={!online || busy || frozen}
                      value={returnPointByClaim[cid] ?? ''}
                      onChange={(e) =>
                        setReturnPointByClaim((prev) => ({ ...prev, [cid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || frozen || (returnPointByClaim[cid] ?? '').trim().length < 5}
                      onClick={() =>
                        void handlePmDecide(claim, DELAY_CLAIM_STATUS.RETURNED_FOR_CORRECTION)
                      }
                      style={SECONDARY_BTN_STYLE(
                        !online || busy || frozen || (returnPointByClaim[cid] ?? '').trim().length < 5,
                      )}
                    >
                      Return (4310)
                    </button>
                    <input
                      type="text"
                      placeholder="Rejection reason (required min 5 chars)"
                      disabled={!online || busy || frozen}
                      value={rejectReasonByClaim[cid] ?? ''}
                      onChange={(e) =>
                        setRejectReasonByClaim((prev) => ({ ...prev, [cid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || frozen || (rejectReasonByClaim[cid] ?? '').trim().length < 5}
                      onClick={() => void handlePmDecide(claim, DELAY_CLAIM_STATUS.NOT_APPROVED)}
                      style={DANGER_BTN_STYLE(
                        !online || busy || frozen || (rejectReasonByClaim[cid] ?? '').trim().length < 5,
                      )}
                    >
                      Not approved (4304)
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Vendor Resubmission on Returned Claim (`4310 -> 4301`, DM-W32) */}
              {canSubmitDelay && isReturned ? (
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <strong style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
                    Answer returned points to resubmit (zero completion checkboxes, DM-W32)
                  </strong>
                  {pts.map((pt) => {
                    const ptId = asString(pt['id']);
                    return (
                      <div key={ptId} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: 'var(--ft-2)' }}>
                          [{asString(pt['part_ref'])}] {asString(pt['point_text'])}
                        </span>
                        <input
                          type="text"
                          disabled={!online || busy}
                          placeholder="Write reply"
                          value={resubmitReplyByPointId[ptId] ?? asString(pt['reply_text'])}
                          onChange={(e) =>
                            setResubmitReplyByPointId((prev) => ({
                              ...prev,
                              [ptId]: e.target.value,
                            }))
                          }
                          style={INPUT_STYLE}
                        />
                      </div>
                    );
                  })}
                  <div>
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleVendorResubmit(claim)}
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Resubmit claim (4301)
                    </button>
                  </div>
                </div>
              ) : null}

              {versions.length > 0 ? (
                <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>
                  History:{' '}
                  {versions
                    .map((v) => `v${asNumber(v['version_no'])} (${asString(v['recorded_by_name'])}: ${asString(v['summary'])})`)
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

// ---------------------------------------------------------------------------
// 7. `s_ch4_points` — Vendor Points (`/ch4/vendor-points` & `/stores/:storeId/ch4/vendor-points`)
// ---------------------------------------------------------------------------

export function Ch4PointsRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [zoneId, setZoneId] = React.useState('');
  const [cityId, setCityId] = React.useState('');
  const [clusterId, setClusterId] = React.useState('');
  const [pmUserId, setPmUserId] = React.useState('');
  const [vendorCompanyId, setVendorCompanyId] = React.useState('');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [events, setEvents] = React.useState<readonly Record<string, unknown>[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  const activeQuery = React.useMemo(
    () => ({
      store_id: storeId || undefined,
      zone_id: zoneId || undefined,
      city_id: cityId || undefined,
      cluster_id: clusterId || undefined,
      pm_user_id: pmUserId || undefined,
      vendor_company_id: vendorCompanyId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      limit: 50,
    }),
    [storeId, zoneId, cityId, clusterId, pmUserId, vendorCompanyId, fromDate, toDate],
  );

  React.useEffect(() => {
    if (fromDate && toDate && fromDate > toDate) {
      setError(new Error('From date cannot be after To date.'));
      return;
    }
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>('/ch4/vendor-points', activeQuery, {
      signal: controller.signal,
    })
      .then((res) => {
        setData(res.data);
        setEvents(asArray<Record<string, unknown>>(res.data['events']));
        const page = asRecord(res.data['page']);
        setHasMore(asBoolean(page?.['has_more']));
        setNextCursor(asNullableString(page?.['next_cursor']));
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [activeQuery, fromDate, toDate, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      storeId: storeId || undefined,
      tables: ['score_event', 'daily_update'],
    });
  }, [storeId, reload]);

  const handleLoadMore = async (): Promise<void> => {
    if (!online || busy || !nextCursor) return;
    setBusy(true);
    try {
      const res = await apiGet<Record<string, unknown>>('/ch4/vendor-points', {
        ...activeQuery,
        cursor: nextCursor,
      });
      const more = asArray<Record<string, unknown>>(res.data['events']);
      const page = asRecord(res.data['page']);
      setEvents((prev) => [...prev, ...more]);
      setHasMore(asBoolean(page?.['has_more']));
      setNextCursor(asNullableString(page?.['next_cursor']));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  // POST /api/v1/ch4/vendor-points/export (NEVER GET; requires Idempotency-Key + CSRF, 24-ch4.md §9.2)
  const handleExportCsv = async (): Promise<void> => {
    if (!online || busy) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Idempotency-Key': generateUuidV7(),
      };
      const csrf = getCsrfToken();
      if (csrf) headers['X-CSRF-Token'] = csrf;

      const resp = await fetch(buildApiUrl('/ch4/vendor-points/export'), {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          format: 'csv',
          store_id: storeId || undefined,
          zone_id: zoneId || undefined,
          city_id: cityId || undefined,
          cluster_id: clusterId || undefined,
          pm_user_id: pmUserId || undefined,
          vendor_company_id: vendorCompanyId || undefined,
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
        }),
      });
      if (!resp.ok) {
        throw new Error(`Export failed (${resp.status}).`);
      }
      const csvText = await resp.text();
      if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `tvastar-vendor-points-${todayIstDate()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      }
      setActionMsg('Scoped vendor points CSV exported (audit event 9987 recorded).');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const policy = asRecord(data?.['policy_notices']);
  const filterOptions = asRecord(data?.['filter_options']);
  const totals = asArray<Record<string, unknown>>(data?.['totals']);
  const provisionalItems = asArray<Record<string, unknown>>(data?.['provisional_items']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const isEmpty = data !== null && events.length === 0 && totals.length === 0;
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : error instanceof Error
        ? error.message
        : 'Could not load vendor points.'
    : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_points"
      storeId={storeId ?? null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="CSV export requires an active connection"
      me={me}
      stageData={data}
      board={
        isDesktop ? (
          <Ch4PointsDesk {...Ch4PointsDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Points {...Ch4PointsFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* Policy Boundary Banner (DM-W23) & Action Links */}
      <section style={CARD_STYLE} aria-label="Vendor points policy and export">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>{CH4_POINTS_BOUNDARY_NOTICE}</strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Config v{asNumber(policy?.['config_version_no'], 1)} (kept by{' '}
            {asString(policy?.['config_keeper_role_alias'], 'Project Head')})
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
            {asBoolean(perms['can_open_points_settings']) ? (
              <Link to="/settings/money" style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                Open points Settings (md_46)
              </Link>
            ) : null}
            {asBoolean(perms['can_open_vendor_agency_view']) ? (
              <Link to="/views/vendor-agency" style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                Vendor &amp; agency view
              </Link>
            ) : null}
            {asBoolean(perms['can_export'], true) ? (
              <button
                type="button"
                disabled={!online || busy}
                onClick={() => void handleExportCsv()}
                style={PRIMARY_BTN_STYLE(!online || busy)}
              >
                Export CSV (POST)
              </button>
            ) : null}
          </div>
        </div>
        {asNullableString(policy?.['unset_rules_notice']) ? (
          <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            {asString(policy?.['unset_rules_notice'])}
          </div>
        ) : null}

        {/* Zone -> City -> Cluster + PM + Vendor + Date Filters (DM-W460) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} style={INPUT_STYLE}>
            <option value="">All Zones</option>
            {asArray<Record<string, unknown>>(filterOptions?.['zones']).map((z) => (
              <option key={asString(z['id'])} value={asString(z['id'])}>
                {asString(z['name'])}
              </option>
            ))}
          </select>
          <select value={cityId} onChange={(e) => setCityId(e.target.value)} style={INPUT_STYLE}>
            <option value="">All Cities</option>
            {asArray<Record<string, unknown>>(filterOptions?.['cities']).map((c) => (
              <option key={asString(c['id'])} value={asString(c['id'])}>
                {asString(c['name'])}
              </option>
            ))}
          </select>
          <select value={clusterId} onChange={(e) => setClusterId(e.target.value)} style={INPUT_STYLE}>
            <option value="">All Clusters</option>
            {asArray<Record<string, unknown>>(filterOptions?.['clusters']).map((cl) => (
              <option key={asString(cl['id'])} value={asString(cl['id'])}>
                {asString(cl['name'])}
              </option>
            ))}
          </select>
          <select value={pmUserId} onChange={(e) => setPmUserId(e.target.value)} style={INPUT_STYLE}>
            <option value="">All PMs</option>
            {asArray<Record<string, unknown>>(filterOptions?.['pms']).map((pm) => (
              <option key={asString(pm['id'])} value={asString(pm['id'])}>
                {asString(pm['display_name'])}
              </option>
            ))}
          </select>
          <select
            value={vendorCompanyId}
            onChange={(e) => setVendorCompanyId(e.target.value)}
            style={INPUT_STYLE}
          >
            <option value="">All Vendors</option>
            {asArray<Record<string, unknown>>(filterOptions?.['vendors']).map((v) => (
              <option key={asString(v['id'])} value={asString(v['id'])}>
                {asString(v['legal_name'])}
              </option>
            ))}
          </select>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} style={INPUT_STYLE} />
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} style={INPUT_STYLE} />
        </div>
      </section>

      {/* Confirmed Totals */}
      {totals.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Vendor point totals">
          <strong style={{ color: 'var(--text-heading)' }}>Confirmed Totals</strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={TABLE_CELL_STYLE}>Vendor</th>
                  <th style={TABLE_CELL_STYLE}>Net</th>
                  <th style={TABLE_CELL_STYLE}>Earned</th>
                  <th style={TABLE_CELL_STYLE}>Deducted</th>
                  <th style={TABLE_CELL_STYLE}>Events</th>
                  <th style={TABLE_CELL_STYLE}>Provisional (awaiting PM confirm)</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((row) => (
                  <tr key={asString(row['vendor_company_id'])}>
                    <td style={TABLE_CELL_STYLE}>
                      <strong>{asString(row['vendor_name'])}</strong>
                    </td>
                    <td style={TABLE_CELL_STYLE}>{asNumber(row['net_points'], 0)}</td>
                    <td style={TABLE_CELL_STYLE}>+{asNumber(row['earned_points'], 0)}</td>
                    <td style={TABLE_CELL_STYLE}>{asNumber(row['deducted_points'], 0)}</td>
                    <td style={TABLE_CELL_STYLE}>{asNumber(row['event_count'], 0)}</td>
                    <td style={TABLE_CELL_STYLE}>
                      +{asNumber(row['provisional_pending_points'], 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Provisional Items Awaiting PM Confirmation */}
      {provisionalItems.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Provisional pending points">
          <strong style={{ color: 'var(--text-heading)' }}>
            Provisional Pending Activity Points (awaiting PM 4.D confirmation)
          </strong>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--ft-2)' }}>
            {provisionalItems.map((item, idx) => (
              <li key={`${asString(item['daily_update_id'])}-${idx}`}>
                {asString(item['vendor_name'])} · {asNullableString(item['store_code']) ?? asString(item['store_id'])} ·{' '}
                {asString(item['activity_code'])} ({asString(item['title'])}) · +
                {asNumber(item['pending_points_delta'], 5)} pending
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Keyset-Paginated Point Ledger */}
      <section style={CARD_STYLE} aria-label="Vendor point ledger">
        <strong style={{ color: 'var(--text-heading)' }}>Point Ledger ({events.length})</strong>
        {events.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No vendor point events recorded for this filter yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={TABLE_CELL_STYLE}>Recorded</th>
                  <th style={TABLE_CELL_STYLE}>Store / Geography</th>
                  <th style={TABLE_CELL_STYLE}>Vendor</th>
                  <th style={TABLE_CELL_STYLE}>Rule</th>
                  <th style={TABLE_CELL_STYLE}>Delta</th>
                  <th style={TABLE_CELL_STYLE}>Reason</th>
                  <th style={TABLE_CELL_STYLE}>Drill-down</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const delta = asNumber(ev['points_delta'], 0);
                  const drill = asNullableString(ev['drill_route']);
                  return (
                    <tr key={asString(ev['id'])}>
                      <td style={TABLE_CELL_STYLE}>{asString(ev['recorded_at'])}</td>
                      <td style={TABLE_CELL_STYLE}>
                        <div>{asNullableString(ev['store_code']) ?? asString(ev['store_name'])}</div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          {[
                            asNullableString(ev['zone_name']),
                            asNullableString(ev['city_name']),
                            asNullableString(ev['cluster_name']),
                          ]
                            .filter(Boolean)
                            .join(' → ')}
                        </div>
                      </td>
                      <td style={TABLE_CELL_STYLE}>{asString(ev['vendor_name'])}</td>
                      <td style={TABLE_CELL_STYLE}>{asString(ev['rule_key'])}</td>
                      <td
                        style={{
                          ...TABLE_CELL_STYLE,
                          fontWeight: 700,
                          color: delta >= 0 ? 'var(--text-success)' : 'var(--text-danger)',
                        }}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </td>
                      <td style={TABLE_CELL_STYLE}>{asString(ev['reason'])}</td>
                      <td style={TABLE_CELL_STYLE}>
                        {drill ? (
                          <Link to={drill} style={{ color: 'var(--text-accent)' }}>
                            Open source
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {hasMore && nextCursor ? (
          <div>
            <button
              type="button"
              disabled={!online || busy}
              onClick={() => void handleLoadMore()}
              style={SECONDARY_BTN_STYLE(!online || busy)}
            >
              Load older events
            </button>
          </div>
        ) : null}
      </section>
    </Ch4ScreenFrame>
  );
}
