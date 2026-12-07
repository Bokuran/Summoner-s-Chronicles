import {craftHistory} from '../game/equipment.ts';
import {recipeCount} from '../game/equipment.ts';
import {QUESTS,QUEST_IDS,CHAPTER_III,questProgress,questStatus,guildAllows,questGuildName,requiredContracts,completedContracts,type QuestId,type Guild} from '../game/quests.ts';
import {STORY_STEPS,storyStep,storyReady} from '../game/story.ts';
import {RESOURCES,FOREST_RESOURCES,ITEMS,type Bag} from '../game/inventory.ts';
import {TOWER_ZONES,encountersFor,clearedTowerFloors,type Zone} from '../game/world.ts';
import {REGION_NAMES,regionFor,type Region} from '../game/exploration.ts';
import type {Progress} from '../game/battle.ts';
import {atlasRoute,atlasRouteGuide} from './atlasModel.ts';
export type JournalGoal={label:string;done:number;total:number;region:Region};
export type QuestState=ReturnType<typeof questStatus>;
export type JournalFilter='current'|'all'|'ready'|'active'|'available'|'locked'|'claimed';
export const STATUS_LABELS:Record<QuestState,string>={locked:'Закрыто',available:'Доступно',active:'В работе',ready:'Готово к сдаче',claimed:'Награда получена'};
const goal=(label:string,done:number,total:number,region:Region):JournalGoal=>({label,done:Math.min(done,total),total,region});
const won=(ids:readonly string[],p:Progress)=>ids.filter(id=>p.defeated.includes(id)).length;
function beastGoals(ids:readonly string[],p:Progress,region:'clearing'|'forest'):JournalGoal[]{return ids.map(id=>goal(encountersFor(region).find(e=>e.id===id)!.name,won([id],p),1,region));}
function resourceGoals(bag:Bag,region:'clearing'|'forest'):JournalGoal[]{const nodes=region==='clearing'?RESOURCES:FOREST_RESOURCES;return (['wood','ore','herb'] as const).map(kind=>{const group=nodes.filter(n=>n.kind===kind);return goal(ITEMS[kind].name+' · точки первого сбора',group.filter(n=>bag.gathered.includes(n.id)).length,group.length,region);});}
function floorGoals(p:Progress,first:number,last:number):JournalGoal[]{return TOWER_ZONES.slice(first-1,last).map((z,i)=>{const es=encountersFor(z);return goal(`Дозорные · этаж ${first+i}`,won(es.map(e=>e.id),p),es.length,'tower');});}
export function contractGoals(id:QuestId,bag:Bag,p:Progress):JournalGoal[]{switch(id){
 case 'initiation':return beastGoals(['moss','ember'],p,'clearing');
 case 'supplies':return resourceGoals(bag,'clearing');
 case 'forge':return [goal('Изготовленное снаряжение',craftHistory(bag).length,1,'city')];
 case 'forest':return beastGoals(['fern','moon'],p,'forest');
 case 'seals':return floorGoals(p,1,2);
 case 'elements':return beastGoals(['spark','stone','gale'],p,'clearing');
 case 'arsenal':return [goal('Разные изготовленные предметы',recipeCount(bag),4,'city')];
 case 'forestSupplies':return resourceGoals(bag,'forest');
 case 'middleSeals':return floorGoals(p,3,6);
 case 'upperSeals':return floorGoals(p,7,9);
 case 'echoSurvey':return [goal('Эховый тростник · две точки',questProgress(id,bag,p)-Number(!!bag.exploration?.treasures.includes('echo-survey-seal')),2,'valley'),goal('Печать кристального эха',Number(!!bag.exploration?.treasures.includes('echo-survey-seal')),1,'valley')];
 case 'echoWatch':return [goal('Разные победы в долине',questProgress(id,bag,p),2,'valley')];
 case 'echoChorus':return [goal('Кордис · этаж 5',questProgress(id,bag,p),1,'echo')];
 case 'echoSilence':return [goal('Ноктиль · этаж 10',questProgress(id,bag,p),1,'echo')];
 case 'echoArchive':return [goal('Тайники этажей 6–8',questProgress(id,bag,p),3,'echo')];
 case 'valleyPatrol':return [goal('Повторные победы',questProgress(id,bag,p),6,'valley')];
 case 'resonanceForge':return [goal('Новые изделия',questProgress(id,bag,p),2,'city')];
 case 'dawnHunt':return [goal('Заревный олень',questProgress(id,bag,p),1,'valley')];
 case 'groveSurvey':return [goal('Маяк и печать арки',questProgress(id,bag,p),2,'grove')];
 case 'starCrown':return [goal('Испытания звёздной печати',questProgress(id,bag,p),10,'star')];
 case 'ridgeSurvey':return [goal('Маяк и звёздная печать',questProgress(id,bag,p),2,'ridge')];
 case 'frontierHunt':return [goal('Янтарная рысь',won(['amberlynx'],p),1,'grove'),goal('Звёздный голем',won(['stargolem'],p),1,'ridge')];
 case 'frontierCaches':return [goal('Ларь лесных хранителей',Number(!!bag.exploration?.treasures.includes('grove-wood-cache')),1,'grove'),goal('Тайник геолога',Number(!!bag.exploration?.treasures.includes('ridge-miner-cache')),1,'ridge')];
 case 'frontierMastery':return [goal('Хранители Златолесья',won(['sunjackal','reedserpent','mossstag','stormlynx'],p),4,'grove'),goal('Хранители Сумеречного кряжа',won(['frostgolem','ashowl','runelynx','auroraowl'],p),4,'ridge')];
 case 'starRematch':return [goal('Повторные победы · Сидерис',bag.exploration?.starRepeats??0,3,'star')];
 case 'frontierPatrol':return [goal('Повторные победы · Янтарная рысь',bag.hunts?.amberlynx?.repeats??0,3,'grove'),goal('Повторные победы · Звёздный голем',bag.hunts?.stargolem?.repeats??0,3,'ridge')];
 case 'guardian':return [goal('Аэрион · этаж 10',won(['aether'],p),1,'tower')];
 }}
