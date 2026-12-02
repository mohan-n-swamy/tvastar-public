// rigor: small (leaf worker under repo-root .rigor.md)
import { CAPTURE_SOURCE, INDIA_OFFSET_MS } from '@tvastar/core';

/** Tier 1 + Tier 2 camera-only artifact codes (mirrors api/src/storage/file-routes.ts §6.1, DM-W309, DM-W462). */
export const CAMERA_ONLY_ARTIFACT_KINDS: ReadonlySet<number> = new Set([
  9326, 9327, 9332, 9336, 9337, 9338, 9340, 9347, 9348, 9349, 9351, 9352, 9353, 9360, 9361, 9362,
  9363,
]);

export function isWebCameraOnlyArtifact(
  artifactKindCode: number,
  photoSlotCode?: number | null,
): boolean {
  if (CAMERA_ONLY_ARTIFACT_KINDS.has(artifactKindCode)) return true;
  if (
    artifactKindCode === 9364 &&
    (photoSlotCode === 9381 || photoSlotCode === 9382 || photoSlotCode === 9383)
  ) {
    return true;
  }
  return false;
}

export interface LiveGeoFix {
  readonly lat: number;
  readonly lng: number;
  readonly gpsLatE6: number;
  readonly gpsLngE6: number;
  readonly gpsAccuracyM: number;
  readonly source?: 'live' | 'last_known';
  readonly signalReceivedAtUtc?: string;
  readonly signalAgeSec?: number;
}

export interface CameraGeoOutcome {
  readonly geo: LiveGeoFix | null;
  readonly gpsSignalUnavailable: boolean;
}

export interface StoreGeoPin {
  readonly storeCode: string | null;
  readonly gpsLatE6: number | null;
  readonly gpsLngE6: number | null;
}

export interface LocationVerdict {
  readonly hasStorePin: boolean;
  readonly onLocation: boolean | null;
  readonly distanceM: number | null;
  readonly allowedRadiusM: number;
  readonly badgeText: string;
}

export interface PhotoWatermarkMetadata {
  readonly loginEmail: string;
  readonly capturedAtUtc: string;
  readonly geo: LiveGeoFix | null;
  readonly storePin: StoreGeoPin | null;
  readonly verdict: LocationVerdict;
}

export interface QrCameraScanResult {
  readonly qrPayload: string;
  readonly proofPhoto: File;
}

const LIVE_CAMERA_FILES = new WeakSet<File>();
const MAX_OS_CAMERA_AGE_MS = 60_000;
export const DEFAULT_SITE_GEOFENCE_METRES = 200;
export const LAST_KNOWN_GEO_STORAGE_KEY = 'tvastar_last_known_geo_v1';
export const MAX_LAST_KNOWN_GEO_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours (DM-W464)

interface CachedLastKnownGeo {
  readonly lat: number;
  readonly lng: number;
  readonly gpsLatE6: number;
  readonly gpsLngE6: number;
  readonly gpsAccuracyM: number;
  readonly signalReceivedAtMs: number;
}

let inMemoryLastKnownGeo: CachedLastKnownGeo | null = null;

export function saveLastKnownGeoFix(
  fix: Pick<LiveGeoFix, 'lat' | 'lng' | 'gpsLatE6' | 'gpsLngE6' | 'gpsAccuracyM'>,
  signalReceivedAtMs: number = Date.now(),
): void {
  const safeTs = Number.isFinite(signalReceivedAtMs) && signalReceivedAtMs > 0 ? Math.trunc(signalReceivedAtMs) : Date.now();
  const entry: CachedLastKnownGeo = {
    lat: fix.lat,
    lng: fix.lng,
    gpsLatE6: fix.gpsLatE6,
    gpsLngE6: fix.gpsLngE6,
    gpsAccuracyM: fix.gpsAccuracyM,
    signalReceivedAtMs: safeTs,
  };
  inMemoryLastKnownGeo = entry;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(LAST_KNOWN_GEO_STORAGE_KEY, JSON.stringify(entry));
    }
  } catch {
    // ignore private-mode storage restrictions
  }
}

function isValidWgs84Fix(
  lat: unknown,
  lng: unknown,
  acc: unknown,
): boolean {
  return (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    typeof lng === 'number' &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180 &&
    typeof acc === 'number' &&
    Number.isFinite(acc) &&
    acc >= 0 &&
    acc <= 100_000
  );
}

