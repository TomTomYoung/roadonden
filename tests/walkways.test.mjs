import test from 'node:test';
import assert from 'node:assert/strict';
import {blockPlaces,blockPlaceById} from '../src/content/block.ts';
import {clearSegment,along,passage} from '../src/content/walkways.ts';
import {dinnerContent} from '../src/content/dinner.ts';
const coords=p=>({x:p.x,y:p.y});
test('all directed links have a reversible, swept walking surface, including scripted journeys',()=>{
 let count=0;
 for(const a of blockPlaces)for(const id of a.links){
  const p=passage(a.id,id),b=blockPlaceById.get(id);
  assert.deepEqual(p.points[0],coords(a));
  assert.deepEqual(p.points.at(-1),coords(b));
  assert.deepEqual(p.points,passage(id,a.id).points.toReversed());
  for(let i=1;i<p.points.length;i++)assert.ok(clearSegment(p.points[i-1],p.points[i]));
  for(const offset of [-10,0,10])for(const f of [-1,0,.05,.3,.5,.71,.99,1,2]){
   const pos=along(p,f,offset);
   assert.ok(clearSegment(pos,pos),a.id+' '+id);
   if(f<=0||f>=1)assert.deepEqual(coords(pos),coords(f<=0?a:b));
  }
  count++;
 }
 assert.equal(count,732);
 for(const {movement:m} of dinnerContent.actions)if(m)assert.ok(passage(m.from,m.to));
});
test('the A201 door is approached along the corridor. No side door into A202',()=>{
 const p=passage('a2','home');
 assert.deepEqual(p.points,[{x:332,y:470},{x:104,y:470},{x:104,y:430}]);
 assert.deepEqual(coords(along(p,.5)),{x:198,y:470});
 assert.equal(clearSegment(blockPlaceById.get('ruth'),blockPlaceById.get('home')),false);
 assert.equal(clearSegment({x:125,y:470},{x:125,y:430}),false);
 assert.throws(()=>passage('home','ruth'));
});
test('postal side door, external ladder, lift, roofs and narrow side streets retain separate paths',()=>{
 assert.ok(passage('postSide','sorting').points.some(p=>p.x===5203&&p.y===650));
 assert.equal(clearSegment(blockPlaceById.get('dryCloth'),blockPlaceById.get('scaffold')),false);
 assert.ok(passage('dryCloth','scaffold').points.some(p=>p.x>1630));
 assert.equal(passage('liftGround','liftUpper').points.length,2);
 assert.equal(passage('a3','aRoof').points[1].x,332);
 for(let i=0;i<6;i++){
  const mid=along(passage('cross.'+i,'south.'+i),.5);
  assert.equal(mid.x,818+i*1240);
 }
});
