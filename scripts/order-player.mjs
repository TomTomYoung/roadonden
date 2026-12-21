// Headless input driver. Only send the same commands available to the player.
import assert from 'node:assert/strict';
import {Simulation,prepareContent} from '../src/core/engine.ts';
import {check} from '../src/core/conditions.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as content,interactions,P,playerRoute,walkId} from '../src/content/dinner.ts';

export const defs=new Map(content.actions.map(a=>[a.id,a]));
export const menu=new Map(interactions.map(i=>[i.id,i]));
export const residents=content.actors.filter(a=>a.kind==='resident').map(a=>a.id);
export const names=new Map(content.actors.map(a=>[a.id,a.displayName]));
export function randomSource(seed){
 let n=seed;
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function ready(s,id){
 const d=defs.get(id),item=menu.get(id);
 assert.ok(d&&d.actorIds.includes(P)&&(item||d.movement?.actorId===P),id);
 if(item&&!check(item.visible,s))return false;
 if(item?.who){
  if(['C017','C018','C024'].includes(item.who)&&s.completions[item.who])return false;
  if(s.actions.some(a=>{const def=defs.get(a.definitionId);return def.movement&&def.actorIds.includes(item.who)}))return false;
 }
 return check(d.startGuard,s)&&check(d.maintainGuard,s)&&actionResources(d).every(k=>s.reservations[k]===undefined);
}
let prepared;
export function player(){
 const sim=new Simulation(prepared??=prepareContent(content));
 const read=()=>sim.frameState(),trace=[];
 const at=(who=P)=>read().actors[who].locationId;
 function act(id){
  const d=defs.get(id),s=read();
  assert.ok(ready(s,id),'Unavailable '+id);
  sim.enqueue({kind:'start',actorId:P,actionId:id});
  sim.step(1);
  const pickup=read().actions.find(a=>a.definitionId===id)?.pickupTicks??0;
  sim.step(d.durationTicks-1+pickup+(id.startsWith('offer.')?11:d.movement?2:5));
  const result=read().events.slice(s.events.length).filter(e=>e.payload.actionId===id);
  const ok=result.some(e=>e.type==='engine.action.finished'&&e.actorIds.includes(P));
  trace.push({tick:s.tick,from:s.actors[P].locationId,id,ok});
  return ok;
 }
 function go(to){
  const route=playerRoute(at(),to,read());
  for(const next of route){
   const id=walkId(P,at(),next);
   if(!ready(read(),id)||!act(id))return false;
  }
  sim.step(3);
  return at()===to;
 }
 function finish(){
  const s=read();
  assert.deepEqual(Object.keys(s.completions).sort(),[...residents].sort());
  assert.equal(s.events.filter(e=>e.type==='engine.goal.completed').length,100);
  assert.ok(go('inn'));
  const save=JSON.parse(JSON.stringify(sim.save()));
  for(const id of ['stay','leave']){
   sim.load(save);
   assert.ok(act('farewell.'+id));
   assert.ok(read().facts['farewell.'+id]);
   assert.ok(!ready(read(),'farewell.stay')&&!ready(read(),'farewell.leave'));
   assert.ok(go('street'));validateState(read(),content);
  }
  return save.state.tick;
 }
 return {read,act,go,at,trace,sim,finish};
}

// Start from a fresh game. Harriet accompanies the player before Caleb asks.
// Return at the moment Caleb has secured an agreement for his own trip.
export function liftFirst(p){
 function until(test,label,max=600){
  for(let i=0;i<=max;i+=4){
   if(test(p.read()))return;
   p.sim.step(4);
  }
  throw new Error('wait failed: '+label+' at '+p.at());
 }
 function doIt(id){
  until(s=>ready(s,id),id);
  assert.ok(p.act(id),id);
 }
 function visit(who){
  for(let i=0;i<20;i++){
   if(p.at(who)===p.at()&&!p.read().actions.some(a=>a.definitionId.startsWith('walk.'+who+'.')))return;
   assert.ok(p.go(p.at(who)));
  }
  throw new Error(who);
 }
 assert.ok(p.go('liftOld'));doIt('lift.inspectOld');
 assert.ok(p.go('liftGround'));doIt('lift.inspectNew');visit('C044');doIt('talk.harriet');doIt('tell.liftOld');doIt('tell.liftNew');doIt('offer.lift.signs');
 until(s=>s.facts['lift.signposted']&&s.actors.C044.locationId==='liftGround','signs');
 assert.ok(p.go('liftGround'));
 doIt('offer.lift.playerTrip');
 for(let i=0;i<6;i++)doIt('lift.playerTrip.'+i);
 until(s=>!!s.completions.C044,'Harriet');
 visit('C022');doIt('tell.liftService');doIt('offer.caleb.harriet');
 until(s=>s.facts['lift.requested'],'request');
}
