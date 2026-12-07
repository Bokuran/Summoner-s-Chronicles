// Presentation-only frame pacing. Simulation remains on every animation frame.
export type RenderLimit='display'|'30';
export function renderDue(now:number,deadline:number,limit:RenderLimit){
  if(limit==='display')return {draw:true,deadline:now};
  const interval=1000/30;
  // Reset the cadence after a full missed slot instead of catching up.
  if(!Number.isFinite(deadline)||now-deadline>=interval)return {draw:true,deadline:now+interval};
  if(now+0.25<deadline)return {draw:false,deadline};
  return {draw:true,deadline:deadline+interval};
}
export function measuredFps(frames:number,elapsedMs:number){return elapsedMs>0?Math.round(frames*1000/elapsedMs):0;}
