import type {BeastId} from '../game/battle.ts';
import {gearBaseId,type GearId} from '../game/equipment.ts';
import type {ArtPoint} from '../game/gearVisual.ts';
import {spriteAnchors} from './spriteLayout.ts';
export const GEAR_ART_SIZE=256;
export type GearPlacement = Readonly<{x:number;y:number;size:number}>;
// Separate presentation-only geometry; don't change the original mount contracts.
export function gearPlacements(species:BeastId,id:GearId):readonly GearPlacement[] {
 const a=spriteAnchors(species);if(!a)return [];
 const scale=(species==='wisp'||species==='spark') ? .78 : (species==='thorn'||species==='ray') ? .86 : 1;
 const box=(p:ArtPoint,size:number,dy=0):GearPlacement=>{
  const s=size*scale;return {x:Math.max(0,Math.min(300-s,p[0]-s/2)),y:Math.max(0,Math.min(240-s,p[1]+dy-s/2)),size:s};
 };
 switch(gearBaseId(id)){
  case 'bastionPlate':case 'echoLamellar':case 'armor':case 'mail':case 'runeguard':return [box(a.body,55)];
  case 'sunFocus':case 'lensPrism':case 'crystal':case 'prism':case 'starcore':return [box(a.head,32,-12)];
  case 'windSignet':case 'charm':case 'pendant':case 'oathring':return [box(a.accessory,29,10)];
  case 'facetTalon':case 'claws':case 'fang':return [box(a.front,30),box(a.back,30)];
  case 'hammer':case 'runeblade':return [box(a.weapon,72)];
 }
}
