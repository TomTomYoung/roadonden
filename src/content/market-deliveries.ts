import type {Tools,marketActions} from './market.ts';
type Actions=ReturnType<typeof marketActions>;
const WINNIE='C027', MARTHA='C048', TOM='C028', VICTOR='C032', GRACE='C033';

export function installDeliveries(t:Tools,tools:Actions){
  mill(t,tools);
  barrels(t,tools);
  flour(t,tools);
}

function mill(t:Tools,{step,inspect,relay}:Actions){
  const {prop,fact,all,yes,held,place,actor,transfer,emit,b,ca,cn,auto,talk,travel,greetings}=t;
  prop('mill.short','ウィニーは袋を量るたび、約束より一目盛り少ないと訴えている。',true);
  prop('mill.knot','マルサは運ぶ間に袋の結び目がほどけたと思っている。',true);
  Object.assign(greetings,{
    [WINNIE]:'「一目盛り。昨日も今日も、足りないのはきっちり一目盛りなの」',
    [MARTHA]:'「ほら、三重に結んだよ。これ以上結ぶと、今度は開けられやしない」'
  });
  talk('mill.ask',WINNIE,'毎回どのくらい足りないのか聞く',['mill.short'],
    '「ちょうど一目盛り。あの分銅、左右に置いてみてもらえる？」',fact('mill.weighed',false));
  talk('mill.askKnot',MARTHA,'袋の底と結び目を見せてもらう',['mill.knot'],
    '「抜けた粒なんてひとつもない。かといって、あの秤が嘘をつくとも思えないしね」',fact('mill.receipt',false));
  for(const [who,where,pid,label] of [[WINNIE,'mill','mill.short','一目盛りの不足を帳面に書いては消す'],
    [MARTHA,'grain','mill.knot','赤い糸をほどき、口をさらに固く結び直す']] as const){
    auto(who,pid+'.retry',label,where,cn(b('mill.test')),yes,[],62,2);
  }
  for(const [side,label,result] of [['left','左','一目盛り沈む'],['right','右','針が手前に一目盛り残る']] as const)
    inspect('mill.'+side,'mill','同じ分銅を'+label+'側に置く',label+'の皿に分銅を置くと、'+result+'。');
  inspect('mill.test','mill','左右の読みと台の脚を見比べる',
    '分銅は同じなのに差が出る。台の短い脚だけ、床との間に隙間がある。',all(fact('mill.left'),fact('mill.right')));
  relay('mill.show',WINNIE,'mill.test','同じ分銅で左右に差が出たと伝える','「こんなに結ばせてしまった。マルサにも見てもらって、台を直してから量りましょう」');
  relay('mill.invite',MARTHA,'mill.test','袋を開けずに、秤の台を二人で見てもらう','「じゃあ、この糸をほどかずに持っていくよ。粉ひきさんにも声をかけてね」');
  step(MARTHA,'mill.carry','grain','赤い糸の袋をそのまま肩にのせる','マルサは赤い糸の袋を運び出した。',b('mill.test'),
    held('grainSack',place('grain')),[transfer('grainSack',place('grain'),actor(MARTHA))]);
  travel(MARTHA,'mill',ca(b('mill.carry'),cn(b('mill.receipt'))));
  const both=[WINNIE,MARTHA],bag=held('grainSack',actor(MARTHA));
  // A private experiment remains private. The two traders demonstrate the discrepancy again together.
  t.local('mill.arrived','マルサが赤い糸の袋を持って計量室に来た。','mill',false,all(t.at(MARTHA,'mill'),bag));
  step(both,'mill.level','mill','分銅を入れ替え、台の脚を調整して針を零にする',
    '左右どちらに分銅を置いても同じ目盛りに止まった。',ca(b('mill.test'),b('mill.arrived')),all(bag,t.knows(MARTHA,'mill.test')),[],30);
  step(both,'mill.weighed','mill','糸を切らずに再計量し、二人で目盛りを読む',
    '赤い糸の一袋、正味十キロ。二人が同じ目盛りを確認した。',b('mill.level'),all(fact('mill.level'),bag),[],26);
  step(both,'mill.receipt','mill','一袋を手渡し、十キロと書いた受領票を受け取る',
    'マルサは受領票を受け取り、ウィニーの手に穀物が渡った。',b('mill.weighed'),
    all(bag,held('grainReceipt',place('mill')),fact('mill.weighed')),
    [transfer('grainSack',actor(MARTHA),actor(WINNIE)),transfer('grainReceipt',place('mill'),actor(MARTHA)),emit('life.C048',[MARTHA],'mill')]);
  travel(MARTHA,'grain',b('mill.receipt'));
  step(WINNIE,'mill.grind','mill','赤い糸を切って製粉機へ入れ、ひき始める','ひき臼の下に白い粉が積もり始めた。',b('mill.receipt'),
    held('grainSack',actor(WINNIE)),[transfer('grainSack',actor(WINNIE),place('mill')),emit('life.C027',[WINNIE],'mill')],34);

}

