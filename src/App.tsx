import {inventoryEntries,filterInventory,materialUses,type ItemSort,type ItemCategory} from './components/itemBrowser';
import { battleOutcome } from './audio/combatSound';
import {version} from '../package.json';
import { GameAudio } from './audio/audioEngine';
import { DEFAULT_AUDIO,readAudio,writeAudio,type AudioSettings } from './audio/audioModel';
import { CHARACTER_ART } from './components/characterAssets';
import { characterForNpc } from './components/characterVisual';
import GearIcon from './components/GearIcon';
import SettingsPanel from './components/SettingsPanel';
import {DEFAULT_SETTINGS,loadSettings,writeSettings,reducedMotion,type Settings} from './game/settings';
import {exportSnapshot,replaceSave,IMPORT_BACKUP_KEY} from './game/saveTransfer';
import SummonerProfile from './components/SummonerProfile';
import {learnTalent,chooseSpecialization,resetTalents,summonerBonus,type Path} from './game/summoner';
import WorldMap from './components/WorldMap';
import LocalMapView from './components/LocalMapView';
import {visitRegion,discover,cityTravelDestination} from './game/exploration';
import {selectInteraction,interactionKey} from './game/interaction';
import {temperamentName} from './game/behavior';
import Bestiary from './components/Bestiary';
import {grantHuntLoot} from './game/loot';
import LootSummary from './components/LootSummary';
import CardReveal from './components/CardReveal';
import {pendingCard} from './game/cardPresentation';
import {captureChance, isSpawned, scheduleRespawn, respawnSeconds, respawnRemaining, nearestLiveEncounter, type Respawns, type LiveEncounter} from './game/hunting';
import {captureResult} from './game/battle';
import {rarityColor} from './game/rarity';
import StoryPanel from './components/StoryPanel';
import {advanceStory,type StoryNpc} from './game/story';
import TowerTravel from './components/TowerTravel';
import { canOpenTowerTravel, towerFastDestination } from './game/world';
import Collection from './components/Collection';
import {changeCollectionGear,removeCollectionGear} from './game/collection';
import { SkillHint, SkillAction } from './components/SkillHint';
import { SkillIcon } from './components/SkillIcon';
import { cardPortrait } from './components/portraitAssets';
import { actionDetails, passiveDetails } from './game/skillDescriptions';
import { StatusChips, StatusAura } from './components/CombatStatusView.tsx';
import { FighterFx, PhaseBanner, phaseMs, useBattleGeometry } from './components/BattleFx';
import { describeFx, impactMs } from './components/battleMotion';
import type { VisualPhase } from './game/battle';
import type { CombatState } from './game/tactics';
import QuestBoard from './components/QuestBoard';
import { acceptQuest, claimQuest, questStatus, mentorChapter, QUEST_IDS, type QuestId } from './game/quests';
import { goldBalance, price, potionCount, MARKET_ITEMS, TRADE_QUANTITIES, brewPotion, POTION_HERBS, trade, tradeCount, usePotion, type TradeId } from './game/economy';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import World from './components/World';
import BeastArt from './components/BeastArt';
import { battleBeastScale } from './components/beastScale';
import Forge from './components/Forge';
import { browserLoad, browserWrite, type Snapshot } from './game/save';
import { atForge, craft, upgradeGear, gearName, gearRarity, gearStats, SLOT_NAMES, equip, unequip, withGear, weaponSkill, RECIPES, type GearId, type Slot } from './game/equipment';
import { ITEMS, RESOURCES, resourcesFor, gatheredInZone, emptyBag, gatherRenewable, depletedResources, resourceRemaining, nearestResource, itemCount, type Bag, type ItemId } from './game/inventory';
import { ENCOUNTERS, EXTRA_ENCOUNTERS, NEW_GAME_START, CITY_START, TOWER_START, TOWER_ENCOUNTERS, secondFloorUnlocked, thirdFloorUnlocked, fourthFloorUnlocked, fifthFloorUnlocked, sixthFloorUnlocked, seventhFloorUnlocked, eighthFloorUnlocked, ninthFloorUnlocked, tenthFloorUnlocked, towerCompleted, floorNumber, floorName, isTower, cityNpcs, isCity, FOREST_ENCOUNTERS, nearestCityNpc, gateFor, travelDestination, type CityNpc, encountersFor, towerUnlocked, type Zone, type Encounter, type Point } from './game/world';
import { act, claimVictory, createBattle, ELEMENT_NAMES, initialProgress, SKILL_COST, MAX_ENERGY, type Action, type Battle, type Beast, BEASTS, MOVES, plannedEnemyAction, actionName, EXTRA_SKILLS, PASSIVES, hasWeaponSkill, beastLevelProgress, levelProgress, EXTRA_RULES, extraName, extraCooldown, multiplier, WINS, toggleTeam, leadTeam, type BeastId, type Health, currentHp, scaledBeast, canFight, restoreHealth, saveHealth, switchBeast, worldCompanion, type EnemyId } from './game/battle';

