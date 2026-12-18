import {mkdir,writeFile} from 'node:fs/promises';
const root='public/pixel-assets',entries=[];
// Art is authored on a two-dimensional pixel grid. SVG only stores the pixel runs.
// Original smooth source assets remain in public/assets; no resampling filter is used.
const palette={ink:'#3d4647',wood:'#aa7953',woodLight:'#d3a475',cream:'#eddfba',light:'#f6edcf',green:'#65886d',leaf:'#92aa72',teal:'#709a99',dark:'#435e66',red:'#b46a57',gold:'#d8ae59',blue:'#7b93ad',pink:'#c79591'};
class Pixels{
 constructor(w,h){this.w=w;this.h=h;this.rows=Array.from({length:h},()=>Array(w).fill(null));}
 rect(x,y,w,h,color){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(yy>=0&&yy<this.h&&xx>=0&&xx<this.w)this.rows[yy][xx]=color;return this;}
 dot(x,y,color){return this.rect(x,y,1,1,color);}
 line(x0,y0,x1,y1,color){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,error=dx+dy;for(;;){this.dot(x0,y0,color);if(x0===x1&&y0===y1)break;const e=2*error;if(e>=dy){error+=dy;x0+=sx;}if(e<=dx){error+=dx;y0+=sy;}}return this;}
 box(x,y,w,h,color,inside){this.rect(x,y,w,h,color);if(w>2&&h>2)this.rect(x+1,y+1,w-2,h-2,inside);return this;}
 svg(scale=4){let runs='';for(let y=0;y<this.h;y++){for(let x=0;x<this.w;){const color=this.rows[y][x];let end=x+1;while(end<this.w&&this.rows[y][end]===color)end++;if(color)runs+=`<rect x="${x*scale}" y="${y*scale}" width="${(end-x)*scale}" height="${scale}" fill="${color}"/>`;x=end;}}return runs;}
}
async function save(dir,id,p,usage,states=['static'],scale=4){await mkdir(`${root}/${dir}`,{recursive:true});const width=p.w*scale,height=p.h*scale;await writeFile(`${root}/${dir}/${id}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${p.svg(scale)}</svg>`);entries.push({id:`${dir}.${id}`,file:`${dir}/${id}.svg`,width,height,pixelWidth:p.w,pixelHeight:p.h,pixelScale:scale,usage,states,source:'scripts/make-town-assets.mjs',license:'Project original'});}
const colors=[['#cdb28b','#708e88'],['#b0bbb5','#657e8d'],['#d4c5a2','#a28070'],['#c3b4ae','#946d73'],['#b9bf9e','#7c8c6c'],['#d2b59b','#a67f58']];
for(const [id,width,skin]of [['apartment-a',350,0],['mixed-use',430,1],['apartment-b',388,2],...colors.map((_,i)=>[`town-${i}`,360,i])]){
 const p=new Pixels(width/2,315),[wall,trim]=colors[skin];
 p.rect(0,12,p.w,295,wall).rect(0,8,p.w,7,trim).rect(0,305,p.w,8,trim);
 for(let yy=18;yy<305;yy+=9)for(let xx=2+(yy%18?8:0);xx<p.w-3;xx+=18)p.rect(xx,yy,12,1,'#b19d872c');
 for(const yy of [30,120,210]){p.rect(7,yy,p.w-48,64,'#e7d8b6').rect(7,yy+64,p.w-14,13,'#969d90').rect(7,yy+64,p.w-14,2,'#e9d9b5').rect(p.w-34,yy,26,78,'#8e9d98');for(let x=9;x<p.w-14;x+=10)p.rect(x,yy+72,1,7,trim);p.rect(7,yy+72,p.w-14,2,trim);}
 p.rect(10,0,38,8,trim).rect(p.w-51,0,37,8,trim).rect(10,2,35,2,'#d9dfc1');p.rect(p.w-8,17,2,286,'#778b88');
 await save('buildings',id,p,'ドット絵の外壁・三層の床・廊下・屋上',['static'],2);
}
let p=new Pixels(12,38);p.rect(0,0,12,38,'#8d9f99');for(let y=2;y<38;y+=3)p.rect(1,y,10,1,'#d3cfaf');p.line(1,36,10,1,'#506d70');p.line(10,36,1,1,'#506d70');await save('buildings','stairs',p,'階段');
p=new Pixels(325,38);p.rect(0,0,325,38,'#bdc6aa');for(let y=0;y<38;y+=8)p.rect(0,y,325,1,'#adb99d');for(let x=0;x<325;x+=12)p.rect(x,0,1,38,'#b1bda0');for(let x=12;x<320;x+=45)p.rect(x,3,20,5,'#7b8c64').rect(x+2,1,6,5,'#9bac7a').rect(x+9,0,8,6,'#829d66');await save('buildings','courtyard',p,'中庭の舗装と植栽');
const kinds=['reception','kitchen','workKitchen','grocer','shoeShop','club','studio','dining','bedroom','lounge','mailroom','laundry','workshop','theatre','roof','roofGarden','petGarden','courtyard','loading','stairs','pawn','storage','bakery','mill','loom','kiln','elevator','stage','library','printing','bus','postalEntrance'];
function window(p){p.box(2,2,11,7,palette.dark,palette.teal).rect(7,3,1,5,palette.light).rect(3,5,9,1,palette.light).rect(2,9,11,1,palette.wood);}
function shelf(p){p.box(22,2,8,11,palette.wood,palette.dark);for(let y=4;y<12;y+=4){p.rect(23,y,6,1,palette.woodLight);p.rect(24,y-2,2,2,palette.cream).rect(27,y-2,2,2,palette.red);}}
function table(p){p.rect(4,17,24,2,palette.woodLight).rect(4,19,24,4,palette.wood).rect(5,23,2,5,palette.wood).rect(25,23,2,5,palette.wood);}
function pot(p,x,y){p.rect(x+1,y,6,1,palette.dark).rect(x,y+1,8,4,palette.teal).rect(x-1,y+1,1,2,palette.dark).rect(x+8,y+1,1,2,palette.dark).rect(x+1,y+4,6,1,palette.dark);}
for(const kind of kinds){const p=new Pixels(32,30);p.rect(0,0,32,30,'#e8d8b5').rect(0,15,32,15,'#d1b589');for(let y=17;y<30;y+=4)p.rect(0,y,32,1,'#c3a57c');window(p);shelf(p);
 if(['reception','workshop','workKitchen','club','pawn','storage','printing','mill','loom'].includes(kind))table(p);
 if(['kitchen','workKitchen','bakery'].includes(kind)){p.rect(1,11,30,6,'#83978a').box(2,12,9,4,palette.cream,palette.teal).box(15,12,8,4,palette.cream,palette.dark);pot(p,15,10);}
 if(kind==='reception'){p.rect(6,15,8,2,palette.light).rect(20,12,6,5,palette.dark).rect(21,13,4,2,palette.teal).rect(3,25,7,3,palette.green);}
 if(kind==='bedroom'){p.box(2,12,20,17,palette.wood,'#7e9b8d').rect(4,13,16,5,palette.light).rect(4,19,16,8,'#a8ba95').rect(4,22,16,2,'#739b87').rect(25,15,5,11,palette.wood);}
 if(['dining','lounge'].includes(kind)){p.rect(7,17,19,7,palette.woodLight).rect(9,24,2,4,palette.wood).rect(23,24,2,4,palette.wood).box(10,18,5,4,palette.light,palette.cream).box(19,18,5,4,palette.light,palette.cream).rect(13,26,8,3,palette.green);}
 if(kind==='grocer'){table(p);for(let x=5;x<28;x+=6)p.rect(x,13,5,4,palette.wood).rect(x+1,12,3,3,x%3?palette.gold:palette.red);p.box(1,23,29,6,palette.dark,palette.teal);}
 if(kind==='shoeShop'){table(p);for(let x=5;x<29;x+=10)p.rect(x,13,3,4,palette.dark).rect(x+3,15,5,2,palette.wood);p.box(3,25,8,4,palette.dark,palette.gold);}
 if(kind==='club'){p.rect(5,13,7,4,palette.light).rect(23,14,4,3,palette.blue).rect(8,10,2,3,palette.red).rect(9,8,2,2,palette.woodLight).rect(19,13,2,3,palette.green);}
 if(kind==='studio'){p.box(2,2,28,13,palette.dark,'#a8bfc0').line(4,12,13,3,palette.light).line(17,12,26,3,palette.light).rect(2,12,28,1,palette.wood);for(const x of [7,23])p.rect(x,24,4,1,palette.wood).rect(x+1,22,1,4,palette.wood);}
 if(kind==='laundry'){for(const x of [2,18])p.box(x,10,12,16,palette.dark,palette.light).box(x+2,14,8,8,palette.teal,palette.dark).rect(x+4,16,4,4,'#a8bfbd');p.rect(0,4,32,1,palette.wood).rect(3,5,6,5,palette.gold).rect(22,5,7,3,palette.green);}
 if(['mailroom','storage','library'].includes(kind)){p.rect(1,2,30,15,palette.wood);for(let y=3;y<16;y+=5)for(let x=2;x<29;x+=6)p.box(x,y,5,4,palette.cream,kind==='library'?palette.green:palette.teal);p.box(3,21,12,7,palette.wood,palette.cream).box(19,20,10,7,palette.wood,palette.gold);}
 if(['theatre','stage'].includes(kind)){p.rect(1,2,30,21,palette.dark).rect(1,2,5,21,palette.red).rect(26,2,5,21,palette.red).rect(3,2,2,19,'#8a5260').rect(28,2,2,19,'#8a5260').rect(6,19,20,4,palette.woodLight);for(const x of [4,13,22])p.rect(x,26,6,3,palette.green);}
 if(['roof','roofGarden','petGarden','courtyard'].includes(kind)){p.rect(0,0,32,30,'#bbc2a3');for(let y=4;y<29;y+=8)p.rect(0,y,32,1,'#a1b18e');for(const x of [3,14,25])p.rect(x,22,5,6,palette.wood).rect(x+2,11,1,12,palette.green).rect(x,14,6,4,palette.green).rect(x-1,10,4,5,palette.leaf);}
 if(kind==='loading'){p.rect(2,3,28,2,palette.dark).rect(4,5,2,20,palette.dark).rect(27,5,2,20,palette.dark).rect(15,5,1,13,palette.dark).box(10,17,12,9,palette.wood,palette.woodLight).line(11,18,20,24,palette.wood);}
 if(kind==='workshop'){p.box(4,10,10,7,palette.dark,palette.teal).rect(6,12,6,1,palette.cream).rect(20,12,7,3,palette.wood).line(23,7,23,14,palette.dark).line(20,10,26,10,palette.dark);}
 if(kind==='pawn'){p.rect(6,10,5,7,palette.blue).rect(4,11,2,4,palette.blue).rect(11,11,2,4,palette.blue).rect(17,14,2,2,palette.gold).rect(19,15,5,1,palette.gold);}
 if(kind==='bakery'){p.box(18,3,12,12,palette.dark,palette.wood).rect(21,9,6,4,palette.dark).rect(3,23,26,4,palette.wood);for(let x=5;x<28;x+=7)p.rect(x,21,5,3,palette.gold).rect(x+1,20,3,1,palette.cream);}
 if(kind==='mill'){p.box(7,10,12,7,palette.dark,palette.teal).rect(12,5,2,6,palette.dark).rect(5,7,18,1,palette.dark).rect(4,8,6,3,palette.gold).rect(19,8,6,3,palette.gold);}
 if(kind==='loom'){p.rect(5,3,2,14,palette.wood).rect(25,3,2,14,palette.wood).rect(5,4,22,2,palette.woodLight);for(let x=8;x<25;x+=2)p.rect(x,6,1,11,palette.light);p.rect(8,12,17,3,palette.teal);}
 if(kind==='kiln'){p.box(7,5,18,23,palette.dark,palette.red).box(9,13,14,12,palette.wood,palette.dark).rect(12,20,7,3,palette.gold);}
 if(kind==='elevator'){p.box(6,2,20,26,palette.dark,palette.teal).box(8,4,16,23,palette.light,'#98aeab').rect(15,4,1,23,palette.dark).rect(28,12,2,3,palette.gold);}
 if(kind==='printing'){p.box(8,8,16,10,palette.dark,palette.teal).rect(10,6,12,5,palette.light).rect(10,15,12,3,palette.dark).rect(11,18,10,5,palette.light);}
 if(kind==='bus'){p.rect(3,9,27,14,palette.teal).rect(5,7,21,3,palette.light);for(let x=6;x<27;x+=7)p.rect(x,11,5,5,palette.dark);p.rect(3,20,27,2,palette.gold).rect(7,23,4,3,palette.dark).rect(24,23,4,3,palette.dark);}
 if(kind==='postalEntrance'){p.rect(0,0,32,30,'#bcc7a9').rect(0,20,32,10,'#a3ada2').rect(1,20,30,2,palette.cream).rect(7,1,18,19,'#d1b589').rect(8,20,16,2,'#a3ada2');}
 await save('interiors',kind,p,`ドット絵の内装: ${kind}`);}
