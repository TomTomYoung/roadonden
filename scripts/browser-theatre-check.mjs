import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const page=await browser.newPage({viewport:{width:1280,height:900},offline:true,locale:'ja-JP',acceptDownloads:true});
const dir='test-results/theatre',errors=[];
await mkdir(dir,{recursive:true});
page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(String(e)));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
const button=name=>page.getByRole('button',{name,exact:true}).first();
const click=name=>button(name).click();
const screen=name=>page.screenshot({path:dir+'/'+name+'.png'});
const begin=async()=>{await click('小劇場の二人');await click('二つ目のカップを案内');};
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  let time=performance.now();
  window.requestAnimationFrame=callback=>raf(now=>{time=Math.max(time+100,now);callback(time);});
});
async function play(variant){
  const deadline=Date.now()+360000;
  let restored=false;
  while(Date.now()<deadline){
    assert.deepEqual(errors,[]);
    const [label,id]=await page.locator('#guide-action').evaluate(b=>{
      if(b.disabled)return ['',''];
      const label=b.textContent,id=b.dataset.action;
      if(label!=='次の寄り道を選ぶ'&&label!=='待つのをやめる')b.click();
      return [label,id];
    });
    if(label==='次の寄り道を選ぶ')return;
    if(!label||label==='待つのをやめる'||label==='少し待つ'||label.endsWith('へ歩く')){
      await page.waitForTimeout(145);continue;
    }
    console.log(variant,id);
    if(id==='choose.pause'&&!restored&&variant==='line'){
      await page.click('#close-modal');await page.click('#save-menu');await click('保存');
      await page.reload();await click('保存した街から再開');await click('再開');
      await page.click('#notebook');await begin();restored=true;continue;
    }
    if(id==='choose.pause'){
      const text=await page.innerText('.script-page');
      assert.match(text,/初稿 8秒/);assert.match(text,/5秒/);assert.match(text,/6秒/);
      await screen('options-'+variant);
    }
    if(label.endsWith('に話す')){
      const choice=page.locator('#modal-body [data-suggested]');
      if(id==='choose.pause'){
        assert.equal(await choice.count(),0);
        await page.locator('#modal-body [data-opinion="choose.'+variant+'"]').click();
      }else{
        assert.equal(await choice.getAttribute('data-suggested'),id);
        await choice.click();
      }
    }else await click('やってみる');
    await page.waitForTimeout(290);
  }
  assert.fail(await page.innerText('#guide'));
}
try{
  for(const variant of ['pause','line']){
    await page.goto(pathToFileURL(path.resolve(process.env.THEATRE_GAME??'index.html')).href+'?play='+variant);
    if(variant==='line'){
      await click('工房の青い鳥');await page.locator('[data-story="curtain"]').click();
      await play('curtain');await page.click('#help');await begin();
    }else{
      await click('小劇場の二人');
      for(const [width,height] of [[320,568],[375,760],[1280,900]]){
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
        await screen('theatre-'+width);
      }
      await click('二つ目のカップを案内');
    }
    await play(variant);await page.click('#notebook');
    const text=await page.innerText('.script-page');
    assert.match(text,/半券/);assert.ok(text.includes(variant==='pause'?'取っ手のほう':'唇'));
    await screen('review-'+variant);await page.click('#close-modal');
    await page.click('#save-menu');const pending=page.waitForEvent('download');
    await click('セーブをJSONファイルで持ち出す');
    const file=dir+'/'+variant+'.json';await(await pending).saveAs(file);
    const save=JSON.parse(await readFile(file,'utf8'));
    assert.equal(save.contentVersion,'town-0.14.0');assert.equal(save.schemaVersion,2);
    for(const n of [69,70,71,72])assert.ok(save.state.completions['C0'+n]);
    assert.equal(save.state.objects['leaf.'+variant].custody.id,'cupMaster');
    assert.ok(save.state.facts['show.'+variant]);
    console.log('PASS',variant);
  }
  await page.locator('a[href="legacy/town-0.12.0.html"]').click();
  await button('放課後の制作室').waitFor();assert.equal(await button('小劇場の二人').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS offline, menus, both endings, reload, legacy');
}finally{await screen('last').catch(()=>{});await browser.close();}
