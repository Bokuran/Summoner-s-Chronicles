import {useUiPresence,useUiInteractive} from './UiPresence';
import {UI_MOTION} from './uiMotion';
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
/** The popup lives outside clipped arena/overlay containers. No native title delays. */
export function SkillHint({name,details,children,className='',focusable=true}:{name:string;details:string;children:ReactNode;className?:string;focusable?:boolean}){
 const id=useId(),anchor=useRef<HTMLSpanElement>(null),popup=useRef<HTMLSpanElement>(null);
 const [hover,setHover]=useState(false),[focus,setFocus]=useState(false),[dismiss,setDismiss]=useState(false);
 const interactive=useUiInteractive();
 const open=interactive&&(hover||focus)&&!dismiss;
 const {phase,reduced}=useUiPresence(open,UI_MOTION.tooltip);
 useLayoutEffect(()=>{if(!open)return;const place=()=>{const a=anchor.current,p=popup.current;if(!a||!p)return;const r=a.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;const left=Math.max(8,Math.min(window.innerWidth-w-8,r.left+(r.width-w)/2));const top=Math.max(8,Math.min(window.innerHeight-h-8,r.top-h-8>=8?r.top-h-8:r.bottom+8));p.style.left=`${left}px`;p.style.top=`${top}px`;p.style.visibility='visible';};place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};},[open,name,details]);
 return <span ref={anchor} className={`skill-hint ${className}`} tabIndex={focusable?0:undefined} aria-label={name} aria-describedby={open?id:undefined} onMouseEnter={()=>{setHover(true);setDismiss(false);}} onMouseLeave={()=>setHover(false)} onFocus={e=>{setFocus(e.target.matches(':focus-visible'));setDismiss(false);}} onBlur={()=>setFocus(false)} onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();setDismiss(true);}}}>{children}{phase!=='hidden'&&createPortal(<span id={id} ref={popup} className="skill-tooltip" role="tooltip" data-ui-phase={phase} data-ui-reduced={reduced} aria-hidden={!open?true:undefined} style={{visibility:'hidden'}}><strong>{name}</strong><span>{details}</span></span>,anchor.current?.closest('dialog')??document.body)}</span>;
}
export function SkillAction({name,details,summary,icon,kind='',disabled,onClick,selected,comboHint}:{name:string;details:string;summary:string;icon:ReactNode;kind?:string;disabled:boolean;onClick:()=>void;selected?:boolean;comboHint?:string}){
 return <SkillHint name={name} details={details} className={`skill-cell ${kind}`} focusable={disabled}><button className={kind} disabled={disabled} aria-pressed={selected} data-planned={selected?'true':undefined} onClick={onClick}><span className="action-icon" aria-hidden="true">{icon}</span><strong>{name}</strong><small>{summary}</small>{comboHint&&<small className="skill-combo-hint">{comboHint}</small>}</button></SkillHint>;
}
