import type { Zone, CityNpc } from '../game/world.ts';

// Human sprite canvas is deliberately distinct from the beast and portrait standards.
export const CHARACTER_WIDTH=512;
export const CHARACTER_HEIGHT=768;
export const CHARACTER_FOOT_Y=730;
export const CHARACTER_IDS=['summoner','eira','arden','lyra','teren','mira','ren','selena','nora'] as const;
export type CharacterId=typeof CHARACTER_IDS[number];
const HEIGHTS:Record<CharacterId,number>={summoner:2.16,eira:2.08,arden:2.18,lyra:2.06,teren:2.16,mira:2.06,ren:2.14,selena:2.08,nora:2.10};
export function characterForNpc(zone:Zone,id:CityNpc['id']):CharacterId|undefined{
  if(zone==='city2'){
    if(id==='guild')return 'ren';
    if(id==='merchant')return 'selena';
    if(id==='inn')return 'nora';
    return undefined;
  }
  if(zone!=='city')return undefined;
  if(id==='merchant')return 'teren';
  if(id==='inn')return 'mira';
  if(id==='smith')return 'eira';
  if(id==='mentor')return 'arden';
  if(id==='guild')return 'lyra';
  return undefined;
}
export function characterLayout(id:CharacterId){
  const height=HEIGHTS[id];
  return {height,width:height*CHARACTER_WIDTH/CHARACTER_HEIGHT,anchorY:1-CHARACTER_FOOT_Y/CHARACTER_HEIGHT};
}
// Purely visual; no alteration to the player's world position or collision radius.
export function characterMotion(now:number,moving:boolean,dx:number,previousFlip:boolean,paused:boolean){
  return {flip:!paused&&moving&&Math.abs(dx)>.001?dx<0:previousFlip,bob:!paused&&moving?.035*(1+Math.sin(now*.018)):0};
}
