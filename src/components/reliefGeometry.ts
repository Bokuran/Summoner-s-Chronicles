import {reliefHeight} from '../game/relief.ts';
import type {EditorObject} from '../game/harborEditor.ts';
// PlaneGeometry positions before rotation -PI/2: local x, local y=-world z,
// local z=height. Preserve original UVs at non-uniform outer grid coordinates.
export function reliefGridAxis(span:number,limit:number):number[]{
  const inner=Array.from({length:Math.round(limit*4)+1},(_,i)=>-limit+i*.5);
  return [-span/2,...inner,span/2];
}
export function planeVertexHeight(stamps:readonly EditorObject[],x:number,y:number,cx=0,cz=0){return reliefHeight(stamps,{x:cx+x,z:cz-y});}
// Match the exact diagonal and linear interpolation of Three.js PlaneGeometry.
// Roads share this half-unit lattice; no camera/actor offset from the rendered ground.
export function reliefSurfaceHeight(stamps:readonly EditorObject[],x:number,z:number){
  if(!stamps.length)return 0;
  const x0=Math.floor(x*2)/2,z0=Math.floor(z*2)/2,fx=(x-x0)*2,fz=(z-z0)*2;
  const h=(dx:number,dz:number)=>reliefHeight(stamps,{x:x0+dx,z:z0+dz});
  const a=h(0,0),b=h(0,.5),d=h(.5,0);
  return fx+fz<=1?a+(d-a)*fx+(b-a)*fz:h(.5,.5)*(fx+fz-1)+b*(1-fx)+d*(1-fz);
}
