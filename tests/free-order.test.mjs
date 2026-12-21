import test from 'node:test';
import assert from 'node:assert/strict';
import {player,ready,liftFirst} from '../scripts/order-player.mjs';
import {dinnerContent} from '../src/content/dinner.ts';
import {validateState} from '../src/core/validation.ts';

test('Harriet can escort Caleb after her trip with the player, including a save with the request already accepted',()=>{
 const p=player();
 liftFirst(p);
 const initial=p.read();
 assert.ok(initial.completions.C044);
 assert.equal(initial.completions.C022,undefined);
 assert.equal(initial.facts['lift.roundDone'],true);
 assert.equal(initial.facts['lift.requested'],true);
 assert.equal(initial.facts['caleb.liftChecked'],false);
 // The other contract should stay unavailable. The existing promise must work.
 assert.equal(ready(initial,'offer.caleb.walk'),false);
 p.sim.load(JSON.parse(JSON.stringify(p.sim.save())));
 p.sim.step(1250);
 const s=p.read();
 const finishes=s.events.filter(e=>e.type==='engine.action.finished');
 const trips=finishes.filter(e=>e.payload.actionId.startsWith('lift.calebTrip.'));
 assert.deepEqual(trips.map(e=>e.payload.actionId),Array.from({length:6},(_,i)=>'lift.calebTrip.'+i));
 for(const e of trips)assert.deepEqual(new Set(e.actorIds),new Set(['C022','C044']));
 assert.equal(s.facts['caleb.liftChecked'],true);
 assert.ok(s.completions.C022&&s.facts['caleb.posted']);
 assert.ok(s.completions.C022.achievedAt>trips.at(-1).tick);
 assert.deepEqual(s.completions.C044,initial.completions.C044);
 for(const id of ['C022','C044']){
  assert.equal(s.events.filter(e=>e.type==='engine.goal.completed'&&e.actorIds.includes(id)).length,1);
 }
 validateState(s,dinnerContent);
});
