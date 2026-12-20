import test from 'node:test';
import assert from 'node:assert/strict';
import {blockPlaces,blockPlaceById,travelTicks} from '../src/content/block.ts';
import {readMix,defaults,Player} from '../src/game/sound.ts';
import {themes,arrange,songs} from '../src/game/score.ts';
import {caption,themeAt,streetCues} from '../src/game/street-cues.ts';
import {remainingWalk} from '../src/game/outing.ts';
import {walkId} from '../src/content/dinner.ts';

const frame=(place,actions=[],tick=0)=>({tick,actions,actors:{player:{locationId:place}},facts:{},completions:{},pending:[]});
const action=(definitionId,elapsedTicks)=>({definitionId,elapsedTicks,phase:'running',id:1,resources:['actor:player']});
const audible=(s,leg=null,quick=false)=>streetCues(s,[],leg,quick).cues;
const has=(s,e)=>audible(s).some(c=>c.effect===e);

test('default enabled, explicit mute persists and corrupt local preferences stay bounded',()=>{
 assert.equal(defaults.on,true);
 for(const raw of [null,'null','{','123','[]'])assert.deepEqual(readMix(raw),defaults);
 assert.deepEqual(readMix('{"captions":true,"on":false,"music":0,"fx":120,"street":-3}'),{
  on:false,captions:true,music:0,fx:100,street:0});
});
test('six districts by day, night at 20:00 and the morning returns at 06:00',()=>{
 const districts=['west','market','craft','theatre','post','east'];
 assert.equal(blockPlaces.length,339);
 for(const p of blockPlaces){
  assert.ok(districts.includes(themeAt(p,2399)));
  assert.equal(themeAt(p,2400),'night');assert.equal(themeAt(p,8399),'night');
  assert.equal(themeAt(p,8400),themeAt(p,0));
 }
 districts.forEach((id,i)=>assert.equal(themeAt(blockPlaceById.get('avenue.'+i),0),id));
});
test('nine full-length arrangements with playable notes, contrasting sections and bounded stereo fields',()=>{
 assert.equal(themes.length,9);
 assert.equal(new Set(themes.map(id=>songs[id].tune)).size,9);
 for(const id of themes){
  const {notes,duration}=arrange(id);
  assert.ok(duration>=60&&duration<110);
  const parts=new Set(notes.map(n=>n.voice));
  assert.ok(parts.has('bass')&&parts.has(songs[id].lead)&&parts.has(songs[id].comp)&&parts.has('strings'));
  let t=0;
  for(const n of notes){
   assert.ok(n.at>=t&&n.at<duration&&n.at-t<60*songs[id].beats/songs[id].bpm&&n.duration>0&&n.level>0&&n.level<.25);
   assert.ok(Number.isFinite(n.key)&&Math.abs(n.pan)<=1);t=n.at;
  }
 }
});
test('real-time scheduling never duplicates the loop or plays missed measures in a burst',()=>{
 const times=[],gain={gain:{},connect(){}};
 const player=new Player({music:{context:{createGain:()=>gain}},play:(_,t)=>times.push(t)},'market',0,false);
 const {notes,duration}=arrange('market');
 for(let i=0;i<=Math.floor((duration-.38)*20);i++)player.schedule(i/20);
 player.schedule(duration-.35);
 assert.equal(times.length,notes.length);
 player.schedule(duration);assert.ok(times.length>notes.length);
 const count=times.length;player.schedule(duration);assert.equal(times.length,count);
 player.schedule(duration*12+3);assert.ok(times.length-count<16);
 assert.ok(times.slice(count).every(t=>t>=duration*12+3));
});
test('trial, short line and second cup match the stage cues, with no spoiler outside earshot',()=>{
 for(const [id,t,e] of [['show.pause',38,'cup'],['trial.line',28,'chord'],['cup.long',60,'bell']]){
  const a=action(id,t),room=id.startsWith('show')?'audience':'rehearsal';
  assert.ok(has(frame(room,[a]),e));assert.ok(!has(frame('inn',[a]),e));
  assert.ok(!has(frame(room,[action(id,t-1)]),e));
 }
 assert.ok(streetCues(frame('audience',[action('show.pause',19)]),[],null,false).hush);
 assert.ok(!streetCues(frame('inn',[action('show.pause',19)]),[],null,false).hush);
});
test('Rose plays through a shared wall and the vibration pads work on the listener side',()=>{
 const s=frame('martha',[action('quiet.test',5)]);
 s.facts['rose.sounding']=true;
 const plain=audible(s)[0];assert.equal(plain.effect,'keyboard');
 assert.match(caption(plain),/左から/);
 s.facts['pad.mounted']=true;assert.ok(audible(s)[0].scale<plain.scale/4);
 s.actors.player.locationId='basil';assert.equal(audible(s)[0].scale,.93);
 assert.ok(!audible(s,null,true).length);
});
test('the coach departs once and captions do not expose hidden state',()=>{
 const s=frame('shuttle',[],320);s.completions.C096={achievedAt:320};
 assert.ok(has(s,'coach'));s.tick++;assert.ok(!has(s,'coach'));
 assert.equal(caption({effect:'step'}),'');
});
test('feet and door vary by surface, with fewer steps in quick mode and no steps inside the lift',()=>{
 for(const [from,to,expected] of [['street','yard','grit'],['inn','a1','wood'],['a2','a1','stone']]){
  const leg={from,to,actorId:'player'},a=action(walkId('player',from,to),1),s=frame(from,[a]);
  assert.equal(audible(s,leg)[0].effect,expected);
  a.elapsedTicks=5;assert.equal(audible(s,leg,false).length,1);
  assert.equal(audible(s,leg,true).length,0);
 }
 const leg={from:'liftUpper',to:'liftGround',actorId:'player'};
 const a=action(walkId('player',leg.from,leg.to),0),s=frame(leg.from,[a]);a.pickupTicks=14;
 const heard=[];
 for(let t=0;t<38;t++){a.elapsedTicks=t;heard.push(...audible(s,leg).map(c=>[t,c.effect]))}
 assert.deepEqual(heard,[[0,'lift'],[14,'slide'],[18,'slide'],[20,'lift'],[34,'arrival'],[34,'slide']]);
});
test('remaining time includes a committed destination once, speed, pickups, and cancellation',()=>{
 const s=frame('inn'),id=walkId('player','inn','a1');
 const expected=remainingWalk(s,['a1','a2','home'],false);
 s.pending=[{command:{kind:'start',actionId:id,actorId:'player'}}];
 assert.deepEqual(remainingWalk(s,['a2','home'],false),expected);
 s.actions=[action(id,2)];s.pending=[];
 assert.equal(remainingWalk(s,['a2','home'],true).seconds,Math.ceil((travelTicks('inn','a1')+16+travelTicks('a2','home'))/40));
 assert.equal(remainingWalk(s,[],false).hops,1);
 const a=action(walkId('player','liftUpper','liftGround'),5);a.pickupTicks=14;
 assert.equal(remainingWalk(frame('liftUpper',[a]),[],false).seconds,4);
});
test('the loom stops on the agreed pause, then sounds exactly on the last stitch and cut',()=>{
 const s=frame('loom',[],9);assert.ok(has(s,'loom'));s.facts['bird.stop']=true;
 assert.ok(!has(s,'loom'));s.actions=[action('bird.cut',1)];assert.ok(has(s,'loom'));
 s.actions[0].elapsedTicks=24;assert.ok(has(s,'snip'));assert.ok(!has(s,'loom'));
});
test('one coin for Nina, four for Hazel and a separate sound when the marble reaches the bowl',()=>{
 for(const [id,count] of [['nina.paid',1],['queue.paid',4]]){
  const coin=audible(frame('bakery',[action(id,2)])).find(c=>c.effect==='coin');
  assert.equal(coin.variation,count);
 }
 assert.equal(audible(frame('playRoom',[action('roll.mark',1)]))[0].variation,0);
 assert.equal(audible(frame('playRoom',[action('roll.goal',7)]))[0].variation,1);
});
test('all 38 cues render finite, bounded voices with distinct transients and short tails',async()=>{
 const {perform}=await import('../src/game/effects.ts');
 const names='paper click accept refuse save receive knock stone wood grit door slide lift arrival paws loom keyboard clock bell cup chord curtain dance applause stamp coach ticket bird breeze cricket keys coin water oven marble snip chain crust'.split(' ');
 assert.equal(new Set(names).size,38);
 for(const effect of names){
  const calls=[];
  const synth={fx:'fx',street:'street',
   tone:(out,t,f1,f2,len,gain,pan)=>calls.push([out,t,f1,f2,len,gain,pan]),
   rustle:(out,t,hz,len,gain,pan)=>calls.push([out,t,hz,hz,len,gain,pan]),
   play:(out,t,n)=>calls.push([out,t,n.key,n.key,n.duration,n.level,n.pan])};
  perform(synth,0,{effect,scale:1,pan:.3,variation:1,ambient:true});
  assert.ok(calls.length>0,effect);
  for(const [out,t,start,end,duration,gain,pan] of calls){
   assert.equal(out,'street');assert.equal(pan,.3);
   assert.ok(t>=0&&start>0&&end>0&&duration>0&&duration+t<4.2&&gain>0&&gain<=.4,effect);
  }
 }
});
