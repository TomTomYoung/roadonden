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
  for(let i=0;i<=limit;i+=3){
    if(test(read()))return;
    sim.step(3);
  }
  const s=read();
  const tail=s.events.filter(e=>e.actorIds.some(a=>/^C0(2[789]|3[012356]|48)$/.test(a))&&e.payload.actionId).slice(-10);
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
function reserve(mode){
  go('breadLine');act('queue.askJack');act('queue.askHazel');act('queue.showStub',true);
  go('bakery');act('queue.askGiles');go('breadLine');act('queue.tell');act('offer.queue.'+mode);
  until(s=>s.facts['queue.ticket']);
}
function oven(){
  go('bakery');act('bread.inspect');act('tell.breadMarks');act('offer.bread.traditional');
  go('bakeYard');act('heat.inspect');act('tell.heat.elsie');act('offer.heat.elsie');
  go('bakery');act('tell.heat.giles');act('offer.heat.giles');until(s=>s.facts['bread.baked']);
}
test('ticket alone cannot dismiss Jack, courier must bring the matching stub even after a reload',()=>{
  reserve('courier');sim.step(80);assert.equal(at('C035'),'breadLine');assert.equal(item('lineStub'),'C029');
  assert.notEqual(read().actors.C035.beliefs['queue.ticket']?.stance,'believe');
  go('bakery');act('queue.takeStub');reload();
  assert.equal(item('lineStub'),P);go('breadLine');
  until(s=>s.actions.some(a=>a.definitionId==='queue.balance'));
  assert.ok(actionResources(defs.get('queue.showStub')).every(r=>read().reservations[r]===undefined));
  act('queue.showStub');done('C035');
  assert.equal(at('C035'),'hopscotch');assert.equal(item('lineStub'),'C035');
  assert.equal(read().facts['bread.baked'],false);assert.equal(read().completions.C029,undefined);validate();
});
test('mother can fetch Jack herself, payments wait for baking and do not spend samples or wake Noah',()=>{
  reserve('mother');done('C035');assert.equal(item('hazelCash'),'C029');
  go('bakery');act('nina.askPrice');act('nina.takeCard');go('marketBench');act('nina.post');
  until(s=>s.actors.C036.locationId==='bakery');assert.equal(item('ninaCash'),'C036');
  oven();done('C029','C036');assert.equal(item('hazelCash'),'C026');assert.equal(item('ninaCash'),'C026');
  assert.equal(item('fatherLoaf'),'martha');assert.equal(read().objects.ninaSlice.quantity,0);assert.equal(at('C036'),'marketBench');
  assert.equal(read().objects.breadStock.quantity,3);assert.equal(read().objects.breadSample.quantity,1);
  assert.equal(read().completions.C026,undefined);assert.equal(read().completions.C028,undefined);
  assert.ok(!read().events.some(e=>e.actorIds.includes('C024')&&String(e.payload.actionId).startsWith('queue.')));
  go('marketBench');assert.equal(read().actors[P].beliefs['nina.verdict'],undefined);
  act('nina.review');go('bakery');act('nina.report');done('C026');
  assert.equal(read().objects.breadSample.quantity,1);assert.equal(read().facts['bread.eaten'],false);
  act('offer.bread.taste');until(s=>s.objects.breadSample.custody.id===P);act('bread.eat');sim.step(35);validate();
});
test('a spoken price also works after the first taste and all three free portions',()=>{
  oven();go('bakery');act('offer.bread.taste');until(s=>s.objects.breadSample.custody.id===P);act('bread.eat');done('C026');
  for(let i=0;i<3;i++)act('bread.ordinary');
  act('nina.askPrice');go('marketBench');act('nina.tell');done('C036');
  assert.equal(item('priceCard'),'bakery');assert.equal(read().objects.breadStock.quantity,0);validate();
});
test('one scale reading is insufficient, both traders reweigh before exchanging grain and receipt',()=>{
  go('mill');act('mill.right');act('mill.test',true);act('mill.left');act('mill.test');act('mill.show');
  sim.step(40);assert.equal(item('grainSack'),'grain');assert.equal(read().facts['mill.level'],false);
  go('grain');act('mill.invite');until(s=>s.actions.some(a=>a.definitionId==='mill.weighed'));reload();
  assert.equal(item('grainSack'),'C048');assert.equal(item('grainReceipt'),'mill');done('C048');
  assert.equal(read().completions.C027,undefined);done('C027');assert.equal(item('grainSack'),'mill');assert.equal(item('grainReceipt'),'C048');validate();
});
function tom(){go('drip');act('tom.dry');act('tom.tell');}
test('two dry trips work with the barrels still in the way, cancellation never duplicates the second bag',()=>{
  tom();act('offer.tom.shortcut',true);act('offer.tom.single');until(s=>s.facts['tom.first']);
  assert.equal(item('flourOne'),'bakeryShelf');assert.equal(item('flourTwo'),'drip');
  until(s=>s.actions.some(a=>a.definitionId==='tom.drop.single'));const a=read().actions.find(a=>a.definitionId==='tom.drop.single');
  sim.enqueue({kind:'cancel',actorId:'C028',instanceId:a.id});sim.step();assert.equal(item('flourTwo'),'C028');
  done('C028');assert.equal(item('flourTwo'),'bakeryShelf');assert.equal(item('redKeg'),'drinks');validate();
});
test('two distinct barrel handovers leave a pending repair and open the sheltered shortcut',()=>{
  go('drinks');act('keg.marks');go('barrels');act('keg.rule');act('keg.invite');
  go('drinks');act('keg.explain');until(s=>s.facts['greenKeg.shelved']);assert.equal(read().facts['tom.passage'],false);
  done('C032','C033');assert.equal(item('redKeg'),'barrels');tom();act('offer.tom.shortcut');done('C028');
  assert.ok(read().facts['tom.through']);assert.equal(read().facts['tom.first'],false);assert.equal(read().loans.cover.status,'available');validate();
});
test('cover loan, transport, return after delivery and early unused return are independent of laundry',()=>{
  go('bakeYard');act('talk.loan.cover');act('offer.loan.cover');go('dryCloth');act('borrow.cover');act('return.cover');act('borrow.cover');
  tom();act('offer.tom.single',true);act('offer.tom.cover');act('tom.wrap');until(s=>s.facts['tom.delivered']);reload();
  assert.equal(read().loans.cover.status,'borrowed');assert.equal(read().completions.C028,undefined);done('C028');
  assert.equal(read().loans.cover.status,'returned');assert.equal(item('coverCloth'),'dryCloth');
  assert.equal(item('privacyCloth'),'dryCloth');assert.equal(item('beddingA'),'bakeYard');assert.equal(read().completions.C034,undefined);validate();
});
test('shopkeeper approval precedes the posted hours, and the vendor has to go read them',()=>{
  go('bakery');act('pie.hours');go('avenue.1');act('pie.correct');done('C031');sim.step(4);
  assert.equal(item('piePoster'),'avenue.1');assert.ok(read().facts['pie.approved']);assert.equal(read().facts['pie.open'],false);
  go('pieStand');act('pie.buy.applePie',true);act('offer.pie.read');until(s=>s.facts['pie.open']);
  assert.equal(at('C030'),'pieStand');act('pie.buy.applePie');act('pie.again.plumPie');act('pie.again.applePie',true);
  assert.equal(item('pieCash'),'C030');assert.equal(item('secondCash'),'C030');go('marketBench');act('pie.eat.applePie');
  assert.equal(item('plumPie'),P);validate();
});
test('an eyewitness can bring a paying customer to the stall before the sign is corrected',()=>{
  go('breadLine');act('pie.traffic');go('pieStand');act('pie.report');until(s=>s.facts['pie.open']);
  act('pie.buy.plumPie');assert.equal(read().completions.C031,undefined);assert.equal(item('plumPie'),P);validate();
});
test('all ten market residents in a single afternoon, carrying the stub past the sale and visiting the sign first',()=>{
  reserve('courier');go('bakery');act('queue.takeStub');act('pie.hours');act('nina.askPrice');
  go('avenue.1');act('pie.correct');done('C031');sim.step(5);
  go('pieStand');act('offer.pie.read');until(s=>s.facts['pie.open']);act('pie.buy.applePie');
  go('marketBench');act('pie.eat.applePie');act('nina.tell');oven();done('C029','C036');
  assert.equal(at('C035'),'breadLine');reload();go('breadLine');act('queue.showStub');done('C035');
  go('marketBench');act('nina.review');go('bakery');act('nina.report');done('C026');
  go('mill');act('mill.left');act('mill.right');act('mill.test');go('grain');act('mill.invite');
  go('mill');act('mill.show');done('C027','C048');
  go('barrels');act('keg.rule');go('drinks');act('keg.explain');act('keg.marks');go('barrels');act('keg.invite');
  done('C032','C033');tom();act('offer.tom.shortcut');done('C028');reload();
  for(const id of ['C027','C028','C029','C030','C031','C032','C033','C035','C036','C048']){
    assert.ok(read().completions[id],id);
  }
  assert.equal(read().objects.breadSample.quantity,1);assert.equal(item('plumPie'),'pieStand');
  assert.equal(item('grainReceipt'),'C048');assert.equal(item('lineStub'),'C035');validate();
});
