import * as THREE from 'three';
import {TOWER_BACKDROP_SPAN,towerBackdropPlan} from './worldBackdrop.ts';
import {towerWalkable,type TowerLayout,type TowerRoom} from '../game/towerLayout.ts';
import type {Obstacle,Point} from '../game/world.ts';

type Box=[width:number,height:number,depth:number,x:number,y:number,z:number];
type TowerArtOptions={paving:THREE.Texture;masonry:THREE.Texture;water?:THREE.Texture;obstacles:readonly Obstacle[];exit:Point;ascent?:Point;quality:'low'|'standard'};
const center=(room:TowerRoom)=>({x:(room.left+room.right)/2,z:(room.north+room.south)/2});

export function makeEchoStoneTexture(surface:'paving'|'masonry'):THREE.CanvasTexture|undefined{
 const canvas=document.createElement('canvas'),size=512;
 canvas.width=canvas.height=size;
 const context=canvas.getContext('2d');if(!context)return undefined;
 const paving=surface==='paving',width=paving?128:256,height=paving?128:64;
 context.fillStyle=paving?'#2e344b':'#242d44';context.fillRect(0,0,size,size);
 const stone=paving?['#8e95ad','#828eab','#8c88a7']:['#747d9b','#667692','#78819e'];
 for(let row=0;row<size/height;row++)for(let column=-1;column<size/width;column++){
  const index=(row*3+column+4)%stone.length,x=column*width+(row%2)*width/2,y=row*height;
  context.fillStyle=stone[index];context.fillRect(x+2,y+2,width-4,height-4);
  context.strokeStyle='#bac9dc';context.globalAlpha=.31;context.beginPath();context.moveTo(x+2,y+height-2);context.lineTo(x+2,y+2);context.lineTo(x+width-2,y+2);context.stroke();
  context.strokeStyle=paving?'#87c6db':'#9f91cb';context.globalAlpha=.30;context.beginPath();
  context.moveTo(x+width*.22,y+height*.19);context.lineTo(x+width*.39,y+height*.36);context.lineTo(x+width*.52,y+height*.35);
  context.lineTo(x+width*.64,y+height*.57);context.lineTo(x+width*.76,y+height*.65);context.stroke();
  context.globalAlpha=1;
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 if(!paving)texture.repeat.set(1,2);
 return texture;
}

function boxBatch(group:THREE.Group,boxes:readonly Box[],material:THREE.Material,shadows=false){
 if(!boxes.length)return;
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,boxes.length);
 const matrix=new THREE.Matrix4();
 boxes.forEach(([width,height,depth,x,y,z],index)=>{
  matrix.makeScale(width,height,depth).setPosition(x,y,z);
  mesh.setMatrixAt(index,matrix);
 });
 mesh.receiveShadow=true;mesh.castShadow=shadows;group.add(mesh);
}

