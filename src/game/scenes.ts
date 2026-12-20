import type {Anchor} from './balloons.ts';
import eastStreetURL from '../../public/scenes/east.webp';
import counterURL from '../../public/scenes/counters.webp';
import {drawBus,stationBoards,eastAt,eastLine,platforms,links,type EastView} from './east.ts';
import theatreURL from '../../public/scenes/theatre.webp';
import imageURL from '../../public/scenes/courtyard.webp';
import type {WorldState} from '../core/types.ts';
import {dinnerContent as content,P,B,D} from '../content/dinner.ts';
import {performanceCue} from './theatre-guide.ts';

type Point=[number,number];
const spots:Record<string,Point>={
 inn:[252,779],a1:[440,787],a2:[737,504],home:[310,488],street:[730,831],yard:[998,886],
 garden:[1470,864],m1:[1130,780],market:[1370,765],m2:[1147,439],school:[1395,442]
};
const wings=new Set(['stage','audience','wings','rehearsal','actorHome','lighting','dressing']);
const route:Record<string,Point[]>={
 'a1:a2':[[480,750],[706,504]],'a2:home':[[552,504],[524,486]],
 'm1:m2':[[1100,735],[1100,470]],'m2:school':[[1200,442]]
};
const actions=new Map(content.actions.map(a=>[a.id,a]));
const mix=(x:number,y:number,f:number)=>x+(y-x)*f;
function interpolate(path:Point[],f:number):Point{
 const u=Math.min(.99999,Math.max(0,f))*(path.length-1),i=Math.floor(u),a=path[i]!,b=path[i+1]!;
 return [mix(a[0],b[0],u-i),mix(a[1],b[1],u-i)];
}
// The dog's loop and the observation share the same pose data on both maps.
export function chase(t:number,watch?:number){
 const phase=watch===undefined?(t%128)/128:.42+Math.min(1,watch/20)*.28;
 const dog=interpolate([[0,0],[.68,-1],[1,-.4],[.75,.6],[.64,.68],[.18,.55],[-.33,.46],[-.33,.46],[.28,.3],[.85,-.3],[.56,-1],[-.32,-1],[0,0]],phase);
 const kid=interpolate([[-.68,-.3],[0,-.8],[.56,0],[.33,.65],[-.63,.56],[-.66,.5],[-.66,.5],[-.66,.5],[-.60,.48],[-.24,.36],[.2,-.5],[-.5,-1],[-.68,-.3]],phase);
 return {dog,kid,rest:phase>.355&&phase<.65,look:phase>.22&&phase<.59};
}
function text(c:CanvasRenderingContext2D,label:string,x:number,y:number,size=31,color='#fff3cf'){
 c.font='600 '+size+'px "Yu Gothic",sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(label,x,y);
}
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function shoe(c:CanvasRenderingContext2D,x:number,y:number){
 rect(c,x,y,27,16,'#581e30');rect(c,x+21,y+6,18,12,'#581e30');rect(c,x+3,y+3,18,9,'#df4731');rect(c,x+15,y+8,21,6,'#df4731');rect(c,x+21,y+8,9,3,'#ffc386');
}
export function sceneAt(where:string){return spots[where]?'court':wings.has(where)?'stage':eastAt(where)??null}
export class Scenes{
 private back=new Image();
 private theatre=new Image();
 private eastStreet=new Image();
 private counters=new Image();
 private c:CanvasRenderingContext2D;
 private hits:{x:number;y:number;w:number;h:number;to:string;person?:string;board?:boolean}[]=[];
 private sprites:Map<string,HTMLImageElement>;
 thinking=false;
 aside:{actor:string;text:string}|null=null;
 anchor(id:string):Anchor|undefined{
  const hit=this.hits.find(h=>h.person===id);
  if(hit)return {x:hit.x,head:hit.y-hit.h*.43,foot:hit.y+hit.h*.5};
 }
 private painted='';
 constructor(private canvas:HTMLCanvasElement,sprites:Map<string,HTMLImageElement>){
  this.c=canvas.getContext('2d')!;this.sprites=sprites;this.back.src=imageURL;this.theatre.src=theatreURL;this.eastStreet.src=eastStreetURL;this.counters.src=counterURL;
 }
 async load(){await Promise.all([this.back.decode(),this.theatre.decode(),this.eastStreet.decode(),this.counters.decode()])}
 hit(event:MouseEvent){
  const r=this.canvas.getBoundingClientRect(),x=(event.clientX-r.left)*1672/r.width,y=(event.clientY-r.top)*940/r.height;
  return [...this.hits].reverse().find(h=>Math.abs(x-h.x)<=h.w/2&&Math.abs(y-h.y)<=h.h/2);
 }
 private sprite(who:string,x:number,y:number,frame=0,h=128,flip=false,tilt=0){
  const c=this.c,dog=who===D,im=this.sprites.get('residents.'+(dog?'dog':who))!,sh=dog?48:80,w=h*64/sh;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(flip?-1:1,1);
  c.fillStyle='#321e3e57';c.beginPath();c.ellipse(0,0,w*.38,h*.052,0,0,Math.PI*2);c.fill();
  c.rotate(tilt);c.drawImage(im,frame*64,0,64,sh,-w/2,-h*.96,w,h);
  if(who===P&&!this.thinking){c.fillStyle='#ffe087';c.beginPath();c.moveTo(-14,-h-22);c.lineTo(14,-h-22);c.lineTo(0,-h-6);c.fill()}
  c.restore();
 }
 private tag(x:number,y:number,to:string,label:string){
  const c=this.c,w=label.length*27+42;
  const link=y===878;
  c.fillStyle=link?'#2b4a52':'#1e223bd9';c.beginPath();c.roundRect(x-w/2,y-23,w,46,16);c.fill();
  if(link){c.strokeStyle='#638184';c.lineWidth=2;c.stroke()}
  text(c,label,x,y+9,25);this.hits.push({x,y,w:w+16,h:70,to});
 }
 draw(s:WorldState,sub:number,cover=false){
  const scene=sceneAt(s.actors[P]!.locationId),t=s.tick+sub;
  const stamp=String(this.thinking)+scene+s.actors[P]!.locationId+String(cover)+' '+Math.floor(t*3)+' '+s.nextEventId;
  if(stamp===this.painted)return;
  this.painted=stamp;this.hits=[];this.aside=null;this.c.imageSmoothingEnabled=false;
  if(scene==='court')this.court(s,t,cover);else if(scene==='stage')this.stage(s,t);else if(scene)this.east(scene,s,t);
 }
 private court(s:WorldState,t:number,cover:boolean){
  const c=this.c;
  c.drawImage(this.back,0,0,1672,940);
  const minute=(960+t/10)%1440;
  const night=minute<300?1:minute<420?1-(minute-300)/120:Math.min(1,Math.max(0,(minute-1040)/110));
  if(night>0)rect(c,0,0,1672,940,'rgba(19,27,77,'+night*.49+')');
  else if(minute<900)rect(c,0,0,1672,940,'#e6fff218');
  for(const [x,y] of [[406,565],[395,316],[1327,585]] as Point[]){
   const glow=c.createRadialGradient(x,y,3,x,y,139);glow.addColorStop(0,'#ffca6490');glow.addColorStop(1,'#ffca6400');
   c.fillStyle=glow;c.fillRect(x-140,y-140,280,280);
  }
  for(let i=0;i<12;i++){const f=(t*.002+i*.293)%1;rect(c,716+f*290+Math.sin(t*.09+i)*17,382+f*300,5,4,'#ffd9acba');}
  const art=(id:string,x:number,y:number,size:number)=>c.drawImage(this.sprites.get('props.'+id)!,x,y,size,size);
  for(const [to,x,y,w,h] of [['home',285,380,480,250],['school',1410,340,490,240],['inn',208,646,370,260],['market',1370,634,400,270],['garden',1524,834,290,200],['street',716,676,356,150],['yard',860,856,940,180],['a1',468,733,140,125],['a2',704,413,255,192]] as const)this.hits.push({x,y,w,h,to});
  const held=(key:string,id:string)=>{const o=s.objects[key]!.custody;return o.kind!=='consumed'&&o.id===id};
  if(held('package','market'))art('package',1265,611,87);
  if(held('package','home'))art('package',413,402,72);
  if(held('shoes',D))shoe(c,462,468);
  if(held('shoes','garden'))shoe(c,1450,858);
  if(s.facts['meal.ready']){
   art('meal',347,337,87);
   for(let i=0;i<3;i++)rect(c,369+Math.sin(t*.11+i)*6,357-((t*1.4+i*13)%43),5,13,'#fffce1af');
  }
  if(held('toy','garden'))art('toy',1500,799,50);
  for(let i=0;i<7;i++){const x=1360+i*48;rect(c,x,828,10,74,'#633d3d');rect(c,x+1,828,6,68,'#bb7354')}
  rect(c,1360,841,310,10,'#874d3d');rect(c,1360,877,310,10,'#874d3d');
  if(!s.facts['garden.open'])rect(c,1355,790,10,114,'#82463b');
  const watch=s.actions.find(q=>q.definitionId==='dog.watch');
  const chasePose=chase(t,watch?.elapsedTicks);
  const draws:{id:string;loc:string;x:number;y:number;frame:number;h:number;flip:boolean;tilt:number}[]=[];
  for(const [id,a] of Object.entries(s.actors)){
   const loc=a.locationId,point=spots[loc];if(!point)continue;
   const run=s.actions.find(q=>actions.get(q.definitionId)!.actorIds.includes(id));
   const def=run&&actions.get(run.definitionId)!,dest=def?.movement?.to;
   let [x,y]=point,flip=false,tilt=0,h=id===D?94:['C003','C064',B].includes(id)?115:142;
   let frame=run?3:0;
   if(loc==='inn'&&id!==P)x=95;
   if(loc==='a1'&&id!==P)x=404;
   if(dest&&run&&def){
    const from=route[loc+':'+dest]??[...(route[dest+':'+loc]??[])].reverse();
    const end=spots[dest]??point;
    [x,y]=interpolate([point,...from,end],(run.elapsedTicks+t-s.tick)/def.durationTicks);
    frame=1+Math.floor(t/2)%2;flip=end[0]<point[0];
   }else if((id===B||id===D)&&loc==='yard'&&s.facts['ben.chasing']){
    const dog=id===D,p=dog?chasePose.dog:chasePose.kid;
    x=855+p[0]*355;y=834+p[1]*43;
    flip=dog&&chasePose.look;
    if(dog)frame=chasePose.look?2:Math.floor(t/2)%2;
    else{frame=chasePose.rest?3:1+Math.floor(t/2)%2;tilt=chasePose.rest?.29:.08}
    if(!(chasePose.rest&&!dog))y-=Math.abs(Math.sin(t*.77))*8;
   }else if(id===P){
    x+=({home:125,school:-156,market:-163,yard:-510,garden:93,inn:60} as Record<string,number>)[loc]??0;
   }else if(id==='C001'&&loc==='home'&&!s.facts['meal.ready']){
    const f=Math.sin(t*.050);x=280+100*f;frame=run?3:Math.abs(f)<.9?1+Math.floor(t/3)%2:0;flip=Math.cos(t*.05)<0;
   }else if(loc==='home'){
    x=({C001:220,C002:320,C003:384} as Record<string,number>)[id]??128;
    if(s.facts['dinner.done']||run?.definitionId==='family.dinner')frame=4;
   }else if(loc==='school'){
    x=id==='C003'?1355:1470;frame=3;flip=id==='C064';
   }else if(loc==='yard'||loc==='garden'){
    x+=id===B?-92:0;frame=id===D?2:0;flip=id===D;
   }else if(loc==='market'){x+=id==='C005'?48:-60;frame=run?3:0;}
   else{x+=Object.keys(s.actors).filter(k=>s.actors[k]!.locationId===loc).indexOf(id)*68;}
   draws.push({id,loc,x,y,frame,h,flip,tilt});
  }
  for(const {id,loc,x,y,frame,h,flip,tilt} of draws.sort((a,b)=>a.y-b.y)){
   this.sprite(id,x,y,frame,h,flip,tilt);
   this.hits.push({x,y:y-h/2,w:h*.89,h,to:loc,person:id});
   if(id===D&&held('shoes',D))shoe(c,x+(flip?-66:28),y-32);
   if(id===B&&tilt>.2)rect(c,x+62+Math.sin(t*.55)*6,y-81,9,7,'#fff5de');
   if(held('package',id))art('package',x-34,y-97,72);
   if(held('kitPuppet',id)||held('ralphPuppet',id))art('puppet',x+12,y-141+5*Math.sin(t*.25),48);
  }
  if(cover)return;
  this.tag(215,224,'home','201　フィンチ家');this.tag(1390,215,'school','放課後の活動室');
  this.tag(184,540,'inn','管理人室');this.tag(1440,504,'market','食品店');
  this.tag(945,662,'street','中庭');this.tag(1552,676,'garden','囲い');
  this.tag(960,75,'yard',s.actors[D]!.locationId==='yard'?'犬のいる通路':'囲いへの通路');
 }
 private east(view:EastView,s:WorldState,t:number){
  const c=this.c,inside=view==='counter'||view==='lobby',nightBus=view==='station',post=view==='slope';
  const sheet=inside?this.counters:this.eastStreet,mid=Math.floor(sheet.height/2),bottom=nightBus||view==='lobby';
  c.drawImage(sheet,0,bottom?mid+3:0,sheet.width,mid-5,0,0,1672,732);
  const minute=(960+t/10)%1440;
  const dusk=minute<300?1:minute<420?1-(minute-300)/120:Math.min(1,Math.max(0,(minute-1040)/110));
  if(dusk>0)rect(c,0,0,1672,732,'rgba(20,28,81,'+dusk*(inside?.23:.52)+')');
  const lights:Record<EastView,Point[]>={slope:[[316,423],[566,414],[1225,393]],counter:[[582,97],[1191,97]],station:[[1061,325],[384,362],[1558,420]],lobby:[[321,350],[1337,88]]};
  for(const [x,y] of lights[view]){
   const radius=132+3*Math.cos(x+t*.09),lamp=c.createRadialGradient(x,y,0,x,y,radius);
   lamp.addColorStop(0,'#ffda79b3');lamp.addColorStop(1,'#ffc36500');
   c.fillStyle=lamp;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  const prop=(id:string,x:number,y:number,size=85)=>c.drawImage(this.sprites.get('props.'+id)!,x,y,size,size);
  const held=(id:string,by:string)=>{
   const custody=s.objects[id]?.custody;
   return custody&&custody.kind!=='consumed'&&custody.id===by;
  };
  const zone=(to:string,x:number,y:number,w:number,h:number)=>this.hits.push({to,x,y,w,h});
  if(post){
   zone('postSide',129,503,137,292);zone('postDoor',443,504,196,302);
   zone('sorting',681,473,225,160);zone('back.4',1015,477,264,450);
   zone('bookshop',1438,500,430,320);
   if(s.facts['post.repaired'])rect(c,334,607,203,7,'#ffe7b1');
   if(s.facts['post.open'])rect(c,400,409,79,196,'#312539');
   this.tag(161,300,'postSide','別入口');this.tag(462,309,'postDoor','郵便局');
   this.tag(1474,281,'bookshop','本と手紙の店');
  }else if(view==='counter'){
   zone('sorting',544,425,879,381);zone('mailShelf',1303,410,360,425);zone('postSide',1562,434,167,400);
   if(held('postalBag','sorting'))prop('mailbag',866,404,99);
   if(held('postalBundle','mailShelf'))prop('mail-bundle',1296,265);
   if(held('nellLetter','mailShelf'))prop('letter',1170,365,106);
   if(s.facts['nell.received'])prop('watch-book',592,414,88);
   this.tag(451,209,'sorting','仕分け台');this.tag(1327,206,'mailShelf','受渡し棚');
  }else if(nightBus){
   zone('stayDesk',217,456,374,406);zone('waiting',1060,510,427,229);
   zone('shuttle',1348,437,184,411);zone('booking',1563,487,190,326);
   drawBus(c,s,t);
   if(held('travelBox','shuttle'))prop('package',1337,532,99);
   const boards=stationBoards(s);
   rect(c,614,54,458,80,'#23213bf2');rect(c,618,58,450,4,'#ffdfa0');
   text(c,boards.platform,843,106,32,'#ffdfa0');
   rect(c,1088,60,395,69,'#58392f');rect(c,1092,64,387,61,'#ffedc8');
   text(c,boards.paper,1285,105,28,s.facts['printout.done']?'#1c5c58':'#8b4434');
   this.hits.push({x:1048,y:94,w:870,h:96,to:'shuttle',board:true});
   this.tag(197,309,'stayDesk','旅の宿');this.tag(1514,265,'booking','予約窓口');
  }else{
   zone('stayDesk',268,422,486,458);zone('packing',1360,380,509,493);zone('back.5',831,418,443,463);
   if(held('winterCoat','packing'))prop('coat',1251,281,140);
   if(held('familyPicture','packing'))prop('address-card',1497,451,100);
   prop('watch-book',130,388,94);
   this.tag(289,180,'stayDesk','帳場');this.tag(1344,201,'packing','荷造り');
  }
  const marks=platforms[view],occupied=new Map<string,number>();
  const cast=Object.entries(s.actors).filter(([,a])=>marks[a.locationId]).sort(([a],[b])=>Number(a===P)-Number(b===P));
  const totals=new Map<string,number>();
  for(const [,a] of cast)totals.set(a.locationId,1+(totals.get(a.locationId)??0));
  const people=cast.map(([id,a])=>{
   const loc=a.locationId,point=marks[loc]!,index=occupied.get(loc)??0;
   occupied.set(loc,index+1);
   const count=totals.get(loc)!,span=Math.min(115,440/count);
   const left=Math.max(84,Math.min(1588-span*(count-1),point[0]-span*(count-1)*.5));
   let x=left+index*span,y=point[1],flip=x>960,frame=loc==='waiting'?4:0;
   const run=s.actions.find(q=>actions.get(q.definitionId)!.actorIds.includes(id));
   if(run){
    const def=actions.get(run.definitionId)!;
    if(def.movement){
     const end=marks[def.movement.to],rate=Math.min(1,(run.elapsedTicks+t-s.tick)/def.durationTicks);
     if(end){x=mix(x,end[0],rate);y=mix(y,end[1],rate);flip=end[0]<point[0]}
     else y-=rate*20;
     frame=1+Math.floor(t*.52)%2;
    }else frame=3;
   }
   if(id==='C090')frame=4;
   return {id,x,y,frame,flip,loc,h:count>3?110:id===P?161:148};
  });
  for(const {id,x,y,frame,flip,loc,h} of people.sort((a,b)=>a.y-b.y)){
   this.sprite(id,x,y,frame,h,flip);
   if(id==='C090'){
    c.strokeStyle='#283547';c.lineWidth=7;c.beginPath();c.arc(x-14,y-32,32,0,Math.PI*2);c.stroke();
    c.strokeStyle='#c9dcca';c.lineWidth=3;c.stroke();rect(c,x-10,y-35,57,8,'#283547');
    c.fillStyle='#283547';c.beginPath();c.arc(x+43,y-12,11,0,Math.PI*2);c.fill();
   }
   if(held('nellLetter',id))prop('letter',x+9,y-101,58);
   if(held('postalBag',id))prop('mailbag',x-68,y-84,72);
   if(held('travelBox',id))prop('package',x-28,y-85,64);
   if(held('extraTicket',id))prop('ticket-seven',x+19,y-96,61);
   if(held('cutting',id))prop('flower',x-40,y-105,73);
   this.hits.push({x,y:y-h*.5,w:h*.82,h,to:loc,person:id});
  }
  rect(c,0,732,1672,208,'#172932');rect(c,0,732,1672,4,'#dfaa76');
  this.aside={actor:'C095',text:eastLine(view,s)};
  const row=links[view];
  for(const [i,[to,label]] of row.entries())this.tag((i+.5)*1600/row.length+36,878,to,label);
 }
 private stage(s:WorldState,t:number){
  const c=this.c,loc=s.actors[P]!.locationId;
  const visible=(id:string)=>s.actors[id]!.locationId===loc||loc==='audience'&&s.actors[id]!.locationId==='stage';
  // A spectator can watch across the footlights. Interactions still require proximity.
  const run=s.actions.filter(q=>/^(trial\.|show\.|cup\.(long|cut|light|blackout)|beam\.done|cue\.done|sweep\.done|view\.done|teaScene\.)/.test(q.definitionId)&&
   actions.get(q.definitionId)!.actorIds.some(visible)).sort((a,b)=>+b.definitionId.startsWith('show.')-+a.definitionId.startsWith('show.'))[0];
  const key=run?.definitionId??'',ticks=run?.elapsedTicks??0;
  const isTea=loc==='actorHome',rehearsing=loc==='rehearsal',audience=loc==='audience';
  const chair=key==='cue.done'||key==='sweep.done'||key==='view.done';
  const dancing=key==='beam.done'||loc==='lighting'||(rehearsing&&!key&&s.actors.C074!.locationId===loc);
  const mid=Math.floor(this.theatre.height/2);
  c.drawImage(this.theatre,0,isTea?mid+2:0,this.theatre.width,mid-4,0,0,1672,732);
  if(!isTea){
   rect(c,0,0,1672,732,key==='cup.blackout'?'#100e29bc':'#16102c34');
   if(s.facts['hem.blue.sew'])for(const x of [14,1590])rect(c,x,50,58,495,'#1f5874a6');
   for(const x of [487,1130]){
    const dx=dancing?Math.sin(t*.11)*146:0;
    const spot=c.createLinearGradient(x,60,x,643);
    spot.addColorStop(0,'#ffd48508');spot.addColorStop(1,key.endsWith('pause')?'#fff3b445':'#ffd48532');
    c.fillStyle=spot;c.beginPath();c.moveTo(x,64);c.lineTo(x-241+dx,631);c.lineTo(x+253+dx,631);c.fill();
    c.fillStyle='#ffe69d44';c.beginPath();c.ellipse(x+dx,631,251,43,0,0,Math.PI*2);c.fill();
   }
   if(key.startsWith('show.'))for(let i=0;i<56;i++){
    const y=85+((i*41+t*15)%439);
    rect(c,162+(i*173)%1338,y,2,17,'#dceeff78');
   }
  }
  const draw=(id:string,x:number,y:number,f:number,h:number,flip=false)=>{
   this.sprite(id,x,y,f,h,flip);
   this.hits.push({x,y:y-h/2,w:h*.83,h,to:s.actors[id]!.locationId,person:id});
  };
  const present=Object.keys(s.actors).filter(id=>id!==P&&visible(id));
  let line='';
  if(chair){
   const x=930-180*Math.min(1,ticks/32);rect(c,x,430,18,177,'#bd845d');rect(c,x,507,143,25,'#dfa56e');rect(c,x+115,530,17,76,'#9a5d46');
   if(s.facts['cue.way0'])rect(c,340,244+Math.min(100,ticks*6),78,58,'#fff3dd');
   if(key==='view.done'){
    c.drawImage(this.sprites.get('props.puppet')!,x-241,336+Math.sin(t*.18)*13,204,234);
    line='人形の指が一本ずつ開く。斜めの席から、最後の小指まで見えた。';
   }else{
    if(visible('C078'))draw('C078',x-80,630,ticks<28?0:5,240);
    if(visible('C079'))draw('C079',236,634,5,194);
    line=ticks<28?'袖から、合図が一つ。':ticks<57?'「ここ、空いてますよ」':'ぎい、と椅子が鳴った。';
   }
  }else if(key.startsWith('beam')){
   draw('C074',825+Math.sin(t*.11)*200,625-Math.abs(Math.cos(t*.27))*43,5,264);line='一歩、二歩。今度は顔を上げたまま、最後の一歩。';
  }else if(key||isTea){
   const pause=key.endsWith('pause'),served=isTea&&s.facts['teaScene.served']||key!=='cup.cut'&&key&&(!pause||ticks>=38);
   if(present.includes('C069')){
    const sit=key.endsWith('line')&&ticks>=28;
    draw('C069',sit?1018:533,624,sit?4:0,276);
   }
   if(present.includes('C070'))draw('C070',1233,624,served?4:0,278,true);
   if(isTea)draw(P,1160,627,4,269,true);
   rect(c,667,488,341,32,'#e1a975');for(const x of [685,966])rect(c,x,520,22,111,'#985747');
   for(const x of served?[723,890]:[723]){
    const right=x>800&&(ticks>44||isTea&&s.facts['teaScene.served']);
    rect(c,x+(right?39:-22),435,40,29,'#eecc8e');rect(c,x+(right?45:-14),443,22,14,'#684353');
    rect(c,x,422,54,54,'#fff7cf');rect(c,x,426,54,7,'#a55438');rect(c,x-13,476,80,10,'#e5c388');
   }
   if(isTea&&served)for(const x of [743,910])for(let i=0;i<3;i++)rect(c,x+8*Math.sin(t*.19+i),415-((t*1.9+i*15)%47),5,12,'#fffde4bc');
   line=isTea?(key?(ticks<28?'「……」':pause?'ヴェラが取っ手を、こちらに向ける。':'「今度は、私と。」'):served?'湯気が二つ。':'テーブルには、カップが一つ。'):performanceCue(key,ticks);
  }else{
   const cast=present.filter(id=>!audience||s.actors[id]!.locationId==='stage');
   cast.forEach((id,i)=>{
    const x=836+(i-(cast.length-1)/2)*Math.min(207,1050/Math.max(1,cast.length-1));
    draw(id,x,630,id==='C074'?5:0,Math.min(226,1110/cast.length),i>cast.length/2);
   });
   line=loc==='audience'?'客席からは、袖の小さな動きまで見える。':'人を選んで声をかける。手前の札から別の場所へ歩けます。';
  }
  if(audience){
   const row=present.filter(id=>s.actors[id]!.locationId==='audience');
   for(let i=0;i<9;i++){
    const x=176+i*165;
    rect(c,x-69,661,138,71,'#4e1d34');rect(c,x-63,653,126,68,'#862f42');
    rect(c,x-59,656,118,5,'#e39361');
   }
   row.forEach((id,i)=>{
    const x=(s.facts['view.way1']?1166:341)+(s.facts['view.way1']?-1:1)*i*165;
    draw(id,x,722,id==='C080'&&key==='sweep.done'&&ticks>58?5:4,141,x>836);
   });
  }
  rect(c,593,24,486,74,'#23152ad6');
  text(c,isTea?'ヴェラの部屋':rehearsing?'稽古場':audience?'客席':loc==='lighting'?'照明の作業場':loc==='wings'?'舞台袖':loc==='dressing'?'控室':'街の小劇場',836,76,40);
  if(!this.hits.some(h=>h.person===P)){
   // The player is in the foreground, never on the actors' performance marks.
   const x=[94,1578,295,1360].find(x=>!this.hits.some(h=>h.person&&Math.abs(x-h.x)<114))??94;
   draw(P,x,720,audience?4:0,143,x>836);
  }
  rect(c,0,732,1672,208,'#18182c');
  if(key||isTea||audience)this.aside={actor:chair?'C078':'C069',text:line};
  else text(c,line,836,796,30);
  for(const [i,[to,label]] of [['rehearsal','稽古場'],['lighting','照明'],['wings','舞台袖'],['stage','舞台'],['audience','客席'],['theatreDoor','入口']].entries())this.tag(278+223*i,875,to!,label!);
 }
}
