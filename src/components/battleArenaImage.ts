import {useEffect,useState} from 'react';
import {createArenaCache,type ArenaScene} from './battleArenaRegistry';

const assets=import.meta.glob('../assets/battle-arenas/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const load=createArenaCache(async url=>{
 const image=new Image();
 image.src=url;
 await image.decode();
});

export function useBattleArenaImage(scene:ArenaScene|null,preload:ArenaScene|null){
 const url=scene?assets[`../assets/battle-arenas/${scene}.webp`]:undefined;
 const anticipated=preload?assets[`../assets/battle-arenas/${preload}.webp`]:undefined;
 const [ready,setReady]=useState<string>();
 useEffect(()=>{
  if(!url)return;
  let active=true;
  load(url).then(()=>{if(active)setReady(url);},()=>{});
  return()=>{active=false;};
 },[url]);
 useEffect(()=>{
  if(!anticipated)return;
  const timer=window.setTimeout(()=>{void load(anticipated).catch(()=>{});},1800);
  return()=>window.clearTimeout(timer);
 },[anticipated]);
 return url===ready?ready:undefined;
}
