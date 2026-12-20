import type {chapterTools} from './dinner.ts';
import type {ActionEffect, ChoiceGuard, Condition} from '../core/types.ts';
import {GILES} from './supplies-and-calibration.ts';
import {installDeliveries} from './market-deliveries.ts';

export type Tools = typeof chapterTools;
type Setup = Pick<Tools,'person'|'object'|'c'|'actor'|'place'>;
const HAZEL='C029', JACK='C035', NINA='C036', JUDE='C030', FANNY='C031';
const line='breadLine', counter='bakery', bench='marketBench', stall='pieStand', board='avenue.1';

export function registerMarket({person,object,c,actor,place}:Setup) {
  person(HAZEL,'ヘイゼル ライン',line,'順番を確保し、父の部屋へパンを届ける','列の二人分の目印を直している',['queue.old']);
  person(JACK,'ジャック ライン',line,'お母さんに列の番を返し、石けりに行く','つま先を白い輪から出さずに遊び場を見ている',['queue.promise']);
  person(NINA,'ニーナ コイン',bench,'自分で選んだパンをベンチで食べる','一斤の値段と財布の中身を比べている',['nina.budget']);
  person(JUDE,'ジュード パイ',stall,'鐘のあとも店を開け、パイを売る','屋台を少しずつずらしている',['pie.old']);
  person(FANNY,'ファニー サイン',board,'店主と時刻を確かめて、今日の札を掲げる','古い時刻を太い字でなぞっている',['pie.old']);
  person('C027','ウィニー ミル','mill','穀物を二人で量って受領し、粉をひき始める','足りないと言っては袋を戻す',['mill.short']);
  person('C048','マルサ グレイン','grain','約束した穀物を納め、受領票を持ち帰る','袋の口を何度も結び直している',['mill.knot']);
  person('C028','トム サック','drip','粉を濡らさず納め、借りた布があれば返す','雨だれを避けて粉袋を置き直している',['tom.worry']);
  person('C032','ヴィクター ケグ','drinks','樽をそれぞれの置場へ運び、裏口を空ける','樽の数を指で数えている',['keg.count']);
  person('C033','グレース フープ','barrels','樽の傷みを記録し、受付を閉める','修理の赤印がある樽を押し戻している',['keg.damage']);
  c.actors.find(a=>a.id===GILES)!.initialBeliefs.push(...['queue.policy','nina.price','pie.today'].map(propositionId=>
    ({propositionId,stance:'believe' as const,reason:'パン屋が決めた今日の売り方'})));
  for(const [who,id] of [['C027','mill.stock'],['C033','keg.sortedShelf'],[JUDE,'pie.counter'],[FANNY,'pie.board']] as const){
    c.services.push(id);
    c.actors.find(a=>a.id===who)!.postGoalContract.serviceIds.push(id);
  }
  // Every parcel and every payment is separate. The three free samples never draw on an order.
  for(const [id,name,owner,where] of [
    ['lineTicket','七番の引換札',GILES,counter],['lineStub','七番の半券',GILES,counter],
    ['fatherLoaf','ノアに届ける一斤',GILES,counter],['priceCard','切り売りの値札',GILES,counter],
    ['piePoster','今日の営業時間の下書き',FANNY,board],['grainSack','赤い糸で口を結んだ穀物袋','C048','grain'],
    ['grainReceipt','穀物一袋の受領票','C027','mill'],['flourOne','青紐の粉袋','C028','drip'],
    ['flourTwo','白紐の粉袋','C028','drip'],['greenKeg','緑印の返却樽','C032','drinks'],
    ['redKeg','修理印の返却樽','C032','drinks']
  ] as const)object(id,name,owner,place(where));
  for(const [id,name,owner] of [
    ['hazelCash','一斤分の銅貨四枚',HAZEL],['ninaCash','ニーナの銅貨一枚',NINA],
    ['pieCash','屋台で使える銅貨二枚','player'],['secondCash','おかわり用の銅貨二枚','player']
  ] as const)object(id,name,owner,actor(owner));
  for(const [id,name,owner,where,unit] of [
    ['ninaSlice','ニーナの厚切りパン',GILES,counter,'切れ'],
    ['applePie','りんごのパイ',JUDE,stall,'個'],['plumPie','すもものパイ',JUDE,stall,'個']
  ] as const){
    object(id,name,owner,place(where),1,true);
    c.objects.at(-1)!.unit=unit;
  }
}

