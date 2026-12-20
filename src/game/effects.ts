import type {Cue} from './street-cues.ts';
import type {Voice} from './score.ts';
import type {Instruments} from './instruments.ts';

// Each cue has a transient and a body, with the listener position already
// resolved by the game. These envelopes are measured in real seconds.
export function perform(b:Instruments,now:number,cue:Cue){
 const {effect,pan,scale,variation:v}=cue,to=cue.ambient?b.street:b.fx;
 const tap=(pitch:number,end:number,len:number,gain:number,delay=0,type:OscillatorType='sine')=>
  b.tone(to,now+delay,pitch,end,len,gain*scale,pan,type);
 const grain=(hz:number,len:number,gain:number,delay=0,rise=.005,q=.8)=>
  b.rustle(to,now+delay,hz,len,gain*scale,pan,rise,q);
 const key=(voice:Voice,k:number,gain:number,len:number,delay=0)=>
  b.play(to,now+delay,{voice,key:k,level:gain*scale,duration:len,pan});
 switch(effect){
  case 'click':tap(723,530,.057,.066);grain(1750,.06,.06);break;
  case 'paper':grain(2300,.26,.16,0,.054);grain(1150,.22,.12,.074,.041);break;
  case 'save':grain(870,.14,.17);key('felt',62,.17,.21);key('glass',69,.09,.36,.12);break;
  case 'refuse':key('mallet',52,.14,.09);key('mallet',48,.13,.14,.084);break;
  case 'accept':[67,71,74,81].forEach((n,i)=>key(i===3?'glass':'felt',n,.16-i*.019,.48,i*.092));break;
  case 'receive':grain(3100,.26,.09);key('mandolin',64,.15,.11);key('mandolin',71,.13,.21,.082);break;
  case 'wood':case 'stone':case 'grit':{
   const wood=effect==='wood',rough=effect==='grit',h=(wood?187:137)+v*16;
   tap(h,h*.54,.145,.167);grain(wood?520:950,.14,.25);
   grain(rough?3090:1510,rough?.27:.123,rough?.2:.115,.045,.016);
   if(wood)tap(395,348,.065,.04,.006,'triangle');
   break;
  }
  case 'door':grain(1380,.097,.33);tap(371,268,.098,.1);tap(175,86,.25,.17,.085);grain(477,.26,.16,.078);break;
  case 'knock':tap(290,156,.16,.2);grain(590,.092,.27);break;
  case 'slide':grain(760,.47,.23,0,.093,1.4);tap(263,185,.33,.061,.042,'triangle');tap(126,70,.17,.16,.255);break;
  case 'lift':tap(71,104,1.43,.15,0,'triangle');grain(191,1.48,.17,0,.31);break;
  case 'arrival':key('glass',79,.139,.39);key('glass',74,.135,.49,.16);break;
  case 'paws':grain(1410,.085,.24);grain(1150,.079,.19,.106);tap(204+v*19,107,.12,.105,.092);break;
  case 'loom':grain(1020,.26,.24);tap(171+v*35,103,.21,.23);grain(4720,.2,.12,.089);tap(338,256,.1,.12,.2);break;
  case 'keyboard':{
   const phrase=[62,66,69,71,74,73,71,69,67,66,64,62,61,64,69,67,66,62];
   key('felt',phrase[v%phrase.length]!,.227,.48);
   if(v%2===0)tap(145,105,.26,.14,0,'triangle');
   break;
  }
  case 'clock':tap(v?911:743,615,.081,.063);grain(1350,.056,.15);break;
  case 'bell':key('glass',86,.158,.84);tap(1722,1722,.77,.049,.009);break;
  case 'cup':tap(1084,1053,.45,.074);tap(2655,2645,.19,.047);tap(311,169,.15,.103);grain(2250,.1,.115);break;
  case 'chord':[53,60,69,72].forEach((n,i)=>key('felt',n,.093,1.27,i*.062));break;
  case 'curtain':grain(557,.81,.29,0,.18);grain(1979,.38,.086,.24,.065);break;
  case 'dance':key('mallet',[62,69,65,67,69,74,72,69][v%8]!,.17,.26);grain(1490,.137,.14);break;
  case 'applause':for(const dt of [0,.21,.43,.61,.89,1.24]){grain(1200,.112,.29,dt);grain(680,.12,.22,dt+.012)}break;
  case 'stamp':tap(267,105,.153,.17);grain(555,.112,.2);grain(2100,.158,.11,.081);break;
  case 'coach':tap(63,105,3.68,.23,0,'triangle');tap(123,208,3.45,.084);grain(366,3.8,.27,0,.53);grain(2850,.59,.11);break;
  case 'ticket':key('mallet',v===3?75:71,.178,.29);grain(3370,.155,.21,.045);break;
  case 'bird':tap(1641+v*53,2680,.144,.038);tap(2270,1480,.26,.041,.142);break;
  case 'breeze':grain(647,3.78,.084,0,.85);grain(1744,2.7,.034,.68,.49);break;
  case 'cricket':for(let i=0;i<4;i++)tap(3840,3970,.063,.017,i*.098);break;
  case 'coin':
   for(let i=0;i<v;i++){
    tap(1533+i*66,1524+i*66,.19,.074,i*.125);
    tap(3226,3208,.092,.041,i*.125+.014);
    grain(1250,.048,.145,i*.125+.037);
   }
   break;
  case 'crust':
   grain(2710,.46,.155,0,.025);
   for(let i=0;i<8;i++)grain(1370+461*(i%4),.077,.141-i*.012,i*.031);
   break;
  case 'chain':
   for(let i=0;i<4;i++){grain(3470,.114,.114,i*.082);tap(951+i*53,933,.139,.052,i*.082)}
   tap(208,102,.313,.145,.21);break;
  case 'oven':grain(539,.56,.35,0,.04);tap(98,79,.29,.15,.14);tap(644,401,.116,.076,.22);break;
  case 'snip':grain(3450,.2,.22);grain(5680,.12,.27,.08);tap(2033,1182,.07,.046,.106);break;
  case 'water':
   grain(1940,1.33,.131,0,.35);
   for(let i=0;i<11;i++){const h=486+((i*397)%520);tap(h,h*1.7,.073,.04,i*.093)}
   break;
  case 'marble':
   grain(483,.92,.19,0,.28,4);tap(720,391,.45,.068);
   if(v)for(const [i,delay] of [.48,.71,.89,1.04,1.15,1.23].entries()){
    tap(1294,1281,.166,.106-i*.015,delay);tap(581,492,.062,.12-i*.02,delay);
   }
   break;
  case 'keys':for(const [i,h] of [1960,2707,1583,2243].entries())tap(h,h*.992,.28,.04,i*.046);grain(3833,.23,.099);break;
 }
}
