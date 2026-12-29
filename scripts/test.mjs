// Checks the built site. node scripts/test.mjs [part]   parts: sizes phones jump modes links speed
import { chromium } from 'playwright-core'; import { preview } from 'vite'; import { readFileSync } from 'node:fs';
const parts = process.argv[2] ? [process.argv[2]] : ['sizes', 'phones', 'jump', 'modes', 'links', 'speed'];
const srv = await preview({ preview: { port: 0 }, logLevel: 'silent' }), url = srv.resolvedUrls.local[0]; let bad = 0;
const ok = (c, m, x = '') => { console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : JSON.stringify(x)); if (!c) bad++; };
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu', '--use-angle=d3d11'] });
async function open(o = {}, wait = 'html.loaded') { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text())); p.on('response', r => r.status() >= 400 && p.errs.push(r.status() + r.url())); await p.goto(url); if (wait) await p.waitForSelector(wait, { timeout: 40000 }); return p; }
async function layout(p, tag) {
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * .9) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
  const r = await p.evaluate(() => {
    const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', out = { x: document.documentElement.scrollWidth - innerWidth, cut: [], tap: [] };
    document.querySelectorAll('.card, .slab > div, .tile, .combos button, .btn').forEach(e => { if (vis(e) && (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3)) out.cut.push(e.className + ':' + e.textContent.slice(0, 30) + (e.scrollHeight - e.clientHeight)); });
    document.querySelectorAll('.card > div:first-child').forEach(e => { const c = e.parentNode; if (innerWidth > 1000 && e.offsetHeight > c.clientHeight - 30) out.cut.push('card text ' + e.offsetHeight + '/' + c.clientHeight); });
    document.querySelectorAll('a, button').forEach(e => { if (!vis(e) || e.closest('footer p') || e.matches('.skip')) return; const q = e.getBoundingClientRect(); if (q.height < 36) out.tap.push(e.textContent.slice(0, 20) + q.height); });
    out.lines = [...document.querySelectorAll('.line')].filter(e => { const st = document.querySelector('.stage'); return e.offsetHeight > st.offsetHeight * .62; }).length; return out; });
  ok(r.x <= 0, `${tag} no sideways scroll`, r.x); ok(!r.cut.length, `${tag} nothing cut off`, r.cut); ok(!r.tap.length, `${tag} tap targets`, r.tap); ok(!r.lines, `${tag} hero text leaves room`); ok(!p.errs.length, `${tag} no errors`, p.errs); await p.context().close();
}
const at = p => p.evaluate(() => ({ y: Math.round(scrollY), p: +window.__cast.p.toFixed(2), stops: window.__cast.stops().map(Math.round) }));
const T = {
  async sizes() { await Promise.all([[1920, 1080], [1440, 900], [1280, 720], [1024, 768], [900, 1100]].map(async ([width, height]) => layout(await open({ viewport: { width, height } }), width))); },
  async phones() { await Promise.all([[360, 640], [390, 844], [430, 932], [768, 1024]].map(async ([width, height]) => layout(await open({ viewport: { width, height }, isMobile: true, hasTouch: true }), width))); },
  async jump() {
    const p = await open(); await p.mouse.move(700, 500); const seen = [];
    for (let i = 0; i < 13; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(1500); const a = await at(p); seen.push(a.stops.findIndex(s => Math.abs(s - a.y) < 6)); }
    ok(seen.slice(0, 6).join() === '1,2,3,4,5,6', 'one wheel notch = one person', seen);
    await p.evaluate(() => scrollTo(0, window.__cast.stops()[8])); await p.waitForTimeout(1300); const w = []; for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(1500); const a = await at(p); w.push(a.stops.findIndex(s => Math.abs(s - a.y) < 6)); } ok(w.join() === '9,10,11,12', 'one notch = one card', w);
    await p.mouse.wheel(0, -120); await p.waitForTimeout(1500); const u = await at(p); ok(Math.abs(u.stops[11] - u.y) < 6, 'jumps back up too', u);
    await p.evaluate(() => scrollTo(0, window.__cast.stops()[7])); await p.waitForTimeout(1300); await p.mouse.wheel(0, 500); await p.waitForTimeout(1500); const m = await at(p); ok(m.y > m.stops[7] + 300 && m.y < m.stops[8] - 300, 'long section can be read freely', m);
    for (const h of ['work', 'tools', 'skills', 'contact']) { await p.click(`.bar a[href="#${h}"]`); await p.waitForTimeout(1200); const d = await p.evaluate(h => document.getElementById(h).getBoundingClientRect().top, h); ok(Math.abs(d) < 60 || h === 'contact' && await p.evaluate(() => scrollY + innerHeight >= document.body.scrollHeight - 90), `menu goes to ${h}`, d); }
    await p.click('#rows button >> nth=1'); await p.waitForTimeout(700); ok(await p.locator('#m1').evaluate(e => e.offsetHeight > 80), 'row opens');
    await p.evaluate(() => document.querySelector('#tools').scrollIntoView()); await p.waitForTimeout(900); await p.click('.combos button >> nth=2'); ok((await p.textContent('#stack')).includes('Vapi'), 'keyboard shows the tools', await p.textContent('#stack')); ok(!p.errs.length, 'no errors while using it', p.errs);
  },
  async modes() {
    await Promise.all([
      (async () => { const p = await open({ reducedMotion: 'reduce' }); await p.evaluate(() => scrollTo(0, document.querySelector('#top').offsetHeight * .3)); await p.waitForTimeout(500); ok(await p.locator('.line.on').count() === 1, 'reduced motion still shows people'); await layout(p, 'reduced'); })(),
      (async () => { const p = await open({ javaScriptEnabled: false }, null); ok(await p.locator('.poster').isVisible() && await p.locator('.contact .btn').first().isVisible(), 'without JavaScript: picture and contact'); })(),
      (async () => { const c = await b.newContext(), p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(x.message)); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t.startsWith('webgl') ? null : g.call(this, t, ...a); }; }); await p.goto(url); await p.evaluate(() => document.querySelector('#tools').scrollIntoView()); await p.waitForSelector('html.nokeys', { timeout: 15000 }); ok(await p.locator('#stack').isVisible() && !e.length, 'without WebGL: tools stay readable', e); })(),
    ]);
  },
  async links() {
    const p = await open(), l = await p.$$eval('a[href^=http]', a => [...new Set(a.map(x => x.href))]), t = await p.evaluate(() => document.body.innerText.toLowerCase() + document.documentElement.outerHTML.toLowerCase());
    await Promise.all(l.map(async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(45000), headers: { 'user-agent': 'Mozilla/5.0' } }); ok(r.ok || (u.includes('linkedin') && r.status === 999), 'link ' + u, r.status); } catch (e) { ok(false, 'link ' + u, e.message); } }));
    ok(['supabase.co', '+91 ', ...(process.env.PRIVATE_WORDS || '').split(',').filter(Boolean)].every(w => !t.includes(w)), 'no private names, keys or phone'); ok(['15+', '8+', '1.5+'].every(w => t.includes(w)), 'her numbers');
    const ids = await p.$$eval('[id]', e => e.map(x => x.id)); ok(new Set(ids).size === ids.length, 'ids unique'); ok(await p.$$eval('img', e => e.every(x => x.hasAttribute('alt'))), 'pictures have alt'); ok(await p.locator('h1').count() === 1, 'one h1');
  },
  async speed() {
    { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(), n = await c.newCDPSession(p); await n.send('Network.enable'); await n.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 1e5 });
      const t = Date.now(); await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('html.ready', { timeout: 30000 }); ok(Date.now() - t < 7000, 'slow connection: she shows within 7 s', Date.now() - t); console.log('     slow connection', Date.now() - t, 'ms'); await c.close(); }
    for (const [tag, o] of [['desktop', {}], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }]]) {
      const p = await open(o), r = await p.evaluate(async () => { const f = []; let l = performance.now(); const end = document.querySelector('#top').offsetHeight; await new Promise(d => { const go = t => { f.push(t - l); l = t; scrollBy(0, 24); scrollY < end - innerHeight * 1.2 && f.length < 500 ? requestAnimationFrame(go) : d(); }; requestAnimationFrame(go); }); f.sort((a, b) => a - b); const e = performance.getEntriesByType('resource'); return { mid: f[f.length >> 1], p95: f[Math.floor(f.length * .95)], mb: e.reduce((s, x) => s + x.encodedBodySize, 0) / 1e6, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime }; });
      ok(r.p95 < 40, `${tag} scroll smooth`, r); console.log('    ', JSON.stringify(r)); await p.context().close();
    }
  },
};
for (const k of parts) await T[k](); await b.close(); await srv.close(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
