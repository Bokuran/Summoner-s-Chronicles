import {useMemo,useRef,useState,type CSSProperties,type DragEvent} from 'react';
import {BEASTS,ELEMENT_NAMES,SQUAD_LIMIT,scaledBeast,currentHp,type BeastId,type Progress,type Health,type Battle,type Element} from '../game/battle';
import {filterCollection,RARITIES,type CollectionFilter} from '../game/collection';
import {ROLE_IDS,ROLE_PROFILES} from '../game/combatRoles';
import {ELEMENT_SIGILS,rarityRank} from '../game/cardIdentity';
import {rarityColor} from '../game/rarity';
import {assignSquadSlot,squadOverview,previewSquadAssignment} from '../game/squadEditor';
import {cardPresentation} from '../game/cardPresentation';
import SquadSynergy from './SquadSynergy';
import type {Bag} from '../game/inventory';
import BeastArt from './BeastArt';

const DEFAULT_FILTER:CollectionFilter={element:'all',rarity:'all',role:'all',teamOnly:false,query:'',sort:'collection'};
type Props={progress:Progress;team:BeastId[];health:Health;bag:Bag;battle:Battle|null;onToggle:(id:BeastId)=>void;onReplace:(slot:number,id:BeastId)=>void;onDetails:(id:BeastId,tab:'skills'|'gear'|'talents')=>void};
export default function SquadEditor({progress,team,health,bag,battle,onToggle,onReplace,onDetails}:Props){
 const [page,setPage]=useState<'stage'|'library'|'summary'>('stage');
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [filter,setFilter]=useState<CollectionFilter>(DEFAULT_FILTER);
 const firstOwned=progress.cards.find((b):b is BeastId=>Object.hasOwn(BEASTS,b))??null;
 const [selected,setSelected]=useState<BeastId|null>(team[0]??firstOwned);
 const [dragging,setDragging]=useState<BeastId|null>(null),[target,setTarget]=useState<number|null>(null);
 const dragRef=useRef<BeastId|null>(null);
 const libraryRef=useRef<HTMLDivElement>(null);
 const locked=!!battle;
 const id=selected&&progress.cards.includes(selected)?selected:team[0]??firstOwned;
 const ids=useMemo(()=>filterCollection(progress,team,filter),[progress,team,filter]);
 const overview=useMemo(()=>squadOverview(team,progress,health,bag,battle),[team,progress,health,bag,battle]);
 const details=useMemo(()=>id?cardPresentation(id,progress,bag.equipment[id],bag.gearUpgrades):null,[id,progress,bag.equipment,bag.gearUpgrades]);
 const patch=(p:Partial<CollectionFilter>)=>{setFilter(f=>({...f,...p}));if(libraryRef.current)libraryRef.current.scrollTop=0;};
 const resetFilters=()=>{setFilter(DEFAULT_FILTER);if(libraryRef.current)libraryRef.current.scrollTop=0;};
 const hp=(b:BeastId)=>battle?.team.find(f=>f.id===b)?.hp??currentHp(b,progress,health);
 const canAssign=(slot:number,b:BeastId|null)=>!!b&&assignSquadSlot(team,slot,b,progress.cards,locked)!==team;
 const assign=(slot:number,b:BeastId|null)=>{if(b&&canAssign(slot,b)){onReplace(slot,b);setSelected(b);setPage('stage');}};
 const clearDrag=()=>{dragRef.current=null;setDragging(null);setTarget(null);};
 const startDrag=(e:DragEvent,b:BeastId)=>{if(locked){e.preventDefault();return;}dragRef.current=b;setDragging(b);setSelected(b);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b);};
 return <div className="squad-editor squad-editor-compact" aria-label="Редактор отряда" data-page={page}>
  <nav className="squad-mobile-nav" aria-label="Разделы отряда"><button type="button" className={page==='stage'?'primary':'subtle'} aria-pressed={page==='stage'} onClick={()=>setPage('stage')}>Отряд {team.length}/{SQUAD_LIMIT}</button><button type="button" className={page==='library'?'primary':'subtle'} aria-pressed={page==='library'} onClick={()=>setPage('library')}>Коллекция</button><button type="button" className={page==='summary'?'primary':'subtle'} aria-pressed={page==='summary'} onClick={()=>setPage('summary')}>Синергия</button></nav>
  <div className="squad-editor-main">
   <section className="squad-editor-panel squad-library" aria-label="Коллекция зверей">
    <header><h3>Коллекция зверей</h3><span>{ids.length}/{progress.cards.length}</span><button type="button" className="subtle squad-filter-toggle" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(v=>!v)}>Фильтры</button></header>
    <div className="squad-filters" data-expanded={filtersOpen}>
     <div className="squad-search"><input aria-label="Поиск зверя" placeholder="Поиск по имени…" value={filter.query} onChange={e=>patch({query:e.target.value})}/>{filter.query&&<button type="button" className="subtle" aria-label="Очистить поиск" onClick={()=>patch({query:''})}>×</button>}</div>
     <div className="squad-filter-pair"><select aria-label="Стихия" value={filter.element} onChange={e=>patch({element:e.target.value as Element|'all'})}><option value="all">Все стихии</option>{Object.entries(ELEMENT_NAMES).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select><select aria-label="Роль" value={filter.role??'all'} onChange={e=>patch({role:e.target.value as CollectionFilter['role']})}><option value="all">Все роли</option>{ROLE_IDS.map(r=><option key={r} value={r}>{ROLE_PROFILES[r].name}</option>)}</select><select aria-label="Редкость" value={filter.rarity} onChange={e=>patch({rarity:e.target.value})}><option value="all">Все редкости</option>{RARITIES.map(r=><option key={r}>{r}</option>)}</select><select aria-label="Сортировка" value={filter.sort} onChange={e=>patch({sort:e.target.value as CollectionFilter['sort']})}><option value="collection">По получению</option><option value="level">По уровню ↓</option><option value="name">По имени</option></select></div>
     <div className="squad-filter-actions"><button className="subtle" aria-pressed={filter.teamOnly} onClick={()=>patch({teamOnly:!filter.teamOnly})}>{filter.teamOnly?'✓ ':''}В отряде</button><button className="subtle" onClick={resetFilters}>Сбросить</button></div>
    </div>
    <div className="squad-library-scroll" ref={libraryRef} tabIndex={0} aria-label="Список зверей"><div className="squad-library-grid">{ids.map(b=>{const beast=scaledBeast(b,progress),member=team.indexOf(b);return <button key={b} type="button" className="squad-tile" style={{'--squad-rarity':rarityColor(beast.rarity)} as CSSProperties} aria-pressed={id===b} data-member={member>=0?'true':undefined} draggable={!locked} onDragStart={e=>startDrag(e,b)} onDragEnd={clearDrag} onClick={()=>{setSelected(b);setPage('stage');}} aria-label={`${beast.name}, уровень ${beast.level}, ${ELEMENT_NAMES[beast.element]}${member>=0?`, место ${member+1}`:''}`}><span className="squad-tile-art"><BeastArt id={b} element={beast.element}/><span className="squad-tile-element" title={ELEMENT_NAMES[beast.element]}>{ELEMENT_SIGILS[beast.element]}</span>{member>=0&&<span className="squad-tile-member" title={`Место ${member+1}`}>✓ {member+1}</span>}</span><strong>{beast.name}</strong><small>Ур. {beast.level} <span title={beast.rarity}>{'◆'.repeat(rarityRank(beast.rarity))}</span></small>{hp(b)===0&&<span className="squad-wounded">Без HP</span>}</button>;})}</div>{!ids.length&&<div className="squad-empty-state"><p>Нет зверей по выбранным фильтрам.</p><button className="subtle" type="button" onClick={resetFilters}>Показать всех</button></div>}</div>
   </section>
   <section className="squad-editor-panel squad-stage" aria-label="Состав боевого отряда">
    <header><h3>Боевой отряд</h3><span>{team.length}/{SQUAD_LIMIT}</span></header>
    <p className="squad-stage-subtitle">{locked?'Состав нельзя изменить во время боя.':'Оба живых зверя участвуют в каждом раунде.'}</p>
    <div className="squad-editor-roster">{Array.from({length:SQUAD_LIMIT},(_,n)=>{const m=overview.members[n],member=m?.id,validDrag=canAssign(n,dragging),preview=id?previewSquadAssignment(team,n,id,progress,health,bag,battle):null;return <article key={n} className="squad-editor-slot" data-selected={member&&id===member?'true':undefined} data-drop={target===n&&validDrag?'true':undefined} style={m?{'--squad-rarity':rarityColor(m.beast.rarity)} as CSSProperties:undefined} onDragOver={e=>{if(validDrag){e.preventDefault();e.dataTransfer.dropEffect='move';setTarget(n);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setTarget(null);}} onDrop={e=>{e.preventDefault();assign(n,dragRef.current);clearDrag();}}>
      <div className="squad-slot-label"><span>МЕСТО {n+1}</span>{n===0&&<small>Первый боец</small>}</div>
      {m&&member?<><button type="button" className="squad-stage-art" aria-label={`Открыть управление: ${m.beast.name}`} draggable={!locked} onDragStart={e=>startDrag(e,member)} onDragEnd={clearDrag} onClick={()=>{setSelected(member);onDetails(member,'skills');}}><span className="squad-pedestal" aria-hidden="true"/><BeastArt id={member} element={m.beast.element}/><span className="squad-stage-sigil" aria-hidden="true">{ELEMENT_SIGILS[m.beast.element]}</span><span className="squad-manage-label">Управление ›</span></button><div className="squad-member-info"><strong>{m.beast.name}</strong><small>{ELEMENT_NAMES[m.beast.element]} · {ROLE_PROFILES[m.role].name} · Ур. {m.beast.level}</small><div className="squad-health" role="meter" aria-label="Здоровье" aria-valuemin={0} aria-valuemax={m.beast.hp} aria-valuenow={m.hp}><span style={{width:`${Math.min(100,m.hp/m.beast.hp*100)}%`}}/></div><small>HP {m.hp}/{m.beast.hp}</small></div></>:<div className="squad-stage-empty"><span>+</span><strong>Свободное место</strong><small>Выбери зверя из коллекции</small></div>}
      {preview&&id&&!team.includes(id)&&<div className="squad-slot-preview"><small>Изменение состава с {BEASTS[id].name}</small><div className="squad-preview-stats">{([['HP макс.',preview.maxHp],['АТК',preview.attack],['ЗАЩ',preview.defense]] as const).map(([label,delta])=><span key={label}>{label}<b data-change={delta>0?'up':delta<0?'down':'same'}>{delta>0?'+':''}{delta}</b></span>)}</div>{preview.ready!==0&&<small>Готовых бойцов: {preview.ready>0?'+':''}{preview.ready}</small>}</div>}
      <div className="squad-slot-buttons"><button type="button" className="primary" disabled={!canAssign(n,id)} onClick={()=>assign(n,id)}>{member===id?'Выбран':id&&team.includes(id)?(member?'Поменять местами':'Выбери другого зверя'):member?'Заменить выбранным':'Добавить выбранного'}</button>{member&&<button type="button" className="subtle" disabled={locked||team.length<=1} onClick={()=>onToggle(member)}>Убрать</button>}</div>
     </article>;})}</div>
    <div className="squad-stage-help" aria-live="polite"><span>{locked?'Изменения состава заблокированы.':details?`Выбран: ${details.beast.name}`:'Выбери зверя из коллекции.'}</span>{id&&details&&<button type="button" className="subtle" onClick={()=>onDetails(id,'skills')}>Управление выбранным</button>}</div>
   </section>
   <SquadSynergy key={id} team={team} owned={progress.cards} selected={id} equipment={bag.equipment} locked={locked} onAssign={assign}/>
  </div>
 </div>;
}
