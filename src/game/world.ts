export type Point = { x: number; z: number };
export type Zone = 'clearing' | 'tower' | 'city' | 'forest' | 'tower2' | 'city2' | 'tower3' | 'tower4' | 'tower5' | 'tower6' | 'tower7' | 'tower8' | 'tower9' | 'tower10';
export type Obstacle = Point & { radius: number; kind: 'tree' | 'rock' | 'tower' | 'forge' | 'pillar' | 'building' };
export const WORLD_LIMIT = 25;
export const TOWER_LIMIT = 13;
export const START: Point = { x: 0, z: 8 };
export const TOWER_GATE: Point = {x:0,z:-15.8};
export const TOWER_START: Point = {x:0,z:10};
export const TOWER_EXIT: Point = {x:0,z:12};
export const TOWER2_START:Point={x:0,z:9};
export const TOWER_ASCENT:Point={x:0,z:-11};
export const TOWER_RETURN:Point={x:0,z:-8};
export const TOWER_ZONES=['tower','tower2','tower3','tower4','tower5','tower6','tower7','tower8','tower9','tower10'] as const;
export const floorNumber=(zone:Zone)=>TOWER_ZONES.findIndex(z=>z===zone)+1;
export const isTower=(zone:Zone)=>floorNumber(zone)>0;
export const floorName=(zone:Zone)=>['','Зал первых рун','Обсидиановый зал','Зал вечного инея','Святилище пламени','Терновая обитель','Зал приливов','Кварцевый лабиринт','Грозовая бездна','Зал затмения','Сердце башни'][floorNumber(zone)];
export const CITY_LIMIT=19;
export const FOREST_LIMIT=25;
export const FOREST_GATE:Point={x:23,z:0};
export const FOREST_EXIT:Point={x:-23,z:0};
export const FOREST_START:Point={x:-20,z:0};
export const FOREST_ENCOUNTERS=[
 {id:'fern',name:'Папоротниковый хранитель',x:-5,z:-9,color:'#91dfa1',level:5},
 {id:'moon',name:'Лунный шакал',x:13,z:8,color:'#c8bbff',level:6},
] as const;
export const FOREST_OBSTACLES:Obstacle[]=[
 ...[[-20,-7],[-18,9],[-13,-11],[-12,6],[-8,-18],[-7,12],[-3,18],[3,-19],[6,14],[11,-17],[16,-12],[20,-5],[21,13],[-21,18],[18,21],[-16,-20],[0,-5],[8,4]].map(([x,z])=>({x,z,radius:1,kind:'tree' as const})),
 ...[[-14,3],[-1,11],[11,-4],[17,17]].map(([x,z])=>({x,z,radius:1,kind:'rock' as const})),
 ...[[4,-10],[10,-10],[4,-16],[10,-16]].map(([x,z])=>({x,z,radius:1.15,kind:'pillar' as const})),
];
export const CITY_GATE:Point={x:0,z:23};
export const CITY_EXIT:Point={x:0,z:-17};
export const CITY_START:Point={x:0,z:-14};
export const CITY_FORGE:Point={x:7,z:7};
export const CITY_ANVIL:Obstacle={x:7,z:9.5,radius:1.15,kind:'forge'};
export const NEW_GAME_START:Point={x:-3,z:-11};
export const CITY_NPCS=[
 {id:'guild',name:'Лира',role:'Гильдия призывателей',x:-7,z:-3,bx:-11,bz:-3,color:0x537a9f,dialogue:'Добро пожаловать в Рассветную гавань. Башни не раскрывают свои тайны просто так. Выбери поручение, а за выполненную работу я выдам награду. Твои прежние достижения тоже учитываются.'},
 {id:'merchant',name:'Терен',role:'Лавка торговца',x:7,z:-3,bx:11,bz:-3,color:0xb38a5b,dialogue:'Добро пожаловать! Покупай материалы для кузницы и зелья для путешествий. Лишние обычные материалы я тоже принимаю.'},
 {id:'mentor',name:'Арден',role:'Наставник призывателей',x:-5,z:-11,bx:-9,bz:-11,color:0x788aaf,dialogue:'Я Арден. Когда появились башни, мир изменился. Твой первый призыв уже рядом. Начни с поляны за северными воротами: там ты научишься понимать зверей.'},
 {id:'smith',name:'Эйра',role:'Кузница Эйры',...CITY_FORGE,bx:11,bz:7,color:0xb27451,dialogue:'Добро пожаловать в мою кузницу!'},
 {id:'inn',name:'Мира',role:'Таверна «Тёплый очаг»',x:0,z:8,bx:0,bz:12,color:0xa86c55,dialogue:'Даже самым сильным зверям нужен отдых. Здесь можно восстановить здоровье всей коллекции. А из двух лунных трав я помогу приготовить лечебное зелье для путешествия.'},
] as const;
export const CITY2_NPCS=[
 {id:'guild',name:'Рен',role:'Гильдия исследователей',x:7,z:-3,bx:11,bz:-3,color:0x6979a8,dialogue:'Добро пожаловать в Лунный берег! Мы изучаем древние руины. У меня особые поручения на лесные запасы и исследование башни. Ранг призывателя един для обеих гильдий.'},
 {id:'merchant',name:'Селена',role:'Лавка путешественника',x:-7,z:-3,bx:-11,bz:-3,color:0x70a88f,dialogue:'Пополняй запасы перед дорогой. Цены такие же, как в Рассветной гавани.'},
 {id:'inn',name:'Нора',role:'Таверна «Лунный свет»',x:0,z:8,bx:0,bz:12,color:0x826b9b,dialogue:'Отдохни после лесной дороги. Здесь можно вылечить зверей и приготовить зелья.'},
] as const;
export type CityNpc=typeof CITY_NPCS[number]|typeof CITY2_NPCS[number];
export const isCity=(zone:Zone)=>zone==='city'||zone==='city2';
export const cityNpcs=(zone:Zone):readonly CityNpc[]=>zone==='city2'?CITY2_NPCS:zone==='city'?CITY_NPCS:[];
export const FOREST_CITY_GATE:Point={x:23,z:0};
export const FOREST_CITY_RETURN:Point={x:20,z:0};
export const CITY2_START:Point={...CITY_START};
export const CITY2_OBSTACLES:Obstacle[]=CITY2_NPCS.map(n=>({x:n.bx,z:n.bz,radius:3.2,kind:'building'}));
export const CITY_OBSTACLES:Obstacle[]=[...CITY_NPCS.map(n=>({x:n.bx,z:n.bz,radius:3.2,kind:'building' as const})),CITY_ANVIL];
export function nearestCityNpc(p:Point,zone:Zone='city'):CityNpc|null{return cityNpcs(zone).find(n=>Math.hypot(p.x-n.x,p.z-n.z)<2.5)??null;}
export function gateFor(p:Point,zone:Zone):Zone|null{
 const near=(g:Point)=>Math.hypot(p.x-g.x,p.z-g.z)<2.5;
 if(isTower(zone)){const n=floorNumber(zone);return near(TOWER_EXIT)?(TOWER_ZONES[n-2]??'clearing'):near(TOWER_ASCENT)?(TOWER_ZONES[n]??null):null;}
 if(zone==='city')return near(CITY_EXIT)?'clearing':null;
 if(zone==='city2')return near(CITY_EXIT)?'forest':null;
 if(zone==='forest')return near(FOREST_EXIT)?'clearing':near(FOREST_CITY_GATE)?'city2':null;
 return near(TOWER_GATE)?'tower':near(CITY_GATE)?'city':near(FOREST_GATE)?'forest':null;
}
export function travelDestination(p:Point,zone:Zone,unlocked:boolean,secondUnlocked=false,thirdUnlocked=false,fourthUnlocked=false,fifthUnlocked=false,sixthUnlocked=false,seventhUnlocked=false,eighthUnlocked=false,ninthUnlocked=false,tenthUnlocked=false):{zone:Zone;position:Point}|null{
 const next=gateFor(p,zone);if(!next)return null;
 if(isTower(next)){const n=floorNumber(next),prev=floorNumber(zone);if(n>prev&&![false,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked][n])return null;if(prev>0)return {zone:next,position:{...(n>prev?TOWER2_START:TOWER_RETURN)}};}
 const spawn=next==='tower2'?TOWER2_START:next==='tower'?(zone==='tower2'?TOWER_RETURN:TOWER_START):next==='city2'?CITY2_START:next==='city'?CITY_START:next==='forest'?(zone==='city2'?FOREST_CITY_RETURN:FOREST_START):zone==='city'?{x:0,z:21}:zone==='forest'?{x:20,z:0}:TOWER_GATE;
 return {zone:next,position:{...spawn}};
}
export const INTERACT_RANGE = 2.8;
export const ENCOUNTERS = [
  { id: 'moss', name: 'Моховой лис', x: -7, z: -3, color: '#b8e4a5', level: 1 },
  { id: 'ember', name: 'Пепельный волк', x: 9, z: -9, color: '#f5a46f', level: 2 },
] as const;
export const TOWER_ENCOUNTERS = [
  {id:'wisp',name:'Рунный дух',x:-5,z:1,color:'#b9b1ff',level:3},
  {id:'sentinel',name:'Кристальный дозорный',x:3,z:-8,color:'#79e2ec',level:4},
] as const;
export const TOWER2_ENCOUNTERS=[
 {id:'obsidian',name:'Обсидиановый страж',x:-5,z:1,color:'#f1a177',level:7},
 {id:'storm',name:'Буревой василиск',x:4,z:-7,color:'#e6cbff',level:8},
] as const;
export const TOWER3_ENCOUNTERS=[
 {id:'frost',name:'Ледяная рысь',x:-5,z:1,color:'#a5e8ff',level:9},
 {id:'glacier',name:'Снежный грифон',x:4,z:-7,color:'#d7f0ff',level:10},
] as const;
export const TOWER4_ENCOUNTERS=[
 {id:'cinder',name:'Лавовая саламандра',x:-5,z:1,color:'#ffb16b',level:11},
 {id:'basalt',name:'Базальтовый дракон',x:4,z:-7,color:'#e3a58a',level:12},
] as const;
export const TOWER5_ENCOUNTERS=[
 {id:'thorn',name:'Терновый олень',x:-5,z:1,color:'#a0c86c',level:13},
 {id:'ray',name:'Громовая манта',x:4,z:-7,color:'#f7db83',level:14},
] as const;
export const TOWER6_ENCOUNTERS=[
 {id:'tide',name:'Приливная черепаха',x:-5,z:1,color:'#65d9df',level:15},
 {id:'phoenix',name:'Пепельный феникс',x:4,z:-7,color:'#ffad75',level:16},
] as const;
export const TOWER7_ENCOUNTERS=[{id:'quartz',name:'Кварцевый носорог',x:-5,z:1,color:'#e6c6a9',level:17},{id:'harpy',name:'Штормовая гарпия',x:4,z:-7,color:'#b3d9ee',level:18}] as const;
export const TOWER8_ENCOUNTERS=[{id:'scarab',name:'Грозовой скарабей',x:-5,z:1,color:'#ecd775',level:19},{id:'leviathan',name:'Глубинный левиафан',x:4,z:-7,color:'#73c6df',level:20}] as const;
export const TOWER9_ENCOUNTERS=[{id:'eclipse',name:'Сумеречный сфинкс',x:-5,z:1,color:'#d6b7ef',level:21},{id:'iron',name:'Железный минотавр',x:4,z:-7,color:'#e6bc8a',level:22}] as const;
export const TOWER10_ENCOUNTERS=[{id:'aether',name:'Аэрион, хранитель печатей',x:0,z:-5,color:'#f7d991',level:24}] as const;
export const secondFloorUnlocked=(defeated:readonly string[])=>TOWER_ENCOUNTERS.every(e=>defeated.includes(e.id));
export const thirdFloorUnlocked=(d:readonly string[])=>secondFloorUnlocked(d)&&TOWER2_ENCOUNTERS.every(e=>d.includes(e.id));
export const fourthFloorUnlocked=(d:readonly string[])=>thirdFloorUnlocked(d)&&TOWER3_ENCOUNTERS.every(e=>d.includes(e.id));
export const fifthFloorUnlocked=(d:readonly string[])=>fourthFloorUnlocked(d)&&TOWER4_ENCOUNTERS.every(e=>d.includes(e.id));
export const sixthFloorUnlocked=(d:readonly string[])=>fifthFloorUnlocked(d)&&TOWER5_ENCOUNTERS.every(e=>d.includes(e.id));
export const seventhFloorUnlocked=(d:readonly string[])=>sixthFloorUnlocked(d)&&TOWER6_ENCOUNTERS.every(e=>d.includes(e.id));
export const eighthFloorUnlocked=(d:readonly string[])=>seventhFloorUnlocked(d)&&TOWER7_ENCOUNTERS.every(e=>d.includes(e.id));
export const ninthFloorUnlocked=(d:readonly string[])=>eighthFloorUnlocked(d)&&TOWER8_ENCOUNTERS.every(e=>d.includes(e.id));
export const tenthFloorUnlocked=(d:readonly string[])=>ninthFloorUnlocked(d)&&TOWER9_ENCOUNTERS.every(e=>d.includes(e.id));
export const towerCompleted=(d:readonly string[])=>tenthFloorUnlocked(d)&&TOWER10_ENCOUNTERS.every(e=>d.includes(e.id));
export const EXTRA_ENCOUNTERS = [
  {id:'spark',name:'Грозовой хорёк',x:-16,z:4,color:'#f9df76',level:3},
  {id:'stone',name:'Каменный барс',x:16,z:-9,color:'#d7aa83',level:4},
  {id:'gale',name:'Ветряной лис',x:12,z:13,color:'#c4eaf5',level:4},
] as const;
export type Encounter = typeof ENCOUNTERS[number] | typeof TOWER_ENCOUNTERS[number] | typeof EXTRA_ENCOUNTERS[number] | typeof FOREST_ENCOUNTERS[number] | typeof TOWER2_ENCOUNTERS[number] | typeof TOWER3_ENCOUNTERS[number] | typeof TOWER4_ENCOUNTERS[number] | typeof TOWER5_ENCOUNTERS[number] | typeof TOWER6_ENCOUNTERS[number] | typeof TOWER7_ENCOUNTERS[number] | typeof TOWER8_ENCOUNTERS[number] | typeof TOWER9_ENCOUNTERS[number] | typeof TOWER10_ENCOUNTERS[number];
export const OBSTACLES: Obstacle[] = [
  { x: 0, z: -20, radius: 3.2, kind: 'tower' },
  ...[[-15,-15],[-19,-8],[-14,1],[-19,8],[-12,14],[-20,18],[-7,21],[12,17],[19,12],[15,5],[20,-2],[17,-16],[11,-20],[-11,-20],[-5,-12],[5,-15],[-22,-19],[22,19]].map(([x,z])=>({x,z,radius:1.0,kind:'tree' as const})),
  ...[[-10,7],[7,10],[-13,-7],[13,-4],[5,-5],[-5,15]].map(([x,z])=>({x,z,radius:0.9,kind:'rock' as const})),
];
export const TOWER_OBSTACLES:Obstacle[]=[[-7,6],[7,6],[-7,-4],[7,-4],[-5,-10],[5,-10]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER2_OBSTACLES:Obstacle[]=[[-7,6],[7,6],[-8,-5],[8,-5],[-3,-3],[3,4]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER3_OBSTACLES:Obstacle[]=[[-8,6],[8,6],[-8,-5],[8,-5],[-3,-4],[3,4]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER4_OBSTACLES:Obstacle[]=[[-7,7],[7,7],[-8,-4],[8,-4],[-3,-5],[3,2]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER5_OBSTACLES:Obstacle[]=[[-8,7],[8,7],[-8,-5],[8,-5],[-3,-4],[3,3]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER6_OBSTACLES:Obstacle[]=[[-7,5],[7,5],[-8,-6],[8,-4],[-3,-5],[3,2]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER7_OBSTACLES:Obstacle[]=[[-8,6],[8,6],[-8,-5],[8,-5],[-3,-4],[3,4]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER8_OBSTACLES:Obstacle[]=[[-7,6],[7,6],[-8,-6],[8,-3],[-3,-5],[3,3]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER9_OBSTACLES:Obstacle[]=[[-8,6],[8,6],[-8,-5],[8,-5],[-3,-4],[3,4]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const TOWER10_OBSTACLES:Obstacle[]=[[-8,7],[8,7],[-9,-5],[9,-5],[-5,-10],[5,-10]].map(([x,z])=>({x,z,radius:1,kind:'pillar'}));
export const encountersFor=(zone:Zone):readonly Encounter[]=>isCity(zone)?[]:zone==='forest'?FOREST_ENCOUNTERS:zone==='tower10'?TOWER10_ENCOUNTERS:zone==='tower9'?TOWER9_ENCOUNTERS:zone==='tower8'?TOWER8_ENCOUNTERS:zone==='tower7'?TOWER7_ENCOUNTERS:zone==='tower6'?TOWER6_ENCOUNTERS:zone==='tower5'?TOWER5_ENCOUNTERS:zone==='tower4'?TOWER4_ENCOUNTERS:zone==='tower3'?TOWER3_ENCOUNTERS:zone==='tower2'?TOWER2_ENCOUNTERS:zone==='tower'?TOWER_ENCOUNTERS:[...ENCOUNTERS,...EXTRA_ENCOUNTERS];
export const limitFor=(zone:Zone)=>zone==='forest'?FOREST_LIMIT:isCity(zone)?CITY_LIMIT:isTower(zone)?TOWER_LIMIT:WORLD_LIMIT;
export const obstaclesFor=(zone:Zone)=>zone==='forest'?FOREST_OBSTACLES:zone==='city2'?CITY2_OBSTACLES:zone==='city'?CITY_OBSTACLES:zone==='tower10'?TOWER10_OBSTACLES:zone==='tower9'?TOWER9_OBSTACLES:zone==='tower8'?TOWER8_OBSTACLES:zone==='tower7'?TOWER7_OBSTACLES:zone==='tower6'?TOWER6_OBSTACLES:zone==='tower5'?TOWER5_OBSTACLES:zone==='tower4'?TOWER4_OBSTACLES:zone==='tower3'?TOWER3_OBSTACLES:zone==='tower2'?TOWER2_OBSTACLES:zone==='tower'?TOWER_OBSTACLES:OBSTACLES;
export const atGate=(pos:Point,zone:Zone)=>gateFor(pos,zone)!==null;;
export const towerUnlocked=(defeated:readonly string[],crafted:readonly string[])=>ENCOUNTERS.every(e=>defeated.includes(e.id))&&crafted.length>=1;
export function freePoint(p:Point,zone:Zone,radius=.42){const limit=limitFor(zone);return Math.abs(p.x)<=limit&&Math.abs(p.z)<=limit&&!obstaclesFor(zone).some(o=>Math.hypot(p.x-o.x,p.z-o.z)<o.radius+radius);}
export function movePlayer(pos: Point, dx: number, dz: number, dt: number, speed = 5,zone:Zone='clearing'): Point {
  const len = Math.hypot(dx,dz); if (!len || dt <= 0) return pos;
  const step = Math.min(dt, .05) * speed / Math.max(1,len);
  const limit=limitFor(zone),clamp = (n: number) => Math.max(-limit,Math.min(limit,n));
  const blocked = (x: number,z: number) => !freePoint({x,z},zone);
  let x=clamp(pos.x+dx*step), z=pos.z;
  if (blocked(x,z)) x=pos.x;
  z=clamp(pos.z+dz*step); if (blocked(x,z)) z=pos.z;
  return {x,z};
}
export function nearestEncounter(pos: Point, defeated: readonly string[],zone:Zone='clearing'): Encounter | null {
  let nearest: Encounter | null = null, distance = INTERACT_RANGE;
  for(const e of encountersFor(zone)) { const d=Math.hypot(pos.x-e.x,pos.z-e.z); if (!defeated.includes(e.id) && d<=distance) { nearest=e; distance=d; } }
  return nearest;
}
// Prefer a free point beside the hero; try alternative directions at obstacles and edges.
export function companionTarget(hero:Point,zone:Zone):Point {
  for(const [x,z] of [[-1.6,.65],[1.6,.65],[-1.6,-.65],[1.6,-.65],[0,1.7],[0,-1.7]]){const p={x:hero.x+x,z:hero.z+z};if(freePoint(p,zone))return p;}
  return {...hero};
}
export function followCompanion(p:Point,hero:Point,dt:number,zone:Zone):Point {
  const target=companionTarget(hero,zone),dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
  if(!freePoint(p,zone)||d>7)return target;
  if(d<.12||dt<=0)return p;
  const speed=Math.min(11,Math.max(3,d*4));const next=movePlayer(p,dx/d,dz/d,Math.min(dt,d/speed),speed,zone);
  // Avoid a permanent stall behind a pillar/tree. Snap only to a validated nearby target.
  if(d>.6&&Math.hypot(next.x-target.x,next.z-target.z)>=d-.0001)return target;
  return next;
}

// Fast travel uses permanent victories, not the current encounter reset list.
export function clearedTowerFloors(defeated:readonly string[]):number {
  let count=0;
  for(const zone of TOWER_ZONES){if(!encountersFor(zone).every(e=>defeated.includes(e.id)))break;count++;}
  return count;
}
export function canOpenTowerTravel(zone:Zone,position:Point,defeated:readonly string[],crafted:readonly string[],inBattle=false):boolean {
  if(inBattle)return false;
  return isTower(zone)||(zone==='clearing'&&gateFor(position,zone)==='tower'&&towerUnlocked(defeated,crafted));
}
// 0 means the entrance outside. Only completed floors may be selected.
export function towerFastDestination(zone:Zone,position:Point,target:number,defeated:readonly string[],crafted:readonly string[],inBattle=false):{zone:Zone;position:Point}|null {
  if(!canOpenTowerTravel(zone,position,defeated,crafted,inBattle)||!Number.isInteger(target))return null;
  if(target===0)return isTower(zone)?{zone:'clearing',position:{...TOWER_GATE}}:null;
  if(target<1||target>clearedTowerFloors(defeated)||!towerUnlocked(defeated,crafted))return null;
  const next=TOWER_ZONES[target-1];
  if(next===zone)return null;
  const spawn={...TOWER_RETURN};
  return freePoint(spawn,next)?{zone:next,position:spawn}:null;
}
