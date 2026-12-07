import EditorHub from './EditorHub.tsx';
import {readAppearance,appearanceSurface,appearanceFog,type Appearance} from '../game/appearanceStudio.ts';
import {partOutline,MAX_COLLISION_PARTS} from '../game/collisionShapes.ts';
import {supportsRelief,reliefObjects,reliefHit,reliefAmplitude,reliefRadius} from '../game/relief.ts';
import {reliefGridAxis,planeVertexHeight,reliefSurfaceHeight} from './reliefGeometry.ts';
import {isOutdoorEditorZone,outdoorTerrainHit,outdoorSurfaceAt,outdoorObjectObstacle,isNativeOutdoorObject} from '../game/outdoorEditor.ts';
import {getOutdoorObjects,getOutdoorEditorObjects,defaultOutdoorEditorObjects,outdoorDraftChanges,applyOutdoorEdit,baseObstaclesFor} from '../game/world.ts';
import {withHarborTerrain,isTerrainObject,terrainHit,terrainBounds,terrainSignature} from '../game/harborTerrain.ts';
import {modelAsset} from '../game/modelCatalog.ts';
import {loadImportedModel,disposeImportedModel,tickImportedModel} from './importedModel.ts';
import HarborEditor,{type HarborEditorBridge} from './HarborEditor';
import {editorObstacle,isProtectedEditorObject,serviceRadius,type EditorObject} from '../game/harborEditor.ts';
import {getHarborObjects,applyHarborEdit,withHarborActors,harborAnvil,CITY_NPCS} from '../game/world.ts';
import {createPortal} from 'react-dom';
import {HARBOR_LAND,harborSouthRails} from '../game/harborLayout.ts';
import {createSceneReadiness,locationLoadingTitle} from './sceneReadiness.ts';
import {paintHarborGround,paintHarborMaterials,buildHarborHouse,harborOccluder,updateHarborOcclusion,type HarborOccluder} from './harborArchitecture.ts';
import {harborTiles,harborSurface,HARBOR_DOCKS,HARBOR_OUTSKIRT_TREES} from './dawnHarbor.ts';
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
import {STAR_BOSS_ID, isRoamingTrial, starBossRespawnRemaining, isSpawned, startPatrol, patrolStep, updatePatrolActor, noctylRespawnRemaining, type Patrol, type Respawns, type LiveEncounter} from '../game/hunting';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STAR_GATE,STAR_TOWER_CENTER,isFrontier, VALLEY_GROVE_GATE, FRONTIER_WEST, FRONTIER_EAST, CITY2_VALLEY_GATE, VALLEY_EXIT, VALLEY_OBSTACLES, ECHO_GATE, ECHO_TOWER_CENTER, OBSTACLES, movePlayer, nearestEncounter, encountersFor, obstaclesFor, floorNumber, isTower, TOWER_ASCENT, TOWER_EXIT, TOWER_GATE, CITY_GATE, CITY_EXIT, cityNpcs, isCity, FOREST_CITY_GATE, FOREST_GATE, FOREST_EXIT, FOREST_OBSTACLES, companionTarget, smoothCompanionStep, companionHeading, companionDistance, DEFAULT_COMPANION_HEADING, freePoint, limitFor, type Zone, type Encounter, type Point } from '../game/world';
import {isStarTower} from '../game/starTower.ts';
import {activeTowerLayout,applyTowerEdit} from '../game/world.ts';
import type {TowerRoom} from '../game/towerLayout.ts';
import TowerFloorEditor from './TowerFloorEditor';
import {echoFloor,echoReleasedFloors,isEchoTower} from '../game/echoTower.ts';
import {makeEchoStoneTexture,makeTowerArchitecture,makeTowerBackdrop} from './towerArchitecture.ts';

import noctylArt from '../assets/trials/noctyl.webp';
import starBossArt from '../assets/trials/sideris.webp';
import solarisArt from '../assets/trials/solaris.webp';
import cryoguardArt from '../assets/trials/cryoguard.webp';
import { beastTexture } from './spriteTexture';
import { CHARACTER_ART } from './characterAssets';
import { characterForNpc, characterLayout, characterMotion, type CharacterId } from './characterVisual';
import { worldBeastLayout } from './beastScale';
import { SCENERY, isExterior, facadeDirection, HOUSE_FOOTPRINT, HOUSE_ROOF_WIDTH, CITY_APPROACH, ROAD_CONTINUATIONS, clearDistantRoad, sceneryRandom, type SurfaceKind } from './worldScenery.ts';
import { resourceArt, facadeProps, rockDetails, treeRoots, ruinDetails, type PropPart, type PropShape } from './worldProps.ts';
import {WORLD_VISUAL_BUDGET,atmosphereVisual} from './worldVisualProfile.ts';
import { paintSurface, paintBark, paintCanopy } from './terrainArt.ts';
import { NATURE_ROADS, FACADE_SIGNS, type ScenicRoad, type GroundDetail } from './worldDetail.ts';
import type {WorldEngineModule} from '../integrations/worldEngineContract.ts';
import {createWorldEngineLifecycle} from '../integrations/worldEngineLifecycle.ts';
import {meadowDetails,bankDetails,plantChunks} from './natureDetail.ts';
import { paintRoadMask, NATURE_ROAD_BOUNDS, type RoadBounds } from './roadSurface.ts';
import { clockLabel, daylightAt, localLightProfile } from './worldDaylight.ts';
import {createAutoTravel} from './autoTravel.ts';
import {rainGrid,writeRainVertices} from './worldRain.ts';
import { WEATHER_LABELS, weatherLighting, waterOffset } from './worldWeather.ts';
// PREVIEW32 retains the run-only world pace after restoring static character art.
const HERO_RUN_SPEED=5.8;
import {worldSceneClock} from './worldSceneClock.ts';
const {hour:worldHour,weather:worldWeather,advanceDay,advanceWeather}=worldSceneClock;
import type { BeastId } from '../game/battle';
import { FORGE } from '../game/equipment';
import { resourcesFor, type ResourceKind } from '../game/inventory';

