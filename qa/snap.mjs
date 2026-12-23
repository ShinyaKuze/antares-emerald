import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8091';
const OUT = 'antares-emerald/qa/snaps';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox','--force-color-profile=srgb'] });
const jobs = [
  { name: 'hero-desktop', width: 1440, height: 900, url: '/', mobile: false },
  { name: 'hero-desktop-zh', width: 1440, height: 900, url: '/?lang=zh', mobile: false },
  { name: 'hero-mobile', width: 390, height: 844, url: '/', mobile: true },
  { name: 'hero-mobile-zh', width: 390, height: 844, url: '/?lang=zh', mobile: true },
  { name: 'hero-tablet', width: 820, height: 1180, url: '/', mobile: true },
  { name: 'hero-wide', width: 1920, height: 1080, url: '/', mobile: false },
  { name: 'hero-laptop', width: 1280, height: 720, url: '/', mobile: false },
  { name: 'hero-ipad-mini', width: 768, height: 1024, url: '/', mobile: true },
  { name: 'hero-small', width: 360, height: 800, url: '/', mobile: true },
];
for (const j of jobs) {
  const ctx = await browser.newContext({ viewport: { width: j.width, height: j.height }, deviceScaleFactor: 1, isMobile: j.mobile, hasTouch: j.mobile, locale: 'en-US' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE + j.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${OUT}/${j.name}.png` });
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('.hero__title');
    const copy = document.querySelector('.hero__copy');
    const lines = [...document.querySelectorAll('.hero__line')].filter(e => getComputedStyle(e).display !== 'none').map(e => ({ t: e.textContent.trim(), r: Math.round(e.getBoundingClientRect().width), l: e.getClientRects().length, y: Math.round(e.getBoundingClientRect().top), h: Math.round(e.getBoundingClientRect().height) }));
    const hero = document.querySelector('[data-hero]').getBoundingClientRect();
    return { h1w: Math.round(h1.getBoundingClientRect().width), copyW: Math.round(copy.getBoundingClientRect().width), lines, hero: [Math.round(hero.height), innerHeight], sw: document.documentElement.scrollWidth, iw: innerWidth, canvas: [document.querySelector('#hero-canvas').width, document.querySelector('#hero-canvas').height] };
  });
  console.log(j.name, JSON.stringify(m), errs.length ? errs : 'ok');
  await ctx.close();
}
await browser.close();
