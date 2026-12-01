import type { ScenicRoad } from './worldDetail.ts';

// A world-aligned coverage mask, independent from the repeating 512px dirt texture.
// This is a visual layer only: no collision or navigation state is written here.
export const ROAD_MASK_SIZE=1024;
export type RoadBounds={x:number;z:number;width:number;length:number};
export const NATURE_ROAD_BOUNDS:RoadBounds={x:0,z:0,width:90,length:90};
const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
function smooth01(v:number){const t=clamp01(v);return t*t*(3-2*t);}
// Signed distance to a rounded corridor. Bend the centre gently and vary the
// shoulder continuously in world space; the original footprint remains the reference.
export function roadCoverage(x:number,z:number,r:ScenicRoad):number{
 const dx=x-r.x,dz=z-r.z,c=Math.cos(r.angle),s=Math.sin(r.angle);
 const v=dx*s+dz*c,u=dx*c-dz*s;
 const bend=.34*Math.sin(v*.39+r.x*.19)+.09*Math.sin(v*.97+r.z*.13);
 const edge=.10*Math.sin(x*2.7+z*1.4)+.065*Math.sin(x*5.2-z*4.1);
 const radius=Math.min(1.3,r.width*.46), halfWidth=r.width*.5+edge;
 // A small end overlap keeps adjacent corridors continuous even at a junction.
 const qx=Math.abs(u-bend)-halfWidth+radius,qz=Math.abs(v)-r.length*.5-.46+radius;
 const distance=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-radius;
 return smooth01((.27-distance)/.72);
}
export function unionRoadCoverage(x:number,z:number,roads:readonly ScenicRoad[]):number{
 let uncovered=1;for(const road of roads)uncovered*=1-roadCoverage(x,z,road);return 1-uncovered;
}
// Rasterize each road only inside its conservative bounding box, and combine
// coverage instead of layering overlapping transparent rectangles in WebGL.
export function rasterRoadMask(roads:readonly ScenicRoad[],bounds:RoadBounds,size=ROAD_MASK_SIZE):Uint8ClampedArray{
 const out=new Uint8ClampedArray(size*size),left=bounds.x-bounds.width/2,top=bounds.z-bounds.length/2;
 const sx=bounds.width/size,sz=bounds.length/size;
 for(const r of roads){
  const c=Math.abs(Math.cos(r.angle)),s=Math.abs(Math.sin(r.angle));
  const ex=c*(r.width/2+1.15)+s*(r.length/2+1.15),ez=s*(r.width/2+1.15)+c*(r.length/2+1.15);
  const x0=Math.max(0,Math.floor((r.x-ex-left)/sx)),x1=Math.min(size,Math.ceil((r.x+ex-left)/sx));
  const z0=Math.max(0,Math.floor((r.z-ez-top)/sz)),z1=Math.min(size,Math.ceil((r.z+ez-top)/sz));
  for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
   const k=j*size+i,a=roadCoverage(left+(i+.5)*sx,top+(j+.5)*sz,r);
   out[k]=Math.round(out[k]+(255-out[k])*a);
  }
 }
 return out;
}
export function paintRoadMask(roads:readonly ScenicRoad[],bounds:RoadBounds):HTMLCanvasElement{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=ROAD_MASK_SIZE;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D unavailable');
 const mask=rasterRoadMask(roads,bounds),image=ctx.createImageData(ROAD_MASK_SIZE,ROAD_MASK_SIZE);
 for(let i=0;i<mask.length;i++){const j=i*4;image.data[j]=image.data[j+1]=image.data[j+2]=mask[i];image.data[j+3]=255;}
 ctx.putImageData(image,0,0);return canvas;
}
