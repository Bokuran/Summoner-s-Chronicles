import {BACKDROP_SPAN,horizonTrees,markerNear} from './worldBackdrop.ts';
import { towerAtmosphere } from './environmentArt.ts';
import {visibleWorldLabels,type LabelBox} from './worldLabelLayout.ts';
import type {WorldSound} from '../audio/audioModel.ts';
import {renderDue,measuredFps} from './renderDiagnostics.ts';
import {renderSettings,type Settings} from '../game/settings';
import {WAYPOINTS,EXPLORATION_LOOT,explorationLootAvailable,type Exploration} from '../game/exploration';
import {behaviorStep, temperamentName} from '../game/behavior';
import {BEASTS} from '../game/battle';
import {rarityColor} from '../game/rarity';
import {isSpawned, startPatrol, patrolStep, updatePatrolActor, noctylRespawnRemaining, type Patrol, type Respawns, type LiveEncounter} from '../game/hunting';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CITY2_VALLEY_GATE, VALLEY_EXIT, VALLEY_OBSTACLES, ECHO_GATE, ECHO_TOWER_CENTER, CITY_ANVIL, OBSTACLES, movePlayer, nearestEncounter, encountersFor, obstaclesFor, floorNumber, isTower, TOWER_ASCENT, TOWER_EXIT, TOWER_GATE, CITY_GATE, CITY_EXIT, cityNpcs, isCity, FOREST_CITY_GATE, FOREST_GATE, FOREST_EXIT, FOREST_OBSTACLES, companionTarget, smoothCompanionStep, companionHeading, companionDistance, DEFAULT_COMPANION_HEADING, type Zone, type Encounter, type Point } from '../game/world';
import {towerLayout} from '../game/towerLayout.ts';
import {NOCTYL_TRIAL_ID,echoFloor,echoReleasedFloors,isEchoTower} from '../game/echoTower.ts';
import {makeEchoStoneTexture,makeTowerArchitecture,makeTowerBackdrop} from './towerArchitecture.ts';

import noctylArt from '../assets/trials/noctyl.webp';
import { beastTexture } from './spriteTexture';
import { CHARACTER_ART } from './characterAssets';
import { characterForNpc, characterLayout, characterMotion, type CharacterId } from './characterVisual';
import { worldBeastLayout } from './beastScale';
import { SCENERY, isExterior, facadeDirection, HOUSE_FOOTPRINT, HOUSE_ROOF_WIDTH, CITY_APPROACH, ROAD_CONTINUATIONS, clearDistantRoad, sceneryRandom, type SurfaceKind } from './worldScenery.ts';
import { resourceArt, facadeProps, rockDetails, treeRoots, ruinDetails, type PropPart, type PropShape } from './worldProps.ts';
import {WORLD_VISUAL_BUDGET,atmosphereVisual} from './worldVisualProfile.ts';
import { paintSurface, paintBark, paintCanopy } from './terrainArt.ts';
import { groundDetails, NATURE_ROADS, FACADE_SIGNS, type ScenicRoad } from './worldDetail.ts';
import { paintRoadMask, NATURE_ROAD_BOUNDS, type RoadBounds } from './roadSurface.ts';
import { hourAt, nextDayPhase, clockLabel, daylightAt, localLightProfile } from './worldDaylight.ts';
import { weatherAt, nextWeatherOffset, WEATHER_LABELS, weatherLighting, rainCount, rainDrop, waterOffset } from './worldWeather.ts';
let weatherOffset=0;
const worldWeather=(now:number)=>weatherAt(now,weatherOffset);
function advanceWeather(){weatherOffset=nextWeatherOffset(performance.now(),weatherOffset);}
// The visual clock continues across zone remounts and battles, and starts at noon on page load.
let dayOffset=12;
const worldHour=(now:number)=>hourAt(now,dayOffset);
function advanceDay(){const now=performance.now();dayOffset+=nextDayPhase(worldHour(now))-worldHour(now);}
import type { BeastId } from '../game/battle';
import type { Loadout } from '../game/equipment';
import { FORGE } from '../game/equipment';
import { resourcesFor, type ResourceKind } from '../game/inventory';

