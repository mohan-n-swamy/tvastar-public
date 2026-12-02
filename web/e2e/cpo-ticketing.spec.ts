// rigor: small (Playwright E2E suite, Component C08 §3 of Pack 016-tvastra-cpo-ticketing)
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const CPO_EMAIL = 'syn.cpo@ops.example.invalid';
const RETAIL_HEAD_EMAIL = 'syn.retailhead.india@ops.example.invalid';

const DESKTOP = { width: 1280, height: 900 } as const;
const MOBILE = { width: 375, height: 812 } as const;

const CPO_ROUTES = [
  '/issues',
  '/issues/new?storeId=2',
  '/issues/sos?storeId=2',
  '/issues/mine',
  '/issues/poster?storeId=2',
  '/reports/sos',
  '/reports/sos/cost',
  '/reports/sos/hotspots',
  '/reports/sos/weekly',
  '/settings/upkeep/ticketing',
  '/settings/upkeep/osticket-studio',
  '/settings/lists/61',
  '/settings/lists/62',
  '/settings/lists/63',
] as const;

const MOBILE_OVERFLOW_ROUTES = ['/issues', '/issues/new?storeId=2', '/issues/sos?storeId=2', '/issues/mine'] as const;

const NON_COMMERCIAL_ROUTES = ['/issues', '/reports/sos', '/reports/sos/hotspots', '/reports/sos/weekly'] as const;

interface Watch {
  readonly pageErrors: string[];
  readonly server5xx: string[];
}

function watch(page: Page): Watch {
  const w: Watch = { pageErrors: [], server5xx: [] };
  page.on('pageerror', (e) => w.pageErrors.push(String(e)));
  page.on('response', (res) => {
    if (res.status() >= 500) w.server5xx.push(`${res.status()} ${res.url()}`);
  });
  return w;
}

async function newPage(
  browser: Browser,
  viewport: { width: number; height: number },
): Promise<{ ctx: BrowserContext; page: Page; w: Watch }> {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  return { ctx, page, w: watch(page) };
}

async function loginAs(page: Page, email: string): Promise<void> {
  await page.goto('/login', { waitUntil: 'networkidle' });
  const status = await page.evaluate(async (e) => {
    const r = await fetch('/api/v1/dev/login-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email_ci: e }),
      credentials: 'include',
    });
    return r.status;
  }, email);
  expect(status).toBe(200);
}

async function criticalAxe(page: Page): Promise<string[]> {
  const axe = await new AxeBuilder({ page }).analyze();
  return axe.violations.filter((v) => v.impact === 'critical').map((v) => `${v.id}: ${v.help}`);
}

async function noHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function bodyText(page: Page): Promise<string> {
  return page.evaluate(() => (document.body.innerText || '').trim());
}

test.describe('CPO ticketing (Pack 016 C08 §3): guest kiosk, CPO routes, DM-W307', () => {
  test('Guest floor kiosk renders unauthenticated at desktop and mobile', async ({ browser }) => {
    const url = '/floor/issues/new?storeId=2';

    const desk = await newPage(browser, DESKTOP);
    await desk.page.goto(url, { waitUntil: 'networkidle' });
    expect(new URL(desk.page.url()).pathname).toBe('/floor/issues/new');
    expect((await bodyText(desk.page)).length).toBeGreaterThan(20);
    expect(await criticalAxe(desk.page)).toEqual([]);
    expect(desk.w.pageErrors).toEqual([]);
    expect(desk.w.server5xx).toEqual([]);
    await desk.ctx.close();

    const mob = await newPage(browser, MOBILE);
    await mob.page.goto(url, { waitUntil: 'networkidle' });
    expect(new URL(mob.page.url()).pathname).toBe('/floor/issues/new');
    expect((await bodyText(mob.page)).length).toBeGreaterThan(20);
    expect(await noHorizontalOverflow(mob.page)).toBe(true);
    expect(await criticalAxe(mob.page)).toEqual([]);
    expect(mob.w.pageErrors).toEqual([]);
    expect(mob.w.server5xx).toEqual([]);
    await mob.ctx.close();
  });

  test('Authenticated CPO: every ticketing route is clean (Axe, pageerror, 5xx, non-empty)', async ({ browser }) => {
    const { ctx, page, w } = await newPage(browser, DESKTOP);
    await loginAs(page, CPO_EMAIL);

    for (const route of CPO_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      expect((await bodyText(page)).length, `non-empty body on ${route}`).toBeGreaterThan(20);
      expect(await criticalAxe(page), `critical axe on ${route}`).toEqual([]);
    }
    expect(w.pageErrors).toEqual([]);
    expect(w.server5xx).toEqual([]);
    await ctx.close();
  });

  test('Authenticated CPO: key routes have no horizontal overflow at 375px', async ({ browser }) => {
    const { ctx, page, w } = await newPage(browser, MOBILE);
    await loginAs(page, CPO_EMAIL);

    for (const route of MOBILE_OVERFLOW_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      expect((await bodyText(page)).length, `non-empty body on ${route}`).toBeGreaterThan(20);
      expect(await noHorizontalOverflow(page), `no horizontal overflow on ${route}`).toBe(true);
    }
    expect(w.pageErrors).toEqual([]);
    expect(w.server5xx).toEqual([]);
    await ctx.close();
  });

  test('Non-commercial 9005 Retail Head sees zero rupee literals on ticketing routes (DM-W307)', async ({ browser }) => {
    const { ctx, page } = await newPage(browser, DESKTOP);
    await loginAs(page, RETAIL_HEAD_EMAIL);

    for (const route of NON_COMMERCIAL_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const text = await page.evaluate(() => document.body.innerText || '');
      const rupeeMatches = text.match(/₹\s*[0-9]/g) ?? [];
      expect(rupeeMatches, `rupee literals on ${route}`).toEqual([]);
    }
    await ctx.close();
  });
});