function Meter({value,max,label}:{value:number;max:number;label:string}) {return <div className="meter-wrap"><div className="meter-caption"><span>{label}</span><b>{value} / {max}</b></div><div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><i style={{width:`${value/max*100}%`}}/></div></div>;}
function Fighter({beast,hp,enemy=false,combat,energy,phase,phaseKey,actingBeast,impacted}:{beast:Beast;hp:number;enemy?:boolean;combat?:CombatState;energy:number;phase?:VisualPhase;phaseKey:string;actingBeast:Beast;impacted:boolean}){
 const side=enemy?'enemy':'ally';
 const fx=phase&&describeFx(phase,side,actingBeast);
 const visibleCombat=phase?.action==='switch'&&!impacted&&combat&&fx?.shield?{...combat,shield:combat.shield-fx.shield}:combat;
 let motion='motion-idle';
 if(phase&&fx){
  if(!fx.actor)motion=fx.struck?'motion-hit':'';
  else if(phase.action==='switch')motion='motion-enter';
  else if(phase.action==='skip')motion='motion-skip';
  else if(phase.attack)motion=fx.melee?'motion-lunge':'motion-cast';
  else motion='motion-guard';
 }
 return <div className={`fighter ${side}`} data-element={beast.element} data-beast={beast.id} data-motion={motion} style={{'--beast-scale':battleBeastScale(beast.id)} as import('react').CSSProperties}>
  <div className="fighter-info"><div className="eyebrow">{enemy?'ПРОТИВНИК':'ТВОЙ ПРИЗЫВ'} · УР. {beast.level}</div><h2 style={{color:rarityColor(beast.rarity)}}>{beast.name}</h2><span className="element">{ELEMENT_NAMES[beast.element]} · <span className="rarity-label" style={{color:rarityColor(beast.rarity)}}>{beast.rarity}</span></span><Meter value={hp} max={beast.hp} label="Здоровье"/><div className="fighter-stats"><span>АТК <b>{beast.attack}</b></span><span>ЗАЩ <b>{beast.defense}</b></span><span>ЭН <b>{energy}/{MAX_ENERGY}</b></span></div><div className="fighter-energy"><SkillHint name={PASSIVES[beast.id as BeastId].name} details={passiveDetails(beast.id as BeastId,beast)} className="passive-hint"><SkillIcon beastId={beast.id} action="passive"/> {PASSIVES[beast.id as BeastId].name}</SkillHint></div><StatusChips combat={visibleCombat}/></div>
  <div className="art-stage">
   <div key={`motion:${phaseKey}`} className={`motion-art ${hp===0?'fallen':''} ${motion}`} data-visual={fx?.visual}>
    {hp>0&&!!visibleCombat?.shield&&<span className="beast-shield" aria-hidden="true"/>}
    <BeastArt id={beast.id} element={beast.element} gear={beast.gear}/>
    <StatusAura combat={visibleCombat} phase={impacted?phase:undefined} side={side} hp={hp}/>
    {phase&&<FighterFx layer="body" phase={phase} side={side} beast={beast} actingBeast={actingBeast} impacted={impacted}/>}
   </div>
   {phase&&<FighterFx key={`fx:${phaseKey}`} layer="arena" phase={phase} side={side} beast={beast} actingBeast={actingBeast} impacted={impacted}/>}
  </div>
 </div>;
}
export default function App(){
  const [loaded]=useState(browserLoad);const initial=loaded.snapshot;
  const [zone,setZone]=useState<Zone>(initial.zone);
  const [guideCollapsed,setGuideCollapsed]=useState(()=>window.matchMedia('(max-width: 560px)').matches);
  const position=useRef<Point>({...initial.position});const [mapPosition,setMapPosition]=useState<Point>({...initial.position});const interactionRef=useRef<(()=>void)|null>(null);const [progress,setProgress]=useState(initial.progress);const [team,setTeam]=useState<BeastId[]>(initial.team);const [health,setHealth]=useState<Health>(initial.health);const [cleared,setCleared]=useState<string[]>(initial.cleared);const [battle,setBattle]=useState<Battle|null>(()=>initial.battle?{...initial.battle,captureRoll:initial.battle.captureRoll??Math.random()}:null);const [respawns,setRespawns]=useState<Respawns>(initial.respawns??{});const [liveMap,setLiveMap]=useState<{zone:Zone;live:LiveEncounter[]}>({zone:initial.zone,live:[]});const [clock,setClock]=useState(Date.now);
  useEffect(()=>{const timer=window.setInterval(()=>setClock(Date.now()),1000);return()=>window.clearInterval(timer);},[]);const [collection,setCollection]=useState(false);const [confirmReset,setConfirmReset]=useState(false);const [bag,setBag]=useState<Bag>(initial.bag);const [inventory,setInventory]=useState(false);const [forge,setForge]=useState(false);const [notice,setNotice]=useState<{id:string;text:string}|null>(null);
  const [tradeQuantity,setTradeQuantity]=useState<number>(1);
  const [potionTarget,setPotionTarget]=useState<BeastId>('aqua');
  const [itemQuery,setItemQuery]=useState('');const [itemCategory,setItemCategory]=useState<ItemCategory>('all');const [itemSort,setItemSort]=useState<ItemSort>('default');const [ownedOnly,setOwnedOnly]=useState(false);
  const [journal,setJournal]=useState(false);
  const [bestiary,setBestiary]=useState(false);
  const [towerTravel,setTowerTravel]=useState(false);
  const [worldMap,setWorldMap]=useState(false);
  const [profile,setProfile]=useState(false);
  const [moreOpen,setMoreOpen]=useState(false);
  const utilityNav=useRef<HTMLDivElement>(null);
  const moreButton=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef<HTMLElement|null>(null);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [settings,setSettings]=useState<Settings>(()=>{try{return loadSettings(window.localStorage);}catch{return {...DEFAULT_SETTINGS};}});
  const [settingsSaved,setSettingsSaved]=useState(true);
  const [audioSettings,setAudioSettings]=useState<AudioSettings>(()=>{try{return readAudio(window.localStorage);}catch{return {...DEFAULT_AUDIO};}});
  const [audioSaved,setAudioSaved]=useState(true);const audio=useRef<GameAudio|null>(null);const audioConfig=useRef(audioSettings);audioConfig.current=audioSettings;
  function updateAudio(next:AudioSettings){setAudioSettings(next);audio.current?.setSettings(next);if(next.enabled)void audio.current?.unlock();try{setAudioSaved(writeAudio(window.localStorage,next));}catch{setAudioSaved(false);}}
  useEffect(()=>{const engine=new GameAudio();audio.current=engine;engine.setSettings(audioConfig.current);engine.setHidden(document.hidden);
    const unlock=()=>{void engine.unlock();};const click=(e:MouseEvent)=>{if(e.target instanceof Element&&e.target.closest('button:not(:disabled)'))engine.cue('click');};const visibility=()=>engine.setHidden(document.hidden);
    window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);document.addEventListener('click',click);document.addEventListener('visibilitychange',visibility);
    return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);document.removeEventListener('click',click);document.removeEventListener('visibilitychange',visibility);audio.current=null;engine.dispose();};},[]);
  useEffect(()=>{audio.current?.setWorldActive(!battle);},[!!battle]);
  const audioPrevious=useRef({zone,bag,notice,card:false});

  const replacingSave=useRef(false);
  function updateSettings(next:Settings){setSettings(next);try{setSettingsSaved(writeSettings(window.localStorage,next));}catch{setSettingsSaved(false);}}
  useEffect(()=>{setBag(b=>visitRegion(b,zone));},[zone]);
  const [playback,setPlayback]=useState<{before:Battle;phases:VisualPhase[];index:number;serial:number}|null>(null);
  const [impactKey,setImpactKey]=useState('idle');
  const arenaRef=useRef<HTMLDivElement>(null);
  const animationLock=useRef(false);const serial=useRef(0);
  const phase=playback?.phases[playback.index];const animating=!!phase;
  useEffect(()=>{audio.current?.setMusicScene({zone,enemyId:battle?.enemy.id,finished:!!battle&&battle.status!=='active'&&!animating});},[zone,battle?.enemy.id,battle?.status,animating]);
  const rewardCard=!!pendingCard(progress,battle,animating);
  const audioReady=useRef(false);
  useEffect(()=>{const prev=audioPrevious.current;audioPrevious.current={zone,bag,notice,card:rewardCard};if(!audioReady.current){audioReady.current=true;return;}
    if(rewardCard&&!prev.card)audio.current?.cue('card');else if(zone!==prev.zone)audio.current?.cue('travel');else if(notice&&notice!==prev.notice)audio.current?.cue('reward');else if(bag.crafted.length>prev.bag.crafted.length||Object.entries(bag.items).some(([id,n])=>(n??0)>(prev.bag.items[id as ItemId]??0)))audio.current?.cue('reward');
  },[zone,bag,notice,rewardCard]);
  const phaseKey=playback?`${playback.serial}:${playback.index}`:'idle';
  const duration=phase?(reducedMotion(settings,window.matchMedia('(prefers-reduced-motion: reduce)').matches)?120:phaseMs(phase)):0;
  const contact=phase?Math.round(impactMs(phase)*duration/phaseMs(phase)):0;
  const impacted=phaseKey===impactKey;
  const shownPhase=impacted||phase?.action==='switch'?phase:playback?.phases[playback.index-1];
  const shownBattle=playback?.before??battle;
  const shownAllyHp=shownPhase?.allyHp??shownBattle?.allyHp??0;
  const shownAllyEnergy=shownPhase?.allyEnergy??shownBattle?.energy??0;
  const playedPhases=playback?playback.index+Number(impacted):0;
  const shownLog=playback?[...playback.before.log,...playback.phases.slice(0,playedPhases).flatMap(step=>step.log??[])]:battle?.log??[];
  const actingBeast=(phase?.side==='enemy'?battle?.enemy:battle?.ally)??BEASTS.aqua;
  useBattleGeometry(arenaRef,battle?.ally.id,battle?.enemy.id);
  const lastSoundPhase=useRef('idle');const wasActiveBattle=useRef(false);
  useEffect(()=>{
    if(!battle||!phase||phaseKey===lastSoundPhase.current)return;
    lastSoundPhase.current=phaseKey;
    try{audio.current?.combatPhase(phase,duration);}catch{audio.current?.dispose();}
  },[battle,phase,phaseKey,duration]);
  useEffect(()=>{
    const result=battleOutcome(wasActiveBattle.current,battle?.status,animating);wasActiveBattle.current=result.active;
    if(result.cue)try{audio.current?.combatResult(result.cue);}catch{audio.current?.dispose();}
  },[battle?.status,animating]);
  useEffect(()=>{if(!playback||!phase)return;
   const impactTimer=window.setTimeout(()=>setImpactKey(phaseKey),contact);
   const timer=window.setTimeout(()=>{
    if(playback.index+1<playback.phases.length)setPlayback({...playback,index:playback.index+1});
    else{animationLock.current=false;setPlayback(null);}
  },duration);return ()=>{window.clearTimeout(impactTimer);window.clearTimeout(timer);};},[playback,phase,phaseKey,contact,duration]);
  const claimedBattle=useRef<Battle|null>(null);
  const battleLogRef=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{const el=battleLogRef.current;if(el)el.scrollTop=el.scrollHeight;},[battle,playedPhases,animating]);
  const [cityNpc,setCityNpc]=useState<CityNpc|null>(null);
  const [saveBlocked,setSaveBlocked]=useState(loaded.status==='invalid');
  const [saveStatus,setSaveStatus]=useState<'saved'|'unavailable'|'invalid'|'pending'>(loaded.status==='invalid'?'invalid':loaded.status==='unavailable'?'unavailable':loaded.status==='loaded'?'saved':'pending');
  // One snapshot per committed game change; position is read directly from the world ref.
  // The timer only writes when the hero has moved, and pagehide flushes the latest position.
  useLayoutEffect(()=>{
    if(saveBlocked)return;
    let last:Point|null=null;
    const flush=(force=false)=>{if(replacingSave.current)return;const point={...position.current};if(!force&&last&&Math.hypot(point.x-last.x,point.z-last.z)<.02)return;
      const snapshot:Snapshot={zone,position:point,progress,team,health,cleared,bag,battle,respawns};
      const ok=browserWrite(snapshot);if(ok)last=point;setSaveStatus(ok?'saved':'unavailable');};
    flush(true);const timer=window.setInterval(()=>flush(),1000);
    const hide=()=>flush(true);const visibility=()=>{if(document.visibilityState==='hidden')hide();};
    window.addEventListener('pagehide',hide);document.addEventListener('visibilitychange',visibility);
    return ()=>{window.clearInterval(timer);window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',visibility);};
  },[zone,progress,team,health,cleared,bag,battle,respawns,saveBlocked]);
  const startBattle=useCallback((e:LiveEncounter)=>{if(!isSpawned(respawns,e.id,Date.now())||!encountersFor(zone).some(x=>x.id===e.id)||!nearestLiveEncounter(position.current,[e])||bestiary||collection||inventory||forge||confirmReset||journal||settingsOpen||profile||worldMap||towerTravel||!!cityNpc||!canFight(team,progress,health))return;setCollection(false);setConfirmReset(false);const roll=Math.random(),lootRoll=Math.random();setBattle(current=>current??{...createBattle(e.id,progress,team,health,bag.equipment,bag.gearUpgrades,summonerBonus(bag.summoner)),captureRoll:roll,lootRoll});},[progress,team,health,bestiary,collection,inventory,forge,confirmReset,journal,settingsOpen,profile,worldMap,towerTravel,cityNpc,bag.equipment,bag.gearUpgrades,bag.summoner,respawns,zone]);
  function playAction(action:Action|{switchTo:BeastId}){if(!battle||paused||animationLock.current)return;const phases:VisualPhase[]=[];const emit=(p:VisualPhase)=>phases.push(p);const next=typeof action==='string'?act(battle,action,emit):switchBeast(battle,action.switchTo,emit);if(next===battle)return;animationLock.current=phases.length>0;setBattle(next);if(phases.length)setPlayback({before:battle,phases,index:0,serial:++serial.current});}
  const perform=(action:Action)=>playAction(action);
  function leaveBattle(){if(!battle||battle.status==='active'||animationLock.current||claimedBattle.current===battle)return;claimedBattle.current=battle;setHealth(h=>saveHealth(h,battle));if(battle.status==='victory'){setTeam(t=>leadTeam(t,battle.activeId));setProgress(p=>claimVictory(p,battle));setBag(b=>grantHuntLoot(b,progress,battle));setCleared(c=>[...new Set([...c,battle.enemy.id])]);const now=Date.now();setRespawns(r=>scheduleRespawn(r,battle.enemy.id as EnemyId,battle.enemy.rarity,now));}else{setZone('city');position.current={...CITY_START};setMapPosition({...CITY_START});setLiveMap({zone:'city',live:[]});}setBattle(null);}
  function reset(){setSettingsOpen(false);setProfile(false);setBestiary(false);setTowerTravel(false);setWorldMap(false);animationLock.current=false;setPlayback(null);setJournal(false);setSaveBlocked(false);setZone('city');position.current={...NEW_GAME_START};setMapPosition({...NEW_GAME_START});setProgress({...initialProgress,defeated:[],cards:['aqua'],beastXp:{aqua:0}});setTeam(['aqua']);setHealth({});setBag(visitRegion(emptyBag(),'city'));setPotionTarget('aqua');setInventory(false);setForge(false);setNotice(null);setCityNpc(null);setCleared([]);setRespawns({});setLiveMap({zone:'city',live:[]});setBattle(null);setCollection(false);setConfirmReset(false);}
  const topPanel=collection?'collection':inventory?'inventory':journal?'journal':bestiary?'bestiary':profile?'profile':worldMap?'worldMap':towerTravel?'towerTravel':settingsOpen?'settings':confirmReset?'reset':null;
  const openOverlay=topPanel??(forge?'forge':cityNpc?'npc':null);
  function showTopPanel(panel:typeof topPanel){
    setCollection(panel==='collection');setInventory(panel==='inventory');setJournal(panel==='journal');
    setBestiary(panel==='bestiary');setProfile(panel==='profile');setWorldMap(panel==='worldMap');
    setTowerTravel(panel==='towerTravel');setSettingsOpen(panel==='settings');setConfirmReset(panel==='reset');
    setForge(false);setCityNpc(null);setMoreOpen(false);
  }
  function toggleTopPanel(panel:NonNullable<typeof topPanel>,opener:HTMLButtonElement|null){
    if(panel===topPanel){showTopPanel(null);return;}
    returnFocus.current=opener;
    showTopPanel(panel);
  }
  useEffect(()=>{
    if(!openOverlay)return;
    const previous=returnFocus.current??(document.activeElement instanceof HTMLElement?document.activeElement:null);
    returnFocus.current=null;
    const menu=document.querySelector<HTMLElement>('.overlay-panel[aria-modal="true"]');if(!menu)return;
    const focusable=()=>Array.from(menu.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
    (menu.querySelector<HTMLElement>('.overlay-head button')??focusable()[0])?.focus({preventScroll:true});
    const trap=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||document.querySelector('.card-reveal[open]'))return;
      if(e.key==='Escape'&&openOverlay!=='bestiary'){
        e.preventDefault();showTopPanel(null);return;
      }
      if(e.key!=='Tab')return;
      const nodes=focusable(),first=nodes[0],last=nodes[nodes.length-1],active=document.activeElement;
      if(first&&last&&(!menu.contains(active)||(e.shiftKey&&active===first)||(!e.shiftKey&&active===last))){e.preventDefault();(e.shiftKey?last:first).focus();}
    };
    document.addEventListener('keydown',trap);return()=>{document.removeEventListener('keydown',trap);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[openOverlay]);
  useEffect(()=>{
    if(!moreOpen)return;
    const clickOutside=(event:PointerEvent)=>{if(event.target instanceof Node&&!utilityNav.current?.contains(event.target))setMoreOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMoreOpen(false);moreButton.current?.focus();}};
    document.addEventListener('pointerdown',clickOutside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',clickOutside);document.removeEventListener('keydown',escape);};
  },[moreOpen]);
  const paused=settingsOpen||profile||bestiary||collection||inventory||forge||confirmReset||journal||worldMap||towerTravel||!!cityNpc;
  const openForge=useCallback(()=>{if(paused||battle)return;if(!isCity(zone))return;const npc=nearestCityNpc(position.current,zone);if(npc?.id==='smith'&&atForge(position.current,zone)){setNotice(null);setForge(true);return;}setCityNpc(npc);},[paused,battle,zone]);
  const craftItem=(id:GearId)=>{if(!battle&&forge)setBag(b=>craft(b,id,position.current,zone));};
  const equipItem=(beast:BeastId,id:GearId)=>{if(!battle&&forge&&atForge(position.current,zone))setBag(b=>equip(b,beast,id,progress.cards));};
  const unequipItem=(beast:BeastId,slot:Slot)=>{if(!battle&&forge&&atForge(position.current,zone))setBag(b=>unequip(b,beast,slot));};
  const gold=goldBalance(bag,progress);
  const chapter=mentorChapter(bag,progress);
  const beginStory=()=>{if(!battle&&zone==='city'&&cityNpc?.id==='mentor'&&nearestCityNpc(position.current,zone)?.id==='mentor'&&chapter.canBegin)setBag(b=>acceptQuest(b,'initiation',true));};
  const advanceChapter=(npc:StoryNpc,step:number)=>{const here=!battle&&zone==='city'&&nearestCityNpc(position.current,zone)?.id===npc&&(npc==='mentor'?cityNpc?.id==='mentor':forge);if(here)setBag(b=>advanceStory(b,progress,npc,step,true,false));};
  const guildHere=()=>!battle&&isCity(zone)&&cityNpc?.id==='guild'&&nearestCityNpc(position.current,zone)?.id==='guild';
  const accept=(id:QuestId)=>{if(guildHere())setBag(b=>acceptQuest(b,id,true,zone==='city2'?'city2':'city'));};
  const claim=(id:QuestId)=>{if(guildHere())setBag(b=>claimQuest(b,progress,id,true,zone==='city2'?'city2':'city'));};
  const readyQuests=QUEST_IDS.filter(id=>questStatus(id,bag,progress)==='ready').length;
  const potions=potionCount(bag);
  const shop=(id:TradeId,mode:'buy'|'sell')=>{if(!battle&&isCity(zone)&&cityNpc?.id==='merchant'&&nearestCityNpc(position.current,zone)?.id==='merchant')setBag(b=>trade(b,progress,id,mode,true,tradeQuantity));};
  const brew=()=>{if(!battle&&isCity(zone)&&cityNpc?.id==='inn'&&nearestCityNpc(position.current,zone)?.id==='inn')setBag(b=>brewPotion(b,true,false));};
  const drink=()=>{if(battle||!inventory)return;const next=usePotion(bag,progress,health,potionTarget,false);setBag(next.bag);setHealth(next.health);};
  const depleted=depletedResources(bag,clock);
  
  const collect=useCallback(()=>{if(paused||battle)return;const here={...position.current};const now=Date.now();const node=nearestResource(here,depletedResources(bag,now),zone);if(!node)return;setBag(b=>gatherRenewable(b,node.id,here,zone,now));setNotice({id:node.id,text:`Получено: ${ITEMS[node.kind].name} ×${node.amount}`});},[paused,battle,bag,zone]);
  const playerXp=levelProgress(progress.xp);const level=playerXp.level;
  const ready=canFight(team,progress,health);
  const needsRest=progress.cards.some(raw=>{const id=raw as BeastId;return currentHp(id,progress,health)<scaledBeast(id,progress).hp;});
  const companion=worldCompanion(team,progress,health);
  const unlocked=towerUnlocked(progress.defeated,bag.crafted);
  const fieldClear=ENCOUNTERS.every(e=>progress.defeated.includes(e.id));
  const towerClear=isTower(zone)&&encountersFor(zone).every(e=>progress.defeated.includes(e.id));
  const secondUnlocked=secondFloorUnlocked(progress.defeated);const thirdUnlocked=thirdFloorUnlocked(progress.defeated);const fourthUnlocked=fourthFloorUnlocked(progress.defeated);const fifthUnlocked=fifthFloorUnlocked(progress.defeated);const sixthUnlocked=sixthFloorUnlocked(progress.defeated);const seventhUnlocked=seventhFloorUnlocked(progress.defeated);const eighthUnlocked=eighthFloorUnlocked(progress.defeated);const ninthUnlocked=ninthFloorUnlocked(progress.defeated);const tenthUnlocked=tenthFloorUnlocked(progress.defeated);
  
  const travel=useCallback(()=>{if(paused||battle)return;const destination=travelDestination(position.current,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked);if(!destination)return;position.current={...destination.position};setMapPosition({...destination.position});setNotice(null);setCityNpc(null);setZone(destination.zone);},[paused,battle,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked]);
  const destinationAt=(p:Point)=>travelDestination(p,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked);
  const target=selectInteraction(mapPosition,zone,liveMap.zone===zone?liveMap.live:[],depleted,!!destinationAt(mapPosition),ready,bag);
  const interact=(live:LiveEncounter[])=>{if(paused||battle)return;const here=position.current;const current=selectInteraction(here,zone,live.filter(e=>isSpawned(respawns,e.id,Date.now())),depletedResources(bag,Date.now()),!!destinationAt(here),ready,bag);if(!current||interactionKey(current)!==interactionKey(target))return;
    if(current.kind==='npc'){audio.current?.cue('interact');openForge();}else if(current.kind==='resource')collect();else if(current.kind==='gate'&&current.enabled)travel();else if(current.kind==='beast')startBattle(current.beast);else if(current.kind==='exploration'){const n=current.node;setBag(b=>discover(b,n.id,here,zone,!!battle));setNotice({id:n.id,text:'kind' in n?`Найдено: ${n.name} · ${n.gold} ◉ · ${Object.entries(n.items).map(([k,v])=>`${ITEMS[k as ItemId].name} ×${v}`).join(', ')}`:`Открыта путевая точка: ${n.name}`});}
  };
  const gateTitle=(gate:Zone)=>isTower(gate)&&isTower(zone)?(floorNumber(gate)>floorNumber(zone)?`Подняться на этаж ${floorNumber(gate)}`:`Спуститься на этаж ${floorNumber(gate)}`):gate==='city2'?'Войти в Лунный берег':gate==='forest'?(zone==='city2'?'Вернуться в Шепчущий лес':'Войти в Шепчущий лес'):gate==='city'?'Войти в Рассветную гавань':gate==='clearing'?'Вернуться на поляну':unlocked?'Войти в башню':'Башня закрыта';
  const towerTravelAvailable=canOpenTowerTravel(zone,mapPosition,progress.defeated,bag.crafted,!!battle);
  function jumpTower(target:number){
    if(!towerTravel||settingsOpen||profile||worldMap||bestiary||collection||inventory||forge||journal||confirmReset||cityNpc||battle||animationLock.current)return;
    const destination=towerFastDestination(zone,position.current,target,progress.defeated,bag.crafted,!!battle);
    if(!destination)return;
    position.current={...destination.position};setMapPosition({...destination.position});setNotice(null);setTowerTravel(false);setWorldMap(false);setZone(destination.zone);
  }
  function jumpCity(id:string){if(!worldMap||settingsOpen||profile||battle||collection||inventory||forge||journal||towerTravel||bestiary||confirmReset||cityNpc)return;const destination=cityTravelDestination(bag,zone,position.current,id,!!battle);if(!destination)return;position.current={...destination.position};setMapPosition({...destination.position});setLiveMap({zone:destination.zone,live:[]});setNotice(null);setWorldMap(false);setZone(destination.zone);}
  const train=(path:Path)=>{if(profile&&!battle)setBag(b=>learnTalent(b,progress,path,false));};
  const specialize=(path:Path)=>{if(profile&&!battle)setBag(b=>chooseSpecialization(b,progress,path,false));};
  const respec=()=>{if(profile&&!battle)setBag(b=>resetTalents(b,false));};
  const currentSnapshot=():Snapshot=>({zone,position:{...position.current},progress,team,health,cleared,bag,battle,respawns});
  function downloadJson(raw:string,name:string){const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function exportGame(){if(battle||saveBlocked)return false;try{downloadJson(exportSnapshot(currentSnapshot()),'summoners-chronicles-save.json');return true;}catch{return false;}}
  function backupGame(){try{const raw=window.localStorage.getItem(IMPORT_BACKUP_KEY);if(raw===null)return false;downloadJson(raw,'summoners-chronicles-before-import.json');return true;}catch{return false;}}
  function importGame(raw:string){if(battle||!settingsOpen||replacingSave.current)return false;try{replacingSave.current=true;if(!replaceSave(window.localStorage,raw,saveBlocked?null:currentSnapshot())){replacingSave.current=false;return false;}}catch{replacingSave.current=false;return false;}try{window.location.reload();}catch{window.alert('Сохранение импортировано. Перезагрузи страницу вручную, прежде чем продолжать игру.');}return true;}
  return <main className={`game-shell ${battle?'in-battle':''} ${settings.motion==='reduced'?'reduce-motion':''}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark" aria-hidden="true">✦</div><div><div className="eyebrow">CARD GAME V2 · V{version}</div><h1>Хроники призывателя</h1></div></div>
      <div className="top-meta">
        <span className="mode-label"><i/>{battle?'ПОШАГОВЫЙ БОЙ':'ИССЛЕДОВАНИЕ'}</span>
        <nav className="primary-nav" aria-label="Основные разделы">
          <button className="subtle" onClick={event=>toggleTopPanel('collection',event.currentTarget)} aria-expanded={collection}>Коллекция <b>{progress.cards.length}</b></button>
          <button className="subtle" onClick={event=>toggleTopPanel('inventory',event.currentTarget)} aria-expanded={inventory}>Рюкзак <b>{itemCount(bag)+bag.crafted.length+potions}</b></button>
          {!battle&&<button className="subtle" onClick={event=>toggleTopPanel('journal',event.currentTarget)} aria-expanded={journal}>Задания{readyQuests>0&&<b>{readyQuests}</b>}</button>}
        </nav>
        <span className="gold-wallet" title="Золотые монеты">◉ <b>{gold}</b></span>
        <button className="subtle audio-toggle" type="button" aria-pressed={audioSettings.enabled} aria-label={audioSettings.enabled?'Выключить звук':'Включить звук'} onClick={()=>updateAudio({...audioSettings,enabled:!audioSettings.enabled})}>{audioSettings.enabled?'♪ Звук':'♪ Без звука'}</button>
        <div className="utility-nav" ref={utilityNav} onBlur={event=>{if(event.relatedTarget instanceof Node&&!event.currentTarget.contains(event.relatedTarget))setMoreOpen(false);}}>
          <button className="subtle nav-more" type="button" ref={moreButton} aria-expanded={moreOpen} aria-controls="extra-navigation" onClick={()=>setMoreOpen(open=>!open)}>Ещё <span aria-hidden="true">⌄</span></button>
          <nav id="extra-navigation" className="nav-popover" aria-label="Дополнительные разделы" hidden={!moreOpen}>
            {!battle&&<>
              <button className="subtle" onClick={()=>toggleTopPanel('worldMap',moreButton.current)} aria-expanded={worldMap}>Карта мира</button>
              <button className="subtle" onClick={()=>toggleTopPanel('bestiary',moreButton.current)} aria-expanded={bestiary}>Бестиарий</button>
              <button className="subtle" onClick={()=>toggleTopPanel('profile',moreButton.current)} aria-expanded={profile}>Призыватель</button>
              {towerTravelAvailable&&<button className="subtle tower-travel-toggle" onClick={()=>toggleTopPanel('towerTravel',moreButton.current)} aria-expanded={towerTravel}>Этажи башни</button>}
              <button className="subtle" onClick={()=>toggleTopPanel('settings',moreButton.current)} aria-expanded={settingsOpen}>Настройки</button>
            </>}
            <button className="subtle reset" onClick={()=>toggleTopPanel('reset',moreButton.current)} aria-expanded={confirmReset}>Сброс прогресса</button>
          </nav>
        </div>
      </div>
    </header>
    {!battle?<section className="world-screen" aria-label={zone==='forest'?'Шепчущий лес':isCity(zone)?(zone==='city2'?'Лунный берег':'Рассветная гавань'):isTower(zone)?'Башня':'Тренировочная поляна'}>
      <World key={zone} onSound={sample=>{try{audio.current?.update(sample);}catch{audio.current?.dispose();}}} quality={settings.quality} motion={settings.motion} zone={zone} companion={companion} gear={bag.equipment[companion]} position={position} respawns={respawns} onMove={(p,live)=>{setMapPosition(p);setLiveMap({zone,live});}} onInteract={interact} interactionRef={interactionRef} paused={paused} gathered={depleted} exploration={bag.exploration}/>
      <div className="world-top"><div className="location"><div className="eyebrow">{zone==='forest'?'ЛЕС · ЗОНА 03':isCity(zone)?(zone==='city2'?'ГОРОД · ЗОНА 04':'ГОРОД · ЗОНА 02'):isTower(zone)?`БАШНЯ · ЭТАЖ ${String(floorNumber(zone)).padStart(2,'0')} / 10`:'ПРОЛОГ · ЗОНА 01'}</div><h2>{zone==='forest'?'Шепчущий лес':isCity(zone)?(zone==='city2'?'Лунный берег':'Рассветная гавань'):isTower(zone)?floorName(zone):'Поляна пробуждения'}</h2><p>{zone==='forest'?'Древние руины · дикие звери':isCity(zone)?(zone==='city'?'Гильдия · лавка · таверна · кузница':'Гильдия · лавка · таверна'):isTower(zone)?(zone==='tower10'?'Последняя печать · уникальный страж':'Победи дозорных и раскрой печать'):'Учебная зона перед башней · дикие звери'}</p></div><div className="map-hunt"><LocalMapView zone={zone} position={mapPosition} live={liveMap.zone===zone?liveMap.live:[]} gathered={depleted} exploration={bag.exploration}/>{settings.showTrackers&&!isCity(zone)&&<details className="hunt-tracker panel"><summary>Охота · {encountersFor(zone).filter(e=>isSpawned(respawns,e.id,clock)).length}/{encountersFor(zone).length} зверей</summary>{encountersFor(zone).map(e=>{const left=respawnRemaining(respawns,e.id,clock);return <div key={e.id} className="hunt-row"><span style={{color:rarityColor(BEASTS[e.id].rarity)}}>{e.name}</span><small>{left?`Возврат ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'В мире'} · {progress.cards.includes(e.id)?'Есть':`${Math.round(captureChance(BEASTS[e.id].rarity)*100)}%`}</small></div>;})}</details>}{settings.showTrackers&&resourcesFor(zone).length>0&&<details className="hunt-tracker panel"><summary>Ресурсы · {resourcesFor(zone).filter(r=>!depleted.includes(r.id)).length}/{resourcesFor(zone).length}</summary>{resourcesFor(zone).map(r=>{const left=resourceRemaining(bag,r,clock);return <div key={r.id} className="hunt-row"><span style={{color:ITEMS[r.kind].color}}>{r.name} ×{r.amount}</span><small>{left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'Доступно'}</small></div>;})}</details>}</div></div>
      {zone==='forest'?<aside className="quest panel" data-collapsed={guideCollapsed}><button type="button" className="guide-toggle" aria-expanded={!guideCollapsed} aria-controls="world-guide-content" onClick={()=>setGuideCollapsed(v=>!v)}><span>Подсказки локации</span><b aria-hidden="true">{guideCollapsed?'+':'−'}</b></button><div id="world-guide-content" hidden={guideCollapsed}><div className="eyebrow gold">✦ ШЕПОТ РУИН</div><h3>{FOREST_ENCOUNTERS.every(e=>progress.defeated.includes(e.id))?'Лес исследован':'Исследуй древний лес'}</h3><p>Два новых зверя охраняют старые руины. Подготовь команду перед боем.</p>{FOREST_ENCOUNTERS.map(e=><div className="quest-row" key={e.id}><span className={progress.defeated.includes(e.id)?'done':''}>{progress.defeated.includes(e.id)?'✓':'◇'}</span>{e.name}<small>ур. {e.level}</small></div>)}<p>Западная дорога ведёт на поляну, восточная — в Лунный берег.</p><div className="resource-quest"><div className="eyebrow gold">◆ ЛЕСНЫЕ ЗАПАСЫ</div><strong>{gatheredInZone('forest',bag.gathered)} / {resourcesFor('forest').length} точек</strong><Meter value={gatheredInZone('forest',bag.gathered)} max={resourcesFor('forest').length} label="Добыча"/><p>Руда на северо-востоке, травы на юге, ветви на западе. Серебряные тайники и рунические осколки ищи у новых ответвлений и древних руин.</p></div></div></aside>:isCity(zone)?<aside className="quest panel" data-collapsed={guideCollapsed}><button type="button" className="guide-toggle" aria-expanded={!guideCollapsed} aria-controls="world-guide-content" onClick={()=>setGuideCollapsed(v=>!v)}><span>Подсказки локации</span><b aria-hidden="true">{guideCollapsed?'+':'−'}</b></button><div id="world-guide-content" hidden={guideCollapsed}><div className="eyebrow gold">✦ {zone==='city2'?'ВТОРОЙ ГОРОД':'ПЕРВЫЙ ГОРОД'}</div><h3>{zone==='city'&&chapter.canBegin?'Поговори с Арденом':'Добро пожаловать!'}</h3><p>{zone==='city'&&chapter.canBegin?'Наставник рядом со стартом. Подойди и нажми E, чтобы начать историю.':'Безопасная зона. Подойди к жителю и нажми E.'}</p>{cityNpcs(zone).map(n=><div key={n.id} className="resource-quest"><strong>{n.role}</strong><p>{n.name}</p></div>)}<p>Северные ворота ведут {zone==='city2'?'в Шепчущий лес':'на поляну'}.</p></div></aside>:zone==='clearing'?<aside className="quest panel" data-collapsed={guideCollapsed}><button type="button" className="guide-toggle" aria-expanded={!guideCollapsed} aria-controls="world-guide-content" onClick={()=>setGuideCollapsed(v=>!v)}><span>Подсказки локации</span><b aria-hidden="true">{guideCollapsed?'+':'−'}</b></button><div id="world-guide-content" hidden={guideCollapsed}><div className="eyebrow gold">✦ ПЕРВОЕ ИСПЫТАНИЕ</div><h3>{fieldClear?'Испытание пройдено':'След призывателя'}</h3><p>{fieldClear?'Оба зверя побеждены. Они вернутся через некоторое время: охоться за недостающими карточками.':'Найди зверей на поляне и испытай своего первого призыва.'}</p>{ENCOUNTERS.map(e=><div className="quest-row" key={e.id}><span className={progress.defeated.includes(e.id)?'done':''}>{progress.defeated.includes(e.id)?'✓':'◇'}</span>{e.name}<small>ур. {e.level}</small></div>)}<div className="resource-quest"><div className="eyebrow gold">◆ ЗАПАСЫ ДЛЯ КУЗНИЦЫ</div><strong>{gatheredInZone('clearing',bag.gathered)} / {RESOURCES.length} точек</strong><Meter value={gatheredInZone('clearing',bag.gathered)} max={RESOURCES.length} label="Добыча"/></div><div className="resource-quest"><div className="eyebrow gold">✦ ПЕРВАЯ КОВКА</div><strong>{bag.crafted.length?`Изготовлено ${bag.crafted.length}/${Object.keys(RECIPES).length}`:'Поговори с Эйрой'}</strong><p>{bag.crafted.length?'Снаряжение можно примерить в кузнице.':'Эйра ждёт в кузнице Рассветной гавани. Южная дорога (E).'}</p></div><div className="resource-quest"><div className="eyebrow gold">◇ ВХОД В БАШНЮ</div><p>{unlocked?'Вход открыт. Следуй к северной башне.':'Победи обоих зверей и изготовь хотя бы один предмет.'}</p></div><div className="resource-quest"><div className="eyebrow gold">✦ НОВЫЕ СТИХИИ</div><strong>{EXTRA_ENCOUNTERS.filter(e=>progress.defeated.includes(e.id)).length}/3 зверей</strong><p>Новые встречи: запад, восток и юго-восток поляны.</p><p>Южная дорога (E) ведёт в город, восточная — в лес.</p></div></div></aside>:<aside className="quest panel" data-collapsed={guideCollapsed}><button type="button" className="guide-toggle" aria-expanded={!guideCollapsed} aria-controls="world-guide-content" onClick={()=>setGuideCollapsed(v=>!v)}><span>Подсказки локации</span><b aria-hidden="true">{guideCollapsed?'+':'−'}</b></button><div id="world-guide-content" hidden={guideCollapsed}><div className="eyebrow gold">✦ ПЕЧАТЬ {floorNumber(zone)}</div><h3>{towerCompleted(progress.defeated)&&zone==='tower10'?'Башня пройдена':towerClear?'Этаж пройден':floorName(zone)}</h3><p>{towerClear?(floorNumber(zone)===10?'Все десять печатей раскрыты. Вернись к Ардену в Рассветную гавань.':'Печать раскрыта. Северный портал ведёт на следующий этаж.'):'Внутри башни встречаются более сильные звери. Здоровье сохраняется, для отдыха возвращайся в городскую таверну.'}</p>{encountersFor(zone).map(e=><div className="quest-row" key={e.id}><span className={progress.defeated.includes(e.id)?'done':''}>{progress.defeated.includes(e.id)?'✓':'◇'}</span>{e.name}<small>ур. {e.level}</small></div>)}</div></aside>}
      <div className="world-bottom"><div className="player-panel panel"><div className="avatar">✦</div><div><div className="eyebrow">НАЧИНАЮЩИЙ ПРИЗЫВАТЕЛЬ</div><strong>Уровень {level}</strong><Meter value={playerXp.remaining} max={playerXp.required} label="Опыт"/><small className="companion-label">Спутник: {BEASTS[companion].name}</small></div></div><div className="interaction">{notice&&(bag.gathered.includes(notice.id)||bag.exploration?.waypoints.some(id=>id===notice.id)||bag.exploration?.treasures.some(id=>id===notice.id))&&<div className="gather-notice" role="status">{notice.text}<button aria-label="Закрыть уведомление" onClick={()=>setNotice(null)}>×</button></div>}{target?<button className="primary engage" disabled={paused||(target.kind==='gate'&&!target.enabled)} onClick={()=>interactionRef.current?.()}><kbd>E</kbd><span className="engage-copy">{target.kind==='npc'?`Поговорить: ${target.npc.name}`:target.kind==='resource'?`Собрать · ${target.node.name}`:target.kind==='gate'?gateTitle(target.zone):target.kind==='exploration'?`Исследовать · ${target.node.name}`:'Вступить в бой'}<small>{target.kind==='npc'?target.npc.role:target.kind==='resource'?`${ITEMS[target.node.kind].name} ×${target.node.amount}`:target.kind==='gate'?(target.enabled?'Переход между локациями':'Победи дозорных и выполни условия входа'):target.kind==='exploration'?('kind' in target.node?'Тайник · разовая награда':'Открыть путевую точку'):`${target.beast.name} · ур. ${target.beast.level} · ${temperamentName(target.beast.id)} · ${progress.cards.includes(target.beast.id)?'Карточка есть':`Шанс карточки ${Math.round(captureChance(BEASTS[target.beast.id].rarity)*100)}%`}`}</small></span></button>:<div className="interaction-hint"><kbd>E</kbd><span>{isCity(zone)?'Подойди к жителю или воротам':!ready?'Нет здоровых зверей. Вернись в городскую таверну или измени команду.':'Подойди к зверю, ресурсу, тайнику или порталу'}</span></div>}</div><div className="controls panel"><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>Движение / стрелки</span></div><div><kbd>Shift</kbd><span>Бег</span><kbd>E</kbd><span>Взаимодействие</span></div></div></div>
    </section>:<section className="battle-screen" aria-label="Пошаговое сражение"><div className="battle-head"><div><div className="eyebrow gold">{battle.enemy.id==='aether'?'БОСС · ПОСЛЕДНЯЯ ПЕЧАТЬ':'БОЕВОЕ ИСПЫТАНИЕ · 1 НА 1'}</div><h2>{battle.enemy.id==='aether'?'Страж первой башни':'Столкновение'}</h2></div><div className="turn"><span className="eyebrow">РАУНД</span><b>{shownBattle?.status==='defeat'?shownBattle.turn-1:shownBattle?.turn}</b></div><div className="element-guide">{ELEMENT_NAMES[battle.ally.element]} → {ELEMENT_NAMES[battle.enemy.element]}: ×{multiplier(battle.ally.element,battle.enemy.element)}<small>Сильна против: {WINS[battle.ally.element].map(e=>ELEMENT_NAMES[e]).join(', ')}</small><small>Преимущество действует на навыки</small></div></div>
      <div ref={arenaRef} className={`arena ${isTower(zone)?'tower-arena':''} ${battle.enemy.id==='aether'?'guardian-arena':''}`} data-pending-impact={phase&&!impacted?'true':undefined} style={phase?{'--battle-phase':`${duration}ms`,'--battle-feedback':`${Math.min(560,duration-contact-30)}ms`} as import('react').CSSProperties:undefined}><div className="arena-grid"/>
        <Fighter beast={battle.ally} hp={shownAllyHp} energy={shownAllyEnergy} combat={shownPhase?.allyCombat??shownBattle?.tactics?.allies[battle.activeId]} phase={phase} phaseKey={phaseKey} actingBeast={actingBeast} impacted={impacted}/>
        <Fighter beast={battle.enemy} hp={shownPhase?.enemyHp??shownBattle?.enemyHp??battle.enemyHp} energy={shownPhase?.enemyEnergy??shownBattle?.tactics?.enemyEnergy??MAX_ENERGY} combat={shownPhase?.enemyCombat??shownBattle?.tactics?.enemy} phase={phase} phaseKey={phaseKey} actingBeast={actingBeast} impacted={impacted} enemy/>
        {phase&&<PhaseBanner key={`banner:${phaseKey}`} phase={phase} actingBeast={actingBeast} impacted={impacted}/>}
      </div>
      <div className="battle-bottom"><div className="action-panel panel"><div className="action-title"><div><div className="eyebrow gold">{animating?'ВОСПРОИЗВЕДЕНИЕ ХОДА':battle.status==='active'?'ТВОЙ ХОД':'БОЙ ЗАВЕРШЁН'}</div><h3>{animating?'Выполняется действие':battle.status==='active'?(battle.allyHp===0?'Выбери замену':'Выбери действие'):battle.status==='victory'?'Победа!':'Поражение'}</h3></div><div className="energy"><span>Энергия</span>{Array.from({length:MAX_ENERGY},(_,i)=><i key={i} className={i<shownAllyEnergy?'filled':''}/>)}<b>{shownAllyEnergy}/{MAX_ENERGY}</b></div></div>
      {(animating||battle.status==='active')?<><div className="passive-info"><b>Пассивный навык · <SkillHint name={PASSIVES[battle.activeId].name} details={passiveDetails(battle.activeId,battle.ally,battle.enemy)} className="passive-hint"><SkillIcon beastId={battle.activeId} action="passive"/> {PASSIVES[battle.activeId].name}</SkillHint></b><small>Действует автоматически · Враг: <SkillHint name={PASSIVES[battle.enemy.id as BeastId].name} details={passiveDetails(battle.enemy.id as BeastId,battle.enemy,battle.ally)} className="passive-hint"><SkillIcon beastId={battle.enemy.id} action="passive"/> {PASSIVES[battle.enemy.id as BeastId].name}</SkillHint></small></div><div className="actions"><SkillAction kind="basic-action" name="Атака" icon={<SkillIcon beastId={battle.activeId} action="attack"/>} details={actionDetails(battle.activeId,'attack',undefined,0,false,{actor:battle.ally,target:battle.enemy})} summary="+1 энергия · без КД" disabled={battle.allyHp===0||paused||animating} onClick={()=>perform('attack')}/><SkillAction kind="basic-action" name="Защита" icon={<SkillIcon beastId={battle.activeId} action="guard"/>} details={actionDetails(battle.activeId,'guard',undefined,0,false,{actor:battle.ally,target:battle.enemy})} summary="+1 энергия · без КД" disabled={battle.allyHp===0||paused||animating} onClick={()=>perform('guard')}/><SkillAction kind="innate-action" name={MOVES[battle.activeId].skill.name} icon={<SkillIcon beastId={battle.activeId} action="skill"/>} details={actionDetails(battle.activeId,'skill',undefined,battle.cooldown,false,{actor:battle.ally,target:battle.enemy})} summary={`−2 энергии · ${battle.cooldown?`Ост. КД ${battle.cooldown}`:'КД 2'}`} disabled={battle.energy<SKILL_COST||battle.cooldown>0||battle.allyHp===0||paused||animating} onClick={()=>perform('skill')}/>{EXTRA_SKILLS.map(k=>{const f=battle.team.find(x=>x.id===battle.activeId)!;const rule=EXTRA_RULES[k],cd=extraCooldown(f,k);return <SkillAction key={k} kind={k==='heavy'?'heavy-action':'ward-action'} name={extraName(f.id,k)} icon={<SkillIcon beastId={f.id} action={k}/>} details={actionDetails(f.id,k,undefined,cd,false,{actor:f.beast,target:battle.enemy,charge:battle.tactics?.allies[f.id]?.charge})} summary={`−${rule.cost} энергии · ${cd?`Ост. КД ${cd}`:`КД ${rule.cd}`}`} disabled={animating||paused||!battle.allyHp||battle.energy<rule.cost||cd>0} onClick={()=>perform(k)}/>})}{(()=>{const f=battle.team.find(x=>x.id===battle.activeId)!;const cd=extraCooldown(f,'weapon');const equipped=hasWeaponSkill(f.beast);const rule=weaponSkill(f.beast.gear);return <SkillAction kind="weapon-action" name={equipped?extraName(f.id,'weapon',f.beast.gear):'Навык оружия'} icon={<SkillIcon beastId={f.id} action="weapon" weapon={f.beast.gear?.weapon}/>} details={actionDetails(f.id,'weapon',f.beast.gear,cd,false,{actor:f.beast,target:battle.enemy})} summary={rule?`−${rule.cost} энергии · ${cd?`Ост. КД ${cd}`:`КД ${rule.cd}`}`:'Нет оружия'} disabled={animating||!equipped||paused||!battle.allyHp||battle.energy<(rule?.cost??99)||cd>0} onClick={()=>perform('weapon')}/>})()}</div></>:<div className="result">{battle.status==='victory'?<div className="hunt-result"><LootSummary progress={progress} battle={battle} bag={bag}/><strong className={captureResult(progress,battle)==='captured'?'hunt-success':'hunt-neutral'}>{captureResult(progress,battle)==='captured'?`✦ Получена карточка «${battle.enemy.name}»!`:captureResult(progress,battle)==='owned'?'Карточка уже в коллекции.':`Карточка не выпала · шанс ${Math.round(captureChance(battle.enemy.rarity)*100)}%.`}</strong><small>Зверь вернётся через {respawnSeconds(battle.enemy.rarity)} сек. после выхода из боя.</small></div>:<p>Ты вернёшься в Рассветную гавань. В таверне Миры можно восстановить здоровье, прогресс сохранится.</p>}<button className="primary" disabled={animating} onClick={leaveBattle}>{battle.status==='victory'?(isTower(zone)?'Вернуться на этаж':'Вернуться в мир'):'Вернуться в Рассветную гавань'}</button></div>}</div><aside className="log panel"><div className="eyebrow">ЖУРНАЛ БОЯ</div><div ref={battleLogRef} role="log" aria-live="polite">{shownLog.slice(-12).map((line,i)=><p key={`${battle.turn}-${i}`}><span aria-hidden="true" className="log-dot"/>{line}</p>)}</div></aside></div>
      <div className="reserve panel"><div className="reserve-heading"><div><div className="eyebrow gold">КОМАНДА · {battle.team.length}/3</div><small>{animating?'Выполняется ход':battle.status!=='active'?'Бой завершён':battle.allyHp===0?'Выбери замену бесплатно':battle.activeId==='gale'&&!battle.tactics?.allies.gale?.used?'Попутный ветер: первая смена бесплатна':'Смена тратит ход (кроме пассивок)'}</small></div><div className="intent"><span className="eyebrow">НАМЕРЕНИЕ ВРАГА</span><strong>{animating?'Выполняется ход':battle.status==='active'?(battle.tactics?.enemy.freeze?'Заморозка · пропуск':<SkillHint name={actionName(battle.enemy.id as BeastId,plannedEnemyAction(battle))} details={actionDetails(battle.enemy.id as BeastId,plannedEnemyAction(battle),undefined,0,true,{actor:battle.enemy,target:battle.ally,charge:battle.tactics?.enemy.charge})} className="passive-hint"><SkillIcon beastId={battle.enemy.id} action={plannedEnemyAction(battle)}/> {actionName(battle.enemy.id as BeastId,plannedEnemyAction(battle))}</SkillHint>):'—'}</strong><small className="battle-hunt-chance">{progress.cards.includes(battle.enemy.id)?'Карточка уже в коллекции':`Шанс карточки: ${Math.round(captureChance(battle.enemy.rarity)*100)}%`}</small></div></div><div className="reserve-grid">{battle.team.map(f=>{
        const active=f.id===battle.activeId;
        const hp=active?shownAllyHp:f.hp;
        const energy=active?shownAllyEnergy:f.energy;
        const timing=shownBattle?.team.find(previous=>previous.id===f.id)??f;
        return <button key={f.id} className={`reserve-beast ${active?'active-beast':''} ${hp===0?'knocked':''}`} disabled={battle.status!=='active'||hp===0||active||paused||animating} onClick={()=>playAction({switchTo:f.id})}><img className="reserve-portrait" src={cardPortrait(f.id)} alt="" onError={e=>{e.currentTarget.hidden=true;}}/><div className="reserve-identity"><strong style={{color:rarityColor(f.beast.rarity)}}>{f.beast.name}</strong><small className="reserve-state">{hp===0?'Повержен':active?'На поле':'Вывести на поле'} · ур. {f.beast.level}</small></div><Meter value={hp} max={f.beast.hp} label="Здоровье"/><small>Энергия {energy}/{MAX_ENERGY} · {timing.cooldown?`КД ${timing.cooldown}`:'Готов'} · навыки: {(timing.cooldown===0?1:0)+EXTRA_SKILLS.filter(k=>extraCooldown(timing,k)===0).length}/3</small></button>;
      })}</div></div>
    </section>}
    {bestiary&&!battle&&<Bestiary progress={progress} bag={bag} respawns={respawns} now={clock} close={()=>setBestiary(false)}/>}
    {collection&&<Collection progress={progress} team={team} health={health} bag={bag} battle={battle} close={()=>setCollection(false)} onToggle={id=>{if(!battle)setTeam(t=>toggleTeam(t,id,progress.cards));}} onLead={id=>{if(!battle)setTeam(t=>leadTeam(t,id));}} onEquip={(id,gear,transfer)=>{if(collection&&!battle)setBag(b=>changeCollectionGear(b,progress.cards,id,gear,false,transfer));}} onUnequip={(id,slot)=>{if(collection&&!battle)setBag(b=>removeCollectionGear(b,progress.cards,id,slot,false));}}/>}
    {inventory&&<aside className="overlay-panel panel fullscreen-menu inventory-panel" role="dialog" aria-modal="true" aria-label="Рюкзак призывателя"><div className="overlay-head"><h2>Рюкзак призывателя</h2><button className="subtle" onClick={()=>setInventory(false)} aria-label="Закрыть">×</button></div><p>Материалы, трофеи, расходники и снаряжение. Экипировку можно менять в коллекции вне боя.</p><div className="inventory-summary"><span>Предметов <b>{itemCount(bag)+bag.crafted.length+potions}</b></span><span>Видов материалов <b>{Object.keys(bag.items).length}/{Object.keys(ITEMS).length}</b></span></div>
<div className="item-toolbar"><label>Поиск<input value={itemQuery} onChange={e=>setItemQuery(e.target.value)} placeholder="Название предмета"/></label><label>Сортировка<select value={itemSort} onChange={e=>setItemSort(e.target.value as ItemSort)}><option value="default">По категориям</option><option value="name">По названию</option><option value="count">По количеству</option><option value="rarity">По редкости экипировки</option></select></label><label className="item-check"><input type="checkbox" checked={ownedOnly} onChange={e=>setOwnedOnly(e.target.checked)}/> Только имеющиеся</label><button className="subtle" onClick={()=>{setItemQuery('');setItemCategory('all');setItemSort('default');setOwnedOnly(false);}}>Сбросить фильтры</button></div>
<div className="forge-category-filter" role="group" aria-label="Категории рюкзака">{(['all','Материалы','Трофеи','Расходники','Снаряжение'] as const).map(category=><button key={category} className={itemCategory===category?'forge-category active':'forge-category'} aria-pressed={itemCategory===category} onClick={()=>setItemCategory(category)}>{category==='all'?'Все':category}</button>)}</div>
{(()=>{const entries=filterInventory(inventoryEntries(bag,potions),itemCategory,itemQuery,ownedOnly,itemSort);return <><p role="status">Найдено: {entries.length}</p>{!entries.length&&<p>Нет предметов по выбранным фильтрам.</p>}<div className="inventory-browser-grid">{entries.map(entry=>{if(entry.category==='Снаряжение'){const id=entry.id as GearId,stats=gearStats(id,bag.gearUpgrades);return <article className="inventory-item item-card" key={id}><GearIcon id={id}/><div><strong style={{color:rarityColor(gearRarity(id,bag.gearUpgrades))}}>{entry.name}</strong><small>{SLOT_NAMES[RECIPES[id].slot]} · {gearRarity(id,bag.gearUpgrades)}</small><small>АТК +{stats.attack} · ЗАЩ +{stats.defense}</small><small>{(Object.keys(bag.equipment) as BeastId[]).filter(b=>Object.values(bag.equipment[b]??{}).includes(id)).map(b=>BEASTS[b].name).join(', ')||'Свободно'}</small></div><b>×1</b></article>;}if(entry.id==='potion')return <article className="inventory-item item-card potion-card" key="potion"><div className="item-icon" style={{color:'#f49e9e'}}>✚</div><div><strong>Лечебное зелье</strong><small>Восстанавливает 40% максимального HP вне боя. Не воскрешает.</small></div><b>×{potions}</b><div className="potion-controls"><label htmlFor="potion-target">Выбрать зверя</label><select id="potion-target" value={potionTarget} onChange={e=>setPotionTarget(e.target.value as BeastId)}>{progress.cards.map(raw=>{const id=raw as BeastId;return <option value={id} key={id}>{BEASTS[id].name} · {currentHp(id,progress,health)}/{scaledBeast(id,progress).hp}</option>})}</select><button className="primary" disabled={!!battle||potions===0||currentHp(potionTarget,progress,health)<=0||currentHp(potionTarget,progress,health)>=scaledBeast(potionTarget,progress).hp} onClick={drink}>{battle?'Недоступно в бою':'Использовать зелье'}</button></div></article>;const id=entry.id as ItemId,item=ITEMS[id],uses=materialUses(id,bag);return <article className={`inventory-item item-card ${entry.count===0?'empty-item':''}`} key={id}><div className="item-icon" style={{color:item.color}}>{item.icon}</div><div><strong>{item.name}</strong><small>{item.category} · {item.description}</small>{uses.length>0&&<details><summary>Применение в кузнице ({uses.length})</summary><small>{uses.map(key=>gearName(key,bag.gearUpgrades)).join(', ')}</small></details>}</div><b>×{entry.count}</b></article>;})}</div></>;})()}<p className="inventory-note">Точки добычи восстанавливаются по таймеру. Повторные победы дают уменьшенную награду золотом и шанс материалов. Прогресс автоматически сохраняется в этом браузере.</p></aside>}
    {forge&&!battle&&<Forge bag={bag} cards={progress.cards} xp={progress} close={()=>setForge(false)} onCraft={craftItem} onUpgrade={id=>{if(!battle&&forge)setBag(b=>upgradeGear(b,id,position.current,zone));}} onEquip={equipItem} onUnequip={unequipItem} onStory={(step)=>advanceChapter('smith',step)}/>}
    {journal&&!battle&&<aside className="overlay-panel panel fullscreen-menu quest-journal" role="dialog" aria-modal="true" aria-label="Журнал заданий"><div className="overlay-head"><h2>Журнал заданий</h2><button className="subtle" onClick={()=>setJournal(false)} aria-label="Закрыть">×</button></div><StoryPanel bag={bag} progress={progress}/><QuestBoard bag={bag} progress={progress} atGuild={false} onAccept={accept} onClaim={claim}/></aside>}
    {cityNpc&&!battle&&<aside className="overlay-panel panel city-dialog" role="dialog" aria-modal="true" aria-label={cityNpc.role}><div className="overlay-head"><h2>{cityNpc.role}</h2><button className="subtle" onClick={()=>setCityNpc(null)} aria-label="Закрыть">×</button></div><div className="city-speaker"><div>{(()=>{const art=characterForNpc(zone,cityNpc.id);return art?<img className="character-dialog-art" src={CHARACTER_ART[art]} alt={cityNpc.name}/>:null;})()}</div><div><div className="eyebrow gold">{cityNpc.name}</div><p>{cityNpc.dialogue}</p></div></div>{cityNpc.id==='mentor'&&<StoryPanel bag={bag} progress={progress} npc="mentor" onAdvance={step=>advanceChapter('mentor',step)}/>}{cityNpc.id==='mentor'&&<section className="story-chapter"><div className="eyebrow gold">СЮЖЕТ</div><h3>{chapter.title}</h3><p>{chapter.text}</p>{chapter.canBegin&&<button className="primary" onClick={beginStory}>Принять первый контракт</button>}<small>Контракт и его награда доступны в общем журнале и у Лиры.</small></section>}{cityNpc.id==='guild'&&<QuestBoard bag={bag} progress={progress} atGuild={true} guild={zone==='city2'?'city2':'city'} onAccept={accept} onClaim={claim}/>}{cityNpc.id==='merchant'&&<section className="shop-list"><div className="inventory-summary"><span>Кошелёк</span><b>◉ {gold}</b></div><div className="market-quantity" role="group" aria-label="Размер партии"><span>Количество</span>{TRADE_QUANTITIES.map(n=><button type="button" key={n} className={tradeQuantity===n?'primary':'subtle'} aria-pressed={tradeQuantity===n} onClick={()=>setTradeQuantity(n)}>×{n}</button>)}</div>{MARKET_ITEMS.map(id=><div className="shop-item" key={id}><div className="shop-title"><strong>{id==='potion'?'✚ Лечебное зелье':ITEMS[id].icon+' '+ITEMS[id].name}</strong><small>В рюкзаке: {tradeCount(bag,id)}</small></div><div className="shop-actions"><button className="primary" disabled={gold<price(id,'buy')*tradeQuantity} onClick={()=>shop(id,'buy')}>Купить ×{tradeQuantity} · {price(id,'buy')*tradeQuantity} ◉</button><button className="subtle" disabled={tradeCount(bag,id)<tradeQuantity} onClick={()=>shop(id,'sell')}>Продать ×{tradeQuantity} · {price(id,'sell')*tradeQuantity} ◉</button></div></div>)}<p>Цены на кнопках за выбранную партию. Уникальные трофеи и экипировка не продаются.</p></section>}{cityNpc.id==='inn'&&<><button className="primary" disabled={!needsRest} onClick={()=>setHealth(h=>restoreHealth(progress.cards as BeastId[],progress,h))}>{needsRest?'Отдохнуть · восстановить здоровье':'Все звери здоровы'}</button><section className="alchemy-section" aria-label="Алхимия"><div className="eyebrow gold">АЛХИМИЧЕСКИЙ СТОЛ</div><div className="inventory-summary"><span>Лунная трава <b>{bag.items.herb??0}</b></span><span>Зелья <b>{potions}</b></span></div><div className="recipe"><div className="recipe-heading"><div className="item-icon" style={{color:'#f49e9e'}}>✚</div><div><strong>Лечебное зелье</strong><small>+40% максимального HP · только вне боя</small></div></div><div className="recipe-cost"><span className={(bag.items.herb??0)>=POTION_HERBS?'enough':'missing'}>Лунная трава: {bag.items.herb??0}/{POTION_HERBS}</span><span>Результат: 1 зелье</span></div><button className="primary" disabled={(bag.items.herb??0)<POTION_HERBS} onClick={brew}>{(bag.items.herb??0)>=POTION_HERBS?'Создать зелье':'Недостаточно травы'}</button></div><small className="alchemy-note">Изготовлено всего: {bag.economy?.brewed??0}. Зелья доступны в рюкзаке и могут продаваться у Терена.</small></section></>}</aside>}
    {profile&&!battle&&<SummonerProfile bag={bag} progress={progress} onClose={()=>setProfile(false)} onLearn={train} onSpecialize={specialize} onReset={respec}/>}
    {worldMap&&!battle&&<WorldMap bag={bag} progress={progress} zone={zone} position={mapPosition} onClose={()=>setWorldMap(false)} onTravel={jumpCity}/>}
    {towerTravel&&!battle&&<TowerTravel zone={zone} defeated={progress.defeated} onClose={()=>setTowerTravel(false)} onTravel={jumpTower}/>}
    {settingsOpen&&!battle&&<SettingsPanel audio={audioSettings} audioSaved={audioSaved} onAudioChange={updateAudio} settings={settings} onChange={updateSettings} onClose={()=>setSettingsOpen(false)} onExport={exportGame} onImport={importGame} onBackup={backupGame} canExport={!saveBlocked} saved={settingsSaved}/>}
    {confirmReset&&<aside className="overlay-panel panel reset-panel" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Начать тест заново?</h2><p>Опыт, карточки, золото, ресурсы, экипировка, здоровье и победы будут сброшены, включая локальное сохранение.</p><div className="reset-actions"><button className="subtle" onClick={()=>setConfirmReset(false)}>Отмена</button><button className="primary" onClick={reset}>Сбросить прогресс</button></div></aside>}
    {battle&&pendingCard(progress,battle,animating)&&<CardReveal progress={progress} battle={battle} bag={bag} onContinue={leaveBattle}/>}
    {battle&&battle.status==='victory'&&!animating&&!pendingCard(progress,battle,false)&&<CardReveal progress={progress} battle={battle} bag={bag} onContinue={leaveBattle}/>}
    <footer><span>ПРОТОТИП · Графика и баланс временные</span><span role="status" className={saveStatus==='invalid'||saveStatus==='unavailable'?'save-warning':''}>V{version} · {saveStatus==='saved'?'✓ Автосохранение':saveStatus==='invalid'?'⚠ Сохранение повреждено или несовместимо · Сброс для новой игры':saveStatus==='unavailable'?'⚠ Сохранение недоступно':'Сохранение…'}</span></footer>
  </main>;
}
