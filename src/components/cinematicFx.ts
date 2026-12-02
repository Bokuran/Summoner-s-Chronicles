import type {FxTexture} from './elementalFx.ts';
import {textureStamp,type ParticleMaterial} from './particleTextures.ts';
import {drawPhysicalImpact,type PhysicalCue} from './physicalFx.ts';
import {skillFlight,type SkillChoreography} from './skillChoreography.ts';

// Stateless, deterministic Canvas 2D choreography. No game state, audio or timers.
export type FxAnchor={x:number;y:number;floor:number;r:number;shieldRadius?:number;shieldY?:number};
export type FxDelivery='contact'|'projectile'|'target'|'beam'|'aura'|'none';
export type FxFeedback={attack:boolean;shieldHit:boolean;broken:boolean;heal:boolean;status?:'burn'|'bleed'|'self';otherHit:boolean;shieldGain:boolean};
export type FxFrame={actor:FxAnchor;target:FxAnchor;texture:FxTexture;light:string;glow:string;delivery:FxDelivery;heavy:boolean;cast:boolean;attack:boolean;guard:boolean;switching:boolean;progress:number;feedback:number|null;own:FxFeedback;other:FxFeedback;low:boolean;reduced:boolean;cue?:SkillChoreography;textured?:boolean;physical?:PhysicalCue};
const TAU=Math.PI*2;
export const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>1-Math.pow(1-clamp01(n),3);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const envelope=(t:number,a:number,b:number)=>Math.sin(Math.PI*clamp01((t-a)/(b-a)));
export function flightProgress(progress:number){return clamp01((progress-.22)/.28);}
export function particleBudget(heavy:boolean,low:boolean){return low?(heavy?22:14):(heavy?48:30);}
function rnd(i:number,s:number){const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n);}
function rgba(hex:string,alpha:number){const v=/^#[0-9a-f]{6}$/i.test(hex)?hex.slice(1):'b6dfff';return `rgba(${parseInt(v.slice(0,2),16)},${parseInt(v.slice(2,4),16)},${parseInt(v.slice(4,6),16)},${clamp01(alpha)})`;}
function glow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,power:number,core=false){
 if(power<=.001||rx<=0||ry<=0)return;
 c.save();c.translate(x,y);c.scale(rx,ry);c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(core?'#ffffff':color,power*.85));g.addColorStop(.14,rgba(color,power*.65));g.addColorStop(.46,rgba(color,power*.18));g.addColorStop(1,rgba(color,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function line(c:CanvasRenderingContext2D,points:readonly [number,number][],color:string,width:number,alpha:number){
 if(points.length<2||alpha<=.001)return;
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.strokeStyle=rgba(color,alpha*.20);c.lineWidth=width*3.8;c.stroke();c.strokeStyle=rgba(color,alpha*.62);c.lineWidth=width*1.65;c.stroke();c.strokeStyle=rgba('#fff8eb',alpha*.85);c.lineWidth=Math.max(.65,width*.45);c.stroke();c.restore();
}
function ellipse(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,alpha:number,angle=0,start=0,end=TAU,width=1.5){
 if(alpha<=.001)return;c.save();c.globalCompositeOperation='lighter';c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),angle,start,end);c.strokeStyle=rgba(color,alpha*.24);c.lineWidth=width*5;c.stroke();c.strokeStyle=rgba(color,alpha*.8);c.lineWidth=width;c.stroke();c.restore();
}
function seal(c:CanvasRenderingContext2D,a:FxAnchor,color:string,t:number,alpha:number){
 const r=a.r;glow(c,a.x,a.floor,r*1.45,r*.36,color,alpha*.65);
 ellipse(c,a.x,a.floor,r*(.83+t*.13),r*.22,color,alpha,0,0,TAU,1.8);
 ellipse(c,a.x,a.floor,r*.67,r*.16,color,alpha*.45,0,0,TAU,1);
 for(let i=0;i<12;i++){const angle=i*TAU/12+t*.5;const x=a.x+Math.cos(angle)*r*.77,y=a.floor+Math.sin(angle)*r*.2;line(c,[[x-3,y],[x,y-2],[x+3,y]],color,.85,alpha*.6);}
}
function shield(c:CanvasRenderingContext2D,a:FxAnchor,color:string,t:number,alpha:number,broken=false){
 const r=(a.shieldRadius??a.r*1.15)*(broken?1+t*.3:1),ry=r; const y=a.shieldY??a.floor-r*.88;
 c.save();c.translate(a.x,y);c.scale(r,ry);const g=c.createRadialGradient(-.28,-.38,.05,0,0,1);g.addColorStop(0,rgba(color,.025*alpha));g.addColorStop(.69,rgba(color,.055*alpha));g.addColorStop(.91,rgba(color,.20*alpha));g.addColorStop(1,rgba('#f4fdff',.30*alpha));c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore();
 ellipse(c,a.x,y,r,ry,color,alpha*.85,0,0,TAU,2);ellipse(c,a.x,y,r*.54,ry,color,alpha*.33,.35,0,TAU,1);ellipse(c,a.x,y,r,ry*.47,color,alpha*.4,-.17,0,TAU,1);ellipse(c,a.x,y,r*.95,ry*.95,'#ffffff',alpha*.8,0,3.8,5.25,1.2);
 seal(c,a,color,t,alpha*.6);
}
function shard(c:CanvasRenderingContext2D,x:number,y:number,size:number,angle:number,color:string,alpha:number,crystal:boolean){
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=clamp01(alpha);c.beginPath();c.moveTo(-size*.52,size*.46);c.lineTo(-size*.65,-size*.16);c.lineTo(size*.1,-size*(crystal?1.3:.68));c.lineTo(size*.66,-size*.15);c.lineTo(size*.46,size*.6);c.closePath();
 const g=c.createLinearGradient(-size,-size,size,size);g.addColorStop(0,rgba('#ffffff',.98));g.addColorStop(.23,color);g.addColorStop(.55,crystal?'#5184a7':'#83634d');g.addColorStop(1,crystal?'#253451':'#322b28');c.fillStyle=g;c.fill();c.strokeStyle=rgba(color,.8);c.lineWidth=.85;c.stroke();c.beginPath();c.moveTo(size*.1,-size*(crystal?1.3:.68));c.lineTo(-size*.05,size*.23);c.lineTo(size*.46,size*.6);c.strokeStyle=rgba('#ffffff',.54);c.stroke();c.restore();
}
function particles(c:CanvasRenderingContext2D,a:FxAnchor,texture:FxTexture,color:string,t:number,alpha:number,count:number,mode:'burst'|'rise'|'gather'='burst',textured=true){
 if(alpha<=.002||t>=1&&mode!=='gather')return;
 const r=a.r;for(let i=0;i<count;i++){
  const angle=rnd(i,1)*TAU,spread=.32+rnd(i,2)*.94,life=clamp01((t-rnd(i,3)*.10)*1.15),fade=alpha*(1-life)*(.38+rnd(i,4)*.62),size=(.7+rnd(i,5)*2.5)*Math.max(.7,r/88);
  if(fade<=.002)continue;
  let x=a.x+Math.cos(angle)*r*spread*ease(life),y=a.y+Math.sin(angle)*r*spread*ease(life)*.72;
  if(mode==='gather'){x=a.x+Math.cos(angle+t*2)*r*spread*(1-t);y=a.y+Math.sin(angle+t*2)*r*spread*(1-t)*.9;}
  if(mode==='rise'){x=a.x+Math.cos(angle+t*1.5)*r*.65*spread;y=a.floor-r*(.10+life*1.55);}
  if(textured){
   if(mode==='burst'&&(texture==='shards'||texture==='crystal'||texture==='frost'))y+=r*.34*life*life;
   const scale=size*(texture==='embers'?3.8:texture==='gust'?4.8:texture==='splash'?3.6:3.1);
   const rot=texture==='embers'?Math.sin(angle+t*2)*.48:texture==='splash'?angle-Math.PI/2:angle+t*2;
   textureStamp(c,texture,color,i,x,y,scale,scale*(texture==='sparks'?.75:texture==='embers'?1.5:1),rot,fade,texture!=='leaves'&&texture!=='shards');
   if(i%5===0&&(texture==='embers'||texture==='sparks'||texture==='astral'))glow(c,x,y,size*3,size*3,color,fade*.25,true);
   continue;
  }
  if(texture==='shards'||texture==='crystal'||texture==='frost'){if(mode==='burst')y+=r*.34*life*life;shard(c,x,y,size*2.2,angle+t*3,color,fade,texture!=='shards');}
  else if(texture==='leaves'){c.save();c.translate(x,y);c.rotate(angle+t*3);c.fillStyle=rgba(color,fade*.9);c.beginPath();c.ellipse(0,0,size*2,size*.72,0,0,TAU);c.fill();c.restore();}
  else {if(i%3===0)glow(c,x,y,size*5,size*5,color,fade*.5,true);line(c,[[x-Math.cos(angle)*size*(texture==='sparks'?5:1.8),y-Math.sin(angle)*size*2],[x,y]],color,size*.65,fade);}
 }
}
function ribbon(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,t:number,alpha:number,dir:number,texture:FxTexture){
 const paths=texture==='gust'||texture==='splash'?3:2;
 for(let j=0;j<paths;j++){const points:[number,number][]=[];for(let i=0;i<=26;i++){const u=i/26,angle=-1.52+u*2.7+t*.65+j*.17;points.push([x+dir*Math.cos(angle)*r*(.8+j*.14),y+Math.sin(angle)*r*(.72+j*.07)]);}line(c,points,color,(2.2+j*.4)*r/75,alpha*(1-j*.2));}
}
function lightning(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,color:string,t:number,alpha:number,branch=true){
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;const points:[number,number][]=[[x1,y1]];const step=Math.floor(t*13);
 for(let i=1;i<12;i++){const off=(rnd(i,step+8)-.5)*Math.min(48,len*.22);points.push([x1+dx*i/12+nx*off,y1+dy*i/12+ny*off]);}points.push([x2,y2]);line(c,points,color,2.4,alpha);if(branch){const p=points[5],q=points[8];line(c,[p,[p[0]+nx*32,p[1]+ny*32],[q[0]+nx*45,q[1]+ny*45]],color,1,alpha*.6);}
}
function groundBreak(c:CanvasRenderingContext2D,a:FxAnchor,color:string,t:number,alpha:number){
 seal(c,a,color,t,alpha);for(let i=0;i<7;i++){const angle=i*TAU/7+rnd(i,8)*.3;const path:[number,number][]=[[a.x,a.floor]];for(let j=1;j<=4;j++){const ang=angle+(rnd(i,j)-.5)*.24;path.push([a.x+Math.cos(ang)*a.r*j*.34*ease(t+.18),a.floor+Math.sin(ang)*a.r*j*.12*ease(t+.18)]);}line(c,path,color,1.65,alpha*.75);}
}
// Distinct silhouettes: the same choreography is used for charge, travel and impact.
// Local coordinates are mirrored with the attack direction; all loops are bounded.
// A luminous tapered ribbon uses transparent ends, a colored halo and a warm core.
function skillRibbon(c:CanvasRenderingContext2D,points:readonly [number,number][],color:string,width:number,alpha:number){
 if(points.length<2||alpha<=.001)return;
 const first=points[0],last=points[points.length-1];
 if(Math.hypot(last[0]-first[0],last[1]-first[1])<.001){line(c,points,color,width,alpha*.65);return;}
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(...first);for(const q of points.slice(1))c.lineTo(...q);
 for(const [w,p,core] of [[4,.11,0],[1.7,.40,0],[.6,.72,1]] as const){
  const g=c.createLinearGradient(...first,...last),ink=core?'#f8f3ff':color;
  g.addColorStop(0,rgba(color,0));g.addColorStop(.24,rgba(color,alpha*p*.55));g.addColorStop(.60,rgba(ink,alpha*p));g.addColorStop(.9,rgba(color,alpha*p*.72));g.addColorStop(1,rgba(color,0));c.lineWidth=Math.max(.5,width*w);c.strokeStyle=g;c.stroke();
 }
 c.restore();
}
function signature(c:CanvasRenderingContext2D,x:number,y:number,r:number,f:FxFrame,t:number,alpha:number,dir:number,stage:'charge'|'flight'|'impact'|'ward'){
 const cue=f.cue;if(!cue||alpha<=.001)return;
 const R=Math.max(2,r*cue.reach),col=f.light,arms=Math.min(f.low?4:8,cue.arms),spin=cue.tilt+t*.85;
 c.save();c.translate(x,y);c.scale(dir,1);
 const path=(fn:(u:number)=>[number,number],weight=2,opacity=1)=>{const pts:[number,number][]=[];for(let i=0;i<=24;i++)pts.push(fn(i/24));skillRibbon(c,pts,col,weight*Math.max(.65,R/65),alpha*opacity);};
 const orbit=(rx:number,ry:number,angle=0,start=0,end=TAU,width=1.5,opacity=1)=>ellipse(c,0,0,rx,ry,col,alpha*opacity,angle,start,end,width*Math.max(.65,R/65));
 switch(cue.shape){
  case 'crescent':for(let j=0;j<arms;j++){const k=(j-(arms-1)/2)*.24;path(u=>{const a=-1.35+u*2.7+spin*.28;return [Math.cos(a)*R*(.75+j*.08)-R*.28,Math.sin(a)*R*.77+k*R];},3.4-j*.24,1-j*.09);}break;
  case 'spiral':case 'vortex':for(let j=0;j<Math.min(arms,5);j++)path(u=>{const a=u*TAU*(cue.shape==='vortex'?1.25:.85)+j*TAU/Math.min(arms,5)+spin*2;const q=R*(.15+.86*u);return [Math.cos(a)*q,Math.sin(a)*q*(cue.shape==='vortex'?.54:.9)];},2.4,.78);break;
  case 'lance':for(let j=0;j<arms;j++){const v=(j-(arms-1)/2)*R*.19;path(u=>[-R*(.94-u*1.72),v*(1-u)+Math.sin(u*Math.PI)*R*cue.tilt*.24],j===Math.floor(arms/2)?4:1.55,.9);}break;
  case 'fan':case 'feathers':for(let j=0;j<arms;j++){const a=(j-(arms-1)/2)*.27+spin*.25;path(u=>{const q=R*u;return [q*Math.cos(a)-R*.45,q*Math.sin(a)-Math.sin(u*Math.PI)*R*(cue.shape==='feathers'?.3:.12)];},cue.shape==='feathers'?2.8:1.8,.85);glow(c,Math.cos(a)*R*.51,Math.sin(a)*R*.72,R*.12,R*.12,col,alpha*.5,true);}break;
  case 'wave':for(let j=0;j<arms;j++)path(u=>[(u-.5)*R*1.8,Math.sin(u*TAU+spin+j*.6)*R*.24+(j-(arms-1)/2)*R*.16],2.2,.82);break;
  case 'roots':for(let j=0;j<arms;j++){const k=(j-(arms-1)/2)/Math.max(1,arms-1);path(u=>[k*R*.95+Math.sin(u*5+spin+j)*R*.17,R*.68-u*R*(1.4-Math.abs(k)*.5)],2.3,.86);}break;
  case 'meteor':case 'pillar':for(let j=0;j<arms;j++){const k=(j-(arms-1)/2)/Math.max(1,arms-1),xx=k*R*1.3,yy=cue.shape==='meteor'?-R*.32+Math.abs(k)*R*.28:R*.35;path(u=>[xx+(1-u)*R*cue.tilt,yy-(1-u)*R*(cue.shape==='pillar'?1.25:.9)],3.4,.82);if(cue.shape==='meteor')shard(c,xx,yy,R*.14,spin+j,col,alpha*.8,f.texture!=='shards');else glow(c,xx,yy,R*.17,R*.48,col,alpha*.7,true);}break;
  case 'rings':for(let j=0;j<arms;j++){const q=(.32+j*.67/Math.max(1,arms-1))*R;orbit(q,q*(.35+.24*(j%2)),spin*.35+j*.13,0,TAU,1.8,.9-j*.04);}break;
  case 'prism':for(let j=0;j<arms;j++){const a=j*TAU/arms+spin;const xx=Math.cos(a)*R*.52,yy=Math.sin(a)*R*.42;shard(c,xx,yy,R*(.16+.035*(j%2)),a,col,alpha*.9,true);line(c,[[0,0],[xx,yy]],col,1.15,alpha*.65);}break;
  case 'storm':for(let j=0;j<arms;j++){const a=j*TAU/arms+spin;lightning(c,Math.cos(a)*R*.9,Math.sin(a)*R*.73,Math.cos(a+.6)*R*.27,Math.sin(a+.6)*R*.22,col,t,alpha*.75,false);}break;
  case 'eclipse':{c.save();const g=c.createRadialGradient(0,0,R*.15,0,0,R*.72);g.addColorStop(0,rgba('#110c25',alpha*.8));g.addColorStop(.7,rgba('#211334',alpha*.66));g.addColorStop(1,rgba(f.glow,0));c.fillStyle=g;c.fillRect(-R,-R,2*R,2*R);c.restore();for(let j=0;j<Math.min(arms,4);j++)orbit(R*(.52+j*.12),R*(.5+j*.10),spin+j*.2,j*.8,j*.8+Math.PI*1.45,2.4,.82);break;}
  case 'shell':for(let j=0;j<arms;j++){const a=j*TAU/arms+spin;orbit(R*.76,R*.5,a,0,Math.PI*1.72,1.6,.64);}break;
  case 'crown':for(let j=0;j<arms;j++){const a=j*TAU/arms+spin,xx=Math.cos(a)*R*.74,yy=Math.sin(a)*R*.28;path(u=>[xx*(.92+u*.16),yy-R*Math.sin(Math.PI*u)*(.4+.12*(j%2))],2.2,.9);}orbit(R*.8,R*.29,0,0,TAU,1.8,.7);break;
  case 'runes':{const pts:[number,number][]=[];for(let j=0;j<=arms;j++){const a=j*TAU/arms+spin;pts.push([Math.cos(a)*R*.78,Math.sin(a)*R*.64]);}line(c,pts,col,1.7,alpha*.8);for(let j=0;j<arms;j++){const a=j*TAU/arms+spin;orbit(R*.16,R*.11,a,0,TAU,1,.6);line(c,[[Math.cos(a)*R*.36,Math.sin(a)*R*.31],pts[j]],col,1.5,alpha*.75);}break;}
  case 'quake':for(let j=0;j<arms;j++){const a=j*TAU/arms+spin;path(u=>[Math.cos(a)*R*u+Math.sin(u*13)*R*.06,Math.sin(a)*R*.52*u-Math.sin(u*9)*R*.045],2.4,.88);}break;
 }
 c.restore();
 // Ground-bound wards and impact signatures add contact lighting without changing the arena.
 if(stage==='ward'||stage==='impact')glow(c,x,y+r*.48,R*1.12,R*.25,col,alpha*.38);
}
// Broad, soft material layers supply irregular silhouettes behind the luminous core.
function materialCloud(c:CanvasRenderingContext2D,a:FxAnchor,f:FxFrame,t:number,alpha:number,dir:number,stage:'charge'|'impact'|'flight'){
 if(f.textured===false||f.reduced||alpha<=.002)return;
 const r=a.r,mat:ParticleMaterial=f.texture==='embers'?'smoke':f.texture==='shards'?'dust':'mist',color=mat==='smoke'?'#77757d':mat==='dust'?'#a38b70':f.light;
 const n=f.low?3:6,burst=stage==='impact',flight=stage==='flight';
 for(let i=0;i<n;i++){
  const q=(i-(n-1)/2)/Math.max(1,n-1),angle=rnd(i,61)*TAU,spread=burst?.24+t*.8:flight?.32:.30;
  const x=a.x+(flight?-dir*(.18+i*.16)*r:Math.cos(angle)*r*spread),y=(mat==='dust'&&!flight?a.floor:a.y)+Math.sin(angle)*r*spread*.46-(burst?t*.38:0)*r;
  const size=r*(.26+rnd(i,62)*.24)*(burst?1+t*.7:1);
  textureStamp(c,mat,color,i,x,y,size*(mat==='dust'?1.55:1.2),size*(mat==='dust'?.48:.83),q*.7,alpha*(mat==='smoke'?.42:.40),false);
 }
 if(f.texture==='embers'&&stage!=='charge')for(let i=0;i<(f.low?3:5);i++){
  const q=(i-(f.low?1:2))*.19,x=a.x+q*r-dir*(flight?i*.13*r:0),y=a.y-r*(burst?t*.52:.05);
  textureStamp(c,'embers',f.light,i,x,y,r*.32,r*(.58+rnd(i,63)*.28),Math.sin(i+t*2)*.35,alpha*.72,true);
 }
}
function impact(c:CanvasRenderingContext2D,a:FxAnchor,f:FxFrame,t:number,h:FxFeedback,dir:number){
 const fade=Math.pow(1-clamp01(t),1.35),r=a.r, n=particleBudget(f.heavy,f.low);if(fade<=.001)return;
 if(f.physical&&(h.attack||h.shieldHit))drawPhysicalImpact(c,a,f,t,dir,!h.attack);
 if(h.attack&&!f.physical){
  materialCloud(c,a,f,t,fade,dir,'impact');
  glow(c,a.x,a.y,r*(.85+t*.65),r*(.7+t*.6),f.glow,fade*.54);glow(c,a.x,a.y,r*.53,r*.49,f.light,fade*.8,true);
  if(f.texture==='shards'||f.texture==='crystal'){groundBreak(c,a,f.light,t,fade);}
  else if(f.texture==='sparks'){for(let i=0;i<3;i++)lightning(c,a.x,a.y,a.x+Math.cos(i*2.1)*r,a.y+Math.sin(i*2.1)*r*.7,f.light,t,fade*.73,false);}
  else if(f.texture==='splash'||f.texture==='gust'||f.delivery==='contact'){ribbon(c,a.x-dir*r*.16,a.y,r*(.78+t*.5),f.light,t,fade,dir,f.texture);}
  else if(f.texture==='embers'){for(let i=0;i<4;i++){const x=a.x+(i-1.5)*r*.34;glow(c,x,a.y-r*t*.38,r*.36,r*.76,f.light,fade*.57,true);}}
  else if(f.texture==='leaves'){for(let i=0;i<5;i++){const x=a.x+(i-2)*r*.33;line(c,[[x,a.floor],[x+r*.12,a.floor-r*.4],[x-r*.1,a.floor-r*.95]],f.light,2,fade*.63);}}
  else {ellipse(c,a.x,a.y,r*(.46+t*.68),r*(.43+t*.57),f.light,fade*.8,-.25,0,TAU,1.6);}
  if(!f.reduced)particles(c,a,f.texture,f.light,t,fade,n,'burst',f.textured!==false);
 }
 if(f.cue&&(h.attack||h.shieldHit||h.heal||h.shieldGain)&&!f.reduced){signature(c,a.x,a.y,r*(.58+t*.55),f,t,fade*.9,dir,h.heal||h.shieldGain?'ward':'impact');}
 if(h.shieldHit||h.shieldGain||h.broken){const color='#a9eaff';shield(c,a,color,t,fade*(h.broken?.86:1),h.broken);if(h.broken&&!f.reduced)particles(c,a,'crystal',color,t,fade,n,'burst',f.textured!==false);}
 if(h.heal){seal(c,a,'#a4ffd0',t,fade);glow(c,a.x,a.y,r*.7,r,'#83ecad',fade*.6);if(!f.reduced)particles(c,a,'astral','#baffd5',t,fade,n,'rise',f.textured!==false);}
 if(h.status||h.otherHit){const color=h.status==='burn'?'#ff8b49':h.status==='bleed'?'#ef7a8a':'#d7c4f7';glow(c,a.x,a.y,r*.62,r*.76,color,fade*.5);if(!f.reduced)particles(c,a,h.status==='burn'?'embers':'astral',color,t,fade,Math.min(n,14),'rise',f.textured!==false);}
}
export function drawCombatVfx(c:CanvasRenderingContext2D,f:FxFrame){
 const {actor:a,target:b,progress:p,light,glow:color,texture,delivery}=f;const dir=b.x>=a.x?1:-1;const n=particleBudget(f.heavy,f.low);
 if(f.reduced){if(f.feedback!==null){impact(c,a,f,Math.max(.35,f.feedback),f.own,dir);impact(c,b,f,Math.max(.35,f.feedback),f.other,dir);}return;}
 if(f.switching){const t=clamp01(p),power=envelope(t,0,1);seal(c,a,light,t,power);particles(c,a,'astral',light,t,power,n,'rise',f.textured!==false);}
 if(f.cast){
  if(f.guard){const power=envelope(p,0,.92);materialCloud(c,a,f,p,power*.40,dir,'charge');shield(c,a,light,p,power);}
  else if(f.attack&&p<.51){
   const charge=envelope(p,0,.5);if(!f.physical)materialCloud(c,a,f,p,charge*.65,dir,'charge');if(delivery!=='contact'){seal(c,a,light,p,charge*.8);glow(c,a.x+dir*a.r*.25,a.y,a.r*.68,a.r*.66,color,charge*.56);glow(c,a.x+dir*a.r*.3,a.y,a.r*.32,a.r*.32,light,charge*.72,true);particles(c,a,texture,light,clamp01(p/.5),charge,Math.ceil(n*.55),'gather',f.textured!==false);}
   else {glow(c,a.x+dir*a.r*.3,a.y,a.r*.44,a.r*.42,light,charge*(f.physical ? .19 : .39));}
  }else if(!f.attack&&p<.51){const power=envelope(p,0,.5);materialCloud(c,a,f,p,power*.55,dir,'charge');seal(c,a,light,p,power);glow(c,a.x,a.y,a.r*.63,a.r*.84,light,power*.46);particles(c,a,texture,light,clamp01(p/.5),power,Math.ceil(n*.55),'rise',f.textured!==false);}
 }
 if(f.cue&&f.cast&&p<.5){const charge=envelope(p,0,.5);if(f.guard||!f.attack){signature(c,a.x,a.y,a.r*.83,f,p,charge*.85,dir,'ward');}else if(delivery==='contact'||p<.22){signature(c,a.x+dir*a.r*.32,a.y,a.r*(delivery==='contact'?.64:.43),f,p,charge*.83,dir,'charge');}}
 if(f.attack&&delivery==='projectile'&&p>=.22&&p<.5){
  const t=flightProgress(p),at=(q:number):[number,number]=>f.cue?skillFlight(a,b,q,f.cue.flight,f.cue.tilt):[mix(a.x,b.x,q),mix(a.y,b.y,q)-Math.sin(q*Math.PI)*Math.min(26,a.r*.24)], [x,y]=at(t),r=(f.heavy?1.0:.68)*a.r;
  materialCloud(c,{...a,x,y,r},f,t,Math.min(1,t*5),dir,'flight');
  const points:[number,number][]=[];for(let i=0;i<26;i++){const q=Math.max(0,t-(25-i)*.014);points.push(at(q));}if(f.cue){skillRibbon(c,points,light,r*.072,.9);glow(c,x,y,r*.56,r*.48,color,.82);glow(c,x,y,r*.25,r*.25,light,.88,true);}else{line(c,points,light,r*.13,.68);glow(c,x,y,r*.76,r*.61,color,.9);glow(c,x,y,r*.42,r*.42,light,.95,true);}
  if(f.cue)signature(c,x,y,r*.72,f,t,.95,dir,'flight');else if(texture==='shards'||texture==='crystal'||texture==='frost')shard(c,x,y,r*.22,t*6,light,1,true);else if(texture==='sparks')lightning(c,x-dir*r*.65,y+5,x,y,light,t,.9);else if(texture==='gust'||texture==='splash')ribbon(c,x,y,r*.55,light,t,.85,dir,texture);
 }
 if(f.attack&&delivery==='beam'&&p>=.26&&p<.5){const t=clamp01((p-.26)/.24),x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);const power=Math.min(1,t*5);if(texture==='sparks')lightning(c,a.x,a.y,x,y,light,p,power);else{line(c,[[a.x,a.y],[x,y]],light,(f.heavy?11:6)*Math.max(.7,a.r/90),power);glow(c,x,y,a.r*.42,a.r*.42,color,power,true);}if(f.cue)signature(c,x,y,a.r*.46,f,t,power*.9,dir,'flight');}
 if(f.attack&&delivery==='target'&&p>=.15&&p<.5){const t=clamp01((p-.15)/.35);materialCloud(c,b,f,t,t*.65,dir,'charge');seal(c,b,light,t,Math.min(1,t*3)*.84);if(texture==='shards'||texture==='frost'||texture==='crystal'){for(let i=0;i<5;i++){const x=b.x+(i-2)*b.r*.32,y=mix(b.y-b.r*1.8,b.y+(rnd(i,4)-.5)*b.r*.42,t);glow(c,x,y,b.r*.17,b.r*.29,light,t*.45);shard(c,x,y,b.r*(.10+rnd(i,7)*.09),i+t*2,light,t,true);}}else if(texture==='sparks')lightning(c,b.x-b.r*.18,b.y-b.r*1.65,b.x,b.y-b.r*(1-t),light,t,t);else{glow(c,b.x,b.y,b.r*.8,b.r*.9,color,t*.45);particles(c,b,texture,light,t,t*.72,Math.ceil(n*.65),'gather',f.textured!==false);}}
 if(f.cue&&f.attack&&delivery==='target'&&p>=.15&&p<.5){const t=clamp01((p-.15)/.35);signature(c,b.x,b.y-b.r*(1-t)*.7,b.r*.8,f,t,t*.87,dir,'flight');}
 if(f.feedback!==null){impact(c,a,f,f.feedback,f.own,dir);impact(c,b,f,f.feedback,f.other,dir);}
}
