import type {BeastId} from '../game/battle.ts';
import {MOVES} from '../game/tactics.ts';
import {skillIconSpec,type SkillIconAction} from './skillIconModel.ts';
import type {GearId} from '../game/equipment.ts';

// Original vector emblems, drawn on a 24×24 coordinate system. They are presentation only.
export const ART_PATHS={
 splash:'M12 2C9 8 4 12 4 16a8 6 0 0 0 16 0c0-4-5-8-8-14Z M7 16q3 3 6 0',
 tide:'M2 18Q6 8 12 11T22 6Q21 16 14 18T2 18Z M3 21q5-3 9 0t9-1 M8 6l3-3 3 3',
 ripple:'M12 5a7 4 0 1 0 0 8 7 4 0 1 0 0-8Z M3 12q-4 6 9 8 13-2 9-8 M12 7v4',
 sprout:'M12 21V10M12 14Q2 14 3 5q9-1 9 9M12 10q0-8 9-8 0 9-9 8Z',
 roots:'M12 2v12m0-5-6-5m6 4 6-5M12 12 3 20m9-7 9 7M7 16v5m10-5v5m-5-7v8',
 thorn:'M3 22Q5 9 21 2M8 13 3 8l7 2M14 7l-1-5 5 3M12 10l7 2-5 3M5 18l7 1-4 3',
 flare:'M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z',
 firestorm:'M12 3q7 3 8 9c2 7-5 10-11 8-7-2-8-11-2-14-1 5 3 6 4 3 1-2-1-4 1-6Z M14 12q4 5-2 7-4-2-1-5',
 seal:'M12 2 22 12 12 22 2 12Z M12 6l6 6-6 6-6-6Z M12 9v6m-3-3h6',
 burst:'M12 2l2 6 6-3-3 6 5 2-6 2 2 6-6-4-5 5 1-7-6-1 6-3-3-6 6 3Z',
 beam:'M3 17 8 7l4 3 9-7-5 10 5 3-10 1-4 5Z M9 13l7-6',
 shards:'M3 19 7 6l5 10-5 5Z M12 13 16 2l5 10-4 5Z M14 20l4-3 3 5Z',
 ram:'M3 19Q9 20 14 10l2-7 4 5q4 9-5 13H3Z M4 12h7M2 15h6',
 quake:'M2 20h20M3 18l4-12 5 7 5-10 5 15M12 13l-2 4 3 3',
 plate:'M3 5 12 2l9 3v9l-9 8-9-8Z M3 5l9 5 9-5M12 10v12M6 11l3 2m6 0 3-2',
 mirror:'M12 2 21 8v8l-9 6-9-6V8Z M7 15l8-8m-3 11 6-6M12 2v3',
 arc:'M2 18Q4 3 15 4l-3 5 9-1-7 13 1-8-6 2 3-7Q5 8 2 18Z',
 storm:'M2 8q3-5 8-2 4-6 10-1l2 5H2Z M12 10l-5 6h5l-2 6 9-10h-6l2-2',
 cyclone:'M21 6C9-2 0 8 6 13c4 4 14 1 12-4-2-3-7 0-5 3M3 18c6 3 11 3 17-2M8 22h7',
 slash:'M3 20Q5 9 21 3l-8 9 4-1-8 9Z M2 13l5-6',
 frostbite:'M3 5l6 8-2 8 6-8 2 7 6-15-6 4-3-5-3 5Z',
 blizzard:'M12 2v20M3 7l18 10M3 17 21 7M8 4l4 4 4-4m-8 16 4-4 4 4M2 12h3m14 0h3',
 volcano:'M2 21h20l-6-12-4 3-4-3Z M12 1l-2 5m5-5 2 5m-9-3-4 2M10 13l3 4-2 4',
 crown:'M2 7l5 5 5-10 5 10 5-5-3 12H5Z M5 22h14 M12 13v3',
 shell:'M2 15q2-12 10-12t10 12l-4 6H6Z M2 15h20M12 3l-5 7 5 5 5-5Z M7 10l-3 5m13-5 3 5',
 feathered:'M3 21 20 3Q8 2 5 15l4-1-1 4 4-2 1-4 3 1 4-10M4 20l7-7',
 eclipse:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M17 4a7 7 0 0 0 0 16M2 12h2m16 0h2',
 spear:'M12 2 16 9l-4 5-4-5Z M12 14v8M3 5l5 4m13-4-5 4 M9 18h6',
 anvil:'M2 8h20l-3 4-6 2v4l4 3H7l4-3v-4L4 12Z M12 2v3m-6-3 2 3m10-3-2 3',
 vortex:'M21 12c0 9-17 11-18 0C2 4 15 0 19 7c4 7-9 13-12 6-2-4 6-7 8-3 1 2-2 4-4 2',
 chain:'M10 9 6 5 2 9l4 4 4-4Zm4 6 4 4 4-4-4-4-4 4ZM8 16l8-8',
 droplet:'M12 2Q4 13 4 17a8 6 0 0 0 16 0Q20 13 12 2Z M8 17q0 3 4 3',
 heart:'M12 21 3 12Q-1 3 7 3q4 0 5 4 2-4 6-4 8 0 3 9Z M7 12h10m-5-5v10',
 crack:'M12 2l8 5v10l-8 5-8-5V7Z M14 3l-4 7 5 3-6 8',
 shield:'M12 2 21 6v7q-1 5-9 9-8-4-9-9V6Z M8 12l3 3 5-6',
 charge:'M7 3h10v3h3v15H4V6h3Z M13 7l-5 6h5l-2 5 6-8h-5Z',
 cleanse:'M12 3 15 9 21 12l-6 3-3 6-3-6-6-3 6-3Z M3 3l3 3m12 12 3 3',
};
export type ArtGlyph=keyof typeof ART_PATHS;
type Quartet=readonly [ArtGlyph,ArtGlyph,ArtGlyph,ArtGlyph];
// skill, heavy, ward, passive; selected by the actual names and behavior in tactics.ts.
export const BEAST_SKILL_ART={
 reedserpent:['ripple','storm','cleanse','feathered'],
 ashowl:['ripple','storm','cleanse','feathered'],
 auroraowl:['ripple','storm','cleanse','feathered'],
 mistowl:['ripple','storm','cleanse','feathered'],
 sunjackal:['slash','firestorm','flare','burst'],
 stormlynx:['slash','firestorm','flare','burst'],
 runelynx:['slash','firestorm','flare','burst'],
 amberlynx:['slash','firestorm','flare','burst'],
 mossstag:['shards','quake','shield','charge'],
 frostgolem:['shards','quake','shield','charge'],
 stargolem:['shards','quake','shield','charge'],
 dawnstag:['crown','roots','heart','sprout'],
 veilram:['roots','sprout','thorn','heart'],glintnewt:['shards','mirror','ripple','cleanse'],chimeowl:['arc','storm','charge','feathered'],faultmole:['slash','quake','plate','mirror'],
 aqua:['splash','tide','ripple','heart'], moss:['sprout','roots','thorn','sprout'], ember:['slash','firestorm','flare','flare'],
 wisp:['seal','burst','chain','chain'], sentinel:['beam','shards','plate','mirror'], spark:['arc','storm','charge','burst'],
 stone:['ram','quake','plate','shell'], gale:['slash','cyclone','ripple','feathered'], fern:['thorn','roots','sprout','roots'],
 moon:['slash','ripple','eclipse','heart'], obsidian:['shards','quake','plate','mirror'], storm:['arc','storm','cyclone','charge'],
 frost:['frostbite','quake','blizzard','frostbite'], glacier:['feathered','blizzard','plate','feathered'], cinder:['splash','volcano','firestorm','droplet'],
 basalt:['ram','quake','shell','plate'], thorn:['thorn','ram','crown','heart'], ray:['arc','crack','storm','charge'],
 tide:['shell','tide','plate','ripple'], phoenix:['flare','feathered','firestorm','cleanse'], quartz:['ram','crack','plate','mirror'],
 harpy:['slash','cyclone','feathered','droplet'], scarab:['ram','arc','shell','charge'], leviathan:['vortex','tide','eclipse','heart'],
 eclipse:['slash','eclipse','mirror','seal'], iron:['ram','anvil','plate','crack'], aether:['spear','crack','crown','seal'],
} as const satisfies Record<BeastId,Quartet>;

