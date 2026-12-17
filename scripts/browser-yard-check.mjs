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
const paths=(process.env.YARD_PATHS??'boat,haul,net,lane,wash,tow,skiff').split(',');
const dir='test-results/yard-'+paths[0];await mkdir(dir,{recursive:true});
const pick=async key=>{await button('工房裏の午後').click();await page.locator('[data-story="'+key+'"]').click();};
const screen=async name=>page.screenshot({path:dir+'/'+name+'.png'});
let restored=false;
async function play(key){
 const completed={boat:'C043',net:'C042',wash:'C041',lane:'C046',skiff:'C047',tow:'C040',haul:'C038',fare:'C043'}[key];
 const started=Date.now();
 while(Date.now()-started<360000){
  await page.waitForFunction(()=>!document.querySelector('#guide-action').disabled);
  const [label,id,here]=await page.evaluate(()=>[document.querySelector('#guide-action').textContent,document.querySelector('#guide-action').dataset.action,document.querySelector('#town').dataset.location]);
  if(label==='次の寄り道を選ぶ'||label==='手帳を開く')break;
  if(label==='待つのをやめる'||label==='少し待つ'){await page.waitForTimeout(380);continue;}
  if(label.endsWith('へ歩く')){await guide.click();await page.waitForTimeout(300);continue;}
  if(id==='boat.tell'&&!restored){
   await screen('leaf');await page.click('#save-menu');await button('保存').click();
   await page.reload();await button('保存した街から再開').click();await button('再開').click();
   await page.click('#help');await pick('boat');restored=true;continue;
  }
  if(['boat.ask','lane.exit.0','offer.haul.agree','wash.glint'].includes(id))await screen(id);
  await guide.click();
  if(label.endsWith('に話す')){
   const option=page.locator('#modal-body [data-suggested]');
   assert.equal(await option.getAttribute('data-suggested'),id);
   await option.click();
  }else await button('やってみる').click();
  console.log('ACTION',id,here);
  await page.waitForTimeout(420);
 }
 assert.equal(await guide.innerText(),key==='fare'?'手帳を開く':'次の寄り道を選ぶ');await screen(key+'-end');
 await page.click('#save-menu');const pending=page.waitForEvent('download');await button('セーブをJSONファイルで持ち出す').click();
 const file=dir+'/'+key+'.json';await(await pending).saveAs(file);const save=JSON.parse(await readFile(file,'utf8'));
 assert.equal(save.contentVersion,'town-0.12.0');assert.ok(save.state.completions[completed]);
 if(key==='haul'){
  for(const who of ['C037','C038','C039','C042','C046'])assert.ok(save.state.completions[who]);
  assert.equal(save.state.objects.paintBox.custody.id,'freightHigh');assert.equal(save.state.objects.cartBody.custody.id,'cartBay');
  assert.equal(save.state.objects.ring.custody.id,'washTub');
 }
 await page.click('#close-modal');console.log('PASS',key,completed);
}
try{
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 if(process.env.YARD_FARE_SAVE){
  await button('保存した街から再開').click();
  await page.locator('input[type=file]').setInputFiles(process.env.YARD_FARE_SAVE);
  await page.waitForFunction(()=>!document.querySelector('dialog[open]'));await page.click('#help');
 }
 await button('工房裏の午後').click();assert.equal(await page.locator('.yard-row').count(),7);
 assert.equal(await page.locator('#town').getAttribute('data-assets-ready'),'252');
 for(const [width,height] of [[320,568],[1280,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
  await screen('menu-'+width);
 }
 for(const key of paths){
  await page.locator('[data-story="'+key+'"]').click();await play(key);await guide.click();
  if(key==='fare'){
   await page.locator('.fare-card').waitFor();await screen('ticket');
   await page.setViewportSize({width:320,height:568});await screen('ticket-mobile');
   assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
  }
 }
 await page.click('#close-modal');await page.click('#save-menu');
 const legacy=await page.locator('a[href="legacy/town-0.9.0.html"]').getAttribute('href');
 await page.goto(new URL(legacy,page.url()).href);await button('街を歩く').click();
 assert.equal(await page.locator('#town').getAttribute('data-assets-ready'),'220');assert.deepEqual(errors,[]);
 console.log('PASS offline, prior market build, 320px/1280px, paths:',paths.join(','));
}catch(e){
 console.log(await page.locator('#guide').innerText().catch(()=>''),await page.locator('#town').getAttribute('data-location').catch(()=>''),errors);
 await screen('error').catch(()=>{});throw e;
}finally{await browser.close();}
