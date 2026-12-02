// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 1 web route wrappers:
// - `s_ch1_blocker` (`Ch1BlockerRoute`)
// - `s_ch1_handover_conditions` (`Ch1HandoverConditionsRoute`)

import * as React from 'react';
import { useParams } from 'react-router-dom';
import {
  AI_RUN_STATUS,
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  HARD_BLOCKER_STATUS,
  indiaDateFromInstant,
  rupeesToPaise,
  safePaiseNumber,
  type BigIntId,
  type IsoDate,
} from '@tvastar/core';
import {
  Ch1Blocker,
  Ch1BlockerDesk,
  Ch1BlockerDeskFixtureProps,
  Ch1BlockerFixtureProps,
  Ch1HandoverConditions,
  Ch1HandoverConditionsDesk,
  Ch1HandoverConditionsDeskFixtureProps,
  Ch1HandoverConditionsFixtureProps,
} from '../../generated/ch1';
import {
  apiGet,
  apiGetList,
  apiPatch,
  apiPost,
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
  CH1_EVAL_CODE,
  CH1_GO_AHEAD_STATUS,
  CH1_UNDERSTANDING,
  CH1_VP_SETTLE_CODE,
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
} from './shared';

// ---------------------------------------------------------------------------
// 5. `s_ch1_blocker` — Hard Blocker and Project Freeze (`/stores/:storeId/ch1/blockers`)
// ---------------------------------------------------------------------------

