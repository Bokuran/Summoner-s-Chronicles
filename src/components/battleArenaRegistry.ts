import {isTower,type Zone} from '../game/world.ts';
import {isEchoTower} from '../game/echoTower.ts';
import {isStarTower} from '../game/starTower.ts';
import {arenaArtFor} from './environmentArt.ts';
import type {TowerTrialId} from '../game/towerTrials.ts';

// A single background per combat location. Cities reuse adjacent zones only as a defensive fallback.
const outdoor={clearing:'clearing',forest:'forest',city:'clearing',city2:'forest',valley:'valley',grove:'grove',ridge:'ridge'} as const;
export type ArenaScene=typeof outdoor[keyof typeof outdoor]|'tower'|'echo'|'star';

export function battleArenaFor(zone:Zone,trial?:TowerTrialId,_enemyId?:string){
 const scene:ArenaScene=isStarTower(zone)?'star':isEchoTower(zone)?'echo':isTower(zone)?'tower':outdoor[zone as keyof typeof outdoor];
 return {scene,fallback:arenaArtFor(zone,trial)};
}

// One bounded cache per set of immutable URLs. Recovery retries after an asset failure.
export function createArenaCache(load:(url:string)=>Promise<void>){
 const pending=new Map<string,Promise<void>>();
 return (url:string)=>{
  const existing=pending.get(url);
  if(existing)return existing;
  const request=Promise.resolve().then(()=>load(url)).catch(error=>{pending.delete(url);throw error;});
  pending.set(url,request);
  return request;
 };
}
