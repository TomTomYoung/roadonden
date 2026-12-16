import type {chapterTools} from './dinner.ts';
import type {ActionEffect, Condition} from '../core/types.ts';
import {marketActions} from './market.ts';
import {journey,seen} from './journeys.ts';

type Tools=typeof chapterTools;
const A='C037',R='C038',E='C039',M='C040',W='C041',C='C046';
const wash='cartWash',walk='freightWalk',low='freightLow',high='freightHigh',garage='cartGarage';
const box=(id:string)=>({kind:'object' as const,id});
export function installFreight(t:Tools){
  washing(t);crossing(t);dispatch(t);lift(t);
}
function washing(t:Tools){
  const {P,prop,talk,interaction,knows,propose,accepted,auto,all,b,ca,cn,at,held,actor,place,transfer,emit,set,fact,travel,greetings}=t;
  const {step,inspect,relay}=marketActions(t);
  prop('wash.lost','エディスは桶の中に指輪を落とした。水を足すほど見えなくなる。',true);
  greetings[W]='「金色だから、きれいな水にすれば見えるでしょう？　……もう三杯目よ」';
  talk('wash.ask',W,'桶の底で探しているものを聞く',['wash.lost'],'「内側に小舟が彫ってあるの。あの人、指にはめると見えないって気づかなかったのね」',fact('wash.done',false));
  auto(W,'wash.pour','ひしゃくにもう一杯くみ、波紋をのぞき込む',wash,cn(accepted('wash.pause')),fact('wash.still',false),[],68,2,{concurrent:true});
  propose('wash.pause','ひしゃくを置き、波が消えるまで一緒に待つ',[W],{who:W},'水を足すのをいったんやめ、足元を拭いてから桶の底を調べる。',knows(P,'wash.lost'));
  step(W,'wash.still',wash,'水を止め、波が引くのを待つ','水が静まると、桶の縁で光が一度だけ跳ねた。',accepted('wash.pause'),held('washTub',place(wash)),[],22);
  step(W,'wash.clear',wash,'こぼれた水を拭き取り、床の線を出す','黄色い待機線が端から端まで見える。',b('wash.still'),fact('wash.still'),[],24);
  inspect('wash.glint',wash,'桶の縁に受け皿を添え、光を探す','受け皿の上だけ細い金色の影が落ちた。',all(fact('wash.still'),held('ring',box('washTub'))));
  relay('wash.tip',W,'wash.glint','金色の影が落ちる場所を教える','「あんなに縁ぎりぎりに。受け皿、動かさないでね」');
  step(W,'wash.found',wash,'受け皿の上で指輪を拾い、小舟の彫りを確かめる','エディスの手に指輪が戻った。',ca(b('wash.glint'),b('wash.clear')),fact('wash.clear'),
    [transfer('ring',box('washTub'),actor(W))]);
  step(W,'wash.done',wash,'桶を伏せ、ひしゃくを片付ける','「船はちゃんとあったわ。今度は内緒で、私もひとつ彫ろうかしら」',b('wash.found'),held('ring',actor(W)),
    [transfer('washTub',place(wash),actor(W)),emit('life.C041',[W],wash)]);
  talk('wash.after',W,'指輪の小舟を見せてもらう',['wash.done'],'「あの人が彫った舟にね、帆がなかったの。私が足してあげる」');

  prop('tow.taut','マーティンの牽引車には、角の向こうに止まった荷車がまだつながっている。',true);
  greetings[M]='「同じ所ばっかりタイヤがへこんでる。ここからじゃ、あの角の先が見えんのよ」';
  talk('tow.ask',M,'動かせずにいるわけを聞く',['tow.taut'],'「今日はもう終わりなんだ。こいつも俺も、洗って帰りたいよ」');
  inspect('tow.trace','back.2','牽引具の先をたどり、荷車の名札を読む','荷車は荷受け待ちで停止中。受取人は整備庫のルーファス。');
  relay('tow.notice',R,'tow.trace','止まった荷車の受け取りを頼む','「あれはもうこちらの荷です。預かり札を掛けます。マーティンにも伝えてください」');
  interaction('tow.slip','ルーファスから荷車の預かり札を受け取る',{who:R},all(at(R,garage),knows(R,'tow.trace'),fact('tow.slip',false)),
    [set('tow.slip'),seen(P,'tow.slip',garage)],'「これなら向こうの人も安心だろう。荷はうちで預かったよ」');
  prop('tow.slip','荷車は整備庫が引き受けた。');
  // A dated copy is left at the garage when the driver sets out.
  interaction('tow.copy','整備庫の控えで荷車の引受けを確かめる',{location:garage},all(knows(P,'tow.trace'),fact('haul.load'),fact('tow.slip',false)),
    [set('tow.slip'),seen(P,'tow.slip',garage)],'荷を出す前に書かれた、ルーファスの引受け控えがある。');
  relay('tow.tell',M,'tow.slip','荷車は受け取られたと知らせる','「そりゃ助かった。向こうが受けたなら、こっちは荷を引かなくていい」');
  step(M,'tow.release','cross.2','荷車の札を確認し、止めたまま接続を外す','牽引車は単独で戻せるようになった。',b('tow.slip'),held('towMotor',place('cross.2')),
    [transfer('towMotor',place('cross.2'),actor(M))]);
  travel(M,garage,ca(b('tow.release'),cn(b('tow.park'))));
  step(M,'tow.park',garage,'牽引車を整備庫に収める','牽引車は奥の整備枠に収まった。',b('tow.release'),held('towMotor',actor(M)),[transfer('towMotor',actor(M),place(garage))]);
  step(M,'tow.clean',garage,'点検を済ませ、タイヤの白い粉を拭う','「さあ、今度は俺の番だ。風呂、まだやってるかな」',b('tow.park'),held('towMotor',place(garage)),[emit('life.C040',[M],garage)],30);
}
function crossing(t:Tools){
  const {P,prop,local,talk,propose,accepted,agreement,all,knows,actor,place,held,transfer,b,ca,cn,set,emit,fact,travel,greetings}=t;
  const {step,relay}=marketActions(t);
  prop('lane.last','クララは最後の一人が通るまで帯を持つと約束した。',true);
  prop('lane.duty','エイダは帯を見て、まだ通す人がいると思っている。',true);
  greetings[C]='「どうぞ、お先に。あっ、あなたの後ろにも誰か来そうだわ」';
  greetings[E]='「あの人がずっと帯を持ってるでしょう。まだ人がいるんだと思って」';
  talk('lane.ask',C,'いつまで誘導するのか聞く',['lane.last'],'「最後の一人までって言っちゃったの。最後の人って、どんな顔をしてるのかしら」',fact('lane.out',false));
  relay('lane.tell',E,'lane.last','クララが最後の一人を待っていると伝える','「あの人も待ってたの？　次に通るあなたで一度区切りましょう」');
  step(E,'lane.mark',wash,'洗い場側に待機札を立て、迂回先を書き込む','黄色い線の手前で待つ。急ぐ人は裏通りから一階廊下へ。',
    b('lane.last'),held('laneStand',place(wash)),[],18);
  relay('lane.reply',C,'lane.mark','私が最後の一人になると伝える','「なんだ。最後の人、さっきも来た人じゃない」');
  propose('lane.escort','洗い場まで案内してもらい、そこで区切る',[C],{who:C},'反対側にも札を立てる。準備ができたら二人で黄色い線まで行く。',knows(C,'lane.mark'));
  step(C,'lane.far',walk,'反対側にも待機札を掛ける','両側に案内が立った。横断路にはまだ二人いる。',accepted('lane.escort'),held('laneBelt',actor(C)));
  local('lane.out','クララは帯を持ったまま、最後の一人と横断路を渡り終えた。',wash);
  journey(t,{id:'lane.exit',actors:[P,C],leader:P,points:[walk,wash],choice:b('lane.far'),guard:all(fact('lane.far'),fact('lane.out',false),agreement('lane.escort',[P,C])),
    label:'最後の一人としてクララと渡る',player:true,finish:[set('lane.out')]});
  step([C,E],'lane.return',wash,'案内を引き継ぎ、借りていた帯を返す','帯をエイダに返した。クララは記録室へ向かう。',b('lane.out'),
    all(fact('lane.out'),fact('lane.mark'),fact('lane.far'),held('laneBelt',actor(C))),[transfer('laneBelt',actor(C),actor(E))]);
  travel(C,'freightOffice',ca(b('lane.return'),cn(b('lane.off'))));
  step(C,'lane.off','freightOffice','記録簿の最後の一人の欄に似顔絵を描く','最後の一人の欄には、あなたに似た顔が描かれている。',
    b('lane.return'),held('laneBelt',actor(E)),[emit('life.C046',[C],'freightOffice')]);
}

