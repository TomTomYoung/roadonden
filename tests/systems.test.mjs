import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulation,prepareContent} from '../src/core/engine.ts';
import {validateContent} from '../src/core/validation.ts';
import {FixedClock} from '../src/core/clock.ts';
import {parkedAt,passengerLift as lift,ridePosition,rideTicks} from '../src/core/passenger-lift.ts';
import {dinnerContent as c,P,playerRoute,walkId} from '../src/content/dinner.ts';
import {freshOuting,parseOuting,plan,legEnd,meetingPlace,TownSaves} from '../src/game/outing.ts';
import {streetSlots,currentSlots,pack} from '../src/storage/town-slots.ts';

const sim=new Simulation(prepareContent(c)),defs=new Map(c.actions.map(a=>[a.id,a]));
const state=()=>sim.frameState();
const at=()=>state().actors[P].locationId;
const enqueue=id=>sim.enqueue({kind:'start',actorId:P,actionId:id});
const memory=()=>{const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
test('a queued leg remains owned by the simulation after a manual, automatic or portable save',()=>{
 sim.reset();
 const bank=streetSlots(memory());
 const route={...freshOuting(),near:false,brisk:true,guide:'side:cup',target:{place:'packing',person:'C092',changes:0}};
 const saves=new TownSaves(bank,currentSlots,()=>route);
 enqueue(walkId(P,'inn','a1'));
 saves.write(sim,1);saves.autosave(sim);
 sim.step(4);const before=sim.save();saves.autosave(sim);
 const file=saves.export(sim);
 for(const id of [1,'previous']){
  saves.read(sim,id);
  assert.equal(legEnd(state()),'a1');
  assert.deepEqual(saves.loaded,route);
  const planned=plan(state(),saves.loaded.target);
  assert.deepEqual(planned.path,playerRoute('a1','packing',state()));
  sim.step(4);assert.deepEqual(sim.save(),before);
 }
 sim.step(20);saves.read(sim,'auto');assert.deepEqual(sim.save(),before);
 sim.step(20);saves.import(sim,file);assert.deepEqual(sim.save(),before);
 for(const bad of [{...route,guide:'side:madeUp'},{...route,target:{...route.target,person:'player'}},
   {...route,target:{...route.target,place:'noSuchPlace'}},{...route,target:{...route.target,changes:-1}}]){
  assert.throws(()=>saves.import(sim,JSON.stringify({...before,outing:bad})),/不正/);
  assert.deepEqual(sim.save(),before);
 }
 saves.import(sim,JSON.stringify(before));assert.deepEqual(saves.loaded,freshOuting());
 for(const guide of ['market','dinner','walk:beam','yard:net','side:bird','side:duty','yard:fare'])
  assert.equal(parseOuting({...route,guide}).guide,guide);
});
test('replanning follows a moving resident, observes closed doors and stops an endless chase',()=>{
 sim.reset();sim.step(64);
 const s=state(),next=meetingPlace(s,'C044');
 assert.equal(next,lift.upper);
 const target={place:lift.lower,person:'C044',changes:0};
 const result=plan(s,target);
 assert.deepEqual(result.target,{...target,place:lift.upper,changes:1});
 assert.equal(result.path.at(-1),lift.upper);
 assert.match(plan(s,{...target,changes:12}).error,/移動/);
 const closed=c.places.find(p=>p.id!==at()&&!playerRoute(at(),p.id,s).length);
 assert.ok(closed);assert.match(plan(s,{place:closed.id,person:null,changes:0}).error,/入れません/);
});
function walk(to){
 for(const next of playerRoute(at(),to,state())){
  const id=walkId(P,at(),next);
  enqueue(id);sim.step(1+defs.get(id).durationTicks);
  assert.equal(at(),next);
 }
 assert.equal(at(),to);
}
test('empty pickup, opening, boarding, travel and exit share one reservation and survive mid-ride reload',()=>{
 sim.reset();walk('O.hall1');
 for(let i=0;i<200;i++){
  const s=state();
  if(s.actions.some(a=>a.definitionId==='harriet.wait.liftUpper'&&a.elapsedTicks<3))break;
  sim.step();
 }
 walk(lift.lower);
 assert.equal(parkedAt(state().events,defs),lift.upper);
 const trip=walkId(P,lift.lower,lift.upper);
 enqueue(trip);sim.step(1);
 const active=()=>state().actions.find(a=>a.definitionId===trip);
 assert.equal(active().pickupTicks,lift.travel);
 const recalled=sim.save();
 sim.step(7);
 assert.deepEqual(ridePosition(active()),{phase:'呼び出し中',passenger:0,car:0.5});
 const bad=sim.save();bad.state.actions.find(a=>a.definitionId===trip).pickupTicks=0;
 assert.throws(()=>sim.load(bad),/呼出/);assert.equal(active().elapsedTicks,7);
 sim.enqueue({kind:'cancel',actorId:P,instanceId:active().id});sim.step();
 assert.equal(at(),lift.lower);assert.equal(parkedAt(state().events,defs),lift.upper);
 assert.equal(state().reservations[lift.resource],undefined);
 sim.load(recalled);
 const saved=[];
 for(let n=0;n<lift.travel+rideTicks;n++){
  const run=active(),s=state();
  assert.equal(s.reservations[lift.resource],run.id);assert.equal(at(),lift.lower);
  if([6,14,16,18,27,34,36].includes(n))saved.push([ridePosition(run).phase,sim.save(),n]);
  sim.step();
 }
 assert.equal(at(),lift.upper);
 assert.equal(state().reservations[lift.resource],undefined);
 const expected=sim.save();
 assert.equal(new Set(saved.map(([phase])=>phase)).size,7);
 for(const [,file,n] of saved){sim.load(file);sim.step(lift.travel+rideTicks-n);assert.deepEqual(sim.save(),expected);}
 enqueue(walkId(P,lift.upper,lift.lower));sim.step();
 assert.equal(state().actions.find(a=>a.resources.includes(lift.resource)).pickupTicks,0);
});
test('lift capacity and the cabin lock are enforced when checking a new trip',()=>{
 const ride=c.actions.find(d=>d.id==='lift.playerTrip.0');
 assert.equal(ride.actorIds.length,2);
 for(const [mod,pattern] of [[{actorIds:[...ride.actorIds,'C022']},/定員/],[{resources:[]},/区間と予約/]]){
  const actions=c.actions.map(d=>d===ride?{...d,...mod}:d);
  // Move the invalid definition to the front so this check fails before
  // traversing the entire catalogue.
  actions.unshift(actions.splice(c.actions.indexOf(ride),1)[0]);
  assert.throws(()=>validateContent({...c,actions}),pattern);
 }
});
test('a pause entered during a frame stops all remaining ticks',()=>{
 const clock=new FixedClock();clock.setPaused(false);
 assert.equal(clock.advance(600,()=>clock.setPaused(true)),1);
 clock.setPaused(false);assert.equal(clock.advance(90,()=>{}),0);
 assert.equal(clock.advance(10,()=>{}),1);
});
test('a failed autosave changes neither generation, even after loading an earlier day',()=>{
 const store=memory(),old='roadonden:town:v14.1:';
 sim.reset();store.data.set(old+'auto',pack(JSON.stringify(sim.save())));
 const bank=streetSlots(store),saves=new TownSaves(bank,currentSlots,freshOuting);
 sim.step(4);saves.autosave(sim);
 saves.read(sim,'previous');assert.equal(state().tick,0);
 sim.step(2);saves.autosave(sim);
 assert.equal(bank.summary('auto').tick,2);assert.equal(bank.summary('previous').tick,4);
 const before=new Map(store.data);
 store.setItem=()=>{throw new Error('quota')};
 sim.step(1);assert.throws(()=>saves.autosave(sim),/quota/);assert.deepEqual(store.data,before);
 saves.read(sim,'auto');assert.equal(state().tick,2);saves.read(sim,'previous');assert.equal(state().tick,4);
});
