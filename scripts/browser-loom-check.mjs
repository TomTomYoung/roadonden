import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const context=await browser.newContext({viewport:{width:1280,height:900},offline:true,locale:'ja-JP',acceptDownloads:true});
const page=await context.newPage(),errors=[];
page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(String(e)));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const button=name=>page.getByRole('button',{name,exact:true}).first();
const guide=page.locator('#guide-action');
const paths=(process.env.LOOM_PATHS??'bird,water,close,curtain,box').split(',');
const dir='test-results/loom-'+paths[0];await mkdir(dir,{recursive:true});
const pick=async key=>{await button('工房の青い鳥').click();await page.locator('[data-story="'+key+'"]').click();};
const screen=async name=>page.screenshot({path:dir+'/'+name+'.png'});
let restored=false;
async function play(key){
 const completed={bird:'C051',water:'C055',close:'C049',curtain:'C071',box:'C058'}[key];
 const started=Date.now();
 while(Date.now()-started<360000){
  await page.waitForFunction(()=>!document.querySelector('#guide-action').disabled);
  const [label,id,here,disabled]=await guide.evaluate(b=>[b.textContent,b.dataset.action,document.querySelector('#town').dataset.location,b.disabled]);
  if(disabled)continue;
  // An NPC can arrive or reply while Playwright is preparing the next click.
  // Click only if the visible action still matches the text just read.
  const clickCurrent=()=>guide.evaluate((b,[label,id])=>{
   if(b.disabled||b.textContent!==label||b.dataset.action!==id)return false;
   b.click();return true;
  },[label,id]);
  if(label==='次の寄り道を選ぶ'||label==='手帳を開く')break;
  if(label==='待つのをやめる'||label==='少し待つ'){await page.waitForTimeout(380);continue;}
  if(label.endsWith('へ歩く')){await clickCurrent();await page.waitForTimeout(300);continue;}
  if(id==='bird.turn'&&!restored){
   assert.equal(await page.locator('#loom-detail').getAttribute('data-side'),'turned');await screen('turned');await page.click('#save-menu');await button('保存').click();
   await page.reload();await button('保存した街から再開').click();await button('再開').click();
   await page.click('#help');await pick(key);restored=true;continue;
  }
  if(['bird.flip','bird.turn','lid.visit','hem.cue','hem.blue','hem.rust','jug.repair'].includes(id))await screen(id);
  if(!await clickCurrent())continue;
  if(label.endsWith('に話す')){
   const option=page.locator('#modal-body [data-suggested]');
   assert.equal(await option.getAttribute('data-suggested'),id);
   if(id==='jug.repair'&&process.env.LOOM_SPLIT)await button('白と青の水差しに一杯ずつ分けてもらう').click();
   else await option.click();
  }else await button('やってみる').click();
  console.log('ACTION',id==='jug.repair'&&process.env.LOOM_SPLIT?'jug.split':id,here);
  await page.waitForTimeout(420);
 }
 assert.equal(await guide.innerText(),'次の寄り道を選ぶ');await screen(key+'-end');
 await page.click('#save-menu');const pending=page.waitForEvent('download');await button('セーブをJSONファイルで持ち出す').click();
 const file=dir+'/'+key+'.json';await(await pending).saveAs(file);const save=JSON.parse(await readFile(file,'utf8'));
 assert.equal(save.contentVersion,'town-0.13.0');assert.ok(save.state.completions[completed]);
 if(key==='bird'||key==='close'){
   assert.ok(save.state.completions.C050&&save.state.completions.C053);
   assert.equal(save.state.objects.birdSample.custody.id,'finished');
 }
 if(key==='water')assert.ok(save.state.facts[process.env.LOOM_SPLIT?'jug.split':'jug.repair']);
 if(key==='box')assert.equal(save.state.objects.firstRule.custody.id,'firstBox');
 if(key==='curtain'){
   assert.ok(save.state.completions.C072);
   assert.equal(save.state.objects[save.state.facts['bird.shelf']?'hemCloth':'hemRust'].custody.id,'theatreDrop');
 }
 await page.click('#close-modal');console.log('PASS',key,completed);
}
try{
 await page.goto(pathToFileURL(path.resolve(process.env.LOOM_GAME??'index.html')).href);
 await button('工房の青い鳥').click();assert.equal(await page.locator('.loom-row').count(),5);
 assert.equal(await page.locator('#town').getAttribute('data-assets-ready'),'252');
 for(const [width,height] of [[320,568],[1280,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
  await screen('menu-'+width);
 }
 for(const key of paths){
  await page.locator('[data-story="'+key+'"]').click();await play(key);await guide.click();
 }
 await page.click('#close-modal');
 if(paths.includes('bird')){
   assert.ok(restored);await page.click('#notebook');await page.locator('.sample-book').waitFor();await screen('book');
   await button('裏返す').click();await button('表に戻す').click();
   await page.setViewportSize({width:320,height:568});await screen('book-mobile');
   assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
   await page.click('#close-modal');await page.setViewportSize({width:1280,height:900});
 }
 await page.click('#save-menu');
 const legacy=await page.locator('a[href="legacy/town-0.10.0.html"]').getAttribute('href');
 await page.goto(new URL(legacy,page.url()).href);await button('街を歩く').click();
 assert.equal(await page.locator('#town').getAttribute('data-assets-ready'),'234');assert.deepEqual(errors,[]);
 console.log('PASS offline, prior yard build, 320px/1280px, paths:',paths.join(','));
}catch(e){
 console.log(await page.locator('#guide').innerText().catch(()=>''),await page.locator('#town').getAttribute('data-location').catch(()=>''),errors);
 await screen('error').catch(()=>{});throw e;
}finally{await browser.close();}
