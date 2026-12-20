import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
  ?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright/index.mjs'):'playwright'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const context=await browser.newContext({viewport:{width:1280,height:900},locale:'ja-JP',acceptDownloads:true});
const page=await context.newPage();
await mkdir('test-results',{recursive:true});
page.setDefaultTimeout(60000);
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const button=name=>page.getByRole('button',{name,exact:true}).first();
const pick=async()=>{await button('市場通りの寄り道').click();await page.locator('.market-row').first().click();};
const guide=page.locator('#guide-action');
async function advance(id,where) {
 await page.waitForFunction(([id,where])=>{
   const b=document.querySelector('#guide-action');
   return !b.disabled&&b.dataset.action===id&&document.querySelector('#town').dataset.location===where
     &&/に話す$/.test(b.textContent);
 },[id,where]);
 await guide.click();
 const item=page.locator('#modal-body [data-suggested]');
 assert.equal(await item.getAttribute('data-suggested'),id);
 if(id==='offer.queue.courier')assert.ok(await button('七番を取ったら、ジャックを迎えに行ってもらう').isVisible());
 await item.click();
 console.log('PASS',id);
}
async function walk(){
 await page.waitForFunction(()=>{const b=document.querySelector('#guide-action');return !b.disabled&&b.textContent.endsWith('へ歩く');});
 await guide.click();
}
async function exportGame(){
 await page.click('#save-menu');const d=page.waitForEvent('download');
 await button('セーブをJSONファイルで持ち出す').click();
 const dest='test-results/market-play.json';await (await d).saveAs(dest);
 const save=JSON.parse(await readFile(dest,'utf8'));
 await page.click('#close-modal');return save;
}
try{
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await button('市場通りの寄り道').click();assert.equal(await page.locator('.market-row').count(),7);
 for(const [width,height] of [[320,568],[1280,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
  await page.screenshot({path:'test-results/market-menu-'+width+'.png'});
 }
 await page.locator('.market-row').first().click();
 await advance('queue.askJack','breadLine');await advance('queue.askHazel','breadLine');
 await page.screenshot({path:'test-results/market-line.png'});
 await walk();await advance('queue.askGiles','bakery');await walk();await advance('queue.tell','breadLine');
 await advance('offer.queue.courier','breadLine');await walk();await advance('queue.takeStub','bakery');
 await page.waitForFunction(()=>document.querySelector('#guide-action').dataset.action==='queue.showStub');
 await page.click('#inventory');assert.match(await page.innerText('#modal-body'),/七番の半券/);await page.click('#close-modal');
 await page.click('#save-menu');await button('保存').click();
 const legacy=await page.locator('a[href="legacy/town-0.8.0.html"]').getAttribute('href');
 const old=await page.context().newPage();await old.goto(new URL(legacy,page.url()).href);
 await old.getByRole('button',{name:'街を歩く',exact:true}).click();assert.equal(await old.locator('#town').getAttribute('data-assets-ready'),'208');await old.close();
 await page.reload();await button('保存した街から再開').click();await button('再開').click();
 await page.click('#help');await pick();await advance('queue.showStub','breadLine');
 await walk();await page.waitForFunction(()=>document.querySelector('#guide-title').textContent.includes('完了'));
 await page.screenshot({path:'test-results/market-hop.png'});
 const save=await exportGame();assert.equal(save.contentVersion,'town-0.13.0');
 assert.ok(save.state.completions.C035);assert.ok(!save.state.completions.C029);assert.equal(save.state.objects.lineStub.custody.id,'C035');
 assert.equal(save.state.actors.C035.locationId,'hopscotch');assert.ok(!save.state.facts['bread.baked']);
 assert.deepEqual(errors,[]);
 console.log('PASS seven walks, 320/1280 layout, v8 reopening, save with stub, Jack plays before baking');
} catch(e){
 console.log(await page.locator('#guide').innerText(),await page.locator('#modal-title').textContent(),await page.locator('#town').getAttribute('data-location'),await page.locator('#toast').textContent(),errors);
 await page.screenshot({path:'test-results/market-error.png'});throw e;
} finally {await browser.close();}
