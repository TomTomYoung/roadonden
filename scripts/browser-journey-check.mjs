// Exercise only the standalone build and player-facing controls.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const modules=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??(modules?path.join(modules,'playwright/index.mjs'):'playwright'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const page=await browser.newPage({viewport:{width:1280,height:900},locale:'ja-JP',acceptDownloads:true});
page.setDefaultTimeout(90000);
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
const click=name=>page.getByRole('button',{name,exact:true}).first().click();
const at=id=>page.waitForFunction(id=>document.querySelector('#town').dataset.location===id,id);
const waitTitle=id=>page.waitForFunction(id=>document.querySelector('dialog').open&&document.querySelector('#modal-title').textContent.includes(id),id);
const close=()=>page.click('#close-modal');
const file=async()=>{
 const waiting=page.waitForEvent('download');
 await click('セーブをJSONファイルで持ち出す');
 const download=await waiting;
 return JSON.parse(await readFile(await download.path(),'utf8'));
};
const load=async buffer=>{
 await page.locator('input[type=file]').setInputFiles({name:'town.json',mimeType:'application/json',buffer});
 await page.waitForSelector('dialog[open]',{state:'hidden'});
};
async function meet(term,person){
 await page.click('#map');
 await page.getByRole('searchbox',{name:'場所を検索'}).fill(term);
 await page.locator('[data-person="'+person+'"]').click();
}
try{
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await click('街を歩く');
 await page.click('#pace');await page.click('#far-view');
 await page.click('#wanders');
 await page.locator('.walk-note').filter({hasText:'冬のコート'}).click();
 await at('a1');
 await page.click('#save-menu');
 await click('保存');
 assert.match(await page.locator('.save-row').first().innerText(),/第1日/);
 const saved=await file();
 assert.deepEqual(saved.outing.target.place,'packing');
 assert.equal(saved.outing.guide,'walk:case');
 assert.ok(saved.state.actions.some(a=>a.definitionId.startsWith('walk.player.'))||
   saved.state.pending.some(p=>p.command.actionId?.startsWith('walk.player.')));
 console.log('PASS save on the way to the east end',saved.state.tick);
 await page.reload();await click('保存した街から再開');await click('再開');
 assert.equal(await page.locator('#pace').innerText(),'歩行 ×4');
 assert.match(await page.locator('#lead').innerText(),/冬のコート/);
 await at('packing');
 await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('足を止め'));
 console.log('PASS manual reload, restored target, speed, guide and arrival');
 await page.click('#notebook');await click('住民ごとの記録');
 const cards=page.locator('[data-resident]');
 assert.equal(await cards.count(),100);
 await click('未確認');
 await page.getByRole('searchbox',{name:'住民と会話を検索'}).fill('のら');
 await page.locator('[data-resident=C001] summary').click();
 await click('会いに行く');await page.click('#save-menu');
 const visit=await file();assert.equal(visit.outing.target.person,'C001');
 await load(Buffer.from(JSON.stringify(visit)));
 await waitTitle('ノラ');assert.equal(await page.locator('#town').getAttribute('data-location'),'home');
 await close();
 console.log('PASS JSON reload and automatic conversation at the correct address');
 await meet('エヴリン','C092');
 await meet('メイベル','C005');await waitTitle('メイベル');
 assert.equal(await page.locator('#town').getAttribute('data-location'),'market');await close();
 await meet('エヴリン','C092');
 await page.waitForSelector('#cancel:visible');await page.click('#cancel');
 await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('足を止め'));
 await page.click('#save-menu');
 assert.equal((await file()).outing.target,null);
 console.log('PASS redirection mid-leg and finish-current-leg cancellation');
 if(process.env.END_SAVE){
  await load(gunzipSync(await readFile(process.env.END_SAVE)));
  await click('管理人室の前で、少し休む');
  await click('鍵を返して、街を出る');
  await waitTitle('鍵を返す日');await click('この街をもう少し歩く');
  await page.click('#save-menu');await click('保存');
  assert.match(await page.locator('.save-row').first().innerText(),/100人達成/);
  await click('再開');await page.click('#memory');
  await click('最後の日を読み返す');await waitTitle('鍵を返す日');
  assert.match(await page.innerText('#modal-body'),/小さな札のついた鍵/);
  await click('この街をもう少し歩く');
  await page.click('#notebook');await click('住民ごとの記録');await click('会話あり');
  await page.getByRole('searchbox',{name:'住民と会話を検索'}).fill('野菜の包み');
  assert.ok(await cards.count()>0);
  console.log('PASS importing a 100-resident town, returning the key and resuming after the ending');
 }
 assert.deepEqual(errors,[]);
} catch(error) {
 console.error(errors,await page.locator('#town').getAttribute('data-location'),await page.innerText('#activity'),await page.locator('#toast').textContent(),await page.locator('#modal-title').textContent());
 throw error;
} finally {await browser.close()}
