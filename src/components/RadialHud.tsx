import {useEffect,useState,type RefObject} from 'react';
import {UiPresence} from './UiPresence';
import {HUD_MAIN,HUD_LABELS,hudMore,type HudDestination} from './worldHudModel';

const paths:Record<HudDestination|'more'|'back'|'star',string>={
 squad:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20v-3a5 5 0 0 1 10 0v3M12 20v-3a5 5 0 0 1 10 0v3',
 bestiary:'M5 10c-3-3-5 1-2 4 2 2 4-1 2-4ZM10 7c-1-5-5-3-4 1 1 3 4 2 4-1ZM14 7c1-5 5-3 4 1-1 3-4 2-4-1ZM19 10c3-3 5 1 2 4-2 2-4-1-2-4ZM12 12c-3 0-7 5-7 7 0 4 5 1 7 1s7 3 7-1c0-2-4-7-7-7Z',
 collection:'M5 3h13v17H5zM2 7v15h13M10 8l2-2 2 2-2 4zM9 15h5',
 inventory:'M8 6V4a4 4 0 0 1 8 0v2M5 6h14l2 15H3zM6 12h12M10 12v4h4v-4',
 journal:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5M3 5v14',
 settings:'M12 2l2 3 4-1 1 4 3 2-2 4 1 4-4 1-3 3-3-3-4 1-1-4-3-2 2-4-1-4 4-1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 worldMap:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 profile:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-2a8 8 0 0 1 16 0v2',
 towerTravel:'M5 22V10L3 7V2h4v3h3V2h4v3h3V2h4v5l-2 3v12zM10 22v-6h4v6M9 11h6',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
 reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',more:'M5 12h1m5 0h1m5 0h1',back:'M14 5l-7 7 7 7M7 12h14',star:'M12 1c1.7 6.7 4.3 9.3 11 11-6.7 1.7-9.3 4.3-11 11C10.3 16.3 7.7 13.7 1 12 7.7 10.3 10.3 7.7 12 1Z'
};
function Glyph({id}:{id:keyof typeof paths}){return <svg viewBox="0 0 24 24" aria-hidden="true" fill={id==='star'?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]}/></svg>}
type Props={open:boolean;onToggle:()=>void;onChoose:(id:HudDestination)=>void;audio:boolean;gold:number;cards:number;items:number;team:number;quests:number;hostRef:RefObject<HTMLDivElement>;buttonRef:RefObject<HTMLButtonElement>};
export function RadialHud({open,onToggle,onChoose,audio,gold,cards,items,team,quests,hostRef,buttonRef}:Props){
 const [more,setMore]=useState(false);
 useEffect(()=>{if(!open)setMore(false);},[open]);
 const counts:Partial<Record<HudDestination,string|number>>={squad:`${team}/2`,collection:cards,inventory:items,journal:quests||undefined};
 const entries=more?hudMore():HUD_MAIN;
 return <div ref={hostRef} className="radial-hud" data-open={open}>
  <button type="button" className="radial-trigger" ref={buttonRef} aria-label={open?'Закрыть меню':'Открыть меню'} aria-expanded={open} aria-controls="world-radial-navigation" onClick={onToggle}><Glyph id="star"/><span>{open?'Закрыть':'Меню'}</span></button>
  <UiPresence open={open} kind="popover"><nav id="world-radial-navigation" className="radial-navigation" aria-label="Разделы игры">
   <svg className="radial-arc" viewBox="0 0 90 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hud-arc-gold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ce994b" stopOpacity="0"/><stop offset=".48" stopColor="#ffe9a7"/><stop offset="1" stopColor="#ce994b" stopOpacity="0"/></linearGradient></defs><path d="M4 2Q85 54 85 150T4 298" fill="none" stroke="url(#hud-arc-gold)" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>
   <div className="radial-wallet" title="Золотые монеты">◉ <b>{gold.toLocaleString('ru-RU')}</b></div>
   <div className="radial-entries" data-page={more?'more':'main'}>{entries.map(id=><button type="button" key={id} className={`radial-link${id==='reset'?' radial-danger':''}`} onClick={()=>onChoose(id)} aria-pressed={id==='audio'?audio:undefined}><Glyph id={id}/><span>{id==='audio'?(audio?'Звук включён':'Звук выключен'):HUD_LABELS[id]}</span>{counts[id]!==undefined&&<small>{counts[id]}</small>}</button>)}</div>
   <button type="button" className="radial-secondary" onClick={()=>setMore(v=>!v)}><Glyph id={more?'back':'more'}/>{more?'Основные разделы':'Ещё разделы'}</button>
  </nav></UiPresence>
 </div>;
}

/** Quick access uses the same eligibility and modal handling as the original menu. */
export function TowerTravelShortcut({disabled,onOpen}:{disabled:boolean;onOpen:(opener:HTMLButtonElement)=>void}){
 return <button type="button" className="tower-travel-shortcut" disabled={disabled} aria-label="Перемещение по башне" title="Перемещение по башне" onClick={e=>onOpen(e.currentTarget)}><Glyph id="towerTravel"/><span>Этажи</span></button>;
}
