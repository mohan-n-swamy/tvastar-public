// rigor: small (leaf worker under repo-root .rigor.md)
// Daily Site Progress Update capture card (`s_ch4_today`): tick activities worked today, add a note and
// live site camera photos (9347), submit online or queue offline (DM-W309, DM-W462, DM-W463).

import * as React from 'react';
import type { IsoDate } from '@tvastar/core';
import { generateUuidV7, isApiClientError, submitOrQueueFieldMutation } from '../../api/client';
import { LiveCameraCapture } from '../ch1/field-camera';
import {
  CARD_STYLE,
  CH4_ARTIFACT_KIND,
  INPUT_STYLE,
  PRIMARY_BTN_STYLE,
  asArray,
  asNullableNumber,
  asNullableString,
  asString,
} from './shared';

const IN_PROGRESS = 4002;
const DONE = 4003;

export interface DailySiteUpdateCardProps {
  readonly storeEntry: Record<string, unknown>;
  readonly reportDate: IsoDate;
  readonly online: boolean;
  readonly onSubmitted: () => void;
}

export function DailySiteUpdateCard({
  storeEntry,
  reportDate,
  online,
  onSubmitted,
}: DailySiteUpdateCardProps): React.ReactElement | null {
  const sid = asString(storeEntry['store_id']);
  const activities = asArray<Record<string, unknown>>(storeEntry['activities']);
  const todayUpdateRaw = storeEntry['today_update'];
  const todayUpdate =
    todayUpdateRaw && typeof todayUpdateRaw === 'object' ? (todayUpdateRaw as Record<string, unknown>) : null;

  const [ticked, setTicked] = React.useState<Record<string, 4002 | 4003>>({});
  const [note, setNote] = React.useState('');
  const [manpower, setManpower] = React.useState('0');
  const [photoIds, setPhotoIds] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  if (!sid || activities.length === 0) return null;

  const tickedIds = Object.keys(ticked);
  const canSubmit = !busy && tickedIds.length > 0 && photoIds.length > 0;

  const handleSubmit = async (): Promise<void> => {
    if (!canSubmit) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const result = await submitOrQueueFieldMutation(
        'POST',
        `/stores/${encodeURIComponent(sid)}/daily-updates`,
        {
          daily_update_id: asNullableString(todayUpdate?.['id']) ?? generateUuidV7(),
          expected_version: asNullableNumber(todayUpdate?.['version']),
          report_date: reportDate,
          source_kind_code: 9503,
          manpower_count: Math.max(0, Number.parseInt(manpower, 10) || 0),
          hindrance_note: note.trim() || null,
          submitted_at: new Date().toISOString(),
          items: tickedIds.map((actId) => ({
            item_id: generateUuidV7(),
            schedule_activity_id: actId,
            reported_status_code: ticked[actId],
            note: note.trim() || null,
          })),
          photos: photoIds.map((file_id) => ({ file_id, ticked_activity_ids: tickedIds })),
        },
        { storeId: sid, screenId: 's_ch4_today', label: `Daily site progress ${reportDate}` },
      );
      setMsg(
        result.queued_offline
          ? 'Saved offline — daily update will sync when back online (22:00 IST cutoff counts server receipt).'
          : 'Daily site progress update submitted.',
      );
      setTicked({});
      setNote('');
      setPhotoIds([]);
      onSubmitted();
    } catch (e) {
      setErr(isApiClientError(e) ? e.message : 'Could not submit daily update.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section style={CARD_STYLE} data-testid={`ch4-daily-update-card-${sid}`} aria-label="Daily Site Progress Update">
      <strong>Daily Site Progress Update — {asNullableString(storeEntry['store_code']) ?? sid}</strong>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--ft-2)' }}>
        {activities.map((act) => {
          const actId = asString(act['id']);
          return (
            <label key={actId} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={ticked[actId] !== undefined}
                onChange={(e) =>
                  setTicked((prev) => {
                    const next = { ...prev };
                    if (e.target.checked) next[actId] = IN_PROGRESS;
                    else delete next[actId];
                    return next;
                  })
                }
              />
              <span>{asString(act['name'] ?? act['activity_name'] ?? act['label'], `Activity ${actId}`)}</span>
              {ticked[actId] !== undefined ? (
                <select
                  value={ticked[actId]}
                  onChange={(e) =>
                    setTicked((prev) => ({ ...prev, [actId]: Number(e.target.value) === DONE ? DONE : IN_PROGRESS }))
                  }
                >
                  <option value={IN_PROGRESS}>In progress</option>
                  <option value={DONE}>Done</option>
                </select>
              ) : null}
            </label>
          );
        })}
      </div>
      <input
        type="text"
        placeholder="Work note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={INPUT_STYLE}
      />
      <input
        type="number"
        min={0}
        placeholder="Manpower on site"
        value={manpower}
        onChange={(e) => setManpower(e.target.value)}
        style={INPUT_STYLE}
      />
      <LiveCameraCapture
        storeId={sid}
        screenId="s_ch4_today"
        artifactKindCode={CH4_ARTIFACT_KIND.DAILY_REPORT_PHOTO}
        label={`Daily site photo ${reportDate}`}
        disabled={busy}
        onCaptured={(c) => setPhotoIds((prev) => [...prev, c.file_id])}
      />
      <span style={{ fontSize: 'var(--ft-2)' }}>{photoIds.length} photo(s) clicked</span>
      <button
        type="button"
        disabled={!canSubmit}
        onClick={() => void handleSubmit()}
        style={PRIMARY_BTN_STYLE(!canSubmit)}
      >
        {online ? 'Submit daily update' : 'Save daily update offline'}
      </button>
      {msg ? <div role="status">{msg}</div> : null}
      {err ? <div role="alert">{err}</div> : null}
    </section>
  );
}