function dispatch(t:Tools){
  const {P,c,prop,local,clue,not,at,fact,all,b,cn,ca,here,held,actor,place,set,transfer,emit,knows,
    action,rule,talk,propose,accepted,agreement,travel,greetings}=t;
  const {step,relay}=marketActions(t);
  greetings[R]='「届けるのは絵の具がひと箱。困るのは、降ろしたあとの空の台車なんです」';
  greetings[A]='「上まで運んでも終わりじゃない。受け取った返事があって、空で戻って、やっと次の人に渡せるの」';
  prop('lift.plan','上の受取棚に画材を一箱。待つ場所は黄色い線。青は進行、赤は中止。',true);
  talk('haul.ask',A,'画材の届け先と二色の合図を聞く',['lift.plan'],'「赤なら途中でもいったん止める。どこまで届いたか見て、同じ所からね」');
  relay('haul.driver',R,'net.lift','網を外し、台車を置けるようになったと伝える','「じゃあ、白線に車輪がちゃんと入るか、この目で確かめてきます」');
  travel(R,'cartBay',ca(b('net.lift'),cn(b('haul.bay'))));
  step(R,'haul.bay','cartBay','白線の四隅と車輪の間隔を比べる','ルーファスが駐車枠を自分の足で測った。',b('net.lift'),
    all(fact('net.lift'),not(held('gameNet',place('cartBay')))));
  travel(R,garage,ca(b('haul.bay'),cn(b('haul.load'))));
  step(R,'haul.load',garage,'荷札を読み、木箱を載せた台車を押し出す','画材一箱を載せた台車が洗い場の待機線へ向かった。',b('haul.bay'),
    all(held('paintBox',box('cartBody')),held('cartBody',place(garage))),[transfer('cartBody',place(garage),actor(R))]);
  travel(R,wash,ca(b('haul.load'),cn(b('haul.plan'))));
  propose('haul.call','洗い場で二人と手順を読み合わせてもらう',[A],{who:A},'荷受けをいったん離れ、黄色い線の前で三人の合図をそろえる。',knows(P,'lift.plan'));
  travel(A,wash,ca(accepted('haul.call'),cn(b('haul.plan'))));
  const committee=[A,E,R];
  const ready=all(...committee.map(who=>at(who,wash)),fact('lane.return'),fact('wash.clear'),fact('haul.load'),held('cartBody',actor(R)),fact('haul.plan',false));
  propose('haul.agree','三人で画材の届け先、待つ場所、開始と中止の合図を確認する',committee,{location:wash},
    '木箱は上の受取棚へ。台車は黄色い線で待つ。青で進み、赤で止まる。横断路を出たら歩行者に道を返す。',all(ready,knows(P,'lift.plan')));
  step(committee,'haul.plan',wash,'荷札、待機線と二色の合図を声に出して合わせる','三人の読み合わせが終わった。アガサは一階廊下を回って下の荷受けへ。',accepted('haul.agree'),
    all(ready,agreement('haul.agree',[P,...committee])),[],25);
  local('haul.signal','下の荷受けにアガサが戻り、窓に青い札が出た。',low);clue('haul.signal',wash);clue('haul.signal',walk);
  journey(t,{id:'haul.detour',actors:[A],leader:A,points:[wash,garage,'L.hall1',low],choice:b('haul.plan'),guard:fact('haul.plan'),
    label:'待機札に沿って迂回し、荷受けへ戻る',finish:[set('haul.signal')]});
  const empty=all(...c.actors.map(a=>not(at(a.id,walk))));
  local('lane.closed','横断路は台車専用。裏通りから一階廊下へ回れる。',wash);clue('lane.closed',walk);clue('lane.closed',low);
  const staging=all(at(E,wash),at(A,low),at(R,wash),empty,fact('lane.far'),fact('lane.mark'),fact('wash.clear'),
    fact('haul.signal'),fact('haul.plan'),fact('lane.closed',false),fact('haul.passed',false));
  action('lane.close','横断路に誰もいないのを確かめ、仕切りを切り替える',[E],staging,[set('lane.closed')],18);
  rule(E,'lane.close',ca(here(wash),b('haul.signal'),cn(b('haul.passed')),cn(b('lane.closed'))),92);
  local('haul.passed','最後の車輪が横断路を出た。',low);clue('haul.passed',wash);

  step(E,'lane.open',wash,'仕切りを戻し、通行再開の時刻を札に記す','歩行者の道を元に戻した。',b('haul.passed'),
    all(empty,at(R,low),held('cartBody',actor(R)),fact('haul.passed'),fact('lane.closed')),
    [set('lane.closed',false),emit('life.C039',[E],wash)],18);
  clue('lane.open',low);
  travel(E,high,ca(b('lane.open'),cn(b('lift.received'))));
  const cartOK=all(held('paintBox',box('cartBody')),held('cartBody',actor(R)),at(E,wash),at(A,low),fact('lane.closed'),
    fact('haul.signal'),fact('lane.mark'),fact('lane.far'),fact('wash.clear'),fact('net.lift'),fact('haul.plan'),
    ...c.actors.filter(a=>a.id!==R).map(a=>not(at(a.id,walk))));
  c.resources.push('freight:lane','freight:car');
  for(const [from,to,last] of [[wash,walk,false],[walk,low,true]] as const){
    const id=last?'haul.exit':'haul.enter';
    const extra:ActionEffect[]=last?[set('haul.passed')]:[];
    const guard=all(at(R,from),cartOK,fact('haul.passed',false),fact('haul.halt',false),fact('haul.stopping',false),fact('haul.check',false));
    action(id,last?'最後の車輪が白線を抜けるまで台車を押す':'青い札を確かめ、台車を横断路へ押し出す',[R],guard,
      [{op:'move',actorId:R,to},...extra],48,{movement:{actorId:R,from,to},resources:['presence:'+R,'freight:lane'],
      ...brake(t,'haul','freight:lane')});
    rule(R,id,ca(here(from),b('lane.closed'),b('haul.signal'),cn(b('haul.halt')),cn(b('haul.stopping')),cn(b('haul.check'))),100);
  }
  controls(t,'haul',wash,all(fact('lane.closed'),fact('haul.passed',false)),cartOK);
}

