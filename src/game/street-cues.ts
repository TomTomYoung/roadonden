import {blockPlaceById,type BlockPlace} from '../content/block.ts';
import {townBuildings,districts} from '../content/town-layout.ts';
import {isLiftLeg,passengerLift as lift} from '../core/passenger-lift.ts';
import type {WorldState,ActionDefinition,EventRecord} from '../core/types.ts';
import {departure} from './east.ts';
import type {Theme} from './score.ts';

export type Effect='paper'|'click'|'accept'|'refuse'|'save'|'receive'|'knock'|'stone'|'wood'|'grit'|'door'
 |'slide'|'lift'|'arrival'|'paws'|'loom'|'keyboard'|'clock'|'bell'|'cup'|'chord'|'curtain'|'dance'
 |'applause'|'stamp'|'coach'|'ticket'|'bird'|'breeze'|'cricket'|'keys'|'coin'|'water'|'oven'|'marble'|'snip'|'chain'|'crust';
export type Cue={effect:Effect;scale:number;pan:number;ambient:boolean;variation:number};
export type Leg=ActionDefinition['movement'];
export const nightAt=(tick:number)=>((16+Math.floor(tick/600)+4)%24)<10; // 20:00–05:59
const place=(id:string)=>blockPlaceById.get(id)!;
const concert=/^(show|trial)\.(pause|line)$/;
const theatreSeats=['audience','stage','wings'];
export function themeAt(p:BlockPlace,tick:number):Theme{
 if(nightAt(tick))return 'night';
 if(p.id==='theatre'||p.id==='school')return 'theatre';
 if(p.id==='workshop')return 'craft';
 const district=townBuildings.find(b=>b.id===p.building)?.district??p.building;
 return districts.find(d=>d.id===district)?.id??'west';
}
export function field(listener:BlockPlace,source:BlockPlace){
 const dx=source.x-listener.x,dy=source.y-listener.y;
 const wall=source.building===listener.building?(source.floor===listener.floor?1:.5)
  :source.kind==='outside'&&listener.kind==='outside'?.85:.22;
 return {scale:Math.max(0,1-Math.hypot(dx,dy)/695)*wall,pan:Math.min(.86,Math.max(-.86,dx/430))};
}
export function streetCues(s:WorldState,events:EventRecord[],leg:Leg,quick:boolean){
 const here=place(s.actors.player!.locationId),t=s.tick,cues:Cue[]=[];
 const cue=(effect:Effect,scale=1,pan=0,ambient=false,variation=0)=>{
  if(scale>.034)cues.push({effect,scale,pan,ambient,variation});
 };
 const near=(effect:Effect,id:string,vol=1,variation=0)=>{
  const {scale,pan}=field(here,place(id));cue(effect,scale*vol,pan,true,variation);
 };
 let hush=false;
 for(const e of events){
  if(e.type==='engine.action.finished'&&e.payload.actionId==='sweep.done')near('applause','audience');
  if(!e.actorIds.includes('player'))continue;
  if(e.type==='engine.effect.transfer')cue('receive');
  if(e.type==='engine.information.received'&&e.payload.channel==='completion')cue('accept');
  if(e.type==='engine.action.rejected')cue('refuse');
  if(e.type==='engine.agreement.offered')cue('paper');
 }
 if(!quick){
  if(s.facts['ben.chasing']&&t%4===0&&(t%128<45||t%128>83))near('paws','yard',.67,t%3);
  if(!s.facts['bird.stop']&&!s.facts['bird.shelf']&&t%9===0)near('loom','loom',.75,t%2);
  if(here.kind==='roof'||here.kind==='outside'){
   if(t%81===13)cue('breeze',.78,0,true);
   if(t%117===47)cue(nightAt(t)?'cricket':'bird',.5,t%2?.57:-.6,true,t%5);
  }
  if(here.id==='martha'&&s.facts['noah.clockMounted']&&t%10===0)cue('clock',.52,.21,true,t%20);
 }
 const left=departure(s);
 if(left!==undefined&&t===left)near('coach','shuttle');
 for(const a of s.actions){
  if(a.phase!=='running')continue;
  const id=a.definitionId,u=a.elapsedTicks;
  if(leg&&a.resources.includes('actor:player')&&id.startsWith('walk.player.')){
   const from=place(leg.from),to=place(leg.to);
   if(isLiftLeg(leg)){
    const n=u-(a.pickupTicks??0),depart=lift.open+lift.board+lift.close;
    if(n===0||n===lift.open+lift.board)cue('slide');
    if(n===depart||u===0&&n<0)cue('lift',quick?.4:1);
    if(n===depart+lift.travel){cue('arrival');cue('slide',.7)}
   }else{
    if(!quick&&u===0&&(from.kind==='room'||to.kind==='room'))cue('door',.76);
    const cadence=quick?12:4;
    if(u%cadence===1){
     const side=(a.id+Math.floor(u/cadence))%2;
     const step=from.kind==='outside'?'grit':from.kind==='room'||to.kind==='room'?'wood':'stone';
     cue(step,quick?.46:.83,side?.13:-.13,false,side);
    }
   }
  }
  if((id==='queue.paid'||id==='nina.paid')&&u===2)near('coin','bakery',1,id==='queue.paid'?4:1);
  if(id==='bread.bake'&&u===68)near('oven','bakery');
  if((id==='bread.serve'||id==='bread.eat')&&u===6)near('crust','bakery');
  if(id==='quay.lower'&&u%7===1)near('chain','quay',.83);
  if(id==='roll.mark'&&u===1)near('marble','playRoom');
  if(id==='roll.goal'&&u===7)near('marble','playRoom',1,1);
  if(id==='juice.tidy'&&(u===5||u===10))near('cup','clubDrink');
  if(id==='cup.wash'&&u===1)near('water','dressing');
  if(id==='cup.wash'&&(u===9||u===15))near('cup','dressing');
  if(id==='bird.cut'&&u===1)near('loom','loom');
  if(id==='bird.cut'&&u===24)near('snip','loom');
  if(['hem.rise','hem.encoreDown','hem.encoreUp'].includes(id)&&u===4)near('curtain','stage');
  if(id==='hem.start'&&u===5)near('applause','stage');
  if(id==='bell.test'&&u===4)near('bell','H.hall2');
  if(id==='seat.done'&&(u===3||u===9))near('ticket','shuttle',1,u);
  if(id==='shift.way0'&&u===3)near('bell','stayDesk');
  if(id==='beatrice.sort'&&u%6===1&&!quick)near('stamp','sorting');
  if(id==='beam.done'&&u%4===0&&!quick)near('dance','stage',.88,u/4);
  if(id==='cup.long'&&u===60)near('bell','rehearsal');
  if(id==='cup.cut'&&u===5)near('curtain','rehearsal');
  if(id.startsWith('teaScene.')&&u===1)near('cup','actorHome');
  if(concert.test(id)){
   const live=id.startsWith('show.'),source=live?'stage':'rehearsal';
   if(live?theatreSeats.includes(here.id):here.id===source)hush=true;
   if(u===0)near('curtain',source);
   if(u===15)near('knock',source,.6);
   // Keep the four beats of waiting empty. The second cup and the spoken
   // version answer on different cues, just like the two scripts.
   if(id.endsWith('.pause')&&u===38)near('cup',source);
   if(id.endsWith('.line')&&u===28)near('chord',source);
  }
  if(!quick&&s.facts['rose.sounding']&&/^(rose\.(retry|song|paddedSong)|quiet\.test|pad\.test)$/.test(id)){
   const isolated=here.id!=='basil'&&s.facts['pad.mounted'];
   if(here.id==='basil'||here.id==='martha')hush=true;
   if(u%5===0)near('keyboard','basil',isolated?.17:.93,u/5);
  }
 }
 return {cues,hush};
}

// Captions carry the same distance and direction constraints as the mix. They
// reveal neither the source's internal ID nor events across the whole town.
const captions:Partial<Record<Effect,string>>={
 paws:'犬の駆ける音',loom:'織機の往復',keyboard:'鍵盤の響き',clock:'時計の針',bell:'呼び鈴',
 cup:'カップを置く音',chord:'終幕の和音',curtain:'幕のこすれる音',dance:'踊りの調べ',
 applause:'拍手',stamp:'仕分けの判',coach:'送迎便のエンジン',ticket:'乗車の合図',
 arrival:'エレベーターの到着音',lift:'昇降機のモーター',slide:'扉の開閉',knock:'札を返す音',
 coin:'銅貨の触れ合う音',water:'洗い水',oven:'窯の扉',crust:'パンの皮が割れる音',marble:'ビー玉の転がる音',snip:'はさみの音',chain:'鎖の動く音',
 bird:'小鳥の声',cricket:'虫の声',breeze:'通り抜ける風'
};
export function caption(c:Cue){
 const title=captions[c.effect];
 if(!title)return '';
 return (c.pan<-.15?'左から　':c.pan>.15?'右から　':'近くで　')+title;
}
