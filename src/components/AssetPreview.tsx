import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import type {ModelAsset} from '../game/modelCatalog.ts';
import {disposeImportedModel,loadImportedModel,tickImportedModel} from './importedModel.ts';

// A single live preview for the selected catalog entry, never one WebGL context per tile.
export default function AssetPreview({asset}:{asset:ModelAsset}){
 const host=useRef<HTMLDivElement>(null),[status,setStatus]=useState('Загрузка…');
 useEffect(()=>{
  const el=host.current;if(!el)return;let closed=false,frame=0,last=0;setStatus('Загрузка…');
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{setStatus('WebGL недоступен');return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setSize(180,126,false);renderer.setClearColor(0x19262d);renderer.domElement.style.width='100%';renderer.domElement.style.height='126px';el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,180/126,.01,1000),root=new THREE.Group();scene.add(root,new THREE.HemisphereLight(0xffeed4,0x597282,2));const key=new THREE.DirectionalLight(0xffefcf,2.4);key.position.set(4,8,6);scene.add(key);
  const center=new THREE.Vector3(0,asset.radius*.5,0);let distance=Math.max(2,asset.radius*4);
  const manager=new THREE.LoadingManager();manager.onError=()=>{if(!closed)setStatus('Ошибка загрузки GLB');};
  loadImportedModel(root,asset,manager,()=>closed,()=>{const box=new THREE.Box3().setFromObject(root),sphere=box.getBoundingSphere(new THREE.Sphere());center.copy(sphere.center);distance=Math.max(.5,sphere.radius*3.8);camera.far=Math.max(100,distance*6);camera.updateProjectionMatrix();setStatus(root.userData.animationName?`▶ ${root.userData.animationName} (${root.userData.clipCount})`:'Статическая модель');});
  const loop=(now:number)=>{if(closed)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(root.userData.modelState==='error'){setStatus('Ошибка загрузки GLB');return;}tickImportedModel(root,dt);const angle=now*.00035;camera.position.copy(center).add(new THREE.Vector3(Math.sin(angle)*distance*.87,distance*.50,Math.cos(angle)*distance*.87));camera.lookAt(center);try{renderer.render(scene,camera);}catch{setStatus('Ошибка предпросмотра');return;}frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
  return()=>{closed=true;cancelAnimationFrame(frame);disposeImportedModel(root);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[asset]);
 return <div className="asset-preview"><div ref={host}/><small>{status}</small></div>;
}