export function clearLastKnownGeoFix(): void {
  inMemoryLastKnownGeo = null;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(LAST_KNOWN_GEO_STORAGE_KEY);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LAST_KNOWN_GEO_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadLastKnownGeoFix(
  nowMs: number = Date.now(),
  maxAgeMs: number = MAX_LAST_KNOWN_GEO_AGE_MS,
): LiveGeoFix | null {
  let candidate: CachedLastKnownGeo | null = inMemoryLastKnownGeo;
  if (!candidate) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(LAST_KNOWN_GEO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<CachedLastKnownGeo>;
          if (
            isValidWgs84Fix(parsed.lat, parsed.lng, parsed.gpsAccuracyM) &&
            typeof parsed.gpsLatE6 === 'number' &&
            Number.isFinite(parsed.gpsLatE6) &&
            typeof parsed.gpsLngE6 === 'number' &&
            Number.isFinite(parsed.gpsLngE6) &&
            typeof parsed.signalReceivedAtMs === 'number' &&
            Number.isFinite(parsed.signalReceivedAtMs) &&
            parsed.signalReceivedAtMs > 0
          ) {
            const lat = parsed.lat as number;
            const lng = parsed.lng as number;
            const acc = Math.max(1, Math.round(parsed.gpsAccuracyM as number));
            candidate = {
              lat,
              lng,
              gpsLatE6: Math.round(lat * 1_000_000),
              gpsLngE6: Math.round(lng * 1_000_000),
              gpsAccuracyM: acc,
              signalReceivedAtMs: Math.trunc(parsed.signalReceivedAtMs),
            };
            inMemoryLastKnownGeo = candidate;
          }
        }
      }
    } catch {
      candidate = null;
    }
  }
  if (
    !candidate ||
    !isValidWgs84Fix(candidate.lat, candidate.lng, candidate.gpsAccuracyM)
  ) {
    return null;
  }
  const ageMs = nowMs - candidate.signalReceivedAtMs;
  if (!Number.isFinite(ageMs) || ageMs < -60_000 || ageMs > maxAgeMs) {
    return null;
  }
  const ageSec = Math.max(0, Math.round(ageMs / 1000));
  return {
    lat: candidate.lat,
    lng: candidate.lng,
    gpsLatE6: candidate.gpsLatE6,
    gpsLngE6: candidate.gpsLngE6,
    gpsAccuracyM: candidate.gpsAccuracyM,
    source: 'last_known',
    signalReceivedAtUtc: new Date(candidate.signalReceivedAtMs).toISOString(),
    signalAgeSec: ageSec,
  };
}

export function formatSignalAgeLabel(ageSec: number): string {
  const safe = Math.max(0, Math.round(ageSec));
  if (safe < 60) return `${safe}s ago`;
  const mins = Math.round(safe / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs}h ago` : `${hrs}h ${rem}m ago`;
}

export function markLiveCameraFile(file: File): File {
  LIVE_CAMERA_FILES.add(file);
  return file;
}

function hasLiveWebRtcCamera(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function'
  );
}

/**
 * Verifies a File came from live camera shutter rather than gallery (DM-W462, H2):
 * - When WebRTC `getUserMedia` is available in the browser, strictly requires `LIVE_CAMERA_FILES.has(file)`
 *   so forged `lastModified` files cannot bypass the live shutter.
 * - Only on restricted webviews without `getUserMedia` does it fall back to fresh OS `<input capture="environment">` age <= 60s.
 */
export function isVerifiedCameraFile(file: File, nowMs: number = Date.now()): boolean {
  if (LIVE_CAMERA_FILES.has(file)) return true;
  if (hasLiveWebRtcCamera()) return false;
  return Math.abs(nowMs - file.lastModified) <= MAX_OS_CAMERA_AGE_MS;
}

/** Shows a visible, accessible alert banner when camera or GPS permission is denied (M5). */
export function showCameraPermissionBanner(message: string): void {
  if (typeof document === 'undefined' || !document.body) return;
  const existing = document.getElementById('tvastar-camera-permission-alert');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'tvastar-camera-permission-alert';
  banner.setAttribute('role', 'alert');
  banner.setAttribute('data-testid', 'camera-permission-alert');
  banner.style.cssText =
    'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:100000;max-width:560px;width:calc(100% - 24px);padding:12px 16px;border-radius:8px;background:#7F1D1D;border:1px solid #EF4444;color:#FFFFFF;font-family:Inter,system-ui,sans-serif;font-size:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.45);';

  const span = document.createElement('span');
  span.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Dismiss';
  closeBtn.style.cssText =
    'padding:6px 10px;border-radius:6px;border:1px solid rgba(255,255,255,0.4);background:transparent;color:#fff;font-size:12px;font-weight:600;cursor:pointer;flex-shrink:0;';
  closeBtn.onclick = () => banner.remove();

  banner.appendChild(span);
  banner.appendChild(closeBtn);
  document.body.appendChild(banner);
}

/** Deterministic Haversine distance in metres between two WGS84 points (Golden Rule A1). */
export function haversineDistanceMetres(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6_371_000;
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Math.round(R * c);
}

export function formatDistanceLabel(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM)}m`;
  return `${(distanceM / 1000).toFixed(2)} km`;
}

