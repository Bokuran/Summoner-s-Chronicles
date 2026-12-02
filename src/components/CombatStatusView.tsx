import type { CSSProperties } from 'react';
import type { VisualPhase } from '../game/battle';
import type { CombatState } from '../game/tactics';
import {describeStatuses,statusAura} from './battleStatusModel.ts';

export function StatusChips({combat}:{combat?:CombatState}){
 return <div className="combat-effects status-chips" aria-label="Боевые эффекты">{describeStatuses(combat).map(s=><span key={s.key} data-status={s.key} style={{'--status-color':s.color} as CSSProperties} title={`${s.label}. ${s.hint}`}><i aria-hidden="true">{s.icon}</i>{s.label}</span>)}</div>;
}
// Absolute overlay; never changes the sprite's layout or the combat state.
export function StatusAura({combat,phase,side,hp}:{combat?:CombatState;phase?:VisualPhase;side:VisualPhase['side'];hp:number}){
 const effects=statusAura(combat,phase,side,hp);if(!effects.length)return null;
 return <div className="status-aura" aria-hidden="true">
  {effects.map((e,i)=><div key={e.key} className="status-accent" data-status={e.key} data-tick={e.tick} style={{'--status-color':e.color,'--status-offset':i} as CSSProperties}><i/><i/><i/></div>)}
 </div>;
}
