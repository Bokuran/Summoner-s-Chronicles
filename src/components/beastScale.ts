import type { BeastId } from '../game/battle.ts';

// Presentation only. Relative scale of the shared 300×240 art canvas, not HP,
// rarity, level, collision radius or interaction distance. Tune by species.
export const BEAST_SCALE:Readonly<Record<BeastId,number>>=Object.freeze({
 reedserpent:1.06,ashowl:1.06,auroraowl:1.06,mistowl:1.06,
 sunjackal:1.28,stormlynx:1.28,runelynx:1.28,amberlynx:1.28,mossstag:1.42,frostgolem:1.42,stargolem:1.42,
 dawnstag:1.32,veilram:1.26,glintnewt:1.04,chimeowl:1.06,faultmole:1.38,
 aqua:.78,moss:.84,ember:1.12,spark:.56,stone:1.42,gale:.86,
 wisp:.68,sentinel:1.50,fern:1.04,moon:1.10,obsidian:1.68,storm:1.35,
 frost:1.22,glacier:1.62,cinder:1.08,basalt:2.08,thorn:1.52,ray:1.42,
 tide:1.55,phoenix:1.68,quartz:1.78,harpy:1.42,scarab:1.28,leviathan:2.15,
 eclipse:1.72,iron:1.90,aether:2.25,
});
export const beastScale=(id:string):number=>Object.hasOwn(BEAST_SCALE,id)?BEAST_SCALE[id as BeastId]:1;
// Companions are smaller than their wild forms, preserving species proportions.
export const COMPANION_VISUAL_SCALE=.56;
export function worldBeastLayout(id:string,companion=false){
 const scale=beastScale(id)*(companion?COMPANION_VISUAL_SCALE:1);
 const width=2.65*scale,height=2.12*scale;
 const top=.12+.9*height;
 return {width,height,gemY:top+.25,labelY:top+(companion?.43:.95)};
}
// Compress the world range for readability; the largest creature fits the same
// arena slot as before. Scale the SVG, not the animated wrapper or its FX.
export const battleBeastScale=(id:string,trial?:string):number=>trial==='echo-noctyl'?.98:trial==='echo-cordis'?.83:.43+.57*Math.max(0,Math.min(1,(beastScale(id)-.56)/(2.25-.56)));
