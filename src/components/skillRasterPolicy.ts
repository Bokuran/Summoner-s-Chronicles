import {MOVES} from '../game/tactics.ts';
import type {BeastId} from '../game/battle.ts';
import type {SkillIconAction} from './skillIconModel.ts';
import {trialMoveArtwork} from './trialMoveArtwork.ts';

const paintedWard=new Set(['dawnstag','mistowl','sunjackal','reedserpent','mossstag','stormlynx','frostgolem','ashowl','runelynx','auroraowl']);
export function usesVectorWard(beastId:string,action:SkillIconAction,trial?:string){
 return action==='ward'&&!paintedWard.has(beastId)&&!trial&&Object.hasOwn(MOVES,beastId)&&!MOVES[beastId as BeastId].ward.shield;
}
export function usesVectorSkill(beastId:string,action:SkillIconAction,trial?:string){
 return action==='passive'||action==='guard'||usesVectorWard(beastId,action,trial)||!!trialMoveArtwork(trial,action);
}