export function storyGoals(step:number,bag:Bag,p:Progress):JournalGoal[]{switch(step){
 case 1:return [...contractGoals('initiation',bag,p),...contractGoals('forge',bag,p)];
 case 2:return floorGoals(p,1,1);
 case 3:return contractGoals('forest',bag,p);
 case 4:return [goal('Последовательно раскрытые печати',clearedTowerFloors(p.defeated),10,'tower')];
 default:return [];
 }}
export function storyOverview(bag:Bag,p:Progress){const step=storyStep(bag),entry=STORY_STEPS[step];return {step,total:STORY_STEPS.length,entry,ready:storyReady(step,bag,p),goals:storyGoals(step,bag,p),reward:STORY_STEPS.slice(step).reduce((n,s)=>n+s.gold,0)};}
const norm=(s:string)=>s.toLowerCase().replace(/ё/g,'е').trim();
const order:Record<QuestState,number>={ready:0,active:1,available:2,locked:3,claimed:4};
export function contractList(bag:Bag,p:Progress,atGuild:boolean,guild:Guild,filter:JournalFilter,query=''){
 return QUEST_IDS.filter(id=>!atGuild||guildAllows(id,guild)).map(id=>({id,status:questStatus(id,bag,p)})).filter(({id,status})=>(filter==='all'||(filter==='current'?atGuild?status!=='claimed':status==='ready'||status==='active':status===filter))&&norm(`${QUESTS[id].name} ${QUESTS[id].description} ${questGuildName(id)}`).includes(norm(query))).sort((a,b)=>order[a.status]-order[b.status]);
}
export function contractCounts(bag:Bag,p:Progress,atGuild:boolean,guild:Guild){const all=contractList(bag,p,atGuild,guild,'all');return {all:all.length,current:all.filter(v=>atGuild?v.status!=='claimed':v.status==='ready'||v.status==='active').length,ready:all.filter(v=>v.status==='ready').length,active:all.filter(v=>v.status==='active').length,available:all.filter(v=>v.status==='available').length,locked:all.filter(v=>v.status==='locked').length,claimed:all.filter(v=>v.status==='claimed').length};}
export function contractDestination(id:QuestId,bag:Bag,p:Progress,zone:Zone):{region:Region;label:string}|null{
 const status=questStatus(id,bag,p);if(status==='claimed'||status==='locked')return null;
 if(status==='active'){const next=contractGoals(id,bag,p).find(g=>g.done<g.total);if(next)return {region:next.region,label:next.label};}
 const local=regionFor(zone);const guild:Guild=guildAllows(id,'city')&&guildAllows(id,'city2')?(atlasRoute(local,'city').length<=atlasRoute(local,'city2').length?'city':'city2'):guildAllows(id,'city')?'city':'city2';
 return {region:guild,label:`${status==='ready'?'Сдать поручение':'Принять поручение'} · ${guild==='city'?'Лира':'Рен'}`};
}
export function routeText(zone:Zone,dest:Region){return atlasRoute(regionFor(zone),dest).map(r=>REGION_NAMES[r]).join(' → ');}
export function contractSummary(bag:Bag,p:Progress){return {claimed:completedContracts(bag),total:QUEST_IDS.length,readyGold:QUEST_IDS.filter(id=>questStatus(id,bag,p)==='ready').reduce((n,id)=>n+QUESTS[id].gold,0)};}
export {questProgress,requiredContracts};

