import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import BeastArt from './BeastArt';
import { BEASTS, type BeastId } from '../game/battle';
import type { Loadout } from '../game/equipment';
// Exactly the same layered SVG used in cards and battle, rasterized by the browser.
// Embedded data URLs keep the SVG self-contained when used as a texture.
function textureUrl(id:BeastId,gear?:Loadout,forceLegacy=false):string {
  const svg=renderToStaticMarkup(<BeastArt id={id} element={BEASTS[id].element} gear={gear} forceLegacy={forceLegacy}/>).replace('<svg ','<svg width="600" height="480" ');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
export function beastTexture(id:BeastId,gear?:Loadout):THREE.Texture {
  let disposed=false;
  const t=new THREE.TextureLoader().load(textureUrl(id,gear),undefined,undefined,()=>{
    if(disposed)return;
    // Keep the original texture instance so the current material, scale and mirroring survive.
    new THREE.ImageLoader().load(textureUrl(id,gear,true),image=>{if(!disposed){t.image=image;t.needsUpdate=true;}});
  });
  t.addEventListener('dispose',()=>{disposed=true;});
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;
}
