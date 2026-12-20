import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interactions, dinnerContent, greetings, P, N, M} from '../src/content/dinner.ts';
import {linesFor, placement, thought, greetingLine, sceneLines, spoken} from '../src/game/balloons.ts';
import {performanceCue} from '../src/game/theatre-guide.ts';
import {lastLine} from '../src/content/theatre.ts';
const find=id=>interactions.find(i=>i.id===id);
test('the Nora and Mabel replies follow their speakers',()=>{
 for (const [id,actor] of [['talk.nora',N],['tell.order',M]]){
  const [line]=linesFor(find(id));
  assert.equal(line.kind,'speech');assert.equal(line.actor,actor);
 }
});
test('objective copy and text copied from a page belong to the player',()=>{
 const pkg=find('take.package');
 assert.deepEqual(linesFor(pkg),[thought(pkg.text)]);
 for(const i of interactions.filter(i=>i.id.startsWith('cup.copy.'))) assert.deepEqual(linesFor(i),[thought(i.text)]);
});
test('pie purchases advance from the seller to a player thought',()=>{
 const sale=interactions.find(i=>i.id.startsWith('pie.buy.'));
 const [reply,after]=linesFor(sale);
 assert.equal(reply.kind,'speech');assert.equal(reply.actor,sale.who);
 assert.deepEqual(after,thought('市場のベンチで食べられる。'));
});
test('all lines have an actor and a message',()=>{
 const actors=new Set(dinnerContent.actors.map(a=>a.id));
 for(const i of interactions)for(const line of linesFor(i)){
  assert.ok(line.words.trim(),i.id);
  assert.ok(actors.has(line.actor),i.id);
  if(line.kind==='thought')assert.equal(line.actor,P);
 }
});
test('tail points at the speaker on both edges and flips near the top',()=>{
 for(const x of [10,90,160,308]) for(const head of [50,300]) for(const thought of [true,false]){
  const b=placement({x,head,foot:head+55},295,125,{left:8,right:312,top:8,bottom:540},thought);
  assert.ok(b.x>=8&&b.x+295<=312);
  assert.ok(Math.abs(b.x+b.point-x)<2);
  assert.equal(b.below,head===50);
 }
});
test('the visitor observes the dog, Finn, the shoes behind the curtain and sleeping residents',()=>{
 for(const id of ['animal.dog.nora','C020','C060']){
  assert.deepEqual(greetingLine(id,greetings[id],false),thought(greetings[id]));
 }
 assert.equal(greetingLine('C017',greetings.C017,false).kind,'speech');
 assert.deepEqual(greetingLine('C017','眠っている。',true),thought('眠っている。'));
 assert.deepEqual(greetingLine('C060','「明日も読むね」',true),spoken('C060','明日も読むね'));
 assert.equal(greetingLine('C049',greetings.C049,false).kind,'speech');
});
test('Vera speaks the original line before the bell, while stage directions follow the player',()=>{
 const lines=ticks=>sceneLines(performanceCue('cup.long',ticks),'C069');
 assert.deepEqual(lines(4),[spoken('C069',lastLine)]);
 assert.equal(lines(60)[0].kind,'thought');
 assert.deepEqual(sceneLines(performanceCue('cup.cut',0),'C069'),
  [spoken('C069','閉店です'),thought('客は傘を開いた。')]);
 assert.deepEqual(sceneLines('乗場を指さした。「駅方面」','C095'),
  [thought('乗場を指さした。'),spoken('C095','駅方面')]);
});
