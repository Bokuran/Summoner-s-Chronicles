import type { VisualPhase } from '../game/battle';
import {describePassives} from './battleStatusModel.ts';
import {describeFx,describeSkillMotion,FX_COLORS,type BattleSide} from './battleMotion';
export {phaseMs} from './battleMotion';

// Each element has a distinct silhouette, not merely a different tint.
function ElementGlyph({element}:{element:VisualPhase['element']}){
 switch(element){
  case 'water':return <><path d="M8 58 Q20 29 44 43 T88 37 Q76 76 48 67 T8 58Z" fill="currentColor" fillOpacity=".32"/><path d="M9 49 Q25 26 45 42 T90 29 M10 65 Q26 42 46 58 T87 45"/><circle cx="25" cy="24" r="5"/><circle cx="72" cy="75" r="4"/></>;
  case 'nature':return <><path d="M50 89 Q40 52 51 18 M50 54 Q14 53 15 24 Q50 22 50 54 M49 65 Q87 64 87 30 Q55 30 49 65" fill="currentColor" fillOpacity=".28"/><path d="M18 28L48 52 M82 34L51 62"/></>;
  case 'fire':return <path d="M50 6 Q78 31 66 44 Q79 38 84 27 Q102 66 72 87 Q50 102 26 85 Q4 63 21 32 Q26 51 37 44 Q30 28 50 6Z M50 48 Q74 68 51 84 Q31 72 50 48Z" fill="currentColor" fillOpacity=".45"/>;
  case 'lightning':return <><path d="M59 6 L22 54 H47 L33 94 L81 37 H54Z" fill="currentColor" fillOpacity=".7"/><path d="M18 17L9 34 22 30 M85 66L94 78 81 87"/></>;
  case 'earth':return <><path d="M10 72L25 39 42 72Z M37 72L57 13 77 72Z M66 72L82 43 94 72Z" fill="currentColor" fillOpacity=".4"/><path d="M57 13L55 72 M25 39L28 72 M82 43L81 72 M9 80H92"/></>;
  case 'air':return <><path d="M7 39 Q39 39 48 23 Q59 5 78 18 Q92 36 68 40 M5 51H81 Q102 60 85 72 M16 63H57 Q74 70 61 85 Q48 91 41 80" strokeWidth="6"/></>;
 }
}
function Glyph({element,className}:{element:VisualPhase['element'];className:string}){return <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><ElementGlyph element={element}/></svg>}
export function FighterFx({phase,side}:{phase:VisualPhase;side:BattleSide}){
 const {actor,delta,shield,melee,cast,struck,broken,mode}=describeFx(phase,side);
 const {family,hybrid,pierced,drained}=describeSkillMotion(phase,side);
 return <div className={`fighter-fx fx-${phase.element} fx-family-${family} ${actor?'fx-actor':''}`} data-action={phase.action} style={{color:FX_COLORS[phase.element]}} aria-hidden="true">
 {cast&&<span className={`fx-cast fx-${mode}`}><Glyph element={phase.element} className="fx-glyph"/></span>}
 {cast&&family==='heavy'&&<span className="fx-heavy-ring"/>}
 {hybrid&&<span className="fx-hybrid-ring"/>}
 {pierced>0&&<svg className="fx-pierce" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="50" cy="50" r="37" strokeDasharray="8 5"/><path d="M14 73L79 22 60 54 84 54 21 86 43 57Z" fill="#fff0c2" stroke="#ffcf80"/></svg>}
 {drained>0&&<span className="fx-drain"><i>ϟ</i><i>ϟ</i><i>ϟ</i></span>}
 {struck&&<span className={`fx-impact ${melee?'fx-slash':''}`}><Glyph element={phase.element} className="fx-glyph"/>{Array.from({length:6},(_,i)=><i key={i}/>)}</span>}
 {shield>0&&<span className="fx-barrier"><svg viewBox="0 0 100 100" className="fx-shield-art" fill="none" stroke="currentColor"><path d="M50 8L86 24V52Q85 76 50 94Q15 76 14 52V24Z"/><path d="M50 19L75 31V52Q73 70 50 82Q27 70 25 52V31Z" strokeOpacity=".5"/></svg></span>}
 {broken&&<svg className="fx-break" viewBox="0 0 100 100" fill="none" stroke="#b9efff" strokeWidth="3"><path d="M47 8L22 24 16 48 42 44 31 67 47 91 M55 8L80 25 87 48 61 44 70 66 54 91"/><path d="M50 12L43 34 57 43 47 62 54 78" stroke="#fff"/></svg>}
 {delta>0&&<span className="fx-heal-ring"/>}
 {delta!==0&&<strong className={`fx-number ${delta>0?'fx-heal':'fx-damage'}`}>{delta>0?'+':'−'}{Math.abs(delta)} HP</strong>}
 {shield!==0&&<strong className="fx-shield-number">{shield>0?'+':'−'}{Math.abs(shield)} щит</strong>}
 </div>;
}
export function PhaseBanner({phase}:{phase:VisualPhase}){return <><div className="phase-banner" role="status"><b>{phase.title}</b>{(phase.skillEvents?.pierced??0)>0&&<span className="skill-event-pierce">Пробитие щита · {phase.skillEvents?.pierced} HP</span>}{(phase.skillEvents?.drained??0)>0&&<span className="skill-event-drain">Отнято энергии: {phase.skillEvents?.drained}</span>}{phase.passives.length>0&&<div className="passive-events" aria-label="Срабатывания пассивных способностей">{describePassives(phase.passives).map((event,i)=><span className="passive-event" key={i} style={{color:event.color}}><i aria-hidden="true">{event.icon}</i> {event.text}</span>)}</div>}{phase.turnEffects?.includes('freeze')&&<span className="freeze-skip">❄ Пропуск: заморозка</span>}</div>{describeFx(phase,phase.side).projectile&&<div className={`phase-track from-${phase.side} fx-${phase.element} fx-family-${describeSkillMotion(phase,phase.side).family}`} style={{color:FX_COLORS[phase.element]}} aria-hidden="true"><i><Glyph element={phase.element} className="fx-projectile-glyph"/></i></div>}</>}
