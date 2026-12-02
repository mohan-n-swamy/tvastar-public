// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 5 Screens 7 & 8 (`specs/015-tvastra-lld/25-ch5.md` §9–§10):
// - `Ch5GoliveRoute` (`s_ch5_golive`, Steps 5.6 & 5.C): Fit (`5102`/`5104`) and Unfit (`5103`) BOTH
//   hard-gated until `5.1` Admin takeover + `5.2` Retail takeover + `5.3` physical walkthrough + `5.5`
//   Virtual Sign-off (`5340`) finish (`DM-W449`, zero early-Unfit shortcut), `5203` Refused licence
//   freeze banner (`DM-W398`), Retail critical snag blocker (`DM-W13`), Admin snag acceptance (`A10`),
//   Project Head/CPO Unfit recovery (`5.C`, `DM-W382`), assignee transitions (`5520`/`5530`/`5540`),
//   and PM Unfit reply.
// - `Ch5ComplianceRoute` (`s_ch5_compliance`, Step 5.7): Section K (`9508..9510`) dynamic `extra_fields_json`
//   columns (`DM-W458`), autosave & versioned `9370` evidence (`DM-W183`), Central FM accept/invalid (`DM-W225`),
//   Compliance contest (`G-w3`), Authority Licences (`5201..5204`) with `ParseReviewPane` + `AiPausedBanner`
//   (`DM-W429`, `DM-W436`, `DM-W399` doc-mandatory resolution), and Q60 compliance gap flags (`5610 -> 5620`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Ch5Compliance,
  Ch5ComplianceDesk,
  Ch5ComplianceDeskFixtureProps,
  Ch5ComplianceFixtureProps,
  Ch5Golive,
  Ch5GoliveDesk,
  Ch5GoliveDeskFixtureProps,
  Ch5GoliveFixtureProps,
} from '../../generated/ch5';
import {
  apiGet,
  apiPatch,
  apiPost,
  confirmParsedDocument,
  fetchParsedDocument,
  generateUuidV7,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
  type ParsedDocumentPreview,
} from '../../api/client';
import { AiPausedBanner, isAiBudgetPausedError } from '../../components/AiPausedBanner';
import {
  ParseReviewPane,
  type ParseReviewConfirmPayload,
} from '../../components/ParseReviewPane';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CHECKLIST_ANSWER_RESULT,
  CH5_ARTIFACT_KIND,
  CH5_LICENCE_TYPE_OPTIONS,
  CH5_ONLINE_ONLY_COPY,
  COMPLIANCE_GAP_FLAG_STATUS,
  Ch5ActionNotice,
  Ch5ErrorRetryBanner,
  Ch5ScreenFrame,
  DANGER_BTN_STYLE,
  GO_LIVE_STATUS,
  INPUT_STYLE,
  LICENCE_RESOLUTION_KIND,
  LICENCE_STATUS,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  SECTION_K_REVIEW_STATUS,
  TABLE_CELL_STYLE,
  UNFIT_RECOVERY_STATUS,
  asArray,
  asBoolean,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  coerceCh5ParsedPreview,
  collectCh5ExtraColumns,
  deriveCh5BoardState,
  formatExtraScalar,
  todayIstDate,
} from './shared';

// ---------------------------------------------------------------------------
// 7. `s_ch5_golive` — Steps 5.6 Go-Live & 5.C Unfit Recovery (`DM-W449`, `DM-W398`)
// ---------------------------------------------------------------------------

