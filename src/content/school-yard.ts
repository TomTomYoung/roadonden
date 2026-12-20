import {marketActions,type Tools} from './market.ts';
import {journey} from './journeys.ts';

const S='C065',G='C066',L='C067',A='C068';
export function installPickup(t:Tools){
 const {P,prop,local,clue,at,all,fact,knows,set,b,ca,cn,travel,searchLoop,talk,interaction,emit}=t;
 const {step,relay,either}=marketActions(t);
 const waiting=either(b('meet.front'),b('meet.back'));
 searchLoop(S,['pickupFront','pickupBack'],waiting);
 searchLoop(G,['pickupBack','pickupFront'],waiting);
 talk('meet.ask',S,'今度はどこで待とうか',['meet.child'],'「走ってると、どっちにいたか忘れちゃう。今いる方で、待ってていい？」',all(fact('meet.front',false),fact('meet.back',false)));
 talk('meet.askG',G,'迎えの約束を聞く',['meet.parent'],'「正面と聞いたんだが、入れ違いみたいだ。会えたら、あの子のいる方へ行くよ」',fact('meet.sign',false));
 for(const [key,other,where,name] of [['front','back','pickupFront','正面'],['back','front','pickupBack','裏']] as const){
  const pid='meet.'+key,met=pid+'.met';
  prop(pid,'ソフィー本人が'+name+'の待合で待つと決めた。');
  clue(pid,where,[S,P]);
  interaction(pid,name+'で待っていて。迎えの人に知らせてくる',{who:S},
   all(at(S,where),knows(P,'meet.child'),fact(pid,false),fact('meet.'+other,false)),
   [set(pid)],'「じゃあ、ここ。もう動かない。'+name+'の待合って言ってね」',2,true);
  relay(pid+'.tell',G,pid,'ソフィーが'+name+'で待つと伝える','「わかった。今度こそ、そこへ迎えに行こう」',knows(P,'meet.parent'));
  for(const who of [G,S])travel(who,where,ca(b(pid),cn(b(met))),65);
  step([G,S],met,where,'鞄の持ち主と迎えの人が顔を合わせる','「いた！」「いたね」。同じ言葉で、二人が同時に笑った。',b(pid),
   all(fact(pid),knows(G,pid),knows(S,pid)));
  journey(t,{id:pid+'.pair',actors:[G,S],leader:G,points:[where,'T.hall1'],choice:b(met),guard:fact(met),label:'二人並んで引渡しの台へ'});
 }
 step([G,S],'meet.sign','T.hall1','二人で引渡しの欄に名前を書く','正面と裏の待合を結ぶ廊下に、ソフィーとグレアムの二人の署名が並んだ。',
  either(b('meet.front.met'),b('meet.back.met')),t.any(fact('meet.front.met'),fact('meet.back.met')),[],20);
 local('meet.home','二人が並んで南の住宅路へ出た。赤い鞄が一歩ごとに弾んでいる。','south.3');
 journey(t,{id:'meet.depart',actors:[G,S],leader:G,points:['T.hall1','south.3'],choice:b('meet.sign'),guard:all(fact('meet.sign'),fact('meet.home',false)),label:'親子で帰路につく',
  finish:[set('meet.home'),emit('life.'+S,[S],'south.3'),emit('life.'+G,[G],'south.3')]});
}
export function installMarbles(t:Tools){
 const {P,at,all,fact,knows,b,ca,cn,travel,talk,actor,place,held,transfer,emit}=t;
 const {inspect,step,relay}=marketActions(t);
 talk('roll.askL',L,'本の厚みを測っているのは？',['roll.library'],'「本を抜くとビー玉が落っこちるの。ほら、この板、ちょうど同じ厚さでしょう」',at(L,'clubBooks'));
 talk('roll.askA',A,'ビー玉を転がしてもらう',['roll.push'],'「もっと強くすれば……あっ、またお皿を飛び越えた！」',fact('roll.goal',false));
 inspect('roll.mark','playRoom','指で押さずに離して、止まる所に印を付ける','緑の玉はすっと橋を渡り、器の指一本手前で止まった。',all(knows(P,'roll.push'),held('rollBall',actor(A))));
 relay('roll.invite',A,'roll.library','同じ厚みの板なら、橋を残せると話す','「本とぴったり同じ高さ？　じゃあ僕、端を持つよ。玉を落とさないように」',knows(P,'roll.mark'));
 step(A,'roll.ok','playRoom','本の端を支えて、交換を頼む','アーチーは本を両手で支えた。「この高さのままなら、板でいいよ」',b('roll.library'),fact('roll.mark'));
 relay('roll.fetch',L,'roll.ok','本人が橋を支えている間に板を持っていこう','「それなら、本の背を押さえなくても大丈夫ね」');
 step(L,'roll.pick','clubBooks','端材を抱える','ルーシーは本と同じ厚さの端材を持って階段を下りた。',b('roll.ok'),held('rollPlank',place('clubBooks')),[transfer('rollPlank',place('clubBooks'),actor(L))]);
 travel(L,'playRoom',ca(b('roll.pick'),cn(b('roll.swap'))));
 step([L,A],'roll.swap','playRoom','板を差し入れながら本を抜く','板と本の端をぴたりと合わせて横へ押す。玉は落ちなかった。本の角にも傷はない。',b('roll.pick'),
  all(fact('roll.ok'),held('rollPlank',actor(L)),held('rollBook',place('playRoom'))),[transfer('rollPlank',actor(L),place('playRoom')),transfer('rollBook',place('playRoom'),actor(L))],26);
 travel(L,'reading',ca(b('roll.swap'),cn(b('roll.return'))));
 step(L,'roll.return','reading','本の角と背を確かめ、棚へ返す','『橋の下の町』が棚へ戻った。貸出票の端に小さな緑の丸が描いてある。',b('roll.swap'),held('rollBook',actor(L)),[transfer('rollBook',actor(L),place('reading')),emit('life.'+L,[L],'reading')]);
 relay('roll.show',A,'roll.mark','止まった印を見せて、器の場所を任せる','「指一本、こっち。これならどうかな」',fact('roll.swap'));
 step(A,'roll.goal','playRoom','器をずらして坂の上からそっと離す','ことん。緑の玉が器の中を三周した。アーチーが両手を開いてみせた。「ね、押してないよ」',ca(b('roll.swap'),b('roll.mark')),
  all(held('rollPlank',place('playRoom')),held('rollBall',actor(A))),[transfer('rollBall',actor(A),place('playRoom')),emit('life.'+A,[A],'playRoom')],30);
}
