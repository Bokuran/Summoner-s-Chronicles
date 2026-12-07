import {GameDescription} from './components/GameDescription';
import {settleVictory} from './game/battleRewards';
import {acceptRoundCommand,localSlotOwners,primaryTarget,remainingParticipants} from './game/roundCommands';
import Achievements,{AchievementMedal} from './components/Achievements';
import {achievementProgress,availableTitle,chooseAchievementTitle,newlyUnlocked,type AchievementId} from './game/achievements';
import {fillEmptyGear} from './game/gearWorkbench';
import {assignSquadSlot} from './game/squadEditor';
import {craftHistory} from './game/equipment';
import NpcDialogue,{IntroScene} from './components/NpcDialogue';
import {shouldShowIntro,opensNpcService,rememberNpc} from './components/dialogueModel';
import {gearAffinity} from './game/equipment';
import StoryTracker from './components/StoryTracker';
import {WorldMenu, TowerTravelShortcut} from './components/WorldMenu';
import {escapeCommand} from './components/escapeCommand';
import type {HudDestination} from './components/worldHudModel';
import {setSkillMastery} from './game/skillMastery';
import {learnBeastTalent,resetBeastTalents} from './game/beastTalents';
import { DuoRoundPanel, DuoActionTabs } from './components/DuoRoundPanel';
import { skillComboHint } from './game/roundPreview';
import { balanceDuoEncounter } from './game/encounterBalance';
import { bossWarning, bossState, bossChargeLimit } from './game/bossMechanics';
import {roleName} from './game/combatRoles';
import {battleArenaFor} from './components/battleArenaRegistry';
import {useBattleArenaImage} from './components/battleArenaImage';
import {useCombatFrame} from './components/useCombatFrame';
import type {CSSProperties} from 'react';
import {UiMotionContext,UiPresence,useSystemReducedMotion} from './components/UiPresence';
import { PanelHeading } from './components/PanelHeading';
import ItemIcon from './components/ItemIcon';
import {inventoryEntries,filterInventory,materialUses,type ItemSort,type ItemCategory} from './components/itemBrowser';
import { battleOutcome } from './audio/combatSound';
import {version} from '../package.json';
import { uiTransitionCue, type UiSoundState } from './audio/uiSound';
import { GameAudio } from './audio/audioEngine';
import { DEFAULT_AUDIO,readAudio,writeAudio,type AudioSettings } from './audio/audioModel';
import GearIcon from './components/GearIcon';
import SettingsPanel from './components/SettingsPanel';
import {DEFAULT_SETTINGS,loadSettings,writeSettings,reducedMotion,type Settings} from './game/settings';
import {MIGRATION_BACKUP_KEY,LATEST_MIGRATION_BACKUP_KEY} from './game/save';
import {exportSnapshot,replaceSave,IMPORT_BACKUP_KEY} from './game/saveTransfer';
import SummonerProfile from './components/SummonerProfile';
import {learnTalent,chooseSpecialization,resetTalents,summonerBonus,type Path} from './game/summoner';
import WorldMap from './components/WorldMap';
import type {Region} from './game/exploration';
import {trackedContract} from './components/journalModel';
import LocalMapView from './components/LocalMapView';
import {visitRegion,discover,cityTravelDestination,explorationLootAvailable} from './game/exploration';
import {selectInteraction,interactionKey} from './game/interaction';
import {temperamentName} from './game/behavior';
import Bestiary from './components/Bestiary';
import {grantStarRepeat} from './game/exploration';
import {grantHuntLoot} from './game/loot';
import LootSummary from './components/LootSummary';
import CardReveal from './components/CardReveal';
import {pendingCard} from './game/cardPresentation';
import {STAR_BOSS_ID, starBossRespawnRemaining, captureChance, isSpawned, noctylRespawnRemaining, victoryRespawns, respawnSeconds, respawnRemaining, nearestLiveEncounter, type LiveEncounter} from './game/hunting';
import {captureResult,withTowerTrial,beastPassive,statusSpeed,innateCooldown} from './game/battle';
import {towerTrial,type TowerTrial} from './game/towerTrials';
import {rarityColor} from './game/rarity';
import StoryPanel from './components/StoryPanel';
import {advanceStory,type StoryNpc} from './game/story';
import {NOCTYL_TRIAL_ID,echoProgress,isEchoTower} from './game/echoTower';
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
import { CinematicBattleFx } from './components/CinematicBattleFx';
import { describeFx, fighterMotion, fighterLife, LIFE_FX_MS, FX_COLORS, impactMs, impactAccent } from './components/battleMotion';
import type { VisualPhase } from './game/battle';
import { DUO_ATTACK_ENERGY } from './game/battle';
import type { CombatState } from './game/tactics';
import QuestBoard from './components/QuestBoard';
import { acceptQuest, claimQuest, questStatus, mentorChapter, QUEST_IDS, type QuestId } from './game/quests';
import { activateWallet, activateProgressHistory } from './game/wallet.ts';
import { goldBalance, price, potionCount, marketItems, TRADE_QUANTITIES, brewPotion, POTION_HERBS, trade, tradeCount, usePotion, type TradeId } from './game/economy';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import World from './components/World';
import WorldBuilder from './components/WorldBuilder';
import BeastArt from './components/BeastArt';
import { battleBeastScale } from './components/beastScale';
import Forge from './components/Forge';
import { type Snapshot } from './game/save';
import { snapshotAt } from './game/autosave.ts';
import { useGameSession } from './components/useGameSession';
import { useAutosave } from './components/useAutosave';
import { resolveBattleAction, type BattleAction } from './game/battleAction.ts';
import { atForge, craft, salvageGear, upgradeGear, gearName, gearRarity, gearStats, SLOT_NAMES, equip, unequip, withGear, weaponSkill, gearRecipe, RECIPES, type GearId, type Slot } from './game/equipment';
import { ITEMS, resourcesFor, emptyBag, gatherRenewable, depletedResources, resourceRemaining, nearestResource, itemCount, type ItemId } from './game/inventory';
import { NEW_GAME_START, CITY_START, TOWER_START, TOWER_ENCOUNTERS, secondFloorUnlocked, thirdFloorUnlocked, fourthFloorUnlocked, fifthFloorUnlocked, sixthFloorUnlocked, seventhFloorUnlocked, eighthFloorUnlocked, ninthFloorUnlocked, tenthFloorUnlocked, floorNumber, isTower, isCity, nearestCityNpc, gateFor, travelDestination, type CityNpc, encountersFor, towerUnlocked, type Zone, type Encounter, type Point } from './game/world';
import { claimVictory, createDuoBattle, selectDuoFighter, legalDuoAction, duoEnemyPlan, normalizeSquad, type DuoPlan, ELEMENT_NAMES, initialProgress, SKILL_COST, MAX_ENERGY, START_ENERGY, skillRule, shieldSkillBlocked, type Action, type Battle, type Beast, BEASTS, MOVES, plannedEnemyAction, actionName, EXTRA_SKILLS, PASSIVES, hasWeaponSkill, beastLevelProgress, levelProgress, EXTRA_RULES, extraName, extraCooldown, multiplier, WINS, toggleSquad, leadTeam, type BeastId, currentHp, scaledBeast, canFight, restoreHealth, saveHealth, worldCompanion, type EnemyId } from './game/battle';

