import type {Anchor} from './balloons.ts';
import {isLiftLeg,ridePosition} from '../core/passenger-lift.ts';
import {chase} from './scenes.ts';
import {drawTheatre} from './theatre-art.ts';
import {drawSchool} from './school-art.ts';
import {along,passage} from '../content/walkways.ts';
import { assets } from './assets.ts';
import { blockPlaces, blockPlaceById } from '../content/block.ts';
import { dinnerContent as content, P, D, B } from '../content/dinner.ts';
import { WORLD_WIDTH, WORLD_HEIGHT, districts, townBuildings } from '../content/town-layout.ts';
import type { WorldState } from '../core/types.ts';

const marketOffsets:Record<string,[number,number,number]>={
  greenKeg:[-52,2,.64],redKeg:[32,2,.64],flourOne:[-58,-3,.63],flourTwo:[-25,-3,.63],
  applePie:[-78,-29,.55],plumPie:[-42,-29,.55],priceCard:[45,-8,.85],grainReceipt:[32,-36,.5],
  coverCloth:[29,6,.57],fatherLoaf:[26,-40,.45],ninaSlice:[-7,-40,.4]
};

function objectArt(id:string,s:WorldState){
 if(id==='beddingA'||id==='beddingB'){const key=id.slice(-1);return s.facts[`elsie.${key}.folded`]?'bedding-folded':s.facts[`elsie.${key}.dry`]?'bedding-dry':'bedding-wet';}
 const special:Record<string,string>={
   promptCloth:'privacy-cloth',crescentTool:'toolbag',wagePacket:'letter',walkNote:'letter',travelPrint:'sign-new',
   familyPicture:'address-card',winterCoat:'coat',newPortrait:'address-card',travelBox:'package',brassCart:'cargo',
   extraTicket:'ticket-seven',shiftBook:'watch-book',cutting:'flower',oldTree:'tree',clubScript:'letter',clubGlass:'tea',rollBook:'watch-book',privacyCloth:'privacy-cloth',coverCloth:'yellow-cover',lineStub:'ticket-seven',priceCard:'price-card',
   grainSack:'flour-sack',grainReceipt:'address-card',flourOne:'flour-sack',flourTwo:'flour-sack',piePoster:'quiet-notice',
   applePie:'apple-pie',plumPie:'plum-pie',greenKeg:'green-keg',redKeg:'red-keg',fatherLoaf:'bread-tray',ninaSlice:'bread-slice',vibrationPads:'vibration-pads',ovenGauge:'oven-gauge',firstFlour:'flour-sack',breadSample:'bread-slice',breadStock:'bread-tray',ovenDial:'oven-dial',breadNotice:'quiet-notice',referenceClock:'clock',clockA:'clock',clockB:'clock',clockC:'clock',postalClock:'clock',repairOrder:'letter',calibrationReport:'address-card',watchBell:'bell',watchLantern:'watch-lantern',watchBook:'watch-book',calebMap:'route-map',patrolCopy:'route-map',rosePiano:'piano',noahClock:'clock',quietNotice:'quiet-notice',plateA:'plate-a',plateH:'plate-h',addressElias:'address-card',addressIris:'address-card',postalBag:'mailbag',postalBundle:'mail-bundle',abelTools:'toolbag',hughBrush:'toolbag',hesterPillow:'pillow',hesterCoat:'coat',stageCushion:'cushion',nellLetter:'letter',samTools:'toolbag',samLadder:'ladder',cradle:'cradle',irisClothes:'coat',eliasCoat:'coat'};
 const lower=id.toLowerCase();return special[id]??(lower.includes('puppet')?'puppet':lower.includes('loan')?'loanShoes':lower.includes('pot')?'pot':lower.includes('package')?'package':lower.includes('shoes')?'shoes':lower.includes('key')?'key':undefined);
}

