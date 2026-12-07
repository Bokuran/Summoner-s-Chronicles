import {useState} from 'react';
import type {Bag} from '../game/inventory';
import type {Progress} from '../game/battle';
import type {Zone} from '../game/world';
import {REGION_NAMES,type Region} from '../game/exploration';
import {trackedContract} from './journalModel';
import type {QuestId} from '../game/quests';
import {storyTrackerModel} from './storyTrackerModel';

type Props={bag:Bag;progress:Progress;zone:Zone;onOpenJournal:()=>void;tracked:QuestId|null;onUntrack:()=>void;onMap:(region:Region)=>void};
export default function StoryTracker({bag,progress,zone,onOpenJournal,tracked,onUntrack,onMap}:Props){
 const [collapsed,setCollapsed]=useState(false);
 const model=storyTrackerModel(bag,progress,zone),pin=trackedContract(tracked,bag,progress,zone);
 const remaining=Math.max(0,model.remaining-(pin&&!model.contracts.some(q=>q.id===pin.id)?1:0));
 const horizon=model.horizonChapter,echo=horizon??model.echoChapter,step=echo?echo.done:model.step,total=echo?echo.total:model.total;
 return <aside className="story-hud" aria-label="Сюжет и задания">
  <button type="button" className="story-hud-toggle" aria-expanded={!collapsed} aria-controls="story-hud-body" onClick={()=>setCollapsed(v=>!v)}><span>✦ Сюжет и задания</span><span aria-hidden="true">{collapsed?'+':'−'}</span></button>
  {!collapsed&&<div id="story-hud-body" className="story-hud-body">
   <div className="story-hud-chapter"><span>{horizon?'Глава III · Новые горизонты':echo?'Глава II · Эхо печатей':'Глава I · След печатей'}</span><b>{step}/{total}</b></div>
   <div className="story-hud-meter" role="progressbar" aria-label="Прогресс главы" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}><i style={{width:`${step/total*100}%`}}/></div>
   <h3>{echo?echo.next?.title??(horizon?'Экспедиция завершена':'Эхо печатей завершено'):model.title}</h3><p className="story-hud-objective" data-ready={echo?echo.done===echo.total||echo.next?.status==='ready':model.ready||model.complete}>{echo?echo.objective:<>{model.ready?'◇ ':model.complete?'✓ ':''}{model.objective}</>}</p>
   {model.goals.length>0&&<ul className="story-hud-goals">{model.goals.map(g=><li key={g.label} data-done={g.done>=g.total}><span aria-hidden="true">{g.done>=g.total?'✓':'◇'}</span><span>{g.label}</span><b>{g.done}/{g.total}</b></li>)}</ul>}
   {pin&&<section className="tracked-contract" aria-label="Отслеживаемое поручение"><div className="tracked-contract-head"><small>◆ Отслеживается</small><button type="button" className="subtle" aria-label="Снять отслеживание" onClick={onUntrack}>×</button></div><strong>{pin.title} · {pin.done}/{pin.total}</strong><p>{pin.ready?'✓ ':'◇ '}{pin.destination.label}</p><small>{pin.guide.next?`Следующая область: ${REGION_NAMES[pin.guide.next]}`:`Цель в этой области: ${REGION_NAMES[pin.destination.region]}`}</small>{pin.guide.blocks.length>0&&<small className="tracked-block">{pin.guide.blocks[0].reason}</small>}<button type="button" className="subtle" onClick={()=>onMap(pin.destination.region)}>Показать маршрут ↗</button></section>}{model.contracts.some(q=>q.id!==pin?.id)&&<section className="story-hud-contracts" aria-label="Поручения"><h4>Поручения гильдии</h4>{model.contracts.filter(q=>q.id!==pin?.id).map(q=><div key={q.id} className="story-hud-contract" data-ready={q.ready}><div><span>{q.ready?'✓':'◇'} {q.title}</span><b>{q.done}/{q.total}</b></div>{q.next&&<small>{q.next}</small>}</div>)}</section>}
   <button type="button" className="story-hud-journal" onClick={onOpenJournal}>Журнал заданий{remaining>0?` · ещё ${remaining}`:''} <span aria-hidden="true">›</span></button>
  </div>}
 </aside>;
}
