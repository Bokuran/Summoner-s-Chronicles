import {beastLevelProgress, MOVES, type BeastId, type Progress} from '../game/battle';
import type {Innate} from '../game/tactics';
import {MASTERY_SLOTS, MASTERY_CHOICES, MASTERY_NAMES, MAX_MASTERY_POINTS, masteryPoints, masteryFor, availableMasteryPoints, masteryOptions, type MasteryChoice} from '../game/skillMastery';
import {SkillIcon} from './SkillIcon';
export function SkillMasteryPanel({id,progress,locked,onChoose}:{id:BeastId;progress:Progress;locked:boolean;onChoose:(slot:Innate,choice:MasteryChoice|null)=>void}){
 const level=beastLevelProgress(id,progress).level,total=masteryPoints(level),available=availableMasteryPoints(progress,id),selected=masteryFor(progress,id);
 return <section className="beast-talents skill-mastery ui-tab-enter" aria-label="Мастерство способностей">
  <div className="beast-talents-heading"><div><span className="eyebrow gold">ЛИЧНОЕ МАСТЕРСТВО</span><h3>Улучшения навыков</h3></div><strong aria-live="polite">{available} / {total} оч.</strong></div>
  <p className="collection-note">Одно отдельное очко на 10, 20 и 30 уровнях. Один вариант на врождённый навык. Меняй и снимай улучшения бесплатно вне боя. {total<MAX_MASTERY_POINTS?`Следующее очко на ${10*(total+1)} уровне.`:'Все очки открыты.'} {locked?'В бою изменения недоступны.':''}</p>
  <div className="skill-mastery-list">{MASTERY_SLOTS.map(slot=>{const options=masteryOptions(id,slot),choice=selected[slot];return <article className="beast-talent-branch skill-mastery-skill" key={slot}>
   <div className="beast-talent-title"><SkillIcon beastId={id} action={slot}/><h4>{MOVES[id][slot].name}</h4><small>{choice?MASTERY_NAMES[choice]:'Не улучшено'}</small></div>
   <div className="skill-mastery-options">{MASTERY_CHOICES.filter(kind=>!!options[kind]).map(kind=><button type="button" className={`skill-mastery-option ${kind===choice?'primary':'subtle'}`} key={kind} aria-pressed={kind===choice} disabled={locked||kind===choice||(!choice&&!available)} onClick={()=>onChoose(slot,kind)}><strong>{kind===choice?'✓ ':''}{MASTERY_NAMES[kind]}</strong><small>{options[kind]}</small></button>)}</div>
   {!Object.keys(options).length&&<p className="collection-note">Механика навыка защищена балансом: мастерство для него недоступно.</p>}
   {choice&&<button className="subtle skill-mastery-remove" disabled={locked} onClick={()=>onChoose(slot,null)}>Снять улучшение · вернуть 1 очко</button>}
  </article>;})}</div>
  <p className="collection-note">Улучшения сразу учитываются в карточке и бою. Щиты, заморозка, истощение и длительность меток не усиливаются; базовые атаки, пассивки, оружие и таланты остаются отдельными.</p>
 </section>;
}
