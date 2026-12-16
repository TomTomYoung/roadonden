import type {chapterTools} from './dinner.ts';
import {marketActions} from './market.ts';
import {installFreight} from './yard-freight.ts';
import {ELSIE} from './supplies-and-calibration.ts';

type Tools=typeof chapterTools;
const NET='C042', JUNE='C043', DAN='C047', LEO='C008', RUFUS='C038';
export function registerYard({person,object,c,actor,place}:Pick<Tools,'person'|'object'|'c'|'actor'|'place'>){
  person(NET,'ウォルター ネット','cartBay','網を乾かし、破れを繕って用具箱に戻す','白線に沿って遊びの網を張り直す',['net.fear']);
  person(JUNE,'ジューン ボート','N.roof','自分の舟を浮きへ着けて回収する','舟を流れに逆らって何度も押す',['boat.wrong']);
  person(DAN,'ダニエル スキフ','washBoots','船の漏れを直して浮かべ、借りた長靴を返す','濡れた長靴をさかさにしている',['skiff.secret']);
  person('C037','アガサ ロック','freightLow','上の受渡しを確認し、荷台を通常位置に戻す','空の荷台を前に合図を待つ',['lift.plan']);
  person(RUFUS,'ルーファス バージ','cartGarage','画材を届け、空の台車を白線に収めて休む','台車の車輪を白い枠の幅に合わせる',['net.wheels']);
  person('C039','エイダ ブリッジ','cartWash','荷を通し、歩行者の道を元に戻す','途切れない足音を数える',['lane.duty']);
  person('C040','マーティン レイン','cross.2','牽引車を整備庫に戻して手入れする','荷車の向こうを見ようと背伸びする',['tow.taut']);
  person('C041','エディス リング','cartWash','指輪を取り戻して桶を片付ける','桶に水を足して底をのぞきこむ',['wash.lost']);
  person('C046','クララ コード','freightWalk','最後の歩行者を通し、誘導帯を返して記録室へ行く','いつまでも最後の一人を待つ',['lane.last']);
  for(const [id,name,owner,where] of [
    ['gameNet','赤い縁の球技ネット',NET,'cartBay'],['patchMat','縞の敷物',NET,'netMat'],['netBox','中庭の用具箱',NET,'netDry'],
    ['paperBoat','赤い帆の小舟',JUNE,'N.roof'],['toyBuoy','黄色い浮き',JUNE,'N.roof'],
    ['blueSkiff','青い模型船',DAN,'modelBoat'],['wetBoots','借りた緑の長靴',LEO,'washBoots'],['bootSlip','長靴の返却票',LEO,'shoe'],
    ['towMotor','小型の牽引車','C040','cross.2'],['washTub','青い洗い桶','C041','cartWash'],
    ['laneStand','縞の待機札','C039','cartWash'],['cartBody','四輪の台車',RUFUS,'cartGarage'],
    ['paintReceipt','画材の受領票','C039','freightHigh'],['freightCab','画材を運ぶ荷台','C037','freightLow'],
    ['paperRoll','次便の画用紙','C037','freightLow']
  ] as const)object(id,name,owner,place(where));
  object('fareCard','赤い帆の紙片','C039',{kind:'object',id:'paperRoll'});
  object('ring','内側に小さな舟を彫った指輪','C041',{kind:'object',id:'washTub'});
  object('laneBelt','借りた誘導帯','C039',actor('C046'));
  object('paintBox','画材の木箱',RUFUS,{kind:'object',id:'cartBody'});
  const cab=c.objects.find(o=>o.id==='freightCab')!;
  cab.portable=false;cab.terminals=['freightLow','freightHigh'];
  for(const [id,service] of [['C037','freight.next'],['C039','lane.pedestrians'],[NET,'net.box'],[JUNE,'boat.race']] as const){
    c.services.push(service);c.actors.find(a=>a.id===id)!.postGoalContract.serviceIds.push(service);
  }
}
export function installYard(t:Tools){
  installNet(t);installBoats(t);installFreight(t);installFare(t);
}
function installNet(t:Tools){
  const {P,prop,clue,local,talk,auto,b,ca,cn,accepted,agreement,all,not,fact,knows,propose,travel,
    actor,place,held,transfer,set,emit,greetings}=t;
  const {step,inspect,relay}=marketActions(t);
  greetings[NET]='「片っぽ持ってくれ。……いや、やっぱりいい。持ってっちまうんだろ」';
  prop('net.fear','ウォルターは配送係が球技ネットを持っていくと思い込んでいる。',true);
  prop('net.wheels','配送係が借りたいのは、四つの車輪が収まる白線の内側だけ。',true);
  talk('net.ask',NET,'赤い縁を引き寄せるわけを聞く',['net.fear'],
    '「子どもが十人で引っ張って、破れたのはたったひと目だ。明日までに直すって約束したんだよ」',fact('net.lift',false));
  talk('net.askDriver',RUFUS,'白線のどこを使いたいのか聞く',['net.wheels'],
    '「四輪ぶんの場所を借りたいんです。あの網は息子も明日、使うんでね」');
  inspect('net.tracks','cartBay','四隅の黒い跡を指でなぞる',
    '車輪の幅にぴったり合う。駐車の札には「網はご自由に。枠は空けて」とある。');
  for(const [id,pid,text] of [['driver','net.wheels','ルーファスも明日の試合を楽しみにしていると伝える'],
    ['marks','net.tracks','白い枠と四つの車輪の跡を見せる']] as const){
    relay('net.tell.'+id,NET,pid,text,'「枠だけか！　だったら、破れ目の下に何か敷いてくれ。砂を噛ませたくないんだ」',fact('net.lift',false));
  }
  inspect('net.mat','netMat','木陰に縞の敷物を広げ、角を押さえる','敷物の幅は、網を二つ折りにするとちょうどぴったり。',held('patchMat',place('netMat')));
  relay('net.tellMat',NET,'net.mat','木陰の繕い台に敷物を広げたと伝える','「半分ずつならあそこでも直せるな。よし、赤い縁を目印にしよう」');
  propose('net.move','木陰へ移して、半分ずつ繕うことを相談する',[NET],{who:NET},
    '白い枠から網を外し、敷物で乾かして繕う。二本の物干し竿も使えるようになる。',
    all(knows(NET,'net.mat'),t.any(knows(NET,'net.wheels'),knows(NET,'net.tracks'))));
  auto(NET,'net.pull','赤い縁を膝元まで引き寄せる','cartBay',cn(accepted('net.move')),fact('net.lift',false),[],55,1,{concurrent:true});
  step(NET,'net.lift','cartBay','支柱を外し、網を腕に巻き取る','四つの車輪の跡が全部見えた。隣の竿も使える。',
    accepted('net.move'),all(agreement('net.move',[P,NET]),held('gameNet',place('cartBay'))),[transfer('gameNet',place('cartBay'),actor(NET))],22);
  clue('net.lift','broadDry');
  travel(NET,'netMat',ca(b('net.lift'),cn(b('net.roll'))));
  step(NET,'net.air','netMat','敷物に網を広げ、風が通るよう裏返す','赤い縁まで乾いた。破れたひと目はまだ開いている。',
    b('net.lift'),all(fact('net.mat'),held('gameNet',actor(NET))),[transfer('gameNet',actor(NET),place('netMat'))],70);
  step(NET,'net.mend','netMat','破れたひと目を黄色い糸で繕う','赤い縁に黄色いひと目。今度は球が抜けない。',b('net.air'),
    all(fact('net.air'),held('gameNet',place('netMat'))),[],55);
  step(NET,'net.roll','netMat','黄色いひと目を外にして巻く','網を抱え、用具箱へ向かった。',b('net.mend'),fact('net.mend'),
    [transfer('gameNet',place('netMat'),actor(NET))]);
  travel(NET,'netDry',ca(b('net.roll'),cn(b('net.away'))));
  step(NET,'net.away','netDry','用具箱へ網を戻し、明日の当番札を差す','「明日は黄色いひと目を狙ってごらん。そこが一番丈夫だ」',
    b('net.roll'),all(fact('net.mend'),held('netBox',place('netDry'))),
    [transfer('gameNet',actor(NET),{kind:'object',id:'netBox'}),emit('life.C042',[NET],'netDry')]);
  talk('net.tomorrow',NET,'用具箱の黄色い糸の話を聞く',['net.away'],'「息子と向こうのせがれ、あの目を挟んで敵同士だ。明日はどっちを応援するかな」');
  // Elsie chooses before collection. The old one-bundle path stays independent of the yard.
  relay('net.tellElsie',ELSIE,'net.lift','白線の横の竿が二本とも空いたと伝える','「なら、今日は二つ並べて干せそうね。パン屋さんにも通りを見てもらいましょう」',fact('elsie.collected',false));
  const wide='heat.wide';
  propose(wide,'パン屋と確かめ、二束を並べて干すことを相談する',[ELSIE],{who:ELSIE},
    '同じ排気口を二人で確認し、物干しに二束を並べて風を通す。',all(knows(ELSIE,'net.lift'),knows(ELSIE,'heat.traced'),fact('net.lift'),
      fact('elsie.collected',false),not(agreement('heat.elsie',[P,ELSIE]))));
  local('elsie.pair','二本の竿に寝具を一束ずつ掛けた。','broadDry');
  travel(ELSIE,'broadDry',ca(accepted(wide),b('elsie.collected'),cn(b('elsie.B.taken'))),98);
  const pair=(where:ReturnType<typeof place>)=>all(held('beddingA',where),held('beddingB',where));
  const movePair=(from:ReturnType<typeof place>,to:ReturnType<typeof place>)=>['beddingA','beddingB'].map(id=>transfer(id,from,to));
  const yard=place('broadDry'),arms=actor(ELSIE);
  for(const key of ['A','B'])for(const stage of ['hung','dry','taken'])clue('elsie.'+key+'.'+stage,'broadDry');
  auto(ELSIE,'elsie.pair.hang','広い物干しに二束を並べて掛ける','broadDry',ca(accepted(wide),b('elsie.collected'),cn(b('elsie.pair'))),
    all(pair(arms),fact('net.lift'),fact('elsie.pair',false)),[...movePair(arms,yard),set('elsie.pair'),set('elsie.A.hung'),set('elsie.B.hung')],24,110);
  auto(ELSIE,'elsie.pair.dry','両端を裏返し、二束の内側に風を通す','broadDry',ca(b('elsie.pair'),cn(b('elsie.B.dry'))),
    all(pair(yard),fact('heat.clear'),fact('elsie.B.dry',false)),[set('elsie.A.dry'),set('elsie.B.dry')],70,110);
  auto(ELSIE,'elsie.pair.take','二束を竿から外し、籠に収める','broadDry',ca(b('elsie.B.dry'),cn(b('elsie.B.taken'))),
    all(pair(yard),fact('elsie.A.dry'),fact('elsie.B.dry')),[...movePair(yard,arms),set('elsie.A.taken'),set('elsie.B.taken')],18,110);
}

