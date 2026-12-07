import {GameDescription} from './GameDescription';
import {beastLevelProgress, type BeastId, type Progress} from '../game/battle';
import type {Innate} from '../game/tactics';
import type {GearId} from '../game/equipment';
import type {cardPresentation} from '../game/cardPresentation';
import {MASTERY_SLOTS, MASTERY_CHOICES, MASTERY_NAMES, MAX_MASTERY_POINTS, masteryPoints, masteryFor, availableMasteryPoints, masteryOptions, type MasteryChoice} from '../game/skillMastery';
import {SkillIcon} from './SkillIcon';
import {skillUpgradeChanges} from './skillReadability';

function ReadableSkillText({details}:{details:string}){
 return <p className="skill-readable-description"><GameDescription text={details}/></p>;
}
export function SkillMasteryPanel({id,progress,profile,weapon,locked,onChoose}:{id:BeastId;progress:Progress;profile:ReturnType<typeof cardPresentation>;weapon?:GearId;locked:boolean;onChoose:(slot:Innate,choice:MasteryChoice|null)=>void}){
 const level=beastLevelProgress(id,progress).level,total=masteryPoints(level),available=availableMasteryPoints(progress,id),selected=masteryFor(progress,id);
 return <section className="beast-talents skill-mastery ui-tab-enter" aria-label="Навыки и мастерство">
  <div className="beast-talents-heading"><div><span className="eyebrow gold">ЛИЧНОЕ МАСТЕРСТВО</span><h3>Навыки и улучшения</h3></div><strong aria-live="polite">{available} / {total} оч.</strong></div>
  <p className="collection-note">Очки на 10, 20 и 30 уровнях. Одно улучшение на навык, смена бесплатна вне боя. {total<MAX_MASTERY_POINTS?`Следующее очко: ур. ${10*(total+1)}.`:'Все очки открыты.'} {locked?'В бою изменения недоступны.':''}</p>
  <div className="skill-mastery-list">{MASTERY_SLOTS.map((slot,index)=>{const options=masteryOptions(id,slot),choice=selected[slot],skill=profile.skills[index];return <article className="beast-talent-branch skill-mastery-skill" key={slot}>
   <div className="beast-talent-title"><SkillIcon beastId={id} action={slot}/><div className="skill-readable-name"><h4>{skill.name}</h4><small>{choice?`Мастерство: ${MASTERY_NAMES[choice]}`:'Не улучшено'}</small></div><div className="skill-readable-meta" aria-live="polite"><span>Энергия <b>{skill.cost}</b></span><span>Перезарядка <b>{skill.cd}</b> {skill.cd===1?'ход':'ход.'}</span></div></div>
   <div className="skill-readable-grid">
    <div className="skill-readable-current" aria-live="polite"><ReadableSkillText details={skill.details.split('\n').filter(line=>!line.startsWith('Мастерство «')&&!line.startsWith('Расход:')).join('\n')}/></div>
    <div className="skill-readable-upgrades"><div className="skill-mastery-options">{MASTERY_CHOICES.filter(kind=>!!options[kind]).map(kind=>{const changes=skillUpgradeChanges(id,slot,profile.beast,kind);return <button type="button" className={`skill-mastery-option ${kind===choice?'primary':'subtle'}`} key={kind} aria-pressed={kind===choice} disabled={locked||kind===choice||(!choice&&!available)} onClick={()=>onChoose(slot,kind)}><strong>{kind===choice?'✓ ':''}{MASTERY_NAMES[kind]}</strong><small><GameDescription text={options[kind]??''}/></small>{changes.map(change=><small className="skill-upgrade-delta" key={change.key}>{change.label}: <b className={change.kind==='normal'?undefined:`skill-ink-${change.kind}`}>{change.before} → {change.after}</b></small>)}</button>;})}</div>
    {!Object.keys(options).length&&<p className="collection-note">Мастерство для этого навыка недоступно.</p>}
    {choice&&<button type="button" className="subtle skill-mastery-remove" disabled={locked} onClick={()=>onChoose(slot,null)}>Снять улучшение · вернуть 1 очко</button>}</div>
   </div>
  </article>;})}</div>
  <div className="skill-readable-extra" aria-label="Дополнительные способности">
   <article className="beast-talent-branch skill-mastery-skill"><div className="beast-talent-title"><SkillIcon beastId={id} action="passive"/><div className="skill-readable-name"><h4>{profile.passive.name}</h4><small>Пассивная способность</small></div></div><ReadableSkillText details={profile.passive.details}/></article>
   {profile.weapon&&<article className="beast-talent-branch skill-mastery-skill"><div className="beast-talent-title"><SkillIcon beastId={id} action="weapon" weapon={weapon}/><div className="skill-readable-name"><h4>{profile.weapon.name}</h4><small>Навык оружия</small></div></div><ReadableSkillText details={profile.weapon.details}/></article>}
  </div>
  <p className="collection-note">Улучшения сразу действуют в бою. Щиты, заморозка, истощение и длительность меток не усиливаются; базовые атаки, пассивки, оружие и таланты остаются отдельными.</p>
 </section>;
}
