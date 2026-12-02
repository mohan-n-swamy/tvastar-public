// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 4 Screens 1 & 2 (`specs/015-tvastra-lld/24-ch4.md` §3–§4):
// - `Ch4ScheduleRoute` (`s_ch4_schedule`): 5 entry gates (`4.S`), ServiceHub <= 16d hard cap (`DM-W446`),
//   Days `1, 6, 12, 14, 16` hold-point rail (`DM-W447`), `Set Day 1` (`4.A`), `Correct Day 1` (`G-c3`),
//   inline `Request design change` (`22-ch2.md` §5.2), `extra_fields_json` columns (`DM-W458`),
//   Zone->City->Cluster->Store header (`DM-W460`), and 3-miss dossiers.
// - `Ch4TodayRoute` (`s_ch4_today`): Cross-store & store-filtered daily hub (`4.C`), `22:00 IST` server-receipt
//   cutoff (`DM-W19`), PM week view (`DM-W168`), vendor PM-visit-today (`DM-W200`) & crew readiness (`DM-W198`),
//   online-only PM desk entry (`9504`, `G-ch4-10`), and returned-update resubmission (`4410 -> 4402`, `DM-W32`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  DAILY_UPDATE_STATUS,
  QUALITY_STAGE_STATUS,
  SCHEDULE_ACTIVITY_STATUS,
  validateOccSchedule,
  type BigIntId,
  type IsoDate,
} from '@tvastar/core';
import {
  Ch4Schedule,
  Ch4ScheduleDesk,
  Ch4ScheduleDeskFixtureProps,
  Ch4ScheduleFixtureProps,
  Ch4Today,
  Ch4TodayDesk,
  Ch4TodayDeskFixtureProps,
  Ch4TodayFixtureProps,
} from '../../generated/ch4';
import {
  apiGet,
  apiPatch,
  apiPost,
  generateUuidV7,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  subscribeInvalidations,
} from '../../api/client';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import { DailySiteUpdateCard } from './daily-site-update-card';
import {
  CARD_STYLE,
  CH4_DAILY_CUTOFF_NOTICE,
  CH4_OCC_HOLD_POINT_DAYS,
  CH4_OCC_MAX_DAYS,
  CH4_OCC_PROJECT_TYPE,
  CH4_ONLINE_ONLY_COPY,
  CH4_QUALITY_STAGE_META,
  CH4_TEMPLATE_INVALID_COPY,
  Ch4ActionNotice,
  Ch4ErrorRetryBanner,
  Ch4ExtraFieldsBadges,
  Ch4ScreenFrame,
  DAILY_UPDATE_SOURCE,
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
  collectCh4ExtraColumns,
  deriveCh4BoardState,
  formatExtraScalar,
  isStoreFrozen,
  todayIstDate,
} from './shared';

// ---------------------------------------------------------------------------
// 1. `s_ch4_schedule` — Construction Schedule (`/stores/:storeId/ch4/schedule`)
// ---------------------------------------------------------------------------

