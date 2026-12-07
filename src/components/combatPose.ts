export type CombatPose='idle'|'melee'|'cast'|'hurt'|'defeat';
export type CombatFrame=Readonly<{url:string;pose:CombatPose}>;
const lynx={
 idle:{url:new URL('../assets/combat-frames/stormlynx/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/stormlynx/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/stormlynx/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/stormlynx/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const aqua={
 idle:{url:new URL('../assets/combat-frames/aqua/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/aqua/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/aqua/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/aqua/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const moss={
 idle:{url:new URL('../assets/combat-frames/moss/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/moss/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/moss/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/moss/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const ember={
 idle:{url:new URL('../assets/combat-frames/ember/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/ember/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/ember/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/ember/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const spark={
 idle:{url:new URL('../assets/combat-frames/spark/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/spark/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/spark/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/spark/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const wisp={
 idle:{url:new URL('../assets/combat-frames/wisp/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/wisp/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/wisp/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/wisp/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const sentinel={
 idle:{url:new URL('../assets/combat-frames/sentinel/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/sentinel/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/sentinel/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/sentinel/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const stone={
 idle:{url:new URL('../assets/combat-frames/stone/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/stone/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/stone/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/stone/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const gale={
 idle:{url:new URL('../assets/combat-frames/gale/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/gale/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/gale/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/gale/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const fern={
 idle:{url:new URL('../assets/combat-frames/fern/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/fern/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/fern/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/fern/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const moon={
 idle:{url:new URL('../assets/combat-frames/moon/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/moon/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/moon/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/moon/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const obsidian={
 idle:{url:new URL('../assets/combat-frames/obsidian/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/obsidian/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/obsidian/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/obsidian/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const storm={
 idle:{url:new URL('../assets/combat-frames/storm/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/storm/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/storm/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/storm/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const frost={
 idle:{url:new URL('../assets/combat-frames/frost/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/frost/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/frost/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/frost/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const glacier={
 idle:{url:new URL('../assets/combat-frames/glacier/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/glacier/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/glacier/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/glacier/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const cinder={
 idle:{url:new URL('../assets/combat-frames/cinder/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/cinder/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/cinder/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/cinder/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const basalt={
 idle:{url:new URL('../assets/combat-frames/basalt/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/basalt/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/basalt/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/basalt/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const thorn={
 idle:{url:new URL('../assets/combat-frames/thorn/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/thorn/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/thorn/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/thorn/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const ray={
 idle:{url:new URL('../assets/combat-frames/ray/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/ray/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/ray/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/ray/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const tide={
 idle:{url:new URL('../assets/combat-frames/tide/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/tide/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/tide/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/tide/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const phoenix={
 idle:{url:new URL('../assets/combat-frames/phoenix/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/phoenix/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/phoenix/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/phoenix/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const quartz={
 idle:{url:new URL('../assets/combat-frames/quartz/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/quartz/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/quartz/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/quartz/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const harpy={
 idle:{url:new URL('../assets/combat-frames/harpy/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/harpy/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/harpy/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/harpy/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const scarab={
 idle:{url:new URL('../assets/combat-frames/scarab/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/scarab/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/scarab/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/scarab/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const leviathan={
 idle:{url:new URL('../assets/combat-frames/leviathan/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/leviathan/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/leviathan/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/leviathan/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const eclipse={
 idle:{url:new URL('../assets/combat-frames/eclipse/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/eclipse/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/eclipse/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/eclipse/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const iron={
 idle:{url:new URL('../assets/combat-frames/iron/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/iron/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/iron/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/iron/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const aether={
 idle:{url:new URL('../assets/combat-frames/aether/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/aether/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/aether/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/aether/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const veilram={
 idle:{url:new URL('../assets/combat-frames/veilram/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/veilram/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/veilram/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/veilram/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const glintnewt={
 idle:{url:new URL('../assets/combat-frames/glintnewt/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/glintnewt/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/glintnewt/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/glintnewt/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const chimeowl={
 idle:{url:new URL('../assets/combat-frames/chimeowl/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/chimeowl/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/chimeowl/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/chimeowl/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const faultmole={
 idle:{url:new URL('../assets/combat-frames/faultmole/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/faultmole/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/faultmole/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/faultmole/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const dawnstag={
 idle:{url:new URL('../assets/combat-frames/dawnstag/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/dawnstag/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/dawnstag/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/dawnstag/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const amberlynx={
 idle:{url:new URL('../assets/combat-frames/amberlynx/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/amberlynx/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/amberlynx/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/amberlynx/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const stargolem={
 idle:{url:new URL('../assets/combat-frames/stargolem/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/stargolem/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/stargolem/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/stargolem/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const mistowl={
 idle:{url:new URL('../assets/combat-frames/mistowl/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/mistowl/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/mistowl/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/mistowl/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const sunjackal={
 idle:{url:new URL('../assets/combat-frames/sunjackal/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/sunjackal/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/sunjackal/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/sunjackal/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const reedserpent={
 idle:{url:new URL('../assets/combat-frames/reedserpent/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/reedserpent/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/reedserpent/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/reedserpent/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const mossstag={
 idle:{url:new URL('../assets/combat-frames/mossstag/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/mossstag/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/mossstag/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/mossstag/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const frostgolem={
 idle:{url:new URL('../assets/combat-frames/frostgolem/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/frostgolem/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/frostgolem/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/frostgolem/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const ashowl={
 idle:{url:new URL('../assets/combat-frames/ashowl/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/ashowl/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/ashowl/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/ashowl/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const runelynx={
 idle:{url:new URL('../assets/combat-frames/runelynx/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/runelynx/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/runelynx/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/runelynx/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
const auroraowl={
 idle:{url:new URL('../assets/combat-frames/auroraowl/idle.webp',import.meta.url).href,pose:'idle'},
 melee:{url:new URL('../assets/combat-frames/auroraowl/melee.webp',import.meta.url).href,pose:'melee'},
 cast:{url:new URL('../assets/combat-frames/auroraowl/cast.webp',import.meta.url).href,pose:'cast'},
 hurt:{url:new URL('../assets/combat-frames/auroraowl/hurt.webp',import.meta.url).href,pose:'hurt'},
} as const satisfies Record<Exclude<CombatPose,'defeat'>,CombatFrame>;
export type CombatPack=Readonly<Partial<Record<CombatPose,CombatFrame>>>;
const packs:Readonly<Record<string,CombatPack>>=Object.freeze({stormlynx:Object.freeze(lynx),aqua:Object.freeze(aqua),moss:Object.freeze(moss),ember:Object.freeze(ember),spark:Object.freeze(spark),wisp:Object.freeze(wisp),sentinel:Object.freeze(sentinel),stone:Object.freeze(stone),gale:Object.freeze(gale),fern:Object.freeze(fern),moon:Object.freeze(moon),obsidian:Object.freeze(obsidian),storm:Object.freeze(storm),frost:Object.freeze(frost),glacier:Object.freeze(glacier),cinder:Object.freeze(cinder),basalt:Object.freeze(basalt),thorn:Object.freeze(thorn),ray:Object.freeze(ray),tide:Object.freeze(tide),phoenix:Object.freeze(phoenix),quartz:Object.freeze(quartz),harpy:Object.freeze(harpy),scarab:Object.freeze(scarab),leviathan:Object.freeze(leviathan),eclipse:Object.freeze(eclipse),iron:Object.freeze(iron),aether:Object.freeze(aether),veilram:Object.freeze(veilram),glintnewt:Object.freeze(glintnewt),chimeowl:Object.freeze(chimeowl),faultmole:Object.freeze(faultmole),dawnstag:Object.freeze(dawnstag),amberlynx:Object.freeze(amberlynx),stargolem:Object.freeze(stargolem),mistowl:Object.freeze(mistowl),sunjackal:Object.freeze(sunjackal),reedserpent:Object.freeze(reedserpent),mossstag:Object.freeze(mossstag),frostgolem:Object.freeze(frostgolem),ashowl:Object.freeze(ashowl),runelynx:Object.freeze(runelynx),auroraowl:Object.freeze(auroraowl)});
export function combatPack(id:string,trial?:string):CombatPack|undefined{return !trial&&Object.hasOwn(packs,id)?packs[id]:undefined;}
// Alpha > 32, left 2.5th percentile of the normalized 600px sprite.
const contacts:Readonly<Record<string,{idle:number;melee:number}>>=Object.freeze({
 stormlynx:{idle:166/600,melee:207/600},
 aqua:{idle:0.22833333,melee:0.37666667},
 moss:{idle:0.25166667,melee:0.37500000},
 ember:{idle:0.28166667,melee:0.34666667},
 spark:{idle:0.32000000,melee:0.38333333},
 wisp:{idle:0.21500000,melee:0.23166667},
 sentinel:{idle:0.24000000,melee:0.38833333},
 stone:{idle:0.30166667,melee:0.38333333},
 gale:{idle:0.29333333,melee:0.36500000},
 fern:{idle:0.24000000,melee:0.36166667},
 moon:{idle:0.28000000,melee:0.35333333},
 obsidian:{idle:0.25833333,melee:0.40666667},
 storm:{idle:0.29666667,melee:0.33333333},
 frost:{idle:0.23166667,melee:0.38000000},
 glacier:{idle:0.29833333,melee:0.34666667},
 cinder:{idle:0.31166667,melee:0.37833333},
 basalt:{idle:0.25833333,melee:0.36833333},
 thorn:{idle:0.19000000,melee:0.33500000},
 ray:{idle:0.36666667,melee:0.36000000},
 tide:{idle:0.31500000,melee:0.38000000},
 phoenix:{idle:0.27000000,melee:0.38166667},
 quartz:{idle:0.31333333333333335,melee:0.4},
 harpy:{idle:0.37833333333333335,melee:0.31833333333333336},
 scarab:{idle:0.34,melee:0.42},
 leviathan:{idle:0.25833333333333336,melee:0.38166666666666665},
 eclipse:{idle:0.3283333333333333,melee:0.3516666666666667},
 iron:{idle:0.26166666666666666,melee:0.3983333333333333},
 aether:{idle:0.31333333333333335,melee:0.35333333333333333},
 veilram:{idle:0.285,melee:0.38666666666666666},
 glintnewt:{idle:0.36333333333333334,melee:0.405},
 chimeowl:{idle:0.38666666666666666,melee:0.37333333333333335},
 faultmole:{idle:0.2866666666666667,melee:0.39166666666666666},
 dawnstag:{idle:0.27,melee:0.4083333333333333},
 amberlynx:{idle:0.315,melee:0.38666666666666666},
 stargolem:{idle:0.25833333333333336,melee:0.405},
 mistowl:{idle:0.38666666666666666,melee:0.37333333333333335},
 sunjackal:{idle:0.2816666666666667,melee:0.38333333333333336},
 reedserpent:{idle:0.3933333333333333,melee:0.3466666666666667},
 mossstag:{idle:0.24,melee:0.4033333333333333},
 frostgolem:{idle:0.26666666666666666,melee:0.38666666666666666},
 ashowl:{idle:0.3883333333333333,melee:0.355},
 runelynx:{idle:0.24833333333333332,melee:0.37666666666666665},
 auroraowl:{idle:0.4,melee:0.3616666666666667},
});
export function poseContactFractions(id:string,trial?:string):{idle:number;melee:number}|undefined{return combatPack(id,trial)?contacts[id]:undefined;}
export function frameForPose(pack:CombatPack|undefined,pose:CombatPose):CombatFrame|undefined{return pack?.[pose]??(pose==='defeat'?pack?.hurt:undefined)??pack?.idle;}
// Derive from the existing presentation state: never infer a combat event from an image.
export function combatPoseFor(motion:string):CombatPose{
 switch(motion){case 'motion-lunge':return 'melee';case 'motion-cast':case 'motion-guard':return 'cast';case 'motion-hit':return 'hurt';case 'motion-defeat':return 'defeat';default:return 'idle';}
}
export function poseHoldMs(pose:CombatPose,phaseDuration:number):number|undefined{
 if(pose==='melee')return Math.round(Math.max(0,phaseDuration)*.65);
 if(pose==='cast')return Math.round(Math.max(0,phaseDuration)*.80);
 if(pose==='hurt')return Math.min(280,Math.round(Math.max(0,phaseDuration)*.40));
 return undefined;
}

// The existing impact clock commits HP/VFX at contact (50% of a melee phase).
// Keep locomotion independent from the displayed drawing; do not restart the lunge.
export function visibleCombatPose(requested:CombatPose,impacted:boolean,recovered:boolean):CombatPose{
 if(recovered||(requested==='melee'&&!impacted))return 'idle';
 return requested;
}
// Start the melee hold only after the actual contact signal. Other holds retain
// their original start (cast at phase start, hurt at the damage event).
export function poseRecoveryDelayMs(pose:CombatPose,duration:number,impacted:boolean):number|undefined{
 if(pose==='melee')return impacted?Math.max(0,poseHoldMs(pose,duration)!-Math.round(Math.max(0,duration)/2)):undefined;
 return poseHoldMs(pose,duration);
}
