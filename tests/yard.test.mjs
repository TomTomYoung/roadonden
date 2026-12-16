import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulation} from '../src/core/engine.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P} from '../src/content/dinner.ts';

const sim=new Simulation(c), initial=sim.save(), defs=new Map(c.actions.map(a=>[a.id,a]));
const read=()=>sim.snapshot();
const at=id=>read().actors[id].locationId;
const item=id=>read().objects[id].custody.id;
function until(test,limit=600){
  for(let i=0;i<=limit;i+=4){
    if(test(read()))return;
    sim.step(4);
  }
  const s=read();
  const tail=s.events.filter(e=>e.actorIds.some(a=>/^C0(34|3[789]|4[012367])$/.test(a))&&e.payload.actionId).slice(-10);
  console.log(Object.keys(s.facts).filter(k=>s.facts[k]&&/^(haul|lane|lift|net|wash|boat|skiff|tow|elsie|heat)\./.test(k)),Object.fromEntries(Object.entries(s.actors).filter(([k])=>/^C0(34|3[789]|4[012367])$/.test(k)).map(([k,v])=>[k,v.locationId])));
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
function net(driver=false){
  if(driver){go('cartGarage');act('net.askDriver');}
  go('cartBay');act('net.ask');if(!driver)act('net.tracks');
  act(driver?'net.tell.driver':'net.tell.marks');act('offer.net.move',true);
  go('netMat');act('net.mat');go('cartBay');act('net.tellMat');act('offer.net.move');waitFor('net.lift');
}
function lane(){
  go('freightWalk');act('lane.ask');go('cartWash');act('lane.tell');waitFor('lane.mark');
  go('freightWalk');act('lane.reply');act('offer.lane.escort');waitFor('lane.far');
  assert.equal(read().facts['lane.out'],false);act('lane.exit.0');assert.equal(at(P),'cartWash');waitFor('lane.return');
}
function wash(){
  go('cartWash');act('wash.ask');act('wash.glint',true);act('offer.wash.pause');waitFor('wash.clear');
}
function freight(){
  net();go('cartGarage');act('haul.driver');wash();lane();
  go('freightLow');act('haul.ask');act('offer.haul.call');go('cartWash');
  until(s=>['C037','C038','C039'].every(id=>s.actors[id].locationId==='cartWash')&&s.facts['haul.load']);
  act('offer.haul.agree');waitFor('haul.plan');
}
test('net relocation releases both lines before drying and mending, without completing laundry',()=>{
  net(true);assert.equal(read().completions.C042,undefined);assert.equal(item('gameNet'),'C042');
  running('net.mend');reload();done('C042');assert.equal(item('gameNet'),'netBox');
  assert.equal(read().completions.C034,undefined);assert.equal(read().actors.C034.beliefs['net.lift']?.stance,undefined);validate();
});
test('a broad drying rack holds both bundles for one drying time and still needs folding',()=>{
  net();go('bakeYard');act('heat.inspect');act('tell.heat.elsie');act('net.tellElsie');act('offer.heat.wide');
  act('offer.heat.elsie',true);go('bakery');act('tell.heat.giles');act('offer.heat.giles');
  running('elsie.pair.dry');reload();assert.equal(item('beddingA'),'broadDry');assert.equal(item('beddingB'),'broadDry');
  waitFor('elsie.B.taken');assert.equal(read().completions.C034,undefined);done('C034','C042');
  assert.equal(item('beddingB'),'dryCloth');assert.equal(read().facts['heat.checked'],true);validate();
});
for(const mode of ['launch','buoy'])test('June reaches the buoy and recovers her boat by '+mode,()=>{
  go('N.roof');act('boat.leaf',true);act('boat.ask');act('boat.leaf');act('boat.tell');act('offer.boat.'+mode);
  act('offer.boat.'+(mode==='launch'?'buoy':'launch'),true);waitFor('boat.arrived');reload();
  assert.equal(read().completions.C043,undefined);assert.equal(item('paperBoat'),'N.roof');
  done('C043');assert.equal(item('paperBoat'),'C043');act('boat.again');act('boat.ant');validate();
});
test('Daniel can return wet boots through the posted policy after testing his own hull',()=>{
  go('washBoots');act('skiff.ask');go('shoe');act('skiff.slip');go('washBoots');act('skiff.tell');act('offer.skiff.try');
  waitFor('skiff.leak');reload();waitFor('skiff.float');assert.equal(item('wetBoots'),'C047');assert.equal(read().completions.C047,undefined);
  done('C047');assert.equal(item('blueSkiff'),'N.roof');assert.equal(item('wetBoots'),'shoe');assert.equal(item('paperBoat'),'N.roof');validate();
});
test('tractor and wash bucket resolve independently of a delivery',()=>{
  go('back.2');act('tow.trace');go('cartGarage');act('tow.notice');act('tow.slip');go('cross.2');act('tow.tell');
  wash();assert.equal(item('ring'),'washTub');assert.equal(read().completions.C041,undefined);reload();act('wash.glint');act('wash.tip');
  done('C040','C041');assert.equal(item('ring'),'C041');assert.equal(item('towMotor'),'cartGarage');assert.equal(read().facts['lane.closed'],false);validate();
});
test('signs cannot replace the escorted walk and belt return',()=>{
  lane();assert.equal(read().completions.C046,undefined);assert.equal(item('laneBelt'),'C039');done('C046');
  assert.equal(at('C046'),'freightOffice');assert.equal(read().completions.C039,undefined);validate();
});
test('all nine residents in one town, interrupted lane and lift, receipt, parking and a later shipment',()=>{
  freight();running('haul.exit');act('haul.red');
  assert.equal(at('C038'),'freightWalk');assert.equal(item('paintBox'),'cartBody');
  assert.ok(read().actions.some(a=>a.definitionId==='haul.exit'&&a.phase==='recovering'));
  reload();waitFor('haul.check');sim.step(35);assert.equal(at('C038'),'freightWalk');
  act('haul.blue');waitFor('haul.passed');assert.equal(read().completions.C039,undefined);
  waitFor('lane.open');go('freightLow');running('lift.raise');act('lift.red');reload();
  waitFor('lift.check');assert.equal(item('freightCab'),'freightLow');assert.equal(item('paintBox'),'freightCab');
  assert.equal(read().completions.C038,undefined);assert.equal(read().completions.C037,undefined);assert.ok(read().completions.C039);
  assert.equal(item('ring'),'washTub');act('lift.blue');waitFor('lift.up');assert.equal(read().facts['lift.received'],false);
  done('C037','C038','C039','C042','C046');assert.equal(item('cartBody'),'cartBay');assert.equal(item('paintBox'),'freightHigh');
  act('lift.sendPaper');waitFor('lift.paperEnd');assert.equal(item('paperRoll'),'freightHigh');assert.equal(item('freightCab'),'freightLow');
  go('cartWash');act('wash.glint');act('wash.tip');go('back.2');act('tow.trace');go('cartGarage');act('tow.copy');go('cross.2');act('tow.tell');
  go('washBoots');act('skiff.ask');go('shoe');act('skiff.leo');go('washBoots');act('skiff.tell');act('offer.skiff.try');
  go('N.roof');act('boat.ask');act('boat.leaf');act('boat.tell');act('offer.boat.launch');
  done('C040','C041','C043','C047');reload();validate();
});
test('an occupied crossing holds the queue, then a stop before the first line leaves the cargo in the cart',()=>{
  freight();go('freightWalk');sim.step(65);
  assert.equal(read().facts['haul.signal'],true);assert.equal(read().facts['lane.closed'],false);
  assert.equal(at('C038'),'cartWash');go('cartWash');running('haul.enter');
  assert.deepEqual(playerRoute('cartWash','freightWalk',read()),[]);
  assert.ok(playerRoute('cartWash','freightLow',read()).length);
  act('haul.red');waitFor('haul.check');reload();assert.equal(at('C038'),'cartWash');assert.equal(item('paintBox'),'cartBody');
  act('haul.blue');done('C039','C037','C038');assert.equal(item('freightCab'),'freightLow');
  assert.equal(read().completions.C041,undefined);assert.ok(playerRoute('cartWash','freightWalk',read()).length);validate();
});
test('equipment cannot appear on a street or at an unrelated landing in a save',()=>{
  const before=sim.save(),bad=structuredClone(before);
  bad.state.objects.freightCab.custody={kind:'place',id:'avenue.1'};
  assert.throws(()=>sim.load(bad),/停車位置/);assert.deepEqual(sim.save(),before);
});

test('the keepsake uses one real paper margin, a witnessed ring and a completed voyage',async()=>{
  const {fareUnlocked,yardGuide}=await import('../src/game/yard-guide.ts');
  freight();waitFor('lane.open');go('freightLow');waitFor('lift.normal');go('cartBay');waitFor('haul.park');sim.step(3);
  go('cartWash');act('wash.glint');act('wash.tip');done('C041');sim.step(3);
  go('N.roof');act('boat.ask');act('boat.leaf');act('boat.tell');act('offer.boat.buoy');
  assert.equal(fareUnlocked(read()),false);done('C043');sim.step(3);
  assert.equal(fareUnlocked(read()),true);
  if(process.env.YARD_FARE_SAVE){
    const {writeFileSync}=await import('node:fs');writeFileSync(process.env.YARD_FARE_SAVE,JSON.stringify(sim.save()));
  }
  go('freightHigh');act('fare.paper',true);assert.equal(item('fareCard'),'paperRoll');
  assert.equal(yardGuide(read(),'fare').action,'lift.sendPaper');go('freightLow');act('lift.sendPaper');
  go('freightHigh');waitFor('lift.paperOut');act('fare.paper');act('fare.paper',true);
  go('N.roof');act('fare.story');reload();waitFor('fare.draw');act('fare.keep');act('fare.keep',true);
  assert.equal(item('fareCard'),P);assert.equal(item('paperRoll'),'freightHigh');assert.equal(item('paperBoat'),'C043');
  assert.equal(yardGuide(read(),'fare').stage,8);assert.equal(read().events.filter(e=>e.type==='souvenir.firstPassenger').length,1);
  reload();validate();
});
