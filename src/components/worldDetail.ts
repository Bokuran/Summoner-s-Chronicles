import {WORLD_VISUAL_BUDGET} from './worldVisualProfile.ts';
import { obstaclesFor, encountersFor, type Point } from '../game/world.ts';
import { resourcesFor } from '../game/inventory.ts';
import { ALL_TREASURES } from '../game/exploration.ts';
import { ROAD_CONTINUATIONS, sceneryRandom } from './worldScenery.ts';

// Shared reference corridors drive the blended road mask and decoration exclusion, not navigation.
export type NatureZone = 'clearing' | 'forest' | 'valley';
export type ScenicRoad = { x:number; z:number; width:number; length:number; angle:number };
const road=(x:number,z:number,width:number,length:number,angle=0):ScenicRoad=>({x,z,width,length,angle});
export const NATURE_ROADS:Record<NatureZone,readonly ScenicRoad[]>={
 clearing:[road(0,2.5,3.8,41),road(-5,-2,2.2,13,Math.PI/2),road(7,-7,2.2,16,-Math.PI/3),road(12.25,0,3.5,24.5,Math.PI/2),...ROAD_CONTINUATIONS.clearing],
 valley:[road(-15,0,3.8,22,Math.PI/2),road(-5,-1,3.3,15,1.83),road(6,-3,3.7,20,1.87),road(16,-10,3.3,17,2.52),road(-7,5,2.4,12),road(10,5,2.6,14,-.65),...ROAD_CONTINUATIONS.valley],
 forest:[road(0,0,3.8,48,Math.PI/2),road(7,-6,2.8,14),road(12,5,2.5,13,-Math.PI/3),road(-13,6,2.3,18),road(15,-9,2.3,16),road(8,15,2.2,15,Math.PI/2),road(-17,-8,2,17),road(-19,8,2,14),road(20,-10,2,16),road(10.2,10.5,2.2,9),...ROAD_CONTINUATIONS.forest],
};
// Plane rotation Euler XYZ(-PI/2,0,angle) gives world basis (cos,-sin),(-sin,-cos) on XZ.
export function onScenicRoad(p:Point,r:ScenicRoad,padding=.4){
 const dx=p.x-r.x,dz=p.z-r.z,c=Math.cos(r.angle),s=Math.sin(r.angle);
 return Math.abs(dx*c-dz*s)<=r.width/2+padding && Math.abs(dx*s+dz*c)<=r.length/2+padding;
}
export function clearForPlants(zone:NatureZone,p:Point){
 if(Math.abs(p.x)>24||Math.abs(p.z)>24||NATURE_ROADS[zone].some(r=>onScenicRoad(p,r,1.05)))return false;
 if(obstaclesFor(zone).some(o=>Math.hypot(p.x-o.x,p.z-o.z)<o.radius+.65))return false;
 const protectedPoints=[...encountersFor(zone),...resourcesFor(zone),...ALL_TREASURES.filter(w=>w.zone===zone)];
 return !protectedPoints.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<2.1);
}
export type GroundDetail=Point & {kind:'grass'|'fern'|'flower';scale:number;angle:number;palette:number};
export function groundDetails(zone:NatureZone,quality:'low'|'standard'):GroundDetail[]{
 const rng=sceneryRandom(zone==='valley'?47865:zone==='forest'?53821:53820),out:GroundDetail[]=[];
 const count=WORLD_VISUAL_BUDGET[quality].plants;
 for(let attempt=0;attempt<count*8&&out.length<count;attempt++){
  const x=rng()*48-24,z=rng()*48-24,k=rng(),scale=.65+rng()*.65,angle=rng()*Math.PI*2,palette=Math.floor(rng()*3);
  if(!clearForPlants(zone,{x,z}))continue;
  out.push({x,z,kind:k<.78?'grass':k<.92?'fern':'flower',scale,angle,palette});
 }
 return out;
}
export const FACADE_SIGNS={guild:{symbol:'✦',color:'#c6b17c'},merchant:{symbol:'◆',color:'#d7b272'},mentor:{symbol:'✧',color:'#92c9dc'},smith:{symbol:'⚒',color:'#e4a675'},inn:{symbol:'☕',color:'#e9be8c'}} as const;
