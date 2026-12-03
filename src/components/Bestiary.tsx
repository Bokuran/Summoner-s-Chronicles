import CatalogPortrait from './CatalogPortrait';
import {ROLE_IDS,ROLE_PROFILES,beastRole,roleGrowthLabel} from '../game/combatRoles';
import {useUiInteractive} from './UiPresence';
import { PanelHeading } from './PanelHeading';
import {useEffect,useState} from 'react';
import BeastArt from './BeastArt';
import {ACTIVE_SKILLS,BEASTS,ELEMENT_NAMES,MOVES,PASSIVES,type Beast,type BeastId,type Element,type Progress} from '../game/battle';
import {BESTIARY_IDS,bestiaryEntry,filterBestiary,type BestiaryFilter} from '../game/bestiary';
import {RARITIES} from '../game/collection';
import {ITEMS,type Bag} from '../game/inventory';
import {rarityColor} from '../game/rarity';
import type {Zone} from '../game/world';
import type {Respawns} from '../game/hunting';
import {actionDetails,passiveDetails} from '../game/skillDescriptions';
import {SkillHint} from './SkillHint';
import {SkillIcon} from './SkillIcon';
const initialFilter:BestiaryFilter={query:'',state:'all',element:'all',rarity:'all',role:'all'};
const pct=(n:number)=>`${Math.round(n*100)}%`;
function BestiarySkills({id,beast}:{id:BeastId;beast:Beast}){
 const passive=PASSIVES[id];
 return <><h4>Навыки</h4><ul className="bestiary-skills">
  {ACTIVE_SKILLS.map(action=>{const move=MOVES[id][action];return <li key={action}>
   <SkillIcon beastId={id} action={action}/><div><SkillHint name={move.name} details={actionDetails(id,action,undefined,0,false,{actor:beast})} className="passive-hint">{move.name}</SkillHint><small>{move.description}</small></div>
  </li>;})}
  <li><SkillIcon beastId={id} action="passive"/><div><SkillHint name={passive.name} details={passiveDetails(id,beast)} className="passive-hint">{passive.name}</SkillHint><small>{passive.description}</small></div></li>
 </ul></>;
}
export default function Bestiary({progress,bag,respawns,now,zone,close}:{progress:Progress;bag:Bag;respawns:Respawns;now:number;zone:Zone;close:()=>void}){
 const [filter,setFilter]=useState(initialFilter),[selected,setSelected]=useState<BeastId|null>(null);
 const patch=(p:Partial<BestiaryFilter>)=>setFilter(f=>({...f,...p}));
 const entries=BESTIARY_IDS.map(id=>bestiaryEntry(id,progress,bag.hunts,respawns,now,zone));
 const known=entries.filter(e=>e.known).length,owned=entries.filter(e=>e.owned).length;
 const ids=filterBestiary(progress,filter),entry=selected?entries.find(e=>e.id===selected&&e.known):null;
 const interactive=useUiInteractive();
 useEffect(()=>{if(!interactive)return;const onKey=(e:KeyboardEvent)=>{if(!e.defaultPrevented&&e.key==='Escape'){if(selected)setSelected(null);else close();}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[selected,close,interactive]);
 return <aside className="overlay-panel panel fullscreen-menu bestiary-panel" role="dialog" aria-modal="true" aria-label="Бестиарий призывателя"><PanelHeading title="Бестиарий призывателя" onClose={close}/>
 <div className="bestiary-progress"><span>Изучено <b>{known}/{entries.length}</b></span><span>В коллекции <b>{owned}/{entries.length}</b></span><div className="bestiary-meter"><i style={{width:`${known/entries.length*100}%`}}/></div></div>
 {entry?<><button className="subtle bestiary-back" onClick={()=>setSelected(null)}>← К бестиарию</button><article className="bestiary-detail" style={{borderColor:rarityColor(entry.beast.rarity)}}><div className="bestiary-art"><CatalogPortrait id={entry.id} element={entry.beast.element}/></div><h3 style={{color:rarityColor(entry.beast.rarity)}}>{entry.beast.name}</h3><span style={{color:rarityColor(entry.beast.rarity)}}>{entry.beast.rarity}</span> · {ELEMENT_NAMES[entry.beast.element]} · Ур. {entry.beast.level}<p>{entry.habitat}</p><p className="bestiary-role">{ROLE_PROFILES[beastRole(entry.id)].name} · {ROLE_PROFILES[beastRole(entry.id)].description}<br/>{roleGrowthLabel(entry.id)}</p><div className="bestiary-stats"><span>HP <b>{entry.beast.hp}</b></span><span>АТК <b>{entry.beast.attack}</b></span><span>ЗАЩ <b>{entry.beast.defense}</b></span></div><small>Базовые характеристики вида · Скорость {entry.beast.speed}</small>
 <BestiarySkills id={entry.id} beast={entry.beast}/><h4>Карточка и охота</h4><div className="bestiary-line"><span>Карточка</span><b>{entry.owned?'✓ В коллекции':'Не получена'}</b></div>{entry.loot&&entry.cardChance!==null?<><div className="bestiary-line"><span>Шанс получения</span><b>{pct(entry.cardChance)}</b></div><div className="bestiary-line"><span>Респаун</span><b>{entry.respawn} сек.</b></div><div className="bestiary-line"><span>Состояние</span><b>{entry.remaining?`Возврат через ${entry.remaining} сек.`:'В мире'}</b></div><h4>Добыча</h4><div className="bestiary-line"><span>{ITEMS[entry.loot.item].name} ×{entry.loot.amount}</span><b>{pct(entry.loot.chance)}</b></div>{entry.firstGuaranteed&&<small>Первая победа гарантирует 1 эссенцию вместо случайного трофея.</small>}<div className="bestiary-line"><span>Золото за повторную победу</span><b>◉ {entry.repeatGold}</b></div><h4>Статистика</h4><div className="bestiary-line"><span>Известных побед</span><b>{entry.historical?'≥ ':''}{entry.wins}</b></div><div className="bestiary-line"><span>Побед с V0.0.38</span><b>{entry.recordedWins}</b></div><div className="bestiary-line"><span>Случайных трофеев с V0.0.38</span><b>{entry.drops}</b></div>{entry.historical&&<small>Повторные победы до V0.0.38 не учитывались.</small>}</>:<p>Стартовая карточка выдаётся гарантированно. Встреч в мире нет.</p>}</article></>:<><p>Победи зверя впервые, чтобы открыть его данные. Полученная карточка отмечается отдельно.</p><div className="bestiary-filters"><input aria-label="Поиск по имени" placeholder="Поиск по имени…" value={filter.query} onChange={e=>patch({query:e.target.value})}/><select aria-label="Состояние" value={filter.state} onChange={e=>patch({state:e.target.value as BestiaryFilter['state']})}><option value="all">Все виды</option><option value="known">Изученные</option><option value="missing">Без карточки (изученные)</option><option value="owned">В коллекции</option><option value="unknown">Неизученные</option></select><select aria-label="Стихия" value={filter.element} onChange={e=>patch({element:e.target.value as Element|'all'})}><option value="all">Все стихии</option>{Object.entries(ELEMENT_NAMES).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select><select aria-label="Редкость" value={filter.rarity} onChange={e=>patch({rarity:e.target.value})}><option value="all">Все редкости</option>{RARITIES.map(r=><option key={r}>{r}</option>)}</select><select aria-label="Боевая роль" value={filter.role??'all'} onChange={e=>patch({role:e.target.value as BestiaryFilter['role']})}><option value="all">Все роли</option>{ROLE_IDS.map(r=><option key={r} value={r}>{ROLE_PROFILES[r].name}</option>)}</select><button className="subtle" onClick={()=>setFilter(initialFilter)}>Сбросить фильтры</button></div><small>Найдено: {ids.length}</small><div className="bestiary-grid">{ids.map(id=>{const b=BEASTS[id],e=entries.find(x=>x.id===id)!;return e.known?<button type="button" className="bestiary-tile" key={id} style={{borderColor:rarityColor(b.rarity)}} onClick={()=>setSelected(id)}><div className="bestiary-art"><CatalogPortrait id={id} element={b.element}/></div><strong style={{color:rarityColor(b.rarity)}}>{b.name}</strong><small>{b.rarity} · Ур. {b.level}</small><small>{ROLE_PROFILES[beastRole(id)].name}</small><small>{e.owned?'✓ В коллекции':'Карточка не получена'}</small></button>:<div className="bestiary-tile unknown" key={id}><div className="bestiary-art" aria-hidden="true"><BeastArt id={id} element={b.element}/></div><strong>Неизвестный зверь</strong><small>Не изучен</small></div>;})}</div>{!ids.length&&<p>Нет зверей по выбранным фильтрам.</p>}</>}
 </aside>;
}
