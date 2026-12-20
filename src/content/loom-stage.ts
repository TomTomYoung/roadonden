import type {chapterTools} from './dinner.ts';
import {marketActions} from './market.ts';
type Tools=typeof chapterTools;
const I='C056',Q='C058',O='C071',H='C072';
export function installBox(t:Tools){
  const {P,prop,talk,actor,place,held,transfer,all,at,fact,knows,b,ca,cn,travel,emit,greetings,propose,agreement,accepted}=t;
  const {inspect,step,relay}=marketActions(t);
  prop('lid.master','イヴォは見習いが失敗しないよういつも先に直してしまう。',true);
  prop('lid.secret','クインは親方の前では箱に布をかけてしまう。',true);
  talk('lid.ask',Q,'布の下から出ている木屑のことを聞く',['lid.secret'],'「あと少しだけ削ったら、きっと閉まるよ。親方には言わないで。すぐ取って直しちゃうから」',at(Q,'finished'));
  propose('lid.show','作業台で二人だけで蓋を見よう',[Q],{who:Q},'クインが箱を持って工具箱の作業台へ。親方には、まず本人の考えを聞いてもらう。',knows(P,'lid.secret'));
  step(Q,'lid.carry','finished','布を外し、箱を抱える','木屑だけ残して箱を運び出した。',accepted('lid.show'),all(agreement('lid.show',[P,Q]),held('firstBox',place('finished'))),[transfer('firstBox',place('finished'),actor(Q))]);
  travel(Q,'tools',b('lid.carry'));
  step(Q,'lid.open','tools','蓋を開いて箱を台に置く','蓋の右端に三角の隙間が開いている。',b('lid.carry'),held('firstBox',actor(Q)),[transfer('firstBox',actor(Q),place('tools'))]);
  inspect('lid.gap','tools','蓋を少し動かし、隙間の形を比べる','動かすたびに隙間の広い側が変わる。削った縁はもう紙みたいに薄い。',fact('lid.open'));
  relay('lid.tilt',Q,'lid.gap','隙間が動くのをクインに見せる','「だったら、縁を削ったって……。蝶番だ！　ここ、ぼくが斜めに付けた」');
  step(Q,'lid.plan','tools','蝶番を動かしたい位置に鉛筆で線を引く','削るのをやめ、直したい位置を自分で決めた。',b('lid.gap'));
  talk('lid.askI',I,'いつも先に直してしまう理由を聞く',['lid.master'],'「初めての箱だろ。ちゃんと自分で閉めて、うれしそうにするところが見たくてさ」',fact('lid.done',false));
  relay('lid.visit',I,'lid.plan','線を引いたのは本人です。最初の客になりませんか','「客なら手は膝の上だな。……うん、そうするよ」',knows(P,'lid.master'));
  travel(I,'tools',ca(b('lid.plan'),cn(b('lid.done'))));
  step([I,Q],'lid.watch','tools','親方が腰かけ、クインが鉛筆の線を説明する','親方の両手が膝に戻った。',b('lid.plan'),fact('lid.plan'));
  step(Q,'lid.fix','tools','クインが蝶番を自分の線に合わせ直す','隙間がまっすぐになった。古い穴が小さな黒い点になって残っている。',b('lid.watch'),held('firstBox',place('tools')),[],35);
  step(Q,'lid.test','tools','閉めて、開けて、もう一度閉めてみる','どこにもつかえない。親方が身を乗り出した。',b('lid.fix'));
  step(Q,'lid.pack','tools','差し金を初めて自分の箱に収める','箱の中で、ことりと一度だけ音がした。',b('lid.test'),
    all(held('firstRule',place('tools')),held('firstBox',place('tools'))),[transfer('firstRule',place('tools'),{kind:'object',id:'firstBox'})]);
  step([I,Q],'lid.done','tools','客の前で蓋を閉め、箱を渡してもらう','「注文をもう一ついいか。わしのも、ひとつ」クインは鉛筆を耳に挟んだ。',b('lid.pack'),
    held('firstRule',{kind:'object',id:'firstBox'}),[emit('life.C058',[Q],'tools'),emit('life.C056',[I],'tools')]);
  travel(I,'wood',b('lid.done'));
  Object.assign(greetings,{C056:'今、手伝いに行こうと思ってね。',C058:'そこ、木屑がつくから、座らないで。'});
}

