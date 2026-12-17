import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const page=await browser.newPage({viewport:{width:1280,height:900},offline:true,locale:'ja-JP',acceptDownloads:true});
const errors=[],dir='test-results/school';
await mkdir(dir,{recursive:true});
page.setDefaultTimeout(60000);
page.on('pageerror',e=>{errors.push(String(e));console.error(e);});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const button=name=>page.getByRole('button',{name,exact:true}).first();
const screen=async name=>page.screenshot({path:dir+'/'+name+'.png'});
const click=async name=>button(name).click();
// Accelerate the browser clock. All movement and interaction still go through the UI.
await page.addInitScript(()=>{
 const raf=window.requestAnimationFrame.bind(window);
 let time=performance.now();
 window.requestAnimationFrame=callback=>raf(now=>{time=Math.max(time+100,now);callback(time);});
});
try{
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await button('ノラの部屋へ歩く').waitFor();
 await screen('welcome');
 await click('ノラの部屋へ歩く');
 await page.waitForFunction(()=>document.querySelector('#town').dataset.location==='a2');
 await screen('corridor');
 await page.waitForFunction(()=>document.querySelector('#town').dataset.location==='home');
 await screen('home');
 await page.click('#help');await click('放課後の制作室');
 assert.equal(await page.locator('[data-story]').count(),7);
 for(const [width,height] of [[320,568],[1280,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
  await screen('menu-'+width);
 }
 for(const key of ['voice','juice','paint','bell','meet','duty','roll']){
  await page.locator('[data-story="'+key+'"]').click();
  const until=Date.now()+180000;
  while(Date.now()<until){
   assert.deepEqual(errors,[]);
   const label=await page.evaluate(()=>{
    const b=document.querySelector('#guide-action');
    if(b.disabled)return '';
    const label=b.textContent;
    if(label==='次の寄り道を選ぶ'||label==='待つのをやめる')return label;
    b.click();
    const confirm=document.querySelector('#modal-body [data-suggested]')??[...document.querySelectorAll('#modal-body button')].find(i=>i.textContent==='やってみる');
    if(document.querySelector('dialog').open&&confirm)confirm.click();
    return label;
   });
   if(label==='次の寄り道を選ぶ')break;
   if(label)console.log(key,label);
   await page.waitForTimeout(150);
  }
  assert.equal(await page.locator('#guide-action').innerText(),'次の寄り道を選ぶ');
  await screen(key);await page.click('#guide-action');console.log('PASS',key);
 }
 await page.click('#close-modal');await page.click('#save-menu');
 const pending=page.waitForEvent('download');await click('セーブをJSONファイルで持ち出す');
 const file=dir+'/finished.json';await(await pending).saveAs(file);
 const save=JSON.parse(await readFile(file,'utf8'));assert.equal(save.contentVersion,'town-0.12.0');
 for(const n of [59,60,61,62,63,65,66,67,68])assert.ok(save.state.completions['C0'+n]);
 await page.locator('a[href="legacy/town-0.11.0.html"]').click();
 await button('工房の青い鳥').waitFor();
 assert.deepEqual(errors,[]);console.log('PASS offline, 9 residents, legacy, mobile and desktop');
}finally{await screen('last');await browser.close();}
