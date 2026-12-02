// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 5 Screens 5 & 6 (`specs/015-tvastra-lld/25-ch5.md` §7–§8):
// - `Ch5DesignCheckRoute` (`s_ch5_design_check`, Step 5.4 Release 3 flag-gated `ch5_design_check_r3`,
//   `E22`, `AiPausedBanner` on `$50` hard stop `8940` `DM-W436`, manual verdict `5460`/`5470` never
//   `5430` `G-ch5-22`, and `9505`–`9507` clearances incl. integer paise design deviation `DM-W77`).
// - `Ch5VirtualSignoffRoute` (`s_ch5_virtual_signoff`, Step 5.5): pinned `5.1`/`5.2` takeover summaries,
//   server-tracked Project Head walkthrough video playback progress tracker (`DM-W136` `/video-watch/start`
//   + `<video>` stream + `/video-watched`), 3-approver parallel turns (`9003`/`9016`/`9006`) carrying
//   forward frozen `1102` approvals (`DM-W31`), and structured `1103` revision returns (`DM-W32`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Ch5DesignCheck,
  Ch5DesignCheckDesk,
  Ch5DesignCheckDeskFixtureProps,
  Ch5DesignCheckFixtureProps,
  Ch5VirtualSignoff,
  Ch5VirtualSignoffDesk,
  Ch5VirtualSignoffDeskFixtureProps,
  Ch5VirtualSignoffFixtureProps,
} from '../../generated/ch5';
import {
  apiGet,
  apiPost,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  subscribeInvalidations,
} from '../../api/client';
import { AiPausedBanner, isAiBudgetPausedError } from '../../components/AiPausedBanner';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  APPROVAL_TURN_STATUS,
  CARD_STYLE,
  CH5_ONLINE_ONLY_COPY,
  CH5_R3_DISABLED_COPY,
  CH5_VIDEO_WATCH_MIN_RATIO,
  Ch5ActionNotice,
  Ch5ErrorRetryBanner,
  Ch5ScreenFrame,
  DANGER_BTN_STYLE,
  DESIGN_CHECK_CLEARANCE_KIND,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  ROLE_CODE,
  SECONDARY_BTN_STYLE,
  WALKTHROUGH_PAIR_STATUS,
  asArray,
  asBoolean,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  deriveCh5BoardState,
  isCh5DesignCheckR3Enabled,
  parseRupeesInputToPaise,
} from './shared';

// ---------------------------------------------------------------------------
// 5. `s_ch5_design_check` — Step 5.4 AI Design Check (Release 3 Flag-Gated)
// ---------------------------------------------------------------------------

export interface Ch5DesignCheckRouteProps {
  readonly r3EnabledOverride?: boolean;
}

