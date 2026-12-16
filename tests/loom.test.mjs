import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulation} from '../src/core/engine.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P} from '../src/content/dinner.ts';

const sim=new Simulation(c), initial=sim.save(), defs=new Map(c.actions.map(a=>[a.id,a]));
const read=()=>sim.snapshot();
const at=id=>read().actors[id].locationId;
const item=id=>read().objects[id].custody.id;
function until(test,limit=950){
  for(let i=0;i<=limit;i+=4){
    if(test(read()))return;
    sim.step(4);
  }
  const s=read();
  const tail=s.events.filter(e=>e.actorIds.some(a=>/^C0(49|5[0123568]|7[12])$/.test(a))&&e.payload.actionId).slice(-10);
  console.log(Object.keys(s.facts).filter(k=>s.facts[k]&&/^(bird|cool|jug|lid|hem)\./.test(k)),Object.fromEntries(Object.entries(s.actors).filter(([k])=>/^C0(49|5[0123568]|7[12])$/.test(k)).map(([k,v])=>[k,v.locationId])));
  assert.fail(test.toString()+' '+JSON.stringify(tail.map(e=>[e.tick,e.payload.actionId,e.payload.reason])));
}
function act(id,rejected=false){
  const a=defs.get(id);assert.ok(a,id);
  until(s=>actionResources(a).every(r=>s.reservations[r]===undefined));
  const from=read().nextEventId;
  sim.enqueue({kind:'start',actorId:P,actionId:id});
  sim.step(a.durationTicks+(a.movement?2:7));
  const log=read().events.filter(e=>e.id>=from&&e.payload.actionId===id);
  assert.ok(log.some(e=>e.type===(rejected?'engine.action.rejected':'engine.action.finished')),id+' '+JSON.stringify(log));
}
function go(to){
  for(const next of playerRoute(at(P),to,read()))act(walkId(P,at(P),next));
  assert.equal(at(P),to);sim.step(3);
}
function reload(){const saved=sim.save();sim.load(JSON.parse(JSON.stringify(saved)));assert.deepEqual(sim.save(),saved);}
function done(...ids){until(s=>ids.every(id=>s.completions[id]));}
function validate(){
  const s=read();
  validateState(s,sim.content);
  assert.deepEqual(s.actors.C020.beliefs,{});
  for(const id of Object.keys(s.completions))if(id!=='C001')assert.equal(s.events.filter(e=>e.type==='life.'+id).length,1,id);
}
test.beforeEach(()=>sim.load(initial));
const waitFor=id=>until(s=>s.facts[id]);
const running=id=>until(s=>s.actions.some(a=>a.definitionId===id&&a.phase==='running'));
function stop(){
  go('loom');act('bird.askW');go('machine');act('bird.askS');act('bird.order');
  go('pattern');act('bird.askY');act('bird.invite');go('machine');act('offer.bird.pause');
  go('loom');waitFor('bird.align');act('bird.back');
}
function bird(){
  stop();act('bird.flip');act('bird.turn');waitFor('bird.cut');
}
function water(split=false){
  go('water');act('jug.ask');act('jug.trail');act('jug.line');act('jug.tell');act(split?'jug.split':'jug.repair');
}
function signal(){
  go('curtain');act('hem.askO');go('costume');act('hem.askH');act('hem.call');
  go('curtain');act('hem.explain');until(()=>at('C072')==='curtain');act('offer.hem.signal');waitFor('hem.stop');
}
function cancel(id,who){
  running(id);const instanceId=read().actions.find(a=>a.definitionId===id).id;
  sim.enqueue({kind:'cancel',actorId:who,instanceId});sim.step(2);
  assert.ok(read().events.some(e=>e.type==='engine.action.aborted'&&e.payload.instanceId===instanceId));
}
test('neither a bell nor the order alone gives permission to cut, cool or close',()=>{
  go('heated');act('cool.ask');act('cool.bell');go('machine');act('bird.order');act('offer.bird.pause',true);
  go('loom');act('bird.back',true);act('bird.turn',true);sim.step(85);
  for(const id of ['cool.check','cool.note','bird.cut','cool.lock'])assert.equal(read().facts[id],false);
  assert.equal(item('birdChart'),'pattern');validate();
});
test('turning over the sample is not enough. The two makers compare actual right sides and file separate stock',()=>{
  stop();act('bird.turn',true);act('bird.flip');act('bird.compare');sim.step(45);reload();
  assert.equal(read().facts['bird.pair'],false);act('bird.turn');running('bird.cut');reload();
  assert.equal(item('birdSample'),'loom');waitFor('bird.cut');assert.equal(item('birdSample'),'C051');
  done('C050','C051','C053');waitFor('cool.notice');
  assert.equal(item('loomKit'),'kitCase');assert.equal(read().facts['cool.check'],false);
  for(const k of ['birdChart','birdSample','hemCloth'])assert.equal(item(k),'finished');
  assert.equal(read().actors.player.beliefs['bird.shelf'],undefined);go('finished');act('bird.after');validate();
});
for(const split of [true,false])test('two cups travel in '+(split?'two pitchers':'one mended pail')+' and completion waits for receipt',()=>{
  water(split);act(split?'jug.repair':'jug.split',true);
  waitFor(split?'jug.fill.split':'jug.fill.repair');reload();
  assert.equal(item('cupA'),split?'jugA':'jugPail');assert.equal(item('cupB'),split?'jugB':'jugPail');
  assert.equal(read().objects.jugPatch.quantity,split?1:0);
  assert.ok(!read().completions.C055);done('C055');waitFor(split?'jug.return.split':'jug.return.repair');
  assert.equal(item('cupB'),'C052');assert.equal(read().facts['cool.wait'],false);
  assert.equal(at('C055'),'water');validate();
});
test('water first, then loom. Cancel and restore the cooling interval before committing a single signed record',()=>{
  water();done('C055');const receipt=read().completions.C055;bird();cancel('cool.wait','C052');
  assert.equal(item('cupA'),'C052');assert.equal(read().facts['cool.note'],false);running('cool.wait');reload();
  done('C052','C049');assert.equal(item('coolCard'),'machine');assert.equal(read().objects.cupA.quantity,0);
  assert.equal(read().objects.cupB.quantity,0);assert.deepEqual(read().completions.C055,receipt);assert.equal(at('C049'),'workRest');
  assert.ok(read().completions.C052.achievedAt<read().completions.C049.achievedAt);validate();
});
test('the apprentice adjusts their own hinge and puts the actual rule away before both finish',()=>{
  go('finished');act('lid.ask');act('offer.lid.show');go('tools');waitFor('lid.open');act('lid.gap');act('lid.tilt');
  waitFor('lid.plan');sim.step(5);assert.equal(at('C056'),'wood');assert.equal(item('firstRule'),'tools');
  go('wood');act('lid.askI');act('lid.visit');cancel('lid.fix','C058');reload();
  assert.equal(read().facts['lid.test'],false);assert.deepEqual(defs.get('lid.fix').actorIds,['C058']);
  done('C056','C058');until(()=>at('C056')==='wood');assert.equal(item('firstRule'),'firstBox');assert.equal(at('C058'),'tools');validate();
});
test('theatre can run first with a remnant. Raise only after release. An encore never duplicates a completion',()=>{
  signal();act('hem.blue',true);act('hem.rust');go('stage');act('hem.cue',true);waitFor('hem.free');act('hem.cue');
  running('hem.rise');reload();done('C071','C072');assert.equal(item('hemRust'),'theatreDrop');
  assert.equal(item('hemSpare'),'costume');assert.equal(item('hemCloth'),'loom');assert.equal(item('cueBook'),'wings');
  act('hem.encoreDown');assert.equal(read().facts['hem.down'],true);act('hem.encoreUp');
  assert.equal(read().facts['hem.down'],false);assert.equal(read().facts['bird.cut'],false);validate();
});
test('loom first, then water, closed workshop. Alma can still collect the separate roll, without calling back the weaver',()=>{
  bird();water(true);done('C049','C051','C052','C053','C055');const receipt=read().completions.C051;
  go('finished');signal();act('hem.blue');waitFor('hem.blue.pick');assert.equal(item('hemCloth'),'C072');reload();
  go('stage');waitFor('hem.free');act('hem.cue');done('C071','C072');assert.equal(item('hemCloth'),'theatreDrop');
  assert.equal(item('hemRust'),'costume');assert.equal(item('birdChart'),'finished');assert.equal(item('birdSample'),'finished');
  assert.deepEqual(read().completions.C051,receipt);assert.equal(at('C051'),'finished');assert.equal(at('C049'),'workRest');validate();
});

