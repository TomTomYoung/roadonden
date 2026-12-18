import {blockPlaceById} from '../content/block.ts';
import type {WorldState} from '../core/types.ts';

// The stopwatch, the cups and the focus use the same elapsed interval as the actors.
export function drawTheatre(c:CanvasRenderingContext2D,s:WorldState,progress:(id:string)=>number){
  const rect=(x:number,y:number,w:number,h:number,ink:string)=>{
    c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const paper='#fff0c6',wine='#983855',ink='#3b3744',brass='#e8af59',green='#74e4ad';
  const room=(id:string)=>blockPlaceById.get(id)!;
  const cup=(x:number,y:number,right:boolean)=>{
    rect(x+(right?7:-3),y+1,6,5,brass);rect(x+(right?9:-2),y+2,3,3,ink);
    rect(x,y,10,7,paper);rect(x,y,10,2,'#a96541');rect(x-2,y+7,14,2,brass);
  };
  const book=(where:string,marked:boolean)=>{
    const {x,y}=room(where);
    rect(x-46,y-81,38,26,ink);rect(x-44,y-82,34,23,paper);rect(x-28,y-82,2,23,'#c2b197');
    for(let i=0;i<3;i++)rect(x-41,y-78+i*5,11,2,'#997963');
    rect(x-23,y-73,10,2,wine);
    if(marked){rect(x-21,y-68,5,5,'#438785');rect(x-12,y-85,3,12,wine);}
  };
  if(s.objects.cupCut!.custody.kind==='place'||s.facts['cup.file'])book('script',!!s.facts['cup.file']);
  if(s.facts['cup.compare']&&!s.facts['cup.bound'])book('rehearsal',!!s.facts['trial.line']);
  if(s.objects.cupSet!.custody.kind==='place'){
    const {x,y}=room('dressing');cup(x-43,y-68,false);cup(x-23,y-68,true);
  }
  const ready=!!s.facts['cup.seated']&&!s.facts['cup.played'];
  if(s.facts['cup.lit']){
    for(const id of ['audience','stage','wings']){
      const {x,y}=room(id);rect(x+31,y-85,13,14,ink);rect(x+34,y-82,7,8,ready?green:brass);
    }
  }
  const rehearsal=progress('trial.pause')||progress('trial.line');
  const playing=progress('show.pause')||progress('show.line');
  const lightTest=progress('cup.light.pause')||progress('cup.light.line');
  const timing=rehearsal||playing||lightTest;
  if(!timing)return;
  const {x,y}=room(rehearsal?'rehearsal':'stage');
  const pause=!!(progress('trial.pause')||progress('show.pause')||progress('cup.light.pause'));
  const dx=x+(pause?16:-18);
  c.save();
  for(let i=0;i<18;i++)rect(dx-i,y-101+i*3,i*2+4,3,'#ffe49270');
  rect(x-14,y-48,55,5,'#82533b');rect(x-10,y-43,4,17,ink);rect(x+33,y-43,4,17,ink);
  if(!lightTest){
    cup(x-7,y-57,false);
    if(!pause||timing>.55)cup(x+8+Math.min(16,(timing-.55)*44),y-57,timing>.78);
  }
  rect(x-40,y-103,80,5,ink);rect(x-39,y-102,Math.round(78*timing),3,brass);
  c.restore();
}
