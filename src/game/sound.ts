import {departure} from './east.ts';
import type {WorldState} from '../core/types.ts';
import {blockPlaceById} from '../content/block.ts';
// The world clock schedules gestures. Pausing never queues a future measure.
export class StreetSound {
 private ctx?:AudioContext;
 private enabled=false;
 async toggle(){
  this.ctx??=new AudioContext();
  if(this.enabled)await this.ctx.suspend();else await this.ctx.resume();
  this.enabled=!this.enabled;
  if(this.enabled)this.note(587,.2,.035);
  return this.enabled;
 }
 private note(hz:number,seconds:number,volume:number,type:OscillatorType='sine'){
  const ac=this.ctx!;const osc=ac.createOscillator(),env=ac.createGain(),time=ac.currentTime;
  osc.type=type;osc.frequency.value=hz;env.gain.setValueAtTime(0,time);
  env.gain.linearRampToValueAtTime(volume,time+.013);env.gain.exponentialRampToValueAtTime(.0001,time+seconds);
  osc.connect(env).connect(ac.destination);osc.start();osc.stop(time+seconds+.01);
 }
 play(s:WorldState,silent:boolean){
  if(!this.enabled||silent)return;
  const t=s.tick,p=blockPlaceById.get(s.actors.player!.locationId)!;
  const level=(id:string)=>{
   const a=blockPlaceById.get(id)!;
   return Math.max(0,1-Math.hypot(p.x-a.x,p.y-a.y)/770)*(p.building===a.building?1:.38);
  };
  const pulse=(where:string,hz:number,length:number,v:number,shape:OscillatorType='sine')=>{
   const gain=v*level(where);if(gain>.002)this.note(hz,length,gain,shape)
  };
  if(t%18===0){
   const i=Math.floor(t/18)%12,n=[293,440,587,0,493,440,0,330,392,0,293,0][i]!;
   if(n)this.note(n,.72,.016);
  }
  if(s.facts['ben.chasing']&&t%3===0&&(t%128<45||t%128>83))pulse('yard',t%2?142:106,.095,.052,'triangle');
  if(s.facts['rose.sounding']&&t%5===0)pulse('basil',[440,523,659,587][Math.floor(t/5)%4]!,.52,.037);
  if(!s.facts['bird.shelf']&&t%9===0)pulse('loom',t%18?115:79,.19,.057,'triangle');
  if(s.actions.some(a=>a.definitionId==='bell.test'&&a.elapsedTicks===4))pulse('H.hall2',1174,1.2,.06);
  // Ambient sounds are attenuated by the real listener position.
  const exit=departure(s);
  if(exit!==undefined&&t>=exit&&t-exit<42&&t%3===0)pulse('shuttle',57+(t-exit)*1.16,.31,.038,'triangle');
  for(const q of s.actions){
   if(q.definitionId==='seat.done'&&[3,9].includes(q.elapsedTicks))pulse('shuttle',q.elapsedTicks===3?622:494,.48,.051);
   if(q.definitionId==='shift.way0'&&q.elapsedTicks===3)pulse('stayDesk',1046,.86,.045);
   if(q.definitionId==='beatrice.sort'&&q.elapsedTicks%6===1)pulse('sorting',t%2?188:142,.084,.043,'triangle');
   if(q.definitionId.startsWith('walk.player.')&&q.elapsedTicks%4===1)this.note(93,.09,.033,'triangle');
   if(/^(show|trial|teaScene)\./.test(q.definitionId)&&q.elapsedTicks===37)this.note(950,.26,.022);
   if(q.definitionId==='cup.long'&&q.elapsedTicks===60)pulse('rehearsal',784,1,.065);
   if(q.definitionId==='beam.done'&&q.elapsedTicks%4===0)pulse('stage',330+q.elapsedTicks*3,.22,.05);
  }
 }
}
