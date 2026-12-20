import {marketActions,type Tools} from './market.ts';
import {residentPlacements} from './resident-placements.ts';
import {installPickup,installMarbles} from './school-yard.ts';

const I='C059',B='C060',O='C061',F='C062',M='C063';
const cast=[
 [I,'帰る子と残る子を引き継ぎ、終了札を返す','出口と工作机を往復し、頭数を数え直している','club.lost','アイダの名簿ではバートだけ帰宅の印がない。'],
 [B,'自分が書いた台詞を一人に届ける','破れた台本を畳んで幕の端を握る','club.line','バートは大勢の前だと声が出ない。最後の一行だけでも聞いてほしい。'],
 [O,'欲しい子に一杯ずつ配り、給仕を終える','来客欄と児童欄を指で往復する','juice.short','オリーブはソフィーの分が一杯足りないと思っている。'],
 [F,'迎えの引渡しを確認して退出当番を終える','止めた子どもたちに順番に椅子を出す','paint.stop','フィリップは「待って」が全員への指示だと受け取った。'],
 [M,'絵を乾かす場所と受け取り方を決める','絵の角から水が垂れないようにそっと傾けている','paint.wet','ミナが止めたのは、まだ濡れた絵を持とうとした子だけ。'],
 ['C065','迎えの人と会い、一緒に帰路につく','正面と裏の待合をのぞいている','meet.child','ソフィーは裏の待合と伝えたつもりだった。'],
 ['C066','ソフィーを迎え、二人で帰路につく','正面で待ち、裏にも回ってみる','meet.parent','グレアムの記憶では正面で待つ約束だった。'],
 ['C067','橋に使われた本を傷めずに棚へ戻す','貸出票を見ながら本の厚みを測る','roll.library','本を抜くと橋が落ちる。ルーシーは同じ厚さの端材を見つけた。'],
 ['C068','手を離したビー玉を橋の先の器へ入れる','坂の上にビー玉を戻しては強く押している','roll.push','アーチーは勢いが足りないと思っている。']
] as const;
export function registerSchool({person,object,c,place,actor}:Pick<Tools,'person'|'object'|'c'|'place'|'actor'>){
 for(const [id,goal,life,memory] of cast){
  const r=residentPlacements.find(a=>a.id===id)!;
  person(id,r.name,r.initialLocation,goal,life,[memory]);
 }
 object('clubCurtain','発表用の赤い幕',I,place('clubStage'));
 object('clubScript','破れた台本',B,actor(B));
 object('clubPainting','まだ濡れている舟の絵',M,actor(M));
 object('clubJuice','バートのりんご水',O,place('clubDrink'),1,true);c.objects.at(-1)!.unit='杯';
 object('clubCups','ソフィーが返した空のコップ',O,place('clubDrink'));
 object('clubGlass','バートのコップ',O,place('clubDrink'));
 object('rollBook','貸出本『橋の下の町』','C067',place('playRoom'));
 object('rollPlank','本と同じ厚さの端材','C067',place('clubBooks'));
 object('rollBall','緑のビー玉','C068',actor('C068'));
}
export function installSchool(t:Tools){
 const {prop,greetings}=t;
 for(const [id,,,memory,text] of cast){prop(memory,text,true);greetings[id]=text;}
 Object.assign(greetings,{
  [I]:'「外へ出たら、自分で名前に丸をつけるの。ひとつ、空いてるでしょう」',
  [B]:'幕の裾で、赤い靴の先が二つ、ぴったりくっついている。',
  [O]:'「もう一人ソフィーちゃんがいるはずなの。コップが一つ、どうしても足りないのよ」',
  [F]:'「待って、と聞こえたんです。みんな椅子に座って、もうずいぶん経ちます」',
  [M]:'「海の色がまだ動くの。ほら、舟が隣の絵まで流れてしまうわ」',
  C065:'「裏に行くとね、さっきまでここにいたよって言われるの」',
  C066:'「あの子の赤い鞄が、いま角を曲がったような気がして」',
  C067:'「本を一枚ずつ薄くして抜くわけにもいかないし……」',
  C068:'「あの器、僕が押すと逃げるんだ。見てて」'
 });
 installStage(t);installPaint(t);installJuice(t);installPickup(t);installMarbles(t);
}
function installStage(t:Tools){
 const {P,all,at,fact,knows,b,ca,cn,travel,searchLoop,talk,prop,local,interaction,held,actor,place,transfer,set,emit}=t;
 const {step,inspect}=marketActions(t);
 travel(B,'clubStage',b('club.line'));
 searchLoop(I,['clubExit','clubCraft'],b('club.note'));
 inspect('club.shoes','clubStage','幕から一歩離れて、裾を見る','赤い靴が二つ。床を軽く二度たたくと、紙も二度、かさかさと返した。',at(B,'clubStage'));
 talk('club.ask',B,'ここ、座ってもいい？',['club.line'],'「……うん。アイダ先生に、まだここにいるって言って。台詞のことは、ひみつね」',all(at(B,'clubStage'),knows(P,'club.shoes')));
 // Permission to report his whereabouts is independent of the performance.
 const note='アイダへの伝言。バートは一階にいて、もう少し残りたい。台詞のことは二人の秘密にした。';
 prop('club.note',note);t.clue('club.note','clubExit',[P,I]);
 interaction('club.note','名簿に「バートは幕の所で過ごす」と書く',{location:'clubExit'},all(knows(P,'club.line'),fact('club.note',false)),[set('club.note')],note);
 travel(I,'clubDry',ca(b('club.note'),cn(b('club.handover'))),60);
 step([I,M],'club.handover','clubDry','残る子をミナに引き継ぐ','「幕の所にバート。迎えを待つ子は待合へ」「はい。残る子は私が見ています」',b('club.note'),fact('club.note'));
 travel(I,'clubExit',ca(b('club.handover'),cn(b('club.close'))),60);
 step(I,'club.close','clubExit','終了札を裏返す','アイダは「今日の発表はおしまい」に札を返した。残る子はミナの見守りで過ごせる。',b('club.handover'),fact('club.handover'),[emit('life.'+I,[I],'clubExit')]);
 for(const [key,label,text] of [
  ['listen','客席に背を向けて、隣で聞く','床に並んで座った。バートが、こちらの袖を少し引いた。'],
  ['paper','台本を先に受け取って、最後の一行を空けておく','破れた二枚を膝の上で合わせた。最後の一行だけ、バートの指が隠した。']
 ] as const){
  prop('club.'+key,text);
  interaction('club.'+key,label,{who:B},all(at(B,'clubStage'),knows(P,'club.line'),fact('club.listen',false),fact('club.paper',false),held('clubScript',actor(B))),
   [set('club.'+key),...(key==='paper'?[transfer('clubScript',actor(B),actor(P))]:[])],text);
  t.clue('club.'+key,'clubStage');
 }
 local('club.heard','「橋が寝ている間は、川がそっと、くぐっていくんだよ」バートが一行だけ読んだ。','clubStage');
 interaction('club.read','幕のすぐ横で、一行を聞く',{who:B},all(at(B,'clubStage'),t.any(fact('club.listen'),fact('club.paper')),fact('club.heard',false)),
  [set('club.heard')],'「橋が寝ている間は、川がそっと、くぐっていくんだよ」',15);
 local('club.reply','「だから川は、あんなに静かなんだね」「……うん！」初めて幕の隙間から顔が出た。','clubStage');
 for(const key of ['paper','listen']){
  interaction('club.reply.'+key,'「だから川は、あんなに静かなんだね」と返す',{who:B},
   all(knows(P,'club.heard'),fact('club.'+key),fact('club.reply',false),held('clubScript',actor(key==='paper'?P:B))),
   [...(key==='paper'?[transfer('clubScript',actor(P),actor(B))]:[]),set('club.reply'),emit('life.'+B,[B],'clubStage')],
   '「うん。橋が起きちゃうから」バートは破れた台本を、両手でそっと伸ばした。');
 }
 // The stage and its curtain remain distinct from the theatre across the street.
 step(B,'club.bow','clubStage','幕の外に靴を揃える','バートは一人のお客さんに小さくお辞儀した。',b('club.reply'),held('clubCurtain',place('clubStage')));
}
function installPaint(t:Tools){
 const {P,all,at,fact,knows,b,ca,cn,travel,talk,held,actor,place,transfer,emit}=t;
 const {step,relay}=marketActions(t);
 talk('paint.ask',F,'誰に「待って」と言われたの？',['paint.stop'],'「窓際のミナです。みんなを止めてから、返事がないんですよ」',at(F,'clubExit'));
 talk('paint.askM',M,'窓際で誰を止めたの？',['paint.wet'],'「この舟の絵を運ぼうとした子よ。乾くまで置いて、明日渡そうと思って」');
 relay('paint.report',M,'paint.stop','出口では全員が待っていると伝える','「まあ。待ってほしかったのはこの絵だけ！　名前を添えて、明日の受取棚に置きます」',knows(P,'paint.wet'));
 step(M,'paint.shelf','clubDry','舟の絵を並べて受取札を付ける','舟の絵に「明日ここで」。ミナは出口へ向かって「絵だけ預かります。描いた子も帰っていいですよ」と言い直した。',b('paint.stop'),held('clubPainting',actor(M)),
  [transfer('clubPainting',actor(M),place('clubDry')),emit('life.'+M,[M],'clubDry')]);
 relay('paint.clear',F,'paint.shelf','待つのは絵だけ。明日の受取札を見せる','「じゃあ、誰もここで待たなくてよかったのか。終了札が返ったら、迎えの二人を確認します」',at(F,'clubExit'));
 step(F,'paint.release','clubExit','子どもたちを送り出す','フィリップは椅子を片付け、劇場前のアパートへ引渡しを確かめに出た。',ca(b('paint.shelf'),b('club.close')),all(fact('club.close'),knows(F,'paint.shelf')));
 travel(F,'T.hall1',ca(b('paint.release'),cn(b('paint.off'))));
 step(F,'paint.off','T.hall1','親子の引渡しを照合して当番を終える','二人が並んで記した名前を確かめ、フィリップは当番の腕章を外した。',ca(b('meet.sign'),b('paint.release')),fact('meet.sign'),[emit('life.'+F,[F],'T.hall1')]);
}
function installJuice(t:Tools){
 const {P,all,fact,knows,b,ca,cn,travel,talk,held,actor,place,transfer,emit}=t;
 const {step,inspect,relay}=marketActions(t);
 talk('juice.ask',O,'余った名前を聞く',['juice.short'],'「来客のソフィーちゃんと、今日だけ参加のソフィーちゃん。二人、よね？」');
 inspect('juice.check','clubDrink','名簿二欄と返却口の印を重ねる','同じ赤い鞄のソフィーが二欄に一人。返却口に本人の空の杯。アーチーは辞退。まだ欲しいのはバートだけ。',knows(P,'juice.short'));
 relay('juice.tell',O,'juice.check','ソフィーの杯は返却済み。最後の一杯はバートへ','「同じ赤い鞄だわ。最後の一杯、幕まで持っていきましょう」');
 step(O,'juice.take','clubDrink','残り一杯をトレーに載せる','オリーブは最後の一杯を持って階段へ向かった。',b('juice.check'),all(held('clubJuice',place('clubDrink')),held('clubGlass',place('clubDrink'))),[transfer('clubJuice',place('clubDrink'),actor(O)),transfer('clubGlass',place('clubDrink'),actor(O))]);
 travel(O,'clubStage',ca(b('juice.take'),cn(b('juice.pass'))));
 step([O,B],'juice.pass','clubStage','幕の下で一杯を渡す','「ここに置いとくね」幕の下から手が出て、一杯を受け取った。',b('juice.take'),all(held('clubJuice',actor(O)),held('clubGlass',actor(O))),[transfer('clubJuice',actor(O),actor(B)),transfer('clubGlass',actor(O),actor(B))]);
 step([B,O],'juice.drink','clubStage','りんご水を飲む','最後のひと口。幕の下から空のコップが戻った。',b('juice.pass'),all(held('clubJuice',actor(B)),held('clubGlass',actor(B))),[{op:'consume',objectId:'clubJuice',quantity:1,unit:'杯'},transfer('clubGlass',actor(B),actor(O))]);
 travel(O,'clubDrink',ca(b('juice.drink'),cn(b('juice.tidy'))));
 step(O,'juice.tidy','clubDrink','返却口の空の杯をまとめる','飲まなかった子の分は数えず、空の二杯を重ねた。',b('juice.drink'),all(held('clubGlass',actor(O)),fact('juice.drink'),held('clubCups',place('clubDrink'))),[transfer('clubCups',place('clubDrink'),actor(O))]);
 travel(O,'clubExit',ca(b('juice.tidy'),cn(b('juice.end'))));
 step(O,'juice.end','clubExit','杯を収めて配布を記録する','「ソフィー、バート。二人で二杯。これでぴったり」オリーブが二つの杯を片付けた。',b('juice.tidy'),all(held('clubCups',actor(O)),held('clubGlass',actor(O))),[transfer('clubGlass',actor(O),place('clubExit')),transfer('clubCups',actor(O),place('clubExit')),emit('life.'+O,[O],'clubExit')]);
}
