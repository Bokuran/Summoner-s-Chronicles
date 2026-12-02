import type {FxAnchor,FxFrame} from './cinematicFx.ts';
import type {Beast,VisualPhase} from '../game/battle.ts';
import {motionProfile} from './battleMotion.ts';
import {textureStamp,type ParticleMaterial} from './particleTextures.ts';

// Physical presentation only: weapon identity is read from the resolved actor.
export type PhysicalCue={id:string;style:'claw'|'pierce'|'crush'|'blade'|'facet'|'air';color:string;material:ParticleMaterial;strokes:number;reach:number};
const WEAPON_FX:Readonly<Record<string,PhysicalCue>>={
 claws:{id:'claws',style:'claw',color:'#f0ae71',material:'sparks',strokes:3,reach:.86},
 fang:{id:'fang',style:'pierce',color:'#d7e9ff',material:'sparks',strokes:2,reach:1.04},
 hammer:{id:'hammer',style:'crush',color:'#f0c389',material:'dust',strokes:1,reach:1.22},
 runeblade:{id:'runeblade',style:'blade',color:'#b8a4ff',material:'astral',strokes:2,reach:1.18},
 facetTalon:{id:'facetTalon',style:'facet',color:'#8cdef1',material:'crystal',strokes:4,reach:.98},
};
const BASIC_FX:Readonly<Record<string,PhysicalCue>>={
 heavy:{id:'heavy',style:'crush',color:'#dfbd9e',material:'dust',strokes:1,reach:1},
 agile:{id:'agile',style:'claw',color:'#e4e6d7',material:'sparks',strokes:2,reach:.78},
 air:{id:'air',style:'air',color:'#c6e7ed',material:'gust',strokes:2,reach:1.02},
 ground:{id:'ground',style:'claw',color:'#ded2b7',material:'sparks',strokes:1,reach:.86},
};
export function physicalCue(beast:Beast,action:VisualPhase['action']):PhysicalCue|undefined{
 if(action==='attack')return BASIC_FX[motionProfile(beast)];
 const weapon=beast.gear?.weapon;
 return action==='weapon'&&weapon&&Object.hasOwn(WEAPON_FX,weapon)?WEAPON_FX[weapon]:undefined;
}
export const physicalProfiles=[...Object.values(BASIC_FX),...Object.values(WEAPON_FX)];
const physicalUnit=(t:number)=>Math.max(0,Math.min(1,t));
const physicalInk=(col:string,a:number)=>`rgba(${parseInt(col.slice(1,3),16)},${parseInt(col.slice(3,5),16)},${parseInt(col.slice(5,7),16)},${physicalUnit(a)})`;
// A tapered, textured strike at the actual target rather than a spell glyph.
export function drawPhysicalImpact(c:CanvasRenderingContext2D,a:FxAnchor,f:FxFrame,t:number,dir:number,blocked=false){
 const cue=f.physical;if(!cue)return;
 const decay=(1-physicalUnit(t))**1.7;if(decay<.002)return;
 const r=a.r*cue.reach,power=decay*(blocked?.45:1),count=f.low?5:12;
 c.save();c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);g.addColorStop(0,physicalInk(cue.color,power*.3));g.addColorStop(.4,physicalInk(cue.color,power*.13));g.addColorStop(1,physicalInk(cue.color,0));c.fillStyle=g;c.fillRect(a.x-r,a.y-r,r*2,r*2);
 if(!f.reduced){
  const spread=.45+physicalUnit(t)*.5;
  for(let i=0;i<cue.strokes;i++){
   const off=(i-(cue.strokes-1)/2)*r*.16;
   c.save();c.translate(a.x,a.y+off);c.scale(dir,1);
   const x0=-r*(cue.style==='pierce'?.94:.7)*spread,x1=r*(cue.style==='pierce'?.94:.7)*spread,y0=cue.style==='crush'?-r*.75:cue.style==='pierce'?-r*.16:cue.style==='air'?r*.24:-r*.47,y1=cue.style==='crush'?r*.66:cue.style==='pierce'?r*.16:cue.style==='air'?-r*.24:r*.38;
   const grad=c.createLinearGradient(x0,y0,x1,y1);grad.addColorStop(0,physicalInk(cue.color,0));grad.addColorStop(.43,physicalInk(cue.color,power*.55));grad.addColorStop(.64,physicalInk('#fff8eb',power*.85));grad.addColorStop(1,physicalInk(cue.color,0));
   c.beginPath();c.moveTo(x0,y0);if(cue.style==='facet'){c.lineTo(-r*.12,-r*.15);c.lineTo(r*.28,r*.03);c.lineTo(x1,y1);c.lineTo(r*.19,r*.12);}else {c.quadraticCurveTo(cue.style==='crush'?r*.15:0,cue.style==='blade'?-r*.77:cue.style==='air'?r*.46:-r*.25,x1,y1);c.quadraticCurveTo(0,cue.style==='blade'?-r*.35:cue.style==='air'?r*.22:r*.10,x0,y0);}c.closePath();c.fillStyle=grad;c.fill();c.restore();
  }
  if(cue.style==='crush'&&!blocked){c.beginPath();c.ellipse(a.x,a.floor,r*(.5+t*.7),r*(.09+t*.12),0,0,Math.PI*2);c.strokeStyle=physicalInk(cue.color,power*.38);c.lineWidth=2;c.stroke();}
 }
 c.restore();
 if(!f.reduced)for(let i=0;i<count;i++){
  const angle=i*2.399963,dist=r*(.2+.65*t)*(.55+(i%5)*.11),x=a.x+Math.cos(angle)*dist,y=(cue.style==='crush'?a.floor:a.y)+Math.sin(angle)*dist*.65-r*t*.25;
  textureStamp(c,cue.material,cue.color,i,x,y,r*(.035+(i%3)*.018)*(cue.style==='crush'?2.3:1),r*.055,angle,power*.7,cue.material!=='dust');
 }
}
