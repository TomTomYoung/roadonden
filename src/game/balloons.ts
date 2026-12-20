import type {Interaction} from '../content/dinner.ts';

export type Line={kind:'speech'|'thought';actor:string;words:string};
export type Anchor={x:number;head:number;foot:number};
export const thought=(words:string):Line=>({kind:'thought',actor:'player',words});
export const spoken=(actor:string,words:string):Line=>({kind:'speech',actor,words});
// Greetings may be spoken without quotation marks. Some describe what the
// visitor sees, even though the interaction opens on a particular resident.
export function greetingLine(actor:string,text:string,completed:boolean,description=false):Line{
 const observing=description||actor==='animal.dog.nora'||actor==='C020'||
   (actor==='C060'&&!completed)||(completed&&['C017','C018','C024'].includes(actor));
 return observing?thought(text):spoken(actor,text.replace(/^「(.*)」$/,'$1'));
}
// Sometimes another person answers, or the exchange started at a place.
const answers:Record<string,string>={
 'cup.blackout':'C072','view.way0':'C077','view.way1':'C077','nell.call':'C013',
 'bird.flip':'C051','bird.turn':'C053'
};
export function linesFor(i:Pick<Interaction,'who'|'text'|'id'>):Line[]{
 const {id,text}=i;
 if(id.startsWith('offer.'))return [thought('提案した内容：'+text)];
 // A quotation on a note, receipt or a copied page isn't a spoken line.
 if(id.startsWith('cup.copy.'))return [thought(text)];
 const who=answers[id]??i.who;
 const match=/^(?:アルマ|エイモス|オーレン)?「([^「」]+)」([\s\S]*)$/.exec(text);
 if(!who||!match)return [thought(text)];
 const lines=[spoken(who,match[1]!)];
 const after=match[2]!.trim().replace(/^。/,'');
 if(after)lines.push(thought(after));
 return lines;
}
export function sceneLines(text:string,actor:string):Line[]{
 const reply=/^(.*?)「([^「」]+)」(.*)$/.exec(text);
 if(!reply)return [thought(text)];
 const parts:Line[]=[];
 if(reply[1]?.trim())parts.push(thought(reply[1].trim()));
 parts.push(spoken(actor,reply[2]!));
 if(reply[3]?.trim())parts.push(thought(reply[3].trim()));
 return parts;
}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
// Screen coordinates. The tip stays over the head when the box reaches an
// edge. A short, slanted tail leaves room for the face and the adjacent actor.
export function placement(a:Anchor,w:number,h:number,bounds:{left:number;right:number;top:number;bottom:number},thinking:boolean){
 const gap=thinking?40:20;
 const {left,right,top,bottom}=bounds;
 const above=a.head-gap-h;
 const below=above<top&&a.foot+gap+h<=bottom;
 const y=clamp(below?a.foot+gap:above,top,bottom-h);
 const x=clamp(a.x-w*.41,left,right-w);
 const point=clamp(a.x-x,3,w-3);
 const root=clamp(point+(point>w/2?-1:1)*(thinking?26:14),27,w-27);
 return {x,y,root,point,below};
}

