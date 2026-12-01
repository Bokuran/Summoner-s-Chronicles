import {useState} from 'react';
import {RECIPES, type GearId} from '../game/equipment';
import {gearArt} from './gearAssets';
export default function GearIcon({id}:{id:GearId}) {
 const [failed,setFailed]=useState<GearId|null>(null);
 return <span className="gear-icon" aria-hidden="true">{failed===id?RECIPES[id].icon:<img src={gearArt(id)} alt="" width={48} height={48} onError={()=>setFailed(id)}/>}</span>;
}
