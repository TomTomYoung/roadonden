// Compare the same unfinished save on two revisions. No action is taken while
// the clock runs. Only try the endings if all residents have actually finished.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {player,residents,names} from './order-player.mjs';
const path=process.argv[2];
if(!path)throw new Error('Pass a .save.json.gz file produced by check-orders.mjs');
const p=player();
p.sim.load(JSON.parse(gunzipSync(readFileSync(path))));
const start=p.read();
p.sim.step(1800);
const s=p.read(),missing=residents.filter(id=>!s.completions[id]);
const recovered=residents.filter(id=>!start.completions[id]&&s.completions[id]);
const result={
 from:start.tick,to:s.tick,
 recovered:recovered.map(id=>[id,names.get(id),s.completions[id].achievedAt]),
 missing:missing.map(id=>[id,names.get(id)]),endings:[]
};
if(!missing.length){
 p.finish();
 result.endings=['stay','leave'];
}else process.exitCode=1;
console.log(JSON.stringify(result));
