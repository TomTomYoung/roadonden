import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.PLAYWRIGHT_MODULE ?? (process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
  ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright/index.mjs') : 'playwright');
const {chromium}=await import(modulePath);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
await mkdir('test-results',{recursive:true});
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,locale:'ja-JP'});
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const choose=name=>page.getByRole('button',{name,exact:true}).first().click();
const action=page.locator('#guide-action');
const next=async (id,location)=>{
 await page.waitForFunction(([id,location])=>{
  const b=document.querySelector('#guide-action');
  return !b.disabled&&b.dataset.action===id&&document.querySelector('#town').dataset.location===location;
 },[id,location],{timeout:20000});
};
async function interact(id,location){
 await next(id,location);
 await action.click();
 const first=page.locator('#modal-body .stack button').first();
 assert.equal(await first.getAttribute('data-suggested'),id);
 await first.click();
 console.log('PASS',id,location);
}
async function balloon(actor,kind,words){
 const box=page.locator('#balloon[data-actor="'+actor+'"][data-kind="'+kind+'"]');
 await box.waitFor({state:'visible',timeout:15000});
 assert.match(await box.innerText(),words);
 const tail=box.locator('.balloon-tail');
 assert.equal(await tail.evaluate(t=>t.hidden),false);
 assert.equal(await tail.locator('i').count(),kind==='speech'?1:3);
 assert.ok(await box.evaluate(b=>{
  const r=b.getBoundingClientRect();
  return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
 }));
}
try {
 await page.goto(pathToFileURL(path.resolve('index.html')).href,{timeout:90000});
 await page.waitForSelector('dialog[open]');
 for(const [width,height] of [[320,568],[1280,800],[375,760]]){
  await page.setViewportSize({width,height});
  const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
   document.querySelector('#modal').scrollHeight<=document.querySelector('#modal').clientHeight+1 &&
   [...document.querySelectorAll('#modal-body button')].every(e=>e.getBoundingClientRect().bottom<=innerHeight));
  assert.ok(fit,'welcome actions must fit at '+width);
  await page.screenshot({path:'test-results/welcome-'+width+'.png'});
 }
 await choose('保存した街から再開');
 assert.equal(await page.getByRole('button',{name:'保存',exact:true}).count(),0);
 await choose('最初の画面に戻る');
 await choose('ノラの部屋へ歩く');
 await page.waitForFunction(()=>document.querySelector('#town').dataset.location==='a1');
 await page.click('#notebook');await page.click('#close-modal');
 await next('talk.nora','home');
 await page.screenshot({path:'test-results/guide-home.png'});
 await interact('talk.nora','home');
 await balloon('C001','speech',/201号室/);
 await page.setViewportSize({width:1280,height:800});
 await page.click('#far-view');
 await page.waitForSelector('#town:visible');
 await balloon('C001','speech',/201号室/);
 const before=await page.locator('#balloon i').boundingBox();
 await page.click('#zoom-in');
 await page.waitForFunction(()=>JSON.parse(document.querySelector('#town').dataset.camera).zoom>1);
 await balloon('C001','speech',/201号室/);
 const after=await page.locator('#balloon i').boundingBox();
 assert.ok(Math.abs(before.y-after.y)>10 || Math.abs(before.x-after.x)>10);
 await page.click('#close-view');
 await page.waitForSelector('#scene:visible');
 await page.locator('#scene').focus();
 await page.keyboard.press('Escape');
 await page.locator('#balloon').waitFor({state:'hidden'});
 await page.setViewportSize({width:375,height:760});
 await interact('offer.delivery','home');
 await interact('talk.permission','home');
 await next('tell.order','home');
 await page.click('#map');
 const search=page.getByRole('searchbox',{name:'場所を検索'});
 const places=page.locator('#modal-body .stack button');
 const initial=await places.allTextContents();
 await search.fill('めいべる　ぐりーん');assert.match(await places.first().innerText(),/メイベル食品店/);
 await search.fill('Ａ棟２０１');assert.match(await places.first().innerText(),/フィンチ家/);
 await search.fill('xyzzy');assert.equal(await places.count(),0);
 await search.fill('');assert.deepEqual(await places.allTextContents(),initial);
 await page.click('#close-modal');
 await action.click();
 await interact('tell.order','market');
 await next('tell.permission','market');
 await page.click('#save-menu');await choose('保存');await page.click('#close-modal');
 await page.reload({timeout:90000});await choose('保存した街から再開');await choose('再開');
 assert.ok(await page.locator('#guide').isVisible(),'the guide should resume with the save');
 await interact('tell.permission','market');
 await interact('take.package','market');
 await balloon('player','thought',/包みを預かった/);
 await next('deliver.package','market');
 await page.click('#inventory');assert.match(await page.innerText('#modal-body'),/野菜の包み/);await page.click('#close-modal');
 await balloon('player','thought',/包みを預かった/);
 await page.keyboard.press('Enter');
 await page.locator('#balloon').waitFor({state:'hidden'});
 await action.click();
 await interact('deliver.package','home');
 await next('tell.receipt','home');
 await action.click();
 await interact('tell.receipt','market');
 await page.waitForFunction(()=>document.querySelector('#guide-title').textContent.includes('配達完了'));
 await action.click();assert.match(await page.innerText('#modal-body'),/ノラは野菜の包みを実際に受け取った/);
 await page.locator('.conversations summary').click();
 const recent=await page.innerText('.conversations');
 assert.match(recent,/これで今日の店じまいができるわ/);
 assert.match(recent,/メイベルには、支払済み/);
 assert.doesNotMatch(recent,/C00[1-9]|tell\.|offer\./);
 await page.click('#close-modal');
 assert.ok(await page.locator('#guide').isHidden());
 assert.deepEqual(errors,[]);
 console.log('PASS welcome, route, search, reload, receipt, notebook and offline assets');
} catch (e) {
 console.log(await page.locator('#guide').innerText(), await page.locator('#town').getAttribute('data-location'),await page.locator('#toast').textContent());
 await page.screenshot({path:'test-results/guide-failure.png'});throw e;
} finally {await browser.close();}
