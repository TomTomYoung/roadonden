import type {WorldState} from './types.ts';

// A fixed allowlist: missing legacy keys must still fail validation. Never
// replace, merge into, or infer pre-existing beliefs, tasks or object custody.
export const additions14 = {
  actors: [
    'C073', 'C074', 'C076', 'C077', 'C078',
    'C079', 'C080', 'C081', 'C082', 'C083',
    'C085', 'C086', 'C087', 'C088', 'C089',
    'C091', 'C092', 'C093', 'C094', 'C095',
    'C096', 'C097', 'C098', 'C099', 'C100',
  ],
  facts: [
    'teaScene.served', 'voice.C073', 'voice.C074', 'voice.C076', 'voice.C077',
    'voice.C078', 'voice.C079', 'voice.C080', 'voice.C081', 'voice.C082',
    'voice.C083', 'voice.C085', 'voice.C086', 'voice.C087', 'voice.C088',
    'voice.C089', 'voice.C091', 'voice.C092', 'voice.C093', 'voice.C094',
    'voice.C095', 'voice.C096', 'voice.C097', 'voice.C098', 'voice.C099',
    'voice.C100', 'beam.look', 'beam.plan', 'beam.way0', 'beam.way1',
    'beam.agree.together', 'beam.agree', 'beam.done.together', 'beam.done', 'view.look',
    'view.plan', 'view.way0', 'view.way1', 'view.seated.together', 'view.seated',
    'view.done', 'cue.look', 'cue.plan', 'cue.way0', 'cue.way1',
    'cue.agree.together', 'cue.agree', 'cue.done.together', 'cue.done', 'sweep.look',
    'sweep.plan', 'sweep.way0', 'sweep.done', 'postbag.look', 'postbag.plan',
    'postbag.way0', 'postbag.done', 'plane.look', 'plane.plan', 'plane.way0',
    'plane.done', 'parting.look', 'parting.plan', 'parting.way0', 'parting.way1',
    'parting.done.together', 'parting.done', 'parting.leave', 'printout.look', 'printout.plan',
    'printout.way0', 'printout.proof', 'printout.done', 'initial.look', 'initial.plan',
    'initial.way0', 'initial.done', 'poem.look', 'poem.plan', 'poem.way0',
    'poem.way1', 'poem.reply.together', 'poem.reply', 'poem.done.together', 'poem.done',
    'pay.look', 'pay.plan', 'pay.way0', 'pay.done', 'case.look',
    'case.plan', 'case.way0', 'case.way1', 'case.pack', 'case.done',
    'sketch.look', 'sketch.plan', 'sketch.way0', 'sketch.paint', 'sketch.done',
    'wheel.look', 'wheel.plan', 'wheel.way0', 'wheel.way1', 'wheel.load',
    'wheel.push', 'wheel.handed', 'wheel.done', 'seat.look', 'seat.plan',
    'seat.way0', 'seat.checked.together', 'seat.checked', 'seat.done', 'early.look',
    'early.plan', 'early.way0', 'early.way1', 'early.done', 'shift.look',
    'shift.plan', 'shift.way0', 'shift.accept.together', 'shift.accept', 'shift.first',
    'shift.done', 'root.look', 'root.plan', 'root.way0', 'root.way1',
    'root.send', 'root.done', 'farewell.stay', 'farewell.leave',
  ],
  objects: [
    'promptCloth', 'doorBroom', 'crescentTool', 'wagePacket', 'walkNote',
    'travelPrint', 'familyPicture', 'winterCoat', 'newPortrait', 'travelBox',
    'brassCart', 'extraTicket', 'shiftBook', 'cutting', 'oldTree',
  ],
  services: [
    'ordinary.C076', 'ordinary.C079', 'ordinary.C085', 'ordinary.C096', 'ordinary.C099',
  ],
} as const;

function record(value:unknown):value is Record<string,unknown>{
  return typeof value==='object' && value!==null && !Array.isArray(value);
}
export function upgradeTheatre(candidate:unknown,initial:WorldState){
  if(!record(candidate)||candidate.schemaVersion!==2||candidate.contentVersion!=='town-0.13.0')return;
  if(!record(candidate.state))throw new Error('街の記録を読み取れません。');
  for(const table of Object.keys(additions14) as (keyof typeof additions14)[]){
    const dest=candidate.state[table];
    if(!record(dest))throw new Error('保存データが不足しています。');
    for(const id of additions14[table]){
      if(Object.hasOwn(dest,id))throw new Error('小劇場版と百人版の記録が混在しています。');
      dest[id]=structuredClone(initial[table][id]);
    }
  }
  candidate.contentVersion='town-0.14.0';
}