export function Ch5DesignCheckRoute({
  r3EnabledOverride,
}: Ch5DesignCheckRouteProps = {}): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Per-pair clearance / manual verdict drafts
  const [clearKindByPair, setClearKindByPair] = React.useState<Record<string, 9505 | 9506 | 9507>>({});
  const [noteByPair, setNoteByPair] = React.useState<Record<string, string>>({});
  const [rectPhotoByPair, setRectPhotoByPair] = React.useState<Record<string, string>>({});
  const [devDescByPair, setDevDescByPair] = React.useState<Record<string, string>>({});
  const [devDrawingsByPair, setDevDrawingsByPair] = React.useState<Record<string, string>>({});
  const [devCostRupeesByPair, setDevCostRupeesByPair] = React.useState<Record<string, string>>({});
  const [devDaysByPair, setDevDaysByPair] = React.useState<Record<string, string>>({});
  const [manualModeOpened, setManualModeOpened] = React.useState<boolean>(false);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/design-check`,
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
      tables: ['walkthrough_capture', 'walkthrough_photo_pair', 'ai_run', 'design_deviation'],
    });
  }, [storeId, reload]);

  const serverR3Flag =
    typeof data?.['ch5_design_check_r3'] === 'boolean'
      ? (data['ch5_design_check_r3'] as boolean)
      : null;
  const r3Enabled = isCh5DesignCheckR3Enabled(serverR3Flag, r3EnabledOverride);
  const banner = asRecord(data?.['banner']);
  const capture = asRecord(data?.['capture']);
  const pairs = asArray<Record<string, unknown>>(data?.['pairs']);
  const aiBudgetPaused =
    asBoolean(data?.['ai_budget_paused_this_month']) ||
    asBoolean(banner?.['ai_budget_paused']) ||
    isAiBudgetPausedError(error);
  const canClear = hasAllowedAction(me, 'ch5.design_chk.clear');

  const handleRunAi = async (pairIds?: readonly string[]): Promise<void> => {
    const captureId = asNullableString(capture?.['capture_id']) ?? asNullableString(capture?.['id']);
    if (!online || busy || !storeId || !r3Enabled || !canClear || !captureId || aiBudgetPaused) {
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/design-check/run`,
        { capture_id: captureId, pair_ids: pairIds },
      );
      setActionMsg('Queued AI design check (Bedrock Sonnet 5, feature 9848).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const buildClearancePayload = (pairId: string): Record<string, unknown> | null => {
    const kind = clearKindByPair[pairId] ?? DESIGN_CHECK_CLEARANCE_KIND.FALSE_POSITIVE;
    const note = (noteByPair[pairId] ?? '').trim();
    if (kind === DESIGN_CHECK_CLEARANCE_KIND.RECTIFIED_ON_SITE) {
      const photoId = (rectPhotoByPair[pairId] ?? '').trim();
      if (!photoId) return null;
      return {
        clearance_kind_code: DESIGN_CHECK_CLEARANCE_KIND.RECTIFIED_ON_SITE,
        rectified_photo_file_id: photoId,
        clearance_note: note || undefined,
      };
    }
    if (kind === DESIGN_CHECK_CLEARANCE_KIND.FALSE_POSITIVE) {
      if (note.length < 10) return null;
      return {
        clearance_kind_code: DESIGN_CHECK_CLEARANCE_KIND.FALSE_POSITIVE,
        clearance_note: note,
      };
    }
    const desc = (devDescByPair[pairId] ?? '').trim();
    const drawings = (devDrawingsByPair[pairId] ?? '').trim();
    const costPaise = parseRupeesInputToPaise(devCostRupeesByPair[pairId] ?? '0');
    const daysDelta = Number.parseInt(devDaysByPair[pairId] ?? '0', 10);
    if (desc.length < 15 || !drawings || costPaise === null || !Number.isInteger(daysDelta)) {
      return null;
    }
    return {
      clearance_kind_code: DESIGN_CHECK_CLEARANCE_KIND.REFERRED_TO_DESIGN_DEVIATION,
      deviation_description: desc,
      affected_drawing_refs: drawings,
      cost_delta_paise: costPaise,
      currency_code: 'INR',
      days_delta: daysDelta,
      clearance_note: note || undefined,
    };
  };

  const handleClearPair = async (pair: Record<string, unknown>): Promise<void> => {
    const pairId = asString(pair['id']);
    const payload = buildClearancePayload(pairId);
    if (!online || busy || !storeId || !canClear || !payload) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/design-check/pairs/${encodeURIComponent(pairId)}/clear`,
        {
          expected_version: asNumber(pair['version'], 1),
          payload,
        },
      );
      setActionMsg(
        `Pair cleared (${asNumber(res.data['pair_status_code'], 5470)}).${
          asBoolean(res.data['virtual_signoff_opened']) ? ' Virtual Sign-off (5.5) opened.' : ''
        }`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleManualVerdict = async (
    pair: Record<string, unknown>,
    verdict: 'clean' | 'issue_cleared',
  ): Promise<void> => {
    const pairId = asString(pair['id']);
    const note = (noteByPair[pairId] ?? '').trim();
    if (!online || busy || !storeId || !canClear || note.length < 10) return;
    const clearance = verdict === 'issue_cleared' ? buildClearancePayload(pairId) : undefined;
    if (verdict === 'issue_cleared' && !clearance) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/design-check/pairs/${encodeURIComponent(pairId)}/manual-verdict`,
        {
          expected_version: asNumber(pair['version'], 1),
          verdict,
          note,
          clearance,
        },
      );
      setActionMsg(
        `Manual comparison recorded (${asNumber(res.data['pair_status_code'], 5460)} — never AI 5430).`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = !r3Enabled || (data !== null && pairs.length === 0);
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText =
    error && !isAiBudgetPausedError(error)
      ? isApiClientError(error)
        ? `${error.message} (${error.code})`
        : 'Could not load AI design check.'
      : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_design_check"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Design check clearance and manual verdict"
      me={me}
      stageData={data}
      banner={banner}
      board={
        isDesktop ? (
          <Ch5DesignCheckDesk {...Ch5DesignCheckDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5DesignCheck {...Ch5DesignCheckFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      {/* Release 3 feature gate (`E22`, `ch5_design_check_r3`) */}
      {!r3Enabled ? (
        <section style={CARD_STYLE} data-testid="ch5-design-check-r3-gated">
          <strong style={{ color: 'var(--text-heading)' }}>Release 3 feature gate inactive</strong>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-body)' }}>
            {CH5_R3_DISABLED_COPY}
          </p>
          <div>
            <Link
              to={`/stores/${encodeURIComponent(storeId)}/ch5/virtual-signoff`}
              style={{ color: 'var(--text-accent)', fontWeight: 700 }}
            >
              Open Virtual Sign-off
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Locked `$50` monthly Bedrock hard-stop banner (`DM-W436`, zero retry button) */}
          <AiPausedBanner
            aiBudgetPaused={aiBudgetPaused}
            error={error}
            manualFallbackLabel="Compare views manually below"
            onManualFallback={() => setManualModeOpened(true)}
          />

          <section style={CARD_STYLE} aria-label="Design check controls">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
              <strong>Photo pairs: {pairs.length}</strong>
              {!aiBudgetPaused && canClear ? (
                <button
                  type="button"
                  disabled={!online || busy || pairs.length === 0}
                  onClick={() => void handleRunAi()}
                  style={{ ...PRIMARY_BTN_STYLE(!online || busy || pairs.length === 0), marginLeft: 'auto' }}
                >
                  Run / Retry AI Design Check (9848)
                </button>
              ) : null}
              {!online ? (
                <span style={{ color: 'var(--text-muted)' }}>{CH5_ONLINE_ONLY_COPY}</span>
              ) : null}
            </div>
          </section>

          {pairs.map((pair) => {
            const pairId = asString(pair['id']);
            const pairStatus = asNumber(pair['pair_status_code'], 5410);
            const compared = asRecord(pair['compared_against_json']);
            const clearKind = clearKindByPair[pairId] ?? DESIGN_CHECK_CLEARANCE_KIND.FALSE_POSITIVE;
            const manualEligible =
              pairStatus === WALKTHROUGH_PAIR_STATUS.AI_FAILED_OR_SKIPPED ||
              (pairStatus === WALKTHROUGH_PAIR_STATUS.SITE_PHOTO_UPLOADED &&
                (aiBudgetPaused || manualModeOpened));

            return (
              <section key={pairId} style={CARD_STYLE} data-testid={`ch5-design-pair-${pairId}`}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
                  <strong style={{ color: 'var(--text-heading)' }}>
                    {asString(pair['view_label'], asString(pair['view_key']))}
                  </strong>
                  <span
                    style={{
                      fontWeight: 700,
                      color:
                        pairStatus === WALKTHROUGH_PAIR_STATUS.AI_MATCHED ||
                        pairStatus === WALKTHROUGH_PAIR_STATUS.MANUALLY_CLEARED_MATCHING ||
                        pairStatus === WALKTHROUGH_PAIR_STATUS.DIFFERENCE_RESOLVED_OR_REFERRED
                          ? 'var(--text-success)'
                          : pairStatus === WALKTHROUGH_PAIR_STATUS.AI_FLAGGED_DIFFERENCE
                            ? 'var(--text-accent)'
                            : 'var(--text-muted)',
                    }}
                  >
                    {asString(pair['pair_status_alias'])} ({pairStatus})
                  </span>
                  {pairStatus === WALKTHROUGH_PAIR_STATUS.MANUALLY_CLEARED_MATCHING ? (
                    <span style={{ color: 'var(--text-accent)' }}>
                      Manual compare verdict (5460 — distinct from AI 5430)
                    </span>
                  ) : null}
                  {asNullableString(pair['render_file_id']) ? (
                    <a
                      href={getFileDownloadUrl(asString(pair['render_file_id']))}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-accent)' }}
                    >
                      Approved 3D Render
                    </a>
                  ) : null}
                  {asNullableString(pair['site_photo_file_id']) ? (
                    <a
                      href={getFileDownloadUrl(asString(pair['site_photo_file_id']))}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-heading)' }}
                    >
                      Site Photo
                    </a>
                  ) : null}
                </div>

                {compared ? (
                  <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                    Compared against approved 3D: <code>{JSON.stringify(compared)}</code>
                  </div>
                ) : null}

                {asNullableString(pair['ai_comment_text']) ? (
                  <div style={{ fontSize: 'var(--ft-3)', color: 'var(--text-heading)' }}>
                    <strong>AI comment:</strong> {asString(pair['ai_comment_text'])}
                  </div>
                ) : null}

                {canClear &&
                (pairStatus === WALKTHROUGH_PAIR_STATUS.AI_FLAGGED_DIFFERENCE || manualEligible) ? (
                  <div style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      <select
                        aria-label={`Clearance type for ${pairId}`}
                        value={clearKind}
                        onChange={(e) =>
                          setClearKindByPair((prev) => ({
                            ...prev,
                            [pairId]: Number(e.target.value) as 9505 | 9506 | 9507,
                          }))
                        }
                        style={INPUT_STYLE}
                      >
                        <option value={9505}>9505 — Rectified on site (camera 9301 photo)</option>
                        <option value={9506}>9506 — False positive (matches render)</option>
                        <option value={9507}>9507 — Refer to design deviation (Ch 2)</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Clearance / manual comparison note (min 10 chars)"
                        value={noteByPair[pairId] ?? ''}
                        onChange={(e) =>
                          setNoteByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                        }
                        style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                      />
                    </div>

                    {clearKind === DESIGN_CHECK_CLEARANCE_KIND.RECTIFIED_ON_SITE ? (
                      <input
                        type="text"
                        placeholder="Replacement 9301 camera file UUIDv7 (clicked live on camera)"
                        value={rectPhotoByPair[pairId] ?? ''}
                        onChange={(e) =>
                          setRectPhotoByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                        }
                        style={INPUT_STYLE}
                      />
                    ) : null}

                    {clearKind === DESIGN_CHECK_CLEARANCE_KIND.REFERRED_TO_DESIGN_DEVIATION ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                        <input
                          type="text"
                          placeholder="Deviation description (min 15 chars)"
                          value={devDescByPair[pairId] ?? ''}
                          onChange={(e) =>
                            setDevDescByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                          }
                          style={{ ...INPUT_STYLE, flex: '2 1 220px' }}
                        />
                        <input
                          type="text"
                          placeholder="Affected drawing refs"
                          value={devDrawingsByPair[pairId] ?? ''}
                          onChange={(e) =>
                            setDevDrawingsByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                          }
                          style={INPUT_STYLE}
                        />
                        <input
                          type="text"
                          placeholder="Cost delta (INR, e.g. 0)"
                          value={devCostRupeesByPair[pairId] ?? '0'}
                          onChange={(e) =>
                            setDevCostRupeesByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                          }
                          style={INPUT_STYLE}
                        />
                        <input
                          type="number"
                          placeholder="Days delta"
                          value={devDaysByPair[pairId] ?? '0'}
                          onChange={(e) =>
                            setDevDaysByPair((prev) => ({ ...prev, [pairId]: e.target.value }))
                          }
                          style={INPUT_STYLE}
                        />
                      </div>
                    ) : null}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      {pairStatus === WALKTHROUGH_PAIR_STATUS.AI_FLAGGED_DIFFERENCE ? (
                        <button
                          type="button"
                          disabled={!online || busy || !buildClearancePayload(pairId)}
                          onClick={() => void handleClearPair(pair)}
                          style={PRIMARY_BTN_STYLE(!online || busy || !buildClearancePayload(pairId))}
                        >
                          Clear AI comment (5470)
                        </button>
                      ) : null}
                      {manualEligible ? (
                        <>
                          <button
                            type="button"
                            disabled={!online || busy || (noteByPair[pairId] ?? '').trim().length < 10}
                            onClick={() => void handleManualVerdict(pair, 'clean')}
                            style={PRIMARY_BTN_STYLE(
                              !online || busy || (noteByPair[pairId] ?? '').trim().length < 10,
                            )}
                          >
                            Manual compare: Matches render (5460)
                          </button>
                          <button
                            type="button"
                            disabled={
                              !online ||
                              busy ||
                              (noteByPair[pairId] ?? '').trim().length < 10 ||
                              !buildClearancePayload(pairId)
                            }
                            onClick={() => void handleManualVerdict(pair, 'issue_cleared')}
                            style={SECONDARY_BTN_STYLE(
                              !online ||
                                busy ||
                                (noteByPair[pairId] ?? '').trim().length < 10 ||
                                !buildClearancePayload(pairId),
                            )}
                          >
                            Manual compare: Difference resolved/referred (5470)
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}
        </>
      )}
    </Ch5ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. `s_ch5_virtual_signoff` — Step 5.5 Virtual Sign-Off (`9777`, `DM-W136`)
// ---------------------------------------------------------------------------

export function Ch5VirtualSignoffRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Server-tracked Project Head video watch session (`DM-W136`)
  const [watchSessionId, setWatchSessionId] = React.useState<string | null>(null);
  const [videoStreamUrl, setVideoStreamUrl] = React.useState<string | null>(null);
  const [maxPositionSec, setMaxPositionSec] = React.useState<number>(0);
  const [watchSubmitted, setWatchSubmitted] = React.useState<boolean>(false);

  // Per-turn approve note / return revision point drafts
  const [approveNoteByTurn, setApproveNoteByTurn] = React.useState<Record<string, string>>({});
  const [returnPartByTurn, setReturnPartByTurn] = React.useState<Record<string, string>>({});
  const [returnPointByTurn, setReturnPointByTurn] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/virtual-signoff`,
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
      tables: [
        'walkthrough_capture',
        'approval_cycle',
        'approval_turn',
        'revision_point',
        'walkthrough_video_watch',
      ],
    });
  }, [storeId, reload]);

  const capture = asRecord(data?.['capture']);
  const captureId = asNullableString(capture?.['id']);
  const captureVersion = asNumber(capture?.['version'], 1);
  const videoDurationSec = Math.max(1, asNumber(capture?.['video_duration_sec'], 1));
  const requiredWatchSec = Math.max(1, Math.floor(videoDurationSec * CH5_VIDEO_WATCH_MIN_RATIO));
  const serverWatchedAt = asNullableString(capture?.['proj_head_video_watched_at']);
  const pairs = asArray<Record<string, unknown>>(data?.['pairs']);
  const cycles = asArray<Record<string, unknown>>(data?.['cycles']);
  const effectiveApprovers = asArray<Record<string, unknown>>(data?.['effective_approver_status']);
  const takeoverAdmin = asRecord(data?.['takeover_admin']);
  const takeoverRetail = asRecord(data?.['takeover_retail']);
  const returnCount = asNumber(data?.['revision_return_count'], 0);
  const canDecide = hasAllowedAction(me, 'ch5.vsignoff.decide');

  const isProjectHeadCaller = (me?.user.roles ?? []).some(
    (r) => r.role_code === ROLE_CODE.PROJECT_HEAD,
  );
  const watchProgressPct = Math.min(100, Math.round((maxPositionSec / videoDurationSec) * 100));
  const reachedWatchThreshold = maxPositionSec >= requiredWatchSec;

  const handleStartVideoWatch = async (): Promise<void> => {
    if (!online || busy || !storeId || !captureId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/virtual-signoff/video-watch/start`,
        { capture_id: captureId },
      );
      setWatchSessionId(asNullableString(res.data['watch_session_id']));
      setVideoStreamUrl(asNullableString(res.data['video_stream_url']));
      setMaxPositionSec(0);
      setWatchSubmitted(false);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmVideoWatched = React.useCallback(
    async (posSec: number): Promise<void> => {
      if (!online || !storeId || !captureId || !watchSessionId || watchSubmitted) return;
      setWatchSubmitted(true);
      setError(null);
      try {
        await apiPost<Record<string, unknown>>(
          `/stores/${encodeURIComponent(storeId)}/ch5/virtual-signoff/video-watched`,
          {
            capture_id: captureId,
            watch_session_id: watchSessionId,
            max_position_sec: Math.floor(posSec),
            expected_capture_version: captureVersion,
          },
        );
        setActionMsg('Project Head walkthrough video watch verified on server (DM-W136).');
        reload();
      } catch (err) {
        setWatchSubmitted(false);
        setError(err);
      }
    },
    [online, storeId, captureId, watchSessionId, watchSubmitted, captureVersion, reload],
  );

  const handleDecideTurn = async (
    turn: Record<string, unknown>,
    toCode: 1102 | 1103,
  ): Promise<void> => {
    const turnId = asString(turn['turn_id'] ?? turn['id']);
    if (!online || busy || !storeId || !canDecide || !turnId) return;
    const roleCode = asNumber(turn['approver_role_code'], 0);
    if (toCode === APPROVAL_TURN_STATUS.APPROVED && roleCode === ROLE_CODE.PROJECT_HEAD && !serverWatchedAt) {
      return;
    }
    const pointText = (returnPointByTurn[turnId] ?? '').trim();
    if (toCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION && pointText.length < 5) return;

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const payload =
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? {
              to_code: APPROVAL_TURN_STATUS.APPROVED,
              note: (approveNoteByTurn[turnId] ?? '').trim() || undefined,
            }
          : {
              to_code: APPROVAL_TURN_STATUS.SENT_FOR_REVISION,
              points: [
                {
                  part_ref: (returnPartByTurn[turnId] ?? '').trim() || 'Walkthrough',
                  point_text: pointText,
                },
              ],
            };
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/virtual-signoff/turns/${encodeURIComponent(turnId)}/transitions`,
        {
          to_code: toCode,
          expected_version: asNumber(turn['version'], 1),
          payload,
        },
      );
      setActionMsg(
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? asBoolean(res.data['all_three_approved'])
            ? 'Virtual Sign-off complete (5340) — Go-live (5.6) task opened for City Head.'
            : 'Approval recorded (1102 — carried forward on any future rounds).'
          : 'Walkthrough returned for revision (1103 / 5330).',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = data !== null && !captureId;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Virtual Sign-off.'
    : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_virtual_signoff"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Virtual Sign-off approvals and returns"
      me={me}
      stageData={data}
      banner={asRecord(data?.['banner'])}
      board={
        isDesktop ? (
          <Ch5VirtualSignoffDesk {...Ch5VirtualSignoffDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5VirtualSignoff {...Ch5VirtualSignoffFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      {isEmpty ? (
        <section style={CARD_STYLE}>
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            Virtual Sign-off opens once both takeovers and the PM&apos;s walkthrough reach the
            server (and clear design check in Release 3).
          </p>
          <div style={{ display: 'flex', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch5/takeover-admin`}>Admin takeover (5.1)</Link>
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch5/takeover-retail`}>Retail takeover (5.2)</Link>
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch5/walkthrough`}>Walkthrough (5.3)</Link>
          </div>
        </section>
      ) : (
        <>
          {/* Pinned 5.1 Admin + 5.2 Retail Takeover Summaries (`PRD.md` L2197) */}
          <section style={CARD_STYLE} aria-label="Pinned takeover summaries">
            <strong style={{ color: 'var(--text-heading)' }}>
              Takeover results included in sign-off package
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: isDesktop ? '1fr 1fr' : '1fr', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              {[
                { title: 'Admin takeover (5.1)', rec: takeoverAdmin },
                { title: 'Retail takeover (5.2)', rec: takeoverRetail },
              ].map(({ title, rec }) => (
                <div
                  key={title}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    padding: 'var(--sp-3)',
                    display: 'grid',
                    gap: '4px',
                  }}
                >
                  <strong>{title}</strong>
                  {rec ? (
                    <>
                      <span>
                        Received: {asNullableString(rec['server_received_at']) ?? 'Pending'} ·
                        Template v{asNumber(rec['template_version_no'], 1)} (
                        {asString(rec['keeper_role_alias'])})
                      </span>
                      <span>
                        Zones: {asNumber(rec['zone_photo_count'], 0)} · OK:{' '}
                        {asNumber(rec['ok_count'], 0)} · Not OK:{' '}
                        {asNumber(rec['not_ok_count'], 0)} · NA: {asNumber(rec['na_count'], 0)}
                      </span>
                    </>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Not received yet.</span>
                  )}
                </div>
              ))}
            </div>
            {returnCount >= 2 ? (
              <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)', fontWeight: 700 }}>
                Escalated: {returnCount} revision returns recorded on this walkthrough (H4).
              </div>
            ) : null}
          </section>

          {/* Server-tracked Project Head Video Playback Progress Tracker (`DM-W136`) */}
          <section
            style={CARD_STYLE}
            aria-label="Walkthrough video playback verification"
            data-testid="ch5-vsignoff-video-tracker"
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                Walkthrough video ({videoDurationSec}s)
              </strong>
              {serverWatchedAt ? (
                <span data-testid="ch5-vsignoff-video-verified" style={{ color: 'var(--text-success)', fontWeight: 700 }}>
                  Project Head watch verified on server: {serverWatchedAt}
                </span>
              ) : (
                <span style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
                  Project Head must watch ≥{Math.round(CH5_VIDEO_WATCH_MIN_RATIO * 100)}% ({requiredWatchSec}s) via tracked stream to unlock Approve (DM-W136).
                </span>
              )}
            </div>

            {isProjectHeadCaller && !serverWatchedAt ? (
              <div style={{ display: 'grid', gap: 'var(--sp-2)' }}>
                {!videoStreamUrl ? (
                  <div>
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() => void handleStartVideoWatch()}
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Start tracked video playback
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      controls
                      src={videoStreamUrl}
                      data-testid="ch5-vsignoff-video-player"
                      style={{ width: '100%', maxWidth: '640px', borderRadius: '6px' }}
                      onTimeUpdate={(e) => {
                        const pos = e.currentTarget.currentTime;
                        setMaxPositionSec((prev) => {
                          const next = Math.max(prev, pos);
                          if (next >= requiredWatchSec && !watchSubmitted) {
                            void handleConfirmVideoWatched(next);
                          }
                          return next;
                        });
                      }}
                      onEnded={(e) => {
                        const pos = Math.max(maxPositionSec, e.currentTarget.duration || videoDurationSec);
                        setMaxPositionSec(pos);
                        if (!watchSubmitted) {
                          void handleConfirmVideoWatched(pos);
                        }
                      }}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
                      <progress value={watchProgressPct} max={100} aria-label="Video watch progress" />
                      <span>
                        Watched {Math.floor(maxPositionSec)}s / {videoDurationSec}s ({watchProgressPct}%)
                      </span>
                      <button
                        type="button"
                        disabled={!online || !reachedWatchThreshold || watchSubmitted}
                        onClick={() => void handleConfirmVideoWatched(maxPositionSec)}
                        style={SECONDARY_BTN_STYLE(!online || !reachedWatchThreshold || watchSubmitted)}
                      >
                        Verify watch completion
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : asNullableString(capture?.['video_file_id']) ? (
              <a
                href={getFileDownloadUrl(asString(capture?.['video_file_id']))}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)', fontWeight: 600 }}
              >
                Open walkthrough video
              </a>
            ) : null}
          </section>

          {/* 3-Approver Parallel Turns (Project Head 9003, CPO 9016, Retail Coord 9006) */}
          <section style={CARD_STYLE} aria-label="Virtual sign-off approver turns" data-testid="ch5-vsignoff-turns">
            <strong style={{ color: 'var(--text-heading)' }}>
              Parallel approvers (Project Head · CPO · Retail Coordinator)
            </strong>
            {!online ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {CH5_ONLINE_ONLY_COPY}
              </span>
            ) : null}
            {(effectiveApprovers.length > 0 ? effectiveApprovers : cycles).map((turn, idx) => {
              const turnId = asString(turn['turn_id'] ?? turn['id'] ?? idx);
              const roleCode = asNumber(turn['approver_role_code'], 0);
              const statusCode = asNumber(turn['status_code'], APPROVAL_TURN_STATUS.WAITING);
              const callerHoldsRole = (me?.user.roles ?? []).some((r) => r.role_code === roleCode);
              const isWaiting = statusCode === APPROVAL_TURN_STATUS.WAITING;
              const blockedByVideo = roleCode === ROLE_CODE.PROJECT_HEAD && !serverWatchedAt;

              return (
                <div
                  key={turnId}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    padding: 'var(--sp-3)',
                    display: 'grid',
                    gap: 'var(--sp-2)',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                    <strong>
                      {asString(turn['role_alias'])} ({roleCode})
                    </strong>
                    <span
                      style={{
                        fontWeight: 700,
                        color:
                          statusCode === APPROVAL_TURN_STATUS.APPROVED
                            ? 'var(--text-success)'
                            : statusCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION
                              ? 'var(--text-danger)'
                              : 'var(--text-accent)',
                      }}
                    >
                      {asString(turn['status_alias'])} ({statusCode})
                    </span>
                    {asNullableString(turn['decided_at']) ? (
                      <span style={{ color: 'var(--text-muted)' }}>
                        Decided by {asString(turn['decided_by_name'])} at {asString(turn['decided_at'])}
                      </span>
                    ) : null}
                  </div>

                  {statusCode === APPROVAL_TURN_STATUS.APPROVED ? (
                    <span style={{ color: 'var(--text-success)' }}>
                      Approved — locked and carried forward across any revision round (DM-W31).
                    </span>
                  ) : null}

                  {isWaiting && canDecide && callerHoldsRole ? (
                    <div style={{ display: 'grid', gap: 'var(--sp-2)' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="Optional approval note"
                          value={approveNoteByTurn[turnId] ?? ''}
                          onChange={(e) =>
                            setApproveNoteByTurn((prev) => ({ ...prev, [turnId]: e.target.value }))
                          }
                          style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                        />
                        <button
                          type="button"
                          data-testid={`ch5-vsignoff-approve-${roleCode}`}
                          disabled={!online || busy || blockedByVideo}
                          onClick={() => void handleDecideTurn(turn, APPROVAL_TURN_STATUS.APPROVED)}
                          style={PRIMARY_BTN_STYLE(!online || busy || blockedByVideo)}
                        >
                          Approve (1102)
                        </button>
                      </div>
                      {blockedByVideo ? (
                        <span style={{ color: 'var(--text-accent)' }}>
                          Watch the walkthrough video above to unlock Approve (DM-W136).
                        </span>
                      ) : null}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                        <input
                          type="text"
                          placeholder="Part reference (e.g. Reception)"
                          value={returnPartByTurn[turnId] ?? ''}
                          onChange={(e) =>
                            setReturnPartByTurn((prev) => ({ ...prev, [turnId]: e.target.value }))
                          }
                          style={INPUT_STYLE}
                        />
                        <input
                          type="text"
                          placeholder="Return revision point (min 5 chars, DM-W32)"
                          value={returnPointByTurn[turnId] ?? ''}
                          onChange={(e) =>
                            setReturnPointByTurn((prev) => ({ ...prev, [turnId]: e.target.value }))
                          }
                          style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                        />
                        <button
                          type="button"
                          disabled={!online || busy || (returnPointByTurn[turnId] ?? '').trim().length < 5}
                          onClick={() =>
                            void handleDecideTurn(turn, APPROVAL_TURN_STATUS.SENT_FOR_REVISION)
                          }
                          style={DANGER_BTN_STYLE(
                            !online || busy || (returnPointByTurn[turnId] ?? '').trim().length < 5,
                          )}
                        >
                          Return for revision (1103)
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>

          {/* Matched 3D Pairs summary (AI vs Manual badge G-ch5-22) */}
          {pairs.length > 0 ? (
            <section style={CARD_STYLE} aria-label="Matched photo pairs">
              <strong style={{ color: 'var(--text-heading)' }}>
                Matched 3D views ({pairs.length})
              </strong>
              <div style={{ display: 'grid', gap: '6px', fontSize: 'var(--ft-2)' }}>
                {pairs.map((p) => (
                  <div key={asString(p['id'])}>
                    <strong>{asString(p['view_label'], asString(p['view_key']))}</strong> —{' '}
                    {asString(p['pair_status_alias'])} ({asNumber(p['pair_status_code'])})
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </Ch5ScreenFrame>
  );
}
