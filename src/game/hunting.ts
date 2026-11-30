import { freePoint, movePlayer, INTERACT_RANGE, type Encounter, type Point, type Zone } from './world.ts';

// One independent card roll per completed encounter. Rates are deliberately separate from XP/gold.
export const HUNT_RULES:Readonly<Record<string,{chance:number;seconds:number}>>={
 'Обычный':{chance:.70,seconds:30}, 'Необычный':{chance:.50,seconds:45},
 'Редкий':{chance:.30,seconds:60}, 'Эпический':{chance:.18,seconds:90},
 'Легендарный':{chance:.10,seconds:120}, 'Мифический':{chance:.05,seconds:180},
};
export const captureChance=(rarity:string)=>HUNT_RULES[rarity]?.chance??0;
export const respawnSeconds=(rarity:string)=>HUNT_RULES[rarity]?.seconds??60;
export type Respawns=Partial<Record<Encounter['id'],number>>;
export type LiveEncounter=Omit<Encounter,'x'|'z'>&Point;
export const respawnRemaining=(timers:Respawns,id:Encounter['id'],now:number)=>Math.max(0,Math.ceil(((timers[id]??0)-now)/1000));
export const isSpawned=(timers:Respawns,id:Encounter['id'],now:number)=>(timers[id]??0)<=now;
export function scheduleRespawn(timers:Respawns,id:Encounter['id'],rarity:string,now:number):Respawns {
 return {...timers,[id]:Math.floor(now)+respawnSeconds(rarity)*1000};
}
export function nearestLiveEncounter(p:Point,live:readonly LiveEncounter[]):LiveEncounter|null {
 let result:LiveEncounter|null=null,distance=INTERACT_RANGE;
 for(const e of live){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<=distance){distance=d;result=e;}}
 return result;
}
export type Patrol={point:Point;goal:Point|null;wait:number};
export const startPatrol=(home:Point):Patrol=>({point:{x:home.x,z:home.z},goal:null,wait:0});
// A short walk inside each encounter's home territory. Pick an unobstructed segment,
// then use the same collision-aware movement as the hero; no jumps through scenery.
export function patrolStep(state:Patrol,home:Point,zone:Zone,dt:number,rng:()=>number=Math.random):Patrol {
 dt=Math.max(0,Math.min(.05,dt));if(!dt)return state;
 if(state.wait>0)return {...state,wait:Math.max(0,state.wait-dt)};
 const radius=zone==='tower10'?2.4:zone==='clearing'||zone==='forest'?4.5:3;
 let goal=state.goal;const p=state.point;
 if(!goal){
  for(let i=0;i<16;i++){
   const a=rng()*Math.PI*2,r=radius*(.35+.65*rng());const q={x:home.x+Math.cos(a)*r,z:home.z+Math.sin(a)*r};
   const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<.6||!freePoint(q,zone))continue;
   const steps=Math.ceil(d/.15);let safe=true;
   for(let j=1;j<=steps;j++){const t=j/steps;if(!freePoint({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t},zone)){safe=false;break;}}
   if(safe){goal=q;break;}
  }
  if(!goal)return {...state,wait:.75};
 }
 const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz),speed=zone==='tower10'?.85:1.35;
 if(d<.06)return {point:p,goal:null,wait:.65+rng()*1.25};
 const next=movePlayer(p,dx/d,dz/d,Math.min(dt,d/speed),speed,zone);
 if(Math.hypot(next.x-p.x,next.z-p.z)<.00001)return {point:p,goal:null,wait:.25};
 return {point:next,goal,wait:0};
}
