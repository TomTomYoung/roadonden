import type {WorldState} from '../core/types.ts';

export type EastView = 'slope'|'station'|'counter'|'lobby';
type Marks = Record<string,[number,number]>;
export const platforms:Record<EastView,Marks>={
 slope:{postSide:[115,686],postDoor:[434,681],'back.4':[943,644],'avenue.4':[822,716],'X.hall1':[1454,664],bookshop:[1560,683],letterDesk:[1282,669],meeting:[1179,703]},
 counter:{sorting:[635,666],mailShelf:[1222,675],'V.hall1':[1540,660]},
 station:{'back.5':[628,659],'avenue.5':[496,710],'AA.hall1':[180,661],'AC.hall1':[1454,672],booking:[1555,680],shuttle:[1030,670],waiting:[806,620]},
 lobby:{stayDesk:[345,692],packing:[1346,688]}
};
export const links:Record<EastView,[string,string][]>={
 slope:[['postSide','別入口'],['postDoor','正面入口'],['sorting','仕分け台'],['mailShelf','受渡し棚'],['letterDesk','手紙の机'],['shuttle','東口へ']],
 counter:[['postDoor','表へ'],['sorting','仕分け台'],['envelopes','封入の机'],['mailShelf','受渡し棚'],['postSide','別入口へ']],
 station:[['stayDesk','宿の受付'],['dispatch','別送窓口'],['waiting','待合'],['shuttle','乗場'],['booking','予約窓口'],['shuttleOffice','時刻表室']],
 lobby:[['stayDesk','受付'],['stay1','二階の客室'],['hostRoom','休息室'],['packing','荷造り'],['shuttle','乗場へ']]
};
export const viewTitles={court:'西口の中庭',stage:'小劇場の人々',slope:'郵便坂と手紙の店',station:'東口の停留所',counter:'郵便室の受渡し棚',lobby:'旅の宿'};
const zones=new Map<string,EastView>();
for(const key of Object.keys(platforms) as EastView[])for(const id of Object.keys(platforms[key]))zones.set(id,key);
export const eastAt=(where:string)=>zones.get(where);
export const corners=[
 ['street','西口の中庭'],['audience','小劇場の客席'],['stage','舞台'],['rehearsal','稽古場'],
 ['postDoor','郵便坂と手紙の店'],['sorting','郵便室の仕分け台'],['stayDesk','旅の宿'],['shuttle','東口の停留所']
] as const;

