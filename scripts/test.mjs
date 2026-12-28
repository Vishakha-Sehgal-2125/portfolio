// Interaction, fallback and speed checks. Needs `npm run preview` running. Usage: node scripts/test.mjs <image folder>
import { chromium } from 'playwright-core';
const [,, dir, url='http://localhost:4173/'] = process.argv;
const gpu=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'];
const b = await chromium.launch({ channel:'msedge', args:gpu });
const nb = await chromium.launch({ channel:'msedge', args:['--disable-gpu','--disable-3d-apis'] });
const D={viewport:{width:1440,height:810}}, M={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2};
const ok=(n,v,x='')=>console.log(v?'PASS':'FAIL',n,x);
const open=async(br,o)=>{const c=await br.newContext(o);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>m.type()==='error'&&p.errs.push(m.text().slice(0,200)));await p.goto(url);await p.waitForFunction(()=>document.documentElement.matches('.ready,.flat'),null,{timeout:25000});await p.waitForTimeout(700);return p;};
const cur=p=>p.evaluate(()=>[...document.querySelectorAll('#keys a')].findIndex(a=>a.getAttribute('aria-current')));
const shot=(p,n)=>p.screenshot({path:`${dir}/${n}.jpg`,type:'jpeg',quality:80});
const jobs={
 async keys(){const p=await open(b,D);
  for(const [k,i] of [['i',1],['s',2],['h',3],['a',4],['k',5],['h',6],['a',7],['v',0]]){await p.keyboard.press(k);await p.waitForFunction(i=>document.querySelectorAll('#keys a')[i].getAttribute('aria-current')&&window.__world.state.stop===i&&!window.__world.state.busy,i,{timeout:7000}).catch(()=>{});const st=await p.evaluate(()=>window.__world.state.stop);ok('key '+k+' -> '+i,await cur(p)===i&&st===i,`nav ${await cur(p)} world ${st}`);}
  await p.click('#short');await p.keyboard.press('k');await p.waitForTimeout(1200);ok('shortcuts off is respected',await cur(p)===0);
  await p.click('#light');ok('lighting changes',await p.textContent('#light span')==='Wave');
  await p.click('#sound');ok('sound toggles',await p.textContent('#sound')==='Sound on');ok('no errors (keys)',!p.errs.length,p.errs.join('|'));},
 async press(){const p=await open(b,D);await p.click('#keys a[href="#ship"]');await p.waitForTimeout(1500);
  const n=await p.locator('.press button').count();for(let i=0;i<n;i++)await p.locator('.press button').nth(i).click();ok('only one card open',await p.locator('.press [aria-expanded=true]').count()===1);await p.waitForTimeout(700);await shot(p,'x-press');
  await p.locator('#combos button').first().click();await p.waitForTimeout(200);await shot(p,'x-combo');
  await p.context().grantPermissions(['clipboard-read','clipboard-write']);await p.click('#copy');await p.waitForTimeout(250);ok('copy email',await p.textContent('#copy')==='Copied');
  for(let i=0;i<4;i++){await p.locator('#work > .cap').nth(i).scrollIntoViewIfNeeded();await p.evaluate(i=>document.querySelectorAll('#work > .cap')[i].scrollIntoView({block:'center',behavior:'instant'}),i);await p.waitForTimeout(900);await shot(p,'c-'+i);}
  ok('video plays',await p.evaluate(()=>[...document.querySelectorAll('video')].some(v=>v.currentTime>0)));
  await p.evaluate(()=>document.querySelector('.path').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(600);await shot(p,'c-4');
  await p.evaluate(()=>document.querySelector('#extras').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(600);await shot(p,'c-5');ok('no errors (press)',!p.errs.length,p.errs.join('|'));},
 async mid(){const p=await open(b,D);await p.addStyleTag({content:'main{visibility:hidden}'});for(const [i,ms] of [[1,[250,500,800]],[2,[300,600,900]],[3,[300,600,900]]]){await p.evaluate(()=>window.__world.setLayout(()=>({fx:.5,fy:.55,zoom:1})));await p.evaluate(i=>window.__world.goTo(i),i);const t0=Date.now();for(let n=0;n<3;n++){await p.waitForTimeout(Math.max(0,ms[n]-(Date.now()-t0)));await shot(p,`j-${i}${n}`);}await p.waitForTimeout(1600);}
  const f=await p.evaluate(async()=>{let n=0,t=performance.now(),w=0,l=t;window.__world.goTo(6);while(performance.now()-t<3000){await new Promise(requestAnimationFrame);const x=performance.now();w=Math.max(w,x-l);l=x;n++;}return [Math.round(n/3),Math.round(w)];});console.log('INFO fps during jump',f[0],'worst frame ms',f[1]);},
 async reduced(){const p=await open(b,{...D,reducedMotion:'reduce'});await p.keyboard.press('k');await p.waitForTimeout(500);ok('reduced motion lands at once',await cur(p)===5&&await p.evaluate(()=>window.__world.state.stop===5&&!window.__world.state.busy));ok('videos stay paused',await p.evaluate(()=>[...document.querySelectorAll('video')].every(v=>v.paused)));},
 async flat(){const p=await open(nb,D);ok('no-WebGL page',await p.evaluate(()=>document.documentElement.classList.contains('flat')));await shot(p,'x-flat');await p.evaluate(()=>document.querySelector('#ship').scrollIntoView());await p.waitForTimeout(900);await shot(p,'x-flat2');},
 async phone(){const p=await open(b,M);await p.evaluate(()=>document.querySelector('#work .cap').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(900);await shot(p,'p-1');for(const [n,s] of [[2,'.who'],[3,'.path'],[4,'.flow'],[5,'.press'],[6,'#combos'],[7,'#extras'],[8,'#ask .sheet']]){await p.evaluate(s=>{document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'})},s);await p.waitForTimeout(900);await shot(p,'p-'+n);}
  const small=await p.evaluate(()=>[...document.querySelectorAll('a,button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<32).map(e=>e.className+':'+e.textContent.slice(0,20)));ok('tap targets',!small.length,small.join());},
 async og(){const p=await open(b,{viewport:{width:1200,height:630}});await p.addStyleTag({content:'.bar,.dock,.hint,.hero .cta,.skip{display:none!important}.hero-copy h1{font-size:96px!important}.lead{font-size:34px!important;max-width:520px}.sub{font-size:21px!important;max-width:480px}'});await p.waitForTimeout(1200);await p.screenshot({path:'public/og.jpg',type:'jpeg',quality:86});},
};
const only=process.argv[4]?.split(',');const list=Object.entries(jobs).filter(([n])=>!only||only.includes(n));
const go=async l=>{for(const [n,f] of l)await f().catch(e=>console.log('FAIL',n,e.message.split('\n')[0]));};
await Promise.all([0,1,2,3].map(k=>go(list.filter((_,i)=>i%4===k))));
await b.close();await nb.close();