export function makeTowerArchitecture(layout:TowerLayout,options:TowerArtOptions):THREE.Group{
 const group=new THREE.Group();
 const echo=layout.finish==='echo';
 const floor=new THREE.MeshStandardMaterial({color:layout.floor,map:options.paving,roughness:echo?.70:.91});
 const darkFloor=new THREE.MeshStandardMaterial({color:new THREE.Color(layout.floor).multiplyScalar(.63),map:options.paving,roughness:echo?.77:.94});
 const stone=new THREE.MeshStandardMaterial({color:layout.stone,map:options.masonry,roughness:echo?.79:.9});
 const trim=new THREE.MeshStandardMaterial({color:new THREE.Color(layout.floor).lerp(new THREE.Color(echo?0xb5b7dc:0xcdba9a),.33),roughness:.77});
 const bright=new THREE.MeshBasicMaterial({color:layout.glow});
 const floorBoxes:Box[]=[],passageBoxes:Box[]=[],wallBoxes:Box[]=[],trimBoxes:Box[]=[],lightBoxes:Box[]=[];
 for(const cell of layout.cells){
  const {x,z}=center(cell);
  (cell.role==='passage'?passageBoxes:floorBoxes).push([cell.right-cell.left,.32,cell.south-cell.north,x,-.17,z]);
 }
 for(const {a,b} of layout.walls){
  const horizontal=a.z===b.z,span=horizontal?b.x-a.x:b.z-a.z;
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  wallBoxes.push([horizontal?span+.24:.34,1.65,horizontal?.34:span+.24,x,.81,z]);
  trimBoxes.push([horizontal?span+.32:.44,.16,horizontal?.44:span+.32,x,1.65,z]);
 }

 // Separate materials share batched geometry. Keep embellishments low enough to read from the fixed camera.
 const pillarGeometry=new THREE.CylinderGeometry(.60,.76,2.85,8);
 const gemGeometry=new THREE.OctahedronGeometry(1);
 let hasPillar=false,hasGem=false;
 function crystal(x:number,y:number,z:number,size:number,height:number){
  const gem=new THREE.Mesh(gemGeometry,bright);gem.position.set(x,y,z);gem.scale.set(size,height,size);group.add(gem);hasGem=true;
 }
 for(const obstacle of options.obstacles){
  if(!towerWalkable(layout,obstacle,.45))continue;
  const {x,z}=obstacle,pillar=new THREE.Mesh(pillarGeometry,stone);
  pillar.position.set(x,1.44,z);pillar.castShadow=true;pillar.receiveShadow=true;group.add(pillar);hasPillar=true;
  trimBoxes.push([1.58,.16,1.58,x,.09,z],[1.45,.18,1.45,x,2.85,z]);
  crystal(x,3.15,z,.27,.34);
 }
 if(!hasPillar)pillarGeometry.dispose();

 for(const {x,z,axis,span} of layout.arches){
  const alongZ=axis==='z';
  const radius=span/2-.12;
  for(const side of [-1,1]){
   const xx=x+(alongZ?radius*side:0),zz=z+(alongZ?0:radius*side);
   trimBoxes.push([.22,2.35,.22,xx,1.17,zz]);
   crystal(xx,1.59,zz,.19,.3);
  }
  const arch=new THREE.Mesh(new THREE.TorusGeometry(radius,.10,5,16,Math.PI),trim);
  arch.position.set(x,2.26,z);arch.rotation.y=alongZ?0:Math.PI/2;
  arch.scale.y=Math.min(1,2.7/radius);group.add(arch);
 }

 for(const room of layout.rooms.filter(r=>r.role==='hall'||r.role==='alcove'||r.role==='boss')){
  const {x,z}=center(room),boss=room.role==='boss',alcove=room.role==='alcove';
  const radius=boss?3.7:alcove?1.37:1.76;
  const glyph=new THREE.Mesh(new THREE.RingGeometry(radius-.045,radius,32),bright);
  glyph.rotation.x=-Math.PI/2;glyph.position.set(x,.018,z);group.add(glyph);
  const segments=boss?12:layout.theme==='ice'?6:8;
  for(let i=0;i<segments;i++){
   const angle=i*Math.PI*2/segments;
   const xx=x+Math.cos(angle)*(radius+.22),zz=z+Math.sin(angle)*(radius+.22);
   if(towerWalkable(layout,{x:xx,z:zz},.15))lightBoxes.push([.17,.025,layout.theme==='forge'?.46:.17,xx,.016,zz]);
  }
  if(!alcove&&!boss)continue;
  // Wall-facing facets mark optional galleries without placing a new obstacle on the route.
  for(const side of [-1,1]){
   const xx=side<0?room.left+.43:room.right-.43,zz=room.north+.7;
   const scale=layout.theme==='obsidian'?1.12:layout.theme==='thorns'?.55:.75;
   crystal(xx,.52,zz,scale*.38,scale*.76);
   crystal(xx+side*-.35,.28,zz+.34,scale*.26,scale*.46);
  }
 }

 // Archive shelves hug the rear walls. Objects on the travel path remain floor inlays.
 if(layout.theme==='archive'){
  for(const shelf of layout.rooms.filter(r=>r.role==='alcove')){
   const {x}=center(shelf),z=shelf.north+.16;
   wallBoxes.push([Math.min(5,shelf.right-shelf.left-1),2.35,.28,x,1.17,z]);
   for(const y of [.52,1.08,1.64,2.19]){
    trimBoxes.push([4.7,.07,.35,x,y,z]);
    if(y>2)continue;
    for(let i=0;i<15;i++){
     const height=.23+(i%4)*.06;
     (i%5===1?lightBoxes:trimBoxes).push([.13,height,.11,x-2.15+i*.29,y+height/2+.05,z+.13]);
    }
   }
  }
 }
 if(options.water){
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(layout.limit*2.2,layout.limit*2.2),new THREE.MeshStandardMaterial({color:0x243948,map:options.water,roughness:.38,metalness:.14}));
  pool.rotation.x=-Math.PI/2;pool.position.y=-.37;pool.receiveShadow=true;group.add(pool);
 }
 if(layout.theme==='engine'){
  for(const alcove of layout.rooms.filter(r=>r.role==='alcove')){
   const {x}=center(alcove),z=alcove.north+.24;
   const wheel=new THREE.Mesh(new THREE.TorusGeometry(1.02,.14,8,14),trim);wheel.position.set(x,1.55,z);group.add(wheel);
   crystal(x,1.55,z,.22,.32);
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    trimBoxes.push([.21,.18,.22,x+Math.cos(angle)*1.12,1.55+Math.sin(angle)*1.12,z]);
   }
  }
 }
 if(layout.theme==='eclipse'){
  const disc=new THREE.Mesh(new THREE.CircleGeometry(2.4,40),stone);disc.rotation.x=-Math.PI/2;disc.position.set(0,.025,-8.8);group.add(disc);
  const corona=new THREE.Mesh(new THREE.RingGeometry(2.44,2.56,40,1,Math.PI*.07,Math.PI*1.72),bright);corona.rotation.x=-Math.PI/2;corona.position.copy(disc.position);group.add(corona);
 }
 if(layout.theme==='sanctum'){
  const room=layout.rooms.find(r=>r.role==='boss')!;
  const rear=room.north+.20;
  for(const x of [-7,-4,4,7]){
   trimBoxes.push([.42,3.65,.34,x,1.82,rear],[.67,.19,.37,x,3.57,rear]);
   crystal(x,3.98,rear,.22,.37);
  }
  const portal=new THREE.Mesh(new THREE.TorusGeometry(2.30,.17,8,32,Math.PI),trim);
  portal.position.set(0,2.33,rear);group.add(portal);
  const sigil=new THREE.Mesh(new THREE.RingGeometry(3.95,4.08,8),bright);
  sigil.position.set(0,.034,-5);sigil.rotation.x=-Math.PI/2;group.add(sigil);
  for(let index=0;index<8;index++){
   const angle=index*Math.PI/4;
   lightBoxes.push([.19,.035,.19,Math.cos(angle)*3.51,.028,-5+Math.sin(angle)*3.51]);
  }
 }


 const gate=(p:Point,color:number,up:boolean)=>{
  const material=new THREE.MeshBasicMaterial({color});
  const depth=up?-1:1;
  for(const side of [-1,1]){
   trimBoxes.push([.28,2.7,.34,p.x+side*1.28,1.35,p.z+depth*.45]);
   crystal(p.x+side*1.28,2.74,p.z+depth*.45,.20,.29);
  }
  trimBoxes.push([2.86,.2,.34,p.x,2.62,p.z+depth*.45]);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.24,.08,.10),material);
  lintel.position.set(p.x,2.57,p.z+depth*.24);group.add(lintel);
 };
 gate(options.exit,echo?0xc0b8ff:0xffd995,false);
 if(options.ascent)gate(options.ascent,layout.glow,true);
 if(!hasGem)gemGeometry.dispose();

 const roomsToLight=layout.rooms.filter(r=>r.role==='boss'||r.role==='hall'||r.role==='entry');
 roomsToLight.sort((a,b)=>Number(b.role==='boss')-Number(a.role==='boss'));
 for(const room of roomsToLight.slice(0,options.quality==='low'?2:4)){
  const {x,z}=center(room),lamp=new THREE.PointLight(layout.glow,room.role==='boss'?28:18,13,2);
  lamp.position.set(x,3.1,z);group.add(lamp);
 }
 boxBatch(group,floorBoxes,floor);boxBatch(group,passageBoxes,darkFloor);
 boxBatch(group,wallBoxes,stone,true);boxBatch(group,trimBoxes,trim);boxBatch(group,lightBoxes,bright);
 return group;
}