// Chapter II follows the existing Echo campaign and contracts; rewards stay in the quest ledger.
const ECHO_CHAPTER_CONTRACTS=['echoSurvey','echoWatch','echoChorus','echoSilence'] as const;
export function echoChapterOverview(bag:Bag,p:Progress){
 const steps=ECHO_CHAPTER_CONTRACTS.map(id=>({id,title:QUESTS[id].name,status:questStatus(id,bag,p),goals:contractGoals(id,bag,p)}));
 const done=steps.filter(s=>s.status==='claimed').length;
 const next=steps.find(s=>s.status!=='claimed');
 const objective=!next?'Башня Эха исследована. Рен передал результаты экспедиции.':next.status==='locked'?`Выполни ${Math.max(0,requiredContracts(next.id)-completedContracts(bag))} других поручений, чтобы открыть «${next.title}».`:next.status==='available'?`Возьми у Рена на Лунном берегу поручение «${next.title}».`:next.status==='ready'?`Вернись к Рену на Лунный берег и сдай «${next.title}».`:QUESTS[next.id].description;
 return {steps,done,total:steps.length,next,objective};
}

export function horizonChapterOverview(bag:Bag,p:Progress){
 if(echoChapterOverview(bag,p).done!==4)return null;
 const steps=CHAPTER_III.map(id=>({id,title:QUESTS[id].name,status:questStatus(id,bag,p),goals:contractGoals(id,bag,p)}));const done=steps.filter(s=>s.status==='claimed').length,next=steps.find(s=>s.status!=='claimed');
 const objective=!next?'Восточный тракт под защитой. Рен завершил экспедицию; продолжение истории ещё впереди.':next.status==='available'?`Возьми у Рена поручение «${next.title}».`:next.status==='ready'?`Вернись к Рену и сдай «${next.title}».`:QUESTS[next.id].description;
 return {steps,done,total:steps.length,next,objective};
}

// Session-only pin. Always rederive the goal after a victory, gathering or turn-in.
export function trackedContract(id:QuestId|null,bag:Bag,p:Progress,zone:Zone){
 if(!id)return null;
 const status=questStatus(id,bag,p);
 if(status!=='active'&&status!=='ready')return null;
 const destination=contractDestination(id,bag,p,zone);
 if(!destination)return null;
 return {id,title:QUESTS[id].name,done:questProgress(id,bag,p),total:QUESTS[id].goal,ready:status==='ready',destination,guide:atlasRouteGuide(bag,p,zone,destination.region)};
}
