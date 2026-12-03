import {useState} from 'react';
import type {BeastId,Element} from '../game/battle';
import {cardPortrait} from './portraitAssets';
import BeastArt from './BeastArt';
export default function CatalogPortrait({id,element}:{id:BeastId;element:Element}){
 const src=cardPortrait(id),[failed,setFailed]=useState<string|null>(null);
 return src&&failed!==src?<img className="catalog-portrait" src={src} alt="" decoding="async" loading="lazy" onError={()=>setFailed(src)}/>:<BeastArt id={id} element={element}/>;
}
