import type { VisualPhase } from '../game/battle.ts';

// Presentation only. Never change resolved combat or persist these values.
export const phaseMs=(p:VisualPhase)=>p.action==='switch'?420:p.action==='skip'?500:760;
export const FX_COLORS={water:'#8adffb',nature:'#b0ed91',fire:'#ff9461',lightning:'#f9dc64',earth:'#e2b185',air:'#d9efff'} as const;
export type BattleSide=VisualPhase['side'];
export function describeFx(p:VisualPhase,side:BattleSide){
 const actor=p.side===side,delta=side==='ally'?p.allyDelta:p.enemyDelta,shield=side==='ally'?p.allyShieldDelta:p.enemyShieldDelta;
 const remaining=side==='ally'?p.allyCombat.shield:p.enemyCombat.shield;
 const melee=p.action==='attack'||p.action==='weapon';
 const cast=actor&&p.action!=='skip'&&p.action!=='switch';
 const struck=delta<0||shield<0;
 return {actor,delta,shield,melee,cast,struck,broken:shield<0&&remaining===0,projectile:p.attack&&!melee&&p.action!=='skip'&&p.action!=='switch',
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
