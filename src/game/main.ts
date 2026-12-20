import {Balloons,greetingLine,linesFor,sceneLines,thought} from './balloons.ts';
import {corners,viewTitles} from './east.ts';
import {Scenes,sceneAt} from './scenes.ts';
import {wireSound} from './audio-controls.ts';
import {StreetSound} from './sound.ts';
import {walks,lastWords,nextStop,type Walk} from '../content/neighbours.ts';
import {theatreGuide,scriptNotes,performanceCue} from './theatre-guide.ts';
import {isSchool,schoolStories,schoolGuide,type SchoolStory} from './school-guide.ts';
import {loomGuide,loomStories,type LoomStory} from './loom-guide.ts';
import {fareUnlocked,yardGuide,yardStories,type YardStory} from './yard-guide.ts';
import {townSlots,streetSlots,currentSlots} from '../storage/town-slots.ts';
import {marketWalks,ticketGuide} from './market-guide.ts';
import { dinnerGuide, searchKey } from './guide.ts';
import { assets } from './assets.ts';
import { Simulation,prepareContent } from '../core/engine.ts';
import { FixedClock } from '../core/clock.ts';
import {actionResources} from '../core/validation.ts';
import { check } from '../core/conditions.ts';
import {TownSaves,remainingWalk,plan,meetingPlace,legEnd,freshOuting,type Destination,type Outing} from './outing.ts';
import {isLiftLeg,ridePosition,passengerLift} from '../core/passenger-lift.ts';
import { dinnerContent as content, interactions, greetings, walkId, P } from '../content/dinner.ts';
import type { Interaction } from '../content/dinner.ts';
import { blockPlaceById, buildingNames, floorLabel } from '../content/block.ts';
import { districts } from '../content/town-layout.ts';
import { BlockRenderer } from './renderer.ts';
import type { WorldState } from '../core/types.ts';

