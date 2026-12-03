import {useUiPresence,useUiInteractive} from './UiPresence';
import {UI_MOTION} from './uiMotion';
import {useId,useLayoutEffect,useRef,useState,type ReactNode,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {tooltipPlacement} from './tooltipPlacement';
/** The popup lives outside clipped arena/overlay containers. No native title delays. */
export function SkillHint({name,details,children,className='',focusable=true,style,statusKey}:{name:string;details:string;children:ReactNode;className?:string;focusable?:boolean;style?:CSSProperties;statusKey?:string}){
 const id=useId(),anchor=useRef<HTMLSpanElement>(null),popup=useRef<HTMLSpanElement>(null);
 const [hover,setHover]=useState(false),[focus,setFocus]=useState(false),[touch,setTouch]=useState(false),[dismiss,setDismiss]=useState(false);
 const interactive=useUiInteractive();
 const open=interactive&&(hover||focus||touch)&&!dismiss;
 const {phase,reduced}=useUiPresence(open,UI_MOTION.tooltip);
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{
   const a=anchor.current,p=popup.current;if(!a||!p)return;
   const {left,top}=tooltipPlacement(a.getBoundingClientRect(),{width:p.offsetWidth,height:p.offsetHeight},{width:window.innerWidth,height:window.innerHeight});
   p.style.left=`${left}px`;p.style.top=`${top}px`;p.style.visibility='visible';
  };
  place();const observer=new ResizeObserver(place);
  if(anchor.current)observer.observe(anchor.current);if(popup.current)observer.observe(popup.current);
  window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{observer.disconnect();window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
 },[open,phase,name,details]);
 useLayoutEffect(()=>{if(!touch)return;const close=(e:PointerEvent)=>{if(!anchor.current?.contains(e.target as Node))setTouch(false);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[touch]);
 return <span ref={anchor} className={`skill-hint ${className}`} style={style} data-status={statusKey} tabIndex={focusable?0:undefined} aria-label={name} aria-describedby={open?id:undefined} onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){setHover(true);setDismiss(false);}}} onPointerLeave={()=>setHover(false)} onPointerDown={e=>{if(focusable&&e.pointerType==='touch'){setTouch(v=>!v);setDismiss(false);}}} onFocus={e=>{setFocus(e.target.matches(':focus-visible'));setDismiss(false);}} onBlur={()=>setFocus(false)} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setDismiss(true);setTouch(false);}}}>{children}{phase!=='hidden'&&createPortal(<span id={id} ref={popup} className="skill-tooltip" role="tooltip" data-ui-phase={phase} data-ui-reduced={reduced} aria-hidden={!open?true:undefined} style={{visibility:'hidden'}}><strong>{name}</strong><span>{details}</span></span>,anchor.current?.closest('dialog')??document.body)}</span>;
}
export function SkillAction({name,details,summary,icon,kind='',disabled,onClick,selected,comboHint}:{name:string;details:string;summary:string;icon:ReactNode;kind?:string;disabled:boolean;onClick:()=>void;selected?:boolean;comboHint?:string}){
 return <SkillHint name={name} details={details} className={`skill-cell ${kind}`} focusable={disabled}><button className={kind} disabled={disabled} aria-pressed={selected} data-planned={selected?'true':undefined} onClick={onClick}><span className="action-icon" aria-hidden="true">{icon}</span><strong>{name}</strong><small>{summary}</small>{comboHint&&<small className="skill-combo-hint">{comboHint}</small>}</button></SkillHint>;
}
