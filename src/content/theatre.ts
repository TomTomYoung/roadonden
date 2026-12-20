import type {chapterTools} from './dinner.ts';
import {marketActions} from './market.ts';
import {residentPlacements} from './resident-placements.ts';

type Tools=typeof chapterTools;
const V='C069',J='C070',O='C071',H='C072';
const pair=[V,J];
export const lastLine='もう店は閉めました。ですから、今度は私と、お茶を飲んでいってください。';
export const endings=[
  {id:'pause',title:'二つ目のカップ',seconds:6,light:'卓上',cue:'取っ手が客を向くまで',
   play:'閉店札を返す。四拍。店主は自分のカップを出し、客のほうへもう一つの取っ手を向けた。',
   choice:'「この四拍、私にも待たせて。あの人、座ってくれるかなって」',
   reply:'「あの人、帰らなかったでしょう。取っ手のほうへ、私まで手を伸ばしたもの」'},
  {id:'line',title:'今度は、私と。',seconds:5,light:'横顔',cue:'「私と」の口元がほどけるまで',
   play:'閉店札を返す。客が傘を取りかける。「今度は、私と。」店主は初めて客の隣に座った。',
   choice:'「『私と』のところで、ちょっと声が裏返ったでしょ。あれでいきたい」',
   reply:'「『私と』って言う前に、一度だけ唇を結んだでしょう。あの人、ずっと誘いたかったのね」'}
] as const;
export const limitSeconds=6;
export const secondsToTicks=(s:number)=>s*10;

export function registerTheatre({person,object,c,actor,place}:Pick<Tools,'person'|'object'|'c'|'actor'|'place'>){
  for(const [id,goal,life,memory,service] of [
    [V,'自分で選んだ結びを舞台で演じ切る','控室で、最後の一行を指で隠しては読み返す',['cup.slight','cup.want'],'cup.reading'],
    [J,'二人で決めた結末が客席に届いたか確かめる','台本机で、返事のない役名に丸を付ける',['cup.assumed','cup.time'],'cup.copy']
  ] as const){
    const r=residentPlacements.find(a=>a.id===id)!;
    const a=person(id,r.name,r.initialLocation,goal,life,[...memory]);
    c.services.push(service);a.postGoalContract.serviceIds.push(service);
  }
  object('cupOld','店主の台本・十二頁',V,actor(V));
  object('cupCut','赤鉛筆の入った十二頁',J,place('script'));
  object('cupSet','芝居のカップ二客',V,place('dressing'));
  object('cupMaster','終幕の正本',J,place('rehearsal'));
  object('cupLamp','終幕用の小さなスポット灯',J,place('lighting'));
  for(const {id,title} of endings)object('leaf.'+id,'差し替え頁「'+title+'」',V,place('rehearsal'));
}

export function installTheatre(t:Tools){
  installPages(t);
  installReading(t);
  installShow(t);
}