const $ = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>('town'),renderer=new BlockRenderer(canvas);
const stageCanvas=$<HTMLCanvasElement>('scene'),scenes=new Scenes(stageCanvas,renderer.images),sound=new StreetSound(text=>toast(text,true));
const audioControls=wireSound(sound,$('sound'));
const balloons=new Balloons(id=>content.actors.find(a=>a.id===id)?.displayName??'声');
function drawStreet(sub:number){
 if(modal.open){balloons.hide();return}
 const closeUp=!stageCanvas.hidden;
 if(closeUp){
  scenes.thinking=balloons.thinking;
  scenes.draw(state,sub);
  const aside=scenes.aside;
  if(aside)balloons.scene(aside.actor+aside.text,sceneLines(aside.text,aside.actor));
  else balloons.scene('',[]);
  const speaker=balloons.actor;
  if(speaker)balloons.draw(stageCanvas,scenes.anchor(speaker));
 }else{
  balloons.scene('',[]);
  renderer.thinking=balloons.thinking;
  renderer.track(balloons.actor??'');
  renderer.drawMini(mini,state);renderer.draw(state,path,sub);
  if(balloons.active)balloons.draw(canvas,renderer.anchor());
 }
}
let near=true,focusWalk:Walk|undefined,destination:Destination|null=null;
const modal=$<HTMLDialogElement>('modal'),body=$('modal-body');
const sim=new Simulation(prepareContent(content)),clock=new FixedClock();
const slots=streetSlots({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
const saves=new TownSaves(slots,currentSlots,captureOuting);
let guiding=false,marketGuide=false;
let yardStory:YardStory|null=null;
type SideStory=LoomStory|SchoolStory|'cup';
const sideGuide=(key:SideStory)=>key==='cup'?theatreGuide(state):isSchool(key)?schoolGuide(state,key):loomGuide(state,key);
let loomStory:SideStory|null=null;
const currentGuide=()=>loomStory?sideGuide(loomStory):yardStory?yardGuide(state,yardStory):marketGuide?ticketGuide(state):dinnerGuide(state);
let state=sim.frameState(),paused=false,fast=false,brisk=false,path:string[]=[],lastFrame=performance.now(),lastTickTime=lastFrame,seenEvent=0,toastTimer=0,uiSignature='';
const definitions=new Map(content.actions.map(a=>[a.id,a]));
const places=new Map(content.places.map(p=>[p.id,p]));
const completionWords:Record<string,string>={...lastWords,
 C049:'「きみの分も、カップを出そうか」',
 C050:'「あの印が合ったとき、もう昼飯を食ってよかったんだなあ」',
 C051:'「尾が二つに分かれるところが好きなんだ」',
 C052:'「あの人ね、必ず二つ入れたか聞くの」',
 C053:'「今日の絵は一枚。紙くずは籠いっぱい」',
 C055:'「久しぶりに階段の窓から海が見えたよ」',
 C056:'「あの鉛筆の線、わしより細かったよ」',
 C058:'「箱をもうひとつ作るの。今度は贈り物」',
 C071:'「三つ数えるの、やっぱり好きだな」',
 C072:'「一度だけ私も客席で見たかったんだ」',
 C027:'「聞こえる？　さっきまでの、袋を突き返す音よりずっといい音でしょう」',
 C028:'「両手が空くと、歩くときってこんなに腕を振るもんだったかね」',
 C029:'「父は端っこが好きでね。私のぶん、残してくれるかしら」',
 C030:'「売れた場所に、車輪の跡が二本。明日もここだ」',
 C031:'「今日の札には日付も書いたわ。画鋲がかぶらないよう、少し内側にね」',
 C032:'「二つ返したよ。今度は蓋を数えずに済んだ」',
 C033:'「修理待ちが一つ。帳面の空欄は、もう一つもないわ」',
 C035:'「七のところ、線を一本足したよ。母さんが書くのとおんなじ！」',
 C036:'「最後の一口、一番かたいところだった。いい音、聞こえた？」',
 C037:'「荷台は戻りましたよ。次は紙。あの一箱で何枚描くつもりかしら」',
 C038:'「息子が描いたのは台車じゃなくて、車輪の跡のほうでした」',
 C039:'「横断路、どうぞ。急いでいた人の歩く音って、みんな違うのね」',
 C040:'「車輪もぴかぴか。今度は俺が風呂に入る番だ」',
 C041:'「指輪の内側にね、小さな舟が浮かんでいるの」',
 C042:'「赤い縁に黄色がひと目。そこが一番丈夫だよ」',
 C043:'「お客さん、帰りは歩いていくって」',
 C046:'「最後の人の顔、覚えてるわ。描いたんだから」',
 C047:'「返した長靴、ちゃんと両方そろってたでしょう？」',
 C059:'「札は返したけど、まだここにいていいのよ」',C060:'「橋が起きないように、明日も小さい声で読むね」',
 C061:'「ソフィーちゃんは一人。今度は赤い鞄の印を付けておくわ」',C062:'「僕も座っていいですか。椅子がひとつ、余ったので」',
 C063:'「乾いたら、ここで受け取れますよ」',C065:'「二人で歩くと、どっちの道でもいいね」',C066:'「明日はあの子と並んで待合の名前を読んでおきます」',
 C067:'「橋の絵がある本だったでしょう。今度は読んでみてね」',C068:'「押さない方がうまくいくよ。もう一回見てく？」',
 C069:'「あの人が傘を畳むまで、ちゃんと待てたわ」',C070:'「十二頁に栞を挟んでおくよ。明日もここから読もう」',
 C048:'「一袋、十キロ。受領票は、今度こそ結び目ひとつの袋にしまうよ」',
 C026:'「初釜を食べてもらえた。残りも受取棚からどうぞ。確認具は使い終わった場所に戻してあります」',C034:'「二束とも乾いて畳めたわ。予備布の貸出と返却は、地上の棚を使ってね」',C057:'「指定の時計で確かめた結果を、計器ごとに残しました。通常の貸出品は別の棚にあります」',C018:'アルフは勤務を引き継ぎ、自分の寝床で静かに眠っている。',C019:'「一巡して帳面に記しました。この道順で、いつもの夜回りを続けます」',C022:'「自分で歩いた目印を図へ足したよ。掲示と当番用の写しを使ってね」',C023:'「一曲を通せたし、隣の休息も確かめられた。今は練習を休む時間よ」',C024:'ノアは掛け直した時計の音を聞きながら、落ち着いて休んでいる。',C044:'「希望の待合まで付き添って戻れました。普段の乗り降りにも使えますよ」',C012:'「二棟の札を本人の住所と照合できた。確認札はそれぞれの廊下に残したよ」',C016:'「本人が自分で開けて通れた。これなら普段の入館でも使えるね」',C090:'「自分の担当を仕分けて送り出せたわ。いつもの受渡し確認に戻りますね」',C013:'「便りを読めたわ。返事に添える刺繍を縫っているところよ」',C014:'「道具も梯子も返せた。返却棚はこれからも使えるよ」',C015:'「落ち着いて着替えて、やっと外へ出られたわ」',C017:'ヘスターは静かに眠っている。戻った品はベッド脇へ置ける。',C020:'フィンは安定して眠っている。ビーがそばで見守っている。',C021:'「眠りが落ち着いたので、私も温かい茶を飲んで休めたわ」',C075:'「舞台の代わりも、持ち主への返却先も整った。借用品は返却棚から運べるよ」',C084:'「内側まで確かめて直せた。黙って帰らず、自分で謝れてよかった」',C009:'「自分の椅子は落ち着くね。鍵があとから戻ったら、玄関の受取口で大丈夫だよ」',C010:'「帰宅が確かめられたので、私も休めます。予備鍵は301号室の返却口へ」',C011:'「受取箱と記録を残しておいてよかった。母とゆっくり話せたわ」',C025:'「顔を見て茶を飲めて、うれしいわ。私たちはここで少し休みますね」',C001:'「三人の話が聞けてよかった。返すものは、いつもの棚でも受け取れるわ」',C002:'「ようやく家族と食べられたよ」',C003:'「紙人形のお話、二人とも聞いてくれた！」',C004:'「追わずに待てばよかったんだね。共用囲いで落ち着いたよ」',C005:'「包みも届いたし、今日の店じまいはおしまい。棚の受渡し口はそのままよ」',C006:'「返して、ちゃんと話せた。磨いているだけでは伝わらなかったね」',C007:'「落ち着いて食べられたわ。ありがとう」',C008:'「これで踊りの練習ができる。返却箱はいつでも使ってね」',C045:'「荷も下りた。機構は空けたし、次の人にも合図が見える」',C054:'「台は安定している。補助具も片付いたよ」',C064:'「見本と違っていても、僕の話は伝わるんだね」'};
function toast(text:string,error=false){const el=$('toast');(modal.open?modal:document.body).append(el);el.textContent=text;el.className=`show${error?' error':''}`;window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>el.classList.remove('show'),6500);}
function button(label:string,fn:()=>void,className=''){const e=document.createElement('button');e.textContent=label;e.className=className;e.onclick=()=>{try{fn();}catch(error){toast(error instanceof Error?error.message:String(error),true);}};return e;}
function paragraph(text:string,parent:HTMLElement=body){const e=document.createElement('p');e.textContent=text;parent.append(e);return e;}
function moving(who:string,s:WorldState=state){return s.actions.find(a=>definitions.get(a.definitionId)?.movement&&definitions.get(a.definitionId)!.actorIds.includes(who));}
function occupied(){return state.actions.find(a=>!definitions.get(a.definitionId)!.concurrent&&definitions.get(a.definitionId)!.actorIds.includes(P));}
function syncPause(){sound.focus(modal.open,paused);clock.setPaused(paused||modal.open||document.hidden);lastFrame=performance.now();$('scene-pause').textContent=$('pause').textContent=paused?'街を動かす':'一時停止';$('running').textContent=modal.open||paused||document.hidden?'街の時間は止まっています':fast?'ここで、少し待っています':'街は動いています';}
function open(title:string,kicker='入居者の手元'){balloons.hide();fast=false;sound.preview();modal.classList.remove('opening','recollections');modal.scrollTop=0;$('modal-title').textContent=title;$('modal-kicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal();syncPause();renderGuide();}
function close(){if(modal.contains($('toast')))document.body.append($('toast'));modal.close();syncPause();renderUI();(stageCanvas.hidden?canvas:stageCanvas).focus({preventScroll:true});}
$('close-modal').onclick=close;modal.addEventListener('cancel',e=>{e.preventDefault();close();});
function usable(i:Interaction){return check(i.visible,state)&&actionResources(definitions.get(i.id)!).every(r=>state.reservations[r]===undefined);}
function act(i:Interaction){if(committed()){toast('到着してから、もう一度試しましょう。');return}stopRoute();paused=false;balloons.reset();close();startAction(i.id);}
function startAction(actionId:string){
 sim.enqueue({kind:'start',actorId:P,actionId});
 state=sim.frameState();renderGuide();
}
function talk(who:string){if(committed()||moving(who)||state.actors[who]?.locationId!==state.actors[P]!.locationId){toast('歩き終えてから声をかけよう。');return;}const person=content.actors.find(a=>a.id===who)!;balloons.reset();sound.effect('click');open(person.displayName,who==='C020'||(['C017','C018','C024'].includes(who)&&state.completions[who])?'様子を見る':'声をかける');
 const remark=who==='C072'&&state.actors[who]!.locationId==='audience'?'「ここからだと、私が縫った裾もよく見えるの」':
   who==='C069'&&state.actors[who]!.locationId==='wings'?'「三つ目は聞こえたわ。私の出番、もう過ぎた？」':
   who==='C070'&&state.actors[who]!.locationId==='stage'?'「灯りの消し方も、この頁に書いておこう」':
   who==='C069'&&!state.completions[who]&&state.actors[who]!.locationId==='rehearsal'?'「お客さんのつもりで見てて。傘を置くとしたら、どこ？」':null;
 const reply=remark??(state.completions[who]?completionWords[who]??greetings[who]!:greetings[who]??person.normalLife);
 const line=greetingLine(who,reply,!!state.completions[who],reply===person.normalLife);
 const inward=line.kind==='thought';
 paragraph(line.words);
 const quote=body.lastElementChild!;
 const portrait=new Image();portrait.src=assets['residents.'+(inward?P:who)]!.src;portrait.alt=inward?'あなた':person.displayName;portrait.className='portrait';
 const dialogue=document.createElement('div');dialogue.className='scene dialogue';dialogue.dataset.kind=inward?'thought':'speech';
 const tail=document.createElement('span');tail.className='reply-tail';
 tail.setAttribute('aria-hidden','true');
 if(inward)for(let i=0;i<3;i++)tail.append(document.createElement('i'));
 dialogue.append(portrait,tail,quote);body.append(dialogue);
 if(state.completions[who]&&!state.knownCompletions[who])sim.enqueue({kind:person.completionObservation?'observeCompletion':'askCompletion',actorId:P,recipientId:who});
 state=sim.frameState();
 if(who==='C069'&&state.actors[who]!.locationId==='rehearsal')showPages();
 const options=document.createElement('div');options.className='stack';
 const recommended=guiding?currentGuide().action:'';
 for(const i of interactions.filter(i=>i.who===who&&usable(i)&&!(['C017','C018','C024'].includes(who)&&state.completions[who]))){
  const choice=button(i.label,()=>act(i));if(i.id.startsWith('choose.'))choice.dataset.opinion=i.id;
  if(i.id===recommended&&!i.id.startsWith('choose.')){choice.className='primary';choice.dataset.suggested=i.id;options.prepend(choice);}
  else options.append(choice);
 }
 if(!options.children.length)paragraph('今は、様子を見守ろう。');body.append(options,button('話を終える',close,'subtle'));
}
function contextAction(i:Interaction){sound.effect('click');open(i.label,'あたりを見る');
 if(['bird.flip','bird.turn','bird.compare'].includes(i.id)){
   const display=document.createElement('div');display.className='loom-panel';
   const image=cloth(!state.facts['bird.face']);
   if(state.facts['bird.face']&&!state.facts['bird.right']){image.style.transform='rotate(180deg)';image.alt='赤い耳が左にある逆さの見本';}
   display.append(image);body.append(display);
 }
 paragraph(i.text.startsWith('「')?'相手に声をかけてみよう。':`ここで「${i.label}」を試せます。`);body.append(button('やってみる',()=>act(i),'primary'));}
function committed(){
 return !!moving(P)||state.pending.some(p=>p.command.kind==='start'&&p.command.actorId===P);
}
function canPlan(){
 const task=occupied();
 if(task&&!definitions.get(task.definitionId)!.movement)return false;
 return !state.pending.some(({command:c})=>c.kind==='start'&&c.actorId===P&&!definitions.get(c.actionId)?.movement);
}
function stopRoute(){path=[];destination=null;}
function walk(to:string,person?:string){
 if(state.facts['quay.playerHolding']){toast('荷を支えている。受け台へ下ろすまでは離れられない。');return;}
 if(!canPlan()){toast('いまの行動が終わってから歩こう。');return;}
 const result=plan(state,{place:to,person:person&&person!==P?person:null,changes:0});
 if('error' in result){toast(result.error);return;}
 path=result.path;destination=result.target;
 fast=false;renderer.follow();paused=false;syncPause();
 advanceRoute();uiSignature='';renderUI();
}
function advanceRoute(){
 if(!destination||occupied()||committed()||modal.open)return;
 const from=state.actors[P]!.locationId,person=destination.person;
 // Re-evaluate at landings only. Never teleport the player or a moving resident.
 if((person&&meetingPlace(state,person)!==destination.place)||
    (!path.length&&from!==destination.place)||(path.length&&!places.get(from)!.links.includes(path[0]!))){
  const result=plan(state,destination);
  if('error' in result){stopRoute();toast(result.error);return;}
  path=result.path;destination=result.target;
 }
 if(!path.length){
  if(person&&moving(person))return;
  stopRoute();
  if(person&&state.actors[person]!.locationId===from)talk(person);
  return;
 }
 let id=walkId(P,from,path[0]!),a=definitions.get(id)!;
 if(!check(a.startGuard,state)){
  const reroute=plan(state,destination);
  if('error' in reroute||!reroute.path.length){stopRoute();toast('扉が閉じています。入口でできることを探してみよう。');return;}
  path=reroute.path;
  id=walkId(P,from,path[0]!);a=definitions.get(id)!;
 }
 if(actionResources(a).some(r=>state.reservations[r]!==undefined))return;
 path.shift();startAction(id);
}
function captureOuting():Outing{
 const guide=focusWalk?'walk:'+focusWalk.key:!guiding?null:loomStory?'side:'+loomStory:
  yardStory?'yard:'+yardStory:marketGuide?'market':'dinner';
 return {guide,target:destination,brisk,near};
}
function restoreOuting(data:Outing){
 const {guide,target}=data;
 near=data.near;brisk=data.brisk;updatePace();
 focusWalk=walks.find(w=>'walk:'+w.key===guide);
 marketGuide=guide==='market';
 yardStory=guide==='yard:fare'?'fare':yardStories.find(([id])=>'yard:'+id===guide)?.[0]??null;
 loomStory=guide==='side:cup'?'cup':[...schoolStories,...loomStories].find(([id])=>'side:'+id===guide)?.[0]??null;
 guiding=!!guide&&!focusWalk;setGuideLabel(loomStory,yardStory,marketGuide);
 $('guide').hidden=!guiding;$('lead').dataset.step='';
 stopRoute();
 if(!target)return;
 const result=plan(state,target);
 if('error' in result)return result.error;
 destination=result.target;path=result.path;
}
function inventory(){sound.effect('receive');open('持ち物');const held=content.objects.filter(o=>state.objects[o.id]!.custody.kind==='actor'&&(state.objects[o.id]!.custody as {id:string}).id===P);if(!held.length)paragraph('いま、預かっているものはありません。');for(const o of held){const row=document.createElement('div');row.className='journal-entry';paragraph(o.name,row);const owner=content.actors.find(a=>a.id===o.ownerId)!.displayName;const sub=document.createElement('small');sub.textContent=`持ち主：${owner}　数量：${state.objects[o.id]!.quantity}`;row.append(sub);body.append(row);}for(const l of content.loans??[])if(l.id==='shoes'&&state.loans[l.id]?.status==='borrowed'&&state.actors[P]!.accepted['loan.leo'])paragraph(`貸出の約束：${l.policy}`);paragraph('手渡しや返却は、相手や返却場所のそばで行えます。');}
function interactionText(i:Interaction){
 return i.id.startsWith('offer.')?'提案した内容：'+i.text:i.text;
}
function recentInteractions(){
 const panel=document.createElement('details');panel.className='conversations';
 const summary=document.createElement('summary');summary.textContent='最近のやりとりを読み返す';
 panel.append(summary);
 let count=0;
 for(let index=state.events.length-1;index>=0&&count<8;index--){
  const event=state.events[index]!;
  if(event.type!=='engine.action.finished'||!event.actorIds.includes(P))continue;
  const interaction=interactions.find(i=>i.id===event.payload.actionId);
  if(!interaction)continue;
  const row=document.createElement('div');row.className='journal-entry';
  const heading=document.createElement('small');
  const who=content.actors.find(a=>a.id===interaction.who)?.displayName;
  heading.textContent=[places.get(event.locationId)?.name,who,interaction.label].filter(Boolean).join(' ・ ');
  row.append(heading);paragraph(interactionText(interaction),row);panel.append(row);
  count++;
 }
 if(count)body.append(panel);
}
function fareTicket(){
 const panel=document.createElement('article');panel.className='fare-card';panel.setAttribute('aria-label','屋上の渡し舟の乗船券');
 const left=document.createElement('section');
 const header=document.createElement('small');header.textContent='職人アパート　屋上航路';
 const title=document.createElement('strong');title.textContent='小さなお客さま　片道';
 const sea=document.createElement('div');sea.className='fare-water';
 for(const id of ['red-sail','wet-leaf']){
  const image=new Image();image.src=assets['props.'+id]!.src;image.alt='';sea.append(image);
 }
 const ant=document.createElement('span');ant.className='fare-ant';sea.append(ant);
 const fare=document.createElement('small');fare.textContent='船賃　パンくずひとつ';
 left.append(header,title,sea,fare);
 const stub=document.createElement('div');stub.className='fare-stub';
 const num=document.createElement('small');num.textContent='第 001 号';
 const seal=document.createElement('b');seal.textContent='乗船済';
 const sign=document.createElement('small');sign.textContent='船長\nジューン';stub.append(num,seal,sign);
 panel.append(left,stub);body.append(panel);
}

// Only conversations the player took part in and confirmations that have
// actually reached them belong in the book. A remote goal is not a clue.
function residentBook(){
 open('住民ごとの記録','暮らしの手帳');
 const query=document.createElement('input');
 query.type='search';query.placeholder='名前・場所・会話の言葉で探す';query.setAttribute('aria-label','住民と会話を検索');
 const choices=document.createElement('div');choices.className='start-links';
 const summary=document.createElement('p');
 const list=document.createElement('div');list.className='stack';
 body.append(button('手帳に戻る',notebook,'subtle'),query,choices,summary,list);
 const lines=new Map<string,string[]>(),byId=new Map(interactions.map(i=>[i.id,i]));
 for(const e of state.events){
  if(e.type!=='engine.action.finished'||!e.actorIds.includes(P))continue;
  const i=byId.get(String(e.payload.actionId));
  if(!i?.who)continue;
  const notes=lines.get(i.who)??[];
  const note=places.get(e.locationId)!.name+'　'+i.label+'　'+interactionText(i);
  if(notes.at(-1)!==note)notes.push(note);
  lines.set(i.who,notes);
 }
 const residents=content.actors.filter(a=>a.kind==='resident').map(a=>{
  const place=state.actors[a.id]!.locationId,known=!!state.knownCompletions[a.id],notes=lines.get(a.id)??[];
  const where=places.get(place)!.name;
  return {a,place,known,notes,where,match:searchKey([a.displayName,where,...notes,known?a.goal:''].join(' '))};
 });
 let filter='すべて';
 function show(){
  const term=searchKey(query.value);
  list.replaceChildren();
  for(const {a,place,known,notes,where,match} of residents){
   if(!match.includes(term)||(filter==='未確認'&&known)||(filter==='確認済み'&&!known)||(filter==='会話あり'&&!notes.length))continue;
   const row=document.createElement('details');row.className='conversations';
   const heading=document.createElement('summary');
   heading.textContent=a.displayName+'　'+(known?'確認済み':'未確認')+'　'+where;
   row.append(heading);
   row.append(button('会いに行く',()=>{
    if(!canPlan()){toast('いまの行動が終わってから歩こう。');return;}
    close();walk(place,a.id);
   },'start'));
   if(known)paragraph('見届けたこと　'+a.goal,row);
   if(!notes.length)paragraph('この人とのやりとりは、まだ記録されていません。',row);
   for(let i=notes.length-1;i>=0;i--)paragraph(notes[i]!,row).className='journal-entry';
   row.dataset.resident=a.id;
   list.append(row);
  }
  summary.textContent=list.childElementCount+'人　／　未確認には、まだ結果を聞いていない人も含みます。';
  for(const item of Array.from(choices.children))item.setAttribute('aria-pressed',String(item.textContent===filter));
 }
 for(const name of ['すべて','未確認','会話あり','確認済み']){
  choices.append(button(name,()=>{filter=name;show()}));
 }
 query.oninput=show;show();
}
function notebook(){sound.effect('paper');open('暮らしの手帳','見聞きしたこと');body.append(button('百人の夕暮れ　寄り道を探す',wanderMenu,'start primary'),button('住民ごとの記録',residentBook,'start'));sampleBook();showPages();body.append(button('小劇場の二人',theatreMenu,'theatre-link'),button('放課後の制作室',schoolMenu,'school-link'),button('工房の青い鳥',loomMenu,'loom-link'));if(state.facts['fare.pocket'])fareTicket();body.append(button('工房裏の午後',yardMenu,'market-link'),button('市場通りの寄り道',marketMenu,'market-link'));recentInteractions();const known=Object.keys(state.knownCompletions);if(known.length){const e=paragraph(`暮らしが進んだと確かめた人：${known.length}人`);e.className='confirmed';for(const id of known)paragraph(`${content.actors.find(a=>a.id===id)!.displayName} — ${content.actors.find(a=>a.id===id)!.goal}`);}
 const beliefs=Object.values(state.actors[P]!.beliefs).filter(b=>b.stance==='believe').sort((a,b)=>b.acquiredAt-a.acquiredAt);if(!beliefs.length)paragraph('まだ手掛かりがありません。近くの人に話しかけたり、あたりを見たりしてみましょう。');
 const evidenceById=new Map(state.events.map(e=>[e.id,e]));
 for(const b of beliefs){const row=document.createElement('div');row.className='journal-entry';const source=content.actors.find(a=>a.id===b.sourceId)?.displayName;const small=document.createElement('small');const evidence=b.evidenceEventIds.map(id=>evidenceById.get(id)).find(Boolean);const where=evidence?places.get(evidence.locationId)?.name:undefined;small.textContent=`${where?where+' ・ ':''}${b.sourceKind==='testimony'?`${source??'住民'}から聞いたこと`:'その場で確かめたこと'}`;row.append(small);paragraph(content.propositions.find(p=>p.id===b.propositionId)!.description,row);body.append(row);}
}
function mapMenu(){
 sound.effect('paper');
 open('街の案内図','通り・建物・部屋');
 const visited=new Set([content.actors.find(a=>a.id===P)!.locationId]);
 for(const event of state.events)if(event.type==='engine.effect.move'&&event.actorIds.includes(P)){
  const effect=JSON.parse(String(event.payload.detail)) as {to:string};visited.add(effect.to);
 }
 const nearby=new Set([...visited,...[...visited].flatMap(id=>places.get(id)!.links)]);
 const search=document.createElement('input');
 search.type='search';search.placeholder='場所・人の名前で探す（例　201、のら）';
 search.setAttribute('aria-label','場所を検索');body.append(search);
 const caption=paragraph('');const list=document.createElement('div');list.className='stack';body.append(list);
 const show=()=>{
  const term=searchKey(search.value);list.replaceChildren();
  caption.textContent=term?'人名を選ぶと、移動先を追いかけて話しかけます。':'訪れた場所と、そこから続く道です。行き先を選ぶと廊下や階段を通って歩きます。';
  function add(id:string,label:string,person?:string){
   const at=state.actors[P]!.locationId===id;
   const choice=button(label+(at?'（現在地）':''),()=>{
    if(!canPlan()){caption.textContent='今の行動が終わってから、もう一度地図を開いてください。';return;}
    close();if(!at||person||committed()||destination)walk(id,person);
   });
   choice.dataset.place=id;if(person)choice.dataset.person=person;list.append(choice);
  }
  if(!term){
   for(const id of nearby)add(id,places.get(id)!.name+(visited.has(id)?'':'（道の先）'));
   return;
  }
  for(const p of content.places)if(searchKey(p.name).includes(term))add(p.id,p.name);
  for(const a of content.actors)if(a.id!==P&&searchKey(a.displayName).includes(term)){
   const id=state.actors[a.id]!.locationId;
   add(id,a.displayName+'　／　'+places.get(id)!.name,a.id);
  }
  if(!list.children.length)paragraph('見つかりませんでした。部屋番号や名前の一部でも探せます。',list);
 };
 search.oninput=show;show();
}
function slotDescription(suffix:string){
 try{
  const info=slots.summary(suffix);
  if(!info)return '空き';
  if(info==='legacy')return '旧版から引き継げます';
  const hour=String((16+Math.floor(info.tick/600))%24).padStart(2,'0');
  const minutes=String(Math.floor(info.tick%600/10)).padStart(2,'0');
  return `第${Math.floor((info.tick+9600)/14400)+1}日 ${hour}:${minutes}　${places.get(info.place)?.name??''}　${info.count}人達成`;
 }catch{return '記録を確認できません'}
}
function saveMenu(resumeOnly=false){
 open(resumeOnly?'保存した街から再開':'保存・再開');
 audioControls.settings(body);
 paragraph(resumeOnly?'保存枠を選ぶか、JSONファイルを読み込んでください。':'目的地や会いに行く相手、選んだ案内、歩行速度、街の時間と途中の仕事を保存します。');
 for(const slot of [1,2,3] as const){
  const row=document.createElement('div');row.className='save-row';
  const label=document.createElement('span');row.append(label);
  const refresh=()=>{label.textContent='手動保存 '+slot+'　'+slotDescription('manual:'+slot)};
  refresh();
  if(!resumeOnly)row.append(button('保存',()=>{
   saves.write(sim,slot);refresh();sound.effect('save');toast(`保存 ${slot} に記録しました。`);
  }));
  row.append(button('再開',()=>{saves.read(sim,slot);afterLoad();}));body.append(row);
 }
 const stack=document.createElement('div');stack.className='stack';
 for(const slot of ['auto','previous'] as const){
  const label=slot==='auto'?'最新の自動保存から再開':'一つ前の自動保存から再開';
  const choice=button(label,()=>{saves.read(sim,slot);afterLoad();});
  choice.setAttribute('aria-label',label);
  const note=document.createElement('small');note.textContent=slotDescription(slot);choice.append(note);
  stack.append(choice);
 }
 if(!resumeOnly)stack.append(button('セーブをJSONファイルで持ち出す',()=>{const blob=new Blob([saves.export(sim)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='roadonden-town-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));body.append(stack);
 const label=document.createElement('label');label.className='file-label';label.textContent='JSONセーブを読み込む';const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const file=input.files?.[0];if(file){saves.import(sim,await file.text());afterLoad();}}catch(error){toast(`読み込めませんでした：${error instanceof Error?error.message:String(error)}`,true);} };label.append(input);body.append(label);
 paragraph('自動保存は通常速度で約2分ごと。同じ保存領域の0.14.1と0.14.0の記録も各枠から再開できます。小劇場版のJSONも読み込めます。引き継いだ街は新しい保存枠に記録します。');
 const standalone=globalThis.location?.pathname.includes('/Roadonden-');
 if(standalone)paragraph('旧版も遊ぶ場合は、旧版同梱のZIPを展開して index.html を開いてください。');
 const blockLegacy=document.createElement('a');blockLegacy.href='legacy/block-0.3.0.html';blockLegacy.textContent='旧・三棟版を開く（block-0.3.0のセーブ用）';const townLegacy=document.createElement('a');townLegacy.href='legacy/town-0.4.0.html';townLegacy.textContent='前の全体マップ版を開く（town-0.4.0のセーブ用）';const previousTown=document.createElement('a');previousTown.href='legacy/town-0.5.0.html';previousTown.textContent='前の全体マップ版を開く（town-0.5.0のセーブ用）';const v6Town=document.createElement('a');v6Town.href='legacy/town-0.6.0.html';v6Town.textContent='前の全体マップ版を開く（town-0.6.0のセーブ用）';const v7Town=document.createElement('a');v7Town.href='legacy/town-0.7.0.html';v7Town.textContent='前の全体マップ版を開く（town-0.7.0のセーブ用）';const v8Town=document.createElement('a');v8Town.href='legacy/town-0.8.0.html';v8Town.textContent='前の全体マップ版を開く（town-0.8.0のセーブ用）';const v9Town=document.createElement('a');v9Town.href='legacy/town-0.9.0.html';v9Town.textContent='市場通り版を開く（town-0.9.0のセーブ用）';const v10Town=document.createElement('a');v10Town.href='legacy/town-0.10.0.html';v10Town.textContent='工房裏の午後を開く（town-0.10.0のセーブ用）';const v11Town=document.createElement('a');v11Town.href='legacy/town-0.11.0.html';v11Town.textContent='工房の青い鳥を開く（town-0.11.0のセーブ用）';const v12Town=document.createElement('a');
 const v13Town=document.createElement('a');v13Town.href='legacy/town-0.13.0.html';v13Town.textContent='小劇場の二人を開く（0.13.0）';
 if(!standalone)body.append(v13Town,document.createElement('br'));
 for(const slot of [1,2,3,'auto','previous'] as const){
  try{
   const old=townSlots(localStorage).getItem('roadonden:town:v13:'+(typeof slot==='number'?'manual:'+slot:slot));
   if(old)body.append(button('小劇場版から引き継ぐ　'+(slot==='auto'?'自動':slot==='previous'?'一つ前':slot),()=>{saves.import(sim,old);afterLoad()},'start'));
  }catch{/* JSON import remains available where storage is blocked. */}
 }
 v12Town.href='legacy/town-0.12.0.html';v12Town.textContent='放課後の制作室を開く（town-0.12.0のセーブ用）';
 if(!standalone)body.append(v12Town,document.createElement('br'),v11Town,document.createElement('br'),v10Town,document.createElement('br'),v9Town,document.createElement('br'),v8Town,document.createElement('br'),v7Town,document.createElement('br'),v6Town,document.createElement('br'),previousTown,document.createElement('br'),townLegacy,document.createElement('br'),blockLegacy,document.createElement('br'));const legacy=document.createElement('a');legacy.href='legacy/dinner-0.2.0.html';legacy.textContent='旧・街歩き版を開く（旧セーブ用）';if(!standalone)body.append(legacy);
 if(resumeOnly)body.prepend(button('最初の画面に戻る',()=>help(true),'subtle'));
 else body.append(button('最初から歩き直す',()=>{open('最初から歩き直しますか');paragraph('現在の進行だけを初期状態に戻します。保存枠に残した記録は消えません。');body.append(button('最初から始める',()=>{sim.reset();afterLoad(true);},'primary'));}));
}
function afterLoad(restart=false){
 state=sim.frameState();paused=false;fast=false;seenEvent=state.nextEventId-1;
 balloons.reset();sound.locate(state);sound.effect('accept');
 const issue=restoreOuting(restart?freshOuting():saves.loaded);
 uiSignature='';renderer.follow();close();renderUI();
 toast(restart?'新しい街で歩き始めました。':issue??(destination?'保存した道の続きから歩きます。':'保存した街から再開しました。'));
}

function marketMenu(){
 const firstScreen=$('modal-title').textContent==='商店街の向こうへ';
 open('市場通りの寄り道','四時の鐘が鳴ったら');
 const strip=document.createElement('div');strip.className='market-strip';strip.setAttribute('aria-hidden','true');
 for(const [id,left,size] of [['props.tree',-2,74],['residents.C029',12,52],['residents.C035',21,50],
  ['props.market-seat',38,70],['residents.C036',45,46],['props.pie-stall',65,104],['residents.C030',84,49],['props.flower',94,36]] as const){
  const im=new Image();im.src=assets[id]!.src;im.alt='';im.style.left=left+'%';im.style.width=size+'px';
  if(id.startsWith('residents')){im.style.height=size*1.25+'px';im.style.objectFit='cover';im.style.objectPosition='left';}
  strip.append(im);
 }
 body.append(strip);
 const rows=document.createElement('div');rows.className='market-walks';body.append(rows);
 for(const walkInfo of marketWalks(state)){
  const {id,title,tip,to}=walkInfo;
  const ticket=id==='C035';
  const row=button('',()=>{
   const destination=ticket?ticketGuide(state).to:to;
   if(!canPlan()){toast('歩き終えてから、行き先を選びましょう。');return;}
   guideMode(ticket,true);
   if(destination)walk(destination);
   else if(!ticket)toast(tip);
  },'market-row');
  const portrait=new Image();portrait.src=assets['residents.'+id]!.src;portrait.alt='';
  const copy=document.createElement('span'),heading=document.createElement('strong'),note=document.createElement('small');
  heading.textContent=title;note.textContent=tip;copy.append(heading,note);
  const tag=document.createElement('span');tag.className='walk-tag';
  tag.textContent=ticket?'案内付き':places.get(to)!.name.split('・').at(-1)!;
  row.append(portrait,copy,tag);rows.append(row);
 }
 body.append(button('戻る',()=>help(firstScreen),'subtle resume'));
}

function yardMenu(){
 const firstScreen=$('modal-title').textContent==='商店街の向こうへ';
 open('工房裏の午後','屋上の水遊び場から、白線の台車置き場まで');
 const strip=document.createElement('div');strip.className='market-strip yard-strip';strip.setAttribute('aria-hidden','true');
 for(const [id,x,y,size] of [['props.tree',-2,4,90],['residents.C042',16,9,49],['props.ball-net',23,9,93],
    ['props.pond-tray',57,2,89],['props.red-sail',63,19,44],['residents.C043',77,8,40],['props.tree',91,3,78]] as const){
   const img=new Image();img.src=assets[id]!.src;img.style.cssText='left:'+x+'%;bottom:'+y+'px;width:'+size+'px';
   if(id.startsWith('residents')){img.style.height=size*1.25+'px';img.style.objectFit='cover';img.style.objectPosition='left';}
   strip.append(img);
 }
 body.append(strip);
 const rows=document.createElement('div');rows.className='market-walks yard-walks';body.append(rows);
 if(fareUnlocked(state)){
  const extra=button(state.facts['fare.pocket']?'手帳の乗船券を見る':'後日談　／　赤い帆のきっぷ',()=>{
   if(state.facts['fare.pocket']){notebook();return;}
   if(!canPlan()){toast('今の動作を終えてから行き先を選びましょう。');return;}
   const next=yardGuide(state,'fare');guideMode(true,false,'fare');
   if(next.to)walk(next.to);
  },'start bonus-fare');extra.dataset.story='fare';rows.append(extra);
 }
 for(const [key,who,title,synopsis] of yardStories){
   const next=yardGuide(state,key);
   const row=button('',()=>{
     if(!canPlan()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,key);
     if(next.to)walk(next.to);
   },'market-row yard-row');row.dataset.story=key;
   const portrait=new Image();portrait.src=assets['residents.'+who]!.src;portrait.alt='';
   const copy=document.createElement('span'),heading=document.createElement('strong'),note=document.createElement('small');
   heading.textContent=title;note.textContent=next.stage===8?next.tip:synopsis;copy.append(heading,note);
   const tag=document.createElement('span');tag.className='walk-tag';
   tag.textContent=next.stage===8?'見届けました':key==='haul'?'連作　／　案内付き':'案内付き';
   row.append(portrait,copy,tag);rows.append(row);
 }
 body.append(button('戻る',()=>help(firstScreen),'subtle resume'));
}

function cloth(back=false){
 const image=new Image();
 image.className='loom-cloth';image.alt=back?'青い糸が長く渡る裏側':'赤い耳が右にある布。向かい合うツバメ二羽と麦一穂';
 image.src=assets[back?'props.bird-back':'props.bird-face']!.src;
 return image;
}
function sampleBook(){
 if(state.actors[P]!.beliefs['bird.shelf']?.stance!=='believe')return;
 const page=document.createElement('section');page.className='sample-book';
 const header=document.createElement('strong');header.textContent='見本帖　／　飛ばない二羽';
 const view=document.createElement('div');view.className='loom-panel';view.append(cloth());
 let back=false;
 const flip=button('裏返す',()=>{
   back=!back;view.replaceChildren(cloth(back));flip.textContent=back?'表に戻す':'裏返す';
 });
 const legend=document.createElement('small');
 legend.textContent=state.actors[P]!.beliefs['hem.blue.sew']?.stance==='believe'?'ウィルとサイリル　／　小劇場の幕に採用':'ウィルとサイリル　／　受取棚に一枚';
 page.append(header,view,legend,flip);body.append(page);
}
function showPages(){
 const rows=scriptNotes(state);if(!rows.length)return;
 const page=document.createElement('section');page.className='script-page';
 const title=document.createElement('strong');title.textContent='『雨宿り』　十二頁　／　終幕';page.append(title);
 for(const [key,value] of rows){
   const row=document.createElement('div'),tag=document.createElement('b'),line=document.createElement('span');
   tag.textContent=key!;line.textContent=value!;row.append(tag,line);page.append(row);
 }
 body.append(page);
}
function theatreMenu(){
 const welcome=$('modal-title').textContent==='商店街の向こうへ';
 open('二つ目のカップ','街の小劇場　／　『雨宿り』');
 const panel=document.createElement('div');panel.className='playbill';
 for(const id of ['C069','C070']){
   const portrait=new Image();portrait.src=assets['residents.'+id]!.src;portrait.alt='';
   panel.append(portrait);
 }
 const cast=document.createElement('span');cast.textContent='主演　ヴェラ　　脚本　ジュリアン';panel.append(cast);body.append(panel);
 const next=theatreGuide(state);
 paragraph(next.stage===8?next.tip:'雨の夜、喫茶店が閉まる。店主が最後の客にかける一言を、作者は赤鉛筆で消してしまいました。');
 showPages();
 if(next.stage===8){
   body.append(button(state.facts['teaScene.served']?'ヴェラの部屋を訪ねる':'終演後のお茶に呼ばれる',()=>{
     near=true;guideMode(false);walk('actorHome');
   },'primary start'));
 }
 if(next.stage!==8){
   const start=button('二つ目のカップを案内',()=>{
     if(!canPlan()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,null,'cup');
     if(next.to)walk(next.to);
   },'primary start');
   start.dataset.story='cup';body.append(start);
 }
 body.append(button('工房と幕の物語を開く',loomMenu,'start loom-link'),button('戻る',()=>help(welcome),'subtle resume'));
}
function loomMenu(){storyMenu(false);}
function schoolMenu(){storyMenu(true);}
function storyMenu(school:boolean){
 const firstScreen=$('modal-title').textContent==='商店街の向こうへ';
 if(school){
  open('放課後の制作室','赤い幕と二つの待合');
  paragraph('発表が終わったのに、出口にはまだ椅子が並んでいます。幕の下の赤い靴、窓辺の舟の絵。どこからでも始められます。');
 }else{
 open('工房の青い鳥','織りと機械の共同工房　／　街の小劇場');
 const hero=document.createElement('div');hero.className='loom-panel';hero.append(cloth());body.append(hero);
 }
 const rows=document.createElement('div');rows.className='market-walks loom-walks';body.append(rows);
 for(const [key,who,title,synopsis] of (school?schoolStories:loomStories)){
   const next=sideGuide(key);
   const row=button('',()=>{
     if(!canPlan()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,null,key);
     if(next.to)walk(next.to);
   },'market-row loom-row');row.dataset.story=key;
   const portrait=new Image();portrait.src=assets['residents.'+who]!.src;portrait.alt='';
   const copy=document.createElement('span'),heading=document.createElement('strong'),note=document.createElement('small');
   heading.textContent=title;note.textContent=next.stage===8?next.tip:synopsis;copy.append(heading,note);
   const tag=document.createElement('span');tag.className='walk-tag';
   tag.textContent=next.stage===8?'見届けました':key==='close'||key==='duty'?'連作　／　案内付き':key==='curtain'?'小劇場　／　案内付き':'案内付き';
   row.append(portrait,copy,tag);rows.append(row);
 }
 body.append(button('戻る',()=>help(firstScreen),'subtle resume'));
}
function detailView(){
 const el=$('loom-detail'),where=state.actors[P]!.locationId;
 const knows=(k:string)=>state.actors[P]!.beliefs[k]?.stance==='believe';
 // The player physically turns this cloth. Draw that change in the very same tick
 // as the completed action, before delivery of the room's observation.
 const face=state.facts['bird.face'],right=state.facts['bird.right'];
 const visible=!!loomStory&&((where==='loom'&&state.facts['bird.back']&&!state.facts['bird.cut'])||(where==='finished'&&knows('bird.shelf')&&loomStory==='bird'));
 el.hidden=!visible;
 if(!visible)return;
 const kind=right?'front':face?'turned':'back';
 if(el.dataset.side!==kind){
   el.dataset.side=kind;
   const swatch=cloth(!face);
   if(kind==='turned')swatch.alt='赤い耳は左。麦の穂先が下を向いている';
   el.replaceChildren(swatch);
 }
}

function guideMode(on:boolean,market=false,story:YardStory|null=null,loom:SideStory|null=null){
 focusWalk=undefined;loomStory=loom;
 yardStory=story;
 marketGuide=market;
 setGuideLabel(loom,story,market);
 guiding=on;$('guide').hidden=!on;
 close();renderGuide();
 if(on)$('guide').scrollIntoView({block:'nearest'});
}
function setGuideLabel(loom:SideStory|null,story:YardStory|null,market:boolean){
 $('guide').setAttribute('aria-label',loom==='cup'?'小劇場の二人':loom?(isSchool(loom)?'放課後の制作室':'工房の青い鳥'):story?'工房裏の午後':market?'七番の半券':'最初のおつかい');
}

function help(welcome=false){
 open(welcome?'商店街の向こうへ':'街の歩き方','ロードンデン　／　短期入居のしおり');
 if(welcome){
  modal.classList.add('opening');
  const hero=document.createElement('div');hero.className='sunset';
  const cover=document.createElement('canvas');cover.width=1672;cover.height=940;
  if(sceneAt(state.actors[P]!.locationId)==='court'){scenes.draw(state,0,true);cover.getContext('2d')!.drawImage(stageCanvas,0,0)}
  const emblem=document.createElement('div');emblem.innerHTML='<small>商店街の向こうへ</small><strong>ロードンデン</strong><span>百人の夕暮れ</span>';
  hero.append(cover,emblem);body.append(hero);
  const intro=document.createElement('div');intro.className='arrival';
  paragraph('二階に、片方だけの赤い靴。中庭から、走ってくる足音がふたつ。',intro);
  const nav=document.createElement('div');nav.className='start-actions';
  nav.append(button('街を歩く',()=>{near=true;close()},'primary'),button('保存した街から再開',()=>saveMenu(true)),button('寄り道を選ぶ',wanderMenu));
  intro.append(nav);body.append(intro);
  const scene=document.createElement('div');scene.className='start-links';
  body.append(scene);
  scene.append(button('ノラの部屋へ歩く',()=>{
   guideMode(true);walk('home');
  },'primary start'),button('市場通りの寄り道',marketMenu,'start market-link'),button('工房裏の午後',yardMenu,'start yard-link'),button('工房の青い鳥',loomMenu,'start loom-link'),button('放課後の制作室',schoolMenu,'start school-link'),button('小劇場の二人',theatreMenu,'start theatre-link'));
  body.querySelector('button')?.focus({preventScroll:true});
  const hint=paragraph('「？」で案内を変更。音量は「保存・設定」から。');hint.className='welcome-hint';
  audioControls.toggle(hint);
  return;
 }
 body.append(button(guiding&&!marketGuide&&!yardStory&&!loomStory?'おつかいの案内を終了':'ノラのおつかいを案内',()=>guideMode(!guiding||marketGuide||!!yardStory||!!loomStory),'primary start'),
   button('市場通りの寄り道',marketMenu,'start market-link'),button('工房裏の午後',yardMenu,'start yard-link'),button('工房の青い鳥',loomMenu,'start loom-link'),button('放課後の制作室',schoolMenu,'start school-link'),button('小劇場の二人',theatreMenu,'start theatre-link'));
 paragraph('部屋や通りを選ぶと、廊下や階段を通って歩きます。地図で人名を選ぶと、相手が移動しても道を選び直して会いに行きます。歩いている間も行き先を変更できます。');
 paragraph('相手が返事をしたり、仕事を終えたりするまで少し時間がかかります。会話や手帳を閉じると、街の時間が進みます。');
 paragraph('三角のしっぽは話している人を、丸三つはあなたの考えを示します。吹き出しを押すと次の文に進み、最後の文で閉じます。Esc でまとめて閉じられます。');
 paragraph('地図をドラッグして移動、二本指・＋−・ホイールで拡大縮小。「全体」で街を見渡し、「あなたへ」で自分に戻ります。');
 paragraph('矢印 / WASD で歩く、E で会話、M で地図、I で持ち物、J で手帳、Esc で一時停止・再開。');
 paragraph('「街角へ」で中庭、劇場、郵便坂、東口へ向かえます。「地図で歩く」で全体を見渡せます。近景で人物を選ぶと、その人のところまで歩いて話しかけます。').className='welcome-note';
 body.append(button('街を歩く',close,'start'));
}

function renderGuide(){
 if(!guiding)return;
 const {stage,action,tip,who,to}=currentGuide();
 const here=state.actors[P]!.locationId===to;
 const target=interactions.find(i=>i.id===action);
 const busy=state.pending.some(c=>c.command.actorId===P&&c.command.kind==='start') ||
   state.actions.some(a=>definitions.get(a.definitionId)!.actorIds.includes(P));
 const walking=committed()||!!destination;
 const cta=$<HTMLButtonElement>('guide-action');
 const title=stage===8?'配達完了':stage===7?'受け取りの報告':stage===6?'野菜の配達':stage>=4?'食品店で注文を確認':'201号室の夕食';
 const setText=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text;};
 const yardName=yardStory==='fare'?'赤い帆のきっぷ':yardStory?yardStories.find(story=>story[0]===yardStory)![2]:'';
 const loomName=loomStory==='cup'?'二つ目のカップ':loomStory?[...loomStories,...schoolStories].find(story=>story[0]===loomStory)![2]:'';
 detailView();
 const clock=$('stage-clock');
 const timing=loomStory==='cup'&&['stage','rehearsal'].includes(state.actors[P]!.locationId)
   ?state.actions.find(a=>/^(cup\.(long|cut|blackout|light\..+)|(show|trial)\.(pause|line))$/.test(a.definitionId)&&
     definitions.get(a.definitionId)!.actorIds.some(w=>state.actors[w]!.locationId===state.actors[P]!.locationId)):undefined;
 clock.hidden=!timing;
 if(timing){
   const def=definitions.get(timing.definitionId)!;
   clock.dataset.over=String(timing.elapsedTicks>60);
   setText(clock,def.label+'　'+(timing.elapsedTicks/10).toFixed(1)+' 秒 ／ 鐘まで 6 秒');
 }
 setText($('guide-title'),loomStory?(loomStory==='cup'?'小劇場　／　':isSchool(loomStory)?'放課後　／　':'青い鳥　／　')+loomName+(stage===8?'　完了':''):yardStory?'工房裏　／　'+yardName+(stage===8?'　完了':''):marketGuide?'市場通り　／　七番の半券'+(stage===8?'　完了':''):'最初のおつかい　／　'+title);
 setText($('guide-tip'),timing?performanceCue(timing.definitionId,timing.elapsedTicks):tip);
 cta.dataset.action=action;
 cta.disabled=false;
 if(paused){
  setText(cta,'街を動かす');cta.onclick=()=>{paused=false;syncPause();renderGuide();};
 }else if(state.facts['quay.playerHolding']){
  setText($('guide-tip'),'今は荷を支えています。荷揚げ場で三人と合図を確認して、受け台へ下ろしましょう。');
  setText(cta,'荷を支えています');cta.disabled=true;
 }else if(busy||walking){
  setText(cta,walking?'歩いています…':'行動中…');cta.disabled=true;
 }else if(stage===8){
  setText(cta,loomStory||marketGuide||(yardStory&&yardStory!=='fare')?'次の寄り道を選ぶ':'手帳を開く');cta.onclick=()=>{guiding=false;$('guide').hidden=true;if(loomStory==='cup')theatreMenu();else if(loomStory)storyMenu(isSchool(loomStory));else if(yardStory==='fare')notebook();else if(yardStory)yardMenu();else if(marketGuide)marketMenu();else notebook();};
 }else if(!here){
  setText(cta,(to==='home'?'A棟201号室':to==='market'?'メイベル食品店':places.get(to)!.name)+'へ歩く');
  cta.onclick=()=>walk(to);
 }else if(!target||!usable(target)||(who&&moving(who))){
  if((marketGuide||yardStory||loomStory)&&!target){
   setText(cta,fast?'待つのをやめる':'少し待つ');cta.onclick=()=>$('wait').click();
  }else{setText(cta,'返事や到着を待っています…');cta.disabled=true;}
 }else{
  setText(cta,who?content.actors.find(a=>a.id===who)!.displayName.split(' ')[0]+'に話す':target.label);
  cta.onclick=()=>who?talk(who):contextAction(target);
 }
}
$('guide-stop').onclick=()=>{guiding=false;$('guide').hidden=true;};
function renderUI(){updateView();const where=state.actors[P]!.locationId,location=places.get(where)!;const task=occupied();const people=content.actors.filter(a=>a.id!==P&&state.actors[a.id]!.locationId===where&&!moving(a.id));const available=interactions.filter(i=>!i.who&&usable(i));const observed=content.clues.filter(clue=>clue.locationId===where&&check(clue.visible,state)&&state.actors[P]!.beliefs[clue.propositionId]?.stance==='believe'&&state.facts[clue.propositionId]===true);const riding=task&&isLiftLeg(definitions.get(task.definitionId)!.movement)?ridePosition(task).phase:'';
 const waiting=!task&&path.length&&state.reservations[passengerLift.resource]!==undefined&&
  isLiftLeg(definitions.get(walkId(P,where,path[0]!))?.movement??null);
 const signature=JSON.stringify([where,destination?.place,destination?.person,committed(),riding,waiting,people.map(a=>a.id),available.map(a=>a.id),task?.definitionId,fast,!!moving(P),state.actions.filter(a=>definitions.get(a.definitionId)!.actorIds.some(id=>id===P||people.some(p=>p.id===id))).map(a=>a.definitionId),observed.map(c=>c.id)]);
 $('time').textContent=`${String((16+Math.floor((state.tick%14400)/600))%24).padStart(2,'0')}:${String(Math.floor((state.tick%600)/10)).padStart(2,'0')}`;$('day').textContent=`第${Math.floor((state.tick+9600)/14400)+1}日`;
 renderGuide();
 showLead();
 const eta=$('route-time');
 eta.hidden=!destination&&!moving(P);
 if(!eta.hidden){
  const {hops,seconds,approximate}=remainingWalk(state,path,brisk);
  const note=waiting?'共用エレベーターを待っています':!hops?'待ち合わせ中':
    '残り'+hops+'区間　約'+seconds+'秒'+(approximate?'（迎え・待ち時間を除く）':'');
  if(eta.textContent!==note)eta.textContent=note;
 }
 if(signature===uiSignature)return;uiSignature=signature;$('place-name').textContent=location.name;$('place-description').textContent=blockPlaceById.get(where)!.description;$('location-level').textContent=`${buildingNames[blockPlaceById.get(where)!.building]} / ${floorLabel(blockPlaceById.get(where)!.floor)}`;canvas.dataset.location=where;
 const detail=riding?'共用エレベーター　'+riding:waiting?'共用エレベーターの空きを待っています。':
  task?definitions.get(task.definitionId)!.label+'…':destination&&!committed()&&!path.length?'相手の到着を待っています。':
  destination?'歩き始めます。':fast?'ここで少し待っています。':'足を止めて、あたりを見渡せます。';
 const goal=destination?.person?content.actors.find(a=>a.id===destination?.person)!.displayName:
  destination?places.get(destination.place)!.name:'';
 $('activity').textContent=goal?detail+'　→ '+goal:detail;
 $('people').replaceChildren();for(const person of people){const e=button(person.displayName,()=>talk(person.id),'person');const working=state.actions.find(a=>definitions.get(a.definitionId)!.actorIds.includes(person.id)&&!definitions.get(a.definitionId)!.concurrent);const face=new Image();face.alt='';face.src=assets['residents.'+(person.id==='animal.dog.nora'?'dog':person.id)]!.src;
 face.className='small-face';e.prepend(face);
 if(working){const small=document.createElement('small');small.textContent=definitions.get(working.definitionId)!.label;e.append(small);}e.disabled=committed();$('people').append(e);}if(!people.length)paragraph('今は、そばに話せる人がいません。',$('people')).className='empty';
 $('nearby').replaceChildren();
 const endings=available.filter(i=>i.id.startsWith('farewell.'));
 if(endings.length)$('nearby').append(button('管理人室の前で、少し休む',()=>lastEvening(endings),'primary'));
 for(const i of available){if(i.id.startsWith('farewell.'))continue;const e=button(i.label,()=>contextAction(i));if(i.id==='haul.red'||i.id==='lift.red')e.className='red-signal';if(i.id==='haul.blue'||i.id==='lift.blue')e.className='blue-signal';e.disabled=committed();$('nearby').append(e);}if(!available.length)paragraph('道の先を見てみよう。',$('nearby')).className='empty';
 $('observations').replaceChildren();for(const clue of observed.sort((a,b)=>state.actors[P]!.beliefs[b.propositionId]!.acquiredAt-state.actors[P]!.beliefs[a.propositionId]!.acquiredAt).slice(0,3))paragraph(clue.description,$('observations')).className='empty';$('exits').replaceChildren();for(const id of location.links){const e=button(`${places.get(id)!.name} →`,()=>walk(id));e.dataset.locationId=id;e.disabled=!!task;$('exits').append(e);}
 $('wait').textContent=fast?'待つのをやめる':'少し待つ';$('cancel').hidden=(!task&&!destination)||task?.definitionId===`hold.${P}`;
 $('cancel').textContent=committed()?'次の道へ進まない':destination?'待つのをやめる':'いまの行動を中断';
}
function tick(){sim.step();state=sim.frameState();lastTickTime=performance.now();const events=state.events.slice(Math.max(0,state.events.length-(state.nextEventId-1-seenEvent)));seenEvent=state.nextEventId-1;
 for(const event of events){if(event.type==='engine.agreement.accepted'&&!event.actorIds.includes(P)&&event.locationId===state.actors[P]!.locationId)toast(`${content.actors.find(a=>a.id===event.actorIds[0])!.displayName}が提案を受け入れた。`);if(event.type==='engine.action.finished'&&event.actorIds.includes(P)){const i=interactions.find(i=>i.id===event.payload.actionId);if(i){
   if(i.id.startsWith('farewell.'))ending(i.id==='farewell.stay');
   else balloons.show(linesFor(i));
  }}if(event.type==='engine.action.rejected'&&event.actorIds.includes(P)&&state.commandLog.some(c=>c.command.kind==='start'&&c.command.actionId===event.payload.actionId&&c.tick===event.tick)){toast('今は手が空いていないか、状況が変わりました。少し待って、もう一度。');stopRoute();}
 if(event.type==='engine.information.received'&&event.actorIds.includes(P)&&event.payload.channel==='completion'){toast('その人の暮らしが一歩進んだ。手帳に書き留めた。');fast=false;}}
 if(Object.keys(state.completions).length===100&&events.some(e=>e.type==='engine.goal.completed'))toast('管理人室に、鍵の返却日のお知らせが届いています。');
 if(!modal.open&&!state.pending.length)advanceRoute();
 const leg=moving(P);
 sound.play(state,events,leg?definitions.get(leg.definitionId)!.movement:null,fast||walkingQuickly());
 if(state.tick%1200===0)try{saves.autosave(sim);}catch(error){toast(`自動保存できませんでした：${error instanceof Error?error.message:String(error)}`,true);}
 renderUI();}

canvas.onclick=e=>{if(modal.open)return;const id=renderer.hit(e);if(!id)return;if(id===state.actors[P]!.locationId){const person=content.actors.find(a=>a.id!==P&&state.actors[a.id]!.locationId===id&&!moving(a.id));if(person)talk(person.id);}else walk(id);};
$('zoom-in').onclick=()=>{renderer.setZoom(renderer.getZoom()+.6);};
$('zoom-out').onclick=()=>{renderer.setZoom(renderer.getZoom()-.6);};
$('zoom-reset').onclick=()=>renderer.overview();
$('follow').onclick=()=>renderer.follow();
for(const d of districts){const e=button(d.name,()=>renderer.focus(d.x,d.id==='market'?1000:450));e.dataset.district=d.id;$('districts').append(e);}
const mini=$<HTMLCanvasElement>('minimap');mini.onclick=e=>renderer.miniFocus(mini,e);
$('map').onclick=mapMenu;$('inventory').onclick=inventory;$('notebook').onclick=notebook;$('save-menu').onclick=()=>saveMenu();$('help').onclick=()=>help();
$('pause').onclick=()=>{paused=!paused;syncPause();renderGuide();};$('wait').onclick=()=>{paused=false;fast=!fast;stopRoute();syncPause();uiSignature='';renderUI();};
$('cancel').onclick=()=>{
 const a=occupied(),walking=committed();
 stopRoute();
 if(walking)toast('今の道を歩き終えたら、そこで止まります。');
 else if(a){sim.enqueue({kind:'cancel',actorId:P,instanceId:a.id});state=sim.frameState();}
 else toast('ここで待つのをやめました。');
 uiSignature='';renderUI();
};
document.addEventListener('keydown',e=>{
 if(!modal.open&&balloons.active&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  if(e.key==='Escape'){e.preventDefault();balloons.dismiss();return}
  if((e.key==='Enter'||e.key===' ')&&!(e.target instanceof HTMLButtonElement)){
   e.preventDefault();balloons.advance();return;
  }
 }
 if(modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(key))e.preventDefault();if(key==='escape'){paused=!paused;syncPause();renderGuide();}if(key==='m')mapMenu();if(key==='i')inventory();if(key==='j')notebook();if(key==='e'||key==='enter'){const person=content.actors.find(a=>a.id!==P&&state.actors[a.id]!.locationId===state.actors[P]!.locationId&&!moving(a.id));if(person)talk(person.id);}
 const directions:Record<string,number[]>={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};const dir=directions[key];if(dir){const p=places.get(legEnd(state))!;const candidates=p.links.map(id=>places.get(id)!).map(q=>({q,dot:((q.x-p.x)*dir[0]!+(q.y-p.y)*dir[1]!)/Math.hypot(q.x-p.x,q.y-p.y)})).sort((a,b)=>b.dot-a.dot);if(candidates[0]!.dot>.2)walk(candidates[0]!.q.id);}});
document.addEventListener('visibilitychange',syncPause);
let currentView='';
function updateView(){
 const spot=sceneAt(state.actors[P]!.locationId),visible=near&&!!spot;
 const key=String(spot)+visible+paused;
 if(currentView===key)return;
 currentView=key;stageCanvas.hidden=!visible;canvas.hidden=visible;
 $('scene-tools').hidden=!visible;
 document.body.classList.toggle('near',visible);
 $('view-title').textContent=visible&&spot?viewTitles[spot]:'街の全体マップ';
 $('scene-tip').textContent=spot==='stage'?'舞台や客席の人物を選んで話す':'人を選んで話しに行く　◆ あなた';
 $('scene-pause').textContent=paused?'街を動かす':'一時停止';
 $('close-view').setAttribute('aria-pressed',String(visible));
 $('far-view').setAttribute('aria-pressed',String(!visible));
}
function streetMenu(){
 open('街角へ歩く','ロードンデン　／　景色の見える場所');
 paragraph('行き先まで、いつもの通りや階段を歩いて向かいます。');
 for(const [id,label] of corners){
  const destination=button(label,()=>{
   if(!canPlan()){toast('いまの道を歩き終えてから選べます。');return}
   near=true;close();walk(id);
  },'start');
  destination.dataset.corner=id;
  body.append(destination);
 }
}
$('corners').onclick=streetMenu;
function updatePace(){
 $('pace').setAttribute('aria-pressed',String(brisk));
 $('pace').textContent=brisk?'歩行 ×4':'歩行 ×1';
}
$('pace').onclick=()=>{
 brisk=!brisk;updatePace();renderUI();
 toast(brisk?'歩いている間だけ、街の時間も一緒に4倍速で進みます。':'いつもの速さで歩きます。');
};
function walkingQuickly(){return brisk&&!!moving(P)}
$('close-view').onclick=()=>{
 if(!sceneAt(state.actors[P]!.locationId))streetMenu();
 else {near=true;updateView()}
};
$('far-view').onclick=()=>{near=false;renderer.follow();updateView()};
$('scene-pause').onclick=()=>{$('pause').click();updateView()};

stageCanvas.onclick=e=>{
 const hit=scenes.hit(e);if(!hit||modal.open)return;
 if(hit.to!==state.actors[P]!.locationId||committed()||hit.person&&moving(hit.person)){walk(hit.to,hit.person);return}
 if(hit.board){
  const readBoard=interactions.find(i=>i.id==='early.look');
  if(readBoard&&usable(readBoard))contextAction(readBoard);
  else balloons.show([thought(state.facts['early.look']?'駅方面の便は毎時二十分発。':'歩き終えてから、乗場の表示を確かめよう。')]);
  return;
 }
 if(hit.person&&hit.person!==P&&state.actors[hit.person]!.locationId===hit.to)talk(hit.person);
 else toast('ここでは「声をかける」と「あたりを見る」が使えます。');
};
function wanderMenu(){
 const first=modal.open&&modal.classList.contains('opening');
 open('寄り道を選ぶ','百人の夕暮れ　／　気になる場所へ');
 paragraph('見に行く順番は自由です。途中で寄り道を変えても、住民は約束したことを続けます。');
 const grid=document.createElement('div');grid.className='start-links';
 grid.append(button('最初の夕食',()=>{guideMode(true);walk('home')}),button('市場通りの寄り道',marketMenu),
  button('工房裏の午後',yardMenu),button('工房の青い鳥',loomMenu),button('放課後の制作室',schoolMenu),button('小劇場の二人',theatreMenu));
 body.append(grid);
 for(const [index,w] of walks.entries()){
  if([0,4,11].includes(index)){
   const h=document.createElement('h3');h.textContent=index===0?'小劇場の客席と舞台袖':index===4?'郵便坂と手紙の店':'東口と旅支度';body.append(h);
  }
  const next=nextStop(w,state);
  const e=button('',()=>{
   if(!canPlan()){toast('歩き終えてから行き先を選びましょう。');return}
   focusWalk=w;near=true;guiding=false;$('guide').hidden=true;close();
   if(next.to)walk(next.to);
  },'walk-note');
  const face=new Image();face.src=assets['residents.'+w.lead]!.src;face.className='small-face';face.alt='';
  const title=document.createElement('strong');title.textContent=w.title;
  const note=document.createElement('small');note.textContent=next.done?'見届けたあとで　／　'+next.tip:next.tip;
  e.append(face,title,note);body.append(e);
 }
 if(first)body.append(button('最初の画面に戻る',()=>help(true),'start'));
}
$('wanders').onclick=wanderMenu;
function showLead(){
 const panel=$('lead'),w=focusWalk;
 panel.hidden=!w;if(!w){panel.dataset.step='';return}
 const next=nextStop(w,state),here=state.actors[P]!.locationId===next.to;
 const targetId=[w.lead,w.partner,...(w.key==='postbag'?['C013']:[])].find(id=>id&&state.actors[id]!.locationId===next.to&&!moving(id)&&
  (id==='C013'||!state.actors[P]!.beliefs['voice.'+id]||interactions.some(i=>i.who===id&&usable(i))));
 const inspect=interactions.find(i=>!i.who&&[w.key+'.look',...(w.key==='postbag'?['nell.call','nell.pickup']:[])].includes(i.id)&&usable(i));
 const k=w.key+next.to+next.tip+here+!!occupied()+!!state.facts['cue.done']+!!state.facts['nell.received']+targetId+inspect?.id;
 if(panel.dataset.step===k)return;
 panel.dataset.step=k;panel.replaceChildren();
 const title=document.createElement('strong');title.textContent=w.title;
 panel.append(title,button('×',()=>{focusWalk=undefined;showLead()},'dismiss'));
 paragraph(next.tip,panel);
 if(!here)panel.append(button(places.get(next.to)!.name+'へ歩く',()=>walk(next.to),'lead-go'));
 else if(!next.done&&!occupied()&&inspect&&next.tip===w.tip)panel.append(button(inspect.label,()=>contextAction(inspect),'lead-go'));
 else if(!next.done&&!occupied()&&targetId)panel.append(button(content.actors.find(a=>a.id===targetId)!.displayName+'に話す',()=>talk(targetId),'lead-go'));
 else if(!next.done&&!occupied()&&inspect)panel.append(button(inspect.label,()=>contextAction(inspect),'lead-go'));
 if(here&&w.key==='sweep'&&state.facts['sweep.plan']&&!state.facts['cue.done']){
  panel.append(button('「一歩目の合図」を見る',()=>{focusWalk=walks.find(d=>d.key==='cue');showLead()},'lead-go'));
 }
 if(next.done)panel.append(button('別の寄り道へ',wanderMenu,'lead-go'));
}
function desk(){
 sound.effect('paper');
 open('部屋の机','短期入居者の部屋　／　思い出');
 modal.classList.add('recollections');
 const knows=(key:string)=>state.actors[P]!.beliefs[key]?.stance==='believe';
 const cards=[
 [!!state.knownCompletions.C003,'puppet','紙人形の絵','キットの話を聞いた晩。紙の腕が、小さな影を作った。'],
 [!!state.knownCompletions.C004,'shoes','赤い靴のスケッチ','片方が戻って、玄関にようやく一足。'],
 [knows('bird.shelf'),'bird-face','ツバメの見本','裏返すと、風の向きまで変わった。'],
 [!!state.facts['fare.pocket'],'red-sail','屋上の切符','パンくず一つで乗れる、小さな船。'],
 [knows('cup.review')||!!state.knownCompletions.C070,'ticket-seven','小劇場の半券',state.facts['show.pause']?'四拍。二つ目のカップの取っ手が、客を向いた。':'「今度は、私と。」あの声を覚えている。'],
 [knows('root.done'),'flower','葉の押し花','エスターの鉢の、小さな白い根。']
 ] as const;
 const shelf=document.createElement('div');shelf.className='shelf';
 for(const [on,art,name,words] of cards)if(on){
  const card=document.createElement('div'),im=new Image();im.src=assets['props.'+art]!.src;im.alt='';
  const h=document.createElement('strong');h.textContent=name;card.append(im,h);paragraph(words,card);shelf.append(card);
 }
 if(!shelf.childElementCount)paragraph('まだ荷ほどきの途中。街で見届けた出来事を、ここに少しずつ残します。');
 body.append(shelf);
 if(state.facts['farewell.leave']||state.facts['farewell.stay']){
  body.append(button('最後の日を読み返す',()=>ending(!!state.facts['farewell.stay']),'start'));
 }else if(Object.keys(state.completions).length===100){
  paragraph('鍵の返却日です。管理人室で、これからのことを話しましょう。');
 }
 if(state.facts['fare.pocket'])fareTicket();
 body.append(button('管理人室に戻る',()=>{close();walk('inn')},'start'));
}
$('memory').onclick=desk;
function lastEvening(options:Interaction[]){
 sound.effect('keys');
 open('中庭が静かだ','ロードンデン　／　鍵の返却日');
 const vista=document.createElement('canvas');vista.width=1672;vista.height=940;vista.className='postcard';
 scenes.draw(state,0,true);vista.getContext('2d')!.drawImage(stageCanvas,0,0);body.append(vista);
 paragraph('表のベンチに腰を下ろす。どこかで金具の鳴る音がした。');
 paragraph('また犬が逃げたかと思ったら、ベンが囲いの戸を閉めたところだった。向こうもこちらに気づいて、空いたほうの手を振った。');
 paragraph('「来月のお部屋、どうなさいます？」');
 for(const i of options)body.append(button(i.label,()=>act(i),'start'));
 body.append(button('もう少し考える',close,'start subtle'));
}
function ending(stay:boolean){
 open(stay?'もうひと月、ここに':'鍵を返す日','ロードンデン　／　百人の夕暮れ');
 sound.preview(stay?'stay':'leave');
 paragraph(stay?'管理人は鍵をこちらへ押し戻した。「それじゃ、おかえりなさい」':'小さな札のついた鍵を返す。ポケットが、片方だけ軽くなった。');
 paragraph(state.facts['show.pause']?'戸口の向こうにヴェラの姿が見えた。両手にカップを持っている。こちらに気づくと、一つの取っ手をくるりと回した。':'ヴェラが窓から顔を出した。「今度は、私と」まで言って笑った。こちらも笑って、続きを言った。「お茶を、ね」');
 paragraph('パン屋の前を通り過ぎたところで、背中に声が飛んできた。');
 paragraph('「あら。今日は買っていかないの？」');
 paragraph(stay?'「明日も、いつものを一つ」':'「じゃあ一つ。道中で食べます」');
 paragraph('窓の向こうで、今日も誰かの暮らしが続いている。');
 body.append(button('思い出を見る',desk,'start'),button('この街をもう少し歩く',close,'start primary'));
}

function frame(now:number){const delta=Math.max(0,Math.min(100,now-lastFrame));lastFrame=now;try{// Check after each substep. Arrival, an automatic conversation, or the
 // end of a wait can occur on the first of four ticks in this frame.
 clock.advance(delta,tick);
 for(let i=1;i<4&&!paused&&!modal.open&&!document.hidden&&(fast||walkingQuickly());i++)clock.advance(delta,tick);
 }catch(error){paused=true;syncPause();toast(`街を一時停止しました：${error instanceof Error?error.message:String(error)}`,true);}const sub=paused||modal.open||document.hidden?0:Math.min(1,Math.max(0,now-lastTickTime)*(fast||walkingQuickly()?4:1)/100);
 drawStreet(sub);
 requestAnimationFrame(frame);}
Promise.all([renderer.load(),scenes.load()]).then(()=>{
 $('loading').remove();
 if(matchMedia('(max-width:720px)').matches){renderer.follow();renderer.setZoom(2.3);}
 renderUI();help(true);requestAnimationFrame(frame);}).catch(error=>{$('loading').textContent=`素材を読み込めませんでした。再読み込みしてください。 ${String(error)}`;});
