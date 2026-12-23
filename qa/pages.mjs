/**
 * Static-hosting acceptance test (no Python API).
 *
 *   python -m http.server 8124 --bind 127.0.0.1
 *   node antares-emerald/qa/pages.mjs
 *
 * Defaults to http://127.0.0.1:8124/antares-emerald/site — exactly the kind of
 * subdirectory a GitHub Pages project site lives under. Override with
 * STATIC_URL. Also checks the file:// preview and the mailto fallback.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import http from 'node:http';

const BASE = (process.env.STATIC_URL || 'http://127.0.0.1:8124/antares-emerald/site').replace(/\/$/, '');
const ORIGIN = new URL(BASE).origin;
const PREFIX = new URL(BASE).pathname.replace(/\/$/, '');
const OUT = path.resolve('antares-emerald/qa');
fs.mkdirSync(path.join(OUT, 'screens'), { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const routes = [
  '/', '/solutions/', '/solutions/hpc-data-center/', '/solutions/ai-infrastructure/',
  '/industries/', '/industries/cloud-services/', '/industries/machine-learning/',
  '/industries/financial-services/', '/industries/physical-ai-robotics/',
  '/industries/retail-commerce/', '/industries/media-entertainment/',
  '/industries/healthcare/', '/industries/other-industries/', '/about/',
  '/about/team/', '/about/partners/', '/contact/', '/privacy-policy/',
];
const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: !!pass, detail: String(detail).slice(0, 1200) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail && !pass ? ' — ' + String(detail).slice(0, 500) : ''}`);
}
const wait = (page, ms = 160) => page.waitForTimeout(ms);
const getStatus = (url) => new Promise((resolve, reject) => {
  const req = http.get(url, { agent: false, headers: { Connection: 'close' } }, (res) => {
    res.resume();
    res.on('end', () => resolve(res.statusCode));
  });
  req.setTimeout(8000, () => req.destroy(new Error('timeout ' + url)));
  req.on('error', reject);
});

const browser = await chromium.launch({
  executablePath: CHROME, headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});
let fatal = null;
try {
  console.log('\nStatic host under a subdirectory: ' + BASE);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });

  const allLinks = new Set();
  const idsByPath = new Map();
  const badPrefix = [];
  const badHashes = [];
  for (const route of routes) {
    const resp = await page.goto(BASE + route, { waitUntil: 'networkidle' });
    await wait(page);
    check(`200 · ${route}`, resp && resp.status() === 200, resp && resp.status());
    const data = await page.evaluate(() => ({
      path: location.pathname,
      lang: document.documentElement.lang,
      h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.replace(/\s+/g, ' ').trim()),
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href),
      ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
      styles: [...document.styleSheets].some((s) => s.href && s.href.includes('/assets/css/main.css')),
    }));
    check(`Subpath document, CSS + one h1 · ${route}`, data.path.startsWith(PREFIX + '/') && data.styles && data.h1.length === 1, JSON.stringify({ path: data.path, styles: data.styles, h1: data.h1 }));
    idsByPath.set(data.path.replace(/\/$/, '/'), new Set(data.ids));
    for (const href of data.links) {
      if (/^(mailto:|tel:)/i.test(href)) continue;
      const u = new URL(href);
      if (u.origin !== ORIGIN) continue;
      if (!u.pathname.startsWith(PREFIX + '/')) badPrefix.push(`${route} → ${href}`);
      else allLinks.add(u.origin + u.pathname + u.search);
    }
  }
  check('No internal link resolves outside the project-site prefix', badPrefix.length === 0, badPrefix.slice(0, 8).join(' | '));
  const broken = [];
  for (const url of allLinks) {
    try {
      const status = await getStatus(url);
      if (status !== 200) broken.push(`${status} ${url}`);
    } catch (e) { broken.push(`${e.message} ${url}`); }
  }
  check(`All ${allLinks.size} unique internal targets return 200 under the subpath`, broken.length === 0, broken.slice(0, 8).join(' | '));
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href));
    for (const href of links) {
      const u = new URL(href);
      if (u.origin !== ORIGIN || !u.hash || u.hash.length < 2) continue;
      const ids = idsByPath.get(u.pathname.replace(/\/$/, '/'));
      if (!ids || !ids.has(decodeURIComponent(u.hash.slice(1)))) badHashes.push(`${route} → ${u.pathname}${u.hash}`);
    }
  }
  check('All internal hash anchors resolve under the subpath', badHashes.length === 0, badHashes.slice(0, 8).join(' | '));
  check('Subpath crawl emits no console, HTTP or request errors', errors.length === 0, [...new Set(errors)].slice(0, 8).join(' | '));

  // Lazy images on 390 + natural scroll (the QA runner uses an eager preview).
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const natural = await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 500));
    const imgs = [...document.querySelectorAll('img')];
    return {
      count: imgs.length,
      bad: imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
      overflow: document.documentElement.scrollWidth - innerWidth,
      hero: (() => { const c = document.getElementById('hero-canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), c.width, c.height]; })(),
    };
  });
  check('All images load during a natural mobile scroll', natural.count > 5 && natural.bad.length === 0, JSON.stringify(natural));
  check('Static home has no horizontal overflow at 390px', natural.overflow === 0, natural.overflow);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Navigation and language from the static build.
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const started = Date.now();
  const frames = await page.evaluate(async () => {
    const c = document.getElementById('hero-canvas');
    const a = c.toDataURL('image/png');
    await new Promise((r) => setTimeout(r, 240));
    const b = c.toDataURL('image/png');
    return { bytes: a.length, framing: a !== b, width: c.width, height: c.height };
  });
  check('Hero Canvas 2D is painted and animating from a static host', frames.bytes > 10000 && frames.framing && frames.width > 600, JSON.stringify(frames));
  await page.locator('#site-header [data-set-lang="zh"]').click();
  await wait(page, 240);
  const zhState = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.querySelector('.hero__title').innerText.replace(/\s+/g, ' ').trim(),
    nav: document.querySelector('[data-menu="solutions"] .nav-trigger').innerText.trim(),
  }));
  check('Language switch on a static host changes hero + navigation to zh-Hant', zhState.lang === 'zh-Hant' && /高效能/.test(zhState.title) && /解決方案/.test(zhState.nav), JSON.stringify(zhState));
  await page.locator('#site-header [data-set-lang="en"]').click();
  await wait(page, 240);
  check('Language switch returns to English without leaving the page', new URL(page.url()).pathname === PREFIX + '/' && await page.evaluate(() => document.documentElement.lang === 'en'));
  await page.locator('[data-menu="solutions"] .nav-trigger').hover();
  await wait(page, 200);
  await page.locator('#mega-solutions .mega-solution').first().click();
  await page.waitForURL('**/solutions/hpc-data-center/', { timeout: 5000 });
  await wait(page, 380);
  check('Desktop mega → HPC detail works with relative URLs', new URL(page.url()).pathname === PREFIX + '/solutions/hpc-data-center/' && await page.locator('h1').count() === 1 && await page.evaluate(() => !document.body.classList.contains('is-leaving')));
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await wait(page, 380);
  check('Back returns to the subpath home without a stale overlay', new URL(page.url()).pathname === PREFIX + '/' && await page.locator('.nav-item--mega.is-open').count() === 0);
  await page.screenshot({ path: path.join(OUT, 'screens', 'static-home.png') });
  await ctx.close();

  // Contact on a plain static server: POST gets 501 from http.server; the
  // page must not dead-end — it reveals the mailto hand-off (capture the click).
  console.log('\nContact mailto fallback on a plain static server');
  const mc = await browser.newContext({ viewport: { width: 1440, height: 950 }, locale: 'en-US' });
  const mp = await mc.newPage();
  const mailErrs = [];
  mp.on('pageerror', (e) => mailErrs.push('pageerror: ' + e.message));
  mp.on('console', (m) => { if (m.type() === 'error' && !/501|Failed to load resource/.test(m.text())) mailErrs.push('console: ' + m.text()); });
  await mp.goto(BASE + '/contact/', { waitUntil: 'networkidle' });
  await mp.evaluate(() => {
    document.addEventListener('click', (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[data-mailto-link]');
      if (!a) return;
      e.preventDefault();
      window.__mailtoHref = a.href;
    }, true);
  });
  await mp.fill('#firstName', 'Static');
  await mp.fill('#lastName', 'QA');
  await mp.fill('#company', 'Antares QA');
  await mp.fill('#email', 'qa-static@example.com');
  await mp.selectOption('#interest', 'healthcare');
  await mp.selectOption('#gpu', 'nvidia-gb300-nvl72');
  await mp.fill('#message', 'Subpath static-site fallback check. Not a real inquiry.');
  await mp.locator('.field--consent .checkbox__box').click();
  await mp.locator('.form-submit').click();
  await mp.locator('[data-form-success]').waitFor({ state: 'visible', timeout: 6000 });
  await wait(mp, 320);
  const fallback = await mp.evaluate(() => ({
    sent: document.getElementById('contact-form-el').getAttribute('data-sent'),
    bodyHidden: document.querySelector('[data-form-body]').hidden,
    sentPanelHidden: document.querySelector('[data-success-panel="sent"]').hidden,
    mailPanelHidden: document.querySelector('[data-success-panel="mailto"]').hidden,
    text: document.querySelector('[data-success-panel="mailto"]').innerText.replace(/\s+/g, ' ').trim(),
    mailto: window.__mailtoHref || '',
  }));
  const decoded = decodeURIComponent(fallback.mailto);
  check('Static POST failure shows the mailto success state (not a dead end)', fallback.sent === 'mailto' && fallback.bodyHidden && fallback.sentPanelHidden && !fallback.mailPanelHidden, JSON.stringify({ sent: fallback.sent, bodyHidden: fallback.bodyHidden, panel: fallback.mailPanelHidden }));
  check('Mailto subject/body contain the real inquiry fields', fallback.mailto.startsWith('mailto:hello@antares.cloud?subject=') && decoded.includes('Static QA') && decoded.includes('Antares QA') && decoded.includes('Healthcare') && decoded.includes('NVIDIA GB300 NVL72') && decoded.includes('Subpath static-site fallback check'), decoded.slice(0, 500));
  check('Mailto panel copy is clear and bilingual-ready', /email is ready/i.test(fallback.text) && /hello@antares\.cloud/.test(fallback.text), fallback.text);
  await mp.screenshot({ path: path.join(OUT, 'screens', 'static-contact-mailto.png') });
  await mp.locator('[data-form-success] [data-reset-form]').click();
  await wait(mp, 180);
  check('“Send another inquiry” restores the form after mailto fallback', await mp.locator('[data-form-body]').isVisible() && await mp.locator('#firstName').inputValue() === '' && await mp.locator('[data-form-success]').isHidden());
  check('Mailto fallback raises no uncaught script errors', mailErrs.length === 0, mailErrs.join(' | '));
  await mc.close();

  // file:// — double-click index.html, no server at all.
  console.log('\nfile:// preview (double-click index.html)');
  const siteRoot = path.resolve('antares-emerald/site');
  const fc = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  const fp = await fc.newPage();
  const fileErrs = [];
  fp.on('pageerror', (e) => fileErrs.push('pageerror: ' + e.message));
  fp.on('response', (r) => { if (r.status() >= 400) fileErrs.push(`http ${r.status()}: ${r.url()}`); });
  await fp.goto(pathToFileURL(path.join(siteRoot, 'index.html')).href, { waitUntil: 'load' });
  await wait(fp, 650);
  const fileHome = await fp.evaluate(() => ({
    hasHero: !!document.querySelector('.hero__title'),
    canvas: (() => { const c = document.getElementById('hero-canvas'); return c ? c.toDataURL('image/png').length : 0; })(),
    bg: getComputedStyle(document.body).backgroundColor,
    font: getComputedStyle(document.querySelector('.hero__title')).fontFamily,
    links: [...document.querySelectorAll('a.brand')].slice(0, 1).map((a) => a.href),
  }));
  check('file:// loads styles, font and a painted Canvas hero', fileHome.hasHero && fileHome.canvas > 10000 && /Manrope|Noto|system-ui/i.test(fileHome.font) && fileHome.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(fileHome));
  // Directory-style links (./solutions/) need an HTTP static host to resolve
  // index.html. file:// is only a single-page, zero-server visual preview.
  check('file:// preview has no page or resource errors', fileErrs.length === 0, fileErrs.join(' | '));
  await fc.close();
} catch (err) {
  fatal = err;
  console.error(err && err.stack || err);
}
await browser.close();
const failed = results.filter((r) => !r.pass);
const report = { base: BASE, date: new Date().toISOString(), total: results.length, passed: results.length - failed.length, failed: failed.length, fatal: fatal ? String(fatal.stack || fatal) : null, failures: failed, results };
fs.writeFileSync(path.join(OUT, 'pages-report.json'), JSON.stringify(report, null, 2));
console.log(`\nSTATIC SUMMARY: ${report.passed}/${report.total} passed, ${report.failed} failed${fatal ? ' + FATAL' : ''}`);
process.exit(report.failed || fatal ? 1 : 0);
