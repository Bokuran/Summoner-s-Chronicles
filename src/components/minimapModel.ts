import {isOutdoorEditorZone} from '../game/outdoorEditor.ts';
import {getOutdoorObjects} from '../game/world.ts';
import {surfaceSize,type TerrainRoad} from '../game/harborTerrain.ts';
import {getHarborObjects} from '../game/world.ts';
import {harborRoads} from './dawnHarbor.ts';
import { STAR_GATE,isFrontier, VALLEY_GROVE_GATE, FRONTIER_WEST, FRONTIER_EAST, CITY2_VALLEY_GATE, VALLEY_EXIT, ECHO_GATE, CITY_EXIT, CITY_GATE, FOREST_CITY_GATE, FOREST_EXIT, FOREST_GATE, TOWER_ASCENT, TOWER_EXIT, TOWER_GATE, cityNpcs, floorNumber, isCity, towerDefinition, limitFor, obstaclesFor, type Point, type Zone } from '../game/world.ts';
import { NATURE_ROADS } from './worldDetail.ts';
import {activeTowerLayout} from '../game/world.ts';

export type MapGate = Point & { id:string; label:string; symbol:string };
const gate=(id:string,p:Point,label:string,symbol='◇'):MapGate=>({id,...p,label,symbol});
export function mapGates(zone:Zone):MapGate[]{
 const tower=towerDefinition(zone);
 if(tower){
  const n=floorNumber(zone);
  return [gate('exit',TOWER_EXIT,n===1?(tower.id==='star'?'На Сумеречный кряж':tower.id==='echo'?'В Кристальную долину':'Выход на поляну'):`На этаж ${n-1}`),...(n<tower.floors.length?[gate('ascent',TOWER_ASCENT,`На этаж ${n+1}`,'▲')]:[])];
 }
 if(zone==='valley')return [gate('valley-exit',VALLEY_EXIT,'В Лунный берег','▣'),gate('echo',ECHO_GATE,'Башня кристального эха','◆'),gate('grove',VALLEY_GROVE_GATE,'Златолесье')];
 if(zone==='grove')return [gate('west',FRONTIER_WEST,'Кристальная долина'),gate('east',FRONTIER_EAST,'Сумеречный кряж')];
 if(zone==='ridge')return [gate('west',FRONTIER_WEST,'Златолесье'),gate('star',STAR_GATE,'Башня звёздной печати','◆')];
 if(zone==='city2')return [gate('exit',CITY_EXIT,'В Шепчущий лес'),gate('valley',CITY2_VALLEY_GATE,'В Кристальную долину','◆')];
 if(isCity(zone))return [gate('exit',CITY_EXIT,'На Поляну пробуждения')];
 if(zone==='forest')return [gate('west',FOREST_EXIT,'На Поляну пробуждения'),gate('east',FOREST_CITY_GATE,'В Лунный берег','▣')];
 return [gate('tower',TOWER_GATE,'В Башню печатей'),gate('city',CITY_GATE,'В Рассветную гавань','▣'),gate('forest',FOREST_GATE,'В Шепчущий лес')];
}
// A schematic centreline of the same reference corridors as the world road mask.
// Decorative sections outside the playable square are clipped by the SVG viewport.
export function mapRoads(zone:Zone):TerrainRoad[]{
 if(zone==='city')return harborRoads();
 if(zone!=='clearing'&&zone!=='forest'&&zone!=='valley'&&!isFrontier(zone))return [];
 return NATURE_ROADS[zone].map(r=>{
  const points:Point[]=[];
  for(let i=0;i<=Math.ceil(r.length);i++){
   const v=r.length*(i/Math.ceil(r.length)-.5),u=.34*Math.sin(v*.39+r.x*.19)+.09*Math.sin(v*.97+r.z*.13);
   points.push({x:r.x+u*Math.cos(r.angle)+v*Math.sin(r.angle),z:r.z-u*Math.sin(r.angle)+v*Math.cos(r.angle)});
  }
  return {width:r.width,points};
 });
}
export function mapSurfacePatches(zone:Zone){return (zone==='city'?getHarborObjects():isOutdoorEditorZone(zone)?getOutdoorObjects(zone):[]).filter(o=>o.kind==='surface').map(o=>({...o,...surfaceSize(o)}));}
export function mapLayout(zone:Zone){
 const limit=limitFor(zone);
 return {limit,roads:mapRoads(zone),surfacePatches:mapSurfacePatches(zone),obstacles:obstaclesFor(zone),npcs:isCity(zone)?cityNpcs(zone):[],gates:mapGates(zone),dungeon:activeTowerLayout(zone)};
}