function barrels(t:Tools,{step,inspect,relay}:Actions) {
  const {prop,local,at,fact,all,yes,held,place,actor,transfer,emit,b,ca,cn,auto,talk,travel,greetings}=t;
  prop('keg.count','ヴィクターは戻ってくる樽の数が合わないと思っている。',true);
  prop('keg.damage','グレースは赤い修理印の樽を、緑の再使用棚に入れたくない。',true);
  Object.assign(greetings,{
    [VICTOR]:'「蓋は二つ、底も二つ。数え方がほかにあるかい？」',
    [GRACE]:'「全部まとめてって言われても。あの赤い一本線、なんのために引いたと思う？」'
  });
  talk('keg.ask',VICTOR,'なぜ樽を数え直しているのか聞く',['keg.count'],'「一つ返されるたび、足りないのかと思ってもう一度運ぶんだ」',fact('keg.checked',false));
  talk('keg.rule',GRACE,'赤い一本線の意味を聞く',['keg.damage'],'「赤は修理棚、緑はそのまま使う棚よ。傷のある樽を売場に出せないもの」',fact('keg.checked',false));
  auto(VICTOR,'keg.recount','蓋と底を交互に指して、また一から数える','drinks',cn(b('keg.damage')),yes,[],52,2);
  auto(GRACE,'keg.reject','混ざったままの返却票を裏口へ差し戻す','barrels',cn(b('keg.marks')),yes,[],54,2);
  inspect('keg.marks','drinks','二つの樽を転がして底の印を調べる','緑の丸が一つ、赤い線が一つ。赤いほうだけ、底板の継ぎ目が浮いている。');
  relay('keg.explain',VICTOR,'keg.damage','足りない数ではなく、赤い修理印の話をする','「そうか、じゃあ分けて受け取ってくれるか、本人に底を見せよう」');
  relay('keg.invite',GRACE,'keg.marks','裏口で底の浮きと色印を一緒に見てほしいと頼む','「ちょっと待って、緑の丸と赤い線の札を持って行くから」');
  travel(GRACE,'drinks',ca(b('keg.marks'),cn(b('keg.checked'))));
  local('keg.visit','グレースが裏口へ来た。','drinks',false,at(GRACE,'drinks'));
  const colors=[['greenKeg','緑の丸','再使用'],['redKeg','赤い線','修理']] as const;
  step([VICTOR,GRACE],'keg.checked','drinks','底板を触り、赤と緑の引取先を決める',
    '二人が傷と印を確かめた。緑の丸は再使用棚、赤い線は修理棚へ。',ca(b('keg.damage'),b('keg.visit')),
    all(...colors.map(([id])=>held(id,place('drinks')))));
  travel(GRACE,'barrels',b('keg.checked'));
  local('keg.desk','グレースが受付で待っている。','barrels',false,at(GRACE,'barrels'));
  for(const [key,mark,shelf] of colors){
    const previous=key==='greenKeg'?'keg.checked':'greenKeg.shelved';
    step(VICTOR,key+'.roll','drinks',mark+'の樽を転がし始める',mark+'の樽が裏口を離れた。',b(previous),
      held(key,place('drinks')),[transfer(key,place('drinks'),actor(VICTOR))]);
    travel(VICTOR,'barrels',ca(b(key+'.roll'),cn(b(key+'.shelved'))));
    step([VICTOR,GRACE],key+'.shelved','barrels',mark+'を照合し、'+shelf+'棚へ載せる',
      mark+'の樽は'+shelf+'棚に収まった。',ca(b(key+'.roll'),b('keg.desk')),held(key,actor(VICTOR)),
      [transfer(key,actor(VICTOR),place('barrels')),...(key==='redKeg'?[emit('life.C032',[VICTOR],'barrels')]:[])]);
  }
  travel(VICTOR,'drinks',ca(b('greenKeg.shelved'),cn(b('redKeg.roll'))));
  step(GRACE,'keg.closed','barrels','再使用一、修理待ち一と記し、受付札を裏返す',
    '裏口が空いた。修理棚の赤い樽はまだ修理待ち。',ca(b('greenKeg.shelved'),b('redKeg.shelved')),
    all(...colors.map(([id])=>held(id,place('barrels')))),[emit('life.C033',[GRACE],'barrels')]);
}

