/**
 * Regenerate the README previews from the running local site.
 *   python server.py --port 8091 --no-store
 *   node antares-emerald/qa/docs-shots.mjs
 * PNGs go to qa/doc-shots; docs/screenshots/*.webp are converted with Pillow.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8091';
const OUT = 'antares-emerald/qa/doc-shots';
fs.mkdirSync(OUT, { recursive: true });
const jobs = [
  { name: 'desktop-home', url: '/', width: 1440, height: 900, mobile: false, zh: false },
  { name: 'desktop-solutions', url: '/solutions/', width: 1440, height: 900, mobile: false, zh: false },
  { name: 'desktop-contact', url: '/contact/', width: 1440, height: 900, mobile: false, zh: false },
  { name: 'mobile-home', url: '/', width: 390, height: 844, mobile: true, zh: false },
  { name: 'mobile-home-zh', url: '/?lang=zh', width: 390, height: 844, mobile: true, zh: true },
  { name: 'mobile-solutions', url: '/solutions/', width: 390, height: 844, mobile: true, zh: false },
];
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});
for (const j of jobs) {
  const ctx = await browser.newContext({
    viewport: { width: j.width, height: j.height }, deviceScaleFactor: 1,
    isMobile: j.mobile, hasTouch: j.mobile, locale: j.zh ? 'zh-TW' : 'en-US',
  });
  await ctx.addInitScript((lang) => { try { localStorage.setItem('antares-lang', lang); } catch (e) {} }, j.zh ? 'zh' : 'en');
  const page = await ctx.newPage();
  await page.goto(BASE + j.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1250);
  await page.screenshot({ path: `${OUT}/${j.name}.png`, fullPage: false });
  const state = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelectorAll('h1').length, overflow: document.documentElement.scrollWidth - innerWidth }));
  console.log(j.name, JSON.stringify(state));
  await ctx.close();
}
await browser.close();
