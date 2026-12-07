import {type RefObject} from 'react';
import {UiPresence} from './UiPresence';
import {HUD_LABELS,type HudDestination} from './worldHudModel';
const paths:Record<HudDestination|'more'|'back'|'star',string>={
 squad:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20v-3a5 5 0 0 1 10 0v3M12 20v-3a5 5 0 0 1 10 0v3',
 bestiary:'M5 10c-3-3-5 1-2 4 2 2 4-1 2-4ZM10 7c-1-5-5-3-4 1 1 3 4 2 4-1ZM14 7c1-5 5-3 4 1-1 3-4 2-4-1ZM19 10c3-3 5 1 2 4-2 2-4-1-2-4ZM12 12c-3 0-7 5-7 7 0 4 5 1 7 1s7 3 7-1c0-2-4-7-7-7Z',
 inventory:'M8 6V4a4 4 0 0 1 8 0v2M5 6h14l2 15H3zM6 12h12M10 12v4h4v-4',
 journal:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5M3 5v14',
 settings:'M12 2l2 3 4-1 1 4 3 2-2 4 1 4-4 1-3 3-3-3-4 1-1-4-3-2 2-4-1-4 4-1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 worldMap:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 achievements:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a5 5 0 0 0 4 5m10-8h4v3a5 5 0 0 1-4 5M12 15v5M7 21h10',
 profile:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-2a8 8 0 0 1 16 0v2',
 towerTravel:'M5 22V10L3 7V2h4v3h3V2h4v3h3V2h4v5l-2 3v12zM10 22v-6h4v6M9 11h6',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
 equipment:'M12 2 4 5v8c0 3 4 6 8 9 4-3 8-6 8-9V5zM8 11l4 4 5-6',title:'M4 21V4h12v17M9 21V7l7-3m-3 9h1M2 21h20',reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',more:'M5 12h1m5 0h1m5 0h1',back:'M14 5l-7 7 7 7M7 12h14',star:'M12 1c1.7 6.7 4.3 9.3 11 11-6.7 1.7-9.3 4.3-11 11C10.3 16.3 7.7 13.7 1 12 7.7 10.3 10.3 7.7 12 1Z'
};
function Glyph({id}:{id:keyof typeof paths}){return <svg viewBox="0 0 24 24" aria-hidden="true" fill={id==='star'?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]}/></svg>}
const groups:ReadonlyArray<{label:string;entries:readonly HudDestination[]}>= [
 {label:'Звери',entries:['squad','bestiary']},
 {label:'Путешествие',entries:['inventory','equipment','journal','worldMap','towerTravel']},
 {label:'Призыватель',entries:['profile','achievements']},
 {label:'Игра',entries:['settings','audio','title','reset']},
];
type Props={open:boolean;blocked:boolean;onToggle:()=>void;onChoose:(id:HudDestination)=>void;audio:boolean;gold:number;items:number;team:number;quests:number;tower:boolean;buttonRef:RefObject<HTMLButtonElement>};
export function WorldMenu({open,blocked,onToggle,onChoose,audio,gold,items,team,quests,tower,buttonRef}:Props){
 const counts:Partial<Record<HudDestination,string|number>>={squad:team+'/2',inventory:items,journal:quests||undefined};
 return <>
  <button type="button" className="world-menu-trigger" ref={buttonRef} aria-expanded={open} aria-controls={open?'world-menu':undefined} aria-keyshortcuts="Escape" disabled={blocked||open} onClick={onToggle}><Glyph id="more"/><span>Меню</span><kbd>Esc</kbd></button>
  <UiPresence open={open} kind="popover">
   <div className="world-menu-backdrop" onClick={onToggle} aria-hidden="true"/>
   <aside id="world-menu" className="world-menu" role="dialog" aria-modal="true" aria-labelledby="world-menu-title">
    <header className="world-menu-head"><div><h2 id="world-menu-title">Меню игры</h2><span className="world-menu-wallet" aria-label="Золотые монеты">◉ {gold.toLocaleString('ru-RU')}</span></div><button type="button" className="subtle" aria-label="Закрыть меню" onClick={onToggle}>×</button></header>
    <nav className="world-menu-nav" aria-label="Разделы игры">
     <button type="button" className="world-menu-link world-menu-resume" onClick={onToggle}><Glyph id="back"/><span>Продолжить игру</span><kbd>Esc</kbd></button>
     {groups.map(({label,entries})=><section key={label} aria-label={label}><h3>{label}</h3>{entries.filter(id=>id!=='towerTravel'||tower).map(id=><button type="button" key={id} className="world-menu-link" onClick={()=>onChoose(id)} aria-pressed={id==='audio'?audio:undefined}><Glyph id={id}/><span>{id==='audio'?(audio?'Звук включён':'Звук выключен'):HUD_LABELS[id]}</span>{counts[id]!==undefined&&<small>{counts[id]}</small>}</button>)}</section>)}
    </nav>
   </aside>
  </UiPresence>
 </>;
}
export function TowerTravelShortcut({disabled,onOpen}:{disabled:boolean;onOpen:(opener:HTMLButtonElement)=>void}){
 return <button type="button" className="tower-travel-shortcut" disabled={disabled} aria-label="Перемещение по башне" title="Перемещение по башне" onClick={e=>onOpen(e.currentTarget)}><Glyph id="towerTravel"/><span>Этажи</span></button>;
}
