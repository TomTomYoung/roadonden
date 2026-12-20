import type {EventRecord,Value} from '../core/types.ts';

// A repeated walk or action usually changes only IDs and ticks. Encode its
// repeated fields once and store the distances between the numeric references.
// This representation is private to the local save slots. Portable JSON keeps
// the engine's original fields, order, event IDs, evidence, and pending work.
const keys='id,tick,type,actorIds,subjectIds,locationId,payload,causalEventIds';
type Template=[string,string[],string[],string,Record<string,Value>,boolean];
type Row=[number,number,number,number,number,number,...number[]];
interface Archive {length:number;body:{state:{events:EventRecord[]}}}
const limit=64*1024*1024;
export function compactHistory(json:string):[string,string,string]|null{
 if(json.length<150000||json.length>limit||!json.startsWith('{"schemaVersion":2,"contentVersion":"town-'))return null;
 try{
  const body=JSON.parse(json),events:EventRecord[]=body.state.events;
  if(!Array.isArray(events)||events.length<300||JSON.stringify(body)!==json)return null;
  const templates:Template[]=[],rows:Row[]=[],indices=new Map<string,number>();
  let lastId=0,lastTick=0,lastInstance=0;
  for(const e of events){
   if(Object.keys(e).join(',')!==keys)return null;
   const p={...e.payload};
   let instance=0,source=0,retry=0,strip=false;
   if(typeof p.instanceId==='number'){
    const id=p.instanceId;
    instance=id-lastInstance;lastInstance=id;p.instanceId=0;
    if(typeof p.effectId==='string'&&p.effectId.startsWith(id+':')){
     p.effectId=p.effectId.slice(String(id).length);strip=true;
    }
   }else if('instanceId' in p)return null;
   if(typeof p.sourceEventId==='number'){source=e.id-p.sourceEventId;p.sourceEventId=0}
   else if('sourceEventId' in p)return null;
   if(typeof p.retryAt==='number'){retry=p.retryAt-e.tick;p.retryAt=0}
   else if('retryAt' in p)return null;
   const template:Template=[e.type,e.actorIds,e.subjectIds,e.locationId,p,strip];
   const token=JSON.stringify(template);let index=indices.get(token);
   if(index===undefined){index=templates.length;templates.push(template);indices.set(token,index)}
   rows.push([index,e.id-lastId,e.tick-lastTick,instance,source,retry,...e.causalEventIds.map(i=>e.id-i)]);
   lastId=e.id;lastTick=e.tick;
  }
  body.state.events=[];
  return [JSON.stringify({length:json.length,body}),JSON.stringify(templates),JSON.stringify(rows)];
 }catch{return null}
}
export function restoreHistory(data:string,patterns:string,changes:string):string{
 const invalid=()=>new Error('保存枠の圧縮履歴が壊れています。');
 try{
  const {length,body}:Archive=JSON.parse(data);
  const templates:Template[]=JSON.parse(patterns),rows:Row[]=JSON.parse(changes);
  if(!Number.isSafeInteger(length)||length<1||length>limit||body.state.events.length!==0||rows.length>length/90)throw invalid();
  let id=0,tick=0,instance=0,estimate=0;
  const costs=templates.map(t=>JSON.stringify(t).length);
  for(const [index,di,dt,ii,offset,delay,...causes] of rows){
   if(!Number.isInteger(index)||!templates[index])throw invalid();
   estimate+=costs[index]!;if(estimate>length)throw invalid();
   id+=di;tick+=dt;instance+=ii;
   const [type,actorIds,subjectIds,locationId,fields,strip]=templates[index]!;
   const payload={...fields};
   if('instanceId' in payload)payload.instanceId=instance;
   if(strip)payload.effectId=String(instance)+String(fields.effectId);
   if('sourceEventId' in payload)payload.sourceEventId=id-offset;
   if('retryAt' in payload)payload.retryAt=tick+delay;
   body.state.events.push({id,tick,type,actorIds,subjectIds,locationId,payload,causalEventIds:causes.map(i=>id-i)});
  }
  const json=JSON.stringify(body);if(json.length!==length)throw invalid();
  return json;
 }catch{throw invalid()}
}
