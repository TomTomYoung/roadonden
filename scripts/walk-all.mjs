// Long integration run. Only player commands, never edits state or commands an NPC.
// A saved intermediate stop can be replayed while diagnosing a later step.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {Simulation,prepareContent} from '../src/core/engine.ts';
import {check} from '../src/core/conditions.ts';
import {actionResources,validateState} from '../src/core/validation.ts';
import {dinnerContent as c,playerRoute,walkId,P,interactions} from '../src/content/dinner.ts';
import {loomGuide} from '../src/game/loom-guide.ts';
import {schoolGuide} from '../src/game/school-guide.ts';
import {theatreGuide} from '../src/game/theatre-guide.ts';
import {walks} from '../src/content/neighbours.ts';
const sim=new Simulation(prepareContent(c)),defs=new Map(c.actions.map(a=>[a.id,a])),menu=new Set(interactions.map(i=>i.id));
const read=()=>sim.frameState(),at=(id=P)=>read().actors[id].locationId;
const ready=(a,s)=>check(a.startGuard,s)&&actionResources(a).every(k=>s.reservations[k]===undefined);
function wait(label,f,max=1200){
 for(let n=0;n<=max;n+=4){const s=read();if(f(s))return;if(n===max)break;sim.step(4)}
 const q=read();
 console.error('Stopped at',at(),q.tick,label,q.actions.map(a=>a.definitionId),q.events.slice(-3).map(e=>e.payload.actionId));
 console.error('Unfinished:',c.actors.filter(a=>a.kind==='resident'&&!q.completions[a.id]).map(a=>a.id).join(' '));
 assert.fail(label);
}
function act(key){
 const a=defs.get(key);assert.ok(a,key);
 assert.ok(a.actorIds.includes(P)&&(menu.has(key)||a.movement),key+' must be accessible to player');
 wait(key,s=>ready(a,s),400);
 const n=read().events.length;sim.enqueue({kind:'start',actorId:P,actionId:key});
 sim.step(1);
 const pickup=read().actions.find(run=>run.definitionId===key)?.pickupTicks??0;
 sim.step(a.durationTicks-1+pickup+(key.startsWith('offer.')?11:a.movement?2:5));
 const es=read().events.slice(n).filter(e=>e.payload.actionId===key);
 assert.ok(es.some(e=>e.type==='engine.action.finished'),key+' '+JSON.stringify(es.slice(-2)));
}
function go(to){
 for(const next of playerRoute(at(),to,read()))act(walkId(P,at(),next));
 assert.equal(at(),to);sim.step(3);
}
function meet(who){
 for(let i=0;i<30;i++){
  if(at()===at(who)&&!read().actions.some(a=>defs.get(a.definitionId).movement?.actorId===who))return;
  go(at(who));
 }
 assert.fail('Cannot find '+who);
}
function run(...list){
 for(const t of list){
  if(t.startsWith('@'))go(t.slice(1));
  else if(t.startsWith('#'))meet(t.slice(1));
  else if(t.startsWith('+'))act('offer.'+t.slice(1));
  else if(t.startsWith('?'))wait(t,s=>!!s.facts[t.slice(1)]);
  else if(t.startsWith('C'))wait(t,s=>!!s.completions[t]);
  else if(t.startsWith('/')){for(const a of c.actions)if(a.id.startsWith(t.slice(1)+'.')&&a.movement)act(a.id)}
  else act(t);
 }
}
function guide(f){
 let g;
 for(let n=0;n<320;n++){
  const s=read();g=f(s);if(g.stage===8)return;
  if(g.to!==at()){go(g.to);continue}
  const a=defs.get(alternate&&g.action==='choose.pause'?'choose.line':g.action);
  if(a&&ready(a,s))act(a.id);else sim.step(6);
 }
 assert.fail('Stalled '+JSON.stringify(g));
}
const alternate=process.argv.includes('--alternate');
const path=process.env.TOWN_RUN_DIR||(alternate?'test-results/other-town':'test-results/one-town');
mkdirSync(path,{recursive:true});
const resume=process.argv.slice(2).find(a=>a!=='--alternate')||'';
let start=!resume;
function chapter(name,fn){
 const file=path+'/'+name+'.json.gz';
 if(!start){if(resume===name){sim.load(JSON.parse(gunzipSync(readFileSync(file))));start=true;}return}
 console.time(name);fn();const save=sim.save();
 const packed=gzipSync(JSON.stringify(save),{level:1});writeFileSync(file,packed);
 sim.load(JSON.parse(gunzipSync(packed)));assert.deepEqual(sim.save(),save);
 console.timeEnd(name);console.log(name,save.state.tick,'ticks',Object.keys(save.state.completions).length,'residents',save.state.events.length,'events');
}
chapter('courtyard',()=>{
 run('@home','talk.nora','+delivery','talk.permission','@market','tell.order','tell.permission','take.package','@home','deliver.package',
  '@quay','tell.dinner.C002','quay.clear','quay.flag','+quay','?quay.stable','@school','tell.dinner.C003','+school.tomorrow','?dinner.done',
  '@market','tell.receipt','@school','+school.trial','C064','@yard','+ben.stop','?package.collected','garden.open','@garden','toy.place','C004',
  '@ruth','+ruth.repair','C006','@celia','+celia.callers','celia.role.callers','@shoe','+leo.box','C008');
});
chapter('rooms',()=>{
 run('#C009','talk.elias','+elias.key','confirm.key.consent','@pawn','tell.coat','tell.keyConsent','take.eliasKey','#C009','give.eliasKey','C009','@a301','#C010','tell.entered','C010','@agnes','talk.agnes','#C011','tell.agnes','C011','C025');
 run('@scaffold','talk.sam','+sam.wait','?sam.waiting','@iris','talk.iris','tell.samRoute','tell.samWaiting','+iris.notice','C014','C015');
 run('@hester','@theatreProps','talk.theo','tell.pillow','C075','pillow.take','@hester','pillow.return','C017','@vera','talk.bee','+bee.hold','C021','C020');
});
chapter('post',()=>{
 run('#C009','talk.address.elias','+address.elias','#C015','talk.address.iris','+address.iris','@a3','plates.lookA','@H.hall3','plates.lookH','#C012','tell.platesA','tell.platesH','address.give.elias','address.give.iris','+plates.check','C012');
 run('@postDoor','talk.abelKeys','talk.beatrice','+post.try','?post.strain','post.inspectBottom','tell.postScrape','C016','@sorting','talk.beatrice','+post.table','post.moveTable','@envelopes','post.takeBag','@sorting','post.deliverBag','C090');
 run('@H.hall2','bell.pull','@nellWindow','bell.listen','#C084','talk.oscar','tell.bellOutside','tell.bellInside','+oscar.explain','@nellWindow','nell.call','?oscar.explained','+bell.entry','?bell.fixed','@H.hall2','bell.test','C084','#C013','talk.nell','+nell.delivery','@mailShelf','nell.pickup','#C013','nell.deliver','C013');
});
chapter('night',()=>{
 run('#C018','talk.alf','#C019','talk.pip','+watch.pipMeet','@inn','+watch.alfMeet','?watch.handed');
 const inspect=()=>run('@liftOld','lift.inspectOld','@liftGround','lift.inspectNew');
 inspect();run('#C022','+caleb.walk','@liftOld','/caleb.guide','C022','@notice','map.takeCopy','@inn','map.givePip','C019');
 inspect();run('#C044','talk.harriet','#C044','tell.liftOld','tell.liftNew','+lift.signs','?lift.signposted','@liftGround','+lift.playerTrip','/lift.playerTrip','C044');
 run('@basil','talk.rose','@martha','talk.noah','+quiet.noah','@basil','+quiet.rose','?quiet.clockOff','quiet.test','?quiet.cause','@martha','talk.quietResult','+quiet.time','C023','C024');
 run('@instruments','lena.readOrder','tell.lenaOrder','+lena.reference','C057');
});
chapter('market',()=>{
 run('@breadLine','queue.askJack','queue.askHazel','@bakery','queue.askGiles','@breadLine','queue.tell','+queue.courier','?queue.ticket',
  '@bakery','queue.takeStub','pie.hours','nina.askPrice','@avenue.1','pie.correct','C031','@pieStand','+pie.read','?pie.open','pie.buy.applePie','@marketBench','pie.eat.applePie','nina.tell',
  '@bakery','bread.inspect','tell.breadMarks','+bread.traditional','@bakeYard','heat.inspect','tell.heat.elsie','+heat.elsie','@bakery','tell.heat.giles','+heat.giles','?bread.baked','C029','C036',
  '@breadLine','queue.showStub','C035','@marketBench','nina.review','@bakery','nina.report','C026',
  '@mill','mill.left','mill.right','mill.test','@grain','mill.invite','@mill','mill.show','C027','C048',
  '@barrels','keg.rule','@drinks','keg.explain','keg.marks','@barrels','keg.invite','C032','C033','@drip','tom.dry','tom.tell','+tom.shortcut','C028','C034');
});
chapter('yard',()=>{
 run('@cartBay','net.ask','net.tracks','net.tell.marks','@netMat','net.mat','@cartBay','net.tellMat','+net.move','?net.lift',
  '@cartGarage','haul.driver','@cartWash','wash.ask','+wash.pause','?wash.clear',
  '@freightWalk','lane.ask','@cartWash','lane.tell','?lane.mark','@freightWalk','lane.reply','+lane.escort','?lane.far','lane.exit.0','?lane.return',
  '@freightLow','haul.ask','+haul.call','@cartWash','?haul.load','+haul.agree','?haul.plan','?haul.passed','?lane.open','@freightLow','?lift.up','C037','C038','C039','C042','C046',
  '@cartWash','wash.glint','wash.tip','@back.2','tow.trace','@cartGarage','tow.copy','@cross.2','tow.tell',
  '@washBoots','skiff.ask','@shoe','skiff.slip','@washBoots','skiff.tell','+skiff.try','@N.roof','boat.ask','boat.leaf','boat.tell','+boat.launch','C040','C041','C043','C047');
});
chapter('loom',()=>{for(const id of alternate?['water','box','curtain','bird','close']:['close','bird','curtain','box','water'])guide(s=>loomGuide(s,id));});
chapter('school',()=>{for(const id of alternate?['roll','juice','voice','duty']:['duty','voice','juice','roll'])guide(s=>schoolGuide(s,id));});
chapter('theatre',()=>{
 guide(theatreGuide);
 run('@actorHome',alternate?'teaScene.line':'teaScene.pause');assert.ok(read().facts['teaScene.served']);
});
chapter('east',()=>{
 const order=alternate?['sweep','cue','view','beam','wheel','root','case','shift','printout','early','seat','initial','poem','pay','plane','postbag','sketch','parting']:walks.map(w=>w.key);
 assert.deepEqual(new Set(order),new Set(walks.map(w=>w.key)));
 for(const key of order){
  const w=walks.find(w=>w.key===key);
  for(const id of [w.lead,w.partner].filter(Boolean)){meet(id);act('ask.'+id)}
  go(w.spot);act(key+'.look');meet(w.lead);
  act(key+(alternate&&menu.has(key+'.way1')?'.way1':'.way0'));
  if(alternate){
   if(key==='sweep'){go('audience');assert.ok(!read().completions.C080);continue}
   if(key==='cue')run('?sweep.done');
   if(['wheel','initial','printout'].includes(key))go(w.end);
  }
  run('?'+key+'.done');
 }
 if(alternate){
  const q=read();
  for(const w of walks)if(menu.has(w.key+'.way1'))assert.ok(q.facts[w.key+'.way1'],w.key);
  assert.equal(q.objects.cutting.custody.id,'bRoof');
  assert.equal(q.objects.promptCloth.custody.id,'wings');
  assert.ok(q.facts['show.line']);
 }
});
chapter('lastDay',()=>{
 wait('100 residents',s=>Object.keys(s.completions).length===100);
 go('inn');const arrived=sim.save();
 writeFileSync(path+'/beforeEnd.json.gz',gzipSync(JSON.stringify(arrived)));
 assert.equal(at('C031'),'shopOffice');
 const end=read();assert.ok(!end.events.some(e=>e.tick>end.completions.C021.achievedAt&&e.payload.actionId==='bee.hold'));
 for(const id of ['stay','leave']){
  sim.load(arrived);act('farewell.'+id);
  const s=read();assert.ok(s.facts['farewell.'+id]);assert.equal(s.events.filter(e=>e.type==='engine.goal.completed').length,100);
  for(const k of ['stay','leave'])assert.ok(!ready(defs.get('farewell.'+k),s));
  go('street');validateState(read(),c);
 }
});
assert.ok(start,'Unknown chapter');
