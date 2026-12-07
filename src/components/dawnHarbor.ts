export {HARBOR_DOCKS} from '../game/harborLayout.ts';
import {terrainRoads,roadContains,surfaceContains} from '../game/harborTerrain.ts';
import type {EditorObject} from '../game/harborEditor.ts';
import {CITY_NPCS,cityNpcs,getHarborObjects,harborEditorRevision} from '../game/world.ts';
// Authored masterplan: the main route is open, service courts branch off it.
export type HarborSurface='garden'|'street'|'plaza'|'quay'|'court'|'trail';
export const HARBOR_HALF=20;
export const HARBOR_CELL=2;
export const HARBOR_DISTRICTS=Object.fromEntries(CITY_NPCS.map(n=>[n.id,{x:n.bx,z:n.bz}])) as Record<typeof CITY_NPCS[number]['id'],{x:number;z:number}>;
export const harborDistricts=()=>cityNpcs('city').map(n=>({x:n.bx,z:n.bz}));
export {HARBOR_ROADS} from '../game/harborTerrain.ts';


export const HARBOR_OUTSKIRT_TREES=[[-23,-16],[-26,-4],[-23,8],[-34,13],[-34,-15],[-35,0],[-34,15],[-18,-24],[-11,-25],[-5,-24],[5,-24],[12,-26],[19,-24],[26,-26]] as const;
export function harborRoads(){return terrainRoads(getHarborObjects());}
let cachedRevision=-1,cottages:EditorObject[]=[],patches:EditorObject[]=[],roads:ReturnType<typeof harborRoads>=[],districts:ReturnType<typeof harborDistricts>=[];
export function harborSurface(x:number,z:number):HarborSurface {
 const revision=harborEditorRevision();if(cachedRevision!==revision){cachedRevision=revision;const objects=getHarborObjects();cottages=objects.filter(o=>o.kind==='cottage');patches=objects.filter(o=>o.kind==='surface');roads=harborRoads();districts=harborDistricts();}
 const patch=[...patches].reverse().find(o=>surfaceContains(o,{x,z}));if(patch)return patch.variant===2?'garden':patch.variant===1?'trail':'street';
 if(roads.some(r=>r.material==='dirt'&&roadContains(r,{x,z})))return 'trail';
 if(x>15.5||z>15)return 'quay';
 if(Math.hypot((x-.3)/1.2,z+1)<6.6)return 'plaza';
 if(roads.some(r=>roadContains(r,{x,z})))return 'street';
 if(cottages.some(({x:cx,z:cz})=>Math.hypot((x-cx-2)/3.3,(z-cz)/1.9)<1))return 'court';
 if(districts.some(p=>Math.hypot(x-p.x,z-p.z)<4.8))return 'court';
 return 'garden';
}
export function harborTiles(){const tiles:{x:number;z:number;surface:HarborSurface}[]=[];for(let z=-19;z<20;z+=2)for(let x=-19;x<20;x+=2)tiles.push({x,z,surface:harborSurface(x,z)});return tiles;}
