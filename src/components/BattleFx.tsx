import {useLayoutEffect,type CSSProperties,type RefObject} from 'react';
import {PASSIVES,type Beast,type VisualPhase} from '../game/battle';
import {describePassives} from './battleStatusModel.ts';
import {describeFx,describeSkillMotion,FX_COLORS,type BattleSide} from './battleMotion';
import {battleBeastScale} from './beastScale';
import {BeastFxGlyph} from './BeastFxGlyph';
import {beastMoveFx,type FxMotif} from './beastBattleFx';
export {phaseMs} from './battleMotion';

export function useBattleGeometry(arenaRef:RefObject<HTMLDivElement>,allyId?:string,enemyId?:string){
 useLayoutEffect(()=>{
  const arena=arenaRef.current;
  if(!arena||!allyId||!enemyId)return;
  const ally=arena.querySelector<HTMLElement>('.fighter.ally .art-stage');
  const enemy=arena.querySelector<HTMLElement>('.fighter.enemy .art-stage');
  if(!ally||!enemy)return;
  const anchor=(stage:HTMLElement,id:string)=>{
   const box=stage.getBoundingClientRect();
   const scale=battleBeastScale(id);
   const art=stage.querySelector('.beast-art');
   const width=Math.min(art?.clientWidth||box.width,(art?.clientHeight||box.height)*1.25);
   return {x:box.left+box.width/2,y:box.top+box.height*(.9-.38*scale),reach:width*scale*.34};
  };
  const measure=()=>{
   const bounds=arena.getBoundingClientRect(),a=anchor(ally,allyId),b=anchor(enemy,enemyId);
   const dx=b.x-a.x,dy=b.y-a.y;
   const approach=Math.sign(dx)*Math.max(0,Math.abs(dx)-a.reach-b.reach);
   arena.style.setProperty('--ally-approach',`${approach}px`);
   arena.style.setProperty('--enemy-approach',`${-approach}px`);
   arena.style.setProperty('--ally-shot-x',`${a.x-bounds.left-arena.clientLeft}px`);
   arena.style.setProperty('--ally-shot-y',`${a.y-bounds.top-arena.clientTop}px`);
   arena.style.setProperty('--enemy-shot-x',`${b.x-bounds.left-arena.clientLeft}px`);
   arena.style.setProperty('--enemy-shot-y',`${b.y-bounds.top-arena.clientTop}px`);
   arena.style.setProperty('--shot-dx',`${dx}px`);
   arena.style.setProperty('--shot-dy',`${dy}px`);
   arena.style.setProperty('--shot-length',`${Math.hypot(dx,dy)}px`);
   arena.style.setProperty('--shot-angle',`${Math.atan2(dy,dx)}rad`);
  };
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(arena);
  observer.observe(ally);
  observer.observe(enemy);
  return ()=>observer.disconnect();
 },[arenaRef,allyId,enemyId]);
}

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
function Glyph({element,className,motif}:{element:VisualPhase['element'];className:string;motif?:FxMotif}){
 return motif?<BeastFxGlyph motif={motif} className={className}/>:<svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><ElementGlyph element={element}/></svg>;
}
function StrikeGlyph({kind}:{kind:ReturnType<typeof describeFx>['visual']}){
 return <svg className="fx-strike-glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
  {kind==='fist'||kind==='monolith'||kind==='rockfall'?<>
   <path d="M11 76 28 66 44 68 52 57 61 70 78 69 91 76 M52 57 41 80 51 83 42 95 M52 57 69 82 88 87 M52 57 33 75 16 81" strokeWidth="3"/>
   <ellipse cx="52" cy="74" rx="43" ry="13" strokeWidth="2"/>
   {kind==='monolith'&&<path d="M38 10H64L74 66 30 70Z" fill="currentColor" fillOpacity=".24" strokeWidth="2"/>}
  </>:<>
   <path d="M16 82Q75 58 77 14Q95 52 16 82Z" fill="currentColor"/>
   <path d="M13 65Q59 50 64 16Q77 43 13 65Z" fill="currentColor" opacity=".65"/>
   {kind==='fang'&&<path d="M17 38Q45 18 80 31L66 46 59 37 48 46 40 39 28 51Z M17 66Q45 83 80 70L66 55 59 65 48 56 40 63 28 52Z" strokeWidth="2" fill="currentColor" fillOpacity=".35"/>}
  </>}
 </svg>;
}

