// Capture the current Mini renderer with fictional data; no desktop session required.
import { chromium } from 'playwright';
import {execFileSync} from 'node:child_process';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(root);
const app=express();app.use(express.static(root));
const server=await new Promise(resolve=>{const instance=app.listen(0,'127.0.0.1',()=>resolve(instance));});
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch();
try {
for(const language of ['vi','en']){
 const page=await browser.newPage({viewport:{width:360,height:650},deviceScaleFactor:2});
 await page.addInitScript(({language})=>{
 const base={language,dark:true,pinned:true,compact:false,mode:'debug',tokens:{'--surface':'#171a18','--surface-hover':'#202522','--text':'#edf3ed','--muted':'#a6b5a9','--border':'#344037','--accent':'#c0f58b','--accent-ink':'#23321a'},focus:{remaining:1500},task:{project:'Flutter Commerce · MOB-42',title:language==='vi'?'Hoàn thiện màn thanh toán':'Finish the checkout screen',done:3,total:5},debug:{deviceCount:3,sessions:2,devices:[]},debugControls:{flutter:true,canRun:true,canControl:true,selected:2,flavor:'dev',target:'lib/main_dev.dart',profileId:'dev',profiles:[{id:'dev',name:'Flutter Dev',source:'ide',flavor:'dev'},{id:'prod',name:'Flutter Prod',source:'ide',flavor:'prod'}]},quickBuild:{project:'flutter_commerce',android:true,ios:true,platform:'android',environment:'dev',canBuild:true,profiles:[],profile:'Android Dev'},utility:{enabled:true,count:3,awake:false,item:{text:'https://snapkit.vn'}}};
 window.snapkitMini={state:async()=>base,onState:cb=>window.captureState=mode=>cb({...base,mode}),fit:()=>{},action:async()=>base};
 },{language});
 await page.goto(origin+'/apps/desktop/src/mini/mini.html');
 await page.waitForFunction(()=>document.querySelector('#debug-title').textContent==='flutter_commerce');
 for(const [mode,key] of [['debug','kit-mini-debug'],['focus','kit-mini'],['utility','kit-mini-tools']]){
  await page.evaluate(mode=>window.captureState(mode),mode);
  await page.waitForTimeout(150);
  const height=await page.locator('#'+mode+'-panel').evaluate(el=>Math.ceil(el.offsetTop+el.scrollHeight+2));
  await page.setViewportSize({width:360,height});
  const file=`/tmp/${key}-${language}.png`;await page.screenshot({path:file,animations:'disabled'});
  const out=`apps/website/assets/visual/${key}${language==='vi'?'-vi':''}.webp`;
  execFileSync('python3',['-c','from PIL import Image; import sys; Image.open(sys.argv[1]).save(sys.argv[2],"WEBP",quality=90,method=6)',file,out]);
  if(mode==='debug')execFileSync('cp',[out,out.replace('kit-mini-debug','debug-controls')]);
  await page.setViewportSize({width:360,height:650});
 }
 await page.close();
}
} finally { await browser.close(); server.close(); }