/** Deterministic on-location evaluation comparing capture GPS against store pin (A1, DM-W462, DM-W464). */
export function evaluateStoreLocation(
  geo: LiveGeoFix | null,
  storePin: StoreGeoPin | null,
  baseRadiusM: number = DEFAULT_SITE_GEOFENCE_METRES,
): LocationVerdict {
  const storeTag = storePin?.storeCode ? ` (${storePin.storeCode})` : '';
  const hasStorePin = Boolean(
    storePin &&
      storePin.gpsLatE6 !== null &&
      storePin.gpsLngE6 !== null &&
      Number.isFinite(storePin.gpsLatE6) &&
      Number.isFinite(storePin.gpsLngE6),
  );

  if (geo === null) {
    return {
      hasStorePin,
      onLocation: null,
      distanceM: null,
      allowedRadiusM: baseRadiusM,
      badgeText: `HEY: NO GPS SIGNAL — LOCATION UNVERIFIED${storeTag}`,
    };
  }

  const lastKnownTag =
    geo.source === 'last_known'
      ? ` (LAST KNOWN ${formatSignalAgeLabel(geo.signalAgeSec ?? 0).toUpperCase()})`
      : '';

  if (!hasStorePin || !storePin || storePin.gpsLatE6 === null || storePin.gpsLngE6 === null) {
    return {
      hasStorePin: false,
      onLocation: null,
      distanceM: null,
      allowedRadiusM: baseRadiusM,
      badgeText: `GPS RECORDED${lastKnownTag}${storeTag} · STORE PIN NOT SET YET`,
    };
  }

  const storeLat = storePin.gpsLatE6 / 1_000_000;
  const storeLng = storePin.gpsLngE6 / 1_000_000;
  const distanceM = haversineDistanceMetres(geo.lat, geo.lng, storeLat, storeLng);
  const allowedRadiusM = baseRadiusM + Math.min(Math.max(0, geo.gpsAccuracyM), 100);
  const onLocation = distanceM <= allowedRadiusM;
  const distStr = formatDistanceLabel(distanceM);

  return {
    hasStorePin: true,
    onLocation,
    distanceM,
    allowedRadiusM,
    badgeText: onLocation
      ? `ON LOCATION${lastKnownTag} · ${distStr} from store${storeTag}`
      : `HEY: THIS WAS NOT CLICKED ON LOCATION${lastKnownTag} · ${distStr} from store${storeTag}`,
  };
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export function formatIstStamp(utcIso: string): string {
  const parsed = new Date(utcIso);
  if (Number.isNaN(parsed.getTime())) return utcIso;
  const ist = new Date(parsed.getTime() + INDIA_OFFSET_MS);
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const mon = MONTHS[ist.getUTCMonth()] ?? 'Jan';
  const yyyy = ist.getUTCFullYear();
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy} ${hh}:${mm}:${ss} IST`;
}

export function formatIstTimeShort(utcIso: string): string {
  const parsed = new Date(utcIso);
  if (Number.isNaN(parsed.getTime())) return utcIso;
  const ist = new Date(parsed.getTime() + INDIA_OFFSET_MS);
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} IST`;
}

export function buildWatermarkLines(meta: PhotoWatermarkMetadata): readonly [string, string, string] {
  const istLabel = formatIstStamp(meta.capturedAtUtc);
  const line1 = `LOGIN: ${meta.loginEmail}  |  ${istLabel}  |  CAMERA ONLY`;
  if (meta.geo === null) {
    const line2 = 'GEO: NO GPS SIGNAL INDOORS (LAST KNOWN: NONE)';
    return [line1, line2, meta.verdict.badgeText];
  }
  const latStr = meta.geo.lat.toFixed(6);
  const lngStr = meta.geo.lng.toFixed(6);
  const line2 =
    meta.geo.source === 'last_known'
      ? `LAST KNOWN GEO (${formatSignalAgeLabel(meta.geo.signalAgeSec ?? 0)}${
          meta.geo.signalReceivedAtUtc ? ` @ ${formatIstStamp(meta.geo.signalReceivedAtUtc)}` : ''
        }): ${latStr}, ${lngStr} (±${meta.geo.gpsAccuracyM}m)`
      : `GEO: ${latStr}, ${lngStr} (±${meta.geo.gpsAccuracyM}m)`;
  const line3 = meta.verdict.badgeText;
  return [line1, line2, line3];
}

export async function sha256HexOfBlob(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  return hex;
}

function getGeoErrorCode(err: unknown): number {
  return typeof err === 'object' && err !== null && 'code' in err
    ? Number((err as { code?: unknown }).code)
    : 0;
}

function getGeoErrorDetail(err: unknown): string {
  return typeof err === 'object' && err !== null && 'message' in err
    ? String((err as { message?: unknown }).message || 'permission denied')
    : 'permission denied';
}

async function assertGeolocationPermissionNotDenied(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    if (status.state === 'denied') {
      const msg =
        'Location Services or browser Location permission is denied. Turn on Location to click site photos.';
      showCameraPermissionBanner(msg);
      throw new Error(msg);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Location permission is denied')) {
      throw err;
    }
    // Ignore unsupported permissions.query on older webviews
  }
}

