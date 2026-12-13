// Node 24+. The article uses only changes to the displayed fields, never the player's stored games.
// node scripts/trace-errand.mjs > ../altchan-pages/assets/errand-data.js
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/engine.ts';
import { dinnerContent, P, M, N, playerRoute, walkId } from '../src/content/dinner.ts';

const sim=new Simulation(dinnerContent);
const durations=new Map(dinnerContent.actions.map(a=>[a.id,a.durationTicks]));
const places=new Map(dinnerContent.places.map(p=>[p.id,p.name]));
const receipt='ingredients.received';
function perform(actionId,extra=5){
  const start=sim.snapshot().tick;
  sim.enqueue({kind:'start',actorId:P,actionId});
  sim.step(durations.get(actionId)+extra);
  assert.ok(sim.snapshot().events.some(e=>e.tick>start&&e.type==='engine.action.finished'&&e.payload.actionId===actionId),actionId);
}
function walk(to){
  const state=sim.snapshot();
  let from=state.actors[P].locationId;
  for(const next of playerRoute(from,to,state)){
    perform(walkId(P,from,next),1);
    from=next;
  }
}
walk('home');
perform('talk.nora');perform('offer.delivery',13);perform('talk.permission');
walk('market');
perform('tell.order');perform('tell.permission');perform('take.package');
walk('home');

const start=sim.snapshot().tick, frames=[];
function record(){
  const s=sim.snapshot(), knows=id=>s.actors[id].beliefs[receipt]?.stance==='believe';
  const doing=id=>s.actions.some(a=>a.definitionId===id);
  const view={
    place:places.get(s.actors[P].locationId), received:s.facts[receipt], player:knows(P),
    nora:knows(N), meal:s.facts['meal.ready'], mabel:knows(M),
    speaking:doing('tell.receipt'), closing:doing('mabel.close'), closed:s.facts['mabel.closed']
  };
  const prev=frames.at(-1);
  if(!prev||Object.keys(view).some(key=>prev[key]!==view[key]))frames.push({t:s.tick-start,...view});
}
function advance(n){
  for(let k=0;k<n;k++){sim.step();record();}
}
record();sim.enqueue({kind:'start',actorId:P,actionId:'deliver.package'});advance(13);
let from='home';
for(const next of playerRoute(from,'market',sim.snapshot())){
  const actionId=walkId(P,from,next);
  sim.enqueue({kind:'start',actorId:P,actionId});
  advance(durations.get(actionId)+1);
  from=next;
}
const branch=sim.save(), split=branch.state.tick-start;
assert.ok(frames.at(-1).player&&frames.at(-1).nora&&!frames.at(-1).mabel);
assert.equal(from,'market');
const both=frames.length;
advance(40);
const silent=frames.splice(both);
assert.equal(sim.snapshot().facts['mabel.closed'],false);
assert.notEqual(sim.snapshot().actors[M].beliefs[receipt]?.stance,'believe');
sim.load(branch);
sim.enqueue({kind:'start',actorId:P,actionId:'tell.receipt'});
advance(40);
const report=frames.splice(both);
assert.ok(report.at(-1).closed&&report.at(-1).mabel);
const trace={tickMs:dinnerContent.tickMs,split,end:split+40,frames,silent,report};
console.log('export const trace = '+JSON.stringify(trace,null,2)+';');
