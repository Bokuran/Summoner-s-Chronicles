import { CITY_EXIT, CITY_GATE, FOREST_CITY_GATE, FOREST_EXIT, FOREST_GATE, TOWER_ASCENT, TOWER_EXIT, TOWER_GATE, cityNpcs, floorNumber, isCity, isTower, limitFor, obstaclesFor, type Point, type Zone } from '../game/world.ts';
import { NATURE_ROADS } from './worldDetail.ts';

export type MapGate = Point & { id:string; label:string; symbol:string };
const gate=(id:string,p:Point,label:string,symbol='◇'):MapGate=>({id,...p,label,symbol});
export function mapGates(zone:Zone):MapGate[]{
 if(isTower(zone)){
  const n=floorNumber(zone);
  return [gate('exit',TOWER_EXIT,n===1?'Выход на поляну':`На этаж ${n-1}`),...(n<10?[gate('ascent',TOWER_ASCENT,`На этаж ${n+1}`,'▲')]:[])];
 }
 if(isCity(zone))return [gate('exit',CITY_EXIT,zone==='city2'?'В Шепчущий лес':'На Поляну пробуждения')];
 if(zone==='forest')return [gate('west',FOREST_EXIT,'На Поляну пробуждения'),gate('east',FOREST_CITY_GATE,'В Лунный берег','▣')];
 return [gate('tower',TOWER_GATE,'В Башню печатей'),gate('city',CITY_GATE,'В Рассветную гавань','▣'),gate('forest',FOREST_GATE,'В Шепчущий лес')];
}
// A schematic centreline of the same reference corridors as the world road mask.
// Decorative sections outside the playable square are clipped by the SVG viewport.
export function mapRoads(zone:Zone){
 if(zone!=='clearing'&&zone!=='forest')return [];
 return NATURE_ROADS[zone].map(r=>{
  const points:Point[]=[];
  for(let i=0;i<=Math.ceil(r.length);i++){
   const v=r.length*(i/Math.ceil(r.length)-.5),u=.34*Math.sin(v*.39+r.x*.19)+.09*Math.sin(v*.97+r.z*.13);
   points.push({x:r.x+u*Math.cos(r.angle)+v*Math.sin(r.angle),z:r.z-u*Math.sin(r.angle)+v*Math.cos(r.angle)});
  }
  return {width:r.width,points};
 });
}
export function mapLayout(zone:Zone){
 const limit=limitFor(zone);
 return {limit,roads:mapRoads(zone),obstacles:obstaclesFor(zone),npcs:isCity(zone)?cityNpcs(zone):[],gates:mapGates(zone)};
}
