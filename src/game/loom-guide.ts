import type {WorldState} from '../core/types.ts';

export const loomStories=[
  ['bird','C051','飛ばない二羽','同じところを織り続けるウィル。ツバメの尾は、どこへ消えたのでしょう。'],
  ['water','C055','片方だけ鳴る靴','走れば走るほど水が減る。配達当番には二通りの助け方があります。'],
  ['close','C049','角砂糖は二つ','織り止めと給水が揃ったら、二人でお茶を。途中の用事も順に案内します。'],
  ['box','C058','最初のお客さん','見習いは、親方が来ると自分の工具箱に布をかけてしまいます。'],
  ['curtain','C072','いち、にい、さん','三つ数えるたびにずれる幕。衣装の余り布でも今夜の開演に間に合います。']
] as const;
export type LoomStory=typeof loomStories[number][0];

export function loomGuide(s:WorldState,id:LoomStory){
  const p=s.actors.player!,knows=(key:string)=>p.beliefs[key]?.stance==='believe';
  const log=new Set(s.events.filter(e=>e.type==='engine.action.finished'&&e.actorIds.includes('player')).map(e=>e.payload.actionId));
  const did=(key:string)=>log.has(key);
  const scene=(to:string,tip:string,action='',who='',stage=1)=>({to,tip,action,who,stage});
  const end=(tip:string)=>scene('',tip,'','',8);
  const bird=()=>{
    if(knows('bird.shelf'))return end('二羽には名前があるそうです。棚のウィルに聞くか、手帳の見本帖を開いてみましょう。');
    if(did('bird.turn'))return scene('finished','二人が運んでくる見本と巻物を、隣の建物の受取棚で見届けましょう。');
    if(did('bird.flip'))return scene('loom','図では赤い耳が右、麦の穂先が上。布を同じ向きに。','bird.turn');
    if(did('bird.back'))return scene('loom','渡り糸の向こうに、何か隠れています。','bird.flip');
    if(p.accepted['bird.pause'])return scene('loom','四人が織り止め、二本の印が揃ったら布を見比べましょう。','bird.back');
    if(!knows('bird.weaver'))return scene('loom','織り手は誰の合図を待っているのでしょう。','bird.askW','C051');
    if(!knows('bird.tech'))return scene('machine','隣の区画で、調整をしているサイラスにも聞きましょう。','bird.askS','C050');
    if(!did('bird.order'))return scene('machine','注文控えの「一反」の下が折れています。','bird.order');
    if(!knows('bird.design'))return scene('pattern','何を目印にすればよいか、図を描いた本人に聞きましょう。','bird.askY','C053');
    if(!did('bird.invite'))return scene('pattern','図を一枚選び、織機へ持ってきてもらいましょう。','bird.invite','C053');
    return scene('machine','二人の話と注文を突き合わせて、フランシスたちに試験の区切りを提案します。','offer.bird.pause');
  };
  const water=()=>{
    if(knows('jug.receipt')||s.knownCompletions.C055)return end('二杯、確かに。帰りの階段では、靴の音がもう鳴りません。');
    if(did('jug.repair')||did('jug.split'))return scene('heated','モイラが二杯を数え、当番を引き継ぐところまで見届けましょう。');
    if(!knows('jug.hurry'))return scene('water','急いでいる配達当番の足元から、変わった音がします。','jug.ask','C055');
    if(!did('jug.trail'))return scene('water','足跡と水玉を見比べましょう。','jug.trail');
    if(!did('jug.line'))return scene('water','誰も水を使っていないときに、水面はどうなるでしょう。','jug.line');
    if(!did('jug.tell'))return scene('water','水面の印をアーサーに見せましょう。','jug.tell','C055');
    return scene('water','桶を直すか、二つの器に分けるか。好きな方を選べます。','jug.repair','C055');
  };
  if(id==='bird')return bird();
  if(id==='water')return water();
  if(id==='close'){
    if(knows('cool.rest')||s.knownCompletions.C049)return end('カップは二客。角砂糖は片方に二つ。工房の仕事口が閉まっても、受取棚は開いています。');
    if(!did('bird.turn'))return bird();
    if(!did('jug.repair')&&!did('jug.split'))return water();
    if(!knows('cool.note'))return scene('heated','フランシスと給水当番が来たら、小窓が晴れるまで待ちましょう。最後はモイラが札に署名します。');
    return scene('workRest','戸締まりを終えたフランシスが、お茶を飲みに戻ってきます。');
  }
  if(id==='box'){
    if(knows('lid.done')||s.knownCompletions.C058)return end('最初のお客さんから、次の注文が入りました。古い穴はそのままです。');
    if(did('lid.visit'))return scene('tools','親方が手を膝に戻したら、クインが初めて自分の箱に道具を入れます。');
    if(!knows('lid.secret'))return scene('finished','棚の布の下に木屑が積もっています。クインに聞いてみましょう。','lid.ask','C058');
    if(!p.accepted['lid.show'])return scene('finished','まずは親方のいないところで、本人と箱を見てみましょう。','offer.lid.show','C058');
    if(!did('lid.gap'))return scene('tools','作業台に箱が届いたら、隙間を見ながら蓋を動かします。','lid.gap');
    if(!did('lid.tilt'))return scene('tools','クインなら、どこを直すでしょう。','lid.tilt','C058');
    if(!knows('lid.plan'))return scene('tools','クインが自分で直したい位置に線を引くところを見ましょう。');
    if(!knows('lid.master'))return scene('wood','親方が手伝いたくなる理由を聞いてみましょう。','lid.askI','C056');
    return scene('wood','仕事を見届ける役目をお願いしましょう。','lid.visit','C056');
  }
  if(knows('hem.start')||s.knownCompletions.C071)return end('小さな拍手が二人分。舞台ではいつでも幕を下ろして、もう一度開けられます。');
  if(did('hem.cue'))return scene('stage','裾が上がり、客席まで合図が届くのを見届けましょう。');
  if(did('hem.rust')||did('hem.blue'))return scene('stage','布が届き、裾が揃って両手が見えたら、声を合わせて。','hem.cue');
  if(p.accepted['hem.signal']){
    return knows('bird.shelf')?scene('curtain','青いツバメか、茜色の裾か。アルマと布を選びましょう。','hem.blue','C072'):
      scene('curtain','衣装の余り布が使えます。青い鳥を飛ばしたいなら、先に「飛ばない二羽」で受取棚へ。','hem.rust','C072');
  }
  if(!knows('hem.rope'))return scene('curtain','オーレンが口の中で、何か数えています。','hem.askO','C071');
  if(!knows('hem.stitch'))return scene('costume','衣装の縫製室にも、同じように数えている人がいます。','hem.askH','C072');
  if(!did('hem.call'))return scene('costume','三つ目に起きることを、アルマに伝えましょう。','hem.call','C072');
  if(!did('hem.explain'))return scene('curtain','オーレンにも、綱の向こうの話を。','hem.explain','C071');
  return scene('curtain','二人が揃ったら、引いていいときの合図を決めます。','offer.hem.signal');
}
