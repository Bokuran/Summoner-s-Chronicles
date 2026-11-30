import {BEASTS, type BeastId, type EnemyId, type Element, type Progress} from './battle.ts';
import {captureChance, respawnRemaining, respawnSeconds, type Respawns} from './hunting.ts';
import {LOOT_RULES, repeatGold, type HuntLedger} from './loot.ts';
import {encountersFor, TOWER_ZONES, floorName, floorNumber, type Zone} from './world.ts';
const zones:Zone[]=['clearing','forest',...TOWER_ZONES];
export const BESTIARY_IDS:BeastId[]=['aqua',...zones.flatMap(z=>encountersFor(z).map(e=>e.id))];
export const habitat=(id:BeastId):string=>{
 if(id==='aqua')return 'Стартовый призыв · Рассветная гавань';
 const zone=zones.find(z=>encountersFor(z).some(e=>e.id===id));
 return zone==='clearing'?'Поляна пробуждения':zone==='forest'?'Шепчущий лес':zone?`Башня · этаж ${floorNumber(zone)} · ${floorName(zone)}`:'Неизвестно';
};
export function bestiaryEntry(id:BeastId,progress:Progress,hunts:HuntLedger={},respawns:Respawns={},now=0){
 const owned=progress.cards.includes(id), defeated=progress.defeated.includes(id), known=owned||defeated;
 const enemy=id==='aqua'?null:id as EnemyId, record=enemy?hunts[enemy]:undefined;
 // A first win prior to the ledger is confirmed by permanent progression. Older repeats are unknowable.
 const historical=!!enemy&&defeated&&(!record||record.wins===record.repeats);
 const wins=(record?.wins??0)+(historical?1:0);
 const beast=BEASTS[id];
 return {id,known,owned,wins,historical,recordedWins:record?.wins??0,repeats:record?.repeats??0,drops:record?.drops??0,
  beast,habitat:habitat(id),cardChance:enemy?captureChance(beast.rarity):null,loot:enemy?LOOT_RULES[enemy]:null,
  firstGuaranteed:enemy==='moss'||enemy==='ember',repeatGold:enemy?repeatGold(enemy):0,respawn:enemy?respawnSeconds(beast.rarity):0,
  remaining:enemy?respawnRemaining(respawns,enemy,now):0};
}
export type BestiaryFilter={query:string;state:'all'|'known'|'missing'|'owned'|'unknown';element:Element|'all';rarity:string};
export function filterBestiary(progress:Progress,filter:BestiaryFilter):BeastId[]{
 const query=filter.query.trim().toLocaleLowerCase('ru');
 return BESTIARY_IDS.filter(id=>{
  const known=progress.cards.includes(id)||progress.defeated.includes(id),owned=progress.cards.includes(id),b=BEASTS[id];
  if(filter.state==='known'&&!known||filter.state==='missing'&&(!known||owned)||filter.state==='owned'&&!owned||filter.state==='unknown'&&known)return false;
  if(!known)return !query&&filter.element==='all'&&filter.rarity==='all';
  return (!query||b.name.toLocaleLowerCase('ru').includes(query))&&(filter.element==='all'||filter.element===b.element)&&(filter.rarity==='all'||filter.rarity===b.rarity);
 });
}