function requestBrowserPosition(
  highAccuracy: boolean,
  maxAgeMs: number,
  waitMs: number,
): Promise<{ fix: LiveGeoFix; signalReceivedAtMs: number }> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Math.max(1, Math.round(pos.coords.accuracy || 15));
        if (!isValidWgs84Fix(lat, lng, acc)) {
          reject({ code: 2, message: 'Invalid WGS84 coordinates returned by geolocation' });
          return;
        }
        const now = Date.now();
        const rawTs =
          typeof pos.timestamp === 'number' && Number.isFinite(pos.timestamp) && pos.timestamp > 0
            ? Math.trunc(pos.timestamp)
            : now;
        // Clamp future skew from miscalibrated client OS clocks
        const signalReceivedAtMs = Math.min(rawTs, now);
        resolve({
          fix: {
            lat,
            lng,
            gpsLatE6: Math.round(lat * 1_000_000),
            gpsLngE6: Math.round(lng * 1_000_000),
            gpsAccuracyM: acc,
          },
          signalReceivedAtMs,
        });
      },
      (err) => reject(err),
      {
        enableHighAccuracy: highAccuracy,
        maximumAge: maxAgeMs,
        timeout: waitMs,
      },
    );
  });
}

/**
 * 3-Tier Camera GPS Resolution (DM-W464):
 * - Hard block (`code === 1` PERMISSION_DENIED, `permissions.query === 'denied'`, or geolocation API missing): red alert + throw.
 * - Tier 1 (Live GPS): fresh high-accuracy fix (`maximumAge: 0`); caches into `tvastar_last_known_geo_v1`.
 * - Tier 2 (Last-known GPS + signal timestamp): on indoor timeout/unavailable (`code === 2 || code === 3`), checks OS cached location (`<= 2h`) or `tvastar_last_known_geo_v1` (`<= 2h`) and stamps exact signal age + IST date/time.
 * - Tier 3 (Deep basement, permission not denied, zero live & zero last-known fix): returns `{ geo: null, gpsSignalUnavailable: true }` so photo proceeds with burnt-in red `HEY: NO GPS SIGNAL — LOCATION UNVERIFIED`.
 */
export async function acquireCameraGeoOutcome(
  timeoutMs: number = 8_000,
  referenceNowMs?: number,
): Promise<CameraGeoOutcome> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const msg = 'Browser geolocation is unavailable. Allow Location access to click site photos.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  try {
    const { fix, signalReceivedAtMs } = await requestBrowserPosition(true, 0, timeoutMs);
    const evalNow = referenceNowMs ?? Date.now();
    const ageMs = Math.max(0, evalNow - signalReceivedAtMs);
    if (ageMs <= MAX_LAST_KNOWN_GEO_AGE_MS) {
      saveLastKnownGeoFix(fix, signalReceivedAtMs);
      const ageSec = Math.round(ageMs / 1000);
      return {
        geo: {
          ...fix,
          source: ageSec > 90 ? 'last_known' : 'live',
          signalReceivedAtUtc: new Date(signalReceivedAtMs).toISOString(),
          signalAgeSec: ageSec,
        },
        gpsSignalUnavailable: false,
      };
    }
  } catch (firstErr) {
    const code = getGeoErrorCode(firstErr);
    if (code !== 2 && code !== 3) {
      const detail = getGeoErrorDetail(firstErr);
      const msg = `Location Services or browser Location permission is turned off (${detail}). Turn on Location to click site photos.`;
      showCameraPermissionBanner(msg);
      throw new Error(msg);
    }
  }

  // Verify browser Location permission was not explicitly denied (M8)
  await assertGeolocationPermissionNotDenied();

  // Tier 2a: Query OS/browser cached fix (<= 2h old) with its original signal timestamp
  try {
    const osCached = await requestBrowserPosition(false, MAX_LAST_KNOWN_GEO_AGE_MS, 3_500);
    const evalNow = referenceNowMs ?? Date.now();
    const ageMs = Math.max(0, evalNow - osCached.signalReceivedAtMs);
    if (ageMs <= MAX_LAST_KNOWN_GEO_AGE_MS) {
      saveLastKnownGeoFix(osCached.fix, osCached.signalReceivedAtMs);
      const ageSec = Math.round(ageMs / 1000);
      return {
        geo: {
          ...osCached.fix,
          source: ageSec <= 30 ? 'live' : 'last_known',
          signalReceivedAtUtc: new Date(osCached.signalReceivedAtMs).toISOString(),
          signalAgeSec: ageSec,
        },
        gpsSignalUnavailable: false,
      };
    }
  } catch (secondErr) {
    if (getGeoErrorCode(secondErr) === 1) {
      const detail = getGeoErrorDetail(secondErr);
      const msg = `Location Services or browser Location permission is turned off (${detail}). Turn on Location to click site photos.`;
      showCameraPermissionBanner(msg);
      throw new Error(msg);
    }
  }

  // Tier 2b: Fall back to Tvastar session's last-known GPS fix (captured at ground-floor entrance <= 2h ago)
  const evalNow = referenceNowMs ?? Date.now();
  const cached = loadLastKnownGeoFix(evalNow, MAX_LAST_KNOWN_GEO_AGE_MS);
  if (cached) {
    return {
      geo: cached,
      gpsSignalUnavailable: false,
    };
  }

  // Tier 3: Permission is not denied, and deep basement has zero live and zero last-known signal
  return {
    geo: null,
    gpsSignalUnavailable: true,
  };
}

