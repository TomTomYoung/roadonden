import {blockPlaces,blockPlaceById,type BlockPlace} from './block.ts';
import {townBuildings} from './town-layout.ts';

export type Point={x:number;y:number};
type Wall={x1:number;y1:number;x2:number;y2:number};
const point=(x:number,y:number)=>({x,y});
const walls:Wall[]=[];
const wall=(x1:number,y1:number,x2:number,y2:number)=>walls.push({x1,y1,x2,y2});
const ladderX=1660;
const opening=23;
// Footprint boundaries in the same world coordinates as the cutaway and the renderer.
function barrier(left:number,right:number,y:number,doors:number[]){
 let x=left;
 for(const door of doors.sort((a,b)=>a-b)){
  if(x<door-opening)wall(x,y,door-opening,y);
  x=Math.max(x,door+opening);
 }
 if(x<right)wall(x,y,right,y);
}
for(const b of townBuildings){
 const places=blockPlaces.filter(p=>p.building===b.id);
 const left=b.x,right=left+b.width;
 for(const p of places){
  const {x,y,id}=p;
  if(p.kind==='room'){
   barrier(x-64,x+64,y-112,id==='liftGround'?[x]:[]);
   wall(x-64,y-112,x-64,id==='scaffold'?y-24:y+13);
   wall(x+64,y-112,x+64,id==='iris'?y-24:y+13);
   barrier(x-64,x+64,y+13,[x]);
  }
  if(p.kind!=='hall')continue;
  const exits:number[]=[];
  if(p.floor===1){
   for(const door of places.filter(q=>q.floor===1))for(const key of door.links){
    if(blockPlaceById.get(key)!.kind==='outside')exits.push(key==='postSide'?blockPlaceById.get(key)!.x:door.id==='b1'?1080:door.x);
   }
  }else{
   exits.push(x);
   if(b.id==='O'&&p.floor===2)exits.push(blockPlaceById.get('liftUpper')!.x);
  }
  barrier(left,right,y+33,exits);
  wall(left,y-146,left,y+33);
  if(b.id==='H'&&p.floor!==2)wall(right,y-146,right,y-opening);
  else wall(right,y-146,right,y+33);
  if(p.floor===3)barrier(left,right,y-146,[x]);
 }
}
// The pet enclosure has a gate facing the yard, not an entrance from B's stairs.
wall(1126,706,1254,706);wall(1126,706,1126,795);wall(1254,706,1254,838);
wall(1126,838,1254,838);

// Axis-aligned sweep of the entire footprint, including the inside of each turn.
// Checked once per link, not once per frame, so fast-forward cannot skip a wall.
export function clearSegment(a:Point,b:Point,radius=12){
 if(a.x!==b.x&&a.y!==b.y)return false;
 const l=Math.min(a.x,b.x)-radius,r=Math.max(a.x,b.x)+radius;
 const top=Math.min(a.y,b.y)-radius,bottom=Math.max(a.y,b.y)+radius;
 return !walls.some(w=>w.x1<=r&&w.x2>=l&&w.y1<=bottom&&w.y2>=top);
}
function via(a:BlockPlace,b:BlockPlace):Point[]{
 const xy=point(a.x,b.y),yx=point(b.x,a.y);
 if(a.kind==='outside'&&b.kind==='outside'){
  if(a.id.startsWith('cross.')&&b.id.startsWith('south.'))return [point(a.x-12,a.y),point(a.x-12,b.y)];
  if(a.id==='breadLine'&&b.id==='marketBench')return [point(a.x,1350),point(b.x,1350)];
  if(a.id.startsWith('back.'))return [yx];
  if(a.id.startsWith('avenue.'))return [yx];
  return [xy];
 }
 if(a.kind==='outside')return via(b,a).reverse();
 if(b.kind==='outside'){
  if(a.id==='b1')return [point(1080,a.y),point(1080,b.y)];
  if(b.id==='postSide')return [point(a.x,a.y+40),point(b.x,a.y+40)];
  if(a.id==='cartGarage'||(a.id==='freightLow'&&b.id==='back.2'))return [point(a.x,730),point(b.x,730)];
  return [xy];
 }
 if(a.kind==='hall')return b.kind==='hall'?[]:b.kind==='roof'?[xy]:[yx];
 if(b.kind==='hall')return via(b,a).reverse();
 if(a.id==='dryCloth'&&b.id==='scaffold')return [
   point(a.x,a.y+40),point(ladderX,a.y+40),point(ladderX,b.y+40),point(b.x,b.y+40)];
 if(a.id==='mailShelf'&&b.id==='sorting')return [point(a.x,a.y+40),point(b.x,b.y+40)];
 if((a.id==='iris'&&b.id==='scaffold')||(a.id==='liftGround'&&b.id==='liftUpper'))return [];
 throw new Error('Missing passage '+a.id+' → '+b.id);
}

function compile(from:string,to:string,points:Point[]){
 const distances=[0];let length=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1]!,b=points[i]!;
  if(!clearSegment(a,b))throw new Error(`Wall on ${from} → ${to} (${a.x},${a.y})–(${b.x},${b.y})`);
  length+=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);distances.push(length);
 }
 if(!length)throw new Error('Empty passage '+from);
 return {from,to,points,distances,length};
}
type Passage=ReturnType<typeof compile>;
const paths=new Map<string,Passage>();
for(const a of blockPlaces)for(const key of a.links){
 const b=blockPlaceById.get(key)!;
 if(!b.links.includes(a.id))throw new Error('Missing reverse passage '+key);
 if(a.id>=key)continue;
 const points=[point(a.x,a.y),...via(a,b),point(b.x,b.y)]
   .filter((p,i,all)=>!i||p.x!==all[i-1]!.x||p.y!==all[i-1]!.y);
 paths.set(a.id+'>'+key,compile(a.id,key,points));
 paths.set(key+'>'+a.id,compile(key,a.id,points.slice().reverse()));
}
export function passage(from:string,to:string):Passage{
 const path=paths.get(from+'>'+to);
 if(!path)throw new Error('No passage '+from+' → '+to);
 return path;
}
export function along(path:Passage,fraction:number,spacing=0){
 // Travel companions follow in single file. Converge at the two shared endpoints.
 const {points,distances,length}=path;
 const d=length*Math.min(1,Math.max(0,fraction));
 const at=d+Math.sign(spacing)*Math.min(Math.abs(spacing),d*.7,(length-d)*.7);
 let i=1;while(i<points.length-1&&distances[i]!<at)i++;
 const a=points[i-1]!,b=points[i]!,t=(at-distances[i-1]!)/(distances[i]!-distances[i-1]!);
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,next:i};
}
