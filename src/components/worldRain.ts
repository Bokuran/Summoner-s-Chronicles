// World-space rain, independent of camera projection and gameplay state.
// Absolute grid cells keep surviving drops fixed when the camera travels.
export const RAIN_HEIGHT=10;
export const rainGrid=(quality:'standard'|'low')=>quality==='low'?{columns:8,rows:8,spacing:4}:{columns:13,rows:12,spacing:2.6};
const unit=(x:number,z:number,salt:number)=>{let n=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(salt,83492791);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
const wrap=(v:number)=>((v%1)+1)%1;
export function rainCell(x:number,z:number,spacing:number,now:number,intensity:number,reduced=false){
 if(!Number.isFinite(intensity)||intensity<=0||unit(x,z,1)>=Math.min(1,intensity)*(reduced?.35:1))return null;
 const t=reduced?0:(Number.isFinite(now)?now:0)/1000;
 const phase=wrap(t*(1.15+unit(x,z,2)*.55)+unit(x,z,3));
 const px=(x+unit(x,z,4))*spacing,pz=(z+unit(x,z,5))*spacing;
 const landing=.88,fall=Math.min(1,phase/landing),height=RAIN_HEIGHT*(1-fall);
 return {x:px,z:pz,height,drift:height*.075,length:.36+unit(x,z,6)*.30,splash:phase>=landing?(phase-landing)/(1-landing):null};
}

// Renderer-independent geometry writer. Three.js BufferAttribute implements this port.
type VertexWriter = { setXYZ(index:number,x:number,y:number,z:number): unknown };
export function writeRainVertices(grid:ReturnType<typeof rainGrid>,origin:{x:number;z:number},now:number,intensity:number,calm:boolean,surface:(x:number,z:number)=>number,rain:VertexWriter,splashes:VertexWriter){
 const ix=Math.floor(origin.x/grid.spacing)-Math.floor(grid.columns/2),iz=Math.floor((origin.z-2)/grid.spacing)-Math.floor(grid.rows/2);
 let drops=0,hits=0;
 for(let j=0;j<grid.rows;j++)for(let i=0;i<grid.columns;i++){
  const p=rainCell(ix+i,iz+j,grid.spacing,now,intensity,calm);if(!p)continue;
  const y=surface(p.x,p.z)+.035;
  if(p.splash!==null){
   if(calm)continue;const r=.045+p.splash*.18;
   for(let k=0;k<4;k++){const a=k*Math.PI/2,b=a+Math.PI/2;splashes.setXYZ(hits++,p.x+Math.cos(a)*r,y,p.z+Math.sin(a)*r);splashes.setXYZ(hits++,p.x+Math.cos(b)*r,y,p.z+Math.sin(b)*r);}
  }else{
   rain.setXYZ(drops++,p.x+p.drift,y+p.height,p.z);
   rain.setXYZ(drops++,p.x+p.drift+p.length*.075,y+p.height+p.length,p.z);
  }
 }
 return {drops,hits};
}