/**
 * Strict LIVE-ONLY GPS acquisition for pinning a store's master coordinates on Store detail (`PATCH /stores/:id/location`, H1 + N2).
 * Never accepts stale `last_known` fixes (> 60s old) or coarse IP/cell fixes (> 100m accuracy) as a store's permanent 200m geofence anchor!
 */
export const MAX_STORE_PIN_ACCURACY_M = 100;

export async function acquireFreshGeoFix(timeoutMs: number = 10_000): Promise<LiveGeoFix> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const msg = 'Browser geolocation is unavailable. Allow Location access to tag store GPS.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }
  try {
    const { fix, signalReceivedAtMs } = await requestBrowserPosition(true, 0, timeoutMs);
    const ageSec = Math.max(0, Math.round((Date.now() - signalReceivedAtMs) / 1000));
    if (ageSec > 60) {
      throw { code: 3, message: `Fix is ${ageSec}s old` };
    }
    if (fix.gpsAccuracyM > MAX_STORE_PIN_ACCURACY_M) {
      throw {
        code: 2,
        tooCoarseAccuracyM: fix.gpsAccuracyM,
        message: `GPS accuracy ±${fix.gpsAccuracyM}m is too coarse (requires <= ${MAX_STORE_PIN_ACCURACY_M}m)`,
      };
    }
    saveLastKnownGeoFix(fix, signalReceivedAtMs);
    return {
      ...fix,
      source: 'live',
      signalReceivedAtUtc: new Date(signalReceivedAtMs).toISOString(),
      signalAgeSec: ageSec,
    };
  } catch (err) {
    if (getGeoErrorCode(err) === 1) {
      const detail = getGeoErrorDetail(err);
      const msg = `Location Services or browser Location permission is turned off (${detail}). Turn on Location to tag store GPS.`;
      showCameraPermissionBanner(msg);
      throw new Error(msg);
    }
    await assertGeolocationPermissionNotDenied();
    const coarseAcc =
      typeof err === 'object' && err !== null && 'tooCoarseAccuracyM' in err
        ? Number((err as { tooCoarseAccuracyM: unknown }).tooCoarseAccuracyM)
        : null;
    const msg =
      coarseAcc !== null && Number.isFinite(coarseAcc)
        ? `Current location accuracy (±${coarseAcc}m) is too coarse to anchor a 200m store geofence (requires <= ${MAX_STORE_PIN_ACCURACY_M}m). Step outside briefly for satellite GPS, or paste the Google Maps pin link / lat, lng coordinates.`
        : 'Live satellite/Wi-Fi GPS fix required to pin a store master location (stale cached fixes are rejected). Step outside briefly to tag live store GPS, or paste the Google Maps pin link / lat, lng coordinates.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }
}