function installBoats(t:Tools){
  const {P,all,any,not,prop,clue,at,held,place,actor,b,ca,cn,fact,set,transfer,emit,talk,auto,
    knows,interaction,accepted,agreement,propose,travel,greetings}=t;
  const {step,inspect,relay,either}=marketActions(t);
  const roof='N.roof',bench='modelBoat';
  greetings[JUNE]='「あのね。この舟、わたしのこと大好きなの。どんなに押しても、こっちに帰ってくる」';
  prop('boat.wrong','ジューンは舟を強く押せば、向こうの浮きまで行くと思っている。',true);
  talk('boat.ask',JUNE,'何度も戻ってくる赤い帆について聞く',['boat.wrong'],
    '「向こうにお客さんがいるの。ほら、黄色い丸の上。小っちゃいからよく見て」',fact('boat.arrived',false));
  inspect('boat.leaf',roof,'黄色い落ち葉を、舟の横にそっと置く',
    '落ち葉は右の縁を回り、赤い帆より先にこちらへ帰ってきた。左の角からは浮きへ流れている。',knows(P,'boat.wrong'),20);
  relay('boat.tell',JUNE,'boat.leaf','落ち葉が通った道を指でなぞってみせる',
    '「左から出ると、あっちに行くのか。……お客さんのほうに引っ越してもらっても、いい？」');
  for(const [key,label,terms,other] of [
    ['launch','左の角から舟を出してみる','浮きは今のまま。ジューンが左の角に舟を持っていく。','buoy'],
    ['buoy','帰りの流れに浮きを移してみる','いつもの岸から出す。ジューンが帰り道に浮きを移す。','launch']
  ] as const){
    propose('boat.'+key,label,[JUNE],{who:JUNE},terms,all(knows(JUNE,'boat.leaf'),not(agreement('boat.'+other,[P,JUNE])),fact('boat.sailing',false)));
    step(JUNE,'boat.set.'+key,roof,key==='launch'?'左の角にしゃがみ、帆を正す':'黄色い浮きを帰りの流れへ置き直す',
      key==='launch'?'赤い帆は左の角。黄色い浮きはいつもの岸。':'赤い帆はいつもの岸。黄色い浮きは葉っぱの帰り道。',
      accepted('boat.'+key),all(held('paperBoat',place(roof)),held('toyBuoy',place(roof)),fact('boat.set.'+other,false)),[],16);
  }
  auto(JUNE,'boat.retry','舟を押し、戻ってきた帆をそっと受け止める',roof,cn(b('boat.leaf')),fact('boat.sailing',false),[],48,1,{concurrent:true});
  step(JUNE,'boat.sailing',roof,'舷をつまんだ指を静かにひらく','赤い帆が風をはらむ。今度は押さなかった。',
    either(b('boat.set.buoy'),b('boat.set.launch')),any(fact('boat.set.buoy'),fact('boat.set.launch')),[],12);
  step(JUNE,'boat.arrived',roof,'水面に頬を寄せ、帆が浮きに触れるのを待つ','コツン。舟の先が浮きに触れた。待っていたお客さんは、黒いアリだった。',
    b('boat.sailing'),all(held('paperBoat',place(roof)),held('toyBuoy',place(roof))),[emit('boat.docked',[JUNE],roof)],52);
  step(JUNE,'boat.home',roof,'舟をすくい、アリを鉢の土へ降ろす','「お客さん、帰りは歩いていくって」',
    b('boat.arrived'),fact('boat.arrived'),[transfer('paperBoat',place(roof),actor(JUNE)),emit('life.C043',[JUNE],roof)],24);
  talk('boat.ant',JUNE,'小さなお客さんの運賃を聞く',['boat.home'],'「パンくずひとつ。……持って帰っちゃったけど」');
  interaction('boat.again','ジューンともう一度、葉っぱと舟の競走をする',{who:JUNE},
    all(fact('boat.home'),held('paperBoat',actor(JUNE))),[emit('boat.race',[P,JUNE],roof)],'葉っぱが先着。ジューンは舟をすくい上げ、次の葉っぱを探している。',40);

  greetings[DAN]='「長靴の中って、どうやって拭くんですか。いや、べつに、濡らしたわけじゃ……」';
  prop('skiff.secret','ダニエルの長靴の中は水浸し。自作の青い船からも水が漏れる。',true);
  talk('skiff.ask',DAN,'長靴を逆さにしているわけを聞く',['skiff.secret'],
    '「船の底から水が出て、慌てて靴の中にあけちゃった。レオさんに何て言おう」',fact('skiff.ready',false));
  prop('skiff.box','レオは、長靴をすすいで水を切り、返却箱へ入れる方法を認めている。');
  clue('skiff.box','shoe');
  interaction('skiff.leo','長靴を濡らした事情を伝え、返し方を聞く',{who:LEO},
    all(at(LEO,'shoe'),fact('leo.closed',false),knows(P,'skiff.secret'),fact('skiff.box',false)),[set('skiff.box'),...([LEO,P].map(who=>({op:'observe' as const,actorIds:[who],locationId:'shoe',propositionId:'skiff.box',sourceId:'bootSlip'})))],
    '「水仕事に貸したんだもの。洗って逆さにして、最後に返却箱へ。あの子にはそう言っといて」',5);
  // The shopkeeper may already be dancing upstairs. The written return policy survives closing.
  interaction('skiff.slip','返却箱の横の長靴の返却票を読む',{location:'shoe'},all(held('bootSlip',place('shoe')),knows(P,'skiff.secret'),fact('skiff.box',false)),
    [set('skiff.box')],'レオの字で「水を切った長靴もここへ。乾くまで待たなくていい」とある。');
  relay('skiff.tell',DAN,'skiff.box','水を切った長靴は返却箱でいいと伝える','「怒られないの？　じゃあ、今度は船のほうもちゃんと直すよ」');
  propose('skiff.try','青い模型船を試験台で調べ、屋上で浮かべる',[DAN],{who:DAN},
    '靴を洗って持ち、試験台で漏れを探す。直した船を屋上で試し、店先に長靴を返す。',knows(DAN,'skiff.box'));
  step(DAN,'skiff.ready','washBoots','長靴をすすぎ、水を切って持つ','長靴の中から最後の一滴が落ちた。',accepted('skiff.try'),held('wetBoots',place('washBoots')),
    [transfer('wetBoots',place('washBoots'),actor(DAN))],28);
  travel(DAN,bench,ca(b('skiff.ready'),cn(b('skiff.patch'))));
  step(DAN,'skiff.leak',bench,'浅い試験槽で船底の泡を探す','船首のすぐ後ろに、小さな泡が三つ。',b('skiff.ready'),held('blueSkiff',place(bench)),[],26);
  step(DAN,'skiff.patch',bench,'継ぎ目を直し、模型船を両手で持つ','船首を繕い、屋上の水遊び場へ向かった。',b('skiff.leak'),fact('skiff.leak'),
    [transfer('blueSkiff',place(bench),actor(DAN))],25);
  travel(DAN,roof,ca(b('skiff.patch'),cn(b('skiff.float'))));
  step(DAN,'skiff.float',roof,'青い船を隣のトレーに浮かべて泡を数える','十まで数えても、泡は一つも上がらなかった。',b('skiff.patch'),
    all(fact('skiff.patch'),held('blueSkiff',actor(DAN))),[transfer('blueSkiff',actor(DAN),place(roof))],48);
  travel(DAN,'shoe',ca(b('skiff.float'),cn(b('skiff.return'))));
  step(DAN,'skiff.return','shoe','返却箱に長靴を立て、左右を確かめる','長靴が二本。中には一枚の「ありがとう」。',b('skiff.float'),
    all(fact('skiff.box'),fact('skiff.float'),held('wetBoots',actor(DAN))),[transfer('wetBoots',actor(DAN),place('shoe')),emit('life.C047',[DAN],'shoe')]);
}

