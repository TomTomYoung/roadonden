import {type StreetSound,defaults} from './sound.ts';
import {songs,themes,type Theme} from './score.ts';

export function wireSound(audio:StreetSound,main:HTMLElement){
 const toggles='[data-audio-toggle]';
 function refresh(){
  for(const el of document.querySelectorAll<HTMLElement>(toggles)){
   el.setAttribute('aria-pressed',String(audio.mix.on));
   el.textContent=audio.mix.on?'音を切る':'音を入れる';
  }
 }
 function bind(el:HTMLElement){
  el.dataset.audioToggle='';
  el.onclick=()=>{audio.change({on:!audio.mix.on});refresh();if(audio.mix.on)audio.effect('click')};
  refresh();
 }
 bind(main);
 // A click also covers touch, keyboard button activation and assistive input.
 // A silent start must not play even the first attack of the opening chord.
 const unlock=(event:Event)=>{
  if(event.target instanceof Element&&event.target.closest(toggles))return;
  audio.unlock();
 };
 document.addEventListener('click',unlock,true);
 document.addEventListener('keydown',e=>{
  if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&['Enter','Escape',' ','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','m','e','i','j','w','a','s','d'].includes(e.key))unlock(e);
 },true);
 function toggle(parent:HTMLElement){
  const button=document.createElement('button');button.type='button';parent.append(button);bind(button);
 }
 function settings(parent:HTMLElement){
  const details=document.createElement('details'),title=document.createElement('summary');
  title.textContent='音量・試聴';details.className='sound-panel';details.append(title);parent.append(details);
  const row=document.createElement('div'),now=document.createElement('strong');
  row.className='mix-head';row.append(now);details.append(row);toggle(row);
  const draw=()=>{now.textContent='♪ '+songs[audio.theme].title};
  const sliders:Array<()=>void>=[];
  for(const [part,caption] of [['music','BGM'],['fx','効果音'],['street','環境音']] as const){
   const label=document.createElement('label'),name=document.createElement('span');
   const range=document.createElement('input'),value=document.createElement('span');
   range.type='range';range.min='0';range.max='100';range.setAttribute('aria-label',caption);
   name.textContent=caption;label.append(name,range,value);details.append(label);
   const show=()=>{range.value=String(audio.mix[part]);value.textContent=range.value+'%'};
   range.oninput=()=>{audio.change({[part]:range.valueAsNumber});show()};
   range.onchange=()=>{if(part==='fx')audio.effect('save');if(part==='street')audio.effect('loom',true)};
   show();sliders.push(show);
  }
  const select=document.createElement('select');
  select.setAttribute('aria-label','BGMを試聴');select.add(new Option('街の曲に戻す',''));
  for(const id of themes)select.add(new Option(songs[id].title,id));
  select.onchange=()=>{audio.preview((select.value||undefined) as Theme|undefined);draw()};
  const reset=document.createElement('button');
  reset.textContent='音量を戻す';reset.onclick=()=>{
   const {music,fx,street}=defaults;audio.change({music,fx,street});sliders.forEach(fn=>fn());
  };
  const controls=document.createElement('div');controls.className='mix-head';controls.append(select,reset);
  const note=document.createElement('small');note.textContent='試聴はこの欄を閉じるまで。音の設定はこのブラウザーに保存します。';
  const sub=document.createElement('label'),check=document.createElement('input');
  sub.className='caption-switch';check.type='checkbox';check.checked=audio.mix.captions;
  check.onchange=()=>audio.change({captions:check.checked});
  sub.append(check,'音の方向と種類を字幕で表示');
  details.append(controls,sub,note);
  details.ontoggle=()=>{
   if(!details.open&&details.isConnected){select.value='';audio.preview()}
   draw();
  };
  draw();
 }
 return {toggle,settings};
}
