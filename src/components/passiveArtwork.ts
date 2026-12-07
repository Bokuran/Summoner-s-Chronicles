import {ART_PATHS} from './skillArtwork.ts';
import type {BeastId} from '../game/battle.ts';

// Passive emblems are grouped by their trigger and reward, independent of the beast portrait.
const emblems={
 burn:'M12 2q6 5 5 10l3-3q4 10-5 13C4 25 0 15 6 8l1 5q5-4 5-11Z M9 18l3-5 3 5-3 3z',
 slow:'M3 3h18M3 21h18M6 3v4l6 5-6 5v4m12-18v4l-6 5 6 5v4M9 18l3-2 3 2',
 weaken:'M3 5h18M5 10l7 7 7-7m-11 0 4 4 4-4M2 19h5m10 0h5',
 exposed:'M12 2 21 5v7c0 5-4 8-9 10-5-2-9-5-9-10V5zM13 3l-5 8 7 2-4 8',
 shieldCharge:'M12 2 3 6v7l3 5m6 4c5-2 9-5 9-10V6l-5-2m-4 2-5 8h5l-1 6 6-10h-5z',
 revive:'M12 2v5m0 12v3M2 12h5m10 0h5M8 9l4-3 4 3v6l-4 3-4-3zM10 12h4m-2-2v4',
 guard:ART_PATHS.shield,
 heal:ART_PATHS.heart,
 regen:ART_PATHS.sprout,
 cleanse:ART_PATHS.cleanse,
 reflect:ART_PATHS.mirror,
 charge:ART_PATHS.charge,
 power:ART_PATHS.flare,
 combo:ART_PATHS.chain,
 drain:'M5 3h10v3h3v7h-5v7H5zm3 6h7M13 20l5-5v4h4l-5 4',
 freeze:ART_PATHS.blizzard,
 haste:ART_PATHS.cyclone,
 leech:'M6 4Q2 11 2 15a5 5 0 0 0 10 0Q12 11 6 4ZM14 3l7 5-7 5m0-5h7m-4 9v5m-2-2.5h4',
 bleed:ART_PATHS.droplet,
 endure:ART_PATHS.shell,
 eclipse:ART_PATHS.eclipse,
 bossCore:ART_PATHS.vortex,
} as const;
type PassiveEmblem=keyof typeof emblems;
const beasts={
 sunjackal:'burn',reedserpent:'slow',mossstag:'shieldCharge',stormlynx:'exposed',frostgolem:'shieldCharge',ashowl:'burn',
 runelynx:'weaken',auroraowl:'exposed',mistowl:'slow',amberlynx:'burn',stargolem:'shieldCharge',dawnstag:'revive',
 veilram:'heal',glintnewt:'cleanse',chimeowl:'charge',faultmole:'weaken',aqua:'heal',moss:'regen',ember:'power',wisp:'combo',
 sentinel:'reflect',spark:'combo',stone:'power',gale:'charge',fern:'weaken',moon:'leech',obsidian:'reflect',storm:'drain',
 frost:'freeze',glacier:'haste',cinder:'burn',thorn:'leech',ray:'charge',tide:'regen',phoenix:'cleanse',quartz:'power',
 harpy:'bleed',scarab:'charge',eclipse:'eclipse',aether:'cleanse',iron:'power',leviathan:'heal',basalt:'endure',
} as const satisfies Record<BeastId,PassiveEmblem>;
const trials:Readonly<Record<string,PassiveEmblem>>={
 thornwarden:'guard','echo-prism-warden':'guard','echo-canal-warden':'heal','echo-belfry-warden':'charge','echo-strata-warden':'exposed',
 'echo-cordis':'shieldCharge','echo-garden-warden':'heal','echo-mirror-warden':'exposed','echo-resonator-warden':'charge',
 'echo-silent-warden':'guard','echo-noctyl':'eclipse','star-root':'heal','star-tide':'guard','star-storm':'charge',
 'star-crystal':'guard','star-eclipse':'exposed','star-flame':'charge','star-iron':'exposed','star-depth':'heal','star-dawn':'heal',
 'star-crown':'bossCore','elite-grove':'exposed','elite-ridge':'guard',
};

export function passiveArtwork(beast:string,trial?:string){
 const kind=(trial&&trials[trial])||(Object.hasOwn(beasts,beast)?beasts[beast as BeastId]:'power');
 return {kind,path:emblems[kind]};
}
