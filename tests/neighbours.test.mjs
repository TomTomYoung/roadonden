import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulation} from '../src/core/engine.ts';
import {validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P} from '../src/content/dinner.ts';
import {walks,lastWords} from '../src/content/neighbours.ts';
const sim=new Simulation(c),initial=sim.save(),defs=new Map(c.actions.map(a=>[a.id,a]));
const s=()=>sim.frameState(),where=who=>s().actors[who].locationId;
function act(id){
 const n=s().nextEventId,d=defs.get(id);assert.ok(d,id);
 sim.enqueue({kind:'start',actorId:P,actionId:id});sim.step(d.durationTicks+4);
 const log=s().events.filter(e=>e.id>=n&&e.payload.actionId===id);
 assert.ok(log.some(e=>e.type==='engine.action.finished'),id+' '+JSON.stringify(log));
}
function go(to){
 for(const p of playerRoute(where(P),to,s()))act(walkId(P,where(P),p));
 assert.equal(where(P),to);
}
function wait(key){
 for(let i=0;i<65&&!s().facts[key];i++)sim.step(12);
 const q=s();
 assert.ok(q.facts[key],key+' '+Object.keys(q.facts).filter(k=>q.facts[k]&&k.startsWith(key.split('.')[0]+'.')).join(' ')+' '+JSON.stringify(q.events.filter(e=>e.type.includes('rejected')).slice(-1)));
}
function begin(w,option=0){
 for(const id of [w.lead,w.partner].filter(Boolean)){go(where(id));act('ask.'+id)}
 go(w.spot);act(w.key+'.look');go(where(w.lead));act(w.key+'.way'+option);
 assert.ok(!s().completions[w.lead]);
}
test('walk the whole east end with one save, including all 25 individual goals and Nell’s one letter',()=>{
 sim.load(initial);
 go('nellWindow');act('nell.call');sim.step(60);act('talk.nell');act('offer.nell.delivery');sim.step(12);
 go('mailShelf');act('nell.pickup');go('nellWindow');act('nell.deliver');
 for(const w of walks){
  begin(w);
  if(w.key==='cue'||w.key==='seat')sim.load(JSON.parse(JSON.stringify(sim.save())));
  wait(w.key+'.done');
 }
 sim.step(180);
 const q=s();assert.equal(Object.keys(lastWords).length,25);
 for(const id of Object.keys(lastWords)){
  assert.ok(q.completions[id],id);
  assert.equal(q.events.filter(e=>e.type==='life.'+id).length,1,id);
 }
 assert.equal(q.objects.nellLetter.custody.id,'C013');assert.equal(q.objects.cutting.custody.id,'C100');
 assert.equal(q.objects.familyPicture.custody.id,'C092');
 assert.equal(q.objects.newPortrait.custody.id,'dispatch');
 assert.equal(q.objects.brassCart.custody.id,'cartStore');
 assert.ok(q.completions.C077.achievedAt>q.completions.C076.achievedAt);
 assert.ok(q.completions.C096.achievedAt>q.completions.C097.achievedAt);
 validateState(q,c);sim.load(sim.save());
});
test('mother can sit down first, a silent hand cue and alternative travel choices still work',()=>{
 sim.load(initial);
 for(const key of ['sweep','cue','view','beam','parting','case','wheel','root']){
  const w=walks.find(w=>w.key===key);begin(w,key==='sweep'?0:1);
  if(key==='sweep'){sim.step(160);assert.ok(!s().completions.C080);continue}
  if(key==='wheel')go('cartStore');
  wait(key+'.done');
 }
 assert.ok(s().completions.C080);assert.equal(s().objects.promptCloth.custody.id,'wings');
 assert.equal(s().objects.cutting.custody.id,'bRoof');validateState(s(),c);
});

import {additions14} from '../src/core/upgrade.ts';
test('theatre saves retain travel, custody, pending commands and history, without repairing malformed old data',()=>{
 sim.load(initial);sim.enqueue({kind:'start',actorId:P,actionId:walkId(P,'inn','a1')});sim.step();
 const now=sim.save(),old=structuredClone(now);old.contentVersion='town-0.13.0';
 for(const [table,keys] of Object.entries(additions14))for(const id of keys)delete old.state[table][id];
 // A 0.13 game cannot already contain deliveries from a new resident.
 old.state.deliveries=old.state.deliveries.filter(d=>!additions14.actors.includes(d.recipientId));
 sim.load(old);
 assert.equal(sim.save().contentVersion,'town-0.14.0');
 assert.equal(old.contentVersion,'town-0.13.0');
 assert.equal(Object.keys(s().actors).length,102);
 for(const k of ['events','actions','commandLog','pending','tick'])assert.deepEqual(s()[k],old.state[k]);
 for(const [id,o] of Object.entries(old.state.objects))assert.deepEqual(s().objects[id],o);
 const good=sim.save();delete old.state.actors.C001;
 assert.throws(()=>sim.load(old));assert.deepEqual(sim.save(),good);
});

import {check} from '../src/core/conditions.ts';
import {nextStop} from '../src/content/neighbours.ts';
test('the keeper accepts either answer only after all 100 distinct residents have reached a goal',()=>{
 const residents=c.actors.filter(a=>a.kind==='resident');assert.equal(residents.length,100);
 const x=structuredClone(initial.state);
 const allowed=id=>check(defs.get('farewell.'+id).startGuard,x);
 for(const r of residents){
  assert.equal(allowed('stay'),false);assert.equal(allowed('leave'),false);
  x.events.push({type:'engine.goal.completed',actorIds:[r.id]});
 }
 assert.ok(allowed('stay')&&allowed('leave'));
 x.actors[P].locationId='street';assert.equal(allowed('stay'),false);
 x.actors[P].locationId='inn';
 for(const id of ['leave','stay']){
  x.facts['farewell.'+id]=true;
  assert.ok(!allowed('leave')&&!allowed('stay'));
  x.facts['farewell.'+id]=false;
 }
});
test('postal lead tracks the actual letter and moves on to the receipt, even with an open kitchen door',()=>{
 const w=walks.find(r=>r.key==='postbag'),x=structuredClone(initial.state),p=x.actors[P];
 const next=()=>nextStop(w,x).to;
 p.beliefs['postbag.plan']={stance:'believe'};assert.equal(next(),'nellWindow');
 for(const k of [P,'C013','C084'])x.actors[k].accepted['bell.entry']=1;
 assert.equal(next(),'nell');
 for(const k of [P,'C013'])x.actors[k].accepted['nell.delivery']=1;
 assert.equal(next(),'mailShelf');
 x.objects.nellLetter.custody={kind:'actor',id:P};assert.equal(next(),'nell');
 x.facts['nell.received']=true;assert.equal(next(),'mailShelf');
});
