import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createUiExitGate,presencePhase,UI_MOTION} from './uiMotion';

export const UiMotionContext=createContext(false);
export const UiInteractionContext=createContext(true);
export const useUiReducedMotion=()=>useContext(UiMotionContext);
export const useUiInteractive=()=>useContext(UiInteractionContext);
export function useSystemReducedMotion(){
 const [system,setSystem]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useLayoutEffect(()=>{const query=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setSystem(query.matches);sync();query.addEventListener('change',sync);return()=>query.removeEventListener('change',sync);},[]);
 return system;
}
export function useUiPresence(open:boolean,exitMs:number=UI_MOTION.exit){
 const reduced=useUiReducedMotion();const [retained,setRetained]=useState(open);
 useLayoutEffect(()=>{
  if(open){setRetained(true);return;}
  if(reduced){setRetained(false);return;}
  if(!retained)return;
  const timer=window.setTimeout(()=>setRetained(false),exitMs);return()=>window.clearTimeout(timer);
 },[open,reduced,retained,exitMs]);
 return {phase:presencePhase(open,retained,reduced),reduced};
}
/** Retain the mounted subtree only for its exit animation, never its interactive state. */
export function UiPresence({open,identity='',kind,children}:{open:boolean;identity?:string;kind:'overlay'|'popover'|'notice';children:ReactNode}){
 const parentInteractive=useUiInteractive();const {phase,reduced}=useUiPresence(open);const previous=useRef({identity,children});const host=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{if(open)previous.current={identity,children};},[open,identity,children]);
 useLayoutEffect(()=>{const el=host.current;if(el)el.toggleAttribute('inert',phase==='closing');},[phase,identity]);
 if(phase==='hidden')return null;
 const content=open?{identity,children}:previous.current;
 return <div key={content.identity} ref={host} className="ui-presence" data-ui-kind={kind} data-ui-phase={phase} data-ui-reduced={reduced} aria-hidden={phase==='closing'?true:undefined}>{kind==='overlay'&&<div className="ui-modal-shade" aria-hidden="true"/>}<UiInteractionContext.Provider value={parentInteractive&&phase==='open'}>{content.children}</UiInteractionContext.Provider></div>;
}
/** Reward dialog remains modal during exit; commit is locked to a single click. */
export function useUiExitAction(action:()=>void){
 const reduced=useUiReducedMotion();const [closing,setClosing]=useState(false);const latest=useRef(action);
 const [gate]=useState(()=>createUiExitGate((fn,ms)=>window.setTimeout(fn,ms),id=>window.clearTimeout(id)));
 useLayoutEffect(()=>{latest.current=action;},[action]);
 useLayoutEffect(()=>()=>gate.dispose(),[gate]);
 useLayoutEffect(()=>{if(reduced&&closing)gate.flush();},[reduced,closing,gate]);
 const finish=()=>{if(gate.start(reduced,()=>latest.current())&&!reduced)setClosing(true);};
 return {closing,reduced,finish};
}
