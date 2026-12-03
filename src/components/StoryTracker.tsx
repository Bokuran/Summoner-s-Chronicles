import {useState} from 'react';
import type {Bag} from '../game/inventory';
import type {Progress} from '../game/battle';
import type {Zone} from '../game/world';
import {storyTrackerModel} from './storyTrackerModel';

type Props={bag:Bag;progress:Progress;zone:Zone;onOpenJournal:()=>void};
export default function StoryTracker({bag,progress,zone,onOpenJournal}:Props){
 const [collapsed,setCollapsed]=useState(false);
 const model=storyTrackerModel(bag,progress,zone);
 const echo=model.echoChapter,step=echo?echo.done:model.step,total=echo?echo.total:model.total;
 return <aside className="story-hud" aria-label="Сюжет и задания">
  <button type="button" className="story-hud-toggle" aria-expanded={!collapsed} aria-controls="story-hud-body" onClick={()=>setCollapsed(v=>!v)}><span>✦ Сюжет и задания</span><span aria-hidden="true">{collapsed?'+':'−'}</span></button>
  {!collapsed&&<div id="story-hud-body" className="story-hud-body">
   <div className="story-hud-chapter"><span>{echo?'Глава II · Эхо печатей':'Глава I · След печатей'}</span><b>{step}/{total}</b></div>
   <div className="story-hud-meter" role="progressbar" aria-label="Прогресс главы" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}><i style={{width:`${step/total*100}%`}}/></div>
   <h3>{echo?echo.next?.title??'Эхо печатей завершено':model.title}</h3><p className="story-hud-objective" data-ready={echo?echo.done===echo.total||echo.next?.status==='ready':model.ready||model.complete}>{echo?echo.objective:<>{model.ready?'◇ ':model.complete?'✓ ':''}{model.objective}</>}</p>
   {model.goals.length>0&&<ul className="story-hud-goals">{model.goals.map(g=><li key={g.label} data-done={g.done>=g.total}><span aria-hidden="true">{g.done>=g.total?'✓':'◇'}</span><span>{g.label}</span><b>{g.done}/{g.total}</b></li>)}</ul>}
   {model.contracts.length>0&&<section className="story-hud-contracts" aria-label="Поручения"><h4>Поручения гильдии</h4>{model.contracts.map(q=><div key={q.id} className="story-hud-contract" data-ready={q.ready}><div><span>{q.ready?'✓':'◇'} {q.title}</span><b>{q.done}/{q.total}</b></div>{q.next&&<small>{q.next}</small>}</div>)}</section>}
   <button type="button" className="story-hud-journal" onClick={onOpenJournal}>Журнал заданий{model.remaining>0?` · ещё ${model.remaining}`:''} <span aria-hidden="true">›</span></button>
  </div>}
 </aside>;
}
