import {ECHO_TRIALS,ECHO_ZONES,echoProgress} from '../game/echoTower.ts';
import {REGIONS, REGION_NAMES, WAYPOINTS, ALL_TREASURES, regionFor, cityTravelDestination, EXPLORATION_RANGE, type Region} from '../game/exploration.ts';
import {CITY2_VALLEY_GATE,VALLEY_EXIT,ECHO_GATE,CITY_EXIT,CITY_GATE,FOREST_GATE,FOREST_EXIT,FOREST_CITY_GATE,TOWER_GATE,TOWER_EXIT,gateFor,cityNpcs,encountersFor,TOWER_ZONES,towerUnlocked,clearedTowerFloors,floorNumber,type Point,type Zone} from '../game/world.ts';
import {ITEMS,resourcesFor,type Bag} from '../game/inventory.ts';
import type {Progress} from '../game/battle.ts';

// One undirected edge for each actual inter-region gate. Coordinates are schematic.
export const ATLAS_EDGES = [
 {from:'city',to:'clearing',exit:CITY_EXIT,back:CITY_GATE},
 {from:'clearing',to:'forest',exit:FOREST_GATE,back:FOREST_EXIT},
 {from:'forest',to:'city2',exit:FOREST_CITY_GATE,back:CITY_EXIT},
 {from:'city2',to:'valley',exit:CITY2_VALLEY_GATE,back:VALLEY_EXIT},
 {from:'valley',to:'echo',exit:ECHO_GATE,back:TOWER_EXIT},
 {from:'clearing',to:'tower',exit:TOWER_GATE,back:TOWER_EXIT},
] as const;
export const ATLAS_NODES:Record<Region,{x:number;y:number;kind:string;description:string}>={
 city:{x:157,y:360,kind:'Город',description:'Гильдия, наставник, торговля, кузница и отдых у южного тракта.'},
 clearing:{x:157,y:207,kind:'Природная область',description:'Первые испытания, сбор материалов и путь к древней башне.'},
 forest:{x:397,y:207,kind:'Природная область',description:'Лесной тракт, древние руины и редкие материалы.'},
 city2:{x:637,y:207,kind:'Город',description:'Гильдия исследователей, торговля и отдых у восточного тракта.'},
 valley:{x:637,y:58,kind:'Природная область',description:'Кристальные гряды, ручей и резонатор на восточном пути.'},
 echo:{x:397,y:58,kind:'Башня',description:'Испытания кристального эха. Рен помогает открыть резонатор в долине.'},
 tower:{x:157,y:58,kind:'Башня',description:'Десять этажей древних печатей. Новые этажи открываются по мере побед.'},
};
export function atlasSeen(bag:Bag,zone:Zone,region:Region){return regionFor(zone)===region||!!bag.exploration?.visited.includes(region);}
export function atlasName(bag:Bag,zone:Zone,region:Region){return atlasSeen(bag,zone,region)?REGION_NAMES[region]:'Не исследовано';}
export function atlasRoute(from:Region,to:Region):Region[]{
 const queue:Region[][]=[[from]],seen=new Set<Region>([from]);
 while(queue.length){const route=queue.shift()!,last=route[route.length-1];if(last===to)return route;
  for(const edge of ATLAS_EDGES){const next=edge.from===last?edge.to:edge.to===last?edge.from:null;if(next&&!seen.has(next)){seen.add(next);queue.push([...route,next]);}}
 }return [];
}
export function atlasRegion(bag:Bag,progress:Progress,zone:Zone,region:Region){
 if(!atlasSeen(bag,zone,region))return null;
 const regionZone:Zone=region==='echo'?'echo1':region;
 const echo=echoProgress(bag.quests?.claimed,bag.exploration?.treasures);
 const dwellers=(region==='tower'?TOWER_ZONES:region==='echo'?ECHO_ZONES:[regionZone]).flatMap(z=>encountersFor(z));
 const encounters=[...new Map(dwellers.map(e=>[e.id,e])).values()];
 const known=encounters.filter(e=>progress.cards.includes(e.id)||progress.defeated.includes(e.id));
 const resources=resourcesFor(regionZone);
 const kinds=[...new Set(resources.map(r=>r.kind))].map(kind=>({name:ITEMS[kind].name,total:resources.filter(r=>r.kind===kind).length,found:resources.filter(r=>r.kind===kind&&bag.gathered.includes(r.id)).length}));
 const treasures=ALL_TREASURES.filter(t=>regionFor(t.zone)===region);
 return {known:known.map(e=>({id:e.id,name:e.name,level:e.level,owned:progress.cards.includes(e.id)})),unknown:encounters.length-known.length,defeated:encounters.filter(e=>progress.defeated.includes(e.id)).length,total:encounters.length,kinds,treasures:treasures.length,found:treasures.filter(t=>bag.exploration?.treasures.includes(t.id)).length,services:cityNpcs(regionZone).map(n=>({name:n.name,role:n.role})),seals:region==='tower'?clearedTowerFloors(progress.defeated):region==='echo'?echo.cleared:null,echoTrials:region==='echo'?ECHO_TRIALS.map(t=>({name:t.name,done:!!bag.exploration?.treasures.includes(t.id)})):[]};
}
export function atlasTravel(bag:Bag,zone:Zone,position:Point,id:string,inBattle=false){
 const to=WAYPOINTS.find(w=>w.id===id),from=WAYPOINTS.find(w=>w.zone===zone);
 const available=!!cityTravelDestination(bag,zone,position,id,inBattle),opened=!!to&&!!bag.exploration?.waypoints.includes(to.id);
 const reason=available?'Бесплатно · здоровье не меняется':inBattle?'Недоступно в бою':!to?'Неизвестный маяк':!opened?'Сначала открой этот маяк через E':to.zone===zone?'Ты уже в этом городе':!from?'Подойди к маяку в городе':!bag.exploration?.waypoints.includes(from.id)?'Открой местный маяк через E':Math.hypot(position.x-from.x,position.z-from.z)>EXPLORATION_RANGE?'Подойди ближе к местному маяку':'Переход недоступен';
 return {available,opened,reason};
}
export function atlasProgress(bag:Bag,progress:Progress,zone:Zone){return {regions:REGIONS.filter(r=>atlasSeen(bag,zone,r)).length,waypoints:WAYPOINTS.filter(w=>bag.exploration?.waypoints.includes(w.id)).length,treasures:ALL_TREASURES.filter(t=>bag.exploration?.treasures.includes(t.id)).length,seals:clearedTowerFloors(progress.defeated),towerOpen:towerUnlocked(progress.defeated,bag.crafted),echoOpen:echoProgress(bag.quests?.claimed).open,floor:floorNumber(zone)};}
// Regression helper: the artwork never invents playable connections.
export function atlasEdgesMatchWorld(){return ATLAS_EDGES.every(e=>{const there=gateFor(e.exit,e.from),back=gateFor(e.back,e.to==='echo'?'echo1':e.to);return there&&back&&regionFor(there)===e.to&&regionFor(back)===e.from;});}
