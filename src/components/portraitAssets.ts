import type {BeastId} from '../game/battle.ts';

export const PORTRAIT_WIDTH=512;
export const PORTRAIT_HEIGHT=1024;

// Static relative URLs are rewritten by Vite, including GitHub Pages builds.
const PORTRAITS: Readonly<Partial<Record<BeastId,string>>> = Object.freeze({
 sunjackal:new URL('../assets/portraits/sunjackal.webp',import.meta.url).href,
 reedserpent:new URL('../assets/portraits/reedserpent.webp',import.meta.url).href,
 mossstag:new URL('../assets/portraits/mossstag.webp',import.meta.url).href,
 stormlynx:new URL('../assets/portraits/stormlynx.webp',import.meta.url).href,
 frostgolem:new URL('../assets/portraits/frostgolem.webp',import.meta.url).href,
 ashowl:new URL('../assets/portraits/ashowl.webp',import.meta.url).href,
 runelynx:new URL('../assets/portraits/runelynx.webp',import.meta.url).href,
 auroraowl:new URL('../assets/portraits/auroraowl.webp',import.meta.url).href,
 mistowl:new URL('../assets/portraits/mistowl.webp',import.meta.url).href,
 amberlynx:new URL('../assets/portraits/amberlynx.webp',import.meta.url).href,
 stargolem:new URL('../assets/portraits/stargolem.webp',import.meta.url).href,
 dawnstag:new URL('../assets/portraits/dawnstag.webp',import.meta.url).href,
 veilram:new URL('../assets/portraits/veilram.webp',import.meta.url).href,
 glintnewt:new URL('../assets/portraits/glintnewt.webp',import.meta.url).href,
 chimeowl:new URL('../assets/portraits/chimeowl.webp',import.meta.url).href,
 faultmole:new URL('../assets/portraits/faultmole.webp',import.meta.url).href,

 aqua:new URL('../assets/portraits/aqua.webp',import.meta.url).href,
 moss:new URL('../assets/portraits/moss.webp',import.meta.url).href,
 ember:new URL('../assets/portraits/ember.webp',import.meta.url).href,
 spark:new URL('../assets/portraits/spark.webp',import.meta.url).href,
 stone:new URL('../assets/portraits/stone.webp',import.meta.url).href,
 gale:new URL('../assets/portraits/gale.webp',import.meta.url).href,
 wisp:new URL('../assets/portraits/wisp.webp',import.meta.url).href,
 sentinel:new URL('../assets/portraits/sentinel.webp',import.meta.url).href,
 fern:new URL('../assets/portraits/fern.webp',import.meta.url).href,
 moon:new URL('../assets/portraits/moon.webp',import.meta.url).href,
 obsidian:new URL('../assets/portraits/obsidian.webp',import.meta.url).href,
 storm:new URL('../assets/portraits/storm.webp',import.meta.url).href,
 frost:new URL('../assets/portraits/frost.webp',import.meta.url).href,
 glacier:new URL('../assets/portraits/glacier.webp',import.meta.url).href,
 cinder:new URL('../assets/portraits/cinder.webp',import.meta.url).href,
 basalt:new URL('../assets/portraits/basalt.webp',import.meta.url).href,
 thorn:new URL('../assets/portraits/thorn.webp',import.meta.url).href,
 ray:new URL('../assets/portraits/ray.webp',import.meta.url).href,
 tide:new URL('../assets/portraits/tide.webp',import.meta.url).href,
 phoenix:new URL('../assets/portraits/phoenix.webp',import.meta.url).href,
 quartz:new URL('../assets/portraits/quartz.webp',import.meta.url).href,
 harpy:new URL('../assets/portraits/harpy.webp',import.meta.url).href,
 scarab:new URL('../assets/portraits/scarab.webp',import.meta.url).href,
 leviathan:new URL('../assets/portraits/leviathan.webp',import.meta.url).href,
 eclipse:new URL('../assets/portraits/eclipse.webp',import.meta.url).href,
 iron:new URL('../assets/portraits/iron.webp',import.meta.url).href,
 aether:new URL('../assets/portraits/aether.webp',import.meta.url).href,
});
// Equipment inspection always uses the shared live layered SVG, not painted-on gear.
export function cardPortrait(id:BeastId):string|undefined {
 return PORTRAITS[id];
}

// Trial identity takes precedence over the underlying combat species.
const TRIAL_PORTRAITS:Readonly<Record<string,string>>=Object.freeze({
 'elite-grove':new URL('../assets/trial-portraits/solaris.webp',import.meta.url).href,
 'elite-ridge':new URL('../assets/trial-portraits/cryoguard.webp',import.meta.url).href,
 'star-crown':new URL('../assets/trial-portraits/sideris.webp',import.meta.url).href,
 'echo-cordis':new URL('../assets/trial-portraits/cordis.webp',import.meta.url).href,
 'echo-noctyl':new URL('../assets/trial-portraits/noctyl.webp',import.meta.url).href,
});
export function encounterPortrait(id:BeastId,trial?:string):string|undefined {
 return (trial&&Object.hasOwn(TRIAL_PORTRAITS,trial)?TRIAL_PORTRAITS[trial]:undefined)||cardPortrait(id);
}
