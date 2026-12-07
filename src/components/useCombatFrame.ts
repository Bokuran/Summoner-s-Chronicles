import {useEffect,useState} from 'react';
import {combatPack,combatPoseFor,frameForPose,visibleCombatPose,poseRecoveryDelayMs,type CombatPack} from './combatPose.ts';
// One bounded cache per registered pack. Decode everything before switching styles.
const cache=new WeakMap<CombatPack,Promise<(HTMLImageElement|undefined)[]>>();
function loadPack(pack:CombatPack){
 let task=cache.get(pack);if(!task){task=Promise.all(Object.values(pack).map(async frame=>{if(!frame)return;const image=new Image();image.src=frame.url;await image.decode();return image;}));cache.set(pack,task);}
 return task;
}
export function useCombatFrame(id:string,trial:string|undefined,motion:string,phaseKey:string,duration:number,impacted:boolean){
 const pack=combatPack(id,trial),pose=combatPoseFor(motion);
 const [loaded,setLoaded]=useState<CombatPack>();const [active,setActive]=useState<CombatPack>();const [failed,setFailed]=useState<CombatPack>();
 const [recovered,setRecovered]=useState('');
 const key=`${phaseKey}:${pose}`;
 const contactReady=pose==='melee'&&impacted;
 useEffect(()=>{if(!pack)return;let live=true;void loadPack(pack).then(()=>{if(live)setLoaded(pack);},()=>{if(live)setFailed(pack);});return()=>{live=false;};},[pack]);
 // Do not change the art family in the middle of an action.
 useEffect(()=>{if(pack&&loaded===pack&&phaseKey==='idle')setActive(pack);},[pack,loaded,phaseKey]);
 useEffect(()=>{const hold=poseRecoveryDelayMs(pose,duration,contactReady);if(!pack||active!==pack||failed===pack||hold===undefined||phaseKey==='idle')return;const timer=window.setTimeout(()=>setRecovered(key),hold);return()=>window.clearTimeout(timer);},[key,pose,duration,phaseKey,pack,active,failed,contactReady]);
 const frame=pack&&active===pack&&failed!==pack?frameForPose(pack,visibleCombatPose(pose,impacted,recovered===key)):undefined;
 return {frame,onFrameError:()=>{if(pack)setFailed(pack);}};
}
