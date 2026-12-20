import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulation} from '../src/core/engine.ts';
import {check} from '../src/core/conditions.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P} from '../src/content/dinner.ts';
import {theatreGuide,scriptNotes} from '../src/game/theatre-guide.ts';
import {loomGuide} from '../src/game/loom-guide.ts';

const V='C069',J='C070',H='C072',O='C071';
const sim=new Simulation(c),zero=sim.save(),defs=new Map(c.actions.map(a=>[a.id,a]));
const read=()=>sim.snapshot(), where=id=>read().actors[id].locationId;
const running=(s,id)=>s.actions.find(a=>a.definitionId===id);
const available=(id,s)=>check(defs.get(id).startGuard,s)&&actionResources(defs.get(id)).every(r=>s.reservations[r]===undefined);
test.beforeEach(()=>sim.load(zero));
function reload(){
  const save=sim.save();sim.load(JSON.parse(JSON.stringify(save)));assert.deepEqual(sim.save(),save);
}
function act(id,rejected=false){
  const from=read().nextEventId;
  sim.enqueue({kind:'start',actorId:P,actionId:id});
  sim.step(defs.get(id).durationTicks+(id.startsWith("offer.")?8:3));
  const events=read().events.filter(e=>e.id>=from&&e.payload.actionId===id);
  assert.ok(events.some(e=>e.type===(rejected?'engine.action.rejected':'engine.action.finished')),id+' '+JSON.stringify(events));
}
function go(to){
  for(const next of playerRoute(where(P),to,read()))act(walkId(P,where(P),next));
  assert.equal(where(P),to);
}
function until(predicate){
  for(let i=0;i<300;i++){if(predicate(read()))return;sim.step(4);}
  assert.fail('timeout '+predicate+' '+JSON.stringify(theatreGuide(read())));
}
function follow(story='cup',variant='pause',stop=()=>false){
  for(let i=0;i<500;i++){
    const s=read(),g=story==='cup'?theatreGuide(s):loomGuide(s,story);
    if(stop(s,g)||g.stage===8)return;
    if(g.to!==s.actors[P].locationId){go(g.to);continue;}
    const key=g.action==='choose.pause'?'choose.'+variant:g.action;
    if(key&&available(key,s))act(key);else sim.step(8);
  }
  const s=read();
  assert.fail(JSON.stringify([theatreGuide(s),[V,J,O,H].map(where),Object.keys(s.facts).filter(k=>s.facts[k]&&/^(cup|trial|sign|lit|choose|bound|show|focus|hem|response)\./.test(k)),s.events.filter(e=>e.type.includes('rejected')).slice(-2)]));
}
function checkEnd(id){
  const s=read();
  validateState(s,c);assert.deepEqual(s.actors.C020.beliefs,{});
  for(const who of [V,J,H,O]){
    assert.equal(s.actors[who].routineMode,'ordinary',who);
    assert.equal(s.events.filter(e=>e.type==='life.'+who).length,1,who);
  }
  for(const who of [V,J])assert.deepEqual(s.actors[who].accepted,{['edition.'+id]:1});
  assert.deepEqual(s.objects.cupMaster.custody,{kind:'actor',id:J});
  assert.equal(s.objects['leaf.'+id].custody.id,'cupMaster');
  assert.equal(s.objects['leaf.'+(id==='pause'?'line':'pause')].custody.id,'rehearsal');
  assert.ok(s.completions[V].achievedAt<s.completions[J].achievedAt);
  assert.ok(s.facts['show.'+id]&&s.facts['review.'+id]);
  assert.equal(s.objects.cueBook.custody.id,'wings');
  assert.ok(s.services['cup.copy']&&s.services['cup.reading']);
  assert.equal(theatreGuide(s).stage,8);
}

test('without help the crossed-out page and the extra cup stay apart, even after opening',()=>{
  sim.step(250);
  assert.equal(c.actors.filter(a=>a.kind==='resident').length,100);
  assert.ok(read().facts['cup.china']&&read().facts['cup.pencil']);
  assert.equal(read().actors[J].beliefs['cup.assumed'].stance,'believe');
  assert.equal(read().actors[V].beliefs['cup.slight'].stance,'believe');
  assert.deepEqual(scriptNotes(read()),[]);
  follow('curtain');sim.step(180);reload();
  assert.ok(read().facts['cup.rain']);assert.equal(where(V),'dressing');assert.equal(where(J),'script');
  assert.equal(read().facts['cup.bound'],false);assert.equal(read().completions[V],undefined);
  assert.equal(read().actors[J].beliefs['cup.want'],undefined);
  assert.equal(read().actors[V].beliefs['cup.time'],undefined);
});