// A red signal can arrive while the mover owns its working resources. The red
// signal is therefore independent of the abort/recovery transaction itself.
function brake(t:Tools,id:string,resource:string){
  const {set}=t;
  return {onAbort:[set(id+'.stopping')],recovery:{durationTicks:18,retainResources:[resource],
    onSuccess:[set(id+'.stopping',false),set(id+'.check')]}};
}
function controls(t:Tools,id:string,where:string,active:Condition,safe:Condition){
  const {local,clue,interaction,set,all,fact,any}=t;
  const title=id==='haul'?'台車':'荷台';
  local(id+'.halt',title+'の合図は赤。荷をその場に留める。',where);
  local(id+'.stopping',title+'の位置を確かめている。',where);
  local(id+'.check',title+'は停止した。合図をそろえて再開できる。',where);
  if(id==='haul')for(const key of ['halt','stopping','check'])clue(id+'.'+key,walk);
  interaction(id+'.red',title+'に赤い中止の合図を出す',{location:where},
    all(active,fact(id+'.halt',false),fact(id+'.check',false),fact(id+'.stopping',false)),[set(id+'.halt')],
    '赤い札を出した。今の区間を終えていなければ、その区間の手前で待つ。',1);
  // Stopping is the acknowledgement of red, not a reason to cancel the signal.
  const stop=t.c.actions.at(-1)!;
  stop.maintainGuard=stop.finishGuard=t.all(t.at(t.P,where),active);
  interaction(id+'.blue',title+'の現在地を確かめて青い合図に戻す',{location:where},
    all(active,safe,fact(id+'.stopping',false),any(fact(id+'.check'),fact(id+'.halt'))),
    [set(id+'.halt',false),set(id+'.check',false)],'最後に着いた場所から、同じ荷で再開する。',3);
}

