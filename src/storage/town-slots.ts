import {compactHistory,restoreHistory} from './history.ts';
import type {Store} from './saves.ts';

// Keep exported JSON intact. Compress only localStorage values, where five copies
// of the event history otherwise exhaust the origin's storage in a few minutes.
// LZW over UTF-8 bytes. Codes stop below the UTF-16 surrogate range. Freeze the
// dictionary at that point so no reset markers or unpaired surrogates are needed.
const prefix='RD9L1:';
const limit=0xd800;
const maxBytes=64*1024*1024;

const historyPrefix='RD14H1:';
export function pack(json:string):string{
  const data=compactHistory(json);
  if(!data)return encode(json);
  // Start a fresh dictionary for each stream. Otherwise the first 55k
  // phrases from names and evidence would also have to encode numeric deltas.
  const [head,table,rows]=data.map(encode) as [string,string,string];
  return historyPrefix+head.length+':'+table.length+':'+head+table+rows;
}
function encode(json:string):string{
  if(json.length<1024)return json;
  const bytes=new TextEncoder().encode(json);
  if(bytes.length>maxBytes)return json;
  const table=new Map<number,number>();
  let current=bytes[0]!,result=prefix+bytes.length+':';
  for(let i=1;i<bytes.length;i++){
    const byte=bytes[i]!,key=current*256+byte;
    const match=table.get(key);
    if(match!==undefined){current=match;continue;}
    result+=String.fromCharCode(current);
    if(table.size+256<limit)table.set(key,table.size+256);
    current=byte;
  }
  result+=String.fromCharCode(current);
  return result.length<json.length?result:json;
}

export function unpack(value:string):string{
  if(!value.startsWith(historyPrefix))return decode(value);
  const match=/^RD14H1:([0-9]{1,8}):([0-9]{1,8}):/.exec(value);
  if(!match)throw new Error('保存枠の圧縮履歴が壊れています。');
  const start=match[0].length,end=start+Number(match[1]),offset=end+Number(match[2]);
  if(offset>=value.length)throw new Error('保存枠の圧縮履歴が壊れています。');
  return restoreHistory(decode(value.slice(start,end)),decode(value.slice(end,offset)),decode(value.slice(offset)));
}
function decode(value:string):string{
  if(!value.startsWith(prefix))return value;
  const separator=value.indexOf(':',prefix.length);
  const length=Number(value.slice(prefix.length,separator));
  const invalid=()=>new Error('保存枠の圧縮データが壊れています。');
  if(separator<0||!Number.isSafeInteger(length)||length<=0||length>maxBytes)throw invalid();
  const bytes=new Uint8Array(length),start=new Uint32Array(limit),size=new Uint32Array(limit);
  let written=0,next=256,previous=0;
  for(let i=separator+1;i<value.length;i++){
    const code=value.charCodeAt(i),offset=written;
    if(code<256){
      if(written>=length)throw invalid();
      bytes[written++]=code;
    }else{
      if(!written||code>next||code>=limit)throw invalid();
      // The next phrase may be the previous phrase followed by its own first byte.
      const from=code===next?previous:start[code]!;
      const count=code===next?offset-previous:size[code]!;
      if(written+count+(code===next?1:0)>length)throw invalid();
      bytes.copyWithin(written,from,from+count);
      written+=count;
      if(code===next)bytes[written++]=bytes[from]!;
    }
    if(offset>0&&next<limit){
      start[next]=previous;size[next]=offset-previous+1;next++;
    }
    previous=offset;
  }
  if(written!==length)throw invalid();
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}

export function townSlots(storage:Store):Store{
  return {
    getItem(key){const value=storage.getItem(key);return value===null?null:unpack(value);},
    setItem(key,value){storage.setItem(key,pack(value));}
  };
}

// New outings include the rest of a route. Earlier clients must never write
// over a route they cannot read. Previous generations remain read-only.
export const currentSlots='roadonden:town:v14.2:';
const priorSlots=['roadonden:town:v14.1:','roadonden:town:v14:'];
type Summary={tick:number;place:string;count:number};
const marker='RD142:';
type Slot={generation:number;summary:Summary|null;body:string};
function documentSlot(json:string,generation:number){
 const s=JSON.parse(json).state;
 const summary=s?.actors?.player?{tick:s.tick,place:s.actors.player.locationId,count:Object.keys(s.completions).length}:null;
 const body=pack(json);
 return marker+JSON.stringify({generation,summary,length:body.length})+'\n'+body;
}
function readSlot(raw:string):Slot{
 const invalid=()=>new Error('保存枠の記録が壊れています。');
 const i=raw.indexOf('\n');
 if(!raw.startsWith(marker)||i<0||i>512)throw invalid();
 const meta=JSON.parse(raw.slice(marker.length,i));
 if(!Number.isSafeInteger(meta?.generation)||meta.generation<0||meta.length!==raw.length-i-1)throw invalid();
 return {generation:meta.generation,summary:meta.summary,body:raw.slice(i+1)};
}

export function streetSlots(storage:Store){
 function banks(){
  return ['a','b'].map(name=>{
   const key=currentSlots+'auto.'+name,value=storage.getItem(key);
   let slot:Slot|null=null;
   if(value!==null)try{slot=readSlot(value)}catch{/* A torn header cannot supersede the valid bank. */}
   return {key,slot};
  }).sort((a,b)=>(b.slot?.generation??-1)-(a.slot?.generation??-1));
 }
 function find(suffix:string):Slot|null{
  if(suffix==='auto'||suffix==='previous'){
   const [latest,older]=banks();
   const slot=suffix==='auto'?latest!.slot:older!.slot;
   if(slot)return slot;
   if(latest!.slot)suffix='auto';
  }else{
   const value=storage.getItem(currentSlots+suffix);
   if(value!==null)return readSlot(value);
  }
  for(const prefix of priorSlots){
   const body=storage.getItem(prefix+suffix);
   if(body!==null)return {generation:0,summary:null,body};
  }
  return null;
 }
 return {
  summary(suffix:string){
   const slot=find(suffix);
   return !slot?null:slot.summary??'legacy';
  },
  getItem(key:string){
   if(!key.startsWith(currentSlots))return townSlots(storage).getItem(key);
   const value=find(key.slice(currentSlots.length));
   return value===null?null:unpack(value.body);
  },
  setItem(key:string,value:string){
   if(!key.startsWith(currentSlots))throw new Error('旧版の保存枠は変更できません。');
   storage.setItem(key,documentSlot(value,0));
  },
  rotate(prefix:string,value:string){
   if(prefix!==currentSlots)throw new Error('自動保存先が違います。');
   // Replace only the older bank. If compression or a quota check fails,
   // neither generation has changed. Loading an old game may decrease ticks.
   const [latest,older]=banks();
   storage.setItem(older!.key,documentSlot(value,(latest!.slot?.generation??0)+1));
  }
 };
}