test('a single town follows the long guide from a blank notebook, then visits the shelf, theatre and apprentice',async()=>{
  const {loomGuide}=await import('../src/game/loom-guide.ts');
  const {check}=await import('../src/core/conditions.ts');
  const {interactions}=await import('../src/content/dinner.ts');
  const follow=(story)=>{
    for(let i=0;i<60;i++){
      const next=loomGuide(read(),story);
      if(next.stage===8)return;
      if(at(P)!==next.to){go(next.to);continue;}
      const choice=interactions.find(a=>a.id===next.action);
      if(!choice||!check(choice.visible,read())){
        until(s=>JSON.stringify(loomGuide(s,story))!==JSON.stringify(next)||(choice&&check(choice.visible,s)));
        continue;
      }
      act(next.action);
      if(next.action==='bird.flip'||next.action==='hem.blue'){
        const before=loomGuide(read(),story);reload();assert.deepEqual(loomGuide(read(),story),before);
      }
    }
    assert.fail('guide did not finish '+story);
  };
  follow('close');assert.ok(read().completions.C049);assert.equal(read().actors.player.beliefs['bird.shelf'],undefined);
  follow('bird');follow('curtain');follow('box');follow('water');
  for(const who of ['C049','C050','C051','C052','C053','C055','C056','C058','C071','C072']){
    assert.ok(read().completions[who],who);
  }
  assert.equal(item('hemCloth'),'theatreDrop');assert.equal(item('hemRust'),'costume');validate();
});