export type ArtMark='heal'|'guard'|'burn'|'bleed'|'weak'|'vulnerable'|'freeze'|'pierce'|'drain'|'power'|'strike'|'energy'|'control'|'switch'|'survive'|'core';
export function skillArtwork(beastId:string,action:SkillIconAction,weapon?:GearId){
 const base=skillIconSpec(beastId,action,weapon);
 const id=beastId as BeastId;
 const row=Object.hasOwn(BEAST_SKILL_ART,id)?BEAST_SKILL_ART[id]:undefined;
 const move=row&&(action==='skill'||action==='heavy'||action==='ward')?MOVES[id][action]:undefined;
 let art:ArtGlyph|undefined=row?(action==='skill'?row[0]:action==='heavy'?row[1]:action==='ward'?row[2]:action==='passive'?row[3]:undefined):undefined;
 if(action==='ward'&&move&&!move.shield){
  art=move.counter?'slash':move.cleanse?'cleanse':move.rage?'flare':move.haste?'cyclone':move.slow?'blizzard':move.drain?'charge':move.heal||move.effect==='regen'?'heart':move.execute?'slash':move.effect==='burn'?'firestorm':art;
 }
 const mark:ArtMark|undefined=move?(move.pierce?'pierce':move.drain?'drain':move.effect==='regen'?'heal':move.effect??(move.heal||move.cleanse?'heal':move.shield||move.guard?'guard':move.haste||move.slow?'control':move.rage||move.counter||move.execute||move.exploit?'power':action==='heavy'?'power':'strike')):undefined;
 return {...base,art,mark,role:action,affinity:base.motif};
}
