// Render-only dimensions. Never used for navigation, collision or save state.
export const BACKDROP_SPAN = 256;
export const TOWER_BACKDROP_SPAN = 256;
export const INTERACTION_MARKER_RANGE = 6;
export function markerNear(actor:{x:number;z:number},point:{x:number;z:number}) {
  return Math.hypot(actor.x-point.x,actor.z-point.z)<=INTERACTION_MARKER_RANGE;
}
export function horizonTrees(quality:'low'|'standard') {
  const count=quality==='low'?40:80;
  return Array.from({length:count},(_,i)=>{
    const a=i*Math.PI*2/count+(i%2)*.034, r=47+5*Math.sin(i*2.17)+(i%2)*9;
    return {x:Math.cos(a)*r,z:Math.sin(a)*r,scale:1.2+.65*Math.sin(i*3.1)**2};
  });
}
export function towerBackdropPlan(limit:number) {
  const edge=limit+5;
  return {edge,rear:-edge,baseY:-1.6,columns:Array.from({length:Math.ceil(edge/6)*2+1},(_,i)=>-Math.ceil(edge/6)*6+i*6).filter(x=>Math.abs(x)<=edge+2)};
}
