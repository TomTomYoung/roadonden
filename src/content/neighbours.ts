import type {Tools} from './market.ts';
import {marketActions} from './market.ts';
import {residentPlacements} from './resident-placements.ts';
import type {ActionEffect,Condition,WorldState} from '../core/types.ts';

const cast:Record<string,[string,string,string,string]>={
 C073:['顔を照らし、踊り手の目に光を入れない','光の輪で靴を追う','半歩ずつずれるんだ。印が見えないのかな','顔に光を当てるのに、顔を狙っちゃいけなかったんだね'],
 C074:['最後の一歩まで踊り続ける','目をかばって一小節目に戻る','あの白い丸に入ると、床がまっ白になるの','最後の一歩。音が鳴る前に、床が見えたの！'],
 C076:['友人の希望する席へ案内する','一列目に鞄を置く','一番に来て取ったの。ほら、真ん中！','あの席なら、私の手も舞台も一緒に見えるね'],
 C077:['身振りと口元が見える席で芝居を楽しむ','通路の斜め後ろから舞台を見る','最前列だと口元を見ているうちに、手が視界から外れちゃうんだ','椅子を引いたのは、あの子のほうだったね'],
 C078:['自分で舞台に出て一場面を演じる','袖の柱の陰で台詞をそらんじる','台詞はね、二番目からでも言えるよ。でも、最初の一歩が……','客席にお母さんがいたかどうかは、言い終わってから見たよ'],
 C079:['子役が受け取れる合図を出す','幕に口を寄せて囁く','客席には聞こえちゃいけない。もう少し小さい声でやろう','袖の絵を台本に描き込んだよ。次の人も使える'],
 C080:['清掃を引き継いで娘の舞台を客席から見る','箒をしまっては足跡を見に戻る','デイジーが出るのよ。あと一人分、あそこを掃けば……','あの足跡だけ、ちょっと残しておこうかな'],
 C081:['宛先と受領を確かめ、配達鞄を空にする','似た部屋番号を地図の上で辿る','呼鈴が鳴らないお宅。誰か受け取ってくれたかしら','帰りは鞄が軽くて、いつも右に傾くの'],
 C082:['返却の記録を補って貸出帳を閉じる','空欄を指先でたたく','一丁だけ足りない。刻印は三日月。私が打ったんだよ','最後の印を押した。インクが乾くまで、もうちょっとここにいよう'],
 C083:['父に近況を話し、見送る','長い便箋を小さく畳む','父さんに、元気です、って書いたらもう紙が足りない','最初に話したの、隣の犬のことだった'],
 C085:['正しい案内を掲示し、刷り直しを手渡す','印刷機の前で紙を揃える','訂正版、百枚。出来てから貼り替えるつもりです','一枚目を貼るまでが一番長かったな'],
 C086:['封筒と依頼内容を照合して訂正を届ける','二つの箱の頭文字を見直す','Ａの箱が二つ。散歩のお誘いと当番表、どっちがどっち？','今度からは、箱の横にも名前を書いておくわ'],
 C087:['自分の言葉で誘い、本人の返事を聞く','詩の韻を数える','一緒に歩きたい。これっぽっちのことを三枚も書いたよ','二行目から先は、歩きながら考えるよ'],
 C088:['誤配の理由を知り、自分で返事を決める','時報の当番表を裏返す','あの人の名で当番表だけ送ってくるなんて。私、鐘を鳴らし損ねた？','角までね、って言ったの。うん、角がいくつかは決めなかった'],
 C089:['本人指定の場所へ正しい賃金を届ける','合計を算盤でやり直す','Ｏ・フィンチと、荷受けのオーウェン。同じ人なら一袋で済むんだが','夕食時に戸を叩かずに済んだよ'],
 C091:['娘と挨拶して自分で出発を決める','空の郵便受けを覗く','字を書くのが好きな子なんだ。あの子が一行も寄こさないなんてね','返事は着いたらすぐ書くよ。一行でも'],
 C092:['家族の絵を手元に残して部屋を出る','絵と冬服を交互に出す','額だけなら入るのよ。でも、あの冬のコートだって……','膝に抱えて行くわ。この子たちも外が見えるように'],
 C093:['頼まれた肖像を描き終え、約束の宛先へ送る','モデルの手の位置を描き直す','さっきまで手を組んでたのに、もう荷造りを始めちゃった','今は、動いている手のほうを練習してるんだ'],
 C094:['荷を渡して台車を返却する','石畳を避けて迂回する','中身がきしむのよ。……空でも鳴る？','荷車の音より私の靴のほうがうるさいわ'],
 C095:['行き先を確かめて定期便で出発する','時計を早めては部屋に戻る','昨日より早く来たのに。今度はもっと早く来よう','ちゃんと来たね。まだ時計を早めたままだったよ'],
 C096:['席と荷の用途を確認し、担当便を出す','空席に向かって名前を呼ぼうとする','あと一人。名前がないから呼びようがないんです','あの一席、角の革がちょっと剥がれてたろう？'],
 C097:['荷札と旅客券を分けて窓口を閉める','名前のない一枚を掲げる','切符はあるの。見つからないのはお客様','切符にだって、乗る人のないのがあるんだね'],
 C098:['受付を引き継いで本の続きを開く','栞を挟んで裏口へ向かう','裏に回ってくるよ。彼女が来たら、ここで待っててって','三頁前から読み直したよ。誰が誰を待ってたんだか'],
 C099:['引継ぎ後、最初の用件を自分で処理する','入口で名札を付け直す','あの人、私を探してるかしら。私も探しに出たほうがいい？','一件目、私の字で書けました。ほら'],
 C100:['育てた株を携えて街を出る','大鉢を少し回しては持ち上げる','この木、最初は爪ほどの枝だったのよ。今じゃ戸を通らないの','植木鉢を渡すときはね、土が乾いてからがいいのよ']
};
export const lastWords=Object.fromEntries(Object.entries(cast).map(([id,r])=>[id,'「'+r[3]+'」']));
const home=(id:string)=>residentPlacements.find(p=>p.id===id)!.initialLocation;
export function registerNeighbours({person,object,c,actor,place}:Pick<Tools,'person'|'object'|'c'|'actor'|'place'>){
 for(const [id,[goal,routine]] of Object.entries(cast)){
  const p=residentPlacements.find(r=>r.id===id)!;
  const resident=person(id,p.name,p.initialLocation,goal,routine,['voice.'+id]);
  if(['C096','C099','C079','C076','C085'].includes(id)){
   const service='ordinary.'+id;c.services.push(service);resident.postGoalContract.serviceIds.push(service);
  }
 }
 for(const [id,name,owner,location] of [
  ['promptCloth','合図の白い布','C079','wings'],['doorBroom','通路の箒','C080','C080'],
  ['crescentTool','三日月の刻印のある鉋','C082','tools'],['wagePacket','オーウェンの賃金袋','C089','C089'],
  ['walkNote','散歩の誘いの訂正控え','C086','C086'],['travelPrint','訂正した運行案内','C085','C085'],
  ['familyPicture','家族の絵','C092','packing'],['winterCoat','冬のコート','C092','packing'],
  ['newPortrait','依頼された肖像','C093','C093'],['travelBox','乗場行きの小箱','C094','cartStore'],
  ['brassCart','真鍮の荷車','C094','cartStore'],['extraTicket','名前のない切符','C097','C097'],
  ['shiftBook','夜番の引継ぎ帳','C098','C098'],['cutting','根の出た小枝','C100','bRoof'],['oldTree','庭師の大鉢','C100','bRoof']
 ] as const)object(id,name,owner,location.startsWith('C0')?actor(location):place(location));
}

