import {useEffect,useRef,useState} from 'react';
import {useUiInteractive} from './UiPresence';
import {CHARACTER_ART} from './characterAssets';
import {characterForNpc} from './characterVisual';
import {INTRO_PAGES,npcConversation,serviceGreeting} from './dialogueModel';
import type {CityNpc,Zone} from '../game/world';
import type {Bag} from '../game/inventory';
import type {Progress} from '../game/battle';

function useContinue(next:()=>void,enabled=true){
 const interactive=useUiInteractive();const latest=useRef(next);latest.current=next;
 useEffect(()=>{if(!interactive||!enabled)return;const handle=(e:KeyboardEvent)=>{if(!(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))&&e.code==='KeyE'&&!e.repeat&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();latest.current();}};document.addEventListener('keydown',handle);return()=>document.removeEventListener('keydown',handle);},[interactive,enabled]);
}
export function IntroScene({onFinish}:{onFinish:()=>void}){
 const [page,setPage]=useState(0);const next=()=>page<INTRO_PAGES.length-1?setPage(p=>Math.min(p+1,INTRO_PAGES.length-1)):onFinish();useContinue(next);
 const scene=INTRO_PAGES[page];
 return <section className="overlay-panel story-intro" role="dialog" aria-modal="true" aria-label="Вступление"><div className="intro-letterbox" aria-hidden="true"/><div key={page} className="intro-chapter"><span className="intro-star">✦</span><small>ПРОЛОГ · {page+1}/{INTRO_PAGES.length}</small><h2>{scene.title}</h2><p>{scene.text}</p></div><div className="intro-controls"><button type="button" className="subtle" onClick={onFinish}>Пропустить вступление</button><button type="button" className="primary" onClick={next}><kbd>E</kbd> {page===INTRO_PAGES.length-1?'Встретить Ардена':'Продолжить'} ›</button></div></section>;
}
export default function NpcDialogue({npc,zone,bag,progress,onAdvance,onService,onClose,services=false}:{npc:CityNpc;zone:Zone;bag:Bag;progress:Progress;onAdvance:(step:number)=>void;onService:()=>void;onClose:()=>void;services?:boolean}){
 const model=npcConversation(npc,zone,bag,progress);const [page,setPage]=useState(0);const index=Math.min(page,model.pages.length-1),last=index===model.pages.length-1;
 const finish=()=>{if(model.step!==null)onAdvance(model.step);else onService();};
 const next=()=>last?finish():setPage(p=>Math.min(p+1,model.pages.length-1));useContinue(next,!services);
 const art=characterForNpc(zone,npc.id);
 return <section className={`overlay-panel narrative-dialogue${services?" narrative-docked":""}`} role="dialog" aria-modal={services?undefined:true} aria-label={`Разговор: ${npc.name}`}><div className="narrative-frame" aria-hidden="true"/><div className="narrative-chapter"><span>✦</span> {services?npc.role:model.title} <span>✦</span></div>{art&&<div className="narrative-portrait"><img src={CHARACTER_ART[art]} alt={npc.name}/></div>}<div className="narrative-content"><div className="narrative-speaker"><span>✦</span><h2>{npc.name}</h2><small>{npc.role}</small></div><p key={index} className="narrative-line" aria-live="polite">{services?serviceGreeting(npc,zone,bag,progress):model.pages[index]}</p><div className="narrative-controls">{!services&&<span className="narrative-pages" aria-label={`Реплика ${index+1} из ${model.pages.length}`}>{model.pages.map((_,i)=><i key={i} data-active={i===index}/>)}<small>{index+1}/{model.pages.length}</small></span>}<button type="button" className="narrative-exit" onClick={onClose}>Уйти</button>{!services&&!last&&<button type="button" className="narrative-exit" onClick={()=>setPage(model.pages.length-1)}>К последней реплике</button>}{!services&&model.step===null&&!last&&<button type="button" className="subtle" onClick={onService}>Сразу к услугам</button>}{!services&&<button type="button" className="primary narrative-next" onClick={next}><kbd>E</kbd> {last?`${model.action}${model.gold?` · ${model.gold} ◉`:''}`:'Продолжить'} ›</button>}{services&&<small className="gold">✓ Советы учтены</small>}</div></div></section>;
}
