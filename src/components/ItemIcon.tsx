import {useState} from 'react';
import {ITEMS,type ItemId} from '../game/inventory';
import wood from '../assets/items/wood.webp';
import ore from '../assets/items/ore.webp';
import herb from '../assets/items/herb.webp';
import silver from '../assets/items/silver.webp';
import rune from '../assets/items/rune.webp';
import mossEssence from '../assets/items/mossEssence.webp';
import fireEssence from '../assets/items/fireEssence.webp';
import potion from '../assets/items/potion.webp';
import prismChip from '../assets/items/prismChip.webp';
import echoReed from '../assets/items/echoReed.webp';
import veinOre from '../assets/items/veinOre.webp';
import riverPearl from '../assets/items/riverPearl.webp';
import echoAmber from '../assets/items/echoAmber.webp';
const ITEM_ART={prismChip,echoReed,veinOre,riverPearl,echoAmber,wood,ore,herb,silver,rune,mossEssence,fireEssence,potion} satisfies Record<ItemId|'potion',string>;
export default function ItemIcon({id,compact=false}:{id:ItemId|'potion';compact?:boolean}){
 const [failed,setFailed]=useState<string|null>(null);
 return <span className={compact?'resource-icon compact':'resource-icon'} aria-hidden="true">{failed===id?(id==='potion'?'✚':ITEMS[id].icon):<img src={ITEM_ART[id]} alt="" width={48} height={48} loading="lazy" onError={()=>setFailed(id)}/>}</span>;
}
