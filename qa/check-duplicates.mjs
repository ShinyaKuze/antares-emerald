import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8091';
const routes = [
  '/', '/solutions/', '/solutions/hpc-data-center/', '/solutions/ai-infrastructure/',
  '/industries/', '/industries/cloud-services/', '/industries/machine-learning/',
  '/industries/financial-services/', '/industries/physical-ai-robotics/',
  '/industries/retail-commerce/', '/industries/media-entertainment/',
  '/industries/healthcare/', '/industries/other-industries/',
  '/about/', '/contact/', '/privacy-policy/',
];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] });
let issues = 0;
for (const lang of ['en', 'zh']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('antares-lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage();
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    // Reveal every section so visibility-based collection sees the whole main.
    await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-visible')));
    const data = await page.evaluate(() => {
      const norm = (s) => s.replace(/\s+/g, ' ').trim();
      const nodes = [...document.querySelectorAll('main p, main li, main .section-head__lead, main .cta-band__title')];
      const seen = new Map();
      for (const el of nodes) {
        if (el.closest('form, dialog, nav, .faq-list, .cookie')) continue;
        const t = norm(el.innerText || '');
        if (t.length < 70) continue;
        seen.set(t, (seen.get(t) || 0) + 1);
      }
      const dup = [...seen.entries()].filter(([, c]) => c > 1);
      const hs = [...document.querySelectorAll('main h2, main h3')].map((h) => norm(h.innerText)).filter(Boolean);
      const dh = [...new Set(hs.filter((t, i) => hs.indexOf(t) !== i))];
      return { dup, dh };
    });
    if (data.dup.length || data.dh.length) {
      issues += data.dup.length + data.dh.length;
      console.log(JSON.stringify({ lang, route, dup: data.dup, dh: data.dh }));
    }
  }
  await ctx.close();
}
console.log('DUPLICATE ISSUES:', issues);
await browser.close();
process.exit(issues ? 1 : 0);
