import { N, M, P } from '../content/dinner.ts';
import type { WorldState } from '../core/types.ts';

// Reconstruct the errand from the current save, including detours and other ways
// to get the parcel home. Never advance the simulation or grant information here.
export function dinnerGuide(state:WorldState) {
  const player=state.actors[P]!;
  const knows=(id:string)=>player.beliefs[id]?.stance==='believe';
  const done=(id:string)=>state.events.some(e=>
    e.type==='engine.action.finished' && e.actorIds.includes(P) && e.payload.actionId===id);
  const parcel=state.objects.package!.custody;
  const step=(stage:number,action:string,tip:string,who='',to='')=>({stage,action,tip,who,to});
  const nora=(stage:number,action:string,tip:string)=>step(stage,action,tip,N,state.actors[N]!.locationId);
  const shop=(stage:number,action:string,tip:string)=>step(stage,action,tip,M,state.actors[M]!.locationId);
  if (done('tell.receipt') || state.knownCompletions[M])
    return step(8,'','野菜の受け取りを確認できました。手帳を開いて、次に気になる人を探してみましょう。');
  if (knows('ingredients.received') || done('deliver.package'))
    return shop(7,'tell.receipt','ノラに包みが届きました。メイベルに受け取りの報告をしましょう。');
  if (parcel.kind==='actor' && parcel.id===P) {
    if (player.locationId==='home' && state.actors[N]!.locationId!=='home')
      return step(6,'shelf.package','ノラは留守です。玄関の受取棚に包みを置けます。','','home');
    return step(6,'deliver.package','預かった野菜を201号室へ。ノラに包みを渡しましょう。',N,'home');
  }
  if (done('shelf.package') || player.accepted['mabel.delivery'] || knows('package.collected'))
    return step(6,'','201号室で、ノラが包みを受け取ったか確かめましょう。','','home');
  if (!knows('order.details')) return nora(1,'talk.nora','ノラに今夜の予定を聞きましょう。手帳に聞いた話が残ります。');
  if (!knows('delivery.allowed') && !done('offer.delivery'))
    return nora(2,'offer.delivery','食品店に野菜を取り置いているそうです。代わりに受け取りに行くと申し出ましょう。');
  if (!knows('delivery.allowed') || (!done('talk.permission') && !done('tell.permission')))
    return nora(3,'talk.permission','ノラの返事を待って、店の人に何と伝えればいいか確かめましょう。');
  if (!done('tell.order')) return shop(4,'tell.order','食品店でメイベルに、注文してある野菜のことを伝えましょう。');
  if (!done('tell.permission')) return shop(5,'tell.permission','ノラから頼まれて来たことも、メイベルに伝えましょう。');
  return shop(6,'take.package','支払いは済んでいます。取り置きの包みを預かりましょう。');
}

export function searchKey(value:string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s・]/g,'')
    .replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
}
