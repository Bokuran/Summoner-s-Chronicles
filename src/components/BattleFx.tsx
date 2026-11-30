import type { VisualPhase } from '../game/battle';
// A phase describes real engine results. No game rules, timers, damage or random numbers here.
const colors={water:'#8adffb',nature:'#b0ed91',fire:'#ff9461',lightning:'#f9dc64',earth:'#e2b185',air:'#d9efff'};
export const phaseMs=(p:VisualPhase)=>p.action==='switch'?420:p.action==='skip'?500:760;
export function FighterFx({phase,side}:{phase:VisualPhase;side:'ally'|'enemy'}){
 const actor=phase.side===side,delta=side==='ally'?phase.allyDelta:phase.enemyDelta,shield=side==='ally'?phase.allyShieldDelta:phase.enemyShieldDelta;
 const struck=delta<0||shield<0,cast=actor&&phase.action!=='skip'&&phase.action!=='switch';
 return <div className={`fighter-fx fx-${phase.element} ${actor?'fx-actor':''}`} style={{color:colors[phase.element]}} aria-hidden="true">
 {cast&&<span className={`fx-cast ${phase.action==='guard'||!phase.attack?'fx-guard':phase.action==='attack'||phase.action==='weapon'?'fx-melee':'fx-magic'}`}/>}
 {struck&&<span className={`fx-impact ${phase.action==='attack'||phase.action==='weapon'?'fx-slash':''}`}><i/><i/><i/><i/><i/><i/></span>}
 {shield>0&&<span className="fx-barrier"/>}
 {delta!==0&&<strong className={`fx-number ${delta>0?'fx-heal':'fx-damage'}`}>{delta>0?'+':'−'}{Math.abs(delta)} HP</strong>}
 {shield!==0&&<strong className="fx-shield-number">{shield>0?'+':'−'}{Math.abs(shield)} щит</strong>}
 </div>;
}
export function PhaseBanner({phase}:{phase:VisualPhase}){return <><div className="phase-banner" role="status"><b>{phase.title}</b>{phase.passives.length>0&&<span>✦ {phase.passives.join(' · ')}</span>}</div>{phase.attack&&phase.action!=='attack'&&phase.action!=='weapon'&&<div className={`phase-track from-${phase.side} fx-${phase.element}`} style={{color:colors[phase.element]}} aria-hidden="true"><i/></div>}</>}
