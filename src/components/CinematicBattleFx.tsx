import {useLayoutEffect,useRef,type RefObject} from 'react';
import type {Beast,VisualPhase} from '../game/battle.ts';
import type {Settings} from '../game/settings.ts';
import {describeFx,FX_COLORS} from './battleMotion.ts';
import {fxTexture,impactPresentation} from './elementalFx.ts';
import {skillChoreography} from './skillChoreography.ts';
import {drawCombatVfx,clamp01,type FxAnchor,type FxFrame} from './cinematicFx.ts';
import {drawArenaLighting} from './arenaLighting.ts';
import {physicalCue} from './physicalFx.ts';
import {vfxPixelRatio,vfxProgress,shouldRenderVfx} from './vfxRuntime.ts';
import {hasBossCinematic,bossTiming,drawBossCinematic} from './bossCinematic.ts';
import {battleStageGeometry,vfxOverscan} from './battleStage.ts';

export function CinematicBattleFx({arenaRef,phase,actingBeast,impacted,duration,contact,settings}:{arenaRef:RefObject<HTMLDivElement>;phase:VisualPhase;actingBeast:Beast;impacted:boolean;duration:number;contact:number;settings:Settings}){
 const canvasRef=useRef<HTMLCanvasElement>(null),lightRef=useRef<HTMLCanvasElement>(null),bossRef=useRef<HTMLCanvasElement>(null),hitAt=useRef<number|null>(null);
 useLayoutEffect(()=>{hitAt.current=impacted?performance.now():null;},[impacted,phase]);
 useLayoutEffect(()=>{
  const arena:HTMLDivElement|null=arenaRef.current,canvas=canvasRef.current;if(!arena||!canvas)return;
  const c=canvas.getContext('2d');if(!c)return; // Existing vector effects remain as fallback.
  const reduced=settings.motion==='reduced'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low=settings.quality==='low';
  const light=lightRef.current,lightDpr=low?.65:1;let lc=light&&!reduced?light.getContext('2d'):null;
  const cue=skillChoreography(actingBeast.id,phase.action,actingBeast.trial);
  const physical=physicalCue(actingBeast,phase.action);
  const boss=bossRef.current;let bc=boss&&!reduced&&hasBossCinematic(cue,phase.bossBurst)?boss.getContext('2d'):null;
  const resetShake=()=>arena.style.removeProperty('--boss-shake');
  const fx=describeFx(phase,phase.side,actingBeast),opposite=phase.side==='ally'?'enemy':'ally';
  const feedback=(side:VisualPhase['side'])=>({...impactPresentation(phase,side,true),shieldGain:phase.action!=='switch'&&(side==='ally'?phase.allyShieldDelta:phase.enemyShieldDelta)>0});
  let actor:FxAnchor|undefined,target:FxAnchor|undefined,width=0,height=0,padX=0,padY=0;
  const clear=(ctx:CanvasRenderingContext2D|null)=>ctx?.clearRect(-padX,-padY,width+2*padX,height+2*padY);
  const measure=()=>{
   const box=arena.getBoundingClientRect();width=arena.clientWidth;height=arena.clientHeight;if(!width||!height)return;
   const pad=vfxOverscan(width,height);padX=pad.x;padY=pad.y;
   const expandedW=width+2*padX,expandedH=height+2*padY;
   const dpr=vfxPixelRatio(expandedW,expandedH,window.devicePixelRatio,low);
   const size=(el:HTMLCanvasElement,ctx:CanvasRenderingContext2D,ratio:number)=>{
    el.style.left=`${-padX}px`;el.style.top=`${-padY}px`;el.style.width=`${expandedW}px`;el.style.height=`${expandedH}px`;
    el.width=Math.max(1,Math.floor(expandedW*ratio));el.height=Math.max(1,Math.floor(expandedH*ratio));
    const sx=el.width/expandedW,sy=el.height/expandedH;ctx.setTransform(sx,0,0,sy,padX*sx,padY*sy);
   };
   size(canvas,c,dpr);
   if(light&&lc)size(light,lc,Math.min(lightDpr,dpr));
   if(boss&&bc)size(boss,bc,Math.min(lightDpr,dpr));
   const anchor=(side:VisualPhase['side']):FxAnchor|undefined=>{
    const stages=Array.from(arena.querySelectorAll<HTMLElement>(`.fighter.${side} .art-stage`));
    const stage=side==='ally'&&phase.allyId?stages.find(x=>x.closest<HTMLElement>('.fighter')?.dataset.beast===phase.allyId):stages[0];if(!stage)return;
    const rect=stage.getBoundingClientRect(),scale=Number(getComputedStyle(stage).getPropertyValue('--beast-scale'))||1;
    const fighter=stage.closest<HTMLElement>('.fighter');
    const g=battleStageGeometry(stage.clientWidth,stage.clientHeight,scale,fighter?.dataset.beast,fighter?.dataset.trial),offsetY=rect.top-box.top-arena.clientTop;
    return {x:rect.left-box.left-arena.clientLeft+rect.width/2,y:offsetY+g.center,floor:offsetY+g.ground,r:g.r,shieldRadius:g.diameter/2,shieldY:offsetY+g.shieldCenter};
   };
   actor=anchor(phase.side);target=anchor(opposite);
  };
  measure();if(!actor||!target)return;
  arena.dataset.cinematicFx='true';
  const observer=new ResizeObserver(measure);observer.observe(arena);
  for(const stage of arena.querySelectorAll<HTMLElement>('.fighter .art-stage'))observer.observe(stage);
  const start=performance.now(),feedbackMs=Math.max(1,Math.min(560,duration-contact-30));let raf=0,last=-Infinity,disposed=false;
  const frame=(now:number)=>{
   if(disposed)return;
   if(shouldRenderVfx(now,last,settings.frameLimit==='30',document.hidden)){
    last=now;clear(c);clear(lc);clear(bc);
    if(actor&&target){const hit=hitAt.current,elapsed=now-start;
     // Flight may approach the target, but only the authoritative impact prop unlocks feedback.
     const progress=vfxProgress(elapsed,duration,contact,hit!==null);
     const f:FxFrame={actor,target,texture:fxTexture(phase.element,fx.move?.motif),light:physical?.color??fx.move?.light??FX_COLORS[phase.element],glow:physical?.color??fx.move?.glow??FX_COLORS[phase.element],delivery:fx.melee?'contact':fx.projectile?'projectile':fx.beam?'beam':fx.targeted?'target':fx.cast?'aura':'none',heavy:phase.action==='heavy',cast:fx.cast,attack:phase.attack,guard:fx.cast&&!phase.attack&&(phase.action==='guard'||(phase.side==='ally'?phase.allyShieldDelta:phase.enemyShieldDelta)>0),switching:phase.action==='switch',progress,feedback:hit===null?null:clamp01((now-hit)/feedbackMs),own:feedback(phase.side),other:feedback(opposite),physical,bossBurst:phase.bossBurst,low,reduced,cue};
     if(bc){try{drawBossCinematic(bc,f,width,height);const shake=bossTiming(f).shake;if(Math.abs(shake)>.01)arena.style.setProperty('--boss-shake',`${shake.toFixed(2)}px`);else resetShake();}catch{clear(bc);bc=null;resetShake();}}
     if(lc){try{drawArenaLighting(lc,f);}catch{clear(lc);lc=null;}}
     try{drawCombatVfx(c,f);}catch{delete arena.dataset.cinematicFx;clear(c);clear(lc);clear(bc);resetShake();return;}
    }
   }
   if(now-start<duration+feedbackMs)raf=requestAnimationFrame(frame);else {clear(c);clear(lc);clear(bc);resetShake();}
  };
  raf=requestAnimationFrame(frame);
  return ()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();delete arena.dataset.cinematicFx;clear(c);clear(lc);clear(bc);resetShake();};
 },[arenaRef,phase,actingBeast,duration,contact,settings.quality,settings.motion,settings.frameLimit]);
 const bossCue=skillChoreography(actingBeast.id,phase.action,actingBeast.trial);
 return <>{hasBossCinematic(bossCue,phase.bossBurst)&&<canvas ref={bossRef} className="boss-cinematic-layer" aria-hidden="true"/>}<canvas ref={lightRef} className="cinematic-arena-light" aria-hidden="true"/><canvas ref={canvasRef} className="cinematic-battle-fx" aria-hidden="true"/></>;
}