// A completed step leaves local evidence. Other people must actually see it or hear about it.
export function marketActions(t:Tools) {
  const {P,prop,clue,local,at,yes,all,not,fact,set,b,ca,cn,here,action,rule,interaction,knows}=t;
  const either=(...conditions:ChoiceGuard[]):ChoiceGuard=>({op:'any',conditions});
  function step(who:string|string[],id:string,where:string,label:string,result:string,
                choice:ChoiceGuard,guard:Condition=yes,effects:ActionEffect[]=[],duration=18) {
    const actors=typeof who==='string'?[who]:who, leader=actors[0]!;
    local(id,result,where);
    action(id,label,actors,all(...actors.map(a=>at(a,where)),fact(id,false),guard),
      [...effects,set(id)],duration);
    rule(leader,id,ca(here(where),choice,cn(b(id))),90);
  }
  function inspect(id:string,where:string,label:string,result:string,guard:Condition=yes,duration=10) {
    prop(id,result);
    clue(id,where,[P]);
    interaction(id,label,{location:where},all(guard,fact(id,false)),[set(id)],result,duration);
  }
  function relay(id:string,who:string,pid:string,label:string,text:string,guard:Condition=yes) {
    interaction(id,label,{who},all(knows(P,pid),not(knows(who,pid)),guard),
      [{op:'inform',speakerId:P,recipientId:who,propositionId:pid}],text,2,true);
  }
  return {step,inspect,relay,either};
}

export function installMarket(t:Tools){
  installQueue(t);
  installStalls(t);
  installDeliveries(t,marketActions(t));
}

