import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  acquireCameraGeoOutcome,
  acquireFreshGeoFix,
  buildWatermarkLines,
  clearLastKnownGeoFix,
  evaluateStoreLocation,
  formatIstStamp,
  haversineDistanceMetres,
  isVerifiedCameraFile,
  isWebCameraOnlyArtifact,
  loadLastKnownGeoFix,
  markLiveCameraFile,
  saveLastKnownGeoFix,
  type LiveGeoFix,
} from '../src/lib/camera-stamp.ts';
import { DCLogic, Tc, isCommercialAllowed, redactCommercialString } from '../src/dc-runtime.ts';

class SampleBoard extends DCLogic {
  override renderVals() {
    return {
      answerLead: 'Parkside 2: v3 parsed (₹10,80,000).',
      railGroups: [{ id: 'tasks' }],
      stages: [{ name: 'Build' }],
      rules: [{ k: 'Portal', v: 'No POs' }],
      boqRows: [{ item: 'Demo vitrified tile', qAmt: '₹4,40,000' }],
      uploads: [{ file: 'boq-parkside-v3.xlsx' }],
    };
  }
  exposeVals() {
    return this.vals();
  }
}

describe('camera-stamp & dc-runtime: camera-only + geofence + watermark + DM-W307 + live sanitization', () => {
  const storePin = {
    storeCode: 'BLR-IND-003',
    gpsLatE6: 12_978_400,
    gpsLngE6: 77_640_800,
  };

  it('flags ON LOCATION when photo GPS is within 200m of store pin', () => {
    const geo: LiveGeoFix = {
      lat: 12.97865,
      lng: 77.64095,
      gpsLatE6: 12_978_650,
      gpsLngE6: 77_640_950,
      gpsAccuracyM: 12,
    };
    const dist = haversineDistanceMetres(geo.lat, geo.lng, 12.9784, 77.6408);
    assert.ok(dist < 60);
    const verdict = evaluateStoreLocation(geo, storePin);
    assert.equal(verdict.onLocation, true);
    assert.match(verdict.badgeText, /^ON LOCATION · \d+m from store \(BLR-IND-003\)$/);
  });

  it('flags HEY: THIS WAS NOT CLICKED ON LOCATION when photo GPS is away from store', () => {
    const offSiteGeo: LiveGeoFix = {
      lat: 12.9352,
      lng: 77.6245,
      gpsLatE6: 12_935_200,
      gpsLngE6: 77_624_500,
      gpsAccuracyM: 15,
    };
    const verdict = evaluateStoreLocation(offSiteGeo, storePin);
    assert.equal(verdict.onLocation, false);
    assert.ok((verdict.distanceM ?? 0) > 4000);
    assert.match(
      verdict.badgeText,
      /^HEY: THIS WAS NOT CLICKED ON LOCATION · \d+\.\d{2} km from store \(BLR-IND-003\)$/,
    );

    const lines = buildWatermarkLines({
      loginEmail: 'syn.pm@ops.example.invalid',
      capturedAtUtc: '2026-11-29T10:00:00.000Z',
      geo: offSiteGeo,
      storePin,
      verdict,
    });
    assert.equal(
      lines[0],
      'LOGIN: syn.pm@ops.example.invalid  |  29 Nov 2026 15:30:00 IST  |  CAMERA ONLY',
    );
    assert.equal(lines[1], 'GEO: 12.935200, 77.624500 (±15m)');
    assert.match(lines[2], /HEY: THIS WAS NOT CLICKED ON LOCATION/);
  });

  it('blocks stale gallery files and accepts live camera captures', () => {
    const now = Date.now();
    const galleryFile = new File(['abc'], 'old-whatsapp.jpg', {
      type: 'image/jpeg',
      lastModified: now - 3_600_000,
    });
    assert.equal(isVerifiedCameraFile(galleryFile, now), false);

    const liveFile = markLiveCameraFile(
      new File(['abc'], 'live.jpg', { type: 'image/jpeg', lastModified: now - 3_600_000 }),
    );
    assert.equal(isVerifiedCameraFile(liveFile, now), true);
  });

  it('identifies all Tier 1 + Tier 2 camera-only artifact codes accurately', () => {
    assert.equal(isWebCameraOnlyArtifact(9348), true);
    assert.equal(isWebCameraOnlyArtifact(9326), true);
    assert.equal(isWebCameraOnlyArtifact(9360), true);
    assert.equal(isWebCameraOnlyArtifact(9364, 9381), true);
    assert.equal(isWebCameraOnlyArtifact(9364, 9384), false);
    assert.equal(isWebCameraOnlyArtifact(9321), false);
    assert.equal(formatIstStamp('2026-11-29T00:00:00.000Z'), '29 Nov 2026 05:30:00 IST');
  });

  it('enforces fail-closed DM-W307 commercial redaction including bare lakh/crore shorthand (M1, M2, R8)', () => {
    assert.equal(isCommercialAllowed({}), false);
    assert.equal(isCommercialAllowed({ __commercialAllowed: false }), false);
    assert.equal(isCommercialAllowed({ __commercialAllowed: true }), true);
    assert.equal(redactCommercialString('₹ 5,400 Late fee', false), '— Late fee');
    assert.equal(redactCommercialString('10.8 L approved across 2 stores', false), '— approved across 2 stores');
    assert.equal(redactCommercialString('Cap 12 lakh / 1.25 Cr', false), 'Cap — / —');
    assert.equal(redactCommercialString('Advance ₹ 12.4 L paid via UTR: HDFC009911', false), 'Advance — paid via —');
    assert.equal(redactCommercialString('Quoted Rs. 45,000 / INR 1,20,000', false), 'Quoted — / —');
  });

  it('strips mock demo rows and mock rupee literals on live routes while preserving board chrome (R1)', () => {
    const inst = new SampleBoard({
      commercialAllowed: true,
      live: { __liveRoute: true, storeName: 'Midtown 3' },
    });
    const vals = inst.exposeVals();
    assert.deepEqual(vals['boqRows'], []);
    assert.deepEqual(vals['uploads'], []);
    assert.equal((vals['railGroups'] as unknown[]).length, 1);
    assert.equal((vals['stages'] as unknown[]).length, 1);
    assert.equal((vals['rules'] as unknown[]).length, 1);
    assert.equal(vals['answerLead'], 'Midtown 3: v3 parsed (—).');
    assert.equal(Tc(vals, '₹10,80,000'), '—');
    assert.equal(Tc(vals, '₹12 lakh'), '₹12 lakh');
  });

  it('enforces 3-tier DM-W464 GPS: hard-blocks permission-denied (code=1), uses last-known + signal timestamp on indoor timeout, and burns red unverified banner on deep-basement zero signal', async () => {
    clearLastKnownGeoFix();
    const captureNowMs = Date.parse('2026-11-29T10:00:00.000Z');
    const twelveMinAgoMs = captureNowMs - 12 * 60 * 1000; // 15:18:00 IST

    // Seed ground-floor entrance GPS fix 12 minutes before entering basement
    saveLastKnownGeoFix(
      {
        lat: 12.97852,
        lng: 77.64088,
        gpsLatE6: 12_978_520,
        gpsLngE6: 77_640_880,
        gpsAccuracyM: 14,
      },
      twelveMinAgoMs,
    );

    const cached = loadLastKnownGeoFix(captureNowMs);
    assert.ok(cached);
    assert.equal(cached.source, 'last_known');
    assert.equal(cached.signalAgeSec, 720);
    assert.equal(cached.signalReceivedAtUtc, '2026-11-29T09:48:00.000Z');

    const lastKnownVerdict = evaluateStoreLocation(cached, storePin);
    assert.equal(lastKnownVerdict.onLocation, true);
    assert.match(lastKnownVerdict.badgeText, /^ON LOCATION \(LAST KNOWN 12M AGO\) · \d+m from store \(BLR-IND-003\)$/);

    const lastKnownLines = buildWatermarkLines({
      loginEmail: 'syn.pm@ops.example.invalid',
      capturedAtUtc: '2026-11-29T10:00:00.000Z',
      geo: cached,
      storePin,
      verdict: lastKnownVerdict,
    });
    assert.equal(
      lastKnownLines[1],
      'LAST KNOWN GEO (12m ago @ 29 Nov 2026 15:18:00 IST): 12.978520, 77.640880 (±14m)',
    );
    assert.match(lastKnownLines[2], /^ON LOCATION \(LAST KNOWN 12M AGO\)/);

    // Mock navigator.geolocation for: (a) code=1 PERMISSION_DENIED hard block even with cached fix, (b) code=3 indoor timeout -> Tier 2b cached fix, (c) code=3 with empty cache -> Tier 3 red warning
    const origNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    try {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          geolocation: {
            getCurrentPosition: (_ok: unknown, fail: (err: { code: number; message: string }) => void) => {
              fail({ code: 1, message: 'User denied Geolocation' });
            },
          },
        },
      });
      await assert.rejects(
        () => acquireCameraGeoOutcome(500, captureNowMs),
        /Location Services or browser Location permission is turned off/,
      );

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          geolocation: {
            getCurrentPosition: (_ok: unknown, fail: (err: { code: number; message: string }) => void) => {
              fail({ code: 3, message: 'Timeout expired indoors' });
            },
          },
        },
      });
      const tier2 = await acquireCameraGeoOutcome(500, captureNowMs);
      assert.equal(tier2.gpsSignalUnavailable, false);
      assert.equal(tier2.geo?.source, 'last_known');
      assert.equal(tier2.geo?.signalAgeSec, 720);

      // H1: Store master pin (acquireFreshGeoFix) MUST reject stale last-known fixes!
      await assert.rejects(
        () => acquireFreshGeoFix(500),
        /Live satellite\/Wi-Fi GPS fix required to pin a store master location/,
      );

      // N2: Store master pin MUST reject coarse (> 100m) desktop IP/cell geolocation fixes!
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          geolocation: {
            getCurrentPosition: (ok: (pos: { coords: { latitude: number; longitude: number; accuracy: number }; timestamp: number }) => void) => {
              ok({
                coords: { latitude: 12.9784, longitude: 77.6408, accuracy: 450 },
                timestamp: Date.now(),
              });
            },
          },
        },
      });
      await assert.rejects(
        () => acquireFreshGeoFix(500),
        /too coarse to anchor a 200m store geofence/,
      );

      // Restore indoor timeout mock before Tier 3 test
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          geolocation: {
            getCurrentPosition: (_ok: unknown, fail: (err: { code: number; message: string }) => void) => {
              fail({ code: 3, message: 'Timeout expired indoors' });
            },
          },
        },
      });

      // Clear last-known (e.g. sign-out or deep basement with zero prior fix) -> Tier 3 unverified warning
      clearLastKnownGeoFix();
      const tier3 = await acquireCameraGeoOutcome(500, captureNowMs);
      assert.equal(tier3.gpsSignalUnavailable, true);
      assert.equal(tier3.geo, null);

      const tier3Verdict = evaluateStoreLocation(null, storePin);
      assert.equal(tier3Verdict.onLocation, null);
      assert.equal(tier3Verdict.badgeText, 'HEY: NO GPS SIGNAL — LOCATION UNVERIFIED (BLR-IND-003)');
      const tier3Lines = buildWatermarkLines({
        loginEmail: 'syn.pm@ops.example.invalid',
        capturedAtUtc: '2026-11-29T10:00:00.000Z',
        geo: null,
        storePin,
        verdict: tier3Verdict,
      });
      assert.equal(tier3Lines[1], 'GEO: NO GPS SIGNAL INDOORS (LAST KNOWN: NONE)');
      assert.equal(tier3Lines[2], 'HEY: NO GPS SIGNAL — LOCATION UNVERIFIED (BLR-IND-003)');
    } finally {
      if (origNav) {
        Object.defineProperty(globalThis, 'navigator', origNav);
      }
      clearLastKnownGeoFix();
    }
  });
});
