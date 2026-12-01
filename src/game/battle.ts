import type {SummonerBonus} from './summoner.ts';
import {captureChance} from './hunting.ts';
import { MOVES, PASSIVES, emptyCombat, isInnate, type CombatState, type Tactics, type Effect, type Innate } from './tactics.ts';
export { MOVES, PASSIVES, combatLabels } from './tactics.ts';
import { weaponSkill, withGear, type Equipment, type Loadout, type GearUpgrades } from './equipment.ts';
export type Element = 'water' | 'nature' | 'fire' | 'lightning' | 'earth' | 'air';
export type ExtraSkill = 'heavy' | 'ward' | 'weapon';
export type Action = 'attack' | 'skill' | 'guard' | ExtraSkill;
export type BeastId = 'aqua' | 'moss' | 'ember' | 'wisp' | 'sentinel' | 'spark' | 'stone' | 'gale' | 'fern' | 'moon' | 'obsidian' | 'storm' | 'frost' | 'glacier' | 'cinder' | 'basalt' | 'thorn' | 'ray' | 'tide' | 'phoenix' | 'quartz' | 'harpy' | 'scarab' | 'leviathan' | 'eclipse' | 'iron' | 'aether';
export type EnemyId = 'moss' | 'ember' | 'wisp' | 'sentinel' | 'spark' | 'stone' | 'gale' | 'fern' | 'moon' | 'obsidian' | 'storm' | 'frost' | 'glacier' | 'cinder' | 'basalt' | 'thorn' | 'ray' | 'tide' | 'phoenix' | 'quartz' | 'harpy' | 'scarab' | 'leviathan' | 'eclipse' | 'iron' | 'aether';
export type Beast = { id: string; name: string; element: Element; hp: number; attack: number; defense: number; level: number; rarity: string; gear?: Loadout };
export const ALLY: Beast = { id:'aqua', name:'Лазурный дух', element:'water', hp:84, attack:16, defense:5, level:1, rarity:'Обычный' };
export const ENEMIES: Record<EnemyId, Beast> = {
  moss:{id:'moss', name:'Моховой лис', element:'nature', hp:55, attack:12, defense:4, level:1, rarity:'Необычный'},
  ember:{id:'ember', name:'Пепельный волк', element:'fire', hp:86, attack:19, defense:7, level:2, rarity:'Редкий'},
  wisp:{id:'wisp',name:'Рунный дух',element:'fire',hp:100,attack:22,defense:8,level:3,rarity:'Редкий'},
  sentinel:{id:'sentinel',name:'Кристальный дозорный',element:'water',hp:126,attack:25,defense:10,level:4,rarity:'Эпический'},
  spark:{id:'spark',name:'Грозовой хорёк',element:'lightning',hp:96,attack:24,defense:7,level:3,rarity:'Редкий'},
  stone:{id:'stone',name:'Каменный барс',element:'earth',hp:125,attack:22,defense:12,level:4,rarity:'Редкий'},
  gale:{id:'gale',name:'Ветряной лис',element:'air',hp:108,attack:27,defense:8,level:4,rarity:'Редкий'},
  fern:{id:'fern',name:'Папоротниковый хранитель',element:'nature',hp:145,attack:29,defense:13,level:5,rarity:'Редкий'},
  moon:{id:'moon',name:'Лунный шакал',element:'air',hp:158,attack:34,defense:11,level:6,rarity:'Эпический'},
  obsidian:{id:'obsidian',name:'Обсидиановый страж',element:'earth',hp:176,attack:32,defense:17,level:7,rarity:'Эпический'},
  storm:{id:'storm',name:'Буревой василиск',element:'lightning',hp:184,attack:37,defense:14,level:8,rarity:'Эпический'},
  frost:{id:'frost',name:'Ледяная рысь',element:'water',hp:210,attack:41,defense:17,level:9,rarity:'Эпический'},
  glacier:{id:'glacier',name:'Снежный грифон',element:'air',hp:225,attack:44,defense:18,level:10,rarity:'Эпический'},
  cinder:{id:'cinder',name:'Лавовая саламандра',element:'fire',hp:245,attack:48,defense:20,level:11,rarity:'Эпический'},
  thorn:{id:'thorn',name:'Терновый олень',element:'nature',hp:284,attack:51,defense:23,level:13,rarity:'Эпический'},
  ray:{id:'ray',name:'Громовая манта',element:'lightning',hp:295,attack:55,defense:22,level:14,rarity:'Эпический'},
  tide:{id:'tide',name:'Приливная черепаха',element:'water',hp:340,attack:54,defense:30,level:15,rarity:'Легендарный'},
  phoenix:{id:'phoenix',name:'Пепельный феникс',element:'fire',hp:315,attack:62,defense:24,level:16,rarity:'Легендарный'},
  quartz:{id:'quartz',name:'Кварцевый носорог',element:'earth',hp:350,attack:65,defense:32,level:17,rarity:'Легендарный'},
  harpy:{id:'harpy',name:'Штормовая гарпия',element:'air',hp:325,attack:70,defense:26,level:18,rarity:'Эпический'},
  scarab:{id:'scarab',name:'Грозовой скарабей',element:'lightning',hp:370,attack:72,defense:31,level:19,rarity:'Легендарный'},
  leviathan:{id:'leviathan',name:'Глубинный левиафан',element:'water',hp:400,attack:75,defense:33,level:20,rarity:'Легендарный'},
  eclipse:{id:'eclipse',name:'Сумеречный сфинкс',element:'air',hp:415,attack:77,defense:32,level:21,rarity:'Легендарный'},
  aether:{id:'aether',name:'Аэрион, хранитель печатей',element:'air',hp:560,attack:86,defense:38,level:24,rarity:'Мифический'},
  iron:{id:'iron',name:'Железный минотавр',element:'earth',hp:445,attack:79,defense:37,level:22,rarity:'Легендарный'},
  basalt:{id:'basalt',name:'Базальтовый дракон',element:'earth',hp:270,attack:49,defense:24,level:12,rarity:'Легендарный'},
};
export const BEASTS: Record<BeastId, Beast> = {aqua:ALLY,...ENEMIES};
export const SKILL_NAMES: Record<Element,string> = {water:'Лазурная волна',nature:'Лесной импульс',fire:'Пламенный клык',lightning:'Грозовой разряд',earth:'Каменный удар',air:'Режущий вихрь'};
export function toggleTeam(team:BeastId[], id:BeastId, cards:readonly string[]):BeastId[] {
  if(!cards.includes(id)) return team;
  if(team.includes(id)) return team.length>1 ? team.filter(x=>x!==id) : team;
  return team.length<3 ? [...team,id] : team;
}
export function leadTeam(team:BeastId[],id:BeastId):BeastId[] {return team.includes(id)&&team[0]!==id?[id,...team.filter(x=>x!==id)]:team;}
export const ELEMENT_NAMES: Record<Element,string> = {water:'Вода',nature:'Природа',fire:'Огонь',lightning:'Молния',earth:'Земля',air:'Воздух'};
export const WINS: Record<Element,readonly Element[]> = {water:['fire','earth'],fire:['nature','air'],nature:['water','lightning'],lightning:['water','air'],earth:['lightning','fire'],air:['earth','nature']};
// Each element wins twice, loses twice, and is neutral against the remaining element and itself.
export const MAX_ENERGY = 4;
export const SKILL_COST = 2;
export const SKILL_COOLDOWN = 2;
export const EXTRA_SKILLS = ['heavy','ward'] as const;
export const EXTRA_RULES = {heavy:{cost:3,cd:3,power:2.1,guard:false},ward:{cost:1,cd:2,power:.8,guard:true},weapon:{cost:2,cd:2,power:1.8,guard:false}} as const;
export const extraName=(id:BeastId,skill:ExtraSkill,gear?:Loadout)=>skill==='weapon'?(weaponSkill(gear)?.name??'Медный рассекатель'):MOVES[id][skill].name;
export const extraCooldown=(f:FighterState,skill:ExtraSkill)=>f.extraCooldowns?.[skill]??0;
export function isExtra(action:Action):action is ExtraSkill{return action==='heavy'||action==='ward'||action==='weapon';}