async function decodeImageBitmapOrElement(file: Blob): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return {
      source: bmp,
      width: bmp.width,
      height: bmp.height,
      cleanup: () => bmp.close(),
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode captured photo for stamping.'));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/**
 * Burns login email, server-synced IST timestamp, GPS lat/long, and deterministic
 * ON LOCATION / NOT CLICKED ON LOCATION banner directly onto the JPEG pixels (DM-W462).
 */
export async function burnEvidenceWatermarkOntoImage(
  file: File,
  meta: PhotoWatermarkMetadata,
  maxLongEdgePx: number = 2048,
): Promise<File> {
  const decoded = await decodeImageBitmapOrElement(file);
  try {
    const scale = Math.min(1, maxLongEdgePx / Math.max(decoded.width, decoded.height, 1));
    const width = Math.max(320, Math.round(decoded.width * scale));
    const height = Math.max(240, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable for photo stamping.');
    }

    ctx.drawImage(decoded.source, 0, 0, width, height);

    const fontPx = Math.max(13, Math.min(26, Math.round(width * 0.022)));
    const lineGap = Math.round(fontPx * 1.38);
    const padX = Math.round(fontPx * 0.9);
    const padY = Math.round(fontPx * 0.65);
    const stripHeight = padY * 2 + lineGap * 3;
    const stripTop = height - stripHeight;

    ctx.fillStyle = 'rgba(12, 14, 18, 0.82)';
    ctx.fillRect(0, stripTop, width, stripHeight);

    const [line1, line2, line3] = buildWatermarkLines(meta);
    ctx.font = `600 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line1, padX, stripTop + padY, width - padX * 2);

    ctx.fillStyle = meta.geo === null ? '#FCA5A5' : '#E2E8F0';
    ctx.fillText(line2, padX, stripTop + padY + lineGap, width - padX * 2);

    const pillTop = stripTop + padY + lineGap * 2 - 2;
    const pillHeight = Math.round(fontPx * 1.32);
    const isDangerPill = meta.verdict.onLocation === false || meta.geo === null;
    const isOnSite = meta.verdict.onLocation === true;
    const isStaleLastKnown =
      isOnSite && meta.geo?.source === 'last_known' && (meta.geo.signalAgeSec ?? 0) > 900;
    ctx.fillStyle = isDangerPill
      ? '#B91C1C'
      : isStaleLastKnown
        ? '#B45309'
        : isOnSite
          ? '#15803D'
          : '#334155';
    const textMetrics = ctx.measureText(` ${line3} `);
    const pillWidth = Math.min(width - padX * 2, Math.ceil(textMetrics.width) + padX);
    ctx.fillRect(padX, pillTop, pillWidth, pillHeight);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(` ${line3}`, padX + Math.round(padX * 0.35), pillTop + 2, pillWidth - padX * 0.7);

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode stamped JPEG photo.'))),
        'image/jpeg',
        0.9,
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'site-capture';
    const stampedFile = new File([jpegBlob], `${baseName}-stamped.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    return markLiveCameraFile(stampedFile);
  } finally {
    decoded.cleanup();
  }
}

/**
 * Opens an in-page WebRTC rear-camera shutter modal (getUserMedia, zero gallery picker).
 * Returns null if cancelled by the user.
 */
export async function captureLiveCameraFrameViaWebRtc(): Promise<File | null> {
  if (
    typeof document === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    const msg = 'Live camera access requires HTTPS and camera permission.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1440 },
      },
      audio: false,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'permission denied';
    const msg = `Camera permission is required to click site photos (${detail}). Gallery uploads are disabled.`;
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  return new Promise<File | null>((resolve, reject) => {
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Live site camera');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(10,12,16,0.96);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px;color:#fff;font-family:Inter,system-ui,sans-serif;';

    const header = document.createElement('div');
    header.style.cssText =
      'width:100%;max-width:720px;display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:600;';
    const title = document.createElement('span');
    title.textContent = 'Live Camera Only (Gallery Disabled · GPS + Login + Time Stamped)';
    header.appendChild(title);

    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true');
    video.muted = true;
    video.autoplay = true;
    video.srcObject = stream;
    video.style.cssText =
      'width:100%;max-width:720px;max-height:72vh;border-radius:12px;background:#000;object-fit:contain;';

    const controls = document.createElement('div');
    controls.style.cssText =
      'width:100%;max-width:720px;display:flex;gap:12px;justify-content:center;padding-bottom:12px;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText =
      'padding:12px 20px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:transparent;color:#fff;font-size:15px;font-weight:600;cursor:pointer;';

    const shutterBtn = document.createElement('button');
    shutterBtn.type = 'button';
    shutterBtn.textContent = 'Click Photo';
    shutterBtn.style.cssText =
      'padding:12px 28px;border-radius:8px;border:none;background:#EA580C;color:#fff;font-size:15px;font-weight:700;cursor:pointer;';

    const cleanup = (): void => {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      overlay.remove();
    };

    cancelBtn.onclick = () => {
      cleanup();
      resolve(null);
    };

    shutterBtn.onclick = () => {
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 960;
      const c = document.createElement('canvas');
      c.width = vw;
      c.height = vh;
      const ctx = c.getContext('2d');
      if (!ctx) {
        cleanup();
        reject(new Error('Unable to capture frame from live camera.'));
        return;
      }
      ctx.drawImage(video, 0, 0, vw, vh);
      c.toBlob(
        (blob) => {
          cleanup();
          if (!blob) {
            reject(new Error('Camera shutter produced an empty frame.'));
            return;
          }
          const rawFile = markLiveCameraFile(
            new File([blob], `camera-${Date.now()}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            }),
          );
          resolve(rawFile);
        },
        'image/jpeg',
        0.92,
      );
    };

    controls.appendChild(cancelBtn);
    controls.appendChild(shutterBtn);
    overlay.appendChild(header);
    overlay.appendChild(video);
    overlay.appendChild(controls);
    document.body.appendChild(overlay);
    void video.play().catch(() => undefined);
  });
}

/**
 * Opens an in-page WebRTC rear-camera video recorder (`MediaRecorder`, capped at `maxSeconds`, default 60s)
 * for Ch 5.3 Guided Walkthrough (`9326`, DM-W461, DM-W462). Zero gallery picker.
 */
export async function captureLiveCameraVideoViaWebRtc(maxSeconds: number = 60): Promise<File | null> {
  if (
    typeof document === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    const msg = 'Live walkthrough video recording requires browser camera permission and MediaRecorder support.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'permission denied';
    const msg = `Camera permission is required to record walkthrough video (${detail}).`;
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  const preferredMime =
    MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

  return new Promise<File | null>((resolve, reject) => {
    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder | null = null;
    let timerId: ReturnType<typeof setInterval> | null = null;
    let elapsedSec = 0;
    let cancelled = false;

    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Live walkthrough video camera');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(10,12,16,0.96);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px;color:#fff;font-family:Inter,system-ui,sans-serif;';

    const header = document.createElement('div');
    header.style.cssText =
      'width:100%;max-width:720px;display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:600;';
    const title = document.createElement('span');
    title.textContent = `Guided Walkthrough Video (Max ${maxSeconds}s · Live Camera Only)`;
    const timerSpan = document.createElement('span');
    timerSpan.textContent = `00s / ${maxSeconds}s`;
    header.appendChild(title);
    header.appendChild(timerSpan);

    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true');
    video.muted = true;
    video.autoplay = true;
    video.srcObject = stream;
    video.style.cssText =
      'width:100%;max-width:720px;max-height:70vh;border-radius:12px;background:#000;object-fit:contain;';

    const controls = document.createElement('div');
    controls.style.cssText =
      'width:100%;max-width:720px;display:flex;gap:12px;justify-content:center;padding-bottom:12px;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText =
      'padding:12px 20px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:transparent;color:#fff;font-size:15px;font-weight:600;cursor:pointer;';

    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.textContent = 'Start Recording';
    recBtn.style.cssText =
      'padding:12px 28px;border-radius:8px;border:none;background:#DC2626;color:#fff;font-size:15px;font-weight:700;cursor:pointer;';

    const cleanup = (): void => {
      if (timerId !== null) clearInterval(timerId);
      for (const track of stream.getTracks()) {
        track.stop();
      }
      overlay.remove();
    };

    cancelBtn.onclick = () => {
      cancelled = true;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanup();
      resolve(null);
    };

    recBtn.onclick = () => {
      if (!recorder) {
        try {
          recorder = new MediaRecorder(stream, { mimeType: preferredMime });
        } catch {
          recorder = new MediaRecorder(stream);
        }
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = () => {
          cleanup();
          reject(new Error('Walkthrough video recording failed.'));
        };
        recorder.onstop = () => {
          cleanup();
          if (cancelled) return;
          const cleanMime = (recorder?.mimeType || preferredMime).split(';')[0] || 'video/webm';
          const ext = cleanMime.includes('mp4') ? 'mp4' : 'webm';
          const blob = new Blob(chunks, { type: cleanMime });
          const file = markLiveCameraFile(
            new File([blob], `walkthrough-${Date.now()}.${ext}`, {
              type: cleanMime,
              lastModified: Date.now(),
            }),
          );
          resolve(file);
        };
        recorder.start(250);
        recBtn.textContent = 'Stop & Save Video';
        recBtn.style.background = '#16A34A';
        timerId = setInterval(() => {
          elapsedSec += 1;
          timerSpan.textContent = `${String(elapsedSec).padStart(2, '0')}s / ${maxSeconds}s`;
          if (elapsedSec >= maxSeconds && recorder && recorder.state === 'recording') {
            recorder.stop();
          }
        }, 1000);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    };

    controls.appendChild(cancelBtn);
    controls.appendChild(recBtn);
    overlay.appendChild(header);
    overlay.appendChild(video);
    overlay.appendChild(controls);
    document.body.appendChild(overlay);
    void video.play().catch(() => undefined);
  });
}

/**
 * Opens live rear camera to scan a Ch 6 asset QR tag (`BarcodeDetector` auto-detect + live frame capture,
 * with inline tag code confirmation when `BarcodeDetector` is unavailable on desktop/iOS Safari) (`9360`).
 */
export async function scanQrTagViaWebRtc(expectedAssetCode?: string): Promise<QrCameraScanResult | null> {
  if (
    typeof document === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    const msg = 'Live camera access is required to verify physical QR asset tags.';
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 960 },
      },
      audio: false,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'permission denied';
    const msg = `Camera permission is required for physical QR asset verification (${detail}).`;
    showCameraPermissionBanner(msg);
    throw new Error(msg);
  }

  return new Promise<QrCameraScanResult | null>((resolve, reject) => {
    let scanTimer: ReturnType<typeof setInterval> | null = null;

    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Live QR asset scanner');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(10,12,16,0.96);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px;color:#fff;font-family:Inter,system-ui,sans-serif;gap:12px;';

    const header = document.createElement('div');
    header.style.cssText =
      'width:100%;max-width:720px;display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:600;';
    header.textContent = 'Scan Asset QR Tag (Live Camera + Stamped Sighting Photo)';

    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true');
    video.muted = true;
    video.autoplay = true;
    video.srcObject = stream;
    video.style.cssText =
      'width:100%;max-width:640px;max-height:58vh;border-radius:12px;background:#000;object-fit:contain;border:2px solid #EA580C;';

    const codeRow = document.createElement('div');
    codeRow.style.cssText =
      'width:100%;max-width:640px;display:flex;flex-direction:column;gap:6px;';
    const codeLabel = document.createElement('label');
    codeLabel.textContent = 'Detected / Printed Asset Tag Code on Sticker';
    codeLabel.style.cssText = 'font-size:13px;color:#CBD5E1;';
    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.placeholder = expectedAssetCode || 'Point camera at QR sticker or enter printed tag ID';
    if (expectedAssetCode) codeInput.value = expectedAssetCode;
    codeInput.style.cssText =
      'padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.3);background:#1E293B;color:#fff;font-size:15px;';
    codeLabel.appendChild(codeInput);
    codeRow.appendChild(codeLabel);

    const controls = document.createElement('div');
    controls.style.cssText =
      'width:100%;max-width:640px;display:flex;gap:12px;justify-content:center;padding-bottom:8px;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText =
      'padding:12px 20px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:transparent;color:#fff;font-size:15px;font-weight:600;cursor:pointer;';

    const captureBtn = document.createElement('button');
    captureBtn.type = 'button';
    captureBtn.textContent = 'Capture Tag & Verify';
    captureBtn.style.cssText =
      'padding:12px 24px;border-radius:8px;border:none;background:#EA580C;color:#fff;font-size:15px;font-weight:700;cursor:pointer;';

    const cleanup = (): void => {
      if (scanTimer !== null) clearInterval(scanTimer);
      for (const track of stream.getTracks()) {
        track.stop();
      }
      overlay.remove();
    };

    const snapFrameAndResolve = (payload: string): void => {
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 960;
      const c = document.createElement('canvas');
      c.width = vw;
      c.height = vh;
      const ctx = c.getContext('2d');
      if (!ctx) {
        cleanup();
        reject(new Error('Unable to capture QR verification photo frame.'));
        return;
      }
      ctx.drawImage(video, 0, 0, vw, vh);
      c.toBlob(
        (blob) => {
          cleanup();
          if (!blob) {
            reject(new Error('QR camera frame was empty.'));
            return;
          }
          const proofPhoto = markLiveCameraFile(
            new File([blob], `qr-scan-${Date.now()}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            }),
          );
          resolve({ qrPayload: payload.trim(), proofPhoto });
        },
        'image/jpeg',
        0.9,
      );
    };

    cancelBtn.onclick = () => {
      cleanup();
      resolve(null);
    };

    captureBtn.onclick = () => {
      const val = codeInput.value.trim();
      if (!val) {
        codeInput.focus();
        return;
      }
      snapFrameAndResolve(val);
    };

    // Auto-detect QR codes when browser supports BarcodeDetector API
    const BarcodeDetectorCtor = (
      globalThis as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
      }
    ).BarcodeDetector;
    if (typeof BarcodeDetectorCtor === 'function') {
      try {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        scanTimer = setInterval(() => {
          if (video.readyState < 2) return;
          void detector
            .detect(video)
            .then((codes) => {
              const raw = codes[0]?.rawValue?.trim();
              if (raw) {
                codeInput.value = raw;
                snapFrameAndResolve(raw);
              }
            })
            .catch(() => undefined);
        }, 400);
      } catch {
        // BarcodeDetector unavailable for qr_code; manual sticker code + live photo still works
      }
    }

    controls.appendChild(cancelBtn);
    controls.appendChild(captureBtn);
    overlay.appendChild(header);
    overlay.appendChild(video);
    overlay.appendChild(codeRow);
    overlay.appendChild(controls);
    document.body.appendChild(overlay);
    void video.play().catch(() => undefined);
  });
}