function installPages(t:Tools){
  const {P,prop,clue,at,actor,place,held,transfer,knows,b,ca,cn,travel,fact,all,talk,greetings}=t;
  const {step,relay}=marketActions(t);
  // The two initial interpretations are beliefs. Neither is evidence of an agreement.
  prop('cup.slight','作者は店主の役を軽く見ている。');
  prop('cup.assumed','ヴェラは削除を了承している。');
  prop('cup.want','ヴェラは、店主が初めて自分から誰かを誘う瞬間を残したい。',true);
  prop('cup.time','転換の鐘まであと六秒。ジュリアンは時間を合わせるため最後の一行を切った。',true);
  Object.assign(greetings,{C069:'「ちょっと、そこに座ってくれる？　帰りかけのお客さんのつもりで」',C070:'「役名の横の丸？　返事のあった人には自分で書いてもらってる」'});
  step(V,'cup.china','dressing','二客目を箱へ戻してみる','蓋が閉まる寸前、ヴェラはカップをもう一度取り出した。',b('cup.slight'),held('cupSet',place('dressing')));
  step(J,'cup.pencil','script','自分の鉛筆で主演者の欄に丸を付ける','ほかの丸は大きさも色もばらばら。ヴェラの丸だけが削除線と同じ赤だ。',b('cup.assumed'),held('cupCut',place('script')));
  talk('cup.askV',V,'二客目をしまわない訳を聞く',['cup.want'],
    '「閉店です、で暗くなるの。これじゃ私、雨の中へお客さんを追い出しただけだわ。私の役なんて、そんなものかしら」',at(V,'dressing'));
  talk('cup.askJ',J,'赤い丸は誰の返事？',['cup.time'],
    '「次の組が鐘で舞台に出る。あと六秒だ。彼女だけ返事がなくてね。異存なしかと思って、僕が丸を」',at(J,'script'));
  relay('cup.visit',J,'cup.want','その丸を消して、赤い頁を本人のところへ','「誘うところを……。僕のほうから行くよ。あの子の台本と並べてみよう」',
    all(at(J,'script'),knows(P,'cup.time')));
  step(J,'cup.pick','script','丸を消し、赤い頁を抜く','鉛筆の尻に、赤い消し屑がついた。',ca(b('cup.want'),b('cup.pencil')),
    all(knows(J,'cup.want'),held('cupCut',place('script'))),[transfer('cupCut',place('script'),actor(J))]);
  travel(J,'dressing',ca(b('cup.pick'),cn(b('cup.compare'))));
  step([J,V],'cup.compare','dressing','原稿と赤い頁を膝の上に並べる',
    '旧稿「'+lastLine+'」　赤字「閉店です。暗転」。ジュリアン「鐘までに終えたかった」ヴェラ「じゃあ、時計を貸して」',
    b('cup.pick'),all(held('cupOld',actor(V)),held('cupCut',actor(J)),knows(J,'cup.want')),
    [{op:'inform',speakerId:J,recipientId:V,propositionId:'cup.time'},transfer('cupSet',place('dressing'),actor(V))],30);
  for(const [who,id] of [[V,'cup.slight'],[J,'cup.assumed']] as const)clue(id,'dressing',[who],fact('cup.compare'));
  for(const [who,wrong] of [[V,'cup.slight'],[J,'cup.assumed']] as const){
    travel(who,'rehearsal',ca(b('cup.compare'),b(wrong,false),b('cup.time'),cn(b('cup.bound'))));
  }
  // A marked rehearsal copy lets the player catch up even after missing the meeting.
  clue('cup.compare','rehearsal',[P],fact('cup.compare'));
}

function installReading(t:Tools){
  const {P,c,at,prop,local,clue,actor,place,held,transfer,b,ca,cn,knows,all,fact,set,interaction,accepted,agreement}=t;
  const {step}=marketActions(t);
  const pages=all(held('cupOld',actor(V)),held('cupCut',actor(J)),held('cupSet',actor(V)));
  const both=all(at(V,'rehearsal'),at(J,'rehearsal'),pages);
  local('cup.clock','主人公が転換の鐘に合わせて時計を押した。','rehearsal');
  interaction('cup.start','閉店札を返すところから時計を押す',{location:'rehearsal'},
    all(both,knows(V,'cup.time'),knows(J,'cup.want'),fact('cup.compare'),fact('cup.clock',false)),
    [set('cup.clock')],'閉店札から転換の鐘まで、六秒。ジュリアンが傘を抱えて客を演じる。');
  step(pair,'cup.long','rehearsal','元の一行を通す','八秒。「お茶を」で鐘が鳴った。傘を抱えた客は、まだ誘いの返事もできない。',
    b('cup.clock'),all(pages,fact('cup.clock')),[],secondsToTicks(8));
  step(pair,'cup.cut','rehearsal','削った頁を通す','二秒。「閉店です」。傘を開いてしまったジュリアンが「……僕、もう帰るね」。ヴェラ「ね？」',
    b('cup.long'),all(pages,fact('cup.long')),[],secondsToTicks(2));
  prop('cup.bound','二人の署名がある正本をジュリアンが預かった。');
  clue('cup.bound','rehearsal');
  const trials=all(...endings.map(e=>fact('trial.'+e.id)));
  for(const {id,seconds,play,choice,title,light,cue} of endings){
    const key='trial.'+id,version='edition.'+id,pick='choose.'+id,leaf='leaf.'+id;
    const before=id==='pause'?'cup.cut':'trial.pause';
    step([J,V],key,'rehearsal',title+'　／　試演',play+'　時計は'+seconds+'秒。',
      b(before),all(pages,fact(before)),[],secondsToTicks(seconds));
    local(pick,'稽古机の上に「'+title+'」の頁を置いた。','rehearsal');
    interaction(pick,id==='pause'?'四拍待って、取っ手を向けた時に座りたくなった':'「私と」と言われて、傘を置きたくなった',
      {who:V},all(both,trials,knows(P,key),...endings.map(e=>fact('choose.'+e.id,false))),
      [set(pick)],choice);
    // The player comments on a trial. The two owners of the text offer and sign it themselves.
    c.agreements.push({id:version,version:1,proposerId:V,participantIds:pair,
      terms:title+'　'+seconds+'秒。'+light+'を照らす。'+cue+'。'});
    step(V,'offer.'+version,'rehearsal','自分の読みで差し替えを提案する',choice,
      ca(b(pick),b(key),b('cup.want')),all(both,trials,fact(pick),held(leaf,place('rehearsal'))),
      [{op:'offer',speakerId:V,recipientId:J,agreementId:version}]);
    for(const who of pair){
      const answer='sign.'+who+'.'+id;
      const reason=who===V?'cup.want':'cup.time';
      step(who,answer,'rehearsal',who===V?'役名の横に、自分で丸を描く':'時計を確かめて、作者の欄に署名する',
        who===V?'ヴェラが青いインクで大きな楕円を描いた。':'「鐘の前に収まる。ここで切るよ」作者は赤鉛筆を置いた。',
        ca({op:'offered',agreementId:version,version:1},b(reason),b(key),cn(accepted(version))),
        all(both,trials,fact(pick),knows(who,key),{op:'offered',actorId:who,agreementId:version,version:1},
          seconds<=limitSeconds?t.yes:t.not(t.yes)),
        [{op:'accept',actorId:who,agreementId:version,version:1}],who===V?10:16);
    }
    step([J,V],'bound.'+id,'rehearsal','二人の頁を正本に綴じる',
      '採用「'+title+'」。'+light+'を、'+cue+'。正本は作者の手に。',ca(accepted(version),b('sign.'+V+'.'+id),b('sign.'+J+'.'+id)),
      all(agreement(version,pair),fact('cup.bound',false),pages,held('cupMaster',place('rehearsal')),held(leaf,place('rehearsal'))),
      [transfer(leaf,place('rehearsal'),{kind:'object',id:'cupMaster'}),transfer('cupMaster',place('rehearsal'),actor(J)),set('cup.bound')]);
  }
}