type Props = {onOpenWorldBuilder?:()=>void;cinematic?:boolean;onSound?:(sample:WorldSound)=>void;quality:Settings['quality'];motion:Settings['motion'];showDiagnostics:boolean;frameLimit:Settings['frameLimit'];exploration?:Exploration;zone:Zone;companion:BeastId;paused:boolean;gathered:string[];position:{current:Point};respawns:Respawns;onMove:(p:Point,live:LiveEncounter[])=>void;onInteract:(live:LiveEncounter[])=>void;onAutoTravel:()=>boolean;interactionRef:{current:(()=>void)|null}};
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
  return {g};
}
export default function World({cinematic=false,onSound,quality,motion,showDiagnostics,frameLimit,position,respawns,onMove,onInteract,onAutoTravel,paused,gathered,zone,companion,interactionRef,exploration,onOpenWorldBuilder}:Props) {
  const diagnosticRef=useRef({showDiagnostics,frameLimit});diagnosticRef.current={showDiagnostics,frameLimit};
  const diagnosticHost=useRef<HTMLDivElement>(null);
  const soundRef=useRef(onSound);soundRef.current=onSound;
  const motionRef=useRef(motion);motionRef.current=motion;
  const explorationRef=useRef(exploration);explorationRef.current=exploration;
  const respawnRef=useRef(respawns);respawnRef.current=respawns;const companionRef=useRef(companion);companionRef.current=companion;const gatheredRef=useRef(gathered);gatheredRef.current=gathered;const cinematicRef=useRef(cinematic);cinematicRef.current=cinematic;const pauseRef=useRef(paused);pauseRef.current=paused;const host=useRef<HTMLDivElement>(null);const callbacks=useRef({onMove,onInteract,onAutoTravel});callbacks.current={onMove,onInteract,onAutoTravel};const [loading,setLoading]=useState(true);const [loadingStage,setLoadingStage]=useState('Подготовка локации');const [error,setError]=useState('');const [timeLabel,setTimeLabel]=useState(()=>clockLabel(worldHour(performance.now())));const [weatherLabel,setWeatherLabel]=useState(()=>WEATHER_LABELS[worldWeather(performance.now()).kind]);
  const bridgeRef=useRef<HarborEditorBridge|null>(null);
  const editingRef=useRef(false);
  const [editorSession,setEditorSession]=useState<{bridge:HarborEditorBridge;initial:EditorObject[]}|null>(null);
  const [sceneRevision,setSceneRevision]=useState(0);
  const [towerEditing,setTowerEditing]=useState(false);
  const [hubOpen,setHubOpen]=useState(false);
  const canEdit=zone==='city'||isOutdoorEditorZone(zone)||isTower(zone);
  function openHub(){if(loading||paused||error||editorSession||towerEditing)return;editingRef.current=true;setHubOpen(true);}
  function closeHub(){setHubOpen(false);editingRef.current=false;}
  function openEditor(){if(isTower(zone)&&!paused&&!loading&&!error&&!towerEditing){editingRef.current=true;setTowerEditing(true);return;}if((zone==='city'||isOutdoorEditorZone(zone))&&!paused&&!loading&&!error&&bridgeRef.current&&!editorSession){editingRef.current=true;setEditorSession({bridge:bridgeRef.current,initial:isOutdoorEditorZone(zone)?getOutdoorEditorObjects(zone):withHarborTerrain(withHarborActors(getHarborObjects()))});}}
  function closeEditor(){setTowerEditing(false);setEditorSession(null);editingRef.current=false;setLoading(true);setSceneRevision(v=>v+1);}
  function applyEditor(objects:EditorObject[]){let result:string|null;try{result=isOutdoorEditorZone(zone)?applyOutdoorEdit(zone,outdoorDraftChanges(zone,objects),position.current,window.localStorage):applyHarborEdit(objects,position.current,window.localStorage);}catch{return 'Хранилище браузера недоступно. Экспортируй JSON.';}if(!result){callbacks.current.onMove({...position.current},[]);closeEditor();}return result;}
  function applyTowerRooms(rooms:TowerRoom[]){try{const result=applyTowerEdit(zone,rooms,position.current,window.localStorage);if(!result){callbacks.current.onMove({...position.current},[]);closeEditor();}return result;}catch{return 'Хранилище браузера недоступно. Экспортируй JSON.';}}
  useEffect(()=>{if((!canEdit&&!onOpenWorldBuilder)||loading||paused||error||editorSession||towerEditing||hubOpen)return;const key=(e:KeyboardEvent)=>{if(e.code==='F8'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();openHub();}};document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true);},[zone,loading,paused,error,editorSession,towerEditing,hubOpen,onOpenWorldBuilder]);
  useEffect(()=>{
    const hostElement=host.current;if(!hostElement)return;const el=hostElement;
    setLoading(true);setError('');setLoadingStage('Подготовка локации');
    function buildScene(){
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
    
    const windTime={value:0},windStrength={value:.45};
    const waterMaterials:THREE.MeshStandardMaterial[]=[];
    const actorMaterials:THREE.SpriteMaterial[]=[];
    const eveningMaterials:THREE.MeshStandardMaterial[]=[];
    const lightSources:{position:THREE.Vector3;color:number;strength:number;owner?:string;offset?:THREE.Vector3}[]=[];
    function localGlow(x:number,y:number,z:number,color=0xffbc75,strength=1,owner?:string){const position=new THREE.Vector3(x,y,z);lightSources.push({position,color,strength,owner});}
    let disposed=false,contextLost=false,sceneReady=false;
    const readiness=createSceneReadiness();
    const loadingManager=new THREE.LoadingManager();
    loadingManager.onStart=()=>{readiness.assetsPending();};
    loadingManager.onLoad=()=>{readiness.assetsSettled();if(!disposed&&!sceneReady)setLoadingStage('Подготовка игрового мира');};
    loadingManager.onProgress=(_url,loaded,total)=>{if(!disposed&&!sceneReady)setLoadingStage(`Загрузка ресурсов · ${loaded} / ${total}`);};
    const textureLoader=new THREE.TextureLoader(loadingManager);
    const harborOccluders:HarborOccluder[]=[];
    const importedRoots=new Set<THREE.Group>();
    const serviceVisuals=new Map<string,{original:THREE.Group;root:THREE.Group;models:Map<number,THREE.Group>;variant:number;angle:number}>();
    let natureGarden:THREE.Group|undefined;
    let harborGroundMap:THREE.CanvasTexture|undefined,harborGarden:THREE.Group|undefined,groundDraft:readonly EditorObject[]|undefined,groundKey="",groundLast=0;
    let heightStamps:readonly EditorObject[]=supportsRelief(zone)&&isOutdoorEditorZone(zone)?reliefObjects(getOutdoorObjects(zone)):[];
    const heightAt=(x:number,z:number)=>reliefSurfaceHeight(heightStamps,x,z);
    const reliefPlanes:THREE.Mesh[]=[];let reliefGround:THREE.Mesh|undefined;
    let reliefKey=JSON.stringify(heightStamps);
    function deformPlane(p:THREE.Mesh){const v=p.geometry.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,planeVertexHeight(heightStamps,v.getX(i),v.getY(i),p.position.x,p.position.z));v.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
    function terrainPlane(span:number){if(!supportsRelief(zone))return new THREE.PlaneGeometry(span,span);const axis=reliefGridAxis(span,limitFor(zone)),n=axis.length-1,g=new THREE.PlaneGeometry(span,span,n,n),v=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<v.count;i++){const x=axis[i%(n+1)],y=axis[n-Math.floor(i/(n+1))];v.setXYZ(i,x,y,0);uv.setXY(i,x/span+.5,y/span+.5);}return g;}
    function registerReliefGround(p:THREE.Mesh){if(!supportsRelief(zone))return;reliefGround=p;reliefPlanes.push(p);deformPlane(p);}
    const editorGroups=new Map<string,{group:THREE.Group;kind:EditorObject['kind'];variant:number}>();
    let refreshEditorOutline:(()=>void)|undefined;
    let createEditorGroup:((object:EditorObject)=>THREE.Group)|undefined;
    const editorObjectTransform=(group:THREE.Group,o:EditorObject)=>{group.position.set(o.x,heightAt(o.x,o.z),o.z);group.rotation.y=o.rotation;group.scale.setScalar(o.scale);const patch=group.userData.surfaceMesh as THREE.Mesh|undefined;if(patch)patch.scale.x=o.widthScale??1;group.updateMatrixWorld(true);};
    function selectServiceVisual(id:string,variant:number){
      const visual=serviceVisuals.get(id);if(!visual)return;
      visual.variant=variant;
      const refresh=()=>{if(disposed)return;const chosen=visual.models.get(visual.variant);const ready=chosen?.userData.modelState==='ready';visual.original.visible=!ready;for(const [key,model] of visual.models)model.visible=ready&&key===visual.variant;refreshEditorOutline?.();};
      const asset=modelAsset(variant);
      if(asset&&!visual.models.has(variant)){
        const model=new THREE.Group();model.rotation.y=visual.angle;visual.root.add(model);visual.models.set(variant,model);importedRoots.add(model);
        loadImportedModel(model,{...asset,radius:serviceRadius(id)},loadingManager,()=>disposed,()=>{harborOccluders.push(harborOccluder(model,true));refresh();});
      }
      refresh();
    }
    const engineLifecycle=createWorldEngineLifecycle();
    const engineLoaders=import.meta.glob<WorldEngineModule>('../integrations/generated/engines-v2.mjs');
    const engineLoader=Object.values(engineLoaders)[0];
    let engineTimeout:ReturnType<typeof setTimeout>|undefined;
    if(engineLoader&&!isTower(zone)){
      engineTimeout=setTimeout(()=>{if(!disposed){engineLifecycle.close();readiness.enginesSettled();}},10000);
      void engineLifecycle.start(engineLoader,{limit:limitFor(zone),obstacles:obstaclesFor(zone),free:p=>freePoint(p,zone)}).finally(()=>{clearTimeout(engineTimeout);if(!disposed)readiness.enginesSettled();});
    }else readiness.enginesSettled();

    // Keep the existing 3D figure visible until its local artwork actually loads.
    function attachCharacter(parent:THREE.Group,id:CharacterId,fallback:readonly THREE.Object3D[]){
      const layout=characterLayout(id);
      const material=new THREE.SpriteMaterial({transparent:true,alphaTest:.04,depthWrite:false,toneMapped:false});
      actorMaterials.push(material);const model=new THREE.Sprite(material);model.visible=false;model.center.set(.5,layout.anchorY);model.scale.set(layout.width,layout.height,1);model.position.y=.025;parent.add(model);
      const texture=textureLoader.load(CHARACTER_ART[id],()=>{if(disposed)return;fallback.forEach(o=>o.visible=false);model.visible=true;},undefined,()=>{/* old figure remains visible */});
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
    const appearanceGrounds=new Map<THREE.MeshStandardMaterial,{color:THREE.Color;roughness:number;metalness:number;wetResponse:number;wetTint:number}>();
    const registerAppearanceGround=(m:THREE.MeshStandardMaterial,wetResponse=0,wetTint=0)=>{if(!appearanceGrounds.has(m))appearanceGrounds.set(m,{color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,wetResponse,wetTint});};
    registerAppearanceGround(groundMat,.20);
    const ground=mesh(zone==='clearing'?terrainPlane(BACKDROP_SPAN):new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),groundMat);ground.rotation.x=-Math.PI/2;ground.castShadow=false;scene.add(ground);if(zone==='clearing')registerReliefGround(ground);
    // One blended surface per outdoor route network. Use a separate world-aligned
    // alpha map so repeated dirt detail is not stretched with the coverage mask.
    function scenicPaths(roads:readonly ScenicRoad[],bounds:RoadBounds,color:number){
      const alpha=new THREE.CanvasTexture(paintRoadMask(roads,bounds));
      alpha.colorSpace=THREE.NoColorSpace;alpha.wrapS=alpha.wrapT=THREE.ClampToEdgeWrapping;
      alpha.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(alpha);
      const material=new THREE.MeshStandardMaterial({color,map:surface('trail',bounds.width/5,bounds.length/5),alphaMap:alpha,transparent:true,alphaTest:.008,depthWrite:false,roughness:1});
      const p=mesh(new THREE.PlaneGeometry(bounds.width,bounds.length,supportsRelief(zone)?Math.ceil(bounds.width*2):1,supportsRelief(zone)?Math.ceil(bounds.length*2):1),material,bounds.x,.012,bounds.z);
      p.rotation.x=-Math.PI/2;p.castShadow=false;p.renderOrder=-2;scene.add(p);registerAppearanceGround(material,.48,.22);if(supportsRelief(zone)){reliefPlanes.push(p);deformPlane(p);}
    }
    const barkTexture=new THREE.CanvasTexture(paintBark());barkTexture.colorSpace=THREE.SRGBColorSpace;barkTexture.wrapS=barkTexture.wrapT=THREE.RepeatWrapping;barkTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(barkTexture);
    const canopyTexture=new THREE.CanvasTexture(paintCanopy());canopyTexture.colorSpace=THREE.SRGBColorSpace;canopyTexture.wrapS=canopyTexture.wrapT=THREE.RepeatWrapping;textures.push(canopyTexture);
    const bark=new THREE.MeshStandardMaterial({color:0xc1ab91,map:barkTexture,roughness:1}),leaf=(zone==='grove'?[0x66662e,0xb4923b,0xd1ae55]:zone==='ridge'?[0x364c58,0x5c7080,0x8c929c]:[0x355536,0x577a3e,0x819d4b]).map(color=>new THREE.MeshStandardMaterial({color,map:quality==='standard'?canopyTexture:null,roughness:.92})),stone=mat(zone==='ridge'?0x77718b:0x79877e);
    const trunkGeo=new THREE.CylinderGeometry(.14,.37,2.9,12,4),crownGeo=new THREE.IcosahedronGeometry(1,budget.crownDetail);
    // Slightly curved trunk with a broad foot, without moving the collider.
    const trunkVertices=trunkGeo.attributes.position;for(let i=0;i<trunkVertices.count;i++){const y=trunkVertices.getY(i),t=(y+1.45)/2.9;trunkVertices.setX(i,trunkVertices.getX(i)+Math.sin(t*2.7)*.11);trunkVertices.setZ(i,trunkVertices.getZ(i)+Math.sin(t*4.2)*.06);}trunkGeo.computeVertexNormals();
    // Smooth, irregular lobes instead of identical balls; repeated vertices get the same deformation.
    const vertices=crownGeo.attributes.position;
    for(let i=0;i<vertices.count;i++){const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),k=1+.12*Math.sin(x*11+y*7+z*13)+.065*Math.sin(x*23-z*17)+.045*Math.cos(y*19+x*7);vertices.setXYZ(i,x*k,y*k,z*k);}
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
      const roots:InstancePose[]=[];for(let i=0;i<5;i++){const a=i*2.399+seed;roots.push({x:Math.cos(a)*.3,y:.16,z:Math.sin(a)*.3,sx:1.5,sy:.48,sz:1.5,rx:Math.sin(a)*1.12,rz:-Math.cos(a)*1.12});}group.add(instances(branchGeo,bark,roots,true));
      const branches:InstancePose[]=[],crowns:InstancePose[][]=[[],[],[]];
      const add=(i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>crowns[i%3].push({x,y,z,sx,sy,sz,ry:rng()*6.28});
      for(let i=0;i<5;i++){const a=i*2.4+seed;branches.push({x:Math.cos(a)*.37,y:2.1,z:Math.sin(a)*.37,sx:.9,sy:1,sz:.9,rx:Math.sin(a)*.66,rz:-Math.cos(a)*.66});}
      if(conifer){
        // Tapered, broken canopy made of overlapping irregular sprays rather than stacked cones.
        for(let tier=0;tier<5;tier++){const r=1.24-tier*.205,y=1.87+tier*.64;
          add(tier,Math.sin(tier+seed)*.10,y+.23,Math.cos(tier*1.6+seed)*.09,r*.78,.62,r*.78);
          for(let j=0;j<(quality==='low'?3:6);j++){const a=j*Math.PI*2/(quality==='low'?3:6)+tier*.68+seed;add((j+tier)%3,Math.cos(a)*r*(.58+rng()*.14),y+(rng()-.5)*.24,Math.sin(a)*r*.65,r*(.58+rng()*.17),.36+rng()*.19,r*.59);}
        }add(2,0,4.85,0,.32,.72,.32);
      }else{
        for(let i=0;i<(quality==='low'?8:17);i++){const a=i*2.399+seed,r=.56+rng()*.46;add(i,Math.cos(a)*r,2.85+rng()*1.08,Math.sin(a)*r,.78+rng()*.34,.66+rng()*.35,.8+rng()*.26);}
        add(2,0,4.15,0,.78,.70,.78);
      }
      group.add(instances(branchGeo,bark,branches,true));for(let i=0;i<3;i++)if(crowns[i].length)group.add(instances(crownGeo,leaf[i],crowns[i],true));
      group.scale.setScalar(scale);
    }

    const metal=mat(0x42545b), wall=new THREE.MeshStandardMaterial({color:0xa6b7b4,map:surface('masonry',3,4),roughness:.9}),trim=mat(0x476669),gold=mat(0xb69b64),glow=new THREE.MeshStandardMaterial({color:0x9de7e8,emissive:0x398f9d,emissiveIntensity:1.6});
    // Keep the original art inside a transform wrapper so native scale/seed/rotation survive edits.
    const nativeDefaults=isOutdoorEditorZone(zone)?defaultOutdoorEditorObjects(zone):[];
    const nativeView=isOutdoorEditorZone(zone)?getOutdoorEditorObjects(zone):[];
    function attachNative(group:THREE.Group,index:number){
      const original=nativeDefaults.find(o=>Number(o.id.split('-').at(-1))===index);
      if(!original){scene.add(group);return;}
      const wrapper=new THREE.Group();group.position.set(0,0,0);wrapper.add(group);scene.add(wrapper);
      const edited=nativeView.find(o=>o.id===original.id);editorObjectTransform(wrapper,edited??original);wrapper.visible=!!edited;
      editorGroups.set(original.id,{group:wrapper,kind:original.kind,variant:original.variant});
    }
    for(const [index,o] of OBSTACLES.entries()){const group=new THREE.Group();group.position.set(o.x,0,o.z);
      if(o.kind==='tree'){tree(group,o.x);if(zone==='clearing')staticProps(group,treeRoots(.83,Math.round(o.x*57+o.z*173)));}
      else if(o.kind==='rock'){const r=mesh(new THREE.DodecahedronGeometry(1),stone,0,.5);r.scale.set(1,.65,.85);r.rotation.y=o.x;group.add(r);const moss=mesh(new THREE.IcosahedronGeometry(.63,1),leaf[1],-.14,.75,.05);moss.scale.set(1,.25,.85);group.add(moss);if(zone==='clearing')staticProps(group,rockDetails(o.radius,Math.round(o.x*57+o.z*173)));}
      else if(o.kind==='forge'){const base=mat(0x5c4637);group.add(mesh(new THREE.BoxGeometry(1.7,.3,1.4),base,0,.15),mesh(new THREE.BoxGeometry(.8,.8,.7),base,0,.65),mesh(new THREE.BoxGeometry(1.4,.22,.65),metal,0,1.1),mesh(new THREE.ConeGeometry(.35,.8,4),metal,.92,1.1));group.add(mesh(new THREE.BoxGeometry(.55,.45,.6),new THREE.MeshStandardMaterial({color:0xffa653,emissive:0xf36c27,emissiveIntensity:2}),-.4,.52,.45));const firelight=new THREE.PointLight(0xffa352,12,5,2);firelight.position.set(-.4,.9,.5);group.add(firelight);}
      else exteriorTower(group,wall,trim,gold,glow,0x496773);
      if(zone==='clearing')attachNative(group,index);else scene.add(group);
    }
    // Distant decorative forest, outside the playable boundary. No new colliders.
    const distantTrunks=new THREE.InstancedMesh(trunkGeo,bark,40),distantCrowns=leaf.map(m=>new THREE.InstancedMesh(crownGeo,m,80));const forestDummy=new THREE.Object3D(),counts=[0,0,0];
    for(let i=0;i<40;i++){const a=i*Math.PI*2/40,r=34+3*Math.sin(i*2.17),{x,z}=clearDistantRoad(zone,Math.cos(a)*r,Math.sin(a)*r),k=.85+.28*Math.sin(i*3.1)**2;forestDummy.position.set(x,1.45*k,z);forestDummy.scale.setScalar(k);forestDummy.rotation.set(0,0,0);forestDummy.updateMatrix();distantTrunks.setMatrixAt(i,forestDummy.matrix);for(let j=0;j<6;j++){const v=j*2.4+i;forestDummy.position.set(x+(j===5?0:Math.cos(v)*.58*k),(j===5?4.1:2.65+j*.28)*k,z+(j===5?0:Math.sin(v)*.58*k));forestDummy.scale.set((j===5?.65:1.05-j*.065)*k,(j===5?.8:1.05-j*.045)*k,(j===5?.67:1.12-j*.06)*k);forestDummy.rotation.set(0,v,0);forestDummy.updateMatrix();distantCrowns[j%3].setMatrixAt(counts[j%3]++,forestDummy.matrix);}}
    scene.add(distantTrunks,...distantCrowns);
    // Seeded decorative grass and wildflowers. They never affect collision.
    let seed=812;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    // Actual roads and points of interest determine decoration exclusion in each zone.
    function plantGeometry(fern:boolean){
      const vertices:number[]=[],colors:number[]=[];
      const blades=fern?9:budget.grassBlades;
      for(let i=0;i<blades;i++){
        const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),w=fern?.055:.035,h=fern?.34:.20+(i%5)*.068,r=fern?.35:.11+(i%3)*.075;
        // Two curved ribbon segments: roots are fixed and tips receive GPU wind.
        const bx=-dz*w,bz=dx*w,mx=dx*r*.38,mz=dz*r*.38,my=h*.66,wx=bx*.62,wz=bz*.62;
        vertices.push(bx,0,bz,-bx,0,-bz,mx+wx,my,mz+wz,-bx,0,-bz,mx-wx,my,mz-wz,mx+wx,my,mz+wz,mx+wx,my,mz+wz,mx-wx,my,mz-wz,dx*r,h,dz*r);
      }
      for(let i=0;i<vertices.length;i+=3){const t=Math.min(1,vertices[i+1]/.45),shade=.52+.48*t;colors.push(shade,shade,shade*.93);}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
    }
    function flowerGeometry(){
      const petal=new THREE.SphereGeometry(1,8,5),parts:THREE.BufferGeometry[]=[];
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;parts.push(petal.clone().scale(.065,.022,.04).rotateY(-a).translate(Math.cos(a)*.058,0,Math.sin(a)*.058));}
      parts.push(petal.clone().scale(.034,.032,.034));const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());petal.dispose();return merged??new THREE.OctahedronGeometry(.095);
    }
    function decorateNature(nature:'clearing'|'forest'|'valley'|'grove'|'ridge',details:GroundDetail[]=meadowDetails(nature,quality),bank=false){
      const group=new THREE.Group(),gr=plantGeometry(false),fe=plantGeometry(true),fl=flowerGeometry();
      const greens=nature==='grove'?[0x7d8840,0xb0a34e,0xc0ad62]:nature==='ridge'?[0x485c5d,0x697a83,0x9593a7]:nature==='forest'?[0x426b4d,0x537b50,0x78935c]:[0x47632f,0x75943f,0xabbc5c];
      const blooms=nature==='grove'?[0xffd77b,0xf5ebbd,0xeecf8f]:nature==='ridge'?[0x9ea5e1,0xc6abec,0x82c9dc]:nature==='forest'?[0xb3a7d8,0xf5ddb1,0x91b4e1]:[0xffdfa1,0xf0f0d7,0xbda6d5];
      for(let i=0;i<3;i++)for(const kind of ['grass','fern','flower'] as const){
        const plants=details.filter(d=>d.kind===kind&&d.palette===i);if(!plants.length)continue;
        const material=new THREE.MeshStandardMaterial({color:kind==='flower'?blooms[i]:greens[i],roughness:1,side:THREE.DoubleSide,vertexColors:kind!=='flower'});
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
        for(const chunk of plantChunks(plants)){const poses=chunk.map(d=>({x:d.x,y:heightAt(d.x,d.z)+(kind==='flower'?.095*d.scale+.025:.025)-(bank?.02:0),z:d.z,sx:d.scale,sy:d.scale,sz:d.scale,ry:d.angle}));
          const batch=instances(kind==='grass'?gr:kind==='fern'?fe:fl,material,poses);if(batch.boundingSphere)batch.boundingSphere.radius+=.35;group.add(batch);}
      }
      const stems=details.filter(d=>d.kind==='flower').map(d=>({x:d.x,y:heightAt(d.x,d.z)+.025+.06*d.scale-(bank?.02:0),z:d.z,sx:d.scale,sy:d.scale,sz:d.scale}));
      if(stems.length)group.add(instances(new THREE.CylinderGeometry(.012,.018,.12,5),mat(greens[1]),stems));
      // Low shrubs cluster around existing safe fern points, never creating colliders.
      const shrubs=details.filter(d=>d.kind==='fern').slice(0,quality==='low'?10:46);
      if(shrubs.length){const poses:InstancePose[]=[];for(const d of shrubs)for(let j=0;j<3;j++){const a=d.angle+j*2.399;poses.push({x:d.x+Math.cos(a)*.12,y:heightAt(d.x+Math.cos(a)*.12,d.z+Math.sin(a)*.12)+.19*d.scale-(bank?.02:0),z:d.z+Math.sin(a)*.12,sx:.24*d.scale,sy:.21*d.scale,sz:.26*d.scale,ry:a});}group.add(instances(crownGeo,leaf[1],poses));}
      scene.add(group);return group;
    }
    const motePositions=new Float32Array(60*3);for(let i=0;i<60;i++){motePositions[i*3]=rand()*48-24;motePositions[i*3+1]=.7+rand()*2.4;motePositions[i*3+2]=rand()*48-24;}
    const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));const moteMat=new THREE.PointsMaterial({color:0xffe5a5,size:.08,transparent:true,opacity:.65,depthWrite:false});const motes=new THREE.Points(moteGeo,moteMat);scene.add(motes);
    const smith=new THREE.Group(),smithSkin=mat(0xf1c6a0),smithHair=mat(0xa34d38),smithApron=mat(0x83533c),smithShirt=mat(0xe4c49b),smithBoot=mat(0x433832);smith.position.set(FORGE.x,0,FORGE.z);smith.add(mesh(new THREE.CylinderGeometry(.29,.39,.78,8),smithApron,0,.98),mesh(new THREE.SphereGeometry(.28,12,10),smithSkin,0,1.66),mesh(new THREE.SphereGeometry(.31,10,8,0,Math.PI*2,0,Math.PI*.67),smithHair,0,1.73),mesh(new THREE.SphereGeometry(.2,9,7),smithHair,0,1.48,-.27));for(const sign of [-1,1]){smith.add(mesh(new THREE.CylinderGeometry(.1,.13,.54,8),smithShirt,sign*.35,1.0),mesh(new THREE.CylinderGeometry(.12,.14,.53,8),smithBoot,sign*.15,.35));}smith.add(mesh(new THREE.BoxGeometry(.24,.25,.24),mat(0x4c535a),.46,.86,.12),mesh(new THREE.CylinderGeometry(.04,.04,.5,6),mat(0x8c6347),.46,.59,.12));const smithMarker=mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:0xffcb82}),0,2.25);smith.add(smithMarker);scene.add(smith);smith.visible=false;
    const resourceColors:Record<ResourceKind,number>={wood:0xd9b080,ore:0xf4a96a,herb:0xc2f5a4,silver:0xc4e3ef,rune:0xc4a4ff,prismChip:0x75dce5,echoReed:0xafda89,veinOre:0x82a5d6};
    const explorationModels=[...WAYPOINTS,...EXPLORATION_LOOT].filter(n=>n.zone===zone).map(n=>{
      const group=new THREE.Group();group.position.set(n.x,0,n.z);const waypoint=!('kind' in n);const crystal=waypoint?mat(0x71818c):null;
      if(waypoint&&zone==='city'){
        const brass=mat(0xb9a069),base=mat(0x9e9d8e),cyan=new THREE.MeshStandardMaterial({color:0x64d4e4,emissive:0x2a97b8,emissiveIntensity:.65,roughness:.32,metalness:.15});
        group.add(mesh(new THREE.CylinderGeometry(.83,.95,.20,12),base,0,.10),mesh(new THREE.CylinderGeometry(.57,.74,.22,12),base,0,.31),mesh(new THREE.CylinderGeometry(.27,.43,.98,8),base,0,.88),mesh(new THREE.CylinderGeometry(.41,.32,.13,8),brass,0,1.42),mesh(new THREE.OctahedronGeometry(.39),cyan,0,1.88),nameplate(n.name,'Путевая точка','#9debf2',2.70));
        for(let i=0;i<4;i++){const a=i*Math.PI/2;const petal=mesh(new THREE.ConeGeometry(.15,.80,5),brass,Math.sin(a)*.35,1.75,Math.cos(a)*.35);petal.rotation.z=Math.sin(a)*.30;petal.rotation.x=-Math.cos(a)*.30;group.add(petal);}
      }else if(waypoint){group.add(mesh(new THREE.CylinderGeometry(.7,.9,.28,8),mat(0x697b87),0,.14),mesh(new THREE.CylinderGeometry(.23,.36,1.3,6),mat(0x87999e),0,.8),mesh(new THREE.OctahedronGeometry(.42),crystal!,0,1.65),nameplate(n.name,'Путевая точка','#9debf2',2.45));}
      else if(n.kind==='trial'){
        if(isRoamingTrial(n.id)){
          const layout=worldBeastLayout('aether'),texture=textureLoader.load(n.id===STAR_BOSS_ID?starBossArt:noctylArt);
          texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;textures.push(texture);
          const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});actorMaterials.push(material);
          const noctyl=new THREE.Sprite(material);noctyl.center.set(.5,.10);noctyl.scale.set(layout.width,layout.height,1);noctyl.position.y=.12;
          group.add(noctyl,nameplate(n.name,`Ур. ${n.id===STAR_BOSS_ID?35:25} · Босс`,'#f7e8ac',layout.labelY,`trial:${n.id}`));
          group.visible=explorationLootAvailable(n,explorationRef.current,respawnRef.current,Date.now());
          group.userData={noctyl,patrol:startPatrol(n),alive:group.visible};
        }else if(n.id==='elite-grove'||n.id==='elite-ridge'){
          const layout=worldBeastLayout(n.enemy),texture=textureLoader.load(n.id==='elite-grove'?solarisArt:cryoguardArt);
          texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;textures.push(texture);
          const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});actorMaterials.push(material);
          const elite=new THREE.Sprite(material);elite.center.set(.5,.10);elite.scale.set(layout.width,layout.height,1);elite.position.y=.12;
          group.add(elite,nameplate(n.name,`Ур. ${n.level} · Элитное испытание`,'#f7e8ac',layout.labelY,`trial:${n.id}`));
        }else{
          const pedestal=mat(0x30423c),crown=mat(0xba9563),seal=new THREE.MeshBasicMaterial({color:0xe5ed93});
          group.add(mesh(new THREE.CylinderGeometry(.82,1.15,.22,8),pedestal,0,.12),mesh(new THREE.CylinderGeometry(.66,.79,.3,8),crown,0,.39),mesh(new THREE.OctahedronGeometry(.42),seal,0,1.27),nameplate(n.name,n.id.startsWith('elite-')?'Элитное испытание':n.id.startsWith('star-')?'Испытание звёздной печати':n.id==='thornwarden'?'Испытание пятого этажа':'Страж резонатора','#f7e8ac',2.9));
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
    function editorFactory(windowGlow:THREE.MeshStandardMaterial,harborMaterials:ReturnType<typeof paintHarborMaterials>|undefined,planterFlower:THREE.Material,beam:THREE.Material,lamp:(parent:THREE.Group,x:number,z:number,y:number)=>void){return (o:EditorObject)=>{
          let group=new THREE.Group();
          if(o.kind==='model'){
            const asset=modelAsset(o.variant);if(asset){importedRoots.add(group);loadImportedModel(group,asset,loadingManager,()=>disposed,()=>refreshEditorOutline?.());}
          }else if(o.kind==='cottage'){
            const {group:cottage,light}=buildHarborHouse('cottage',windowGlow,harborMaterials,o.variant);group=cottage;eveningMaterials.push(light);
          }else if(o.kind==='tree'){
            const foliage=new THREE.Group();tree(foliage,o.variant);if(o.id.startsWith('garden-tree-'))foliage.scale.setScalar(1);group.add(foliage);
            if(o.id.startsWith('garden-tree-'))for(let k=0;k<8;k++){const a=k*Math.PI/4,base=.78+Number(o.id.slice(12))%2*.1;group.add(mesh(new THREE.SphereGeometry(.105/base,10,7),planterFlower,Math.cos(a)*.88/base,.18/base,Math.sin(a)*.88/base));}
          }else if(o.kind==='rock'){
            const r=mesh(new THREE.DodecahedronGeometry(1),stone,0,.5);r.scale.set(1,.7,.9);group.add(r,mesh(new THREE.IcosahedronGeometry(.45,1),leaf[1],0,.95,0));staticProps(group,rockDetails(1,o.variant));
          }else if(o.kind==='bench'){
            const parts:PropPart[]=[{shape:'box',color:0x81725b,x:0,y:.15,z:0,sx:1.6,sy:.30,sz:.7},{shape:'box',color:0xa48256,x:0,y:.37,z:0,sx:1.65,sy:.14,sz:.72}];
            for(const x of [-.57,.57])parts.push({shape:'box',color:0x605449,x,y:.18,z:0,sx:.13,sy:.37,sz:.57});staticProps(group,parts);
          }else if(o.kind==='lamp'){
            group.add(mesh(new THREE.CylinderGeometry(.13,.25,.24,10),metal,0,.12,0),mesh(new THREE.CylinderGeometry(.065,.09,1.9,10),beam,0,1.05,0));lamp(group,0,0,1.95);
          }else if(o.kind==='barrel'){
            const parts:PropPart[]=[{shape:'cylinder',color:0x89613d,x:0,y:.45,z:0,sx:1,sy:.9,sz:1},{shape:'cylinder',color:0xb68b58,x:0,y:.92,z:0,sx:.86,sy:.045,sz:.86}];for(const y of [.15,.74])parts.push({shape:'cylinder',color:0x424e50,x:0,y,z:0,sx:1.04,sy:.085,sz:1.04});staticProps(group,parts);
          }else if(o.kind==='crate'){
            const parts:PropPart[]=[{shape:'box',color:0x936a43,x:0,y:.4,z:0,sx:1,sy:.8,sz:1}];for(const y of [.09,.71])for(const z of [-.51,.51])parts.push({shape:'box',color:0xc2a078,x:0,y,z,sx:1.03,sy:.12,sz:.06});for(const x of [-.42,.42])parts.push({shape:'box',color:0x684b32,x,y:.4,z:.52,sx:.10,sy:.8,sz:.07});staticProps(group,parts);
          }else if(o.kind==='bush'){
            const parts:PropPart[]=[];for(let i=0;i<9;i++){const a=i*2.399,r=i===0?0:.45;parts.push({shape:'leaf',color:[0x42683c,0x597c43,0x749654][i%3],x:Math.cos(a)*r,y:.32+(i%3)*.10,z:Math.sin(a)*r,sx:.76,sy:.74,sz:.76});}staticProps(group,parts);
          }else if(o.kind==='fence'){
            const parts:PropPart[]=[];for(const x of [-1,0,1])parts.push({shape:'box',color:0x78553a,x,y:.56,z:0,sx:.16,sy:1.12,sz:.16});for(const y of [.36,.82])parts.push({shape:'box',color:0xa58055,x:0,y,z:0,sx:2.2,sy:.13,sz:.11});staticProps(group,parts);
          }else{
            const parts:PropPart[]=[{shape:'box',color:0x9a8b70,x:0,y:.18,z:0,sx:.9,sy:.36,sz:.9},{shape:'box',color:0x514636,x:0,y:.37,z:0,sx:.72,sy:.05,sz:.72}];
            for(let k=0;k<5;k++)parts.push({shape:'leaf',color:k%2?0x749654:0x507e47,x:.25*Math.sin(k*2.4),y:.52,z:.25*Math.cos(k*2.4),sx:.40,sy:.48,sz:.40});staticProps(group,parts);
          }
          editorObjectTransform(group,o);scene.add(group);return group;
        };}
    // Separate interior scene. Exterior objects are not rendered inside the tower.
    if(isTower(zone)){
      const interiorProps=new Set<THREE.Object3D>(explorationModels.map(model=>model.group));
      for(const child of scene.children)if(!(child instanceof THREE.Light)&&!interiorProps.has(child))child.visible=false;
      const atmosphere=towerAtmosphere(isEchoTower(zone)||isStarTower(zone));
      scene.background=new THREE.Color(atmosphere.sky);scene.fog=new THREE.Fog(atmosphere.sky,atmosphere.fogNear,atmosphere.fogFar);
      hemisphere.color.setHex(atmosphere.hemi);hemisphere.intensity=atmosphere.hemiIntensity;sun.color.setHex(atmosphere.sunColor);sun.intensity=atmosphere.sunIntensity;
      const dungeon=activeTowerLayout(zone);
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
      const harborMaterials=moon?undefined:paintHarborMaterials();if(harborMaterials)textures.push(...Object.values(harborMaterials));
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
      const cityFloor=mesh(new THREE.BoxGeometry(40,.4,40),moon?ground:new THREE.MeshStandardMaterial({color:0xb9c59a,map:surface('grass',8),roughness:1}),0,-.22,0);cityFloor.castShadow=false;if(moon){scene.add(cityFloor);registerAppearanceGround(ground);}else{cityFloor.geometry.dispose();(cityFloor.material as THREE.Material).dispose();}
      if(!moon){
        const harborMap=new THREE.CanvasTexture(paintHarborGround());harborGroundMap=harborMap;harborMap.colorSpace=THREE.SRGBColorSpace;harborMap.anisotropy=renderer.capabilities.getMaxAnisotropy();textures.push(harborMap);
        const patch=mesh(new THREE.PlaneGeometry(56,56).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:harborMap,transparent:true,alphaTest:.02,depthWrite:false,roughness:.96}),-8,.005,-8);patch.renderOrder=-1;patch.castShadow=false;scene.add(patch);registerAppearanceGround(patch.material as THREE.MeshStandardMaterial);
      }
      // Water is below the town and the mainland. Only a narrow canal separates the north gate from land.
      const water=new THREE.MeshStandardMaterial({color:moon?0x9bb7d5:0xb6d5d0,map:surface('water',BACKDROP_SPAN/11.25,BACKDROP_SPAN/11.25),roughness:.42,metalness:.1});
      const ripple=water.map!.clone();ripple.colorSpace=THREE.NoColorSpace;ripple.needsUpdate=true;textures.push(ripple);water.bumpMap=ripple;water.bumpScale=.075;
      waterMaterials.push(water);
      const shore=mesh(new THREE.PlaneGeometry(BACKDROP_SPAN,BACKDROP_SPAN),water,0,-.48,0);shore.rotation.x=-Math.PI/2;shore.castShadow=false;scene.add(shore);
      // Same ground level as the city. The bridge crosses the canal and ends on the mainland.
      const a=CITY_APPROACH,landLength=a.landEdge-a.landFar;
      const bankMat=new THREE.MeshStandardMaterial({color:moon?0xb6c4b8:0xe2ead4,map:surface('grass',20,8),roughness:1});
      const bank=mesh(new THREE.BoxGeometry(a.landWidth,.46,landLength),bankMat,0,-.25,(a.landEdge+a.landFar)/2);bank.castShadow=false;if(moon){scene.add(bank);registerAppearanceGround(bankMat);}else{bank.geometry.dispose();bankMat.dispose();}
      const farBank=mesh(new THREE.BoxGeometry(BACKDROP_SPAN,.46,60),new THREE.MeshStandardMaterial({color:bankMat.color,map:surface('grass',BACKDROP_SPAN/5,12),roughness:1}),0,-.25,a.landFar-30);farBank.castShadow=false;if(moon){scene.add(farBank);registerAppearanceGround(farBank.material as THREE.MeshStandardMaterial);}else{farBank.geometry.dispose();(farBank.material as THREE.Material).dispose();}
      // Visible stone retaining wall at the water's edge; top is level with the city floor.
      if(moon){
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
      }else{
        // A single continuous mainland top, with square 5-unit texture repeats.
        const mainland=new THREE.MeshStandardMaterial({color:0xc1cc9d,map:surface('grass',90/5,88/5),roughness:1});
        const land=mesh(new THREE.PlaneGeometry(90,88).rotateX(-Math.PI/2),mainland,-25,-.02,-24);land.castShadow=false;scene.add(land);registerAppearanceGround(mainland);
        const cliff=mesh(new THREE.BoxGeometry(90,.46,88),mat(0x74755b),-25,-.255,-24);cliff.castShadow=false;scene.add(cliff);
        scenicPaths([{x:0,z:-45,width:4.6,length:52,angle:0}],{x:0,z:-45,width:8,length:54},0xe4ddc4);
        for(const [x,z] of HARBOR_OUTSKIRT_TREES.slice(3)){const g=new THREE.Group();g.position.set(x,-.02,z);tree(g,x*11+z);scene.add(g);}
        // Editable props have stable IDs and local geometry. One source feeds rendering and collisions.
        createEditorGroup=editorFactory(windowGlow,harborMaterials,planterFlower,beam,lamp);
        for(const o of getHarborObjects().filter(o=>!isProtectedEditorObject(o)&&!isTerrainObject(o))){if(o.kind==='relief')continue;const group=createEditorGroup(o);editorGroups.set(o.id,{group,kind:o.kind,variant:o.variant});if(o.kind==='cottage')harborOccluders.push(harborOccluder(group));if(o.kind==='lamp')localGlow(o.x,2.1*o.scale,o.z,0xffc68b,.65,o.id);}

        // Harbor retaining walls at the actual waterfront, not around an island platform.
        scene.add(mesh(new THREE.BoxGeometry(HARBOR_LAND.right-HARBOR_LAND.left,.5,.5),trim,(HARBOR_LAND.left+HARBOR_LAND.right)/2,-.23,HARBOR_LAND.south),mesh(new THREE.BoxGeometry(.5,.5,40),trim,20,-.23,0));
      }
      // Visible tree-lined destination, outside the existing bounds. Preserve the road corridor.
      for(let row=0;row<(quality==='low'?2:3);row++)for(const x of [-28,-19,-11,-5.5,5.5,11,19,28]){
        const g=new THREE.Group();g.position.set(x+(row%2?.65:0),-.02,-32-row*7+(Math.abs(x)%3));tree(g,x+row*7);g.scale.multiplyScalar(.85+Math.abs(Math.sin(x+row))*.34);g.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});scene.add(g);
      }
      for(const x of [-4,4]){const r=mesh(new THREE.DodecahedronGeometry(.75),stone,x,.38,-30.8);r.scale.y=.7;scene.add(r);}
      decorateNature(moon?'ridge':'clearing',bankDetails(quality,moon),true);
      // Additional water extends under the land, never above it. Landscape geometry is decorative only.

      // Low stone edging inside the existing platform, flush with the ground.
      const inlay=mat(moon?0x8493a3:0x9d8c6b);
      for(const x of (moon?[-17.8,17.8]:[14.1])){const edge=mesh(new THREE.BoxGeometry(.20,.015,35.6),inlay,x,-.004,0);edge.castShadow=false;scene.add(edge);}
      const square=new THREE.Group();square.position.set(0,.015,0);square.add(ring(3.2,moon?0xa9d2ec:0xb6a16c),ring(2.85,moon?0x8b9fc2:0xb6a16c));if(moon)scene.add(square);else {square.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose();}});}
      if(!moon){
        // Walkable compass mosaic, no new collision or save migration.
        const brass=mat(0xb69a60);const mosaic=new THREE.Group();
        for(let i=0;i<8;i++){const a=i*Math.PI/4;const tile=mesh(new THREE.BoxGeometry(i%2?.16:.23,.012,i%2?1.12:2.0),brass,Math.sin(a)*1.48,.014,Math.cos(a)*1.48);tile.rotation.y=a;tile.castShadow=false;mosaic.add(tile);}
        scene.add(mosaic);
      }
      function lamp(parent:THREE.Group,x:number,z:number,y:number){
        parent.add(mesh(new THREE.BoxGeometry(.12,.48,.12),beam,x,y-.25,z),mesh(new THREE.BoxGeometry(.32,.44,.32),windowGlow,x,y+.10,z),mesh(new THREE.ConeGeometry(.29,.24,4),lampGold,x,y+.43,z));
        for(const dx of [-.15,.15])for(const dz of [-.15,.15])parent.add(mesh(new THREE.BoxGeometry(.045,.5,.045),beam,x+dx,y+.10,z+dz));
      }
      for(const x of [-2.4,2.4])for(const z of (moon?[-21.2,-27.2]:[-21.2,-25.5])){const post=new THREE.Group();post.position.set(x,0,z);post.add(mesh(new THREE.BoxGeometry(.13,1.9,.13),beam,0,.95,0));lamp(post,0,0,1.9);scene.add(post);localGlow(x,2.0,z);}
      for(const n of cityNpcs(zone)){
        const serviceRoot=new THREE.Group();serviceRoot.position.set(n.bx,0,n.bz);if(!moon){scene.add(serviceRoot);editorGroups.set(`service-${n.id}`,{group:serviceRoot,kind:'service',variant:0});}
        const label=nameplate(n.name,n.role,'#e5c992',2.95,`npc:${n.id}`);label.position.x=n.x;label.position.z=n.z;scene.add(label);const actorRoot=new THREE.Group();actorRoot.position.set(n.x,0,n.z);if(!moon){scene.add(actorRoot);actorRoot.attach(label);editorGroups.set(`npc-${n.id}`,{group:actorRoot,kind:'npc',variant:0});}
        if(!moon){
          const {group:house,light}=buildHarborHouse(n.id,windowGlow,harborMaterials);house.position.set(n.bx,0,n.bz);const originalNpc=CITY_NPCS.find(a=>a.id===n.id)!;house.rotation.y=facadeDirection(originalNpc.x-originalNpc.bx,originalNpc.z-originalNpc.bz);eveningMaterials.push(light);scene.add(house);serviceRoot.attach(house);harborOccluders.push(harborOccluder(house));
          const serviceId=`service-${n.id}`;serviceVisuals.set(serviceId,{original:house,root:serviceRoot,models:new Map(),variant:0,angle:house.rotation.y});selectServiceVisual(serviceId,getHarborObjects().find(o=>o.id===serviceId)?.variant??0);
          const f=house.localToWorld(new THREE.Vector3(0,2.3,2.5));localGlow(f.x,f.y,f.z,0xffbc75,.65,`service-${n.id}`);
        }else{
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
        }
        if(n.id==='smith'){smith.visible=true;smith.position.set(n.x,0,n.z);attachCharacter(smith,'eira',smith.children.filter(o=>o!==smithMarker));const anvil=new THREE.Group();anvil.position.set(harborAnvil().x,0,harborAnvil().z);if(!moon){
          const oak=mat(0x725039),iron=new THREE.MeshStandardMaterial({color:0x59646c,metalness:.7,roughness:.37}),steel=new THREE.MeshStandardMaterial({color:0x89969a,metalness:.85,roughness:.28}),band=mat(0x353c3e);
          anvil.add(mesh(new THREE.CylinderGeometry(.56,.64,.78,12),oak,0,.39,0),mesh(new THREE.CylinderGeometry(.59,.59,.12,12),band,0,.18,0),mesh(new THREE.CylinderGeometry(.58,.58,.1,12),band,0,.68,0),mesh(new THREE.BoxGeometry(.95,.12,.64),iron,0,.84,0),mesh(new THREE.BoxGeometry(.48,.32,.39),iron,0,1.00,0),mesh(new THREE.BoxGeometry(1.23,.22,.59),iron,0,1.24,0),mesh(new THREE.BoxGeometry(1.23,.055,.59),steel,0,1.377,0));
          const horn=mesh(new THREE.ConeGeometry(.29,.72,12),steel,.91,1.26,0);horn.rotation.z=-Math.PI/2;horn.scale.z=.75;anvil.add(horn,mesh(new THREE.BoxGeometry(.31,.18,.42),iron,-.74,1.21,0));
          const hammer=mesh(new THREE.BoxGeometry(.42,.14,.18),steel,-.26,1.47,.07),handle=mesh(new THREE.CylinderGeometry(.035,.045,.52,8),oak,-.26,1.46,.29);handle.rotation.x=Math.PI/2;anvil.add(hammer,handle);
        }else{const base=mat(0x5c4637);anvil.add(mesh(new THREE.BoxGeometry(1.7,.3,1.4),base,0,.15),mesh(new THREE.BoxGeometry(.8,.8,.7),base,0,.65),mesh(new THREE.BoxGeometry(1.4,.22,.65),metal,0,1.1),mesh(new THREE.ConeGeometry(.35,.8,4),metal,.92,1.1),mesh(new THREE.BoxGeometry(.55,.45,.6),new THREE.MeshStandardMaterial({color:0xffa653,emissive:0xf36c27,emissiveIntensity:2}),-.4,.52,.45));const light=new THREE.PointLight(0xffa352,12,5,2);light.position.set(-.4,.9,.5);anvil.add(light);}scene.add(anvil);if(!moon){actorRoot.attach(smith);serviceRoot.attach(anvil);localGlow(harborAnvil().x,1.3,harborAnvil().z,0xffa352,.65,`service-${n.id}`);}continue;}const npc=new THREE.Group(),npcFallback=character(n.color,n.id==='mentor'?0xb0a391:0x30273c).g;npcFallback.rotation.y=Math.PI;npc.add(npcFallback);npc.position.set(n.x,0,n.z);scene.add(npc);const art=characterForNpc(zone,n.id);if(art)attachCharacter(npc,art,[npcFallback]);const marker=mesh(new THREE.OctahedronGeometry(.2),new THREE.MeshBasicMaterial({color:n.color}),n.x,2.35,n.z);scene.add(marker);if(!moon){actorRoot.attach(npc);actorRoot.attach(marker);}
      }
      if(moon){
      for(const x of [-19.5,19.5]){if(moon&&x>0){scene.add(mesh(new THREE.BoxGeometry(.6,1.4,21),trim,x,.7,-9),mesh(new THREE.BoxGeometry(.6,1.4,12),trim,x,.7,13.5));}else scene.add(mesh(new THREE.BoxGeometry(.6,1.4,39),trim,x,.7,0));}scene.add(mesh(new THREE.BoxGeometry(39,1.4,.6),trim,0,.7,19.5));
      for(const x of [-19.5,19.5])for(let z=-18;z<=18;z+=6){if(moon&&x>0&&Math.abs(z-4)<3)continue;scene.add(mesh(new THREE.BoxGeometry(.85,1.65,.85),trim,x,.82,z),mesh(new THREE.BoxGeometry(1.02,.18,1.02),beam,x,1.66,z));}
      }else{
        const harbor=new THREE.Group();const parts:PropPart[]=[];
        const box=(color:number,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>parts.push({shape:'box',color,x,y,z,sx,sy,sz});
        const cyl=(color:number,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>parts.push({shape:'cylinder',color,x,y,z,sx,sy,sz});
        const oak=0x8c6847,iron=0x45565a,stoneColor=0x92978a;
        // South fence is built from the same dock openings as the walkable domain.
        box(stoneColor,19.65,.16,0,.54,.32,40);box(oak,19.65,.85,0,.14,.13,38);
        for(let z=-18;z<=18;z+=3){cyl(oak,19.65,.62,z,.23,1.05,.23);cyl(iron,19.65,1.12,z,.31,.12,.31);}
        for(const rail of harborSouthRails()){
          box(stoneColor,rail.x,.16,19.65,rail.width,.32,.54);box(oak,rail.x,.85,19.65,rail.width,.13,.14);
          const count=Math.ceil(rail.width/2.6);for(let i=0;i<=count;i++){const x=rail.x-rail.width/2+i*rail.width/count;cyl(oak,x,.62,19.65,.23,1.05,.23);cyl(iron,x,1.12,19.65,.31,.12,.31);}
        }
        // Connected residential courts, benches, planters and a sheltered market nook.
        for(const dock of HARBOR_DOCKS){
          const plankCount=Math.ceil(dock.length/.48),pitch=dock.length/plankCount;for(let i=0;i<plankCount;i++)box(i%3?oak:0x987653,dock.x,-.115,dock.z-dock.length/2+(i+.5)*pitch,dock.width,.19,pitch-.012);
          for(const x of [dock.x-dock.width/2+.24,dock.x+dock.width/2-.24])for(let z=dock.z-dock.length/2+.3;z<dock.z+dock.length/2;z+=2.6){cyl(oak,x,-.13,z,.34,1.32,.34);cyl(iron,x,.55,z,.37,.09,.37);}
          for(const side of [-1,1])box(oak,dock.x+side*(dock.width/2-.15),.53,dock.z,.12,.13,dock.length-.25);
          box(oak,dock.x,.53,dock.z+dock.length/2-.14,dock.width,.13,.13);
          // Keep the full deck clear; cargo sits on the adjacent moored boats.
        }
        staticProps(harbor,parts);scene.add(harbor);
        // Small moored sailing boats, hull from a closed faceted shape, no game physics state.
        for(const [x,z,rot] of [[-15,25,.15],[14,26,-.12]]){
          const boat=new THREE.Group();boat.position.set(x,-.35,z);boat.rotation.y=rot;
          const outline=new THREE.Shape();outline.moveTo(0,-2.5);outline.quadraticCurveTo(1.15,-1.35,1.12,1.5);outline.quadraticCurveTo(.8,2.15,0,2.25);outline.quadraticCurveTo(-.8,2.15,-1.12,1.5);outline.quadraticCurveTo(-1.15,-1.35,0,-2.5);
          const hullGeo=new THREE.ExtrudeGeometry(outline,{depth:.38,bevelEnabled:true,bevelSize:.13,bevelThickness:.14,bevelSegments:1,steps:1,curveSegments:8});hullGeo.rotateX(-Math.PI/2);
          boat.add(mesh(hullGeo,wood),mesh(new THREE.BoxGeometry(1.45,.12,2.2),beam,0,.46,.15),mesh(new THREE.CylinderGeometry(.075,.105,3.9,8),wood,0,2.1,0));
          const sailShape=new THREE.Shape();sailShape.moveTo(.12,.65);sailShape.lineTo(.12,3.65);sailShape.lineTo(1.25,1.25);sailShape.closePath();
          const sail=new THREE.MeshStandardMaterial({color:0xe9d4a0,side:THREE.DoubleSide,roughness:1});boat.add(mesh(new THREE.ShapeGeometry(sailShape),sail,0,.1,0));scene.add(boat);
        }
        for(const [x,z] of [[19.75,-12],[19.75,0],[19.75,12],[-15,19.75],[0,19.75],[15,19.75]]){
          const post=new THREE.Group();post.position.set(x,0,z);post.add(mesh(new THREE.BoxGeometry(.14,1.95,.14),beam,0,.97));lamp(post,0,0,1.95);scene.add(post);localGlow(x,2,z,0xffc68b,.65);
        }
        // Small landscaped groves in the playable city; collision uses the same canonical coordinates.
        // Decorative low vegetation in garden cells, never in paved service approaches.
        const westCells=Array.from({length:6*20},(_,i)=>({x:-31+2*(i%6),z:-19+2*Math.floor(i/6),surface:harborSurface(-31+2*(i%6),-19+2*Math.floor(i/6))}));
        const garden=[...harborTiles(),...westCells].filter(t=>t.surface==='garden').flatMap((t,i)=>Array.from({length:quality==='low'?4:12},(_,j)=>({x:t.x+.85*Math.sin(i*2.39+j*1.7),z:t.z+.85*Math.cos(i*1.83+j*2.3),angle:i+j,scale:.55+(j%5)*.16,palette:(i+j)%3,kind:(j%7===0?'fern':j%4===0?'flower':'grass') as GroundDetail['kind']}))).filter(p=>harborSurface(p.x,p.z)==='garden'&&freePoint(p,zone,.12));
        harborGarden=decorateNature('clearing',garden);
      }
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
      const land=mesh(terrainPlane(BACKDROP_SPAN),new THREE.MeshStandardMaterial({color:palette.ground,map:surface('grass',BACKDROP_SPAN/11),roughness:1}));land.rotation.x=-Math.PI/2;scene.add(land);registerAppearanceGround(land.material as THREE.MeshStandardMaterial);registerReliefGround(land);
      const crystalColors=[0x5599b4,0x7669ba,0x45beb2];
      const crystalGeometry=new THREE.CylinderGeometry(.16,.72,2.2,6);
      const crystalMaterials=crystalColors.map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.22,roughness:.32,metalness:.19}));
      let crystalIndex=0;
      for(const [index,o] of VALLEY_OBSTACLES.entries()){
        if(o.kind!=='rock')continue;
        const group=new THREE.Group();group.position.set(o.x,0,o.z);const i=crystalIndex++;
        crystalMaterials.forEach((material,paletteIndex)=>{const ox=(paletteIndex-1)*.39,h=.72+(i+paletteIndex)%5*.14;
          const facet=mesh(crystalGeometry,material,ox,h*.98,.18*Math.sin(i+paletteIndex));facet.rotation.set(.17*Math.sin(i),i*.6,.23*(paletteIndex-1));facet.scale.set(.64,h,.78);group.add(facet);
        });attachNative(group,index);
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
     }else if(zone==='forest'||isFrontier(zone)){
      for(const child of scene.children)if(!(child instanceof THREE.Light))child.visible=false;
      scene.background=new THREE.Color(SCENERY[zone].sky);scene.fog=new THREE.Fog(SCENERY[zone].sky,SCENERY[zone].fogNear,SCENERY[zone].fogFar);
      const forestGround=mesh(terrainPlane(BACKDROP_SPAN),new THREE.MeshStandardMaterial({color:SCENERY[zone].ground,map:groundMat.map,roughness:1}));forestGround.rotation.x=-Math.PI/2;forestGround.castShadow=false;scene.add(forestGround);registerAppearanceGround(forestGround.material as THREE.MeshStandardMaterial);registerReliefGround(forestGround);

      const ruinMat=mat(zone==='ridge'?0x514b69:zone==='grove'?0x798263:0x637b75),ruinGold=mat(zone==='ridge'?0x8c88bd:0xbaa36b);
      for(const [index,o] of baseObstaclesFor(zone).entries()){const group=new THREE.Group();group.position.set(o.x,0,o.z);if(o.kind==='tower')continue;if(o.kind==='tree'){tree(group,o.x);staticProps(group,treeRoots(.75,Math.round(o.x*57+o.z*173)));group.scale.multiplyScalar(1.15);}else if(o.kind==='rock'){const rock=mesh(new THREE.DodecahedronGeometry(1),stone,0,.5);rock.scale.set(1,.7,.9);group.add(rock,mesh(new THREE.IcosahedronGeometry(.45,1),leaf[1],0,.95,0));staticProps(group,rockDetails(o.radius,Math.round(o.x*57+o.z*173)));}else{const height=o.x===4?2.7:3.5;group.add(mesh(new THREE.BoxGeometry(1.85,.3,1.85),ruinGold,0,.15),mesh(new THREE.CylinderGeometry(.7,.82,height,7),ruinMat,0,height/2+.3),mesh(new THREE.BoxGeometry(1.6,.24,1.6),ruinGold,0,height+.32),mesh(new THREE.OctahedronGeometry(.2),glow,0,height+.66));for(let i=0;i<7;i++){const a=i*2*Math.PI/7;const rune=mesh(new THREE.BoxGeometry(.08,.55,.055),glow,Math.sin(a)*.72,height*.62,Math.cos(a)*.72);rune.rotation.y=a;group.add(rune);}staticProps(group,ruinDetails(height));}attachNative(group,index);}
      if(zone==='ridge'){
        const starTower=new THREE.Group();starTower.position.set(STAR_TOWER_CENTER.x,0,STAR_TOWER_CENTER.z);
        const starWall=new THREE.MeshStandardMaterial({color:0x85819f,map:echoStone('masonry',3,4),roughness:.79});
        const starLight=new THREE.MeshStandardMaterial({color:0xc9d5ff,emissive:0x8473cf,emissiveIntensity:1.55});
        exteriorTower(starTower,starWall,mat(0x47405f),mat(0xb9a477),starLight,0x51436e);scene.add(starTower);
        const gateLabel=nameplate('Башня звёздной печати','Вход','#f7e8ac',4.15);
        gateLabel.position.x=STAR_GATE.x;gateLabel.position.z=STAR_GATE.z;scene.add(gateLabel);
        localGlow(STAR_GATE.x,2.7,STAR_GATE.z-1.1,0xa69bff,.92);
      }
      if(zone==='forest')for(let x=4;x<=10;x+=2)for(let z=-16;z<=-10;z+=2){const tile=mesh(new THREE.BoxGeometry(1.92,.08,1.92),ruinMat,x,.04,z);tile.castShadow=false;scene.add(tile);}
      // Small landmarks mark the newly explorable branches; resource markers remain separate.
      for(const [x,z] of (zone==='forest'?[[-17,-18],[-22,14],[22,-19]]:zone==='grove'?[[0,-13]]:[[16,-19]])){scene.add(mesh(new THREE.BoxGeometry(1.5,.15,1.5),ruinMat,x,.075,z),mesh(new THREE.CylinderGeometry(.3,.4,1.1,6),ruinGold,x,.65,z));}

      distantTrunks.visible=true;distantCrowns.forEach(c=>c.visible=true);motes.visible=true;
    }
    let outdoorContactShadows:THREE.Object3D|undefined;
    if(zone==='clearing'||zone==='forest'||zone==='valley'||isFrontier(zone)){
      scenicPaths(NATURE_ROADS[zone],NATURE_ROAD_BOUNDS,SCENERY[zone].path);
      const patches=getOutdoorObjects(zone).filter(o=>o.kind==='surface');natureGarden=patches.length?decorateNature(zone,meadowDetails(zone,quality).filter(p=>{const m=outdoorSurfaceAt(patches,p);return m===undefined||m===2;})):decorateNature(zone);
      if(graphics.shadows){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');
        if(ctx){const fade=ctx.createRadialGradient(32,32,1,32,32,32);fade.addColorStop(0,'rgba(20,29,17,.42)');fade.addColorStop(.38,'rgba(20,29,17,.28)');fade.addColorStop(1,'rgba(20,29,17,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
          const map=new THREE.CanvasTexture(canvas);textures.push(map);const shadow=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,opacity:.85});
          const contacts=obstaclesFor(zone).filter(o=>(o.kind==='tree'||o.kind==='rock')&&!heightStamps.some(h=>Math.hypot(o.x-h.x,o.z-h.z)<reliefRadius(h)+o.radius*2.3)).map(o=>({x:o.x,y:.017,z:o.z,sx:o.radius*3.4,sy:o.radius*2.8,sz:1,rx:-Math.PI/2}));
          const batch=instances(new THREE.PlaneGeometry(1,1),shadow,contacts);batch.receiveShadow=false;batch.renderOrder=-1;scene.add(batch);outdoorContactShadows=batch;}
      }
      // Second forest belt and low rolling hills, entirely outside playable bounds.
      const horizon=horizonTrees(quality).map(t=>({...clearDistantRoad(zone,t.x,t.z),scale:t.scale}));
      const distantLeaf=new THREE.MeshStandardMaterial({color:zone==='ridge'?0x52667d:zone==='grove'?0x78844b:zone==='valley'?0x567b83:0x496a48,roughness:1});
      const distantGeo=new THREE.IcosahedronGeometry(1,1);
      scene.add(instances(trunkGeo,bark,horizon.map(t=>({x:t.x,y:1.45*t.scale,z:t.z,sx:t.scale,sy:t.scale,sz:t.scale}))));
      scene.add(instances(distantGeo,distantLeaf,horizon.flatMap(t=>[0,1,2].map(j=>({x:t.x+(j-1)*.52*t.scale,y:(3.1+(j===1?.7:0))*t.scale,z:t.z,sx:1.25*t.scale,sy:1.65*t.scale,sz:1.25*t.scale})))));
      const hills=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return {x:Math.cos(a)*68,y:-2,z:Math.sin(a)*68,sx:17,sy:5+3*Math.sin(i*2.1)**2,sz:16,ry:a};});
      scene.add(instances(new THREE.IcosahedronGeometry(1,2),new THREE.MeshStandardMaterial({color:zone==='ridge'?0x666a89:zone==='grove'?0x918556:zone==='valley'?0x667c91:0x617b53,roughness:1}),hills));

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
      if(zone==='forest'||isFrontier(zone))for(const o of obstaclesFor(zone))if(o.kind==='pillar')localGlow(o.x,2.2,o.z,0x83dcf4,.55);
    }
    if(isOutdoorEditorZone(zone)){
      const materials=paintHarborMaterials();textures.push(...Object.values(materials));
      const windowGlow=new THREE.MeshStandardMaterial({color:0xffd18a,emissive:0xd78d43,emissiveIntensity:.55,roughness:.8});eveningMaterials.push(windowGlow);
      const beam=mat(0x584333),lampGold=mat(0xb69b64),flower=mat(0xf5c080);
      const lamp=(parent:THREE.Group,x:number,z:number,y:number)=>{parent.add(mesh(new THREE.BoxGeometry(.12,.48,.12),beam,x,y-.25,z),mesh(new THREE.BoxGeometry(.32,.44,.32),windowGlow,x,y+.10,z),mesh(new THREE.ConeGeometry(.29,.24,4),lampGold,x,y+.43,z));for(const dx of [-.15,.15])for(const dz of [-.15,.15])parent.add(mesh(new THREE.BoxGeometry(.045,.5,.045),beam,x+dx,y+.10,z+dz));};
      const props=editorFactory(windowGlow,materials,flower,beam,lamp);
      createEditorGroup=(o)=>{if(o.kind!=='surface')return props(o);const group=new THREE.Group();const patch=mesh(new THREE.PlaneGeometry(4,4).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:surface(o.variant===0?'paving':o.variant===1?'trail':'grass',1),roughness:1}),0,0,0);patch.castShadow=false;group.add(patch);group.userData.surfaceMesh=patch;registerAppearanceGround(patch.material as THREE.MeshStandardMaterial);editorObjectTransform(group,o);scene.add(group);return group;};
      let layer=0;
      for(const o of getOutdoorObjects(zone).filter(o=>!isNativeOutdoorObject(o))){if(o.kind==='relief')continue;const group=createEditorGroup(o);editorGroups.set(o.id,{group,kind:o.kind,variant:o.variant});if(o.kind==='surface')group.position.y=.055+.0002*layer++;if(o.kind==='cottage')harborOccluders.push(harborOccluder(group));if(o.kind==='lamp')localGlow(o.x,2.1*o.scale,o.z,0xffc68b,.65,o.id);}
    }
    const transitionPoints:Point[]=zone==='clearing'?[FOREST_GATE,CITY_GATE]:zone==='forest'?[FOREST_CITY_GATE,FOREST_EXIT]:zone==='valley'?[VALLEY_EXIT,VALLEY_GROVE_GATE]:zone==='grove'?[FRONTIER_WEST,FRONTIER_EAST]:zone==='ridge'?[FRONTIER_WEST,STAR_GATE]:[];
    const transitionMarkers=transitionPoints.map(p=>{const marker=mesh(new THREE.OctahedronGeometry(.17),new THREE.MeshBasicMaterial({color:0xe9d49b}),p.x,1.35,p.z);marker.castShadow=false;marker.visible=markerNear(position.current,p);scene.add(marker);return {p,marker};});
    if(exterior)for(const model of explorationModels)if(model.crystal)localGlow(model.n.x,1.65,model.n.z,0x83deed,.60);
    // One fixed shadowless light per registered source, never relocated to follow the hero.
    const localLights=exterior?lightSources.map(source=>{const p=localLightProfile(quality,source.strength,0);const light=new THREE.PointLight(source.color,p.intensity,p.range,p.decay);light.position.copy(source.position);scene.add(light);if(source.owner){const group=editorGroups.get(source.owner)?.group;if(group){group.updateMatrixWorld(true);source.offset=group.worldToLocal(source.position.clone());}}return {light,source};}):[];
    const autoTravel=createAutoTravel(zone,position.current);
    const grid=rainGrid(quality),rainCapacity=grid.columns*grid.rows;
    function rainLines(vertices:number,color:number){
      const geometry=new THREE.BufferGeometry(),attribute=new THREE.BufferAttribute(new Float32Array(vertices*3),3).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position',attribute);geometry.setDrawRange(0,0);
      const material=new THREE.LineBasicMaterial({color,transparent:true,opacity:0,depthTest:true,depthWrite:false,toneMapped:false});
      const lines=new THREE.LineSegments(geometry,material);lines.frustumCulled=false;lines.visible=false;if(exterior)scene.add(lines);else{geometry.dispose();material.dispose();}
      return {lines,geometry,attribute,material};
    }
    const rain=rainLines(rainCapacity*2,0xc0e5ff),splashes=rainLines(rainCapacity*8,0xb3ddf2);
    function rainSurface(x:number,z:number){
      if(zone==='city'){if(HARBOR_DOCKS.some(d=>Math.abs(x-d.x)<=d.width/2&&Math.abs(z-d.z)<=d.length/2))return -.02;return x>=-70&&x<=20&&z>=-68&&z<=20?heightAt(x,z):-.48;}
      if(zone==='city2'){
        const a=CITY_APPROACH,land=Math.abs(x)<=20&&Math.abs(z)<=20||Math.abs(x)<=a.landWidth/2&&z<=a.landEdge||Math.abs(x)<=a.bridgeWidth/2&&z>=a.bridgeFar&&z<=a.bridgeNear;
        return land?heightAt(x,z):-.48;
      }
      return heightAt(x,z);
    }
    const reduceMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced=()=>motionRef.current==='reduced'||reduceMedia.matches;
    let lastLighting=-Infinity,lastClockLabel='',lastWeatherLabel='',weather=worldWeather(performance.now()),visual=atmosphereVisual(worldHour(performance.now()),0,0,0);
    let appearance=readAppearance(zone);
    const studioLight=new THREE.PointLight(0xffcf91,0,10,2);studioLight.visible=false;if(exterior)scene.add(studioLight);
    const appearanceTint=new THREE.Color();
    const weatherSky=new THREE.Color(0x899aa9),skyColor=new THREE.Color();
    function updateDaylight(now:number){
      if(!exterior||now-lastLighting<120)return;lastLighting=now;
      const hour=worldHour(now),d=daylightAt(hour,exterior.sky);weather=worldWeather(now);
      const w=weatherLighting(weather,exterior.fogNear,exterior.fogFar);
      visual=atmosphereVisual(hour,weather.cloud,weather.rain,weather.fog);windStrength.value=visual.wind;
      appearanceTint.set(appearance.groundTint);
      for(const [m,base] of appearanceGrounds){m.color.copy(base.color).multiply(appearanceTint).multiplyScalar(1-base.wetTint*visual.wetness);const surface=appearanceSurface(base.roughness,base.metalness,visual.wetness,base.wetResponse,appearance);m.roughness=surface.roughness;m.metalness=surface.metalness;}
      renderer.toneMappingExposure=1.04*appearance.exposure;
      studioLight.visible=appearance.pointEnabled;studioLight.color.set(appearance.pointColor);studioLight.intensity=appearance.pointPower;studioLight.distance=appearance.pointRange;studioLight.position.set(appearance.pointX,heightAt(appearance.pointX,appearance.pointZ)+appearance.pointHeight,appearance.pointZ);
      skyColor.setHex(d.sky).lerp(weatherSky,w.skyBlend*(.45+.55*d.spriteTint));
      // Preserve a dark night even in heavy fog/cloud.
      if(d.spriteTint<.85)skyColor.multiplyScalar(1-w.skyBlend*(1-d.spriteTint));
      skyColor.multiply(appearanceTint.set(appearance.skyTint));(scene.background as THREE.Color).copy(skyColor);if(scene.fog instanceof THREE.Fog){scene.fog.color.copy(skyColor);const fog=appearanceFog(w.fogNear,w.fogFar,appearance.fogScale,camera.far);scene.fog.near=fog.near;scene.fog.far=fog.far;}
      hemisphere.color.setHex(d.hemi);hemisphere.groundColor.setHex(d.ground);hemisphere.intensity=d.hemiIntensity*w.hemiScale*appearance.fillScale;
      sun.color.setHex(d.sunColor).multiply(appearanceTint.set(appearance.sunTint));sun.intensity=d.sunIntensity*w.sunScale*appearance.sunScale;sun.position.set(d.sunX,d.sunY,d.sunZ);
      for(const m of eveningMaterials)m.emissiveIntensity=d.windowEmission;
      const tint=d.spriteTint*w.spriteScale;
      for(const m of actorMaterials)m.color.setRGB(tint,tint,Math.min(1,tint+.07));
      for(const {light,source} of localLights)light.intensity=localLightProfile(quality,source.strength,d.lampIntensity).intensity*appearance.lampScale;
      for(const water of waterMaterials)water.roughness=w.waterRoughness;
      const label=clockLabel(hour);if(label!==lastClockLabel){lastClockLabel=label;setTimeLabel(label);}
      const labelWeather=WEATHER_LABELS[weather.kind];if(labelWeather!==lastWeatherLabel){lastWeatherLabel=labelWeather;setWeatherLabel(labelWeather);}
    }
    function updateWeatherArt(now:number){
      if(!exterior)return;
      const calm=reduced(),offset=waterOffset(now,calm);
      for(const water of waterMaterials){water.map?.offset.set(offset.x,offset.y);water.bumpMap?.offset.set(-offset.x*.7,offset.y*.6);}
      const intensity=weather.rain;
      rain.lines.visible=intensity>.001&&!editingRef.current;splashes.lines.visible=rain.lines.visible&&!calm;
      if(!rain.lines.visible)return;
      const {drops,hits}=writeRainVertices(grid,position.current,now,intensity,calm,rainSurface,rain.attribute,splashes.attribute);
      rain.geometry.setDrawRange(0,drops);splashes.geometry.setDrawRange(0,hits);rain.attribute.needsUpdate=true;splashes.attribute.needsUpdate=true;
      rain.material.opacity=(calm?.22:.48)*intensity;splashes.material.opacity=.27*intensity;
    }
    const player=new THREE.Group();player.position.set(position.current.x,heightAt(position.current.x,position.current.z),position.current.z);scene.add(player);const heroArt=attachCharacter(player,'summoner',[]);let heroFlip=false;
    function sprite(id:BeastId){const texture=beastTexture(id,loadingManager);textures.push(texture);const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});actorMaterials.push(material);const model=new THREE.Sprite(material);model.center.set(.5,.10);const layout=worldBeastLayout(id);model.scale.set(layout.width,layout.height,1);model.position.y=.12;return model;}
    const creatures=encountersFor(zone).map(e=>{const group=new THREE.Group(),model=sprite(e.id),color=new THREE.Color(e.color).getHex();group.position.set(e.x,heightAt(e.x,e.z),e.z);group.add(model);const layout=worldBeastLayout(e.id);const gem=mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color}),0,layout.gemY);group.add(gem,nameplate(e.name,`Ур. ${e.level} · ${temperamentName(e.id)}`,rarityColor(BEASTS[e.id].rarity),layout.labelY,`beast:${e.id}`));scene.add(group);group.visible=isSpawned(respawnRef.current,e.id,Date.now(),zone);return {e,group,model,gem,layout,patrol:startPatrol(e),alive:group.visible};});
    const noctylModel=explorationModels.find(m=>isRoamingTrial(m.n.id));
    const liveCreatures=():LiveEncounter[]=>{const now=Date.now();const live:LiveEncounter[]=creatures.filter(c=>c.alive&&isSpawned(respawnRef.current,c.e.id,now,zone)).map(c=>({...c.e,...c.patrol.point}));
      if(noctylModel?.group.visible&&isRoamingTrial(noctylModel.n.id)&&(noctylModel.n.id===STAR_BOSS_ID?starBossRespawnRemaining:noctylRespawnRemaining)(respawnRef.current,now)===0)live.push({id:noctylModel.n.id===STAR_BOSS_ID?'aether':'glintnewt',name:noctylModel.n.name,level:noctylModel.n.id===STAR_BOSS_ID?35:25,color:'#d9c1ff',trial:noctylModel.n.id,x:noctylModel.group.position.x,z:noctylModel.group.position.z});
      return live;};
    interactionRef.current=()=>{if(sceneReady&&!contextLost&&!pauseRef.current&&!editingRef.current)callbacks.current.onInteract(liveCreatures());};
    const petGroup=new THREE.Group();let heading:Point=DEFAULT_COMPANION_HEADING;let trailDistance=companionDistance(worldBeastLayout(companionRef.current,true).width);let petPosition=companionTarget(position.current,zone,heading,trailDistance);let petMotion={point:petPosition,velocity:{x:0,z:0},blockedSeconds:0};petGroup.position.set(petPosition.x,heightAt(petPosition.x,petPosition.z),petPosition.z);const pet=sprite(companionRef.current);const initialPetLayout=worldBeastLayout(companionRef.current,true);pet.scale.set(initialPetLayout.width,initialPetLayout.height,1);petGroup.add(pet);scene.add(petGroup);
    let lastPet=companionRef.current;
    const keys=new Set<string>(),valid=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE']);
    const down=(ev:KeyboardEvent)=>{if(!sceneReady||contextLost||pauseRef.current||editingRef.current||!valid.has(ev.code)||ev.ctrlKey||ev.metaKey||ev.altKey||ev.target instanceof HTMLElement&&(ev.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(ev.target.tagName)))return;ev.preventDefault();if(ev.code==='KeyE'){if(!ev.repeat)interactionRef.current?.();return;}keys.add(ev.code);};
    const up=(ev:KeyboardEvent)=>{keys.delete(ev.code);};const clear=()=>keys.clear();window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
    let previousWidth=0,previousHeight=0;
    function resize(){if(disposed||contextLost||!el)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);if(w===previousWidth&&h===previousHeight)return;previousWidth=w;previousHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const target=new THREE.Vector3(position.current.x,heightAt(position.current.x,position.current.z),position.current.z),offset=new THREE.Vector3(0,11.6,14.9);camera.position.copy(target).add(offset);camera.lookAt(target.x,target.y,target.z-1.8);
    // Editor uses the actual Three.js scene, not a second approximate map.
    if((zone==='city'||isOutdoorEditorZone(zone))&&createEditorGroup){
      const factory=createEditorGroup,raycaster=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),editorTarget=new THREE.Vector3(),outline=new THREE.Box3Helper(new THREE.Box3(),0xf3cb79);
      outline.visible=false;outline.renderOrder=50;(outline.material as THREE.Material).depthTest=false;scene.add(outline);
      const collisionRing=new THREE.Mesh(new THREE.RingGeometry(.96,1.04,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xf3cb79,transparent:true,opacity:.8,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));collisionRing.visible=false;collisionRing.renderOrder=49;scene.add(collisionRing);
      const collisionGeometry=new THREE.BufferGeometry();collisionGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(MAX_COLLISION_PARTS*48*2*3),3));collisionGeometry.setDrawRange(0,0);
      const collisionOutline=new THREE.LineSegments(collisionGeometry,new THREE.LineBasicMaterial({color:0xf3cb79,depthTest:false,depthWrite:false,transparent:true,opacity:.95}));collisionOutline.visible=false;collisionOutline.frustumCulled=false;collisionOutline.renderOrder=49;scene.add(collisionOutline);
      const brushGeometry=new THREE.BufferGeometry();brushGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(64*3),3));
      const brushOutline=new THREE.LineLoop(brushGeometry,new THREE.LineBasicMaterial({color:0xf9dc93,depthTest:false,depthWrite:false,transparent:true,opacity:.9}));brushOutline.visible=false;brushOutline.frustumCulled=false;brushOutline.renderOrder=51;scene.add(brushOutline);
      let distance=31,azimuth=0,elevation=Math.atan2(.78,.63),selectedId:string|null=null,previewObjects:readonly EditorObject[]=[];
      const orient=()=>{camera.position.copy(editorTarget).add(new THREE.Vector3(Math.sin(azimuth)*Math.cos(elevation)*distance,Math.sin(elevation)*distance,Math.cos(azimuth)*Math.cos(elevation)*distance));camera.lookAt(editorTarget);camera.updateMatrixWorld(true);};
      const rayAt=(x:number,y:number)=>{const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),camera);};
      const groundHit=(flat=false)=>{if(!flat&&reliefGround){const hit=raycaster.intersectObject(reliefGround,false)[0];if(hit)return hit.point;}return raycaster.ray.intersectPlane(plane,new THREE.Vector3());};
      const selectOutline=()=>{collisionOutline.visible=false;if(!editingRef.current){outline.visible=false;collisionRing.visible=false;return;}const terrain=previewObjects.find(o=>o.id===selectedId&&isTerrainObject(o));if(terrain){const b=terrainBounds(terrain);const h=terrain.kind==='relief'?reliefAmplitude(terrain):0;outline.box.min.set(b.left,Math.min(0,h)+.045,b.north);outline.box.max.set(b.right,Math.max(0,h)+.085,b.south);outline.visible=true;outline.updateMatrixWorld(true);collisionRing.visible=false;return;}const group=selectedId?editorGroups.get(selectedId)?.group:undefined;outline.visible=!!group?.visible;collisionRing.visible=outline.visible&&!['road','npc'].includes(previewObjects.find(o=>o.id===selectedId)?.kind??'');if(group?.visible){outline.box.makeEmpty();group.updateWorldMatrix(true,true);group.traverseVisible(node=>{if(node instanceof THREE.Mesh||node instanceof THREE.Sprite)outline.box.union(new THREE.Box3().setFromObject(node));});if(outline.box.isEmpty())outline.box.setFromObject(group);outline.updateMatrixWorld(true);const object=previewObjects.find(o=>o.id===selectedId);if(object){const collider=isOutdoorEditorZone(zone)?outdoorObjectObstacle(baseObstaclesFor(zone),object):editorObstacle(object);if(collider.parts){collisionRing.visible=false;const attr=collisionGeometry.attributes.position;let count=0;for(const part of collider.parts){const points=partOutline(part);for(let i=0;i<points.length;i++){for(const p of [points[i],points[(i+1)%points.length]])attr.setXYZ(count++,p.x,heightAt(p.x,p.z)+.08,p.z);}}attr.needsUpdate=true;collisionGeometry.setDrawRange(0,count);collisionOutline.visible=count>0;}else{const r=collider.radius;collisionRing.position.set(object.x,heightAt(object.x,object.z)+.06,object.z);collisionRing.scale.set(r,1,r);}}}};
      refreshEditorOutline=selectOutline;
      const bridge:HarborEditorBridge={
        appearance(settings){if(disposed)return;appearance=settings;lastLighting=-Infinity;updateDaylight(performance.now());},
        active(value){if(disposed)return;editingRef.current=value;keys.clear();if(harborGarden)harborGarden.visible=!value;if(natureGarden)natureGarden.visible=!value;if(outdoorContactShadows)outdoorContactShadows.visible=!value;outline.visible=false;collisionRing.visible=false;collisionOutline.visible=false;brushOutline.visible=false;if(value){for(const plate of actorLabels.keys())plate.visible=true;editorTarget.set(position.current.x,heightAt(position.current.x,position.current.z),position.current.z);distance=31;azimuth=0;elevation=Math.atan2(.78,.63);for(const o of harborOccluders){o.alpha=1;for(const m of o.materials){m.opacity=1;m.transparent=false;m.depthWrite=true;m.needsUpdate=true;}}orient();}},
        sync(objects,selected){if(disposed)return;previewObjects=objects;if(supportsRelief(zone)){const stamps=reliefObjects(objects),signature=JSON.stringify(stamps);if(signature!==reliefKey){heightStamps=stamps;reliefKey=signature;for(const p of reliefPlanes)deformPlane(p);player.position.y=heightAt(player.position.x,player.position.z);petGroup.position.y=heightAt(petGroup.position.x,petGroup.position.z);for(const c of creatures)c.group.position.y=heightAt(c.group.position.x,c.group.position.z);}}const key=terrainSignature(objects);if(key!==groundKey){groundKey=key;groundDraft=objects;}const ids=new Set(objects.map(o=>o.id));for(const [id,entry] of editorGroups)entry.group.visible=ids.has(id);
          let layer=0;for(const o of objects){if(o.kind==='relief'||zone==='city'&&isTerrainObject(o))continue;let entry=editorGroups.get(o.id);if(o.kind==='service'&&entry){if(serviceVisuals.get(o.id)?.variant!==o.variant)selectServiceVisual(o.id,o.variant);entry.variant=o.variant;}if(!entry||entry.kind!==o.kind||entry.variant!==o.variant){if(isProtectedEditorObject(o))continue;if(entry)entry.group.visible=false;entry={group:factory(o),kind:o.kind,variant:o.variant};editorGroups.set(o.id,entry);}entry.group.visible=true;editorObjectTransform(entry.group,o);if(o.kind==='surface')entry.group.position.y=.055+.0002*layer++;}for(const {light,source} of localLights){if(!source.owner||!source.offset)continue;const group=editorGroups.get(source.owner)?.group;light.visible=!!group?.visible;if(group?.visible)light.position.copy(group.localToWorld(source.offset.clone()));}selectedId=selected;lastLighting=-Infinity;selectOutline();},
        pick(x,y,terrainMode=false){rayAt(x,y);if(terrainMode){const p=groundHit();return p?(zone==='city'?terrainHit(previewObjects,{x:p.x,z:p.z}):reliefHit(previewObjects,{x:p.x,z:p.z})??outdoorTerrainHit(previewObjects,{x:p.x,z:p.z})):null;}const candidates=[...editorGroups.entries()].filter(([,e])=>e.group.visible&&e.kind!=='surface');const roots=candidates.map(([,e])=>e.group);const hit=raycaster.intersectObjects(roots,true).find(h=>{let node:THREE.Object3D|null=h.object;while(node){if(!node.visible)return false;node=node.parent;}return true;});if(!hit)return null;let obj:THREE.Object3D|null=hit.object;while(obj){const root=obj;const item=candidates.find(([,e])=>e.group===root);if(item)return item[0];obj=obj.parent;}return null;},
        ground(x,y,flat=false){rayAt(x,y);const p=groundHit(flat);return p?{x:p.x,z:p.z}:null;},
        brushCursor(p,radius,square){if(disposed)return;brushOutline.visible=!!p;if(!p)return;const v=brushGeometry.attributes.position;for(let i=0;i<64;i++){const a=i/64*Math.PI*2,c=Math.cos(a),s=Math.sin(a),factor=square?1/Math.max(Math.abs(c),Math.abs(s)):1,x=p.x+c*radius*factor,z=p.z+s*radius*factor;v.setXYZ(i,x,heightAt(x,z)+.07,z);}v.needsUpdate=true;},
        pan(dx,dy){const scale=distance*.85/Math.max(1,renderer.domElement.clientHeight);editorTarget.x=THREE.MathUtils.clamp(editorTarget.x+(-dx*Math.cos(azimuth)-dy*Math.sin(azimuth)*1.35)*scale,-40,30);editorTarget.z=THREE.MathUtils.clamp(editorTarget.z+(dx*Math.sin(azimuth)-dy*Math.cos(azimuth)*1.35)*scale,-29,36);orient();},
        orbit(dx,dy){azimuth-=dx*.008;elevation=THREE.MathUtils.clamp(elevation+dy*.006,.35,1.48);orient();},
        resetCamera(){azimuth=0;elevation=Math.atan2(.78,.63);distance=31;orient();},
        zoom(delta){distance=THREE.MathUtils.clamp(distance*Math.exp(delta*.001),10,78);orient();},
        focus(p){editorTarget.set(p.x,heightAt(p.x,p.z),p.z);orient();},
        modelError(objects){for(const o of objects){if(o.kind!=='model'&&!(o.kind==='service'&&o.variant))continue;const state=o.kind==='service'?serviceVisuals.get(o.id)?.models.get(o.variant)?.userData.modelState:editorGroups.get(o.id)?.group.userData.modelState;if(state!=='ready')return state==='error'?'Модель GLB не загрузилась. Проверь файл или удали объект.':'Подожди загрузку модели GLB.';}return null;},
      };
      bridgeRef.current=bridge;
    }
    let cinematicZoom=1;let last=performance.now(),frame=0,lastReport=0;let renderDeadline=-Infinity,diagnosticStart=last,drawn=0;let previousLimit=diagnosticRef.current.frameLimit;let lastPoint:Point|null=null,lastLive:LiveEncounter[]=[];
    const lost=(event:Event)=>{event.preventDefault();if(disposed)return;contextLost=true;keys.clear();setError('Графический контекст потерян. Ожидаем восстановления; если оно не произойдёт, обнови страницу.');};
    const restored=()=>{if(disposed)return;contextLost=false;keys.clear();last=performance.now();renderDeadline=-Infinity;diagnosticStart=last;drawn=0;previousWidth=0;previousHeight=0;resize();setError('');};
    renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
    readiness.sceneBuilt();
    const loop=(now:number)=>{if(disposed||autoTravel.committed)return;if(document.hidden){last=now;keys.clear();renderDeadline=-Infinity;diagnosticStart=now;drawn=0;frame=requestAnimationFrame(loop);return;}if(contextLost){last=now;frame=requestAnimationFrame(loop);return;}const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
      if(!sceneReady){keys.clear();if(!readiness.canRender()){frame=requestAnimationFrame(loop);return;}
        try{updateDaylight(now);updateActorLabels(position.current);updateWeatherArt(now);renderer.render(scene,camera);readiness.frameRendered();sceneReady=true;setLoading(false);}catch(e){console.error('[World] initial render',e);setError('Не удалось отрисовать локацию. Обнови страницу.');return;}
        frame=requestAnimationFrame(loop);return;
      }
      if(!pauseRef.current||editingRef.current)for(const root of importedRoots)tickImportedModel(root,dt);
      if(editingRef.current){keys.clear();updateDaylight(now);updateWeatherArt(now);if(groundDraft&&harborGroundMap&&now-groundLast>100){paintHarborGround(groundDraft,harborGroundMap.image as HTMLCanvasElement);harborGroundMap.needsUpdate=true;groundDraft=undefined;groundLast=now;}renderer.render(scene,camera);frame=requestAnimationFrame(loop);return;}
      if(pauseRef.current)keys.clear();const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));const dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));const old=position.current;const next=movePlayer(old,dx,dz,dt,HERO_RUN_SPEED,zone);position.current=next;if(autoTravel.step(old,next,pauseRef.current,callbacks.current.onAutoTravel)){keys.clear();return;}player.position.set(next.x,heightAt(next.x,next.z),next.z);const moving=Math.hypot(next.x-old.x,next.z-old.z)>.0001;const motion=characterMotion(now,moving,next.x-old.x,heroFlip,pauseRef.current);heroFlip=motion.flip;heroArt.texture.repeat.x=heroFlip?-1:1;heroArt.texture.offset.x=heroFlip?1:0;heroArt.model.position.y=.025+(reduced()?0:motion.bob);target.lerp(player.position,1-Math.exp(-dt*8));const zoomGoal=cinematicRef.current?.84:1;cinematicZoom=reduced()?zoomGoal:THREE.MathUtils.lerp(cinematicZoom,zoomGoal,1-Math.exp(-dt*2.6));camera.position.copy(target).addScaledVector(offset,cinematicZoom);camera.lookAt(target.x,target.y,target.z-1.8);
      if(harborOccluders.length)updateHarborOcclusion(harborOccluders,camera.position,new THREE.Vector3(next.x,1.25,next.z),reduced()?1:dt);
      const currentPet=companionRef.current;
      if(lastPet!==currentPet){const oldTexture=pet.material.map;const nextTexture=beastTexture(currentPet);textures.push(nextTexture);pet.material.map=nextTexture;pet.material.needsUpdate=true;if(oldTexture){oldTexture.dispose();const idx=textures.indexOf(oldTexture);if(idx>=0)textures.splice(idx,1);}const layout=worldBeastLayout(currentPet,true);pet.scale.set(layout.width,layout.height,1);trailDistance=companionDistance(layout.width);lastPet=currentPet;}
      const worldEngines=engineLifecycle.current;heading=companionHeading(heading,old,next);const previousPet=petPosition;if(!pauseRef.current){petMotion=smoothCompanionStep(petMotion,next,dt,zone,heading,trailDistance,worldEngines);petPosition=petMotion.point;}else petMotion={point:petPosition,velocity:{x:0,z:0},blockedSeconds:0};petGroup.position.set(petPosition.x,heightAt(petPosition.x,petPosition.z),petPosition.z);const petMoving=Math.hypot(petPosition.x-previousPet.x,petPosition.z-previousPet.z)>.002;pet.position.y=.12+(reduced()?0:Math.sin(now*(petMoving?.014:.004))*(petMoving?.075:.022));if(Math.abs(petPosition.x-previousPet.x)>.005&&pet.material.map){const flip=petPosition.x>previousPet.x;pet.material.map.repeat.x=flip?-1:1;pet.material.map.offset.x=flip?1:0;}
      const wallNow=Date.now();for(const c of creatures){const active=isSpawned(respawnRef.current,c.e.id,wallNow,zone);const previous=active&&!c.alive?c.e:c.patrol.point;updatePatrolActor(c,c.e,active,pauseRef.current,p=>behaviorStep(p,c.e,zone,next,dt));c.group.visible=c.alive;if(!c.alive)continue;c.group.position.set(c.patrol.point.x,heightAt(c.patrol.point.x,c.patrol.point.z),c.patrol.point.z);if(Math.abs(c.patrol.point.x-previous.x)>.005&&c.model.material.map){const flip=c.patrol.point.x>previous.x;c.model.material.map.repeat.x=flip?-1:1;c.model.material.map.offset.x=flip?1:0;}}

      for(const c of creatures){if(!c.alive)continue;c.model.position.y=.12+(reduced()?0:Math.sin(now*(c.patrol.goal?.009:.003)+c.e.x)*(c.patrol.goal?.07:.025));c.gem.rotation.y=reduced()?0:now*.0015;c.gem.position.y=c.layout.gemY+(reduced()?0:Math.sin(now*.003)*.12);}
      for(const model of explorationModels){
        model.group.visible=!('kind' in model.n)||explorationLootAvailable(model.n,explorationRef.current,respawnRef.current,wallNow);
        if(model.crystal)model.crystal.color.setHex(explorationRef.current?.waypoints.some(id=>id===model.n.id)?0x83deed:0x71818c);
        if(isRoamingTrial(model.n.id)){
          const data=model.group.userData as {noctyl:THREE.Sprite;patrol:Patrol;alive:boolean};
          const previous=model.group.visible&&!data.alive?model.n:data.patrol.point;
          updatePatrolActor(data,model.n,model.group.visible,pauseRef.current,p=>patrolStep(p,model.n,zone,dt,rand));
          if(data.alive){
            model.group.position.set(data.patrol.point.x,heightAt(data.patrol.point.x,data.patrol.point.z),data.patrol.point.z);
            if(Math.abs(data.patrol.point.x-previous.x)>.005&&data.noctyl.material.map){const flip=data.patrol.point.x>previous.x;data.noctyl.material.map.repeat.x=flip?-1:1;data.noctyl.material.map.offset.x=flip?1:0;}
          }
        }
      }
      if(now-lastReport>100){lastReport=now;const live=liveCreatures();if(!lastPoint||Math.hypot(next.x-lastPoint.x,next.z-lastPoint.z)>.001||live.length!==lastLive.length||live.some((e,i)=>e.id!==lastLive[i].id||Math.hypot(e.x-lastLive[i].x,e.z-lastLive[i].z)>.001)){lastPoint={...next};lastLive=live;callbacks.current.onMove(next,live);}}
      for(const node of resourceModels){node.group.visible=!gatheredRef.current.includes(node.r.id);node.gem.visible=node.group.visible&&markerNear(next,node.r);node.gem.rotation.y=reduced()?0:now*.002;node.gem.position.y=1.2+(reduced()?0:Math.sin(now*.004)*.1);}
      for(const {p,marker} of transitionMarkers){marker.visible=markerNear(next,p);marker.position.y=1.35+(reduced()?0:Math.sin(now*.003)*.08);}
      motes.position.y=reduced()?0:Math.sin(now*.001)*.22;moteMat.opacity=reduced()?.48:.48+.16*Math.sin(now*.0015);smithMarker.rotation.y=reduced()?0:now*.002;smithMarker.position.y=2.25+(reduced()?0:Math.sin(now*.004)*.1);updateDaylight(now);const config=diagnosticRef.current;if(config.frameLimit!==previousLimit){previousLimit=config.frameLimit;renderDeadline=-Infinity;}const pacing=renderDue(now,renderDeadline,config.frameLimit);renderDeadline=pacing.deadline;if(pacing.draw){windTime.value=reduced()?0:now*.001;updateActorLabels(next);updateWeatherArt(now);renderer.render(scene,camera);drawn++;}if(now-diagnosticStart>=1000){if(config.showDiagnostics&&diagnosticHost.current){const {render,memory}=renderer.info;diagnosticHost.current.textContent=`${measuredFps(drawn,now-diagnosticStart)} FPS · вызовы ${render.calls} · треуг. ${render.triangles} · геом. ${memory.geometries} · текст. ${memory.textures}`;}diagnosticStart=now;drawn=0;}soundRef.current?.({zone,point:next,distance:Math.hypot(next.x-old.x,next.z-old.z),hour:worldHour(now),rain:exterior?weather.rain:0,cloud:exterior?weather.cloud:0,paused:pauseRef.current});frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
    return ()=>{disposed=true;interactionRef.current=null;cancelAnimationFrame(frame);engineLifecycle.close();bridgeRef.current=null;readiness.close();clearTimeout(engineTimeout);observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);for(const root of importedRoots){root.removeFromParent();disposeImportedModel(root);}const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();scene.traverse(o=>{if(Array.isArray(o.userData.backdropTextures))for(const t of o.userData.backdropTextures)if(t instanceof THREE.Texture)t.dispose();if(o instanceof THREE.Sprite)materials.add(o.material);if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line){if(o instanceof THREE.InstancedMesh)o.dispose();geometries.add(o.geometry);const m=o.material;for(const item of Array.isArray(m)?m:[m])materials.add(item);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
    }
    let cancelled=false,second=0,cleanup:(()=>void)|undefined;
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>{if(!cancelled){try{cleanup=buildScene();}catch(e){console.error('[World] scene setup',e);setError('Не удалось подготовить локацию. Попробуй загрузить её заново.');}}});});
    return ()=>{cancelled=true;cancelAnimationFrame(first);cancelAnimationFrame(second);cleanup?.();};
  },[position,zone,interactionRef,quality,sceneRevision]);
  useEffect(()=>{
    if(!loading)return;
    const block=(e:KeyboardEvent)=>{if(error&&(e.key==='Tab'||e.target instanceof HTMLElement&&e.target.closest('.location-loading')))return;e.preventDefault();e.stopImmediatePropagation();};
    document.addEventListener('keydown',block,true);return()=>document.removeEventListener('keydown',block,true);
  },[loading,error]);
  return <div className="world-canvas" ref={host}>{(onOpenWorldBuilder||canEdit)&&!loading&&!paused&&!error&&!editorSession&&!towerEditing&&!hubOpen&&createPortal(<button className="level-editor-launch" onClick={openHub}>F8 · Мастерская мира</button>,document.body)}{hubOpen&&createPortal(<EditorHub campaign={locationLoadingTitle(zone)} canEdit={canEdit} onCampaign={()=>{closeHub();openEditor();}} onBuilder={onOpenWorldBuilder?()=>{closeHub();onOpenWorldBuilder();}:undefined} onClose={closeHub}/>,document.body)}{towerEditing&&createPortal(<TowerFloorEditor zone={zone} player={position.current} onApply={applyTowerRooms} onClose={closeEditor}/>,document.body)}{editorSession&&createPortal(<HarborEditor zone={zone} spawn={position.current} initial={editorSession.initial} bridge={editorSession.bridge} onApply={applyEditor} onClose={closeEditor}/>,document.body)}{loading&&createPortal(<div className="location-loading" role="status" aria-live="polite" aria-busy={!error}><div className="location-loading-content"><span className="location-loading-mark">✦</span><div className="location-loading-brand">Хроники призывателя</div><h2>{locationLoadingTitle(zone)}</h2>{!error&&<div className="location-loading-track"><i/></div>}<p>{error||loadingStage}</p>{error&&<button className="primary" onClick={()=>window.location.reload()}>Повторить загрузку</button>}<small>Твой спутник отправится в путь вместе с тобой.</small></div></div>,document.body)}{showDiagnostics&&!error&&<div className="world-diagnostics panel" ref={diagnosticHost} aria-label="Диагностика отрисовки">Измерение FPS…</div>}{error&&<div className="webgl-error" role="alert">{error}</div>}{isExterior(zone)&&!error&&<div className="world-clock panel"><span>{timeLabel}</span><button type="button" className="subtle" disabled={paused} onClick={advanceDay} title="Перейти к следующей фазе суток (только визуально)" aria-label="Сменить время суток">☀ / ☾</button><button type="button" className="subtle weather-control" disabled={paused} onClick={advanceWeather} title="Перейти к следующей погоде (только визуально)" aria-label="Сменить погоду">{weatherLabel} ↻</button></div>}</div>;
}
