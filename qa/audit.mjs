/**
 * Antares site acceptance audit.
 * Requirements: Playwright (chromium) installed in qa/; a preview server is
 * running at BASE_URL. Use the no-store server for writes:
 *   python antares-emerald/server.py --port 8091 --no-store
 *   set BASE_URL=http://127.0.0.1:8091 && node antares-emerald/qa/audit.mjs
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8091';
const ORIGIN = new URL(BASE).origin;
const OUT = path.resolve('antares-emerald/qa');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const QA = 'qa-audit@example.com';

const routes = [
  '/', '/solutions/', '/solutions/hpc-data-center/', '/solutions/ai-infrastructure/',
  '/industries/', '/industries/cloud-services/', '/industries/machine-learning/',
  '/industries/financial-services/', '/industries/physical-ai-robotics/',
  '/industries/retail-commerce/', '/industries/media-entertainment/',
  '/industries/healthcare/', '/industries/other-industries/', '/about/',
  '/about/team/', '/about/partners/', '/contact/', '/privacy-policy/',
];
const redirectRoutes = new Set(['/about/team/', '/about/partners/']);

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: !!pass, detail: String(detail).slice(0, 1000) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail && !pass ? ' — ' + String(detail).slice(0, 500) : ''}`);
}
function note(text) { console.log('\n' + text); }
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
});
const watch = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });
  return errors;
};
const waitNav = async (page) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(320);
};

let fatal = null;
try {
  /* ------------------------------------------------------------------ */
  note('1. Routes, HTTP status and document basics');
  for (const route of routes) {
    const res = await fetch(BASE + route);
    const body = await res.text();
    check(`GET ${route} → 200 HTML`, res.status === 200 && /text\/html/i.test(res.headers.get('content-type') || ''), `${res.status} ${res.headers.get('content-type')}`);
    if (!redirectRoutes.has(route)) {
      check(`${route} has a single document language + h1`, /<html[^>]+lang="en"/.test(body) && (body.match(/<h1\b/g) || []).length === 1, 'static HTML structure');
    }
  }
  const r404 = await fetch(BASE + '/definitely-not-a-page/');
  const t404 = await r404.text();
  check('Unknown URL → branded 404, status 404', r404.status === 404 && /404/.test(t404) && /Antares/.test(t404), r404.status);
  check('Branded 404 links home', /href="(?:\.\/|\/)"/.test(t404));
  const robots = await fetch(BASE + '/robots.txt');
  check('robots.txt served', robots.status === 200 && /Allow: \//.test(await robots.text()));
  const health = await (await fetch(BASE + '/api/health')).json();
  check('Health endpoint responds', health.ok === true, JSON.stringify(health));

  /* ------------------------------------------------------------------ */
  note('2. Every internal link, anchor, id and image (desktop, EN)');
  const crawlCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  await crawlCtx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
  const crawl = await crawlCtx.newPage();
  const crawlErrors = watch(crawl);
  const idsByPath = new Map();
  const linkData = [];
  const assetUrls = new Set();
  let emptyHrefs = 0, missingAlt = 0, emptyLinks = 0, dupIds = [];
  for (const route of routes) {
    await crawl.goto(BASE + route, { waitUntil: 'domcontentloaded' });
    await waitNav(crawl);
    const data = await crawl.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      const dupe = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
      const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
      const empty = [...document.querySelectorAll('a[href]')].filter((a) => {
        if (a.checkVisibility && !a.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        if (!a.getClientRects().length) return false;
        const txt = (a.innerText || '').trim();
        if (txt) return false;
        if (a.getAttribute('aria-label')) return false;
        const im = a.querySelector('img[alt]');
        if (im && im.getAttribute('alt').trim()) return false;
        return true;
      }).map((a) => a.outerHTML.slice(0, 160));
      return {
        path: location.pathname + location.hash,
        ids,
        dupe,
        links,
        empty,
        h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.replace(/\s+/g, ' ').trim()),
        missingAlt: document.querySelectorAll('img:not([alt])').length,
        imgs: [...document.querySelectorAll('img')].flatMap((im) => [im.getAttribute('src') || '', ...((im.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(/\s+/)[0]))]).filter(Boolean),
      };
    });
    // Some routes are meta-refresh stubs (about/team, about/partners). Their
    // browser URL has already become /about/#... when we inspect the page, so
    // resolve outgoing relative URLs against where the document really is.
    const current = new URL(data.path, ORIGIN);
    idsByPath.set(current.pathname, new Set(data.ids));
    if (data.dupe.length) dupIds.push(`${route}: ${data.dupe.join(',')}`);
    emptyLinks += data.empty.length;
    missingAlt += data.missingAlt;
    check(`${route} exactly one populated h1`, data.h1.length === 1 && data.h1[0].length > 2, data.h1.join(' | '));
    for (const href of data.links) {
      if (href === '#') { emptyHrefs++; continue; }
      if (/^(mailto:|tel:)/i.test(href)) continue;
      let u;
      try { u = new URL(href, current); } catch (e) { continue; }
      if (u.origin !== ORIGIN) continue;
      linkData.push({ from: current.pathname, href, pathname: u.pathname, search: u.search, hash: u.hash });
    }
    data.imgs.forEach((x) => { try { const u = new URL(x, current); if (u.origin === ORIGIN) assetUrls.add(u.pathname); } catch (e) {} });
  }
  check('No dead href="#" links', emptyHrefs === 0, emptyHrefs);
  check('No duplicate ids on any page', dupIds.length === 0, dupIds.join(' ; '));
  check('No visible links without an accessible name', emptyLinks === 0, emptyLinks);
  check('All <img> carry alt attributes', missingAlt === 0, missingAlt);
  check('Crawl console + HTTP errors are zero', crawlErrors.length === 0, [...new Set(crawlErrors)].join(' | '));

  const uniqueTargets = [...new Map(linkData.map((l) => [ORIGIN + l.pathname + l.search, l])).values()];
  let broken = [];
  for (const l of uniqueTargets) {
    try {
      const r = await fetch(ORIGIN + l.pathname + l.search);
      if (r.status < 200 || r.status >= 300) broken.push(`${r.status} ${l.pathname}${l.search} (from ${l.from})`);
    } catch (e) { broken.push(`${e.message} ${l.pathname}`); }
  }
  check(`All ${uniqueTargets.length} unique internal link targets return 2xx`, broken.length === 0, broken.join(' | '));
  const badAnchors = [];
  for (const l of linkData.filter((x) => x.hash && x.hash.length > 1)) {
    const set = idsByPath.get(l.pathname);
    if (!set) { badAnchors.push(`${l.pathname}${l.hash} (unknown target page from ${l.from})`); continue; }
    if (!set.has(decodeURIComponent(l.hash.slice(1)))) badAnchors.push(`${l.pathname}${l.hash} (missing id, from ${l.from})`);
  }
  check('All internal hash anchors resolve to a target id', badAnchors.length === 0, badAnchors.slice(0, 10).join(' | '));
  let badAssets = [];
  for (const p of assetUrls) {
    const r = await fetch(ORIGIN + p);
    if (r.status !== 200) badAssets.push(`${r.status} ${p}`);
  }
  check(`All ${assetUrls.size} referenced image variants load (img src/srcset)`, badAssets.length === 0, badAssets.slice(0, 10).join(' | '));
  check('Redirect routes declare noindex and target the correct anchors', await (async () => {
    const a = await (await fetch(BASE + '/about/team/')).text();
    const b = await (await fetch(BASE + '/about/partners/')).text();
    return /noindex/.test(a) && a.includes('/about/#our-team') && /noindex/.test(b) && b.includes('/about/#partnerships');
  })());
  await crawlCtx.close();

  /* ------------------------------------------------------------------ */
  note('3. Desktop mega menu: hover, hand-off, dismissal, click-through');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const item = (k) => page.locator(`.nav-item--mega[data-menu="${k}"]`);
    const isOpen = async (k) => item(k).evaluate((el) => el.classList.contains('is-open'));
    const countOpen = () => page.locator('.nav-item--mega.is-open').count();
    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(190);
    check('Hover opens Solution mega', await isOpen('solutions') && await page.locator('#mega-solutions').isVisible());
    check('Solution mega exposes 2 solution cards', await page.locator('#mega-solutions .mega-solution').count() === 2);
    check('Solution trigger reports aria-expanded=true', await item('solutions').locator('.nav-trigger').getAttribute('aria-expanded') === 'true');
    await item('industries').locator('.nav-trigger').hover();
    await page.waitForTimeout(210);
    check('Hovering Industries closes Solution and opens Industries', !(await isOpen('solutions')) && await isOpen('industries'));
    check('Only one mega is open at a time', await countOpen() === 1);
    check('Industries mega lists all 8 industries', await page.locator('#mega-industries .mega-industry').count() === 8);
    await item('company').locator('.nav-trigger').hover();
    await page.waitForTimeout(210);
    check('Hovering Company opens it alone with 3 links', await isOpen('company') && await countOpen() === 1 && await page.locator('#mega-company .mega-company').count() === 3);
    await page.mouse.move(720, 640);
    await page.waitForTimeout(320);
    check('Leaving the nav retracts the mega within 150 ms', await countOpen() === 0);
    check('Header drops is-mega-open after retract', !(await page.locator('#site-header').evaluate((h) => h.classList.contains('is-mega-open'))));

    // Move from an open mega directly to Contact and click immediately: the
    // primary CTA must not be swallowed by a lingering overlay.
    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(180);
    await page.locator('.header-inner .nav-link--contact').hover();
    await page.waitForTimeout(25);
    await page.locator('.header-inner .nav-link--contact').click();
    await page.waitForURL('**/contact/', { timeout: 3000 });
    await waitNav(page);
    check('Contact is clickable while an open mega is retracting', new URL(page.url()).pathname === '/contact/');
    check('Mega state is cleared after direct nav click', await countOpen() === 0 && await page.locator('#site-header').evaluate((h) => !h.classList.contains('is-mega-open')));

    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(180);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(60);
    check('Escape closes an open mega and returns focus to its trigger', await countOpen() === 0 && await page.evaluate(() => document.activeElement === document.querySelector('[data-menu="solutions"] .nav-trigger')));

    await page.mouse.move(700, 500);
    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(180);
    check('Mega reopens on hover before scroll test', await isOpen('solutions'));
    await page.mouse.wheel(0, 420);
    await page.waitForTimeout(260);
    check('Scrolling immediately closes any open mega', await countOpen() === 0);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(80);
    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(180);
    await page.mouse.click(520, 640);
    await page.waitForTimeout(200);
    check('Clicking outside the header closes the mega', await countOpen() === 0);

    await item('solutions').locator('.nav-trigger').hover();
    await page.waitForTimeout(180);
    await page.locator('#mega-solutions .mega-solution').first().click();
    await page.waitForURL('**/solutions/hpc-data-center/', { timeout: 3000 });
    await waitNav(page);
    check('Solution mega link navigates correctly', new URL(page.url()).pathname === '/solutions/hpc-data-center/');
    check('Page transition completes cleanly (no is-leaving lock)', await page.evaluate(() => !document.body.classList.contains('is-leaving') && !document.documentElement.classList.contains('is-leaving')));
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await waitNav(page);
    check('Back navigation restores home without a stale menu', new URL(page.url()).pathname === '/' && await countOpen() === 0 && await page.evaluate(() => !document.body.classList.contains('is-leaving')));

    await item('company').locator('.nav-trigger').hover();
    await page.waitForTimeout(190);
    await page.locator('#mega-company .mega-company[href$="about/team/"]').click();
    await page.waitForURL('**/about/#our-team', { timeout: 4000 });
    await page.waitForTimeout(550);
    check('Company → Our Team lands at /about/#our-team', new URL(page.url()).pathname === '/about/' && new URL(page.url()).hash === '#our-team');
    const anchorPos = await page.evaluate(() => {
      const el = document.getElementById('our-team');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), h: Math.round(r.height), scrollY: Math.round(scrollY) };
    });
    check('Our Team anchor is scrolled into view', !!anchorPos && anchorPos.scrollY > 100 && anchorPos.top >= -10 && anchorPos.top < 900, JSON.stringify(anchorPos));
    check('Console errors during nav tests are zero', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('4. Mobile drawer at 390×844: focus, accordions, lock, Escape, scrim, resize');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const toggle = page.locator('.menu-toggle');
    const menu = page.locator('#mobile-menu');
    await toggle.click();
    await page.waitForTimeout(180);
    check('Menu toggle opens the mobile drawer', await menu.isVisible() && await toggle.getAttribute('aria-expanded') === 'true');
    check('Drawer locks body scrolling', await page.evaluate(() => document.body.classList.contains('is-locked') && document.documentElement.classList.contains('is-locked')));
    check('Focus moves inside the drawer on open', await page.evaluate(() => document.getElementById('mobile-menu').contains(document.activeElement)));
    check('Drawer has 3 accordion groups + direct Contact link', await page.locator('#mobile-menu details.m-acc').count() === 3 && await page.locator('#mobile-menu a.m-link--direct[href$="contact/"]').count() === 1);
    const d0 = page.locator('#mobile-menu details.m-acc').nth(0), d1 = page.locator('#mobile-menu details.m-acc').nth(1);
    await d0.locator('summary').click();
    await page.waitForTimeout(80);
    check('Solutions accordion opens on tap', await d0.evaluate((d) => d.open));
    await d1.locator('summary').click();
    await page.waitForTimeout(80);
    check('Opening Industries closes the previous accordion', await d1.evaluate((d) => d.open) && !(await d0.evaluate((d) => d.open)));
    await page.screenshot({ path: path.join(OUT, 'screens', 'audit-mobile-menu.png') });
    const mobileLink = d1.locator('a.m-link[href$="industries/cloud-services/"]');
    await mobileLink.click();
    await page.waitForURL('**/industries/cloud-services/', { timeout: 4000 });
    await waitNav(page);
    check('Drawer link navigates and closes itself', new URL(page.url()).pathname === '/industries/cloud-services/' && !(await menu.isVisible()));
    check('Drawer navigation releases the page lock', await page.evaluate(() => !document.body.classList.contains('is-locked') && !document.documentElement.classList.contains('is-locked') && !document.body.classList.contains('is-leaving')));
    check('Drawer aria-expanded is reset after link visit', await toggle.getAttribute('aria-expanded') === 'false');

    await toggle.click();
    await page.waitForTimeout(120);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    check('Escape closes the drawer and restores toggle focus', !(await menu.isVisible()) && await page.evaluate(() => document.activeElement === document.querySelector('.menu-toggle')) && await toggle.getAttribute('aria-expanded') === 'false');
    // On a phone the panel is intentionally full-width; at tablet width the
    // scrim is exposed and must dismiss the drawer on tap.
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.waitForTimeout(120);
    await toggle.click();
    await page.waitForTimeout(120);
    await page.locator('.mobile-menu__scrim').click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(80);
    check('Tapping the exposed scrim at tablet width dismisses the drawer', !(await menu.isVisible()) && await page.evaluate(() => !document.body.classList.contains('is-locked')));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(120);
    await toggle.click();
    await page.waitForTimeout(120);
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.waitForTimeout(200);
    check('Resizing to desktop dismisses an open drawer and unlocks scroll', !(await menu.isVisible()) && await page.evaluate(() => !document.body.classList.contains('is-locked')));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(120);
    check('No horizontal overflow on mobile while/after menus', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    check('Console errors during mobile drawer tests are zero', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('5. EN ⇄ 繁體中文 switching, persistence and dynamic content');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.removeItem('antares-lang'));
    await page.reload({ waitUntil: 'networkidle' });
    check('Default language is English', await page.evaluate(() => document.documentElement.lang === 'en' && document.documentElement.dataset.lang === 'en'));
    const en = await page.evaluate(() => ({ title: document.title, h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim() }));
    await page.locator('[data-set-lang="zh"]').click();
    await page.waitForTimeout(120);
    const zh = await page.evaluate(() => ({
      lang: document.documentElement.lang, dataLang: document.documentElement.dataset.lang,
      title: document.title, h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim(),
      pressedZh: document.querySelector('[data-set-lang="zh"]').getAttribute('aria-pressed'),
      pressedEn: document.querySelector('[data-set-lang="en"]').getAttribute('aria-pressed'),
      stored: localStorage.getItem('antares-lang'),
      visibleH1Langs: [...document.querySelectorAll('h1 [data-lang]')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.lang),
      desc: document.querySelector('meta[name="description"]').getAttribute('content'),
      imgAlt: (() => { const im = document.querySelector('main img[data-alt-zh]'); return im ? { alt: im.alt, altZh: im.dataset.altZh } : null; })(),
    }));
    check('Header switch changes html lang to zh-Hant', zh.lang === 'zh-Hant' && zh.dataLang === 'zh');
    check('Document title updates in-language', zh.title !== en.title && /安塔里斯/.test(zh.title), zh.title);
    check('Hero switches to Traditional Chinese copy (only zh spans visible)', /為 AI 與高效能運算/.test(zh.h1) && zh.visibleH1Langs.length > 0 && zh.visibleH1Langs.every((x) => x === 'zh'), zh.h1);
    check('Language buttons reflect aria-pressed state', zh.pressedZh === 'true' && zh.pressedEn === 'false');
    check('Preference is stored as zh', zh.stored === 'zh');
    check('Meta description and image alt switch language', /[\u4e00-\u9fff]/.test(zh.desc) && !!zh.imgAlt && zh.imgAlt.alt === zh.imgAlt.altZh && /[\u4e00-\u9fff]/.test(zh.imgAlt.alt), JSON.stringify(zh.imgAlt));
    await page.locator('.hero__secondary').click();
    await page.waitForURL('**/solutions/', { timeout: 3000 });
    await waitNav(page);
    const afterNav = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1').innerText, title: document.title }));
    check('Chinese persists across a page navigation', afterNav.lang === 'zh-Hant' && /基礎設施/.test(afterNav.h1) && afterNav.title !== en.title, afterNav.h1);
    await page.locator('[data-set-lang="en"]').click();
    await page.waitForTimeout(100);
    const backEn = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1').innerText, title: document.title, stored: localStorage.getItem('antares-lang') }));
    check('Switching back restores English instantly', backEn.lang === 'en' && /Infrastructure/i.test(backEn.h1) && backEn.stored === 'en', backEn.h1);
    const qPage = await ctx.newPage();
    await qPage.goto(BASE + '/?lang=zh', { waitUntil: 'networkidle' });
    check('?lang=zh is honoured by the bootstrap script', await qPage.evaluate(() => document.documentElement.lang === 'zh-Hant' && document.documentElement.dataset.lang === 'zh'));
    await qPage.close();
    check('Console errors during language tests are zero', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('6. Contact form: prefill, validation, bilingual errors, submit, reset, API');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/contact/?interest=healthcare', { waitUntil: 'networkidle' });
    check('?interest=healthcare preselects the interest field', await page.locator('#interest').inputValue() === 'healthcare');
    await page.locator('.form-submit').click();
    await page.waitForTimeout(120);
    const invalid = await page.evaluate(() => ({
      summary: document.querySelector('[data-form-summary]').textContent.trim(),
      summaryHidden: document.querySelector('[data-form-summary]').hidden,
      focus: document.activeElement.id,
      bad: [...document.querySelectorAll('#contact-form-el [aria-invalid="true"]')].map((e) => e.id),
      err: document.getElementById('err-firstName').textContent.trim(),
    }));
    check('Empty submit shows validation summary and stops', !invalid.summaryHidden && /review/i.test(invalid.summary), JSON.stringify(invalid));
    check('Invalid required fields are marked and first field focused', invalid.bad.length >= 5 && invalid.focus === 'firstName' && invalid.bad.includes('consent'), JSON.stringify(invalid));
    check('Field-level error text is populated', /first name/i.test(invalid.err), invalid.err);

    await page.locator('[data-set-lang="zh"]').click();
    await page.waitForTimeout(100);
    const zhInvalid = await page.evaluate(() => ({ summary: document.querySelector('[data-form-summary]').textContent.trim(), err: document.getElementById('err-firstName').textContent.trim() }));
    check('Validation messages switch to Chinese while visible', /請/.test(zhInvalid.summary) && /[請輸]/.test(zhInvalid.err), JSON.stringify(zhInvalid));
    await page.locator('[data-set-lang="en"]').click();
    await page.waitForTimeout(80);
    const enAgain = await page.evaluate(() => document.getElementById('err-firstName').textContent.trim());
    check('Validation messages switch back to English', /first name/i.test(enAgain), enAgain);

    await page.fill('#firstName', 'QA');
    await page.fill('#lastName', 'Runner');
    await page.fill('#company', 'Antares QA');
    await page.fill('#email', 'not-an-email');
    await page.selectOption('#gpu', 'nvidia-gb300-nvl72');
    await page.fill('#message', 'Automated acceptance check. Not a real inquiry.');
    await page.locator('#email').blur();
    await page.waitForTimeout(60);
    check('Malformed email produces an inline error', /valid email/i.test(await page.locator('#err-email').innerText()), await page.locator('#err-email').innerText());
    await page.fill('#email', QA);
    await page.locator('#email').blur();
    await page.waitForTimeout(50);
    check('Valid email clears its inline error', (await page.locator('#err-email').innerText()).trim() === '');
    await page.locator('.form-submit').click();
    await page.waitForTimeout(100);
    check('Unchecked consent blocks submit and focuses the checkbox', await page.locator('#consent').getAttribute('aria-invalid') === 'true' && await page.evaluate(() => document.activeElement.id === 'consent'));
    // The real checkbox is visually replaced by a custom box inside its label;
    // a visitor taps the label/box, so exercise that same hit target.
    await page.locator('.field--consent .checkbox__box').click();
    check('Tapping the custom consent box checks the control', await page.locator('#consent').isChecked());
    await page.locator('.form-submit').click();
    await page.locator('[data-form-success]').waitFor({ state: 'visible', timeout: 5000 });
    await page.waitForTimeout(350);
    const success = await page.evaluate(() => ({
      bodyHidden: document.querySelector('[data-form-body]').hidden,
      sent: document.getElementById('contact-form-el').getAttribute('data-sent'),
      text: document.querySelector('[data-form-success]').innerText.replace(/\s+/g, ' ').trim(),
      busy: document.getElementById('contact-form-el').getAttribute('aria-busy'),
      btnDisabled: document.querySelector('.form-submit').disabled,
    }));
    check('Valid inquiry submits, hides form and shows success state', success.bodyHidden && success.sent === 'true' && success.busy === 'false' && !success.btnDisabled, JSON.stringify(success));
    check('Success copy is visible and in the active language', success.text.length > 15 && /inquiry|received|Thank|收到|需求/i.test(success.text), success.text);
    await page.locator('[data-reset-form]').click();
    await page.waitForTimeout(160);
    const reset = await page.evaluate(() => ({
      bodyHidden: document.querySelector('[data-form-body]').hidden,
      successHidden: document.querySelector('[data-form-success]').hidden,
      first: document.getElementById('firstName').value,
      consent: document.getElementById('consent').checked,
      interest: document.getElementById('interest').value,
      focus: document.activeElement.id,
    }));
    check('“Send another” restores an empty form (URL interest reapplied)', !reset.bodyHidden && reset.successHidden && reset.first === '' && !reset.consent && reset.interest === 'healthcare', JSON.stringify(reset));

    // Direct API boundary checks (still within the in-memory server allowance).
    const api = BASE + '/api/contact';
    const validPayload = { firstName: 'QA', lastName: 'Runner', company: 'Antares QA', email: QA, interest: 'healthcare', gpu: '', message: 'Automated API boundary check only.', consent: 'yes', lang: 'en', page: '/contact/' };
    let r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' });
    check('API rejects malformed JSON with 400', r.status === 400);
    r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    check('API rejects non-JSON content type with 415', r.status === 415);
    r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    const missing = await r.json();
    check('API validates missing fields with 400 + errors map', r.status === 400 && missing.ok === false && missing.errors && missing.errors.firstName && missing.errors.consent, JSON.stringify(missing));
    r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(validPayload) });
    const okResp = await r.json();
    check('API accepts a valid inquiry with {ok:true,id}', r.status === 200 && okResp.ok === true && /^[a-f0-9]{12}$/.test(okResp.id || ''), JSON.stringify(okResp));
    check('Console errors during form tests are zero', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('7. FAQ accordion & cookie preferences');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/contact/', { waitUntil: 'networkidle' });
    const items = page.locator('.faq-item');
    const opened = () => page.evaluate(() => [...document.querySelectorAll('.faq-item')].map((d) => d.open));
    const initial = await opened();
    check('FAQ has at least 5 questions and one starts open', await items.count() >= 5 && initial.filter(Boolean).length === 1, `${await items.count()} items ${initial}`);
    await items.nth(1).locator('summary').click();
    await page.waitForTimeout(70);
    const afterClick = await opened();
    check('Opening a second FAQ closes the first (single-open accordion)', afterClick.filter(Boolean).length === 1 && afterClick[1] === true && afterClick[0] === false, afterClick);
    await items.nth(1).locator('summary').click();
    await page.waitForTimeout(60);
    check('FAQ can be closed by clicking its summary again', (await opened()).every((x) => x === false));

    await page.locator('[data-open-cookies]').click();
    await page.waitForTimeout(100);
    check('Cookie Settings opens the preferences dialog', await page.locator('#cookie-dialog').evaluate((d) => d.open === true && d.getBoundingClientRect().width > 0));
    await page.screenshot({ path: path.join(OUT, 'screens', 'audit-cookie-dialog.png') });
    check('Optional analytics is off before any choice', !(await page.locator('#cookie-analytics').isChecked()));
    await page.locator('#cookie-analytics').check();
    await page.locator('[data-save-cookies]').click();
    await page.waitForTimeout(80);
    const saved = await page.evaluate(() => ({ open: document.getElementById('cookie-dialog').open, raw: localStorage.getItem('antares-cookie-consent') }));
    check('Saving cookie preferences closes dialog and stores boolean choice', saved.open === false && saved.raw && JSON.parse(saved.raw).analytics === true, saved.raw);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-open-cookies]').click();
    await page.waitForTimeout(80);
    check('Saved cookie preference is restored after reload', await page.locator('#cookie-analytics').isChecked());
    await page.locator('#cookie-dialog').press('Escape');
    await page.waitForTimeout(70);
    check('Escape dismisses the cookie dialog', await page.locator('#cookie-dialog').evaluate((d) => d.open === false));
    check('Console errors during FAQ/cookie tests are zero', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('8. Hero Canvas 2D: non-blank, animating, reduced-motion, responsiveness');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-US' });
    await ctx.addInitScript(() => { try { localStorage.setItem('antares-lang', 'en'); } catch (e) {} });
    const page = await ctx.newPage();
    const errs = watch(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const sample = () => page.evaluate(() => {
      const c = document.getElementById('hero-canvas');
      if (!c) return null;
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let nonEmpty = 0, hash = 0;
      for (let i = 0; i < data.length; i += 4 * 53) {
        if (data[i + 3] > 0) nonEmpty++;
        hash = ((hash * 33) ^ data[i] ^ (data[i + 1] << 8) ^ (data[i + 2] << 16) ^ (data[i + 3] << 24)) | 0;
      }
      const r = c.getBoundingClientRect();
      return { w: c.width, h: c.height, cssW: Math.round(r.width), cssH: Math.round(r.height), nonEmpty, hash, dpr: devicePixelRatio };
    });
    const a = await sample(); await page.waitForTimeout(450); const b = await sample();
    check('Hero canvas has a real backing bitmap', a && a.w > 500 && a.h > 300 && a.cssW === 1440, JSON.stringify(a));
    check('Hero canvas draws non-empty pixels', a && a.nonEmpty > 100, a && a.nonEmpty);
    check('Hero canvas is animating frame-to-frame', a && b && a.hash !== b.hash, `${a && a.hash} → ${b && b.hash}`);
    await page.screenshot({ path: path.join(OUT, 'screens', 'audit-hero-motion.png') });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(250);
    const c1 = await sample(); await page.waitForTimeout(420); const c2 = await sample();
    check('Reduced-motion freezes the canvas loop', c1 && c2 && c1.hash === c2.hash, `${c1 && c1.hash} → ${c2 && c2.hash}`);
    check('No console errors during canvas tests', errs.length === 0, [...new Set(errs)].join(' | '));
    await ctx.close();

    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US' });
    const mp = await mctx.newPage();
    await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
    await mp.waitForTimeout(500);
    const m = await mp.evaluate(() => {
      const c = document.getElementById('hero-canvas'); const r = c.getBoundingClientRect();
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let nonEmpty = 0;
      for (let i = 3; i < d.length; i += 4 * 113) if (d[i] > 0) nonEmpty++;
      return { w: c.width, h: c.height, cssW: Math.round(r.width), nonEmpty, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
    });
    check('Mobile hero canvas renders inside the viewport without overflow', m.cssW <= 390 && m.w > 0 && m.nonEmpty > 50 && m.scrollW <= m.innerW + 1, JSON.stringify(m));
    await mctx.close();
  }

  /* ------------------------------------------------------------------ */
  note('9. Reduced-motion page transition (no animation lock)');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.locator('.hero__secondary').click();
    await page.waitForURL('**/solutions/', { timeout: 2500 });
    await waitNav(page);
    check('Reduced-motion navigation lands cleanly on /solutions/', new URL(page.url()).pathname === '/solutions/' && await page.evaluate(() => !document.body.classList.contains('is-leaving')));
    await ctx.close();
  }
} catch (e) {
  fatal = e;
  console.error('FATAL', e);
}

const passed = results.filter((r) => r.pass).length;
const failed = results.filter((r) => !r.pass);
const report = { base: BASE, date: new Date().toISOString(), passed, failed: failed.length, total: results.length, fatal: fatal ? String(fatal.stack || fatal) : null, failures: failed, results };
fs.writeFileSync(path.join(OUT, 'audit-report.json'), JSON.stringify(report, null, 2));
console.log(`\nAUDIT SUMMARY: ${passed}/${results.length} passed, ${failed.length} failed${fatal ? ' — FATAL' : ''}`);
if (failed.length) for (const f of failed) console.log(' - ' + f.name + (f.detail ? ': ' + f.detail : ''));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2500))]);
process.exit(failed.length || fatal ? 1 : 0);
