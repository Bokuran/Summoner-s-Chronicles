// Presentation-only screen-space decluttering. Coordinates are CSS pixels.
export type LabelBox = {id:string;left:number;top:number;right:number;bottom:number;distance:number;companion:boolean};
export function visibleWorldLabels(labels:readonly LabelBox[],width:number,height:number):Set<string>{
  const accepted:LabelBox[]=[];
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return new Set();
  const candidates=labels.filter(b=>[b.left,b.top,b.right,b.bottom,b.distance].every(Number.isFinite)&&b.right>b.left&&b.bottom>b.top&&b.left>=0&&b.top>=0&&b.right<=width&&b.bottom<=height);
  candidates.sort((a,b)=>Number(a.companion)-Number(b.companion)||a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0));
  for(const b of candidates){
    if(accepted.some(a=>a.left<b.right+3&&a.right>b.left-3&&a.top<b.bottom+3&&a.bottom>b.top-3))continue;
    accepted.push(b);
  }
  return new Set(accepted.map(b=>b.id));
}
