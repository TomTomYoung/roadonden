import test from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack,townSlots,currentSlots,streetSlots} from '../src/storage/town-slots.ts';
import {Saves} from '../src/storage/saves.ts';

test('town slot encoding preserves consecutive repeated phrases, Unicode, and a saturated dictionary',()=>{
  let seed=1;
  const noise=Array.from({length:900000},()=>String.fromCharCode(32+((seed=Math.imul(seed,1664525)+1013904223>>>0)%97))).join('');
  for(const json of ['{}','A'.repeat(100000),'七番の半券 🐕'.repeat(5000),JSON.stringify({text:'やきたて'.repeat(30000),noise})]){
    const encoded=pack(json);
    if(json.length>1024)assert.ok(encoded.length<json.length);
    assert.equal(unpack(encoded),json);
    assert.equal(unpack(json),json);
  }
});
test('slot failures propagate, both autosaves and manual saves are lossless, JSON stays portable',()=>{
  const data=new Map();const store=townSlots({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
  const saves=new Saves(store,'v9:'),history='店先で札を受け取った。'.repeat(2000);
  let tick=1;const sim={save:()=>({tick,history}),load:v=>{assert.equal(v.history,history);tick=v.tick;}};
  saves.autosave(sim);tick=2;saves.autosave(sim);tick=3;saves.write(sim,1);
  assert.equal(JSON.parse(saves.export(sim)).tick,3);assert.ok(data.get('v9:manual:1').length<history.length/2);
  saves.read(sim,'previous');assert.equal(tick,1);saves.read(sim,'auto');assert.equal(tick,2);
  saves.read(sim,1);assert.equal(tick,3);
  data.set('v9:manual:1',data.get('v9:manual:1').slice(0,-1));
  assert.throws(()=>saves.read(sim,1),/圧縮/);assert.equal(tick,3);
  assert.throws(()=>unpack('RD9L1:9999999999:123'),/圧縮/);
  assert.throws(()=>unpack('RD9L1:11:'+String.fromCharCode(256)),/圧縮/);
  assert.throws(()=>townSlots({setItem(){throw new Error('quota');}}).setItem('k',history),/quota/);
});

function journey(){
 const events=Array.from({length:1500},(_,i)=>{
  const id=i*3+1,tick=Math.floor(i/4),instanceId=i%71+1;
  const payload=i%3?{instanceId,effectId:instanceId+':玄関:鳴らす',actionId:'walk',retryAt:tick+12}:{sourceEventId:id-1};
  return {id,tick,type:'engine.action.finished',actorIds:['C081'],subjectIds:[],locationId:'sorting',payload,causalEventIds:i>1?[id-6,id-3]:[]};
 });
 return {schemaVersion:2,contentVersion:'town-0.14.0',state:{events,tick:500}};
}
test('event table and delta streams preserve text, IDs with gaps, causes, repeated ticks and payloads',()=>{
 const text=JSON.stringify(journey()),archive=pack(text);
 assert.match(archive,/^RD14H1:/);assert.ok(archive.length<text.length/5);
 assert.equal(unpack(archive),text);
 for(const broken of [archive.slice(0,-1),'RD14H1:9:9:abc','RD14H1:9:9:'.concat(archive),'RD14H1:1:1:{[]'])assert.throws(()=>unpack(broken),/圧縮/);
});
test('unrecognized event layouts always round-trip without the event table',()=>{
 const save=journey(),first=save.state.events[0];
 for(const e of [{payload:{},...first},{...first,extra:1},{...first,payload:{retryAt:null}}]){
  save.state.events[0]=e;const json=JSON.stringify(save);
  assert.doesNotMatch(pack(json),/^RD14H1:/);assert.equal(unpack(pack(json)),json);
 }
});
test('the five new slots initially read v14 and never overwrite its saves',()=>{
 const data=new Map(),old='roadonden:town:v14:',world=journey(),suffixes=['manual:1','manual:2','manual:3','auto','previous'];
 const store=streetSlots({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
 const before=JSON.stringify(world),legacy=JSON.stringify(world,null,1);
 for(const k of suffixes){data.set(old+k,pack(legacy));assert.equal(store.getItem(currentSlots+k),legacy)}
 const sim={save:()=>world},saves=new Saves(store,currentSlots);
 for(const n of [1,2,3])saves.write(sim,n);
 saves.autosave(sim);world.state.tick++;saves.autosave(sim);
 for(const k of suffixes){
  assert.equal(store.getItem(currentSlots+k),k==='auto'?JSON.stringify(world):before);
  assert.equal(unpack(data.get(old+k)),legacy);
 }
 assert.equal(saves.export(sim),JSON.stringify(world));
});