export const ACTIVE_SKILLS = ['skill','heavy','ward'] as const;
export const COOLDOWN_SKILLS = ['heavy','ward','weapon'] as const;
export const hasWeaponSkill=(beast:Beast)=>!!weaponSkill(beast.gear);
export const skillRule=(beast:Beast,action:ExtraSkill)=>action==='weapon'?(weaponSkill(beast.gear)??EXTRA_RULES.weapon):EXTRA_RULES[action];
export function combatDamage(a:Beast,b:Beast,power=1,elemental=false,guard=false):number {return damage(a,b,power,elemental,guard);}
export type Health = Partial<Record<BeastId,number>>;
export type FighterState = {id:BeastId; beast:Beast; hp:number; energy:number; cooldown:number;extraCooldowns?:Partial<Record<ExtraSkill,number>>};
export type Battle = { captureRoll?:number; lootRoll?:number; team:FighterState[]; deployed:BeastId[]; activeId:BeastId; ally: Beast; enemy: Beast; allyHp:number; enemyHp:number; energy:number; cooldown:number; turn:number; status:'active'|'victory'|'defeat'; log:string[]; lastAction:Action|'switch'|null; tactics?:Tactics };
export function multiplier(a:Element,b:Element) { return WINS[a].includes(b) ? 1.5 : WINS[b].includes(a) ? .75 : 1; }
export function damage(a:Beast,b:Beast,power=1,elemental=false,guard=false) { return Math.max(1,Math.round((a.attack*power-b.defense)*(elemental?multiplier(a.element,b.element):1)*(guard ? .45 : 1))); }
// Captured beasts start at their fixed encounter level. The stored native XP seed
// stays linear for compatibility with the reward ledger; earned XP uses a rising cost.
export function levelProgress(xp:number,startLevel=1){
  let level=startLevel,remaining=Math.max(0,xp),required=40+20*(level-1);
  while(remaining>=required){remaining-=required;level++;required=40+20*(level-1);}
  return {level,remaining,required};
}
export function beastLevelProgress(id:BeastId,xp:number|Progress){
  const native=typeof xp==='number'?1:BEASTS[id].level;
  return levelProgress(beastExperience(id,xp)-(native-1)*40,native);
}
export function scaledBeast(id:BeastId,xp:number|Progress):Beast {
  const level=beastLevelProgress(id,xp).level;const base=BEASTS[id];
  return {...base,level,hp:base.hp+(level-1)*8,attack:base.attack+(level-1)*2,defense:base.defense+(level-1)};
}
export function currentHp(id:BeastId,xp:number|Progress,health:Health):number {const max=scaledBeast(id,xp).hp;return Math.max(0,Math.min(max,health[id]??max));}
export function worldCompanion(ids:readonly BeastId[],xp:number|Progress,health:Health):BeastId {return ids.find(id=>currentHp(id,xp,health)>0)??ids[0]??'aqua';}
export function canFight(ids:readonly BeastId[],xp:number|Progress,health:Health):boolean {return ids.some(id=>currentHp(id,xp,health)>0);}
export function restoreHealth(ids:readonly BeastId[],xp:number|Progress,health:Health):Health {const next={...health};for(const id of ids)next[id]=scaledBeast(id,xp).hp;return next;}
export function saveHealth(health:Health,b:Battle):Health {const next={...health};for(const f of b.team)next[f.id]=f.hp;return next;}
function sync(b:Battle,team:FighterState[],activeId:BeastId=b.activeId):Battle {
  const f=team.find(x=>x.id===activeId)!;return {...b,team,activeId,ally:f.beast,allyHp:f.hp,energy:f.energy,cooldown:f.cooldown};
}
export function createBattle(id:EnemyId,xp:number|Progress=0,ids:BeastId|readonly BeastId[]='aqua',health:Health={},equipment:Equipment={},upgrades:GearUpgrades={},bonus:SummonerBonus={attack:0,defense:0}):Battle {
  const roster=typeof ids==='string'?[ids]:[...new Set(ids)].slice(0,3);
  if(!roster.length||!canFight(roster,xp,health))throw new Error('В команде нет боеспособных зверей');
  const team=roster.map(id=>{const beast=withGear(scaledBeast(id,xp),equipment[id],upgrades);return {id,beast:{...beast,attack:beast.attack+bonus.attack,defense:beast.defense+bonus.defense,gear:equipment[id]},hp:currentHp(id,xp,health),energy:MAX_ENERGY,cooldown:0};});
  const active=team.find(f=>f.hp>0)!;const enemy={...ENEMIES[id]};
  return {team,deployed:[active.id],activeId:active.id,ally:active.beast,allyHp:active.hp,enemy,enemyHp:enemy.hp,energy:active.energy,cooldown:0,turn:1,status:'active',log:[`${enemy.name} вступает в бой. Твой ход!`],lastAction:null};
}
export function enemyIntent(turn:number){return turn%3===0?'skill':'attack';}
function tick(team:FighterState[]):FighterState[]{return team.map(f=>{const next={...f,cooldown:Math.max(0,f.cooldown-1)};if(f.extraCooldowns){const cds:Partial<Record<ExtraSkill,number>>={};for(const k of COOLDOWN_SKILLS){const n=extraCooldown(f,k)-1;if(n>0)cds[k]=n;}if(Object.keys(cds).length)next.extraCooldowns=cds;else delete next.extraCooldowns;}return next;});}
function replace(team:FighterState[],f:FighterState):FighterState[]{return team.map(x=>x.id===f.id?f:x);}
export function freshTactics(b:Battle):Tactics {return {allies:Object.fromEntries(b.team.map(f=>[f.id,emptyCombat()])),enemy:emptyCombat(),enemyEnergy:MAX_ENERGY,enemyCd:{}};}
function copyTactics(b:Battle):Tactics {const t=b.tactics??freshTactics(b);return {allies:Object.fromEntries(b.team.map(f=>[f.id,{...(t.allies[f.id]??emptyCombat())}])),enemy:{...t.enemy},enemyEnergy:t.enemyEnergy,enemyCd:{...t.enemyCd}};}
// Select once from the public pre-round state. No reading the player's chosen action.
// First two encounters deliberately teach basics; later foes evaluate their own kit.
export function plannedEnemyAction(b:Battle):Action {
 const t=b.tactics??freshTactics(b),energy=t.enemyEnergy,cd=t.enemyCd,id=b.enemy.id as BeastId;
 const own=t.enemy,target=t.allies[b.activeId]??emptyCombat(),hp=b.enemyHp/b.enemy.hp;
 const legal=(k:Innate)=>energy>=(k==='skill'?SKILL_COST:EXTRA_RULES[k].cost)&&!cd[k];
 if(id==='moss'||id==='ember'){
   if(id==='moss'&&b.turn>=4&&hp<=.60&&!own.regen&&energy<=2)return 'guard';
   if(legal('skill')&&(b.turn%3===0||(id==='ember'&&hp<=.30&&!own.used)))return 'skill';
   return 'attack';
 }
 const estimate=(power:number,elemental:boolean,pierce=0)=>{
   let n=damage(b.enemy,b.ally,power,elemental,false)*(own.weak?.75:1)*(target.vulnerable?1.25:1);
   return Math.max(0,n-Math.min(target.shield,n*(1-pierce)));
 };
 const base=estimate(1,false);
 let best:Action='attack',score=Math.min(base,b.allyHp)+(base>=b.allyHp?b.enemy.attack*3:0)+(energy<MAX_ENERGY?b.enemy.attack*.18:0);
 const consider=(a:Action,n:number)=>{if(n>score){best=a;score=n;}};
 // A guard is useful when recovering energy or arming the obsidian counter.
 if(!own.guarded&&energy<=1&&hp<.65)consider('guard',base*.45+b.enemy.attack*.45+(id==='obsidian'&&!own.ready?b.enemy.attack*.6:0));
 for(const k of ['skill','heavy','ward'] as const){
   if(!legal(k))continue;
   const m=MOVES[id][k],cost=k==='skill'?SKILL_COST:EXTRA_RULES[k].cost;
   const power=m.power*(k==='skill'?1.35/1.65:1)*(id==='spark'&&k==='heavy'?1+.15*own.charge:1);
   const hit=power?estimate(power,true,m.pierce??0):0;
   let value=Math.min(hit,b.allyHp)+ (hit>=b.allyHp?b.enemy.attack*3:0)-cost*b.enemy.attack*.15;
   const missing=b.enemy.hp-b.enemyHp;
   if(m.shield)value+=Math.max(0,b.enemy.hp*m.shield-own.shield)*(hp<.55?.95:.40)*(target.freeze?.45:1);
   if(m.guard)value+=b.ally.attack*.30;
   if(m.heal)value+=Math.min(missing,b.enemy.hp*m.heal)*.85;
   if(m.effect==='regen'&&!own.regen)value+=Math.min(missing,b.enemy.hp*.12)*.7;
   if(m.effect==='burn'||m.effect==='bleed')value+=Math.max(0,(m.duration??1)-target[m.effect])*b.ally.hp*(m.effect==='burn'?.045:.035)*.65;
   if(m.effect==='weak'&&!target.weak)value+=b.ally.attack*.45;
   if(m.effect==='vulnerable'&&!target.vulnerable)value+=b.enemy.attack*.4;
   if(m.effect==='freeze'&&!target.freeze&&!target.freezeLock)value+=b.ally.attack*.9;
   if(m.drain&&b.energy>0)value+=b.enemy.attack*.25;
   if(id==='eclipse'&&target.vulnerable&&!own.used&&hit>0)value+=b.enemy.attack*.45;
   if(id==='iron'&&m.guard&&!own.used)value+=b.enemy.attack*.35;
   if(id==='thorn'&&target.weak&&hit>0)value+=Math.min(missing,hit*.25);
   if(id==='phoenix'&&k==='ward'&&(own.burn||own.bleed))value+=Math.min(missing,b.enemy.hp*.12)+b.enemy.attack*.35;
   if(id==='spark')value+=b.enemy.attack*(own.charge===2?.65:.20);
   if(id==='wisp'&&!(own.mask&(k==='skill'?1:k==='heavy'?2:4)))value+=b.enemy.attack*(own.mask===0?.12:.35);
   if(id==='frost'&&power>0&&own.count===1&&!target.freezeLock&&!target.freeze)value+=b.ally.attack*.9;
   if(id==='fern'&&k==='ward'&&!own.ready)value+=b.ally.attack*.25;
   if(k==='ward'&&!power&&hp>.55&&b.turn===1)value*=.7;
   consider(k,value);
 }
 return best;
}
export function actionName(id:BeastId,a:Action):string{return a==='attack'?'Обычная атака':a==='guard'?'Защита':a==='weapon'?'Навык оружия':MOVES[id][a].name;}
type Unit={beast:Beast;hp:number;energy:number;s:CombatState;guard:boolean};
// Presentation-only round events. Not stored in saves; the engine remains synchronous.
export type TurnEffect = 'burn'|'bleed'|'regen'|'freeze';
export type SkillVisualEvents={pierced:number;drained:number;guarded:boolean};
export type VisualPhase={log?:readonly string[];skillEvents?:Readonly<SkillVisualEvents>;turnEffects?:readonly TurnEffect[];side:'ally'|'enemy';action:Action|'switch'|'skip';element:Element;title:string;attack:boolean;allyDelta:number;enemyDelta:number;allyShieldDelta:number;enemyShieldDelta:number;passives:string[];allyHp:number;enemyHp:number;allyEnergy:number;enemyEnergy:number;allyCombat:CombatState;enemyCombat:CombatState};
export type VisualObserver=(phase:VisualPhase)=>void;
const phaseValues=(a:Unit,e:Unit)=>[a.hp,e.hp,a.s.shield,e.s.shield] as const;
function reportPhase(observer:VisualObserver|undefined,side:VisualPhase['side'],action:VisualPhase['action'],a:Unit,e:Unit,old:ReturnType<typeof phaseValues>,lines:string[],turnEffects:readonly TurnEffect[],skillEvents:SkillVisualEvents){
 if(!observer)return;const actor=side==='ally'?a:e;const id=idOf(actor);const move=isInnate(action as Action)?MOVES[id][action as Innate]:undefined;
 observer({side,action,log:lines,skillEvents:{...skillEvents},turnEffects:[...turnEffects],element:actor.beast.element,title:action==='skip'?'Пропуск действия':action==='switch'?'Смена зверя':action==='weapon'?extraName(id,'weapon',actor.beast.gear):actionName(id,action),attack:action==='attack'||action==='weapon'||!!(move&&move.power>0),allyDelta:a.hp-old[0],enemyDelta:e.hp-old[1],allyShieldDelta:a.s.shield-old[2],enemyShieldDelta:e.s.shield-old[3],passives:lines.filter(line=>line.startsWith('✦ ')).map(line=>line.slice(2)),allyHp:a.hp,enemyHp:e.hp,allyEnergy:a.energy,enemyEnergy:e.energy,allyCombat:{...a.s},enemyCombat:{...e.s}});
}

