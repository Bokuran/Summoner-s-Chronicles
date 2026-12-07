import {useLayoutEffect,type CSSProperties,type RefObject} from 'react';
import {beastPassive,type Beast,type VisualPhase} from '../game/battle';
import {describePassives} from './battleStatusModel.ts';
import {describeFx,describeSkillMotion,impactAccent,FX_COLORS,type BattleSide} from './battleMotion';
import {battleBeastScale} from './beastScale';
import {poseContactFractions} from './combatPose.ts';
import {battleStageGeometry,contactReach,meleeRoute} from './battleStage.ts';
import {ARENA_FLOORS,battleFormation,paintedFrame} from './arenaComposition.ts';
import type {ArenaScene} from './battleArenaRegistry.ts';
import {BeastFxGlyph} from './BeastFxGlyph';
import {beastMoveFx,type FxMotif} from './beastBattleFx';
import {fxTexture,impactPresentation,FX_PARTICLES,FX_PATHS,type FxTexture} from './elementalFx';
export {phaseMs} from './battleMotion';

// Cache BOTH ally/enemy routes before any animation begins. Shared, phase-mutated
// travel variables could be sampled by a new CSS animation while still describing
// the previous ally, especially when confirming the round with slot two selected.
export function useBattleGeometry(arenaRef:RefObject<HTMLDivElement>,allyId?:string,enemyId?:string,enemyTrial?:string,duoRoster?:string){
 const roster=duoRoster??allyId;
 useLayoutEffect(()=>{
  const arena=arenaRef.current;
  if(!arena||!roster||!enemyId)return;
  const allyStages=Array.from(arena.querySelectorAll<HTMLElement>('.fighter.ally .art-stage'));
  const enemy=arena.querySelector<HTMLElement>('.fighter.enemy .art-stage');
  if(!allyStages.length||!enemy)return;
  const anchor=(stage:HTMLElement,id:string,trial?:string)=>{
   const box=stage.getBoundingClientRect();
   const scale=battleBeastScale(id,trial);
   const g=battleStageGeometry(stage.clientWidth,stage.clientHeight,scale,id,trial);
   for(const [name,value] of Object.entries({'--art-width':g.artWidth,'--art-height':g.artHeight,'--ground-y':g.ground,'--body-width':g.bodyWidth,'--body-height':g.bodyHeight,'--body-center':g.center,'--shield-diameter':g.diameter,'--shield-center':g.shieldCenter,'--hp-anchor':g.hpTop}))stage.style.setProperty(name,`${value}px`);
   const painted=stage.closest<HTMLElement>('.fighter')?.dataset.combatPack==='true'?poseContactFractions(id,trial):undefined;
   const legacyReach=contactReach(g.bodyWidth,id,trial);
   return {x:box.left+box.width/2,y:box.top+g.center,floor:box.top+g.ground,reach:painted?g.bodyWidth*painted.idle:legacyReach,attackReach:painted?g.bodyWidth*painted.melee:legacyReach};
  };
  const measure=()=>{
   const bounds=arena.getBoundingClientRect();
   const screen=arena.closest<HTMLElement>('.battle-screen');
   if(screen){
    const frame=screen.getBoundingClientRect();
    const scene=screen.dataset.arenaScene;
    const screenRect={width:screen.clientWidth,height:screen.clientHeight,top:frame.top+screen.clientTop};
    const arenaRect={width:arena.clientWidth,height:arena.clientHeight,top:bounds.top+arena.clientTop};
    screen.style.setProperty('--painted-art-height',`${paintedFrame(screenRect,arenaRect).height}px`);
    const slots=battleFormation(scene&&Object.hasOwn(ARENA_FLOORS,scene)?scene as ArenaScene:'clearing',screenRect,arenaRect,allyStages.length===2);
    [...allyStages,enemy].forEach((stage,index)=>{
     const fighter=stage.closest<HTMLElement>('.fighter'),slot=slots[index];if(!fighter||!slot)return;
     for(const [name,value] of Object.entries({'--formation-left':slot.left,'--formation-width':slot.width,'--formation-height':slot.height}))fighter.style.setProperty(name,`${value}px`);
    });
   }
   const allies=allyStages.map(stage=>{const f=stage.closest<HTMLElement>('.fighter');return anchor(stage,f?.dataset.beast??roster.split(',')[0],f?.dataset.trial);});
   const enemyAnchor=anchor(enemy,enemyId,enemyTrial);
   allies.forEach((ally,index)=>{
    const partner=allies.find((_,i)=>i!==index);
    const forward=meleeRoute({...ally,reach:ally.attackReach},enemyAnchor,partner,arena.clientHeight),back=meleeRoute({...enemyAnchor,reach:enemyAnchor.attackReach},ally,partner,arena.clientHeight);
    const dx=enemyAnchor.x-ally.x,dy=enemyAnchor.y-ally.y;
    // Each ally owns its own travel; enemy and fallback projectile use a render-time
    // slot selector, never the active selection or a previously measured opponent.
    for(const [name,value] of Object.entries({'--melee-travel':forward.x,'--melee-y':forward.y,'--melee-bypass':forward.bypass}))allyStages[index].style.setProperty(name,`${value}px`);
    for(const [name,value] of Object.entries({'enemy-approach':back.x,'enemy-y':back.y,'enemy-bypass':back.bypass,'ally-shot-x':ally.x-bounds.left-arena.clientLeft,'ally-shot-y':ally.y-bounds.top-arena.clientTop,'enemy-shot-x':enemyAnchor.x-bounds.left-arena.clientLeft,'enemy-shot-y':enemyAnchor.y-bounds.top-arena.clientTop,'shot-dx':dx,'shot-dy':dy,'shot-length':Math.hypot(dx,dy)}))arena.style.setProperty(`--pair-${index}-${name}`,`${value}px`);
    arena.style.setProperty(`--pair-${index}-shot-angle`,`${Math.atan2(dy,dx)}rad`);
   });
  };
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(arena);
  const screen=arena.closest<HTMLElement>('.battle-screen');if(screen)observer.observe(screen);
  const sceneObserver=new MutationObserver(measure);if(screen)sceneObserver.observe(screen,{attributes:true,attributeFilter:['data-arena-scene']});
  for(const stage of [...allyStages,enemy]){const fighter=stage.closest<HTMLElement>('.fighter');if(fighter)sceneObserver.observe(fighter,{attributes:true,attributeFilter:['data-combat-pack']});}
  for(const stage of allyStages)observer.observe(stage);
  observer.observe(enemy);
  return ()=>{observer.disconnect();sceneObserver.disconnect();};
 },[arenaRef,roster,enemyId,enemyTrial]);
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

// Small vector bursts stay anchored to the target, independent of moving body art.
function ElementBurst({texture,heavy=false}:{texture:FxTexture;heavy?:boolean}){
 return <svg className="fx-element-burst" data-texture={texture} viewBox="0 0 120 120" aria-hidden="true">
  <g className="fx-burst-wave" fill="none" stroke="currentColor" strokeWidth="1.7">
   {texture==='splash'?<><ellipse cx="60" cy="72" rx="33" ry="13"/><ellipse cx="60" cy="72" rx="23" ry="8"/></>:texture==='gust'?<><path d="M17 69Q51 19 105 48 M25 85Q70 39 104 69"/></>:texture==='sparks'?<path d="M17 49L36 42 45 58 60 34 71 59 89 47 104 63 M24 82L42 73 55 88 77 69 96 81"/>:texture==='shards'||texture==='crystal'?<path d="M13 80L40 71 58 83 80 65 108 81 M58 83L49 105 M80 65L99 49"/>:texture==='leaves'?<path d="M22 96Q27 48 60 60T98 24 M60 60Q43 30 27 36 M79 51Q105 52 108 31"/>:texture==='frost'?<path d="M60 13V107 M19 36L101 84 M19 84L101 36 M50 24L60 34 70 24 M50 96L60 86 70 96"/>:texture==='embers'?<path d="M25 92Q10 66 40 45 M55 94Q35 62 62 27 M86 92Q106 66 82 43"/>:<><circle cx="60" cy="60" r="29" strokeDasharray="5 8"/><path d="M60 19V29 M60 91V101 M19 60H29 M91 60H101"/></>}
  </g>
  {FX_PARTICLES.slice(0,heavy?8:6).map(([x,y,angle],i)=><g key={i} className="fx-element-particle" style={{'--particle-x':`${x}px`,'--particle-y':`${y}px`,'--particle-angle':`${angle}deg`,'--particle-delay':`${i%3*16}ms`} as CSSProperties}><path d={FX_PATHS[texture]} fill="currentColor" fillOpacity=".48" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round"/></g>)}
 </svg>;
}
function ShieldRipple(){return <svg className="fx-shield-ripple" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true"><path d="M60 12L99 30V65Q98 88 60 109Q22 88 21 65V30Z" strokeWidth="2.5"/><path d="M60 24L87 38V62Q86 80 60 96Q34 80 33 62V38Z" strokeWidth="1.5" strokeDasharray="8 5"/><path d="M46 59L60 43 74 59 60 75Z" strokeWidth="2"/></svg>}
function HealMotes(){return <svg className="fx-heal-motes" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">{[[-26,4],[25,-10],[-12,-28],[14,20]].map(([x,y],i)=><path key={i} d={`M${60+x-4} ${60+y}h8 m-4 -4v8`} style={{'--particle-delay':`${i*35}ms`} as CSSProperties}/>)}</svg>}
const STONES=[12,36,53,70,90];
export function FighterFx({phase,side,beast,actingBeast,layer,impacted}:{phase:VisualPhase;side:BattleSide;beast:Beast;actingBeast:Beast;layer:'body'|'arena';impacted:boolean}){
 const {actor,delta,shield,melee,cast,mode,visual,move,targeted}=describeFx(phase,side,actingBeast);
 const {family,hybrid,pierced,drained}=describeSkillMotion(phase,side);
 const ward=actor&&phase.action==='ward';
 const passive=phase.passives.includes(`${beast.name}: ${beastPassive(beast)?.name}!`);
 const aura=ward||passive?beastMoveFx(beast.id,'guard',beast.trial):undefined;
 const falling=targeted&&(move?.motif==='stone'||move?.motif==='ice')&&phase.action==='heavy';
 const groundImpact=falling||visual==='fist'||visual==='monolith';
 const signatureStrike=visual==='fang'||visual==='fist'||visual==='rockfall'||(melee&&!move);
 const color=move?.light??(visual==='monolith'?'#ffc476':visual==='silver'?'#a9d8ff':FX_COLORS[phase.element]);
 const texture=fxTexture(phase.element,move?.motif);
 const hit=impactPresentation(phase,side,impacted);
 const broken=hit.broken;
 const body=layer==='body';
 return <div className={`fighter-fx fx-${phase.element} fx-family-${family} ${actor?'fx-actor':''}`} data-action={phase.action} data-impact-accent={impactAccent(phase,side,impacted)} data-visual={visual} data-motif={move?.motif} data-texture={texture} style={{color,'--fx-glow':move?.glow??color} as CSSProperties} aria-hidden="true">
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
 {hit.attack&&<span className={`fx-impact ${melee||falling?'fx-strike':''}`}>{signatureStrike?<StrikeGlyph kind={visual}/>:<Glyph element={phase.element} motif={move?.motif} className={melee?'fx-strike-glyph':'fx-glyph'}/>}{melee&&!falling?Array.from({length:6},(_,i)=><i key={i}/>):null}</span>}
 {hit.attack&&(!melee||falling)&&<ElementBurst texture={texture} heavy={family==='heavy'}/>}
 {hit.shieldHit&&<ShieldRipple/>}
 {hit.heal&&<HealMotes/>}
 {(hit.status||hit.otherHit)&&<span className="fx-status-pulse" data-tick={hit.status??'self'}/>}
 {hit.attack&&groundImpact&&<span className="fx-ground-burst"/>}
 {broken&&<svg className="fx-break" viewBox="0 0 100 100" fill="none" stroke="#b9efff" strokeWidth="3"><path d="M47 8L22 24 16 48 42 44 31 67 47 91 M55 8L80 25 87 48 61 44 70 66 54 91"/><path d="M50 12L43 34 57 43 47 62 54 78" stroke="#fff"/></svg>}
 {delta!==0&&<strong className={`fx-number ${delta>0?'fx-heal':'fx-damage'}`}>{impactAccent(phase,side,impacted)==='finisher'&&<small>Повержен</small>}{delta>0?'+':'−'}{Math.abs(delta)} HP</strong>}
 {shield!==0&&<strong className="fx-shield-number">{shield>0?'+':'−'}{Math.abs(shield)} щит</strong>}
 </>)}
 </div>;
}
export function PhaseBanner({phase,actingBeast,impacted}:{phase:VisualPhase;actingBeast:Beast;impacted:boolean}){
 const {projectile,beam,visual,move}=describeFx(phase,phase.side,actingBeast);
 const events=impacted?[phase.skillEvents?.reaction?`Комбинация: ${phase.skillEvents.reaction}`:'',(phase.skillEvents?.pierced??0)>0?`Пробитие щита: ${phase.skillEvents?.pierced} HP`:'',(phase.skillEvents?.drained??0)>0?`Отнято энергии: ${phase.skillEvents?.drained}`:'',...describePassives(phase.passives).map(event=>event.text)].filter(Boolean):[];
 return <>{events.length>0&&<span className="combat-sr-only" role="status">{events.join('. ')}</span>}
 {(projectile||beam)&&<div className={`phase-track from-${phase.side} fx-${phase.element} fx-family-${describeSkillMotion(phase,phase.side).family}`} data-visual={visual} data-motif={move?.motif} data-texture={fxTexture(phase.element,move?.motif)} style={{color:move?.light??FX_COLORS[phase.element],'--fx-glow':move?.glow??'currentColor'} as CSSProperties} aria-hidden="true">
  {beam?<span className="fx-beam"/>:<i><span className="fx-flight-trail"/><Glyph element={phase.element} motif={move?.motif} className="fx-projectile-glyph"/></i>}
 </div>}
 </>;
}
