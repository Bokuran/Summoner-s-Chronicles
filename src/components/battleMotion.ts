import type { Beast, VisualPhase } from '../game/battle.ts';
import {beastMoveFx} from './beastBattleFx.ts';

// Presentation only. Never change resolved combat or persist these values.
export const phaseMs=(p:VisualPhase)=>p.action==='switch'?420:p.action==='skip'?500:!p.attack?1000:p.action==='heavy'?1800:1480;
export const impactMs=(p:VisualPhase)=>p.action==='switch'||p.action==='skip'?80:phaseMs(p)/2;
export const FX_COLORS={water:'#8adffb',nature:'#b0ed91',fire:'#ff9461',lightning:'#f9dc64',earth:'#e2b185',air:'#d9efff'} as const;
export type BattleSide=VisualPhase['side'];
function attackVisual(p:VisualPhase,actor?:Beast){
 if(p.action==='weapon')return actor?.gear?.weapon==='fang'?'silver':actor?.gear?.weapon==='hammer'?'monolith':'slash';
 if(p.action==='attack')return actor?.id==='stone'?'fist':'slash';
 if(p.action==='skill'&&actor?.id==='moon')return 'fang';
 if(p.action==='skill'&&actor?.id==='stone')return 'fist';
 if(p.action==='heavy'&&actor?.id==='moon')return 'pulse';
 if(p.action==='heavy'&&actor?.id==='stone')return 'rockfall';
 return 'elemental';
}

export function describeFx(p:VisualPhase,side:BattleSide,beast?:Beast){
 const visual=attackVisual(p,beast);
 const move=beast&&beastMoveFx(beast.id,p.action,beast.trial);
 const actor=p.side===side,delta=side==='ally'?p.allyDelta:p.enemyDelta,shield=side==='ally'?p.allyShieldDelta:p.enemyShieldDelta;
 const remaining=side==='ally'?p.allyCombat.shield:p.enemyCombat.shield;
 const melee=move?move.delivery==='contact':visual==='slash'||visual==='fang'||visual==='silver'||visual==='fist'||visual==='monolith';
 const cast=actor&&p.action!=='skip'&&p.action!=='switch';
 const struck=delta<0||shield<0;
 const travels=p.attack&&p.action!=='skip'&&p.action!=='switch';
 return {actor,delta,shield,melee,cast,struck,visual,move,broken:shield<0&&remaining===0,
  projectile:travels&&(move?move.delivery==='projectile':!melee&&visual!=='rockfall'),
  beam:travels&&move?.delivery==='beam',targeted:travels&&move?.delivery==='target',
  mode:!cast?'none':p.action==='guard'||!p.attack?'guard':melee?'melee':'magic'} as const;
}

// Presentation families distinguish ordinary, heavy and hybrid actions.
export function describeSkillMotion(p:VisualPhase,side:BattleSide){
 const actor=p.side===side, active=p.action!=='skip'&&p.action!=='switch';
 const ownDelta=p.side==='ally'?p.allyDelta:p.enemyDelta;
 const ownShield=p.side==='ally'?p.allyShieldDelta:p.enemyShieldDelta;
 const hybrid=active&&p.attack&&(ownShield>0||ownDelta>0||!!p.skillEvents?.guarded);
 return {family:!active?'none':p.action==='heavy'?'heavy':p.action==='ward'?'ward':p.action==='skill'?'skill':p.action==='weapon'?'weapon':p.action==='guard'?'guard':'basic',
  hybrid:actor&&hybrid,pierced:!actor&&active?(p.skillEvents?.pierced??0):0,drained:!actor&&active?(p.skillEvents?.drained??0):0} as const;
}

