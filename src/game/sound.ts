import {blockPlaceById} from '../content/block.ts';
import type {EventRecord,WorldState} from '../core/types.ts';
import {arrange,type Theme} from './score.ts';
import {Instruments,bus,ease} from './instruments.ts';
import {perform} from './effects.ts';
import {caption,streetCues,themeAt,type Cue,type Effect,type Leg} from './street-cues.ts';

export const audioKey='roadonden:sound:1';
export const defaults={on:true,captions:false,music:76,fx:74,street:68};
export type Mix=typeof defaults;
export function readMix(raw:string|null):Mix{
 try{
  const data=JSON.parse(raw??'{}');
  const level=(name:Exclude<keyof Mix,'on'|'captions'>)=>Number.isFinite(data[name])?
    Math.max(0,Math.min(100,Math.round(data[name]))):defaults[name];
  return {captions:data.captions===true,on:typeof data.on==='boolean'?data.on:true,music:level('music'),fx:level('fx'),street:level('street')};
 }catch{return {...defaults}}
}
const scores=new Map<Theme,ReturnType<typeof arrange>>();
function score(id:Theme){
 if(!scores.has(id))scores.set(id,arrange(id));
 return scores.get(id)!;
}

// Absolute timestamps keep the pulse independent of draw rate, menus and x4.
// Look ahead across the loop boundary, discarding missed beats after a long task.
export class Player {
 private start:number;
 private index=0;
 private part:ReturnType<typeof arrange>;
 private out:GainNode;
 private synth:Instruments;
 constructor(synth:Instruments,id:Theme,now:number,fade:boolean){
  this.part=score(id);this.synth=synth;this.start=now+.034;
  this.out=bus(synth.music.context,synth.music,fade?0:1);
  if(fade)ease(this.out.gain,1,now,.29);
 }
 fade(now:number){
  const out=this.out;
  ease(out.gain,0,now,.21);window.setTimeout(()=>out.disconnect(),1700);
 }
 schedule(now:number){
  const {duration,notes}=this.part;
  if(now>this.start+duration){
   this.start+=Math.floor((now-this.start)/duration)*duration;this.index=0;
  }
  while(this.start+notes[this.index]!.at<now+.38){
   const note=notes[this.index]!,when=this.start+note.at;
   if(when>=now-.015)this.synth.play(this.out,Math.max(now,when),note);
   if(++this.index===notes.length){this.start+=duration;this.index=0}
  }
 }
}
export class StreetSound {
 mix:Mix={...defaults};
 private ctx?:AudioContext;
 private synth?:Instruments;
 private player:Player|undefined;
 private song:Theme|undefined;
 private local:Theme='west';
 private override:Theme|undefined;
 private menu=false;
 private paused=false;
 private hush=false;
 private running=false;
 private failed=false;
 private timer=0;
 private last=new Map<Effect,number>();
 private captionTimer=0;
 private warn:(text:string)=>void;
 constructor(warn:(text:string)=>void){
  this.warn=warn;
  try{this.mix=readMix(localStorage.getItem(audioKey))}catch{/* session only */}
 }
 get theme(){return this.override??this.local}
 // Audio failures must never interrupt the simulation or a save.
 private fault(){
  if(this.failed)return;
  if(this.synth)this.synth.master.gain.value=0;
  this.failed=true;this.running=false;
  window.clearInterval(this.timer);
  this.warn('音を再生できません。音を切ってから入れ直すと再試行できます。');
 }
 private pump=()=>{
  if(!this.running||this.ctx?.state!=='running'||!this.synth)return;
  try{
   const time=this.ctx.currentTime;
   if(this.song!==this.theme){
    this.player?.fade(time);
    this.player=new Player(this.synth,this.theme,time,!!this.player);
    this.song=this.theme;
   }
   this.player?.schedule(time);
  }catch{this.fault()}
 };
 private levels(){
  if(!this.synth||!this.ctx)return;
  const b=this.synth,t=this.ctx.currentTime;
  const visible=this.mix.on&&!document.hidden&&!this.failed;
  const duck=this.override?1:this.hush?.12:this.paused?.28:this.menu?.54:1;
  ease(b.master.gain,visible?1:0,t,.014);
  ease(b.music.gain,this.mix.music*.013*duck,t,this.hush?.065:.135);
  ease(b.fx.gain,this.mix.fx*.013,t);
  ease(b.street.gain,this.mix.street*.014*(this.menu||this.paused?.32:1),t);
 }
 // Called synchronously from the gesture. Do not create a context while muted.
 unlock(){
  if(!this.mix.on||this.failed||document.hidden)return;
  if(this.running&&this.ctx?.state==='running')return;
  try{
   const ac=this.ctx??=new AudioContext();
   if(!this.synth){
    this.synth=new Instruments(ac);
    this.synth.music.gain.value=this.mix.music*.013;
    this.synth.street.gain.value=this.mix.street*.014;
    this.synth.fx.gain.value=this.mix.fx*.013;
   }
   if(ac.state!=='running')void ac.resume().then(this.pump).catch(()=>this.fault());
   if(!this.running){
    this.running=true;this.levels();
    this.timer=window.setInterval(this.pump,70);
   }
   this.pump();
  }catch{this.fault()}
 }
 focus(menu:boolean,paused:boolean){
  this.menu=menu;this.paused=paused;
  if(!menu)this.override=undefined;
  if(document.hidden||!this.mix.on){
   this.running=false;window.clearInterval(this.timer);
   if(this.ctx?.state==='running')void this.ctx.suspend().catch(()=>{});
  }else if(this.ctx&&!this.running)this.unlock();
  this.levels();this.pump();
 }
 change(update:Partial<Mix>){
  this.mix=readMix(JSON.stringify({...this.mix,...update}));
  if(!this.mix.captions)this.subtitle('');
  if(this.mix.on){this.failed=false;this.unlock()}
  this.focus(this.menu,this.paused);
  try{localStorage.setItem(audioKey,JSON.stringify(this.mix))}
  catch{this.warn('音の設定は、この画面を閉じるまで有効です。')}
 }
 preview(id?:Theme){
  this.override=id;this.levels();this.pump();
 }
 private emit(cue:Cue){
  if(!this.running||!this.synth||!this.ctx||!this.mix.on||document.hidden)return;
  const time=this.ctx.currentTime;
  const limit=cue.effect==='accept'?.6:cue.effect==='door'?.28:cue.effect==='keyboard'?.16:.065;
  if(time-(this.last.get(cue.effect)??-1)<limit)return;
  this.last.set(cue.effect,time);
  perform(this.synth,time+.008,cue);
 }
 effect(effect:Effect,ambient=false){
  try{this.emit({effect,scale:1,pan:0,ambient,variation:0})}catch{this.fault()}
 }
 private subtitle(text:string){
  const el=document.getElementById('sound-caption');
  if(!el||!text&&el.hidden)return;
  window.clearTimeout(this.captionTimer);
  if(el.textContent!==text)el.textContent=text;
  el.hidden=!text;
  if(text)this.captionTimer=window.setTimeout(()=>this.subtitle(''),2300);
 }
 locate(s:WorldState){
  this.subtitle('');
  this.local=themeAt(blockPlaceById.get(s.actors.player!.locationId)!,s.tick);
  this.hush=false;this.levels();this.pump();
 }
 play(s:WorldState,events:EventRecord[],leg:Leg,quick:boolean){
  try{
   this.local=themeAt(blockPlaceById.get(s.actors.player!.locationId)!,s.tick);
   if(!this.running&&!this.mix.captions)return;
   const {cues,hush}=streetCues(s,events,leg,quick);
   if(hush!==this.hush){this.hush=hush;this.levels()}
   if(this.mix.captions){
    const text=cues.map(caption).filter(Boolean).at(-1);
    if(text)this.subtitle(text);
   }
   for(const c of cues)this.emit(c);
  }catch{this.fault()}
 }
}
