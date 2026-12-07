import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import BeastArt from './BeastArt';
import { BEASTS, type BeastId } from '../game/battle';
// Exactly the same SVG used in cards and battle, rasterized by the browser.
// Embedded data URLs keep the SVG self-contained when used as a texture.
function textureUrl(id:BeastId,forceLegacy=false):string {
  const svg=renderToStaticMarkup(<BeastArt id={id} element={BEASTS[id].element} forceLegacy={forceLegacy}/>).replace('<svg ','<svg width="600" height="480" ');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
export function beastTexture(id:BeastId,manager?:THREE.LoadingManager):THREE.Texture {
  let disposed=false;
  const t=new THREE.TextureLoader(manager).load(textureUrl(id),undefined,undefined,()=>{
    if(disposed)return;
    // Keep the original texture instance so the current material, scale and mirroring survive.
    new THREE.ImageLoader(manager).load(textureUrl(id,true),image=>{if(!disposed){t.image=image;t.needsUpdate=true;}});
  });
  t.addEventListener('dispose',()=>{disposed=true;});
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;
}
