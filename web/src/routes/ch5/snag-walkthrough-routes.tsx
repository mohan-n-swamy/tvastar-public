// rigor: small (leaf worker under repo-root .rigor.md)
// Chapter 5 Screens 3 & 4 (`specs/015-tvastra-lld/25-ch5.md` §5–§6):
// - `Ch5SnagRoute` (`s_ch5_snag`, Step 5.A): keyset snag list + detail, separation-of-duties closer
//   rules (`DM-W131`, `DM-W38`, `DM-W384`, `DM-W437`), batch non-critical verify/close (`DM-W410`),
//   append-only `snag_detail_version` corrections (`DM-W26`), clarification-only revision replies (`DM-W32`),
//   attribution flag, vendor reassign, and Project Head recovery direction.
// - `Ch5WalkthroughRoute` (`s_ch5_walkthrough`, Step 5.3): read-only web progress for Tier 1 video & photos,
//   zero Submit button (`G-ch5-16` auto-routes when video + all views + both takeovers arrive),
//   verified store photo reuse (`DM-W66`), and online-only revision reply & 1-tap resubmit (`DM-W31`, `DM-W32`).

import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Ch5Snag,
  Ch5SnagDesk,
  Ch5SnagDeskFixtureProps,
  Ch5SnagFixtureProps,
  Ch5Walkthrough,
  Ch5WalkthroughDesk,
  Ch5WalkthroughDeskFixtureProps,
  Ch5WalkthroughFixtureProps,
} from '../../generated/ch5';
import {
  apiGet,
  apiGetList,
  apiPatch,
  apiPost,
  generateUuidV7,
  submitOrQueueFieldMutation,
  getFileDownloadUrl,
  hasAllowedAction,
  isApiClientError,
  subscribeInvalidations,
} from '../../api/client';
import { LiveCameraCapture } from '../ch1/field-camera';
import { useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';
import {
  CARD_STYLE,
  CH5_CAPTURE_NOTICE,
  CH5_ONLINE_ONLY_COPY,
  CH5_SNAG_CATEGORY_OPTIONS,
  CH5_SNAG_CLOSER_DENIED_ROLE_CODES,
  Ch5ActionNotice,
  Ch5ErrorRetryBanner,
  Ch5ScreenFrame,
  DANGER_BTN_STYLE,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  SNAG_SOURCE_KIND,
  SNAG_STATUS,
  TABLE_CELL_STYLE,
  WALKTHROUGH_STATUS,
  asArray,
  asBoolean,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  deriveCh5BoardState,
} from './shared';

// ---------------------------------------------------------------------------
// 3. `s_ch5_snag` — Snag List, Detail, Separation-of-Duties Closure (`5.A`)
// ---------------------------------------------------------------------------

export function Ch5SnagRoute(): React.ReactElement {
  const { storeId = '', snagId: routeSnagId } = useParams<{ storeId: string; snagId?: string }>();
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [listRows, setListRows] = React.useState<readonly Record<string, unknown>[]>([]);
  const [listSummary, setListSummary] = React.useState<Record<string, unknown> | null>(null);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [activeCursor, setActiveCursor] = React.useState<string | undefined>(undefined);
  const [selectedSnagId, setSelectedSnagId] = React.useState<string | null>(routeSnagId ?? null);
  const [detail, setDetail] = React.useState<Record<string, unknown> | null>(null);

  // Filters & keyset sort allow-list (`25-ch5.md` §5.1)
  const [sourceFilter, setSourceFilter] = React.useState<'' | '9521' | '9522'>('');
  const [criticalOnly, setCriticalOnly] = React.useState<boolean>(false);
  const [overdueOnly, setOverdueOnly] = React.useState<boolean>(false);
  const [searchText, setSearchText] = React.useState<string>('');
  const [sortBy, setSortBy] = React.useState<'critical_first' | 'due_at:asc' | 'raised_at:desc'>(
    'critical_first',
  );

  // Batch non-critical selection (`DM-W410`)
  const [selectedIds, setSelectedIds] = React.useState<Record<string, boolean>>({});
  const [batchVendorId, setBatchVendorId] = React.useState<string>('');
  const [batchNote, setBatchNote] = React.useState<string>('');

  // Detail action states
  const [verifyVendorId, setVerifyVendorId] = React.useState<string>('');
  const [returnReason, setReturnReason] = React.useState<string>('');
  const [revisionPointText, setRevisionPointText] = React.useState<string>('');
  const [revisionRequiresPhoto, setRevisionRequiresPhoto] = React.useState<boolean>(false);
  const [reopenReason, setReopenReason] = React.useState<string>('');
  const [attributionNote, setAttributionNote] = React.useState<string>('');
  const [reassignVendorId, setReassignVendorId] = React.useState<string>('');
  const [reassignReason, setReassignReason] = React.useState<string>('');
  const [directionUserId, setDirectionUserId] = React.useState<string>('');
  const [directionText, setDirectionText] = React.useState<string>('');
  const [directionBlocksFit, setDirectionBlocksFit] = React.useState<boolean>(false);
  const [replyTextByPoint, setReplyTextByPoint] = React.useState<Record<string, string>>({});

  // Detail correction (`PATCH`, `DM-W26`)
  const [editCaption, setEditCaption] = React.useState<string>('');
  const [editZone, setEditZone] = React.useState<string>('');
  const [editCategoryCode, setEditCategoryCode] = React.useState<number>(9531);
  const [correctionReason, setCorrectionReason] = React.useState<string>('');

  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (routeSnagId) setSelectedSnagId(routeSnagId);
  }, [routeSnagId]);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    const qTrim = searchText.trim();
    void apiGetList<Record<string, unknown>, Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/snags`,
      {
        source_kind_code: sourceFilter ? Number(sourceFilter) : undefined,
        is_critical: criticalOnly ? 'true' : undefined,
        overdue_only: overdueOnly ? 'true' : undefined,
        q: qTrim.length >= 2 ? qTrim : undefined,
        sort: sortBy,
        cursor: activeCursor,
        limit: 50,
      },
      { signal: controller.signal },
    )
      .then((res) => {
        setListRows(res.data);
        setListSummary(res.summary ?? res.counts ?? null);
        setNextCursor(res.page.has_more ? res.page.next_cursor : null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, sourceFilter, criticalOnly, overdueOnly, searchText, sortBy, activeCursor, tick]);

  React.useEffect(() => {
    if (!storeId || !selectedSnagId) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(selectedSnagId)}`,
      undefined,
      { signal: controller.signal },
    )
      .then((res) => {
        setDetail(res.data);
        setEditCaption(asString(res.data['caption']));
        setEditZone(asString(res.data['zone']));
        setEditCategoryCode(asNumber(res.data['category_code'], 9531));
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [storeId, selectedSnagId, tick]);

  React.useEffect(() => {
    if (!storeId) return undefined;
    return subscribeInvalidations(() => reload(), {
      storeId,
      tables: ['snag', 'snag_detail_version', 'revision_point', 'unfit_recovery_action'],
    });
  }, [storeId, reload]);

  // Separation of duties (`DM-W131`, `DM-W437`): PM (9002), vendor (9019/9021), and opening_team (9025) never close snags.
  const callerRoleCodes = React.useMemo(
    () => (me?.user.roles ?? []).map((r) => r.role_code),
    [me],
  );
  const callerIsOnlyCloserDeniedRole =
    callerRoleCodes.length > 0 &&
    callerRoleCodes.every((rc) => CH5_SNAG_CLOSER_DENIED_ROLE_CODES.has(rc));

  const canPmManage = hasAllowedAction(me, 'ch5.snag.pm_manage');
  const canRectify = hasAllowedAction(me, 'ch5.snag.rectify');
  const canEditDetails = hasAllowedAction(me, 'ch5.snag.edit_details');
  const canCloseAction = hasAllowedAction(me, 'ch5.snag.close') && !callerIsOnlyCloserDeniedRole;
  const canDirect = hasAllowedAction(me, 'ch5.snag.direction');

  const openRetailCrit = asNumber(listSummary?.['open_retail_critical'], 0);
  const openAdminCrit = asNumber(listSummary?.['open_admin_critical'], 0);
  const totalOpenCrit = openRetailCrit + openAdminCrit;

  // Batch eligible rows (DM-W410: strictly non-critical + required photo already present)
  const selectedListRows = listRows.filter((r) => selectedIds[asString(r['id'])] === true);
  const batchVerifiable = selectedListRows.filter(
    (r) =>
      asNumber(r['status_code']) === SNAG_STATUS.RAISED &&
      !asBoolean(r['is_critical']) &&
      asNullableString(r['issue_photo_file_id']) !== null,
  );
  const batchCloseable = selectedListRows.filter(
    (r) =>
      asNumber(r['status_code']) === SNAG_STATUS.FIX_CONFIRMED_BY_PM &&
      !asBoolean(r['is_critical']) &&
      asNullableString(r['rectified_photo_file_id']) !== null,
  );

  const runBatchTransition = async (mode: 'verify' | 'close'): Promise<void> => {
    if (!online || busy || !storeId) return;
    const rows = mode === 'verify' ? batchVerifiable : batchCloseable;
    if (rows.length === 0) return;
    if (mode === 'verify' && !batchVendorId.trim()) return;

    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const body =
        mode === 'verify'
          ? {
              from_code: SNAG_STATUS.RAISED,
              to_code: SNAG_STATUS.VERIFIED_BY_PM,
              items: rows.slice(0, 50).map((r) => ({
                snag_id: asString(r['id']),
                expected_version: asNumber(r['version'], 1),
              })),
              assigned_vendor_company_id: batchVendorId.trim(),
              note: batchNote.trim() || undefined,
            }
          : {
              from_code: SNAG_STATUS.FIX_CONFIRMED_BY_PM,
              to_code: SNAG_STATUS.CLOSED_BY_RAISER,
              items: rows.slice(0, 50).map((r) => ({
                snag_id: asString(r['id']),
                expected_version: asNumber(r['version'], 1),
              })),
              note: batchNote.trim() || undefined,
            };
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/batch-transitions`,
        body,
      );
      setSelectedIds({});
      setActionMsg(
        `Batch ${mode === 'verify' ? 'verified' : 'closed'} ${asNumber(res.data['updated_count'], rows.length)} non-critical snag(s).`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitRectifiedPhoto = async (fileId: string): Promise<void> => {
    if (busy || !storeId || !detail) return;
    const id = asString(detail['id']);
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(id)}/transitions`,
        {
          to_code: SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
          expected_version: asNumber(detail['version'], 1),
          payload: {
            from_code: SNAG_STATUS.VERIFIED_BY_PM,
            to_code: SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
            rectified_photo_file_id: fileId,
          },
        },
        { storeId, screenId: 's_ch5_snag', label: `Snag ${id.slice(0, 8)} rectified photo` },
      );
      setActionMsg(
        result.queued_offline
          ? 'Saved offline — rectified photo will sync when back online.'
          : 'Rectified photo sent to PM (5002).',
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const [newSnagZone, setNewSnagZone] = React.useState('');
  const [newSnagCaption, setNewSnagCaption] = React.useState('');
  const [newSnagCategory, setNewSnagCategory] = React.useState(9531);
  const [newSnagCritical, setNewSnagCritical] = React.useState(false);
  const [newSnagPhotoId, setNewSnagPhotoId] = React.useState<string | null>(null);

  const handleRaiseSnag = async (): Promise<void> => {
    if (busy || !storeId || !newSnagPhotoId) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(storeId)}/snags`,
        {
          id: generateUuidV7(),
          source_kind_code: 9522,
          zone: newSnagZone.trim(),
          category_code: newSnagCategory,
          caption: newSnagCaption.trim(),
          is_critical: newSnagCritical,
          issue_photo_file_id: newSnagPhotoId,
          raised_at_utc: new Date().toISOString(),
        },
        { storeId, screenId: 's_ch5_snag', label: 'Raise snag' },
      );
      setActionMsg(
        result.queued_offline ? 'Saved offline — snag will sync when back online.' : 'Snag raised (5001).',
      );
      setNewSnagCaption('');
      setNewSnagPhotoId(null);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const runSnagTransition = async (
    toCode: number,
    payload: Record<string, unknown>,
    successMsg: string,
  ): Promise<void> => {
    if (!online || busy || !storeId || !detail) return;
    const id = asString(detail['id']);
    const version = asNumber(detail['version'], 1);
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(id)}/transitions`,
        {
          to_code: toCode,
          expected_version: version,
          payload,
        },
      );
      setActionMsg(successMsg);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePatchSnagDetails = async (evt: React.FormEvent): Promise<void> => {
    evt.preventDefault();
    if (!online || busy || !storeId || !detail || correctionReason.trim().length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPatch<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(asString(detail['id']))}`,
        {
          expected_version: asNumber(detail['version'], 1),
          correction_reason: correctionReason.trim(),
          zone: editZone.trim() || undefined,
          category_code: editCategoryCode,
          caption: editCaption.trim() || undefined,
        },
      );
      setCorrectionReason('');
      setActionMsg('Snag details corrected (prior snapshot saved to snag_detail_version; due_at unchanged).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleVendorReplyPoint = async (pointId: string): Promise<void> => {
    if (!online || busy || !storeId || !detail) return;
    const text = (replyTextByPoint[pointId] ?? '').trim();
    if (text.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(asString(detail['id']))}/revisions/${encodeURIComponent(pointId)}/reply`,
        { reply_text: text },
      );
      setReplyTextByPoint((prev) => ({ ...prev, [pointId]: '' }));
      setActionMsg('Revision reply saved.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleFlagAttribution = async (): Promise<void> => {
    if (!online || busy || !storeId || !detail || attributionNote.trim().length < 10) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(asString(detail['id']))}/flag-attribution`,
        {
          expected_version: asNumber(detail['version'], 1),
          note: attributionNote.trim(),
        },
      );
      setAttributionNote('');
      setActionMsg('Wrong attribution flagged to PM (deadline unchanged).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReassignVendor = async (): Promise<void> => {
    if (!online || busy || !storeId || !detail || !reassignVendorId || reassignReason.trim().length < 5) {
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(asString(detail['id']))}/reassign-vendor`,
        {
          expected_version: asNumber(detail['version'], 1),
          assigned_vendor_company_id: reassignVendorId,
          reason: reassignReason.trim(),
        },
      );
      setReassignReason('');
      setActionMsg('Vendor reassigned without restarting deadline.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordDirection = async (): Promise<void> => {
    if (!online || busy || !storeId || !detail || !directionUserId.trim() || directionText.trim().length < 10) {
      return;
    }
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/snags/${encodeURIComponent(asString(detail['id']))}/direction`,
        {
          directed_to_user_id: directionUserId.trim(),
          action_text: directionText.trim(),
          blocks_next_fit_look: directionBlocksFit,
        },
      );
      setDirectionText('');
      setActionMsg('Project Head snag recovery direction recorded (5510).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = listRows.length === 0 && !error;
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Chapter 5 snags.'
    : null;

  const detailStatus = asNumber(detail?.['status_code'], 0);
  const allowedNextCodes = new Set(asArray<number>(detail?.['allowed_next_codes']));
  const detailVendors = asArray<Record<string, unknown>>(detail?.['vendor_choices']);
  const detailHistory = asArray<Record<string, unknown>>(detail?.['detail_versions']);
  const detailPoints = asArray<Record<string, unknown>>(detail?.['revision_points']);
  const detailDirections = asArray<Record<string, unknown>>(detail?.['recovery_actions']);
  const closerAuthorityNote = asNullableString(detail?.['active_closer_summary']);
  const serverCanClose = detail ? asBoolean(detail['caller_can_close'], allowedNextCodes.has(SNAG_STATUS.CLOSED_BY_RAISER)) : false;
  const effectiveCanCloseDetail = serverCanClose && canCloseAction && !callerIsOnlyCloserDeniedRole;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_snag"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Snag status transitions and closures"
      me={me}
      stageData={detail}
      banner={asRecord(detail?.['banner'])}
      board={
        isDesktop ? (
          <Ch5SnagDesk {...Ch5SnagDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5Snag {...Ch5SnagFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <section style={CARD_STYLE} aria-label="Raise snag" data-testid="ch5-raise-snag">
        <strong>Raise a snag (click live issue photo 9352)</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Zone"
            value={newSnagZone}
            onChange={(e) => setNewSnagZone(e.target.value)}
            style={{ ...INPUT_STYLE, flex: '1 1 140px' }}
          />
          <input
            type="number"
            min={9531}
            max={9539}
            value={newSnagCategory}
            onChange={(e) => setNewSnagCategory(Number(e.target.value) || 9531)}
            style={{ ...INPUT_STYLE, width: '100px' }}
            aria-label="Snag category code"
          />
          <input
            type="text"
            placeholder="Caption (min 5 chars)"
            value={newSnagCaption}
            onChange={(e) => setNewSnagCaption(e.target.value)}
            style={{ ...INPUT_STYLE, flex: '2 1 220px' }}
          />
          <label style={{ fontSize: 'var(--ft-2)' }}>
            <input
              type="checkbox"
              checked={newSnagCritical}
              onChange={(e) => setNewSnagCritical(e.target.checked)}
            />{' '}
            Critical
          </label>
          <LiveCameraCapture
            storeId={storeId}
            screenId="s_ch5_snag"
            artifactKindCode={9352}
            label="Snag issue photo"
            buttonLabel="Click snag issue photo (9352)"
            disabled={busy}
            onCaptured={(c) => setNewSnagPhotoId(c.file_id)}
          />
          <button
            type="button"
            disabled={busy || !newSnagPhotoId || newSnagZone.trim().length < 2 || newSnagCaption.trim().length < 5}
            onClick={() => void handleRaiseSnag()}
            style={PRIMARY_BTN_STYLE(
              busy || !newSnagPhotoId || newSnagZone.trim().length < 2 || newSnagCaption.trim().length < 5,
            )}
          >
            Raise snag
          </button>
        </div>
      </section>
      <Ch5ActionNotice message={actionMsg} />

      {/* Critical snag / final bill block strip (`25-ch5.md` §5.3, DM-W13, DM-W14) */}
      {totalOpenCrit > 0 ? (
        <div
          role="alert"
          data-testid="ch5-snag-billing-block-banner"
          style={{
            border: '1px solid var(--text-danger)',
            background: 'var(--surface-danger-soft, var(--surface-inset))',
            padding: 'var(--sp-3) var(--sp-4)',
            borderRadius: 'var(--r-sm, 6px)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--sp-3)',
            fontSize: 'var(--ft-2)',
          }}
        >
          <strong>
            {totalOpenCrit} critical snag(s) open. Retail critical snags block Go-live; all critical
            snags block final bill ratification.
          </strong>
          <button
            type="button"
            onClick={() => {
              setCriticalOnly(true);
              setActiveCursor(undefined);
            }}
            style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}
          >
            Show critical only
          </button>
        </div>
      ) : null}

      {/* Filter, Sort, Separation-of-Duties & Assignments handoff bar (`DM-W384`) */}
      <section style={CARD_STYLE} aria-label="Snag filters and separation of duties">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value as '' | '9521' | '9522');
              setActiveCursor(undefined);
            }}
            style={INPUT_STYLE}
          >
            <option value="">All sources (Admin & Retail)</option>
            <option value="9521">Admin takeover (9521)</option>
            <option value="9522">Retail takeover (9522)</option>
          </select>

          <select
            aria-label="Sort snags"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'critical_first' | 'due_at:asc' | 'raised_at:desc');
              setActiveCursor(undefined);
            }}
            style={INPUT_STYLE}
          >
            <option value="critical_first">Critical first</option>
            <option value="due_at:asc">Earliest due date</option>
            <option value="raised_at:desc">Newest raised</option>
          </select>

          <input
            type="text"
            aria-label="Search zone or caption"
            placeholder="Search zone or caption…"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setActiveCursor(undefined);
            }}
            style={{ ...INPUT_STYLE, flex: '1 1 180px' }}
          />

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
            <input
              type="checkbox"
              checked={criticalOnly}
              onChange={(e) => {
                setCriticalOnly(e.target.checked);
                setActiveCursor(undefined);
              }}
            />
            Critical only
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setActiveCursor(undefined);
              }}
            />
            Overdue only
          </label>

          <Link
            to="/assignments"
            data-testid="ch5-snag-reassign-rep-link"
            style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
          >
            Reassign open representative work
          </Link>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          <span>
            Open: <strong>{asNumber(listSummary?.['open_total'], listRows.length)}</strong> ·
            Retail critical: <strong>{openRetailCrit}</strong> · Admin critical:{' '}
            <strong>{openAdminCrit}</strong> · Overdue:{' '}
            <strong>{asNumber(listSummary?.['overdue_non_critical'], 0)}</strong> · Closed:{' '}
            <strong>{asNumber(listSummary?.['closed_total'], 0)}</strong>
          </span>
          <span data-testid="ch5-snag-sod-rule">
            Separation of duties: only the original raiser, active OOO reporting manager (DM-W38),
            or Assignments replacement closer (DM-W384) may close a snag — never PM, vendor, or
            opening team (DM-W437).
          </span>
        </div>

        {/* Batch non-critical verify/close controls (`DM-W410`) */}
        {(canPmManage || canCloseAction) && (
          <div
            data-testid="ch5-snag-batch-bar"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--sp-2)',
              alignItems: 'center',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 'var(--sp-2)',
            }}
          >
            <input
              type="text"
              placeholder="Batch vendor ID (for PM verify)"
              value={batchVendorId}
              onChange={(e) => setBatchVendorId(e.target.value)}
              style={INPUT_STYLE}
            />
            <input
              type="text"
              placeholder="Optional batch note"
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
              style={{ ...INPUT_STYLE, flex: '1 1 160px' }}
            />
            {canPmManage ? (
              <button
                type="button"
                disabled={!online || busy || batchVerifiable.length === 0 || !batchVendorId.trim()}
                onClick={() => void runBatchTransition('verify')}
                style={PRIMARY_BTN_STYLE(
                  !online || busy || batchVerifiable.length === 0 || !batchVendorId.trim(),
                )}
              >
                Batch verify non-critical ({batchVerifiable.length})
              </button>
            ) : null}
            {canCloseAction ? (
              <button
                type="button"
                disabled={!online || busy || batchCloseable.length === 0}
                onClick={() => void runBatchTransition('close')}
                style={PRIMARY_BTN_STYLE(!online || busy || batchCloseable.length === 0)}
              >
                Batch close non-critical ({batchCloseable.length})
              </button>
            ) : null}
            {!online ? (
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {CH5_ONLINE_ONLY_COPY}
              </span>
            ) : null}
          </div>
        )}
      </section>

      {/* Snag List Table */}
      <section style={CARD_STYLE} aria-label="Snag list">
        {listRows.length === 0 ? (
          <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
            No snags on this store. Snags from Admin or Retail takeovers appear here automatically.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table data-testid="ch5-snag-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                  <th style={TABLE_CELL_STYLE}>Batch</th>
                  <th style={TABLE_CELL_STYLE}>Zone / Caption</th>
                  <th style={TABLE_CELL_STYLE}>Source & Criticality</th>
                  <th style={TABLE_CELL_STYLE}>Status</th>
                  <th style={TABLE_CELL_STYLE}>Vendor</th>
                  <th style={TABLE_CELL_STYLE}>Due / Photos</th>
                </tr>
              </thead>
              <tbody>
                {listRows.map((row) => {
                  const id = asString(row['id']);
                  const st = asNumber(row['status_code'], 0);
                  const isCrit = asBoolean(row['is_critical']);
                  const hasIssuePhoto = asNullableString(row['issue_photo_file_id']) !== null;
                  const hasRectPhoto = asNullableString(row['rectified_photo_file_id']) !== null;
                  const batchEligible =
                    !isCrit &&
                    ((st === SNAG_STATUS.RAISED && hasIssuePhoto) ||
                      (st === SNAG_STATUS.FIX_CONFIRMED_BY_PM && hasRectPhoto));

                  return (
                    <tr
                      key={id}
                      style={{
                        background:
                          selectedSnagId === id ? 'var(--surface-accent-soft)' : 'transparent',
                      }}
                    >
                      <td style={TABLE_CELL_STYLE}>
                        <input
                          type="checkbox"
                          aria-label={`Select snag ${id}`}
                          disabled={!batchEligible}
                          checked={selectedIds[id] === true}
                          title={
                            isCrit
                              ? 'Critical snags must be handled individually (DM-W410)'
                              : batchEligible
                                ? 'Eligible for batch non-critical verify/close'
                                : 'Requires status 5001/5005 with photo visible'
                          }
                          onChange={(e) =>
                            setSelectedIds((prev) => ({ ...prev, [id]: e.target.checked }))
                          }
                        />
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSnagId(id);
                            void navigate(
                              `/stores/${encodeURIComponent(storeId)}/ch5/snags/${encodeURIComponent(id)}`,
                            );
                          }}
                          style={{
                            background: 'transparent',
                            border: 0,
                            padding: 0,
                            textAlign: 'left',
                            color: 'var(--text-heading)',
                            fontWeight: 700,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                          }}
                        >
                          {asString(row['zone'])} — {asString(row['caption'])}
                        </button>
                        <div style={{ color: 'var(--text-muted)' }}>
                          {asString(row['category_alias'])} · Raised by {asString(row['raised_by_name'])}
                        </div>
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <div>{asString(row['source_kind_alias'])} ({asNumber(row['source_kind_code'])})</div>
                        {isCrit ? (
                          <strong style={{ color: 'var(--text-danger)' }}>Critical</strong>
                        ) : (
                          <span>Non-critical (7d)</span>
                        )}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <strong>
                          {asString(row['status_alias'])} ({st})
                        </strong>
                        {asNumber(row['reopen_count'], 0) > 0 ? (
                          <div style={{ color: 'var(--text-accent)' }}>
                            Reopened ×{asNumber(row['reopen_count'], 0)}
                          </div>
                        ) : null}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        {asNullableString(row['vendor_name']) ?? 'Unassigned'}
                      </td>
                      <td style={TABLE_CELL_STYLE}>
                        <div>{asNullableString(row['due_at']) ?? 'No fixed limit (critical)'}</div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {hasIssuePhoto ? (
                            <a
                              href={getFileDownloadUrl(asString(row['issue_photo_file_id']))}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--text-accent)' }}
                            >
                              Issue photo
                            </a>
                          ) : null}
                          {hasRectPhoto ? (
                            <a
                              href={getFileDownloadUrl(asString(row['rectified_photo_file_id']))}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--text-success)' }}
                            >
                              Rectified photo
                            </a>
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

        {nextCursor ? (
          <div>
            <button
              type="button"
              onClick={() => setActiveCursor(nextCursor)}
              style={SECONDARY_BTN_STYLE(false)}
            >
              Next page
            </button>
          </div>
        ) : null}
      </section>

      {/* Selected Snag Detail, Transitions, Detail Versions & Revision Points */}
      {detail ? (
        <section style={CARD_STYLE} aria-label="Selected snag detail" data-testid="ch5-snag-detail">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center' }}>
            <strong style={{ fontSize: 'var(--ft-4)', color: 'var(--text-heading)' }}>
              {asString(detail['zone'])} — {asString(detail['caption'])}
            </strong>
            <span>
              {asString(detail['status_alias'])} ({detailStatus}) · v{asNumber(detail['version'], 1)}
            </span>
            {asBoolean(detail['protected_critical']) ? (
              <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>
                Protected critical (cannot downgrade)
              </span>
            ) : null}
          </div>

          {closerAuthorityNote ? (
            <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
              Active closer authority today: {closerAuthorityNote}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
            {asNullableString(detail['issue_photo_file_id']) ? (
              <a
                href={getFileDownloadUrl(asString(detail['issue_photo_file_id']))}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-accent)', fontWeight: 600 }}
              >
                Open issue camera photo (9301)
              </a>
            ) : null}
            {asNullableString(detail['rectified_photo_file_id']) ? (
              <a
                href={getFileDownloadUrl(asString(detail['rectified_photo_file_id']))}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-success)', fontWeight: 600 }}
              >
                Open rectified camera photo (9301)
              </a>
            ) : null}
          </div>

          {/* 5001 Raised -> PM Verify (5004) or Return to Raiser (5006) */}
          {detailStatus === SNAG_STATUS.RAISED && canPmManage ? (
            <div style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                {detailVendors.length > 0 ? (
                  <select
                    aria-label="Assign vendor"
                    value={verifyVendorId}
                    onChange={(e) => setVerifyVendorId(e.target.value)}
                    style={INPUT_STYLE}
                  >
                    <option value="">Select active store vendor…</option>
                    {detailVendors.map((v) => (
                      <option key={asString(v['id'])} value={asString(v['id'])}>
                        {asString(v['legal_name'])}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Vendor company ID"
                    value={verifyVendorId}
                    onChange={(e) => setVerifyVendorId(e.target.value)}
                    style={INPUT_STYLE}
                  />
                )}
                <button
                  type="button"
                  disabled={!online || busy || !verifyVendorId}
                  onClick={() =>
                    void runSnagTransition(
                      SNAG_STATUS.VERIFIED_BY_PM,
                      {
                        from_code: SNAG_STATUS.RAISED,
                        to_code: SNAG_STATUS.VERIFIED_BY_PM,
                        assigned_vendor_company_id: verifyVendorId,
                      },
                      'Snag verified by PM and assigned to vendor (5004).',
                    )
                  }
                  style={PRIMARY_BTN_STYLE(!online || busy || !verifyVendorId)}
                >
                  Verify & assign vendor (5004)
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <input
                  type="text"
                  placeholder="Return to raiser reason (min 10 chars)"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                />
                <button
                  type="button"
                  disabled={!online || busy || returnReason.trim().length < 10}
                  onClick={() =>
                    void runSnagTransition(
                      SNAG_STATUS.RETURNED_TO_RAISER,
                      {
                        from_code: SNAG_STATUS.RAISED,
                        to_code: SNAG_STATUS.RETURNED_TO_RAISER,
                        return_to_raiser_reason: returnReason.trim(),
                      },
                      'Snag returned to raiser (5006).',
                    )
                  }
                  style={DANGER_BTN_STYLE(!online || busy || returnReason.trim().length < 10)}
                >
                  Return to raiser (5006)
                </button>
              </div>
            </div>
          ) : null}

          {/* 5006 Returned -> Raiser Resubmit (5001) */}
          {detailStatus === SNAG_STATUS.RETURNED_TO_RAISER && canEditDetails ? (
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <button
                type="button"
                disabled={!online || busy}
                onClick={() =>
                  void runSnagTransition(
                    SNAG_STATUS.RAISED,
                    { from_code: SNAG_STATUS.RETURNED_TO_RAISER, to_code: SNAG_STATUS.RAISED },
                    'Snag resubmitted to PM (5001).',
                  )
                }
                style={PRIMARY_BTN_STYLE(!online || busy)}
              >
                Resubmit to PM (5001)
              </button>
            </div>
          ) : null}

          {/* 5001/5006 Detail Correction (`PATCH`, DM-W26) */}
          {(detailStatus === SNAG_STATUS.RAISED || detailStatus === SNAG_STATUS.RETURNED_TO_RAISER) &&
          canEditDetails ? (
            <form
              onSubmit={(e) => void handlePatchSnagDetails(e)}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}
            >
              <input
                type="text"
                placeholder="Zone"
                value={editZone}
                onChange={(e) => setEditZone(e.target.value)}
                style={INPUT_STYLE}
              />
              <select
                aria-label="Snag category"
                value={editCategoryCode}
                onChange={(e) => setEditCategoryCode(Number(e.target.value))}
                style={INPUT_STYLE}
              >
                {CH5_SNAG_CATEGORY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label} ({c.code})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Caption"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
              />
              <input
                type="text"
                placeholder="Correction reason (min 5 chars, DM-W26)"
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
              />
              <button
                type="submit"
                disabled={!online || busy || correctionReason.trim().length < 5}
                style={SECONDARY_BTN_STYLE(!online || busy || correctionReason.trim().length < 5)}
              >
                Save detail correction
              </button>
            </form>
          ) : null}

          {/* 5004 Verified -> Vendor clarification resubmit (if photo already present) & attribution flag */}
          {detailStatus === SNAG_STATUS.VERIFIED_BY_PM && canRectify ? (
            <div style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                Click new rectified camera photos (9353) live from this device (DM-W309); GPS + IST
                stamped and queued offline. If only clarification replies were requested, resubmit below.
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <LiveCameraCapture
                  storeId={storeId}
                  screenId="s_ch5_snag"
                  artifactKindCode={9353}
                  label="Snag rectified photo"
                  buttonLabel="Click rectified photo (9353)"
                  disabled={busy}
                  onCaptured={(c) => void handleSubmitRectifiedPhoto(c.file_id)}
                />
              </div>
              {asNullableString(detail['rectified_photo_file_id']) ? (
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() =>
                    void runSnagTransition(
                      SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
                      {
                        from_code: SNAG_STATUS.VERIFIED_BY_PM,
                        to_code: SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
                      },
                      'Clarification resubmitted to PM (5002).',
                    )
                  }
                  style={PRIMARY_BTN_STYLE(!online || busy)}
                >
                  Resubmit correction (5002)
                </button>
              ) : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <input
                  type="text"
                  placeholder="Wrong attribution note (min 10 chars)"
                  value={attributionNote}
                  onChange={(e) => setAttributionNote(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                />
                <button
                  type="button"
                  disabled={!online || busy || attributionNote.trim().length < 10}
                  onClick={() => void handleFlagAttribution()}
                  style={SECONDARY_BTN_STYLE(!online || busy || attributionNote.trim().length < 10)}
                >
                  Flag wrong attribution
                </button>
              </div>
            </div>
          ) : null}

          {/* 5002 Rectified -> PM Confirm Fix (5005) or Request Revision (5004) */}
          {detailStatus === SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED && canPmManage ? (
            <div style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <div>
                <button
                  type="button"
                  disabled={!online || busy}
                  onClick={() =>
                    void runSnagTransition(
                      SNAG_STATUS.FIX_CONFIRMED_BY_PM,
                      {
                        from_code: SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
                        to_code: SNAG_STATUS.FIX_CONFIRMED_BY_PM,
                      },
                      'Fix confirmed by PM — routed to closer (5005).',
                    )
                  }
                  style={PRIMARY_BTN_STYLE(!online || busy)}
                >
                  Confirm fix (5005)
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Revision point for vendor (min 5 chars)"
                  value={revisionPointText}
                  onChange={(e) => setRevisionPointText(e.target.value)}
                  style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                  <input
                    type="checkbox"
                    checked={revisionRequiresPhoto}
                    onChange={(e) => setRevisionRequiresPhoto(e.target.checked)}
                  />
                  Requires new 9301 photo
                </label>
                <button
                  type="button"
                  disabled={!online || busy || revisionPointText.trim().length < 5}
                  onClick={() =>
                    void runSnagTransition(
                      SNAG_STATUS.VERIFIED_BY_PM,
                      {
                        from_code: SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED,
                        to_code: SNAG_STATUS.VERIFIED_BY_PM,
                        revision_points: [
                          {
                            part_ref: asString(detail['zone'], 'Snag'),
                            point_text: revisionPointText.trim(),
                            requires_new_photo: revisionRequiresPhoto,
                          },
                        ],
                      },
                      'Revision requested from vendor (5004).',
                    )
                  }
                  style={DANGER_BTN_STYLE(!online || busy || revisionPointText.trim().length < 5)}
                >
                  Request revision (5004)
                </button>
              </div>
            </div>
          ) : null}

          {/* 5005 Fix confirmed -> Raiser / OOO Manager / Assignments Replacement Close (5003) or Dispute (5004) */}
          {detailStatus === SNAG_STATUS.FIX_CONFIRMED_BY_PM ? (
            <div
              data-testid="ch5-snag-closer-controls"
              style={{ display: 'grid', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}
            >
              {effectiveCanCloseDetail ? (
                <>
                  <div>
                    <button
                      type="button"
                      disabled={!online || busy}
                      onClick={() =>
                        void runSnagTransition(
                          SNAG_STATUS.CLOSED_BY_RAISER,
                          {
                            from_code: SNAG_STATUS.FIX_CONFIRMED_BY_PM,
                            to_code: SNAG_STATUS.CLOSED_BY_RAISER,
                          },
                          'Snag closed by authorised closer (5003).',
                        )
                      }
                      style={PRIMARY_BTN_STYLE(!online || busy)}
                    >
                      Close snag (5003)
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Dispute point (min 5 chars)"
                      value={revisionPointText}
                      onChange={(e) => setRevisionPointText(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || revisionPointText.trim().length < 5}
                      onClick={() =>
                        void runSnagTransition(
                          SNAG_STATUS.VERIFIED_BY_PM,
                          {
                            from_code: SNAG_STATUS.FIX_CONFIRMED_BY_PM,
                            to_code: SNAG_STATUS.VERIFIED_BY_PM,
                            revision_points: [
                              {
                                part_ref: asString(detail['zone'], 'Snag'),
                                point_text: revisionPointText.trim(),
                                requires_new_photo: revisionRequiresPhoto,
                              },
                            ],
                          },
                          'Fix disputed and returned to vendor (5004).',
                        )
                      }
                      style={DANGER_BTN_STYLE(!online || busy || revisionPointText.trim().length < 5)}
                    >
                      Dispute fix (5004)
                    </button>
                  </div>
                </>
              ) : (
                <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                  Closure restricted by separation of duties: PM, vendor, and opening team cannot
                  close snags (DM-W131, DM-W437).
                </span>
              )}
            </div>
          ) : null}

          {/* 5003 Closed -> PM Reopen Wrongful Closure (5001) */}
          {detailStatus === SNAG_STATUS.CLOSED_BY_RAISER && canPmManage ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <input
                type="text"
                placeholder="Reopen wrongful closure reason (min 10 chars, DM-W384)"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 240px' }}
              />
              <button
                type="button"
                disabled={!online || busy || reopenReason.trim().length < 10}
                onClick={() =>
                  void runSnagTransition(
                    SNAG_STATUS.RAISED,
                    {
                      from_code: SNAG_STATUS.CLOSED_BY_RAISER,
                      to_code: SNAG_STATUS.RAISED,
                      reopen_reason: reopenReason.trim(),
                    },
                    'Snag reopened without restarting deadline (5001).',
                  )
                }
                style={DANGER_BTN_STYLE(!online || busy || reopenReason.trim().length < 10)}
              >
                Reopen wrongful closure (5001)
              </button>
            </div>
          ) : null}

          {/* PM Reassign Vendor */}
          {canPmManage &&
          (detailStatus === SNAG_STATUS.RAISED ||
            detailStatus === SNAG_STATUS.VERIFIED_BY_PM ||
            detailStatus === SNAG_STATUS.RECTIFIED_PHOTO_UPLOADED) ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <input
                type="text"
                placeholder="New vendor company ID"
                value={reassignVendorId}
                onChange={(e) => setReassignVendorId(e.target.value)}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                placeholder="Reassignment reason"
                value={reassignReason}
                onChange={(e) => setReassignReason(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
              />
              <button
                type="button"
                disabled={!online || busy || !reassignVendorId || reassignReason.trim().length < 5}
                onClick={() => void handleReassignVendor()}
                style={SECONDARY_BTN_STYLE(
                  !online || busy || !reassignVendorId || reassignReason.trim().length < 5,
                )}
              >
                Reassign vendor
              </button>
            </div>
          ) : null}

          {/* Project Head Recovery Direction (`ch5.snag.direction`) */}
          {canDirect ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)' }}>
              <input
                type="text"
                placeholder="Direct to user ID"
                value={directionUserId}
                onChange={(e) => setDirectionUserId(e.target.value)}
                style={INPUT_STYLE}
              />
              <input
                type="text"
                placeholder="Project Head recovery direction (min 10 chars)"
                value={directionText}
                onChange={(e) => setDirectionText(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--ft-2)' }}>
                <input
                  type="checkbox"
                  checked={directionBlocksFit}
                  onChange={(e) => setDirectionBlocksFit(e.target.checked)}
                />
                Blocks next Fit look (same-day IST)
              </label>
              <button
                type="button"
                disabled={!online || busy || !directionUserId.trim() || directionText.trim().length < 10}
                onClick={() => void handleRecordDirection()}
                style={SECONDARY_BTN_STYLE(
                  !online || busy || !directionUserId.trim() || directionText.trim().length < 10,
                )}
              >
                Record direction
              </button>
            </div>
          ) : null}

          {/* Revision Points */}
          {detailPoints.length > 0 ? (
            <div style={{ display: 'grid', gap: '6px', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-3)', fontSize: 'var(--ft-2)' }}>
              <strong>Revision points ({detailPoints.length})</strong>
              {detailPoints.map((pt) => {
                const pid = asString(pt['id']);
                const repliedAt = asNullableString(pt['replied_at_utc']);
                const resolvedAt = asNullableString(pt['resolved_at_utc']);
                return (
                  <div key={pid} style={{ border: '1px solid var(--border-subtle)', padding: '8px', borderRadius: '4px' }}>
                    <div>
                      <strong>{asString(pt['part_ref'])}:</strong> {asString(pt['point_text'])}
                      {asBoolean(pt['requires_new_photo']) ? ' · New 9301 photo required' : ' · Clarification'}
                    </div>
                    {repliedAt ? (
                      <div style={{ color: 'var(--text-success)' }}>
                        Replied ({repliedAt}): {asNullableString(pt['reply_text']) ?? 'File attached'}
                      </div>
                    ) : canRectify && !resolvedAt ? (
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                        <input
                          type="text"
                          placeholder="Vendor reply (min 5 chars)"
                          value={replyTextByPoint[pid] ?? ''}
                          onChange={(e) =>
                            setReplyTextByPoint((prev) => ({ ...prev, [pid]: e.target.value }))
                          }
                          style={{ ...INPUT_STYLE, flex: '1 1 200px' }}
                        />
                        <button
                          type="button"
                          disabled={!online || busy || (replyTextByPoint[pid] ?? '').trim().length < 5}
                          onClick={() => void handleVendorReplyPoint(pid)}
                          style={SECONDARY_BTN_STYLE(
                            !online || busy || (replyTextByPoint[pid] ?? '').trim().length < 5,
                          )}
                        >
                          Reply
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Append-only detail correction history (`DM-W26`) & recovery actions */}
          {detailHistory.length > 0 ? (
            <div style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}>
              <strong>Detail version history ({detailHistory.length})</strong>
              {detailHistory.map((h) => (
                <div key={asString(h['id'])} style={{ color: 'var(--text-muted)' }}>
                  v{asNumber(h['version_no'])}: {asString(h['prior_zone'])} — {asString(h['prior_caption'])} (reason:{' '}
                  {asString(h['correction_reason'])})
                </div>
              ))}
            </div>
          ) : null}

          {detailDirections.length > 0 ? (
            <div style={{ fontSize: 'var(--ft-2)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--sp-2)' }}>
              <strong>Recovery directions ({detailDirections.length})</strong>
              {detailDirections.map((d) => (
                <div key={asString(d['id'])}>
                  {asString(d['action_text'])} — {asString(d['status_alias'])} (due {asString(d['due_at'])})
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </Ch5ScreenFrame>
  );
}

// ---------------------------------------------------------------------------
// 4. `s_ch5_walkthrough` — Step 5.3 Guided Walkthrough
// ---------------------------------------------------------------------------

export function Ch5WalkthroughRoute(): React.ReactElement {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me } = useAuthSession();

  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const [reuseSelectionByView, setReuseSelectionByView] = React.useState<Record<string, string>>({});
  const [replyTextByPoint, setReplyTextByPoint] = React.useState<Record<string, string>>({});

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    void apiGet<Record<string, unknown>>(
      `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough`,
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
      tables: ['walkthrough_capture', 'walkthrough_photo_pair', 'revision_point'],
    });
  }, [storeId, reload]);

  const capture = asRecord(data?.['capture']);
  const captureStatus = asNumber(capture?.['status_code'], WALKTHROUGH_STATUS.IN_PROGRESS);
  const captureVersion = asNumber(capture?.['version'], 0);
  const renderMissing = asBoolean(data?.['render_deliverable_missing']);
  const pairs = asArray<Record<string, unknown>>(data?.['pairs']);
  const reusablePhotos = asArray<Record<string, unknown>>(data?.['reusable_photos']);
  const openPoints = asArray<Record<string, unknown>>(data?.['revision_points']);
  const matchedCount = pairs.filter((p) => asNullableString(p['site_photo_file_id']) !== null).length;
  const hasVideo = asNullableString(capture?.['video_file_id']) !== null;
  const canSub = hasAllowedAction(me, 'ch5.walkthrough.sub');
  const allPointsReplied =
    openPoints.length > 0 && openPoints.every((p) => asNullableString(p['replied_at_utc']) !== null);

  const canCaptureNow =
    canSub &&
    (captureStatus === WALKTHROUGH_STATUS.IN_PROGRESS || captureStatus === WALKTHROUGH_STATUS.RETURNED);

  const walkthroughMutate = async (
    path: string,
    body: unknown,
    label: string,
    okMsg: string,
  ): Promise<void> => {
    if (busy || !storeId) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const result = await submitOrQueueFieldMutation('POST', path, body, {
        storeId,
        screenId: 's_ch5_walkthrough',
        label,
      });
      setActionMsg(result.queued_offline ? `Saved offline — ${label} will sync when back online.` : okMsg);
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReusePhoto = async (pair: Record<string, unknown>): Promise<void> => {
    const viewKey = asString(pair['view_key']);
    const fileId = reuseSelectionByView[viewKey];
    if (!online || busy || !storeId || !canSub || !fileId) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough/pairs/${encodeURIComponent(viewKey)}/photo`,
        {
          file_id: fileId,
          reused: true,
          expected_pair_version: asNumber(pair['version'], 0) || undefined,
        },
      );
      setActionMsg(
        `Matched verified store photo to ${viewKey} (auto-route: ${asString(res.data['auto_routed_to'], 'none')}).`,
      );
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReplyRevision = async (pointId: string): Promise<void> => {
    const text = (replyTextByPoint[pointId] ?? '').trim();
    if (!online || busy || !storeId || !canSub || text.length < 5) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough/revisions/${encodeURIComponent(pointId)}/reply`,
        { reply_text: text },
      );
      setReplyTextByPoint((prev) => ({ ...prev, [pointId]: '' }));
      setActionMsg('Walkthrough revision reply saved.');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleResubmit = async (): Promise<void> => {
    if (!online || busy || !storeId || !canSub || !allPointsReplied) return;
    setBusy(true);
    setError(null);
    setActionMsg(null);
    try {
      await apiPost<Record<string, unknown>>(
        `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough/resubmit`,
        { expected_version: captureVersion },
      );
      setActionMsg('Walkthrough resubmitted for partial re-review (5330 → 5320).');
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const isEmpty = data !== null && (renderMissing || pairs.length === 0);
  const boardState = deriveCh5BoardState(online, error, isEmpty);
  const errorText = error
    ? isApiClientError(error)
      ? `${error.message} (${error.code})`
      : 'Could not load Guided walkthrough.'
    : null;

  return (
    <Ch5ScreenFrame
      screenId="s_ch5_walkthrough"
      storeId={storeId || null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Walkthrough photo reuse and revision resubmit"
      me={me}
      stageData={data}
      banner={asRecord(data?.['banner'])}
      board={
        isDesktop ? (
          <Ch5WalkthroughDesk {...Ch5WalkthroughDeskFixtureProps} state={boardState} />
        ) : (
          <Ch5Walkthrough {...Ch5WalkthroughFixtureProps} state={boardState} />
        )
      }
    >
      <Ch5ErrorRetryBanner message={errorText} onRetry={reload} />
      <Ch5ActionNotice message={actionMsg} />

      <section style={CARD_STYLE} aria-label="Walkthrough progress">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', alignItems: 'center', fontSize: 'var(--ft-2)' }}>
          <strong>
            Status: {asString(capture?.['status_alias'], 'Not started')} ({captureStatus})
          </strong>
          <span>
            Video: <strong>{hasVideo ? `Saved (${asNumber(capture?.['video_duration_sec'], 0)}s)` : 'Missing'}</strong>
          </span>
          <span>
            Views: <strong>{matchedCount} of {pairs.length} matched</strong>
          </span>
          {hasVideo ? (
            <a
              href={getFileDownloadUrl(asString(capture?.['video_file_id']))}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--text-accent)', fontWeight: 600 }}
            >
              Open walkthrough video
            </a>
          ) : null}
        </div>

        {/* G-ch5-16: NO Submit button for initial walkthrough capture */}
        <p data-testid="ch5-walkthrough-autoroute-note" style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          {CH5_CAPTURE_NOTICE} Moves forward automatically once video, all approved 3D views,
          and both takeovers reach the server (no Submit button, G-ch5-16).
        </p>

        {renderMissing ? (
          <div role="alert" style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
            Approved 3D views from Chapter 2 are required before walkthrough capture.{' '}
            <Link to={`/stores/${encodeURIComponent(storeId)}/ch2/design`}>Open Chapter 2 Design</Link>
          </div>
        ) : null}
      </section>

      {/* Side-by-side 3D Render vs Site Photo Pairs + DM-W66 Reuse */}
      {pairs.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Matched 3D render views">
          <strong style={{ color: 'var(--text-heading)' }}>
            Approved 3D views ({matchedCount}/{pairs.length} matched)
          </strong>
          {canCaptureNow ? (
            <div data-testid="ch5-walkthrough-video-capture" style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
              <LiveCameraCapture
                mode="video"
                storeId={storeId}
                screenId="s_ch5_walkthrough"
                artifactKindCode={9326}
                label="Guided walkthrough video"
                buttonLabel="Record 60s Walkthrough Video"
                disabled={busy}
                onCaptured={(c) =>
                  void walkthroughMutate(
                    `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough/video`,
                    {
                      file_id: c.file_id,
                      video_duration_sec: c.duration_sec ?? 60,
                      captured_at_utc: new Date().toISOString(),
                      ...(captureVersion > 0 ? { expected_version: captureVersion } : {}),
                    },
                    'Walkthrough video',
                    'Walkthrough video attached.',
                  )
                }
              />
              <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
                {hasVideo ? 'Video received ✓' : 'No video yet'}
              </span>
            </div>
          ) : null}
          <div style={{ display: 'grid', gap: 'var(--sp-3)' }}>
            {pairs.map((pair) => {
              const viewKey = asString(pair['view_key']);
              const renderFileId = asNullableString(pair['render_file_id']);
              const siteFileId = asNullableString(pair['site_photo_file_id']);
              const pairStatus = asNumber(pair['pair_status_code'], 5410);
              const canReuseHere =
                canSub &&
                (captureStatus === WALKTHROUGH_STATUS.IN_PROGRESS ||
                  captureStatus === WALKTHROUGH_STATUS.RETURNED) &&
                (pairStatus === 5410 || pairStatus === 5420 || pairStatus === 5450);

              return (
                <div
                  key={viewKey}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    padding: 'var(--sp-3)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-3)',
                    alignItems: 'center',
                    fontSize: 'var(--ft-2)',
                  }}
                >
                  <div>
                    <strong>{asString(pair['view_label'], viewKey)}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>
                      ({asString(pair['pair_status_alias'])} · {pairStatus})
                    </span>
                    {asBoolean(pair['reused_from_source']) ? (
                      <span style={{ marginLeft: '6px', color: 'var(--text-accent)' }}>
                        Reused store camera photo
                      </span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                    {renderFileId ? (
                      <a
                        href={getFileDownloadUrl(renderFileId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--text-accent)' }}
                      >
                        3D Render
                      </a>
                    ) : null}
                    {siteFileId ? (
                      <a
                        href={getFileDownloadUrl(siteFileId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--text-success)', fontWeight: 600 }}
                      >
                        Site photo (9301)
                      </a>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>No site photo yet</span>
                    )}
                  </div>
                  {canReuseHere ? (
                    <LiveCameraCapture
                      storeId={storeId}
                      screenId="s_ch5_walkthrough"
                      artifactKindCode={9327}
                      label={`Angle photo ${viewKey}`}
                      buttonLabel="Click Angle Photo"
                      disabled={busy}
                      onCaptured={(c) =>
                        void walkthroughMutate(
                          `/stores/${encodeURIComponent(storeId)}/ch5/walkthrough/pairs/${encodeURIComponent(viewKey)}/photo`,
                          {
                            file_id: c.file_id,
                            reused: false,
                            captured_at_utc: new Date().toISOString(),
                            ...(asNumber(pair['version'], 0) > 0
                              ? { expected_pair_version: asNumber(pair['version'], 0) }
                              : {}),
                          },
                          `Angle photo ${viewKey}`,
                          `Angle photo attached to ${viewKey}.`,
                        )
                      }
                    />
                  ) : null}
                  {canReuseHere && reusablePhotos.length > 0 ? (
                    <div style={{ display: 'flex', gap: 'var(--sp-2)', marginLeft: 'auto' }}>
                      <select
                        aria-label={`Reuse verified photo for ${viewKey}`}
                        value={reuseSelectionByView[viewKey] ?? ''}
                        onChange={(e) =>
                          setReuseSelectionByView((prev) => ({ ...prev, [viewKey]: e.target.value }))
                        }
                        style={INPUT_STYLE}
                      >
                        <option value="">Reuse verified store photo (DM-W66)…</option>
                        {reusablePhotos.map((rp) => (
                          <option key={asString(rp['file_id'])} value={asString(rp['file_id'])}>
                            {asString(rp['artifact_kind_alias'])} · {asString(rp['file_id']).slice(0, 8)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!online || busy || !reuseSelectionByView[viewKey]}
                        onClick={() => void handleReusePhoto(pair)}
                        style={SECONDARY_BTN_STYLE(!online || busy || !reuseSelectionByView[viewKey])}
                      >
                        Reuse photo
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Returned from Virtual Sign-Off (`5330`): Revision replies + 1-tap Resubmit (`DM-W31`, `DM-W32`) */}
      {captureStatus === WALKTHROUGH_STATUS.RETURNED && openPoints.length > 0 ? (
        <section style={CARD_STYLE} aria-label="Virtual sign-off revision points" data-testid="ch5-walkthrough-revisions">
          <strong style={{ color: 'var(--text-danger)' }}>
            Returned from Virtual Sign-off (5330) — reply to every point to resubmit
          </strong>
          {openPoints.map((pt) => {
            const pid = asString(pt['id']);
            const repliedAt = asNullableString(pt['replied_at_utc']);
            return (
              <div
                key={pid}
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
                  <strong>{asString(pt['part_ref'])}:</strong> {asString(pt['point_text'])}{' '}
                  <span style={{ color: 'var(--text-muted)' }}>— {asString(pt['raised_by_name'])}</span>
                </div>
                {repliedAt ? (
                  <div style={{ color: 'var(--text-success)' }}>
                    Replied ({repliedAt}): {asNullableString(pt['reply_text']) ?? 'File attached'}
                  </div>
                ) : canSub ? (
                  <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                    <input
                      type="text"
                      placeholder="Reply to revision point (min 5 chars)"
                      value={replyTextByPoint[pid] ?? ''}
                      onChange={(e) =>
                        setReplyTextByPoint((prev) => ({ ...prev, [pid]: e.target.value }))
                      }
                      style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                    />
                    <button
                      type="button"
                      disabled={!online || busy || (replyTextByPoint[pid] ?? '').trim().length < 5}
                      onClick={() => void handleReplyRevision(pid)}
                      style={SECONDARY_BTN_STYLE(
                        !online || busy || (replyTextByPoint[pid] ?? '').trim().length < 5,
                      )}
                    >
                      Save reply
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
          {canSub ? (
            <div>
              <button
                type="button"
                disabled={!online || busy || !allPointsReplied}
                onClick={() => void handleResubmit()}
                style={PRIMARY_BTN_STYLE(!online || busy || !allPointsReplied)}
              >
                One-tap resubmit to returning approvers (5330 → 5320)
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </Ch5ScreenFrame>
  );
}
