import test from 'node:test';
import assert from 'node:assert/strict';
import {blockPlaceById} from '../src/content/block.ts';
import {busPhase,stationBoards,eastAt,corners,links,platforms,eastLine} from '../src/game/east.ts';

test('all shortcuts, scenic positions and exit labels identify real places in one town',()=>{
 assert.equal(new Set(corners.map(v=>v[0])).size,8);
 for(const [id] of corners)assert.ok(blockPlaceById.has(id),id);
 for(const [view,marks] of Object.entries(platforms)){
  for(const [place,[x,y]] of Object.entries(marks)){
   assert.ok(blockPlaceById.has(place),place);assert.equal(eastAt(place),view);
   assert.ok(x>0&&x<1672&&y>0&&y<732);
  }
  for(const [id,label] of links[view])assert.ok(label&&blockPlaceById.has(id),id);
 }
 assert.equal(eastAt('home'),undefined);
});
test('the departure uses the crew action and completion time, including after a reload',()=>{
 const s={tick:100,actions:[],completions:{},facts:{}};
 assert.ok(busPhase(s).door);
 s.actions=[{definitionId:'seat.done',elapsedTicks:14}];assert.equal(busPhase(s).door,false);
 s.actions=[];s.completions.C096={achievedAt:100};s.facts['seat.done']=true;
 assert.ok(busPhase(s).leaving);assert.match(eastLine('station',s),/車輪/);
 s.tick=125;assert.ok(busPhase(s).x>740);assert.deepEqual(busPhase(JSON.parse(JSON.stringify(s))),busPhase(s));
 s.tick=148;assert.equal(busPhase(s),null);assert.match(eastLine('station',s),/見送った/);
});
test('the post office follows the original letter from player to Nell and the receipt book',()=>{
 const s={facts:{},objects:{nellLetter:{custody:{kind:'actor',id:'player'}}}};
 assert.match(eastLine('counter',s),/ポケット/);
 s.objects.nellLetter.custody.id='C013';s.facts['nell.received']=true;
 assert.match(eastLine('counter',s),/受領印/);
 s.facts['postbag.done']=true;assert.match(eastLine('counter',s),/空っぽ/);
});

test('a corrected timetable agrees with the platform and a later passenger still has a bus',()=>{
 const s={tick:176,actions:[],completions:{C096:{achievedAt:102}},facts:{'seat.done':true}};
 assert.equal(busPhase(s),null);
 assert.match(stationBoards(s).platform,/２０分/);assert.match(stationBoards(s).paper,/０２分/);
 s.facts['printout.done']=true;
 assert.match(stationBoards(s).paper,/２０分/);
 s.facts['early.plan']=true;assert.ok(busPhase(s).door);
 s.completions.C095={achievedAt:176};s.facts['early.done']=true;
 assert.ok(busPhase(s).leaving);
 s.tick=225;assert.equal(busPhase(s),null);
});