// The street clock starts at 16:00. A departure is the actual crew's action,
// including the 4.8 seconds after departure, also when reloading mid-animation.
export function departure(s:WorldState){
 const crew=s.completions.C096,traveller=s.completions.C095;
 if(!crew)return;
 // If the first bus has gone, the traveller boards the next service.
 if(s.facts['early.plan']&&!traveller)return;
 return Math.max(crew.achievedAt,traveller?.achievedAt??0);
}
export function stationBoards(s:WorldState){
 return {platform:'駅方面　毎時２０分発',paper:s.facts['printout.done']?'訂正版　毎時２０分発':'時刻表　毎時０２分発'};
}
export function busPhase(s:WorldState,sub=0){
 const task=s.actions.find(a=>a.definitionId==='seat.done');
 if(task)return {x:740,door:task.elapsedTicks<13,leaving:false};
 const left=departure(s);
 if(left===undefined)return {x:740,door:true,leaving:false};
 const age=s.tick+sub-left;
 if(age>=48)return null;
 return {x:740+1070*(age/48)**2,door:false,leaving:true};
}
export function eastLine(view:EastView,s:WorldState){
 const f=s.facts;
 if(view==='counter'){
  const letter=s.objects.nellLetter!.custody;
  if(letter.kind==='actor'&&letter.id==='player')return '封を切らずに預かった便りが、ポケットの中でかさりと鳴った。';
  if(f['postbag.done'])return '受領簿を閉じたミリアムの鞄は、今日はもう空っぽだ。';
  if(f['nell.received'])return 'ネルの欄に小さな受領印。刺繍糸が一本、紙の端に残っている。';
  if(f['post.sent'])return '仕分けた一束が棚へ。隣に、一通だけの白い封筒。';
  return '郵便袋を置く音。窓から射す光が、封筒の縁を照らしている。';
 }
 if(view==='slope'){
  if(f['poem.done'])return '角まで、と言った二人が、もう次の角を曲がっていく。';
  if(f['post.repaired'])return '扉の下の擦り跡だけが残った。今は小指でも引けそうだ。';
  if(f['post.strain'])return '扉を引くたびに、足もとで木を削る音がする。';
  return '坂の下は郵便局。向かいの店から、便箋をめくる音がする。';
 }
 if(view==='lobby'){
  if(f['shift.first'])return '引継ぎ帳の最後の行に、新しい筆跡がひとつ増えた。';
  if(f['case.pack'])return '荷造りの部屋に、額縁の形をした四角い跡が残っている。';
  if(f['shift.plan'])return '呼び鈴が奥で鳴った。受付に戻ってくる足音がする。';
  return '帳場に小さなベル。奥の部屋から、鞄の留め金を閉じる音。';
 }
 if(busPhase(s)?.leaving)return 'ゆっくり車輪が回り出す。最後の窓が角を曲がるまで、手を振った。';
 if(f['early.plan']&&!f['early.done'])return 'レジナルドが乗場の文字を指で追う。「駅方面。今度こそ、合ってる」';
 if(f['seat.done'])return '送迎便を見送ったあとのベンチに、街の灯が映っている。';
 if(f['seat.checked'])return '七番は荷物席。乗務担当が最後の留め具を確かめている。';
 if(f['printout.done'])return '貼り替えたばかりの紙の端が、風に揺れている。';
 return '切符を一枚ずつ数える音。乗場の時計の針が進む。';
}
type Context=CanvasRenderingContext2D;
export function drawBus(c:Context,s:WorldState,t:number){
 const b=busPhase(s,t-s.tick);if(!b)return;
 c.save();c.translate(Math.round(b.x),548);
 const block=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const rounded=(x:number,y:number,w:number,h:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
 };
 const ink='#302a40',teal='#27726e',paper='#ffe3aa';
 rounded(0,84,592,24,11,'#291c3f66');
 for(const x of [94,480]){
  rounded(x-38,17,76,81,35,ink);rounded(x-23,34,46,47,23,'#dca069');rounded(x-15,41,30,32,14,'#814c45');
  c.save();c.translate(x,57);c.rotate(b.x/36);block(-11,-3,22,6,'#ffe7ae');c.restore();
 }
 rounded(0,-173,571,226,30,ink);rounded(6,-167,558,211,23,paper);
 block(8,-36,555,68,teal);block(8,-30,555,7,'#85b596');block(6,23,557,5,'#18495b');
 block(16,-155,526,8,'#c8784d');block(50,-182,166,10,ink);block(61,-187,134,8,teal);
 for(const [x,w] of [[19,73],[105,73],[191,73],[277,73],[466,84]] as const){
  rounded(x,-133,w,87,9,ink);rounded(x+6,-126,w-12,72,6,'#98575f');
  block(x+7,-125,w-14,46,'#fdba70');block(x+12,-85,8,26,'#f1a26e');
  block(x+14,-120,w-27,5,'#fff0b8');block(x+4,-103,w-8,5,'#784654');
 }
 rounded(367,-141,88,182,8,ink);
 if(b.door){block(376,-131,70,132,'#77443e');block(383,-115,16,107,'#ffb657');block(372,2,78,12,'#ffd192');block(372,19,78,7,'#c28057')}
 else for(const x of [373,413]){block(x,-132,35,158,teal);block(x+5,-125,25,86,'#fabe72')}
 rounded(4,-2,24,13,4,'#f35928');rounded(540,-10,27,19,6,'#fff7c0');block(547,28,34,10,ink);
 block(471,-6,40,11,'#ffce76');block(187,-4,98,4,'#ffd08b');
 c.restore();
}