export function Ch4ScheduleRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Action 1: Set Day 1 (`4.A`)
  const [day1Date, setDay1Date] = React.useState<string>(() => todayIstDate());

  // Action 2: Correct Day 1 (`G-c3`)
  const [correctDay1Date, setCorrectDay1Date] = React.useState<string>('');
  const [correctDay1Reason, setCorrectDay1Reason] = React.useState<string>('');

  // Action 3: Inline Request Design Change (`22-ch2.md` §5.2)
  const [devActivityCode, setDevActivityCode] = React.useState<string>('');
  const [devDescription, setDevDescription] = React.useState<string>('');
  const [devDrawingRefs, setDevDrawingRefs] = React.useState<string>('');

  // Inline 3-miss dossier selection
  const [openDossierVendorId, setOpenDossierVendorId] = React.useState<BigIntId | null>(null);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch4/schedule`,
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
        'store',
        'schedule_activity',
        'quality_stage',
        'daily_update',
        'delay_claim',
        'hard_blocker',
        'design_deviation',
        'master_version',
      ],
    });
  }, [storeId, reload]);

  const store = asRecord(data?.['store']);
  const entryGate = asRecord(data?.['entry_gate']);
  const gates = asArray<Record<string, unknown>>(entryGate?.['gates']);
  const freshness = asRecord(data?.['freshness']);
  const phases = asArray<Record<string, unknown>>(data?.['phases']);
  const qualityStages = asArray<Record<string, unknown>>(data?.['quality_stages']);
  const missDossiers = asArray<Record<string, unknown>>(data?.['miss_dossiers']);
  const templatePreview = asRecord(data?.['template_preview']);
  const perms = asRecord(data?.['permissions']) ?? {};

  const storeVersion = asNumber(store?.['version'], 0);
  const projectTypeCode = asNumber(store?.['project_type_code'], CH4_OCC_PROJECT_TYPE);
  const isOcc = projectTypeCode === CH4_OCC_PROJECT_TYPE;
  const constructionStartDate = asNullableString(store?.['construction_start_date']);
  const constructionEndDate = asNullableString(store?.['construction_end_date']);
  const plannedHandoverDate = asNullableString(store?.['planned_handover_date']);
  const projectedHandoverDate = asNullableString(store?.['projected_handover_date']);
  const slipDays = asNumber(store?.['slip_days'], 0);
  const activeBlocker = asRecord(store?.['active_blocker']);
  const frozen = isStoreFrozen(data);

  const canStartGate = asBoolean(entryGate?.['can_start'], false);
  const canCorrectDay1 = asBoolean(data?.['can_correct_day1'], false);

  const templateLoaded = asBoolean(templatePreview?.['loaded'], false);
  const templateValidFlag = asBoolean(templatePreview?.['valid'], false);
  const templateDurationDays = asNullableNumber(templatePreview?.['duration_days']);
  const maxAllowedDays = asNumber(
    templatePreview?.['max_allowed_days'],
    isOcc ? CH4_OCC_MAX_DAYS : 16,
  );
  const templateValidationErrors = asArray<string>(templatePreview?.['validation_errors']);

  // Client-side ServiceHub 16-day & hold-point pre-check (DM-W446, DM-W447) complementing server guard
  const stageDays =
    qualityStages.length === 5
      ? qualityStages.map((s) => asNumber(s['baseline_day'], 0))
      : CH4_OCC_HOLD_POINT_DAYS;
  const occClientCheck =
    isOcc && templateDurationDays !== null
      ? validateOccSchedule(templateDurationDays, stageDays)
      : { valid: true, reason: null };
  const templateUsable =
    templateLoaded &&
    templateValidFlag &&
    (templateDurationDays === null || templateDurationDays <= maxAllowedDays) &&
    occClientCheck.valid;

  const allActivities = React.useMemo(() => {
    const out: Record<string, unknown>[] = [];
    for (const p of phases) {
      for (const act of asArray<Record<string, unknown>>(p['activities'])) {
        out.push(act);
      }
    }
    return out;
  }, [phases]);

  const extraActivityCols = React.useMemo(
    () => collectCh4ExtraColumns(allActivities),
    [allActivities],
  );

  const isEmpty = data !== null && constructionStartDate === null && allActivities.length === 0;
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const handleSetDay1 = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || busy || !storeId || frozen || !canStartGate || !templateUsable) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch4/schedule/start`,
        {
          day1_date: day1Date,
          expected_version: storeVersion,
        },
      );
      setData(res.data);
      setActionMsg(
        `Day 1 set to ${day1Date}. Baseline schedule locked and Stage 1 (4.B) opened (4202).`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCorrectDay1 = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const reason = correctDay1Reason.trim();
    if (!online || busy || !storeId || frozen || !correctDay1Date || reason.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPatch<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch4/schedule/day1`,
        {
          new_day1_date: correctDay1Date,
          reason,
          expected_version: storeVersion,
        },
      );
      setData(res.data);
      setCorrectDay1Reason('');
      setActionMsg(`Day 1 corrected to ${correctDay1Date}. All baseline dates shifted cleanly.`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestDesignChange = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const trimmed = devDescription.trim();
    if (!online || busy || !storeId || trimmed.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const prefixedDesc = devActivityCode.trim()
        ? `Activity ${devActivityCode.trim()}: ${trimmed}`
        : trimmed;
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/design-deviations`,
        {
          description: prefixedDesc,
          affected_drawing_refs: devDrawingRefs.trim() || undefined,
        },
      );
      setDevActivityCode('');
      setDevDescription('');
      setDevDrawingRefs('');
      setActionMsg(
        frozen
          ? 'Design change recorded (2310) — held until hard blocker clears.'
          : 'Design change requested (2310) and routed to PM.',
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
      : 'Could not load construction schedule.'
    : null;

  const sid = encodeURIComponent(storeId);
  const selectedDossier =
    openDossierVendorId !== null
      ? missDossiers.find((d) => asString(d['vendor_company_id']) === openDossierVendorId) ?? null
      : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_schedule"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Set Day 1, Correct Day 1, and design change requests"
      me={me}
      stageData={data}
      isFrozen={frozen}
      blockerDescription={asNullableString(activeBlocker?.['description'])}
      board={
        isDesktop ? (
          <Ch4ScheduleDesk {...Ch4ScheduleDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Schedule {...Ch4ScheduleFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* Store header, Zone -> City -> Cluster -> Store (DM-W460), duration cap (DM-W446) & Freshness */}
      {store ? (
        <section style={CARD_STYLE} aria-label="Construction schedule header">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
            <strong style={{ fontSize: 'var(--ft-5)', color: 'var(--text-heading)' }}>
              {asNullableString(store['store_code']) ?? 'Store'} — {asString(store['name'])}
            </strong>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              {[
                asNullableString(store['zone_name']),
                asNullableString(store['city_name']),
                asNullableString(store['cluster_name']),
              ]
                .filter(Boolean)
                .join(' → ')}
            </span>
            <span
              data-testid="ch4-duration-cap-badge"
              style={{
                marginLeft: 'auto',
                fontSize: 'var(--ft-2)',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '4px',
                border: '1px solid var(--border-default)',
                color: 'var(--text-heading)',
              }}
            >
              {isOcc
                ? `ServiceHub build-out (9736) · Hard cap <= ${CH4_OCC_MAX_DAYS}d (DM-W446)`
                : `Project type ${projectTypeCode} · Template cap <= ${maxAllowedDays}d (DM-W446)`}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--sp-4)',
              fontSize: 'var(--ft-2)',
              color: 'var(--text-body)',
            }}
          >
            <span>
              <strong>Status:</strong> {asString(store['status_alias'])} ({asNumber(store['status_code'])})
            </span>
            <span>
              <strong>PM:</strong> {asNullableString(store['pm_name']) ?? 'Unassigned'}
            </span>
            <span>
              <strong>Day 1:</strong> {constructionStartDate ?? 'Not set'}
            </span>
            <span>
              <strong>Planned handover:</strong> {plannedHandoverDate ?? '—'}
            </span>
            <span>
              <strong>Projected handover:</strong> {projectedHandoverDate ?? '—'}{' '}
              {slipDays !== 0 ? `(${slipDays > 0 ? `+${slipDays}d late` : `${slipDays}d early`})` : '(On track)'}
            </span>
            {constructionEndDate ? (
              <span style={{ color: 'var(--text-success)', fontWeight: 700 }}>
                4.L Completed: {constructionEndDate}
              </span>
            ) : null}
          </div>

          <Ch4ExtraFieldsBadges extraFields={asRecord(store['extra_fields_json'])} />

          {freshness ? (
            <div
              data-testid="ch4-freshness-strip"
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-2)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--sp-3)',
                fontSize: 'var(--ft-2)',
                color: 'var(--text-muted)',
              }}
            >
              <span>Latest vendor report: {asNullableString(freshness['latest_vendor_report_date']) ?? 'None yet'}</span>
              <span>Unconfirmed PM updates: {asNumber(freshness['unconfirmed_pm_update_count'], 0)}</span>
              <span>
                Template v{asNullableNumber(freshness['schedule_template_version_no']) ?? '—'}
              </span>
              <span>
                Missed w/o approved reason: {asNumber(freshness['missed_without_approved_reason'], 0)}
              </span>
              <span>{asString(freshness['shared_audience_label'])}</span>
            </div>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            {asBoolean(perms['can_open_today']) ? (
              <Link to={`/stores/${sid}/ch4/today`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                Open Today (4.C)
              </Link>
            ) : null}
            {asBoolean(perms['can_review_updates']) ? (
              <Link to={`/stores/${sid}/ch4/confirm-updates`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                Review daily updates (4.D)
              </Link>
            ) : null}
            <Link to={`/stores/${sid}/ch4/dpr`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
              View DPR (4.E)
            </Link>
            <Link to={`/stores/${sid}/ch4/delays`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
              View delays (4.J)
            </Link>
            {asBoolean(perms['can_view_vendor_points']) ? (
              <Link to={`/stores/${sid}/ch4/vendor-points`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                View vendor points
              </Link>
            ) : null}
            {asBoolean(perms['can_open_blocker_decision']) ? (
              <Link to={`/stores/${sid}/ch1/blockers`} style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                Open blocker decision
              </Link>
            ) : null}
            {asBoolean(perms['can_open_proc_or_vendor_view']) ? (
              <>
                <Link to="/views/procurement" style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                  Procurement view
                </Link>
                <Link to="/views/vendor-agency" style={{ ...SECONDARY_BTN_STYLE(false), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                  Vendor &amp; agency view
                </Link>
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 5 Upstream Entry Gates (4.S, DM-W433) */}
      {gates.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Entry gates 4.S" data-testid="ch4-entry-gates">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: 'var(--text-heading)' }}>
              Upstream Entry Gates (4.S) — {canStartGate ? 'All 5 cleared' : 'Blocked'}
            </strong>
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              M2 · 1.7 · 2.G · 3.6 · 3.7
            </span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 'var(--sp-2)',
            }}
          >
            {gates.map((g) => {
              const cleared = asBoolean(g['cleared'], false);
              return (
                <div
                  key={asString(g['gate_key'])}
                  style={{
                    border: `1px solid ${cleared ? 'var(--text-success)' : 'var(--text-danger)'}`,
                    borderRadius: '4px',
                    padding: 'var(--sp-2) var(--sp-3)',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <div style={{ fontWeight: 700, color: cleared ? 'var(--text-success)' : 'var(--text-danger)' }}>
                    {asString(g['gate_key'])} — {cleared ? 'Cleared' : 'Pending'}
                  </div>
                  <div style={{ color: 'var(--text-heading)' }}>{asString(g['label'])}</div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Holder: {asString(g['holder_role_alias'])}
                    {asNullableString(g['recorded_by_name'])
                      ? ` · ${asString(g['recorded_by_name'])}`
                      : ''}
                  </div>
                  {asNullableString(g['proof_ref']) ? (
                    <div style={{ color: 'var(--text-faint)' }}>Ref: {asString(g['proof_ref'])}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Template Validation & Set Day 1 (4.A) / Correct Day 1 (G-c3) */}
      {constructionStartDate === null ? (
        <section style={CARD_STYLE} aria-label="Set Day 1 (4.A)" data-testid="ch4-set-day1-panel">
          <strong style={{ color: 'var(--text-heading)' }}>4.A Set Day 1 &amp; Lock Baseline</strong>
          {!templateUsable ? (
            <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
              <strong>{CH4_TEMPLATE_INVALID_COPY}</strong>
              {templateValidationErrors.length > 0 ? (
                <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                  {templateValidationErrors.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              ) : null}
              {!occClientCheck.valid && occClientCheck.reason ? (
                <div>ServiceHub guard: {occClientCheck.reason}</div>
              ) : null}
            </div>
          ) : (
            <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              Template v{asNullableNumber(templatePreview?.['version_no']) ?? 1}:{' '}
              {asNumber(templatePreview?.['activity_count'], 0)} activities ·{' '}
              {asNumber(templatePreview?.['phase_count'], 0)} phases ·{' '}
              {templateDurationDays ?? maxAllowedDays} calendar days (cap {maxAllowedDays}d).
            </div>
          )}

          {asBoolean(perms['can_set_day1']) ? (
            <form
              onSubmit={handleSetDay1}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'var(--ft-2)' }}>
                <span>Day 1 (IST):</span>
                <input
                  type="date"
                  required
                  value={day1Date}
                  disabled={!online || busy || frozen || !canStartGate || !templateUsable}
                  onChange={(e) => setDay1Date(e.target.value)}
                  style={INPUT_STYLE}
                />
              </label>
              <button
                type="submit"
                disabled={!online || busy || frozen || !canStartGate || !templateUsable}
                style={PRIMARY_BTN_STYLE(!online || busy || frozen || !canStartGate || !templateUsable)}
              >
                Set Day 1 &amp; start construction (4.A)
              </button>
              {!online ? (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  {CH4_ONLINE_ONLY_COPY}
                </span>
              ) : null}
            </form>
          ) : null}
        </section>
      ) : canCorrectDay1 && asBoolean(perms['can_correct_day1']) ? (
        <section style={CARD_STYLE} aria-label="Correct Day 1">
          <strong style={{ color: 'var(--text-heading)' }}>
            Correct Day 1 (available only before first daily report or signed stage)
          </strong>
          <form
            onSubmit={handleCorrectDay1}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
          >
            <input
              type="date"
              required
              value={correctDay1Date}
              disabled={!online || busy || frozen}
              onChange={(e) => setCorrectDay1Date(e.target.value)}
              style={INPUT_STYLE}
            />
            <input
              type="text"
              required
              minLength={5}
              placeholder="Reason for Day-1 shift (min 5 chars)"
              value={correctDay1Reason}
              disabled={!online || busy || frozen}
              onChange={(e) => setCorrectDay1Reason(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
            />
            <button
              type="submit"
              disabled={!online || busy || frozen || !correctDay1Date || correctDay1Reason.trim().length < 5}
              style={SECONDARY_BTN_STYLE(
                !online || busy || frozen || !correctDay1Date || correctDay1Reason.trim().length < 5,
              )}
            >
              Correct Day 1
            </button>
          </form>
        </section>
      ) : null}

      {/* 5 Hold-Point Quality Stage Rail (DM-W447: ServiceHub Days 1, 6, 12, 14, 16) */}
      <section style={CARD_STYLE} aria-label="Quality hold-point stages" data-testid="ch4-quality-rail">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            5 Quality Hold-Point Stages ({isOcc ? 'ServiceHub Days 1, 6, 12, 14, 16' : 'Template stage days'})
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            4.B · 4.F · 4.G · 4.H · 4.I / 4.L
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 'var(--sp-2)',
          }}
        >
          {CH4_QUALITY_STAGE_META.map((meta) => {
            const live = qualityStages.find((qs) => asNumber(qs['stage_no'], 0) === meta.stageNo);
            const baselineDay = asNumber(live?.['baseline_day'], meta.occBaselineDay);
            const stCode = asNumber(live?.['status_code'], QUALITY_STAGE_STATUS.LOCKED);
            const stAlias = asString(live?.['status_alias'], 'Locked');
            const plannedDate = asNullableString(live?.['planned_date']);
            return (
              <Link
                key={meta.stageNo}
                to={`/stores/${sid}/ch4/quality/${meta.stageNo}`}
                style={{
                  border: `1px solid ${
                    stCode === QUALITY_STAGE_STATUS.SIGNED
                      ? 'var(--text-success)'
                      : stCode === QUALITY_STAGE_STATUS.OPEN
                        ? 'var(--border-accent)'
                        : 'var(--border-subtle)'
                  }`,
                  borderRadius: '4px',
                  padding: 'var(--sp-2) var(--sp-3)',
                  textDecoration: 'none',
                  color: 'var(--text-body)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <strong style={{ color: 'var(--text-heading)' }}>
                  Stage {meta.stageNo} ({meta.stepKey}) · Day {baselineDay}
                </strong>
                <span>{meta.title}</span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {stAlias} ({stCode}){plannedDate ? ` · ${plannedDate}` : ''}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Schedule Phases & Activities with Dynamic extra_fields_json Columns (DM-W458) */}
      {phases.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Construction activities" data-testid="ch4-schedule-table">
          <strong style={{ color: 'var(--text-heading)' }}>
            Schedule Activities ({allActivities.length} rows across {phases.length} phases)
          </strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={TABLE_CELL_STYLE}>Code</th>
                  <th style={TABLE_CELL_STYLE}>Phase / Activity</th>
                  <th style={TABLE_CELL_STYLE}>Owner</th>
                  <th style={TABLE_CELL_STYLE}>Days</th>
                  <th style={TABLE_CELL_STYLE}>Planned</th>
                  <th style={TABLE_CELL_STYLE}>Forecast</th>
                  <th style={TABLE_CELL_STYLE}>Status</th>
                  <th style={TABLE_CELL_STYLE}>Slack</th>
                  {extraActivityCols.map((col) => (
                    <th key={col} style={TABLE_CELL_STYLE}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {phases.flatMap((phaseObj) => {
                  const phaseName = asString(phaseObj['phase']);
                  return asArray<Record<string, unknown>>(phaseObj['activities']).map((act) => {
                    const extraMap = asRecord(act['extra_fields_json']);
                    const holdStage = asNullableNumber(act['quality_stage_no']);
                    const awaitingConfirm = asBoolean(act['done_awaiting_pm_confirm'], false);
                    return (
                      <tr key={asString(act['id'])}>
                        <td style={TABLE_CELL_STYLE}>
                          <strong>{asString(act['activity_code'])}</strong>
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          <div>{asString(act['title'])}</div>
                          <div style={{ color: 'var(--text-muted)' }}>
                            {phaseName}
                            {holdStage ? ` · Hold point Stage ${holdStage}` : ''}
                          </div>
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          {asNullableString(act['vendor_name']) ??
                            asString(act['responsible_role_alias'])}
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          D{asNumber(act['start_day'])}–D{asNumber(act['end_day'])}
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          {asString(act['planned_start_date'])} → {asString(act['planned_end_date'])}
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          {asString(act['forecast_start_date'])} → {asString(act['forecast_end_date'])}
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          {asString(act['status_alias'])} ({asNumber(act['status_code'])})
                          {awaitingConfirm ? (
                            <div style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
                              Awaiting PM confirm
                            </div>
                          ) : null}
                        </td>
                        <td style={TABLE_CELL_STYLE}>
                          {asNumber(act['slack_days_to_handover'], 0)}d
                          {asBoolean(act['moves_handover']) ? ' (moves handover)' : ''}
                        </td>
                        {extraActivityCols.map((col) => (
                          <td key={col} style={TABLE_CELL_STYLE}>
                            {formatExtraScalar(extraMap?.[col])}
                          </td>
                        ))}
                      </tr>
                    );
                  });
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Three-Miss Dossiers */}
      {missDossiers.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Three-miss dossiers" data-testid="ch4-miss-dossiers">
          <strong style={{ color: 'var(--text-heading)' }}>Vendor Miss Dossiers</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            {missDossiers.map((d) => {
              const vid = asString(d['vendor_company_id']);
              const flagged = asBoolean(d['three_miss_flagged']);
              return (
                <button
                  key={vid}
                  type="button"
                  onClick={() => setOpenDossierVendorId(openDossierVendorId === vid ? null : vid)}
                  style={{
                    ...SECONDARY_BTN_STYLE(false),
                    borderColor: flagged ? 'var(--text-danger)' : 'var(--border-default)',
                    color: flagged ? 'var(--text-danger)' : 'var(--text-heading)',
                  }}
                >
                  {asString(d['vendor_name'])} · {asNumber(d['consecutive_miss_count'])} consecutive miss(es)
                  {flagged ? ' [3-miss alert]' : ''}
                </button>
              );
            })}
          </div>
          {selectedDossier ? (
            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-2)',
                fontSize: 'var(--ft-2)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <strong>{asString(selectedDossier['vendor_name'])}</strong>
              <span>
                Missed dates: {asArray<string>(selectedDossier['missed_dates']).join(', ') || 'None'}
              </span>
              <span>
                Related delay claims:{' '}
                {asArray<string>(selectedDossier['related_delay_claim_ids']).length} · Evidence
                photos: {asNumber(selectedDossier['evidence_photo_count'], 0)}
              </span>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Inline Request Design Change (`22-ch2.md` §5.2 — stays open when frozen, marked held) */}
      {asBoolean(perms['can_request_design_change']) ? (
        <section style={CARD_STYLE} aria-label="Request design change" data-testid="ch4-design-change">
          <strong style={{ color: 'var(--text-heading)' }}>
            Request Design Change (inline){frozen ? ' — Held until blocker clears' : ''}
          </strong>
          <form
            onSubmit={handleRequestDesignChange}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
          >
            <input
              type="text"
              placeholder="Activity code (optional)"
              value={devActivityCode}
              disabled={!online || busy}
              onChange={(e) => setDevActivityCode(e.target.value)}
              style={{ ...INPUT_STYLE, width: '160px' }}
            />
            <input
              type="text"
              required
              minLength={5}
              placeholder="Describe site change needed (min 5 chars)"
              value={devDescription}
              disabled={!online || busy}
              onChange={(e) => setDevDescription(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
            />
            <input
              type="text"
              placeholder="Affected drawing refs (optional)"
              value={devDrawingRefs}
              disabled={!online || busy}
              onChange={(e) => setDevDrawingRefs(e.target.value)}
              style={{ ...INPUT_STYLE, width: '200px' }}
            />
            <button
              type="submit"
              disabled={!online || busy || devDescription.trim().length < 5}
              style={SECONDARY_BTN_STYLE(!online || busy || devDescription.trim().length < 5)}
            >
              Submit design change
            </button>
          </form>
        </section>
      ) : null}
    </Ch4ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 2. `s_ch4_today` — Today Daily Reporting (`/ch4/today` & `/stores/:storeId/ch4/today`)
// ---------------------------------------------------------------------------

export function Ch4TodayRoute(): React.ReactElement {
  const { storeId } = useParams<{ storeId?: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [reportDate, setReportDate] = React.useState<IsoDate>(() => todayIstDate());
  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // PM desk completion form state (`9504`, online-only, G-ch4-10)
  const [deskRefByStore, setDeskRefByStore] = React.useState<Record<string, string>>({});
  const [deskManpowerByStore, setDeskManpowerByStore] = React.useState<Record<string, string>>({});
  const [deskStatusByAct, setDeskStatusByAct] = React.useState<Record<string, 4001 | 4002 | 4003 | 4004>>({});
  const [deskNoteByAct, setDeskNoteByAct] = React.useState<Record<string, string>>({});

  // Returned update replies (`4410 -> 4402`, DM-W32 — zero completion checkboxes)
  const [replyTextByPointId, setReplyTextByPointId] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      '/ch4/today',
      {
        store_id: storeId || undefined,
        date: reportDate,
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
  }, [storeId, reportDate, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      storeId: storeId || undefined,
      tables: ['daily_update', 'schedule_activity', 'quality_stage', 'revision_point'],
    });
  }, [storeId, reload]);

  const roleMode = asString(data?.['role_mode'], 'pm');
  const pmWeekView = asArray<Record<string, unknown>>(data?.['pm_week_view']);
  const stores = asArray<Record<string, unknown>>(data?.['stores']);

  const isEmpty = data !== null && stores.every((s) => asArray(s['activities']).length === 0);
  const boardState = deriveCh4BoardState(online, error, isEmpty);

  const handleSubmitPmDeskEntry = async (storeEntry: Record<string, unknown>): Promise<void> => {
    if (!online || busy || roleMode !== 'pm') return;
    const sid = asString(storeEntry['store_id']);
    const todayUpdate = asRecord(storeEntry['today_update']);
    const activities = asArray<Record<string, unknown>>(storeEntry['activities']);
    const sourceRef = (deskRefByStore[sid] ?? '').trim();
    if (!sid || !sourceRef || activities.length === 0) return;

    const selectedItems = activities
      .map((act) => {
        const actId = asString(act['id']);
        const statusCode = deskStatusByAct[actId];
        if (!statusCode) return null;
        return {
          item_id: generateUuidV7(),
          schedule_activity_id: actId,
          reported_status_code: statusCode,
          note: (deskNoteByAct[actId] ?? '').trim() || null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (selectedItems.length === 0) return;

    // Gather prefilled camera photos if already captured on site for selected activities
    const photoMap = new Map<string, string[]>();
    for (const act of activities) {
      const actId = asString(act['id']);
      if (!selectedItems.some((it) => it.schedule_activity_id === actId)) continue;
      const prefilled = asRecord(act['prefilled_item']);
      for (const ph of asArray<Record<string, unknown>>(prefilled?.['photos'])) {
        const fid = asString(ph['file_id']);
        if (!fid) continue;
        const list = photoMap.get(fid) ?? [];
        if (!list.includes(actId)) list.push(actId);
        photoMap.set(fid, list);
      }
    }

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(sid)}/daily-updates`,
        {
          daily_update_id: asNullableString(todayUpdate?.['id']) ?? generateUuidV7(),
          expected_version: asNullableNumber(todayUpdate?.['version']),
          report_date: reportDate,
          source_kind_code: DAILY_UPDATE_SOURCE.PM_DESK_ENTRY,
          source_record_ref: sourceRef,
          manpower_count: Math.max(0, Number.parseInt(deskManpowerByStore[sid] ?? '0', 10) || 0),
          hindrance_note: null,
          submitted_at: new Date().toISOString(),
          items: selectedItems,
          photos: [...photoMap.entries()].map(([file_id, ticked_activity_ids]) => ({
            file_id,
            ticked_activity_ids,
          })),
        },
      );
      setActionMsg(`PM desk entry recorded (9504) for store ${asNullableString(storeEntry['store_code']) ?? sid}.`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleResubmitReturnedUpdate = async (
    sid: BigIntId,
    retUpdate: Record<string, unknown>,
  ): Promise<void> => {
    if (!online || busy) return;
    const updateId = asString(retUpdate['daily_update_id']);
    const expectedVersion = asNumber(retUpdate['version'], 0);
    const points = asArray<Record<string, unknown>>(retUpdate['points']);
    const replies = points.map((pt) => {
      const ptId = asString(pt['id']);
      return {
        revision_point_id: ptId,
        reply_text: (replyTextByPointId[ptId] ?? asNullableString(pt['reply_text']) ?? '').trim() || null,
        reply_file_id: asNullableString(pt['reply_file_id']),
      };
    });
    if (replies.some((r) => !r.reply_text && !r.reply_file_id)) {
      setError(new Error('Answer every returned revision point with text or file before resubmitting (DM-W32).'));
      return;
    }

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(sid)}/daily-updates/${encodeURIComponent(updateId)}/transitions`,
        {
          to_code: DAILY_UPDATE_STATUS.SUBMITTED,
          expected_version: expectedVersion,
          replies,
        },
      );
      setActionMsg('Returned daily update resubmitted to PM (4410 → 4402).');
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
        : 'Could not load Today daily reporting.'
    : null;

  return (
    <Ch4ScreenFrame
      screenId="s_ch4_today"
      storeId={storeId ?? null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="PM desk entry and returned update resubmission"
      me={me}
      stageData={data}
      board={
        isDesktop ? (
          <Ch4TodayDesk {...Ch4TodayDeskFixtureProps} state={boardState} />
        ) : (
          <Ch4Today {...Ch4TodayFixtureProps} state={boardState} />
        )
      }
    >
      <Ch4ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch4ActionNotice message={actionMsg} />

      {/* Date switcher + 22:00 IST server-receipt cutoff & mobile camera-first notice */}
      <section style={CARD_STYLE} aria-label="Today controls and cutoff notice">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'var(--ft-2)' }}>
            <strong>Report date (IST):</strong>
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              style={INPUT_STYLE}
            />
          </label>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Cutoff UTC: {asNullableString(data?.['cutoff_at_utc']) ?? '22:00 IST'} · Mode: {roleMode}
          </span>
        </div>
        <div
          role="note"
          data-testid="ch4-today-camera-notice"
          style={{
            border: '1px solid var(--border-accent)',
            background: 'var(--surface-accent-soft)',
            padding: 'var(--sp-2) var(--sp-3)',
            borderRadius: '4px',
            fontSize: 'var(--ft-2)',
            color: 'var(--text-heading)',
          }}
        >
          <strong>Click live site photos below.</strong> {CH4_DAILY_CUTOFF_NOTICE}
        </div>
      </section>

      {(hasAllowedAction(me, 'ch4.daily.submit') || roleMode === 'pm' || roleMode === 'vendor')
        ? stores.map((storeEntry) => (
            <DailySiteUpdateCard
              key={asString(storeEntry['store_id'])}
              storeEntry={storeEntry}
              reportDate={reportDate}
              online={online}
              onSubmitted={reload}
            />
          ))
        : null}

      {/* PM Week View (DM-W168) */}
      {roleMode === 'pm' && pmWeekView.length > 0 ? (
        <section style={CARD_STYLE} aria-label="PM 7-day week view" data-testid="ch4-pm-week-view">
          <strong style={{ color: 'var(--text-heading)' }}>PM Week View (Next 7 Days)</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-2)' }}>
            {pmWeekView.map((day) => (
              <div
                key={asString(day['date_ist'])}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  padding: 'var(--sp-2)',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <strong style={{ color: 'var(--text-heading)' }}>{asString(day['date_ist'])}</strong>
                {asArray<Record<string, unknown>>(day['items']).map((item, idx) => (
                  <div key={`${asString(item['store_id'])}-${idx}`} style={{ marginTop: '4px' }}>
                    <Link to={asString(item['target_route'], '#')} style={{ color: 'var(--text-accent)' }}>
                      {asNullableString(item['store_code']) ?? asString(item['store_name'])}:{' '}
                      {asString(item['label'])}
                    </Link>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Per-Store Active Activities, Crew Readiness, PM Visit Today & Returned Updates */}
      {stores.length === 0 && data !== null ? (
        <section style={CARD_STYLE}>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No open construction activities assigned to you today.
          </p>
        </section>
      ) : (
        stores.map((st) => {
          const sid = asString(st['store_id']);
          const todayUpdate = asRecord(st['today_update']);
          const pmVisit = asRecord(st['pm_visit_today']);
          const crew = asRecord(st['crew_readiness']);
          const activities = asArray<Record<string, unknown>>(st['activities']);
          const returnedUpdates = asArray<Record<string, unknown>>(st['returned_updates']);

          return (
            <section key={sid} style={CARD_STYLE} aria-label={`Today for ${asString(st['store_name'])}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                <strong style={{ fontSize: 'var(--ft-4)', color: 'var(--text-heading)' }}>
                  {asNullableString(st['store_code']) ?? sid} — {asString(st['store_name'])} (Day{' '}
                  {asNumber(st['build_day_no'], 1)})
                </strong>
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  Today status: {asString(todayUpdate?.['status_alias'], 'Due')} (
                  {asNumber(todayUpdate?.['status_code'], DAILY_UPDATE_STATUS.DUE_DRAFT)})
                  {asBoolean(todayUpdate?.['received_late']) ? ' · Received late' : ''}
                </span>
                <Link
                  to={`/stores/${encodeURIComponent(sid)}/ch4/schedule`}
                  style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}
                >
                  Open schedule
                </Link>
              </div>

              {/* Vendor PM-visit-today (DM-W200) & Crew readiness (DM-W198, DM-W234) */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {asBoolean(pmVisit?.['planned_today']) ? (
                  <span style={{ color: 'var(--text-accent)', fontWeight: 700 }}>
                    PM visit planned today: {asNullableString(pmVisit?.['stage_label']) ?? `Stage ${asNumber(pmVisit?.['stage_no'])}`}
                  </span>
                ) : null}
                {crew ? (
                  <span>
                    Crew readiness — Access: {asBoolean(crew['site_access_ready']) ? 'Ready' : 'Pending'} · GFC:{' '}
                    {asBoolean(crew['drawings_gfc_ready']) ? 'Ready' : 'Pending'} · Earlier trade:{' '}
                    {asBoolean(crew['earlier_trade_ready']) ? 'Ready' : 'Pending'}
                    {asNullableString(crew['held_by']) ? ` (held by ${asString(crew['held_by'])})` : ''}
                  </span>
                ) : null}
              </div>

              {activities.length === 0 ? (
                <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  No open construction activities assigned to you today for this store.
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={TABLE_CELL_STYLE}>Activity</th>
                        <th style={TABLE_CELL_STYLE}>Planned</th>
                        <th style={TABLE_CELL_STYLE}>Current Status</th>
                        <th style={TABLE_CELL_STYLE}>Camera Proof (9301)</th>
                        {roleMode === 'pm' ? <th style={TABLE_CELL_STYLE}>PM Desk Entry (9504)</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {activities.map((act) => {
                        const actId = asString(act['id']);
                        const prefilled = asRecord(act['prefilled_item']);
                        const photos = asArray<Record<string, unknown>>(prefilled?.['photos']);
                        return (
                          <tr key={actId}>
                            <td style={TABLE_CELL_STYLE}>
                              <strong>{asString(act['activity_code'])}</strong> — {asString(act['title'])}
                              {asBoolean(act['is_overdue']) ? (
                                <span style={{ marginLeft: '6px', color: 'var(--text-danger)', fontWeight: 700 }}>
                                  Overdue
                                </span>
                              ) : null}
                            </td>
                            <td style={TABLE_CELL_STYLE}>
                              {asString(act['planned_start_date'])} → {asString(act['planned_end_date'])}
                            </td>
                            <td style={TABLE_CELL_STYLE}>
                              {asString(act['status_alias'])} ({asNumber(act['status_code'])})
                            </td>
                            <td style={TABLE_CELL_STYLE}>
                              {photos.length > 0 ? (
                                photos.map((ph) => (
                                  <div key={asString(ph['file_id'])}>
                                    <a
                                      href={getFileDownloadUrl(asString(ph['file_id']))}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{ color: 'var(--text-accent)' }}
                                    >
                                      Photo ({asString(ph['photographer_name'])})
                                    </a>
                                    {asBoolean(ph['is_shared_capture']) ? ' [shared tick]' : ''}
                                  </div>
                                ))
                              ) : (
                                <span style={{ color: 'var(--text-muted)' }}>Click live photo in the daily update card above (GPS + IST stamped)</span>
                              )}
                            </td>
                            {roleMode === 'pm' ? (
                              <td style={TABLE_CELL_STYLE}>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  <select
                                    disabled={!online || busy}
                                    value={deskStatusByAct[actId] ?? ''}
                                    onChange={(e) => {
                                      const val = Number.parseInt(e.target.value, 10);
                                      if (
                                        val === SCHEDULE_ACTIVITY_STATUS.NOT_STARTED ||
                                        val === SCHEDULE_ACTIVITY_STATUS.IN_PROGRESS ||
                                        val === SCHEDULE_ACTIVITY_STATUS.DONE ||
                                        val === SCHEDULE_ACTIVITY_STATUS.BLOCKED
                                      ) {
                                        setDeskStatusByAct((prev) => ({ ...prev, [actId]: val }));
                                      }
                                    }}
                                    style={INPUT_STYLE}
                                  >
                                    <option value="">No change</option>
                                    <option value={SCHEDULE_ACTIVITY_STATUS.IN_PROGRESS}>In progress (4002)</option>
                                    <option value={SCHEDULE_ACTIVITY_STATUS.DONE}>Done (4003)</option>
                                    <option value={SCHEDULE_ACTIVITY_STATUS.BLOCKED}>Blocked (4004)</option>
                                  </select>
                                  <input
                                    type="text"
                                    placeholder="Desk note"
                                    disabled={!online || busy}
                                    value={deskNoteByAct[actId] ?? ''}
                                    onChange={(e) =>
                                      setDeskNoteByAct((prev) => ({ ...prev, [actId]: e.target.value }))
                                    }
                                    style={INPUT_STYLE}
                                  />
                                </div>
                              </td>
                            ) : null}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Online-only PM desk completion submit (`9504`) */}
              {roleMode === 'pm' && activities.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Source record ref (required for PM desk 9504)"
                    disabled={!online || busy}
                    value={deskRefByStore[sid] ?? ''}
                    onChange={(e) => setDeskRefByStore((prev) => ({ ...prev, [sid]: e.target.value }))}
                    style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Manpower"
                    disabled={!online || busy}
                    value={deskManpowerByStore[sid] ?? '0'}
                    onChange={(e) =>
                      setDeskManpowerByStore((prev) => ({ ...prev, [sid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, width: '110px' }}
                  />
                  <button
                    type="button"
                    disabled={!online || busy || !(deskRefByStore[sid] ?? '').trim()}
                    onClick={() => void handleSubmitPmDeskEntry(st)}
                    style={PRIMARY_BTN_STYLE(!online || busy || !(deskRefByStore[sid] ?? '').trim())}
                  >
                    Record PM desk entry (9504)
                  </button>
                </div>
              ) : null}

              {/* Returned Daily Updates (`4410 -> 4402`, DM-W32 — zero checkboxes) */}
              {returnedUpdates.map((ret) => {
                const retId = asString(ret['daily_update_id']);
                const directions = asArray<Record<string, unknown>>(ret['proj_head_directions']);
                const pts = asArray<Record<string, unknown>>(ret['points']);
                return (
                  <div
                    key={retId}
                    data-testid={`ch4-returned-update-${retId}`}
                    style={{
                      border: '1px solid var(--text-danger)',
                      borderRadius: '4px',
                      padding: 'var(--sp-3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                    }}
                  >
                    <strong style={{ color: 'var(--text-danger)' }}>
                      Returned for correction (4410) — Report {asString(ret['report_date'])} · Round{' '}
                      {asNumber(ret['revision_count'], 1)} (zero completion checkboxes, DM-W32)
                    </strong>
                    {directions.map((dir, i) => (
                      <div key={i} style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                        <strong>Project Head direction ({asString(dir['directed_by_name'])}):</strong>{' '}
                        {asString(dir['direction_text'])}
                      </div>
                    ))}
                    {pts.map((pt) => {
                      const ptId = asString(pt['id']);
                      return (
                        <div key={ptId} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-heading)' }}>
                            [{asString(pt['part_ref'])}] {asString(pt['point_text'])}
                          </span>
                          <input
                            type="text"
                            placeholder="Write reply (text or attach a live camera file)"
                            disabled={!online || busy}
                            value={replyTextByPointId[ptId] ?? asString(pt['reply_text'])}
                            onChange={(e) =>
                              setReplyTextByPointId((prev) => ({ ...prev, [ptId]: e.target.value }))
                            }
                            style={INPUT_STYLE}
                          />
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleResubmitReturnedUpdate(sid, ret)}
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Resubmit corrected update (4402)
                    </button>
                  </div>
                );
              })}
            </section>
          );
        })
      )}
    </Ch4ScreenFrame>
  );
}
