// Makes public/og.jpg (1200x630) from the built site's line-up.
import { chromium } from 'playwright-core'; import { preview } from 'vite';
const srv = await preview({ preview: { port: 0 }, logLevel: 'silent' }), b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(srv.resolvedUrls.local[0]); await p.waitForSelector('html.loaded', { timeout: 40000 });
await p.addStyleTag({ content: '.bar,.ticks{display:none!important}.line.all{top:44px!important}.line.all .big{font-size:64px!important;max-width:none!important}.figures{--s:92svh!important}' });
await p.evaluate(() => { document.querySelector('.line.all .big').textContent = 'Vishakha Sehgal, AI/ML Engineer'; const h = document.querySelector('#top'); scrollTo(0, h.offsetHeight - innerHeight); });
await p.waitForTimeout(2200); await p.screenshot({ path: 'public/og.jpg', quality: 88, type: 'jpeg' }); await b.close(); await srv.close(); process.exit(0);
