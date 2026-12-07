import {clearForPlants,groundDetails,type GroundDetail,type NatureZone} from './worldDetail.ts';
import {CITY_APPROACH,sceneryRandom} from './worldScenery.ts';
export const NATURE_EXTRA_BUDGET={low:240,standard:2600} as const;
// Additional short vegetation grows in patches around existing safe meadow anchors.
// Independent seeded stream keeps the canonical base placement and collision map intact.
export function meadowDetails(zone:NatureZone,quality:'low'|'standard'):GroundDetail[]{
 const base=groundDetails(zone,quality),rng=sceneryRandom(0x5ca11+zone.charCodeAt(0)*133),extra:GroundDetail[]=[];
 const anchors=base.filter(p=>p.kind==='grass'),count=NATURE_EXTRA_BUDGET[quality];
 for(let i=0;i<count*5&&extra.length<count;i++){
  const p=anchors[Math.floor(rng()*anchors.length)];if(!p)break;
  const a=rng()*Math.PI*2,r=.18+rng()*1.25,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
  const scale=.38+rng()*.58,k=rng(),angle=rng()*Math.PI*2;
  if(!clearForPlants(zone,{x,z}))continue;
  extra.push({x,z,scale,angle,palette:p.palette,kind:k<.96?'grass':k<.99?'fern':'flower'});
 }
 return [...base,...extra];
}
// Only the decorative mainland across the canal; preserve the approach and bridge.
export function bankDetails(quality:'low'|'standard',moon:boolean):GroundDetail[]{
 const rng=sceneryRandom(moon?80901:80900),out:GroundDetail[]=[],count=quality==='low'?140:960;
 for(let i=0;i<count*3&&out.length<count;i++){
  const x=(rng()-.5)*68,z=CITY_APPROACH.landEdge-1-rng()*23,k=rng(),scale=.5+rng()*.65,angle=rng()*Math.PI*2,palette=Math.floor(rng()*3);
  if(Math.abs(x)<3.3)continue;
  out.push({x,z,kind:k<.91?'grass':k<.98?'fern':'flower',scale,angle,palette});
 }
 return out;
}
// A small number of spatial batches permits built-in frustum culling of meadows.
export function plantChunks(details:readonly GroundDetail[],size=24):GroundDetail[][]{
 const chunks=new Map<string,GroundDetail[]>();
 for(const p of details){const key=`${Math.floor((p.x+12)/size)},${Math.floor((p.z+12)/size)}`;const list=chunks.get(key)??[];list.push(p);chunks.set(key,list);}
 return [...chunks.values()];
}
