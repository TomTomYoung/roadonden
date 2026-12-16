import {P} from '../content/dinner.ts';
import type {WorldState} from '../core/types.ts';

// No changes to world state. The half-ticket route can resume from a detour or a save.
export function ticketGuide(s:WorldState){
  const p=s.actors[P]!;
  const knows=(id:string)=>p.beliefs[id]?.stance==='believe';
  const did=(id:string)=>s.events.some(e=>e.type==='engine.action.finished'&&e.actorIds.includes(P)&&e.payload.actionId===id);
  const step=(to:string,who:string,action:string,tip:string,stage=1)=>({to,who,action,tip,stage});
  if(s.knownCompletions.C035||knows('queue.play'))
    return step('','','','ジャックが石けりのマスに横棒の七を書きました。半券にあった、お母さんの字と同じです。',8);
  if(did('queue.showStub')||knows('queue.released')||knows('queue.met')||s.actors.C035!.locationId==='hopscotch')
    return step('hopscotch','','','白い輪を離れたジャックを、石けり広場で見届けましょう。');
  if(p.accepted['queue.mother']||did('offer.queue.mother'))
    return step('breadLine','','','お母さんがパン屋で七番を取って戻ってきます。ジャックのそばで少し待ってみましょう。');
  if(s.objects.lineStub!.custody.kind==='actor'&&s.objects.lineStub!.custody.id===P)
    return step('breadLine','C035','queue.showStub','半券にある横棒の入った七を、ジャックに見せましょう。');
  if(p.accepted['queue.courier']||did('offer.queue.courier'))
    return step('bakery','C029','queue.takeStub','店先でヘイゼルが番号札を取るのを待ち、半券を預かりましょう。');
  if(did('queue.tell')||knows('queue.ticket'))
    return step('breadLine','C029','offer.queue.courier','母の伝言を届けますか。お母さん自身に迎えに行ってもらうこともできます。');
  if(knows('queue.policy'))
    return step('breadLine','C029','queue.tell','番号札があれば列を離れられます。ヘイゼルに教えましょう。');
  if(!knows('queue.promise'))return step('breadLine','C035','queue.askJack','石けりをしたいのに、白い輪から片足も出さない子がいます。');
  if(!knows('queue.old'))return step('breadLine','C029','queue.askHazel','お母さんのヘイゼルは、どうして二人分の場所を取っているのでしょう。');
  return step('bakery','C026','queue.askGiles','ジャイルズに、今日も列を離れると最後尾なのか聞いてみましょう。');
}

export function marketWalks(s:WorldState){
  const p=s.actors[P]!;
  const knows=(id:string)=>p.beliefs[id]?.stance==='believe';
  const held=(id:string)=>{const o=s.objects[id]!.custody;return o.kind==='actor'&&o.id===P;};
  const person=(who:string)=>s.actors[who]!.locationId;
  const walks:{id:string;title:string;tip:string;to:string}[]=[];
  const add=(id:string,title:string,tip:string,to:string)=>walks.push({id,title,tip,to});
  const did=(id:string)=>s.events.some(e=>e.type==='engine.action.finished'&&e.payload.actionId===id&&e.actorIds.includes(P));
  add('C035','七番の半券',ticketGuide(s).tip,'breadLine');
  add('C036','銅貨一枚の朝ごはん',
    held('priceCard')?'切り売りの札を、ベンチの前に掛けてみましょう。':
    knows('nina.verdict')?'耳がぱりんと鳴るまで楽しんだそうです。':
    knows('nina.eat')?'最後に残した耳の感想を、ニーナに聞いてみましょう。':
    knows('nina.choice')?'ニーナは耳のついた一切れを選びました。焼き上がりはパン屋へ。':
    knows('nina.price')?'ベンチのニーナにも、一切れの値段がわかるように。':
    knows('nina.budget')?'一斤だと高すぎます。耳だけでも買えるか店主に聞いてみましょう。':'一斤四枚。ベンチの人が握っているのは、たった一枚。',
    held('priceCard')?'marketBench':knows('nina.budget')&&!knows('nina.price')?'bakery':person('C036'));
  const vent=(p.accepted['bread.traditional']||p.accepted['bread.gauge'])&&!p.accepted['heat.elsie'];
  add('C026','焦げるのは、いつも同じ端',
    knows('bread.finished')?'初釜を終えたパン屋で、残りのパンを味わえます。':
    knows('nina.verdict')?'ニーナから預かった伝言をパン屋へ。':
    knows('bread.baked')?'自分で一切れ味わうか、食べ終えたニーナの感想をパン屋へ。':
    knows('heat.traced')?'干し場で見たことを二人に伝え、現場で確かめる相談を。':
    knows('bread.marks')?'焼け跡を店主に伝え、焼き具合の確かめ方を相談したら、裏の排気口へ。':
    '買い物客が待っています。窯の目盛板とパン屋の裏の物干しに手掛かりが。',
    vent?'bakeYard':'bakery');
  const hungry=held('applePie')||held('plumPie');
  add('C030','四時で閉まるパイ屋台',
    hungry?'紙が温かいうちに、ベンチでひと休み。':
    knows('pie.sold')?'車輪の跡は二本のまま。ここでパイが売れました。':
    knows('pie.posted')?'屋台の人にも新しい札を読んでもらいましょう。':
    knows('pie.today')?'市場通りで古い札を書き写している人がいます。':
    knows('pie.traffic')?'鐘のあとに見た客のことを、ジュードに伝えましょう。':
    '行列が残るのに屋台は店じまい。パン屋で営業時間を聞くか、列を観察してみましょう。',
    hungry?'marketBench':knows('pie.today')&&!knows('pie.posted')?'avenue.1':'pieStand');
  add('C027','消えた一目盛り',
    knows('mill.grind')?'粉ひきの仕事が始まりました。結び目はもうひとつで十分。':
    knows('mill.test')?'結果は粉ひきと、隣の保管室で袋を結び直す人の両方に。':'粉ひきの秤。左右の皿に同じ分銅を置くとどうなるでしょう。',
    did('mill.show')&&!did('mill.invite')?'grain':'mill');
  add('C028','雨だれの下の粉袋',
    knows('tom.delivered')?'棚には青紐と白紐の二袋。足元に荷物はありません。':
    knows('tom.dry')?'一袋ずつ運ぶか、洗濯屋の黄色い布を借りるか、飲料店の裏口を使うか。':'雨粒はどこに落ちているのか。トムと一緒に袋の底を確かめましょう。','drip');
  add('C032','蓋は二つ、底も二つ',
    knows('keg.closed')?'赤い樽は修理待ち。屋根の下を通れるようになりました。':
    knows('keg.damage')?'印の意味はヴィクターへ。底板の傷はグレースへ。':
    knows('keg.marks')?'隣の受付でグレースに、赤い一本線の意味を聞きましょう。':'何度数えても返される樽。飲料店で底の印を調べてみましょう。',
    knows('keg.marks')&&!knows('keg.damage')?person('C033'):'drinks');
  return walks;
}
