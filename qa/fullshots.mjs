import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8080';
const OUT = path.resolve('antares-emerald/qa/full');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});

const routes = ['/', '/solutions/', '/solutions/hpc-data-center/', '/solutions/ai-infrastructure/', '/industries/', '/industries/cloud-services/', '/industries/machine-learning/', '/industries/financial-services/', '/industries/physical-ai-robotics/', '/industries/retail-commerce/', '/industries/media-entertainment/', '/industries/healthcare/', '/industries/other-industries/', '/about/', '/about/team/', '/about/partners/', '/contact/', '/privacy-policy/'];
const slug = (r) => r === '/' ? 'home' : r.replace(/^\/|\/$/g, '').replace(/\//g, '-');
const baseJobs = [
  { device: 'desktop', viewport: { width: 1440, height: 900 }, lang: 'en', routes },
  { device: 'mobile', viewport: { width: 390, height: 844 }, lang: 'en', routes },
  { device: 'desktop', viewport: { width: 1440, height: 900 }, lang: 'zh', routes: ['/', '/solutions/', '/solutions/hpc-data-center/', '/solutions/ai-infrastructure/', '/industries/', '/industries/retail-commerce/', '/about/', '/about/team/', '/about/partners/', '/contact/', '/privacy-policy/'] },
  { device: 'mobile', viewport: { width: 390, height: 844 }, lang: 'zh', routes: ['/', '/solutions/', '/solutions/hpc-data-center/', '/industries/', '/industries/retail-commerce/', '/about/', '/about/team/', '/about/partners/', '/contact/', '/privacy-policy/'] },
  { device: 'tablet', viewport: { width: 820, height: 1180 }, lang: 'en', routes: ['/', '/solutions/', '/about/', '/contact/'] },
  { device: 'tablet', viewport: { width: 820, height: 1180 }, lang: 'zh', routes: ['/', '/contact/'] },
];
const metrics = [];

for (const job of baseJobs) {
  const context = await browser.newContext({ viewport: job.viewport, deviceScaleFactor: 1, locale: job.lang === 'zh' ? 'zh-TW' : 'en-US', isMobile: job.device !== 'desktop', hasTouch: job.device !== 'desktop' });
  await context.addInitScript((lang) => { try { localStorage.setItem('antares-lang', lang); } catch (e) {} }, job.lang);
  for (const route of job.routes) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(250);
    await page.evaluate(async () => {
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y <= h; y += Math.max(350, Math.round(innerHeight * 0.62))) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 90));
      }
      window.scrollTo({ top: h, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 180));
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    });
    // Warm all reveal targets for deterministic full-page captures. Natural
    // wheel-driven reveal behavior is covered separately by probe-reveal.mjs.
    await page.evaluate(() => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible')));
    // Force every responsive/lazy image to load & decode before the tall shot;
    // otherwise off-screen cards can be captured blank in a full-page screenshot.
    await page.evaluate(async () => {
      const imgs = [...document.images];
      imgs.forEach((img) => { img.loading = 'eager'; });
      await Promise.all(imgs.map((img) => new Promise((resolve) => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        setTimeout(finish, 5000);
        if (img.complete) { finish(); return; }
        img.addEventListener('load', finish, { once: true });
        img.addEventListener('error', finish, { once: true });
      })));
      await Promise.all(imgs.map((img) => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
    });
    await page.waitForTimeout(1050);
    const name = `${job.device}-${job.lang}-${slug(route)}`;
    const file = path.join(OUT, name + '.png');
    await page.screenshot({ path: file, fullPage: true });
    const info = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      title: document.title,
      hiddenReveal: document.querySelectorAll('.reveal:not(.is-visible)').length,
      scrollW: document.documentElement.scrollWidth,
      innerW: innerWidth,
      brokenImages: [...document.images].filter((i) => !i.complete || !i.naturalWidth).length,
      h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.replace(/\s+/g, ' ').trim()),
      badHeights: [...document.querySelectorAll('main *')].filter((el) => !el.closest('.hero__line') && el.children.length === 0 && el.innerText && el.innerText.trim() && el.scrollHeight > el.clientHeight + 3 && getComputedStyle(el).overflow === 'visible' && el.clientHeight > 0 && ['P', 'H1', 'H2', 'H3', 'H4', 'A', 'SPAN', 'LI', 'BUTTON'].includes(el.tagName)).slice(0, 10).map((el) => `${el.tagName}.${el.className} ${el.clientHeight}/${el.scrollHeight}`),
    }));
    metrics.push({ name, route, ...job, file, ...info, errors });
    console.log(name, JSON.stringify({ size: [info.innerW, info.scrollW], hidden: info.hiddenReveal, broken: info.brokenImages, errors: errors.length ? errors : 'none' }));
    await page.close();
  }
  await context.close();
}
fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 2));
console.log('METRICS', metrics.filter((m) => m.errors.length || m.hiddenReveal || m.brokenImages || m.badHeights.length || m.innerW !== m.scrollW).map((m) => ({ name: m.name, errors: m.errors, hidden: m.hiddenReveal, brokenImages: m.brokenImages, badHeights: m.badHeights, overflow: m.innerW - m.scrollW })));
await browser.close();