function flour(t:Tools,{step,inspect,relay,either}:Actions){
  const {P,prop,clue,local,all,any,not,yes,fact,at,held,place,actor,transfer,emit,set,knows,accepted,
    agreement,b,ca,cn,auto,talk,propose,interaction,travel,greetings}=t;
  const start='drip', end='bakeryShelf';
  prop('tom.worry','トムは二袋を一緒に運ぶと軒からはみ出すと心配している。',true);
  greetings[TOM]='「あと靴一つぶん軒が長けりゃ、こんな踊りを踊らずにすむのにな」';
  talk('tom.ask',TOM,'粉袋を行ったり来たりさせる理由を聞く',['tom.worry'],
    '「片方を寄せると、もう片方にぽつり。乾いた布か、裏口を抜ける道でもあればね」',fact('tom.loaded',false));
  inspect('tom.dry',start,'雨だれの跡と粉袋の底を触ってみる','濡れているのは石畳だけ。二袋ともまだ乾いている。軒の内側は一袋ぶんの幅だ。');
  relay('tom.tell',TOM,'tom.dry','袋の底は乾いていて、一袋なら軒に収まると伝える',
    '「一袋ずつか。二つ一緒なら、黄色い覆い布を借りる手もある。飲料店の樽が片付けば裏口も通れるよ」');
  // The intake can see the neighbouring doorway, not the ledger inside the drinks shop.
  local('tom.passage','飲料店の軒下に二袋を並べて運べる幅ができた。',start,false,
    all(...['greenKeg','redKeg'].map(id=>held(id,place('barrels')))));
  const routes=['tom.single','tom.shortcut','tom.cover'];
  const free=all(knows(TOM,'tom.dry'),at(TOM,start),
    ...routes.map(agreementId=>not({op:'offered',actorId:TOM,agreementId,version:1})));
  const borrowed={op:'loan',loanId:'cover',status:'borrowed'} as const;
  const both=[held('flourOne',place(start)),held('flourTwo',place(start))];
  propose('tom.single','一袋ずつ、軒の内側を二往復してもらう',[TOM],{who:TOM},
    '青紐を先に納め、戻って白紐を運ぶ。どちらも乾いた側を通る。',all(free,not(borrowed)));
  propose('tom.shortcut','空いた飲料店の裏口から二袋まとめて運ぶ',[TOM],{who:TOM},
    '飲料店の軒下を抜ければ、二つ並べても濡れない。',all(free,knows(TOM,'tom.passage'),fact('tom.passage'),not(borrowed)));
  propose('tom.cover','黄色い覆い布を貸し、返却もトムに頼む',[TOM],{who:TOM},
    'トムが二袋を覆って運び、布を畳んで乾いた予備布の棚へ返す。',all(free,borrowed,held('coverCloth',actor(P))));
  local('tom.wrapped','黄色の覆い布を、トムが二袋の上に掛けた。',start);
  interaction('tom.wrap','覆い布をトムに渡して二人で端を結ぶ',{who:TOM},all(at(P,start),agreement('tom.cover',[P,TOM]),
    held('coverCloth',actor(P)),borrowed,...both),[transfer('coverCloth',actor(P),actor(TOM)),set('tom.wrapped')],
    '端をひと結び。トムは粉袋を納めたあと、布を自分で返しに行く。');
  const selected=either(...routes.map(id=>accepted(id)));
  auto(TOM,'tom.shuffle','雨だれを避け、二つの袋を交互に寄せる',start,cn(selected),yes,[],48,2);
  const carry=(id:string)=>transfer(id,place(start),actor(TOM));
  const unload=(id:string)=>transfer(id,actor(TOM),place(end));
  step(TOM,'tom.loaded',start,'青紐の一袋を抱える','軒の中に収まる幅で、青紐の粉袋を運び出した。',
    accepted('tom.single'),all(...both,agreement('tom.single',[P,TOM])),[carry('flourOne')]);
  step(TOM,'tom.pair',start,'二つの粉袋をまとめて持ち上げる','トムが二袋を一緒に運び出した。',
    either(accepted('tom.shortcut'),b('tom.wrapped')),all(...both,any(
      all(agreement('tom.shortcut',[P,TOM]),fact('tom.passage')),
      all(agreement('tom.cover',[P,TOM]),held('coverCloth',actor(TOM)),borrowed))),[carry('flourOne'),carry('flourTwo')]);
  travel(TOM,'drinks',ca(accepted('tom.shortcut'),b('tom.pair'),cn(b('tom.through'))));
  step(TOM,'tom.through','drinks','空いた軒下で荷を持ち替え、裏口を抜ける','空樽のあった場所を二袋が通った。',
    ca(accepted('tom.shortcut'),b('tom.pair')),all(fact('tom.passage'),held('flourOne',actor(TOM)),held('flourTwo',actor(TOM))));
  travel(TOM,end,ca(b('tom.loaded'),cn(b('tom.first'))));
  step(TOM,'tom.first',end,'青紐の袋を先に棚へ置く','一袋目だけが棚に着いた。トムはもう一度軒下へ戻る。',
    b('tom.loaded'),held('flourOne',actor(TOM)),[unload('flourOne')]);
  travel(TOM,start,ca(b('tom.first'),cn(b('tom.second'))));
  step(TOM,'tom.second',start,'戻って白紐の袋を抱える','トムが白紐の粉袋を抱え、荷受け場が空いた。',
    b('tom.first'),all(held('flourOne',place(end)),held('flourTwo',place(start))),[carry('flourTwo')]);
  const pairReady=ca(b('tom.pair'),either(b('tom.through'),b('tom.wrapped')));
  travel(TOM,end,ca(either(pairReady,b('tom.second')),cn(b('tom.delivered'))));
  local('tom.delivered','二袋とも乾いた状態でパン屋の棚に収まり、荷受け場が空いた。',end);
  clue('tom.delivered',start);
  for(const [mode,choice] of [['single',b('tom.second')],['pair',pairReady]] as const){
    const single=mode==='single';
    auto(TOM,'tom.drop.'+mode,single?'白紐の袋を青紐の隣に並べる':'二袋を棚に載せ、紐の下まで乾きを確かめる',
      end,ca(choice,cn(b('tom.delivered'))),all(fact('tom.delivered',false),held('flourOne',single?place(end):actor(TOM)),held('flourTwo',actor(TOM))),
      [...(single?[]:[unload('flourOne')]),unload('flourTwo'),set('tom.delivered')],20,90);
  }
  step(TOM,'tom.record',end,'二袋の納品を記帳する','トムが二袋の納品を終えた。',ca(b('tom.delivered'),cn(accepted('tom.cover'))),
    all(...['flourOne','flourTwo'].map(id=>held(id,place(end)))),[emit('life.C028',[TOM],end)]);
  step(TOM,'tom.fold',end,'黄色い覆い布を外し、角を合わせて畳む','トムが予備布を畳んで返却に向かう。',ca(b('tom.delivered'),accepted('tom.cover')),
    held('coverCloth',actor(TOM)));
  travel(TOM,'dryCloth',b('tom.fold'));
  step(TOM,'tom.return','dryCloth','覆い布を返して台帳に印をつける','黄色い布が返却口に戻り、トムは両手を空けて仕事を終えた。',
    b('tom.fold'),all(held('coverCloth',actor(TOM)),borrowed,fact('tom.delivered')),
    [transfer('coverCloth',actor(TOM),place('dryCloth')),{op:'loan',loanId:'cover',status:'returned'},emit('life.C028',[TOM],'dryCloth')]);
}
