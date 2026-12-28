// Re-makes public/og.jpg and the still used when 3D is not available.
import { chromium } from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const go=async(vp,css,path,o)=>{const p=await b.newPage({viewport:vp});await p.goto('http://localhost:4173/');await p.waitForSelector('html.ready');await p.addStyleTag({content:css});await p.waitForTimeout(1100);await p.evaluate(()=>window.__world.react('wave'));await p.waitForTimeout(+process.argv[2]||900);await p.screenshot({path,...o});};
await Promise.all([
 go({width:1200,height:630},'.bar,.dock,.hint,.hero .cta,.skip{display:none!important}.hero-copy h1{font-size:96px!important}.lead{font-size:34px!important;max-width:520px}.sub{font-size:21px!important;max-width:480px}','public/og.jpg',{type:'jpeg',quality:86}),
 go({width:1440,height:810},'main,.bar,.dock{visibility:hidden}',process.argv[3],{type:'png'}),
]);
await b.close();
