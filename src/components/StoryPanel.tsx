import {STORY_STEPS,storyStep,storyReady,type StoryNpc} from '../game/story';
import type {Bag} from '../game/inventory';
import type {Progress} from '../game/battle';
type Props={bag:Bag;progress:Progress;npc?:StoryNpc;onAdvance?:(step:number)=>void};
const names={mentor:'Арден',smith:'Эйра'};
export default function StoryPanel({bag,progress,npc,onAdvance}:Props){
 const step=storyStep(bag),entry=STORY_STEPS[step],ready=storyReady(step,bag,progress);
 const [title,subtitle]=entry?[entry.name,entry.goal]:['Первая глава завершена','История продолжится. Арден изучает происхождение башен, Эйра восстанавливает древние чертежи.'];
 return <section className="story-chapter story-campaign" aria-label="Сюжетная цепочка"><div className="eyebrow gold">ГЛАВА I · СЛЕД ПЕЧАТЕЙ</div><div className="meter-caption"><span>Сюжетные этапы</span><b>{step}/{STORY_STEPS.length}</b></div><div className="meter" role="progressbar" aria-label="Сюжетные этапы" aria-valuenow={step} aria-valuemin={0} aria-valuemax={STORY_STEPS.length}><i style={{width:`${step/STORY_STEPS.length*100}%`}}/></div><h3>{title}</h3><p>{subtitle}</p>{entry&&<small>{ready?`✓ Готово к разговору: ${names[entry.npc]}`:'Цель ещё не выполнена'}</small>}{entry&&ready&&npc===entry.npc&&onAdvance&&<><div className="story-speech"><b>{names[npc]}</b><p>{entry.dialogue}</p></div><button className="primary" onClick={()=>onAdvance(step)}>{entry.action}{entry.gold?` · ${entry.gold} ◉`:''}</button></>}{entry&&npc&&npc!==entry.npc&&<small>Следующий собеседник: {names[entry.npc]}</small>}{!entry&&<small>✓ Награда за главу получена: {STORY_STEPS[STORY_STEPS.length-1].gold} ◉</small>}{!npc&&step>0&&<details><summary>Пройденные этапы</summary>{STORY_STEPS.slice(0,step).map((s,i)=><div key={s.name} className="story-history"><b>✓ {i+1}. {s.name} · {names[s.npc]}</b><p>{s.dialogue}</p></div>)}</details>}</section>;
}
