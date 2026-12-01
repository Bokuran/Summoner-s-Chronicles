import {validSummoner,summonerBonus} from './summoner.ts';
import {REGIONS,WAYPOINTS,TREASURES,treasureMaterials,type Exploration} from './exploration.ts';
import {HUNT_LIMIT,LOOT_RULES,huntMaterials} from './loot.ts';
import type {Respawns} from './hunting.ts';
import { validStoryStep } from './story.ts';
import { validCombat, type Tactics } from './tactics.ts';
import { QUEST_IDS, LEGACY_QUEST_IDS, QUESTS, questProgress, requiredContracts, type QuestId } from './quests.ts';
import { goldBalance, potionCount, POTION_HERBS, MARKET_ITEMS, MARKET_MATERIALS, type Economy, type TradeId } from './economy.ts';
import { BEASTS, ENEMIES, XP_REWARDS, initialProgress, createBattle, scaledBeast, MAX_ENERGY, SKILL_COOLDOWN, COOLDOWN_SKILLS, hasWeaponSkill, skillRule, type ExtraSkill, type Battle, type BeastId, type EnemyId, type Health, type Progress } from './battle.ts';
import { ITEMS, ALL_RESOURCES, RARE_FOREST_RESOURCES, RESOURCE_HARVEST_LIMIT, emptyBag, type Bag, type ItemId, type Resource } from './inventory.ts';
import { RECIPES, SLOT_NAMES, gearUpgradeCost, MAX_GEAR_UPGRADE, type GearId, type Slot, type Loadout } from './equipment.ts';
import { NEW_GAME_START, START, TOWER_START, TOWER2_START, CITY_START, CITY2_START, FOREST_START, freePoint, towerUnlocked, secondFloorUnlocked, thirdFloorUnlocked, fourthFloorUnlocked, fifthFloorUnlocked, sixthFloorUnlocked, seventhFloorUnlocked, eighthFloorUnlocked, ninthFloorUnlocked, tenthFloorUnlocked, isTower, encountersFor, type Point, type Zone } from './world.ts';
export const LEGACY_SAVE_KEY='card-game-v2.save';
export const PREVIOUS_SAVE_KEY='card-game-v2.balance-v1.save';
export const PRE_HUNT_SAVE_KEY='card-game-v2.story-v1.save';
export const PRE_LOOT_SAVE_KEY='card-game-v2.hunting-v1.save';
export const PRE_RESOURCE_SAVE_KEY='card-game-v2.loot-v1.save';
export const PRE_GEAR_SAVE_KEY='card-game-v2.resources-v1.save';
export const PRE_EXPLORATION_SAVE_KEY='card-game-v2.gear-v2.save';
export const PRE_SUMMONER_SAVE_KEY='card-game-v2.exploration-v1.save';
export const PRE_STABILITY_SAVE_KEY='card-game-v2.summoner-v1.save';
export const SAVE_KEY='card-game-v2.stability-v1.save';
export const SAVE_SCHEMA=19;
export type Snapshot={zone:Zone;position:Point;progress:Progress;team:BeastId[];health:Health;cleared:string[];respawns?:Respawns;bag:Bag;battle:Battle|null};
export type StoragePort=Pick<Storage,'getItem'|'setItem'>;
export type LoadResult={snapshot:Snapshot;status:'new'|'loaded'|'invalid'|'unavailable'};
export function freshSnapshot(zone:'city'|'clearing'='city'):Snapshot {return {zone,position:{...(zone==='city'?NEW_GAME_START:START)},progress:{...initialProgress,cards:['aqua'],defeated:[],beastXp:{aqua:0}},team:['aqua'],health:{},cleared:[],bag:emptyBag(),battle:null};}
const obj=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const own=(x:object,k:unknown):k is string=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(x,k);
const int=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
const list=(x:unknown,allowed:readonly string[]):x is string[]=>Array.isArray(x)&&x.every(v=>typeof v==='string'&&allowed.includes(v))&&new Set(x).size===x.length;
function assert(value:unknown):asserts value {if(!value)throw new Error('Invalid save');}
const beastIds=Object.keys(BEASTS),enemyIds=Object.keys(ENEMIES),gearIds=Object.keys(RECIPES);
export function encodeSave(s:Snapshot):string {return JSON.stringify({schema:SAVE_SCHEMA,...s});}
export function decodeSave(raw:string):Snapshot {
  const s:unknown=JSON.parse(raw);assert(obj(s)&&(s.schema===1||s.schema===2||s.schema===3||s.schema===4||s.schema===5||(s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===14||s.schema===15||s.schema===16||s.schema===17||s.schema===18||s.schema===SAVE_SCHEMA)))))))));
  const sourceSchema=s.schema;if(s.schema===14||s.schema===15||s.schema===16||s.schema===17||s.schema===18)s.schema=SAVE_SCHEMA;
  assert(obj(s.progress));const p=s.progress;assert(list(p.defeated,enemyIds)&&list(p.cards,beastIds));
  assert((s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))||!p.cards.some(id=>['frost','glacier','cinder','basalt'].includes(id)));
  assert((s.schema===13||s.schema===SAVE_SCHEMA)||!p.cards.some(id=>['thorn','ray','tide','phoenix','quartz','harpy','scarab','leviathan','eclipse','iron','aether'].includes(id)));
  const hunting=s.schema===SAVE_SCHEMA;
  const xp=p.defeated.reduce((n,id)=>n+XP_REWARDS[id as EnemyId],0);
  assert(p.xp===xp&&p.cards.includes('aqua')&&p.cards.every(id=>id==='aqua'||p.defeated instanceof Array&&p.defeated.includes(id))&&(hunting||p.cards.length===p.defeated.length+1));
  const beastXp:Progress['beastXp']={};
  if((s.schema===3||s.schema===4||s.schema===5||(s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))))){assert(obj(p.beastXp));assert(Object.keys(p.beastXp).length===p.cards.length);for(const id of p.cards){const value=p.beastXp[id];assert(int(value,0,xp+Math.max(440,(BEASTS[id as BeastId].level-1)*40)));beastXp[id as BeastId]=value;}}
  else for(const id of p.cards)beastXp[id as BeastId]=xp;
  const progress:Progress={xp,cards:p.cards,defeated:p.defeated,beastXp};
  assert(list(s.team,p.cards)&&s.team.length>=1&&s.team.length<=3);const team=s.team as BeastId[];
  assert(obj(s.health));const health:Health={};for(const [id,n] of Object.entries(s.health)){assert(p.cards.includes(id)&&int(n,0,scaledBeast(id as BeastId,progress).hp));health[id as BeastId]=n;}
  assert(list(s.cleared,p.defeated));const cleared=s.cleared;
  let respawns:Respawns|undefined;
  if(s.respawns!==undefined){assert(hunting&&obj(s.respawns));respawns={};for(const [id,until] of Object.entries(s.respawns)){assert(progress.defeated.includes(id)&&int(until,0,Number.MAX_SAFE_INTEGER));respawns[id as EnemyId]=until;}}
  assert(obj(s.bag));const b=s.bag;assert(obj(b.items)&&list(b.gathered,ALL_RESOURCES.map(r=>r.id))&&list(b.rewarded,['moss','ember'])&&list(b.crafted,gearIds)&&obj(b.equipment));
  assert(s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA)))||b.crafted.every(id=>['claws','armor','crystal','charm'].includes(id)));
  const bag:Bag={items:{},gathered:b.gathered,rewarded:b.rewarded,crafted:b.crafted as GearId[],equipment:{}};
  for(const [id,n] of Object.entries(b.items)){assert(own(ITEMS,id)&&int(n,0,(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))?10000000:16));bag.items[id as ItemId]=n;}
  assert(bag.rewarded.every(id=>progress.defeated.includes(id))&&progress.defeated.filter(id=>id==='moss'||id==='ember').every(id=>bag.rewarded.includes(id)));
  if(b.hunts!==undefined){assert((sourceSchema===15||sourceSchema===16||sourceSchema===17||sourceSchema===18||sourceSchema===SAVE_SCHEMA)&&obj(b.hunts));bag.hunts={};for(const [id,r] of Object.entries(b.hunts)){assert(own(LOOT_RULES,id)&&progress.defeated.includes(id)&&obj(r)&&int(r.wins,1,HUNT_LIMIT)&&int(r.repeats,0,r.wins)&&r.wins-r.repeats<=1&&int(r.drops,0,r.wins-(id==='moss'||id==='ember'?r.wins-r.repeats:0)));bag.hunts[id as EnemyId]={wins:r.wins,repeats:r.repeats,drops:r.drops};}}
  if(b.resourceHarvests!==undefined){assert((sourceSchema===16||sourceSchema===17||sourceSchema===18||sourceSchema===SAVE_SCHEMA)&&obj(b.resourceHarvests));bag.resourceHarvests={};for(const [id,value] of Object.entries(b.resourceHarvests)){assert(bag.gathered.includes(id)&&obj(value)&&int(value.count,1,RESOURCE_HARVEST_LIMIT)&&int(value.readyAt,0,Number.MAX_SAFE_INTEGER));bag.resourceHarvests[id as Resource['id']]={count:value.count,readyAt:value.readyAt};}}
  if(b.exploration!==undefined){const e=b.exploration;assert((sourceSchema===18||sourceSchema===SAVE_SCHEMA)&&obj(e)&&list(e.visited,REGIONS)&&list(e.waypoints,WAYPOINTS.map(w=>w.id))&&list(e.treasures,TREASURES.map(t=>t.id)));const exploration=e as unknown as Exploration;assert(WAYPOINTS.every(w=>!exploration.waypoints.includes(w.id)||exploration.visited.includes(w.zone))&&TREASURES.every(t=>!exploration.treasures.includes(t.id)||exploration.visited.includes(t.zone)));bag.exploration={visited:[...exploration.visited],waypoints:[...exploration.waypoints],treasures:[...exploration.treasures]};}
  if(b.summoner!==undefined){assert(sourceSchema===SAVE_SCHEMA&&validSummoner(b.summoner,progress));bag.summoner={ranks:{...b.summoner.ranks},specialization:b.summoner.specialization};}
  // Reconcile material balances against gathered nodes, trophies and known recipes.
  const totals:Partial<Record<ItemId,number>>={};for(const r of ALL_RESOURCES)if(bag.gathered.includes(r.id))totals[r.kind]=(totals[r.kind]??0)+r.amount*(bag.resourceHarvests?.[r.id]?.count??1);
  if(bag.rewarded.includes('moss'))totals.mossEssence=1;if(bag.rewarded.includes('ember'))totals.fireEssence=1;
  for(const [id,n] of Object.entries(huntMaterials(bag.hunts))){const key=id as ItemId;totals[key]=(totals[key]??0)+n;}
  for(const [id,n] of Object.entries(treasureMaterials(bag))){const key=id as ItemId;totals[key]=(totals[key]??0)+n;}
  for(const id of bag.crafted)for(const [k,n] of Object.entries(RECIPES[id].cost)){const key=k as ItemId;totals[key]=(totals[key]??0)-n;}
  if(b.gearUpgrades!==undefined){assert((sourceSchema===17||sourceSchema===18||sourceSchema===SAVE_SCHEMA)&&obj(b.gearUpgrades));bag.gearUpgrades={};for(const [id,n] of Object.entries(b.gearUpgrades)){assert(bag.crafted.includes(id as GearId)&&int(n,1,MAX_GEAR_UPGRADE));bag.gearUpgrades[id as GearId]=n;for(let level=1;level<=n;level++)for(const [k,c] of Object.entries(gearUpgradeCost(id as GearId,level))){const key=k as ItemId;totals[key]=(totals[key]??0)-c;}}}
  if((s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA)))))&&b.quests!==undefined){
    const q=b.quests;assert(obj(q)&&list(q.accepted,QUEST_IDS)&&list(q.claimed,q.accepted));
    bag.quests={accepted:q.accepted as QuestId[],claimed:q.claimed as QuestId[]};
    assert(bag.quests.accepted.every(id=>bag.quests!.claimed.filter(other=>other!==id).length>=requiredContracts(id)));
    assert(bag.quests.claimed.every((id,index)=>index>=requiredContracts(id)&&questProgress(id,bag,progress)>=QUESTS[id].goal));
  }
  if(b.storyStep!==undefined){assert((s.schema===13||s.schema===SAVE_SCHEMA)&&validStoryStep(b.storyStep,bag,progress));bag.storyStep=b.storyStep;}
  if((s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))&&b.economy!==undefined){
    const e=b.economy;assert(obj(e)&&obj(e.bought)&&obj(e.sold)&&int(e.used,0,1000000));
    const ledger:Economy={bought:{},sold:{},used:e.used};
    for(const mode of ['bought','sold'] as const)for(const [id,n] of Object.entries(e[mode] as Record<string,unknown>)){
      assert((MARKET_ITEMS as readonly string[]).includes(id)&&int(n,1,1000000));ledger[mode][id as TradeId]=n;
    }
    if(e.brewed!==undefined){assert((s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))&&int(e.brewed,1,1000000));ledger.brewed=e.brewed;}
    bag.economy=ledger;
    for(const id of MARKET_MATERIALS)totals[id]=(totals[id]??0)+(ledger.bought[id]??0)-(ledger.sold[id]??0);
    totals.herb=(totals.herb??0)-(ledger.brewed??0)*POTION_HERBS;
    assert(goldBalance(bag,progress)>=0&&potionCount(bag)>=0);
  }
  for(const k of Object.keys(ITEMS) as ItemId[])assert((totals[k]??0)===(bag.items[k]??0));
  const worn=new Set<string>();for(const [id,gear] of Object.entries(b.equipment)){assert(p.cards.includes(id)&&obj(gear));const loadout:Loadout={};for(const [slot,g] of Object.entries(gear)){assert(own(SLOT_NAMES,slot)&&typeof g==='string'&&bag.crafted.includes(g as GearId)&&RECIPES[g as GearId].slot===slot&&!worn.has(g));worn.add(g);loadout[slot as Slot]=g as GearId;}bag.equipment[id as BeastId]=loadout;}
  assert(s.zone==='clearing'||s.zone==='tower'||((s.schema===4||s.schema===5||(s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))))&&s.zone==='city')||((s.schema===5||(s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))))&&s.zone==='forest')||((s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA)))))))&&s.zone==='tower2')||((s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA)))&&s.zone==='city2')||((s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))&&(s.zone==='tower3'||s.zone==='tower4'))||((s.schema===13||s.schema===SAVE_SCHEMA)&&(s.zone==='tower5'||s.zone==='tower6'||s.zone==='tower7'||s.zone==='tower8'||s.zone==='tower9'||s.zone==='tower10')));const zone=s.zone;assert(!isTower(zone)||towerUnlocked(progress.defeated,bag.crafted));assert(zone!=='tower2'||secondFloorUnlocked(progress.defeated));assert(zone!=='tower3'||thirdFloorUnlocked(progress.defeated));assert(zone!=='tower4'||fourthFloorUnlocked(progress.defeated));assert(zone!=='tower5'||fifthFloorUnlocked(progress.defeated));assert(zone!=='tower6'||sixthFloorUnlocked(progress.defeated));assert(zone!=='tower7'||seventhFloorUnlocked(progress.defeated));assert(zone!=='tower8'||eighthFloorUnlocked(progress.defeated));assert(zone!=='tower9'||ninthFloorUnlocked(progress.defeated));assert(zone!=='tower10'||tenthFloorUnlocked(progress.defeated));assert(!progress.defeated.includes('aether')||tenthFloorUnlocked(progress.defeated));
  assert(obj(s.position)&&finite(s.position.x)&&finite(s.position.z));let position={x:s.position.x,z:s.position.z};if(!freePoint(position,zone))position={...(zone==='forest'?FOREST_START:zone==='city2'?CITY2_START:zone==='city'?CITY_START:(isTower(zone)&&zone!=='tower')?TOWER2_START:zone==='tower'?TOWER_START:START)};
  let battle:Battle|null=null;
  if(s.battle!==null){const r=s.battle;assert(obj(r)&&obj(r.enemy)&&own(ENEMIES,r.enemy.id)&&encountersFor(zone).some(e=>e.id===(r.enemy as Record<string,unknown>).id));const enemyId=r.enemy.id as EnemyId;
    assert((hunting||!cleared.includes(enemyId))&&Array.isArray(r.team)&&r.team.length===team.length&&int(r.turn,1,1000000)&&int(r.enemyHp,0,ENEMIES[enemyId].hp)&&typeof r.activeId==='string'&&team.includes(r.activeId as BeastId));
    const base=createBattle(enemyId,progress,team,health,bag.equipment,bag.gearUpgrades,summonerBonus(bag.summoner));const roster=base.team.map((f,i)=>{const a=(r.team as unknown[])[i];assert(obj(a)&&a.id===f.id&&int(a.hp,0,f.hp)&&int(a.energy,0,MAX_ENERGY)&&int(a.cooldown,0,SKILL_COOLDOWN));const next={...f,hp:a.hp,energy:a.energy,cooldown:a.cooldown};if(a.extraCooldowns!==undefined){assert(obj(a.extraCooldowns));const cds:Partial<Record<ExtraSkill,number>>={};for(const [k,v] of Object.entries(a.extraCooldowns)){if((s.schema===1||s.schema===2)&&k==='quick'){assert(int(v,1,1));continue;}assert(COOLDOWN_SKILLS.some(x=>x===k)&&int(v,1,skillRule(f.beast,k as ExtraSkill).cd)&&(k!=='weapon'||hasWeaponSkill(f.beast)));cds[k as ExtraSkill]=v;}if(Object.keys(cds).length)next.extraCooldowns=cds;}return next;});
    const activeId=r.activeId as BeastId;const active=roster.find(f=>f.id===activeId)!;const status=r.enemyHp===0?'victory':roster.every(f=>f.hp===0)?'defeat':'active';assert(r.status===status&&(status!=='victory'||active.hp>0));
    assert(Array.isArray(r.log)&&r.log.length>0&&r.log.every(x=>typeof x==='string')&&(r.lastAction===null||r.lastAction==='attack'||r.lastAction==='skill'||r.lastAction==='guard'||r.lastAction==='switch'||COOLDOWN_SKILLS.some(x=>x===r.lastAction)||((s.schema===1||s.schema===2)&&r.lastAction==='quick')));
    let deployed:BeastId[];if((s.schema===3||s.schema===4||s.schema===5||(s.schema===6||(s.schema===7||(s.schema===8||(s.schema===9||s.schema===10||(s.schema===11||(s.schema===12||(s.schema===13||s.schema===SAVE_SCHEMA))))))))){assert(list(r.deployed,team)&&r.deployed.includes(activeId));deployed=r.deployed as BeastId[];}else{deployed=[activeId];}
    battle={...base,team:roster,deployed,activeId,ally:active.beast,allyHp:active.hp,energy:active.energy,cooldown:active.cooldown,enemyHp:r.enemyHp,turn:r.turn,status,log:r.log.slice(-100),lastAction:(r.lastAction==='quick'?null:r.lastAction) as Battle["lastAction"]};
    if(r.captureRoll!==undefined){assert(hunting&&finite(r.captureRoll)&&r.captureRoll>=0&&r.captureRoll<1);battle.captureRoll=r.captureRoll;}
    if(r.lootRoll!==undefined){assert((sourceSchema===15||sourceSchema===16||sourceSchema===17||sourceSchema===18||sourceSchema===SAVE_SCHEMA)&&finite(r.lootRoll)&&r.lootRoll>=0&&r.lootRoll<1);battle.lootRoll=r.lootRoll;}
    if(r.tactics!==undefined){const t=r.tactics;assert(obj(t)&&obj(t.allies)&&validCombat(t.enemy,base.enemy.hp)&&int(t.enemyEnergy,0,MAX_ENERGY)&&obj(t.enemyCd));
      assert(Object.keys(t.allies).length===roster.length);for(const f of roster)assert(validCombat(t.allies[f.id],f.beast.hp));
      for(const [k,v] of Object.entries(t.enemyCd))assert(['skill','heavy','ward'].includes(k)&&int(v,1,k==='heavy'?3:2));
      battle.tactics=t as unknown as Tactics;
    }

  }
  return {zone,position,progress,team,health,cleared,bag,battle,...(respawns!==undefined?{respawns}:{})};
}
export function loadSave(storage:StoragePort):LoadResult {let raw:string|null;try{raw=storage.getItem(SAVE_KEY)??storage.getItem(PRE_STABILITY_SAVE_KEY)??storage.getItem(PRE_SUMMONER_SAVE_KEY)??storage.getItem(PRE_EXPLORATION_SAVE_KEY)??storage.getItem(PRE_GEAR_SAVE_KEY)??storage.getItem(PRE_RESOURCE_SAVE_KEY)??storage.getItem(PRE_LOOT_SAVE_KEY)??storage.getItem(PRE_HUNT_SAVE_KEY);}catch{return {snapshot:freshSnapshot(),status:'unavailable'};}if(raw===null)return {snapshot:freshSnapshot(),status:'new'};try{return {snapshot:decodeSave(raw),status:'loaded'};}catch{return {snapshot:freshSnapshot(),status:'invalid'};}}
export function writeSave(storage:StoragePort,s:Snapshot):boolean {try{const raw=encodeSave(s);decodeSave(raw);const old=storage.getItem(SAVE_KEY)??storage.getItem(PRE_STABILITY_SAVE_KEY)??storage.getItem(PRE_SUMMONER_SAVE_KEY)??storage.getItem(PRE_EXPLORATION_SAVE_KEY)??storage.getItem(PRE_GEAR_SAVE_KEY)??storage.getItem(PRE_RESOURCE_SAVE_KEY)??storage.getItem(PRE_LOOT_SAVE_KEY)??storage.getItem(PRE_HUNT_SAVE_KEY);let previousSchema:unknown;try{previousSchema=old?JSON.parse(old).schema:undefined;}catch{/* invalid previous record */}if(old&&typeof previousSchema==='number'&&previousSchema<=13){if(storage.getItem(SAVE_KEY+'.v0.0.35-backup')===null){try{if(JSON.parse(old).schema===13){decodeSave(old);storage.setItem(SAVE_KEY+'.v0.0.35-backup',old);}}catch{/* invalid prior record */}}if(storage.getItem(SAVE_KEY+'.v0.0.34-backup')===null){try{decodeSave(old);storage.setItem(SAVE_KEY+'.v0.0.34-backup',old);}catch{/* invalid prior record */}}if(storage.getItem(SAVE_KEY+'.v0.0.33-backup')===null){try{const prior=decodeSave(old);if(!prior.bag.gathered.some(id=>RARE_FOREST_RESOURCES.some(r=>r.id===id)))storage.setItem(SAVE_KEY+'.v0.0.33-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.32-backup')===null){try{const prior=decodeSave(old);if(!prior.bag.crafted.some(id=>['runeblade','runeguard','starcore','oathring'].includes(id))&&!['silver','rune'].some(id=>Object.hasOwn(prior.bag.economy?.bought??{},id)||Object.hasOwn(prior.bag.economy?.sold??{},id)||Object.hasOwn(prior.bag.items,id)))storage.setItem(SAVE_KEY+'.v0.0.32-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.31-backup')===null){try{const prior=decodeSave(old);if((prior.bag.quests?.accepted??[]).every(id=>(LEGACY_QUEST_IDS as readonly string[]).includes(id)))storage.setItem(SAVE_KEY+'.v0.0.31-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.30-backup')===null){try{const prior=decodeSave(old);if(prior.bag.storyStep===undefined)storage.setItem(SAVE_KEY+'.v0.0.30-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.29-backup')===null){try{const prior=decodeSave(old);if(!prior.progress.cards.includes('aether')&&prior.zone!=='tower10'&&prior.battle?.enemy.id!=='aether')storage.setItem(SAVE_KEY+'.v0.0.29-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.28-backup')===null){try{const prior=decodeSave(old);if(!prior.progress.cards.some(id=>['eclipse','iron'].includes(id))&&prior.zone!=='tower9'&&!['eclipse','iron'].includes(prior.battle?.enemy.id??''))storage.setItem(SAVE_KEY+'.v0.0.28-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.27-backup')===null){try{const prior=decodeSave(old);if(!prior.progress.cards.some(id=>['quartz','harpy','scarab','leviathan'].includes(id))&&!['tower7','tower8'].includes(prior.zone)&&!['quartz','harpy','scarab','leviathan'].includes(prior.battle?.enemy.id??''))storage.setItem(SAVE_KEY+'.v0.0.27-backup',old);}catch{/* invalid prior */}}if(storage.getItem(SAVE_KEY+'.v0.0.26-backup')===null){try{const prior=decodeSave(old);if(!prior.bag.gathered.some(id=>id.startsWith('forest-')))storage.setItem(SAVE_KEY+'.v0.0.26-backup',old);}catch{/* invalid prior record */}}if(storage.getItem(SAVE_KEY+'.v0.0.25-backup')===null){try{const prior=decodeSave(old);if(!prior.progress.cards.some(id=>['thorn','ray','tide','phoenix'].includes(id))&&prior.zone!=='tower5'&&prior.zone!=='tower6')storage.setItem(SAVE_KEY+'.v0.0.25-backup',old);}catch{/* Do not copy invalid record. */}}let schema:unknown;try{schema=JSON.parse(old).schema;}catch{/* invalid legacy record */}const backup=schema===1?'.v0.0.8-backup':schema===2?'.v0.0.9-backup':schema===3?'.v0.0.10-backup':schema===4?'.v0.0.11-backup':schema===5?'.v0.0.12-backup':schema===6?'.v0.0.13-backup':schema===7?'.v0.0.15-backup':schema===8?'.v0.0.16-backup':schema===9?'.v0.0.17-backup':schema===10?'.v0.0.18-backup':schema===11?'.v0.0.19-backup':schema===12?'.v0.0.20-backup':null;if(backup&&storage.getItem(SAVE_KEY+backup)===null)storage.setItem(SAVE_KEY+backup,old);}storage.setItem(SAVE_KEY,raw);return true;}catch{return false;}}
export function browserLoad():LoadResult {try{return loadSave(window.localStorage);}catch{return {snapshot:freshSnapshot(),status:'unavailable'};}}
export function browserWrite(s:Snapshot):boolean {try{return writeSave(window.localStorage,s);}catch{return false;}}
