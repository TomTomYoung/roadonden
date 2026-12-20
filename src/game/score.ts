// Original score. A bar is split into eighth notes. C = middle C, c = C5,
// '-' holds the previous note, '.' is a breath. Key signatures are per piece.
export type Voice='felt'|'mandolin'|'reed'|'flute'|'glass'|'mallet'|'strings'|'bass'|'brush'|'rim'|'kick';
type Song={
 title:string; bpm:number; beats:3|4; swing:number;
 lead:Voice; comp:Voice; key:'C'|'G'|'D'|'F'; harmony:string; tune:string;
};
export const songs={
 west:{title:'中庭に赤い靴',bpm:92,beats:3,swing:0,key:'G',lead:'flute',comp:'felt',
  harmony:'G Bm C G/B Am D7 G D7 Em Bm C D7 Am D7 G G6',
  tune:'B--AGD F---.D E-G-A- B---AG A--GEC D-FA-c B----- A--.GA B-de-d B--AFD E--GAc d---.B c--BAG F-A-DC B--AGD G---..'},
 market:{title:'焼きたてをふたつ',bpm:116,beats:4,swing:.15,key:'F',lead:'reed',comp:'mandolin',
  harmony:'F Dm Gm C7 Am Dm Gm C7 F F7 Bb Bbm F Dm Gm C7',
  tune:'.A-c-dcA F-.AD--- G-B-d-.B G--EC-EG A-c-.ecA d--A.F-D G--ABAGF E---.CDE F-.Ac--A c--A.FGA B-d-f-dB F--.G-c- A-.Gc--A F-.AD-FA G-.Bd-cB G--E.C-E'},
 craft:{title:'青い鳥の織り目',bpm:103,beats:4,swing:0,key:'D',lead:'mallet',comp:'mandolin',
  harmony:'Bm G D A Bm G Em A D Fsm G D Em Bm G A',
  tune:'F-B-.AF- D-.GB--A F-A-d--A E---.DEF B-.dBAF- G-D-.B-G E-.GB-d- c--BA--- d-A-.e-f A--F.CFA B-d-.AG- F--ED--- E-G-B--G F-.DB-AF G-B-d--B A--.E-AC'},
 theatre:{title:'客席の明かり',bpm:80,beats:3,swing:0,key:'F',lead:'reed',comp:'felt',
  harmony:'Dm Dm/C Bb A7 Dm F Gm A7 Bb C7 Am Dm Gm A7 Dm A7',
  tune:'A--.DF A--GFE F-d-c- A---.E F-A-d- c--AGF B--.AG E---.. D-F-B- c--dce c---BA d--AFD G-.FED E-AGFE D----- .E-A-.'},
 post:{title:'切手の裏の三日月',bpm:86,beats:4,swing:.06,key:'C',lead:'felt',comp:'mandolin',
  harmony:'C G/B Am Em F C/E Dm G7 Em Am F C Dm G7 C G7',
  tune:'E-G--.ED D--B.G-D E-A--Gc- B----.EG A-c-d-cA G--.EC-D F-A--.GF D---..DE G-B-e--d c-A-.GE- F-A-d--c G--EC--. D-F-A-GF E--D.B-D c--BAGE- D---.CD-'},
 east:{title:'東口、まもなく発車',bpm:104,beats:4,swing:.09,key:'G',lead:'flute',comp:'mandolin',
  harmony:'G D Em Bm C G Am D7 G B7 Em C Am D7 G D7',
  tune:'D--.G-AB A-F-.D-E G-B-e--d B----.GB c--E.G-c B-A-G--D E-.GABc- A---.DGA B-d--.Bd e--dB-A- G-B-e--G c--B.AG- A-c-e--c d--cBAF- G---.BD- A--.DF-A'},
 night:{title:'灯りを残した窓',bpm:66,beats:3,swing:0,key:'C',lead:'glass',comp:'felt',
  harmony:'Am Em F C Dm Am F E7 Am C G Dm F Em Am E7',
  tune:'.E-A-- B---.G A--.EC G----- F--ED- E--.AC D-F-A- B---.. c--BAE G---.E D-G-B- A---.E F--AGF E--.GD C-E-A- E---..'},
 stay:{title:'もうひと月、ここに',bpm:96,beats:3,swing:0,key:'G',lead:'felt',comp:'mandolin',
  harmony:'G G/B C D7 Em Bm Am D7 G B7 Em C Am D7 G G6',
  tune:'B--AGD G--.AB c-e-d- A---GA B-de-g f--dBA c--BAG A---.D d--BAG F--.AB e--dBG E-G-c- A--GEC D-FA-c B--AGD G-----'},
 leave:{title:'ポケットに残る軽さ',bpm:74,beats:4,swing:0,key:'G',lead:'flute',comp:'felt',
  harmony:'Em C G D Am Em C D7 G Bm C G/B Am D7 G G6',
  tune:'B---.AGD E--.G-A- B--dB--A F----.DE E-G-A--c B--.GE-- G-c-e--d A----.GA B--AGD-- F--.D-GA c---BAG- D---.E-G A--GEC-- D-FA-c-A B---.AGD G-----..'}
} as const satisfies Record<string,Song>;
export type Theme=keyof typeof songs;
export const themes=Object.keys(songs) as Theme[];
// Bass, then close or open voicings for the two hands.
const chords:Record<string,number[]>={
 C:[36,52,55,60,64],'C/E':[40,48,55,60,64],C7:[36,52,58,60,67],
 D:[38,54,57,62,66],Dm:[38,53,57,62,65],'Dm/C':[36,53,57,62,65],D7:[38,54,60,62,69],
 Em:[40,52,55,59,64],E7:[40,52,56,62,64],F:[41,53,57,60,65],F7:[41,53,57,63,65],Fsm:[42,54,57,61,66],
 G:[43,50,55,59,62],G6:[43,52,55,59,62],'G/B':[35,50,55,59,62],G7:[43,53,55,59,62],Gm:[43,50,55,58,62],
 Am:[33,52,57,60,64],A:[33,52,57,61,64],A7:[33,52,55,61,64],
 Bb:[34,53,58,62,65],Bbm:[34,53,58,61,65],Bm:[35,50,54,59,62],B7:[35,51,57,59,66]
};
function pitch(n:string,key:Song['key']){
 const i='CDEFGAB'.indexOf(n.toUpperCase());
 if(i<0)throw Error('Unknown pitch '+n);
 return [60,62,64,65,67,69,71][i]!+(n===n.toLowerCase()?12:0)
  +((key==='G'||key==='D')&&i===3||key==='D'&&i===0?1:key==='F'&&i===6?-1:0);
}
export type Note={voice:Voice;key:number;at:number;duration:number;level:number;pan:number};
export function arrange(theme:Theme){
 const song:Song=songs[theme],unit=30/song.bpm,width=song.beats*2;
 const tune=song.tune.split(' '),changes=song.harmony.split(' '),notes:Note[]=[];
 const time=(s:number)=>unit*(s+(s%2===1?song.swing:0));
 const push=(voice:Voice,key:number,step:number,span:number,level:number,pan:number,lag=0)=>{
  notes.push({voice,key,at:time(step)+lag,duration:span*unit,level,pan});
 };
 const waltz=width===6,still=theme==='night'||theme==='leave',dance=theme==='market'||theme==='east';
 for(let bar=0;bar<32;bar++){
  const i=bar%16,reply=bar>=16,t=bar*width,part=tune[i]!,ch=chords[changes[i]!]!;
  if(!ch||part.length!==width)throw Error('Invalid score '+theme+' measure '+(i+1));
  const end=i%8===7,bridge=i>=8,weight=still?.8:1;
  const solo=reply&&!bridge?(theme==='night'?'felt':song.lead==='reed'?'flute':'reed'):song.lead;
  for(let j=0;j<width;j++){
   const n=part[j]!;
   if(n==='-'||n==='.')continue;
   let span=1;while(part[j+span]==='-')span++;
   const accent=j===0?1.04:j%2?.79:.93,k=pitch(n,song.key);
   push(solo,k,t+j,span*(dance?.8:.94),.135*accent*(solo==='glass'?.8:1),.09,.012);
   if(reply&&bridge&&span>1)push('felt',k-12,t+j,span,.055,-.2,.025);
  }
  push('bass',ch[0]!,t,waltz?3.4:3,.115*weight,-.07);
  if(!waltz&&!still)push('bass',end?chords[changes[(i+1)%16]!]![0]!+7:ch[0]!+7,t+4,2,.083,-.06);
  if(waltz||dance){
   for(const j of waltz?[2,4]:[1,4,7]){
    if(end&&j>3)continue;
    for(let k=1;k<=3;k++)push(song.comp,ch[k]!,t+j,waltz?1.65:.95,(j===2?.051:.041)*weight,-.33,k*.012);
   }
  }else{
   const hand=theme==='craft'?[1,2,4,0,3,2,0,4]:[1,0,3,2,0,4,3,0];
   hand.forEach((v,j)=>{if(v&&(!end||j<4))push(song.comp,ch[v]!,t+j,2,.068,-.34,.009)});
  }
  if(bridge||reply||still){
   for(const k of [1,3])push('strings',ch[k]!,t,width*.96,still?.027:.022,.32);
   if((i%2===1||end)&&!still){
    push(reply?'mandolin':'glass',ch[2]!+12,t+width-2,1,.039,.46);
    push('felt',ch[3]!+12,t+width-1,1,.044,.42);
   }
  }
  if(dance||theme==='craft'||theme==='stay'){
   if(!end)push('kick',0,t,1,.092,0);
   for(let j=1;j<width;j+=2)if(!end||j<4)push('brush',0,t+j,.46,j===3?.043:.031,.29);
   for(const j of waltz?[4]:[2,6])if(!end)push('rim',0,t+j,.32,theme==='craft'?.062:.038,-.23);
  }
 }
 return {notes:notes.sort((a,b)=>a.at-b.at),duration:32*width*unit};
}