export class BlockRenderer {
 private ctx:CanvasRenderingContext2D;
 private tracked='';
 private head:Anchor|undefined;
 thinking=false;
 track(id:string){this.tracked=id;this.head=undefined}
 anchor(){return this.head}
 private remember(x:number,y:number,h:number){
  this.head={x:x*this.zoom+this.offset.x,head:(y-h)*this.zoom+this.offset.y,foot:y*this.zoom+this.offset.y};
 }
 readonly images=new Map<string,HTMLImageElement>();
 private background=document.createElement('canvas');
 private definitions=new Map(content.actions.map(a=>[a.id,a]));
 private zoom=1;
 private offset={x:0,y:0};
 private center={x:650,y:450};
 private following=false;
 private dragged=false;
 constructor(private canvas:HTMLCanvasElement){
  this.ctx=canvas.getContext('2d')!;this.background.width=WORLD_WIDTH;this.background.height=WORLD_HEIGHT;
  const pointers=new Map<number,{x:number;y:number;sx:number;sy:number}>();
  const contact=()=>{
   const [a,b]=[...pointers.values()];
   if(!a)return;
   const clientX=b?(a.x+b.x)/2:a.x,clientY=b?(a.y+b.y)/2:a.y;
   return {clientX,clientY,distance:b?Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)):1};
  };
  canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||pointers.size===2)return;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
   this.dragged=pointers.size>1;
   canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
   const p=pointers.get(e.pointerId);
   if(!p)return;
   const prev=contact()!;
   p.x=e.clientX;p.y=e.clientY;
   if(Math.hypot(p.x-p.sx,p.y-p.sy)>5)this.dragged=true;
   if(!this.dragged)return;
   const next=contact()!;
   this.gesture(prev,next,next.distance/prev.distance);
  });
  const release=(e:PointerEvent)=>{
   if(!pointers.delete(e.pointerId))return;
   if(e.type!=='pointerup'||pointers.size)this.dragged=true;
  };
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();this.gesture(e,e,e.deltaY<0?1.25:.8);
  },{passive:false});
 }
 // Keep the world point below the fingers attached to their midpoint, even
 // across a canvas resize or several pointer events between animation frames.
 private gesture(old:Pick<MouseEvent,'clientX'|'clientY'>,next:Pick<MouseEvent,'clientX'|'clientY'>,ratio:number){
  const before=this.screenPoint(old);
  const x=this.center.x+(before.x-650)/this.zoom,y=this.center.y+(before.y-this.canvas.height/2)/this.zoom;
  this.following=false;
  if(ratio!==1)this.setZoom(this.zoom*ratio);
  const after=this.screenPoint(next);
  this.center={x:x+(650-after.x)/this.zoom,y:y+(this.canvas.height/2-after.y)/this.zoom};
  this.clampCenter();
 }
 async load(){
  await Promise.all(Object.entries(assets).map(async([id,asset])=>{const image=new Image();image.src=asset.src;await image.decode();this.images.set(id,image);}));
  const visible=this.ctx;this.ctx=this.background.getContext('2d')!;const c=this.ctx;c.imageSmoothingEnabled=false;
  c.fillStyle='#bcc7a9';c.fillRect(0,0,WORLD_WIDTH,WORLD_HEIGHT);
  for(let y=0;y<WORLD_HEIGHT;y+=24)for(let x=(y%48?12:0);x<WORLD_WIDTH;x+=48){c.fillStyle=(x+y)%96?'#b7c2a4':'#b2bea0';c.fillRect(x,y,4,4);}
  // Three continuous lanes, connected by side streets between the building rows.
  for(const [y,h]of [[900,80],[1050,140],[2220,80]]){c.fillStyle='#a3ada2';c.fillRect(0,y!,WORLD_WIDTH,h!);c.fillStyle='#e5d9b5';c.fillRect(0,y!+4,WORLD_WIDTH,5);c.fillRect(0,y!+h!-9,WORLD_WIDTH,5);for(let x=12;x<WORLD_WIDTH;x+=64){c.fillStyle='#bac1b0';c.fillRect(x,y!+h!/2,28,2);}}
  for(const [i,d]of districts.entries()){
   c.fillStyle='#a3ada2';c.fillRect(d.x-24,930,48,190);c.fillRect(i*1240+798,1120,40,1140);
   c.fillStyle='#d3d2b8';c.fillRect(i*1240+790,1200,8,1000);c.fillRect(i*1240+838,1200,8,1000);
   for(let x=i*1240+80;x<i*1240+1200;x+=180){this.asset('props.tree',x,1000,.75);this.asset('props.lamp',x+80,1000,.75);}
   for(let x=i*1240+140;x<i*1240+1100;x+=245){this.asset('props.bicycle',x,805,.65);this.asset('props.flower',x+64,780,.75);}
   for(let j=0;j<7;j++) {c.fillStyle='#ede5c8';c.fillRect(i*1240+802+j*8,1090,4,60);}
   if(d.id!=='market')this.label(d.name,d.x,1240,30);
  }
  // Market forecourt, sheltered intake and play square.
  this.line([[1650,1120],[1650,1350],[1460,1350]],'#b39e80',46);
  this.line([[1650,1350],[1830,1350],[1830,1380]],'#b39e80',46);
  this.line([[1650,1120],[1650,1350],[1460,1350]],'#e4d6b4',36);
  this.line([[1650,1350],[1830,1350],[1830,1380]],'#e4d6b4',36);
  for(const [x,y] of [[1460,1350],[1830,1380],[2270,830]] as const){
   c.fillStyle='#b39e80';c.fillRect(x-85,y-49,170,77);
   c.fillStyle='#dfcba7';c.fillRect(x-81,y-45,162,69);
   for(let dy=-41;dy<24;dy+=14)for(let dx=-76;dx<75;dx+=26){c.fillStyle='#d2bd99';c.fillRect(x+dx,y+dy,20,2);}
  }
  for(const [id,title] of [['breadLine','パンの列'],['marketBench','市場のベンチ'],['hopscotch','石けり広場'],['pieStand','パイ屋台'],['drip','粉袋の荷受け場'],['avenue.1','掲示板']] as const){
   const spot=blockPlaceById.get(id)!;this.label(title,spot.x,spot.y+43,16);
  }
  for(const x of [1360,1520,2100,2320])this.asset('props.tree',x,1210,1.35);
  this.label(districts[1].name,1855,1230,23);
  this.asset('props.market-seat',1788,1318,1.25);
  this.asset('props.hopscotch',1420,1286,1.25);
  this.asset('props.flower',1490,1303,.75);
  this.asset('props.pie-stall',2150,1020);
  this.asset('props.tree',1890,1275,1.4);
  for(const [x,y] of [[2470,815],[2670,815],[2670,1350],[3150,815],[3370,815]] as const){
   c.fillStyle='#a18d71';c.fillRect(x-91,y-68,182,102);c.fillStyle='#deceac';c.fillRect(x-87,y-64,174,94);
   for(let dy=-51;dy<32;dy+=13){c.fillStyle='#d2bd98';c.fillRect(x-83,y+dy,166,2);}
  }
  c.fillStyle='#899994';c.fillRect(3260,758,198,90);
  for(let dx=3272;dx<3455;dx+=26){c.fillStyle='#e9e5c9';c.fillRect(dx,768,15,69);}
  this.asset('props.tree',2548,1252,1.5);
  for(const [id,title] of [['broadDry','二本の竿'],['cartBay','台車置き場'],['netMat','木陰の繕い台'],['cartWash','洗い場'],['freightWalk','横断路']] as const){
   const pt=blockPlaceById.get(id)!;this.label(title,pt.x,pt.y+49,16);
  }
  this.asset('buildings.courtyard',0,750);
  for(const b of townBuildings){
   const kind=b.id==='A'?'apartment-a':b.id==='M'?'mixed-use':b.id==='B'?'apartment-b':`town-${b.skin}`;
   this.asset(`buildings.${kind}`,b.x,b.y);
   if(b.id==='V')for(const id of ['postDoor','postSide']){const door=blockPlaceById.get(id)!;this.line([[door.x,door.y+30],[door.x,940]],'#a3ada2',24);}
   for(const place of blockPlaces.filter(p=>p.building===b.id)){
    if(place.kind==='hall'){
     const start=b.x+14;
     c.fillStyle='#a1aa99';c.fillRect(start,place.y-18,place.x-start,35);
     c.fillStyle='#c5c3a7';c.fillRect(start,place.y-12,place.x-start,23);
     c.fillStyle='#868e7c';c.fillRect(start,place.y+12,place.x-start-22,4);
     for(let x=start+6;x<place.x-22;x+=24)c.fillRect(x,place.y+8,3,5);
     if(place.floor>1)this.asset('buildings.stairs',place.x-24,place.y+15);
     this.label(`${place.floor}F`,place.x,place.y+22,11);continue;
    }
    if(place.interior==='postalEntrance')this.asset(`interiors.${place.interior}`,place.x-40,place.y-70,.625);
    else if(place.kind==='roof')this.asset(`interiors.${place.interior}`,place.x-32,place.y-72,.5);
    else this.asset(`interiors.${place.interior}`,place.x-64,place.y-112);
    if(place.kind==='room'){
     // Keep the name on the lintel. The central threshold is where the path turns.
     c.fillStyle='#815f47';c.fillRect(place.x-64,place.y+8,42,6);c.fillRect(place.x+22,place.y+8,42,6);
     c.fillStyle='#ebd4aa';c.fillRect(place.x-22,place.y+8,44,9);
     c.fillStyle='#c29a69';c.fillRect(place.x-16,place.y+12,32,3);
    }
    const title=place.name.split('・').at(-1)!;
    this.label(place.kind==='roof'?'屋上':place.interior==='postalEntrance'?title:`${place.room} ${title.length>10?title.slice(0,9)+'…':title}`,place.x,place.kind==='room'?place.y-94:place.y+24,11);
   }
   const entrance=blockPlaces.find(p=>p.building===b.id&&p.floor===1&&p.kind==='hall')!;
   if(!b.original&&b.id!=='V'){this.line([[entrance.x,entrance.y+30],[entrance.x,b.y>1000?2260:940]],'#a3ada2',24);}
   this.label(b.name,b.x+b.width/2,b.y-44,17);
  }
  const ladder=passage('dryCloth','scaffold').points;
  this.line(ladder.slice(1,-1).map(p=>[p.x,p.y]),'#706653',32);
  this.line(ladder.slice(1,-1).map(p=>[p.x,p.y]),'#dfc79c',24);
  c.fillStyle='#786349';
  for(let y=ladder[3]!.y+8;y<ladder[2]!.y;y+=12)c.fillRect(ladder[2]!.x-12,y,24,4);
  for(const door of blockPlaces.filter(p=>p.floor===1&&p.id!=='b1')){
   for(const out of door.links){
    if(blockPlaceById.get(out)!.kind!=='outside')continue;
    const entry=out==='postSide'?blockPlaceById.get(out)!:door;
    this.line([[entry.x,door.kind==='hall'?door.y+15:door.y+52],[entry.x,door.y+(door.kind==='hall'?56:96)]],'#d6cba7',26);
   }
  }
  for(const name of ['b1','postSide','cartGarage','freightLow']){
   const to=name==='b1'?'street':name==='postSide'?'sorting':name==='cartGarage'?'cartWash':'back.2';
   const route=passage(name,to).points;
   this.line(route.slice(name==='postSide'?0:1,name==='postSide'?2:undefined).map(p=>[p.x,p.y]),'#d6cba7',20);
  }
  this.asset('interiors.petGarden',1126,706);this.label('ペット用の囲い',1190,842,12);this.label('共用中庭',650,885,14);
  this.ctx=visible;this.canvas.dataset.assetsReady=String(this.images.size);
 }
 private clampCenter(){const halfW=650/this.zoom,halfH=this.canvas.height/2/this.zoom;this.center.x=Math.max(halfW,Math.min(WORLD_WIDTH-halfW,this.center.x));this.center.y=WORLD_HEIGHT<halfH*2?WORLD_HEIGHT/2:Math.max(halfH,Math.min(WORLD_HEIGHT-halfH,this.center.y));}
 setZoom(value:number){this.zoom=Math.max(1300/WORLD_WIDTH,Math.min(3,value));const height=Math.min(900,Math.round(WORLD_HEIGHT*this.zoom));if(this.canvas.height!==height){this.canvas.height=height;this.canvas.style.aspectRatio=`1300 / ${height}`;}this.clampCenter();return this.zoom;}
 getZoom(){return this.zoom;}
 overview(){this.following=false;this.setZoom(1300/WORLD_WIDTH);this.center={x:WORLD_WIDTH/2,y:WORLD_HEIGHT/2};}
 follow(){this.following=true;this.setZoom(Math.max(1,this.zoom));}
 focus(x:number,y:number){this.following=false;this.setZoom(1);this.center={x,y};this.clampCenter();}
 drawMini(canvas:HTMLCanvasElement,s:WorldState){const c=canvas.getContext('2d')!,sx=canvas.width/WORLD_WIDTH,sy=canvas.height/WORLD_HEIGHT;c.fillStyle='#bbc5aa';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#889c8e';for(const y of [940,1120,2260])c.fillRect(0,y*sy,canvas.width,3);for(const b of townBuildings){c.fillStyle=b.original?'#7b9388':'#9e8e70';c.fillRect(b.x*sx,b.y*sy,b.width*sx,b.height*sy);}c.strokeStyle='#f5efcf';c.lineWidth=1;c.strokeRect((this.center.x-650/this.zoom)*sx,(this.center.y-this.canvas.height/2/this.zoom)*sy,1300/this.zoom*sx,this.canvas.height/this.zoom*sy);const p=this.position(P,s,0);c.fillStyle='#a63f34';c.fillRect(p.x*sx-3,p.y*sy-3,6,6);}
 miniFocus(canvas:HTMLCanvasElement,e:MouseEvent){const r=canvas.getBoundingClientRect();this.focus((e.clientX-r.left)/r.width*WORLD_WIDTH,(e.clientY-r.top)/r.height*WORLD_HEIGHT);}
 private asset(id:string,x:number,y:number,scale=1){const im=this.images.get(id)!;this.ctx.drawImage(im,x,y,im.width*scale,im.height*scale);}
 private label(text:string,x:number,y:number,size=12){const c=this.ctx;c.font=`${size}px "Yu Gothic",sans-serif`;const width=c.measureText(text).width;c.fillStyle='#f6f0e3ed';c.beginPath();c.roundRect(x-width/2-7,y-14,width+14,22,3);c.fill();c.fillStyle='#3b5655';c.textAlign='center';c.fillText(text,x,y+2);}
 private line(points:number[][],color:string,width:number){const c=this.ctx;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x!,y!):c.moveTo(x!,y!));c.stroke();}
 position(id:string,s:WorldState,subtick:number){
  const a=s.actors[id]!,p=blockPlaceById.get(a.locationId)!;
  const movement=s.actions.find(a=>a.phase==='running'&&this.definitions.get(a.definitionId)?.movement&&this.definitions.get(a.definitionId)!.actorIds.includes(id));
  let x=p.x,y=p.y;
  if(movement){
   const def=this.definitions.get(movement.definitionId)!,{from,to}=def.movement!;
   const f=isLiftLeg(def.movement)?ridePosition(movement,subtick).passenger:(movement.elapsedTicks+subtick)/def.durationTicks;
   const offset=(def.actorIds.indexOf(id)-(def.actorIds.length-1)/2)*20;
   const lift=from.startsWith('lift')&&to.startsWith('lift');
   const pos=along(passage(from,to),f,lift?0:offset);
   x=pos.x+(lift?offset:0);y=pos.y;
  }
  else{const locals=content.actors.filter(a=>s.actors[a.id]!.locationId===p.id&&!s.actions.some(r=>this.definitions.get(r.definitionId)?.movement&&this.definitions.get(r.definitionId)!.actorIds.includes(a.id)));
   const limit=p.kind==='hall'?18:p.kind==='outside'?56:46;
   x+=(locals.findIndex(a=>a.id===id)-(locals.length-1)/2)*Math.min(23,2*limit/Math.max(1,locals.length-1));
   if(p.id==='N.roof')x+=28;
   if(p.id==='cartWash'&&id===P)y+=20;
   if(p.id==='hopscotch'&&id===P)x=p.x-47;
   if(p.id==='hopscotch'&&id==='C035')x=p.x+4;
   if(p.id==='breadLine'&&!s.facts['queue.released']){
    if(id==='C029')x=p.x-20;
    if(id==='C035')x=p.x+20;
    if(id===P)x=p.x-58;
   }
   if((id===D||id===B)&&p.id==='yard'&&s.facts['ben.chasing']){const pose=chase(s.tick+subtick,s.actions.find(a=>a.definitionId==='dog.watch')?.elapsedTicks);
    const [dx,dy]=id===D?pose.dog:pose.kid;x=p.x+dx*86;y=p.y+dy*18;}}
  return{x,y,moving:!!movement};
 }
 draw(s:WorldState,path:string[],subtick:number){
  const c=this.ctx,player=this.position(P,s,subtick);
  if(this.following){this.center={x:player.x,y:player.y};this.clampCenter();}
  this.offset={x:650-this.center.x*this.zoom,y:this.canvas.height/2-this.center.y*this.zoom};
  this.canvas.dataset.camera=JSON.stringify({zoom:this.zoom,x:this.offset.x,y:this.offset.y,following:this.following});
  c.imageSmoothingEnabled=false;c.fillStyle='#d9dfc8';c.fillRect(0,0,1300,this.canvas.height);
  c.save();c.translate(this.offset.x,this.offset.y);c.scale(this.zoom,this.zoom);c.drawImage(this.background,0,0);
  const here=blockPlaceById.get(s.actors[P]!.locationId)!;
  c.strokeStyle='#b96f4e';c.lineWidth=2;c.setLineDash([5,5]);c.strokeRect(here.x-68,here.y-116,136,149);c.setLineDash([]);
  const trace:number[][]=[[player.x,player.y]];
  let origin=here.id;
  const running=s.actions.find(r=>this.definitions.get(r.definitionId)?.movement?.actorId===P);
  const queued=s.pending.find(r=>r.command.kind==='start'&&r.command.actorId===P)?.command;
  const def=this.definitions.get(running?.definitionId??(queued?.kind==='start'?queued.actionId:''));
  if(def?.movement){
   const segment=passage(origin,def.movement.to);
   const next=running?along(segment,isLiftLeg(def.movement)?ridePosition(running,subtick).passenger:(running.elapsedTicks+subtick)/def.durationTicks).next:0;
   for(const p of segment.points.slice(next))trace.push([p.x,p.y]);
   origin=segment.to;
  }else if(path.length)trace.push([here.x,here.y]);
  for(const to of path){
   if(!blockPlaceById.get(origin)!.links.includes(to))break;
   for(const p of passage(origin,to).points.slice(1))trace.push([p.x,p.y]);
   origin=to;
  }
  if(trace.length>1){this.line(trace,'#ffefbdbb',7);this.line(trace,'#a65e40',3);}
  const prop=(id:string,place:string,dx=0,dy=0,scale=.65)=>{const p=blockPlaceById.get(place)!;this.asset(`props.${id}`,p.x-24*scale+dx,p.y-48*scale+dy,scale);};
  prop('cargo','quay',5,s.facts['quay.stable']?0:-30);if(s.facts['quay.stand'])prop('stand','quay',5,12);
  if(s.facts['quay.flag'])prop('flag','quay',48,-35);
  prop(s.facts['garden.open']?'gate-open':'gate-closed','garden',-57,6);
  if(s.facts['toy.ready'])prop('toy','garden',30,-30,.4);
  if(s.facts['meal.ready'])prop('meal','home',37,-22,.5);
  if(s.facts['tea.done'])prop('tea','agnes',24,-20,.5);
  if(s.facts['bee.tea'])prop('tea','vera',42,-24,.45);
  prop(s.facts['post.open']?'post-door-open':'post-door-closed','postDoor',-6,-31,.75);
  prop('post-door-open','postSide',-6,-31,.75);
  if(s.facts['post.repaired'])prop('flag','postDoor',32,-28,.3);
  const desk=blockPlaceById.get('sorting')!;c.fillStyle='#d1b589';c.fillRect(desk.x-56,desk.y-40,112,48);c.fillStyle='#c3a57c';for(let y=desk.y-38;y<desk.y+8;y+=16)c.fillRect(desk.x-56,y,112,4);
  prop('postal-table','sorting',18,s.facts['post.tableMoved']?0:-18,.85);
  if(!s.facts['post.tableMoved'])prop('cargo','sorting',18,12,.4);
  prop('rug','vera',s.facts['cradle.level']?-40:2,10,.75);
  prop('bell','H.hall2',-14,-44,.5);
  if(s.facts['bell.fixed'])prop('rope','H.hall2',-14,-25,.45);
  prop('ladder','scaffold',48,4,.75);if(s.facts['sam.externalReady'])prop('rope','scaffold',38,-40,.5);
  prop('exhaust-vent','bakeYard',0,-48,.7);prop('drying-rack','smallDry',70,-12,1.4);
  if(s.facts['cloth.mounted'])prop('curtain-closed','iris',-37,-70,.65);
  if(s.facts['pad.mounted'])prop('vibration-pads','basil',-35,-5,.7);
  if(s.facts['iris.returnOpen'])prop('flag','iris',-48,-52,.45);
  if(s.facts['hester.coatReady']&&!s.facts['hester.pillowHere'])prop('cushion','hester',-27,-48,.5);
  if(s.facts['celia.curtain'])prop('curtain-closed','celia',-39,-70,.65);
  const time=s.tick+subtick;
  if(s.facts['beam.way0']||s.facts['beam.way1']){
    const spot=blockPlaceById.get('stage')!;
    c.fillStyle='#ffecae88';c.beginPath();c.ellipse(spot.x+(s.facts['beam.way0']?24:0),spot.y,29,8,0,0,Math.PI*2);c.fill();
  }
  if(s.facts['view.plan'])prop('chair','audience',s.facts['view.way0']?-39:37,5,.58);
  if(s.facts['root.send']||!s.facts['root.done'])prop('flower','bRoof',36,1,.7);
  if(s.facts['printout.done'])prop('letter','shuttle',42,-37,.8);
  // Follow only the actual location of each object, even during a saved crossing.
  const isAt=(key:string,where:string)=>s.objects[key]!.custody.kind==='place'&&s.objects[key]!.custody.id===where;
  const progress=(id:string)=>{
   const current=s.actions.find(a=>a.definitionId===id&&a.phase==='running');
   return current?Math.min(1,(current.elapsedTicks+subtick)/this.definitions.get(id)!.durationTicks):0;
  };
  drawSchool(c,s,progress);
  // The stage border and the loose roll are different views of the very same item.
  const loom=blockPlaceById.get('loom')!,stage=blockPlaceById.get('stage')!;
  this.asset('props.bird-loom',loom.x-49,loom.y-99,1);
  if(isAt('birdSample','loom')){
    const up=s.facts['bird.right'],face=s.facts['bird.face'];
    c.save();c.translate(loom.x,loom.y-62+(s.facts['bird.stop']?0:Math.round(Math.sin(time*.5)*2)));
    if(face&&!up)c.rotate(Math.PI);
    this.asset(face?'props.bird-face':'props.bird-back',-41,-15,.215);c.restore();
  }
  if(isAt('birdChart','pattern'))prop('bird-plate','pattern',-41,-47,.65);
  if(isAt('birdSample','finished')){
    const shelf=blockPlaceById.get('finished')!;
    this.asset('props.bird-face',shelf.x-49,shelf.y-98,.23);
    if(isAt('hemCloth','finished'))prop('bird-roll','finished',12,-30,.46);
  }
  prop(s.facts['cool.lock']?'bird-shut':'bird-plate','machine',-39,-49,.57);
  prop(s.facts['cool.wait']?'cool-clear':'cool-mist','heated',-45,-63,.74);
  if(s.facts['cool.tea'])prop('two-teas','workRest',-18,-20,.65);
  if(isAt('jugPail','water'))prop(s.facts['jug.fill.repair']||s.facts['jug.split']?'jug-dry':'jug-leak','water',-44,-34,.55);
  if(isAt('jugA','water'))prop('jug-pair','water',8,-42,.57);
  if(isAt('firstBox','finished'))prop('lid-before','finished',-51,-10,.6);
  if(isAt('firstBox','tools'))prop(s.facts['lid.pack']?'lid-shut':s.facts['lid.fix']?'lid-open':'lid-before','tools',-40,-42,.7);
  const rise=(s.facts['hem.rise']&&!s.facts['hem.down']?1:0)+progress('hem.rise')+progress('hem.encoreUp')-progress('hem.encoreDown');
  const y=stage.y-106-Math.round(69*rise);
  c.save();c.beginPath();c.rect(stage.x-56,stage.y-106,112,84);c.clip();
  this.asset(s.facts['hem.rust.sew']?'props.hem-gold':'props.hem-drop',stage.x-56,y,1.17);
  if(s.facts['hem.blue.sew'])this.asset('props.bird-face',stage.x-56,y+44,.292);
  c.restore();
  if(s.facts['hem.wings'])prop('cue-lamp','wings',-29,-59,.53);
  if(s.facts['hem.start'])for(const dx of [-51,27])prop('cue-lamp','stage',dx,-60,.43);
  drawTheatre(c,s,progress);
  const bay=blockPlaceById.get('cartBay')!;
  c.strokeStyle='#fff9de';c.lineWidth=4;c.strokeRect(bay.x-68,bay.y-56,136,76);
  for(const dx of [-54,47])for(const dy of [-49,5]){c.fillStyle='#6c796d';c.fillRect(bay.x+dx,bay.y+dy,10,11);}
  if(isAt('gameNet','cartBay'))prop('ball-net','cartBay',-23,-15,1.4);
  prop('drying-rack','broadDry',-53,-29,1.1);prop('drying-rack','broadDry',33,-29,1.1);
  if(s.facts['net.mat'])prop('thread-mat','netMat',-25,4,1.3);
  if(isAt('gameNet','netMat'))prop(s.facts['net.mend']?'net-roll':'ball-net','netMat',-5,-10,.65);
  if(s.facts['net.away'])prop('net-roll','netDry',18,-17,.5);
  if(isAt('towMotor','cross.2'))prop('motor-cart','cross.2',-58,5,.88);
  if(isAt('towMotor','cartGarage'))prop('motor-cart','cartGarage',0,-30,.56);
  if(isAt('washTub','cartWash'))prop('blue-bucket','cartWash',-94,-5,.83);
  if(s.facts['wash.still']&&!s.facts['wash.found']&&Math.floor(time/6)%2===0)prop('lost-ring','cartWash',-78,-42,.32);
  if(s.facts['wash.clear']){c.fillStyle='#ffdf69';c.fillRect(3226,761,6,88);}
  if(s.facts['lane.mark'])prop('stripe-sign','cartWash',68,-28,.64);
  if(s.facts['lane.far'])prop('stripe-sign','freightWalk',45,6,.68);
  if(s.facts['haul.signal']){
   c.fillStyle=s.facts['haul.halt']||s.facts['haul.check']?'#b74337':s.facts['lane.closed']?'#326da4':'#eee4b9';
   c.fillRect(3290,767,18,13);
  }
  const cart=s.objects.cartBody!.custody;
  if(cart.kind!=='consumed'){
   const {x,y}=cart.kind==='actor'?this.position(cart.id,s,subtick):blockPlaceById.get(cart.id)!;
   const dx=x+(cart.kind==='actor'?14:-44);
   this.asset('props.striped-cart',dx,y-32,.75);
   if(s.objects.paintBox!.custody.kind==='object'&&s.objects.paintBox!.custody.id==='cartBody')this.asset('props.cargo',dx+20,y-46,.52);
  }
  const lower=blockPlaceById.get('freightLow')!,upper=blockPlaceById.get('freightHigh')!;
  let height=isAt('freightCab','freightHigh')?1:0;
  height+=progress('lift.raise')+progress('lift.paperUp')-progress('lift.normal')-progress('lift.paperEnd');
  const platform=lower.y+(upper.y-lower.y)*height;
  this.asset('props.freight-car',lower.x-56,platform-86,.67);
  for(const [objectId,sprite] of [['paintBox','cargo'],['paperRoll','bedding-folded']] as const){
   const item=s.objects[objectId]!.custody;
   if(item.kind==='object'&&item.id==='freightCab')this.asset('props.'+sprite,lower.x-45,platform-76,.46);
   if(isAt(objectId,'freightHigh'))prop(sprite,'freightHigh',objectId==='paintBox'?21:42,-36,.38);
  }
  if(isAt('wetBoots','washBoots'))prop('green-boots','washBoots',20,3,.58);
  if(isAt('wetBoots','shoe'))prop('green-boots','shoe',60,4,.47);
  const roof=blockPlaceById.get('N.roof')!;
  this.asset('props.pond-tray',roof.x-143,roof.y-66,1.62);
  if(isAt('blueSkiff','modelBoat'))prop('blue-skiff','modelBoat',13,-22,.6);
  if(isAt('blueSkiff','N.roof'))prop('blue-skiff','N.roof',68,-16,.63);
  const fromLeft=s.facts['boat.set.launch'],moved=s.facts['boat.set.buoy'];
  const destX=roof.x-(moved?97:32),destY=roof.y+(moved?6:-23);
  c.fillStyle='#935f28';c.fillRect(destX-2,destY-3,13,10);c.fillStyle='#ffe264';c.fillRect(destX,destY-4,9,8);
  if(s.facts['boat.leaf']){
   const arc=time/13;
   this.asset('props.wet-leaf',roof.x-81+Math.round(Math.cos(arc)*49),roof.y-16+Math.round(Math.sin(arc)*18),.25);
  }
  const race=progress('boat.again'),sailing=progress('boat.arrived');
  if(isAt('paperBoat','N.roof')||race){
   const f=race|| (s.facts['boat.arrived']?1:sailing);
   const missed=!s.facts['boat.sailing']&&!fromLeft&&!moved?Math.sin(progress('boat.retry')*Math.PI):0;
   const x=(roof.x-(fromLeft?111:47))*(1-f)+destX*f-17+12*missed;
   const y=(roof.y+5)*(1-f)+destY*f-25-Math.sin(f*Math.PI)*13-15*missed;
   this.asset('props.red-sail',Math.round(x),Math.round(y),.39);
  }

  if(!s.facts['queue.released']){
   c.strokeStyle='#fff3c9';c.lineWidth=3;
   for(const x of [1630,1670]){c.beginPath();c.ellipse(x,1122,15,7,0,0,Math.PI*2);c.stroke();}
  }
  if(s.facts['queue.play']){c.fillStyle='#fffaee';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText('7',1460,1348);}
  if(s.facts['pie.open'])prop('flag','pieStand',15,-66,.55);
  if(!s.facts['pie.posted'])prop('sign-old','avenue.1',-53,-7,.9);
  if(s.facts['pie.posted'])prop('sign-new','avenue.1',-53,-7,.9);
  prop(s.facts['mill.level']?'even-scale':'low-scale','mill',-28,-31,.64);
  if(!s.facts['tom.delivered']){c.fillStyle='#559aa6';c.fillRect(2314,Math.round(761+time*3%62),4,8);c.fillRect(2301,829,32,4);}
  if(s.facts['mabel.locked']||s.facts['mabel.closed'])prop('shutter-closed','market',0,-22,1.1);
  if(s.facts['leo.closed'])prop('shutter-closed','shoe',0,-22,1.1);
  prop('return-box','shoe',52,10,.55);
  for(const [id,obj]of Object.entries(s.objects)){
   if((id==='breadSample'||id==='breadStock')&&!s.facts['bread.baked'])continue;
   if((id==='fatherLoaf'||id==='ninaSlice')&&!s.facts['bread.baked'])continue;
   if(id==='lineStub'&&obj.custody.kind==='place')continue;
   if(id==='piePoster'&&obj.custody.kind==='place')continue;
   if(id==='priceCard'&&obj.custody.kind==='place'&&obj.custody.id==='bakery')continue;
   if(id==='privacyCloth'&&s.facts['cloth.mounted'])continue;
   const asset=objectArt(id,s);
   if(asset&&obj.custody.kind==='place'&&obj.custody.id==='broadDry'){
    prop(asset,'broadDry',id==='beddingA'?-46:40,-40,.65);continue;
   }
   if(asset&&obj.custody.kind==='place'&&marketOffsets[id]){
    prop(asset,obj.custody.id,...marketOffsets[id]);continue;
   }
   if(asset&&obj.quantity>0&&obj.custody.kind==='place'&&blockPlaceById.has(obj.custody.id))prop(asset,obj.custody.id,id==='cradle'?12:(id==='beddingA'||id==='beddingB')&&obj.custody.id==='smallDry'?70:id==='beddingB'?28:id==='clockB'?0:id==='clockC'?35:-35,id==='cradle'?8:id==='noahClock'&&s.facts['noah.clockMounted']?-70:-22,id==='cradle'?.85:.48);
   // Custody remains simulation data; sprites never decide whether an object was delivered.
  }
  prop(s.facts['lift.signposted']?'sign-new':'sign-old','liftOld',-36,-45,.6);prop('sign-new','liftGround',45,-45,.5);
  if(s.actions.some(a=>a.definitionId==='alf.ring'))prop('bell','inn',22,-25,.5);
  if(s.facts['rose.sounding'])for(const id of ['basil','martha']){const p=blockPlaceById.get(id)!;c.fillStyle='#a77953';for(let i=0;i<3;i++)c.fillRect(p.x-51+i*6,p.y-62-i*4,3,7);}
  if(!s.facts['noah.clockMounted'])prop('clock-hook','martha',-35,-70,.5);
  for(const run of s.actions){const d=this.definitions.get(run.definitionId)!;if(d.movement&&isLiftLeg(d.movement)){
   const pos=along(passage(d.movement.from,d.movement.to),ridePosition(run,subtick).car,0);
   this.asset('props.elevator-car',pos.x-32,pos.y-53,1);
  }}
  for(const actor of content.actors){
   const pos=this.position(actor.id,s,subtick),im=this.images.get(`residents.${actor.id===D?'dog':actor.id}`)!;
   if(actor.id==='C060'&&!pos.moving&&!s.facts['club.reply']&&s.actors.C060!.locationId==='clubStage'){
    const x=pos.x,y=pos.y;
    if(actor.id===this.tracked)this.remember(x,y,59);
    c.fillStyle='#792f37';c.fillRect(x-17,y-59,36,53);
    for(let i=0;i<3;i++){c.fillStyle='#b6544c';c.fillRect(x-15+i*12,y-59,7,50);}
    c.fillStyle='#e5ba77';c.fillRect(x-17,y-12,36,3);
    c.fillStyle='#a63b32';c.fillRect(x-9,y-4,8,5);c.fillRect(x+2,y-4,8,5);
    if(s.facts['club.shoes']&&!s.facts['club.paper']){c.fillStyle='#fff4d5';c.fillRect(x+12,y-26,12+Math.round(Math.sin(time*.4)*3),14);}
    continue;
   }
   const working=s.actions.find(a=>this.definitions.get(a.definitionId)!.actorIds.includes(actor.id)&&!this.definitions.get(a.definitionId)!.concurrent);
   const held=Object.entries(s.objects).some(([,o])=>o.quantity>0&&o.custody.kind==='actor'&&o.custody.id===actor.id);
   let frame=pos.moving?1+Math.floor((s.tick+subtick)/3)%2:working?3:0;
   if(working?.definitionId.includes('dinner')||working?.definitionId.includes('eat'))frame=4;
   if(working?.definitionId.includes('dance')||(actor.id==='C008'&&s.facts['leo.danced']&&s.actors[actor.id]!.locationId==='upstairs'))frame=5;
   if((['C001','C002','C003'].includes(actor.id)&&s.completions[actor.id]&&s.actors[actor.id]!.locationId==='home')||(actor.id==='C007'&&s.facts['celia.ate']))frame=4;
   if(['C009','C010','C011','C025'].includes(actor.id)&&s.completions[actor.id]&&!pos.moving)frame=4;
   if(actor.id==='C035'&&s.actions.some(a=>a.definitionId==='queue.balance')&&!pos.moving){
    frame=Math.floor(time/15)%2===0?1:2;pos.y-=Math.max(0,Math.sin(time*.3))*3;
   }
   if(actor.id==='C035'&&s.facts['queue.play']&&!pos.moving){
    const jump=Math.max(0,Math.sin(time*.4));pos.y-=jump*13;pos.x+=Math.sin(time*.2)*11;frame=jump>0?5:0;
   }
   if(['C049','C050','C052'].includes(actor.id)&&s.actors[actor.id]!.locationId==='workRest'&&!pos.moving)frame=4;
   if(actor.id==='C072'&&s.actors.C072!.locationId==='audience'&&!pos.moving)frame=4;
   if(working&&/^(trial|show)\./.test(working.definitionId)){
    if(actor.id==='C069'&&working.definitionId.endsWith('.line')&&working.elapsedTicks>=28)frame=4;
    if(actor.id==='C070')frame=working.elapsedTicks>38?4:0;
    if(actor.id==='C071')frame=5;
   }
   if(actor.id==='C072'&&s.facts['hem.free']&&!s.facts['hem.rise'])frame=5;
   if(actor.id==='C036'&&s.facts['nina.eat']&&!pos.moving)frame=4;
   if(actor.id==='C021'&&s.facts['bee.rest'])frame=4;
   if(['C034','C057'].includes(actor.id)&&s.completions[actor.id]&&!pos.moving)frame=4;
   if(actor.id==='C013'&&s.facts['nell.sewing']&&!pos.moving)frame=3;
   if(!pos.moving&&held&&!working&&frame===0)frame=3;
   if(actor.id===D)frame=held?3:pos.moving||s.facts['ben.chasing']?Math.floor((s.tick+subtick)/3)%2:2;
   if(!pos.moving){
    const id=actor.id,activity=working?.definitionId;
    if(id==='C074'&&(!s.completions[id]||activity==='beam.done')){frame=5;pos.x+=Math.sin(time*.14)*18;pos.y-=Math.abs(Math.sin(time*.25))*8}
    if(id==='C080'&&!s.facts['sweep.plan']){frame=3;pos.x+=Math.sin(time*.1)*20}
    if(id==='C006'&&!s.facts['ruth.returned']){frame=3;pos.y+=Math.sin(time*.6)*2}
    if(id==='C001'&&!s.facts['meal.ready']&&!working&&s.actors[id]!.locationId==='home'){pos.x+=Math.sin(time*.05)*21;frame=1+Math.floor(time/3)%2}
    if((id==='C077'&&s.facts['view.seated'])||(id==='C080'&&s.actors[id]!.locationId==='audience'))frame=4;
    if(id==='C008'&&!s.completions[id]&&!working&&time%32<7)frame=5;
    if(id==='C078'&&activity==='cue.done'){frame=5;pos.x+=Math.min(18,working!.elapsedTicks*.5)}
    if(id===B&&s.facts['ben.chasing'])frame=chase(time).rest?3:1+Math.floor(time/2)%2;
   }
   if(actor.id==='C020'){
    frame=s.facts['finn.sleeping']?4:s.facts['finn.held']?3:s.facts['finn.quiet']?2:Math.floor((s.tick+subtick)/8)%2;
    if(s.facts['finn.held']){const bee=this.position('C021',s,subtick);pos.x=bee.x+8;pos.y=bee.y-12;}else{const room=blockPlaceById.get('vera')!;pos.x=room.x+19;pos.y=room.y-10;}
   }
   const h=actor.id===D?48:80,scale=actor.id===D?.75:.5;
   if(this.tracked===actor.id)this.remember(pos.x,pos.y,(h-7)*scale);
   if(actor.id===P){c.fillStyle='#ad5f3d';c.fillRect(pos.x-17,pos.y+3,34,4);if(!this.thinking){c.fillStyle='#fff1c9';c.fillRect(pos.x-6,pos.y-52,12,4);c.fillRect(pos.x-3,pos.y-48,6,4)}}
   if(!pos.moving&&((actor.id==='C017'&&s.facts['hester.lying'])||(actor.id==='C018'&&s.facts['alf.lying'])||(actor.id==='C024'&&s.facts['noah.lying']))){const bed=blockPlaceById.get(actor.id==='C017'?'hester':actor.id==='C018'?'alfRoom':'martha')!;if(this.tracked===actor.id)this.remember(bed.x-39,bed.y-16,30);c.save();c.translate(bed.x-22,bed.y-30);c.rotate(-Math.PI/2);c.drawImage(im,0,0,64,80,-16,-20,32,40);c.restore();}
   else c.drawImage(im,frame*64,0,64,h,pos.x-32*scale,pos.y-(h-7)*scale,64*scale,h*scale);
   if(actor.id===D&&held){c.fillStyle='#af3032';c.fillRect(pos.x+11,pos.y-14,14,6);c.fillRect(pos.x+11,pos.y-17,6,4);}
   if(actor.id!==D){const priority=['coverCloth','fatherLoaf','ninaSlice','watchLantern','watchBook','calebMap','patrolCopy','noahClock','plateA','plateH','postalBundle','postalBag'];const carried=Object.entries(s.objects).sort(([a],[b])=>(priority.includes(a)?priority.indexOf(a):9)-(priority.includes(b)?priority.indexOf(b):9)).find(([id,o])=>objectArt(id,s)&&o.quantity>0&&o.custody.kind==='actor'&&o.custody.id===actor.id);if(carried&&!(actor.id==='C035'&&s.facts['queue.play'])){const kind=objectArt(carried[0],s);if(kind)this.asset(`props.${kind}`,pos.x-10,pos.y-24,.42);}}
  }
  const minute=(960+time/10)%1440;
  const dark=minute<320?1:minute<445?(445-minute)/125:Math.min(1,Math.max(0,(minute-1010)/170));
  c.fillStyle='rgba(33,30,78,'+(dark*.32)+')';c.fillRect(0,0,WORLD_WIDTH,WORLD_HEIGHT);
  if(dark>.01)for(const b of townBuildings){
   for(let j=0;j<3;j++){
    const x=b.x+59+j*107,y=b.y+530;
    const light=c.createRadialGradient(x,y,4,x,y,97);
    light.addColorStop(0,'rgba(255,202,107,'+dark*.53+')');light.addColorStop(1,'#ffe7b400');
    c.fillStyle=light;c.fillRect(x-97,y-97,194,194);
   }
  }
  c.restore();
 }
 private screenPoint(e:Pick<MouseEvent,'clientX'|'clientY'>){const r=this.canvas.getBoundingClientRect(),scale=Math.min(r.width/1300,r.height/this.canvas.height),ox=(r.width-1300*scale)/2,oy=(r.height-this.canvas.height*scale)/2;return {x:(e.clientX-r.left-ox)/scale,y:(e.clientY-r.top-oy)/scale};}
 hit(e:MouseEvent){if(this.dragged)return;const p=this.screenPoint(e),x=(p.x-this.offset.x)/this.zoom,y=(p.y-this.offset.y)/this.zoom;let nearest:typeof blockPlaces[number]|undefined,distance=Infinity;for(const place of blockPlaces){const d=Math.hypot(place.x-x,place.y-y);if(d<distance){distance=d;nearest=place;}}return distance<75?nearest?.id:undefined;}
}
