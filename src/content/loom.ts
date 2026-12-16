import type {chapterTools} from './dinner.ts';
import {marketActions} from './market.ts';
import {residentPlacements} from './resident-placements.ts';
import {installCurtain,installBox} from './loom-stage.ts';

type Tools=typeof chapterTools;
const F='C049',S='C050',W='C051',M='C052',Y='C053',A='C055';
export function registerLoom({person,object,c,actor,place}:Pick<Tools,'person'|'object'|'c'|'actor'|'place'>){
  for(const [id,goal,life,memory] of [
    [F,'見本と終了の記録を確かめて工房を閉める','止めどきを計り、帳面の同じ行に指を置く','bird.doubt'],
    [S,'試験を終えて調整具を収める','織り手の手元を見て、調整の印をなぞる','bird.tech'],
    [W,'鳥の見本と幕の布を分けて納める','鳥の尾を探して試し織りを続ける','bird.weaver'],
    [M,'引継ぎ札を書き終えて休む','織機の音を聞きながら終了の連絡を待つ','cool.duty'],
    [Y,'織り手と実物を確かめて図を一枚渡す','鳥の尾を一目ずつ長く描き直す','bird.design'],
    [A,'二杯を届け、配達当番を引き継ぐ','足元に水玉を残しながら空の桶を抱える','jug.hurry'],
    ['C056','クインの工具箱を最初の客として確かめる','見習いのために先に道具を並べてしまう','lid.master'],
    ['C058','自分で蓋を直し、初めて道具を収める','箱の上に布をかけて木屑を払う','lid.secret'],
    ['C071','幕を上げて開演の合図を届ける','引き綱を一度ゆるめ、もう一度引いてみる','hem.rope'],
    ['C072','幕の裾を揃えて通りを確かめる','ずれた裾にまち針を打ち直す','hem.stitch']
  ] as const){
    const r=residentPlacements.find(a=>a.id===id)!;
    person(id,r.name,r.initialLocation,goal,life,[memory]);
  }
  for(const [id,name,owner,where] of [
    ['birdChart','赤い耳の図案',Y,'pattern'],['birdSample','見本一枚分の織り地',W,'loom'],
    ['hemCloth','幕の裾に使う別取りの織り地',W,'loom'],['loomKit','調整具',S,'machine'],
    ['kitCase','調整具の抽斗',S,'machine'],['coolCard','終了の引継ぎ札',M,'heated'],
    ['jugPail','運び桶',A,'water'],['jugA','白い水差し',A,'water'],['jugB','青い水差し',A,'water'],
    ['firstBox','見習いの工具箱','C058','finished'],['firstRule','使い込んだ差し金','C058','tools'],
    ['hemRust','茜色の余り布','C072','costume'],['hemSpare','小道具用の端布','C072','costume'],
    ['theatreDrop','小劇場の幕','C071','stage']
  ] as const)object(id,name,owner,place(where));
  object('jugPatch','桶の補修材',A,place('water'),1,true);
  for(const id of ['cupA','cupB']){
    object(id,'引継ぎ用の水',A,place('water'),1,true);c.objects.at(-1)!.unit='杯';
  }
  object('cueBook','開演の合図帳','C071',actor('C071'));
}
export function installLoom(t:Tools){
  installBird(t);installWater(t);installClosing(t);installBox(t);installCurtain(t);
}
function installBird(t:Tools){
  const {P,prop,local,all,fact,knows,held,actor,place,transfer,set,emit,at,b,ca,cn,travel,accepted,agreement,propose,talk,interaction,greetings}=t;
  const {inspect,relay,step}=marketActions(t);
  prop('bird.doubt','フランシスは二人がまだ試験を続けていると思っている。',true);
  prop('bird.tech','サイラスはウィルの手が止まるのを待っている。調整は済んだ。',true);
  prop('bird.weaver','ウィルはサイラスが離れないのでまだ調整中だと思っている。',true);
  prop('bird.design','採用図は客席から見た柄。赤い耳が右で、二羽の間に麦が一穂。',true);
  talk('bird.askF',F,'帳面の空欄について聞く',['bird.doubt'],'「終わりの時刻がね。片方だけなら聞けるけど、二人ともあんなに忙しそうだろう」',fact('bird.stop',false));
  talk('bird.askS',S,'調整の印を見せてもらう',['bird.tech'],'「朝のうちに二本の線がぴたりと合った。あとはウィルが手を止めてくれりゃあ」',fact('bird.stop',false));
  talk('bird.askW',W,'何度も同じところを織るわけを聞く',['bird.weaver'],'「まだサイラスがいるだろ？　調整が済むまで織っててくれって。ねえ、これ、鳥に見える？」',fact('bird.stop',false));
  inspect('bird.order','machine','注文控えの折り返しを開く','「一反」の下に折り目。開くと「本注文は後日。今日は見本一枚、麦をはさんでツバメ二羽。幕の裾は別取り」と読めた。');
  talk('bird.askY',Y,'図案の赤い線はどっち側？',['bird.design'],'「客席から見て、右が赤い耳。耳って、布の端のことね。ねえ、尾っぽはもう一目長くした方がいい？」',at(Y,'pattern'));
  relay('bird.invite',Y,'bird.order','注文の二羽を、織り手と一緒に見てほしい','「二羽でいいの？　じゃあ、最初の一枚を持っていく。紙ばかり何枚も描いちゃった」',knows(P,'bird.design'));
  step(Y,'bird.pick','pattern','一枚目の図を選んで筒に巻く','積み重ねた紙の下から、最初の一枚だけを抜いた。',b('bird.order'),
    held('birdChart',place('pattern')),[transfer('birdChart',place('pattern'),actor(Y))]);
  travel(Y,'loom',ca(b('bird.pick'),cn(b('bird.cut'))));
  propose('bird.pause','待っていたのはお互い。二本の印で試験を終えよう',[F,S],{location:'machine'},
    '控えと図案は二羽で一致。ウィルに合図して試験を止め、印と布を確かめる。続きは見本の分だけ。',
    all(at(F,'machine'),at(S,'machine'),...['bird.tech','bird.weaver','bird.order','bird.design'].map(k=>knows(P,k)),knows(Y,'bird.order')));
  for(const who of [F,S])travel(who,'loom',ca(accepted('bird.pause'),cn(b(who===S?'bird.align':'bird.cut'))));
  step([F,S,W,Y],'bird.stop','loom','四人で試し織りを止める','ウィルがうなずき、規則正しい音が途切れた。',accepted('bird.pause'),
    all(agreement('bird.pause',[P,F,S]),held('birdChart',actor(Y))),[],26);
  step(S,'bird.align','loom','二本の印を確認し、調整結果を記す','調整済みの印が一つの線になった。',b('bird.stop'));
  travel(S,'machine',ca(b('bird.align'),cn(b('bird.stow'))));
  step(S,'bird.stow','machine','調整具を抽斗へしまう','抽斗の上に調整済みの控えが残った。',b('bird.align'),
    held('loomKit',place('machine')),[transfer('loomKit',place('machine'),{kind:'object',id:'kitCase'}),emit('life.C050',[S],'machine')]);
  travel(S,'workRest',b('bird.stow'));
  inspect('bird.back','loom','止まった布を図と並べる','青い糸が長く渡って、尾の形が読めない。図には右端に赤い線が一本。',all(fact('bird.align'),held('birdChart',actor(Y))));
  local('bird.face','布を返すと青いツバメが二羽、逆さまに現れた。','loom');
  local('bird.right','赤い耳が図と同じ右端。間の麦の穂先が上を向いた。','loom');
  interaction('bird.flip','布を裏返す',{location:'loom'},all(knows(P,'bird.back'),fact('bird.face',false)),[set('bird.face')],'「あっ、羽だ」ウィルが指で尾を二つに分けた。今度は麦が下を向いている。');
  interaction('bird.turn','赤い耳を右にして、半回転させる',{location:'loom'},all(fact('bird.face'),fact('bird.right',false)),[set('bird.right')],'「こっちからだと、麦をくわえに来たみたい」サイリルがウィルの隣へ回った。');
  inspect('bird.compare','loom','逆さのまま麦の穂と尾を重ねてみる','麦の根と穂が反対だ。ウィルが赤い耳をつまんで向こう側を指した。',all(fact('bird.face'),fact('bird.right',false)));
  step([W,Y],'bird.pair','loom','図と布の二羽を一緒に数える','一羽、麦、もう一羽。尾の先だけ一目足りない。',b('bird.right'),
    all(knows(Y,'bird.right'),held('birdChart',actor(Y)),held('birdSample',place('loom'))));
  step([W,Y,F],'bird.cut','loom','最後の一目を織り、見本と幕用を切り分ける','二羽分で織り止め。見本は平らに、幕の布は細い巻物にしてある。',b('bird.pair'),
    all(fact('bird.pair'),held('hemCloth',place('loom'))),['birdSample','hemCloth'].map(k=>transfer(k,place('loom'),actor(W))),36);
  for(const who of [W,Y])travel(who,'finished',b('bird.cut'));
  step([W,Y],'bird.shelf','finished','見本、採用図、幕の巻物を並べる','平たい見本の上に図を一枚。隣の細い巻物には「小劇場へ」。',
    b('bird.cut'),all(held('birdChart',actor(Y)),held('birdSample',actor(W)),held('hemCloth',actor(W))),
    [transfer('birdChart',actor(Y),place('finished')),transfer('birdSample',actor(W),place('finished')),transfer('hemCloth',actor(W),place('finished')),emit('life.C051',[W],'finished'),emit('life.C053',[Y],'finished')]);
  talk('bird.after',W,'二羽の名前を聞く',['bird.shelf'],'「左がサイラス。右がぼく。ずっと向こうが先に飛ぶのを待ってるんだ」');
  Object.assign(greetings,{C049:'終わりの時刻だけ空欄なんです。',C050:'あいつ、いつまで織る気かな。',C051:'もう一羽だけ。今度こそ。',C053:'窓に透かすときれいなんだけどなあ。'});
}

