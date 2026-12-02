// rigor: small (leaf worker under repo-root .rigor.md)
// Reusable live-camera capture button (photo / ≤60s video) for Ch 1–5 field flows on responsive web.
// Camera-only (DM-W462): WebRTC capture → GPS/IST/login stamp + upload, queued in IndexedDB when offline (DM-W463).

import * as React from 'react';
import { CAPTURE_SOURCE, type BigIntId } from '@tvastar/core';
import { isApiClientError, uploadFileThreeStep } from '../../api/client';
import { captureLiveCameraFrameViaWebRtc, captureLiveCameraVideoViaWebRtc } from '../../lib/camera-stamp';

export const LIVE_CAMERA_COPY =
  'Click live site camera photo (GPS + IST + login stamped; queues offline in basements)' as const;

export interface LiveCameraCaptured {
  readonly file_id: string;
  readonly queued_offline: boolean;
  /** Video mode only: recorded length in whole seconds (1–60). */
  readonly duration_sec?: number;
}

function readVideoDurationSec(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    const done = (n: number): void => {
      URL.revokeObjectURL(url);
      resolve(Math.min(60, Math.max(1, Math.round(n))));
    };
    v.preload = 'metadata';
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 60);
    v.onerror = () => done(60);
    v.src = url;
  });
}

export interface LiveCameraCaptureProps {
  readonly storeId: BigIntId | null;
  readonly screenId: string;
  readonly artifactKindCode: number;
  readonly label: string;
  readonly mode?: 'photo' | 'video';
  readonly buttonLabel?: string;
  readonly disabled?: boolean;
  readonly photoSlotCode?: 9381 | 9382 | 9383 | 9384;
  readonly onCaptured: (captured: LiveCameraCaptured) => void;
  readonly testId?: string;
}

export function LiveCameraCapture({
  storeId,
  screenId,
  artifactKindCode,
  label,
  mode = 'photo',
  buttonLabel,
  disabled = false,
  photoSlotCode,
  onCaptured,
  testId,
}: LiveCameraCaptureProps): React.ReactElement {
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const handleClick = async (): Promise<void> => {
    if (busy || disabled) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const file =
        mode === 'video'
          ? await captureLiveCameraVideoViaWebRtc(60)
          : await captureLiveCameraFrameViaWebRtc();
      if (!file) {
        setMsg('Capture cancelled.');
        return;
      }
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId ?? null,
          artifact_kind_code: artifactKindCode,
          capture_source_code: CAPTURE_SOURCE.CAMERA,
          ...(photoSlotCode !== undefined ? { photo_slot_code: photoSlotCode } : {}),
        },
        {},
        { allowOfflineQueue: true, screenId, label },
      );
      const queued = done.queued_offline === true;
      setMsg(queued ? 'Saved offline — will upload when back online.' : 'Captured and uploaded.');
      const duration = mode === 'video' ? await readVideoDurationSec(file) : undefined;
      onCaptured({
        file_id: done.file_id,
        queued_offline: queued,
        ...(duration !== undefined ? { duration_sec: duration } : {}),
      });
    } catch (e) {
      setErr(isApiClientError(e) ? e.message : e instanceof Error ? e.message : 'Camera capture failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span
      data-testid={testId ?? `live-camera-${mode}-${artifactKindCode}`}
      style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px' }}
    >
      <button
        type="button"
        data-camera-only="true"
        disabled={busy || disabled}
        onClick={() => void handleClick()}
        style={{
          padding: '8px 12px',
          borderRadius: 'var(--r-sm, 6px)',
          border: '1px solid var(--border-accent)',
          background: 'var(--surface-accent-soft)',
          cursor: busy || disabled ? 'not-allowed' : 'pointer',
        }}
      >
        {busy ? 'Capturing…' : (buttonLabel ?? (mode === 'video' ? 'Record 60s Walkthrough Video' : LIVE_CAMERA_COPY))}
      </button>
      {msg ? <small role="status">{msg}</small> : null}
      {err ? (
        <small role="alert" style={{ color: 'var(--text-danger, #b00020)' }}>
          {err}
        </small>
      ) : null}
    </span>
  );
}
