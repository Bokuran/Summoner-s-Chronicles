import {freePoint, isTower, type Point, type Zone} from './world.ts';
import type {Bag, ItemId} from './inventory.ts';
export const REGIONS=['city','clearing','forest','city2','tower'] as const;
export type Region=typeof REGIONS[number];
export const REGION_NAMES:Record<Region,string>={city:'Рассветная гавань',clearing:'Поляна пробуждения',forest:'Шепчущий лес',city2:'Лунный берег',tower:'Первая башня'};
export const regionFor=(zone:Zone):Region=>isTower(zone)?'tower':zone as Region;
export const WAYPOINTS=[{id:'dawn',zone:'city',x:3,z:0,name:'Маяк Рассвета'},{id:'moon',zone:'city2',x:-3,z:0,name:'Лунный маяк'}] as const;
export type Waypoint=typeof WAYPOINTS[number];
export const TREASURES=[
 {id:'clearing-chest',zone:'clearing',x:-22,z:12,name:'Сундук странника',kind:'chest',gold:12,items:{wood:2,ore:1}},
 {id:'clearing-ruin',zone:'clearing',x:21,z:-20,name:'Осколок древнего алтаря',kind:'ruin',gold:8,items:{rune:1}},
 {id:'forest-chest',zone:'forest',x:22,z:19,name:'Забытый сундук',kind:'chest',gold:18,items:{silver:2,herb:2}},
 {id:'forest-ruin',zone:'forest',x:7,z:-16,name:'Печать древних руин',kind:'ruin',gold:12,items:{rune:1,silver:1}},
] as const;
export type Treasure=typeof TREASURES[number];
export type Exploration={visited:Region[];waypoints:Waypoint['id'][];treasures:Treasure['id'][]};
export const emptyExploration=():Exploration=>({visited:[],waypoints:[],treasures:[]});
export function visitRegion(bag:Bag,zone:Zone):Bag {const region=regionFor(zone),e=bag.exploration??emptyExploration();return e.visited.includes(region)?bag:{...bag,exploration:{...e,visited:[...e.visited,region]}};}
export const EXPLORATION_RANGE=2;
const near=(p:Point,o:Point)=>Math.hypot(p.x-o.x,p.z-o.z)<=EXPLORATION_RANGE;
export function nearestExploration(p:Point,zone:Zone,bag:Bag):Waypoint|Treasure|null {return WAYPOINTS.find(w=>w.zone===zone&&near(p,w)&&!bag.exploration?.waypoints.includes(w.id))??TREASURES.find(t=>t.zone===zone&&near(p,t)&&!bag.exploration?.treasures.includes(t.id))??null;}
export function discover(bag:Bag,id:string,p:Point,zone:Zone,inBattle=false):Bag {
 if(inBattle)return bag;const target=nearestExploration(p,zone,bag);if(!target||target.id!==id)return bag;
 const visited=visitRegion(bag,zone),e=visited.exploration!;
 if(!('kind' in target))return {...visited,exploration:{...e,waypoints:[...e.waypoints,target.id]}};
 const items={...visited.items};for(const [key,n] of Object.entries(target.items)){const k=key as ItemId;items[k]=(items[k]??0)+n;}
 return {...visited,items,exploration:{...e,treasures:[...e.treasures,target.id]}};
}
export function cityTravelDestination(bag:Bag,zone:Zone,p:Point,id:string,inBattle=false):{zone:Zone;position:Point}|null {
 if(inBattle)return null;const from=WAYPOINTS.find(w=>w.zone===zone&&near(p,w)),to=WAYPOINTS.find(w=>w.id===id);
 if(!from||!to||from===to||!bag.exploration?.waypoints.includes(from.id)||!bag.exploration.waypoints.includes(to.id))return null;
 const position={x:to.x,z:to.z};return freePoint(position,to.zone)?{zone:to.zone,position}:null;
}
export function treasureGold(bag:Bag):number{return TREASURES.filter(t=>bag.exploration?.treasures.includes(t.id)).reduce((n,t)=>n+t.gold,0);}
export function treasureMaterials(bag:Bag):Partial<Record<ItemId,number>> {const items:Partial<Record<ItemId,number>>={};for(const t of TREASURES)if(bag.exploration?.treasures.includes(t.id))for(const [key,n] of Object.entries(t.items)){const k=key as ItemId;items[k]=(items[k]??0)+n;}return items;}