function isImageOnlyFileInput(el: HTMLInputElement): boolean {
  if (el.type !== 'file') return false;
  if (el.dataset['allowGallery'] === 'true') return false;
  if (el.dataset['cameraOnly'] === 'true') return true;
  const accept = (el.getAttribute('accept') ?? '').toLowerCase().trim();
  if (!accept) return false;
  // Document uploaders include pdf, csv, excel, spreadsheet, zip, acad — keep native file picker for those.
  if (
    accept.includes('pdf') ||
    accept.includes('csv') ||
    accept.includes('excel') ||
    accept.includes('spreadsheet') ||
    accept.includes('sheet') ||
    accept.includes('zip') ||
    accept.includes('acad') ||
    accept.includes('postscript')
  ) {
    return false;
  }
  return accept.includes('image/');
}

let interceptorInstalled = false;

/**
 * Enforces camera-only capture across image file inputs in @tvastar/web (DM-W462):
 * 1. Sets capture="environment" on image-only inputs as an OS-level hint.
 * 2. When WebRTC getUserMedia is available, intercepts clicks on image-only inputs and
 *    opens the live rear-camera shutter modal (zero gallery picker), surfacing a clear
 *    alert banner if camera permission is denied (M5).
 */
export function installCameraOnlyInputInterceptor(): void {
  if (interceptorInstalled || typeof document === 'undefined') return;
  interceptorInstalled = true;

  // Passive GPS warm-up when Location permission is already granted so ground-floor signal + timestamp
  // are cached in tvastar_last_known_geo_v1 BEFORE the user walks down into a basement (DM-W464).
  if (typeof navigator !== 'undefined' && navigator.geolocation && navigator.permissions?.query) {
    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') {
          void requestBrowserPosition(true, 60_000, 6_000)
            .then(({ fix, signalReceivedAtMs }) => saveLastKnownGeoFix(fix, signalReceivedAtMs))
            .catch(() => undefined);
        }
      })
      .catch(() => undefined);
  }

  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (!isImageOnlyFileInput(target)) return;
      target.setAttribute('capture', 'environment');

      if (!navigator.mediaDevices?.getUserMedia) {
        return;
      }

      ev.preventDefault();
      ev.stopPropagation();

      void captureLiveCameraFrameViaWebRtc()
        .then((captured) => {
          if (!captured) return;
          const dt = new DataTransfer();
          dt.items.add(captured);
          target.files = dt.files;
          target.dispatchEvent(new Event('change', { bubbles: true }));
        })
        .catch((err: unknown) => {
          const msg =
            err instanceof Error
              ? err.message
              : 'Camera permission is required to capture site photos.';
          showCameraPermissionBanner(msg);
        });
    },
    true,
  );
}
