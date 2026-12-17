import type {WorldState} from '../core/types.ts';

export const schoolStories=[
 ['voice','C060','一人ぶんの客席','発表は終わったのに、赤い幕の下から、小さな靴が二つのぞいています。'],
 ['juice','C061','ソフィーは何人？','あと一杯。コップの数と名簿の数が、どうしても合いません。'],
 ['paint','C063','待って、舟が流れる','出口で全員が足止め。窓辺の先生は、誰を呼び止めたのでしょう。'],
 ['bell','C059','おしまいの札','名簿の空欄はひとつ。残る子を見守る人が決まれば、発表を終えられます。'],
 ['meet','C065','赤い鞄を追いかけて','正面と裏。相手を探しに行くたびに、ちょうど入れ違います。'],
 ['duty','C062','最後の椅子','絵の受け取り、終了札、親子の引渡しを順に確かめる、退出当番の連作です。'],
 ['roll','C068','橋の下の町','本を抜けばビー玉が落ちる。玉を押せば器を飛び越える。二人を手伝いましょう。']
] as const;
export type SchoolStory=typeof schoolStories[number][0];
export function isSchool(key:string):key is SchoolStory{return schoolStories.some(s=>s[0]===key);}
export function schoolGuide(s:WorldState,id:SchoolStory){
 const player=s.actors.player!,knows=(key:string)=>player.beliefs[key]?.stance==='believe';
 const completed=new Set(s.events.filter(e=>e.type==='engine.action.finished'&&e.actorIds.includes('player')).map(e=>e.payload.actionId));
 const did=(key:string)=>completed.has(key);
 const scene=(to:string,tip:string,action='',who='',stage=1)=>({to,tip,action,who,stage});
 const end=(tip:string)=>scene('',tip,'','',8);
 const stage=()=>{
  if(!did('club.shoes'))return scene('clubStage','幕を開けず、少し離れて足元を見てみましょう。','club.shoes');
  return scene('clubStage','赤い靴のそばへ。発表の話は本人から切り出すまで待ちます。','club.ask','C060');
 };
 const bell=()=>{
  if(knows('club.close')||s.knownCompletions.C059)return end('札が裏返りました。発表が終わっても、ここにいていいのです。');
  if(!knows('club.line'))return stage();
  if(!did('club.note'))return scene('clubExit','本人が伝えてほしいと言ったことだけ、名簿に残しましょう。','club.note');
  return scene('clubExit','アイダが工作机から戻り、窓辺のミナに引き継ぎます。札が返るまで出口で待ちましょう。');
 };
 const paint=()=>{
  if(knows('paint.shelf')||s.knownCompletions.C063)return end('舟の絵は窓辺。持ち主は、身軽に帰れます。');
  if(!knows('paint.stop'))return scene('clubExit','出口の椅子が足りなくなりそうです。誰の指示でしょう。','paint.ask','C062');
  if(!knows('paint.wet'))return scene('clubDry','窓辺で絵を守っているミナに、事情を聞きましょう。','paint.askM','C063');
  if(!did('paint.report'))return scene('clubDry','出口でみんなが待っていることを、ミナは知りません。','paint.report','C063');
  return scene('clubDry','ミナが札を添えるまで、窓辺で見届けましょう。');
 };
 const meet=()=>{
  if(knows('meet.home')||s.knownCompletions.C065)return end('今度は二人並んで、南の住宅路を歩いています。');
  const key=did('meet.back')?'back':did('meet.front')?'front':'';
  const here=player.locationId,atBack=here==='pickupBack',near=atBack?here:'pickupFront';
  if(!key){
   if(!knows('meet.child'))return scene(near,'ソフィーは二つの待合を往復します。片方で待ち、来たら声をかけましょう。','meet.ask','C065');
   return scene(near,'いまいる待合で、ソフィーに待ってもらいましょう。',atBack?'meet.back':'meet.front','C065');
  }
  const other=key==='front'?'pickupBack':'pickupFront';
  if(!knows('meet.parent'))return scene(other,'もう一つの待合でグレアムを待ち、約束を聞きます。','meet.askG','C066');
  const tell='meet.'+key+'.tell';
  if(!did(tell))return scene(other,'ソフィー自身が決めた場所を伝えましょう。',tell,'C066');
  return scene('south.3','親子が合流し、廊下の台に署名して出てくるのを南の住宅路で待ちましょう。');
 };
 switch(id){
 case 'voice':
  if(knows('club.reply')||s.knownCompletions.C060)return end('川が静かなわけを知る人が、もう一人増えました。');
  if(!knows('club.line'))return stage();
  if(!did('club.listen')&&!did('club.paper'))return scene('clubStage','隣で聞くか、先に台本を預かるか。どちらでも一人だけの客席です。','club.listen','C060');
  if(!did('club.read'))return scene('clubStage','台詞の最後を、バートに任せましょう。','club.read','C060');
  return scene('clubStage','どんな川が見えたか、本人に返してあげてください。',did('club.paper')?'club.reply.paper':'club.reply.listen','C060');
 case 'juice':
  if(knows('juice.end')||s.knownCompletions.C061)return end('名簿は三行。飲み終えたコップは、ちょうど二つ。');
  if(!knows('juice.short'))return scene('clubDrink','何度数えても合わない名前を聞きます。','juice.ask','C061');
  if(!did('juice.check'))return scene('clubDrink','児童欄と来客欄、それから戻ってきたコップを見比べます。','juice.check');
  if(!did('juice.tell'))return scene('clubDrink','もう飲んだ子と、これから飲む子を伝えましょう。','juice.tell','C061');
  return scene('clubExit','オリーブが一階で最後の一杯を渡し、三階に杯を片付けに来るまで待ちます。');
 case 'paint':return paint();
 case 'bell':return bell();
 case 'meet':return meet();
 case 'duty':
  if(knows('paint.off')||s.knownCompletions.C062)return end('腕章を外して、最後の椅子に座ったのはフィリップでした。');
  if(!did('paint.clear')){
   if(!knows('paint.shelf'))return paint();
   return scene('clubExit','絵の受取札を退出当番に伝えましょう。','paint.clear','C062');
  }
  if(bell().stage!==8)return bell();
  if(meet().stage!==8)return meet();
  return scene('T.hall1','二つの待合の間の廊下で、退出当番が署名を確かめるのを見届けます。');
 case 'roll':
  if(knows('roll.return')&&knows('roll.goal'))return end('本は棚へ。橋はそのまま。緑の玉は器の中です。');
  if(!knows('roll.library'))return scene('clubBooks','貸出票に本の厚みまで書き込むのはなぜでしょう。','roll.askL','C067');
  if(!knows('roll.push'))return scene('playRoom','アーチーの試投を一度見せてもらいましょう。','roll.askA','C068');
  if(!did('roll.mark'))return scene('playRoom','押さずに転がるところに、印を残しましょう。','roll.mark');
  if(!did('roll.invite'))return scene('playRoom','本と同じ厚さの板があると伝えます。','roll.invite','C068');
  if(!knows('roll.ok'))return scene('playRoom','アーチーが橋を支えるのを待ちます。');
  if(!did('roll.fetch'))return scene('clubBooks','本人の返事をルーシーに伝え、板を持ってきてもらいます。','roll.fetch','C067');
  if(!did('roll.show'))return scene('playRoom','本が板に替わったら、最初に付けた印を見せましょう。','roll.show','C068');
  if(!knows('roll.goal'))return scene('playRoom','アーチーが器の位置を決め、玉を離すところまで見届けましょう。');
  return scene('reading','東の本と手紙の店へ。ルーシーが背表紙を確認して本を棚へ戻すまで待ちます。');
 }
}