function installQueue(t:Tools) {
  const {P,prop,local,clue,at,fact,yes,all,any,not,knows,agreement,held,place,actor,transfer,set,emit,
    accepted,ca,cn,b,auto,talk,propose,interaction,travel,greetings}=t;
  const {step,relay,either}=marketActions(t);
  prop('queue.old','ヘイゼルは、列を離れると最後尾から並び直しだと思っている。',true);
  prop('queue.promise','ジャックは母さんとの「ここを動かない」という約束を守っている。',true);
  prop('queue.policy','今日のパン屋は番号札で取り置き。七番の札は引換用、半券は家族への控え。',true);
  prop('nina.budget','ニーナの手元には銅貨一枚。一斤は四枚と書いてある。',true);
  prop('nina.price','厚切り一切れなら銅貨一枚。パン屋で一切れから買える。',true);
  Object.assign(greetings,{
    [HAZEL]:'「あっ、そこ、もう一人います。……いえ、父は来ません。私が二人分並んでるの」',
    [JACK]:'「片足だけなら、動いたことにならないよね。……やっぱりやめとく」',
    [NINA]:'「一、二、三、四。何度数えたって、こっちは一枚だよねえ」'
  });
  talk('queue.askJack',JACK,'白い輪の中で片足立ちをしている訳を聞く',['queue.promise'],
    '「母さんが、ここ動いちゃだめだって。向こうで石けり、もう二回戦だよ」',fact('queue.released',false));
  talk('queue.askHazel',HAZEL,'二人分の場所が要るのか聞く',['queue.old'],
    '「去年、父の様子を見に行ったら最後尾に戻されたの。今日は同じ失敗をしたくなくて」',fact('queue.ticket',false));
  talk('queue.askGiles',GILES,'列を離れたら、また並び直し？',['queue.policy'],
    '「去年の祭りの話だね。今日は七番まで空いてるよ。札は店先で、半券は家族に見せておくれ」');
  relay('queue.tell',HAZEL,'queue.policy','七番の札で取り置きができると伝える',
    '「それならあの子を遊びにやれるわ。……私、動いちゃ駄目って念を押しちゃったの」');
  for(const [who,id,label] of [[JACK,'queue.balance','白い輪の中で、片足ずつ石けりのまねをする'],
    [HAZEL,'queue.guard','靴先で消えかけた二つの輪をなぞる'],[NINA,'nina.count','銅貨を指で返し、一斤四枚の札を見上げる']] as const){
    const stop=who===JACK?b('queue.released'):who===HAZEL?either(accepted('queue.mother'),accepted('queue.courier')):b('nina.price');
    // Balancing on one foot never occupies Jack's hands. The stub must be
    // available through the whole idle animation, including immediately after load.
    auto(who,id,label,who===NINA?bench:line,cn(stop),who===JACK?fact('queue.released',false):yes,
      [],42,2,{concurrent:who===JACK});
  }
  const getting=either(accepted('queue.mother'),accepted('queue.courier'));
  for(const [mode,label,terms] of [
    ['mother','七番を取ったら、ジャックを迎えに行ってもらう','母が七番の札を持って列へ戻り、自分で息子に声をかける。'],
    ['courier','七番の半券と伝言を届けると申し出る','パン屋で母から半券を預かる。白い輪で待つジャックに見せて「もう遊んでいい」と伝える。']
  ] as const){
    propose('queue.'+mode,label,[HAZEL],{who:HAZEL},terms,all(at(HAZEL,line),knows(HAZEL,'queue.policy'),
      ...['mother','courier'].map(m=>not({op:'offered',actorId:HAZEL,agreementId:'queue.'+m,version:1}))));
  }
  travel(HAZEL,counter,ca(getting,cn(b('queue.ticket'))));
  const ticket=held('lineTicket',actor(HAZEL));
  step(HAZEL,'queue.ticket',counter,'七番の引換札と半券を取る','ヘイゼルが七番を取った。半券の裏には「もう遊んでいいよ。母さん」。',
    getting,all(any(agreement('queue.mother',[P,HAZEL]),agreement('queue.courier',[P,HAZEL])),
      held('lineTicket',place(counter)),held('lineStub',place(counter))),
    ['lineTicket','lineStub'].map(id=>transfer(id,place(counter),actor(HAZEL))));
  local('queue.released','母の言葉がジャックに届いた。もう、白い輪の中にいなくていい。',line);
  travel(HAZEL,line,ca(accepted('queue.mother'),b('queue.ticket'),cn(b('queue.released'))));
  step([HAZEL,JACK],'queue.met',line,'半券を見せて「もう遊んでいいよ」と迎えに来る',
    'ヘイゼルが列の番を引き取った。',ca(accepted('queue.mother'),b('queue.ticket')),
    all(ticket,at(JACK,line),held('lineStub',actor(HAZEL)),fact('queue.released',false)),
    [transfer('lineStub',actor(HAZEL),actor(JACK)),set('queue.released')]);
  local('queue.trusted','ヘイゼルから、七番の半券とジャックへの伝言を預かった。',counter);
  interaction('queue.takeStub','「もう遊んでいいよ」と書いた七番の半券を預かる',{who:HAZEL},
    all(at(P,counter),agreement('queue.courier',[P,HAZEL]),ticket,held('lineStub',actor(HAZEL))),
    [transfer('lineStub',actor(HAZEL),actor(P)),set('queue.trusted')],
    '「七の字に横棒を一本。うちではこう書くの。これならあの子にもわかるわ」');
  interaction('queue.showStub','七番の半券を見せ、母さんの言葉を伝える',{who:JACK},
    all(at(P,line),knows(P,'queue.trusted'),held('lineStub',actor(P)),fact('queue.released',false)),
    [transfer('lineStub',actor(P),actor(JACK)),set('queue.released')],
    '「横棒の七だ。母さんの字！　……ねえ、この輪、もう消してもいい？」');
  travel(JACK,'hopscotch',b('queue.released'));
  step(JACK,'queue.play','hopscotch','チョークで七を書き、片足で跳び込む','石けりの七に、横棒が一本足された。',
    b('queue.released'),held('lineStub',actor(JACK)),[emit('life.C035',[JACK],'hopscotch')]);
  travel(HAZEL,counter,ca(b('queue.met'),cn(b('queue.paid'))));
  step([HAZEL,GILES],'queue.paid',counter,'七番と銅貨四枚を渡し、一斤を受け取る','七番のパンを紙に包み、ヘイゼルが代金を払った。',
    ca(either(b('queue.met'),b('queue.trusted')),b('bread.baked')),all(ticket,fact('bread.baked'),held('hazelCash',actor(HAZEL)),held('fatherLoaf',place(counter))),
    [transfer('lineTicket',actor(HAZEL),place(counter)),transfer('hazelCash',actor(HAZEL),actor(GILES)),transfer('fatherLoaf',place(counter),actor(HAZEL))]);
  travel(HAZEL,'martha',b('queue.paid'),60);
  step(HAZEL,'queue.home','martha','包み紙を鳴らさないよう、父の棚へパンを置く',
    'ノアの棚にパンが一斤。「お父さん、起きたら端っこを私に残してね」。',b('queue.paid'),held('fatherLoaf',actor(HAZEL)),
    [transfer('fatherLoaf',actor(HAZEL),place('martha')),emit('life.C029',[HAZEL],'martha')]);

  talk('nina.ask',NINA,'手の中の小銭のことを聞く',['nina.budget'],
    '「端っこの、耳の分厚いところが好きなの。一斤もいらないんだけどね」',fact('nina.paid',false));
  talk('nina.askPrice',GILES,'耳のついた一切れだけでも買える？',['nina.price'],
    '「一切れ一枚。そうか、表には一斤の値段しか書いてないな。小さい札も持っていくかい？」');
  relay('nina.tell',NINA,'nina.price','厚切りなら銅貨一枚で買えると伝える','「一枚！　じゃあ端っこがいい。両端は欲張りかしら」');
  interaction('nina.takeCard','切り売りの値札を預かる',{location:counter},all(knows(P,'nina.price'),held('priceCard',place(counter))),
    [transfer('priceCard',place(counter),actor(P))],'「厚切り一切れ　銅貨一枚」。ベンチの前の値札掛けにちょうど合いそうだ。');
  interaction('nina.post','一斤の値段の隣に、一切れの値札を掛ける',{location:bench},held('priceCard',actor(P)),
    [transfer('priceCard',actor(P),place(bench))],'一斤は四枚、厚切りは一枚。座ったままでも両方の値段が読める。');
  clue('nina.price',bench,undefined,held('priceCard',place(bench)));
  step(NINA,'nina.choice',bench,'銅貨を握り、耳のついた一切れに決める','ニーナは耳のある一切れを選んだ。',b('nina.price'),held('ninaCash',actor(NINA)));
  travel(NINA,counter,ca(b('nina.choice'),cn(b('nina.paid'))));
  step([NINA,GILES],'nina.paid',counter,'一枚を払い、耳のついた一切れを選び取る','ニーナが自分の銅貨で厚切りを買った。',
    ca(b('nina.choice'),b('bread.baked')),all(fact('bread.baked'),held('ninaCash',actor(NINA)),held('ninaSlice',place(counter))),
    [transfer('ninaCash',actor(NINA),actor(GILES)),transfer('ninaSlice',place(counter),actor(NINA))]);
  travel(NINA,bench,b('nina.paid'),60);
  step(NINA,'nina.eat',bench,'腰を下ろし、最後に残した耳をかじる','ニーナが最後のひとかけを食べた。膝に残ったのはパンくずだけ。',b('nina.paid'),
    held('ninaSlice',actor(NINA)),[{op:'consume',objectId:'ninaSlice',unit:'切れ',quantity:1},emit('life.C036',[NINA],bench)],34);
  // The other customer's account also closes the first bake. Seeing crumbs alone isn't a review.
  prop('nina.verdict','ニーナの伝言。「耳を残しておいて正解。最後まで、ぱりんって鳴ったよ」',false,fact('nina.eat'));
  clue('nina.verdict',bench,[NINA],fact('nina.eat'));
  talk('nina.review',NINA,'最後に残した耳の感想を聞く',['nina.verdict'],
    '「パン屋さんに言っといて。耳を残しておいて正解。最後まで、ぱりんって鳴ったよ」');
  relay('nina.report',GILES,'nina.verdict','ニーナが最後まで耳を楽しんだと伝える',
    '「あの端っこをかい。……よし、もう配合のメモはしまっていいな」',fact('bread.finished',false));
  auto(GILES,'bread.customer','ニーナの感想を聞いて初釜の記録を閉じる',counter,
    ca(b('nina.verdict'),cn(b('bread.finished'))),all(fact('bread.finished',false),fact('nina.eat'),fact('bread.baked')),
    [set('bread.finished'),emit('life.C026',[GILES],counter)],16,95);
}