const STONES=[12,36,53,70,90];
export function FighterFx({phase,side,beast,actingBeast,layer,impacted}:{phase:VisualPhase;side:BattleSide;beast:Beast;actingBeast:Beast;layer:'body'|'arena';impacted:boolean}){
 const {actor,delta,shield,melee,cast,struck,broken,mode,visual,move,targeted}=describeFx(phase,side,actingBeast);
 const {family,hybrid,pierced,drained}=describeSkillMotion(phase,side);
 const ward=actor&&phase.action==='ward';
 const passive=Object.hasOwn(PASSIVES,beast.id)&&phase.passives.includes(`${beast.name}: ${PASSIVES[beast.id as keyof typeof PASSIVES].name}!`);
 const aura=ward||passive?beastMoveFx(beast.id,'guard'):undefined;
 const falling=targeted&&(move?.motif==='stone'||move?.motif==='ice')&&phase.action==='heavy';
 const groundImpact=falling||visual==='fist'||visual==='monolith';
 const signatureStrike=visual==='fang'||visual==='fist'||visual==='rockfall'||(melee&&!move);
 const color=move?.light??(visual==='monolith'?'#ffc476':visual==='silver'?'#a9d8ff':FX_COLORS[phase.element]);
 const body=layer==='body';
 return <div className={`fighter-fx fx-${phase.element} fx-family-${family} ${actor?'fx-actor':''}`} data-action={phase.action} data-visual={visual} data-motif={move?.motif} style={{color,'--fx-glow':move?.glow??color} as CSSProperties} aria-hidden="true">
 {body&&cast&&<span className={`fx-cast fx-${mode}`}>{phase.action==='guard'
  ?<svg viewBox="0 0 100 100" className="fx-shield-art" fill="none" stroke="currentColor" strokeWidth="4"><path d="M50 8 85 23 82 56Q77 79 50 92 23 79 18 56L15 23Z"/><path d="M36 51 46 62 65 37"/></svg>
  :<Glyph element={phase.element} motif={move?.motif} className="fx-glyph"/>}</span>}
 {body&&cast&&family==='heavy'&&<span className="fx-heavy-ring"/>}
 {!body&&!actor&&targeted&&(falling?<span className="fx-rockfall">{STONES.map(left=><i key={left} style={{left:`${left}%`}}/>)}</span>:
  <span className="fx-target-charge"><Glyph element={phase.element} motif={move?.motif} className="fx-glyph"/></span>)}
 {impacted&&(body?<>
 {hybrid&&<span className="fx-hybrid-ring"/>}
 {aura&&<span className={`fx-signature-aura ${beast.id==='stone'?'fx-stone-aura':beast.id==='moon'?'fx-moon-aura':''}`} style={{color:aura.light}}>
  {beast.id==='stone'?Array.from({length:5},(_,i)=><i key={i}/>):<BeastFxGlyph motif={aura.motif} className="fx-glyph"/>}
 </span>}
 {shield>0&&<span className="fx-barrier"><svg viewBox="0 0 100 100" className="fx-shield-art" fill="none" stroke="currentColor"><path d="M50 8L86 24V52Q85 76 50 94Q15 76 14 52V24Z"/><path d="M50 19L75 31V52Q73 70 50 82Q27 70 25 52V31Z" strokeOpacity=".5"/></svg></span>}
 {delta>0&&<span className="fx-heal-ring"/>}
 </>:<>
 {pierced>0&&<svg className="fx-pierce" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="50" cy="50" r="37" strokeDasharray="8 5"/><path d="M14 73L79 22 60 54 84 54 21 86 43 57Z" fill="#fff0c2" stroke="#ffcf80"/></svg>}
 {drained>0&&<span className="fx-drain"><i>ϟ</i><i>ϟ</i><i>ϟ</i></span>}
 {struck&&<span className={`fx-impact ${melee||falling?'fx-strike':''}`}>{signatureStrike?<StrikeGlyph kind={visual}/>:<Glyph element={phase.element} motif={move?.motif} className={melee?'fx-strike-glyph':'fx-glyph'}/>}{Array.from({length:6},(_,i)=><i key={i}/>)}</span>}
 {struck&&!actor&&groundImpact&&<span className="fx-ground-burst"/>}
 {broken&&<svg className="fx-break" viewBox="0 0 100 100" fill="none" stroke="#b9efff" strokeWidth="3"><path d="M47 8L22 24 16 48 42 44 31 67 47 91 M55 8L80 25 87 48 61 44 70 66 54 91"/><path d="M50 12L43 34 57 43 47 62 54 78" stroke="#fff"/></svg>}
 {delta!==0&&<strong className={`fx-number ${delta>0?'fx-heal':'fx-damage'}`}>{delta>0?'+':'−'}{Math.abs(delta)} HP</strong>}
 {shield!==0&&<strong className="fx-shield-number">{shield>0?'+':'−'}{Math.abs(shield)} щит</strong>}
 </>)}
 </div>;
}
export function PhaseBanner({phase,actingBeast,impacted}:{phase:VisualPhase;actingBeast:Beast;impacted:boolean}){
 const {projectile,beam,visual,move}=describeFx(phase,phase.side,actingBeast);
 return <><div className="phase-banner" role="status"><b>{phase.title}</b>{impacted&&(phase.skillEvents?.pierced??0)>0&&<span className="skill-event-pierce">Пробитие щита · {phase.skillEvents?.pierced} HP</span>}{impacted&&(phase.skillEvents?.drained??0)>0&&<span className="skill-event-drain">Отнято энергии: {phase.skillEvents?.drained}</span>}{impacted&&phase.passives.length>0&&<div className="passive-events" aria-label="Срабатывания пассивных способностей">{describePassives(phase.passives).map((event,i)=><span className="passive-event" key={i} style={{color:event.color}}><i aria-hidden="true">{event.icon}</i> {event.text}</span>)}</div>}{phase.turnEffects?.includes('freeze')&&<span className="freeze-skip">❄ Пропуск: заморозка</span>}</div>
 {(projectile||beam)&&<div className={`phase-track from-${phase.side} fx-${phase.element} fx-family-${describeSkillMotion(phase,phase.side).family}`} data-visual={visual} data-motif={move?.motif} style={{color:move?.light??FX_COLORS[phase.element],'--fx-glow':move?.glow??'currentColor'} as CSSProperties} aria-hidden="true">
  {beam?<span className="fx-beam"/>:<i><Glyph element={phase.element} motif={move?.motif} className="fx-projectile-glyph"/></i>}
 </div>}
 </>;
}
