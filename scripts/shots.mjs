// Screenshots of the built site. node scripts/shots.mjs <outdir> <WxH> <stop,stop|sel>
import { chromium } from 'playwright-core'; import { preview } from 'vite';
const [out, size = '1440x900', what = '0,1,2'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const srv = await preview({ preview: { port: 0 }, logLevel: 'silent' }), url = srv.resolvedUrls.local[0];
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu', '--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width, height }, isMobile: width < 800, hasTouch: width < 800 });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
await p.goto(url); await p.waitForSelector('html.loaded', { timeout: 40000 });
for (const w of what.split(',')) {
  if (w[0] === 'p') { await p.evaluate(v => window.__cast.C.place(v), +w.slice(1)); await p.screenshot({ path: `${out}/${size}-${w}.png` }); continue; }   // p1.4 = a moment between two stops
  await p.evaluate(w => { const n = Number(w); const s = window.__cast.stops(); const hero = document.querySelector('#top'); scrollTo(0, Number.isNaN(n) ? document.querySelector(w).getBoundingClientRect().top + scrollY : n <= 6 ? (hero.offsetHeight - innerHeight) * n / 6 : s[Math.round(n)]); }, w);
  await p.waitForTimeout(+process.env.WAIT || 1900); await p.screenshot({ path: `${out}/${size}-${w.replace(/\W/g, '')}.png` });
}
await b.close(); await srv.close(); process.exit(0);
