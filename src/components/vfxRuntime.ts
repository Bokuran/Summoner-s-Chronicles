// Bound backing-store cost even on high-resolution monitors. CSS sizing is unchanged.
export const VFX_PIXEL_BUDGET={standard:3_000_000,low:1_000_000} as const;
export function vfxPixelRatio(width:number,height:number,device:number,low:boolean){
 const cap=low?1:1.5,ratio=Number.isFinite(device)&&device>0?device:1;
 return Math.min(cap,ratio,Math.sqrt((low?VFX_PIXEL_BUDGET.low:VFX_PIXEL_BUDGET.standard)/Math.max(1,width*height)));
}
export function shouldRenderVfx(now:number,last:number,limited:boolean,hidden:boolean){return !hidden&&now-last>=(limited?32:0);}
// Authoritative impact remains the only gate; the clock uses the actual contact
// time (switch/skip contact is earlier than the midpoint of the action).
export function vfxProgress(elapsed:number,duration:number,contact:number,impacted:boolean){
 const clamp=(n:number)=>Math.max(0,Math.min(1,n)),at=Math.max(1,Math.min(duration,contact));
 return impacted?.5+.5*clamp((elapsed-at)/Math.max(1,duration-at)):Math.min(.499,.5*clamp(elapsed/at));
}