// Locomotion is a visual trait, independent from combat stats and elemental FX.
const HEAVY_BEASTS=new Set(['mossstag','frostgolem','stargolem','stone','sentinel','obsidian','glacier','quartz','tide','iron','basalt','faultmole','scarab','leviathan']);
const AIR_BEASTS=new Set(['wisp','ray','phoenix','harpy','reedserpent','ashowl','auroraowl','mistowl','chimeowl','storm','aether']);
const AGILE_BEASTS=new Set(['aqua','moss','ember','spark','gale','moon','frost','cinder','thorn','eclipse','glintnewt','veilram']);
export function motionProfile(beast:Beast){
 if(beast.trial==='echo-noctyl')return 'air';
 if(beast.trial==='echo-cordis')return 'heavy';
 return HEAVY_BEASTS.has(beast.id)?'heavy':AIR_BEASTS.has(beast.id)?'air':AGILE_BEASTS.has(beast.id)?'agile':'ground';
}

// HP is the canonical life state. Presentation transitions exist only during the
// impact phase, so loading a defeated unit cannot replay its disappearance.
export type FighterLife = 'alive' | 'dying' | 'defeated' | 'reviving';
export const LIFE_FX_MS=400;
export function fighterLife(phase:VisualPhase|undefined,side:BattleSide,hp:number,impacted:boolean):FighterLife{
 if(phase&&impacted&&phase.action!=='switch'){
  const next=side==='ally'?phase.allyHp:phase.enemyHp;
  const delta=side==='ally'?phase.allyDelta:phase.enemyDelta;
  if(hp===0&&next===0&&delta<0)return 'dying';
  if(hp>0&&next===hp&&delta>0&&next-delta===0)return 'reviving';
 }
 return hp>0?'alive':'defeated';
}

// Impact is driven by the same playback clock as displayed HP and combat audio.
// A switch can change shield totals without actually striking either fighter.
export function fighterMotion(phase:VisualPhase|undefined,side:BattleSide,beast:Beast,actingBeast:Beast,hp:number,impacted:boolean){
 const profile=motionProfile(beast);
 const force=phase?.action==='heavy'?'heavy':'normal';
 const life=fighterLife(phase,side,hp,impacted);
 if(life==='dying')return {profile,force,motion:'motion-defeat',reaction:'defeat'} as const;
 if(life==='reviving')return {profile,force,motion:'motion-revive',reaction:'none'} as const;
 if(!phase)return {profile,force,motion:hp<=0?'motion-absent':'motion-idle',reaction:'none'} as const;
 const fx=describeFx(phase,side,actingBeast);
 if(hp<=0)return {profile,force,motion:'motion-absent',reaction:'none'} as const;
 const reaction=impacted&&phase.action!=='switch'?(fx.delta<0?'hit':fx.shield<0?'block':'none'):'none';
 if(!fx.actor)return {profile,force,motion:reaction==='hit'?'motion-hit':reaction==='block'?'motion-block':'motion-ready',reaction} as const;
 if(phase.action==='switch')return {profile,force,motion:'motion-enter',reaction:'none'} as const;
 if(phase.action==='skip')return {profile,force,motion:reaction==='hit'?'motion-hit':phase.endRound?'motion-ready':'motion-skip',reaction} as const;
 return {profile,force,motion:phase.attack?(fx.melee?'motion-lunge':'motion-cast'):'motion-guard',reaction} as const;
}

// Presentation severity is not a critical-hit mechanic. Only committed HP loss
// can trigger a finisher; shield-only and periodic hits retain their own feedback.
export function impactAccent(p:VisualPhase|undefined,side:BattleSide,impacted:boolean){
 if(!p||!impacted||p.action==='switch')return 'none';
 const delta=side==='ally'?p.allyDelta:p.enemyDelta, hp=side==='ally'?p.allyHp:p.enemyHp;
 const shield=side==='ally'?p.allyShieldDelta:p.enemyShieldDelta;
 if(delta<0){
  if(hp===0)return 'finisher';
  if(p.side!==side&&p.attack&&p.action==='heavy')return 'heavy';
  return p.side===side&&p.turnEffects?.some(t=>t==='burn'||t==='bleed')?'periodic':'normal';
 }
 return shield<0?'shield':delta>0?'heal':'none';
}
