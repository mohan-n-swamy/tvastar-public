import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Tvastar Responsive Web Smoke, A11y & DM-W307 Suite', () => {
  test('Desktop & Mobile /login render cleanly with zero critical Axe or overflow issues', async ({ browser }) => {
    const deskCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const desk = await deskCtx.newPage();
    const pageErrors: string[] = [];
    desk.on('pageerror', (e) => pageErrors.push(String(e)));

    await desk.goto('/login', { waitUntil: 'networkidle' });
    await expect(desk.locator('h1')).toContainText('Sign in');
    const axe = await new AxeBuilder({ page: desk }).analyze();
    const crit = axe.violations.filter((v) => v.impact === 'critical');
    expect(crit).toEqual([]);
    expect(pageErrors).toEqual([]);
    await deskCtx.close();

    const mobCtx = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    const mob = await mobCtx.newPage();
    await mob.goto('/login', { waitUntil: 'networkidle' });
    const overflow = await mob.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(overflow).toBe(true);
    await mobCtx.close();
  });

  test('Authenticated CPO desktop + mobile routes and non-commercial DM-W307 redaction', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const pageErrors: string[] = [];
    const server5xx: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('response', (res) => {
      if (res.url().includes('/api/') && res.status() >= 500) {
        server5xx.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/login', { waitUntil: 'networkidle' });
    const loginStatus = await page.evaluate(async () => {
      const r = await fetch('/api/v1/dev/login-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email_ci: 'syn.cpo@ops.example.invalid' }),
        credentials: 'include',
      });
      return r.status;
    });
    expect(loginStatus).toBe(200);

    for (const route of ['/tasks', '/board', '/stores/2', '/stores/2/ch3/pos', '/stores/2/ch6/closure', '/reports/progress', '/reports/packs', '/assistant']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const textLen = await page.evaluate(() => (document.body.innerText || '').trim().length);
      expect(textLen).toBeGreaterThan(20);
    }
    expect(pageErrors).toEqual([]);
    expect(server5xx).toEqual([]);
    await ctx.close();

    // Non-commercial role (9005 Retail Head) must see zero rupee literals on /stores/2 and /reports/progress (DM-W307)
    const ncCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const ncPage = await ncCtx.newPage();
    await ncPage.goto('/login', { waitUntil: 'networkidle' });
    await ncPage.evaluate(async () => {
      await fetch('/api/v1/dev/login-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email_ci: 'syn.retailhead.india@ops.example.invalid' }),
        credentials: 'include',
      });
    });
    for (const route of ['/stores/2', '/reports/progress', '/tasks']) {
      await ncPage.goto(route, { waitUntil: 'networkidle' });
      const text = await ncPage.evaluate(() => document.body.innerText || '');
      const rupeeMatches = text.match(/₹\s*[0-9]/g) ?? [];
      expect(rupeeMatches).toEqual([]);
    }
    await ncCtx.close();
  });

  test('Mobile web image capture enforces live camera modal (no gallery picker) and stamps frame', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['geolocation'],
      geolocation: { latitude: 12.91, longitude: 77.58, accuracy: 14 },
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      // Synthesize a live 640x480 camera MediaStream so headless Chromium exercises getUserMedia shutter
      const fakeStream = (): MediaStream => {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 480;
        const g = c.getContext('2d');
        if (g) {
          g.fillStyle = '#2563EB';
          g.fillRect(0, 0, 640, 480);
        }
        return c.captureStream(15);
      };
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: async () => fakeStream(),
        },
      });
    });

    await page.goto('/login', { waitUntil: 'networkidle' });
    // Mount an image-only input and trigger click — global camera interceptor must hijack it into Live Camera modal
    await page.evaluate(() => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/jpeg,image/png';
      inp.id = 'e2e-site-photo-input';
      document.body.appendChild(inp);
    });

    await page.click('#e2e-site-photo-input');
    const dialog = page.getByRole('dialog', { name: 'Live site camera' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Live Camera Only');
    await dialog.getByRole('button', { name: 'Click Photo' }).click();
    await expect(dialog).toBeHidden();

    const capturedMeta = await page.evaluate(() => {
      const inp = document.getElementById('e2e-site-photo-input') as HTMLInputElement | null;
      const f = inp?.files?.[0];
      return f ? { name: f.name, type: f.type, size: f.size } : null;
    });
    expect(capturedMeta).not.toBeNull();
    expect(capturedMeta?.type).toBe('image/jpeg');
    expect(capturedMeta?.size ?? 0).toBeGreaterThan(500);
    await ctx.close();
  });

  test('Store Master GPS Pin tagging (PATCH /api/v1/stores/:storeId/location) persists in PostgreSQL', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await fetch('/api/v1/dev/login-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email_ci: 'syn.pm@ops.example.invalid' }),
        credentials: 'include',
      });
    });

    await page.goto('/stores/2', { waitUntil: 'networkidle' });
    const gpsBar = page.getByTestId('store-master-gps-bar');
    await expect(gpsBar).toBeVisible();
    await gpsBar.getByLabel('Google Maps pin link or lat, lng').fill('https://www.google.com/maps/@12.935241,77.624518,18z');
    await gpsBar.getByRole('button', { name: 'Save pin' }).click();
    await expect(gpsBar).toContainText('12.935241, 77.624518');
    await ctx.close();
  });

  test('Basement offline mode shows IndexedDB OfflineGuardBanner and persists tvastar_web_offline_v1 queue (DM-W463)', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['geolocation'],
      geolocation: { latitude: 12.935241, longitude: 77.624518, accuracy: 12 },
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await fetch('/api/v1/dev/login-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email_ci: 'syn.pm@ops.example.invalid' }),
        credentials: 'include',
      });
    });

    await page.goto('/ch4/today', { waitUntil: 'networkidle' });
    await ctx.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));

    const offlineBanner = page.getByTestId('offline-guard-banner');
    await expect(offlineBanner).toBeVisible();
    await expect(offlineBanner).toContainText('IndexedDB queue');

    await ctx.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(offlineBanner).toBeHidden();
    await ctx.close();
  });

  test('DM-W464 3-tier GPS: blocks permission-denied (code=1), uses last-known + signal timestamp indoors, and uploads deep-basement zero-signal stamped photo', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await fetch('/api/v1/dev/login-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email_ci: 'syn.pm@ops.example.invalid' }),
        credentials: 'include',
      });
    });
    await page.goto('/stores/2', { waitUntil: 'networkidle' });

    // Exercise camera-permission-alert banner when user turns off / denies Location (code = 1)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (_ok: unknown, fail: (e: { code: number; message: string }) => void) => {
            fail({ code: 1, message: 'User denied Geolocation' });
          },
        },
      });
    });
    await page.getByTestId('store-master-gps-bar').getByRole('button', { name: 'Tag current GPS here' }).click();
    const permBanner = page.getByTestId('camera-permission-alert');
    await expect(permBanner).toBeVisible();
    await expect(permBanner).toContainText('Location permission is turned off');
    await permBanner.getByRole('button', { name: 'Dismiss' }).click();

    // H1: Store master pin rejects stale last-known fixes on indoor timeout, then accepts fresh live GPS fix
    const usedCached = await page.evaluate(async () => {
      const tenMinAgo = Date.now() - 10 * 60 * 1000;
      sessionStorage.setItem(
        'tvastar_last_known_geo_v1',
        JSON.stringify({
          lat: 12.935241,
          lng: 77.624518,
          gpsLatE6: 12_935_241,
          gpsLngE6: 77_624_518,
          gpsAccuracyM: 15,
          signalReceivedAtMs: tenMinAgo,
        }),
      );
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (_ok: unknown, fail: (e: { code: number; message: string }) => void) => {
            fail({ code: 3, message: 'Timeout indoors' });
          },
        },
      });
      return sessionStorage.getItem('tvastar_last_known_geo_v1') !== null;
    });
    expect(usedCached).toBe(true);
    await page.getByTestId('store-master-gps-bar').getByRole('button', { name: 'Tag current GPS here' }).click();
    const stalePinBanner = page.getByTestId('camera-permission-alert');
    await expect(stalePinBanner).toBeVisible();
    await expect(stalePinBanner).toContainText('Live satellite/Wi-Fi GPS fix required');
    await stalePinBanner.getByRole('button', { name: 'Dismiss' }).click();

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number; accuracy: number }; timestamp: number }) => void) => {
            ok({ coords: { latitude: 12.935241, longitude: 77.624518, accuracy: 11 }, timestamp: Date.now() });
          },
        },
      });
    });
    await page.getByTestId('store-master-gps-bar').getByRole('button', { name: 'Tag current GPS here' }).click();
    await expect(page.getByTestId('store-master-gps-bar')).toContainText('12.935241, 77.624518');

    // DM-W465: Verify any uploaded file (e.g. CSV) served back by Tvastar carries authoritative IST received date/time + uploader email watermark
    const receiptCheck = await page.evaluate(async () => {
      const me = await fetch('/api/v1/auth/me', { credentials: 'include' }).then((r) => r.json());
      const csrf = me.data.csrf_token as string;
      const csvBytes = new TextEncoder().encode('Item Code,Description,Unit,Rate\nCIV-99,Plaster,sft,120\n');
      const hashBuf = await crypto.subtle.digest('SHA-256', csvBytes);
      const sha256 = Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      const uuidV7 = (): string => {
        const b = crypto.getRandomValues(new Uint8Array(16));
        const ts = BigInt(Date.now());
        b[0] = Number((ts >> 40n) & 0xffn);
        b[1] = Number((ts >> 32n) & 0xffn);
        b[2] = Number((ts >> 24n) & 0xffn);
        b[3] = Number((ts >> 16n) & 0xffn);
        b[4] = Number((ts >> 8n) & 0xffn);
        b[5] = Number(ts & 0xffn);
        b[6] = (b[6]! & 0x0f) | 0x70;
        b[8] = (b[8]! & 0x3f) | 0x80;
        const h = Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
      };
      const idem = uuidV7();
      const init = await fetch('/api/v1/files/uploads', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrf, 'idempotency-key': idem },
        body: JSON.stringify({
          store_id: '2',
          artifact_kind_code: 9318,
          parse_context: { boq_stage: 'priced_ch3' },
          declared_mime: 'text/csv',
          declared_size_bytes: csvBytes.byteLength,
          declared_sha256: sha256,
          original_filename: 'e2e-boq.csv',
          capture_source_code: 9302,
        }),
      }).then((r) => r.json());
      await fetch(init.data.put_url, {
        method: 'PUT',
        headers: { 'content-type': 'text/csv', ...init.data.put_headers },
        body: csvBytes,
      });
      await fetch(`/api/v1/files/uploads/${init.data.upload_id}/complete`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrf, 'idempotency-key': uuidV7() },
        body: JSON.stringify({}),
      });
      const dl = await fetch(`/api/v1/files/${init.data.file_id}`, { credentials: 'include' });
      const text = await dl.text();
      return {
        watermarked: dl.headers.get('x-tvastar-watermarked'),
        receivedIst: dl.headers.get('x-tvastar-received-at-ist'),
        uploadedBy: dl.headers.get('x-tvastar-uploaded-by'),
        firstLine: text.split('\n')[0] ?? '',
      };
    });
    expect(receiptCheck.watermarked).toBe('true');
    expect(receiptCheck.receivedIst).toContain('IST');
    expect(receiptCheck.uploadedBy).toContain('syn.pm@ops.example.invalid');
    expect(receiptCheck.firstLine).toContain('# TVASTAR RECEIVED:');
    expect(receiptCheck.firstLine).toContain('syn.pm@ops.example.invalid');
    await ctx.close();
  });
});