export interface Walk {key:string;title:string;lead:string;hint:string;spot:string;end:string;partner?:string;tip:string}
export const walks:Walk[]=[];
export function nextStop(w:Walk,s:WorldState){
 const saw=(k:string)=>s.actors.player!.beliefs[k]?.stance==='believe';
 const note=(to:string,tip:string)=>({to,tip,done:false});
 // Keep the focus on the second resident after an early handover by the first.
 const complete=saw(w.key+'.done')||!!(s.knownCompletions[w.lead]&&(!w.partner||s.knownCompletions[w.partner]));
 if(complete){
  const after:Record<string,string>={postbag:'sorting',poem:'avenue.4',case:'shuttle',early:'avenue.5',root:'avenue.5',parting:'shuttle'};
  return {to:after[w.key]??w.end,tip:'この先の暮らしを見に行く',done:true};
 }
 if(w.key==='sweep'&&saw('sweep.plan')&&!s.facts['cue.done'])return note('audience','デラと一緒に娘の出番を待つ。「一歩目の合図」も気にかけてみよう。');
 if(w.key==='postbag'&&saw('postbag.plan')&&!s.facts['nell.received']){
  const player=s.actors.player!,nell=s.actors.C013!;
  const atDoor=!!player.accepted['bell.entry']&&!!nell.accepted['bell.entry']&&!!s.actors.C084!.accepted['bell.entry'];
  const target=atDoor?'nell':'nellWindow';
  const custody=s.objects.nellLetter!.custody;
  if(custody.kind==='actor'&&custody.id==='player')return note(target,'ネル本人に、開封せずに手渡す');
  if(player.accepted['nell.delivery']&&nell.accepted['nell.delivery'])return note('mailShelf','受渡し棚で宛名を照合して一通だけ預かる');
  if(saw('nell.waits'))return note(target,'ネルに未開封のまま運ぶ約束をする');
  return note(target,atDoor?'台所でネルが待っている便りについて聞く':'側窓から用件を呼びかけ、ネルが来たら待っている便りの話を聞く');
 }
 if(saw(w.key+'.plan'))return {to:w.end,tip:'行き先で、本人たちの様子を見守る',done:false};
 if(!saw('voice.'+w.lead))return {to:home(w.lead),tip:w.hint,done:false};
 if(w.partner&&!saw('voice.'+w.partner))return note(home(w.partner),residentPlacements.find(p=>p.id===w.partner)!.name+'にも話を聞いてみる');
 if(!saw(w.key+'.look'))return {to:w.spot,tip:w.tip,done:false};
 return {to:home(w.lead),tip:'わかったことを持ち帰って相談する',done:false};
}

