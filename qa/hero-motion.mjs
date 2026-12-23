import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8091';
const OUT = path.resolve('antares-emerald/qa/snaps');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});

function watch(page, errors) {
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
}

async function canvasHash(page) {
  return page.evaluate(() => {
    const c = document.getElementById('hero-canvas');
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let h = 0, bright = 0;
    for (let i = 0; i < d.length; i += 4 * 313) {
      h = (Math.imul(h, 31) + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0;
      bright += d[i] + d[i + 1] + d[i + 2];
    }
    return { hash: h, bright: Math.round(bright / (d.length / (4 * 313)) / 3), pixels: [c.width, c.height] };
  });
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
watch(page, errors);
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(650);
for (let i = 0; i < 3; i++) {
  await page.screenshot({ path: path.join(OUT, `motion-t${i}.png`) });
  console.log('motion-t' + i, JSON.stringify(await canvasHash(page)));
  await page.waitForTimeout(1300);
}

await page.mouse.move(200, 250);
await page.mouse.move(1160, 470, { steps: 28 });
await page.waitForTimeout(1100);
await page.screenshot({ path: path.join(OUT, 'motion-pointer.png') });
console.log('motion-pointer', JSON.stringify(await canvasHash(page)));

await page.mouse.move(720, 450);
await page.evaluate(() => window.scrollTo(0, 360));
const immediate = await page.evaluate(() => window.scrollY);
await page.screenshot({ path: path.join(OUT, 'motion-scroll-immediate.png') });
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT, 'motion-scroll-settled.png') });
console.log('scroll', JSON.stringify({ immediate, settled: await page.evaluate(() => window.scrollY), state: await canvasHash(page) }));

const fps = await page.evaluate(() => new Promise((resolve) => {
  const stamps = [];
  const start = performance.now();
  function tick(now) {
    stamps.push(now);
    if (now - start < 1400) requestAnimationFrame(tick);
    else {
      const gaps = stamps.slice(1).map((t, i) => t - stamps[i]);
      resolve({
        frames: stamps.length,
        averageMs: +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(2),
        worstMs: +Math.max(...gaps).toFixed(2),
      });
    }
  }
  requestAnimationFrame(tick);
}));
console.log('fps', JSON.stringify(fps), 'errors', errors.length ? errors : 'none');
await ctx.close();

const calm = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page2 = await calm.newPage();
const errors2 = [];
watch(page2, errors2);
await page2.goto(BASE + '/', { waitUntil: 'networkidle' });
await page2.waitForTimeout(400);
await page2.screenshot({ path: path.join(OUT, 'motion-reduced.png') });
console.log('reduced', JSON.stringify(await canvasHash(page2)), 'errors', errors2.length ? errors2 : 'none');
await calm.close();
await browser.close();
