import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulation} from '../src/core/engine.ts';
import {check} from '../src/core/conditions.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P} from '../src/content/dinner.ts';
import {schoolGuide,schoolStories} from '../src/game/school-guide.ts';

const sim=new Simulation(c),zero=sim.save(),defs=new Map(c.actions.map(a=>[a.id,a]));
const read=()=>sim.snapshot();
function reload(){
 const save=sim.save();sim.load(JSON.parse(JSON.stringify(save)));assert.deepEqual(sim.save(),save);
}
function act(id){
 const a=defs.get(id);assert.ok(a,id);
 sim.enqueue({kind:'start',actorId:P,actionId:id});sim.step(a.durationTicks+3);
 const latest=read().events.findLast(e=>e.payload.actionId===id);
 assert.equal(latest?.type,'engine.action.finished',id+' '+JSON.stringify(latest));
}
function go(to){
 let s=read();
 for(const next of playerRoute(s.actors[P].locationId,to,s)){
  act(walkId(P,s.actors[P].locationId,next));s=read();
 }
 assert.equal(s.actors[P].locationId,to);
}
function guide(id,variant=''){
 const limit=read().tick+1900;
 let last;
 for(let i=0;i<300&&read().tick<limit;i++){
  const s=read(),g=schoolGuide(s,id);last=g;
  if(g.stage===8)return;
  if(g.to!==s.actors[P].locationId){go(g.to);continue;}
  const key=variant==='paper'&&g.action==='club.listen'?'club.paper':g.action;
  const a=defs.get(key);
  if(!a||!check(a.startGuard,s)||actionResources(a).some(r=>s.reservations[r]!==undefined)){sim.step(8);continue;}
  act(key);
  if(key==='club.paper'||key==='roll.fetch')reload();
 }
 const s=read();
 console.log(last,Object.entries(s.actors).filter(([k])=>/^C0(59|6[0-8])$/.test(k)).map(([k,v])=>[k,v.locationId]),
  Object.keys(s.facts).filter(k=>s.facts[k]&&/^(meet|roll|club|paint|juice)\./.test(k)),
  s.events.filter(e=>e.type.includes('rejected')&&e.actorIds.some(a=>/^C0(59|6[0-8])$/.test(a))).slice(-3));
 assert.fail(id+' stalled at '+s.tick);
}
test('closing and signed handoff work before Bart speaks. All seven guides resolve once in a shared world',()=>{
 sim.load(zero);guide('duty');
 let s=read();
 assert.ok(s.completions.C059&&s.completions.C062&&s.completions.C063);
 assert.equal(s.completions.C060,undefined);assert.equal(s.completions.C061,undefined);
 assert.equal(s.actors.C065.locationId,'south.3');assert.equal(s.actors.C066.locationId,'south.3');
 assert.equal(s.completions.C065.achievedAt,s.completions.C066.achievedAt);
 guide('voice','paper');assert.equal(read().objects.clubScript.custody.id,'C060');
 guide('juice');guide('roll');reload();s=read();
 for(const [id] of schoolStories)assert.equal(schoolGuide(s,id).stage,8,id);
 for(const id of ['C059','C060','C061','C062','C063','C065','C066','C067','C068']){
  assert.ok(s.completions[id],id);assert.equal(s.events.filter(e=>e.type==='life.'+id).length,1);
 }
 assert.equal(s.objects.clubJuice.quantity,0);assert.equal(s.objects.clubCups.custody.id,'clubExit');assert.equal(s.objects.clubGlass.custody.id,'clubExit');
 assert.equal(s.objects.clubPainting.custody.id,'clubDry');
 assert.equal(s.objects.rollBall.custody.id,'playRoom');assert.equal(s.objects.rollBook.custody.id,'reading');
 assert.equal(s.objects.rollPlank.custody.id,'playRoom');validateState(s,sim.content);
});
test('a quiet reading can finish before roll call and a board can replace the book before a successful throw',()=>{
 sim.load(zero);guide('voice');assert.equal(read().completions.C059,undefined);
 assert.equal(read().facts['club.listen'],true);
 go('clubBooks');act('roll.askL');go('playRoom');act('roll.askA');act('roll.mark');act('roll.invite');
 // A proposal alone does not authorize removing the book. Wait to hear the reply.
 assert.equal(check(defs.get('roll.fetch').startGuard,read()),false);
 sim.step(40);assert.equal(read().actors.player.beliefs['roll.ok'].stance,'believe');
 go('clubBooks');act('roll.fetch');sim.step(580);
 const s=read();assert.ok(s.completions.C067);assert.equal(s.completions.C068,undefined);
 assert.equal(s.objects.rollBall.custody.id,'C068');guide('roll');
});
test('the back waiting room works too. Save during the paired walk and verify neither can finish alone',()=>{
 sim.load(zero);go('pickupBack');const wait=()=>{for(let i=0;i<36;i++){
  const s=read();if(s.actors.C065.locationId==='pickupBack'&&!s.reservations['presence:C065'])return;
  sim.step(5);
 }assert.fail('Sophie did not return');};
 wait();act('meet.ask');wait();act('meet.back');go('pickupFront');
 for(let i=0;i<40&&read().actors.C066.locationId!=='pickupFront';i++)sim.step(5);
 act('meet.askG');act('meet.back.tell');
 for(let i=0;i<100;i++){if(read().actions.some(a=>a.definitionId==='meet.depart.0'))break;sim.step(3);}
 assert.ok(read().actions.some(a=>a.definitionId==='meet.depart.0'));reload();
 assert.equal(read().completions.C065,undefined);assert.equal(read().completions.C066,undefined);
 sim.step(30);assert.equal(read().completions.C065.achievedAt,read().completions.C066.achievedAt);
 guide('duty');
});
