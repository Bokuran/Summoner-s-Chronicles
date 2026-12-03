import type { Battle, BeastId, DuoPlan, VisualPhase } from '../game/battle';
import { MAX_ENERGY } from '../game/battle';
import { previewDuoRound, plannedActionName } from '../game/roundPreview';
import { SkillHint } from './SkillHint';
import { cardPortrait,encounterPortrait } from './portraitAssets';

export function DuoRoundPanel({battle,plan,phases,index}:{battle:Battle;plan:DuoPlan;phases?:VisualPhase[];index:number}) {
 const preview=previewDuoRound(battle,plan);
 const playing=!!phases?.length;
 const rows=playing ? phases!.map((p,i)=>({key:`phase-${i}`,name:p.side==='enemy'?battle.enemy.name:battle.team.find(f=>f.id===p.allyId)?.beast.name??battle.ally.name,id:p.side==='enemy'?battle.enemy.id:p.allyId??battle.activeId,enemy:p.side==='enemy',title:p.title,periodic:!!p.endRound,meta:i<index?'Выполнено':i===index?'Выполняется':'Ожидает',state:i<index?'done':i===index?'current':'waiting'})) : [ ...preview.entries.map(e=>({key:e.id??'enemy',name:e.beast.name,id:e.beast.id,enemy:e.id===null,title:e.frozen?'Заморозка · пропуск':e.title,meta:`П ${e.priority>0?'+':''}${e.priority} · SPD ${e.speed}${e.id===null?` · ${preview.bossReady?'Весь отряд':battle.team.find(f=>f.id===preview.intent.target)?.beast.name??'Союзник'}`:''}`,state:'planned',periodic:false})),...preview.pending.map(f=>({key:f.id,name:f.beast.name,id:f.id,enemy:false,title:'Выбери действие',meta:'Не запланировано',state:'pending',periodic:false})) ];
 return <section className="duo-round panel" aria-label="Очередь действий" data-playing={playing}>
  <div className="duo-round-heading"><b>{playing?'ИСПОЛНЕНИЕ РАУНДА':preview.complete?'ОЧЕРЕДЬ ДЕЙСТВИЙ':'ПЛАН РАУНДА'}</b><small>{playing?`${index+1}/${rows.length}`:preview.complete?'Приоритет → SPD':'Выбери действия союзников'}</small></div>
  <ol className="duo-order" aria-live="polite">{rows.map((r,i)=><li key={r.key} data-state={r.state} data-enemy={r.enemy&&!r.periodic} data-periodic={r.periodic} aria-current={r.state==='current'?'step':undefined}><span className="duo-order-num">{r.periodic?'✦':playing||preview.complete?i+1:'·'}</span><img src={encounterPortrait(r.id as BeastId,r.enemy?battle.enemy.trial:undefined)} alt="" onError={e=>{e.currentTarget.hidden=true;}}/><div><span className="duo-side-label">{r.periodic?'ЭФФЕКТЫ':r.enemy?'ПРОТИВНИК':'СОЮЗНИК'}</span><SkillHint name={r.name} details={`${r.title} · ${r.meta}`} className="duo-order-hint"><b>{r.name}</b><span>{r.title}</span><small>{r.meta}</small></SkillHint></div></li>)}</ol>
  {!playing&&preview.complete&&preview.combos.length>0&&<div className="duo-combos" aria-live="polite">{preview.combos.map(c=><SkillHint key={c.actor} name={`Возможна: ${c.name}`} details={`${c.hint} · ${c.source?'Метка от напарника':'Метка уже на цели'}. Если оба действия состоятся и эффект сохранится.`} className="duo-combo-icon"><b>✦ {c.name}</b></SkillHint>)}</div>}
 </section>;
}
export function DuoActionTabs({battle,plan,onSelect,disabled,playing=false}:{battle:Battle;plan:DuoPlan;onSelect:(id:BeastId)=>void;disabled:boolean;playing?:boolean}) {
 return <div className="duo-action-tabs" role="group" aria-label="Выбрать зверя для планирования">{battle.team.map(f=><button type="button" key={f.id} aria-pressed={f.id===battle.activeId} data-ready={!!plan[f.id]} disabled={disabled||f.hp<=0} onClick={()=>onSelect(f.id)}><img src={cardPortrait(f.id)} alt=""/><span><b>{f.beast.name}</b><small>{f.hp<=0?'Повержен':playing?'Раунд выполняется':plan[f.id]?`✓ ${plannedActionName(f.beast,plan[f.id]!)}`:'Выбери навык'}</small></span><em>{f.energy}/{MAX_ENERGY}</em></button>)}</div>;
}
