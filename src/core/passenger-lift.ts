import type {ActionDefinition,ActionInstance,EventRecord} from './types.ts';

// One party per trip. A call reserves the shaft, the riders and both landings
// through the exit. Ordinary walking and the goods platform never share it.
export const passengerLift={resource:'lift:O',lower:'liftGround',upper:'liftUpper',capacity:2,
  travel:14,open:2,board:2,close:2,exit:2} as const;
const L=passengerLift;
export const rideTicks=L.open+L.board+L.close+L.travel+L.open+L.exit;
export function isLiftLeg(m:ActionDefinition['movement']){
  return !!m&&((m.from===L.lower&&m.to===L.upper)||(m.from===L.upper&&m.to===L.lower));
}

// Derive the last stop only when a trip starts. Old histories contain the same
// finished events. Passing on foot through a lobby never moves the car.
export function parkedAt(events:EventRecord[],defs:ReadonlyMap<string,ActionDefinition>,before=Infinity){
  for(let i=events.length-1;i>=0;i--){
    const e=events[i]!;
    if(e.id>=before)continue;
    if(e.type==='engine.action.aborted'&&typeof e.payload.liftStop==='string')return e.payload.liftStop;
    if(e.type!=='engine.action.finished')continue;
    const d=defs.get(String(e.payload.actionId));
    if(d&&isLiftLeg(d.movement))return d.movement!.to;
  }
  return L.lower;
}
export function pickupTime(from:string,events:EventRecord[],defs:ReadonlyMap<string,ActionDefinition>,before=Infinity){
  return parkedAt(events,defs,before)===from?0:L.travel;
}
export function ridePosition(a:ActionInstance,subtick=0){
  const elapsed=a.elapsedTicks+subtick;
  const t=elapsed-(a.pickupTicks??0);
  const depart=L.open+L.board+L.close;
  const progress=Math.min(1,Math.max(0,(t-depart)/L.travel));
  const phase=t<0?'呼び出し中':t<L.open?'扉が開きます':t<L.open+L.board?'乗車中':t<depart?'扉が閉まります':
    t<depart+L.travel?'移動中':t<depart+L.travel+L.open?'到着・開扉中':'降車中';
  return {phase,passenger:progress,car:t<0?-t/L.travel:progress};
}