function installWater(t:Tools){
  const {P,prop,talk,all,actor,place,held,transfer,knows,fact,b,ca,cn,travel,emit,interaction,set,greetings}=t;
  const {step,inspect,relay,either}=marketActions(t);
  prop('jug.hurry','アーサーは二杯が一杯半になるのを足の遅さのせいだと思っている。',true);
  talk('jug.ask',A,'走るたびに靴が鳴るわけを聞く',['jug.hurry'],'「二杯入れたのに、着くころには一杯半。もっと速く走らないと」',fact('jug.receipt',false));
  inspect('jug.trail','water','足跡の間の水玉をたどる','靴底の形は乾いている。丸い水玉はいつも同じ側、桶の真下だ。');
  inspect('jug.line','water','桶を置いて水面に印をつけ、手を離す','水を使う人は誰もいない。印の下に白い帯ができ、桶の底から一滴落ちた。',all(knows(P,'jug.hurry'),knows(P,'jug.trail')),26);
  relay('jug.tell',A,'jug.line','白い帯と桶の底の滴を見せる','「走らなくても減るんだ……。桶を直そうか。それとも水差し二つなら？」');
  for(const [type,label,result] of [
    ['repair','補修材を渡して、桶で運んでもらう','「帰りはゆっくり歩こう。どっちの靴も、もう鳴らないよ」'],
    ['split','白と青の水差しに一杯ずつ分けてもらう','「この桶には、あとで乾いた花でも生けようかな」']
  ] as const){
    const repair=type==='repair',key='jug.'+type;
    t.local(key,result,'water');
    interaction(key,label,{who:A},all(knows(A,'jug.line'),fact('jug.repair',false),fact('jug.split',false)),[set(key)],result);
    const containers=repair?['jugPail']:['jugA','jugB'];
    const fill='jug.fill.'+type;
    step(A,fill,'water',repair?'桶の漏れを直し、印で二杯を確かめる':'桶を脇へよけ、水差し二つを満たす','乾いた紙の上で確かめても水の輪ができない。',
      b(key),all(...[...containers,'cupA','cupB',...(repair?['jugPatch']:[])].map(k=>held(k,place('water')))),[
        ...(repair?[{op:'consume' as const,objectId:'jugPatch',unit:'束',quantity:1}]:[]),
        transfer('cupA',place('water'),{kind:'object',id:containers[0]!}),
        transfer('cupB',place('water'),{kind:'object',id:containers.at(-1)!}),
        ...containers.map(k=>transfer(k,place('water'),actor(A)))],repair?32:18);
    step(A,'jug.pour.'+type,'heated','モイラの前で目盛りまで注ぐ','受け口の二本目の線で水面が止まった。',b(fill),
      all(t.at(M,'heated'),...containers.map(k=>held(k,actor(A)))),
      [transfer('cupA',{kind:'object',id:containers[0]!},actor(M)),transfer('cupB',{kind:'object',id:containers.at(-1)!},actor(M))]);
    step(A,'jug.return.'+type,'water','空の器を伏せて干す','戸口まで、乾いた足跡だけが残った。',ca(b(key),b('jug.receipt')),
      all(...containers.map(k=>held(k,actor(A)))),containers.map(k=>transfer(k,actor(A),place('water'))));
  }
  travel(A,'heated',ca(either(b('jug.fill.repair'),b('jug.fill.split')),cn(b('jug.receipt'))));
  step([M,A],'jug.receipt','heated','モイラが二杯を数え、当番を引き継ぐ','二杯、確かに。アーサーは空の器を提げて階段へ向かった。',
    either(b('jug.pour.repair'),b('jug.pour.split')),all(held('cupA',actor(M)),held('cupB',actor(M))),[emit('life.C055',[A],'heated')]);
  travel(A,'water',b('jug.receipt'));
  greetings[A]='階段、あと三秒は縮められるはず。';
}
function installClosing(t:Tools){
  const {prop,talk,actor,place,held,transfer,all,fact,knows,b,ca,cn,travel,emit,greetings}=t;
  const {step,inspect}=marketActions(t);
  prop('cool.duty','モイラは責任者からの終了連絡と二杯の引継ぎを待っている。',true);
  talk('cool.ask',M,'終業の鐘は聞こえなかった？',['cool.duty'],'「聞こえたよ。あれ、遠くにいる人にも一緒に鳴るから好き。ここの終了はフランシスから直接聞くの」',fact('cool.note',false));
  inspect('cool.bell','heated','壁の終業ベルを鳴らす','ちりん。モイラが鼻歌で続きを歌った。引継ぎ札は白いままだ。',fact('cool.note',false));
  travel(F,'heated',ca(b('bird.cut'),cn(b('cool.note'))));
  step([F,M],'cool.notice','heated','本日の織り止めをモイラに伝える','フランシスが見本の長さを指で示し、モイラがうなずいた。',b('bird.cut'),fact('bird.cut'));
  step(M,'cool.check','heated','引継ぎと目盛りを照合する','終了前の二つの欄に印がついた。',ca(b('cool.notice'),b('jug.receipt')),
    all(fact('jug.receipt'),held('cupA',actor(M)),held('cupB',actor(M))));
  step(M,'cool.wait','heated','作業を終え、冷めるまで見届ける','曇った小窓が透き通り、向こうの夕空が映った。',b('cool.check'),
    all(fact('cool.check'),held('cupA',actor(M)),held('cupB',actor(M))),
    ['cupA','cupB'].map(objectId=>({op:'consume',objectId,quantity:1,unit:'杯'})),70);
  step([M,F],'cool.note','heated','もう一度点検し、引継ぎ札に時刻を書く','モイラの署名が入った札をフランシスが受け取った。',b('cool.wait'),
    all(knows(F,'cool.wait'),held('coolCard',place('heated'))),[transfer('coolCard',place('heated'),actor(F))],24);
  travel(M,'workRest',b('cool.note'));
  step(M,'cool.tea','workRest','休憩室で二人分のお茶を淹れる','二客のカップ。モイラは片方にだけ角砂糖を二つ落とした。',b('cool.note'),fact('cool.note'),[emit('life.C052',[M],'workRest')]);
  travel(F,'machine',ca(b('cool.note'),cn(b('cool.lock'))));
  step(F,'cool.lock','machine','記録を綴じ、工房の仕事口に鍵をかける','仕事口に終業札。隣の建物の受取棚は引き続き使える。',ca(b('cool.note'),b('bird.stow')),
    all(fact('bird.cut'),held('coolCard',actor(F))),[transfer('coolCard',actor(F),place('machine'))],22);
  travel(F,'workRest',b('cool.lock'));
  step(F,'cool.rest','workRest','モイラの向かいでカップを受け取る','「二つ入れた？」「入れたよ」今日はもう、確かめることがない。',ca(b('cool.lock'),b('cool.tea')),fact('cool.tea'),[emit('life.C049',[F],'workRest')]);
  greetings[M]='小窓が曇って、外の天気も見えないね。';
}