function installStalls(t:Tools) {
  const {P,prop,clue,at,fact,all,any,yes,not,held,place,actor,transfer,emit,knows,b,ca,cn,
    auto,talk,propose,interaction,travel,greetings,accepted,agreement,set,local}=t;
  const {step,relay,either,inspect}=marketActions(t);
  Object.assign(greetings,{
    [JUDE]:'「開店前に一歩こっち、閉店前に一歩あっち。で、今日も車輪の跡が二本だけ」',
    [FANNY]:'「四時まで、の『ま』が細いのかしら。さっきからみんな、四時を過ぎてから来るのよ」'
  });
  prop('pie.old','工事中の古い看板には「午後四時まで」。パイ屋は鐘が鳴ると店を畳んでしまう。',true);
  prop('pie.today','パン屋は四時の鐘のあとも、最後の取り置き客まで店を開ける。',true);
  talk('pie.ask',JUDE,'車輪の跡を指して、いつ店を畳むのか聞く',['pie.old'],
    '「パン屋と一緒に四時まで。そこからがいい匂いなのに、だってあの札にそう書いてあるだろ？」',fact('pie.open',false));
  talk('pie.sign',FANNY,'看板の小さな日付を読んでもらう',['pie.old'],
    '「……工事期間中？　あら、この角、ずっと画鋲の下だったわ」',fact('pie.posted',false));
  talk('pie.hours',GILES,'四時で店を閉めるのか確かめる',['pie.today'],
    '「四時までだったのは工事の間だけ。最後の取り置きのお客さんが来るまで開けるよ」');
  relay('pie.correct',FANNY,'pie.today','四時を過ぎても取り置きの客が来ると伝える','「書き直すわ。閉める時刻は決めつけずに、店主に下書きを見せてくる」');
  auto(FANNY,'pie.paint','「四時まで」の字をもうひと回り太くする',board,cn(b('pie.today')),yes,[],58,2);
  step(FANNY,'pie.draft',board,'工事日付の上に「本日の予定」と下書きする','ファニーが店主に見せる下書きを持った。',b('pie.today'),
    held('piePoster',place(board)),[transfer('piePoster',place(board),actor(FANNY))]);
  travel(FANNY,counter,ca(b('pie.draft'),cn(b('pie.approved'))));
  // Observe who's actually at the shop instead of trying the joint action while the baker is away.
  local('pie.waiting','ファニーが下書きを持って店先に来た。',counter,false,all(at(FANNY,counter),held('piePoster',actor(FANNY))));
  step([GILES,FANNY],'pie.approved',counter,'店主と「最後の取り置きまで」の一行を読み合わせる',
    'ジャイルズが、閉店を四時としない今日の札を確認した。',b('pie.waiting'),held('piePoster',actor(FANNY)));
  travel(FANNY,board,ca(b('pie.approved'),cn(b('pie.posted'))));
  step(FANNY,'pie.posted',board,'小さな日付を隠さず、今日の札を留める',
    '本日の予定　四時の鐘のあとも、最後の取り置きのお客さままで。',b('pie.approved'),
    held('piePoster',actor(FANNY)),[transfer('piePoster',actor(FANNY),place(board)),emit('life.C031',[FANNY],board)]);
  clue('pie.today',board,undefined,fact('pie.posted'));
  travel(FANNY,'shopOffice',b('pie.posted'),50);
  inspect('pie.traffic',line,'四時の鐘のあと、列に残った人を見る',
    '四時の鐘はもう鳴った。白い輪にはまだ買い物の客がいる。',any(at(HAZEL,line),at(JACK,line)),20);
  relay('pie.report',JUDE,'pie.traffic','鐘のあとにも列で待っている人を見たと伝える',
    '「車輪のほうが先にくたびれるわけだ。今日はここで、鐘のあとも店を開けよう」',fact('pie.open',false));
  propose('pie.read','市場通りの新しい営業時間を見に行ってもらう',[JUDE],{who:JUDE},
    'ジュードが市場通りの掲示を読んで、今日の店じまいを決める。',
    all(knows(P,'pie.posted'),fact('pie.open',false),not(knows(JUDE,'pie.traffic'))));
  const ready=either(b('pie.traffic'),b('pie.posted'));
  auto(JUDE,'pie.shift','屋台を一歩ずらして車輪を止める',stall,ca(cn(ready),cn(accepted('pie.read'))),yes,[],55,2);
  travel(JUDE,board,ca(accepted('pie.read'),cn(ready)));
  travel(JUDE,stall,ready);
  step(JUDE,'pie.open',stall,'屋根を張り直し、鐘のあとの客に声をかける','赤い屋根の下で、ジュードが二つのパイを並べた。',ready,
    any(knows(JUDE,'pie.traffic'),all(agreement('pie.read',[P,JUDE]),knows(JUDE,'pie.posted'))));
  local('pie.sold','ジュードがパイを手渡し、客から銅貨二枚を受け取った。',stall);
  for(const [id,fruit] of [['applePie','りんご'],['plumPie','すもも']] as const){
    for(const repeat of [false,true]){
      const cash=repeat?'secondCash':'pieCash';
      interaction((repeat?'pie.again.':'pie.buy.')+id,fruit+'のパイを銅貨二枚で買う',{who:JUDE},
        all(at(P,stall),fact('pie.open'),fact('pie.sold',repeat),held(id,place(stall)),held(cash,actor(P))),
        [transfer(cash,actor(P),actor(JUDE)),transfer(id,place(stall),actor(P)),
          ...(repeat?[]:[set('pie.sold'),emit('life.C030',[JUDE,P],stall)])],
        '「'+fruit+'のほうね。底がまだ温かいよ、紙ごと持って」　市場のベンチで食べられる。',10);
    }
    interaction('pie.eat.'+id,fruit+'のパイを広げて食べる',{location:bench},held(id,actor(P)),
      [{op:'consume',objectId:id,quantity:1,unit:'個'}],id==='applePie'?'薄切りのりんごが何層にも重なっている。紙の端までシナモンの匂いがした。':'かじった途端、すももの赤い汁が紙に丸い染みを作った。');
  }
}
