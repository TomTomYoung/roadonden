// Bounded, reproducible exploration. A stalled search is NOT proof of a softlock.
import {parseArgs} from 'node:util';
import {gzipSync} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
import {player,menu,residents,names,ready,randomSource,liftFirst} from './order-player.mjs';
import {route,P,dinnerContent as c} from '../src/content/dinner.ts';
import {check} from '../src/core/conditions.ts';

const {values:opt}=parseArgs({options:{
 seeds:{type:'string',default:'7'},'lift-first':{type:'boolean'},'roam':{type:'boolean'},out:{type:'string',default:'test-results/orders'}
}});
const seeds=opt.seeds.split(',').map(x=>{
 if(!/^\d+$/.test(x)||Number(x)>0xffffffff)throw new Error('Invalid seed: '+x);
 return Number(x);
});
mkdirSync(opt.out,{recursive:true});
function* beliefs(g){
 if(g.op==='belief'&&g.actorId===P&&g.stance==='believe')yield g.propositionId;
 for(const e of g.conditions??[])yield* beliefs(e);
}
const required=new Map([...menu.values()].map(i=>[i.id,[...beliefs(i.visible)]]));
const loans=[['privacy','iris.cloth'],['padding','quiet.pad'],['ovenGauge','bread.gauge']];

function nextInput(s,rng,used,blocked){
 const pos=s.actors[P].locationId,possible=[],needs=new Set();
 // This hypothetical view is only a destination heuristic. Walking and every
 // interaction are checked against the unmodified live world when performed.
 const view=dest=>({...s,actors:{...s.actors,[P]:{...s.actors[P],locationId:dest}}});
 for(const a of menu.values()){
  if(used.has(a.id)||blocked.get(a.id)>s.tick||a.id.startsWith('farewell.'))continue;
  const dest=a.location??s.actors[a.who].locationId;
  if(!ready(view(dest),a.id)){
   for(const k of required.get(a.id))if(s.facts[k]&&s.actors[P].beliefs[k]?.stance!=='believe')needs.add(k);
   continue;
  }
  const dist=route(pos,dest).length;
  possible.push({id:a.id,dest,weight:rng()*(1+dist)**(opt.roam?-0.65:-1.75)});
 }
 if(possible.length)return possible.sort((a,b)=>b.weight-a.weight)[0];
 // A fact becoming true elsewhere does not make the player a witness.
 for(const clue of c.clues){
  if(!clue.automatic||!clue.observerIds.includes(P)||!needs.has(clue.propositionId)||
     !check(clue.visible,view(clue.locationId))||blocked.get(clue.locationId)>s.tick)continue;
  return {dest:clue.locationId,observe:clue.propositionId};
 }
 // Delivering the letter sends Nell home. Calling her a second time is legal.
 if(!s.completions.C084&&s.facts['nell.received']&&used.has('nell.call')&&
    ready(view('nellWindow'),'nell.call')&&!(blocked.get('nell.call')>s.tick)){
  return {dest:'nellWindow',id:'nell.call'};
 }
 for(const [loan,key] of loans){
  const id='borrow.'+loan,dest=menu.get(id).location;
  if(s.actors[P].accepted[key]&&ready(view(dest),id)&&!blocked.has('reuse.'+id)){
   blocked.set('reuse.'+id,1);return {dest,id};
  }
 }
}
function run(seed){
 const label=(opt['lift-first']?'lift-first-':'free-')+(opt.roam?'roam-':'')+seed,path=opt.out+'/'+label;
 const rng=randomSource(seed),p=player(),blocked=new Map(),recoveries=[];
 if(opt['lift-first']){
  liftFirst(p);
  p.sim.load(JSON.parse(JSON.stringify(p.sim.save())));
  p.sim.step(1250);
 }
 const used=new Set(p.trace.filter(t=>t.ok&&menu.has(t.id)).map(t=>t.id));
 let misses=0,steps=0;
 for(;steps<580&&misses<30;steps++){
  const s=p.read(),done=Object.keys(s.completions).length;
  if(done===residents.length)break;
  const next=nextInput(s,rng,used,blocked);
  if(next&&p.go(next.dest)&&(next.observe?p.read().actors[P].beliefs[next.observe]?.stance==='believe':
     ready(p.read(),next.id)&&p.act(next.id))){
   if(next.observe||used.has(next.id))recoveries.push({tick:s.tick,done,...next});
   if(next.id)used.add(next.id);
   if(used.size%80===0)console.log(label,s.tick,used.size,done);
   misses=0;
  }else{
   if(next)blocked.set(next.id??next.dest,s.tick+180);
   p.sim.step(48);misses++;
  }
 }
 const s=p.read(),missing=residents.filter(id=>!s.completions[id]);
 const report={label,seed,tick:s.tick,steps,misses,done:residents.length-missing.length,
  missing:missing.map(id=>[id,names.get(id)]),used:[...used],recoveries,
  commands:s.commandLog.length,order:Object.keys(s.completions),endings:[]};
 if(missing.length){
  report.status='inconclusive';
  writeFileSync(path+'.save.json.gz',gzipSync(JSON.stringify(p.sim.save()),{level:1}));
  process.exitCode=1;
 }else{
  report.inn=p.finish();
  report.endings=['stay','leave'];report.status='passed';
 }
 writeFileSync(path+'.json',JSON.stringify(report,null,2)+'\n');
 console.log(label,report.status,report.done,'residents',report.tick,'ticks',used.size,'unique actions',missing);
 return report;
}
const reports=seeds.map(run);
console.log('Unique menu actions',new Set(reports.flatMap(r=>[...r.used,...r.endings.map(id=>'farewell.'+id)])).size,'of',menu.size);