// A keepsake is optional and only uses the margin of the second shipment.
// It cannot advance a resident goal or consume a ticket from the market.
function installFare(t:Tools){
  const {P,local,prop,held,place,actor,all,at,fact,set,knows,transfer,emit,interaction,b}=t;
  const high='freightHigh',roof='N.roof';
  const {step}=marketActions(t);
  local('fare.margin','画材の木箱と画用紙がそろった。余白に赤い帆をひとつ刷ってもらった。',high);
  interaction('fare.paper','エイダに画用紙の端を一枚分けてもらう',{who:'C039'},
    all(at(P,high),fact('lift.paperOut'),held('paintBox',place(high)),held('paperRoll',place(high)),held('fareCard',{kind:'object',id:'paperRoll'})),
    [transfer('fareCard',{kind:'object',id:'paperRoll'},actor(P)),set('fare.margin')],
    '「赤はもう開けちゃったからね」エイダが端紙に三角の帆をひとつ刷ってくれた。',16);
  local('fare.asked','指輪の小舟のことを話し、赤い帆のある端紙をジューンに渡した。',roof);
  interaction('fare.story','指輪の小舟の話をして、赤い帆の紙を渡す',{who:JUNE},
    all(held('fareCard',actor(P)),knows(P,'wash.done'),fact('boat.home'),fact('fare.margin'),fact('fare.asked',false)),
    [transfer('fareCard',actor(P),actor(JUNE)),set('fare.asked')],
    '「指輪の内側に入るくらい小さな舟なら、あのお客さんにもぴったりだね」');
  step(JUNE,'fare.draw',roof,'赤い帆の下に小さな舟を描き、隅に穴をあける','舟の上に黒い点が三つ。虫めがねで見たら、足もちゃんと六本あった。',
    b('fare.asked'),held('fareCard',actor(JUNE)),[],34);
  prop('fare.pocket','手帳に、屋上の渡し舟の乗船券を挟んだ。');
  interaction('fare.keep','ジューンの乗船券を受け取り、手帳に挟む',{who:JUNE},all(fact('fare.draw'),held('fareCard',actor(JUNE))),
    [transfer('fareCard',actor(JUNE),actor(P)),set('fare.pocket'),emit('souvenir.firstPassenger',[P,JUNE],roof)],
    '「きっぷはあなたが持ってて。あの子、自分より大きいものを運ぶと、また帰れなくなるから」');
}
