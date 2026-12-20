// Inspect PCM at the actual connection to the output, not just a button label.
// No special autoplay flag. Use a clean context for each device.
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??(root?path.join(root,'playwright/index.mjs'):'playwright'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const url=pathToFileURL(path.resolve('index.html')).href;
const errors=[];
async function start(mobile=false){
 const page=await browser.newPage({viewport:mobile?{width:375,height:780}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect;
  window.taps=[];
  AudioNode.prototype.connect=function(...args){
   if(args[0]===this.context.destination){
    const m=this.context.createAnalyser();m.fftSize=4096;
    connect.call(this,m);window.taps.push(m);
   }
   return connect.apply(this,args);
  };
  window.peak=()=>{
   const a=window.taps[0];
   if(!a||a.context.state!=='running')return 0;
   const data=new Float32Array(a.fftSize);a.getFloatTimeDomainData(data);
   return data.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
  };
 });
 await page.goto(url);await page.waitForSelector('dialog[open]');
 return page;
}
try{
 const p=await start();
 const click=name=>p.getByRole('button',{name,exact:true}).first().click();
 const sound=()=>p.waitForFunction(()=>window.peak()>.009);
 assert.equal(await p.evaluate(()=>window.taps.length),0);
 await click('街を歩く');await sound();
 assert.equal(await p.textContent('#sound'),'音を切る');
 console.log('PASS default sound on first action, PCM peak',await p.evaluate(()=>window.peak()));
 await p.click('#sound');await p.waitForFunction(()=>window.taps[0].context.state==='suspended');
 await p.reload();await click('街を歩く');
 assert.equal(await p.textContent('#sound'),'音を入れる');
 assert.equal(await p.evaluate(()=>window.taps.length),0);
 await p.click('#sound');await sound();await p.click('#save-menu');await p.click('.sound-panel summary');
 const select=p.locator('.sound-panel select');
 assert.equal(await select.locator('option').count(),10);
 await select.selectOption('craft');await p.waitForFunction(()=>document.querySelector('.mix-head strong').textContent.includes('織り目'));
 await sound();
 await p.locator('.sound-panel input[type=checkbox]').check();
 for(const control of await p.locator('.sound-panel input[type=range]').all())await control.press('Home');
 await p.waitForTimeout(2400);
 assert.ok(await p.evaluate(()=>window.peak()<.0005));
 await p.reload();await click('街を歩く');await p.click('#save-menu');await p.click('.sound-panel summary');
 assert.deepEqual(await p.locator('.sound-panel input[type=range]').evaluateAll(rows=>rows.map(r=>r.valueAsNumber)),[0,0,0]);
 assert.ok(await p.locator('.caption-switch input').isChecked());
 await click('音量を戻す');await sound();
 await p.click('#close-modal');await p.click('#pace');await p.click('#wait');await p.waitForTimeout(1100);
 await sound();await p.click('#wait');
 await p.evaluate(()=>{
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await p.waitForFunction(()=>window.taps[0].context.state==='suspended');
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await sound();
 assert.equal(await p.evaluate(()=>window.taps.length),1);
 console.log('PASS mix persistence, preview, zero signal, fast-forward and visibility');
 await p.close();
 const m=await start(true);
 await m.locator('.welcome-hint button').tap();await m.getByRole('button',{name:'街を歩く',exact:true}).tap();
 assert.equal(await m.evaluate(()=>window.taps.length),0);
 await m.locator('#sound').tap();await m.waitForFunction(()=>window.peak()>.009);
 await m.locator('#save-menu').tap();await m.locator('.sound-panel summary').tap();
 assert.ok(await m.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+1));
 await m.locator('#close-modal').tap();await m.locator('#far-view').tap();await m.locator('#zoom-reset').tap();
 await m.waitForFunction(()=>JSON.parse(document.querySelector('#town').dataset.camera).zoom<.2);
 await m.locator('#town').scrollIntoViewIfNeeded();
 const cdp=await m.context().newCDPSession(m),rect=await m.locator('#town').boundingBox();
 const fingers=(type,span)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:span?[-1,1].map((sign,i)=>({id:i+1,x:rect.x+rect.width/2+span*sign,y:rect.y+rect.height/2})):[]});
 await fingers('touchStart',25);await fingers('touchMove',56);await fingers('touchMove',80);await fingers('touchEnd',0);
 await m.waitForFunction(()=>JSON.parse(document.querySelector('#town').dataset.camera).zoom>.44);
 assert.equal(await m.locator('#town').getAttribute('data-location'),'inn');
 assert.equal(await m.locator('#route-time').isVisible(),false);
 await m.locator('#map').tap();await m.locator('input[type=search]').fill('荷造りの部屋');await m.locator('[data-place=packing]').tap();
 await m.waitForFunction(()=>document.querySelector('#route-time').textContent.includes('区間'));
 const seconds=()=>m.locator('#route-time').evaluate(el=>Number(el.textContent.match(/約(\d+)秒/)[1]));
 const normal=await seconds();await m.locator('#pace').tap();assert.ok((await seconds())<normal/2);
 await m.locator('#cancel').tap();await m.waitForSelector('#route-time',{state:'hidden'});
 console.log('PASS touch mute, audio controls, two-finger zoom, walking time and stop');
 assert.deepEqual(errors,[]);
} finally {await browser.close()}