export function Ch5GoliveRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // City Head Fit / Unfit inputs (`DM-W13`, `DM-W449`)
  const [goLiveDate, setGoLiveDate] = React.useState<string>(() => todayIstDate());
  const [acceptOpenAdminSnags, setAcceptOpenAdminSnags] = React.useState<boolean>(false);
  const [unfitReason, setUnfitReason] = React.useState<string>('');

  // Project Head / CPO Recovery assign (`DM-W382`)
  const [recUserId, setRecUserId] = React.useState<string>('');
  const [recActionText, setRecActionText] = React.useState<string>('');
  const [recBlocksFit, setRecBlocksFit] = React.useState<boolean>(true);
  const [recNoteByAction, setRecNoteByAction] = React.useState<Record<string, string>>({});

  // PM Unfit reply (`ch5.golive.unfit_rep`)
  const [pmReplyText, setPmReplyText] = React.useState<string>('');
  const [pmReplyActionId, setPmReplyActionId] = React.useState<string>('');

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/go-live`,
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
        'go_live_record',
        'unfit_recovery_action',
        'snag',
        'licence_record',
        'walkthrough_capture',
        'checklist_run',
        'revision_point',
      ],
    });
  }, [storeId, reload]);

  const banner = asRecord(data?.['banner']);
  const readiness = asRecord(data?.['readiness']) ?? data ?? {};
  const currentStatus = asRecord(data?.['current_status']) ?? asRecord(banner?.['go_live_status']);
  const currentStatusCode = asNumber(currentStatus?.['code'], GO_LIVE_STATUS.PENDING);
  const storeVersion = asNumber(data?.['store_version'], 1);

  const adminDone = asBoolean(readiness['admin_takeover_done']);
  const retailDone = asBoolean(readiness['retail_takeover_done']);
  const walkthroughDone = asBoolean(readiness['walkthrough_done']);
  const virtualSignoffDone = asBoolean(readiness['virtual_signoff_done']);
  const prereqsReady = adminDone && retailDone && walkthroughDone && virtualSignoffDone; // DM-W449

  const openRetailCrit = asNumber(readiness['open_retail_critical_snags'], 0);
  const openAdminCrit = asNumber(readiness['open_admin_critical_snags'], 0);
  const openAdminNonCrit = asNumber(readiness['open_admin_non_critical_snags'], 0);
  const openAdminTotal = openAdminCrit + openAdminNonCrit;
  const refusedLicencesCount = asNumber(readiness['refused_licences_5203'], 0);
  const refusedLicences = asArray<Record<string, unknown>>(data?.['refused_licences']);
  const blockingRetailSnags = asArray<Record<string, unknown>>(data?.['open_retail_critical_snag_list']);
  const history = asArray<Record<string, unknown>>(data?.['history']);
  const recoveryActions = asArray<Record<string, unknown>>(data?.['recovery_actions']);
  const pmReplies = asArray<Record<string, unknown>>(data?.['pm_unfit_replies']);
  const sectionKComplete = asBoolean(readiness['section_k_complete']);

  const latestRecord = history[0] ?? null;
  const latestRecordId = asNullableString(latestRecord?.['id']);

  const canDecide = hasAllowedAction(me, 'ch5.golive.decide');
  const canAssignRecovery = hasAllowedAction(me, 'ch5.golive.rec_assign');
  const canPmReply = hasAllowedAction(me, 'ch5.golive.unfit_rep');

  const isAlreadyLive = currentStatusCode === GO_LIVE_STATUS.LIVE;
  const fitBlockedByHardGates =
    !prereqsReady ||
    openRetailCrit > 0 ||
    refusedLicencesCount > 0 ||
    (openAdminTotal > 0 && !acceptOpenAdminSnags) ||
    isAlreadyLive;
  const unfitBlocked = !prereqsReady || isAlreadyLive || unfitReason.trim().length < 15;

  const handleDecide = async (decision: 'fit' | 'unfit'): Promise<void> => {
    if (!online || busy || !storeId || !canDecide || !prereqsReady) return;
    if (decision === 'fit' && fitBlockedByHardGates) return;
    if (decision === 'unfit' && unfitBlocked) return;

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const body =
        decision === 'fit'
          ? {
              decision: 'fit' as const,
              go_live_date: goLiveDate,
              accept_open_admin_snags: openAdminTotal > 0 ? acceptOpenAdminSnags : undefined,
              expected_store_version: storeVersion,
            }
          : {
              decision: 'unfit' as const,
              reason: unfitReason.trim(),
              expected_store_version: storeVersion,
            };
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/go-live/decide`,
        body,
      );
      const nextCode = asNumber(res.data['status_code'], 0);
      setUnfitReason('');
      setActionMsg(
        nextCode === GO_LIVE_STATUS.LIVE
          ? `Store declared Live (${goLiveDate}).${
              asBoolean(res.data['ch5_auto_closed']) ? ' Chapter 5 auto-closed.' : ''
            }`
          : nextCode === GO_LIVE_STATUS.FIT
            ? `Store marked Fit with planned go-live date ${goLiveDate} (5102).`
            : 'Store marked Unfit (5103) — recovery (5.C) handed to Project Head & CPO.',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAssignRecovery = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !canAssignRecovery || !latestRecordId) return;
    if (!recUserId.trim() || recActionText.trim().length < 10) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/go-live/recovery`,
        {
          go_live_record_id: latestRecordId,
          directed_to_user_id: recUserId.trim(),
          action_text: recActionText.trim(),
          blocks_next_fit_look: recBlocksFit,
        },
      );
      setRecActionText('');
      setActionMsg('Recovery action assigned (5510).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleTransitionRecovery = async (
    action: Record<string, unknown>,
    toCode: 5520 | 5530 | 5540,
  ): Promise<void> => {
    const actionId = asString(action['id']);
    const note = (recNoteByAction[actionId] ?? '').trim();
    if (!online || busy || !storeId || !actionId) return;
    if ((toCode === 5530 || toCode === 5540) && note.length < 10) return;

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/recovery-actions/${encodeURIComponent(actionId)}/transitions`,
        {
          expected_version: asNumber(action['version'], 1),
          to_code: toCode,
          reason: note || undefined,
        },
      );
      setRecNoteByAction((prev) => ({ ...prev, [actionId]: '' }));
      setActionMsg(`Recovery action updated (${toCode}).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePmUnfitReply = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !canPmReply || !latestRecordId || pmReplyText.trim().length < 10) {
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/go-live/unfit-reply`,
        {
          go_live_record_id: latestRecordId,
          recovery_action_id: pmReplyActionId || null,
          reply_text: pmReplyText.trim(),
        },
      );
      setPmReplyText('');
      setActionMsg(
        `PM reply recorded.${
          asBoolean(res.data['reconsideration_task_opened'])
            ? ' Reconsideration task opened for City Head.'
            : ''
        }`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = data !== null && !prereqsReady && history.length === 0;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Go-live screen.'
    : null;
  const sid = encodeURIComponent(storeId);

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_golive"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Go-live Fit/Unfit decisions and recovery actions"
      me={me}
      stageData={data}
      banner={banner}
      board={
        isDesktop ? (
          <Ch5GoliveDesk {...Ch5GoliveDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5Golive {...Ch5GoliveFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      {/* Explicit 5203 Refused Licence Freeze Banner (`DM-W330`, `DM-W398`, `DM-W399`) */}
      {refusedLicencesCount > 0 || refusedLicences.length > 0 ? (
        <section
          role="alert"
          data-testid="ch5-golive-licence-freeze-banner"
          style={{
            border: '1px solid var(--text-danger)',
            background: 'var(--surface-danger-soft, var(--surface-inset))',
            borderRadius: 'var(--r-sm, 6px)',
            padding: 'var(--sp-4)',
            display: 'grid',
            gap: 'var(--sp-2)',
            fontSize: 'var(--ft-3)',
          }}
        >
          <strong style={{ color: 'var(--text-danger)' }}>
            Go-live frozen by refused authority licence (5203) — Fit disabled (DM-W398).
          </strong>
          {refusedLicences.map((lic) => (
            <div key={asString(lic['id'])} style={{ fontSize: 'var(--ft-2)' }}>
              <strong>{asString(lic['licence_type_alias'])}:</strong> {asString(lic['refusal_reason'])}
            </div>
          ))}
          <div>
            <Link
              to={`/stores/${sid}/ch5/compliance`}
              style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
            >
              Resolve licence with uploaded document in Compliance (5.7)
            </Link>
          </div>
        </section>
      ) : null}

      {/* Hard 4-Prerequisite Readiness Gate for BOTH Fit & Unfit (`DM-W449`, zero early-Unfit shortcut) */}
      <section style={CARD_STYLE} aria-label="Go-live prerequisite checklist" data-testid="ch5-golive-prereqs">
        <strong style={{ color: 'var(--text-heading)' }}>
          Go-live prerequisites — all 4 required before Fit or Unfit (DM-W449)
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: isDesktop ? 'repeat(4, 1fr)' : '1fr', gap: 'var(--sp-2)', fontSize: 'var(--ft-2)' }}>
          {[
            { label: '5.1 Admin takeover', done: adminDone, to: `/stores/${sid}/ch5/takeover-admin` },
            { label: '5.2 Retail takeover', done: retailDone, to: `/stores/${sid}/ch5/takeover-retail` },
            { label: '5.3 Physical walkthrough', done: walkthroughDone, to: `/stores/${sid}/ch5/walkthrough` },
            { label: '5.5 Virtual Sign-off (5340)', done: virtualSignoffDone, to: `/stores/${sid}/ch5/virtual-signoff` },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                border: item.done ? '1px solid var(--text-success)' : '1px solid var(--border-accent)',
                borderRadius: '4px',
                padding: 'var(--sp-2) var(--sp-3)',
              }}
            >
              <div style={{ fontWeight: 700, color: item.done ? 'var(--text-success)' : 'var(--text-accent)' }}>
                {item.done ? 'Complete' : 'Pending'}
              </div>
              <Link to={item.to} style={{ color: 'var(--text-heading)' }}>
                {item.label}
              </Link>
            </div>
          ))}
        </div>

        {!prereqsReady ? (
          <p data-testid="ch5-golive-no-early-unfit" style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
            Fit and Unfit both remain locked until 5.1, 5.2, 5.3, and 5.5 complete so all snags are
            logged first (no early-Unfit shortcut, DM-W449).
          </p>
        ) : null}

        {openRetailCrit > 0 ? (
          <div style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            <strong>{openRetailCrit} open Retail critical snag(s) block Fit (DM-W13).</strong>{' '}
            {blockingRetailSnags.map((s) => asString(s['caption'])).slice(0, 3).join(' · ')}{' '}
            <Link to={`/stores/${sid}/ch5/snags`} style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
              Open Snags
            </Link>
          </div>
        ) : null}

        {isAlreadyLive ? (
          <div
            data-testid="ch5-golive-live-card"
            style={{
              border: '1px solid var(--text-success)',
              borderRadius: '4px',
              padding: 'var(--sp-3)',
              fontSize: 'var(--ft-3)',
            }}
          >
            <strong style={{ color: 'var(--text-success)' }}>Store is Live (5104).</strong>{' '}
            <span>
              {sectionKComplete
                ? 'Chapter 5 closed (Live + Section K complete, DM-W133).'
                : 'Waiting for Section K Compliance (5.7) to close Chapter 5.'}
            </span>
          </div>
        ) : null}
      </section>

      {/* City Head Decision Controls (Fit 5102/5104 + Unfit 5103) */}
      {canDecide && !isAlreadyLive ? (
        <section style={CARD_STYLE} aria-label="City Head Go-live decision" data-testid="ch5-golive-decision-form">
          <strong style={{ color: 'var(--text-heading)' }}>
            City Head Go-live decision (5.6)
          </strong>
          {!online ? (
            <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              {CH5_ONLINE_ONLY_COPY}
            </span>
          ) : null}

          <div style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <label style={{ fontSize: 'var(--ft-2)', fontWeight: 600 }}>
                Go-live date (IST, unrestricted):
              </label>
              <input
                type="date"
                aria-label="Go-live date"
                value={goLiveDate}
                onChange={(e) => setGoLiveDate(e.target.value)}
                style={INPUT_STYLE}
              />
              <button
                type="button"
                data-testid="ch5-golive-fit-btn"
                disabled={!online || busy || fitBlockedByHardGates || !goLiveDate}
                onClick={() => void handleDecide('fit')}
                style={PRIMARY_BTN_STYLE(!online || busy || fitBlockedByHardGates || !goLiveDate)}
              >
                {goLiveDate <= todayIstDate()
                  ? 'Declare Fit & Live (5104)'
                  : 'Declare Fit — schedule date (5102)'}
              </button>
            </div>

            {openAdminTotal > 0 ? (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
                <input
                  type="checkbox"
                  checked={acceptOpenAdminSnags}
                  onChange={(e) => setAcceptOpenAdminSnags(e.target.checked)}
                />
                {openAdminTotal} open Admin snag(s) do not block Fit. Tick confirmation to declare Fit
                (critical Admin snags still block final bill 6.C, DM-W13, DM-W14, A10).
              </label>
            ) : null}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}>
            <input
              type="text"
              placeholder="Unfit reason (min 15 chars — hands recovery 5.C to Project Head & CPO)"
              value={unfitReason}
              onChange={(e) => setUnfitReason(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 260px' }}
            />
            <button
              type="button"
              data-testid="ch5-golive-unfit-btn"
              disabled={!online || busy || unfitBlocked}
              onClick={() => void handleDecide('unfit')}
              style={DANGER_BTN_STYLE(!online || busy || unfitBlocked)}
            >
              Mark Unfit (5103)
            </button>
          </div>
        </section>
      ) : null}

      {/* Unfit Recovery Actions (5.C — Project Head & CPO only, DM-W382) */}
      {(currentStatusCode === GO_LIVE_STATUS.UNFIT || recoveryActions.length > 0) && (
        <section style={CARD_STYLE} aria-label="Unfit recovery actions" data-testid="ch5-golive-recovery">
          <strong style={{ color: 'var(--text-heading)' }}>
            Unfit Recovery (5.C) — owned by Project Head & CPO (DM-W382)
          </strong>

          {currentStatusCode === GO_LIVE_STATUS.UNFIT && canAssignRecovery && latestRecordId ? (
            <form
              onSubmit={(e) => void handleAssignRecovery(e)}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}
            >
              <input
                type="text"
                placeholder="Direct to user ID"
                value={recUserId}
                onChange={(e) => setRecUserId(e.target.value)}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                placeholder="Recovery action text (min 10 chars)"
                value={recActionText}
                onChange={(e) => setRecActionText(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                <input
                  type="checkbox"
                  checked={recBlocksFit}
                  onChange={(e) => setRecBlocksFit(e.target.checked)}
                />
                Blocks next Fit look (same-day 23:59 IST else +2d)
              </label>
              <button
                type="submit"
                disabled={!online || busy || !recUserId.trim() || recActionText.trim().length < 10}
                style={PRIMARY_BTN_STYLE(
                  !online || busy || !recUserId.trim() || recActionText.trim().length < 10,
                )}
              >
                Assign recovery action (5510)
              </button>
            </form>
          ) : null}

          {recoveryActions.map((act) => {
            const aid = asString(act['id']);
            const st = asNumber(act['status_code'], 5510);
            const isAssignee = me !== null && asString(act['directed_to_user_id']) === me.user.id;
            return (
              <div
                key={aid}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  padding: 'var(--sp-3)',
                  display: 'grid',
                  gap: '6px',
                  fontSize: 'var(--ft-2)',
                }}
              >
                <div>
                  <strong>{asString(act['directed_to_name'])}:</strong> {asString(act['action_text'])}{' '}
                  · <strong>{asString(act['status_alias'])} ({st})</strong> · Due{' '}
                  {asString(act['due_at'])}
                </div>
                {asNullableString(act['decline_reason']) ? (
                  <div style={{ color: 'var(--text-danger)' }}>
                    Dispute reason: {asString(act['decline_reason'])}
                  </div>
                ) : null}
                {(isAssignee || canAssignRecovery) &&
                (st === UNFIT_RECOVERY_STATUS.ASSIGNED || st === UNFIT_RECOVERY_STATUS.ACKNOWLEDGED) ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      placeholder="Dispute or completion note (min 10 chars for 5530/5540)"
                      value={recNoteByAction[aid] ?? ''}
                      onChange={(e) =>
                        setRecNoteByAction((prev) => ({ ...prev, [aid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                    />
                    {st === UNFIT_RECOVERY_STATUS.ASSIGNED && isAssignee ? (
                      <>
                        <button
                          type="button"
                          disabled={!online || busy}
                          onClick={() =>
                            void handleTransitionRecovery(act, UNFIT_RECOVERY_STATUS.ACKNOWLEDGED)
                          }
                          style={PRIMARY_BTN_STYLE(!online || busy)}
                        >
                          Acknowledge (5520)
                        </button>
                        <button
                          type="button"
                          disabled={!online || busy || (recNoteByAction[aid] ?? '').trim().length < 10}
                          onClick={() =>
                            void handleTransitionRecovery(act, UNFIT_RECOVERY_STATUS.DISPUTED)
                          }
                          style={DANGER_BTN_STYLE(
                            !online || busy || (recNoteByAction[aid] ?? '').trim().length < 10,
                          )}
                        >
                          Dispute (5530)
                        </button>
                      </>
                    ) : null}
                    {st === UNFIT_RECOVERY_STATUS.ACKNOWLEDGED ? (
                      <button
                        type="button"
                        disabled={!online || busy || (recNoteByAction[aid] ?? '').trim().length < 10}
                        onClick={() =>
                          void handleTransitionRecovery(act, UNFIT_RECOVERY_STATUS.MARKED_DONE)
                        }
                        style={PRIMARY_BTN_STYLE(
                          !online || busy || (recNoteByAction[aid] ?? '').trim().length < 10,
                        )}
                      >
                        Mark done (5540)
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* PM Reply to Unfit Reasons (`ch5.golive.unfit_rep`) */}
          {currentStatusCode === GO_LIVE_STATUS.UNFIT && canPmReply && latestRecordId ? (
            <form
              onSubmit={(e) => void handlePmUnfitReply(e)}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}
            >
              <select
                aria-label="Optional recovery action link"
                value={pmReplyActionId}
                onChange={(e) => setPmReplyActionId(e.target.value)}
                style={INPUT_STYLE}
              >
                <option value="">General reply to Unfit reason</option>
                {recoveryActions.map((act) => (
                  <option key={asString(act['id'])} value={asString(act['id'])}>
                    Action #{asString(act['id'])}: {asString(act['action_text']).slice(0, 40)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="PM reply to Unfit reasons (min 10 chars)"
                value={pmReplyText}
                onChange={(e) => setPmReplyText(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="submit"
                disabled={!online || busy || pmReplyText.trim().length < 10}
                style={SECONDARY_BTN_STYLE(!online || busy || pmReplyText.trim().length < 10)}
              >
                Submit PM reply
              </button>
            </form>
          ) : null}

          {pmReplies.length > 0 ? (
            <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              <strong>PM Unfit replies ({pmReplies.length}):</strong>
              {pmReplies.map((rp) => (
                <div key={asString(rp['id'])}>
                  {asString(rp['replied_by_name'])} ({asString(rp['replied_at'])}):{' '}
                  {asString(rp['reply_text'])}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      )}

      {/* Append-Only Go-Live Decision History (`E5`) */}
      {history.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Go-live decision history">
          <strong style={{ color: 'var(--text-heading)' }}>
            Append-only Go-live history ({history.length})
          </strong>
          {history.map((h) => (
            <div
              key={asString(h['id'])}
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '6px',
                fontSize: 'var(--ft-2)',
              }}
            >
              <strong>
                #{asNumber(h['decision_no'])} — {asString(h['status_alias'])} (
                {asNumber(h['status_code'])})
              </strong>{' '}
              by {asString(h['decided_by_name'])} at {asString(h['decided_at'])}
              {asNullableString(h['go_live_date']) ? ` · Go-live date ${asString(h['go_live_date'])}` : ''}
              {asNullableString(h['reason']) ? ` · Reason: ${asString(h['reason'])}` : ''}
            </div>
          ))}
        </section>
      ) : null}
    </Ch5ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 8. `s_ch5_compliance` — Step 5.7 Section K (`9508..9510`) & Licences (`5201..5204`)
// ---------------------------------------------------------------------------

export function Ch5ComplianceRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  // Section K per-item edit/review/contest states
  const [itemRemarkById, setItemRemarkById] = React.useState<Record<string, string>>({});
  const [reviewNoteById, setReviewNoteById] = React.useState<Record<string, string>>({});
  const [contestReplyById, setContestReplyById] = React.useState<Record<string, string>>({});

  // Licence PDF/image ParseReviewPane state (`DM-W429`, `DM-W436`)
  const [parsePreview, setParsePreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [parseFilename, setParseFilename] = React.useState<string | undefined>(undefined);
  const [parseError, setParseError] = React.useState<unknown>(null);
  const [confirmError, setConfirmError] = React.useState<unknown>(null);
  const [isConfirmingParse, setIsConfirmingParse] = React.useState(false);
  const [confirmedParsedDocId, setConfirmedParsedDocId] = React.useState<string | null>(null);
  const [uploadedLicenceFileId, setUploadedLicenceFileId] = React.useState<string | null>(null);

  // Record Licence (`5201`/`5202`) form
  const [licTypeCode, setLicTypeCode] = React.useState<number>(9451);
  const [licInitStatus, setLicInitStatus] = React.useState<5201 | 5202>(5201);
  const [licAppliedOn, setLicAppliedOn] = React.useState<string>(() => todayIstDate());
  const [licExpectedOn, setLicExpectedOn] = React.useState<string>('');
  const [licReceivedOn, setLicReceivedOn] = React.useState<string>('');
  const [licExpiryOn, setLicExpiryOn] = React.useState<string>('');

  // Licence transitions (`5202`/`5203`/`5204`)
  const [refusalReasonByLic, setRefusalReasonByLic] = React.useState<Record<string, string>>({});
  const [resolveKindByLic, setResolveKindByLic] = React.useState<Record<string, 9303 | 9304 | 9305>>({});
  const [resolveFileByLic, setResolveFileByLic] = React.useState<Record<string, string>>({});
  const [receiveDateByLic, setReceiveDateByLic] = React.useState<Record<string, string>>({});
  const [expiryPatchByLic, setExpiryPatchByLic] = React.useState<Record<string, string>>({});

  // Compliance gap flag (`Q60`, `5610 -> 5620`)
  const [gapTitle, setGapTitle] = React.useState<string>('');
  const [gapDetail, setGapDetail] = React.useState<string>('');
  const [gapCloseNoteById, setGapCloseNoteById] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/compliance`,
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
        'checklist_run',
        'checklist_item_answer',
        'compliance_item_state',
        'licence_record',
        'compliance_gap_flag',
        'parsed_document',
        'ai_run',
      ],
    });
  }, [storeId, reload]);

  const banner = asRecord(data?.['banner']);
  const templateMissing = asBoolean(data?.['template_missing']);
  const sectionKItems = asArray<Record<string, unknown>>(data?.['section_k_items']);
  const licences = asArray<Record<string, unknown>>(data?.['licences']);
  const gapFlags = asArray<Record<string, unknown>>(data?.['gap_flags']);
  const licenceTypesLive = asArray<Record<string, unknown>>(data?.['licence_types']);

  // DM-W458: collect dynamic extra_fields_json columns from Section K template items
  const sectionKExtraCols = React.useMemo(
    () => collectCh5ExtraColumns(sectionKItems),
    [sectionKItems],
  );

  const canSectionK = hasAllowedAction(me, 'ch5.comp.section_k');
  const canCentralFm = hasAllowedAction(me, 'ch5.comp.licence');
  const aiBudgetPaused =
    asBoolean(data?.['ai_budget_paused']) ||
    asBoolean(banner?.['ai_budget_paused']) ||
    isAiBudgetPausedError(parseError);

  const handleSaveSectionKItem = async (
    item: Record<string, unknown>,
    resultCode: 4101 | 4102 | 4103,
    opts?: { fileId?: string; attested?: boolean },
  ): Promise<void> => {
    const itemId = asString(item['template_item_id']);
    if (!online || busy || !storeId || !canSectionK || !itemId) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPatch<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/compliance/section-k/items/${encodeURIComponent(itemId)}`,
        {
          answer_id: asNullableString(item['answer_id']) ?? generateUuidV7(),
          expected_version: asNumber(item['answer_version'], 0) || undefined,
          result_code: resultCode,
          remark: (itemRemarkById[itemId] ?? asString(item['remark'])).trim() || null,
          file_id: opts?.fileId ?? asNullableString(item['current_file_id']),
          attested: opts?.attested,
          answered_at_utc: new Date().toISOString(),
        },
      );
      setActionMsg(
        `Section K item ${asString(item['item_code'])} autosaved.${
          asBoolean(res.data['ch5_auto_closed']) ? ' Chapter 5 auto-closed!' : ''
        }`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadSectionKEvidence = async (
    item: Record<string, unknown>,
    file: File,
  ): Promise<void> => {
    if (!online || busy || !storeId || !canSectionK) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH5_ARTIFACT_KIND.SECTION_K_PROOF,
        capture_source_code: 9302,
      });
      const currentCode = asNumber(item['result_code'], CHECKLIST_ANSWER_RESULT.PASS);
      const validCode =
        currentCode === 4101 || currentCode === 4102 || currentCode === 4103 ? currentCode : 4101;
      await handleSaveSectionKItem(item, validCode, { fileId: uploaded.file_id });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const handleReviewSectionKItem = async (
    item: Record<string, unknown>,
    reviewCode: 9509 | 9510,
  ): Promise<void> => {
    const itemId = asString(item['template_item_id']);
    const note = (reviewNoteById[itemId] ?? '').trim();
    if (!online || busy || !storeId || !canCentralFm || !itemId) return;
    if (reviewCode === SECTION_K_REVIEW_STATUS.MARKED_INVALID && note.length < 10) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/compliance/section-k/items/${encodeURIComponent(itemId)}/review`,
        {
          expected_version: asNumber(item['state_version'], 1),
          review_status_code: reviewCode,
          review_note: note || undefined,
        },
      );
      setActionMsg(
        reviewCode === SECTION_K_REVIEW_STATUS.ACCEPTED
          ? `Section K item ${asString(item['item_code'])} accepted (9509).`
          : `Section K item ${asString(item['item_code'])} marked invalid (9510) — Compliance notified.`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleContestInvalid = async (item: Record<string, unknown>): Promise<void> => {
    const itemId = asString(item['template_item_id']);
    const pointId = asNullableString(item['open_revision_point_id']);
    const reply = (contestReplyById[itemId] ?? '').trim();
    if (!online || busy || !storeId || !canSectionK || !pointId || reply.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/compliance/section-k/items/${encodeURIComponent(itemId)}/contest`,
        { revision_point_id: pointId, reply_text: reply },
      );
      setContestReplyById((prev) => ({ ...prev, [itemId]: '' }));
      setActionMsg('Contested invalid mark — reset to 9508 Review pending.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadAndParseLicence = async (file: File): Promise<void> => {
    if (!online || busy || !storeId || !canCentralFm) return;
    setBusy(true);
    setParseError(null);
    setConfirmError(null);
    setParseFilename(file.name);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH5_ARTIFACT_KIND.LICENCE_DOCUMENT,
        capture_source_code: 9302,
      });
      setUploadedLicenceFileId(uploaded.file_id);
      const parseRes = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/licences/parse`,
        { file_id: uploaded.file_id },
      );
      const docId = asNullableString(parseRes.data['parsed_document_id']);
      if (docId) {
        const fetched = await fetchParsedDocument(docId);
        setParsePreview(fetched);
      } else {
        setParsePreview(coerceCh5ParsedPreview(parseRes.data));
      }
      setActionMsg('Licence document uploaded and queued/parsed (feature 9853).');
    } catch (err) {
      setParseError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmParsedLicence = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || isConfirmingParse) return;
    setIsConfirmingParse(true);
    setConfirmError(null);
    try {
      const res = await confirmParsedDocument(payload.parsed_document_id, {
        expected_version: payload.expected_version,
        change_reason: payload.change_reason,
        manual_rows: payload.manual_rows,
      });
      setConfirmedParsedDocId(payload.parsed_document_id);
      const extracted = asRecord(parsePreview?.rows?.[0] ?? res.data['extracted_json']);
      if (extracted) {
        const lt = asNumber(extracted['licence_type_code'], 0);
        if (lt >= 9451 && lt <= 9460) setLicTypeCode(lt);
        if (asNullableString(extracted['applied_on'])) setLicAppliedOn(asString(extracted['applied_on']));
        if (asNullableString(extracted['received_on'])) {
          setLicReceivedOn(asString(extracted['received_on']));
          setLicInitStatus(5202);
        }
        if (asNullableString(extracted['expiry_on'])) setLicExpiryOn(asString(extracted['expiry_on']));
      }
      setActionMsg('Parsed licence dates confirmed (8730) and prefilled below.');
    } catch (err) {
      setConfirmError(err);
    } finally {
      setIsConfirmingParse(false);
    }
  };

  const handleCreateLicence = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !canCentralFm || !licAppliedOn) return;
    if (licInitStatus === 5202 && !licReceivedOn) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/licences`,
        {
          licence_type_code: licTypeCode,
          status_code: licInitStatus,
          applied_on: licAppliedOn,
          expected_on: licExpectedOn || null,
          received_on: licInitStatus === 5202 ? licReceivedOn : null,
          expiry_on: licExpiryOn || null,
          document_file_id: uploadedLicenceFileId,
          parsed_document_id: confirmedParsedDocId,
        },
      );
      setConfirmedParsedDocId(null);
      setUploadedLicenceFileId(null);
      setParsePreview(null);
      setActionMsg(`Authority licence recorded (${licInitStatus}).`);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadResolveFile = async (licId: string, file: File): Promise<void> => {
    if (!online || busy || !storeId || !canCentralFm) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH5_ARTIFACT_KIND.LICENCE_DOCUMENT,
        capture_source_code: 9302,
      });
      setResolveFileByLic((prev) => ({ ...prev, [licId]: uploaded.file_id }));
      setActionMsg('Resolution proof uploaded — ready to resolve 5203 → 5204.');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleTransitionLicence = async (
    lic: Record<string, unknown>,
    toCode: 5202 | 5203 | 5204,
  ): Promise<void> => {
    const licId = asString(lic['id']);
    if (!online || busy || !storeId || !canCentralFm || !licId) return;

    let payload: Record<string, unknown>;
    if (toCode === LICENCE_STATUS.RECEIVED) {
      const receivedOn = receiveDateByLic[licId] || todayIstDate();
      payload = { to_code: 5202, received_on: receivedOn, expiry_on: expiryPatchByLic[licId] || null };
    } else if (toCode === LICENCE_STATUS.REFUSED) {
      const reason = (refusalReasonByLic[licId] ?? '').trim();
      if (reason.length < 10) return;
      payload = { to_code: 5203, refusal_reason: reason };
    } else {
      const resolvedFileId = (resolveFileByLic[licId] ?? '').trim();
      const resolvedKind = resolveKindByLic[licId] ?? LICENCE_RESOLUTION_KIND.RECEIVED_LICENCE;
      if (!resolvedFileId) return; // DM-W399 strictly mandatory
      payload = {
        to_code: 5204,
        resolved_file_id: resolvedFileId,
        resolved_kind_code: resolvedKind,
        expiry_on: expiryPatchByLic[licId] || null,
      };
    }

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/licences/${encodeURIComponent(licId)}/transitions`,
        {
          to_code: toCode,
          expected_version: asNumber(lic['version'], 1),
          payload,
        },
      );
      setActionMsg(
        toCode === 5203
          ? 'Licence marked Refused (5203) — Go-live is now frozen (DM-W398).'
          : toCode === 5204
            ? asBoolean(res.data['go_live_frozen'])
              ? 'Licence refusal resolved (5204); other 5203 refusals still hold freeze.'
              : 'Licence refusal resolved (5204) — Go-live freeze lifted.'
            : 'Licence marked Received (5202).',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseGapFlag = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !canCentralFm) return;
    if (gapTitle.trim().length < 5 || gapDetail.trim().length < 10) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/compliance-gap-flags`,
        { title: gapTitle.trim(), detail_text: gapDetail.trim() },
      );
      setGapTitle('');
      setGapDetail('');
      setActionMsg('Compliance gap flag raised (5610) — same-day tasks sent to City Head & PM.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCloseGapFlag = async (flag: Record<string, unknown>): Promise<void> => {
    const flagId = asString(flag['id']);
    const note = (gapCloseNoteById[flagId] ?? '').trim();
    if (!online || busy || !storeId || !canCentralFm || note.length < 10) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/compliance-gap-flags/${encodeURIComponent(flagId)}/transitions`,
        {
          to_code: COMPLIANCE_GAP_FLAG_STATUS.CLOSED,
          expected_version: asNumber(flag['version'], 1),
          payload: { resolution_note: note },
        },
      );
      setGapCloseNoteById((prev) => ({ ...prev, [flagId]: '' }));
      setActionMsg('Compliance gap flag closed (5620).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const licenceOptions =
    licenceTypesLive.length > 0
      ? licenceTypesLive.map((lt) => ({
          code: asNumber(lt['code'], 9451),
          label: asString(lt['alias']),
        }))
      : CH5_LICENCE_TYPE_OPTIONS;

  const isEmpty = data !== null && sectionKItems.length === 0 && licences.length === 0;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Section K & Authority Licences.'
    : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_compliance"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Section K reviews, licence refusal/resolution, and gap flags"
      me={me}
      stageData={data}
      banner={banner}
      board={
        isDesktop ? (
          <Ch5ComplianceDesk {...Ch5ComplianceDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5Compliance {...Ch5ComplianceFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      {/* Section K Checklist (`5.7`, `9508..9510`, dynamic `extra_fields_json` DM-W458) */}
      <section style={CARD_STYLE} aria-label="Section K statutory compliance" data-testid="ch5-section-k">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Section K Compliance Checklist ({sectionKItems.length} items · no day limit, 3d IST reminder)
          </strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Autosaves per item — auto-completes and auto-closes Chapter 5 once Live (DM-W133, G-ch5-23).
          </span>
        </div>

        {templateMissing ? (
          <div role="alert" style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
            Section K checklist is not loaded in Settings. Ask Central FM to load List 22.{' '}
            <Link to="/settings/lists/22">Open Settings List 22</Link>
          </div>
        ) : null}

        {sectionKItems.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                  <th style={TABLE_CELL_STYLE}>Item</th>
                  <th style={TABLE_CELL_STYLE}>Status & Evidence Versions (9370)</th>
                  <th style={TABLE_CELL_STYLE}>Central FM Review (9508–9510)</th>
                  {sectionKExtraCols.map((col) => (
                    <th key={`k-extra:${col}`} style={{ ...TABLE_CELL_STYLE, color: 'var(--text-accent)' }}>
                      {col}
                    </th>
                  ))}
                  <th style={TABLE_CELL_STYLE}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sectionKItems.map((item) => {
                  const itemId = asString(item['template_item_id']);
                  const reviewCode = asNumber(item['review_status_code'], SECTION_K_REVIEW_STATUS.REVIEW_PENDING);
                  const versions = asArray<Record<string, unknown>>(item['evidence_versions']);
                  const isConditional = asBoolean(item['is_conditional']);
                  const extras = asRecord(item['extra_fields_json']) ?? {};

                  return (
                    <tr key={itemId}>
                      <td style={TABLE_CELL_STYLE}>
                        <strong>{asString(item['item_code'])}</strong> — {asString(item['prompt'])}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <div>
                          Answer:{' '}
                          <strong>
                            {asNullableString(item['result_alias']) ?? 'Pending'}
                            {asNumber(item['result_code'], 0) ? ` (${asNumber(item['result_code'])})` : ''}
                          </strong>
                        </div>
                        {asNullableString(item['attested_at']) ? (
                          <div style={{ color: 'var(--text-success)' }}>
                            Conditional attestation saved
                          </div>
                        ) : null}
                        {versions.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                            {versions.map((ver) => (
                              <a
                                key={asString(ver['link_id'])}
                                href={getFileDownloadUrl(asString(ver['file_id']))}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--text-accent)' }}
                              >
                                v{asNumber(ver['version_no'], 1)}
                              </a>
                            ))}
                          </div>
                        ) : null}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <strong
                          style={{
                            color:
                              reviewCode === SECTION_K_REVIEW_STATUS.ACCEPTED
                                ? 'var(--text-success)'
                                : reviewCode === SECTION_K_REVIEW_STATUS.MARKED_INVALID
                                  ? 'var(--text-danger)'
                                  : 'var(--text-accent)',
                          }}
                        >
                          {asString(item['review_status_alias'], 'Review pending')} ({reviewCode})
                        </strong>
                        {asNullableString(item['review_note']) ? (
                          <div style={{ color: 'var(--text-muted)' }}>{asString(item['review_note'])}</div>
                        ) : null}
                      </td>
                      {sectionKExtraCols.map((col) => (
                        <td key={`k-extra:${itemId}:${col}`} style={TABLE_CELL_STYLE}>
                          {formatExtraScalar(extras[col])}
                        </td>
                      ))}
                      <td style={TABLE_CELL_STYLE}>
                        <div style={{ display: 'grid', gap: '6px' }}>
                          {canSectionK ? (
                            <>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                <input
                                  type="text"
                                  placeholder="Remark"
                                  value={itemRemarkById[itemId] ?? asString(item['remark'])}
                                  onChange={(e) =>
                                    setItemRemarkById((prev) => ({ ...prev, [itemId]: e.target.value }))
                                  }
                                  style={{ ...INPUT_STYLE, minHeight: '32px' }}
                                />
                                <button
                                  type="button"
                                  disabled={!online || busy}
                                  onClick={() => void handleSaveSectionKItem(item, 4101)}
                                  style={SECONDARY_BTN_STYLE(!online || busy)}
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  disabled={!online || busy}
                                  onClick={() => void handleSaveSectionKItem(item, 4102)}
                                  style={SECONDARY_BTN_STYLE(!online || busy)}
                                >
                                  Not OK
                                </button>
                                {isConditional ? (
                                  <button
                                    type="button"
                                    disabled={!online || busy}
                                    onClick={() =>
                                      void handleSaveSectionKItem(item, 4103, { attested: true })
                                    }
                                    style={SECONDARY_BTN_STYLE(!online || busy)}
                                  >
                                    Attest NA
                                  </button>
                                ) : null}
                              </div>
                              <label style={{ fontSize: 'var(--ft-2)' }}>
                                Upload / replace proof (9370):{' '}
                                <input
                                  type="file"
                                  disabled={!online || busy}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) void handleUploadSectionKEvidence(item, file);
                                  }}
                                />
                              </label>
                              {reviewCode === SECTION_K_REVIEW_STATUS.MARKED_INVALID &&
                              asNullableString(item['open_revision_point_id']) ? (
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  <input
                                    type="text"
                                    placeholder="Contest invalid mark (min 5 chars)"
                                    value={contestReplyById[itemId] ?? ''}
                                    onChange={(e) =>
                                      setContestReplyById((prev) => ({
                                        ...prev,
                                        [itemId]: e.target.value,
                                      }))
                                    }
                                    style={{ ...INPUT_STYLE, minHeight: '32px' }}
                                  />
                                  <button
                                    type="button"
                                    disabled={!online || busy || (contestReplyById[itemId] ?? '').trim().length < 5}
                                    onClick={() => void handleContestInvalid(item)}
                                    style={SECONDARY_BTN_STYLE(
                                      !online || busy || (contestReplyById[itemId] ?? '').trim().length < 5,
                                    )}
                                  >
                                    Contest
                                  </button>
                                </div>
                              ) : null}
                            </>
                          ) : null}

                          {canCentralFm ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                              <input
                                type="text"
                                placeholder="Review note (min 10 chars for 9510)"
                                value={reviewNoteById[itemId] ?? ''}
                                onChange={(e) =>
                                  setReviewNoteById((prev) => ({ ...prev, [itemId]: e.target.value }))
                                }
                                style={{ ...INPUT_STYLE, minHeight: '32px' }}
                              />
                              <button
                                type="button"
                                disabled={!online || busy}
                                onClick={() =>
                                  void handleReviewSectionKItem(item, SECTION_K_REVIEW_STATUS.ACCEPTED)
                                }
                                style={SECONDARY_BTN_STYLE(!online || busy)}
                              >
                                Accept (9509)
                              </button>
                              <button
                                type="button"
                                disabled={!online || busy || (reviewNoteById[itemId] ?? '').trim().length < 10}
                                onClick={() =>
                                  void handleReviewSectionKItem(
                                    item,
                                    SECTION_K_REVIEW_STATUS.MARKED_INVALID,
                                  )
                                }
                                style={DANGER_BTN_STYLE(
                                  !online || busy || (reviewNoteById[itemId] ?? '').trim().length < 10,
                                )}
                              >
                                Mark invalid (9510)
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
        ) : null}
      </section>

      {/* Authority Licences (`5201..5204`) + Optional Bedrock Haiku `ParseReviewPane` (`DM-W429`, `DM-W436`) */}
      <section style={CARD_STYLE} aria-label="Authority licences" data-testid="ch5-licences">
        <strong style={{ color: 'var(--text-heading)' }}>
          Authority Licences (5201–5204 — Central FM)
        </strong>

        <AiPausedBanner
          aiBudgetPaused={aiBudgetPaused}
          error={parseError}
          manualFallbackLabel="Enter licence dates manually below"
        />

        {canCentralFm ? (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
              <label>
                <strong>Optional AI licence PDF / image parse (9853):</strong>{' '}
                <input
                  type="file"
                  accept=".pdf,image/*"
                  disabled={!online || busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadAndParseLicence(file);
                  }}
                />
              </label>
              {!online ? <span style={{ color: 'var(--text-muted)' }}>{CH5_ONLINE_ONLY_COPY}</span> : null}
            </div>

            {parsePreview || parseError ? (
              <ParseReviewPane
                preview={parsePreview}
                sourceFilename={parseFilename}
                aiBudgetPaused={aiBudgetPaused}
                parseError={parseError}
                confirmError={confirmError}
                isOffline={!online}
                isConfirming={isConfirmingParse}
                requireSaveMeta={false}
                defaultChangeReason="Confirmed parsed authority licence dates"
                onConfirm={handleConfirmParsedLicence}
              />
            ) : null}

            {/* Manual or Confirmed-Parse Licence Entry Form (always open even when AI is paused) */}
            <form
              onSubmit={(e) => void handleCreateLicence(e)}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--sp-2)',
                alignItems: 'center',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
              }}
            >
              <select
                aria-label="Licence type"
                value={licTypeCode}
                onChange={(e) => setLicTypeCode(Number(e.target.value))}
                style={INPUT_STYLE}
              >
                {licenceOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.code})
                  </option>
                ))}
              </select>
              <select
                aria-label="Initial licence status"
                value={licInitStatus}
                onChange={(e) => setLicInitStatus(Number(e.target.value) as 5201 | 5202)}
                style={INPUT_STYLE}
              >
                <option value={5201}>5201 — Applied</option>
                <option value={5202}>5202 — Received</option>
              </select>
              <input
                type="date"
                aria-label="Applied on"
                value={licAppliedOn}
                onChange={(e) => setLicAppliedOn(e.target.value)}
                style={INPUT_STYLE}
              />
              <input
                type="date"
                aria-label="Expected on"
                value={licExpectedOn}
                onChange={(e) => setLicExpectedOn(e.target.value)}
                style={INPUT_STYLE}
              />
              {licInitStatus === 5202 ? (
                <input
                  type="date"
                  aria-label="Received on"
                  value={licReceivedOn}
                  onChange={(e) => setLicReceivedOn(e.target.value)}
                  style={INPUT_STYLE}
                />
              ) : null}
              <input
                type="date"
                aria-label="Expiry on"
                value={licExpiryOn}
                onChange={(e) => setLicExpiryOn(e.target.value)}
                style={INPUT_STYLE}
              />
              <button
                type="submit"
                disabled={!online || busy || !licAppliedOn || (licInitStatus === 5202 && !licReceivedOn)}
                style={PRIMARY_BTN_STYLE(
                  !online || busy || !licAppliedOn || (licInitStatus === 5202 && !licReceivedOn),
                )}
              >
                Record licence
              </button>
            </form>
          </>
        ) : null}

        {licences.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No authority licences recorded yet. Not applied = no row.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 'var(--sp-3)' }}>
            {licences.map((lic) => {
              const licId = asString(lic['id']);
              const st = asNumber(lic['status_code'], LICENCE_STATUS.APPLIED);
              const isRefused = st === LICENCE_STATUS.REFUSED;
              return (
                <div
                  key={licId}
                  data-testid={`ch5-licence-row-${licId}`}
                  style={{
                    border: isRefused
                      ? '1px solid var(--text-danger)'
                      : '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    padding: 'var(--sp-3)',
                    display: 'grid',
                    gap: '6px',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
                    <strong>
                      {asString(lic['licence_type_alias'])} ({asNumber(lic['licence_type_code'])})
                    </strong>
                    <span
                      style={{
                        fontWeight: 700,
                        color: isRefused
                          ? 'var(--text-danger)'
                          : st === LICENCE_STATUS.RECEIVED || st === LICENCE_STATUS.RESOLVED
                            ? 'var(--text-success)'
                            : 'var(--text-accent)',
                      }}
                    >
                      {asString(lic['status_alias'])} ({st})
                    </span>
                    <span>Applied: {asString(lic['applied_on'])}</span>
                    {asNullableString(lic['expected_on']) ? (
                      <span style={{ color: asBoolean(lic['is_overdue_expected']) ? 'var(--text-danger)' : undefined }}>
                        Expected: {asString(lic['expected_on'])}
                        {asBoolean(lic['is_overdue_expected']) ? ' (OVERDUE)' : ''}
                      </span>
                    ) : null}
                    {asNullableString(lic['received_on']) ? (
                      <span>Received: {asString(lic['received_on'])}</span>
                    ) : null}
                    {asNullableString(lic['expiry_on']) ? (
                      <span>Expiry: {asString(lic['expiry_on'])}</span>
                    ) : null}
                    {asNullableString(lic['document_file_id']) ? (
                      <a
                        href={getFileDownloadUrl(asString(lic['document_file_id']))}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--text-accent)' }}
                      >
                        Document
                      </a>
                    ) : null}
                    {asNullableString(lic['resolved_file_id']) ? (
                      <a
                        href={getFileDownloadUrl(asString(lic['resolved_file_id']))}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--text-success)', fontWeight: 600 }}
                      >
                        Resolution proof ({asString(lic['resolved_kind_alias'])})
                      </a>
                    ) : null}
                  </div>

                  {asNullableString(lic['refusal_reason']) ? (
                    <div style={{ color: 'var(--text-danger)' }}>
                      Refusal reason: {asString(lic['refusal_reason'])}
                    </div>
                  ) : null}

                  {canCentralFm && (st === LICENCE_STATUS.APPLIED || st === LICENCE_STATUS.RECEIVED) ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                      {st === LICENCE_STATUS.APPLIED ? (
                        <>
                          <input
                            type="date"
                            aria-label={`Received date for ${licId}`}
                            value={receiveDateByLic[licId] ?? todayIstDate()}
                            onChange={(e) =>
                              setReceiveDateByLic((prev) => ({ ...prev, [licId]: e.target.value }))
                            }
                            style={INPUT_STYLE}
                          />
                          <input
                            type="date"
                            aria-label={`Expiry date for ${licId}`}
                            value={expiryPatchByLic[licId] ?? ''}
                            onChange={(e) =>
                              setExpiryPatchByLic((prev) => ({ ...prev, [licId]: e.target.value }))
                            }
                            style={INPUT_STYLE}
                          />
                          <button
                            type="button"
                            disabled={!online || busy}
                            onClick={() => void handleTransitionLicence(lic, LICENCE_STATUS.RECEIVED)}
                            style={PRIMARY_BTN_STYLE(!online || busy)}
                          >
                            Mark Received (5202)
                          </button>
                        </>
                      ) : null}
                      <input
                        type="text"
                        placeholder="Refusal reason (min 10 chars — freezes Go-live!)"
                        value={refusalReasonByLic[licId] ?? ''}
                        onChange={(e) =>
                          setRefusalReasonByLic((prev) => ({ ...prev, [licId]: e.target.value }))
                        }
                        style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                      />
                      <button
                        type="button"
                        disabled={!online || busy || (refusalReasonByLic[licId] ?? '').trim().length < 10}
                        onClick={() => void handleTransitionLicence(lic, LICENCE_STATUS.REFUSED)}
                        style={DANGER_BTN_STYLE(
                          !online || busy || (refusalReasonByLic[licId] ?? '').trim().length < 10,
                        )}
                      >
                        Record Refusal (5203)
                      </button>
                    </div>
                  ) : null}

                  {/* 5203 -> 5204 Document-Mandatory Resolution (`DM-W399`) */}
                  {canCentralFm && isRefused ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                      <select
                        aria-label={`Resolution proof kind for ${licId}`}
                        value={resolveKindByLic[licId] ?? LICENCE_RESOLUTION_KIND.RECEIVED_LICENCE}
                        onChange={(e) =>
                          setResolveKindByLic((prev) => ({
                            ...prev,
                            [licId]: Number(e.target.value) as 9303 | 9304 | 9305,
                          }))
                        }
                        style={INPUT_STYLE}
                      >
                        <option value={9303}>9303 — Received licence</option>
                        <option value={9304}>9304 — Authority&apos;s letter</option>
                        <option value={9305}>9305 — Written waiver</option>
                      </select>
                      <input
                        type="file"
                        aria-label={`Upload resolution document for ${licId}`}
                        disabled={!online || busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadResolveFile(licId, file);
                        }}
                      />
                      <button
                        type="button"
                        disabled={!online || busy || !resolveFileByLic[licId]}
                        onClick={() => void handleTransitionLicence(lic, LICENCE_STATUS.RESOLVED)}
                        style={PRIMARY_BTN_STYLE(!online || busy || !resolveFileByLic[licId])}
                      >
                        Resolve refusal (5204)
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Compliance Gap Flags (`Q60`, `5610 -> 5620`) */}
      <section style={CARD_STYLE} aria-label="Compliance gap flags" data-testid="ch5-gap-flags">
        <strong style={{ color: 'var(--text-heading)' }}>
          Compliance Gap Flags (Q60 — same-day tasks to City Head & PM)
        </strong>

        {canCentralFm ? (
          <form
            onSubmit={(e) => void handleRaiseGapFlag(e)}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}
          >
            <input
              type="text"
              placeholder="Gap title (5..160 chars)"
              value={gapTitle}
              onChange={(e) => setGapTitle(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 180px' }}
            />
            <input
              type="text"
              placeholder="Gap detail (min 10 chars)"
              value={gapDetail}
              onChange={(e) => setGapDetail(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '2 1 240px' }}
            />
            <button
              type="submit"
              disabled={!online || busy || gapTitle.trim().length < 5 || gapDetail.trim().length < 10}
              style={SECONDARY_BTN_STYLE(
                !online || busy || gapTitle.trim().length < 5 || gapDetail.trim().length < 10,
              )}
            >
              Raise gap flag (5610)
            </button>
          </form>
        ) : null}

        {gapFlags.map((flag) => {
          const fid = asString(flag['id']);
          const st = asNumber(flag['status_code'], COMPLIANCE_GAP_FLAG_STATUS.OPEN);
          return (
            <div
              key={fid}
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: '4px',
                padding: 'var(--sp-3)',
                display: 'grid',
                gap: '6px',
                fontSize: 'var(--ft-2)',
              }}
            >
              <div>
                <strong>{asString(flag['title'])}</strong> — {asString(flag['detail_text'])} ·{' '}
                <strong>
                  {asString(flag['status_alias'])} ({st})
                </strong>
              </div>
              {st === COMPLIANCE_GAP_FLAG_STATUS.OPEN && canCentralFm ? (
                <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                  <input
                    type="text"
                    placeholder="Resolution note (min 10 chars)"
                    value={gapCloseNoteById[fid] ?? ''}
                    onChange={(e) =>
                      setGapCloseNoteById((prev) => ({ ...prev, [fid]: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                  />
                  <button
                    type="button"
                    disabled={!online || busy || (gapCloseNoteById[fid] ?? '').trim().length < 10}
                    onClick={() => void handleCloseGapFlag(flag)}
                    style={SECONDARY_BTN_STYLE(
                      !online || busy || (gapCloseNoteById[fid] ?? '').trim().length < 10,
                    )}
                  >
                    Close gap flag (5620)
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </section>
    </Ch5ScreenFrame>
  );
}
