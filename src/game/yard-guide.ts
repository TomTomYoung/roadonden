import type {WorldState} from '../core/types.ts';

export const yardStories=[
  ['boat','C043','小舟の運賃','何度押しても帰ってくる舟。黄色い浮きで誰かが待っています。'],
  ['net','C042','黄色いひと目','配送係が来ると、網を引き寄せる道具係。白線の四隅を見てみましょう。'],
  ['wash','C041','指の内側の小舟','水を足しても見えない指輪。波が一度だけ消えるのを待ちます。'],
  ['lane','C046','最後の一人の顔','通行人が途切れるまで、誘導の帯を返せない人がいます。'],
  ['skiff','C047','長靴の中の海','模型船の見習いが、借りた長靴を逆さにして立っています。'],
  ['tow','C040','風呂に行きたい牽引車','曲がり角の向こうで、誰が荷車を引き受けたのでしょう。'],
  ['haul','C038','四輪ぶんの白線','網と洗い場と横断路。三つの話がつながる、少し長い配達です。']
] as const;
export type YardStory=typeof yardStories[number][0]|'fare';
export function fareUnlocked(s:WorldState){
 const knows=(key:string)=>s.actors.player!.beliefs[key]?.stance==='believe';
 return !!s.facts['fare.pocket']||!!s.facts['fare.asked']||
   (knows('boat.home')&&knows('wash.done')&&(knows('haul.park')||!!s.knownCompletions.C038));
}
export function yardGuide(s:WorldState,id:YardStory){
  const p=s.actors.player!;
  const knows=(key:string)=>p.beliefs[key]?.stance==='believe';
  const done=(who:string,key:string)=>!!s.knownCompletions[who]||knows(key);
  const log=new Set(s.events.filter(e=>e.type==='engine.action.finished'&&e.actorIds.includes('player')).map(e=>e.payload.actionId));
  const did=(key:string)=>log.has(key);
  const scene=(to:string,tip:string,action='',who='',stage=1)=>({to,tip,action,who,stage});
  const end=(tip:string)=>scene('',tip,'','',8);
  const wash='cartWash',bay='cartBay',lane='freightWalk',low='freightLow',garage='cartGarage',roof='N.roof';
  if(id==='fare'){
    if(did('fare.keep'))return end('ジューンが描いた小さなお客さん。手帳を開いて乗船券を見てみましょう。');
    if(did('fare.story'))return scene(roof,'赤い帆の下にお客さんを描き終えるのを待ちましょう。','fare.keep','C043');
    if(did('fare.paper'))return scene(roof,'指輪に入るほどの舟の話を、屋上の船長にも聞かせてあげましょう。','fare.story','C043');
    if(!did('lift.sendPaper'))return scene(low,'絵の具だけでは絵は描けません。アガサに次の便を頼んでみましょう。','lift.sendPaper','C037');
    return scene('freightHigh','画用紙が届いたら、余白を少しだけ分けてもらいましょう。','fare.paper','C039');
  }
  if(id==='boat'){
    if(done('C043','boat.home'))return end('「お客さん、帰りは歩いていくって」　鉢の土に小さな足跡が続いています。');
    if(p.accepted['boat.launch']||p.accepted['boat.buoy'])return scene(roof,knows('boat.arrived')?'黄色い浮きにコツン。お客さんを岸に降ろすまで、もう少し。':'押さずに指を離したジューン。赤い帆がどこへ行くか見届けましょう。');
    if(did('boat.tell'))return scene(roof,'舟を出す場所を変えてみましょう。浮きのほうを動かす方法もあります。','offer.boat.launch','C043');
    if(knows('boat.leaf'))return scene(roof,'葉っぱがどちらの角を通ったか、ジューンと見比べましょう。','boat.tell','C043');
    if(knows('boat.wrong'))return scene(roof,'舟より軽いものを水に浮かべたら、流れが見えそうです。','boat.leaf');
    return scene(roof,'赤い帆の舟を何度も押している子に、話を聞きましょう。','boat.ask','C043');
  }
  if(id==='net'||(id==='haul'&&!knows('net.lift')&&!did('haul.driver'))){
    if(done('C042','net.away')&&id==='net')return end('赤い縁に黄色がひと目。明日は、そこが狙い目です。');
    if(knows('net.lift'))return scene('netDry','木陰で網を乾かして繕ったら、ウォルターは用具箱まで戻ってきます。');
    if(p.accepted['net.move'])return scene(bay,'網が白線から離れるところを見届けましょう。');
    if(!did('net.ask'))return scene(bay,'白線の前で網を握りしめるウォルターに声をかけましょう。','net.ask','C042');
    if(!did('net.tell.driver')&&!did('net.tell.marks')){
      if(knows('net.wheels'))return scene(bay,'配送係が借りたいものを伝えましょう。','net.tell.driver','C042');
      if(knows('net.tracks'))return scene(bay,'白い枠の用途をウォルターに教えましょう。','net.tell.marks','C042');
      return scene(bay,'四隅の黒い跡を調べるか、台車の整備庫で直接尋ねてみましょう。','net.tracks');
    }
    if(!knows('net.mat'))return scene('netMat','砂を噛ませず、半分ずつ網を直せる場所を作りましょう。','net.mat');
    if(!did('net.tellMat'))return scene(bay,'敷物の幅を伝えましょう。','net.tellMat','C042');
    return scene(bay,'木陰ならひと目ずつ直せそうです。','offer.net.move','C042');
  }
  if(id==='tow'){
    if(done('C040','tow.clean'))return end('タイヤの白い粉もすっかり落ちました。今度はマーティンが汗を流す番です。');
    if(did('tow.tell'))return scene(garage,'牽引車が戻ったら、タイヤの手入れまで見届けましょう。');
    if(knows('tow.slip'))return scene('cross.2','受け取った控えを角の手前まで届けましょう。','tow.tell','C040');
    if(!knows('tow.trace'))return scene('back.2','牽引具の先の荷札を探しましょう。','tow.trace');
    if(s.actors.C038!.locationId!==garage&&p.locationId===garage&&s.facts['haul.load'])return scene(garage,'配送係の残した控えを探しましょう。','tow.copy');
    if(!did('tow.notice'))return scene(garage,'荷車の引受けをルーファスに相談しましょう。','tow.notice','C038');
    return scene(garage,'マーティンに見せる預かり札をもらいましょう。','tow.slip','C038');
  }
  if(id==='skiff'){
    if(done('C047','skiff.return'))return end('青い船は屋上に、長靴は靴店に。どちらにも水は残っていません。');
    if(p.accepted['skiff.try'])return scene('shoe','試験台で直した船を屋上で確かめたら、ダニエルが靴店に来ます。');
    if(!knows('skiff.secret'))return scene('washBoots','長靴の洗い場で、ダニエルが言い出せないことを聞きましょう。','skiff.ask','C047');
    if(!knows('skiff.box'))return scene('shoe','レオに尋ねるか、店先の返却票を読んでみましょう。','skiff.slip');
    if(!did('skiff.tell'))return scene('washBoots','長靴を返す方法を教えましょう。','skiff.tell','C047');
    return scene('washBoots','青い船のどこから漏れているか調べてもらいましょう。','offer.skiff.try','C047');
  }
  if(id==='wash'||(id==='haul'&&!knows('wash.clear')&&!did('offer.haul.agree'))){
    if(done('C041','wash.done'))return end('指輪の内側に彫ってあったのは一艘の小舟。帆は、これから二人で。');
    if(!knows('wash.lost'))return scene(wash,'青い桶に水を足している人に、探し物を聞いてみましょう。','wash.ask','C041');
    if(!p.accepted['wash.pause'])return scene(wash,'水を足す手を一度休めてもらいましょう。','offer.wash.pause','C041');
    if(!knows('wash.clear'))return scene(wash,'波が引き、床の黄色い線が現れるのを待ちましょう。');
    if(!knows('wash.glint'))return scene(wash,'桶の縁に、きらりと光るものがありました。','wash.glint');
    if(!did('wash.tip'))return scene(wash,'金色の影を指さして教えましょう。','wash.tip','C041');
    return scene(wash,'指輪が手に戻ったら、いつものように桶を伏せるまで。');
  }
  if(id==='lane'||(!knows('lane.return')&&!did('offer.haul.agree'))){
    if(done('C046','lane.off'))return end('記録簿の「最後の一人」の欄に、小さくあなたの似顔絵が描かれていました。');
    if(knows('lane.return'))return scene('freightOffice','帯を返したクララが記録室に何を書くのか見届けましょう。');
    if(did('lane.exit.0'))return scene(wash,'クララが帯をエイダに引き継ぐのを待ちましょう。');
    if(!knows('lane.last'))return scene(lane,'帯を持って立ち続けているクララに話を聞きましょう。','lane.ask','C046');
    if(!did('lane.tell'))return scene(wash,'クララが誰を待っているかエイダに知らせましょう。','lane.tell','C039');
    if(!knows('lane.mark'))return scene(wash,'洗い場側の待機札に書き込む案内を見ましょう。');
    if(!did('lane.reply'))return scene(lane,'今度は自分が最後の一人になると伝えましょう。','lane.reply','C046');
    if(!p.accepted['lane.escort'])return scene(lane,'洗い場まで一緒に渡る相談をしましょう。','offer.lane.escort','C046');
    return scene(lane,'反対側にも札が立ったら、二人で線の向こうまで歩きましょう。','lane.exit.0');
  }
  if(done('C038','haul.park'))return end('車輪が四つ、白い枠の中に。荷受けでは次の便も頼めます。');
  if(!did('haul.driver'))return scene(garage,'網を移したことを配送係に伝えましょう。','haul.driver','C038');
  if(!knows('lift.plan'))return scene(low,'下の荷受けで、アガサに届け先と合図を聞きましょう。','haul.ask','C037');
  if(!p.accepted['haul.call'])return scene(low,'三人で話せるよう、洗い場に来てもらいましょう。','offer.haul.call','C037');
  if(!did('offer.haul.agree'))return scene(wash,'白線を見たルーファスとアガサが来たら、エイダと三人で合図を確認します。','offer.haul.agree');
  if(!knows('lane.open')){
    if(knows('haul.halt')||knows('haul.check'))return scene(wash,'車輪が止まり、位置が確かめられたら再開できます。','haul.blue');
    return scene(wash,'横断路の外で待ちましょう。車輪が四つ通り過ぎたら、歩行者の道が戻ります。');
  }
  if(knows('lift.halt')||knows('lift.check'))return scene(low,'下の荷受けで荷台の現在地と合図を確かめましょう。','lift.blue');
  if(!knows('lift.normal'))return scene(low,'上の受領票に印がつき、空の荷台が戻るところまで見届けましょう。');
  return scene(bay,'休んでいるルーファスに、白線の幅はどうだったか聞いてみましょう。');
}
