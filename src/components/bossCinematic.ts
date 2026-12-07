import type {FxFrame,FxAnchor} from './cinematicFx.ts';
import type {LightMask} from './arenaLighting.ts';
import {textureStamp} from './particleTextures.ts';

// Presentation only. Twelve authored scenes; no battle timers or mutations.
export const BOSS_SCENES={
 'thornwarden:skill':'vines','thornwarden:heavy':'roots','thornwarden:ward':'throne',
 'aether:skill':'spear','aether:heavy':'skybreak','aether:ward':'crown',
 'echo-cordis:skill':'third','echo-cordis:heavy':'chord','echo-cordis:ward':'choir',
 'echo-noctyl:skill':'silence','echo-noctyl:heavy':'void','echo-noctyl:ward':'score',
} as const;
export type BossScene=typeof BOSS_SCENES[keyof typeof BOSS_SCENES]|'constellation';
export function hasBossCinematic(cue:FxFrame['cue'],burst:FxFrame['bossBurst']){
 return !!(burst?.kind==='star'&&!burst.interrupted||cue&&Object.hasOwn(BOSS_SCENES,cue.id));
}
const bossUnit=(x:number)=>Math.max(0,Math.min(1,x));
const bossSmooth=(x:number)=>{const t=bossUnit(x);return t*t*(3-2*t);};
const bossTau=2*Math.PI;
export function bossScene(f:FxFrame):BossScene|undefined{
 if(f.reduced||!f.cast||f.bossBurst?.interrupted)return;
 if(f.bossBurst?.kind==='star')return 'constellation';
 const id=f.cue?.id;if(!id||!Object.hasOwn(BOSS_SCENES,id))return;
 return BOSS_SCENES[id as keyof typeof BOSS_SCENES];
}
export function bossTiming(f:FxFrame){
 const scene=bossScene(f),p=bossUnit(f.progress),t=f.feedback===null?null:bossUnit(f.feedback);
 const charge=scene&&t===null?bossSmooth(p/.23)* (1-.18*bossSmooth((p-.35)/.15))*(f.bossBurst?.followup?.55:1):0;
 const landed=!!scene&&t!==null&&(f.own.attack||f.other.attack||f.own.shieldHit||f.other.shieldHit||f.own.broken||f.other.broken||f.own.shieldGain||f.other.shieldGain||f.own.heal||f.other.heal);
 const release=landed&&t!==null?(.82+.18*bossSmooth(t/.08))*(1-bossSmooth(t)):0;
 const veil=(f.heavy?.30:.15)*(charge+release*.85);
 const shake=f.heavy&&f.attack&&landed&&t!==null&&t>0&&t<.5&&!f.low?Math.sin(t*35)*Math.sin(Math.PI*bossUnit(t/.5))*(1-t)*4:0;
 return {scene,charge,release,veil,shake,landed};
}
function bossInk(color:string,a:number){const v=/^#[0-9a-f]{6}$/i.test(color)?color.slice(1):'e0cfff';return `rgba(${parseInt(v.slice(0,2),16)},${parseInt(v.slice(2,4),16)},${parseInt(v.slice(4,6),16)},${bossUnit(a)})`;}
function bossLine(c:CanvasRenderingContext2D,pts:readonly [number,number][],color:string,a:number,w=2){
 c.beginPath();c.moveTo(...pts[0]);for(const pt of pts.slice(1))c.lineTo(...pt);c.lineJoin='round';c.lineCap='round';c.strokeStyle=bossInk(color,a*.18);c.lineWidth=w*4;c.stroke();c.strokeStyle=bossInk(color,a*.85);c.lineWidth=w;c.stroke();
}
function bossRing(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,a:number,angle=0,start=0,end=bossTau){
 c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),angle,start,end);c.strokeStyle=bossInk(color,a*.18);c.lineWidth=7;c.stroke();c.strokeStyle=bossInk(color,a*.8);c.lineWidth=1.6;c.stroke();
}
function bossSeal(c:CanvasRenderingContext2D,a:FxAnchor,r:number,color:string,p:number,alpha:number,n:number){
 bossRing(c,a.x,a.floor,r,r*.27,color,alpha);bossRing(c,a.x,a.floor,r*.77,r*.21,color,alpha*.75);
 for(let i=0;i<n;i++){const t=i*bossTau/n+p*.8;const x=a.x+Math.cos(t)*r*.87,y=a.floor+Math.sin(t)*r*.24;bossLine(c,[[x-5,y],[x,y-4],[x+5,y],[x,y+4],[x-5,y]],color,alpha*.7,1.3);}
}
// Normal-blended canvas above the artwork: vignette and staged silhouettes.
// HUD masks are cut out after drawing. Core VFX remain on their existing layer.
export function drawBossCinematic(c:CanvasRenderingContext2D,f:FxFrame,width:number,height:number,masks:readonly LightMask[]=[]){
 const {scene,charge,release,veil}=bossTiming(f);if(!scene||(!charge&&!release)||width<=0||height<=0)return;
 const p=bossUnit(f.progress),t=bossUnit(f.feedback??0),a=f.actor,b=f.target,alpha=Math.min(1,charge+release),focus=f.attack?b:a;
 const r=Math.min(Math.max(a.r,b.r)*1.3,width*.24,height*.35),dir=b.x>=a.x?1:-1,n=f.low?5:9;
 const color=f.light,secondary=f.glow;
 c.save();try{
 const g=c.createRadialGradient(width*.5,height*.55,height*.1,width*.5,height*.55,Math.hypot(width,height)*.58);g.addColorStop(0,`rgba(5,8,19,${veil*.35})`);g.addColorStop(1,`rgba(4,6,16,${veil})`);c.fillStyle=g;c.fillRect(0,0,width,height);
 c.globalCompositeOperation='lighter';
 bossSeal(c,a,r*(f.heavy?1.18:.91),color,p,alpha*.65,n);
 if(f.attack&&charge)bossSeal(c,b,r*.9,color,-p,charge*.38,n);
 if(release)bossSeal(c,focus,r*(.95+t*.65),color,t,release*.9,n);
 // Four distinct motifs, with separate skill, heavy and ward choreography.
 if(scene==='constellation'){
  const stage=f.bossBurst?.stage??1, count=f.low?5:6+stage*2;
  const center=release?b:a, rr=r*(charge?1.1-.35*charge:.45+1.05*t);
  const points:[number,number][]=[];
  for(let i=0;i<count;i++){const angle=i*bossTau/count+p*.8;points.push([center.x+Math.cos(angle)*rr,center.y+Math.sin(angle)*rr*.68]);}
  for(let i=0;i<count;i++){
   const [x,y]=points[i],next=points[(i+2)%count],sz=3+stage;
   bossLine(c,[[x,y],next],secondary,alpha*.62,1.3);
   bossLine(c,[[x-sz,y],[x,y-sz],[x+sz,y],[x,y+sz],[x-sz,y]],color,alpha*.9,2);
   if(release)bossLine(c,[[center.x,center.y],[x,y]],color,release*.7,1.5);
  }
  bossRing(c,center.x,center.y,rr*1.1,rr*.8,color,alpha*.8,p);
  if(stage===3)bossRing(c,center.x,center.y,rr*.78,rr*.58,'#e5c4ff',alpha*.8,-p);
 }else if(scene==='vines'||scene==='roots'||scene==='throne'){
  const anchor=scene==='throne'?a:b,reach=scene==='roots'?1.65:scene==='throne'?1.25:1.05;
  for(let i=0;i<n;i++){const k=(i/(n-1)-.5)*2,xx=anchor.x+k*r*.95,yy=anchor.floor+Math.cos(k*Math.PI/2)*r*.14;
   const grow=scene==='throne'?alpha:charge*.35+release*.65, h=r*reach*grow*(.72+.28*Math.cos(i*2));
   const points:[[number,number],[number,number],[number,number],[number,number]]=[[xx,yy],[xx+k*r*.16,yy-h*.37],[xx-k*r*.2,yy-h*.76],[xx+k*r*.07,yy-h]];
   bossLine(c,points,secondary,alpha*.75,5);bossLine(c,points,color,alpha*.8,1.7);
   if(!f.low)textureStamp(c,'leaves',color,i%3,points[2][0],points[2][1],r*.14,r*.10,k,alpha*.75);
  }
 }else if(scene==='spear'||scene==='skybreak'||scene==='crown'){
  const x=scene==='crown'?a.x:b.x,y=scene==='crown'?a.y-r*.52:Math.max(height*.08,b.y-r*1.35);
  for(let i=0;i<n;i++){const k=(i/(n-1)-.5)*2,dx=k*r*.82,dy=Math.abs(k)*r*.25;
   if(scene==='crown'){bossLine(c,[[x+dx,y+dy],[x+dx*.92,y-r*.48*alpha+dy],[x+dx-r*.08,y+dy],[x+dx,y+dy]],color,alpha*.8,2);}
   else{const end=charge?y+r*.22*charge:b.y+r*.1;bossLine(c,[[x+dx,y+dy],[x+dx*.68,end],[x+dx*.35,end+r*.18*release]],color,alpha*(.55+.45*(1-Math.abs(k))),scene==='skybreak'?3.4:2);}
  }
  bossRing(c,x,y,r*1.04,r*.25,color,alpha*.7,0,p*2,p*2+bossTau*.86);
 }else if(scene==='third'||scene==='chord'||scene==='choir'){
  const anchor=scene==='choir'?a:b,count=scene==='third'?3:scene==='chord'?(f.low?4:7):5;
  for(let i=0;i<count;i++){const q=(i+1)/count,spread=scene==='choir'?q:q*(.7+t*.85);bossRing(c,anchor.x,anchor.y-r*.2,r*spread,r*spread*.73,color,alpha*(1-q*.55),q*.36*dir,p*3+q,p*3+q+bossTau*.78);}
  if(scene==='chord'&&release){for(let i=0;i<n;i++){const k=i*bossTau/n;bossLine(c,[[b.x+Math.cos(k)*r*.3,b.y+Math.sin(k)*r*.3],[b.x+Math.cos(k)*r*(.7+t),b.y+Math.sin(k)*r*(.7+t)]],color,release*.65,2);}}
 }else{
  const anchor=scene==='score'?a:b,x=anchor.x,y=anchor.y-r*.12,rr=r*(scene==='void'?1.12:.78)*( .75+alpha*.25);
  c.globalCompositeOperation='source-over';const hole=c.createRadialGradient(x,y,0,x,y,rr);hole.addColorStop(0,`rgba(6,3,18,${alpha*.65})`);hole.addColorStop(.56,`rgba(15,6,34,${alpha*.52})`);hole.addColorStop(1,'rgba(15,6,34,0)');c.fillStyle=hole;c.fillRect(x-rr,y-rr,rr*2,rr*2);c.globalCompositeOperation='lighter';
  for(let i=0;i<(f.low?3:5);i++){const k=i*.39,angle=p*2*dir+i*1.25;bossRing(c,x,y,rr*(.62+k*.3),rr*(.3+k*.12),color,alpha*(.8-i*.11),angle,angle,angle+bossTau*.78);}
  if(scene==='void')for(let i=0;i<n;i++){const q=i*bossTau/n+p;bossLine(c,[[x+Math.cos(q)*rr*.63,y+Math.sin(q)*rr*.63],[x+Math.cos(q+.16)*rr*.91,y+Math.sin(q+.16)*rr*.91],[x+Math.cos(q-.07)*rr*1.22,y+Math.sin(q-.07)*rr*1.22]],secondary,alpha*.7,2.4);}
 }
 if(release&&!f.low)textureStamp(c,f.texture==='leaves'?'dust':'astral',color,0,focus.x,focus.floor,r*(1.6+t),r*.42,0,release*.65);
 }finally{c.restore();}
 for(const m of masks)c.clearRect(m.x,m.y,m.width,m.height);
}