type Props = {onSound?:(sample:WorldSound)=>void;quality:Settings['quality'];motion:Settings['motion'];showDiagnostics:boolean;frameLimit:Settings['frameLimit'];exploration?:Exploration;zone:Zone;companion:BeastId;gear?:Loadout;paused:boolean;gathered:string[];position:{current:Point};respawns:Respawns;onMove:(p:Point,live:LiveEncounter[])=>void;onInteract:(live:LiveEncounter[])=>void;interactionRef:{current:(()=>void)|null}};
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.85});
function mesh(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0) { const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o; }
function ring(radius:number,color:number) {const r=new THREE.Mesh(new THREE.RingGeometry(radius-.07,radius,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.8}));r.rotation.x=-Math.PI/2;r.position.y=.045;return r;}
function character(cloak=0x2d8192,hairColor=0x30273c) {
  const g=new THREE.Group(), navy=mat(0x243b53), gold=mat(0xe4c184), skin=mat(0xf0c8a2), hair=mat(hairColor), teal=mat(cloak);
  g.add(mesh(new THREE.CylinderGeometry(.28,.44,.82,8),navy,0,.98),mesh(new THREE.SphereGeometry(.29,12,10),skin,0,1.66),mesh(new THREE.SphereGeometry(.31,10,8,0,Math.PI*2,0,Math.PI*.62),hair,0,1.72));
  const cape=mesh(new THREE.BoxGeometry(.61,.83,.09),teal,0,.99,-.26);cape.rotation.x=-.19;g.add(cape,mesh(new THREE.CylinderGeometry(.32,.33,.09,10),gold,0,1.32));
  const legs=[-.16,.16].map(x=>{const l=new THREE.Group();l.position.set(x,.62,0);l.add(mesh(new THREE.CylinderGeometry(.105,.13,.48,8),navy,0,-.22),mesh(new THREE.BoxGeometry(.23,.18,.34),hair,0,-.49,.07));g.add(l);return l;});
  for(const s of [-1,1]){const a=mesh(new THREE.CylinderGeometry(.09,.12,.58,8),teal,s*.36,1.01,0);a.rotation.z=s*.16;g.add(a,mesh(new THREE.SphereGeometry(.14,8,6),gold,s*.31,1.27,0),mesh(new THREE.BoxGeometry(.045,.65,.045),gold,s*.24,1.01,-.33));}g.add(mesh(new THREE.CylinderGeometry(.34,.36,.065,10),gold,0,.76),mesh(new THREE.OctahedronGeometry(.095),gold,0,1.16,.33));
  g.add(mesh(new THREE.CylinderGeometry(.035,.045,1.2,8),gold,.52,.8,.15),mesh(new THREE.OctahedronGeometry(.15),mat(0x8fe6eb),.52,1.47,.15));
  return {g,legs};
}
export default function World({onSound,quality,motion,showDiagnostics,frameLimit,position,respawns,onMove,onInteract,paused,gathered,zone,companion,gear,interactionRef,exploration}:Props) {
  const diagnosticRef=useRef({showDiagnostics,frameLimit});diagnosticRef.current={showDiagnostics,frameLimit};
  const diagnosticHost=useRef<HTMLDivElement>(null);
  const soundRef=useRef(onSound);soundRef.current=onSound;
  const motionRef=useRef(motion);motionRef.current=motion;
  const explorationRef=useRef(exploration);explorationRef.current=exploration;
  const respawnRef=useRef(respawns);respawnRef.current=respawns;const companionRef=useRef({companion,gear});companionRef.current={companion,gear};const gatheredRef=useRef(gathered);gatheredRef.current=gathered;const pauseRef=useRef(paused);pauseRef.current=paused;const host=useRef<HTMLDivElement>(null);const callbacks=useRef({onMove,onInteract});callbacks.current={onMove,onInteract};const [error,setError]=useState('');const [timeLabel,setTimeLabel]=useState(()=>clockLabel(worldHour(performance.now())));const [weatherLabel,setWeatherLabel]=useState(()=>WEATHER_LABELS[worldWeather(performance.now()).kind]);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    let renderer:THREE.WebGLRenderer;
    const graphics=renderSettings(quality,window.devicePixelRatio),budget=WORLD_VISUAL_BUDGET[quality];
    try {renderer=new THREE.WebGLRenderer({antialias:graphics.antialias});}catch {setError('Не удалось запустить WebGL. Проверь аппаратное ускорение браузера и видеодрайвер.');return;}
    setError('');renderer.setPixelRatio(graphics.pixelRatio);renderer.shadowMap.enabled=graphics.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;el.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xb6d9d4);scene.fog=new THREE.Fog(0xb6d9d4,29,82);
    const camera=new THREE.PerspectiveCamera(43,1,.1,120);
    const hemisphere=new THREE.HemisphereLight(0xe5f6ff,0x41604a,2.0);scene.add(hemisphere);const sun=new THREE.DirectionalLight(0xffe5b6,2.55);sun.position.set(-15,25,11);sun.castShadow=graphics.shadows;sun.shadow.mapSize.set(budget.shadowSize,budget.shadowSize);Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:75});sun.shadow.radius=3;sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;scene.add(sun);
    // Canvas-painted textures: deterministic, local, no external image requests.
    const textures:THREE.Texture[]=[];
    const surfaceCache=new Map<string,THREE.CanvasTexture>();
    const outdoorTrails:{material:THREE.MeshStandardMaterial;color:THREE.Color}[]=[];
    const windTime={value:0},windStrength={value:.45};
    const waterMaterials:THREE.MeshStandardMaterial[]=[];
    const actorMaterials:THREE.SpriteMaterial[]=[];
    const eveningMaterials:THREE.MeshStandardMaterial[]=[];
    const lightSources:{position:THREE.Vector3;color:number;strength:number}[]=[];
    function localGlow(x:number,y:number,z:number,color=0xffbc75,strength=1){lightSources.push({position:new THREE.Vector3(x,y,z),color,strength});}
    let disposed=false,contextLost=false;
    // Keep the existing 3D figure visible until its local artwork actually loads.
    function attachCharacter(parent:THREE.Group,id:CharacterId,fallback:readonly THREE.Object3D[]){
      const layout=characterLayout(id);
      const material=new THREE.SpriteMaterial({transparent:true,alphaTest:.04,depthWrite:false,toneMapped:false});
      actorMaterials.push(material);const model=new THREE.Sprite(material);model.visible=false;model.center.set(.5,layout.anchorY);model.scale.set(layout.width,layout.height,1);model.position.y=.025;parent.add(model);
      const texture=new THREE.TextureLoader().load(CHARACTER_ART[id],()=>{if(disposed)return;fallback.forEach(o=>o.visible=false);model.visible=true;},undefined,()=>{/* old figure remains visible */});
      texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;material.map=texture;material.needsUpdate=true;textures.push(texture);
      return {model,texture};
    }
    const actorLabels=new Map<THREE.Sprite,{id:string;companion:boolean}>();
    const labelPoint=new THREE.Vector3(),labelCameraPoint=new THREE.Vector3();
    function updateActorLabels(hero:Point){
      // Project billboards in camera space, not their ground coordinates.
      camera.updateMatrixWorld();
      const w=el!.clientWidth,h=el!.clientHeight,boxes:LabelBox[]=[];
      for(const [plate,entry] of actorLabels){
        // Respawned creatures keep their label; hidden parents never reserve screen space.
        if(!plate.parent?.visible){plate.visible=false;continue;}
        plate.getWorldPosition(labelPoint);
        labelCameraPoint.copy(labelPoint).applyMatrix4(camera.matrixWorldInverse);
        const depth=-labelCameraPoint.z;
        if(depth<=camera.near||depth>=camera.far){plate.visible=false;continue;}
        const distance=Math.hypot(labelPoint.x-hero.x,labelPoint.z-hero.z);
        labelPoint.project(camera);
        const x=(labelPoint.x+1)*w/2,y=(1-labelPoint.y)*h/2;
        const halfW=plate.scale.x*camera.projectionMatrix.elements[0]*w/(4*depth);
        const halfH=plate.scale.y*camera.projectionMatrix.elements[5]*h/(4*depth);
        boxes.push({...entry,left:x-halfW,right:x+halfW,top:y-halfH,bottom:y+halfH,distance});
      }
      const visible=visibleWorldLabels(boxes,w,h);
      for(const [plate,entry] of actorLabels)plate.visible=visible.has(entry.id);
    }
    // Camera-facing nameplates; local textures, shared cleanup with the scene.
    function nameplate(name:string,subtitle:string,color:string,y:number,actorId?:string){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
      const compact=actorId!==undefined;
      ctx.font='bold 34px Trebuchet MS, sans-serif';const nameWidth=ctx.measureText(name).width;ctx.font='24px Trebuchet MS, sans-serif';
      canvas.width=Math.ceil(Math.max(nameWidth,ctx.measureText(subtitle).width)+32);canvas.height=82;
      ctx.fillStyle=compact?'rgba(12,27,36,.94)':'rgba(12,27,36,.88)';
      if(compact){ctx.beginPath();ctx.roundRect(1,1,canvas.width-2,canvas.height-2,9);ctx.fill();ctx.strokeStyle='rgba(185,209,210,.42)';ctx.lineWidth=2;ctx.stroke();}
      else{ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.strokeRect(2,2,canvas.width-4,canvas.height-4);}
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 34px Trebuchet MS, sans-serif';ctx.fillStyle=color;ctx.fillText(name,canvas.width/2,24);ctx.font='24px Trebuchet MS, sans-serif';ctx.fillStyle='#e3ecea';ctx.fillText(subtitle,canvas.width/2,60);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
      const plate=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));const height=compact?.66:.76;plate.scale.set(canvas.width/82*height,height,1);plate.position.y=y;plate.renderOrder=10;if(actorId!==undefined){plate.material.fog=false;actorLabels.set(plate,{id:actorId,companion:actorId==='companion'});}return plate;
    }
    function surface(kind:SurfaceKind,repeatX=1,repeatY=repeatX){
      const key=`${kind}:${repeatX}:${repeatY}`,cached=surfaceCache.get(key);if(cached)return cached;
      const texture=new THREE.CanvasTexture(paintSurface(kind));texture.colorSpace=THREE.SRGBColorSpace;
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
      texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(texture);surfaceCache.set(key,texture);return texture;
    }
    function echoStone(kind:'paving'|'masonry',repeatX:number,repeatY:number){
      const texture=makeEchoStoneTexture(kind);
      if(!texture)return surface(kind,repeatX,repeatY);
      texture.repeat.set(repeatX,repeatY);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      textures.push(texture);return texture;
    }
    function exteriorTower(group:THREE.Group,wall:THREE.Material,trim:THREE.Material,bands:THREE.Material,glow:THREE.Material,roofColor:number){
      const roof=new THREE.MeshStandardMaterial({color:roofColor,map:surface('roof',3,2),roughness:.9});
      group.add(mesh(new THREE.CylinderGeometry(2.4,2.8,9,12),wall,0,4.5),mesh(new THREE.CylinderGeometry(2.85,2.85,.32,12),trim,0,1),mesh(new THREE.CylinderGeometry(2.8,2.8,.4,12),trim,0,8.7),mesh(new THREE.ConeGeometry(2.8,3.1,12),roof,0,10.45));
      for(const y of [.25,3.15,5.9,8.1])group.add(mesh(new THREE.CylinderGeometry(2.69,2.69,.13,12),bands,0,y));
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        const pillar=mesh(new THREE.BoxGeometry(.35,6.8,.32),trim,Math.sin(angle)*2.43,4.65,Math.cos(angle)*2.43);
        const slit=mesh(new THREE.BoxGeometry(.22,.83,.09),glow,Math.sin(angle+.39)*2.44,6.95,Math.cos(angle+.39)*2.44);
        pillar.rotation.y=angle;slit.rotation.y=angle+.39;group.add(pillar,slit);
      }
      group.add(mesh(new THREE.BoxGeometry(1.55,2.5,.15),trim,0,1.25,2.69),mesh(new THREE.BoxGeometry(1.1,2.08,.12),glow,0,1.13,2.8),mesh(new THREE.OctahedronGeometry(.44),glow,0,2.77,2.77));
    }
    const exterior=isExterior(zone)?SCENERY[zone]:undefined;
    if(exterior){scene.background=new THREE.Color(exterior.sky);scene.fog=new THREE.Fog(exterior.sky,exterior.fogNear,exterior.fogFar);}
    const groundMat=new THREE.MeshStandardMaterial({color:exterior?.ground??0xffffff,map:surface('grass',BACKDROP_SPAN/5),roughness:1});
    const ground=mesh(new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),groundMat);ground.rotation.x=-Math.PI/2;ground.castShadow=false;scene.add(ground);
    // One blended surface per outdoor route network. Use a separate world-aligned
    // alpha map so repeated dirt detail is not stretched with the coverage mask.
    function scenicPaths(roads:readonly ScenicRoad[],bounds:RoadBounds,color:number){
      const alpha=new THREE.CanvasTexture(paintRoadMask(roads,bounds));
      alpha.colorSpace=THREE.NoColorSpace;alpha.wrapS=alpha.wrapT=THREE.ClampToEdgeWrapping;
      alpha.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(alpha);
      const material=new THREE.MeshStandardMaterial({color,map:surface('trail',bounds.width/5,bounds.length/5),alphaMap:alpha,transparent:true,alphaTest:.008,depthWrite:false,roughness:1});
      const p=mesh(new THREE.PlaneGeometry(bounds.width,bounds.length),material,bounds.x,.012,bounds.z);
      p.rotation.x=-Math.PI/2;p.castShadow=false;p.renderOrder=-2;scene.add(p);outdoorTrails.push({material,color:material.color.clone()});
    }
    const barkTexture=new THREE.CanvasTexture(paintBark());barkTexture.colorSpace=THREE.SRGBColorSpace;barkTexture.wrapS=barkTexture.wrapT=THREE.RepeatWrapping;barkTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(barkTexture);
    const canopyTexture=new THREE.CanvasTexture(paintCanopy());canopyTexture.colorSpace=THREE.SRGBColorSpace;canopyTexture.wrapS=canopyTexture.wrapT=THREE.RepeatWrapping;textures.push(canopyTexture);
    const bark=new THREE.MeshStandardMaterial({color:0xc1ab91,map:barkTexture,roughness:1}),leaf=[0x365735,0x628044,0x91a34c].map(color=>new THREE.MeshStandardMaterial({color,map:quality==='standard'?canopyTexture:null,roughness:.92})),stone=mat(0x79877e);
    const trunkGeo=new THREE.CylinderGeometry(.17,.36,2.9,10),crownGeo=new THREE.IcosahedronGeometry(1,budget.crownDetail);
    // Smooth, irregular lobes instead of identical balls; repeated vertices get the same deformation.
    const vertices=crownGeo.attributes.position;
    for(let i=0;i<vertices.count;i++){const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),k=1+.075*Math.sin(x*11+y*7+z*13)+.045*Math.sin(x*23-z*17);vertices.setXYZ(i,x*k,y*k,z*k);}
    // Shared radial normals remove harsh low-poly seams while retaining the silhouette.
    const normals=crownGeo.attributes.normal;const radial=new THREE.Vector3();
    for(let i=0;i<vertices.count;i++){radial.set(vertices.getX(i),vertices.getY(i),vertices.getZ(i)).normalize();normals.setXYZ(i,radial.x,radial.y,radial.z);}
    normals.needsUpdate=true;crownGeo.computeBoundingSphere();
    const branchGeo=new THREE.CylinderGeometry(.045,.15,1.55,7);
    type InstancePose={x:number;y:number;z:number;sx:number;sy:number;sz:number;rx?:number;ry?:number;rz?:number};
    function instances(geometry:THREE.BufferGeometry,material:THREE.Material,poses:InstancePose[],shadows=false){
      const batch=new THREE.InstancedMesh(geometry,material,poses.length),temp=new THREE.Object3D();batch.castShadow=shadows;batch.receiveShadow=true;
      poses.forEach((p,i)=>{temp.position.set(p.x,p.y,p.z);temp.rotation.set(p.rx??0,p.ry??0,p.rz??0);temp.scale.set(p.sx,p.sy,p.sz);temp.updateMatrix();batch.setMatrixAt(i,temp.matrix);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();return batch;
    }
    // Group static details by shared shape/material; original parent handles visibility and transforms.
    const propGeometries=new Map<PropShape,THREE.BufferGeometry>();
    const propMaterials=new Map<string,THREE.MeshStandardMaterial>();
    function propGeometry(shape:PropShape){
      let g=propGeometries.get(shape);if(g)return g;
      switch(shape){
        case 'box':g=new THREE.BoxGeometry(1,1,1);break;
        case 'cylinder':g=new THREE.CylinderGeometry(.5,.5,1,10);break;
        case 'stone':g=new THREE.DodecahedronGeometry(1);break;
        case 'gem':g=new THREE.OctahedronGeometry(1);break;
        case 'leaf':g=new THREE.SphereGeometry(.5,8,6);break;
      }propGeometries.set(shape,g);return g;
    }
    function staticProps(parent:THREE.Group,parts:readonly PropPart[]){
      const batches=new Map<string,PropPart[]>();
      for(const p of parts){const key=`${p.shape}:${p.emissive?p.color:"matte"}`;const list=batches.get(key)??[];list.push(p);batches.set(key,list);}
      for(const list of batches.values()){
        const p=list[0],key=p.emissive?`glow:${p.color}`:"matte";let material=propMaterials.get(key);
        if(!material){material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,emissive:p.emissive?p.color:0,emissiveIntensity:p.emissive?.45:0});propMaterials.set(key,material);}
        const batch=instances(propGeometry(p.shape),material,list,false);list.forEach((part,i)=>batch.setColorAt(i,new THREE.Color(part.color)));if(batch.instanceColor)batch.instanceColor.needsUpdate=true;parent.add(batch);
      }
    }
    function tree(group:THREE.Group,variation:number){
      const rng=sceneryRandom(Math.round(variation*1000)+54821);
      const seed=variation,conifer=Math.abs(Math.round(seed))%3!==0,scale=.88+rng()*.23;
      group.add(mesh(trunkGeo,bark,0,1.45));
      const branches:InstancePose[]=[],crowns:InstancePose[][]=[[],[],[]];
      const add=(i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>crowns[i%3].push({x,y,z,sx,sy,sz,ry:rng()*6.28});
      for(let i=0;i<5;i++){const a=i*2.4+seed;branches.push({x:Math.cos(a)*.37,y:2.1,z:Math.sin(a)*.37,sx:.9,sy:1,sz:.9,rx:Math.sin(a)*.66,rz:-Math.cos(a)*.66});}
      if(conifer){
        // Tapered, broken canopy made of overlapping irregular sprays rather than stacked cones.
        for(let tier=0;tier<5;tier++){const r=1.2-tier*.19,y=1.95+tier*.61;
          add(tier,0,y+.23,0,r*.82,.70,r*.82);
          for(let j=0;j<(quality==='low'?3:6);j++){const a=j*Math.PI*2/(quality==='low'?3:6)+tier*.68+seed;add((j+tier)%3,Math.cos(a)*r*.58,y,Math.sin(a)*r*.58,r*.66,.45+rng()*.16,r*.66);}
        }add(2,0,4.85,0,.32,.72,.32);
      }else{
        for(let i=0;i<(quality==='low'?8:17);i++){const a=i*2.399+seed,r=.56+rng()*.46;add(i,Math.cos(a)*r,2.85+rng()*1.08,Math.sin(a)*r,.78+rng()*.34,.66+rng()*.35,.8+rng()*.26);}
        add(2,0,4.15,0,.78,.70,.78);
      }
      group.add(instances(branchGeo,bark,branches,true));for(let i=0;i<3;i++)if(crowns[i].length)group.add(instances(crownGeo,leaf[i],crowns[i],true));
      group.scale.setScalar(scale);
    }

    const metal=mat(0x42545b), wall=new THREE.MeshStandardMaterial({color:0xa6b7b4,map:surface('masonry',3,4),roughness:.9}),trim=mat(0x476669),gold=mat(0xb69b64),glow=new THREE.MeshStandardMaterial({color:0x9de7e8,emissive:0x398f9d,emissiveIntensity:1.6});
    for(const o of OBSTACLES){const group=new THREE.Group();group.position.set(o.x,0,o.z);
      if(o.kind==='tree'){tree(group,o.x);if(zone==='clearing')staticProps(group,treeRoots(.83,Math.round(o.x*57+o.z*173)));}
      else if(o.kind==='rock'){const r=mesh(new THREE.DodecahedronGeometry(1),stone,0,.5);r.scale.set(1,.65,.85);r.rotation.y=o.x;group.add(r);const moss=mesh(new THREE.IcosahedronGeometry(.63,1),leaf[1],-.14,.75,.05);moss.scale.set(1,.25,.85);group.add(moss);if(zone==='clearing')staticProps(group,rockDetails(o.radius,Math.round(o.x*57+o.z*173)));}
      else if(o.kind==='forge'){const base=mat(0x5c4637);group.add(mesh(new THREE.BoxGeometry(1.7,.3,1.4),base,0,.15),mesh(new THREE.BoxGeometry(.8,.8,.7),base,0,.65),mesh(new THREE.BoxGeometry(1.4,.22,.65),metal,0,1.1),mesh(new THREE.ConeGeometry(.35,.8,4),metal,.92,1.1));group.add(mesh(new THREE.BoxGeometry(.55,.45,.6),new THREE.MeshStandardMaterial({color:0xffa653,emissive:0xf36c27,emissiveIntensity:2}),-.4,.52,.45));const firelight=new THREE.PointLight(0xffa352,12,5,2);firelight.position.set(-.4,.9,.5);group.add(firelight);}
      else exteriorTower(group,wall,trim,gold,glow,0x496773);
      scene.add(group);
    }
    // Distant decorative forest, outside the playable boundary. No new colliders.
    const distantTrunks=new THREE.InstancedMesh(trunkGeo,bark,40),distantCrowns=leaf.map(m=>new THREE.InstancedMesh(crownGeo,m,80));const forestDummy=new THREE.Object3D(),counts=[0,0,0];
    for(let i=0;i<40;i++){const a=i*Math.PI*2/40,r=34+3*Math.sin(i*2.17),{x,z}=clearDistantRoad(zone,Math.cos(a)*r,Math.sin(a)*r),k=.85+.28*Math.sin(i*3.1)**2;forestDummy.position.set(x,1.45*k,z);forestDummy.scale.setScalar(k);forestDummy.rotation.set(0,0,0);forestDummy.updateMatrix();distantTrunks.setMatrixAt(i,forestDummy.matrix);for(let j=0;j<6;j++){const v=j*2.4+i;forestDummy.position.set(x+(j===5?0:Math.cos(v)*.58*k),(j===5?4.1:2.65+j*.28)*k,z+(j===5?0:Math.sin(v)*.58*k));forestDummy.scale.set((j===5?.65:1.05-j*.065)*k,(j===5?.8:1.05-j*.045)*k,(j===5?.67:1.12-j*.06)*k);forestDummy.rotation.set(0,v,0);forestDummy.updateMatrix();distantCrowns[j%3].setMatrixAt(counts[j%3]++,forestDummy.matrix);}}
    scene.add(distantTrunks,...distantCrowns);
    // Seeded decorative grass and wildflowers. They never affect collision.
    let seed=812;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    // Actual roads and points of interest determine decoration exclusion in each zone.
    function plantGeometry(fern:boolean){
      const vertices:number[]=[];
      const blades=fern?7:budget.grassBlades;
      for(let i=0;i<blades;i++){
        const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),w=fern?.045:.028,h=fern?.34:.24+(i%4)*.085,r=fern?.35:.14+(i%3)*.07;
        // Two curved ribbon segments: roots are fixed and tips receive GPU wind.
        const bx=-dz*w,bz=dx*w,mx=dx*r*.38,mz=dz*r*.38,my=h*.66,wx=bx*.62,wz=bz*.62;
        vertices.push(bx,0,bz,-bx,0,-bz,mx+wx,my,mz+wz,-bx,0,-bz,mx-wx,my,mz-wz,mx+wx,my,mz+wz,mx+wx,my,mz+wz,mx-wx,my,mz-wz,dx*r,h,dz*r);
      }
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();return geo;
    }
    function flowerGeometry(){
      const petal=new THREE.SphereGeometry(1,8,5),parts:THREE.BufferGeometry[]=[];
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;parts.push(petal.clone().scale(.065,.022,.04).rotateY(-a).translate(Math.cos(a)*.058,0,Math.sin(a)*.058));}
      parts.push(petal.clone().scale(.034,.032,.034));const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());petal.dispose();return merged??new THREE.OctahedronGeometry(.095);
    }
    function decorateNature(nature:'clearing'|'forest'|'valley'){
      const details=groundDetails(nature,quality),group=new THREE.Group(),gr=plantGeometry(false),fe=plantGeometry(true),fl=flowerGeometry();
      const greens=nature==='forest'?[0x426b4d,0x537b50,0x78935c]:[0x47632f,0x75943f,0xabbc5c];
      const blooms=nature==='forest'?[0xb3a7d8,0xf5ddb1,0x91b4e1]:[0xffdfa1,0xf0f0d7,0xbda6d5];
      for(let i=0;i<3;i++)for(const kind of ['grass','fern','flower'] as const){
        const poses=details.filter(d=>d.kind===kind&&d.palette===i).map(d=>({x:d.x,y:kind==='flower'?.095*d.scale+.025:.025,z:d.z,sx:d.scale,sy:d.scale,sz:d.scale,ry:d.angle}));
        if(!poses.length)continue;
        const material=new THREE.MeshStandardMaterial({color:kind==='flower'?blooms[i]:greens[i],roughness:1,side:THREE.DoubleSide});
        if(budget.wind&&kind!=='flower'){
          material.onBeforeCompile=shader=>{
            shader.uniforms.chronicleWindTime=windTime;shader.uniforms.chronicleWindStrength=windStrength;
            shader.vertexShader='uniform float chronicleWindTime; uniform float chronicleWindStrength;\n'+shader.vertexShader;
            shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
              #ifdef USE_INSTANCING
              float phase = instanceMatrix[3].x * 0.73 + instanceMatrix[3].z * 0.41;
              float flex = position.y * position.y;
              transformed.x += sin(chronicleWindTime * 1.8 + phase) * flex * chronicleWindStrength * 0.7;
              transformed.z += cos(chronicleWindTime * 1.15 + phase) * flex * chronicleWindStrength * 0.35;
              #endif`);
          };
          material.customProgramCacheKey=()=> 'chronicle-grass-wind-v1';
        }
        group.add(instances(kind==='grass'?gr:kind==='fern'?fe:fl,material,poses));
      }
      const stems=details.filter(d=>d.kind==='flower').map(d=>({x:d.x,y:.025+.06*d.scale,z:d.z,sx:d.scale,sy:d.scale,sz:d.scale}));
      if(stems.length)group.add(instances(new THREE.CylinderGeometry(.012,.018,.12,5),mat(greens[1]),stems));
      // Low shrubs cluster around existing safe fern points, never creating colliders.
      const shrubs=details.filter(d=>d.kind==='fern').slice(0,quality==='low'?10:46);
      if(shrubs.length){const poses:InstancePose[]=[];for(const d of shrubs)for(let j=0;j<3;j++){const a=d.angle+j*2.399;poses.push({x:d.x+Math.cos(a)*.12,y:.19*d.scale,z:d.z+Math.sin(a)*.12,sx:.24*d.scale,sy:.21*d.scale,sz:.26*d.scale,ry:a});}group.add(instances(crownGeo,leaf[1],poses));}
      scene.add(group);
    }
    const motePositions=new Float32Array(60*3);for(let i=0;i<60;i++){motePositions[i*3]=rand()*48-24;motePositions[i*3+1]=.7+rand()*2.4;motePositions[i*3+2]=rand()*48-24;}
    const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));const moteMat=new THREE.PointsMaterial({color:0xffe5a5,size:.08,transparent:true,opacity:.65,depthWrite:false});const motes=new THREE.Points(moteGeo,moteMat);scene.add(motes);
    const smith=new THREE.Group(),smithSkin=mat(0xf1c6a0),smithHair=mat(0xa34d38),smithApron=mat(0x83533c),smithShirt=mat(0xe4c49b),smithBoot=mat(0x433832);smith.position.set(FORGE.x,0,FORGE.z);smith.add(mesh(new THREE.CylinderGeometry(.29,.39,.78,8),smithApron,0,.98),mesh(new THREE.SphereGeometry(.28,12,10),smithSkin,0,1.66),mesh(new THREE.SphereGeometry(.31,10,8,0,Math.PI*2,0,Math.PI*.67),smithHair,0,1.73),mesh(new THREE.SphereGeometry(.2,9,7),smithHair,0,1.48,-.27));for(const sign of [-1,1]){smith.add(mesh(new THREE.CylinderGeometry(.1,.13,.54,8),smithShirt,sign*.35,1.0),mesh(new THREE.CylinderGeometry(.12,.14,.53,8),smithBoot,sign*.15,.35));}smith.add(mesh(new THREE.BoxGeometry(.24,.25,.24),mat(0x4c535a),.46,.86,.12),mesh(new THREE.CylinderGeometry(.04,.04,.5,6),mat(0x8c6347),.46,.59,.12));const smithMarker=mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:0xffcb82}),0,2.25);smith.add(smithMarker);scene.add(smith);smith.visible=false;
    const resourceColors:Record<ResourceKind,number>={wood:0xd9b080,ore:0xf4a96a,herb:0xc2f5a4,silver:0xc4e3ef,rune:0xc4a4ff,prismChip:0x75dce5,echoReed:0xafda89,veinOre:0x82a5d6};
    const explorationModels=[...WAYPOINTS,...EXPLORATION_LOOT].filter(n=>n.zone===zone).map(n=>{
      const group=new THREE.Group();group.position.set(n.x,0,n.z);const waypoint=!('kind' in n);const crystal=waypoint?mat(0x71818c):null;
      if(waypoint){group.add(mesh(new THREE.CylinderGeometry(.7,.9,.28,8),mat(0x697b87),0,.14),mesh(new THREE.CylinderGeometry(.23,.36,1.3,6),mat(0x87999e),0,.8),mesh(new THREE.OctahedronGeometry(.42),crystal!,0,1.65),nameplate(n.name,'Путевая точка','#9debf2',2.45));}
      else if(n.kind==='trial'){
        if(n.id===NOCTYL_TRIAL_ID){
          const layout=worldBeastLayout('aether'),texture=new THREE.TextureLoader().load(noctylArt);
          texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;textures.push(texture);
          const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});actorMaterials.push(material);
          const noctyl=new THREE.Sprite(material);noctyl.center.set(.5,.10);noctyl.scale.set(layout.width,layout.height,1);noctyl.position.y=.12;
          group.add(noctyl,nameplate(n.name,'Ур. 25 · Босс','#f7e8ac',layout.labelY,`trial:${n.id}`));
          group.visible=noctylRespawnRemaining(respawnRef.current,Date.now())===0;
          group.userData={noctyl,patrol:startPatrol(n),alive:group.visible};
        }else{
          const pedestal=mat(0x30423c),crown=mat(0xba9563),seal=new THREE.MeshBasicMaterial({color:0xe5ed93});
          group.add(mesh(new THREE.CylinderGeometry(.82,1.15,.22,8),pedestal,0,.12),mesh(new THREE.CylinderGeometry(.66,.79,.3,8),crown,0,.39),mesh(new THREE.OctahedronGeometry(.42),seal,0,1.27),nameplate(n.name,n.id==='thornwarden'?'Испытание пятого этажа':'Страж резонатора','#f7e8ac',2.9));
          const antlerGeometry=new THREE.ConeGeometry(.13,.73,5);
          for(let i=0;i<8;i++){
            const angle=i*Math.PI/4,antler=mesh(antlerGeometry,crown,Math.cos(angle)*.55,1.18,Math.sin(angle)*.55);
            antler.rotation.z=-Math.cos(angle)*.36;antler.rotation.x=Math.sin(angle)*.36;group.add(antler);
          }
        }
      }
      else if(n.kind==='rune'){
        const pedestal=mat(0x3c4f68),facet=new THREE.MeshBasicMaterial({color:0xa4d7ff});
        group.add(mesh(new THREE.CylinderGeometry(.44,.68,.31,6),pedestal,0,.16),mesh(new THREE.CylinderGeometry(.16,.25,.73,6),pedestal,0,.65),mesh(new THREE.OctahedronGeometry(.34),facet,0,1.27),nameplate(n.name,'Древняя руна','#bbdefa',2.32));
        const chip=new THREE.OctahedronGeometry(.10);
        for(const x of [-.40,.40])group.add(mesh(chip,facet,x,1.12,.05));
      }
      else if(n.kind==='chest'){group.add(mesh(new THREE.BoxGeometry(1,.52,.65),mat(0x80552f),0,.3),mesh(new THREE.BoxGeometry(1.05,.17,.7),mat(0xb78a4c),0,.64),mesh(new THREE.BoxGeometry(.14,.28,.05),mat(0xe4c184),0,.42,.35));}
      else{group.add(mesh(new THREE.CylinderGeometry(.72,.85,.22,6),mat(0x65746f),0,.11),mesh(new THREE.OctahedronGeometry(.4),mat(0xa58ddf),0,.53));}
      scene.add(group);return {n,group,crystal:waypoint?crystal:null};});
    const resourceModels=resourcesFor(zone).map(r=>{const group=new THREE.Group();group.position.set(r.x,0,r.z);const color=resourceColors[r.kind];staticProps(group,resourceArt(r.kind));const gem=mesh(new THREE.OctahedronGeometry(.115),new THREE.MeshBasicMaterial({color}),0,1.2);gem.visible=markerNear(position.current,r);group.add(gem);group.visible=!gatheredRef.current.includes(r.id);scene.add(group);return {r,group,gem};});
    // Separate interior scene. Exterior objects are not rendered inside the tower.
    if(isTower(zone)){
      const interiorProps=new Set<THREE.Object3D>(explorationModels.map(model=>model.group));
      for(const child of scene.children)if(!(child instanceof THREE.Light)&&!interiorProps.has(child))child.visible=false;
      const atmosphere=towerAtmosphere(isEchoTower(zone));
      scene.background=new THREE.Color(atmosphere.sky);scene.fog=new THREE.Fog(atmosphere.sky,atmosphere.fogNear,atmosphere.fogFar);
      hemisphere.color.setHex(atmosphere.hemi);hemisphere.intensity=atmosphere.hemiIntensity;sun.color.setHex(atmosphere.sunColor);sun.intensity=atmosphere.sunIntensity;
      const dungeon=towerLayout(zone);
      if(dungeon){
        const echo=dungeon.finish==='echo';
        hemisphere.groundColor.setHex(dungeon.stone);
        const up=isEchoTower(zone)?echoFloor(zone)<echoReleasedFloors():floorNumber(zone)<10;
        const paving=echo?echoStone('paving',1,1):surface('paving',1),masonry=echo?echoStone('masonry',1,2):surface('masonry',1,2);
        scene.add(makeTowerBackdrop(dungeon.limit,dungeon.stone,dungeon.glow,paving,masonry,quality));
        scene.add(makeTowerArchitecture(dungeon,{paving,masonry,water:dungeon.theme==='tides'?surface('water',5,5):undefined,obstacles:obstaclesFor(zone),exit:TOWER_EXIT,ascent:up?TOWER_ASCENT:undefined,quality}));
      }else{
      const n=floorNumber(zone),upper=n>1;const colors=[[0,0,0],[0x465361,0x344452,0x72d9ed],[0x50445c,0x30293e,0xc997f1],[0x668594,0x344d66,0xa5eeff],[0x694139,0x392c32,0xffa05d],[0x3c5a45,0x233d34,0xa9e777],[0x315e70,0x233849,0x72e0df],[0x696052,0x383541,0xffd0a6],[0x2d435f,0x192638,0x83aaff],[0x4f3d57,0x26202e,0xe5b7a3],[0x3e5363,0x222d43,0xf7d991]][n];const floorGlow=new THREE.MeshBasicMaterial({color:colors[2]});const slab=new THREE.MeshStandardMaterial({color:colors[0],map:surface('paving',1),roughness:.88}),border=new THREE.MeshStandardMaterial({color:colors[1],map:surface('masonry',1,2),roughness:.9}),goldStone=mat(upper?0xa38a68:0x857958);
      hemisphere.groundColor.setHex(0x566571);
      scene.add(makeTowerBackdrop(14,colors[1],colors[2],surface('paving',1),surface('masonry',1,2),quality));
      const floor=mesh(new THREE.BoxGeometry(28,.4,28),slab,0,-.22,0);scene.add(floor);
      for(let x=-12;x<=12;x+=3)for(let z=-12;z<=12;z+=3){const tile=mesh(new THREE.BoxGeometry(2.94,.04,2.94),((x+z)%6===0)?border:slab,x,.005,z);tile.castShadow=false;scene.add(tile);}
      for(const x of [-14,14])scene.add(mesh(new THREE.BoxGeometry(.8,2.1,28),border,x,1,0));
      scene.add(mesh(new THREE.BoxGeometry(28,2.1,.8),border,0,1,-14));
      for(const x of [-8,8])scene.add(mesh(new THREE.BoxGeometry(11,1.3,.8),border,x,.6,14));
      for(const o of obstaclesFor(zone)){
        scene.add(mesh(new THREE.CylinderGeometry(.68,.85,3.8,8),border,o.x,1.9,o.z),mesh(new THREE.BoxGeometry(1.7,.3,1.7),goldStone,o.x,.15,o.z),mesh(new THREE.CylinderGeometry(.85,.72,.28,8),goldStone,o.x,3.78,o.z),mesh(new THREE.OctahedronGeometry(.42),floorGlow,o.x,4.05,o.z));
        for(const y of [.42,1.15,2.95])scene.add(mesh(new THREE.CylinderGeometry(.81,.81,.09,8),goldStone,o.x,y,o.z));
        for(let i=0;i<4;i++){const a=i*Math.PI/2;const rune=mesh(new THREE.BoxGeometry(.055,.46,.045),floorGlow,o.x+Math.sin(a)*.77,2.3,o.z+Math.cos(a)*.77);rune.rotation.y=a;scene.add(rune);}
        const light=new THREE.PointLight(colors[2],20,12,2);light.position.set(o.x,3.8,o.z);scene.add(light);
      }
      // Wall trim and seals are above or beyond the existing playable boundary.
      for(const x of [-14,14]){scene.add(mesh(new THREE.BoxGeometry(.85,.24,28),goldStone,x,2.12,0));for(let z=-12;z<=12;z+=6)scene.add(mesh(new THREE.BoxGeometry(.9,2.4,.95),border,x,1.2,z),mesh(new THREE.OctahedronGeometry(.22),floorGlow,x,2.55,z));}
      scene.add(mesh(new THREE.BoxGeometry(28,.24,.85),goldStone,0,2.12,-14));
      for(const x of [-10,-5,5,10])scene.add(mesh(new THREE.BoxGeometry(1.15,2.4,.9),border,x,1.2,-14),mesh(new THREE.OctahedronGeometry(.23),floorGlow,x,2.55,-13.65));

      if(n===10){const crown=ring(4,colors[2]);crown.position.set(0,.08,-5);scene.add(crown);for(let i=0;i<8;i++){const a=i*Math.PI/4;scene.add(mesh(new THREE.OctahedronGeometry(.35),floorGlow,Math.cos(a)*3.7,.5,-5+Math.sin(a)*3.7));}}
      scene.add(mesh(new THREE.BoxGeometry(2.8,2.9,.45),border,0,1.45,-13),mesh(new THREE.BoxGeometry(1.7,2.2,.1),n===10?border:floorGlow,0,1.2,-12.7));
      for(const x of [-1.65,1.65])scene.add(mesh(new THREE.BoxGeometry(.5,3.4,.65),goldStone,x,1.7,-13));scene.add(mesh(new THREE.BoxGeometry(3.8,.38,.65),goldStone,0,3.45,-13),mesh(new THREE.OctahedronGeometry(.32),floorGlow,0,3.8,-12.7));
      }
     }else if(isCity(zone)){
      for(const child of scene.children)if(!(child instanceof THREE.Light))child.visible=false;
      const moon=zone==='city2',palette=SCENERY[moon?'city2':'city'];
      scene.background=new THREE.Color(palette.sky);scene.fog=new THREE.Fog(palette.sky,palette.fogNear,palette.fogFar);
      const ground=new THREE.MeshStandardMaterial({color:palette.ground,map:surface('paving',8),roughness:1});
      const trim=new THREE.MeshStandardMaterial({color:moon?0x9caac4:0xbcb19a,map:surface('masonry',1),roughness:.95});
      const wood=mat(0x553b2c),beam=mat(moon?0x4c4149:0x584333),roof=new THREE.MeshStandardMaterial({color:moon?0x596a92:0x4c7076,map:surface('roof',1,1),roughness:.9});
      const plaster=surface('plaster');
      const windowGlow=new THREE.MeshStandardMaterial({color:0xffd18a,emissive:0xd78d43,emissiveIntensity:.55,roughness:.8});
      const lampGold=mat(0xb69b64),planterWood=mat(0x795b3e),planterGreen=mat(0x597c47),planterFlower=mat(moon?0xb8a5da:0xf5c080);
      function facadeSign(n:ReturnType<typeof cityNpcs>[number]){
        const design=FACADE_SIGNS[n.id],canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
        const ctx=canvas.getContext('2d');if(!ctx)return null;
        ctx.fillStyle='#25343b';ctx.fillRect(0,0,512,192);ctx.strokeStyle=design.color;ctx.lineWidth=7;ctx.strokeRect(12,12,488,168);ctx.lineWidth=2;ctx.strokeRect(23,23,466,146);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=design.color;ctx.font='bold 54px Georgia, serif';ctx.fillText(design.symbol,256,61);ctx.font='bold 46px Georgia, serif';ctx.fillText(n.name,256,124,440);
        const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);
        return new THREE.MeshStandardMaterial({map:tex,roughness:.9});
      }
      eveningMaterials.push(windowGlow);
      const cityFloor=mesh(new THREE.BoxGeometry(40,.4,40),ground,0,-.22,0);cityFloor.castShadow=false;scene.add(cityFloor);
      // Water is below the town and the mainland. Only a narrow canal separates the north gate from land.
      const water=new THREE.MeshStandardMaterial({color:moon?0x9bb7d5:0xb6d5d0,map:surface('water',BACKDROP_SPAN/11.25,BACKDROP_SPAN/11.25),roughness:.42,metalness:.1});
      waterMaterials.push(water);
      const shore=mesh(new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),water,0,-.48,0);shore.rotation.x=-Math.PI/2;shore.castShadow=false;scene.add(shore);
      // Same ground level as the city. The bridge crosses the canal and ends on the mainland.
      const a=CITY_APPROACH,landLength=a.landEdge-a.landFar;
      const bankMat=new THREE.MeshStandardMaterial({color:moon?0xb6c4b8:0xe2ead4,map:surface('grass',20,8),roughness:1});
      const bank=mesh(new THREE.BoxGeometry(a.landWidth,.46,landLength),bankMat,0,-.25,(a.landEdge+a.landFar)/2);bank.castShadow=false;scene.add(bank);
      const farBank=mesh(new THREE.BoxGeometry(BACKDROP_SPAN,.46,60),new THREE.MeshStandardMaterial({color:bankMat.color,map:surface('grass',BACKDROP_SPAN/5,12),roughness:1}),0,-.25,a.landFar-30);farBank.castShadow=false;scene.add(farBank);
      // Visible stone retaining wall at the water's edge; top is level with the city floor.
      scene.add(mesh(new THREE.BoxGeometry(a.landWidth,.55,.44),trim,0,-.295,a.landEdge+.22));
      const bridgeLength=a.bridgeNear-a.bridgeFar,bridgeZ=(a.bridgeNear+a.bridgeFar)/2;
      const deck=mesh(new THREE.BoxGeometry(a.bridgeWidth,.42,bridgeLength),ground,0,-.235,bridgeZ);deck.castShadow=false;scene.add(deck);
      const approach={x:0,z:(a.landEdge+a.landFar)/2,width:3.9,length:landLength+.6,angle:0};
      scenicPaths([approach],{x:0,z:approach.z,width:12,length:landLength},moon?0xd4d8c8:0xe4ddc4);
      for(const x of [-a.bridgeWidth/2+.18,a.bridgeWidth/2-.18]){
        scene.add(mesh(new THREE.BoxGeometry(.32,.68,a.platformEdge-a.bridgeFar),trim,x,.32,(a.platformEdge+a.bridgeFar)/2));
        for(const z of [-20.4,-23.9,-27.5])scene.add(mesh(new THREE.BoxGeometry(.55,.9,.55),trim,x,.43,z),mesh(new THREE.BoxGeometry(.67,.14,.67),beam,x,.94,z));
      }
      // The north waterfront has an open gate, not a wall across the approach.
      for(const sign of [-1,1])scene.add(mesh(new THREE.BoxGeometry(17.2,.9,.45),trim,sign*11.4,.43,-19.75));
      // Visible tree-lined destination, outside the existing bounds. Preserve the road corridor.
      for(let row=0;row<(quality==='low'?2:3);row++)for(const x of [-28,-19,-11,-5.5,5.5,11,19,28]){
        const g=new THREE.Group();g.position.set(x+(row%2?.65:0),-.02,-32-row*7+(Math.abs(x)%3));tree(g,x+row*7);g.scale.multiplyScalar(.85+Math.abs(Math.sin(x+row))*.34);g.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});scene.add(g);
      }
      for(const x of [-4,4]){const r=mesh(new THREE.DodecahedronGeometry(.75),stone,x,.38,-30.8);r.scale.y=.7;scene.add(r);}
      // Additional water extends under the land, never above it. Landscape geometry is decorative only.

      // Low stone edging inside the existing platform, flush with the ground.
      const inlay=mat(moon?0x8493a3:0x9d8c6b);
      for(const x of [-17.8,17.8]){const edge=mesh(new THREE.BoxGeometry(.20,.015,35.6),inlay,x,-.004,0);edge.castShadow=false;scene.add(edge);}
      const square=new THREE.Group();square.position.set(0,.015,0);square.add(ring(3.2,moon?0xa9d2ec:0xb6a16c),ring(2.85,moon?0x8b9fc2:0xb6a16c));scene.add(square);
      function lamp(parent:THREE.Group,x:number,z:number,y:number){
        parent.add(mesh(new THREE.BoxGeometry(.12,.48,.12),beam,x,y-.25,z),mesh(new THREE.BoxGeometry(.32,.44,.32),windowGlow,x,y+.10,z),mesh(new THREE.ConeGeometry(.29,.24,4),lampGold,x,y+.43,z));
        for(const dx of [-.15,.15])for(const dz of [-.15,.15])parent.add(mesh(new THREE.BoxGeometry(.045,.5,.045),beam,x+dx,y+.10,z+dz));
      }
      for(const x of [-2.4,2.4])for(const z of [-21.2,-27.2]){const post=new THREE.Group();post.position.set(x,0,z);post.add(mesh(new THREE.BoxGeometry(.13,1.9,.13),beam,0,.95,0));lamp(post,0,0,1.9);scene.add(post);localGlow(x,2.0,z);}
      for(const n of cityNpcs(zone)){
        const label=nameplate(n.name,n.role,'#e5c992',2.95,`npc:${n.id}`);label.position.x=n.x;label.position.z=n.z;scene.add(label);
        const house=new THREE.Group();house.position.set(n.bx,0,n.bz);house.rotation.y=facadeDirection(n.x-n.bx,n.z-n.bz);
        const facade=new THREE.MeshStandardMaterial({color:n.color,map:plaster,roughness:.95});const half=HOUSE_FOOTPRINT/2;
        house.add(mesh(new THREE.BoxGeometry(HOUSE_FOOTPRINT,3.55,HOUSE_FOOTPRINT),facade,0,1.78),mesh(new THREE.BoxGeometry(4.48,.42,4.48),trim,0,.21));
        // Timber frames on four sides, local +Z is the entrance facing its NPC.
        for(let side=0;side<4;side++){
          const wall=new THREE.Group();wall.rotation.y=side*Math.PI/2;house.add(wall);
          for(const y of [.5,1.85,3.49])wall.add(mesh(new THREE.BoxGeometry(HOUSE_FOOTPRINT,.15,.13),beam,0,y,half+.035));
          for(const x of [-half+.12,0,half-.12])wall.add(mesh(new THREE.BoxGeometry(.16,3.3,.14),beam,x,1.9,half+.04));
          for(const sign of [-1,1]){const brace=mesh(new THREE.BoxGeometry(.105,1.47,.10),beam,sign*1.52,2.93,half+.08);brace.rotation.z=sign*.63;wall.add(brace);}
          if(side===0){
            wall.add(mesh(new THREE.BoxGeometry(1.48,2.28,.15),beam,0,1.32,half+.12),mesh(new THREE.BoxGeometry(1.16,2.04,.16),wood,0,1.22,half+.23),mesh(new THREE.SphereGeometry(.055,8,6),lampGold,.43,1.13,half+.34));
            wall.add(mesh(new THREE.BoxGeometry(1.42,.15,.38),trim,0,.09,half+.18));
            lamp(wall,-.88,half+.25,2.50);lamp(wall,.88,half+.25,2.50);
            const sign=facadeSign(n);if(sign){wall.add(mesh(new THREE.BoxGeometry(1.58,.57,.10),beam,0,3.13,half+.16),mesh(new THREE.PlaneGeometry(1.46,.548),sign,0,3.13,half+.22));}
            // Wall-mounted planters leave the existing NPC approach unobstructed.
            if(n.id!=='smith')for(const x of [-1.4,1.4]){
              wall.add(mesh(new THREE.BoxGeometry(.78,.24,.28),planterWood,x,1.70,half+.19));
              for(let j=-1;j<=1;j++){wall.add(mesh(new THREE.IcosahedronGeometry(.14,1),planterGreen,x+j*.22,1.87,half+.25),mesh(new THREE.OctahedronGeometry(.065),planterFlower,x+j*.22,1.98,half+.28));}
            }
          }
          for(const x of [-1.4,1.4]){
            wall.add(mesh(new THREE.BoxGeometry(.86,.95,.15),beam,x,2.35,half+.10),mesh(new THREE.BoxGeometry(.64,.73,.11),windowGlow,x,2.35,half+.21),mesh(new THREE.BoxGeometry(.065,.73,.09),beam,x,2.35,half+.29),mesh(new THREE.BoxGeometry(.64,.065,.09),beam,x,2.35,half+.29),mesh(new THREE.BoxGeometry(.95,.12,.27),trim,x,1.84,half+.19));
          }
        }
        // Gable roof: two textured pitched slabs and filled triangular end walls.
        const slope=Math.atan2(1.58,HOUSE_ROOF_WIDTH/2),span=Math.hypot(HOUSE_ROOF_WIDTH/2,1.58);
        for(const sign of [-1,1]){const r=mesh(new THREE.BoxGeometry(span,.19,HOUSE_ROOF_WIDTH),roof,sign*HOUSE_ROOF_WIDTH/4,4.37);r.rotation.z=-sign*slope;house.add(r);}
        const gable=new THREE.Shape();gable.moveTo(-half,0);gable.lineTo(half,0);gable.lineTo(0,1.52);gable.closePath();
        for(const sign of [-1,1]){const panel=mesh(new THREE.ShapeGeometry(gable),facade,0,3.55,sign*half);if(sign<0)panel.rotation.y=Math.PI;house.add(panel);}
        house.add(mesh(new THREE.BoxGeometry(.17,.18,HOUSE_ROOF_WIDTH+.08),beam,0,5.18),mesh(new THREE.BoxGeometry(.55,1.1,.55),trim,1.35,4.7,-1.2),mesh(new THREE.BoxGeometry(.7,.19,.7),trim,1.35,5.3,-1.2));
        // Static pieces share materials and are batched per building. Keep original
        // geometry if an unexpected attribute layout prevents a merge.
        house.updateMatrixWorld(true);
        const inverse=house.matrixWorld.clone().invert();
        const batches=new Map<THREE.Material,THREE.Mesh[]>();
        house.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material)){const list=batches.get(o.material)??[];list.push(o);batches.set(o.material,list);}});
        for(const [material,parts] of batches){if(parts.length<2)continue;
          const copies=parts.map(part=>part.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,part.matrixWorld)));
          const combined=mergeGeometries(copies);copies.forEach(g=>g.dispose());if(!combined)continue;
          for(const part of parts){part.removeFromParent();part.geometry.dispose();}
          house.add(mesh(combined,material));
        }
        staticProps(house,facadeProps(n.id,moon));
        scene.add(house);
        const facadeLight=house.localToWorld(new THREE.Vector3(0,2.45,half+.75));localGlow(facadeLight.x,facadeLight.y,facadeLight.z,0xffbc75);
        if(n.id==='smith'){smith.visible=true;smith.position.set(n.x,0,n.z);attachCharacter(smith,'eira',smith.children.filter(o=>o!==smithMarker));const anvil=new THREE.Group();anvil.position.set(CITY_ANVIL.x,0,CITY_ANVIL.z);const base=mat(0x5c4637);anvil.add(mesh(new THREE.BoxGeometry(1.7,.3,1.4),base,0,.15),mesh(new THREE.BoxGeometry(.8,.8,.7),base,0,.65),mesh(new THREE.BoxGeometry(1.4,.22,.65),metal,0,1.1),mesh(new THREE.ConeGeometry(.35,.8,4),metal,.92,1.1),mesh(new THREE.BoxGeometry(.55,.45,.6),new THREE.MeshStandardMaterial({color:0xffa653,emissive:0xf36c27,emissiveIntensity:2}),-.4,.52,.45));const light=new THREE.PointLight(0xffa352,12,5,2);light.position.set(-.4,.9,.5);anvil.add(light);scene.add(anvil);continue;}const npc=new THREE.Group(),npcFallback=character(n.color,n.id==='mentor'?0xb0a391:0x30273c).g;npcFallback.rotation.y=Math.PI;npc.add(npcFallback);npc.position.set(n.x,0,n.z);scene.add(npc);const art=characterForNpc(zone,n.id);if(art)attachCharacter(npc,art,[npcFallback]);scene.add(mesh(new THREE.OctahedronGeometry(.2),new THREE.MeshBasicMaterial({color:n.color}),n.x,2.35,n.z));
      }
      for(const x of [-19.5,19.5]){if(moon&&x>0){scene.add(mesh(new THREE.BoxGeometry(.6,1.4,21),trim,x,.7,-9),mesh(new THREE.BoxGeometry(.6,1.4,12),trim,x,.7,13.5));}else scene.add(mesh(new THREE.BoxGeometry(.6,1.4,39),trim,x,.7,0));}scene.add(mesh(new THREE.BoxGeometry(39,1.4,.6),trim,0,.7,19.5));
      for(const x of [-19.5,19.5])for(let z=-18;z<=18;z+=6){if(moon&&x>0&&Math.abs(z-4)<3)continue;scene.add(mesh(new THREE.BoxGeometry(.85,1.65,.85),trim,x,.82,z),mesh(new THREE.BoxGeometry(1.02,.18,1.02),beam,x,1.66,z));}
      if(moon){const basin=ring(2.2,0xaedaff);basin.position.set(0,.06,0);scene.add(basin,mesh(new THREE.OctahedronGeometry(.65),glow,0,3.8,0));const light=new THREE.PointLight(0x9acfff,22,10,2);light.position.set(0,3.8,0);scene.add(light);}
      for(const x of [-2,2]){scene.add(mesh(new THREE.BoxGeometry(.8,3.8,.8),trim,x,1.9,-18),mesh(new THREE.BoxGeometry(1.05,.26,1.05),beam,x,3.65,-18),mesh(new THREE.BoxGeometry(1.05,.24,1.05),trim,x,.12,-18));}scene.add(mesh(new THREE.BoxGeometry(4.8,.7,.8),trim,0,3.8,-18),mesh(new THREE.BoxGeometry(5,.18,1.05),beam,0,4.2,-18));for(let x=-2;x<=2;x++)scene.add(mesh(new THREE.BoxGeometry(.44,.48,.74),trim,x,4.53,-18));const gateEmblem=mesh(new THREE.OctahedronGeometry(.23),glow,0,3.75,-17.5);scene.add(gateEmblem);localGlow(0,3.55,-18,0x9de7e8,.65);
      const gateSign=nameplate(moon?'Шепчущий лес':'Поляна пробуждения','Северный тракт','#e5c992',5.35);gateSign.position.z=-18.2;gateSign.material.depthTest=true;gateSign.renderOrder=0;scene.add(gateSign);
      if(moon){
        const {x,z}=CITY2_VALLEY_GATE;
        scene.add(mesh(new THREE.BoxGeometry(15,.42,5.3),ground,26,-.21,z),mesh(new THREE.BoxGeometry(23,.6,22),bankMat,42,-.28,z));
        for(const side of [-1,1])scene.add(mesh(new THREE.BoxGeometry(14,.45,.28),trim,26,.22,z+2.55*side),mesh(new THREE.BoxGeometry(1.0,3.7,.85),trim,19.6,1.85,z+2.6*side));
        scene.add(mesh(new THREE.BoxGeometry(1.0,.6,6.2),trim,19.6,3.85,z),mesh(new THREE.OctahedronGeometry(.31),glow,19.36,3.85,z));
        const marker=nameplate('Кристальная долина','Восточный путь','#9de8ed',4.8);marker.position.x=x+2.2;marker.position.z=z;scene.add(marker);
      }
     }else if(zone==='valley'){
      for(const child of scene.children)if(!(child instanceof THREE.Light))child.visible=false;
      const palette=SCENERY.valley;
      scene.background=new THREE.Color(palette.sky);scene.fog=new THREE.Fog(palette.sky,palette.fogNear,palette.fogFar);
      const land=mesh(new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),new THREE.MeshStandardMaterial({color:palette.ground,map:surface('grass',BACKDROP_SPAN/11),roughness:1}));land.rotation.x=-Math.PI/2;scene.add(land);
      const crystalColors=[0x5599b4,0x7669ba,0x45beb2];
      const crystalGeometry=new THREE.CylinderGeometry(.16,.72,2.2,6),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),point=new THREE.Vector3();
      const rocks=VALLEY_OBSTACLES.filter(o=>o.kind==='rock');
      for(let paletteIndex=0;paletteIndex<crystalColors.length;paletteIndex++){
        const color=crystalColors[paletteIndex];
        const facets=new THREE.InstancedMesh(crystalGeometry,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.22,roughness:.32,metalness:.19}),rocks.length);
        rocks.forEach((o,i)=>{const ox=(paletteIndex-1)*.39,h=.72+(i+paletteIndex)%5*.14;
         point.set(o.x+ox,h*.98,o.z+.18*Math.sin(i+paletteIndex));q.setFromEuler(new THREE.Euler(.17*Math.sin(i),i*.6,.23*(paletteIndex-1)));scale.set(.64,h,.78);matrix.compose(point,q,scale);facets.setMatrixAt(i,matrix);
        });facets.castShadow=true;facets.receiveShadow=true;scene.add(facets);
      }
      const ruins=mat(0x465669),lintel=mat(0x7782a0);
      for(const o of VALLEY_OBSTACLES.filter(o=>o.kind==='pillar'))scene.add(mesh(new THREE.BoxGeometry(1.44,.28,1.44),lintel,o.x,.14,o.z),mesh(new THREE.CylinderGeometry(.5,.61,2.45,7),ruins,o.x,1.37,o.z));
      const creek=mesh(new THREE.PlaneGeometry(12,4),new THREE.MeshStandardMaterial({color:0x5a9fab,map:surface('water',3),roughness:.38,metalness:.18}),-14,.025,8);creek.rotation.x=-Math.PI/2;scene.add(creek);
      const echoTower=new THREE.Group();echoTower.position.set(ECHO_TOWER_CENTER.x,0,ECHO_TOWER_CENTER.z);
      const echoWall=new THREE.MeshStandardMaterial({color:0x9d9ebe,map:echoStone('masonry',3,4),roughness:.79});
      const echoLight=new THREE.MeshStandardMaterial({color:0xbac7ff,emissive:0x6774b9,emissiveIntensity:1.55});
      exteriorTower(echoTower,echoWall,mat(0x4d557f),mat(0xa197c7),echoLight,0x575886);scene.add(echoTower);
      const gateLabel=nameplate('Башня кристального эха','Вход через резонатор','#c3d7fa',4.15);
      gateLabel.position.x=ECHO_GATE.x;gateLabel.position.z=ECHO_GATE.z;scene.add(gateLabel);
      localGlow(ECHO_GATE.x,2.7,ECHO_GATE.z-1.1,0x8d9cf5,.92);
      const valleyExit=nameplate('Лунный берег','Западный путь','#d9dfc5',2.95);valleyExit.position.x=VALLEY_EXIT.x;valleyExit.position.z=VALLEY_EXIT.z+2;scene.add(valleyExit);
      distantTrunks.visible=true;distantCrowns.forEach(c=>c.visible=true);motes.visible=true;
     }else if(zone==='forest'){
      for(const child of scene.children)if(!(child instanceof THREE.Light))child.visible=false;
      scene.background=new THREE.Color(SCENERY.forest.sky);scene.fog=new THREE.Fog(SCENERY.forest.sky,SCENERY.forest.fogNear,SCENERY.forest.fogFar);
      const forestGround=mesh(new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),new THREE.MeshStandardMaterial({color:SCENERY.forest.ground,map:groundMat.map,roughness:1}));forestGround.rotation.x=-Math.PI/2;forestGround.castShadow=false;scene.add(forestGround);

      const ruinMat=mat(0x637b75),ruinGold=mat(0x8e926e);
      for(const o of FOREST_OBSTACLES){const group=new THREE.Group();group.position.set(o.x,0,o.z);if(o.kind==='tree'){tree(group,o.x);staticProps(group,treeRoots(.75,Math.round(o.x*57+o.z*173)));group.scale.multiplyScalar(1.15);}else if(o.kind==='rock'){const rock=mesh(new THREE.DodecahedronGeometry(1),stone,0,.5);rock.scale.set(1,.7,.9);group.add(rock,mesh(new THREE.IcosahedronGeometry(.45,1),leaf[1],0,.95,0));staticProps(group,rockDetails(o.radius,Math.round(o.x*57+o.z*173)));}else{const height=o.x===4?2.7:3.5;group.add(mesh(new THREE.BoxGeometry(1.85,.3,1.85),ruinGold,0,.15),mesh(new THREE.CylinderGeometry(.7,.82,height,7),ruinMat,0,height/2+.3),mesh(new THREE.BoxGeometry(1.6,.24,1.6),ruinGold,0,height+.32),mesh(new THREE.OctahedronGeometry(.2),glow,0,height+.66));for(let i=0;i<7;i++){const a=i*2*Math.PI/7;const rune=mesh(new THREE.BoxGeometry(.08,.55,.055),glow,Math.sin(a)*.72,height*.62,Math.cos(a)*.72);rune.rotation.y=a;group.add(rune);}staticProps(group,ruinDetails(height));}scene.add(group);}
      for(let x=4;x<=10;x+=2)for(let z=-16;z<=-10;z+=2){const tile=mesh(new THREE.BoxGeometry(1.92,.08,1.92),ruinMat,x,.04,z);tile.castShadow=false;scene.add(tile);}
      // Small landmarks mark the newly explorable branches; resource markers remain separate.
      for(const [x,z] of [[-17,-18],[-22,14],[22,-19]]){scene.add(mesh(new THREE.BoxGeometry(1.5,.15,1.5),ruinMat,x,.075,z),mesh(new THREE.CylinderGeometry(.3,.4,1.1,6),ruinGold,x,.65,z));}

      distantTrunks.visible=true;distantCrowns.forEach(c=>c.visible=true);motes.visible=true;
    }
    if(zone==='clearing'||zone==='forest'||zone==='valley'){
      scenicPaths(NATURE_ROADS[zone],NATURE_ROAD_BOUNDS,SCENERY[zone].path);
      decorateNature(zone);
      // Second forest belt and low rolling hills, entirely outside playable bounds.
      const horizon=horizonTrees(quality).map(t=>({...clearDistantRoad(zone,t.x,t.z),scale:t.scale}));
      const distantLeaf=new THREE.MeshStandardMaterial({color:zone==='valley'?0x567b83:0x496a48,roughness:1});
      const distantGeo=new THREE.IcosahedronGeometry(1,1);
      scene.add(instances(trunkGeo,bark,horizon.map(t=>({x:t.x,y:1.45*t.scale,z:t.z,sx:t.scale,sy:t.scale,sz:t.scale}))));
      scene.add(instances(distantGeo,distantLeaf,horizon.flatMap(t=>[0,1,2].map(j=>({x:t.x+(j-1)*.52*t.scale,y:(3.1+(j===1?.7:0))*t.scale,z:t.z,sx:1.25*t.scale,sy:1.65*t.scale,sz:1.25*t.scale})))));
      const hills=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return {x:Math.cos(a)*68,y:-2,z:Math.sin(a)*68,sx:17,sy:5+3*Math.sin(i*2.1)**2,sz:16,ry:a};});
      scene.add(instances(new THREE.IcosahedronGeometry(1,2),new THREE.MeshStandardMaterial({color:zone==='valley'?0x667c91:0x617b53,roughness:1}),hills));

      for(const road of ROAD_CONTINUATIONS[zone]){
        // A distant city arch is visible at the far end of each town-bound road.
        if(road.to==='city'||road.to==='city2'){
          const arch=new THREE.Group(),along=road.angle===0?road.z:road.x;
          arch.position.set(road.angle===0?road.x:along+3,0,road.angle===0?along+3:road.z);arch.rotation.y=road.angle;
          const masonry=new THREE.MeshStandardMaterial({color:road.to==='city2'?0x9caac4:0xbcb19a,map:surface('masonry'),roughness:.95});
          for(const x of [-2.5,2.5])arch.add(mesh(new THREE.BoxGeometry(.8,3.8,.85),masonry,x,1.9),mesh(new THREE.BoxGeometry(1.05,.25,1.05),masonry,x,.12),mesh(new THREE.BoxGeometry(1.05,.26,1.05),trim,x,3.66));
          arch.add(mesh(new THREE.BoxGeometry(5.8,.72,.85),masonry,0,3.8),mesh(new THREE.BoxGeometry(6,.18,1.05),trim,0,4.24));for(let i=-2;i<=2;i++)arch.add(mesh(new THREE.BoxGeometry(.48,.48,.74),masonry,i*1.1,4.55));
          scene.add(arch);
        }

        const post=mesh(new THREE.BoxGeometry(.16,1.75,.16),bark,road.signX,.875,road.signZ);scene.add(post);
        const sign=nameplate(road.destination,'Дорога','#e5c992',1.8);sign.position.x=road.signX;sign.position.z=road.signZ;sign.material.depthTest=true;sign.renderOrder=0;sign.scale.multiplyScalar(.77);scene.add(sign);
        scene.add(mesh(new THREE.OctahedronGeometry(.17),glow,road.signX,2.3,road.signZ));localGlow(road.signX,2.2,road.signZ,0xa7e9d8,.45);
      }
      if(zone==='forest')for(const o of FOREST_OBSTACLES)if(o.kind==='pillar')localGlow(o.x,2.2,o.z,0x83dcf4,.55);
    }
    const transitionPoints:Point[]=zone==='clearing'?[FOREST_GATE,CITY_GATE]:zone==='forest'?[FOREST_CITY_GATE,FOREST_EXIT]:zone==='valley'?[VALLEY_EXIT]:[];
    const transitionMarkers=transitionPoints.map(p=>{const marker=mesh(new THREE.OctahedronGeometry(.17),new THREE.MeshBasicMaterial({color:0xe9d49b}),p.x,1.35,p.z);marker.castShadow=false;marker.visible=markerNear(position.current,p);scene.add(marker);return {p,marker};});
    if(exterior)for(const model of explorationModels)if(model.crystal)localGlow(model.n.x,1.65,model.n.z,0x83deed,.60);
    // One fixed shadowless light per registered source, never relocated to follow the hero.
    const localLights=exterior?lightSources.map(source=>{const p=localLightProfile(quality,source.strength,0);const light=new THREE.PointLight(source.color,p.intensity,p.range,p.decay);light.position.copy(source.position);scene.add(light);return {light,source};}):[];
    const rainCanvas=exterior?document.createElement('canvas'):null;
    if(rainCanvas){rainCanvas.className='world-rain';rainCanvas.setAttribute('aria-hidden','true');el.appendChild(rainCanvas);}
    const rainCtx=rainCanvas?.getContext('2d');const reduceMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced=()=>motionRef.current==='reduced'||reduceMedia.matches;
    let lastLighting=-Infinity,lastClockLabel='',lastWeatherLabel='',weather=worldWeather(performance.now()),visual=atmosphereVisual(worldHour(performance.now()),0,0,0);
    const weatherSky=new THREE.Color(0x899aa9),skyColor=new THREE.Color();
    function updateDaylight(now:number){
      if(!exterior||now-lastLighting<120)return;lastLighting=now;
      const hour=worldHour(now),d=daylightAt(hour,exterior.sky);weather=worldWeather(now);
      const w=weatherLighting(weather,exterior.fogNear,exterior.fogFar);
      visual=atmosphereVisual(hour,weather.cloud,weather.rain,weather.fog);windStrength.value=visual.wind;
      groundMat.roughness=1-.20*visual.wetness;
      for(const trail of outdoorTrails){trail.material.roughness=1-.48*visual.wetness;trail.material.color.copy(trail.color).multiplyScalar(1-.22*visual.wetness);}
      skyColor.setHex(d.sky).lerp(weatherSky,w.skyBlend*(.45+.55*d.spriteTint));
      // Preserve a dark night even in heavy fog/cloud.
      if(d.spriteTint<.85)skyColor.multiplyScalar(1-w.skyBlend*(1-d.spriteTint));
      (scene.background as THREE.Color).copy(skyColor);if(scene.fog instanceof THREE.Fog){scene.fog.color.copy(skyColor);scene.fog.near=w.fogNear;scene.fog.far=w.fogFar;}
      hemisphere.color.setHex(d.hemi);hemisphere.groundColor.setHex(d.ground);hemisphere.intensity=d.hemiIntensity*w.hemiScale;
      sun.color.setHex(d.sunColor);sun.intensity=d.sunIntensity*w.sunScale;sun.position.set(d.sunX,d.sunY,d.sunZ);
      for(const m of eveningMaterials)m.emissiveIntensity=d.windowEmission;
      const tint=d.spriteTint*w.spriteScale;
      for(const m of actorMaterials)m.color.setRGB(tint,tint,Math.min(1,tint+.07));
      for(const {light,source} of localLights)light.intensity=localLightProfile(quality,source.strength,d.lampIntensity).intensity;
      for(const water of waterMaterials)water.roughness=w.waterRoughness;
      const label=clockLabel(hour);if(label!==lastClockLabel){lastClockLabel=label;setTimeLabel(label);}
      const labelWeather=WEATHER_LABELS[weather.kind];if(labelWeather!==lastWeatherLabel){lastWeatherLabel=labelWeather;setWeatherLabel(labelWeather);}
    }
    let weatherWasDrawn=false;
    function updateWeatherArt(now:number){
      if(!exterior)return;
      const calm=reduced(),offset=waterOffset(now,calm);
      for(const water of waterMaterials)water.map?.offset.set(offset.x,offset.y);
      if(!rainCanvas||!rainCtx)return;
      const w=rainCanvas.width,h=rainCanvas.height,count=rainCount(quality,weather.rain);
      if(!count){if(weatherWasDrawn)rainCtx.clearRect(0,0,w,h);weatherWasDrawn=false;return;}
      rainCtx.clearRect(0,0,w,h);weatherWasDrawn=true;
      if(count){rainCtx.strokeStyle=`rgba(190,224,244,${(calm?.22:.38)*weather.rain})`;rainCtx.lineWidth=Math.max(.6,w/1280);rainCtx.beginPath();
      for(let i=0;i<count;i++){const p=rainDrop(i,now,calm);const x=p.x*w,y=p.y*h,l=p.length*Math.max(.45,h/720);rainCtx.moveTo(x,y);rainCtx.lineTo(x-l*.35,y+l);}
      rainCtx.stroke();}
    }
    const {g:playerFallback,legs}=character();const player=new THREE.Group();player.add(playerFallback);player.position.set(position.current.x,0,position.current.z);scene.add(player);const heroArt=attachCharacter(player,'summoner',[playerFallback]);let heroFlip=false;
    function sprite(id:BeastId,loadout?:Loadout){const texture=beastTexture(id,loadout);textures.push(texture);const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});actorMaterials.push(material);const model=new THREE.Sprite(material);model.center.set(.5,.10);const layout=worldBeastLayout(id);model.scale.set(layout.width,layout.height,1);model.position.y=.12;return model;}
    const creatures=encountersFor(zone).map(e=>{const group=new THREE.Group(),model=sprite(e.id),color=new THREE.Color(e.color).getHex();group.position.set(e.x,0,e.z);group.add(model);const layout=worldBeastLayout(e.id);const gem=mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color}),0,layout.gemY);group.add(gem,nameplate(e.name,`Ур. ${e.level} · ${temperamentName(e.id)}`,rarityColor(BEASTS[e.id].rarity),layout.labelY,`beast:${e.id}`));scene.add(group);group.visible=isSpawned(respawnRef.current,e.id,Date.now(),zone);return {e,group,model,gem,layout,patrol:startPatrol(e),alive:group.visible};});
    const noctylModel=explorationModels.find(m=>m.n.id===NOCTYL_TRIAL_ID);
    const liveCreatures=():LiveEncounter[]=>{const now=Date.now();const live:LiveEncounter[]=creatures.filter(c=>c.alive&&isSpawned(respawnRef.current,c.e.id,now,zone)).map(c=>({...c.e,...c.patrol.point}));
      if(noctylModel?.group.visible&&noctylRespawnRemaining(respawnRef.current,now)===0)live.push({id:'glintnewt',name:noctylModel.n.name,level:25,color:'#d9c1ff',trial:NOCTYL_TRIAL_ID,x:noctylModel.group.position.x,z:noctylModel.group.position.z});
      return live;};
    interactionRef.current=()=>{if(!contextLost&&!pauseRef.current)callbacks.current.onInteract(liveCreatures());};
    const petGroup=new THREE.Group();let heading:Point=DEFAULT_COMPANION_HEADING;let trailDistance=companionDistance(worldBeastLayout(companionRef.current.companion,true).width);let petPosition=companionTarget(position.current,zone,heading,trailDistance);let petMotion={point:petPosition,velocity:{x:0,z:0},blockedSeconds:0};petGroup.position.set(petPosition.x,0,petPosition.z);const pet=sprite(companionRef.current.companion,companionRef.current.gear);const initialPetLayout=worldBeastLayout(companionRef.current.companion,true);pet.scale.set(initialPetLayout.width,initialPetLayout.height,1);let petLabel=nameplate(BEASTS[companionRef.current.companion].name,'Спутник',rarityColor(BEASTS[companionRef.current.companion].rarity),initialPetLayout.labelY,'companion');petGroup.add(pet,petLabel);scene.add(petGroup);
    let lastPet=companionRef.current.companion,lastGear=JSON.stringify(companionRef.current.gear??{}),gearKey=lastGear,lastGearRef=companionRef.current.gear;
    const keys=new Set<string>(),valid=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE']);
    const down=(ev:KeyboardEvent)=>{if(contextLost||pauseRef.current||!valid.has(ev.code)||ev.ctrlKey||ev.metaKey||ev.altKey||ev.target instanceof HTMLElement&&(ev.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(ev.target.tagName)))return;ev.preventDefault();if(ev.code==='KeyE'){if(!ev.repeat)interactionRef.current?.();return;}keys.add(ev.code);};
    const up=(ev:KeyboardEvent)=>{keys.delete(ev.code);};const clear=()=>keys.clear();window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
    function resize(){if(disposed||contextLost||!el)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);if(rainCanvas){const scale=Math.min(1,1280/w,720/h);rainCanvas.width=Math.max(1,Math.round(w*scale));rainCanvas.height=Math.max(1,Math.round(h*scale));rainCanvas.style.width=`${w}px`;rainCanvas.style.height=`${h}px`;}};const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const target=new THREE.Vector3(position.current.x,0,position.current.z),offset=new THREE.Vector3(0,13,17);camera.position.copy(target).add(offset);camera.lookAt(target.x,0,target.z-2.1);
    let last=performance.now(),frame=0,lastReport=0;let renderDeadline=-Infinity,diagnosticStart=last,drawn=0;let previousLimit=diagnosticRef.current.frameLimit;let lastPoint:Point|null=null,lastLive:LiveEncounter[]=[];
    const lost=(event:Event)=>{event.preventDefault();if(disposed)return;contextLost=true;keys.clear();setError('Графический контекст потерян. Ожидаем восстановления; если оно не произойдёт, обнови страницу.');};
    const restored=()=>{if(disposed)return;contextLost=false;keys.clear();last=performance.now();renderDeadline=-Infinity;diagnosticStart=last;drawn=0;resize();setError('');};
    renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
    const loop=(now:number)=>{if(disposed)return;if(document.hidden){last=now;keys.clear();renderDeadline=-Infinity;diagnosticStart=now;drawn=0;frame=requestAnimationFrame(loop);return;}if(contextLost){last=now;frame=requestAnimationFrame(loop);return;}const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(pauseRef.current)keys.clear();const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));const dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));const old=position.current;const next=movePlayer(old,dx,dz,dt,keys.has('ShiftLeft')||keys.has('ShiftRight')?8:5,zone);position.current=next;player.position.set(next.x,0,next.z);const moving=Math.hypot(next.x-old.x,next.z-old.z)>.0001;if(dx||dz)playerFallback.rotation.y=Math.atan2(dx,dz);const motion=characterMotion(now,moving,next.x-old.x,heroFlip,pauseRef.current);heroFlip=motion.flip;heroArt.texture.repeat.x=heroFlip?-1:1;heroArt.texture.offset.x=heroFlip?1:0;heroArt.model.position.y=.025+motion.bob;legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin(now*.013+i*Math.PI)*.52:0);target.lerp(player.position,1-Math.exp(-dt*8));camera.position.copy(target).add(offset);camera.lookAt(target.x,0,target.z-2.1);
      const currentPet=companionRef.current;if(lastGearRef!==currentPet.gear){lastGearRef=currentPet.gear;gearKey=JSON.stringify(currentPet.gear??{});}
      if(lastPet!==currentPet.companion||lastGear!==gearKey){const oldTexture=pet.material.map;const nextTexture=beastTexture(currentPet.companion,currentPet.gear);textures.push(nextTexture);pet.material.map=nextTexture;pet.material.needsUpdate=true;if(oldTexture){oldTexture.dispose();const idx=textures.indexOf(oldTexture);if(idx>=0)textures.splice(idx,1);}if(lastPet!==currentPet.companion){const layout=worldBeastLayout(currentPet.companion,true);pet.scale.set(layout.width,layout.height,1);trailDistance=companionDistance(layout.width);petGroup.remove(petLabel);actorLabels.delete(petLabel);const old=petLabel.material.map;if(old){old.dispose();const idx=textures.indexOf(old);if(idx>=0)textures.splice(idx,1);}petLabel.material.dispose();petLabel=nameplate(BEASTS[currentPet.companion].name,'Спутник',rarityColor(BEASTS[currentPet.companion].rarity),layout.labelY,'companion');petGroup.add(petLabel);}lastPet=currentPet.companion;lastGear=gearKey;}
      heading=companionHeading(heading,old,next);const previousPet=petPosition;if(!pauseRef.current){petMotion=smoothCompanionStep(petMotion,next,dt,zone,heading,trailDistance);petPosition=petMotion.point;}else petMotion={point:petPosition,velocity:{x:0,z:0},blockedSeconds:0};petGroup.position.set(petPosition.x,0,petPosition.z);const petMoving=Math.hypot(petPosition.x-previousPet.x,petPosition.z-previousPet.z)>.002;pet.position.y=.12+Math.sin(now*(petMoving?.014:.004))*(petMoving?.075:.022);if(Math.abs(petPosition.x-previousPet.x)>.005&&pet.material.map){const flip=petPosition.x>previousPet.x;pet.material.map.repeat.x=flip?-1:1;pet.material.map.offset.x=flip?1:0;}
      const wallNow=Date.now();for(const c of creatures){const active=isSpawned(respawnRef.current,c.e.id,wallNow,zone);const previous=active&&!c.alive?c.e:c.patrol.point;updatePatrolActor(c,c.e,active,pauseRef.current,p=>behaviorStep(p,c.e,zone,next,dt));c.group.visible=c.alive;if(!c.alive)continue;c.group.position.set(c.patrol.point.x,0,c.patrol.point.z);if(Math.abs(c.patrol.point.x-previous.x)>.005&&c.model.material.map){const flip=c.patrol.point.x>previous.x;c.model.material.map.repeat.x=flip?-1:1;c.model.material.map.offset.x=flip?1:0;}}

      for(const c of creatures){if(!c.alive)continue;c.model.position.y=.12+Math.sin(now*(c.patrol.goal?.009:.003)+c.e.x)*(c.patrol.goal?.07:.025);c.gem.rotation.y=now*.0015;c.gem.position.y=c.layout.gemY+Math.sin(now*.003)*.12;}
      for(const model of explorationModels){
        model.group.visible=!('kind' in model.n)||explorationLootAvailable(model.n,explorationRef.current,respawnRef.current,wallNow);
        if(model.crystal)model.crystal.color.setHex(explorationRef.current?.waypoints.some(id=>id===model.n.id)?0x83deed:0x71818c);
        if(model.n.id===NOCTYL_TRIAL_ID){
          const data=model.group.userData as {noctyl:THREE.Sprite;patrol:Patrol;alive:boolean};
          const previous=model.group.visible&&!data.alive?model.n:data.patrol.point;
          updatePatrolActor(data,model.n,model.group.visible,pauseRef.current,p=>patrolStep(p,model.n,zone,dt,rand));
          if(data.alive){
            model.group.position.set(data.patrol.point.x,0,data.patrol.point.z);
            if(Math.abs(data.patrol.point.x-previous.x)>.005&&data.noctyl.material.map){const flip=data.patrol.point.x>previous.x;data.noctyl.material.map.repeat.x=flip?-1:1;data.noctyl.material.map.offset.x=flip?1:0;}
          }
        }
      }
      if(now-lastReport>100){lastReport=now;const live=liveCreatures();if(!lastPoint||Math.hypot(next.x-lastPoint.x,next.z-lastPoint.z)>.001||live.length!==lastLive.length||live.some((e,i)=>e.id!==lastLive[i].id||Math.hypot(e.x-lastLive[i].x,e.z-lastLive[i].z)>.001)){lastPoint={...next};lastLive=live;callbacks.current.onMove(next,live);}}
      for(const node of resourceModels){node.group.visible=!gatheredRef.current.includes(node.r.id);node.gem.visible=node.group.visible&&markerNear(next,node.r);node.gem.rotation.y=reduced()?0:now*.002;node.gem.position.y=1.2+(reduced()?0:Math.sin(now*.004)*.1);}
      for(const {p,marker} of transitionMarkers){marker.visible=markerNear(next,p);marker.position.y=1.35+(reduced()?0:Math.sin(now*.003)*.08);}
      motes.position.y=reduced()?0:Math.sin(now*.001)*.22;moteMat.opacity=reduced()?.48:.48+.16*Math.sin(now*.0015);smithMarker.rotation.y=now*.002;smithMarker.position.y=2.25+Math.sin(now*.004)*.1;updateDaylight(now);const config=diagnosticRef.current;if(config.frameLimit!==previousLimit){previousLimit=config.frameLimit;renderDeadline=-Infinity;}const pacing=renderDue(now,renderDeadline,config.frameLimit);renderDeadline=pacing.deadline;if(pacing.draw){windTime.value=reduced()?0:now*.001;updateActorLabels(next);updateWeatherArt(now);renderer.render(scene,camera);drawn++;}if(now-diagnosticStart>=1000){if(config.showDiagnostics&&diagnosticHost.current){const {render,memory}=renderer.info;diagnosticHost.current.textContent=`${measuredFps(drawn,now-diagnosticStart)} FPS · вызовы ${render.calls} · треуг. ${render.triangles} · геом. ${memory.geometries} · текст. ${memory.textures}`;}diagnosticStart=now;drawn=0;}soundRef.current?.({zone,point:next,distance:Math.hypot(next.x-old.x,next.z-old.z),hour:worldHour(now),rain:exterior?weather.rain:0,cloud:exterior?weather.cloud:0,paused:pauseRef.current});frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
    return ()=>{disposed=true;interactionRef.current=null;cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();scene.traverse(o=>{if(Array.isArray(o.userData.backdropTextures))for(const t of o.userData.backdropTextures)if(t instanceof THREE.Texture)t.dispose();if(o instanceof THREE.Sprite)materials.add(o.material);if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line){if(o instanceof THREE.InstancedMesh)o.dispose();geometries.add(o.geometry);const m=o.material;for(const item of Array.isArray(m)?m:[m])materials.add(item);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();rainCanvas?.remove();};
  },[position,zone,interactionRef,quality]);
  return <div className="world-canvas" ref={host}>{showDiagnostics&&!error&&<div className="world-diagnostics panel" ref={diagnosticHost} aria-label="Диагностика отрисовки">Измерение FPS…</div>}{error&&<div className="webgl-error" role="alert">{error}</div>}{isExterior(zone)&&!error&&<div className="world-clock panel"><span>{timeLabel}</span><button type="button" className="subtle" disabled={paused} onClick={advanceDay} title="Перейти к следующей фазе суток (только визуально)" aria-label="Сменить время суток">☀ / ☾</button><button type="button" className="subtle weather-control" disabled={paused} onClick={advanceWeather} title="Перейти к следующей погоде (только визуально)" aria-label="Сменить погоду">{weatherLabel} ↻</button></div>}</div>;
}