function installShow(t:Tools){
  const {P,at,actor,place,held,transfer,b,ca,cn,knows,all,fact,set,interaction,agreement,travel,local,clue,emit,action,rule,here,talk}=t;
  const {step,relay}=marketActions(t);
  // The opening can happen long before anyone asks about the last page.
  step(O,'cup.rain','stage','用意ができるまで雨音をつなぐ',
    'オーレンは豆の箱を傾けて雨を降らせた。終幕の欄には鉛筆で「次の回へ」。',
    ca(b('hem.start'),cn(b('cup.lit'))),all(fact('hem.start'),fact('cup.lit',false)));
  travel(J,'lighting',ca(b('cup.bound'),cn(b('cup.focus'))));
  travel(J,'stage',ca(b('cup.focus'),cn(b('cup.played'))));
  travel(V,'wings',ca(b('cup.bound'),cn(b('cup.lit'))));
  step(V,'cup.standby','wings','合図帳を開き、二客を片手に重ねる','袖の合図帳は開演の三つ目で終わっていた。ヴェラ「私、四つ目に出ればいいの？」',
    ca(b('cup.bound'),b('cup.book')),all(held('cueBook',place('wings')),held('cupSet',actor(V))));
  local('cup.book','袖の台に開演の合図帳がある。','wings',false,held('cueBook',place('wings')));
  local('cup.focus','正本に合わせた灯りを作者が運び出した。','lighting');
  local('cup.lit','終幕の灯りが決まった。出番は開演の三つ目の後、雨がやんだ時。','stage');
  local('cup.played','店主が客をお茶に誘い、最後の一拍が終わった。','stage');
  local('cup.review','客席の半券の裏に、作者と最初の観客のやりとりが残った。','audience');

  // A test with the old two-second blackout shows what goes missing. It is safe to try again.
  const setup=all(at(O,'stage'),at(J,'stage'),at(H,'stage'),fact('hem.start'),fact('hem.down',false),
    held('cupLamp',actor(J)),held('cupMaster',actor(J)),fact('cup.lit',false));
  local('cup.dark','二秒で消すと、客は閉店札しか見られない。','stage');
  interaction('cup.blackout','削除稿どおり、二秒で暗くしてみる',{who:O},all(setup,fact('cup.dark',false)),
    [set('cup.dark')],'アルマ「閉店札は見えた。あれ、もうおしまい？」　オーレンが消灯の印を消した。',secondsToTicks(2));
  travel(H,'audience',ca(b('cup.lit'),cn(b('cup.review'))));
  step(H,'cup.seated','audience','通路側に座って客席の準備灯を点ける','通路脇から緑の小さな灯が一つ返った。',b('cup.lit'));
  clue('cup.seated','stage',[V,J,O,P],fact('cup.seated'));
  relay('cup.call',V,'cup.lit','雨がやむのが出番です。袖の帳面に書こう','「三つ目から、もう一つ待つのね。……ほら、今やんだ！」',
    all(at(V,'wings'),fact('cup.standby'),held('cueBook',place('wings'))));
  step(V,'cup.enter','wings','終幕の出番を書き込む','合図帳に小さな傘と二客の絵が増えた。',
    ca(b('cup.lit'),b('cup.standby')),all(held('cupSet',actor(V)),held('cueBook',place('wings'))));
  travel(V,'stage',ca(b('cup.enter'),cn(b('cup.played'))));

  for(const {id,seconds,play,light,cue,reply} of endings){
    const version='edition.'+id,chosen='bound.'+id,focus='focus.'+id,lit='lit.'+id,show='show.'+id;
    const script=all(fact(chosen),agreement(version,pair),held('cupMaster',actor(J)),held('leaf.'+id,{kind:'object',id:'cupMaster'}));
    step(J,focus,'lighting',light+'に合わせて灯りの幅を絞る',light+'を照らす位置にテープを貼った。',
      b(chosen),all(script,held('cupLamp',place('lighting'))),[transfer('cupLamp',place('lighting'),actor(J)),set('cup.focus')]);
    local(lit,light+'に明かり。'+cue+'。','stage');
    interaction('cup.light.'+id,light+'を照らす。'+cue,{who:O},all(setup,script,fact(focus)),
      [set(lit),set('cup.lit'),transfer('cupLamp',actor(J),place('stage'))],
      'オーレン「雨の箱を水平にしたら出番だ。袖へ知らせてくれ」　アルマは針をしまって、客席へ向かった。',secondsToTicks(seconds));
    local(show,play,'stage');
    // Three on stage and a spectator in the aisle seat share one uninterrupted interval.
    // Reserve the same fact that the encore controls write, including the last tick.
    action(show,light+'を照らし、終幕を演じる',[V,J,O,H],all(at(V,'stage'),at(J,'stage'),at(O,'stage'),at(H,'audience'),
      script,fact('cup.enter'),fact('cup.seated'),fact('hem.start'),fact('hem.down',false),fact(lit),
      held('cupLamp',place('stage')),held('cupSet',actor(V)),held('cueBook',place('wings')),fact('cup.played',false)),
      [set(show),set('cup.played'),emit('life.'+V,[V],'stage')],secondsToTicks(seconds),{resources:['fact:hem.down']});
    rule(V,show,ca(here('stage'),b('cup.enter'),b('cup.seated'),b('hem.start'),b('hem.down',false),b(lit),cn(b('cup.played'))),90);
    // The first spectator sees the performance, not the actor's private notes.
    clue(show,'audience',[H,P,J],fact(show));
    step(H,'response.'+id,'audience','在場の客として半券の裏に感想を書く',reply,b(show),fact(show));
    step([J,H],'review.'+id,'audience','半券を受け取り、客の目に残った場面を聞く',
      reply+'　ジュリアンは半券の端にも、赤い丸を一つ描いた。',b('response.'+id),
      all(script,fact('response.'+id),knows(H,show),knows(J,'response.'+id)),[set('cup.review'),emit('life.'+J,[J],'audience')]);
    talk('cup.copy.'+id,J,'署名のある十二頁を読ませてもらう',[chosen],
      '「'+play+'」　余白には二人の筆跡。'+light+'に'+seconds+'秒。',all(at(J,'script'),fact('cup.review'),script));
  }
  travel(J,'audience',ca(b('cup.played'),cn(b('cup.review'))));
  travel(J,'script',b('cup.review'));
  travel(H,'costume',b('cup.review'));
  travel(V,'dressing',ca(b('cup.played'),cn(b('cup.wash'))));
  step(V,'cup.wash','dressing','二客を洗い、一つずつ布巾に伏せる','袖の絵と同じ並びで、二客が乾いている。',
    b('cup.played'),held('cupSet',actor(V)),[transfer('cupSet',actor(V),place('dressing'))]);
  travel(V,'actorHome',b('cup.wash'));
  step(J,'cup.file','script','明日の読み合わせ用に正本へ栞を挟む','十二頁に栞。赤鉛筆はもう引き出しの中。',b('cup.review'),held('cupMaster',actor(J)));
  t.local('teaScene.served','ヴェラの部屋で、今度は本当のお茶を飲んだ。','actorHome');
  for(const {id} of endings)t.interaction('teaScene.'+id,'向かいの椅子を引く',{who:V},all(at(V,'actorHome'),fact('show.'+id),fact('teaScene.served',false)),[t.set('teaScene.served')],id==='pause'?'今度はあなたが取っ手に手を伸ばした。':'「うん、今度は私と」。ヴェラが椅子を寄せた。',60);
  talk('cup.after',V,'明日も同じところで待つ？',['cup.wash'],'「相手が傘を置くまで。……ところで、お茶、飲んでいかない？」',at(V,'actorHome'));
}
