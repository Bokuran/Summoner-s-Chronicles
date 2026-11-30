import {useState} from 'react';
import { QUESTS, QUEST_IDS, questProgress, questStatus, guildAllows, guildRank, questGuildName, requiredContracts, type Guild, type QuestId } from '../game/quests';
import type { Bag } from '../game/inventory';
import type { Progress } from '../game/battle';
type Props={bag:Bag;progress:Progress;atGuild:boolean;guild?:Guild;onAccept:(id:QuestId)=>void;onClaim:(id:QuestId)=>void};
type Filter='current'|'all'|'claimed';
export default function QuestBoard({bag,progress,atGuild,guild='city',onAccept,onClaim}:Props){
 const [filter,setFilter]=useState<Filter>('current');
 const info=guildRank(bag);
 const ids=QUEST_IDS.filter(id=>atGuild?guildAllows(id,guild):bag.quests?.accepted.includes(id)).filter(id=>filter==='all'||(filter==='claimed'?questStatus(id,bag,progress)==='claimed':questStatus(id,bag,progress)!=='claimed'));
 return <section className="guild-board">
 <div className="guild-rank"><div className="eyebrow gold">РАНГ ПРИЗЫВАТЕЛЯ</div><h3>✦ {info.rank.name}</h3><div className="meter-caption"><span>{info.next?`Следующий: ${info.next.name}`:'Высший ранг'}</span><b>{info.count}/{info.next?.min??QUEST_IDS.length}</b></div><div className="meter" role="progressbar" aria-label="Прогресс ранга" aria-valuemin={0} aria-valuemax={info.next?.min??QUEST_IDS.length} aria-valuenow={info.count}><i style={{width:`${100*info.count/(info.next?.min??QUEST_IDS.length)}%`}}/></div><small>Ранг общий для обеих гильдий. Новые ранги открывают поручения.</small></div>
 <div className="inventory-summary"><span>Награды получены <b>{info.count}/{QUEST_IDS.length}</b></span><span>◉ Золото</span></div>
 <div className="guild-filters" aria-label="Фильтр поручений">{([{id:'current',label:'Текущие'},{id:'all',label:'Все'},{id:'claimed',label:'Завершённые'}] as const).map(f=><button key={f.id} className={filter===f.id?'primary':'subtle'} aria-pressed={filter===f.id} onClick={()=>setFilter(f.id)}>{f.label}</button>)}</div>
 {!atGuild&&<p>Принять поручения и получить награды можно в указанной гильдии. Прежние достижения засчитываются.</p>}
 {!ids.length&&<p>Нет поручений в этой категории.</p>}
 {ids.map(id=>{const q=QUESTS[id],n=questProgress(id,bag,progress),status=questStatus(id,bag,progress);return <article key={id} className={`guild-contract ${status}`}><div className="contract-head"><strong>{q.name}</strong><span>{status==='claimed'?'✓ Награда получена':status==='ready'?'Готово к сдаче':status==='active'?'В работе':status==='locked'?'Закрыто':'Доступно'}</span></div><small className="contract-guild">{questGuildName(id)}</small><p>{q.description}</p><div className="meter-caption"><span>Прогресс</span><b>{n}/{q.goal}</b></div><div className="meter" role="progressbar" aria-label={q.name} aria-valuenow={n} aria-valuemin={0} aria-valuemax={q.goal}><i style={{width:`${n/q.goal*100}%`}}/></div><div className="contract-footer"><b>◉ {q.gold}</b>{atGuild&&status==='available'&&<button className="subtle" onClick={()=>onAccept(id)}>Принять</button>}{atGuild&&status==='ready'&&<button className="primary" onClick={()=>onClaim(id)}>Получить награду</button>}{status==='locked'&&<small>Сдать {requiredContracts(id)} поручений для доступа</small>}{status==='active'&&<small>Выполни цель</small>}{!atGuild&&status==='ready'&&<small>Сдать: {questGuildName(id)}</small>}</div></article>})}
 </section>;
}
