import {theatreGuide,scriptNotes,performanceCue} from './theatre-guide.ts';
import {isSchool,schoolStories,schoolGuide,type SchoolStory} from './school-guide.ts';
import {loomGuide,loomStories,type LoomStory} from './loom-guide.ts';
import {fareUnlocked,yardGuide,yardStories,type YardStory} from './yard-guide.ts';
import {townSlots} from '../storage/town-slots.ts';
import {marketWalks,ticketGuide} from './market-guide.ts';
import { dinnerGuide, searchKey } from './guide.ts';
import { assets } from './assets.ts';
import { Simulation } from '../core/engine.ts';
import { FixedClock } from '../core/clock.ts';
import {actionResources} from '../core/validation.ts';
import { check } from '../core/conditions.ts';
import { Saves } from '../storage/saves.ts';
import { dinnerContent as content, interactions, greetings, playerRoute, walkId, P } from '../content/dinner.ts';
import type { Interaction } from '../content/dinner.ts';
import { blockPlaceById, buildingNames, floorLabel } from '../content/block.ts';
import { districts } from '../content/town-layout.ts';
import { BlockRenderer } from './renderer.ts';
import type { WorldState } from '../core/types.ts';

const $ = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>('town'),renderer=new BlockRenderer(canvas);
const modal=$<HTMLDialogElement>('modal'),body=$('modal-body');
const sim=new Simulation(content),clock=new FixedClock();
const saves=new Saves(townSlots({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)}),'roadonden:town:v13:');
let guiding=false,marketGuide=false;
let yardStory:YardStory|null=null;
type SideStory=LoomStory|SchoolStory|'cup';
const sideGuide=(key:SideStory)=>key==='cup'?theatreGuide(state):isSchool(key)?schoolGuide(state,key):loomGuide(state,key);
let loomStory:SideStory|null=null;
const currentGuide=()=>loomStory?sideGuide(loomStory):yardStory?yardGuide(state,yardStory):marketGuide?ticketGuide(state):dinnerGuide(state);
let state=sim.snapshot(),paused=false,fast=false,path:string[]=[],lastFrame=performance.now(),lastTickTime=lastFrame,seenEvent=0,toastTimer=0,uiSignature='';
const definitions=new Map(content.actions.map(a=>[a.id,a]));
const places=new Map(content.places.map(p=>[p.id,p]));
const completionWords:Record<string,string>={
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
function syncPause(){clock.setPaused(paused||modal.open||document.hidden);lastFrame=performance.now();$('pause').textContent=paused?'街を動かす':'一時停止';$('running').textContent=modal.open||paused||document.hidden?'街の時間は止まっています':fast?'ここで、少し待っています':'街は動いています';}
function open(title:string,kicker='入居者の手元'){fast=false;modal.scrollTop=0;$('modal-title').textContent=title;$('modal-kicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal();syncPause();renderGuide();}
function close(){if(modal.contains($('toast')))document.body.append($('toast'));modal.close();syncPause();canvas.focus({preventScroll:true});renderUI();}
$('close-modal').onclick=close;modal.addEventListener('cancel',e=>{e.preventDefault();close();});
function usable(i:Interaction){return check(i.visible,state)&&actionResources(definitions.get(i.id)!).every(r=>state.reservations[r]===undefined);}
function act(i:Interaction){path=[];paused=false;close();startAction(i.id);}
function startAction(actionId:string){
 sim.enqueue({kind:'start',actorId:P,actionId});
 state=sim.snapshot();renderGuide();
}
function talk(who:string){if(moving(P)||moving(who)){toast('歩き終えてから声をかけよう。');return;}const person=content.actors.find(a=>a.id===who)!;open(person.displayName,who==='C020'||(['C017','C018','C024'].includes(who)&&state.completions[who])?'様子を見る':'声をかける');
 const remark=who==='C072'&&state.actors[who]!.locationId==='audience'?'「ここからだと、私が縫った裾もよく見えるの」':
   who==='C069'&&state.actors[who]!.locationId==='wings'?'「三つ目は聞こえたわ。私の出番、もう過ぎた？」':
   who==='C070'&&state.actors[who]!.locationId==='stage'?'「灯りの消し方も、この頁に書いておこう」':
   who==='C069'&&!state.completions[who]&&state.actors[who]!.locationId==='rehearsal'?'「お客さんのつもりで見てて。傘を置くとしたら、どこ？」':null;
 paragraph(remark??(state.completions[who]?completionWords[who]??greetings[who]!:greetings[who]??person.normalLife));
 const quote=body.lastElementChild!;
 const portrait=new Image();portrait.src=assets['residents.'+(who==='animal.dog.nora'?'dog':who)]!.src;portrait.alt='';portrait.className='portrait';
 const dialogue=document.createElement('div');dialogue.className='scene';dialogue.append(portrait,quote);body.append(dialogue);
 if(state.completions[who]&&!state.knownCompletions[who])sim.enqueue({kind:person.completionObservation?'observeCompletion':'askCompletion',actorId:P,recipientId:who});
 if(who==='C069'&&state.actors[who]!.locationId==='rehearsal')showPages();
 const options=document.createElement('div');options.className='stack';
 const recommended=guiding?currentGuide().action:'';
 for(const i of interactions.filter(i=>i.who===who&&usable(i)&&!(['C017','C018','C024'].includes(who)&&state.completions[who]))){
  const choice=button(i.label,()=>act(i));
  if(i.id===recommended){choice.className='primary';choice.dataset.suggested=i.id;options.prepend(choice);}
  else options.append(choice);
 }
 if(!options.children.length)paragraph('今は、様子を見守ろう。');body.append(options,button('話を終える',close,'subtle'));
}
function contextAction(i:Interaction){open(i.label,'あたりを見る');
 if(['bird.flip','bird.turn','bird.compare'].includes(i.id)){
   const display=document.createElement('div');display.className='loom-panel';
   const image=cloth(!state.facts['bird.face']);
   if(state.facts['bird.face']&&!state.facts['bird.right']){image.style.transform='rotate(180deg)';image.alt='赤い耳が左にある逆さの見本';}
   display.append(image);body.append(display);
 }
 paragraph(i.text.startsWith('「')?'相手に声をかけてみよう。':`ここで「${i.label}」を試せます。`);body.append(button('やってみる',()=>act(i),'primary'));}
function walk(to:string){if(state.facts['quay.playerHolding']){toast('荷を支えている。受け台へ下ろすまでは離れられない。');return;}if(occupied()||state.pending.some(p=>p.command.kind==='start'&&p.command.actorId===P)){toast('いまの行動が終わってから歩こう。');return;}path=playerRoute(state.actors[P]!.locationId,to,state);fast=false;renderer.follow();if(path.length){paused=false;syncPause();startNextWalk();}else if(to!==state.actors[P]!.locationId)toast('戸が閉じている。入口や側窓で用件を伝えよう。');}
function startNextWalk(){if(!path.length||occupied())return;const from=state.actors[P]!.locationId,to=path[0]!,id=walkId(P,from,to),a=definitions.get(id)!;if(a.resources.some(r=>state.reservations[r]!==undefined))return;if(!check(a.startGuard,state)){path=[];toast('戸が閉じている。入口でできることを探してみよう。');return;}path.shift();startAction(id);}
function inventory(){open('持ち物');const held=content.objects.filter(o=>state.objects[o.id]!.custody.kind==='actor'&&(state.objects[o.id]!.custody as {id:string}).id===P);if(!held.length)paragraph('いま、預かっているものはありません。');for(const o of held){const row=document.createElement('div');row.className='journal-entry';paragraph(o.name,row);const owner=content.actors.find(a=>a.id===o.ownerId)!.displayName;const sub=document.createElement('small');sub.textContent=`持ち主：${owner}　数量：${state.objects[o.id]!.quantity}`;row.append(sub);body.append(row);}for(const l of content.loans??[])if(l.id==='shoes'&&state.loans[l.id]?.status==='borrowed'&&state.actors[P]!.accepted['loan.leo'])paragraph(`貸出の約束：${l.policy}`);paragraph('手渡しや返却は、相手や返却場所のそばで行えます。');}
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

function notebook(){open('暮らしの手帳','見聞きしたこと');sampleBook();showPages();body.append(button('小劇場の二人',theatreMenu,'theatre-link'),button('放課後の制作室',schoolMenu,'school-link'),button('工房の青い鳥',loomMenu,'loom-link'));if(state.facts['fare.pocket'])fareTicket();body.append(button('工房裏の午後',yardMenu,'market-link'),button('市場通りの寄り道',marketMenu,'market-link'));recentInteractions();const known=Object.keys(state.knownCompletions);if(known.length){const e=paragraph(`暮らしが進んだと確かめた人：${known.length}人`);e.className='confirmed';for(const id of known)paragraph(`${content.actors.find(a=>a.id===id)!.displayName} — ${content.actors.find(a=>a.id===id)!.goal}`);}
 const beliefs=Object.values(state.actors[P]!.beliefs).filter(b=>b.stance==='believe').sort((a,b)=>b.acquiredAt-a.acquiredAt);if(!beliefs.length)paragraph('まだ手掛かりがありません。近くの人に話しかけたり、あたりを見たりしてみましょう。');
 for(const b of beliefs){const row=document.createElement('div');row.className='journal-entry';const source=content.actors.find(a=>a.id===b.sourceId)?.displayName;const small=document.createElement('small');const evidence=state.events.find(e=>b.evidenceEventIds.includes(e.id));const where=evidence?places.get(evidence.locationId)?.name:undefined;small.textContent=`${where?where+' ・ ':''}${b.sourceKind==='testimony'?`${source??'住民'}から聞いたこと`:'その場で確かめたこと'}`;row.append(small);paragraph(content.propositions.find(p=>p.id===b.propositionId)!.description,row);body.append(row);}
}
function mapMenu(){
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
  caption.textContent=term?'行き先を選んで歩きます。住民は途中で移動することがあります。':'訪れた場所と、そこから続く道です。行き先を選ぶと廊下や階段を通って歩きます。';
  function add(id:string,label:string){
   const at=state.actors[P]!.locationId===id;
   const choice=button(label+(at?'（現在地）':''),()=>{
    if(!at&&occupied()){caption.textContent='今の行動が終わってから、もう一度地図を開いてください。';return;}
    close();if(!at)walk(id);
   });
   choice.dataset.place=id;list.append(choice);
  }
  if(!term){
   for(const id of nearby)add(id,places.get(id)!.name+(visited.has(id)?'':'（道の先）'));
   return;
  }
  for(const p of content.places)if(searchKey(p.name).includes(term))add(p.id,p.name);
  for(const a of content.actors)if(a.id!==P&&searchKey(a.displayName).includes(term)){
   const id=state.actors[a.id]!.locationId;
   add(id,a.displayName+'　／　'+places.get(id)!.name);
  }
  if(!list.children.length)paragraph('見つかりませんでした。部屋番号や名前の一部でも探せます。',list);
 };
 search.oninput=show;show();
}
function saveMenu(resumeOnly=false){
 open(resumeOnly?'保存した街から再開':'保存・再開');
 paragraph(resumeOnly?'保存枠を選ぶか、JSONファイルを読み込んでください。':'街の時間、人物の移動、途中の仕事、聞いた話、貸し借りをまとめて保存します。');for(const slot of [1,2,3] as const){const row=document.createElement('div');row.className='save-row';const label=document.createElement('span');label.textContent=`手動保存 ${slot}`;row.append(label);if(!resumeOnly)row.append(button('保存',()=>{saves.write(sim,slot);toast(`保存 ${slot} に記録しました。`);}));row.append(button('再開',()=>{saves.read(sim,slot);afterLoad();}));body.append(row);}
 const stack=document.createElement('div');stack.className='stack';for(const slot of ['auto','previous'] as const)stack.append(button(slot==='auto'?'最新の自動保存から再開':'一つ前の自動保存から再開',()=>{saves.read(sim,slot);afterLoad();}));
 if(!resumeOnly)stack.append(button('セーブをJSONファイルで持ち出す',()=>{const blob=new Blob([saves.export(sim)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='roadonden-town-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));body.append(stack);
 const label=document.createElement('label');label.className='file-label';label.textContent='JSONセーブを読み込む';const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const file=input.files?.[0];if(file){saves.import(sim,await file.text());afterLoad();}}catch(error){toast(`読み込めませんでした：${error instanceof Error?error.message:String(error)}`,true);} };label.append(input);body.append(label);
 paragraph('自動保存は通常速度で約2分遊ぶごと。街の拡張前とは保存枠が別です。以前のセーブは、その版から再開できます。');const blockLegacy=document.createElement('a');blockLegacy.href='legacy/block-0.3.0.html';blockLegacy.textContent='旧・三棟版を開く（block-0.3.0のセーブ用）';const townLegacy=document.createElement('a');townLegacy.href='legacy/town-0.4.0.html';townLegacy.textContent='前の全体マップ版を開く（town-0.4.0のセーブ用）';const previousTown=document.createElement('a');previousTown.href='legacy/town-0.5.0.html';previousTown.textContent='前の全体マップ版を開く（town-0.5.0のセーブ用）';const v6Town=document.createElement('a');v6Town.href='legacy/town-0.6.0.html';v6Town.textContent='前の全体マップ版を開く（town-0.6.0のセーブ用）';const v7Town=document.createElement('a');v7Town.href='legacy/town-0.7.0.html';v7Town.textContent='前の全体マップ版を開く（town-0.7.0のセーブ用）';const v8Town=document.createElement('a');v8Town.href='legacy/town-0.8.0.html';v8Town.textContent='前の全体マップ版を開く（town-0.8.0のセーブ用）';const v9Town=document.createElement('a');v9Town.href='legacy/town-0.9.0.html';v9Town.textContent='市場通り版を開く（town-0.9.0のセーブ用）';const v10Town=document.createElement('a');v10Town.href='legacy/town-0.10.0.html';v10Town.textContent='工房裏の午後を開く（town-0.10.0のセーブ用）';const v11Town=document.createElement('a');v11Town.href='legacy/town-0.11.0.html';v11Town.textContent='工房の青い鳥を開く（town-0.11.0のセーブ用）';const v12Town=document.createElement('a');
 v12Town.href='legacy/town-0.12.0.html';v12Town.textContent='放課後の制作室を開く（town-0.12.0のセーブ用）';
 body.append(v12Town,document.createElement('br'),v11Town,document.createElement('br'),v10Town,document.createElement('br'),v9Town,document.createElement('br'),v8Town,document.createElement('br'),v7Town,document.createElement('br'),v6Town,document.createElement('br'),previousTown,document.createElement('br'),townLegacy,document.createElement('br'),blockLegacy,document.createElement('br'));const legacy=document.createElement('a');legacy.href='legacy/dinner-0.2.0.html';legacy.textContent='旧・街歩き版を開く（旧セーブ用）';body.append(legacy);
 if(resumeOnly)body.prepend(button('最初の画面に戻る',()=>help(true),'subtle'));
 else body.append(button('最初から歩き直す',()=>{open('最初から歩き直しますか');paragraph('現在の進行だけを初期状態に戻します。保存枠に残した記録は消えません。');body.append(button('最初から始める',()=>{sim.load(new Simulation(content).save());afterLoad(true);},'primary'));}));
}
function afterLoad(restart=false){
 state=sim.snapshot();path=[];paused=false;fast=false;seenEvent=state.nextEventId-1;
 uiSignature='';renderer.follow();close();renderUI();
 toast(restart?'新しい街で歩き始めました。':'保存した街から再開しました。');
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
   if(occupied()){toast('歩き終えてから、行き先を選びましょう。');return;}
   guideMode(ticket,true);
   if(destination&&state.actors[P]!.locationId!==destination)walk(destination);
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
   if(occupied()){toast('今の動作を終えてから行き先を選びましょう。');return;}
   const next=yardGuide(state,'fare');guideMode(true,false,'fare');
   if(next.to&&next.to!==state.actors[P]!.locationId)walk(next.to);
  },'start bonus-fare');extra.dataset.story='fare';rows.append(extra);
 }
 for(const [key,who,title,synopsis] of yardStories){
   const next=yardGuide(state,key);
   const row=button('',()=>{
     if(occupied()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,key);
     if(next.to&&next.to!==state.actors[P]!.locationId)walk(next.to);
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
 if(next.stage!==8){
   const start=button('二つ目のカップを案内',()=>{
     if(occupied()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,null,'cup');
     if(next.to!==state.actors[P]!.locationId)walk(next.to);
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
     if(occupied()){toast('今の動作を終えてから行き先を選びましょう。');return;}
     guideMode(true,false,null,key);
     if(next.to&&next.to!==state.actors[P]!.locationId)walk(next.to);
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
 loomStory=loom;
 yardStory=story;
 marketGuide=market;
 $('guide').setAttribute('aria-label',loom==='cup'?'小劇場の二人':loom?(isSchool(loom)?'放課後の制作室':'工房の青い鳥'):story?'工房裏の午後':market?'七番の半券':'最初のおつかい');
 guiding=on;$('guide').hidden=!on;
 close();renderGuide();
 if(on)$('guide').scrollIntoView({block:'nearest'});
}

function help(welcome=false){
 open(welcome?'商店街の向こうへ':'街の歩き方','ロードンデン　／　短期入居のしおり');
 if(welcome){
  const scene=document.createElement('div');scene.className='scene';
  const portrait=new Image(64,80);portrait.alt='';portrait.className='portrait';
  portrait.src=assets['residents.C001']!.src;
  scene.append(portrait);
  paragraph('夕方のアパート。201号室のノラは、家族の夕食を作りたいのに買い物に出られずにいます。',scene);
  body.append(scene);
  body.append(button('ノラの部屋へ歩く',()=>{
   guideMode(true);walk('home');
  },'primary start'),button('市場通りの寄り道',marketMenu,'start market-link'),button('工房裏の午後',yardMenu,'start yard-link'),button('工房の青い鳥',loomMenu,'start loom-link'),button('放課後の制作室',schoolMenu,'start school-link'),button('小劇場の二人',theatreMenu,'start theatre-link'),button('街を歩く',close,'start'),button('保存した街から再開',()=>saveMenu(true),'subtle resume'));
  body.querySelector('button')?.focus({preventScroll:true});
  paragraph('「？」から案内を選び直せます。続きは手帳からも。').className='welcome-hint';
  return;
 }
 body.append(button(guiding&&!marketGuide&&!yardStory&&!loomStory?'おつかいの案内を終了':'ノラのおつかいを案内',()=>guideMode(!guiding||marketGuide||!!yardStory||!!loomStory),'primary start'),
   button('市場通りの寄り道',marketMenu,'start market-link'),button('工房裏の午後',yardMenu,'start yard-link'),button('工房の青い鳥',loomMenu,'start loom-link'),button('放課後の制作室',schoolMenu,'start school-link'),button('小劇場の二人',theatreMenu,'start theatre-link'));
 paragraph('部屋や通りを選ぶと、廊下や階段を通って歩きます。地図では場所や人の名前を検索できます。着いたら「声をかける」から相手を選びましょう。');
 paragraph('相手が返事をしたり、仕事を終えたりするまで少し時間がかかります。会話や手帳を閉じると、街の時間が進みます。');
 paragraph('地図をドラッグして移動、＋−やホイールで拡大・縮小。「全体」で街を見渡し、「あなたへ」で自分に戻ります。');
 paragraph('矢印 / WASD で歩く、E で会話、M で地図、I で持ち物、J で手帳、Esc で一時停止・再開。');
 paragraph('75人と犬の物語を遊べます。残る25人の暮らしとエリア別の探索画面は制作中です。').className='welcome-note';
 body.append(button('街を歩く',close,'start'));
}

function renderGuide(){
 if(!guiding)return;
 const {stage,action,tip,who,to}=currentGuide();
 const here=state.actors[P]!.locationId===to;
 const target=interactions.find(i=>i.id===action);
 const busy=state.pending.some(c=>c.command.actorId===P&&c.command.kind==='start') ||
   state.actions.some(a=>definitions.get(a.definitionId)!.actorIds.includes(P));
 const walking=moving(P)||path.length;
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
function renderUI(){const where=state.actors[P]!.locationId,location=places.get(where)!;const task=occupied();const people=content.actors.filter(a=>a.id!==P&&state.actors[a.id]!.locationId===where&&!moving(a.id));const available=interactions.filter(i=>!i.who&&usable(i));const observed=content.clues.filter(clue=>clue.locationId===where&&check(clue.visible,state)&&state.actors[P]!.beliefs[clue.propositionId]?.stance==='believe'&&state.facts[clue.propositionId]===true);const signature=JSON.stringify([where,people.map(a=>a.id),available.map(a=>a.id),task?.definitionId,fast,!!moving(P),state.actions.filter(a=>definitions.get(a.definitionId)!.actorIds.some(id=>id===P||people.some(p=>p.id===id))).map(a=>a.definitionId),observed.map(c=>c.id)]);
 $('time').textContent=`${String((16+Math.floor((state.tick%14400)/600))%24).padStart(2,'0')}:${String(Math.floor((state.tick%600)/10)).padStart(2,'0')}`;$('day').textContent=`第${Math.floor((state.tick+9600)/14400)+1}日`;
 renderGuide();
 if(signature===uiSignature)return;uiSignature=signature;$('place-name').textContent=location.name;$('place-description').textContent=blockPlaceById.get(where)!.description;$('location-level').textContent=`${buildingNames[blockPlaceById.get(where)!.building]} / ${floorLabel(blockPlaceById.get(where)!.floor)}`;canvas.dataset.location=where;
 $('activity').textContent=task?definitions.get(task.definitionId)!.label+'…':fast?'ここで少し待っています。':'足を止めて、あたりを見渡せます。';
 $('people').replaceChildren();for(const person of people){const e=button(person.displayName,()=>talk(person.id),'person');const working=state.actions.find(a=>definitions.get(a.definitionId)!.actorIds.includes(person.id)&&!definitions.get(a.definitionId)!.concurrent);const face=new Image();face.alt='';face.src=assets['residents.'+(person.id==='animal.dog.nora'?'dog':person.id)]!.src;
 face.className='small-face';e.prepend(face);
 if(working){const small=document.createElement('small');small.textContent=definitions.get(working.definitionId)!.label;e.append(small);}e.disabled=!!moving(P);$('people').append(e);}if(!people.length)paragraph('今は、そばに話せる人がいません。',$('people')).className='empty';
 $('nearby').replaceChildren();for(const i of available){const e=button(i.label,()=>contextAction(i));if(i.id==='haul.red'||i.id==='lift.red')e.className='red-signal';if(i.id==='haul.blue'||i.id==='lift.blue')e.className='blue-signal';e.disabled=!!moving(P);$('nearby').append(e);}if(!available.length)paragraph('道の先を見てみよう。',$('nearby')).className='empty';
 $('observations').replaceChildren();for(const clue of observed.sort((a,b)=>state.actors[P]!.beliefs[b.propositionId]!.acquiredAt-state.actors[P]!.beliefs[a.propositionId]!.acquiredAt).slice(0,3))paragraph(clue.description,$('observations')).className='empty';$('exits').replaceChildren();for(const id of location.links){const e=button(`${places.get(id)!.name} →`,()=>walk(id));e.dataset.locationId=id;e.disabled=!!task;$('exits').append(e);}
 $('wait').textContent=fast?'待つのをやめる':'少し待つ';$('cancel').hidden=!task||task.definitionId===`hold.${P}`;$('cancel').textContent=task&&definitions.get(task.definitionId)!.movement?'次の道へ進まない':'いまの行動を中断';
}
function tick(){sim.step();state=sim.snapshot();lastTickTime=performance.now();const events=state.events.filter(e=>e.id>seenEvent);seenEvent=state.nextEventId-1;
 for(const event of events){if(event.type==='engine.agreement.accepted'&&!event.actorIds.includes(P)&&event.locationId===state.actors[P]!.locationId)toast(`${content.actors.find(a=>a.id===event.actorIds[0])!.displayName}が提案を受け入れた。`);if(event.type==='engine.action.finished'&&event.actorIds.includes(P)){const i=interactions.find(i=>i.id===event.payload.actionId);if(i)toast(interactionText(i));}if(event.type==='engine.action.rejected'&&event.actorIds.includes(P)&&state.commandLog.some(c=>c.command.kind==='start'&&c.command.actionId===event.payload.actionId&&c.tick===event.tick)){toast('今は手が空いていないか、状況が変わりました。少し待って、もう一度。');path=[];}
 if(event.type==='engine.information.received'&&event.actorIds.includes(P)&&event.payload.channel==='completion'){toast('その人の暮らしが一歩進んだ。手帳に書き留めた。');fast=false;}}
 if(!occupied()&&path.length&&!state.pending.length)startNextWalk();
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
$('pause').onclick=()=>{paused=!paused;syncPause();renderGuide();};$('wait').onclick=()=>{paused=false;fast=!fast;path=[];syncPause();uiSignature='';renderUI();};
$('cancel').onclick=()=>{const a=occupied();if(a){path=[];if(definitions.get(a.definitionId)!.movement)toast('今の道を歩き終えたら、そこで止まります。');else sim.enqueue({kind:'cancel',actorId:P,instanceId:a.id});}};
document.addEventListener('keydown',e=>{if(modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(key))e.preventDefault();if(key==='escape'){paused=!paused;syncPause();renderGuide();}if(key==='m')mapMenu();if(key==='i')inventory();if(key==='j')notebook();if(key==='e'||key==='enter'){const person=content.actors.find(a=>a.id!==P&&state.actors[a.id]!.locationId===state.actors[P]!.locationId&&!moving(a.id));if(person)talk(person.id);}
 const directions:Record<string,number[]>={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};const dir=directions[key];if(dir){const p=places.get(state.actors[P]!.locationId)!;const candidates=p.links.map(id=>places.get(id)!).map(q=>({q,dot:((q.x-p.x)*dir[0]!+(q.y-p.y)*dir[1]!)/Math.hypot(q.x-p.x,q.y-p.y)})).sort((a,b)=>b.dot-a.dot);if(candidates[0]!.dot>.2)walk(candidates[0]!.q.id);}});
document.addEventListener('visibilitychange',syncPause);
function frame(now:number){const delta=Math.max(0,Math.min(100,now-lastFrame));lastFrame=now;try{clock.advance(delta*(fast?4:1),tick);}catch(error){paused=true;syncPause();toast(`街を一時停止しました：${error instanceof Error?error.message:String(error)}`,true);}renderer.drawMini(mini,state);renderer.draw(state,path,paused||modal.open||document.hidden?0:Math.min(1,(now-lastTickTime)/100));requestAnimationFrame(frame);}
renderer.load().then(()=>{
 $('loading').remove();
 if(matchMedia('(max-width:720px)').matches){renderer.follow();renderer.setZoom(2.3);}
 renderUI();help(true);requestAnimationFrame(frame);}).catch(error=>{$('loading').textContent=`素材を読み込めませんでした。再読み込みしてください。 ${String(error)}`;});
