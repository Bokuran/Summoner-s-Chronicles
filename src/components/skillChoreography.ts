import type {Action, BeastId} from '../game/battle.ts';

// Authored geometry for the three innate moves. Presentation only: the action
// still uses the original delivery, impact clock and resolved combat deltas.
export type Shape='crescent'|'spiral'|'lance'|'fan'|'wave'|'roots'|'meteor'|'pillar'|'rings'|'prism'|'storm'|'eclipse'|'feathers'|'shell'|'crown'|'runes'|'vortex'|'quake';
export type Flight='straight'|'arc'|'sine'|'dive'|'helix';
export type SkillCue=readonly [shape:Shape,flight:Flight,arms:number,reach:number,tilt:number];
export type SkillChoreography={id:string;shape:Shape;flight:Flight;arms:number;reach:number;tilt:number};
type Trio=readonly [SkillCue,SkillCue,SkillCue];
const CUES:Readonly<Record<BeastId,Trio>>={
 reedserpent:[['feathers','arc',4,1.052,.2],['rings','helix',5,1.252,-.2],['shell','helix',3,0.902,.1]],
 ashowl:[['feathers','arc',4,1.056,.2],['rings','helix',5,1.256,-.2],['shell','helix',3,0.906,.1]],
 auroraowl:[['feathers','arc',4,1.058,.2],['rings','helix',5,1.258,-.2],['shell','helix',3,0.908,.1]],
 mistowl:[['feathers','arc',4,1.05,.2],['rings','helix',5,1.25,-.2],['shell','helix',3,.9,.1]],
 sunjackal:[['crescent','dive',3,1.121,-.3],['meteor','arc',5,1.301,.25],['rings','helix',4,0.901,.2]],
 stormlynx:[['crescent','dive',3,1.124,-.3],['meteor','arc',5,1.304,.25],['rings','helix',4,0.904,.2]],
 runelynx:[['crescent','dive',3,1.127,-.3],['meteor','arc',5,1.307,.25],['rings','helix',4,0.907,.2]],
 amberlynx:[['crescent','dive',3,1.12,-.3],['meteor','arc',5,1.3,.25],['rings','helix',4,.9,.2]],
 mossstag:[['prism','straight',4,1.153,.1],['quake','dive',6,1.403,.15],['shell','helix',5,1.053,-.2]],
 frostgolem:[['prism','straight',4,1.155,.1],['quake','dive',6,1.405,.15],['shell','helix',5,1.055,-.2]],
 stargolem:[['prism','straight',4,1.15,.1],['quake','dive',6,1.4,.15],['shell','helix',5,1.05,-.2]],
 dawnstag:[['lance','arc',4,1.1,.2],['roots','helix',6,1.3,-.2],['crown','helix',6,1,.15]],
 veilram:[['roots','straight',3,1.05,.2],['fan','arc',5,1.25,-.2],['crown','helix',6,.9,.3]],
 glintnewt:[['prism','sine',3,.9,.3],['wave','straight',3,1.3,-.15],['shell','arc',3,1,.2]],
 chimeowl:[['rings','straight',3,.85,.1],['rings','helix',6,1.25,.25],['feathers','arc',5,.9,-.3]],
 faultmole:[['crescent','straight',2,.95,.45],['quake','straight',4,1.35,.2],['prism','straight',4,1,-.15]],
 aqua:[['wave','sine',2,.95,.05],['wave','arc',4,1.4,.15],['shell','sine',4,.94,-.1]],
 moss:[['fan','helix',4,.9,.4],['roots','straight',6,1.3,.15],['feathers','arc',6,1,.25]],
 ember:[['crescent','straight',2,1.1,-.4],['storm','helix',6,1.4,.2],['fan','arc',3,1,.1]],
 wisp:[['runes','straight',4,1,.1],['runes','helix',6,1.4,.35],['runes','sine',5,.85,-.2]],
 sentinel:[['lance','straight',3,1,.1],['prism','arc',6,1.35,.3],['prism','helix',6,1.03,-.2]],
 spark:[['lance','straight',2,.95,.15],['storm','dive',5,1.3,.2],['rings','helix',4,.9,.1]],
 stone:[['quake','straight',3,1.05,.1],['meteor','dive',5,1.35,.15],['shell','straight',5,1.08,-.2]],
 gale:[['crescent','sine',3,1,-.3],['vortex','helix',5,1.4,.1],['wave','sine',3,1,.25]],
 fern:[['roots','straight',4,1.12,-.2],['roots','helix',7,1.38,.35],['fan','arc',5,1.03,-.2]],
 moon:[['crescent','straight',3,1.1,.35],['crescent','arc',2,1.35,-.3],['rings','helix',3,1.02,-.35]],
 obsidian:[['prism','dive',2,1,.45],['meteor','dive',7,1.25,-.3],['eclipse','helix',4,1.04,.2]],
 storm:[['storm','straight',4,1.05,-.2],['storm','dive',7,1.45,.45],['vortex','helix',4,.95,.3]],
 frost:[['crescent','straight',4,.9,-.45],['pillar','dive',5,1.25,.2],['feathers','arc',6,.98,.15]],
 glacier:[['fan','sine',5,1.05,-.15],['vortex','helix',7,1.42,-.3],['prism','arc',5,1.12,.25]],
 cinder:[['meteor','arc',3,1.15,.2],['pillar','dive',6,1.4,-.15],['storm','helix',4,1.05,.3]],
 thorn:[['roots','straight',3,1.08,-.35],['crescent','straight',5,1.4,.2],['crown','arc',7,1.05,-.15]],
 ray:[['rings','sine',4,.98,.1],['lance','straight',5,1.4,.25],['fan','arc',4,.9,.3]],
 tide:[['wave','straight',3,1.2,-.15],['wave','dive',5,1.45,.15],['shell','helix',6,1.1,-.2]],
 phoenix:[['feathers','arc',4,1.06,.25],['feathers','dive',7,1.4,-.25],['crown','helix',5,1,.3]],
 quartz:[['prism','straight',3,1.12,-.3],['quake','straight',6,1.4,.3],['prism','helix',7,1.08,.1]],
 harpy:[['crescent','straight',3,.95,-.2],['spiral','helix',5,1.4,.3],['feathers','sine',4,1,-.3]],
 scarab:[['lance','straight',2,1.08,.25],['storm','sine',5,1.34,.1],['shell','helix',5,.98,.3]],
 leviathan:[['vortex','helix',5,1.25,-.15],['eclipse','dive',6,1.5,.25],['vortex','helix',6,1.12,-.3]],
 eclipse:[['crescent','straight',3,1.04,-.5],['eclipse','helix',5,1.45,-.2],['eclipse','arc',3,.98,.3]],
 iron:[['lance','straight',3,1.05,-.1],['quake','straight',5,1.4,-.35],['shell','straight',4,1.05,.25]],
 aether:[['lance','straight',4,1.12,.35],['runes','dive',7,1.48,-.25],['crown','helix',8,1.03,.15]],
 basalt:[['crescent','straight',3,1.15,.1],['meteor','dive',6,1.42,.4],['shell','straight',7,1.12,.15]],
};
const TRIALS:Readonly<Record<string,Trio>>={
 'elite-grove':[['storm','sine',5,1.321,.14],['storm','dive',7,1.421,.19],['rings','helix',6,1.121,.23]],
 'elite-ridge':[['prism','sine',5,1.323,.14],['quake','dive',8,1.423,.19],['shell','helix',6,1.123,.23]],
 thornwarden:[['roots','straight',5,1.24,.35],['quake','straight',7,1.46,-.2],['crown','helix',8,1.18,.25]],
 'echo-prism-warden':[['prism','straight',4,1.15,.2],['roots','helix',5,1.4,-.25],['crown','arc',6,1.12,.45]],
 'echo-canal-warden':[['lance','sine',3,1.18,-.2],['wave','helix',5,1.38,.4],['prism','helix',4,1.08,-.35]],
 'echo-belfry-warden':[['rings','straight',4,1.14,.3],['storm','dive',6,1.44,.25],['rings','helix',6,1.1,-.2]],
 'echo-strata-warden':[['quake','straight',4,1.19,-.25],['pillar','straight',6,1.43,.2],['shell','straight',6,1.12,-.3]],
 'echo-cordis':[['lance','straight',5,1.24,-.25],['rings','dive',7,1.5,.4],['runes','helix',7,1.2,.15]],
 'echo-garden-warden':[['prism','straight',3,1.16,-.35],['crown','helix',7,1.45,.35],['roots','arc',6,1.12,.1]],
 'echo-mirror-warden':[['crescent','sine',3,1.17,.3],['prism','straight',6,1.43,-.4],['lance','helix',4,1.1,.2]],
 'echo-resonator-warden':[['rings','straight',4,1.2,-.2],['quake','straight',8,1.48,.3],['runes','straight',6,1.15,-.4]],
 'echo-silent-warden':[['spiral','straight',3,1.13,-.25],['eclipse','dive',6,1.44,-.35],['eclipse','helix',5,1.1,.1]],
 'star-root':[['roots','straight',4,1.301,.12],['roots','dive',6,1.401,.18],['roots','helix',5,1.101,.22]],
 'star-tide':[['wave','straight',4,1.303,.12],['wave','dive',6,1.403,.18],['shell','helix',5,1.103,.22]],
 'star-storm':[['storm','straight',4,1.305,.12],['storm','dive',6,1.405,.18],['rings','helix',5,1.105,.22]],
 'star-crystal':[['prism','straight',4,1.307,.12],['prism','dive',6,1.407,.18],['prism','helix',5,1.107,.22]],
 'star-eclipse':[['eclipse','straight',4,1.309,.12],['eclipse','dive',6,1.409,.18],['runes','helix',5,1.109,.22]],
 'star-flame':[['spiral','straight',4,1.311,.12],['spiral','dive',6,1.411,.18],['spiral','helix',5,1.111,.22]],
 'star-iron':[['quake','straight',4,1.313,.12],['quake','dive',6,1.413,.18],['shell','helix',5,1.113,.22]],
 'star-depth':[['wave','straight',4,1.315,.12],['wave','dive',6,1.415,.18],['wave','helix',5,1.115,.22]],
 'star-dawn':[['crown','straight',4,1.317,.12],['crown','dive',6,1.417,.18],['crown','helix',5,1.117,.22]],
 'star-crown':[['spiral','helix',6,1.319,.12],['meteor','dive',7,1.419,.18],['prism','helix',5,1.119,.22]],
 'echo-noctyl':[['spiral','helix',5,1.22,.3],['eclipse','straight',8,1.52,.4],['rings','helix',7,1.2,-.45]],
};
export function skillChoreography(id:string,action:Action|'switch'|'skip',trial?:string):SkillChoreography|undefined{
 const index=action==='skill'?0:action==='heavy'?1:action==='ward'?2:-1;
 if(index<0)return;
 const knownTrial=trial&&Object.hasOwn(TRIALS,trial)?trial:undefined;
 const row=knownTrial?TRIALS[knownTrial]:Object.hasOwn(CUES,id)?CUES[id as BeastId]:undefined;
 if(!row)return;
 const [shape,flight,arms,reach,tilt]=row[index as 0|1|2];
 return {id:`${knownTrial??id}:${action}`,shape,flight,arms,reach,tilt};
}
export function skillFlight(a:{x:number;y:number;r:number},b:{x:number;y:number;r:number},q:number,style:Flight,tilt:number):[number,number]{
 const t=Math.max(0,Math.min(1,q)),s=Math.sin(Math.PI*t),r=Math.min(a.r,b.r),dir=b.x>=a.x?1:-1;
 const off=style==='straight'?0:style==='arc'?-s*r*.78:style==='dive'?-s*r*1.35:style==='sine'?Math.sin(t*2*Math.PI)*r*.35:Math.sin(t*4*Math.PI)*s*r*.42;
 return [a.x+(b.x-a.x)*t+dir*s*r*tilt*.18,a.y+(b.y-a.y)*t+off];
}
