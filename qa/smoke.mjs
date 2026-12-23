import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8080';
const OUT = path.resolve('antares-emerald/qa/screens');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});

async function shot(context, name, url, opts = {}) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(opts.zh ? 700 : 500);
  if (opts.zh) {
    await page.locator('.site-header [data-set-lang="zh"]').click();
    await page.waitForTimeout(250);
  }
  if (opts.click) {
    await page.locator(opts.click).first().click();
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: false });
  const info = await page.evaluate(() => ({
    title: document.title,
    lang: document.documentElement.lang,
    viewport: [innerWidth, innerHeight],
    scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    overflow: document.documentElement.scrollWidth - innerWidth,
    canvas: (() => {
      const c = document.querySelector('#hero-canvas');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { width: c.width, height: c.height, css: [r.width, r.height], data: c.toDataURL('image/png').length };
    })(),
    hiddenReveal: document.querySelectorAll('.reveal:not(.is-visible)').length,
  }));
  console.log(name, JSON.stringify(info), errors.length ? errors : 'no-errors');
  await page.close();
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-US' });
await shot(desktop, 'desktop-home-hero', '/');
await shot(desktop, 'desktop-home-hero-zh', '/?lang=zh');
await shot(desktop, 'desktop-solutions', '/solutions/');
await shot(desktop, 'desktop-solutions-detail', '/solutions/hpc-data-center/');
await shot(desktop, 'desktop-industries', '/industries/');
await shot(desktop, 'desktop-industry-detail', '/industries/cloud-services/');
await shot(desktop, 'desktop-about', '/about/');
await shot(desktop, 'desktop-contact', '/contact/');
await shot(desktop, 'desktop-contact-zh', '/contact/', { zh: true });
await shot(desktop, 'desktop-privacy', '/privacy-policy/');
await desktop.close();

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US' });
await shot(mobile, 'mobile-home-hero', '/');
await shot(mobile, 'mobile-home-hero-zh', '/?lang=zh');
await shot(mobile, 'mobile-solutions', '/solutions/');
await shot(mobile, 'mobile-contact', '/contact/');
await mobile.close();

const tablet = await browser.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US' });
await shot(tablet, 'tablet-home-hero', '/');
await shot(tablet, 'tablet-home-hero-zh', '/?lang=zh');
await shot(tablet, 'tablet-solutions', '/solutions/');
await tablet.close();

await browser.close();