function lift(t:Tools){
  const {all,not,actor,place,held,at,fact,set,transfer,emit,ca,cn,b,here,action,rule,
    local,clue,travel,interaction}=t;
  const {step}=marketActions(t);
  const cab=box('freightCab');
  step([A,R],'lift.loaded',low,'二人で木箱を台車から荷台へ載せ替える','画材は荷台に収まった。空の台車が脇で受領の返事を待つ。',
    ca(b('haul.passed'),b('lane.open')),all(fact('lane.open'),held('cartBody',actor(R)),held('paintBox',box('cartBody')),held('freightCab',place(low))),
    [transfer('paintBox',box('cartBody'),cab)],24);
  step(E,'lift.ready',high,'上の受取棚を空け、受け取りの青い札を出す','上の窓に青い札。受取人のエイダが到着した。',b('lane.open'),
    all(fact('lane.open'),held('paintReceipt',place(high))));
  clue('lift.ready',low);
  const base=all(at(A,low),at(E,high),fact('lane.open'),fact('lane.closed',false),fact('lift.ready'),fact('wash.clear'));
  const loaded=all(base,held('freightCab',place(low)),held('paintBox',cab),fact('lift.loaded'),fact('lift.up',false));
  controls(t,'lift',low,all(fact('lift.loaded'),fact('lift.up',false)),loaded);
  local('lift.up','画材の荷台が上に着いた。まだ受領票は白紙。',high);clue('lift.up',low);
  const drive=(from:string,to:string):ActionEffect=>({op:'convey',objectId:'freightCab',from,to});
  action('lift.raise','上の青い札を見届け、木箱だけを上へ運ぶ',[A],all(loaded,
    fact('lift.halt',false),fact('lift.stopping',false),fact('lift.check',false)),
    [drive(low,high),set('lift.up')],68,{resources:['freight:car','object:paintBox'],...brake(t,'lift','freight:car')});
  rule(A,'lift.raise',ca(here(low),b('lift.loaded'),b('lift.ready'),cn(b('lift.up')),cn(b('lift.halt')),cn(b('lift.check'))),110);
  step(E,'lift.received',high,'木箱を棚に移し、受領票に今日の印を押す','上の受取棚に画材一箱。受領票に朱い印がついた。',b('lift.up'),
    all(held('freightCab',place(high)),held('paintBox',cab),held('paintReceipt',place(high))),
    [transfer('paintBox',cab,place(high)),emit('freight.receipt',[E],high)],26);
  clue('lift.received',low);
  step(A,'lift.normal',low,'受領の返事を確かめ、空の荷台を通常位置に戻す','荷台は空で下に戻った。次の便を受け付けられる。',
    b('lift.received'),all(base,held('paintBox',place(high)),held('freightCab',place(high)),fact('lift.received')),
    [drive(high,low),emit('life.C037',[A],low)],36);
  travel(R,'cartBay',ca(b('lift.received'),cn(b('haul.park'))));
  step(R,'haul.park','cartBay','空の台車を白い枠へ入れ、腰を下ろす','白線にきっちり四輪。「一輪くらい、はみ出してもよかったかな」',
    b('lift.received'),all(fact('lift.received'),held('cartBody',actor(R)),held('paintBox',place(high)),not(held('gameNet',place('cartBay')))),
    [transfer('cartBody',actor(R),place('cartBay')),emit('life.C038',[R],'cartBay')],24);
  // A normal second shipment uses the free shelf and no longer needs a street cart.
  local('lift.paper','次便の画用紙が荷台に載った。',low);
  interaction('lift.sendPaper','次便の画用紙をアガサに頼む',{who:A},all(base,fact('lift.normal'),held('freightCab',place(low)),held('paperRoll',place(low))),
    [transfer('paperRoll',place(low),cab),set('lift.paper')],'「さっきの絵の具と一緒に使うんですって。紙のほうが重いのよ」',10);
  step(A,'lift.paperUp',low,'画用紙を上の受取棚へ送る','次便の荷台が上の階に着いた。',b('lift.paper'),all(base,held('paperRoll',cab),held('freightCab',place(low))),[drive(low,high)],40);
  clue('lift.paperUp',high);
  step(E,'lift.paperOut',high,'画材の隣へ画用紙を並べる','木箱の隣に大きな紙の筒が載った。',b('lift.paperUp'),
    all(held('freightCab',place(high)),held('paperRoll',cab)),[transfer('paperRoll',cab,place(high))]);
  clue('lift.paperOut',low);
  step(A,'lift.paperEnd',low,'次便の荷台を空で下へ戻す','二便目も済んだ。白線の台車は休んだまま。',b('lift.paperOut'),
    all(base,held('freightCab',place(high)),held('paperRoll',place(high))),[drive(high,low),emit('freight.next',[A],low)],35);
}