test('a comparison revises both beliefs but cannot sign. Both trials and each signature precede binding',()=>{
  go('script');act('cup.askJ');act('cup.visit',true);
  go('dressing');act('cup.askV');go('script');act('cup.visit');
  until(s=>s.facts['cup.compare']);go('rehearsal');until(s=>available('cup.start',s));
  assert.equal(read().actors[V].beliefs['cup.time'].sourceId,J);
  assert.equal(read().actors[J].beliefs['cup.assumed'].stance,'deny');
  assert.equal(read().actors[V].beliefs['cup.slight'].stance,'deny');
  act('choose.line',true);act('cup.start');until(s=>running(s,'trial.pause'));reload();
  act('choose.pause',true);until(s=>available('choose.line',s));
  assert.deepEqual(read().actors[V].accepted,{});assert.deepEqual(read().actors[J].accepted,{});
  act('choose.line');act('choose.pause',true);
  until(s=>s.actors[V].accepted['edition.line']);
  assert.equal(read().actors[J].accepted['edition.line'],undefined);
  assert.equal(read().objects.cupMaster.custody.id,'rehearsal');reload();
  until(s=>s.facts['bound.line']);
  const s=read();
  for(const [id,duration] of [['cup.long',80],['cup.cut',20],['trial.pause',60],['trial.line',50]]){
    const log=s.events.filter(e=>e.payload.actionId===id&&/started|finished/.test(e.type));
    assert.equal(log[1].tick-log[0].tick,duration);
  }
  assert.equal(s.events.find(e=>e.type==='engine.agreement.offered'&&e.payload.agreementId==='edition.line').actorIds[0],V);
  assert.equal(s.completions[V],undefined);assert.equal(s.completions[J],undefined);
});

test('rehearsal first, costume hem, pause and the first spectator, then home and ordinary readings',()=>{
  follow();checkEnd('pause');
  assert.equal(read().objects.hemRust.custody.id,'theatreDrop');
  assert.equal(read().objects.hemCloth.custody.id,'loom');
  assert.equal(read().objects.stageCloth.custody.id,'theatreProps');
  const before=read().completions;sim.step(240);
  assert.equal(where(V),'actorHome');assert.equal(where(J),'script');assert.equal(where(H),'costume');
  assert.equal(read().objects.cupSet.custody.id,'dressing');
  go('actorHome');act('cup.after');act('teaScene.line',true);act('teaScene.pause');reload();
  assert.ok(read().facts['teaScene.served']);act('teaScene.pause',true);
  go('script');act('cup.copy.pause');act('cup.copy.line',true);
  go('stage');act('hem.encoreDown');act('hem.encoreUp');reload();
  for(const id of [V,J,H,O])assert.deepEqual(read().completions[id],before[id]);
  checkEnd('pause');
});

test('closed workshop, blue curtain, late arrival after an encore and a short line',()=>{
  follow('close');go('finished');follow('curtain');const old=read().completions;
  assert.ok(old.C049&&old.C051&&old[H]&&old[O]);act('hem.encoreDown');reload();
  follow('cup','line');checkEnd('line');
  for(const id of [H,O,'C049','C051'])assert.deepEqual(read().completions[id],old[id]);
  assert.equal(read().objects.hemCloth.custody.id,'theatreDrop');
  for(const key of ['birdChart','birdSample'])assert.equal(read().objects[key].custody.id,'finished');
  assert.ok(read().facts['cool.lock']);assert.equal(read().facts['hem.down'],false);
  sim.step(240);go('actorHome');act('teaScene.pause',true);act('teaScene.line');
  assert.ok(read().facts['teaScene.served']);
});

test('old blackout, missing cue and a lowered curtain delay the show. The spectator can finish offscreen',()=>{
  follow('cup','line',(_s,g)=>g.action==='cup.light.line');
  go('stage');until(s=>available('cup.blackout',s));act('cup.light.pause',true);act('cup.blackout');
  assert.equal(read().facts['cup.lit'],false);
  assert.equal(read().objects.cupLamp.custody.id,J);
  act('cup.light.line');sim.step(110);assert.equal(where(V),'wings');
  assert.ok(read().facts['cup.seated']);assert.equal(read().actors[V].beliefs['cup.lit'],undefined);
  act('hem.encoreDown');go('wings');act('cup.call');sim.step(130);
  assert.equal(where(V),'stage');assert.equal(read().completions[V],undefined);
  go('stage');assert.equal(theatreGuide(read()).action,'hem.encoreUp');act('hem.encoreUp');
  until(s=>running(s,'show.line'));assert.equal(available('hem.encoreDown',read()),false);
  const instanceId=running(read(),'show.line').id;
  sim.enqueue({kind:'cancel',actorId:V,instanceId});sim.step(2);
  assert.equal(read().facts['cup.played'],false);assert.equal(read().completions[V],undefined);
  until(s=>running(s,'show.line'));reload();
  go('script');sim.step(180);
  assert.ok(read().completions[J]);assert.equal(read().knownCompletions.C070,undefined);
  assert.equal(read().actors[P].beliefs['cup.review'],undefined);
  follow('cup','line');checkEnd('line');
  assert.ok(scriptNotes(read()).some(([key,value])=>key==='半券'&&value.includes('唇')));
});

test('a stopped rehearsal resumes with no phantom signature and a saved live performance replays deterministically',()=>{
  follow('cup','pause',s=>!!running(s,'trial.pause'));
  const instanceId=running(read(),'trial.pause').id;
  sim.enqueue({kind:'cancel',actorId:J,instanceId});sim.step(2);
  assert.equal(read().facts['trial.pause'],false);assert.equal(read().facts['cup.bound'],false);
  reload();follow('cup','pause',s=>!!running(s,'show.pause'));
  assert.ok(running(read(),'show.pause'));
  const save=sim.save();sim.step(170);const expected=sim.save();
  sim.load(JSON.parse(JSON.stringify(save)));sim.step(170);assert.deepEqual(sim.save(),expected);
  follow();checkEnd('pause');
});
