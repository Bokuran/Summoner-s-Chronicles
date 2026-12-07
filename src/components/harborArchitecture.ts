import {getHarborObjects,CITY_NPCS} from '../game/world.ts';
import * as THREE from 'three';
import {terrainRoads,surfaceSize} from '../game/harborTerrain.ts';
import {HARBOR_LAND} from '../game/harborLayout.ts';
import type {EditorObject} from '../game/harborEditor.ts';
import {sceneryRandom} from './worldScenery.ts';

// Single world-aligned ground: continuous curved streets, individual irregular cobbles and grass.
const groundLayers=new WeakMap<HTMLCanvasElement,{stone:HTMLCanvasElement;dirt:HTMLCanvasElement;mask:HTMLCanvasElement}>();
export function paintHarborGround(objects:readonly EditorObject[]=getHarborObjects(),reuse?:HTMLCanvasElement){
 const size=4096,c=reuse??document.createElement('canvas'),u=size/56,px=(v:number)=>(v+36)*u;
 const canvas=()=>{const t=document.createElement('canvas');t.width=t.height=size;return t;};
 let layers=groundLayers.get(c);
 if(!layers){c.width=c.height=size;const paving=canvas(),dirt=canvas(),mask=canvas(),q=paving.getContext('2d')!,rng=sceneryRandom(3619);q.fillStyle='#777364';q.fillRect(0,0,size,size);
 const colors=['#b8ab91','#c2b49a','#b0a38b','#a89b86','#c7bca4','#9d9987','#c3ae91'];
 q.scale(1.43,1.43);for(let y=-12,row=0;y<size/1.43+20;y+=17,row++){let x=-26+(row%2)*16;while(x<size/1.43){const w=24+rng()*19,h=14+rng()*2;q.fillStyle=colors[Math.floor(rng()*colors.length)];q.beginPath();q.moveTo(x+2,y+2);q.lineTo(x+w-3,y+1);q.lineTo(x+w-1,y+h-3);q.lineTo(x+w-5,y+h);q.lineTo(x+3,y+h-1);q.lineTo(x+1,y+5);q.closePath();q.fill();q.strokeStyle='rgba(255,244,215,.27)';q.lineWidth=1;q.beginPath();q.moveTo(x+3,y+h-2);q.lineTo(x+2,y+4);q.lineTo(x+w-4,y+2);q.stroke();x+=w;}}

 q.setTransform(1,0,0,1,0,0);
 const d=dirt.getContext('2d')!,r=sceneryRandom(623);d.fillStyle='#9d7953';d.fillRect(0,0,size,size);for(let i=0;i<27000;i++){d.fillStyle=i%2?'rgba(75,48,29,.10)':'rgba(217,186,132,.12)';d.beginPath();d.ellipse(r()*size,r()*size,2+r()*13,1+r()*6,r()*6,0,Math.PI*2);d.fill();}layers={stone:paving,dirt,mask};groundLayers.set(c,layers);}
 const g=c.getContext('2d')!,m=layers.mask.getContext('2d')!,roads=terrainRoads(objects);g.clearRect(0,0,size,size);g.save();g.beginPath();g.rect(px(HARBOR_LAND.left),px(HARBOR_LAND.north),(HARBOR_LAND.right-HARBOR_LAND.left)*u,(HARBOR_LAND.south-HARBOR_LAND.north)*u);g.clip();
 const stroke=(r:ReturnType<typeof terrainRoads>[number])=>{m.beginPath();m.moveTo(px(r.points[0].x),px(r.points[0].z));for(const p of r.points.slice(1))m.lineTo(px(p.x),px(p.z));m.lineWidth=r.width*u;m.stroke();};
 const paint=(source:HTMLCanvasElement)=>{m.globalCompositeOperation='source-in';m.drawImage(source,0,0);m.globalCompositeOperation='source-over';g.drawImage(layers!.mask,0,0);m.clearRect(0,0,size,size);};
 m.clearRect(0,0,size,size);m.fillStyle=m.strokeStyle='#fff';m.lineJoin=m.lineCap='round';
 for(const r of roads.filter(r=>!r.material))stroke(r);
 m.beginPath();m.ellipse(px(.3),px(-1),7.9*u,6.6*u,0,0,Math.PI*2);m.fill();m.fillRect(px(15.5),px(-20),4.5*u,40*u);m.fillRect(px(-32),px(15),52*u,5*u);
 for(const {x,z} of objects.filter(o=>o.kind==='cottage')){m.beginPath();m.ellipse(px(x+2),px(z),3.3*u,1.9*u,0,0,Math.PI*2);m.fill();}
 for(const n of CITY_NPCS){const p=objects.find(o=>o.id===`service-${n.id}`)??{x:n.bx,z:n.bz};m.beginPath();m.ellipse(px(p.x),px(p.z),4.6*u,4.5*u,0,0,Math.PI*2);m.fill();}
 paint(layers.stone);for(const r of roads.filter(r=>r.material==='dirt'))stroke(r);paint(layers.dirt);
 for(const o of objects.filter(o=>o.kind==='surface')){const {width,length}=surfaceSize(o);g.save();g.translate(px(o.x),px(o.z));g.rotate(-o.rotation);g.beginPath();g.rect(-width*u/2,-length*u/2,width*u,length*u);g.clip();g.setTransform(1,0,0,1,0,0);if(o.variant===2)g.clearRect(0,0,size,size);else g.drawImage(o.variant===1?layers.dirt:layers.stone,0,0);g.restore();}
 g.restore();return c;
}
export function paintHarborMaterials(){
 const make=(kind:'plaster'|'stone'|'wood')=>{
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d')!,r=sceneryRandom(kind.charCodeAt(0)*103);
  g.fillStyle=kind==='wood'?'#d1c5b7':kind==='stone'?'#dbd8cb':'#eee9df';g.fillRect(0,0,1024,1024);
  for(let i=0;i<14500;i++){const x=r()*1024,y=r()*1024,v=r(),a=.025+r()*.06;g.fillStyle=v>.5?`rgba(255,255,255,${a})`:`rgba(80,69,55,${a})`;g.beginPath();g.ellipse(x,y,2+r()*13,1+r()*7,r()*6,0,Math.PI*2);g.fill();}
  if(kind==='stone'){g.strokeStyle='rgba(77,68,54,.22)';g.lineWidth=4;for(let y=0;y<1024;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke();for(let x=(y/128%2)*128;x<1024;x+=256){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+128);g.stroke();}}}
  if(kind==='wood'){for(let i=0;i<165;i++){const x=r()*1024;g.strokeStyle=`rgba(83,55,33,${.035+r()*.15})`;g.lineWidth=1+r()*2;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,320,x-10,750,x,1024);g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
 };return {plaster:make('plaster'),stone:make('stone'),wood:make('wood')};
}
export type HarborHouseKind='guild'|'mentor'|'merchant'|'smith'|'inn'|'cottage';
const palette={guild:[0xc8c0ab,0x345f72],mentor:[0xb6b8a8,0x536d78],merchant:[0xe0c49d,0x416f67],smith:[0x99978c,0x75483a],inn:[0xe2c8a4,0x8c5142],cottage:[0xcdbb9c,0x526c69]} as const;
export function buildHarborHouse(kind:HarborHouseKind,lightTemplate:THREE.MeshStandardMaterial,textures?:ReturnType<typeof paintHarborMaterials>,variant=0){
 const group=new THREE.Group(),[wallColor,roofColor]=palette[kind];
 const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.88});
 const plaster=mat(wallColor),stone=mat(0x9b9b8c),cream=mat(0xd0c8b3),wood=mat(0x543a2b),door=mat(0x354849),gold=mat(0xa78852),roof=mat(roofColor),dark=mat(0x243b43),cloth=mat(kind==='merchant'?0x357d78:kind==='guild'?0x315e80:0x9c5145),light=lightTemplate.clone();
 const add=(geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;group.add(a);return a;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const rng=sceneryRandom(36+kind.charCodeAt(0)+variant*239);if(textures){plaster.map=textures.plaster;stone.map=textures.stone;cream.map=textures.stone;wood.map=textures.wood;door.map=textures.wood;}if(kind==='cottage'){plaster.color.offsetHSL(variant*.025,0,variant*.025);roof.color.offsetHSL(variant*.045,0,0);}
 function arched(x:number,y:number,z:number,w:number,h:number,m:THREE.Material){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.lineTo(-w/2,0);return add(new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false,curveSegments:12}),m,x,y,z);}
 function window(x:number,y:number,z:number,w=.65,h=1.05){arched(x,y-.07,z,w+.18,h+.17,cream);arched(x,y,z+.08,w,h,dark);arched(x,y+.06,z+.16,w-.14,h-.13,light);box(x,y+h*.45,z+.26,.045,h*.85,.07,wood);box(x,y+h*.4,z+.26,w-.12,.045,.07,wood);box(x,y-.10,z+.17,w+.3,.11,.32,stone);}
 function roofGable(w:number,d:number,h:number,rise:number){
  const half=w/2+.24,span=Math.hypot(half,rise),a=Math.atan2(rise,half);
  for(const sign of [-1,1]){const r=box(sign*half/2,h+rise/2,0,span,.17,d+.5,dark);r.rotation.z=-sign*a;
   const tiles=new THREE.InstancedMesh(new THREE.BoxGeometry(.37,.105,.48),roof,Math.ceil(span/.34)*Math.ceil((d+.5)/.43));let i=0;const tmp=new THREE.Object3D();
   for(let t=.18;t<span;t+=.34)for(let z=-(d+.5)/2+.24;z<(d+.5)/2;z+=.43){tmp.position.set(sign*t*Math.cos(a),h+rise-t*Math.sin(a)+.19,z);tmp.rotation.set(0,0,-sign*a);tmp.updateMatrix();tiles.setMatrixAt(i,tmp.matrix);const v=.78+rng()*.22;tiles.setColorAt(i,new THREE.Color().setRGB(v,v,v));i++;}
   tiles.count=i;tiles.castShadow=true;tiles.receiveShadow=true;group.add(tiles);
  }
  const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,rise);s.closePath();
  for(const sign of [-1,1]){const face=add(new THREE.ShapeGeometry(s),plaster,0,h,sign*d/2);if(sign<0)face.rotation.y=Math.PI;}
  box(0,h+rise+.09,0,.24,.22,d+.62,gold);
 }
 if(kind==='mentor'){
  const r=2.05,bodyH=4.2;
  add(new THREE.CylinderGeometry(r+.15,r+.22,.45,12),stone,0,.225,0);
  add(new THREE.CylinderGeometry(r,r,bodyH,12),plaster,0,bodyH/2+.24,0);
  for(const y of [.5,2.1,4.35])add(new THREE.CylinderGeometry(r+.12,r+.12,.17,12),cream,0,y,0);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
   if(i%3!==0){const p=box(x*r,2.28,z*r,.16,3.8,.24,stone);p.rotation.y=a;}
   if(i%3===0){const panel=new THREE.Group();panel.rotation.y=a;group.add(panel);
    const m=new THREE.Mesh(new THREE.BoxGeometry(.37,1.12,.10),light);m.position.set(0,3.18,r+.14);panel.add(m);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(.63,1.36,.08),dark);frame.position.set(0,3.18,r+.065);panel.add(frame);}
  }
  // Layered drum, dome and gilded astronomical finial.
  add(new THREE.CylinderGeometry(r+.15,r+.05,.24,16),gold,0,4.54,0);
  const dome=add(new THREE.SphereGeometry(r+.05,40,18,0,Math.PI*2,0,Math.PI/2),roof,0,4.64,0);dome.scale.y=.7;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const pts=Array.from({length:13},(_,j)=>{const t=j*Math.PI/24;return new THREE.Vector3(Math.sin(a)*r*Math.sin(t),4.64+1.49*Math.cos(t),Math.cos(a)*r*Math.sin(t));});add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.035,6,false),gold,0,0,0);}
  add(new THREE.CylinderGeometry(.13,.21,.65,12),gold,0,6.35,0);add(new THREE.SphereGeometry(.18,16,10),gold,0,6.75,0);
  for(let i=0;i<3;i++){const arm=add(new THREE.TorusGeometry(.35,.035,8,32),gold,0,6.75,0);arm.rotation.y=i*Math.PI/3;}
  box(0,.95,1.85,1.64,1.9,1.03,stone);arched(0,.15,2.42,1.24,2.05,cream);arched(0,.23,2.50,.97,1.84,door);box(0,.10,2.65,1.6,.19,.52,cream);
  const canopy=box(0,2.25,2.28,1.9,.18,.9,roof);canopy.rotation.x=.18;
  return {group,light};
 }
 const w=kind==='guild'?5.8:kind==='smith'?5.2:kind==='inn'?5.1:4.6,d=kind==='guild'?5:kind==='cottage'?3.5:4.2,h=kind==='guild'?3.9:kind==='smith'?2.65:kind==='merchant'?3.25:3.5,rise=kind==='guild'?1.65:kind==='smith'?1.15:1.55;
 box(0,.23,0,w+.12,.46,d+.12,stone);
 if(kind==='merchant'){
  box(0,h/2+.25,-d/2+.22,w,h-.3,.44,plaster);for(const x of [-w/2+.20,w/2-.20])box(x,h/2+.25,0,.40,h-.3,d,plaster);
  box(0,h-.43,d/2-.2,w,.75,.4,plaster);
  // Shadowed recess and timber partitions leave a real open front.
  box(0,1.45,-.55,w-.7,2.9,.18,dark);for(const x of [-w*.4,w*.4])box(x,1.50,d/2-.02,.34,2.95,.36,wood);
 }else box(0,h/2+.25,0,w,h-.3,d,plaster);
 // Carved plinth, coursed stone and quoins rather than universal timber-box façades.
 for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])for(let y=.6,k=0;y<h;y+=.42,k++)box(x,y,z,k%2?.42:.56,.34,k%2?.55:.39,cream);
 box(0,h-.12,0,w+.23,.22,d+.23,wood);roofGable(w,d,h,rise);
 const front=d/2+.03;
 if(kind!=='merchant'&&kind!=='smith'){
  arched(0,.42,front,1.35,2.2,cream);arched(0,.47,front+.10,1.06,1.96,door);box(.38,1.34,front+.23,.10,.08,.08,gold);box(0,.12,front+.27,1.75,.22,.46,stone);
  for(const x of [-w*.31,w*.31])window(x,1.05,front,.72,1.15);
 }
 if(kind!=='smith')window(0,h+.16,front,.48,.69);
 if(kind==='smith'){arched(-1.55,.42,front+.10,.94,1.72,cream);arched(-1.55,.47,front+.18,.72,1.54,door);}
 for(const side of [-1,1]){
  const panel=new THREE.Group();panel.rotation.y=side*Math.PI/2;group.add(panel);
  for(const z of [-.9,.9]){const a=new THREE.Mesh(new THREE.BoxGeometry(.72,.93,.12),dark);a.position.set(z,1.65,w/2+.04);panel.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.54,.75,.10),light);b.position.set(z,1.65,w/2+.12);panel.add(b);const s=new THREE.Mesh(new THREE.BoxGeometry(.86,.12,.28),cream);s.position.set(z,1.14,w/2+.10);panel.add(s);}
 }
 if(kind==='guild'){
  const tx=kind==='guild'?-1.35:1.05,tz=-.85,r=kind==='guild'?.88:.75,th=kind==='guild'?5.8:5.1;
  add(new THREE.CylinderGeometry(r,r*1.12,th,12),stone,tx,th/2,tz);add(new THREE.CylinderGeometry(r*1.12,r*1.12,.22,12),cream,tx,th,tz);add(new THREE.ConeGeometry(r*1.25,2.15,12),roof,tx,th+1.12,tz);add(new THREE.SphereGeometry(.11,12,8),gold,tx,th+2.25,tz);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const slit=box(tx+Math.sin(a)*(r+.02),th-.9,tz+Math.cos(a)*(r+.02),.24,.80,.08,light);slit.rotation.y=a;}
  if(kind==='guild'){for(const x of [-1.25,1.25]){box(x,2.9,front+.14,.62,1.35,.055,cloth);box(x,3.55,front+.14,.84,.09,.13,gold);add(new THREE.OctahedronGeometry(.16),gold,x,3.08,front+.20);}}
 }else if(kind==='merchant'||kind==='inn'){
  for(let i=0;i<9;i++){const aw=box(-1.64+i*.41,2.57,front+.46,.41,.09,.94,i%2?cream:cloth);aw.rotation.x=.22;}box(0,2.44,front+.92,3.72,.13,.09,wood);
  box(w*.32,2.7,front+.28,.08,.08,.56,wood);box(w*.32,2.37,front+.49,.55,.48,.12,door);add(new THREE.OctahedronGeometry(.11),gold,w*.32,2.37,front+.57);
 }else if(kind==='smith'){box(w*.31,3.05,-.8,.93,3.1,.94,stone);box(w*.31,4.61,-.8,1.12,.18,1.12,cream);box(w*.31,4.72,-.8,.72,.10,.72,dark);box(0,2.39,front+.48,3.4,.15,1.0,dark);}
 // Service-specific massing, with deep window recesses, brackets and layered trim.
 if(kind==='guild'){
  // Tall ceremonial south-facing portal, stone buttresses and a carved rose window.
  arched(0,.35,front+.23,1.82,2.77,stone);arched(0,.46,front+.32,1.38,2.29,dark);arched(0,.48,front+.40,1.15,2.06,door);
  for(const x of [-2.27,2.27]){box(x,1.5,front+.10,.37,2.9,.45,stone);box(x,2.99,front+.10,.52,.15,.55,cream);box(x,.24,front+.12,.6,.32,.56,cream);}
  const rose=add(new THREE.TorusGeometry(.48,.085,10,32),gold,0,3.55,front+.19);add(new THREE.CircleGeometry(.40,32),light,0,3.55,front+.20);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,b=box(Math.cos(a)*.21,3.55+Math.sin(a)*.21,front+.24,.46,.035,.045,dark);b.rotation.z=a;}
  box(0,.08,front+.42,2.25,.16,.60,cream);
 }else if(kind==='merchant'){
  // Counter, timber brackets and goods actually sheltered by the awning.
  box(0,.88,front+.52,3.48,.16,.70,wood);box(0,.47,front+.38,3.24,.72,.44,door);
  for(const x of [-1.56,1.56]){box(x,1.67,front+.77,.12,1.95,.12,wood);box(x,2.60,front+.73,.22,.11,.27,gold);}
  for(const x of [-.98,.96]){const basket=add(new THREE.CylinderGeometry(.24,.18,.26,16),wood,x,1.08,front+.60);for(let i=0;i<5;i++)add(new THREE.SphereGeometry(.08,10,8),mat(i%2?0xa9aa61:0xc98645),x+(i%3-1)*.12,1.26,front+.54+Math.floor(i/3)*.10);}
 }else if(kind==='smith'){
  // Stone forge opening, iron grille and stacked chimney bands.
  arched(0,.32,front+.23,1.9,1.9,stone);arched(0,.43,front+.32,1.54,1.55,dark);arched(0,.48,front+.40,1.23,.86,new THREE.MeshStandardMaterial({color:0xb64c22,emissive:0xff6a21,emissiveIntensity:.75,roughness:.8}));
  for(const x of [-.57,-.19,.19,.57])box(x,.96,front+.49,.055,1.08,.08,dark);
  for(const y of [2.4,3.1,3.8,4.4])box(w*.31,y,-.8,1.02,.105,1.02,cream);
  box(-1.75,.48,front+.38,.55,.92,.6,wood);
 }else if(kind==='inn'){
  // Projecting upper gallery and paired dormer canopies define the inn silhouette.
  box(0,2.62,front+.18,3.6,.21,.65,wood);box(0,3.22,front+.13,3.65,1.0,.38,plaster);
  for(const x of [-1.25,0,1.25]){window(x,2.84,front+.34,.55,.63);box(x,2.44,front+.25,.13,.29,.26,wood);}
  for(const x of [-1.7,1.7]){const r=box(x,3.86,front+.18,.9,.13,.76,roof);r.rotation.x=.25;}
 }else{
  // Small residential homes with shutters, contrasting stone skirts and planters.
  for(const x of [-1.45,1.45]){box(x-.39,1.62,front+.15,.23,.91,.08,door);box(x+.39,1.62,front+.15,.23,.91,.08,door);}
 }
 return {group,light};
}
export type HarborOccluder={group:THREE.Group;bounds:THREE.Box3;materials:THREE.Material[];alpha:number};
export function harborOccluder(group:THREE.Group,opaqueOnly=false):HarborOccluder{
 group.updateMatrixWorld(true);const materials=new Set<THREE.Material>();group.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(!opaqueOnly||(!m.transparent&&m.alphaTest===0&&m.opacity===1&&m.depthWrite))materials.add(m);});
 return {group,bounds:new THREE.Box3().setFromObject(group),materials:[...materials],alpha:1};
}
export function updateHarborOcclusion(groups:readonly HarborOccluder[],camera:THREE.Vector3,hero:THREE.Vector3,dt:number){
 const direction=hero.clone().sub(camera),distance=direction.length(),ray=new THREE.Ray(camera,direction.normalize()),hit=new THREE.Vector3();
 for(const actor of groups){if(!actor.group.visible)continue;const p=ray.intersectBox(actor.bounds,hit),blocked=!!p&&p.distanceTo(camera)<distance-.15;const target=blocked?.16:1;actor.alpha=THREE.MathUtils.lerp(actor.alpha,target,1-Math.exp(-dt*12));if(Math.abs(actor.alpha-target)<.01)actor.alpha=target;const fading=actor.alpha<.999;
  for(const m of actor.materials){m.opacity=actor.alpha;if(m.transparent!==fading){m.transparent=fading;m.depthWrite=!fading;m.needsUpdate=true;}}
 }
}
