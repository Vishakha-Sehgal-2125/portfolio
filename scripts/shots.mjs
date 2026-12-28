import { chromium } from 'playwright-core';
const [,, dir, url='http://localhost:4173/'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
const run = async (name, vp, extra, list) => {
  const c = await b.newContext({ viewport: vp, ...extra }); const p = await c.newPage(); const errs=[];
  p.on('console', m => ['error','warning'].includes(m.type()) && errs.push(m.text().slice(0,400))); p.on('pageerror', e => errs.push('PAGE '+e.message));
  p.on('response', r => r.status()>=400 && errs.push(r.status()+' '+r.url()));
  await p.goto(url); await p.waitForFunction(() => document.documentElement.matches('.ready,.flat'), null, {timeout: 20000}).catch(()=>errs.push('not ready'));
  await p.waitForTimeout(1100); if (list.includes(0)) await p.screenshot({ path: `${dir}/${name}-0.jpg`, quality: 80, type:'jpeg' });
  for (const i of list) { if (!i) continue;
    await p.evaluate(i => { const s=document.querySelectorAll('main>section')[i]; scrollTo({top:s.offsetTop + (innerWidth<820?0:innerHeight*.18), behavior:'instant'}); }, i);
    await p.waitForTimeout(2300); await p.screenshot({ path: `${dir}/${name}-${i}.jpg`, quality: 80, type:'jpeg' });
  }
  const info = await p.evaluate(() => ({ cls: document.documentElement.className, over: document.documentElement.scrollWidth - innerWidth, st: window.__world?.state, h: document.documentElement.scrollHeight }));
  console.log(name, JSON.stringify(info), errs.slice(0,6)); await c.close();
};
const D={width:1440,height:810}, M={width:390,height:844}, T={hasTouch:true,isMobile:true,deviceScaleFactor:2};
const A=[0,1,2,3], B=[4,5,6,7];
await Promise.all([run('d',D,{},A),run('d',D,{},B),run('m',M,T,A),run('m',M,T,B)]);
await b.close();
