import {travelTicks} from '../content/block.ts';
import {isLiftLeg} from '../core/passenger-lift.ts';
import type {Simulation} from '../core/engine.ts';
import type {WorldState} from '../core/types.ts';
import {Saves,type Store} from '../storage/saves.ts';
import {dinnerContent as content,P,playerRoute} from '../content/dinner.ts';
import {walks} from '../content/neighbours.ts';
import {yardStories} from './yard-guide.ts';
import {loomStories} from './loom-guide.ts';
import {schoolStories} from './school-guide.ts';

export type Destination={place:string;person:string|null;changes:number};
export type Outing={target:Destination|null;guide:string|null;near:boolean;brisk:boolean};
const ids=new Set(content.places.map(p=>p.id));
const people=new Set(content.actors.filter(a=>a.id!==P).map(a=>a.id));
const labels=new Set(['dinner','market','yard:fare','side:cup',...yardStories.map(([id])=>'yard:'+id),
  ...[...loomStories,...schoolStories].map(([id])=>'side:'+id),...walks.map(w=>'walk:'+w.key)]);
const moves=new Map(content.actions.map(a=>[a.id,a.movement]));
export function freshOuting():Outing{return {target:null,guide:null,near:true,brisk:false}}
const limit=12;
export function parseOuting(data:unknown):Outing{
  if(data===undefined)return freshOuting();
  const x=data as Outing;
  if(!x||typeof x.near!=='boolean'||typeof x.brisk!=='boolean'||(x.guide!==null&&!labels.has(x.guide)))
    throw new Error('案内の保存内容が不正です。');
  const t=x.target;
  if(t!==null&&(!t||!ids.has(t.place)||(t.person!==null&&!people.has(t.person))||
      !Number.isSafeInteger(t.changes)||t.changes<0||t.changes>limit))throw new Error('行き先の保存内容が不正です。');
  return {near:x.near,brisk:x.brisk,guide:x.guide,target:t&&{place:t.place,person:t.person,changes:t.changes}};
}

// The engine owns the committed leg (including commands queued one frame
// before saving). The next hop is always planned from the end of that leg.
export function legEnd(s:WorldState,who=P){
  const running=s.actions.find(a=>a.phase==='running'&&moves.get(a.definitionId)?.actorId===who);
  if(running)return moves.get(running.definitionId)!.to;
  for(const {command} of s.pending){
    if(command.kind==='start'&&command.actorId===who){
      const move=moves.get(command.actionId);
      if(move)return move.to;
    }
  }
  return s.actors[who]!.locationId;
}
export function meetingPlace(s:WorldState,id:string){
  // Companions share a movement even when someone else leads it.
  for(const a of s.actions){
    const m=moves.get(a.definitionId);
    if(m&&a.phase==='running'&&a.resources.includes('actor:'+id))return m.to;
  }
  return s.actors[id]!.locationId;
}
export type Plan={target:Destination;path:string[]}|{error:string};
export function plan(s:WorldState,t:Destination):Plan{
  const from=legEnd(s);
  const place=t.person?meetingPlace(s,t.person):t.place;
  const changes=t.changes+Number(t.place!==place);
  if(changes>limit)return {error:'相手は移動を続けています。ここでいったん足を止めます。'};
  const path=playerRoute(from,place,s);
  if(!path.length&&from!==place)return {error:'ここから先は入れません。入口や側窓で用件を伝えましょう。'};
  return {target:{place,person:t.person,changes},path};
}

// Session information stays outside the simulation. An old world-only JSON
// has no route to resume. Never import serialized paths or automatic actions.
export class TownSaves extends Saves {
  private capture:()=>Outing;
  loaded=freshOuting();
  constructor(store:Store,prefix:string,capture:()=>Outing){
    super(store,prefix);this.capture=capture;
  }
  override export(sim:Simulation){
    return JSON.stringify({...sim.save(),outing:this.capture()});
  }
  override import(sim:Simulation,json:string){
    const data=JSON.parse(json);
    const outing=parseOuting(data?.outing);
    if(data&&typeof data==='object')delete data.outing;
    sim.load(data);
    this.loaded=outing;
  }
}

// The first hop belongs to the simulation once queued. Do not count it again
// as part of the uncommitted path. A moving target may change the estimate.
export function remainingWalk(s:WorldState,path:readonly string[],brisk:boolean){
 const running=s.actions.find(a=>a.phase==='running'&&moves.get(a.definitionId)?.actorId===P);
 const active=running?moves.get(running.definitionId):null;
 const here=s.actors[P]!.locationId;
 let from=legEnd(s),ticks=0,hops=path.length,approximate=false;
 if(active&&running){
  ticks=Math.max(0,travelTicks(active.from,active.to)+(running.pickupTicks??0)-running.elapsedTicks);
  hops++;
 }else if(here!==from){
  ticks=travelTicks(here,from)+1;hops++;
  approximate=isLiftLeg({from:here,to:from,actorId:P});
 }
 for(const to of path){
  ticks+=travelTicks(from,to)+1;
  if(isLiftLeg({from,to,actorId:P}))approximate=true;
  from=to;
 }
 return {hops,seconds:Math.ceil(ticks/(brisk?40:10)),approximate};
}