const idOf=(u:Unit)=>u.beast.id as BeastId;
const pct=(u:Unit,n:number)=>Math.max(1,Math.round(u.beast.hp*n));
function heal(u:Unit,n:number,lines:string[]){if(u.hp<=0)return;const amount=Math.min(u.beast.hp-u.hp,Math.max(0,Math.round(n)));if(amount){u.hp+=amount;lines.push(`${u.beast.name}: +${amount} HP.`);}}
function shield(u:Unit,n:number,lines:string[]){if(u.hp<=0)return;u.s.shield=Math.max(u.s.shield,pct(u,n));lines.push(`${u.beast.name}: щит ${u.s.shield}.`);}
function passive(u:Unit,lines:string[]){lines.push(`✦ ${u.beast.name}: ${PASSIVES[idOf(u)].name}!`);}
const labels:Record<Effect,string>={burn:'Горение',bleed:'Кровотечение',regen:'Регенерация',weak:'Ослабление',vulnerable:'Уязвимость',freeze:'Заморозка'};
function applyEffect(u:Unit,e:Effect,duration:number,lines:string[]){if(!u.hp)return;if(e==='freeze'){if(u.s.freezeLock||u.s.freeze)return;u.s.freezeLock=3;}u.s[e]=Math.max(u.s[e],duration);lines.push(`${u.beast.name}: ${labels[e]} (${duration}).`);}
// All damage sources use the same lethal protection. Periodic damage bypasses shields.
function hurt(u:Unit,n:number,lines:string[]):number{const old=u.hp;if(!old||n<=0)return 0;u.hp=Math.max(0,old-Math.round(n));if(!u.hp&&idOf(u)==='basalt'&&!u.s.used){u.hp=1;u.s.used=true;passive(u,lines);}return old-u.hp;}
function bonusHit(a:Unit,d:Unit,n:number,lines:string[]){if(!a.hp||!d.hp)return;const absorb=Math.min(d.s.shield,n);d.s.shield-=absorb;const lost=hurt(d,n-absorb,lines);lines.push(`${a.beast.name}: дополнительный удар ${lost} HP${absorb?` (щит −${absorb})`:''}.`);}
function charge(a:Unit,d:Unit,lines:string[]){if(++a.s.charge>=3){a.s.charge=0;passive(a,lines);bonusHit(a,d,Math.round(a.beast.attack*.6),lines);}}
function direct(a:Unit,d:Unit,n:number,pierce:number,lines:string[],events?:SkillVisualEvents):number {
 if(n<=0||!d.hp)return 0;
 if(a.s.weak)n=Math.max(1,Math.round(n*.75));if(d.s.vulnerable)n=Math.round(n*1.25);
 if(idOf(a)==='ember'&&!a.s.used&&a.hp<=a.beast.hp*.3){a.s.used=true;n=Math.round(n*1.4);passive(a,lines);}
 const potentialAbsorb=Math.min(d.s.shield,n);const absorb=Math.min(d.s.shield,Math.max(0,n-Math.round(n*pierce)));d.s.shield-=absorb;const lost=hurt(d,n-absorb,lines);
 if(events)events.pierced+=Math.min(potentialAbsorb-absorb,lost);
 lines.push(`${a.beast.name}: ${lost} урона HP${absorb?` · щит −${absorb}`:''}.`);
 if(d.hp&&lost&&idOf(d)==='aether'&&!d.s.used&&d.hp<=d.beast.hp*.5){d.s.used=true;d.s.burn=0;d.s.bleed=0;d.s.weak=0;d.s.vulnerable=0;passive(d,lines);shield(d,.30,lines);}
 if(idOf(a)==='eclipse'&&lost&&d.s.vulnerable&&!a.s.used){a.s.used=true;passive(a,lines);a.energy=Math.min(MAX_ENERGY,a.energy+2);}
 if(d.hp&&idOf(d)==='iron'&&lost&&d.guard&&!d.s.used){d.s.used=true;passive(d,lines);applyEffect(a,'vulnerable',2,lines);}
 if(idOf(a)==='quartz'&&absorb&&!d.s.shield){passive(a,lines);shield(a,.12,lines);}
 if(idOf(a)==='harpy'&&lost&&d.s.bleed){passive(a,lines);bonusHit(a,d,Math.round(a.beast.attack*.25),lines);}
 if(idOf(a)==='thorn'&&d.s.weak&&lost){passive(a,lines);heal(a,lost*.25,lines);}
 if(d.hp&&idOf(d)==='scarab'&&lost&&d.energy===0&&!d.s.used){d.s.used=true;d.energy=2;passive(d,lines);}
 if(d.hp&&idOf(d)==='tide'&&absorb&&!d.s.shield&&!d.s.used){d.s.used=true;passive(d,lines);applyEffect(d,'regen',2,lines);}
 if(idOf(a)==='moon'&&a.hp<=a.beast.hp*.5&&lost){passive(a,lines);heal(a,lost*.2,lines);}
 if(d.hp&&idOf(d)==='stone'&&!d.s.used&&d.hp<=d.beast.hp*.5){d.s.used=true;passive(d,lines);shield(d,.2,lines);}
 if(d.hp&&absorb&&idOf(d)==='sentinel'){passive(d,lines);bonusHit(d,a,Math.max(1,Math.round(absorb*.3)),lines);}
 if(d.hp&&absorb&&idOf(d)==='spark')charge(d,a,lines);
 if(d.hp&&d.s.ready&&idOf(d)==='fern'){d.s.ready=false;passive(d,lines);applyEffect(a,'weak',2,lines);}
 if(d.hp&&d.s.ready&&idOf(d)==='obsidian'){d.s.ready=false;passive(d,lines);bonusHit(d,a,Math.round(d.beast.attack*.35),lines);}
 if(d.hp&&idOf(d)==='cinder'){passive(d,lines);applyEffect(a,'burn',2,lines);}
 return lost;
}
// Effects trigger at the start of the affected beast's own action; reserve pauses effects.
function begin(u:Unit,lines:string[],turnEffects?:TurnEffect[]):boolean{
 for(const e of ['burn','bleed'] as const)if(u.s[e]&&u.hp){u.s[e]--;const n=hurt(u,pct(u,e==='burn'?.045:.035),lines);lines.push(`${u.beast.name}: ${labels[e]}, −${n} HP.`);if(n>0)turnEffects?.push(e);}
 if(u.s.regen&&u.hp){u.s.regen--;const hp=u.hp;heal(u,pct(u,.06),lines);if(u.hp>hp)turnEffects?.push('regen');}
 if(u.s.freezeLock)u.s.freezeLock--;
 if(u.s.freeze){u.s.freeze=0;turnEffects?.push('freeze');lines.push(`${u.beast.name} пропускает действие: заморозка.`);return false;}return u.hp>0;
}
function finish(u:Unit){if(u.s.weak)u.s.weak--;if(u.s.vulnerable)u.s.vulnerable--;}
function execute(a:Unit,d:Unit,action:Action,lines:string[],enemy=false,events?:SkillVisualEvents){
 const id=idOf(a),move=isInnate(action)?MOVES[id][action]:undefined;const cost=action==='skill'?SKILL_COST:isExtra(action)?skillRule(a.beast,action).cost:0;
 a.energy=cost?a.energy-cost:Math.min(MAX_ENERGY,a.energy+1);
 a.guard=action==='guard'||!!move?.guard;if(events)events.guarded=a.guard;
 if(id==='frost'&&!move)a.s.count=0;
 if(action==='guard'){
   lines.push(`${a.beast.name}: защита (−55% урона, +1 энергия).`);
   if(id==='ray'&&a.energy<MAX_ENERGY){a.energy++;passive(a,lines);}
   if(id==='moss'){passive(a,lines);applyEffect(a,'regen',2,lines);}if(id==='obsidian')a.s.ready=true;
 }else{
   const power=move?move.power*(enemy&&action==='skill'?1.35/1.65:1)*(id==='spark'&&action==='heavy'?1+.15*a.s.charge:1):action==='weapon'?skillRule(a.beast,'weapon').power:1;
   lines.push(`${action==='weapon'?extraName(id,'weapon',a.beast.gear):actionName(id,action)}${enemy&&action==='skill'?' (стихийный удар)':''}.`);
   if(power>0)direct(a,d,damage(a.beast,d.beast,power,!!move,d.guard),move?.pierce??0,lines,events);
   if(a.hp&&move){
     if(id==='leviathan'&&action==='ward'&&a.hp<=a.beast.hp*.5&&!a.s.used){a.s.used=true;passive(a,lines);heal(a,pct(a,.18),lines);}
     if(id==='phoenix'&&action==='ward'&&(a.s.burn||a.s.bleed)){a.s.burn=0;a.s.bleed=0;passive(a,lines);heal(a,pct(a,.12),lines);}
     if(move.shield)shield(a,move.shield,lines);if(move.heal)heal(a,pct(a,move.heal),lines);
     if(move.effect)applyEffect(move.effect==='regen'?a:d,move.effect,move.duration??1,lines);
     if(move.drain&&d.hp){const before=d.energy;d.energy=Math.max(0,d.energy-move.drain);if(events)events.drained+=before-d.energy;lines.push(`${d.beast.name}: −${move.drain} энергия.`);}
     if(id==='aqua'&&++a.s.count>=3){a.s.count=0;passive(a,lines);heal(a,pct(a,.08),lines);}
     if(id==='wisp'){a.s.mask|=action==='skill'?1:action==='heavy'?2:4;if(a.s.mask===7){a.s.mask=0;passive(a,lines);bonusHit(a,d,Math.round(a.beast.attack*.5),lines);}}
     if(id==='spark')charge(a,d,lines);
     if(id==='fern'&&action==='ward')a.s.ready=true;
     if(id==='storm'&&power>0&&++a.s.count>=3){a.s.count=0;passive(a,lines);const before=d.energy;d.energy=Math.max(0,d.energy-1);if(events)events.drained+=before-d.energy;lines.push(`${d.beast.name}: −1 энергия.`);}
     if(id==='frost'&&power>0&&++a.s.count>=2){a.s.count=0;passive(a,lines);applyEffect(d,'freeze',1,lines);}
   }
 }
 finish(a);
}
function resolveRound(b:Battle,team:FighterState[],id:BeastId,action:Action|'switch',t:Tactics,lines:string[],observer?:VisualObserver):Battle{
 let f=team.find(x=>x.id===id)!;const a:Unit={beast:f.beast,hp:f.hp,energy:f.energy,s:t.allies[id]!,guard:false};const e:Unit={beast:b.enemy,hp:b.enemyHp,energy:t.enemyEnergy,s:t.enemy,guard:t.enemy.guarded};
 const intent=plannedEnemyAction(b);
 // Tick cooldowns once per elapsed round, including reserve. A frozen turn does not spend energy or start cooldowns.
 if(action!=='switch'){
   const old=phaseValues(a,e),start=lines.length;const turnEffects:TurnEffect[]=[];const skillEvents:SkillVisualEvents={pierced:0,drained:0,guarded:false};const allowed=begin(a,lines,turnEffects);
   if(allowed){
     execute(a,e,action,lines,false,observer?skillEvents:undefined);
     if(action==='skill')f={...f,cooldown:SKILL_COOLDOWN};else if(isExtra(action))f={...f,extraCooldowns:{...f.extraCooldowns,[action]:skillRule(f.beast,action).cd}};
   }else finish(a);
   reportPhase(observer,'ally',allowed?action:'skip',a,e,old,lines.slice(start),turnEffects,skillEvents);
 }
 let status:Battle['status']='active';
 if(e.hp>0&&a.hp>0){
   for(const k of ['skill','heavy','ward'] as const){const n=(t.enemyCd[k]??0)-1;if(n>0)t.enemyCd[k]=n;else delete t.enemyCd[k];}
   e.s.guarded=false;e.guard=false;
   const old=phaseValues(a,e),start=lines.length;let actual:Action|'skip'='skip';const turnEffects:TurnEffect[]=[];const skillEvents:SkillVisualEvents={pierced:0,drained:0,guarded:false};
   if(begin(e,lines,turnEffects)){
     const cost=intent==='skill'?2:intent==='heavy'?3:intent==='ward'?1:0;actual=e.energy<cost?'attack':intent;
     execute(e,a,actual,lines,true,observer?skillEvents:undefined);e.s.guarded=e.guard;if(isInnate(actual))t.enemyCd[actual]=actual==='heavy'?3:2;
   }else finish(e);
   reportPhase(observer,'enemy',actual,a,e,old,lines.slice(start),turnEffects,skillEvents);
 }
 f={...f,hp:a.hp,energy:a.energy};team=replace(team,f);t.enemyEnergy=e.energy;
 if(e.hp===0){status='victory';lines.push('Противник повержен!');}
 else if(team.every(x=>x.hp===0))status='defeat';
 if(!a.hp){lines.push(`${a.beast.name} больше не может сражаться.`);if(status==='active')lines.push('Выбери живого зверя из резерва.');}
 // If a reflected hit knocks out the attacker, enemy stays alive; no simultaneous KO.
 return sync({...b,tactics:t,enemyHp:e.hp,turn:status==='victory'?b.turn:b.turn+1,status,lastAction:action,log:[...b.log,...lines].slice(-100)},team,id);
}
export function act(b:Battle,action:Action,observer?:VisualObserver):Battle {
 if(!['attack','guard','skill',...COOLDOWN_SKILLS].includes(action)||b.status!=='active'||b.allyHp===0||(action==='skill'&&(b.energy<SKILL_COST||b.cooldown>0)))return b;
 const before=b.team.find(f=>f.id===b.activeId)!;if(action==='weapon'&&!hasWeaponSkill(before.beast))return b;if(isExtra(action)&&(before.energy<skillRule(before.beast,action).cost||extraCooldown(before,action)>0))return b;
 return resolveRound(b,tick(b.team),b.activeId,action,copyTactics(b),[],observer);
}
export function switchBeast(b:Battle,id:BeastId,observer?:VisualObserver):Battle {
 const target=b.team.find(x=>x.id===id);if(b.status!=='active'||!target||target.hp===0||id===b.activeId)return b;
 const t=copyTactics(b),out=t.allies[b.activeId]!,inc=t.allies[id]!;if(b.activeId==='frost')out.count=0;const lines=[`${target.beast.name} выходит на поле.`];b={...b,deployed:[...new Set([...b.deployed,id])]};
 const priorShield=inc.shield;const reportSwitch=()=>observer?.({side:'ally',action:'switch',log:[...lines],element:target.beast.element,title:`${target.beast.name} выходит на поле`,attack:false,allyDelta:0,enemyDelta:0,allyShieldDelta:inc.shield-priorShield,enemyShieldDelta:0,passives:lines.filter(x=>x.startsWith('✦ ')).map(x=>x.slice(2)),allyHp:target.hp,enemyHp:b.enemyHp,allyEnergy:target.energy,enemyEnergy:t.enemyEnergy,allyCombat:{...inc},enemyCombat:{...t.enemy}});
 if(b.allyHp===0){reportSwitch();return sync({...b,tactics:t,lastAction:'switch',log:[...b.log,...lines].slice(-100)},b.team,id);}
 if(b.activeId==='glacier'&&!out.used){out.used=true;inc.shield=Math.max(inc.shield,Math.round(target.beast.hp*.15));lines.push(`✦ Северное крыло: щит ${inc.shield}.`);}
 if(b.activeId==='gale'&&!out.used){out.used=true;lines.push('✦ Попутный ветер: бесплатная смена.');reportSwitch();return sync({...b,tactics:t,lastAction:'switch',log:[...b.log,...lines].slice(-100)},b.team,id);}
 reportSwitch();return resolveRound(b,tick(b.team),id,'switch',t,lines,observer);
}
export const XP_REWARDS:Record<EnemyId,number>={moss:40,ember:60,wisp:70,sentinel:90,spark:50,stone:60,gale:60,fern:100,moon:120,obsidian:140,storm:160,frost:180,glacier:200,cinder:220,basalt:240,thorn:260,ray:280,tide:300,phoenix:320,quartz:340,harpy:360,scarab:380,leviathan:400,eclipse:420,iron:440,aether:800};
export type Progress = {xp:number; cards:string[]; defeated:string[]; beastXp:Partial<Record<BeastId,number>>};
export function beastExperience(id:BeastId,xp:number|Progress):number{return typeof xp==='number'?xp:xp.beastXp?.[id]??0;}
export const initialProgress:Progress={xp:0,cards:['aqua'],defeated:[],beastXp:{aqua:0}};
export function captureResult(progress:Progress,b:Battle,roll=b.captureRoll??1):'owned'|'captured'|'missed' {
  if(progress.cards.includes(b.enemy.id))return 'owned';
  return b.status==='victory'&&roll>=0&&roll<captureChance(b.enemy.rarity)?'captured':'missed';
}
export function claimVictory(progress:Progress,b:Battle,roll=b.captureRoll??Math.random()):Progress {
  if(b.status!=='victory')return progress;
  const first=!progress.defeated.includes(b.enemy.id),captured=captureResult(progress,b,roll)==='captured';
  if(!first&&!captured)return progress;
  const reward=first?XP_REWARDS[b.enemy.id as EnemyId]:0;
  const beastXp={...progress.beastXp};
  if(first){const deployed=b.deployed.filter(id=>progress.cards.includes(id));
    deployed.forEach((id,i)=>{beastXp[id]=beastExperience(id,progress)+Math.floor(reward/deployed.length)+(i<reward%deployed.length?1:0);});}
  const id=b.enemy.id as BeastId;
  if(captured)beastXp[id]=(BEASTS[id].level-1)*40;
  return {beastXp,xp:progress.xp+reward,cards:captured?[...progress.cards,id]:progress.cards,defeated:first?[...progress.defeated,id]:progress.defeated};
}
