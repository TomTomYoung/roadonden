import type {WorldState} from '../core/types.ts';
import {loomGuide} from './loom-guide.ts';
import {endings,lastLine} from '../content/theatre.ts';

export function theatreGuide(s:WorldState){
  const knows=(id:string)=>s.actors.player!.beliefs[id]?.stance==='believe';
  const done=new Set(s.events.filter(e=>e.type==='engine.action.finished'&&e.actorIds.includes('player')).map(e=>e.payload.actionId));
  const next=(to:string,tip:string,action='',who='',stage=1)=>({to,tip,action,who,stage});
  if(knows('cup.review')||s.knownCompletions.C070)return next('','半券の裏に返事が一つ。明日の台本は確認室に、ヴェラは片付けを終えたら出演者の住戸に。','','',8);
  if(knows('cup.played')||s.knownCompletions.C069)return next('audience','ジュリアンは、客席で傘を置いた人の答えを待っています。半券の裏を見届けましょう。');
  if(!knows('cup.want'))return next('dressing','閉店した喫茶店。最後の客が傘を開いた時、店主は何をしたかったのでしょう。','cup.askV','C069');
  if(!knows('cup.time'))return next('script','十二頁に引いた赤い線と、役名の横の赤い丸。作者に理由を尋ねましょう。','cup.askJ','C070');
  if(!done.has('cup.visit'))return next('script','店主が残したかった一瞬を、ジュリアンに伝えましょう。','cup.visit','C070');
  if(!knows('cup.compare')&&!done.has('cup.start'))return next('dressing','赤い頁が届くのを待ち、二人と一緒に原稿を見比べましょう。');
  if(!done.has('cup.start'))return next('rehearsal','二人が舞台工房に着いたら、削る前と後を通して計りましょう。','cup.start');
  const pick=endings.find(e=>done.has('choose.'+e.id));
  if(!pick){
    if(!knows('trial.line'))return next('rehearsal','原稿、削除稿、四拍の間、短い台詞。傘を持った客がどこで足を止めるか、見てみましょう。');
    return next('rehearsal','傘を置きたくなったのはどちらの読みでしたか。二通りの感想から選べます。','choose.pause','C069');
  }
  if(!knows('cup.bound'))return next('rehearsal','役名の丸はヴェラの手で。二人が署名し、正本を綴じるのを待ちます。');
  if(!knows('hem.start')&&!s.knownCompletions.C071)return loomGuide(s,'curtain');
  if(knows('hem.down'))return next('stage','緞帳が下りています。次の回の幕を上げましょう。','hem.encoreUp');
  const lamp='cup.light.'+pick.id;
  if(!done.has(lamp))return next('stage','作者が灯りを運んできたら、オーレンと'+pick.light+'を照らす時間を試します。古い消灯の合図も試せます。',lamp,'C071');
  if(!done.has('cup.call'))return next('wings','開演の合図はもう終わっています。袖で待つヴェラに、雨がやむところを伝えましょう。','cup.call','C069');
  return next('stage','客席の緑の灯を待ちます。雨がやんだら、'+pick.cue+'。');
}

// The playbill only includes entries the player has seen or received.
export function scriptNotes(s:WorldState){
  const knows=(id:string)=>s.actors.player!.beliefs[id]?.stance==='believe';
  const rows:string[][]=[];
  if(knows('cup.compare'))rows.push(['初稿','「'+lastLine+'」'],['赤字','「閉店です」　暗転']);
  if(knows('cup.long'))rows.push(['計時','初稿 8秒'+(knows('cup.cut')?'　／　赤字 2秒':'')+'　／　持ち時間 6秒']);
  for(const e of endings){
    if(knows('trial.'+e.id))rows.push([e.seconds+'秒',e.play]);
    if(knows('bound.'+e.id))rows.push(['採用',e.title+'　／　'+e.light+'を照らす。'+e.cue+'。']);
    if(knows('response.'+e.id))rows.push(['半券',e.reply]);
  }
  return rows;
}

// Show only the line being played where the player is standing. No skipped time on re-opening the guide.
export function performanceCue(action:string,ticks:number){
  if(action==='cup.long')return ticks>=60?'カーン。次の組の鐘が、店主の声に重なった。':'「'+lastLine+'」';
  if(action==='cup.cut'||action==='cup.blackout')return '「閉店です」　客は傘を開いた。';
  if(action.startsWith('cup.light.'))return action.endsWith('pause')?'テーブルの端に、カップ二つ分の明かり。':'横を向くと、唇に光が当たる。';
  if(ticks<15)return '「閉店です」　店主は札を裏返した。';
  if(action.endsWith('pause')){
    if(ticks<38)return '客は傘に手をかけた。店主が自分のカップを出す。';
    return 'もう一客。取っ手を、そっと相手のほうへ。';
  }
  return ticks<28?'客が傘を取る。店主は一度、唇を結んだ。':'「今度は、私と。」　店主は客の隣に座った。';
}
