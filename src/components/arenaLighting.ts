import type {FxAnchor,FxFrame,FxFeedback} from './cinematicFx.ts';
import {skillFlight} from './skillChoreography.ts';

// Presentation-only 2D light spill. The same anchors and delivery clock as the
// spell renderer are used; light never decides damage or changes game state.
export type ArenaLight={x:number;y:number;floor:number;r:number;color:string;power:number;kind:'charge'|'travel'|'impact'|'ward'|'status'|'arrival';};
export type LightMask={x:number;y:number;width:number;height:number};
const unit=(v:number)=>Math.max(0,Math.min(1,v));
const lightSmooth=(v:number)=>{const t=unit(v);return t*t*(3-2*t);};
const pulse=(p:number,a:number,b:number)=>Math.sin(Math.PI*unit((p-a)/(b-a)))**2;
const lightMix=(a:number,b:number,t:number)=>a+(b-a)*t;
const rgb=(hex:string)=>/^#[0-9a-f]{6}$/i.test(hex)?[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]:[166,214,255];
const ink=(col:string,a:number)=>`rgba(${rgb(col).join(',')},${unit(a)})`;
export const LIGHT_BUDGET={standard:6,low:2} as const;
export function arenaLights(f:FxFrame):ArenaLight[]{
 if(f.reduced)return []; // no additional dynamic lighting in reduced motion
 const {actor:a,target:b,delivery}=f;
 const p=unit(f.progress),dir=b.x>=a.x?1:-1,lights:ArenaLight[]=[];
 const add=(a:FxAnchor,color:string,power:number,kind:ArenaLight['kind'],radius=1)=>{
  if(power>.001&&Number.isFinite(a.x+a.y+a.floor+a.r)&&a.r>0)lights.push({...a,color,power:Math.min(.62,power),r:a.r*radius,kind});
 };
 const boost=f.heavy?1.2:1,base=f.texture==='shards'?.65:f.texture==='leaves'?.82:1;
 if(f.switching)add(a,f.light,pulse(p,0,1)*.34,'arrival',1.18);
 if(f.cast){
  const charge=pulse(p,0,f.guard?.92:.5);
  if(f.guard||!f.attack)add(a,f.light,charge*.36,'ward',1.26);
  else add({...a,x:a.x+dir*a.r*.25},f.light,charge*.35*base*boost*(delivery==='contact'?.55:1),'charge',1.12);
 }
 if(f.attack&&p<.5){
  if(delivery==='projectile'&&p>=.22){
   const t=unit((p-.22)/.28),at=(q:number)=>f.cue?skillFlight(a,b,q,f.cue.flight,f.cue.tilt):[lightMix(a.x,b.x,q),lightMix(a.y,b.y,q)-Math.sin(q*Math.PI)*Math.min(26,a.r*.24)];
   for(const [offset,strength,scale] of [[0,.48,1.3],[.11,.22,.85],[.23,.11,.7]] as const){
    if(f.low&&offset>0)continue;const q=Math.max(0,t-offset),[x,y]=at(q);
    add({x,y,floor:lightMix(a.floor,b.floor,q),r:lightMix(a.r,b.r,q)},f.light,strength*lightSmooth(t*6)*base*boost,'travel',scale);
   }
  }else if(delivery==='beam'&&p>=.26){
   const t=unit((p-.26)/.24),power=lightSmooth(t*5)*base*boost;
   for(const q of f.low?[t]:[t,t*.5,t*.18])add({x:lightMix(a.x,b.x,q),y:lightMix(a.y,b.y,q),floor:lightMix(a.floor,b.floor,q),r:lightMix(a.r,b.r,q)},f.light,power*(q===t?.46:.19),'travel',1.1);
  }else if(delivery==='target'&&p>=.15){
   const t=unit((p-.15)/.35);add({...b,y:b.y-b.r*(1-t)*.65},f.light,lightSmooth(t)*.43*base*boost,'travel',1.3);
  }
 }
 if(f.feedback!==null){
  const t=unit(f.feedback),fade=(1-lightSmooth(t))*lightSmooth(t/.075+.35); // soft attack and decay, no strobe
  const hit=(anchor:FxAnchor,h:FxFeedback)=>{
   if(h.attack)add(anchor,f.light,fade*.56*boost*base,'impact',1.6+t*.35);
   if(h.shieldHit||h.shieldGain||h.broken)add(anchor,'#a9eaff',fade*.46,'ward',1.45);
   if(h.heal)add(anchor,'#9bffd0',fade*.44,'ward',1.4);
   if(h.status||h.otherHit)add(anchor,h.status==='burn'?'#ff8b49':h.status==='bleed'?'#ef7a8a':'#d7c4f7',fade*.27,'status',1.1);
  };
  hit(a,f.own);hit(b,f.other);
 }
 // Budget by contribution, not side; weakest trail lights fall off first.
 return lights.sort((a,b)=>b.power-a.power).slice(0,f.low?LIGHT_BUDGET.low:LIGHT_BUDGET.standard);
}
function softLight(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,power:number){
 if(rx<=0||ry<=0||power<=.001)return;
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,ink(color,power));g.addColorStop(.24,ink(color,power*.72));g.addColorStop(.56,ink(color,power*.22));g.addColorStop(1,ink(color,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
// Render on a separate transparent screen-blended canvas. Floor spill is flattened
// in perspective, body/scene spill is wider and weaker; HUD regions stay untouched.
export function drawArenaLighting(c:CanvasRenderingContext2D,f:FxFrame,masks:readonly LightMask[]=[]){
 const lights=arenaLights(f);if(!lights.length)return;
 c.save();c.globalCompositeOperation='screen';
 for(const l of lights){
  const elevation=Math.max(0,l.floor-l.y)/l.r,falloff=1/(1+elevation*.42);
  softLight(c,l.x,l.floor,l.r*1.72,l.r*.32,l.color,l.power*.82*falloff);
  softLight(c,l.x,l.y,l.r*1.47,l.r*1.22,l.color,l.power*.58);
  if(!f.low&&l.kind==='impact')softLight(c,l.x,l.y,l.r*2.7,l.r*1.9,l.color,l.power*.15);
 }
 c.restore();
 for(const m of masks)c.clearRect(m.x,m.y,m.width,m.height);
}