function Meter({value,max,label}:{value:number;max:number;label:string}) {return <div className="meter-wrap"><div className="meter-caption"><span>{label}</span><b>{value} / {max}</b></div><div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><i style={{width:`${value/max*100}%`}}/></div></div>;}
function Fighter({beast,target,hp,enemy=false,combat,phase,phaseKey,duration=0,actingBeast,impacted,duo=false,selected=false,energy,bossNotice,bossMeter,reviving=false}:{beast:Beast;target:Beast;hp:number;enemy?:boolean;combat?:CombatState;phase?:VisualPhase;phaseKey:string;duration?:number;actingBeast:Beast;impacted:boolean;duo?:boolean;selected?:boolean;energy?:number;reviving?:boolean;bossNotice?:ReturnType<typeof bossWarning>;bossMeter?:{phase:number;charge:number;limit:number;ready:boolean;recovery:number}}){
 const side=enemy?'enemy':'ally';
 const scale=battleBeastScale(beast.id,beast.trial);
 const fx=phase&&describeFx(phase,side,actingBeast);
 const visibleCombat=phase?.action==='switch'&&!impacted&&combat&&fx?.shield?{...combat,shield:combat.shield-fx.shield}:combat;
 const {motion:baseMotion,profile,force,reaction}=fighterMotion(phase,side,beast,actingBeast,hp,impacted);
 const life=reviving&&hp>0?'reviving':fighterLife(phase,side,hp,impacted);
 const motion=reviving&&hp>0?'motion-revive':baseMotion;
 const {frame,onFrameError}=useCombatFrame(beast.id,beast.trial,motion,phaseKey,duration,impacted);
 return <div className={`fighter ${side}`} data-selected={selected?"true":undefined} data-element={beast.element} data-beast={beast.id} data-trial={beast.trial} data-motion={motion} data-combat-pack={frame?'true':undefined} data-combat-pose={frame?.pose} data-life={life} data-motion-profile={profile} data-motion-force={force} data-impact-accent={impactAccent(phase,side,impacted)} style={{'--life-color':FX_COLORS[beast.element],'--life-duration':`${LIFE_FX_MS}ms`,'--beast-scale':scale,'--hp-anchor':`${(1-scale)*90}%`,'--hp-width':`${Math.round(104+scale*100)}px`} as import('react').CSSProperties}>
  <div className="art-stage">
   <div className="fighter-vital" aria-label={`${enemy?'Противник':'Твой зверь'}: ${beast.name}`} data-hp-low={hp>0&&hp/beast.hp<=.25}>
    {hp>0&&<><Meter value={hp} max={beast.hp} label="Здоровье"/>
    <div className="fighter-emblems"><BattlePassive beast={beast} target={target} enemy={enemy}/>{bossNotice&&bossMeter&&<BossEmblem notice={bossNotice} meter={bossMeter}/>}</div></>}
   </div>
   <div key={`motion:${phaseKey}`} className={`motion-art ${motion}`} aria-hidden={life==='defeated'?true:undefined} data-visual={fx?.visual} data-reaction={reaction}>
    {hp>0&&!!visibleCombat?.shield&&<span className="beast-shield" aria-hidden="true"><i className="shield-ground"/></span>}
    <BeastArt id={beast.id} element={beast.element} trial={towerTrial(beast.trial)} combatFrame={frame} onFrameError={onFrameError}/>
    {hp>0&&<StatusAura combat={visibleCombat} phase={impacted?phase:undefined} side={side} hp={hp}/>}
    {hp>0&&phase&&<FighterFx layer="body" phase={phase} side={side} beast={beast} actingBeast={actingBeast} impacted={impacted}/>}
   </div>
   {(life==='dying'||life==='reviving')&&<div key={`life:${phaseKey}:${life}`} className={`fighter-life-fx ${life}`} aria-hidden="true"><span/>{Array.from({length:16},(_,i)=><i key={i} style={{'--particle-x':`${Math.cos(i*2.39996)*(32+(i%4)*19)}px`,'--particle-y':`${Math.sin(i*2.39996)*45-25-(i%3)*16}px`,'--particle-size':`${3+i%4}px`,'--particle-delay':`${i%4*12}ms`} as import('react').CSSProperties}/>)}</div>}
   {phase&&<FighterFx key={`fx:${phaseKey}`} layer="arena" phase={phase} side={side} beast={beast} actingBeast={actingBeast} impacted={impacted}/>}
  </div>
  <div className="fighter-status">{hp>0&&<>{duo&&<span className="duo-fighter-label">{beast.name} · {energy}/{MAX_ENERGY} эн.</span>}<StatusChips combat={visibleCombat}/></>}</div>
 </div>;
}
function BattlePassive({beast,target,enemy=false}:{beast:Beast;target:Beast;enemy?:boolean}){
 const id=beast.id as BeastId;
 const name=beastPassive(beast).name;
 return <div className={`battle-passive ${enemy?'enemy-passive':'ally-passive'}`} data-side={enemy?'enemy':'ally'}>
  <SkillHint name={name} details={passiveDetails(id,beast,target)} className="passive-hint battle-passive-hint">
   <SkillIcon beastId={id} action="passive" trial={beast.trial}/>

  </SkillHint>
 </div>;
}
function BossEmblem({notice,meter}:{notice:NonNullable<ReturnType<typeof bossWarning>>;meter:{phase:number;charge:number;limit:number;ready:boolean;recovery:number}}){
 return <span className="boss-emblem" data-ready={meter.ready} data-recovery={meter.recovery>0} role="status" aria-label={`${notice.title}. ${notice.detail}`}>
  <SkillHint name={notice.title} details={notice.detail} className="boss-emblem-hint">
   <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 28 9v14l-12 7-12-7V9Z" fill="#412c32" stroke="currentColor" strokeWidth="1.5"/><path d="m18 4-9 13h7l-2 11 10-15h-8Z" fill="currentColor"/></svg>
   <span className="boss-emblem-count" aria-hidden="true">{meter.ready?'!':meter.recovery?'↻':`${meter.charge}/${meter.limit}`}</span>
  </SkillHint>
 </span>;
}
export default function App(){
  const {initialLoad,zone,setZone,position,mapPosition,setMapPosition,progress,setProgress,team,setTeam,health,setHealth,cleared,setCleared,battle,setBattle,respawns,setRespawns,liveMap,setLiveMap,bag,setBag,saveBlocked,setSaveBlocked,saveStatus,setSaveStatus}=useGameSession();
  const [collectionTeamOnly,setCollectionTeamOnly]=useState(false);
  const [worldBuilderOpen,setWorldBuilderOpen]=useState(false);
  const interactionRef=useRef<(()=>void)|null>(null);
  const [clock,setClock]=useState(Date.now);
  useEffect(()=>{const timer=window.setInterval(()=>setClock(Date.now()),1000);return()=>window.clearInterval(timer);},[]);const [collection,setCollection]=useState(false);const [confirmReset,setConfirmReset]=useState(false);const [inventory,setInventory]=useState(false);const [forge,setForge]=useState(false);const [notice,setNotice]=useState<{id:string;text:string;rewards?:{id:ItemId;count:number}[];gold?:number}|null>(null);
  useEffect(()=>{if(!notice)return;const timeout=window.setTimeout(()=>setNotice(null),6500);return()=>window.clearTimeout(timeout);},[notice]);
  const [tradeQuantity,setTradeQuantity]=useState<number>(1);
  const [potionTarget,setPotionTarget]=useState<BeastId>('aqua');
  const [itemQuery,setItemQuery]=useState('');const [itemCategory,setItemCategory]=useState<ItemCategory>('all');const [itemSort,setItemSort]=useState<ItemSort>('default');const [ownedOnly,setOwnedOnly]=useState(false);
  const [journal,setJournal]=useState(false);
  const [tracked,setTracked]=useState<QuestId|null>(null);
  const [mapRegion,setMapRegion]=useState<Region|undefined>(undefined);
  useEffect(()=>{if(tracked&&!trackedContract(tracked,bag,progress,zone))setTracked(null);},[tracked,bag,progress,zone]);
  const [bestiary,setBestiary]=useState(false);
  const [towerTravel,setTowerTravel]=useState(false);
  const [worldMap,setWorldMap]=useState(false);
  const [profile,setProfile]=useState(false);
  const [achievements,setAchievements]=useState(false);
  const earned=useMemo(()=>achievementProgress(progress,bag).filter(a=>a.unlocked),[progress,bag]);
  const activeTitle=useMemo(()=>availableTitle(bag.achievementTitle,progress,bag),[progress,bag]);
  const previousAchievements=useRef<AchievementId[]>(earned.map(a=>a.id));
  const [achievementNotice,setAchievementNotice]=useState<AchievementId[]>([]);
  useEffect(()=>{const ids=earned.map(a=>a.id);const fresh=newlyUnlocked(previousAchievements.current,ids);previousAchievements.current=ids;if(fresh.length)setAchievementNotice(old=>[...new Set([...old,...fresh])]);},[earned]);
  const [moreOpen,setMoreOpen]=useState(false);
  const [titleOpen,setTitleOpen]=useState(false);
  const [equipmentOnly,setEquipmentOnly]=useState(false);
  const moreButton=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef<HTMLElement|null>(null);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [settings,setSettings]=useState<Settings>(()=>{try{return loadSettings(window.localStorage);}catch{return {...DEFAULT_SETTINGS};}});
  const uiSystemReduced=useSystemReducedMotion();
  const [settingsSaved,setSettingsSaved]=useState(true);
  const [audioSettings,setAudioSettings]=useState<AudioSettings>(()=>{try{return readAudio(window.localStorage);}catch{return {...DEFAULT_AUDIO};}});
  const [audioSaved,setAudioSaved]=useState(true);const audio=useRef<GameAudio|null>(null);const audioConfig=useRef(audioSettings);audioConfig.current=audioSettings;
  function updateAudio(next:AudioSettings){setAudioSettings(next);audio.current?.setSettings(next);if(next.enabled)void audio.current?.unlock();try{setAudioSaved(writeAudio(window.localStorage,next));}catch{setAudioSaved(false);}}
  useEffect(()=>{const engine=new GameAudio();audio.current=engine;engine.setSettings(audioConfig.current);engine.setHidden(document.hidden);
    const unlock=()=>{void engine.unlock();};const click=(e:MouseEvent)=>{if(e.target instanceof Element){const button=e.target.closest('button:not(:disabled)');if(button)engine.cue(button.matches('.squad-stage-art,.collection-card-open')?'select':button.getAttribute('aria-disabled')==='true'?'blocked':'click');}};const visibility=()=>engine.setHidden(document.hidden);
    window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);document.addEventListener('click',click);document.addEventListener('visibilitychange',visibility);
    return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);document.removeEventListener('click',click);document.removeEventListener('visibilitychange',visibility);audio.current=null;engine.dispose();};},[]);
  useEffect(()=>{audio.current?.setWorldActive(!battle&&!worldBuilderOpen);},[!!battle,worldBuilderOpen]);

  const replacingSave=useRef(false);
  function updateSettings(next:Settings){setSettings(next);try{setSettingsSaved(writeSettings(window.localStorage,next));}catch{setSettingsSaved(false);}}
  useEffect(()=>{setBag(b=>visitRegion(b,zone));},[zone]);
  const [playback,setPlayback]=useState<{before:Battle;phases:VisualPhase[];index:number;serial:number}|null>(null);
  const [impactKey,setImpactKey]=useState('idle');
  const [duoPlan,setDuoPlan]=useState<DuoPlan>({});
  const arenaRef=useRef<HTMLDivElement>(null);
  const animationLock=useRef(false);const serial=useRef(0);
  const phase=playback?.phases[playback.index];const animating=!!phase;
  useEffect(()=>{audio.current?.setMusicScene({zone,enemyId:battle?.enemy.id,finished:!!battle&&battle.status!=='active'&&!animating});},[zone,battle?.enemy.id,battle?.status,animating]);
  const actionComboHints=useMemo(()=>{
    if(!battle||animating||battle.status!=='active')return {};
    return Object.fromEntries((['attack','skill','heavy','ward','weapon'] as const).map(action=>[action,skillComboHint(battle,battle.activeId,action,duoPlan)]));
  },[battle,animating,duoPlan]);
  const rewardCard=!!pendingCard(progress,battle,animating);
  const phaseKey=playback?`${playback.serial}:${playback.index}`:'idle';
  const duration=phase?(reducedMotion(settings,window.matchMedia('(prefers-reduced-motion: reduce)').matches)?120:phaseMs(phase)):0;
  const contact=phase?Math.round(impactMs(phase)*duration/phaseMs(phase)):0;
  const impacted=phaseKey===impactKey;
  const shownPhase=impacted||phase?.action==='switch'?phase:playback?.phases[playback.index-1];
  const shownBattle=playback?.before??battle;
  const displayedAlly=(id:BeastId)=>shownPhase?.allies?.[id]??(()=>{const f=shownBattle?.team.find(x=>x.id===id);return f?{hp:f.hp,energy:f.energy,combat:shownBattle?.tactics?.allies[id]}:undefined;})();
  const shownAllyHp=battle?.duo?(displayedAlly(battle.activeId)?.hp??0):shownPhase?.allyHp??shownBattle?.allyHp??0;
  const shownAllyEnergy=battle?.duo?(displayedAlly(battle.activeId)?.energy??0):shownPhase?.allyEnergy??shownBattle?.energy??0;
  const effectAllyId=phase?.allyId??battle?.activeId;
  const actingBeast=(phase?.side==='enemy'?battle?.enemy:battle?.team.find(f=>f.id===effectAllyId)?.beast??battle?.ally)??BEASTS.aqua;
  const arena=battleArenaFor(zone,battle?.enemy.trial,battle?.enemy.id);
  useBattleGeometry(arenaRef,effectAllyId,battle?.enemy.id,battle?.enemy.trial,battle?.duo?battle.team.map(f=>f.id).join(','):undefined);
  const bossNotice=battle?bossWarning(shownBattle??battle):undefined;
  const visibleBoss=battle?bossState(shownBattle??battle):undefined;
  const enemyPlan=battle?.duo?duoEnemyPlan(shownBattle??battle):null;
  const enemyTarget=battle?.team.find(f=>f.id===enemyPlan?.target)?.beast??battle?.ally;
  const enemyMove=battle?(enemyPlan?.action??plannedEnemyAction(battle)):'attack';
  const lastSoundPhase=useRef('idle');const wasActiveBattle=useRef(false);
  useEffect(()=>{
    if(!battle||!phase||phaseKey===lastSoundPhase.current)return;
    lastSoundPhase.current=phaseKey;
    try{audio.current?.combatPhase(phase,duration,actingBeast);}catch{audio.current?.dispose();}
  },[battle,phase,phaseKey,duration,actingBeast]);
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
  const [cityNpc,setCityNpc]=useState<CityNpc|null>(null);
  const [npcServices,setNpcServices]=useState(false);
  const [intro,setIntro]=useState(()=> (initialLoad.status==='new'||initialLoad.status==='loaded')&&shouldShowIntro(initialLoad.snapshot));
  function finishIntro(){setIntro(false);setNpcServices(false);setMoreOpen(false);if(zone==='city'&&!battle){const npc=nearestCityNpc(position.current,zone);if(npc?.id==='mentor')setCityNpc(npc);}}
  function closeNpc(){setCityNpc(null);setNpcServices(false);setForge(false);}
  function openNpcServices(){if(!cityNpc||battle||nearestCityNpc(position.current,zone)?.id!==cityNpc.id)return;if(cityNpc.id==='smith'&&!atForge(position.current,zone))return;setBag(b=>rememberNpc(b,zone,cityNpc));setNpcServices(true);if(cityNpc.id==='smith')setForge(true);}

  useAutosave({zone,progress,team,health,cleared,bag,battle,respawns},position,saveBlocked,replacingSave,setSaveStatus);
  const startBattle=useCallback((e:LiveEncounter)=>{if(!isSpawned(respawns,e.id,Date.now(),zone)||!encountersFor(zone).some(x=>x.id===e.id)||!nearestLiveEncounter(position.current,[e])||bestiary||collection||inventory||forge||confirmReset||journal||settingsOpen||achievements||profile||worldMap||towerTravel||!!cityNpc||!canFight(team,progress,health))return;setCollection(false);setConfirmReset(false);setDuoPlan({});const roll=Math.random(),lootRoll=Math.random();setBattle(current=>current??{...balanceDuoEncounter(createDuoBattle(e.id,progress,team,health,bag.equipment,bag.gearUpgrades,summonerBonus(bag.summoner))),captureRoll:roll,lootRoll});},[progress,team,health,bestiary,collection,inventory,forge,confirmReset,journal,settingsOpen,achievements,profile,worldMap,towerTravel,cityNpc,bag.equipment,bag.gearUpgrades,bag.summoner,respawns,zone]);
  function playAction(action:BattleAction){if(!battle||paused||animationLock.current)return;const {next,phases}=resolveBattleAction(battle,action);if(next===battle)return;setDuoPlan({});animationLock.current=phases.length>0;setBattle(next);if(phases.length)setPlayback({before:battle,phases,index:0,serial:++serial.current});}
  const perform=(action:Action)=>{
    if(!battle?.duo){playAction(action);return;}
    if(paused||animationLock.current||!legalDuoAction(battle,battle.activeId,action))return;
    const participant=battle.activeId;
    const selection=acceptRoundCommand(battle,duoPlan,localSlotOwners(battle),{
      turn:battle.turn,controller:'local',side:'ally',participant,action,target:primaryTarget(battle,participant,action)
    });
    if(!selection)return;
    if(selection.ready){playAction({duoPlan:selection.actions});return;}
    setDuoPlan(selection.actions);
    const nextId=selection.next;
    if(nextId)setBattle(selectDuoFighter(battle,nextId));
  };
  function leaveBattle(){
    if(!battle||battle.status==='active'||animationLock.current||claimedBattle.current===battle)return;
    claimedBattle.current=battle;setHealth(h=>saveHealth(h,battle));
    if(battle.status==='victory'){
      setTeam(t=>normalizeSquad(battle.duo?t:leadTeam(t,battle.activeId)));const now=Date.now();setBag(b=>battle.enemy.trial===STAR_BOSS_ID&&b.exploration?.treasures.includes(STAR_BOSS_ID)?grantStarRepeat(b,battle,respawns,now):grantHuntLoot(b,progress,battle));
      setRespawns(r=>victoryRespawns(r,battle,zone,now));
      setProgress(p=>settleVictory(p,battle));
      if(!battle.enemy.trial){
        setCleared(c=>[...new Set([...c,battle.enemy.id])]);
      }
    }else{setTeam(t=>normalizeSquad(t));setZone('city');position.current={...CITY_START};setMapPosition({...CITY_START});setLiveMap({zone:'city',live:[]});}
    setDuoPlan({});setBattle(null);
  }
  function reset(){setTracked(null);setMapRegion(undefined);setIntro(true);setNpcServices(false);setDuoPlan({});setSettingsOpen(false);setProfile(false);setAchievements(false);setAchievementNotice([]);setBestiary(false);setTowerTravel(false);setWorldMap(false);animationLock.current=false;setPlayback(null);setJournal(false);setSaveBlocked(false);setZone('city');position.current={...NEW_GAME_START};setMapPosition({...NEW_GAME_START});setProgress(activateProgressHistory({...initialProgress,defeated:[],cards:['aqua'],beastXp:{aqua:0}}));setTeam(['aqua']);setHealth({});setBag(visitRegion(activateWallet(emptyBag(),initialProgress),'city'));setPotionTarget('aqua');setInventory(false);setForge(false);setNotice(null);setCityNpc(null);setCleared([]);setRespawns({});setLiveMap({zone:'city',live:[]});setBattle(null);setCollection(false);setConfirmReset(false);}
  const topPanel=collection?'collection':inventory?'inventory':journal?'journal':bestiary?'bestiary':profile?'profile':achievements?'achievements':worldMap?'worldMap':towerTravel?'towerTravel':settingsOpen?'settings':confirmReset?'reset':titleOpen?'title':null;
  const openOverlay=intro?'intro':topPanel??(forge?'forge':cityNpc?(npcServices?'npc':'dialogue'):null);
  const audioPrevious=useRef<UiSoundState|null>(null);
  useEffect(()=>{
    const next:UiSoundState={zone,bag,progress,team,overlay:openOverlay,notice:notice?`${notice.id}:${notice.text}`:null,card:rewardCard};
    const prev=audioPrevious.current;audioPrevious.current=next;
    if(!prev)return;
    const cue=uiTransitionCue(prev,next);if(cue)audio.current?.cue(cue);
  },[zone,bag,progress,team,openOverlay,notice,rewardCard]);
  useEffect(()=>{if(!achievementNotice.length||battle||openOverlay)return;const timer=window.setTimeout(()=>setAchievementNotice([]),6500);return()=>window.clearTimeout(timer);},[achievementNotice,battle,openOverlay]);
  function showTopPanel(panel:typeof topPanel){
    setMapRegion(undefined);setEquipmentOnly(false);setCollectionTeamOnly(false);setTitleOpen(panel==='title');setCollection(panel==='collection');setInventory(panel==='inventory');setJournal(panel==='journal');
    setBestiary(panel==='bestiary');setProfile(panel==='profile');setAchievements(panel==='achievements');setWorldMap(panel==='worldMap');
    setTowerTravel(panel==='towerTravel');setSettingsOpen(panel==='settings');setConfirmReset(panel==='reset');
    setForge(false);closeNpc();setMoreOpen(false);
  }
  function openQuestMap(region:Region){showTopPanel('worldMap');setMapRegion(region);}
  function toggleTopPanel(panel:NonNullable<typeof topPanel>,opener:HTMLButtonElement|null){
    if(panel===topPanel){showTopPanel(null);return;}
    returnFocus.current=opener;
    showTopPanel(panel);
  }
  function chooseHud(id:HudDestination){
    if(id==='audio'){updateAudio({...audioSettings,enabled:!audioSettings.enabled});return;}
    if(id==='squad'){toggleTopPanel('collection',moreButton.current);setCollectionTeamOnly(true);return;}
    if(id==='equipment'){toggleTopPanel('collection',moreButton.current);setEquipmentOnly(true);return;}
    toggleTopPanel(id,moreButton.current);
  }
  useEffect(()=>{if(battle)setMoreOpen(false);},[!!battle]);
  useEffect(()=>{
    if(!openOverlay&&!moreOpen)return;
    const previous=returnFocus.current??(document.activeElement instanceof HTMLElement?document.activeElement:null);
    returnFocus.current=null;
    const menu=document.querySelector<HTMLElement>('.ui-presence[data-ui-phase="open"] > [aria-modal="true"]');if(!menu)return;
    const focusable=()=>Array.from(menu.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
    (menu.querySelector<HTMLElement>('.overlay-head button')??focusable()[0])?.focus({preventScroll:true});
    const trap=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||document.querySelector('.card-reveal[open]'))return;
      if(e.key!=='Tab')return;
      const nodes=focusable(),first=nodes[0],last=nodes[nodes.length-1],active=document.activeElement;
      if(first&&last&&(!menu.contains(active)||(e.shiftKey&&active===first)||(!e.shiftKey&&active===last))){e.preventDefault();(e.shiftKey?last:first).focus();}
    };
    document.addEventListener('keydown',trap);return()=>{document.removeEventListener('keydown',trap);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[openOverlay,moreOpen]);
  useEffect(()=>{
    const key=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||event.defaultPrevented||event.isComposing)return;
      const native=!!document.querySelector('dialog[open], .location-loading, .webgl-error');
      const command=escapeCommand({native,editor:worldBuilderOpen,battle:!!battle,overlay:openOverlay,menu:moreOpen});
      if(!command)return;
      event.preventDefault();
      if(event.repeat)return;
      if(command==='intro')finishIntro();
      if(command==='close-overlay')showTopPanel(null);
      if(command==='close-menu')setMoreOpen(false);
      if(command==='open-menu')setMoreOpen(true);
    };
    document.addEventListener('keydown',key);
    return()=>document.removeEventListener('keydown',key);
  });
  const paused=intro||settingsOpen||achievements||profile||bestiary||collection||inventory||forge||confirmReset||journal||worldMap||towerTravel||!!cityNpc||worldBuilderOpen||moreOpen||titleOpen;
  useEffect(()=>{
    if(!battle?.duo||battle.status!=='active'||paused||animating||animationLock.current)return;
    const pending=remainingParticipants(battle,duoPlan);
    if(!pending.length){playAction({duoPlan});return;}
    if(battle.tactics?.allies[battle.activeId]?.freeze)setBattle(selectDuoFighter(battle,pending[0].id));
  },[battle,duoPlan,paused,animating]);
  const openForge=useCallback(()=>{if(paused||battle)return;if(!isCity(zone))return;const npc=nearestCityNpc(position.current,zone);setNotice(null);setMoreOpen(false);const direct=!!npc&&opensNpcService(bag,zone,npc,progress)&&(npc.id!=='smith'||atForge(position.current,zone));setNpcServices(direct);setForge(direct&&npc?.id==='smith');setCityNpc(npc);},[paused,battle,zone,bag,progress]);
  const craftItem=(id:GearId)=>{if(!battle&&forge)setBag(b=>craft(b,id,position.current,zone));};
  const equipItem=(beast:BeastId,id:GearId)=>{if(!battle&&forge&&atForge(position.current,zone))setBag(b=>equip(b,beast,id,progress));};
  const unequipItem=(beast:BeastId,slot:Slot)=>{if(!battle&&forge&&atForge(position.current,zone))setBag(b=>unequip(b,beast,slot));};
  const gold=goldBalance(bag,progress);
  const chapter=mentorChapter(bag,progress);
  const beginStory=()=>{if(!battle&&zone==='city'&&cityNpc?.id==='mentor'&&nearestCityNpc(position.current,zone)?.id==='mentor'&&chapter.canBegin)setBag(b=>acceptQuest(b,'initiation',true));};
  const advanceChapter=(npc:StoryNpc,step:number)=>{const here=!battle&&zone==='city'&&nearestCityNpc(position.current,zone)?.id===npc&&(cityNpc?.id===npc||(npc==='smith'&&forge));if(here)setBag(b=>advanceStory(b,progress,npc,step,true,false));};
  const guildHere=()=>!battle&&isCity(zone)&&cityNpc?.id==='guild'&&nearestCityNpc(position.current,zone)?.id==='guild';
  const accept=(id:QuestId)=>{if(guildHere())setBag(b=>acceptQuest(b,id,true,zone==='city2'?'city2':'city'));};
  const claim=(id:QuestId)=>{if(guildHere())setBag(b=>claimQuest(b,progress,id,true,zone==='city2'?'city2':'city'));};
  const readyQuests=QUEST_IDS.filter(id=>questStatus(id,bag,progress)==='ready').length;
  const potions=potionCount(bag);
  const shop=(id:TradeId,mode:'buy'|'sell')=>{if(!battle&&isCity(zone)&&cityNpc?.id==='merchant'&&nearestCityNpc(position.current,zone)?.id==='merchant')setBag(b=>trade(b,progress,id,mode,true,tradeQuantity,zone));};
  const brew=()=>{if(!battle&&isCity(zone)&&cityNpc?.id==='inn'&&nearestCityNpc(position.current,zone)?.id==='inn')setBag(b=>brewPotion(b,true,false));};
  const drink=()=>{if(battle||!inventory)return;const next=usePotion(bag,progress,health,potionTarget,false);setBag(next.bag);setHealth(next.health);};
  const depleted=useMemo(()=>depletedResources(bag,clock),[bag,clock]);
  
  const collect=useCallback(()=>{if(paused||battle)return;const here={...position.current};const now=Date.now();const node=nearestResource(here,depletedResources(bag,now),zone);if(!node)return;setBag(b=>gatherRenewable(b,node.id,here,zone,now));setNotice({id:node.id,text:`Собрано: ${node.name}`,rewards:[{id:node.kind,count:node.amount}]});},[paused,battle,bag,zone]);
  const playerXp=levelProgress(progress.xp);const level=playerXp.level;
  const ready=canFight(team,progress,health);
  const needsRest=progress.cards.some(raw=>{const id=raw as BeastId;return currentHp(id,progress,health)<scaledBeast(id,progress).hp;});
  const companion=worldCompanion(team,progress,health);
  const unlocked=towerUnlocked(progress.defeated,craftHistory(bag));
  const echo=useMemo(()=>echoProgress(bag.quests?.claimed,bag.exploration?.treasures),[bag.quests?.claimed,bag.exploration?.treasures]);
  const inEcho=isEchoTower(zone);
  const starWait=zone==='star10'?starBossRespawnRemaining(respawns,clock):0;
  const noctylWait=zone==='echo10'?noctylRespawnRemaining(respawns,clock):0;
  const repeatTrial=!!battle?.enemy.trial&&!!bag.exploration?.treasures.includes(battle.enemy.trial);
  const secondUnlocked=secondFloorUnlocked(progress.defeated);const thirdUnlocked=thirdFloorUnlocked(progress.defeated);const fourthUnlocked=fourthFloorUnlocked(progress.defeated);const fifthUnlocked=fifthFloorUnlocked(progress.defeated);const sixthUnlocked=sixthFloorUnlocked(progress.defeated);const seventhUnlocked=seventhFloorUnlocked(progress.defeated);const eighthUnlocked=eighthFloorUnlocked(progress.defeated);const ninthUnlocked=ninthFloorUnlocked(progress.defeated);const tenthUnlocked=tenthFloorUnlocked(progress.defeated);
  
  const travel=useCallback(()=>{if(paused||battle)return false;const destination=travelDestination(position.current,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked,echo);if(!destination)return false;position.current={...destination.position};setMapPosition({...destination.position});setLiveMap({zone:destination.zone,live:[]});setNotice(null);setCityNpc(null);setZone(destination.zone);return true;},[paused,battle,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked,echo]);
  const destinationAt=(p:Point)=>travelDestination(p,zone,unlocked,secondUnlocked,thirdUnlocked,fourthUnlocked,fifthUnlocked,sixthUnlocked,seventhUnlocked,eighthUnlocked,ninthUnlocked,tenthUnlocked,echo);
  const target=selectInteraction(mapPosition,zone,liveMap.zone===zone?liveMap.live:[],depleted,!!destinationAt(mapPosition),ready,bag,respawns,clock);
  function startTrial(trial:TowerTrial){
    if(!ready||paused||battle||trial.zone!==zone||!explorationLootAvailable(trial,bag.exploration,respawns,Date.now()))return;
    setNotice(null);setDuoPlan({});
    setBattle(current=>current??balanceDuoEncounter(withTowerTrial(createDuoBattle(trial.enemy,progress,team,health,bag.equipment,bag.gearUpgrades,summonerBonus(bag.summoner)),trial)));
  }
  const interact=(live:LiveEncounter[])=>{if(paused||battle)return;const here=position.current;const current=selectInteraction(here,zone,live.filter(e=>e.trial===NOCTYL_TRIAL_ID||e.trial===STAR_BOSS_ID||isSpawned(respawns,e.id,Date.now(),zone)),depletedResources(bag,Date.now()),!!destinationAt(here),ready,bag,respawns,Date.now());if(!current||interactionKey(current)!==interactionKey(target))return;
    if(current.kind==='npc'){audio.current?.cue('interact');openForge();}else if(current.kind==='resource')collect();else if(current.kind==='beast')startBattle(current.beast);else if(current.kind==='exploration'){
      const n=current.node;
      if('kind' in n&&n.kind==='trial'){startTrial(n);return;}
      setBag(b=>discover(b,n.id,here,zone,!!battle));setNotice({id:n.id,text:'kind' in n&&n.kind==='rune'?'Руна активирована. Тайник открылся рядом.':'kind' in n?`Найдено: ${n.name}`:`Открыта путевая точка: ${n.name}`,rewards:'kind' in n?Object.entries(n.items).map(([k,v])=>({id:k as ItemId,count:v})):undefined,gold:'kind' in n?n.gold:undefined});
    }
  };
  const gateTitle=(gate:Zone)=>zone==='ridge'&&gate==='star1'?'Войти в Башню звёздной печати':gate==='grove'?'В Златолесье':gate==='ridge'?'На Сумеречный кряж':zone==='grove'&&gate==='valley'?'В Кристальную долину':gate==='echo1'&&zone==='valley'?'Войти в Башню кристального эха':gate==='valley'&&inEcho?'Вернуться в Кристальную долину':gate==='valley'?'Войти в Кристальную долину':zone==='valley'&&gate==='city2'?'Вернуться в Лунный берег':isTower(gate)&&isTower(zone)?(floorNumber(gate)>floorNumber(zone)?`Подняться на этаж ${floorNumber(gate)}`:`Спуститься на этаж ${floorNumber(gate)}`):gate==='city2'?'Войти в Лунный берег':gate==='forest'?(zone==='city2'?'Вернуться в Шепчущий лес':'Войти в Шепчущий лес'):gate==='city'?'Войти в Рассветную гавань':gate==='clearing'?'Вернуться на поляну':unlocked?'Войти в башню':'Башня закрыта';
  const towerTravelAvailable=canOpenTowerTravel(zone,mapPosition,progress.defeated,craftHistory(bag),!!battle,echo);
  function jumpTower(target:number){
    if(!towerTravel||settingsOpen||achievements||profile||worldMap||bestiary||collection||inventory||forge||journal||confirmReset||cityNpc||battle||animationLock.current)return;
    const destination=towerFastDestination(zone,position.current,target,progress.defeated,craftHistory(bag),!!battle,echo);
    if(!destination)return;
    position.current={...destination.position};setMapPosition({...destination.position});setNotice(null);setTowerTravel(false);setWorldMap(false);setZone(destination.zone);
  }
  function jumpCity(id:string){if(!worldMap||settingsOpen||achievements||profile||battle||collection||inventory||forge||journal||towerTravel||bestiary||confirmReset||cityNpc)return;const destination=cityTravelDestination(bag,zone,position.current,id,!!battle);if(!destination)return;position.current={...destination.position};setMapPosition({...destination.position});setLiveMap({zone:destination.zone,live:[]});setNotice(null);setWorldMap(false);setZone(destination.zone);}
  const train=(path:Path)=>{if(profile&&!battle)setBag(b=>learnTalent(b,progress,path,false));};
  const specialize=(path:Path)=>{if(profile&&!battle)setBag(b=>chooseSpecialization(b,progress,path,false));};
  const respec=()=>{if(profile&&!battle)setBag(b=>resetTalents(b,false));};
  const currentSnapshot=():Snapshot=>snapshotAt({zone,progress,team,health,cleared,bag,battle,respawns},position.current);
  function downloadJson(raw:string,name:string){const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function exportGame(){if(battle||saveBlocked)return false;try{downloadJson(exportSnapshot(currentSnapshot()),'summoners-chronicles-save.json');return true;}catch{return false;}}
  function backupGame(migration:boolean|'latest'=false){
    try{
      const key=migration==='latest'?LATEST_MIGRATION_BACKUP_KEY:migration?MIGRATION_BACKUP_KEY:IMPORT_BACKUP_KEY;
      const raw=window.localStorage.getItem(key);
      if(raw===null)return false;
      downloadJson(raw,migration==='latest'?'summoners-chronicles-latest-migration.json':migration?'summoners-chronicles-v0.5.8.json':'summoners-chronicles-before-import.json');
      return true;
    }catch{return false;}
  }
  function importGame(raw:string){if(battle||!settingsOpen||replacingSave.current)return false;try{replacingSave.current=true;if(!replaceSave(window.localStorage,raw,saveBlocked?null:currentSnapshot())){replacingSave.current=false;return false;}}catch{replacingSave.current=false;return false;}try{window.location.reload();}catch{window.alert('Сохранение импортировано. Перезагрузи страницу вручную, прежде чем продолжать игру.');}return true;}
  const arenaImage=useBattleArenaImage(battle?arena.scene:null,battle?null:arena.scene);
  return <UiMotionContext.Provider value={reducedMotion(settings,uiSystemReduced)}><main className={`game-shell ${battle?'in-battle':''} ${settings.motion==='reduced'?'reduce-motion':''}`}>
    {!battle?(worldBuilderOpen?<WorldBuilder onClose={()=>setWorldBuilderOpen(false)}/>:<section className="world-screen" data-menu-open={moreOpen} data-narrative={intro?"intro":cityNpc?"dialogue":undefined} aria-label={zone==='grove'?'Златолесье':zone==='ridge'?'Сумеречный кряж':zone==='valley'?'Кристальная долина':zone==='forest'?'Шепчущий лес':isCity(zone)?(zone==='city2'?'Лунный берег':'Рассветная гавань'):isTower(zone)?'Башня':'Тренировочная поляна'}>
      <World key={zone} cinematic={intro||!!cityNpc} onSound={sample=>{try{audio.current?.update(sample);}catch{audio.current?.dispose();}}} quality={settings.quality} motion={settings.motion} showDiagnostics={settings.showDiagnostics} frameLimit={settings.frameLimit} zone={zone} companion={companion} position={position} respawns={respawns} onMove={(p,live)=>{setMapPosition(p);setLiveMap({zone,live});}} onInteract={interact} onAutoTravel={travel} interactionRef={interactionRef} paused={paused} gathered={depleted} exploration={bag.exploration} onOpenWorldBuilder={()=>{setMoreOpen(false);setWorldBuilderOpen(true);}}/>
      <div className="world-left-hud"><div className="world-brand" aria-label="Хроники призывателя"><span className="world-brand-mark" aria-hidden="true">✦</span><h1>Хроники<br/>призывателя</h1></div>
      <StoryTracker bag={bag} progress={progress} zone={zone} onOpenJournal={()=>showTopPanel('journal')} tracked={tracked} onUntrack={()=>setTracked(null)} onMap={openQuestMap}/></div>
      <WorldMenu open={moreOpen} blocked={!!openOverlay} onToggle={()=>setMoreOpen(v=>!v)} onChoose={chooseHud} audio={audioSettings.enabled} gold={gold} items={itemCount(bag)+bag.crafted.length+potions} team={team.length} quests={readyQuests} tower={towerTravelAvailable} buttonRef={moreButton}/>
      {towerTravelAvailable&&<TowerTravelShortcut disabled={paused} onOpen={opener=>toggleTopPanel('towerTravel',opener)}/>}
      <div className="world-top"><div className="map-hunt"><LocalMapView zone={zone} position={mapPosition} live={liveMap.zone===zone?liveMap.live:[]} gathered={depleted} exploration={bag.exploration} respawns={respawns} now={clock}/>{settings.showTrackers&&zone==='star10'&&<details className="hunt-tracker panel" open><summary><span>Охота · {starWait?0:1}/1 босс</span><i className="hud-progress" aria-hidden="true"><i style={{width:starWait?'0%':'100%'}}/></i></summary><div className="hunt-row"><span style={{color:'#e4c78c'}}>Сидерис, пожиратель звёзд</span><small>{starWait?`Возврат ${Math.floor(starWait/60)}:${String(starWait%60).padStart(2,'0')}`:'В мире'}</small></div></details>}{settings.showTrackers&&zone==='echo10'&&<details className="hunt-tracker panel" open><summary><span>Охота · {noctylWait?0:1}/1 босс</span><i className="hud-progress" aria-hidden="true"><i style={{width:noctylWait?'0%':'100%'}}/></i></summary><div className="hunt-row"><span style={{color:'#e4c78c'}}>Ноктиль, дирижёр эха</span><small>{noctylWait?`Возврат ${Math.floor(noctylWait/60)}:${String(noctylWait%60).padStart(2,'0')}`:'В мире'}</small></div></details>}{settings.showTrackers&&encountersFor(zone).length>0&&<details className="hunt-tracker panel"><summary><span>Охота · {encountersFor(zone).filter(e=>isSpawned(respawns,e.id,clock,zone)).length}/{encountersFor(zone).length} зверей</span><i className="hud-progress" aria-hidden="true"><i style={{width:`${encountersFor(zone).filter(e=>isSpawned(respawns,e.id,clock,zone)).length/encountersFor(zone).length*100}%`}}/></i></summary>{encountersFor(zone).map(e=>{const left=respawnRemaining(respawns,e.id,clock,zone);return <div key={e.id} className="hunt-row"><span style={{color:rarityColor(BEASTS[e.id].rarity)}}>{e.name}</span><small>{left?`Возврат ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'В мире'} · {progress.cards.includes(e.id)?'Есть':`${Math.round(captureChance(BEASTS[e.id].rarity)*100)}%`}</small></div>;})}</details>}{settings.showTrackers&&resourcesFor(zone).length>0&&<details className="hunt-tracker panel"><summary><span>Ресурсы · {resourcesFor(zone).filter(r=>!depleted.includes(r.id)).length}/{resourcesFor(zone).length}</span><i className="hud-progress resource-progress" aria-hidden="true"><i style={{width:`${resourcesFor(zone).filter(r=>!depleted.includes(r.id)).length/resourcesFor(zone).length*100}%`}}/></i></summary>{resourcesFor(zone).map(r=>{const left=resourceRemaining(bag,r,clock);return <div key={r.id} className="hunt-row"><span style={{color:ITEMS[r.kind].color}}>{r.name} ×{r.amount}</span><small>{left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'Доступно'}</small></div>;})}</details>}
</div></div>
      <div className="world-bottom"><div className="player-panel panel"><div className="avatar">✦</div><div><div className="eyebrow">{activeTitle?.title??'НАЧИНАЮЩИЙ ПРИЗЫВАТЕЛЬ'}</div><strong>Уровень {level} <span className="hud-player-gold" title="Золотые монеты">◉ {gold.toLocaleString('ru-RU')}</span></strong><Meter value={playerXp.remaining} max={playerXp.required} label="Опыт"/><small className="companion-label">Спутник: {BEASTS[companion].name}</small></div></div><div className="interaction"><UiPresence open={!!(notice&&(bag.gathered.includes(notice.id)||bag.exploration?.waypoints.some(id=>id===notice.id)||bag.exploration?.treasures.some(id=>id===notice.id)))} kind="notice" identity={notice?.id}>{notice&&<div className="gather-notice" role="status"><div className="exploration-receipt"><strong>{notice.text}</strong>{(!!notice.gold||!!notice.rewards?.length)&&<div className="exploration-rewards">{!!notice.gold&&<span>◉ +{notice.gold}</span>}{notice.rewards?.map(r=><span key={r.id}><ItemIcon id={r.id} compact/> {ITEMS[r.id].name} ×{r.count}</span>)}</div>}</div><button aria-label="Закрыть уведомление" onClick={()=>setNotice(null)}>×</button></div>}</UiPresence>{target?.kind==='gate'?(target.enabled?null:<div className="interaction-hint" role="status"><span>{gateTitle(target.zone)}<small> · {zone==='ridge'&&target.zone==='star1'?'Исследуй солнечную и звёздную печати':zone==='valley'&&target.zone==='grove'?'Пройди все десять испытаний Башни Эха':zone==='valley'&&target.zone==='echo1'?'Сдай Рену разведку долины и поручение о дозорных':inEcho?'Победи стража этого этажа':'Победи дозорных и выполни условия входа'}</small></span></div>):target?<button className="primary engage" disabled={paused} onClick={()=>interactionRef.current?.()}><kbd>E</kbd><span className="engage-copy">{target.kind==='npc'?`Поговорить: ${target.npc.name}`:target.kind==='resource'?`Собрать · ${target.node.name}`:target.kind==='exploration'?`${'kind' in target.node&&target.node.kind==='trial'?'Начать испытание':'kind' in target.node&&target.node.kind==='rune'?'Активировать руну':'Исследовать'} · ${target.node.name}`:'Вступить в бой'}<small>{target.kind==='npc'?target.npc.role:target.kind==='resource'?`${ITEMS[target.node.kind].name} ×${target.node.amount}`:target.kind==='exploration'?('kind' in target.node?(target.node.kind==='trial'?(inEcho?'Испытание этажа · разовая награда':'Дополнительный бой · разовая награда'):target.node.kind==='rune'?'Открывает скрытый тайник':'Тайник · разовая награда'):'Открыть путевую точку'):`${target.beast.name} · ур. ${target.beast.level} · ${temperamentName(target.beast.id)} · ${progress.cards.includes(target.beast.id)?'Карточка есть':`Шанс карточки ${Math.round(captureChance(BEASTS[target.beast.id].rarity)*100)}%`}`}</small></span></button>:<div className="interaction-hint"><kbd>E</kbd><span>{isCity(zone)?'Подойди к жителю':!ready?'Нет здоровых зверей. Вернись в городскую таверну или измени команду.':'Подойди к зверю, ресурсу или тайнику'}</span></div>}</div></div>
    </section>):<section className="battle-screen" data-duo={battle.duo?"true":undefined} data-arena={arena.fallback} data-arena-scene={arena.scene} data-arena-ready={!!arenaImage} style={arenaImage?{'--arena-art':`url("${arenaImage}")`} as CSSProperties:undefined} aria-label="Пошаговое сражение">{arenaImage&&<div className="arena-atmosphere" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i}/>)}</div>}<div className="battle-head"><div className="battle-left"><div className="battle-brand"><span aria-hidden="true">✦</span><h1>Хроники призывателя</h1></div><div className="reserve panel" aria-label="Команда призывателя"><div className="reserve-heading"><div><div className="eyebrow gold">{battle.duo?"ОТРЯД":"КОМАНДА"} · {battle.team.length}/{battle.duo?2:3}</div><small>{animating?'Выполняется ход':battle.status!=='active'?'Бой завершён':battle.duo?'Выбери действие каждого зверя':battle.allyHp===0?'Выбери замену бесплатно':'Смена тратит ход'}</small></div><div className="round-counter" aria-label="Раунд"><span>РАУНД</span><b>{shownBattle?.status==='defeat'?shownBattle.turn-1:shownBattle?.turn}</b></div></div><div className="reserve-grid" data-duo={battle.duo?"true":undefined}>{battle.team.map(f=>{
        const active=f.id===battle.activeId;
        const hp=battle.duo?(displayedAlly(f.id)?.hp??f.hp):active?shownAllyHp:f.hp;
        const energy=battle.duo?(displayedAlly(f.id)?.energy??f.energy):active?shownAllyEnergy:f.energy;
        const timing=shownBattle?.team.find(previous=>previous.id===f.id)??f;
        return <button key={f.id} className={`reserve-beast ${active?'active-beast':''} ${hp===0?'knocked':''}`} disabled={battle.status!=='active'||hp===0||active||paused||animating} onClick={()=>battle.duo?setBattle(b=>b?selectDuoFighter(b,f.id):b):playAction({switchTo:f.id})} aria-label={`${f.beast.name}, здоровье ${hp}/${f.beast.hp}${active?", выбран":battle.duo?", выбрать действие":", сменить зверя"}`} title={`${f.beast.name} · ур. ${f.beast.level} · HP ${hp}/${f.beast.hp} · энергия ${energy}/${MAX_ENERGY} · ${timing.cooldown?`КД ${timing.cooldown}`:'Готов'} · навыки ${(timing.cooldown===0?1:0)+EXTRA_SKILLS.filter(k=>extraCooldown(timing,k)===0).length}/3`}><img className="reserve-portrait" src={cardPortrait(f.id)} alt="" onError={e=>{e.currentTarget.hidden=true;}}/><div className="reserve-identity"><strong style={{color:rarityColor(f.beast.rarity)}}>{f.beast.name}</strong><small className="reserve-state">{hp===0?'Повержен':battle.duo?(duoPlan[f.id]?`✓ ${duoPlan[f.id]==='weapon'?extraName(f.id,'weapon',f.beast.gear):actionName(f.id,duoPlan[f.id]!,f.beast)}`:active?'Выбираешь':'Ждёт выбора'):active?'На поле':'Вывести на поле'} · ур. {f.beast.level}</small></div><Meter value={hp} max={f.beast.hp} label="Здоровье"/><small>Энергия {energy}/{MAX_ENERGY} · {timing.cooldown?`КД ${timing.cooldown}`:'Готов'} · навыки: {(timing.cooldown===0?1:0)+EXTRA_SKILLS.filter(k=>extraCooldown(timing,k)===0).length}/3</small></button>;
      })}{Array.from({length:Math.max(0,(battle.duo?2:3)-battle.team.length)},(_,i)=><span key={`empty:${i}`} className="reserve-empty" aria-label="Пустой слот команды"><b>+</b><small>Свободно</small></span>)}</div><details className="battle-tactics"><summary>Тактика боя <span aria-hidden="true">◇</span></summary><div className="battle-intel panel"><div className="intent"><span className="eyebrow">НАМЕРЕНИЕ ВРАГА</span><strong>{animating?'Выполняется ход':battle.status==='active'?(bossNotice?.title.includes('Готовит:')?bossNotice.title:battle.tactics?.enemy.freeze?'Заморозка · пропуск':<SkillHint name={actionName(battle.enemy.id as BeastId,enemyMove,battle.enemy)} details={actionDetails(battle.enemy.id as BeastId,enemyMove,undefined,0,true,{actor:battle.enemy,target:enemyTarget,charge:battle.tactics?.enemy.charge})} className="passive-hint"><SkillIcon beastId={battle.enemy.id} action={enemyMove} trial={battle.enemy.trial}/> {actionName(battle.enemy.id as BeastId,enemyMove,battle.enemy)}</SkillHint>):'—'}</strong>{enemyPlan&&<small>Цель: {bossNotice?.title.includes('Готовит:')?'Весь отряд':enemyTarget?.name}</small>}<small className="battle-hunt-chance">{battle.enemy.trial?'Испытание · разовая добыча':progress.cards.includes(battle.enemy.id)?'Карточка уже в коллекции':`Шанс карточки: ${Math.round(captureChance(battle.enemy.rarity)*100)}%`}</small></div><div className="initiative-intel"><b>Скорость (SPD): {statusSpeed(battle.ally,battle.tactics?.allies[battle.activeId])} / {statusSpeed(battle.enemy,battle.tactics?.enemy)}</b><small>Роли: {roleName(battle.ally)} / {roleName(battle.enemy)}</small><small>Первым действует более быстрый зверь. При равной скорости стороны чередуются.</small></div><div className="element-guide">{ELEMENT_NAMES[battle.ally.element]} → {ELEMENT_NAMES[battle.enemy.element]}: ×{multiplier(battle.ally.element,battle.enemy.element)}<small>Сильна против: {WINS[battle.ally.element].map(e=>ELEMENT_NAMES[e]).join(', ')}</small><small>Преимущество действует на навыки</small></div><div className="tactical-enemy-energy" aria-label="Энергия противника">Энергия врага: <b>{shownPhase?.enemyEnergy??shownBattle?.tactics?.enemyEnergy??START_ENERGY}/{MAX_ENERGY}</b></div></div></details></div></div><div className="battle-right">{battle.duo&&(animating||battle.status==='active')&&<DuoRoundPanel battle={shownBattle??battle} plan={duoPlan} phases={playback?.phases} index={playback?.index??0}/>}</div></div>
      <div ref={arenaRef} className={`arena ${battle.duo&&battle.team.length===2?"duo-arena":""} ${isTower(zone)&&!inEcho?'tower-arena':''} ${battle.enemy.id==='aether'?'guardian-arena':''}`} data-effect-ally={battle.duo&&battle.team.findIndex(f=>f.id===effectAllyId)===1?"1":"0"} data-formation="painted" data-pending-impact={phase&&!impacted?'true':undefined} style={phase?{'--battle-phase':`${duration}ms`,'--battle-feedback':`${Math.min(560,duration-contact-30)}ms`} as import('react').CSSProperties:undefined}><div className="arena-grid"/>
        {battle.duo?battle.team.map(f=>{const shown=displayedAlly(f.id),inPhase=phase?.allyId===f.id;return <Fighter key={f.id} beast={f.beast} target={battle.enemy} hp={shown?.hp??f.hp} combat={shown?.combat} phase={inPhase?phase:undefined} phaseKey={inPhase||phase?.revivedAllyId===f.id?phaseKey:'idle'} reviving={impacted&&phase?.revivedAllyId===f.id} duration={duration} actingBeast={actingBeast} impacted={impacted} duo selected={!animating&&f.id===battle.activeId&&battle.status==='active'} energy={shown?.energy??f.energy}/>;}):<Fighter beast={battle.ally} target={battle.enemy} hp={shownAllyHp} combat={shownPhase?.allyCombat??shownBattle?.tactics?.allies[battle.activeId]} phase={phase} phaseKey={phaseKey} duration={duration} actingBeast={actingBeast} impacted={impacted}/>}
        <Fighter beast={battle.enemy} target={enemyTarget??battle.ally} hp={shownPhase?.enemyHp??shownBattle?.enemyHp??battle.enemyHp} combat={shownPhase?.enemyCombat??shownBattle?.tactics?.enemy} phase={phase} phaseKey={phaseKey} duration={duration} actingBeast={actingBeast} impacted={impacted} enemy bossNotice={bossNotice} bossMeter={visibleBoss?{...visibleBoss,limit:bossChargeLimit(visibleBoss.phase)}:undefined}/>
        {phase&&<CinematicBattleFx key={`cinematic:${phaseKey}`} arenaRef={arenaRef} phase={phase} actingBeast={actingBeast} impacted={impacted} duration={duration} contact={contact} settings={settings}/>}
        {phase&&<PhaseBanner key={`banner:${phaseKey}`} phase={phase} actingBeast={actingBeast} impacted={impacted}/>}
      </div>
      <div className="battle-bottom"><div className="action-panel panel">{!battle.duo&&<div className="initiative-strip" aria-live="polite">{animating&&phase?`${(playback?.index??0)+1}/${playback?.phases.length??1} · ${phase.side==='ally'?actingBeast.name:battle.enemy.name}`:`Скорость: ${statusSpeed(battle.ally,battle.tactics?.allies[battle.activeId])} · ${statusSpeed(battle.enemy,battle.tactics?.enemy)}`}</div>}<div className="action-title"><div><div className="eyebrow gold">{animating?'ВОСПРОИЗВЕДЕНИЕ ХОДА':battle.status==='active'?'ТВОЙ ХОД':'БОЙ ЗАВЕРШЁН'}</div><h3>{animating?'Выполняется действие':battle.status==='active'?(battle.duo?`Действие: ${battle.ally.name}`:battle.allyHp===0?'Выбери замену':'Выбери действие'):battle.status==='victory'?'Победа!':'Поражение'}</h3></div><div className="energy"><span>Энергия</span>{Array.from({length:MAX_ENERGY},(_,i)=><i key={i} className={i<shownAllyEnergy?'filled':''}/>)}<b>{shownAllyEnergy}/{MAX_ENERGY}</b></div></div>
      {(animating||battle.status==='active')?<>{battle.duo&&<DuoActionTabs battle={animating?(shownBattle??battle):battle} plan={duoPlan} disabled={paused||animating} playing={animating} onSelect={id=>setBattle(b=>b?selectDuoFighter(b,id):b)}/>}<div className="actions"><SkillAction kind="basic-action" name="Атака" icon={<SkillIcon beastId={battle.activeId} action="attack"/>} details={actionDetails(battle.activeId,'attack',undefined,0,false,{actor:battle.ally,target:battle.enemy,legacy:!battle.duo})} summary={`+${battle.duo?DUO_ATTACK_ENERGY:1} энергии`} disabled={battle.allyHp===0||paused||animating} selected={battle.duo&&!animating?duoPlan[battle.activeId]==='attack':undefined} comboHint={actionComboHints['attack']} onClick={()=>perform('attack')}/><SkillAction kind="innate-action" name={MOVES[battle.activeId].skill.name} icon={<SkillIcon beastId={battle.activeId} action="skill"/>} details={actionDetails(battle.activeId,'skill',undefined,battle.cooldown,false,{actor:battle.ally,target:battle.enemy,legacy:!battle.duo})} summary={`−2 энергии · ${battle.cooldown?`Ост. КД ${battle.cooldown}`:`КД ${innateCooldown(battle.ally,'skill')}`}`} disabled={battle.energy<SKILL_COST||battle.cooldown>0||shieldSkillBlocked(battle.ally,'skill',battle.tactics?.allies[battle.activeId])||battle.allyHp===0||paused||animating} selected={battle.duo&&!animating?duoPlan[battle.activeId]==='skill':undefined} comboHint={actionComboHints['skill']} onClick={()=>perform('skill')}/>{EXTRA_SKILLS.map(k=>{const f=battle.team.find(x=>x.id===battle.activeId)!;const rule=skillRule(f.beast,k),cd=extraCooldown(f,k),shieldBlocked=shieldSkillBlocked(f.beast,k,battle.tactics?.allies[f.id]);return <SkillAction key={k} kind={k==='heavy'?'heavy-action':'ward-action'} name={extraName(f.id,k)} icon={<SkillIcon beastId={f.id} action={k}/>} details={actionDetails(f.id,k,undefined,cd,false,{actor:f.beast,target:battle.enemy,legacy:!battle.duo,charge:battle.tactics?.allies[f.id]?.charge})} summary={`−${rule.cost} энергии · ${cd?`Ост. КД ${cd}`:shieldBlocked?`Щит: КД ${battle.tactics?.allies[f.id]?.shieldLock??0}`:`КД ${rule.cd}`}`} disabled={animating||paused||!battle.allyHp||battle.energy<rule.cost||cd>0||shieldBlocked} selected={battle.duo&&!animating?duoPlan[battle.activeId]===k:undefined} comboHint={actionComboHints[k]} onClick={()=>perform(k)}/>})}{(()=>{const f=battle.team.find(x=>x.id===battle.activeId)!;const cd=extraCooldown(f,'weapon');const equipped=hasWeaponSkill(f.beast);const rule=weaponSkill(f.beast.gear);return <SkillAction kind="weapon-action" name={equipped?extraName(f.id,'weapon',f.beast.gear):'Навык оружия'} icon={<SkillIcon beastId={f.id} action="weapon" weapon={f.beast.gear?.weapon}/>} details={actionDetails(f.id,'weapon',f.beast.gear,cd,false,{actor:f.beast,target:battle.enemy,legacy:!battle.duo})} summary={rule?`−${rule.cost} энергии · ${cd?`Ост. КД ${cd}`:`КД ${rule.cd}`}`:'Нет оружия'} disabled={animating||!equipped||paused||!battle.allyHp||battle.energy<(rule?.cost??99)||cd>0} selected={battle.duo&&!animating?duoPlan[battle.activeId]==='weapon':undefined} comboHint={actionComboHints['weapon']} onClick={()=>perform('weapon')}/>})()}</div></>:<div className="result battle-outcome" data-outcome={battle.status}>{battle.status==='victory'?<div className="hunt-result">{!repeatTrial&&<LootSummary progress={progress} battle={battle} bag={bag}/>} {battle.enemy.trial?<strong className="hunt-success">{repeatTrial?'Повторная победа':'Награда за испытание'}</strong>:<><strong className={captureResult(progress,battle)==='captured'?'hunt-success':'hunt-neutral'}>{captureResult(progress,battle)==='captured'?`✦ Получена карточка «${battle.enemy.name}»!`:captureResult(progress,battle)==='owned'?'Карточка уже в коллекции.':`Карточка не выпала · шанс ${Math.round(captureChance(battle.enemy.rarity)*100)}%.`}</strong>{encountersFor(zone).some(e=>e.id===battle.enemy.id)&&<small>Зверь вернётся через {respawnSeconds(battle.enemy.rarity)} сек. после выхода из боя.</small>}</>}</div>:<p>Ты вернёшься в Рассветную гавань. В таверне Миры можно восстановить здоровье, прогресс сохранится.</p>}<button className="primary" disabled={animating} onClick={leaveBattle}>{battle.status==='victory'?(isTower(zone)?'Вернуться на этаж':'Вернуться в мир'):'Вернуться в Рассветную гавань'}</button></div>}</div></div>

    </section>}
    {!battle&&!openOverlay&&achievementNotice.length>0&&<div className="achievement-toast panel" role="status"><div className="eyebrow gold">ДОСТИЖЕНИЕ ПОЛУЧЕНО</div>{earned.filter(a=>achievementNotice.includes(a.id)).slice(0,3).map(a=><div className="achievement-toast-row" key={a.id}><AchievementMedal entry={a}/><span><b>{a.name}</b><small>Титул: {a.title}</small></span></div>)}{achievementNotice.length>3&&<small>И ещё {achievementNotice.length-3}</small>}<button className="subtle" onClick={()=>setAchievementNotice([])}>Закрыть</button></div>}
    <UiPresence open={!!openOverlay} identity={cityNpc?'npc-session':openOverlay??''} kind="overlay">
    {bestiary&&!battle&&<Bestiary progress={progress} bag={bag} respawns={respawns} now={clock} zone={zone} close={()=>setBestiary(false)} onMap={openQuestMap}/>}
    {collection&&<Collection initialEquipment={equipmentOnly} key={collectionTeamOnly?'squad':'collection'} initialTeamOnly={collectionTeamOnly} progress={progress} team={team} health={health} bag={bag} battle={battle} close={()=>setCollection(false)} onToggle={id=>{if(!battle)setTeam(t=>toggleSquad(t,id,progress.cards));}} onReplace={(slot,id)=>{if(!battle)setTeam(t=>assignSquadSlot(t,slot,id,progress.cards,!!battle));}} onFillEmpty={id=>{if(collection&&!battle)setBag(b=>fillEmptyGear(b,progress,id,false));}} onEquip={(id,gear,transfer)=>{if(collection&&!battle)setBag(b=>changeCollectionGear(b,progress,id,gear,false,transfer));}} onUnequip={(id,slot)=>{if(collection&&!battle)setBag(b=>removeCollectionGear(b,progress.cards,id,slot,false));}} onLearnTalent={(id,path)=>{if(collection&&!battle)setProgress(p=>learnBeastTalent(p,id,path,false));}} onResetTalents={id=>{if(collection&&!battle)setProgress(p=>resetBeastTalents(p,id,false));}} onSetMastery={(id,slot,choice)=>{if(collection&&!battle)setProgress(p=>setSkillMastery(p,id,slot,choice,false));}}/>}
    {inventory&&<aside className="overlay-panel panel fullscreen-menu inventory-panel" role="dialog" aria-modal="true" aria-label="Рюкзак призывателя"><PanelHeading title="Рюкзак призывателя" onClose={()=>setInventory(false)}/><p>Материалы, трофеи, расходники и снаряжение. Экипировку можно менять в коллекции вне боя.</p><div className="inventory-controls"><div className="inventory-summary"><span>Предметов <b>{itemCount(bag)+bag.crafted.length+potions}</b></span><span>Видов материалов <b>{Object.keys(bag.items).length}/{Object.keys(ITEMS).length}</b></span></div>
<div className="item-toolbar"><label>Поиск<input value={itemQuery} onChange={e=>setItemQuery(e.target.value)} placeholder="Название предмета"/></label><label>Сортировка<select value={itemSort} onChange={e=>setItemSort(e.target.value as ItemSort)}><option value="default">По категориям</option><option value="name">По названию</option><option value="count">По количеству</option><option value="rarity">По редкости экипировки</option></select></label><label className="item-check"><input type="checkbox" checked={ownedOnly} onChange={e=>setOwnedOnly(e.target.checked)}/> Только имеющиеся</label><button className="subtle" onClick={()=>{setItemQuery('');setItemCategory('all');setItemSort('default');setOwnedOnly(false);}}>Сбросить фильтры</button></div>
<div className="forge-category-filter" role="group" aria-label="Категории рюкзака">{(['all','Материалы','Трофеи','Расходники','Снаряжение'] as const).map(category=><button key={category} className={itemCategory===category?'forge-category active':'forge-category'} aria-pressed={itemCategory===category} onClick={()=>setItemCategory(category)}>{category==='all'?'Все':category}</button>)}</div>
</div>
{(()=>{const entries=filterInventory(inventoryEntries(bag,potions),itemCategory,itemQuery,ownedOnly,itemSort);return <><p role="status">Найдено: {entries.length}</p>{!entries.length&&<p>Нет предметов по выбранным фильтрам.</p>}<div className="inventory-browser-grid">{entries.map(entry=>{if(entry.category==='Снаряжение'){const id=entry.id as GearId,stats=gearStats(id,bag.gearUpgrades);return <article className="inventory-item item-card" key={id}><GearIcon id={id}/><div><strong style={{color:rarityColor(gearRarity(id,bag.gearUpgrades))}}>{entry.name}</strong><small>{SLOT_NAMES[gearRecipe(id).slot]} · {gearRarity(id,bag.gearUpgrades)}</small><small>АТК +{stats.attack} · ЗАЩ +{stats.defense}</small>{gearAffinity(id)&&<small className="gold"><GameDescription text={gearAffinity(id)?.description??''}/></small>}<small>{(Object.keys(bag.equipment) as BeastId[]).filter(b=>Object.values(bag.equipment[b]??{}).includes(id)).map(b=>BEASTS[b].name).join(', ')||'Свободно'}</small></div><b>×1</b></article>;}if(entry.id==='potion')return <article className="inventory-item item-card potion-card" key="potion"><ItemIcon id="potion"/><div><strong>Лечебное зелье</strong><small>Восстанавливает 40% максимального HP вне боя. Не воскрешает.</small></div><b>×{potions}</b><div className="potion-controls"><label htmlFor="potion-target">Выбрать зверя</label><select id="potion-target" value={potionTarget} onChange={e=>setPotionTarget(e.target.value as BeastId)}>{progress.cards.map(raw=>{const id=raw as BeastId;return <option value={id} key={id}>{BEASTS[id].name} · {currentHp(id,progress,health)}/{scaledBeast(id,progress).hp}</option>})}</select><button className="primary" disabled={!!battle||potions===0||currentHp(potionTarget,progress,health)<=0||currentHp(potionTarget,progress,health)>=scaledBeast(potionTarget,progress).hp} onClick={drink}>{battle?'Недоступно в бою':'Использовать зелье'}</button></div></article>;const id=entry.id as ItemId,item=ITEMS[id],uses=materialUses(id,bag);return <article className={`inventory-item item-card ${entry.count===0?'empty-item':''}`} key={id}><ItemIcon id={id}/><div><strong>{item.name}</strong><small>{item.category} · <GameDescription text={item.description}/></small>{uses.length>0&&<details><summary>Применение в кузнице ({uses.length})</summary><small>{uses.map(key=>gearName(key,bag.gearUpgrades)).join(', ')}</small></details>}</div><b>×{entry.count}</b></article>;})}</div></>;})()}<p className="inventory-note">Точки добычи восстанавливаются по таймеру. Повторные победы дают уменьшенную награду золотом и шанс материалов. Прогресс автоматически сохраняется в этом браузере.</p></aside>}
    {journal&&!battle&&<aside className="overlay-panel panel fullscreen-menu quest-journal" role="dialog" aria-modal="true" aria-label="Журнал заданий"><PanelHeading title="Журнал призывателя" onClose={()=>setJournal(false)}/><div className="journal-layout"><StoryPanel bag={bag} progress={progress} zone={zone}/><QuestBoard bag={bag} progress={progress} zone={zone} atGuild={false} onAccept={accept} onClaim={claim} tracked={tracked} onTrack={setTracked} onMap={openQuestMap}/></div></aside>}
    {intro&&!battle&&<IntroScene onFinish={finishIntro}/>}
    {cityNpc&&!intro&&!battle&&<div className="npc-session" role="dialog" aria-modal="true" aria-label={`Разговор: ${cityNpc.name}`}><NpcDialogue services={npcServices} key={`${zone}:${cityNpc.id}`} npc={cityNpc} zone={zone} bag={bag} progress={progress} onAdvance={step=>{if(cityNpc.id==='mentor'||cityNpc.id==='smith'){advanceChapter(cityNpc.id,step);openNpcServices();}}} onService={openNpcServices} onClose={closeNpc}/>
    {cityNpc&&npcServices&&!battle&&cityNpc.id!=='smith'&&<aside className="overlay-panel panel city-dialog npc-service-panel" role="region" aria-label={cityNpc.role}><PanelHeading title={cityNpc.role} onClose={closeNpc}/>{cityNpc.id==='mentor'&&<StoryPanel bag={bag} progress={progress} npc="mentor" onAdvance={step=>advanceChapter('mentor',step)}/>}{cityNpc.id==='mentor'&&<section className="story-chapter"><div className="eyebrow gold">СЮЖЕТ</div><h3>{chapter.title}</h3><p>{chapter.text}</p>{chapter.canBegin&&<button className="primary" onClick={beginStory}>Принять первый контракт</button>}<small>Контракт и его награда доступны в общем журнале и у Лиры.</small></section>}{cityNpc.id==='guild'&&<QuestBoard bag={bag} progress={progress} atGuild={true} guild={zone==='city2'?'city2':'city'} onAccept={accept} onClaim={claim} tracked={tracked} onTrack={setTracked} onMap={openQuestMap}/>}{cityNpc.id==='merchant'&&<section className="shop-list"><div className="inventory-summary"><span>Кошелёк</span><b>◉ {gold}</b></div><div className="market-quantity" role="group" aria-label="Размер партии"><span>Количество</span>{TRADE_QUANTITIES.map(n=><button type="button" key={n} className={tradeQuantity===n?'primary':'subtle'} aria-pressed={tradeQuantity===n} onClick={()=>setTradeQuantity(n)}>×{n}</button>)}</div>{marketItems(zone).map(id=><div className="shop-item" key={id}><div className="shop-title"><strong className="resource-title"><ItemIcon id={id} compact/>{id==='potion'?'Лечебное зелье':ITEMS[id].name}</strong><small>В рюкзаке: {tradeCount(bag,id)}</small></div><div className="shop-actions"><button className="primary" disabled={gold<price(id,'buy')*tradeQuantity} onClick={()=>shop(id,'buy')}>Купить ×{tradeQuantity} · {price(id,'buy')*tradeQuantity} ◉</button><button className="subtle" disabled={tradeCount(bag,id)<tradeQuantity} onClick={()=>shop(id,'sell')}>Продать ×{tradeQuantity} · {price(id,'sell')*tradeQuantity} ◉</button></div></div>)}<p>Цены на кнопках за выбранную партию. Уникальные трофеи и экипировка не продаются.</p></section>}{cityNpc.id==='inn'&&<><button className="primary" disabled={!needsRest} onClick={()=>setHealth(h=>restoreHealth(progress.cards as BeastId[],progress,h))}>{needsRest?'Отдохнуть · восстановить здоровье':'Все звери здоровы'}</button><section className="alchemy-section" aria-label="Алхимия"><div className="eyebrow gold">АЛХИМИЧЕСКИЙ СТОЛ</div><div className="inventory-summary"><span>Лунная трава <b>{bag.items.herb??0}</b></span><span>Зелья <b>{potions}</b></span></div><div className="recipe"><div className="recipe-heading"><ItemIcon id="potion"/><div><strong>Лечебное зелье</strong><small>+40% максимального HP · только вне боя</small></div></div><div className="recipe-cost"><span className={(bag.items.herb??0)>=POTION_HERBS?'enough':'missing'}>Лунная трава: {bag.items.herb??0}/{POTION_HERBS}</span><span>Результат: 1 зелье</span></div><button className="primary" disabled={(bag.items.herb??0)<POTION_HERBS} onClick={brew}>{(bag.items.herb??0)>=POTION_HERBS?'Создать зелье':'Недостаточно травы'}</button></div><small className="alchemy-note">Изготовлено всего: {bag.economy?.brewed??0}. Зелья доступны в рюкзаке и могут продаваться у Терена.</small></section></>}</aside>}
    {forge&&!battle&&<Forge docked bag={bag} cards={progress.cards} xp={progress} close={closeNpc} onCraft={craftItem} onSalvage={id=>{if(!battle&&forge)setBag(b=>salvageGear(b,id,position.current,zone));}} onUpgrade={id=>{if(!battle&&forge)setBag(b=>upgradeGear(b,id,position.current,zone));}} onEquip={equipItem} onUnequip={unequipItem} onStory={(step)=>advanceChapter('smith',step)}/>}
    </div>}
    {achievements&&!battle&&<Achievements progress={progress} bag={bag} onClose={()=>setAchievements(false)} onTitle={id=>{if(achievements&&!battle)setBag(b=>chooseAchievementTitle(b,progress,id,false));}}/>}
    {profile&&!battle&&<SummonerProfile bag={bag} progress={progress} onClose={()=>setProfile(false)} onLearn={train} onSpecialize={specialize} onReset={respec}/>}
    {worldMap&&!battle&&<WorldMap bag={bag} progress={progress} zone={zone} position={mapPosition} initialRegion={mapRegion} onClose={()=>setWorldMap(false)} onTravel={jumpCity}/>}
    {towerTravel&&!battle&&<TowerTravel zone={zone} defeated={progress.defeated} echo={echo} onClose={()=>setTowerTravel(false)} onTravel={jumpTower}/>}
    {settingsOpen&&!battle&&<SettingsPanel audio={audioSettings} audioSaved={audioSaved} onAudioChange={updateAudio} settings={settings} onChange={updateSettings} onClose={()=>setSettingsOpen(false)} onExport={exportGame} onImport={importGame} onBackup={backupGame} canExport={!saveBlocked} saved={settingsSaved}/>}
    {titleOpen&&<aside className="overlay-panel panel travel-title" role="dialog" aria-modal="true" aria-labelledby="travel-title"><h2 id="travel-title">Хроники призывателя</h2><button className="primary" onClick={()=>showTopPanel(null)}>Продолжить игру</button><button className="subtle" onClick={()=>showTopPanel('settings')}>Настройки</button><button className="subtle" onClick={()=>showTopPanel('reset')}>Начать заново</button></aside>}
    {confirmReset&&<aside className="overlay-panel panel reset-panel" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Начать тест заново?</h2><p>Опыт, карточки, золото, ресурсы, экипировка, здоровье и победы будут сброшены, включая локальное сохранение.</p><div className="reset-actions"><button className="subtle" onClick={()=>setConfirmReset(false)}>Отмена</button><button className="primary" onClick={reset}>Сбросить прогресс</button></div></aside>}
    </UiPresence>
    {battle&&pendingCard(progress,battle,animating)&&<CardReveal progress={progress} battle={battle} bag={bag} onContinue={leaveBattle}/>}
    {battle&&battle.status==='victory'&&!animating&&!pendingCard(progress,battle,false)&&<CardReveal progress={progress} battle={battle} bag={bag} onContinue={leaveBattle}/>}
    <footer><span>ПРОТОТИП · Графика и баланс временные</span><span role="status" className={saveStatus==='invalid'||saveStatus==='unavailable'?'save-warning':''}>V{version} · {saveStatus==='saved'?'✓ Автосохранение':saveStatus==='invalid'?'⚠ Сохранение повреждено или несовместимо · Сброс для новой игры':saveStatus==='unavailable'?(saveBlocked?'⚠ Не удалось прочитать сохранение · Перезагрузи страницу':'⚠ Запись недоступна · Повторяем автосохранение'):'Сохранение…'}</span></footer>
  </main></UiMotionContext.Provider>;
}
