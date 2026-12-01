import type { Zone } from '../game/world.ts';

// Presentation only. This module owns no collision, navigation or save state.
export type SurfaceKind = 'grass' | 'trail' | 'paving' | 'roof' | 'plaster' | 'masonry' | 'water';
export const SURFACE_SIZE = 512;
export const SURFACE_KINDS: readonly SurfaceKind[] = ['grass','trail','paving','roof','plaster','masonry','water'];
export const SCENERY = {
  clearing:{ sky:0xa8c6c3, fogNear:27,fogFar:75,ground:0xffffff,path:0xffffff },
  forest:{ sky:0x90aea6, fogNear:20,fogFar:65,ground:0xb8cda8,path:0xe6e1ca },
  city:{ sky:0xb5c9ca, fogNear:30,fogFar:78,ground:0xe7d9bb,path:0xffffff },
  city2:{ sky:0x99adc4, fogNear:30,fogFar:78,ground:0xc2cbdf,path:0xffffff },
} as const;
export type ExteriorZone = keyof typeof SCENERY;
export function isExterior(zone:Zone):zone is ExteriorZone {return Object.hasOwn(SCENERY,zone);}
export function sceneryRandom(seed:number){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
// All structures are inside the existing radius-3.2 building collider. The roof
// may overhang it above head height, but nothing alters movement or E distances.
export function facadeDirection(dx:number,dz:number){return Math.abs(dx)>Math.abs(dz)?Math.sign(dx)*Math.PI/2:dz<0?Math.PI:0;}
export const HOUSE_FOOTPRINT=4.4;
export const HOUSE_ROOF_WIDTH=4.85;

// A decorative continuation, not a second playable map. Coordinates in Three.js units.
// Keep the bridge level with the existing city platform and its rails outside the playable limit.
export const CITY_APPROACH = { platformEdge:-20, landEdge:-28, bridgeWidth:5.4, bridgeNear:-19.7, bridgeFar:-28.3, landFar:-68, landWidth:100 } as const;
export type RoadContinuation={x:number;z:number;width:number;length:number;angle:number;to:ExteriorZone;destination:string;signX:number;signZ:number};
// Extensions meet the existing road at its endpoint, then run past the playable boundary.
export const ROAD_CONTINUATIONS:Record<'clearing'|'forest',readonly RoadContinuation[]>={
  clearing:[{x:0,z:30,width:3.8,length:14,angle:0,to:'city',destination:'Рассветная гавань',signX:3.1,signZ:26.3},{x:32,z:0,width:3.5,length:15,angle:Math.PI/2,to:'forest',destination:'Шепчущий лес',signX:26.5,signZ:-3.1}],
  forest:[{x:-31,z:0,width:3.8,length:14,angle:Math.PI/2,to:'clearing',destination:'Поляна пробуждения',signX:-26.5,signZ:3.1},{x:31,z:0,width:3.8,length:14,angle:Math.PI/2,to:'city2',destination:'Лунный берег',signX:26.5,signZ:-3.1}],
};

// Move distant background trunks out of the visible road corridor. No gameplay coordinates are changed.
export function clearDistantRoad(zone:Zone,x:number,z:number){
  if(zone==='forest'||zone==='clearing'&&x>25){if(Math.abs(x)>25&&Math.abs(z)<4.5)z=z<0?-4.5:4.5;}
  if(zone==='clearing'&&z>25&&Math.abs(x)<4.5)x=x<0?-4.5:4.5;
  return {x,z};
}
