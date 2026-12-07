import type {Move} from '../game/tactics.ts';
import {towerTrial} from '../game/towerTrials.ts';
import {ART_PATHS} from './skillArtwork.ts';
import type {SkillIconAction} from './skillIconModel.ts';

const effects={
 burn:ART_PATHS.firestorm,bleed:ART_PATHS.droplet,weak:ART_PATHS.chain,vulnerable:ART_PATHS.crack,
 freeze:ART_PATHS.blizzard,regen:ART_PATHS.heart,
} as const;

// These encounter families shipped with reused raster sets. The replacement silhouette
// follows the encounter move, so a heal is no longer represented by a shield image.
export function trialMoveArtwork(id:string|undefined,action:SkillIconAction){
 if(!id||(!id.startsWith('star-')&&!id.startsWith('echo-'))||id==='echo-noctyl'||id==='star-crown')return;
 if(action!=='skill'&&action!=='heavy'&&action!=='ward')return;
 const move:Move|undefined=towerTrial(id)?.moves?.[action];
 if(!move)return;
 if(move.heal)return {kind:'heal',path:ART_PATHS.heart};
 if(move.shield)return {kind:'shield',path:ART_PATHS.shield};
 if(move.drain)return {kind:'drain',path:ART_PATHS.charge};
 if(move.effect)return {kind:move.effect,path:effects[move.effect]};
 if(move.pierce)return {kind:'pierce',path:id.startsWith('star-')?ART_PATHS.shards:ART_PATHS.spear};
 return {kind:'strike',path:ART_PATHS.slash};
}