export class Balloons{
 readonly box=document.createElement('button');
 private name=document.createElement('strong');
 private label=document.createElement('span');
 private hint=document.createElement('small');
 private connector=document.createElement('span');
 private lines:Line[]=[];
 private current:Line|undefined;
 private ambientKey='';
 private ambient=false;
 private pinned=false;
 private key='';
 private identify:(actor:string)=>string;
 constructor(identify:(actor:string)=>string){
  this.identify=identify;
  this.box.type='button';this.box.id='balloon';this.box.hidden=true;
  this.label.className='balloon-copy';this.label.setAttribute('aria-live','polite');
  this.hint.className='balloon-hint';
  this.connector.className='balloon-tail';this.connector.setAttribute('aria-hidden','true');
  this.box.append(this.name,this.label,this.hint,this.connector);
  this.box.onclick=()=>this.advance();
  document.body.append(this.box);
 }
 get active(){return !!this.current}
 get thinking(){return this.current?.kind==='thought'}
 get actor(){return this.current?.actor}
 show(lines:Line[],ambient=false){
  this.ambient=ambient;
  this.lines=lines.slice();
  this.advance();
 }
 scene(key:string,lines:Line[]){
  if(key===this.ambientKey)return;
  if(this.active&&!this.ambient)return;
  this.ambientKey=key;
  this.show(lines,true);
 }
 reset(){
  this.ambientKey='';this.dismiss();
 }
 dismiss(){this.show([])}
 advance(){
  const line=this.current=this.lines.shift();
  this.key='';
  this.box.hidden=true;
  if(!line)return;
  this.box.dataset.kind=line.kind;
  this.box.dataset.actor=line.actor;
  this.name.textContent=this.thinking?'あなた':this.identify(line.actor);
  this.label.textContent=line.words;
  this.hint.textContent=this.lines.length?'次へ':'閉じる';
  this.box.setAttribute('aria-label',this.name.textContent+'　'+line.words+'　'+this.hint.textContent);
  this.connector.replaceChildren();
  if(this.thinking){
   for(let i=0;i<3;i++)this.connector.append(document.createElement('i'));
  }else this.connector.append(document.createElement('i'));
  this.pinned=false;
 }
 hide(){this.box.hidden=true;this.key=''}
 draw(canvas:HTMLCanvasElement,spot:Anchor|undefined){
  if(!this.current)return;
  const r=canvas.getBoundingClientRect();
  const sx=r.width/canvas.width,sy=r.height/canvas.height;
  const fit=canvas.id==='town'?Math.min(sx,sy):0;
  const a=spot&&{x:r.left+r.width/2+(spot.x-canvas.width/2)*(fit||sx),
   head:r.top+r.height/2+(spot.head-canvas.height/2)*(fit||sy),
   foot:r.top+r.height/2+(spot.foot-canvas.height/2)*(fit||sy)};
  const left=Math.max(8,r.left+6),right=Math.min(innerWidth-8,r.right-6);
  const top=Math.max(7,r.top),bottom=Math.min(innerHeight-7,r.bottom);
  const box=this.box;
  box.hidden=false;
  const maxWidth=Math.min(412,Math.max(120,right-left));
  if(box.style.maxWidth!==maxWidth+'px')box.style.maxWidth=maxWidth+'px';
  const w=box.offsetWidth,h=box.offsetHeight;
  const key=[a?.x,a?.head,a?.foot,top,bottom,left,right,w,h,innerHeight].join('/');
  if(key===this.key)return;
  this.key=key;
  // Outside the camera there is no real head to point at. Maintain identity
  // without assigning a line to an unrelated resident at the edge of the view.
  this.pinned=!a||a.x<left-6||a.x>right+6||a.head<top-3||a.head>bottom||bottom<top;
  box.classList.toggle('detached',this.pinned);
  const at=(x:number,y:number)=>box.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
  if(!a||this.pinned){
   this.connector.hidden=true;
   at((left+right-w)/2,clamp(bottom-h-10,8,innerHeight-h-18));return;
  }
  const gap=this.thinking?40:20;
  const above=a.head-gap-h;
  // Borrow space over the scene header on short screens if neither side fits.
  const logicalTop=above<top&&a.foot+h+gap>bottom?7:top;
  const p=placement(a,w,h,{left,right,top:logicalTop,bottom:Math.min(innerHeight-7,Math.max(bottom,logicalTop+h))},this.thinking);
  const y=above<logicalTop&&a.foot+gap+h<=innerHeight-7?a.foot+gap:p.y;
  const below=y>=a.foot;
  const rootY=below?0:h;
  const delta=below?-1:1;
  this.connector.hidden=!below&&y+h>a.head-12;
  at(p.x,y);
  this.connector.style.transform='translate('+p.root+'px,'+rootY+'px) scaleY('+delta+')';
  const dx=p.point-p.root;
  if(this.thinking){
   const dots=this.connector.children;
   for(const [j,f] of [.15,.50,.83].entries()){
    const dot=dots[j] as HTMLElement;
    dot.style.left=(dx*f)+'px';dot.style.top=(f*gap)+'px';
   }
  }else{
   const arrow=this.connector.firstElementChild as HTMLElement;
   arrow.style.transform='skewX('+Math.atan(dx/18)+'rad)';
  }
 }
}