// A lower architectural gallery gives the playable floor a physical setting.
// Tall scenery is only behind the playable north boundary; no foreground roof or collision.
export function makeTowerBackdrop(limit:number,stoneColor:number,glowColor:number,paving:THREE.Texture,masonry:THREE.Texture,quality:'low'|'standard'):THREE.Group{
 const group=new THREE.Group(),plan=towerBackdropPlan(limit);
 const floorMap=paving.clone();floorMap.repeat.set(TOWER_BACKDROP_SPAN/5,TOWER_BACKDROP_SPAN/5);floorMap.needsUpdate=true;
 // The caller tracks original textures; cloned texture is registered on group for cleanup.
 group.userData.backdropTextures=[floorMap];
 const base=new THREE.Mesh(new THREE.PlaneGeometry(TOWER_BACKDROP_SPAN,TOWER_BACKDROP_SPAN),new THREE.MeshStandardMaterial({color:new THREE.Color(stoneColor).lerp(new THREE.Color(0x647078),.34),map:floorMap,roughness:.96}));
 base.rotation.x=-Math.PI/2;base.position.y=plan.baseY;base.receiveShadow=true;group.add(base);
 const stone=new THREE.MeshStandardMaterial({color:new THREE.Color(stoneColor).lerp(new THREE.Color(0x596573),.2),map:masonry,roughness:.94});
 const trim=new THREE.MeshStandardMaterial({color:new THREE.Color(stoneColor).lerp(new THREE.Color(0xa6a19a),.35),roughness:.85});
 const magic=new THREE.MeshStandardMaterial({color:glowColor,emissive:glowColor,emissiveIntensity:.42,roughness:.75});
 const blocks:Box[]=[],edges:Box[]=[],runes:Box[]=[],recesses:Box[]=[];
 const e=plan.edge,y=plan.baseY,z=plan.rear;
 // A continuous foundation and low balustrades frame the cutaway without occluding actors.
 const foundationSpan=2*e+3,foundationMap=paving.clone();foundationMap.repeat.set(foundationSpan/5,foundationSpan/5);foundationMap.needsUpdate=true;group.userData.backdropTextures.push(foundationMap);
 const foundation=new THREE.Mesh(new THREE.BoxGeometry(foundationSpan,.65,foundationSpan),new THREE.MeshStandardMaterial({color:new THREE.Color(stoneColor).lerp(new THREE.Color(0x68737c),.46),map:foundationMap,roughness:.94}));foundation.position.y=y+.32;foundation.receiveShadow=true;group.add(foundation);
 // Repeated wall bays maintain the stone texture scale instead of stretching it over the whole hall.
 const wallSpan=2*e+5,bays=Math.ceil(wallSpan/6),bayWidth=wallSpan/bays;
 for(let i=0;i<bays;i++)blocks.push([bayWidth+.015,4.6,.8,-wallSpan/2+(i+.5)*bayWidth,y+2.3,z-1.6]);
 for(const x of [-e,e]){
  blocks.push([.65,.85,2*e,x,y+.42,0]);edges.push([.90,.15,2*e,x,y+.87,0]);
  for(let zz=-e+2;zz<e;zz+=5){blocks.push([.9,1.35,.9,x,y+.67,zz]);edges.push([1.13,.14,1.13,x,y+1.4,zz]);}
 }
 for(const x of plan.columns){
  blocks.push([1.1,4.8,1.2,x,y+2.4,z]);edges.push([1.5,.32,1.5,x,y+.16,z],[1.55,.3,1.45,x,y+4.65,z]);
  runes.push([.24,1.2,.09,x,y+2.9,z+.66]);
 }
 edges.push([2*e+5,.3,1.1,0,y+4.8,z]);
 const archGeometry=new THREE.TorusGeometry(2.38,.13,5,quality==='low'?10:20,Math.PI);
 for(let i=1;i<plan.columns.length;i++){
  const x=(plan.columns[i]+plan.columns[i-1])/2;
  const arch=new THREE.Mesh(archGeometry,trim);arch.position.set(x,y+2.25,z+.15);group.add(arch);
  edges.push([.22,2.1,.3,x-2.38,y+1.15,z+.15],[.22,2.1,.3,x+2.38,y+1.15,z+.15]);
  recesses.push([3.65,2.7,.12,x,y+1.85,z-1.08]);
  runes.push([.20,.85,.10,x,y+2.65,z-.96]);
 }
 if(plan.columns.length<2)archGeometry.dispose();
 boxBatch(group,blocks,stone);boxBatch(group,edges,trim);boxBatch(group,recesses,new THREE.MeshStandardMaterial({color:new THREE.Color(stoneColor).multiplyScalar(.42),roughness:1}));boxBatch(group,runes,magic);
 return group;
}
