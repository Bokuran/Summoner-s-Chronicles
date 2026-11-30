import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import BeastArt from './BeastArt';
import { BEASTS, type BeastId } from '../game/battle';
import type { Loadout } from '../game/equipment';
// Exactly the same layered SVG used in cards and battle, rasterized by the browser.
export function beastTexture(id:BeastId,gear?:Loadout):THREE.Texture {
  const svg=renderToStaticMarkup(<BeastArt id={id} element={BEASTS[id].element} gear={gear}/>).replace('<svg ','<svg width="600" height="480" ');
  const t=new THREE.TextureLoader().load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;
}
