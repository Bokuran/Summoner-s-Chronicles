import type { Zone } from '../game/world.ts';

// Presentation only. This module owns no collision, navigation or save state.
export type SurfaceKind = 'grass' | 'trail' | 'paving' | 'roof' | 'plaster' | 'masonry' | 'water';
export const SURFACE_SIZE = 512;
export const SURFACE_KINDS: readonly SurfaceKind[] = ['grass','trail','paving','roof','plaster','masonry','water'];
export const SCENERY = {
  clearing:{ sky:0xb6ccc5, fogNear:27,fogFar:75,ground:0xf4f0dc,path:0xf1dfbd },
  valley:{sky:0x91afc3,fogNear:23,fogFar:72,ground:0x89a6a7,path:0xc9c9dd},
  forest:{ sky:0x92b2ad, fogNear:20,fogFar:65,ground:0xb3c6a9,path:0xdfd6b8 },
  grove:{sky:0xb6c4a4,fogNear:25,fogFar:75,ground:0xd9bf82,path:0xd8b078},
  ridge:{sky:0x8996b6,fogNear:24,fogFar:72,ground:0x9a96ac,path:0xb0a5b6},
  city:{ sky:0xb7ccc9, fogNear:30,fogFar:78,ground:0xe7d9bb,path:0xf2e5cf },
  city2:{ sky:0x9eafca, fogNear:30,fogFar:78,ground:0xc2cbdf,path:0xe0e4ef },
} as const;
export type ExteriorZone = keyof typeof SCENERY;
export function isExterior(zone:Zone):zone is ExteriorZone {return Object.hasOwn(SCENERY,zone);}
export function sceneryRandom(seed:number){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
// All structures are inside the existing radius-3.2 building collider. The roof
// may overhang it above head height, but nothing alters movement or E distances.
export function facadeDirection(dx:number,dz:number){return Math.atan2(dx,dz);}
export const HOUSE_FOOTPRINT=4.4;
export const HOUSE_ROOF_WIDTH=4.85;

// A decorative continuation, not a second playable map. Coordinates in Three.js units.
// Keep the bridge level with the existing city platform and its rails outside the playable limit.
export const CITY_APPROACH = { platformEdge:-20, landEdge:-28, bridgeWidth:5.4, bridgeNear:-19.7, bridgeFar:-28.3, landFar:-68, landWidth:100 } as const;
export type RoadContinuation={x:number;z:number;width:number;length:number;angle:number;to:ExteriorZone;destination:string;signX:number;signZ:number};
// Extensions meet the existing road at its endpoint, then run past the playable boundary.
export const ROAD_CONTINUATIONS:Record<'clearing'|'forest'|'valley'|'grove'|'ridge',readonly RoadContinuation[]>={
  clearing:[{x:0,z:30,width:3.8,length:14,angle:0,to:'city',destination:'Рассветная гавань',signX:3.1,signZ:26.3},{x:32,z:0,width:3.5,length:15,angle:Math.PI/2,to:'forest',destination:'Шепчущий лес',signX:26.5,signZ:-3.1}],
  valley:[{x:-30,z:0,width:4.5,length:15,angle:Math.PI/2,to:'city2',destination:'Лунный берег',signX:-25.8,signZ:-3.7},{x:31,z:10,width:3.8,length:16,angle:Math.PI/2,to:'grove',destination:'Златолесье',signX:26.5,signZ:7}],
  grove:[{x:-31,z:0,width:3.8,length:16,angle:Math.PI/2,to:'valley',destination:'Кристальная долина',signX:-26,signZ:3},{x:31,z:0,width:3.8,length:16,angle:Math.PI/2,to:'ridge',destination:'Сумеречный кряж',signX:26,signZ:-3}],
  ridge:[{x:-31,z:0,width:3.8,length:16,angle:Math.PI/2,to:'grove',destination:'Златолесье',signX:-26,signZ:3}],
  forest:[{x:-31,z:0,width:3.8,length:14,angle:Math.PI/2,to:'clearing',destination:'Поляна пробуждения',signX:-26.5,signZ:3.1},{x:31,z:0,width:3.8,length:14,angle:Math.PI/2,to:'city2',destination:'Лунный берег',signX:26.5,signZ:-3.1}],
};

// Move distant background trunks out of the visible road corridor. No gameplay coordinates are changed.
export function clearDistantRoad(zone:Zone,x:number,z:number){
  if(zone==='forest'||zone==='valley'||zone==='grove'||zone==='ridge'||zone==='clearing'&&x>25){if(Math.abs(x)>25&&Math.abs(z)<4.5)z=z<0?-4.5:4.5;}
  if(zone==='valley'&&x>25&&Math.abs(z-10)<4.5)z=z<10?5.5:14.5;
  if(zone==='clearing'&&z>25&&Math.abs(x)<4.5)x=x<0?-4.5:4.5;
  return {x,z};
}
