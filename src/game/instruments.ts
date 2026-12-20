import type {Note,Voice} from './score.ts';

export const frequency=(pitch:number)=>440*2**((pitch-69)/12);
type Timbre=Exclude<Voice,'kick'|'brush'|'rim'>;
type Shape={harmonics:number[];attack:number;hold:number;release:number;color:number};
const timbres:Record<Timbre,Shape>={
 felt:{harmonics:[1,.46,.27,.13,.09,.035,.043,.02],attack:.006,hold:.22,release:.34,color:2550},
 mandolin:{harmonics:[1,.62,.19,.38,.26,.09,.15,.07,.12],attack:.004,hold:.12,release:.18,color:3500},
 reed:{harmonics:[1,.13,.49,.08,.21,.12,.053,.037],attack:.045,hold:.78,release:.12,color:1950},
 flute:{harmonics:[1,.31,.12,.048,.033],attack:.068,hold:.76,release:.18,color:2450},
 glass:{harmonics:[1,.19,.01,.24,.014,.13],attack:.005,hold:.21,release:.56,color:5000},
 mallet:{harmonics:[1,.09,.04,.42,.125,.02,.21],attack:.004,hold:.12,release:.23,color:3900},
 bass:{harmonics:[1,.64,.48,.38,.21,.18,.06,.04],attack:.015,hold:.23,release:.16,color:780},
 strings:{harmonics:[1,.55,.37,.26,.21,.14,.12,.1,.09,.08,.07,.05],attack:.29,hold:.77,release:.55,color:1380}
};
export function ease(param:AudioParam,value:number,now:number,speed=.04){
 param.setTargetAtTime(value,now,speed);
}
export function bus(ac:BaseAudioContext,to:AudioNode,level=1){
 const b=ac.createGain();b.gain.value=level;b.connect(to);return b;
}

// Only the room impulse and the noise are sampled. All voices use the browser's
// audio clock. The fixed seed here never consumes the simulation's random state.
export class Instruments {
 readonly master:GainNode;
 readonly music:GainNode;
 readonly fx:GainNode;
 readonly street:GainNode;
 private ac:BaseAudioContext;
 private noise:AudioBuffer;
 private waves=new Map<Timbre,PeriodicWave>();
 constructor(ac:BaseAudioContext){
  this.ac=ac;
  const limiter=ac.createDynamicsCompressor();
  limiter.threshold.value=-13;limiter.knee.value=9;limiter.ratio.value=5;
  limiter.attack.value=.003;limiter.release.value=.2;limiter.connect(ac.destination);
  this.master=bus(ac,limiter,0);
  this.music=bus(ac,this.master);this.fx=bus(ac,this.master);this.street=bus(ac,this.master);
  let seed=1751;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
  this.noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const data=this.noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=random();
  const room=ac.createConvolver(),ir=ac.createBuffer(2,Math.round(ac.sampleRate*1.36),ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   const y=ir.getChannelData(ch);
   let smooth=0;
   for(let i=Math.round(ac.sampleRate*(.018+ch*.004));i<y.length;i++){
    smooth=.55*smooth+.45*random();y[i]=smooth*(1-i/y.length)**3.1;
   }
  }
  room.buffer=ir;room.connect(this.master);
  for(const [channel,wet] of [[this.music,.24],[this.fx,.115],[this.street,.16]] as const)
    channel.connect(bus(ac,room,wet));
  for(const [key,shape] of Object.entries(timbres)){
   const partials=Float32Array.of(0,...shape.harmonics);
   this.waves.set(key as Timbre,ac.createPeriodicWave(new Float32Array(partials.length),partials));
  }
 }
 private place(to:AudioNode,pan:number){
  if(!pan||!this.ac.createStereoPanner)return to;
  const p=this.ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));p.connect(to);return p;
 }
 // An actual stop time on every source prevents long sessions accumulating voices.
 tone(to:AudioNode,t:number,hz:number,finish:number,seconds:number,volume:number,pan:number,shape:OscillatorType='sine'){
  const o=this.ac.createOscillator(),g=bus(this.ac,this.place(to,pan),0);
  o.type=shape;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(finish,t+seconds);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.004);
  g.gain.exponentialRampToValueAtTime(.00001,t+seconds);o.connect(g);o.start(t);o.stop(t+seconds+.01);
 }
 rustle(to:AudioNode,t:number,hz:number,len:number,level:number,pan:number,rise=.008,q=.7){
  const n=this.ac.createBufferSource(),filter=this.ac.createBiquadFilter(),env=bus(this.ac,this.place(to,pan),0);
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+rise);
  env.gain.exponentialRampToValueAtTime(.00001,t+len);
  n.buffer=this.noise;n.loop=true;n.connect(filter).connect(env);n.start(t,(t*.317)%1);n.stop(t+len+.01);
 }
 play(to:AudioNode,t:number,{voice,key,duration,level,pan}:Omit<Note,'at'>){
  if(voice==='kick')return this.tone(to,t,138,51,.29,level*1.65,pan);
  if(voice==='rim'){
   this.rustle(to,t,1250,.085,level*1.7,pan);
   return this.tone(to,t,492,356,.083,level,pan,'triangle');
  }
  if(voice==='brush')return this.rustle(to,t,6450,.158,level*1.65,pan,.021);
  const ac=this.ac,shape=timbres[voice],hz=frequency(key);
  const env=bus(ac,this.place(to,pan),0),filter=ac.createBiquadFilter();
  const peak=t+Math.min(shape.attack,duration*.42),end=t+duration,stop=end+shape.release;
  const wind=voice==='reed'||voice==='flute',bow=voice==='strings';
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,peak);
  env.gain.exponentialRampToValueAtTime(level*shape.hold,end);
  env.gain.exponentialRampToValueAtTime(.00001,stop);
  filter.type='lowpass';filter.Q.value=-1;
  filter.frequency.setValueAtTime(shape.color,t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(hz*1.3,shape.color*(wind||bow?.78:.32)),end);
  filter.connect(env);
  const oscillator=(detune:number,gain:number)=>{
   const o=ac.createOscillator();o.setPeriodicWave(this.waves.get(voice)!);
   o.frequency.value=hz;o.detune.value=detune;
   if(wind||bow){
    o.detune.setValueAtTime(detune-9,t);o.detune.linearRampToValueAtTime(detune,peak);
    for(let j=1;j<(stop-peak)*20;j++)o.detune.linearRampToValueAtTime(detune+Math.sin(j*1.56)*Math.min(j,6),peak+j/20);
   }
   o.connect(bus(ac,filter,gain));o.start(t);o.stop(stop+.01);
  };
  if(bow||voice==='mandolin'||voice==='felt'&&key>=54){
   const width=bow?8:voice==='felt'?2.4:5;
   oscillator(-width,.59);oscillator(width,.47);
  }else oscillator(0,1);
  if(wind)this.rustle(to,t,3200,duration+.07,level*.086,pan,.05);
  if(voice==='felt'||voice==='glass'||voice==='mallet'){
   const ratio=voice==='glass'?2.716:voice==='mallet'?3.94:2.008;
   this.tone(to,t,hz*ratio,hz*ratio,Math.min(.48,duration+.11),level*.23,pan);
  }
  if(voice==='bass'||voice==='mandolin')this.rustle(to,t,1150,.079,level*.33,pan);
 }
}