export function installCurtain(t:Tools){
  const {P,prop,talk,actor,place,held,transfer,all,at,fact,knows,b,ca,cn,travel,emit,greetings,propose,agreement,accepted,local,interaction,set}=t;
  const {step,relay,either}=marketActions(t);
  prop('hem.rope','オーレンは三つ数えて、三つ目で綱を引き直している。',true);
  prop('hem.stitch','アルマは三つ数えて、三つ目で裾を留めている。',true);
  talk('hem.askO',O,'口の中で数えているのは何？',['hem.rope'],'「いち、にい、さん、で引く。そうすると決まって向こうで誰かがぐっと踏ん張る」',at(O,'curtain'));
  talk('hem.askH',H,'まち針が曲がる瞬間を聞く',['hem.stitch'],'「いち、にい、さん。ここで留めるの。すると必ず綱が跳ねる。あんまり正確で、ちょっと怖い」',at(H,'costume'));
  relay('hem.call',H,'hem.rope','三つ目に綱を引く人がいます。会ってみて','「三つ目に？　私と一緒じゃない！　ちょっと待って、針だけ外すから」',knows(P,'hem.stitch'));
  travel(H,'curtain',ca(b('hem.rope'),cn(b('hem.stop'))));
  relay('hem.explain',O,'hem.stitch','三つ目に向こうで裾を留める人がいます','「じゃ、引くたびにあの人の仕事を解いてたのか、ぼくが」');
  propose('hem.signal','手のひらで止める。両手を見せたら上げる',[O,H],{location:'curtain'},
    'オーレンは先に舞台袖へ。幕が下りたままアルマが裾を揃え、綱から手を離すまで待つ。',
    all(at(H,'curtain'),at(O,'curtain'),knows(O,'hem.stitch'),knows(H,'hem.rope')));
  step([O,H],'hem.stop','curtain','引き直しをやめ、二人で合図を練習する','手のひら一つ。三つ数えても綱は動かない。',accepted('hem.signal'),agreement('hem.signal',[P,O,H]));
  travel(O,'wings',ca(b('hem.stop'),cn(b('hem.wings'))));
  step(O,'hem.wings','wings','袖へ合図帳を置き、止めの合図を出す','袖の明かりが一つだけ点いた。',b('hem.stop'),held('cueBook',actor(O)),[transfer('cueBook',actor(O),place('wings'))]);
  travel(O,'stage',b('hem.wings'));
  for(const [variant,cloth,where,label,result] of [
    ['rust','hemRust','costume','衣装の余り布で、茜色の裾にする','「古い衣装の裏地だよ。お辞儀のたびにちらっと赤く見えたんだ」'],
    ['blue','hemCloth','finished','受取棚の別巻きで、ツバメを飛ばす','「見本はそこに飾っておこう。細い方をもらってくるね」']
  ] as const){
    const key='hem.'+variant,pick=key+'.pick';
    local(key,result,'curtain');
    interaction(key,label,{who:H},all(at(H,'curtain'),fact('hem.stop'),fact('hem.rust',false),fact('hem.blue',false),
      ...(variant==='blue'?[knows(P,'bird.shelf')]:[]),held(cloth,place(where))),[set(key)],result);
    travel(H,where,ca(b(key),cn(b(pick))));
    step(H,pick,where,variant==='blue'?'採用図と照らし、細い巻物だけを取る':'衣装の余り布を選び、端布は残す','裾に足す布だけを抱えた。',b(key),
      all(held(cloth,place(where)),...(variant==='blue'?[held('birdChart',place(where)),held('birdSample',place(where))]:[])),
      [transfer(cloth,place(where),actor(H))]);
    step([H,O],key+'.sew','stage','合図を見て、下りた幕に裾を縫いつける',variant==='blue'?'裾に二羽の青い鳥。':'茜色の縁が舞台を横切った。',
      ca(b(pick),b('hem.hold')),all(held(cloth,actor(H)),held('theatreDrop',place('stage'))),[transfer(cloth,actor(H),{kind:'object',id:'theatreDrop'})],40);
  }
  travel(H,'stage',ca(either(b('hem.blue.pick'),b('hem.rust.pick')),cn(b('hem.free'))));
  step(O,'hem.hold','stage','幕を下ろしたまま、片手を見せる','片手を上げたまま、オーレンは待っている。',b('hem.wings'));
  step(H,'hem.free','stage','綱から手を離し、両手を広げる','アルマの両手が見えた。今度こそ、三つ目で引ける。',either(b('hem.blue.sew'),b('hem.rust.sew')));
  local('hem.count','いち、にい、さん！','stage');
  interaction('hem.cue','二人に向かって三つ数える',{location:'stage'},all(at(O,'stage'),at(H,'stage'),fact('hem.free'),fact('hem.count',false)),[set('hem.count')],'今度の三つ目には、二人が同じ方を見ていた。',12);
  step([O,H],'hem.rise','stage','幕を引き上げ、裾の通りを見る','裾が引っ掛からず、二人の靴が見えた。',ca(b('hem.free'),b('hem.count')),fact('hem.free'),[emit('life.C072',[H],'stage')],28);
  step(O,'hem.start','stage','舞台と客席へ開演の合図を送る','幕の下から、小さな拍手が二人分。「最初のお客さん、私たちだね」',b('hem.rise'),fact('hem.rise'),[emit('life.C071',[O],'stage')]);
  local('hem.down','緞帳が下りている。','stage');
  for(const down of [true,false]){
    interaction(down?'hem.encoreDown':'hem.encoreUp',down?'幕を下ろして裾を眺める':'もう一度、開幕の合図を出す',{location:'stage'},
      all(fact('hem.start'),fact('hem.down',!down)),[set('hem.down',down)],down?'舞台の床にぴたりと揃った。':'今度は誰も裾を押さえていない。',20);
  }
  Object.assign(greetings,{C071:'いち、にい……あっ。',C072:'あれ、また針が一本曲がった。'});
}
