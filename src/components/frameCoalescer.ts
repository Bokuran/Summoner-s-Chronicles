/** At most one deferred visual layout update per frame. Dispose invalidates stale callbacks. */
export function createFrameCoalescer(action:()=>void,schedule:(fn:()=>void)=>number,cancel:(id:number)=>void){
 let pending:number|undefined;
 let disposed=false;
 const request=()=>{
  if(disposed||pending!==undefined)return;
  pending=schedule(()=>{pending=undefined;if(!disposed)action();});
 };
 return {request,dispose(){disposed=true;if(pending!==undefined)cancel(pending);pending=undefined;}};
}
