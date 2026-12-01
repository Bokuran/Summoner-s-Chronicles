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
 const move=beast&&beastMoveFx(beast.id,p.action);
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