const shirts=['#658d85','#b5745c','#7c87a4','#b39857','#a07c91','#71875e','#6c99a8','#a48466'];
const skins=['#d7ab80','#bd8e69','#e5bf95','#b67f5d','#d0a789'];
for(const [index,id]of ['player',...Array.from({length:100},(_,i)=>`C${String(i+1).padStart(3,'0')}`)].entries()){
 const p=new Pixels(96,20),top=id==='player'?'#b35e48':shirts[index%shirts.length],skin=skins[index%skins.length],hair=['#4d4743','#775b48','#aca392','#353e43'][index%4],child=[3,4,20,35,43,60,64,65,68].includes(index);
 for(let frame=0;frame<6;frame++){const x=frame*16,hy=child?6:3,by=hy+5;const leg=frame===4?17:16,step=frame===1?-1:frame===2?1:0;p.rect(x+4,19,9,1,'#52665b55');p.rect(x+5,leg,3,3,'#465764').rect(x+9,leg,3,3,'#465764');if(frame===1||frame===2){p.rect(x+5+step,18,3,1,palette.dark).rect(x+9-step,18,3,1,palette.dark);}p.rect(x+4,by,9,child?6:8,top).rect(x+5,by+1,1,5,'#ffffff22').rect(x+6,hy,5,5,skin).rect(x+5,hy-1,7,2,hair).rect(x+5,hy,1,3,hair).dot(x+9,hy+2,palette.dark);
 if(index%5===0)p.rect(x+6,by+1,5,6,palette.cream);if(index%7===0)p.rect(x+4,hy-1,9,1,top).rect(x+6,hy-3,5,2,top);
 if(frame===3)p.rect(x+3,by+4,3,2,skin).rect(x+11,by+4,3,2,skin).rect(x+6,by+4,5,3,palette.woodLight);else if(frame===5)p.line(x+3,by+2,x+1,hy,skin).line(x+13,by+2,x+15,hy-1,skin);else p.rect(x+3,by+2,2,4,skin).rect(x+13,by+2,2,4,skin);
 if(frame===4)p.rect(x+4,17,4,2,'#465764').rect(x+10,17,4,2,'#465764');if(id==='player')p.rect(x+2,by+3,3,5,palette.gold);
 }
 // The stage shoes and the red satchel are also clues in the after-school stories.
 if(index>=59&&index<=68&&index!==64)for(let f=0;f<6;f++){
  const x=16*f,y=child?11:8;
  if(index===59)p.rect(x+5,y,7,2,palette.cream).rect(x+8,y+1,2,4,palette.teal).dot(x+8,y+6,palette.gold);
  if(index===60)p.rect(x+5,18,3,1,palette.red).rect(x+9,18,3,1,palette.red).rect(x+6,y+1,6,2,palette.cream);
  if(index===61)p.rect(x+6,y+1,5,6,palette.cream).rect(x+5,y+4,7,3,palette.light).rect(x+7,y+4,3,1,palette.red);
  if(index===62)p.rect(x+3,y+2,2,2,palette.gold).rect(x+7,y+1,4,1,palette.cream).rect(x+6,y+6,6,1,palette.dark);
  if(index===63)p.rect(x+5,y+2,7,6,palette.cream).dot(x+6,y+4,palette.red).rect(x+8,y+5,2,2,palette.teal).dot(x+10,y+3,palette.gold);
  if(index===65)p.line(x+11,y,x+5,y+5,palette.wood).rect(x+2,y+3,6,5,palette.red).rect(x+2,y+3,6,1,'#e18768').dot(x+5,y+5,palette.gold);
  if(index===66)p.rect(x+4,y,9,2,palette.teal).rect(x+5,y+2,2,5,palette.teal).rect(x+5,6,5,1,hair);
  if(index===67)p.rect(x+4,3,2,6,hair).rect(x+7,4,5,2,palette.teal).dot(x+9,4,palette.cream).rect(x+7,y+1,3,2,palette.gold);
  if(index===68)p.rect(x+5,y+1,8,1,palette.cream).rect(x+5,y+3,8,1,palette.cream).rect(x+5,y+5,8,1,palette.cream);
 }
 // Vera's red waist sash and Julian's folded pages.
 if(index===69||index===70)for(let f=0;f<6;f++){
   const x=f*16;
   if(index===69){
     p.rect(x+4,8,9,8,'#853952').rect(x+3,14,11,2,'#702942').rect(x+5,11,7,1,'#eda763')
       .rect(x+4,4,2,6,hair).rect(x+6,8,5,1,palette.cream).dot(x+8,9,palette.gold);
     if(f===3)p.rect(x+6,12,5,3,palette.cream).rect(x+7,12,3,1,palette.wood);
   }else{
     p.rect(x+4,8,9,8,'#315468').rect(x+7,8,3,6,palette.light).rect(x+8,9,1,4,palette.red)
       .rect(x+8,5,4,1,palette.ink).dot(x+9,5,palette.light).rect(x+10,11,5,5,palette.cream)
       .rect(x+11,12,3,1,palette.wood).rect(x+11,14,2,1,palette.red);
   }
 }
 // Small working details keep the market residents distinct even when they stand together.
 if([27,28,29,30,31,32,33,35,36,37,38,39,40,41,42,43,46,47,48].includes(index))for(let f=0;f<6;f++){
  const x=f*16, y=child?11:8;
  if([27,30,33].includes(index)){
   p.rect(x+7,y+1,4,6,palette.light).rect(x+6,y+4,6,3,palette.cream);
   p.rect(x+7,y+4,4,1,index===30?palette.red:palette.teal);
  }
  if([29,31,36].includes(index))p.rect(x+4,4,2,5,hair).rect(x+5,8,6,1,index===29?palette.gold:palette.cream);
  if(index===29)p.rect(x+5,14,8,2,'#535e67').rect(x+7,10,2,3,palette.gold);
  if(index===35)p.rect(x+5,12,8,1,palette.light).rect(x+5,14,8,1,palette.red);
  if(index===32||index===28)p.rect(x+6,y,1,6,palette.dark).rect(x+10,y,1,6,palette.dark).rect(x+6,y+3,5,4,palette.dark);
  if([37,38,39,40,46].includes(index)){
    const jacket=index===37?palette.teal:index===40?palette.green:index===46?palette.red:palette.gold;
    p.rect(x+5,10,2,6,jacket).rect(x+9,10,2,6,jacket).rect(x+5,13,6,1,palette.light);
    if(index===38||index===40)p.rect(x+4,1,8,3,jacket).rect(x+3,4,10,1,palette.dark);
  }
  if(index===41)p.rect(x+4,6,1,4,hair).rect(x+11,6,1,4,hair).rect(x+6,11,4,5,palette.cream);
  if(index===42)p.rect(x+4,8,8,2,palette.red).rect(x+9,10,2,4,palette.red);
  if(index===43)p.rect(x+4,11,8,1,palette.cream).rect(x+5,12,6,3,palette.red).rect(x+5,13,6,1,palette.light);
  if(index===47)p.rect(x+5,9,6,2,'#53859b').rect(x+7,11,2,3,palette.cream);
  if(index===48)p.rect(x+4,9,8,2,palette.red).rect(x+4,11,2,4,palette.red);
 }
 if([49,50,51,52,53,55,56,58,71,72].includes(index))for(let f=0;f<6;f++){
   const x=f*16,trim=[51,53,55,71].includes(index)?'#305771':'#8b5042';
   p.rect(x+5,9,7,1,trim).rect(x+6,10,5,6,[50,55,56,58,72].includes(index)?palette.cream:trim);
   if([50,56,58].includes(index))p.rect(x+7,12,4,3,palette.wood).rect(x+9,10,1,4,palette.gold);
   if([51,53,72].includes(index))p.rect(x+4,5,2,4,hair).line(x+6,10,x+9,14,palette.gold).dot(x+10,11,palette.light);
   if([49,52,71].includes(index))p.rect(x+9,10,2,2,palette.gold).rect(x+6,14,6,1,palette.dark);
   if(index===55)p.rect(x+6,12,6,2,palette.teal);
 }
 if(id==='C020'){
  p.rows=Array.from({length:20},()=>Array(96).fill(null));
  for(let f=0;f<6;f++){const x=f*16;p.rect(x+3,11,10,6,palette.cream).rect(x+6,10,6,7,palette.teal).rect(x+8,12,5,3,palette.light).rect(x+2,10,5,5,skin).rect(x+3,9,3,1,hair).rect(x+4,12,f===4?2:1,1,palette.dark);if(f<3)p.dot(x+4,14,palette.red);p.rect(x+11,15,3,1,palette.cream);}
 }
 if(id==='C090'){
  p.rows=Array.from({length:20},()=>Array(96).fill(null));
  for(let f=0;f<6;f++){const x=f*16;p.rect(x+3,19,12,1,'#52665b55').rect(x+3,9,2,7,palette.dark).rect(x+4,13,8,2,palette.blue).rect(x+9,15,4,2,palette.dark).rect(x+12,16,3,1,palette.dark);p.box(x+2,13,7,6,palette.dark,palette.light).rect(x+4,12,3,1,palette.dark).rect(x+4,19,3,1,palette.dark).rect(x+13,17,2,2,palette.dark).dot(x+5+(f===1?1:0),15+(f===2?1:0),palette.teal);p.rect(x+6,8,5,5,top).rect(x+7,4,5,4,skin).rect(x+6,3,7,2,hair).dot(x+11,6,palette.dark).rect(x+5,8,2,4,top);if(f===3||f===5)p.rect(x+9,10,5,2,skin).rect(x+12,9,3,1,palette.light);else p.line(x+7,10,x+5+(f%2),14,skin);}
 }
 await save('residents',id,p,'人物。個別の配色・髪・服装と6姿勢。シナリオ実装人数とは別。',id==='C020'?['cry','unsettled','quiet','held','asleep','rest']:id==='C090'?['idle','roll-a','roll-b','sort','rest','reach']:['idle','walk-a','walk-b','work','sit','dance']);
}
p=new Pixels(64,12);for(let f=0;f<4;f++){const x=f*16;p.rect(x+3,6,9,4,'#b18d64').rect(x+10,4,4,4,'#caab7b').rect(x+10,3,2,3,'#87694f').dot(x+13,5,palette.dark).rect(x+4,10,2,2,'#87694f').rect(x+10,10,2,2,'#87694f').line(x+3,7,x+1,f%2?3:5,'#87694f');if(f===3)p.rect(x+12,8,4,2,palette.dark);}await save('residents','dog',p,'犬の4姿勢',['idle','walk','look','carry-shoe']);
const props=['cargo','stand','flag','gate-open','gate-closed','toy','meal','curtain-closed','shutter-closed','return-box','loanShoes','shoes','pot','package','puppet','key','coat','tea','chair','mail','bicycle','tree','lamp','flower','pillow','cushion','letter','ladder','rope','toolbag','cradle','rug','bell','plate-a','plate-h','address-card','mailbag','mail-bundle','post-door-closed','post-door-open','postal-table','watch-lantern','watch-book','route-map','sign-old','sign-new','piano','clock','clock-hook','quiet-notice','elevator-car','bedding-wet','bedding-dry','bedding-folded','privacy-cloth','vibration-pads','oven-gauge','flour-sack','bread-tray','bread-slice','oven-dial','exhaust-vent','drying-rack'];
for(const id of props){const p=new Pixels(16,16);
 if(['cargo','package','return-box','mail'].includes(id)){p.box(2,5,12,10,palette.wood,palette.woodLight).rect(7,6,2,8,palette.cream).rect(3,9,10,1,palette.cream);if(id==='return-box')p.rect(4,7,8,2,palette.dark);}
 else if(id==='stand'||id==='chair'){p.rect(2,8,12,3,palette.woodLight).rect(3,11,2,5,palette.wood).rect(11,11,2,5,palette.wood);if(id==='chair')p.rect(3,3,10,4,palette.wood);}
 else if(id==='flag')p.rect(3,1,1,15,palette.wood).rect(4,1,9,6,palette.blue).rect(4,7,6,1,palette.blue);
 else if(id.startsWith('gate')){p.rect(1,4,2,12,palette.wood).rect(13,4,2,12,palette.wood);const end=id==='gate-open'?6:14;p.rect(2,7,end-2,2,palette.woodLight).rect(2,12,end-2,2,palette.woodLight);for(let x=4;x<end;x+=3)p.rect(x,6,1,9,palette.wood);}
 else if(id==='toy')p.rect(4,8,8,6,palette.gold).rect(3,10,10,3,palette.gold);
 else if(id==='meal'||id==='tea'){p.rect(1,10,14,4,palette.wood);p.rect(3,6,4,4,palette.light).rect(10,6,4,4,palette.teal).rect(4,3,1,2,palette.cream).rect(11,3,1,2,palette.cream);}
 else if(id.includes('curtain')){p.rect(0,0,16,16,palette.gold);for(let x=2;x<16;x+=4)p.rect(x,0,1,16,palette.woodLight);}
 else if(id.includes('shutter')){p.rect(0,0,16,16,'#7b8c8d');for(let y=2;y<16;y+=3)p.rect(0,y,16,1,'#a2aeaa');}
 else if(id==='loanShoes'||id==='shoes'){for(const x of [1,9])p.rect(x,7,3,7,palette.dark).rect(x+3,11,3,3,id==='shoes'?palette.wood:palette.blue);}
 else if(id==='pot')pot(p,4,7);
 else if(id==='puppet'){p.rect(7,3,3,3,palette.woodLight).rect(6,6,5,5,palette.red).rect(3,7,11,1,palette.red).rect(7,11,1,5,palette.wood);}
 else if(id==='key')p.box(2,5,5,5,palette.gold,palette.dark).rect(6,7,8,2,palette.gold).rect(11,9,1,2,palette.gold).rect(13,9,1,2,palette.gold);
 else if(id==='coat')p.rect(4,3,8,12,palette.blue).rect(2,4,2,7,palette.blue).rect(12,4,2,7,palette.blue).rect(7,4,1,10,palette.dark);
 else if(id==='pillow'||id==='cushion'){p.box(1,7,14,7,id==='pillow'?palette.teal:palette.wood,id==='pillow'?palette.light:palette.gold).rect(3,8,10,1,palette.cream);for(let x=3;x<8;x+=2)p.dot(x,12,id==='pillow'?palette.blue:palette.red);}
 else if(id==='letter')p.box(1,5,14,9,palette.wood,palette.light).line(2,6,8,10,palette.woodLight).line(8,10,14,6,palette.woodLight).rect(11,6,2,2,palette.pink);
 else if(id==='ladder'){p.rect(3,0,2,16,palette.wood).rect(11,0,2,16,palette.wood);for(let y=2;y<16;y+=4)p.rect(5,y,6,1,palette.woodLight);}
 else if(id==='rope'){for(let x=2;x<14;x+=4)p.box(x,7,4,5,palette.woodLight,palette.dark);p.rect(1,12,14,1,palette.cream);}
 else if(id==='toolbag')p.box(1,7,14,8,palette.dark,palette.teal).box(5,4,6,4,palette.dark,palette.cream).rect(3,5,1,6,palette.wood).rect(11,2,2,8,palette.woodLight).rect(10,2,4,2,palette.dark);
 else if(id==='cradle'){p.rect(1,6,14,7,palette.wood).rect(2,7,12,4,palette.light);for(let x=2;x<15;x+=3)p.rect(x,4,1,9,palette.woodLight);p.rect(1,14,14,1,palette.wood).rect(2,13,2,1,palette.wood).rect(12,13,2,1,palette.wood);}
 else if(id==='rug'){p.rect(0,7,16,8,palette.red).rect(1,8,14,1,palette.cream).rect(1,13,14,1,palette.cream);for(let x=2;x<15;x+=3)p.rect(x,10,1,2,palette.gold);}
 else if(id==='bell')p.rect(5,3,6,6,palette.gold).rect(3,8,10,2,palette.gold).rect(7,10,2,2,palette.wood).rect(7,0,1,3,palette.wood).rect(7,12,1,4,palette.cream);
 else if(id.startsWith('plate-')){p.box(1,3,14,10,palette.dark,palette.cream).dot(2,4,palette.wood).dot(13,11,palette.wood);if(id==='plate-a')p.line(4,10,7,5,palette.red).line(7,5,10,10,palette.red).rect(5,8,4,1,palette.red);else p.rect(4,5,1,6,palette.teal).rect(9,5,1,6,palette.teal).rect(5,7,4,1,palette.teal);}
 else if(id==='address-card')p.box(2,2,12,13,palette.wood,palette.light).rect(4,4,7,1,palette.teal).rect(4,7,8,1,palette.woodLight).rect(4,9,5,1,palette.woodLight).line(7,12,11,11,palette.dark);
 else if(id==='mailbag')p.box(2,5,12,10,palette.dark,palette.woodLight).rect(3,4,10,2,palette.cream).rect(5,2,6,2,palette.wood).rect(6,6,5,4,palette.blue).rect(7,7,3,1,palette.light);
 else if(id==='mail-bundle')p.rect(1,7,14,8,palette.cream).box(2,4,12,9,palette.wood,palette.light).line(3,5,8,9,palette.woodLight).line(8,9,12,5,palette.woodLight).rect(7,4,2,11,palette.blue);
 else if(id.startsWith('post-door-')){p.box(1,0,14,16,palette.dark,'#bdd1bf').rect(2,14,12,2,palette.cream);if(id==='post-door-closed')p.rect(3,1,10,13,palette.teal).rect(4,2,8,6,palette.light).rect(11,10,1,2,palette.gold);else p.rect(2,1,3,13,palette.teal).rect(3,2,1,6,palette.light).dot(4,10,palette.gold);}
 else if(id==='postal-table')p.rect(0,4,16,2,palette.woodLight).rect(1,6,2,10,palette.dark).rect(13,6,2,10,palette.dark).box(3,0,10,4,palette.wood,palette.cream).rect(6,0,1,4,palette.wood).rect(10,0,1,4,palette.wood);
 else if(id==='watch-lantern')p.box(4,4,8,10,palette.dark,palette.gold).rect(5,6,6,6,palette.light).box(6,1,4,4,palette.dark,palette.cream).rect(3,14,10,1,palette.dark);
 else if(id==='watch-book')p.box(2,2,12,13,palette.wood,palette.teal).rect(3,3,2,11,palette.dark).rect(7,5,5,1,palette.cream).rect(7,8,4,1,palette.cream);
 else if(id==='route-map')p.box(1,1,14,14,palette.wood,palette.light).line(3,4,8,4,palette.red).line(8,4,8,11,palette.red).line(8,11,12,11,palette.red).rect(3,7,3,3,palette.teal).rect(10,3,3,5,palette.green).dot(12,11,palette.dark);
 else if(id==='sign-old'||id==='sign-new'){p.rect(7,10,2,6,palette.wood).box(0,1,16,10,palette.dark,palette.cream);if(id==='sign-old')p.line(4,3,11,8,palette.red).line(4,8,11,3,palette.red);else p.rect(3,5,9,2,palette.teal).line(9,3,12,6,palette.teal).line(12,6,9,9,palette.teal);}
 else if(id==='piano'){p.box(1,2,14,10,palette.dark,palette.wood).rect(2,9,12,3,palette.light);for(let x=3;x<14;x+=2)p.rect(x,9,1,2,palette.dark);p.rect(2,12,2,4,palette.dark).rect(12,12,2,4,palette.dark).rect(5,4,6,3,palette.cream);}
 else if(id==='clock')p.box(3,1,10,13,palette.wood,palette.cream).box(4,2,8,8,palette.dark,palette.light).line(8,3,8,6,palette.dark).line(8,6,10,7,palette.dark).rect(7,10,2,3,palette.gold);
 else if(id==='clock-hook')p.rect(7,1,2,2,palette.wood).rect(8,3,1,3,palette.dark).rect(6,5,3,1,palette.dark);
 else if(id==='quiet-notice')p.box(1,2,14,12,palette.wood,palette.cream).rect(3,4,10,1,palette.teal).rect(3,7,7,1,palette.wood).rect(3,10,10,1,palette.wood);
 else if(id==='elevator-car')p.box(0,0,16,16,palette.dark,palette.teal).rect(2,2,12,12,'#a4bcb5').rect(2,2,12,1,palette.light).rect(1,14,14,2,palette.dark).rect(1,3,1,11,palette.cream).rect(14,3,1,11,palette.cream);
 else if(id==='bedding-wet'||id==='bedding-dry'){p.rect(1,2,14,1,palette.wood).rect(3,3,10,11,id==='bedding-wet'?palette.blue:palette.cream).rect(4,4,2,9,id==='bedding-wet'?palette.teal:palette.light).rect(2,2,2,3,palette.wood).rect(12,2,2,3,palette.wood);if(id==='bedding-wet')p.rect(7,10,2,3,palette.teal);}
 else if(id==='bedding-folded'||id==='privacy-cloth'){p.box(1,6,14,8,palette.wood,id==='privacy-cloth'?palette.teal:palette.cream).rect(2,10,12,1,palette.woodLight).rect(3,7,9,1,palette.light).rect(10,11,3,2,palette.gold);}
 else if(id==='vibration-pads'){for(const [x,y]of [[1,3],[9,3],[1,10],[9,10]])p.box(x,y,6,5,palette.dark,palette.teal).rect(x+1,y+1,4,1,palette.blue);}
 else if(id==='oven-gauge'){p.box(1,4,14,7,palette.wood,palette.cream);for(let x=3;x<14;x+=2)p.rect(x,5,1,x%4?3:5,palette.dark);p.rect(1,12,14,1,palette.teal);}
 else if(id==='flour-sack')p.box(3,4,10,11,palette.wood,palette.cream).rect(4,2,8,3,palette.woodLight).rect(6,6,4,6,palette.gold).line(8,7,5,9,palette.wood).line(8,9,11,11,palette.wood);
 else if(id==='bread-tray'){p.box(0,8,16,7,palette.dark,palette.woodLight);for(const x of [1,6,11])p.rect(x,5,4,7,palette.gold).rect(x+1,4,2,1,palette.cream).rect(x+1,7,1,3,palette.cream);}
 else if(id==='bread-slice')p.box(3,5,10,9,palette.wood,palette.gold).rect(4,4,8,1,palette.wood).rect(5,6,6,6,palette.cream).dot(7,8,palette.gold).dot(9,10,palette.gold);
 else if(id==='oven-dial'){p.box(2,2,12,12,palette.dark,palette.cream);for(const [x,y]of [[4,4],[8,3],[11,5],[11,10],[7,12],[4,10]])p.dot(x,y,palette.wood);p.line(8,8,11,5,palette.red).dot(8,8,palette.dark);}
 else if(id==='exhaust-vent'){p.box(1,2,14,11,palette.dark,palette.teal);for(let y=4;y<12;y+=3)p.rect(3,y,10,1,palette.dark);p.rect(6,0,4,2,palette.woodLight).rect(4,14,8,1,palette.cream);}
 else if(id==='drying-rack'){p.rect(1,3,14,1,palette.woodLight).rect(2,2,1,13,palette.wood).rect(13,2,1,13,palette.wood).rect(0,14,5,1,palette.wood).rect(11,14,5,1,palette.wood);}
 else if(id==='tree')p.rect(7,9,2,7,palette.wood).rect(3,3,10,7,palette.green).rect(5,1,6,3,palette.leaf).rect(1,5,14,3,palette.green);
 else if(id==='lamp')p.rect(7,3,1,13,palette.dark).rect(4,2,7,2,palette.dark).rect(5,0,5,2,palette.gold);
 else if(id==='flower')p.rect(3,10,10,6,palette.wood).rect(5,6,1,4,palette.green).rect(10,5,1,5,palette.green).rect(4,4,3,3,palette.pink).rect(9,3,3,3,palette.gold);
 else if(id==='bicycle')p.box(0,10,6,5,palette.dark,'#b9c8ac').box(10,10,6,5,palette.dark,'#b9c8ac').line(3,12,7,7,palette.red).line(7,7,13,12,palette.red).line(3,12,13,12,palette.red).rect(10,4,1,5,palette.dark).rect(9,4,4,1,palette.dark);
 await save('props',id,p,`ドット絵の小道具: ${id}`);
}
const marketProps=['ticket-seven','price-card','pie-stall','apple-pie','plum-pie','green-keg','red-keg','low-scale','even-scale','yellow-cover','market-seat','hopscotch'];
for(const id of marketProps){
 const {ink,wood,woodLight,cream,light,green,teal,dark,red,gold}=palette;
 const p=new Pixels(id==='pie-stall'?32:16,id==='pie-stall'?25:16);
 if(id==='ticket-seven'){
  p.box(2,2,12,12,wood,light).rect(3,3,10,2,gold).rect(6,6,5,1,ink).line(10,6,7,12,ink).rect(6,9,5,1,red);
 }else if(id==='price-card'){
  p.rect(7,9,2,7,wood).box(0,2,16,10,wood,light).box(2,5,6,5,wood,gold).rect(3,4,4,1,wood).rect(10,4,2,5,dark).rect(9,5,1,1,dark).rect(9,9,4,1,dark);
 }else if(id==='pie-stall'){
  for(const x of [4,22])p.box(x,18,6,6,ink,wood).rect(x+2,20,2,2,cream);
  p.rect(3,6,2,12,wood).rect(27,6,2,12,wood).box(2,15,28,6,wood,dark).rect(1,14,30,2,woodLight);
  p.box(11,16,10,4,wood,cream).rect(13,17,6,1,wood).rect(14,18,4,1,woodLight);
  for(let i=0;i<8;i++){
   const x=i*4;
   p.rect(x,3,4,4,i%2?cream:'#c2573c').rect(x,7,4,1,i%2?woodLight:'#984433').rect(x+1,8,2,1,i%2?woodLight:'#984433');
   p.rect(4+i*3,1,3,2,i%2?light:'#e57d57');
  }
  p.rect(4,0,24,1,wood);
 }else if(id.endsWith('-pie')){
  p.rect(1,8,14,4,wood).rect(3,12,10,1,wood).rect(1,8,14,2,cream).rect(2,6,12,2,gold).rect(4,5,8,3,id==='apple-pie'?'#cc6e37':'#974756');
  for(const x of [4,7,10])p.line(x,7,x+2,5,cream);
 }else if(id.endsWith('-keg')){
  p.box(3,1,10,14,ink,wood).rect(2,4,12,8,wood).rect(4,2,2,11,woodLight);
  for(const y of [3,11])p.rect(2,y,12,2,dark).rect(4,y,3,1,teal);
  p.rect(5,5,6,6,light);
  if(id==='red-keg')p.line(6,10,10,5,'#af3930').line(5,10,9,5,'#af3930');
  else p.box(6,6,4,4,green,light);
 }else if(id.endsWith('-scale')){
  const slope=id==='even-scale'?0:2;
  p.rect(7,3,2,11,dark).rect(3,13,10,2,wood).line(2,4+slope,13,4-slope,ink).rect(7,2,2,3,gold);
  for(const [x,y] of [[2,4+slope],[13,4-slope]])p.line(x,y,x-2,y+5,wood).line(x,y,x+2,y+5,wood).rect(x-2,y+5,5,1,gold).rect(x-1,y+6,3,1,wood);
 }else if(id==='yellow-cover'){
  p.box(0,5,16,9,wood,'#f1bf50').rect(1,6,14,1,cream).rect(1,10,14,1,woodLight).rect(3,6,2,7,light).rect(11,6,2,7,light);
 }else if(id==='market-seat'){
  for(const x of [2,12])p.rect(x,5,2,10,ink);
  for(const y of [4,7,10])p.rect(0,y,16,2,wood).rect(0,y,16,1,woodLight);
 }else if(id==='hopscotch'){
  for(const [x,y] of [[6,11],[4,8],[8,8],[6,5],[4,2],[8,2]])p.box(x,y,5,4,light,'#98a695');
  p.rect(8,12,1,1,red);
 }
 await save('props',id,p,'市場通りの小道具 '+id);
}
const yardProps=['ball-net','thread-mat','net-roll','striped-cart','blue-bucket','lost-ring','stripe-sign','red-sail','blue-skiff','green-boots','pond-tray','freight-car','motor-cart','wet-leaf'];
for(const id of yardProps){
 const {ink,wood,woodLight,cream,light,green,teal,dark,red,gold}=palette,sea='#709fbc',sky='#acd5db';
 const p=new Pixels(24,18);
 if(id==='ball-net'){
  for(const x of [1,21])p.rect(x,1,2,16,wood).rect(x,1,2,2,gold);
  for(let y=5;y<14;y+=3)p.rect(3,y,18,1,cream);
  for(let x=3;x<=20;x+=3)p.rect(x,4,1,10,light);
  p.rect(2,3,20,2,red).rect(2,14,20,1,red).rect(12,7,2,3,'#879a78');
 }else if(id==='thread-mat'){
  p.box(1,4,22,12,wood,cream);
  for(let x=3;x<22;x+=4)p.rect(x,5,2,10,teal).dot(x,16,wood).dot(x,3,wood);
 }else if(id==='net-roll'){
  p.box(3,6,18,8,wood,light).rect(4,7,15,2,red).rect(8,5,2,10,gold).rect(15,5,2,10,teal).box(18,7,4,6,wood,cream);
 }else if(id==='striped-cart'||id==='motor-cart'){
  for(const x of [5,17])p.box(x,12,4,5,ink,cream);
  p.rect(2,3,2,10,dark).rect(0,2,5,2,wood).box(2,10,21,4,dark,woodLight);
  for(let x=4;x<22;x+=4)p.rect(x,11,2,2,gold);
  if(id==='motor-cart')p.box(5,5,15,6,ink,teal).rect(16,6,3,2,light).rect(7,7,6,1,green);
 }else if(id==='blue-bucket'){
  p.box(3,5,18,10,dark,sea).box(1,4,22,4,teal,sky).rect(6,5,6,1,light).rect(6,9,2,5,sky).rect(10,9,6,1,cream);
 }else if(id==='lost-ring'){
  p.box(7,5,10,9,wood,gold).box(9,6,6,6,cream,teal).rect(10,3,4,3,light).dot(5,7,cream).rect(18,2,1,5,light).rect(16,4,5,1,light);
 }else if(id==='stripe-sign'){
  p.rect(5,8,2,9,wood).rect(17,8,2,9,wood).box(1,3,22,8,ink,cream);
  for(let x=2;x<19;x+=5)p.line(x,9,x+3,4,red).line(x+1,9,x+4,4,red);
 }else if(id==='red-sail'||id==='blue-skiff'){
  p.rect(11,1,1,12,wood).rect(12,1,5,2,gold);
  for(let y=4;y<12;y++)p.rect(14-y, y,y-3,1,id==='red-sail'?red:sea).rect(12,y,y-3,1,light);
  p.rect(1,12,22,2,dark).rect(3,14,18,1,wood).rect(5,15,14,1,woodLight).rect(1,17,9,1,light);
 }else if(id==='green-boots'){
  for(const x of [2,12])p.box(x,2,7,13,dark,green).rect(x+1,3,5,2,gold).rect(x+3,11,7,4,green).rect(x,15,10,2,dark).rect(x+1,6,1,5,light);
 }else if(id==='pond-tray'){
  p.box(0,3,24,14,wood,woodLight).box(1,4,22,11,teal,sky);
  for(let x=2;x<20;x+=6)p.rect(x,7,4,1,light).rect(x+2,11,3,1,sea);
 }else if(id==='freight-car'){
  p.box(0,0,24,18,dark,ink).rect(2,1,20,2,teal).rect(2,14,20,2,gold);
  for(let x=4;x<21;x+=5)p.rect(x,14,2,2,ink);
  p.rect(1,3,2,11,woodLight).rect(21,3,2,11,woodLight);
 }else if(id==='wet-leaf'){
  p.rect(6,7,12,4,gold).rect(9,5,8,8,gold).line(5,14,18,4,wood).line(9,11,10,7,woodLight);
 }
 await save('props',id,p,'工房裏の小道具 '+id);
}
// One pattern for the working face, the sample book and the theatre border.
function swallows(reverse){
 const p=new Pixels(96,34),indigo='#1f4866',aqua='#4e98a2',ivory='#fff0c9',gold='#be7f32',scarlet='#b14735';
 p.rect(2,1,92,32,'#d6b377').rect(3,2,90,30,ivory);
 for(let x=0;x<96;x+=4){
   p.rect(x,3,4,2,indigo).rect(x,29,4,2,indigo).rect(x+1,3,2,1,aqua).rect(x+1,30,2,1,aqua);
   p.rect(x+1,0,1,3,'#d4ac75').rect(x+1,31,1,x%8?2:3,'#d4ac75');
   if(x>2&&x<90)p.dot(x+2,6,gold).dot(x+2,27,gold);
 }
 p.rect(3,2,1,30,indigo).rect(91,1,2,32,scarlet).rect(89,2,1,30,scarlet);
 const bird=[
 '      BB                     ',
 '       BBBA                  ',
 '        BBBAA                ',
 '         BBBAAA              ',
 '          BBAAAA             ',
 '           BBAAAAB     BBBB  ',
 'BBBB       BBBAAABBBBBBBBWBB ',
 '    BBBBBBBBBBBBBBBBBBBBBBBGG',
 '        BBBBBAAAAAAABBBBRRR  ',
 '       BBBBBBBBBBBBBWWWWRR   ',
 '   BBBB   AAAAABBWWWWWWW     ',
 ' BB      BAAAAABBWWWW        ',
 '        BAAAABB              ',
 '       BAAABB                ',
 '      BAABB                  ',
 '     BABB                    ',
 '    BBB                      ',
 '   B                         '];
 for(const [y,row] of bird.entries())for(const [x,ch] of [...row].entries()){
   const color=({B:indigo,A:aqua,R:scarlet,W:'#edce94',G:gold})[ch];
   if(color)p.dot(10+x,8+y,color).dot(85-x,8+y,color);
 }
 p.rect(47,10,2,16,gold).rect(47,7,2,5,'#e2ae49');
 for(let i=0;i<3;i++)for(const d of [-1,1]){
   const x=47+(d===1?1:0),y=10+i*4;
   p.line(x+d*4,y-1,x,y+3,gold).line(x+d*4,y,x+d,y+3,'#e2ae49').line(x+d*4,y+1,x+d*2,y+3,gold);
 }
 for(const x of [7,88,39,56])p.rect(x-1,20,3,1,gold).rect(x,19,1,3,gold);
 if(reverse){
   for(let y=8;y<27;y+=2){
     const x=6+(y*7%13);
     p.rect(x,y,93-x*2,1,y%4?indigo:aqua).rect(30+y%5,y+1,33,1,'#d8ad69');
   }
   for(let x=8;x<=86;x+=6)p.rect(x,7,1,20,'#edded0');
 }
 return p;
}
for(const back of [false,true])await save('props',back?'bird-back':'bird-face',swallows(back),back?'渡り糸が長い裏面':'麦一穂とツバメ二羽の見本');
for(const id of ['bird-loom','bird-roll','bird-plate','bird-shut','jug-leak','jug-dry','jug-pair','cool-mist','cool-clear','lid-before','lid-open','lid-shut','hem-drop','hem-gold','two-teas','cue-lamp']){
 const p=new Pixels(24,18),{dark,light,cream,wood,woodLight,red,gold,ink,teal}=palette,sea='#376785';
 if(id==='bird-loom'){
   p.box(1,1,22,16,ink,wood).box(4,3,16,11,dark,light);
   for(let x=5;x<20;x+=2)p.rect(x,3,1,10,teal);
   p.rect(0,10,24,2,woodLight).rect(3,15,18,1,gold);
 }else if(id==='bird-roll'){
   p.box(2,5,20,9,ink,cream).rect(3,6,17,2,light).box(1,5,6,9,sea,teal).rect(3,7,2,5,ink).rect(14,5,2,9,red).line(14,11,11,16,red);
 }else if(id==='bird-plate'||id==='bird-shut'){
   p.box(2,2,20,14,wood,id==='bird-plate'?light:teal);
   for(let i=0;i<3;i++)p.rect(5,5+i*3,13-i*3,1,id==='bird-plate'?sea:light);
   p.rect(16,10,3,3,red);
 }else if(id==='jug-pair'||id==='two-teas'){
   for(const x of [2,13]){
    const fill=x===2?light:teal;
    p.box(x+5,9,5,5,ink,cream).box(x,8,8,8,ink,fill).rect(x+1,9,6,1,id==='jug-pair'?sea:wood);
    if(id==='jug-pair')p.box(x+2,3,5,6,ink,fill).rect(x,3,8,1,sea);
    else p.line(x+3,6,x+4,3,light).line(x+4,3,x+3,1,light);
   }
 }else if(id.startsWith('jug-')){
   p.box(4,0,16,9,ink,null).box(3,4,18,10,ink,woodLight).rect(4,5,16,2,sea).rect(4,10,16,2,dark);
   if(id==='jug-leak')p.rect(16,13,1,3,sea).rect(14,16,6,1,teal);else p.box(14,9,5,4,ink,gold);
 }else if(id.startsWith('cool-')){
   p.box(2,0,20,17,dark,wood).box(4,2,16,11,ink,id==='cool-mist'?'#b7c5c4':teal).rect(7,14,8,1,gold);
   if(id==='cool-mist'){for(let i=0;i<3;i++)p.line(6+i*4,9,9+i*4,5,light);}
   else p.rect(5,9,14,3,sea).rect(13,4,4,4,cream).dot(14,3,cream);
 }else if(id.startsWith('lid-')){
   p.box(2,9,20,8,ink,wood).rect(3,10,18,2,woodLight).rect(10,10,4,4,gold);
   if(id==='lid-open')p.box(2,1,20,9,ink,woodLight).rect(4,8,16,3,ink).rect(5,8,3,1,gold).rect(16,8,3,1,gold);
   else for(let i=0;i<22;i++)p.rect(1+i,5-(id==='lid-before'?Math.floor(i/5):0),4,4,ink).rect(2+i,6-(id==='lid-before'?Math.floor(i/5):0),2,2,woodLight);
   p.dot(17,12,ink);
 }else if(id.startsWith('hem-')){
   for(let x=0;x<24;x++)p.rect(x,0,1,18,['#742f40','#a24c50','#b95852','#8b3540'][x%4]);
   p.rect(0,1,24,1,gold).rect(0,16,24,1,gold);
   if(id==='hem-gold')for(let x=1;x<24;x+=4)p.rect(x,13,3,1,cream).rect(x+1,12,1,3,gold);
 }else p.box(7,1,10,13,ink,gold).rect(9,3,6,8,light).rect(10,14,4,4,wood);
 await save('props',id,p,'工房と舞台の小道具 '+id);
}
await writeFile(`${root}/manifest.json`,JSON.stringify({version:'town-pixel-0.13.0',notes:'Integer-grid original pixel art; source SVGs in public/assets are preserved. 100 resident sheets do not imply 100 implemented scenarios.',assets:entries},null,2)+'\n');
let imports='',mapping='';for(const [i,e]of entries.entries()){imports+=`import asset${i} from '../../${root}/${e.file}';\n`;mapping+=`  '${e.id}': {src:asset${i},width:${e.width},height:${e.height}},\n`;}
await writeFile('src/game/assets.ts',imports+`\nexport const assets:Record<string,{src:string;width:number;height:number}> = {\n${mapping}};\n`);
console.log(`Generated ${entries.length} pixel assets.`);
