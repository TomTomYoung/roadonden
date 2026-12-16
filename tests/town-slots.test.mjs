import test from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack,townSlots} from '../src/storage/town-slots.ts';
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