export function installNeighbours(t:Tools){
 const {P,prop,local,clue,c,at,ca,b,cn,travel,interaction,knows,greetings,all,fact,set,talk,emit,actor,place,transfer,held,any}=t;
 const {step,inspect}=marketActions(t);
 for(const [id,[,,line]] of Object.entries(cast)){
  greetings[id]='「'+line+'」'; prop('voice.'+id,line,true);
  talk('ask.'+id,id,'もう少し話を聞く',['voice.'+id],greetings[id]!,all(at(id,home(id)),{op:'not',condition:knows(P,'voice.'+id)}));
 }
 // Each walk is a lead, witness and scene. Its actors travel and work independently of the UI.
 type Option=[string,string,ActionEffect[]?,Condition?];
 function plan(w:Walk,look:string,options:Option[]){
  walks.push(w);
  const k=w.key,where=home(w.lead);
  inspect(k+'.look',w.spot,w.tip,look);
  local(k+'.plan',w.title+'の相談がまとまった。',where);
  for(const [i,[label,line,extra=[],guard=t.yes]] of options.entries()){
   const id=k+'.way'+i;local(id,line,where);
   interaction(id,label,{who:w.lead},all(at(w.lead,where),knows(P,k+'.look'),knows(P,'voice.'+w.lead),
    w.partner?knows(P,'voice.'+w.partner):t.yes,guard,fact(k+'.plan',false)),[set(id),set(k+'.plan'),...extra],line);
  }
 }
 const life=(id:string,where:string)=>emit('life.'+id,[id],where);
 const take=(obj:string,where:string,id:string)=>transfer(obj,place(where),actor(id));
 const drop=(obj:string,id:string,where:string)=>transfer(obj,actor(id),place(where));
 function move(id:string,to:string,when:string,until:string){
  travel(id,to,ca(b(when),cn(b(until))));
 }
 function group(ids:string[],where:string,when:string,k:string,action:string,words:string,effects:ActionEffect[],ticks=28,guard=t.yes){
  const ready=k+'.together';
  local(ready,'皆がその場にそろった。',where,false,all(...ids.map(id=>at(id,where)),fact(when),fact(k,false)));
  step(ids,k,where,action,words,ca(b(when),b(ready)),all(fact(when),fact(ready),guard),effects,ticks);
 }
 plan({key:'beam',title:'追いかけてくる光',lead:'C073',partner:'C074',hint:'靴の先を追う光が、いつも半歩ぶん遅れる。',spot:'stage',tip:'床の印に立って客席を見る',end:'stage'},
 '正面の灯が目に刺さる。少し斜めに立つと客席の奥まで見通せた。',[
 ['床の印を半歩ずらす','「新しい印から、二人で通してみよう」'],['斜め上から照らしてみる','「照明を横のレールへ移そう。印はそのまま」']]);
 move('C073','rehearsal','beam.plan','beam.agree');
 group(['C073','C074'],'rehearsal','beam.plan','beam.agree','床の印と光の角度を相談する','グウェンが頷いた。「一度、客席から見てくれる？」',[]);
 for(const id of ['C073','C074'])move(id,'stage','beam.agree','beam.done');
 group(['C073','C074'],'stage','beam.agree','beam.done','足元を見ながら一曲踊る','最後の一歩まで顔を上げられた。踊り終えたグウェンが照明席に一礼した。',[life('C073','stage'),life('C074','stage')],88);
 plan({key:'view',title:'一番いい席',lead:'C076',partner:'C077',hint:'最前列の真ん中に、鞄が一つ。',spot:'audience',tip:'最前列と斜め後ろで手の見え方を比べる',end:'audience'},
 '最前列からは舞台の縁が手元を隠す。斜め後ろなら役者の指先まで見えた。',[
 ['一緒に通路側の席を試す','エイモス「左の三列目。ここにしよう」'],['横向きの演技が見える右端を試す','エイモス「この角度なら、唇も読めるよ」']]);
 group(['C076','C077'],'audience','view.plan','view.seated','本人が選んだ席へ案内する','鞄は膝の上に。エイモスが腰を下ろした。', [life('C076','audience')]);
 step('C077','view.done','audience','幕間劇「椅子」を観る','椅子を引いた小さな手を、エイモスが真似て笑った。',b('view.seated'),fact('view.seated'),[life('C077','audience')],64);
 plan({key:'cue',title:'一歩目の合図',lead:'C079',partner:'C078',hint:'袖で囁く人と、最初の一歩を待つ子。',spot:'wings',tip:'柱の陰で合図を受けてみる',end:'stage'},
 '口元は柱の陰。手首から先だけが明かりの中に出ている。',[
 ['袖口に白い布を結ぶ','「この白が下がったら、だね」',[take('promptCloth','wings','C079')]],['手のひらを開いてみせる','「ぱっと花が咲くみたいにするのね」']]);
 move('C079','theatreDoor','cue.plan','cue.agree');
 group(['C079','C078'],'theatreDoor','cue.plan','cue.agree','デイジーに合図を選んでもらう','デイジーが同じ合図を返し、袖へ駆け出した。',[]);
 for(const id of ['C078','C079'])move(id,'stage','cue.agree','cue.done');
 group(['C078','C079'],'stage','cue.agree','cue.done','合図を受けて「椅子」を演じる','「ここ、空いてますよ」。女の子が椅子を引く。見えない客が座ると、椅子の脚が鳴った。',[life('C078','stage'),life('C079','stage')],82);
 plan({key:'sweep',title:'足跡ひとつ',lead:'C080',hint:'娘の出番が来ても、客席に座れない母。',spot:'theatreDoor',tip:'入口で開演前の清掃表を読む',end:'audience'},
 '責任者の署名の下に「入場後の足跡は終演後に」とある。',[
 ['終演後の欄をデラに見せる','「それなら箒を返して、あの席まで行けるわ」',[drop('doorBroom','C080','cleaning')]]]);
 move('C080','audience','sweep.plan','sweep.done');
 clue('cue.done','audience',['C080',P],fact('cue.done'));
 step('C080','sweep.done','audience','次の回で娘の芝居を観る','最後の一拍、母の拍手だけが少し遅れて聞こえた。',ca(b('sweep.plan'),b('cue.done')),fact('cue.done'),[life('C080','audience')],84);

 plan({key:'postbag',title:'空っぽの鞄',lead:'C081',hint:'何度も同じ宛先をたどる配達人。',spot:'nellWindow',tip:'側窓の刺繍と表札を見比べる',end:'mailShelf'},
 '窓辺の針山に「ネル・ステッチ」。受渡し棚の封筒と同じ名だ。',[
 ['ネルの窓と名前を配達簿に記す','「受領の控えが棚に戻ったら、鞄を閉じられるわ」']]);
 move('C081','mailShelf','postbag.plan','postbag.done');
 // Leave the existing letter unique. If the player has accepted Nell's errand, she keeps that contract.
 clue('nell.received','mailShelf',['C081',P],fact('nell.received'));
 step('C081','postbag.done','mailShelf','受領控えを綴じて鞄を閉じる','ネルの受領欄に刺繍糸が一本。ミリアムは空の鞄を肩に掛けた。',ca(b('postbag.plan'),b('nell.received')),all(fact('nell.received'),held('nellLetter',actor('C013'))),[life('C081','mailShelf')]);
 travel('C081','sorting',b('postbag.done'));
 plan({key:'plane',title:'三日月の鉋',lead:'C082',hint:'貸出帳の空欄を何度もなぞる指。',spot:'tools',tip:'工具箱の下段で刃の刻印を調べる',end:'accounts'},
 '刃に三日月。棚の返却札には昨日の日付と工房長の署名が並ぶ。',[
 ['刻印と返却札の写しを見せる','「僕の三日月だ。帳場で抜けた一行を足してくるよ」']]);
 move('C082','accounts','plane.plan','plane.done');
 step('C082','plane.done','accounts','受取日を記入して帳面を閉じる','空欄に昨日の日付が入り、貸出帳は書棚へ戻った。',b('plane.plan'),held('crescentTool',place('tools')),[life('C082','accounts')]);
 plan({key:'parting',title:'一行の手紙',lead:'C083',partner:'C091',hint:'机の下に丸めた便箋が山になっている。',spot:'letterDesk',tip:'便箋と短い伝言用紙を並べる',end:'stay1'},
 '「会いたい」の四文字なら、伝言用紙の一行にも収まる。',[
 ['時候の挨拶を省いた一行を父に見せに行く','「これだけ書いたら、続きは自分で言うわ」'],['便箋は置いて、手ぶらで会いに行く','「わたしの顔、見てもらうのが一番早いかも」']]);
 move('C083','stay1','parting.plan','parting.done');
 group(['C083','C091'],'stay1','parting.plan','parting.done','父と娘で今日の話をする','「犬がね、靴を片方だけ」「ああ、あの赤いのか」。父娘の話はそこから始まった。',[life('C083','stay1')],50);
 move('C091','shuttle','parting.done','parting.leave');
 step('C091','parting.leave','shuttle','娘に手を振り旅立つ','ローランドが発車口から手を振った。窓の向こうでも小さな手が揺れた。',b('parting.done'),fact('parting.done'),[life('C091','shuttle')]);
 plan({key:'printout',title:'百枚目を待たずに',lead:'C085',hint:'古い時刻表の上に糊の跡がある。',spot:'shuttleOffice',tip:'運行原簿で駅方面の発車分を確かめる',end:'shuttle'},
 '担当者の控えは毎時二十分発。旧版は毎時二分発とある。',[
 ['最初の一枚を先に掲示する','「紙が乾いた順に渡せばいいのか」']]);
 step('C085','printout.proof','print','原簿どおりに刷り直す','訂正した一枚を手に取った。',b('printout.plan'),fact('printout.plan'));
 move('C085','shuttle','printout.proof','printout.done');
 step('C085','printout.done','shuttle','旧案内を剥がし訂正版を渡す','駅方面は毎時二十分発。窓口に新しい案内が残った。',b('printout.proof'),held('travelPrint',actor('C085')),[drop('travelPrint','C085','shuttle'),life('C085','shuttle')]);
 plan({key:'initial',title:'ふたつのＡ',lead:'C086',hint:'隣り合う二つの仕分け箱。',spot:'proof',tip:'封を切らずに二枚の差出票を照合する',end:'notice'},
 'アルフ宛には当番の引継ぎ、エイヴァ宛には並木道。清書控えと差出票が逆だ。',[
 ['差出人の控えと二つの箱を照合する','「アルフさんの分は引継ぎ帳へ。もう一通は私が届けます」']]);
 move('C086','notice','initial.plan','initial.done');
 step('C086','initial.done','notice','正しい文面を本人指定の受取箱へ届ける','訂正控えが受取箱に残った。もう一通は夜番の引継ぎ帳に綴じてある。',b('initial.plan'),held('walkNote',actor('C086')),[drop('walkNote','C086','notice'),life('C086','notice')]);
 plan({key:'poem',title:'角までなら',lead:'C087',partner:'C088',hint:'詩を書くほど封筒が厚くなる。',spot:'bookshop',tip:'並木道の絵葉書を裏返す',end:'meeting'},
 '裏面の小さな地図には、本屋から最初の角まで歩いて二分とある。',[
 ['散歩に誘ったことを自分で話すよう勧める','「韻を踏まなくてもいいかな。ちょっと行ってくる」'],
 ['訂正された手紙を一緒に読むよう勧める','「受取箱に届いたんだね。今度は隣で読むよ」',[],knows(P,'initial.done')]]);
 move('C087','notice','poem.plan','poem.reply');
 group(['C087','C088'],'notice','poem.plan','poem.reply','誘いを口にして返事を待つ','「散歩？　じゃあ、角までなら」。青年は三枚目の詩をポケットに戻した。',[life('C087','notice')],35);
 for(const who of ['C087','C088'])move(who,'meeting','poem.reply','poem.done');
 group(['C088','C087'],'meeting','poem.reply','poem.done','二人で道を選ぶ','エイヴァが先に立ち、少しだけ遠い角を選んだ。',[life('C088','meeting')]);
 for(const who of ['C087','C088'])travel(who,'avenue.4',b('poem.done'));
 plan({key:'pay',title:'同じ人のサイン',lead:'C089',hint:'封をするたび、また算盤を弾く。',spot:'quay',tip:'荷受け票の署名と受取箱の指定を写す',end:'accounts'},
 'Ｏ・フィンチの署名の下に「オーウェン、帳場の個人箱にて受取」。荷番号も同じだ。',[
 ['荷番号と本人の受取先を伝える','「箱に届ければ食卓を邪魔せずに済むな」']]);
 step('C089','pay.done','accounts','本人の受取箱へ賃金を入れる','賃金袋が鍵付きの個人箱に落ちた。サイモンは算盤を伏せた。',b('pay.plan'),held('wagePacket',actor('C089')),[drop('wagePacket','C089','accounts'),life('C089','accounts')]);

 plan({key:'case',title:'冬のコート',lead:'C092',hint:'額を詰めるたびに冬服がはみ出す。',spot:'dispatch',tip:'カウンターで別送箱と保管袋の寸法を測る',end:'dispatch'},
 'コートなら別送箱にも保管袋にも入る。額はどちらにも入らない。',[
 ['コートを先に送る','「出迎えてくれるのが自分のコートだなんて！」'],['コートを次の冬まで預ける','「受け取りにくる口実ができたわ」']]);
 step('C092','case.pack','packing','家族の絵を小脇に抱える','絵は手荷物に。冬服は畳んでカウンターへ。',b('case.plan'),fact('case.plan'),[take('familyPicture','packing','C092'),take('winterCoat','packing','C092')]);
 move('C092','dispatch','case.pack','case.done');
 for(const i of [0,1]){
  const id='case.way'+i;
  const dest=i?'保管棚':'別送便';
  t.auto('C092','case.ship'+i,'コートを'+dest+'へ渡す','dispatch',ca(b('case.pack'),b(id),cn(b('case.done'))),all(fact(id),held('familyPicture',actor('C092')),held('winterCoat',actor('C092'))),[drop('winterCoat','C092','dispatch'),set('case.done'),life('C092','dispatch')]);
 }
 local('case.done','預り証を額の裏に挟んで旅人は歩き出した。','dispatch');
 travel('C092','shuttle',b('case.done'));
 plan({key:'sketch',title:'動く手',lead:'C093',hint:'画布の隅にだけ何本もの指がある。',spot:'portrait',tip:'依頼書と下絵の隅のサインを比べる',end:'dispatch'},
 '下絵にはエヴリンの了承の印。発送先も依頼書に記入済みだ。',[
 ['サインのある下絵を仕上げてもらう','「あんなに苦労した手が、もうここに描いてある」']]);
 step('C093','sketch.paint','portrait','下絵に最後の一筆を入れる','手の先に青い小花を描き添えた。',b('sketch.plan'),fact('sketch.plan'),[],40);
 move('C093','dispatch','sketch.paint','sketch.done');
 step('C093','sketch.done','dispatch','指定の宛先へ肖像を発送する','画家は肖像を窓口へ渡した。家族の絵とは別の、小さな包みだ。',b('sketch.paint'),held('newPortrait',actor('C093')),[drop('newPortrait','C093','dispatch'),life('C093','dispatch')]);
 plan({key:'wheel',title:'四歩ごとの音',lead:'C094',hint:'石畳をよけて通る荷車。',spot:'cartStore',tip:'空の台車を一周押してみる',end:'cartStore'},
 '何も積んでいないのに、左の車輪が一周するたびにきしむ。',[
 ['軸を締め直して荷を積む','「この音なら、大通りを行けるね」'],['小箱は手で運ぶ','「これ一つなら両手で持てるわ。車は修理の棚へ」']]);
 step('C094','wheel.load','cartStore','軸を点検して小箱を受け取る','箱の番号と乗場の伝票を照合した。',b('wheel.plan'),fact('wheel.plan'),[take('travelBox','cartStore','C094')]);
 step('C094','wheel.push','cartStore','荷車の軸を締める','荷を積んでも、車輪は滑らかに回った。',ca(b('wheel.load'),b('wheel.way0')),fact('wheel.way0'),[take('brassCart','cartStore','C094')]);
 travel('C094','shuttle',ca(b('wheel.load'),cn(b('wheel.handed')), {op:'any',conditions:[b('wheel.way1'),b('wheel.push')]}));
 step('C094','wheel.handed','shuttle','伝票どおりに荷物を渡す','小箱は乗場の受渡し棚に収まった。',b('wheel.load'),held('travelBox',actor('C094')),[drop('travelBox','C094','shuttle')]);
 move('C094','cartStore','wheel.handed','wheel.done');
 local('wheel.done','修理票と鍵が荷車のフックに戻った。','cartStore');
 for(const i of [0,1])t.auto('C094','wheel.end'+i,'返却台で荷車と鍵を照合する','cartStore',ca(b('wheel.handed'),b('wheel.way'+i),cn(b('wheel.done'))),all(fact('wheel.done',false),held('brassCart',i?place('cartStore'):actor('C094'))),[...i?[]:[drop('brassCart','C094','cartStore')],set('wheel.done'),life('C094','cartStore')]);
 plan({key:'seat',title:'名前のない一枚',lead:'C097',partner:'C096',hint:'乗客を一人ずつ数えても、切符が一枚余る。',spot:'booking',tip:'席番号と荷札の番号を重ねる',end:'avenue.5'},
 '余った七番の券と革鞄の荷札。番号も、角の小さな切り欠きも同じ。',[
 ['七番を荷物の欄に移せるか相談する','「七番のお客様、見つかったわ。取っ手がついてる！」']]);
 move('C097','shuttle','seat.plan','seat.checked');
 group(['C097','C096'],'shuttle','seat.plan','seat.checked','荷物席の券を乗務担当へ渡す','七番は荷物席。旅客と荷物の欄が一致し、窓口が閉じた。',[transfer('extraTicket',actor('C097'),actor('C096')),life('C097','shuttle')]);
 move('C096','avenue.5','seat.checked','seat.done');
 step('C096','seat.done','avenue.5','荷物席の留め具を確かめて発車する','街路へ送迎便が出た。次の便の受付札が表を向いた。',b('seat.checked'),held('extraTicket',actor('C096')),[life('C096','avenue.5')]);
 plan({key:'early',title:'十八分のすれ違い',lead:'C095',hint:'早く来るほど待合へ戻ってしまう人。',spot:'shuttle',tip:'乗場で駅方面の発車表示を確かめる',end:'shuttle'},
 '駅方面の便は毎時二十分。旅人が信じていた時刻より十八分遅い。',[
 ['発車表示を教える','「二十分！　じゃ、まだ間に合う」'],['印刷所の訂正版を見せる','「ああ、二とゼロの順が逆だったんだ」',[],knows(P,'printout.done')]]);
 move('C095','shuttle','early.plan','early.done');
 step('C095','early.done','shuttle','行き先を確かめて乗り込む','レジナルドが「駅方面」を指でなぞって車内へ入った。',b('early.plan'),fact('early.plan'),[life('C095','shuttle')],24);
 travel('C095','avenue.5',b('early.done'));
 plan({key:'shift',title:'裏と表',lead:'C098',partner:'C099',hint:'二人とも相手を探しに出てしまう。',spot:'stayDesk',tip:'受付のベルと引継ぎ場所を確認する',end:'hostRoom'},
 '宿直の人を呼ぶベルは休息室に通じている。机には未処理の鍵の受取票が一枚。',[
 ['受付で待つと決めてベルを鳴らす','「ここで待つよ。今度こそ」']]);
 clue('shift.plan','hostRoom',['C099'],fact('shift.plan'));
 move('C099','stayDesk','shift.plan','shift.accept');
 group(['C098','C099'],'stayDesk','shift.plan','shift.accept','鍵と残る宿泊客の名簿を引き継ぐ','夜番が鍵の本数を復唱し、名簿を受け取った。',[transfer('shiftBook',actor('C098'),actor('C099'))]);
 step('C099','shift.first','stayDesk','初めての受取票を処理する','鍵の受取欄にウェンディが署名した。',b('shift.accept'),held('shiftBook',actor('C099')),[life('C099','stayDesk')]);
 move('C098','hostRoom','shift.accept','shift.done');
 step('C098','shift.done','hostRoom','椅子に腰掛け、栞の頁を開く','頁をめくる音。受付では新しい名札が揺れている。',b('shift.accept'),fact('shift.accept'),[life('C098','hostRoom')]);
 plan({key:'root',title:'葉っぱの下に',lead:'C100',hint:'両手で持っても、鉢はほんの少し回るだけ。',spot:'bRoof',tip:'鉢の縁に垂れた枝の下を覗く',end:'plantGround'},
 '葉陰から白いひげが出ている。小枝は隣の小鉢にもう根を張っていた。',[
 ['根の出た小さな株を持っていく','「この子なら膝に乗るね。親木は屋上の皆さんに」',[take('cutting','bRoof','C100')]],
 ['小枝を残して親木の別送を頼む','「運び手が荷車を返したら頼めるね。こっちの小鉢は残そう」',[],knows(P,'wheel.done')]]);
 step('C100','root.send','bRoof','大鉢に別送札を付け、運送を依頼する','親木は屋上の集荷位置に固定した。小枝は共同の鉢置場に残る。',b('root.way1'),all(fact('wheel.done'),held('oldTree',place('bRoof'))));
 travel('C100','plantGround',ca({op:'any',conditions:[b('root.way0'),b('root.send')]},cn(b('root.done'))));
 step('C100','root.done','plantGround','引取先を確かめて旅立つ','葉先が一度、風に揺れた。来年もここで同じ花が咲く。',b('root.plan'),any(held('cutting',actor('C100')),fact('root.send')),[life('C100','plantGround')]);
 travel('C100','avenue.5',b('root.done'));
 const residents=c.actors.filter(a=>a.kind==='resident');
 for(const [key,label,text] of [['stay','もうしばらく、この街に住む','管理人が鍵を押し戻した。「おかえりなさい」'],['leave','鍵を返して、街を出る','鍵を返した。窓の向こうで食卓に明かりが灯る。']] as const){
  local('farewell.'+key,text,'inn');
  interaction('farewell.'+key,label,{location:'inn'},all(...residents.map(r=>({op:'event' as const,type:'engine.goal.completed',actorId:r.id})),fact('farewell.leave',false),fact('farewell.stay',false)),[set('farewell.'+key)],text,22);
 }
}
