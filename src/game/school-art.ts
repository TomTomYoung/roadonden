import type {WorldState} from '../core/types.ts';
import {blockPlaceById} from '../content/block.ts';

// Small changes in the rooms are visible from the town view as their owners work.
export function drawSchool(c:CanvasRenderingContext2D,s:WorldState,progress:(id:string)=>number){
 const p=(id:string)=>blockPlaceById.get(id)!;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
 };
 const paper='#fff2cd',wood='#925a3e',ink='#3c5357',red='#a74942',teal='#458c85';
 const notice=p('clubExit');
 rect(notice.x-54,notice.y-67,44,31,wood);rect(notice.x-51,notice.y-64,38,25,paper);
 for(let i=0;i<3;i++){
  rect(notice.x-46,notice.y-60+7*i,16,3,ink);
  if(i<2||s.facts['club.note'])rect(notice.x-24,notice.y-61+7*i,5,5,teal);
 }
 rect(notice.x+20,notice.y-61,30,20,s.facts['club.close']?teal:red);
 rect(notice.x+25,notice.y-53,20,4,paper);
 const paint=s.objects.clubPainting!.custody;
 if(paint.kind==='place'){
  const {x,y}=p(paint.id);
  rect(x-52,y-74,56,40,paper);rect(x-48,y-70,48,32,'#bfdee0');
  rect(x-48,y-51,48,13,'#5796b2');rect(x-36,y-52,24,4,wood);
  rect(x-33,y-48,18,3,wood);rect(x-24,y-66,2,14,ink);
  for(let j=0;j<5;j++)rect(x-22,y-65+j*2,j*2+2,2,red);
  rect(x-53,y-78,8,9,wood);rect(x-3,y-78,8,9,wood);
 }
 for(const [key,offset] of [['clubCups',-44],['clubGlass',-26]] as const){
  const owner=s.objects[key]!.custody;
  if(owner.kind!=='place')continue;
  const spot=p(owner.id),x=spot.x+offset,y=spot.y-44;
  rect(x,y,14,15,ink);rect(x+2,y,10,13,paper);
  if(key==='clubGlass'&&s.objects.clubJuice!.quantity)rect(x+2,y+4,10,8,'#e9a940');
 }
 const {x,y}=p('playRoom'),swap=s.facts['roll.swap'],t=progress('roll.goal');
 rect(x-56,y-45,10,22,wood);rect(x+8,y-45,10,22,wood);
 rect(x-56,y-53,74,10,swap?wood:'#355474');rect(x-53,y-50,68,4,swap?'#dbab67':paper);
 const bowl=s.facts['roll.goal']||t?x+28:x+39;
 rect(bowl-12,y-45,24,5,red);rect(bowl-9,y-40,18,5,wood);
 if(s.facts['roll.mark'])rect(x+25,y-34,5,3,paper);
 const u=s.facts['roll.goal']?1:Math.min(1,t*1.6);
 const ballX=x-50+u*u*78,ballY=y-61+9*Math.max(0,(u-.9)*10);
 rect(ballX,ballY,8,8,'#2e7560');rect(ballX+2,ballY,3,3,'#b6e6ac');
 if(s.facts['roll.return']){
  const r=p('reading');rect(r.x+29,r.y-68,9,24,'#355474');rect(r.x+29,r.y-64,9,3,paper);
 }
}