export function Ch1BlockerRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [blockers, setBlockers] = React.useState<readonly Record<string, unknown>[]>([]);
  const [summary, setSummary] = React.useState<Record<string, unknown> | null>(null);
  const [deviationText, setDeviationText] = React.useState('');
  const [deviationCostRupees, setDeviationCostRupees] = React.useState('');
  const [actionReason, setActionReason] = React.useState('');
  const [directionNote, setDirectionNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    try {
      const res = await apiGetList<Record<string, unknown>, Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/hard-blockers`,
      );
      setBlockers(res.data);
      setSummary(asRecord(res.summary));
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load hard blockers.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['hard_blocker', 'approval_cycle', 'approval_turn', 'store', 'revision_point'],
      storeId,
    });
  }, [loadData, storeId]);

  const inDay1To16 = summary?.['is_in_construction_day_1_to_16'] === true;
  const canDevDecide = hasAllowedAction(me, 'ch1.blocker.dev_decide');
  const canRelease = hasAllowedAction(me, 'ch1.blocker.release');
  const [proofFileIds, setProofFileIds] = React.useState<string[]>([]);
  const canRaiseDev = hasAllowedAction(me, 'ch1.blocker.raise_dev');
  const canDirection = hasAllowedAction(me, 'ch1.blocker.direction');

  const handleProposeDeviation = async (
    blockerId: BigIntId,
    version: number,
    mode: 'propose' | 'resubmit',
  ): Promise<void> => {
    if (!storeId || !online || busy || deviationText.trim().length < 10) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const costPaise =
        deviationCostRupees.trim().length > 0
          ? safePaiseNumber(rupeesToPaise(deviationCostRupees.trim()))
          : null;
      await apiPatch(
        `/stores/${encodeURIComponent(storeId)}/hard-blockers/${encodeURIComponent(blockerId)}/deviation`,
        {
          expected_version: version,
          mode,
          deviation_text: deviationText.trim(),
          deviation_cost_paise: costPaise,
          currency_code: 'INR',
        },
      );
      setNotice(`Deviation ${mode === 'propose' ? 'proposed' : 'resubmitted'}.`);
      setDeviationText('');
      setDeviationCostRupees('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not save blocker deviation.');
    } finally {
      setBusy(false);
    }
  };

  const handleBlockerTransition = async (
    blockerId: BigIntId,
    version: number,
    toCode: 1540 | 1510,
  ): Promise<void> => {
    if (!storeId || !online || busy) return;
    if (toCode === HARD_BLOCKER_STATUS.OPEN && actionReason.trim().length < 5) {
      setErrorMsg('Provide a reason (min 5 chars) to re-raise this blocker.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const body =
        toCode === HARD_BLOCKER_STATUS.RELEASED_BY_HEAD
          ? {
              to_code: toCode,
              expected_version: version,
              payload: { acceptance_note: actionReason.trim() || null },
            }
          : {
              to_code: toCode,
              expected_version: version,
              reason: actionReason.trim(),
              ...(proofFileIds.length > 0 ? { payload: { proof_file_ids: proofFileIds } } : {}),
            };
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/hard-blockers/${encodeURIComponent(blockerId)}/transitions`,
        body,
        { storeId, screenId: 's_ch1_blocker', label: 'Hard blocker transition' },
      );
      if (result.queued_offline) {
        setNotice('Saved offline — hard blocker update will sync when back online.');
        return;
      }
      setProofFileIds([]);
      setNotice(
        toCode === HARD_BLOCKER_STATUS.RELEASED_BY_HEAD
          ? 'Hard blocker removal accepted (1540).'
          : 'Hard blocker re-raised (1510).',
      );
      setActionReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not transition hard blocker.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeviationTurn = async (
    turn: ApprovalTurnRow,
    toCode: 1102 | 1103 | 1105,
  ): Promise<void> => {
    if (!storeId || !online || busy) return;
    if (toCode === APPROVAL_TURN_STATUS.SENT_FOR_REVISION && inDay1To16) {
      setErrorMsg('Correction requests on blocker deviations are disabled during Day 1–16.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const body =
        toCode === APPROVAL_TURN_STATUS.APPROVED
          ? { to_code: toCode, expected_version: turn.version, payload: {} }
          : toCode === APPROVAL_TURN_STATUS.REJECTED
            ? { to_code: toCode, expected_version: turn.version, reason: actionReason.trim() }
            : {
                to_code: toCode,
                expected_version: turn.version,
                payload: {
                  points: [{ target_part_code: 9530, point_text: actionReason.trim() }],
                },
              };
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/approval-turns/${encodeURIComponent(turn.id)}/transitions`,
        body,
      );
      setNotice('Deviation turn recorded.');
      setActionReason('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record deviation turn.');
    } finally {
      setBusy(false);
    }
  };

  const handleBlockerDirection = async (blockerId: BigIntId, version: number): Promise<void> => {
    if (!storeId || !online || busy || !directionNote.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/hard-blockers/${encodeURIComponent(blockerId)}/direction`,
        { expected_version: version, direction_note: directionNote.trim() },
      );
      setNotice('Direction recorded.');
      setDirectionNote('');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record direction.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, blockers.length === 0 && !errorMsg);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_blocker"
      storeId={storeId || null}
      online={online}
      offlineContext="Hard blocker deviation and release decisions"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(summary)}
      board={
        isDesktop ? (
          <Ch1BlockerDesk {...Ch1BlockerDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1Blocker {...Ch1BlockerFixtureProps} state={boardState} />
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
        scopeLabel="site defect evidence & PM removal proof photos (artifact 9338)"
        storeId={storeId || null}
        screenId="s_ch1_blocker"
        artifactKindCode={9338}
        onCaptured={(c) => setProofFileIds((prev) => [...prev, c.file_id])}
      />

      {inDay1To16 ? (
        <div role="note" style={CARD_STYLE}>
          <strong>Construction Day 1–16 active (DM-W36, DM-W433):</strong> Both heads may approve
          or refuse deviations; raising a new blocker or sending back deviations by Project Head is
          locked during Day 1–16.
        </div>
      ) : null}

      <section style={CARD_STYLE} data-testid="ch1-blockers-list">
        <strong style={{ fontSize: 'var(--ft-4)' }}>Hard blockers ({blockers.length})</strong>
        {blockers.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            No hard blockers raised on this property.
          </p>
        ) : (
          <>
            <input
              type="text"
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="Acceptance note / refuse reason / correction point / re-raise reason"
              disabled={!online || busy}
              style={INPUT_STYLE}
            />
            {blockers.map((hb) => {
              const id = asString(hb['id']);
              const statusCode = asNumber(hb['status_code'], HARD_BLOCKER_STATUS.OPEN);
              const version = asNumber(hb['version'], 1);
              const costPaise = asNullableNumber(hb['deviation_cost_paise']);
              const devTurns = asArray<ApprovalTurnRow>(hb['deviation_turns']);
              return (
                <div
                  key={id}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 'var(--sp-3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--sp-2)',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 'var(--ft-3)' }}>
                    #{id} — {asString(hb['status_alias'], String(statusCode))} ({statusCode})
                  </div>
                  <div style={{ fontSize: 'var(--ft-3)' }}>{asString(hb['description'])}</div>
                  {costPaise !== null ? (
                    <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      Deviation cost: {formatInrPaise(costPaise)}
                    </div>
                  ) : null}

                  {canRaiseDev && statusCode === HARD_BLOCKER_STATUS.OPEN ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      <input
                        type="text"
                        value={deviationText}
                        onChange={(e) => setDeviationText(e.target.value)}
                        placeholder="Deviation proposal (min 10 chars)"
                        disabled={!online || busy}
                        style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
                      />
                      <input
                        type="text"
                        value={deviationCostRupees}
                        onChange={(e) => setDeviationCostRupees(e.target.value)}
                        placeholder="Cost (INR, optional)"
                        disabled={!online || busy}
                        style={INPUT_STYLE}
                      />
                      <button
                        type="button"
                        disabled={!online || busy || deviationText.trim().length < 10}
                        onClick={() => void handleProposeDeviation(id, version, 'propose')}
                        style={SECONDARY_BTN_STYLE(!online || busy || deviationText.trim().length < 10)}
                      >
                        Propose deviation
                      </button>
                    </div>
                  ) : null}

                  {canDevDecide && devTurns.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      {devTurns
                        .filter((t) => t.status_code === APPROVAL_TURN_STATUS.WAITING)
                        .map((turn) => (
                          <React.Fragment key={turn.id}>
                            <button
                              type="button"
                              disabled={!online || busy}
                              onClick={() =>
                                void handleDeviationTurn(turn, APPROVAL_TURN_STATUS.APPROVED)
                              }
                              style={PRIMARY_BTN_STYLE(!online || busy)}
                            >
                              Approve deviation ({turn.approver_role_alias})
                            </button>
                            <button
                              type="button"
                              disabled={!online || busy || !actionReason.trim()}
                              onClick={() =>
                                void handleDeviationTurn(turn, APPROVAL_TURN_STATUS.REJECTED)
                              }
                              style={DANGER_BTN_STYLE(!online || busy || !actionReason.trim())}
                            >
                              Refuse deviation
                            </button>
                            {!inDay1To16 ? (
                              <button
                                type="button"
                                disabled={!online || busy || !actionReason.trim()}
                                onClick={() =>
                                  void handleDeviationTurn(
                                    turn,
                                    APPROVAL_TURN_STATUS.SENT_FOR_REVISION,
                                  )
                                }
                                style={SECONDARY_BTN_STYLE(!online || busy || !actionReason.trim())}
                              >
                                Request correction
                              </button>
                            ) : null}
                          </React.Fragment>
                        ))}
                    </div>
                  ) : null}

                  {canRelease &&
                  (statusCode === HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED ||
                    statusCode === HARD_BLOCKER_STATUS.DEVIATION_APPROVED) ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                      <button
                        type="button"
                        disabled={!online || busy}
                        onClick={() =>
                          void handleBlockerTransition(
                            id,
                            version,
                            HARD_BLOCKER_STATUS.RELEASED_BY_HEAD,
                          )
                        }
                        style={PRIMARY_BTN_STYLE(!online || busy)}
                      >
                        Accept blocker removal (1540)
                      </button>
                      {statusCode === HARD_BLOCKER_STATUS.REMOVAL_PROOF_SUBMITTED ? (
                        <button
                          type="button"
                          disabled={!online || busy || actionReason.trim().length < 5}
                          onClick={() =>
                            void handleBlockerTransition(id, version, HARD_BLOCKER_STATUS.OPEN)
                          }
                          style={DANGER_BTN_STYLE(!online || busy || actionReason.trim().length < 5)}
                        >
                          Re-raise blocker (1510)
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {canDirection && !inDay1To16 ? (
                    <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                      <input
                        type="text"
                        value={directionNote}
                        onChange={(e) => setDirectionNote(e.target.value)}
                        placeholder="Project Head direction (after 2 rounds)"
                        disabled={!online || busy}
                        style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                      />
                      <button
                        type="button"
                        disabled={!online || busy || !directionNote.trim()}
                        onClick={() => void handleBlockerDirection(id, version)}
                        style={SECONDARY_BTN_STYLE(!online || busy || !directionNote.trim())}
                      >
                        Record direction
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </>
        )}
      </section>

      {storeId ? (
        <InlineRevisionPanel storeId={storeId} subjectTable="hard_blocker" online={online} />
      ) : null}
    </Ch1BoardFrame>
  );
}

// ---------------------------------------------------------------------------
// 6. `s_ch1_handover_conditions` — Handover Conditions (`/stores/:storeId/ch1/handover-conditions`)
// ---------------------------------------------------------------------------

export function Ch1HandoverConditionsRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: BigIntId }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [payload, setPayload] = React.useState<Record<string, unknown> | null>(null);
  const [showManualForm, setShowManualForm] = React.useState(false);
  const [condText, setCondText] = React.useState('');
  const [rootCause, setRootCause] = React.useState('');
  const [impactText, setImpactText] = React.useState('');
  const [clauseRef, setClauseRef] = React.useState('');
  const [outsideDeadline, setOutsideDeadline] = React.useState<IsoDate>(() =>
    indiaDateFromInstant(new Date()),
  );
  const [outsideTerms, setOutsideTerms] = React.useState('');
  const [decisionReason, setDecisionReason] = React.useState('');
  const [aiError, setAiError] = React.useState<unknown>(null);
  const [clauseAiError, setClauseAiError] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!storeId) return;
    setErrorMsg(null);
    try {
      const res = await apiGet<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions`,
      );
      setPayload(res.data);
      const aiRun = asRecord(res.data['latest_ai_run']);
      if (aiRun && asNumber(aiRun['status_code'], 0) === AI_RUN_STATUS.BUDGET_HARD_STOP) {
        setShowManualForm(true);
      }
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not load handover conditions.');
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => void loadData(), {
      tables: ['handover_condition', 'ai_run', 'store', 'task'],
      storeId,
    });
  }, [loadData, storeId]);

  const storeRec = asRecord(payload?.['store']);
  const storeVersion = asNumber(storeRec?.['version'], 1);
  const m1Current = storeRec?.['m1_current'] !== false;
  const conditions = asArray<Record<string, unknown>>(payload?.['conditions'] ?? payload?.['items']);
  const latestAiRun = asRecord(payload?.['latest_ai_run']);
  const latestClauseAiRun = asRecord(payload?.['latest_clause_ai_run']);

  const canPmWrite = hasAllowedAction(me, 'ch1.cond.pm_write');
  const canHuntingAck = hasAllowedAction(me, 'ch1.cond.hunting_ack');
  const canRhDecide = hasAllowedAction(me, 'ch1.cond.rh_decide');
  const canProjHeadEval = hasAllowedAction(me, 'ch1.cond.ph_eval');
  const canVpSettle = hasAllowedAction(me, 'ch1.cond.vp_settle');

  const handleRunAiDraft = async (): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setAiError(null);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/handover-conditions/ai-draft`, {});
      setNotice('AI draft handover conditions generated (feature 9846).');
      await loadData();
    } catch (err) {
      if (isAiBudgetPausedError(err)) {
        setAiError(err);
        setShowManualForm(true);
      } else {
        setErrorMsg(isApiClientError(err) ? err.message : 'AI draft failed. Use manual entry below.');
        setShowManualForm(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddManualCondition = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!storeId || !online || busy || !condText.trim() || !rootCause.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/handover-conditions`, {
        condition_text: condText.trim(),
        root_cause: rootCause.trim(),
        cost_or_problem_impact: impactText.trim() || null,
      });
      setCondText('');
      setRootCause('');
      setImpactText('');
      setNotice('Handover condition added.');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not add handover condition.');
    } finally {
      setBusy(false);
    }
  };

  const handleBatchAction = async (kind: 'confirm' | 'acknowledge'): Promise<void> => {
    if (!storeId || !online || busy || conditions.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/handover-conditions/${kind}`, {
        expected_store_version: storeVersion,
        condition_ids: conditions.map((c) => asString(c['id'])),
      });
      setNotice(
        kind === 'confirm' ? 'Conditions confirmed by PM.' : 'Conditions acknowledged by Hunting.',
      );
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : `Could not ${kind} conditions.`);
    } finally {
      setBusy(false);
    }
  };

  const handleCarryMelento = async (condId: BigIntId, version: number): Promise<void> => {
    if (!storeId || !online || busy || !clauseRef.trim()) return;
    setBusy(true);
    setClauseAiError(null);
    setErrorMsg(null);
    try {
      await apiPost(`/stores/${encodeURIComponent(storeId)}/handover-conditions/carry-melento`, {
        expected_store_version: storeVersion,
        items: [
          {
            condition_id: condId,
            expected_version: version,
            clause_ref: clauseRef.trim(),
            confirm_carried: true,
          },
        ],
      });
      setNotice('Agreement clause carry confirmed (Case 2 / 9766).');
      await loadData();
    } catch (err) {
      if (isAiBudgetPausedError(err)) {
        setClauseAiError(err);
      } else {
        setErrorMsg(isApiClientError(err) ? err.message : 'Could not confirm Melento clause carry.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnderstanding = async (condId: BigIntId, version: number): Promise<void> => {
    if (!storeId || !online || busy || !outsideTerms.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/understanding`,
        {
          expected_version: version,
          outside_deadline_date: outsideDeadline,
          outside_terms_text: outsideTerms.trim(),
        },
      );
      setNotice('Outside understanding recorded (Case 3 / 9767).');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record understanding.');
    } finally {
      setBusy(false);
    }
  };

  const handleRhDecision = async (
    condId: BigIntId,
    version: number,
    kind: 'understanding' | 'go_ahead',
    decisionCode: 9781 | 9782 | 9482 | 9483 | 9484,
  ): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/rh-decision`,
        {
          expected_version: version,
          kind,
          decision_code: decisionCode,
          reason: decisionReason.trim() || null,
        },
      );
      setNotice(`Retail Head decision recorded (${decisionCode}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not record Retail Head decision.');
    } finally {
      setBusy(false);
    }
  };

  const handleProjHeadEvaluate = async (
    condId: BigIntId,
    version: number,
    evalCode: 9475 | 9476,
  ): Promise<void> => {
    if (!storeId || !online || busy || !decisionReason.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/evaluate`,
        { expected_version: version, eval_code: evalCode, reason: decisionReason.trim() },
      );
      setNotice(`Project Head evaluation recorded (${evalCode}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not save evaluation.');
    } finally {
      setBusy(false);
    }
  };

  const handleVpSettle = async (
    condId: BigIntId,
    version: number,
    code: 9477 | 9478 | 9479,
  ): Promise<void> => {
    if (!storeId || !online || busy || !decisionReason.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/vp-settle`,
        { expected_version: version, settle_code: code, reason: decisionReason.trim() },
      );
      setNotice(`VP settlement recorded (${code}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Could not save VP settlement.');
    } finally {
      setBusy(false);
    }
  };

  const handleLandlordProofUpload = async (
    condId: BigIntId,
    version: number,
    file: File,
  ): Promise<void> => {
    if (!storeId || !online || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH1_ARTIFACT_KIND.LANDLORD_PROOF,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      await apiPost(
        `/stores/${encodeURIComponent(storeId)}/handover-conditions/${encodeURIComponent(condId)}/landlord-proof`,
        { expected_version: version, proof_file_id: done.file_id },
      );
      setNotice('Landlord proof uploaded (9339) for PM review.');
      await loadData();
    } catch (err) {
      setErrorMsg(isApiClientError(err) ? err.message : 'Landlord proof upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const boardState = deriveBoardState(online, errorMsg, !m1Current || conditions.length === 0);

  return (
    <Ch1BoardFrame
      screenId="s_ch1_handover_conditions"
      storeId={storeId || null}
      online={online}
      offlineContext="Handover conditions confirmations, go-ahead, and settlements"
      isDesktop={isDesktop}
      me={me}
      stageLine={extractCh1StageLine(payload)}
      board={
        isDesktop ? (
          <Ch1HandoverConditionsDesk {...Ch1HandoverConditionsDeskFixtureProps} state={boardState} />
        ) : (
          <Ch1HandoverConditions {...Ch1HandoverConditionsFixtureProps} state={boardState} />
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
        featureKindCode={CH1_AI_FEATURE_KIND.HANDOVER_CONDITIONS_DRAFT}
        aiRunStatusCode={asNullableNumber(latestAiRun?.['status_code'])}
        aiRunId={asString(latestAiRun?.['id']) || null}
        error={aiError}
        onOpenManual={() => setShowManualForm(true)}
        manualLabel="Add condition by hand"
      />

      <Ch1AiPausedSection
        featureKindCode={CH1_AI_FEATURE_KIND.LEASE_CLAUSE_CHECK}
        aiRunStatusCode={asNullableNumber(latestClauseAiRun?.['status_code'])}
        aiRunId={asString(latestClauseAiRun?.['id']) || null}
        error={clauseAiError}
        manualLabel="Confirm clause carry manually"
      />

      {!m1Current ? (
        <div role="status" style={CARD_STYLE}>
          Handover conditions open after TDD sign-off (M1).
        </div>
      ) : (
        <section style={CARD_STYLE} data-testid="ch1-handover-conditions-panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <strong style={{ fontSize: 'var(--ft-4)' }}>
              Handover conditions ({conditions.length})
            </strong>
            {canPmWrite ? (
              <>
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => void handleRunAiDraft()}
                  style={SECONDARY_BTN_STYLE(!online || busy)}
                >
                  Generate R1 AI draft (9846)
                </button>
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() => setShowManualForm((prev) => !prev)}
                  style={SECONDARY_BTN_STYLE(!online || busy)}
                >
                  {showManualForm ? 'Hide manual form' : 'Add condition by hand'}
                </button>
                <button
                  type="button"
                  disabled={!online || busy || conditions.length === 0}
                  onClick={() => void handleBatchAction('confirm')}
                  style={PRIMARY_BTN_STYLE(!online || busy || conditions.length === 0)}
                >
                  Confirm conditions
                </button>
              </>
            ) : null}
            {canHuntingAck ? (
              <button
                type="button"
                disabled={!online || busy || conditions.length === 0}
                onClick={() => void handleBatchAction('acknowledge')}
                style={PRIMARY_BTN_STYLE(!online || busy || conditions.length === 0)}
              >
                Acknowledge conditions
              </button>
            ) : null}
          </div>

          {showManualForm && canPmWrite ? (
            <form
              onSubmit={(e) => void handleAddManualCondition(e)}
              data-testid="ch1-manual-condition-form"
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--sp-3)',
                display: 'grid',
                gap: 'var(--sp-2)',
              }}
            >
              <input
                type="text"
                value={condText}
                onChange={(e) => setCondText(e.target.value)}
                placeholder="Handover condition text"
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="Root cause"
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                value={impactText}
                onChange={(e) => setImpactText(e.target.value)}
                placeholder="Cost or problem impact (optional)"
                disabled={!online || busy}
                style={INPUT_STYLE}
              />
              <div>
                <button
                  type="submit"
                  disabled={!online || busy || !condText.trim() || !rootCause.trim()}
                  style={PRIMARY_BTN_STYLE(!online || busy || !condText.trim() || !rootCause.trim())}
                >
                  Save manual condition
                </button>
              </div>
            </form>
          ) : null}

          {conditions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              No shortfalls in TDD Part B. Confirm zero conditions or add one by hand.
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <input
                  type="text"
                  value={clauseRef}
                  onChange={(e) => setClauseRef(e.target.value)}
                  placeholder="Melento clause ref (Case 2 / 9766)"
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
                <input
                  type="date"
                  value={outsideDeadline}
                  onChange={(e) => setOutsideDeadline(e.target.value as IsoDate)}
                  disabled={!online || busy}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  value={outsideTerms}
                  onChange={(e) => setOutsideTerms(e.target.value)}
                  placeholder="Outside understanding terms (Case 3 / 9767)"
                  disabled={!online || busy}
                  style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                />
                <input
                  type="text"
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  placeholder="Decision reason (go-ahead / eval / VP settle)"
                  disabled={!online || busy}
                  style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                />
              </div>

              {conditions.map((cond) => {
                const condId = asString(cond['id']);
                const version = asNumber(cond['version'], 1);
                return (
                  <div
                    key={condId}
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: 'var(--sp-3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 'var(--ft-3)' }}>
                      #{condId}: {asString(cond['condition_text'])} —{' '}
                      {asString(cond['status_alias'], String(cond['status_code'] ?? ''))}
                    </div>
                    <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                      Case: {asString(cond['shortfall_case_alias'], 'Unassigned')} · Go-ahead:{' '}
                      {asString(cond['go_ahead_status_alias'], 'None')}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                      {canHuntingAck ? (
                        <>
                          <button
                            type="button"
                            disabled={!online || busy || !clauseRef.trim()}
                            onClick={() => void handleCarryMelento(condId, version)}
                            style={SECONDARY_BTN_STYLE(!online || busy || !clauseRef.trim())}
                          >
                            Confirm Melento carry
                          </button>
                          <button
                            type="button"
                            disabled={!online || busy || !outsideTerms.trim()}
                            onClick={() => void handleUnderstanding(condId, version)}
                            style={SECONDARY_BTN_STYLE(!online || busy || !outsideTerms.trim())}
                          >
                            Record understanding
                          </button>
                          <input
                            type="file"
                            aria-label={`Upload landlord proof for condition ${condId}`}
                            disabled={!online || busy}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleLandlordProofUpload(condId, version, f);
                            }}
                          />
                        </>
                      ) : null}

                      {canRhDecide ? (
                        <>
                          <button
                            type="button"
                            disabled={!online || busy}
                            onClick={() =>
                              void handleRhDecision(
                                condId,
                                version,
                                'understanding',
                                CH1_UNDERSTANDING.AGREED,
                              )
                            }
                            style={PRIMARY_BTN_STYLE(!online || busy)}
                          >
                            Agree understanding
                          </button>
                          <button
                            type="button"
                            disabled={!online || busy || decisionReason.trim().length < 5}
                            onClick={() =>
                              void handleRhDecision(
                                condId,
                                version,
                                'go_ahead',
                                CH1_GO_AHEAD_STATUS.GRANTED,
                              )
                            }
                            style={SECONDARY_BTN_STYLE(
                              !online || busy || decisionReason.trim().length < 5,
                            )}
                          >
                            Go ahead without cover
                          </button>
                          <button
                            type="button"
                            disabled={!online || busy || decisionReason.trim().length < 5}
                            onClick={() =>
                              void handleRhDecision(
                                condId,
                                version,
                                'go_ahead',
                                CH1_GO_AHEAD_STATUS.TAKEN_BACK,
                              )
                            }
                            style={DANGER_BTN_STYLE(
                              !online || busy || decisionReason.trim().length < 5,
                            )}
                          >
                            Take back go-ahead (9484)
                          </button>
                        </>
                      ) : null}

                      {canProjHeadEval ? (
                        <>
                          <button
                            type="button"
                            disabled={!online || busy || !decisionReason.trim()}
                            onClick={() =>
                              void handleProjHeadEvaluate(
                                condId,
                                version,
                                CH1_EVAL_CODE.ACCEPTABLE_LOW_RISK,
                              )
                            }
                            style={SECONDARY_BTN_STYLE(!online || busy || !decisionReason.trim())}
                          >
                            Eval: Low risk (9475)
                          </button>
                          <button
                            type="button"
                            disabled={!online || busy || !decisionReason.trim()}
                            onClick={() =>
                              void handleProjHeadEvaluate(
                                condId,
                                version,
                                CH1_EVAL_CODE.HIGH_RISK_ESCALATE,
                              )
                            }
                            style={DANGER_BTN_STYLE(!online || busy || !decisionReason.trim())}
                          >
                            Eval: Escalate CPO/VP (9476)
                          </button>
                        </>
                      ) : null}

                      {canVpSettle ? (
                        <>
                          <button
                            type="button"
                            disabled={!online || busy || !decisionReason.trim()}
                            onClick={() =>
                              void handleVpSettle(
                                condId,
                                version,
                                CH1_VP_SETTLE_CODE.PROCEED_ORG_COST,
                              )
                            }
                            style={PRIMARY_BTN_STYLE(!online || busy || !decisionReason.trim())}
                          >
                            VP: Proceed (9477)
                          </button>
                          <button
                            type="button"
                            disabled={!online || busy || !decisionReason.trim()}
                            onClick={() =>
                              void handleVpSettle(
                                condId,
                                version,
                                CH1_VP_SETTLE_CODE.HOLD_FOR_LANDLORD,
                              )
                            }
                            style={SECONDARY_BTN_STYLE(!online || busy || !decisionReason.trim())}
                          >
                            VP: Hold for landlord (9478)
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </section>
      )}
    </Ch1BoardFrame>
  );
}
