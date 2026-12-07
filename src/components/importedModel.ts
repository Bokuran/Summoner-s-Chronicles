import * as THREE from 'three';
import type {ModelAsset} from '../game/modelCatalog.ts';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const mixers=new WeakMap<THREE.Object3D,{mixer:THREE.AnimationMixer;model:THREE.Object3D}>();
export function tickImportedModel(root:THREE.Object3D,dt:number){
 const active=mixers.get(root);if(!active)return;
 for(let node:THREE.Object3D|null=root;node;node=node.parent)if(!node.visible)return;
 try{active.mixer.update(dt);}catch(e){active.mixer.stopAllAction();active.mixer.uncacheRoot(active.model);mixers.delete(root);console.warn('[GLB] animation disabled',e);}
}
// Each imported instance owns its parsed resources; scene disposal also handles late loads.
export function disposeImportedModel(root:THREE.Object3D){
 const active=mixers.get(root);if(active){active.mixer.stopAllAction();active.mixer.uncacheRoot(active.model);mixers.delete(root);}
 const skeletons=new Set<THREE.Skeleton>();
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(o=>{if(o instanceof THREE.SkinnedMesh)skeletons.add(o.skeleton);if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 for(const m of materials){for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);m.dispose();}
 skeletons.forEach(s=>s.dispose());geometries.forEach(g=>g.dispose());textures.forEach(t=>{t.dispose();if(typeof ImageBitmap!=='undefined'&&t.image instanceof ImageBitmap)t.image.close();});
}
export function loadImportedModel(group:THREE.Group,asset:ModelAsset,manager:THREE.LoadingManager,isDisposed:()=>boolean,onReady:()=>void){
 group.userData.modelState='loading';
 const placeholder=new THREE.Mesh(new THREE.BoxGeometry(asset.radius*Math.SQRT2,1.5,asset.radius*Math.SQRT2),new THREE.MeshStandardMaterial({color:0xbba56b,wireframe:true}));placeholder.position.y=.75;group.add(placeholder);
 const fail=(e:unknown)=>{if(isDisposed())return;group.userData.modelState='error';placeholder.material.color.setHex(0xf04e91);console.error('[GLB]',asset.name,e);};
 const loader=new GLTFLoader(manager);
 loader.load(`${import.meta.env.BASE_URL}${asset.file}`,gltf=>{
  const model=gltf.scene;
  if(isDisposed()){disposeImportedModel(model);return;}
  try{
   const remove:THREE.Object3D[]=[];let meshes=0;
   model.traverse(o=>{if(o instanceof THREE.Light||o instanceof THREE.Camera)remove.push(o);if(o instanceof THREE.Mesh){meshes++;o.castShadow=true;o.receiveShadow=true;}});remove.forEach(o=>o.removeFromParent());
   model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model,true),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const radius=Math.hypot(size.x,size.z)/2;
   if(!meshes||box.isEmpty()||![radius,size.y,center.x,center.y,center.z].every(Number.isFinite)||radius<1e-6||size.y/radius>50)throw Error('Недопустимые размеры или пустая модель.');
   // Preserve the model's internal transforms. The parent wrapper centers the footprint and puts its base on the ground.
   const pivot=new THREE.Group(),anchor=new THREE.Group(),factor=asset.radius/radius;anchor.position.set(-center.x,-box.min.y,-center.z);anchor.add(model);pivot.scale.setScalar(factor);pivot.add(anchor);
   const clips=gltf.animations.filter(c=>Number.isFinite(c.duration)&&c.duration>0);
   if(clips.length){const mixer=new THREE.AnimationMixer(model);mixer.clipAction(clips[0]).play();mixers.set(group,{mixer,model});group.userData.animationName=clips[0].name||'Animation 1';}
   group.userData.clipCount=clips.length;
   group.remove(placeholder);placeholder.geometry.dispose();placeholder.material.dispose();group.add(pivot);group.userData.modelState='ready';group.updateMatrixWorld(true);
  }catch(e){disposeImportedModel(model);fail(e);return;}
  onReady();
 },undefined,fail);
}
