import type {Action, BeastId} from '../game/battle.ts';
import {gearBaseId,type GearId, type WEAPON_SKILLS} from '../game/equipment.ts';
import {PASSIVE_GROUP} from './battleStatusModel.ts';
import {beastMoveFx, type FxMotif} from './beastBattleFx.ts';

export type SkillIconAction=Action|'passive';
export type SkillIconMotif=FxMotif|'shield'|'heal'|'switch'|'eye'|'core'|'sword'|'hammer';

const weaponMotifs={facetTalon:'crystal',claws:'claw',fang:'fang',hammer:'hammer',runeblade:'sword'} as const satisfies Record<keyof typeof WEAPON_SKILLS,SkillIconMotif>;
const passiveMotifs={heal:'heal',guard:'shield',strike:null,energy:'bolt',control:'eye',switch:'switch',survive:'core',other:'core'} as const satisfies Record<(typeof PASSIVE_GROUP)[BeastId],SkillIconMotif|null>;

export function skillIconSpec(beastId:string,action:SkillIconAction,weapon?:GearId){
 weapon=weapon&&gearBaseId(weapon);
 const move=beastMoveFx(beastId,action==='passive'||action==='weapon'?'attack':action);
 const group=Object.hasOwn(PASSIVE_GROUP,beastId)?PASSIVE_GROUP[beastId as BeastId]:'other';
 let motif:SkillIconMotif=move?.motif??'core';
 if(action==='guard')motif='shield';
 if(action==='passive')motif=passiveMotifs[group]??motif;
 if(action==='weapon')motif=weapon&&Object.hasOwn(weaponMotifs,weapon)?weaponMotifs[weapon as keyof typeof weaponMotifs]:'sword';
 return {motif,ink:move?.light??'#f4dca8',glow:move?.glow??'#9b704c'};
}
