import {xpBetweenLevels, xpCost} from '../src/game/progression.ts';
import {settleVictory} from '../src/game/battleRewards.ts';

function trainGearUser(snapshot, level) {
    if (level > 25 && !snapshot.progress.defeated.includes('aether')) {
        for (const enemy of Object.keys(_module6.ENEMIES)) {
            const win = {..._module6.createBattle(enemy,snapshot.progress), status:'victory', enemyHp:0};
            snapshot.progress = _module6.claimVictory(snapshot.progress,win,1);
        }
    }
    snapshot.progress.trainingXp = {aqua:Math.max(0,xpBetweenLevels(1,level)-snapshot.progress.beastXp.aqua)};
}
// Single regression suite. Each section has its own lexical scope.
// The production Sass entrypoint contains ordered @use directives only. Read its real modules.
function styleSource() {
 const base = new URL('../src/styles/', import.meta.url);
 const entry = _module8.readFileSync(new URL('main.scss', base), 'utf8');
 return [...entry.matchAll(/^@use '\.\/([a-z-]+)';$/gm)].map(([,name]) => _module8.readFileSync(new URL(name + '.scss', base), 'utf8')).join('\n');
}

import * as _module0 from 'node:test';
import * as _module1 from 'node:assert/strict';
import * as _module2 from '../src/game/save.ts';
import * as _module3 from '../src/game/economy.ts';
import * as _module4 from '../src/game/inventory.ts';
import * as _module5 from '../src/game/quests.ts';
import * as _module6 from '../src/game/battle.ts';
import * as _module7 from '../src/game/equipment.ts';
import * as _module8 from 'node:fs';
import * as _module9 from '../src/game/bestiary.ts';
import * as _module10 from '../src/game/loot.ts';
import * as _module11 from '../src/game/hunting.ts';
import * as _module12 from '../src/game/rarity.ts';
import * as _module13 from '../src/game/cardPresentation.ts';
import * as _module14 from '../src/game/world.ts';
import * as _module15 from '../src/game/collection.ts';
import * as _module16 from '../src/game/tactics.ts';
import * as _module18 from '../src/game/interaction.ts';
import * as _module19 from '../src/game/behavior.ts';
import * as _module20 from '../src/game/skillDescriptions.ts';
import * as _module21 from '../src/game/story.ts';
import {VALLEY_IDS} from '../src/game/valleyBeasts.ts';
// Explicit four-energy fixture for pre-existing tests of expensive actions, independent of start-energy policy.
function fullEnergy(b) { b.energy=4; for(const f of b.team)f.energy=4; return b; }

// A controlled finishing-hit fixture for economy/save/reward tests, not a balance simulation.
// A real 1-HP fast opponent may now act first, shield or freeze the attacker.
function finishFixture(b, action='attack', observer) {
 const t=structuredClone(b.tactics??_module6.freshTactics(b));
 t.enemy.freeze=1;t.enemy.freezeLock=2;t.enemy.shield=0;t.enemyEnergy=0;
 return _module6.act({...b,tactics:t},action,observer);
}


// V0.6.1: the new area uses existing economy and save validators end to end.
{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY,SAVE_SCHEMA}=_module2;
 const {VALLEY_RESOURCES,gatherRenewable}=_module4;
 const {discover,VALLEY_TREASURES}=await import('../src/game/exploration.ts');
 const {selectInteraction}=await import('../src/game/interaction.ts');
 const {grantHuntLoot}=await import('../src/game/loot.ts');
 test('Valley connects with Moonshore both ways, with reachable encounters, resources and a closed Echo portal',()=>{
  const to=world.travelDestination(world.CITY2_VALLEY_GATE,'city2',false);
  const back=world.travelDestination(world.VALLEY_EXIT,'valley',false);
  assert.deepEqual(to,{zone:'valley',position:world.VALLEY_START});assert.deepEqual(back,{zone:'city2',position:world.CITY2_VALLEY_RETURN});
  assert.equal(world.gateFor(back.position,'city2'),null);
  const queue=[to.position],key=({x,z})=>`${x}:${z}`,seen=new Set([key(to.position)]);
  for(let step=0;step<queue.length;step++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const p=queue[step];const next=world.movePlayer(world.movePlayer(p,dx,dz,.05,5,'valley'),dx,dz,.05,5,'valley');
   if(Math.hypot(p.x-next.x,p.z-next.z)===.5&&!seen.has(key(next))){seen.add(key(next));queue.push(next);}
  }
  for(const p of [...VALLEY_RESOURCES,...VALLEY_TREASURES,...world.VALLEY_ENCOUNTERS,world.VALLEY_EXIT,world.ECHO_GATE])assert.ok(seen.has(key(p)),`Unreachable: ${key(p)}`);
  assert.equal(world.travelDestination(world.ECHO_GATE,'valley',true),null);
  assert.deepEqual(selectInteraction(world.ECHO_GATE,'valley',[],[],false,true,freshSnapshot().bag),{kind:'gate',zone:'echo1',enabled:false});
 });
 test('Valley hunts, harvests, gear, trade and Ren quests reconcile on save',()=>{
  const s=freshSnapshot();s.zone='valley';s.position=world.VALLEY_START;
  for(let cycle=0;cycle<4;cycle++)for(const n of VALLEY_RESOURCES)s.bag=gatherRenewable(s.bag,n.id,n,'valley',cycle*500000);
  for(let cycle=0;cycle<3;cycle++)for(const id of VALLEY_IDS){
   const attack=finishFixture({..._module6.createBattle(id,s.progress),enemyHp:1,lootRoll:0,captureRoll:0},'attack');
   assert.equal(attack.status,'victory');s.bag=grantHuntLoot(s.bag,s.progress,attack);s.progress=_module6.claimVictory(s.progress,attack);
  }
  const seal=VALLEY_TREASURES.find(t=>t.id==='echo-survey-seal');s.bag=discover(s.bag,seal.id,seal,seal.zone);
  for(const id of ['echoSurvey','echoWatch']){
   assert.equal(_module5.acceptQuest(s.bag,id,true,'city'),s.bag);
   s.bag=_module5.acceptQuest(s.bag,id,true,'city2');s.bag=_module5.claimQuest(s.bag,s.progress,id,true,'city2');
   assert.ok(s.bag.quests.claimed.includes(id));
  }
  assert.equal(_module3.trade(s.bag,s.progress,'echoReed','buy',true,1,'city'),s.bag);
  s.bag=_module3.trade(s.bag,s.progress,'echoReed','buy',true,1,'city2');
  for(const id of ['facetTalon','echoLamellar','lensPrism']){
   s.bag=_module7.craft(s.bag,id,_module7.FORGE);assert.ok(s.bag.crafted.includes(id));
   s.bag=_module7.upgradeGear(s.bag,id,_module7.FORGE);assert.equal(s.bag.gearUpgrades[id],1);
  }
  assert.deepEqual(decodeSave(encodeSave(s)),s);
 });
 test('Schema 19 is copied byte-for-byte on the first migrated write',()=>{
  const s=freshSnapshot();const raw=JSON.stringify({schema:19,...s},null,2);
  const map=new Map([[SAVE_KEY,raw]]),port={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  assert.deepEqual(decodeSave(raw),s);assert.ok(writeSave(port,s));
  assert.equal(map.get(SAVE_KEY+'.schema19-backup'),raw);assert.equal(JSON.parse(map.get(SAVE_KEY)).schema,SAVE_SCHEMA);
  assert.ok(writeSave(port,s));assert.equal(map.get(SAVE_KEY+'.schema19-backup'),raw);
 });
}

// V0.5.9: the elite encounter is separate from legacy tower seals and hunts.
{
 const {test}=_module0,assert=_module1.default;
 const {act,createBattle,withTowerTrial,plannedEnemyAction,claimVictory,BEASTS}= _module6;
 const {freshSnapshot,encodeSave,decodeSave}=_module2;
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 const {TOWER_TREASURES,discover,nearestExploration,treasureGold}=await import('../src/game/exploration.ts');
 const {grantHuntLoot,huntReward}=await import('../src/game/loot.ts');
 const {selectInteraction}=await import('../src/game/interaction.ts');
 const trial=TOWER_TRIALS[0];
 function veteran(){
  const state=freshSnapshot('clearing');
  for(const resource of _module4.RESOURCES)state.bag=_module4.gather(state.bag,resource.id,resource);
  for(const id of ['moss','ember','wisp','sentinel','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray']){
   state.progress=claimVictory(state.progress,{...createBattle(id,state.progress),status:'victory',enemyHp:0},0);
   state.bag=_module4.rewardTrophy(state.bag,id);
  }
  state.bag=_module7.craft(state.bag,'claws',_module7.FORGE);
  state.zone='tower5';state.position={x:trial.x,z:trial.z};return state;
 }
 test('V0.5.9 tower caches reconcile with inventory and persist after claiming once',()=>{
  const state=veteran();const expected={};
  for(const cache of TOWER_TREASURES){
   const selected=nearestExploration(cache,cache.zone,state.bag);assert.equal(selected?.id,cache.id);
   state.bag=discover(state.bag,cache.id,cache,cache.zone);
   assert.equal(discover(state.bag,cache.id,cache,cache.zone),state.bag);
   for(const [id,count] of Object.entries(cache.items))expected[id]=(expected[id]??0)+count;
  }
  assert.equal(treasureGold(state.bag),TOWER_TREASURES.reduce((sum,cache)=>sum+cache.gold,0));
  assert.deepEqual(decodeSave(encodeSave(state)),state);
 });
 test('V0.5.9 trial is optional for old seals and only pays once after a real victory',()=>{
  const state=veteran();let b=withTowerTrial(createBattle(trial.enemy,state.progress),trial);
  assert.ok(_module14.sixthFloorUnlocked(state.progress.defeated));assert.equal(_module14.clearedTowerFloors(state.progress.defeated),5);
  assert.equal(selectInteraction(trial,trial.zone,[],[],false,true,state.bag).node.id,trial.id);
  assert.equal(selectInteraction(trial,trial.zone,[],[],false,false,state.bag),null);
  assert.equal(discover(state.bag,trial.id,trial,trial.zone),state.bag);
  assert.equal(grantHuntLoot(state.bag,state.progress,b),state.bag);
  assert.ok(b.enemy.hp>BEASTS.thorn.hp&&b.enemy.hp<BEASTS.aether.hp);
  assert.equal(plannedEnemyAction(b),'skill');
  const phases=[];b.tactics=_module6.freshTactics(b);b.tactics.enemyEnergy=0;b=act({...b,enemyHp:Math.floor(trial.hp*.45)},'attack',p=>phases.push(p));
  assert.ok(phases[0].passives.some(event=>event.includes(trial.passive.name)));
  assert.ok(phases[0].enemyCombat.shield>0);
  assert.equal(plannedEnemyAction({...b,tactics:undefined}),'ward');
  state.battle=withTowerTrial(createBattle(trial.enemy,state.progress),trial);
  assert.deepEqual(decodeSave(encodeSave(state)),state);
  const wrong=structuredClone(state);wrong.battle.enemy.trial='wrong';assert.throws(()=>decodeSave(encodeSave(wrong)));
  const won=finishFixture({...state.battle,enemyHp:1},'attack');assert.equal(won.status,'victory');
  assert.equal(claimVictory(state.progress,won),state.progress);
  assert.deepEqual(huntReward(state.progress,won,state.bag).items,trial.items);
  state.battle=null;state.bag=grantHuntLoot(state.bag,state.progress,won);
  assert.equal(treasureGold(state.bag),trial.gold);assert.equal(grantHuntLoot(state.bag,state.progress,won),state.bag);
  assert.equal(nearestExploration(trial,trial.zone,state.bag),null);assert.deepEqual(decodeSave(encodeSave(state)),state);
 });
}

// ===== alchemy =====
{
const {test} = _module0;
const assert = _module1.default;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY,SAVE_SCHEMA} = _module2;
const {brewPotion,potionCount,trade,goldBalance,usePotion,POTION_HERBS} = _module3;
const {gather,RESOURCES} = _module4;
const {acceptQuest,claimQuest} = _module5;
const roundtrip=s=>decodeSave(encodeSave(s));
function herbs(s){for(const r of RESOURCES.filter(r=>r.kind==='herb'))s.bag=gather(s.bag,r.id,r);return s;}
test('brewing requires alchemy access, enough herbs and no battle',()=>{const s=herbs(freshSnapshot('clearing'));for(const [at,battle] of [[false,false],[true,true]])assert.equal(brewPotion(s.bag,at,battle),s.bag);const empty=freshSnapshot('clearing').bag;assert.equal(brewPotion(empty,true,false),empty);});
test('brew consumes two herbs atomically and produces exactly one potion',()=>{const s=herbs(freshSnapshot('clearing'));const before=s.bag;const next=brewPotion(before,true,false);assert.equal(before.items.herb,4);assert.equal(next.items.herb,4-POTION_HERBS);assert.equal(potionCount(next),1);assert.equal(goldBalance(next,s.progress),30);s.bag=brewPotion(next,true,false);assert.equal(s.bag.items.herb,0);assert.equal(potionCount(s.bag),2);assert.equal(brewPotion(s.bag,true,false),s.bag);assert.deepEqual(roundtrip(s),s);});
test('bought herbs brew into shared potion stock and resale cannot generate gold from purchases',()=>{const s=freshSnapshot('clearing');for(let i=0;i<2;i++)s.bag=trade(s.bag,s.progress,'herb','buy',true);s.bag=brewPotion(s.bag,true,false);s.bag=trade(s.bag,s.progress,'potion','sell',true);assert.equal(goldBalance(s.bag,s.progress),28);assert.equal(potionCount(s.bag),0);assert.deepEqual(roundtrip(s),s);});
test('brewed and bought potions share inventory and healing rules',()=>{const s=herbs(freshSnapshot('clearing'));s.bag=brewPotion(s.bag,true,false);s.bag=trade(s.bag,s.progress,'potion','buy',true);assert.equal(potionCount(s.bag),2);s.health={aqua:1};assert.equal(usePotion(s.bag,s.progress,s.health,'aqua',true).bag,s.bag);Object.assign(s,usePotion(s.bag,s.progress,s.health,'aqua',false));assert.equal(potionCount(s.bag),1);assert.ok(s.health.aqua>1);assert.deepEqual(roundtrip(s),s);});
test('save rejects invented brew counts or inconsistent herb stock',()=>{const s=herbs(freshSnapshot('clearing'));s.bag=brewPotion(s.bag,true,false);for(const n of [-1,0,1.5,2,1000001]){const bad=structuredClone(s);bad.bag.economy.brewed=n;assert.throws(()=>roundtrip(bad));}const bad=structuredClone(s);bad.bag.items.herb=3;assert.throws(()=>roundtrip(bad));});
test('schema 8 quest and economy migrate losslessly with rollback backup',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=acceptQuest(s.bag,'supplies',true);s.bag=claimQuest(s.bag,s.progress,'supplies',true);s.bag=trade(s.bag,s.progress,'potion','buy',true);const raw=JSON.stringify({schema:8,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(writeSave(port,loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.16-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,SAVE_SCHEMA);loaded.bag=brewPotion(loaded.bag,true,false);assert.ok(writeSave(port,loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.16-backup'),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),loaded);});
}

// ===== balance-ai =====
{
const {test} = _module0;
const assert = _module1.default;
const {BEASTS,ENEMIES,XP_REWARDS,MAX_ENERGY,levelProgress,beastLevelProgress,scaledBeast,createBattle,act,switchBeast,freshTactics,plannedEnemyAction,claimVictory: claimVictoryWithRoll,restoreHealth,saveHealth,initialProgress} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {SAVE_KEY,LEGACY_SAVE_KEY,freshSnapshot,loadSave,writeSave,encodeSave,decodeSave} = _module2;
const {emptyBag,gather,RESOURCES,rewardTrophy} = _module4;
const {craft,equip,FORGE} = _module7;
const setup=(id,ally='aqua')=>{let b=createBattle(id,0,ally);b.tactics=freshTactics(b);return b;};
test('rising level costs and consistent progress meter at boundaries',()=>{
 assert.deepEqual(levelProgress(0),{level:1,remaining:0,required:40});
 assert.deepEqual(levelProgress(40),{level:2,remaining:0,required:60});
 assert.deepEqual(levelProgress(99),{level:2,remaining:59,required:60});
 assert.deepEqual(levelProgress(100),{level:3,remaining:0,required:80});
 assert.deepEqual(levelProgress(Object.entries(XP_REWARDS).filter(([id])=>!VALLEY_IDS.includes(id)).reduce((a,[,b])=>a+b,0)),{level:24,remaining:110,required:500});
});
test('captured beasts start at native level; their next level costs reflect it',()=>{
 for(const id of Object.keys(BEASTS)){const native=BEASTS[id].level,seed=(native-1)*40,p={...initialProgress,defeated:['aether'],beastXp:{[id]:seed}};
  assert.equal(scaledBeast(id,p).level,native);assert.deepEqual(beastLevelProgress(id,p),{level:native,remaining:0,required:xpCost(native),cap:50,capped:false});
  p.beastXp[id]+=xpCost(native);assert.equal(scaledBeast(id,p).level,native+1);
 }
});
test('AI considers HP, shield and energy instead of a fixed round script',()=>{
 const b=setup('tide');b.tactics.enemyEnergy=4;assert.equal(plannedEnemyAction(b),'heavy');b.enemyHp=25;b.tactics.enemyEnergy=2;assert.equal(plannedEnemyAction(b),'ward');b.tactics.enemyEnergy=1;assert.equal(plannedEnemyAction(b),'attack');b.tactics.enemy.shield=b.enemy.hp;assert.equal(plannedEnemyAction(b),'attack');
});
test('enemy choice is deterministic, legal and independent of chosen player action',()=>{
 for(const id of Object.keys(ENEMIES))for(let energy=0;energy<=4;energy++){
  const b=setup(id,'aqua');b.tactics.enemyEnergy=energy;
  for(const cds of [{},{skill:1},{heavy:2},{ward:1},{skill:1,heavy:2,ward:1}]){b.tactics.enemyCd=cds;const copy=structuredClone(b),a=plannedEnemyAction(b);assert.equal(plannedEnemyAction(b),a);assert.deepEqual(b,copy);
   const cost=_module6.actionCost(b.enemy,a);assert.ok(cost<=energy);assert.ok(!cds[a]);
  }
 }
 const b=setup('stone');for(const action of ['ward','attack']){const phases=[];act(b,action,p=>phases.push(p));assert.equal(phases.find(p=>p.side==='enemy').action,plannedEnemyAction(b));}
});
test('enemy cooldown and energy remain legal over multiple exchanges',()=>{
 for(const id of Object.keys(ENEMIES)){let b=createBattle(id,100,'basalt');for(let i=0;i<20&&b.status==='active';i++){const t=b.tactics??freshTactics(b),planned=plannedEnemyAction(b),phases=[];const n=act(b,'attack',p=>phases.push(p));const enemy=phases.find(p=>p.side==='enemy');if(enemy&&enemy.action!=='skip')assert.equal(enemy.action,planned);assert.ok(n.tactics.enemyEnergy>=0&&n.tactics.enemyEnergy<=MAX_ENERGY);for(const [k,v] of Object.entries(n.tactics.enemyCd))assert.ok(v>=1&&v<=_module6.innateCooldown(b.enemy,k));b=n;}}
});
test('enemy encounter stats are fixed independently of player XP',()=>{
 for(const id of Object.keys(ENEMIES))assert.deepEqual(createBattle(id,0).enemy,createBattle(id,1790).enemy);
});
test('new campaign uses isolated save key; reset does not touch old campaign',()=>{
 const legacy='{"schema":13,"sentinel":"old campaign"}',m=new Map([[LEGACY_SAVE_KEY,legacy]]),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 assert.notEqual(SAVE_KEY,LEGACY_SAVE_KEY);assert.equal(loadSave(storage).status,'new');const s=freshSnapshot();assert.deepEqual(loadSave(storage).snapshot,s);assert.ok(writeSave(storage,s));assert.equal(m.get(LEGACY_SAVE_KEY),legacy);assert.equal(loadSave(storage).status,'loaded');assert.ok(writeSave(storage,freshSnapshot()));assert.equal(m.get(LEGACY_SAVE_KEY),legacy);
});
test('fresh campaign can clear all 26 encounters with legal gear and fixed levels',()=>{
 let p=initialProgress,h={},bag=emptyBag();for(const r of RESOURCES)bag=gather(bag,r.id,r);
 const order=['moss','ember','spark','stone','gale','wisp','sentinel','fern','moon','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray','tide','phoenix','quartz','harpy','scarab','leviathan','eclipse','iron','aether'];
 for(const id of order){let team=p.cards.slice().sort((a,b)=>scaledBeast(b,p).level-scaledBeast(a,p).level||BEASTS[b].level-BEASTS[a].level).slice(0,3);if(p.cards.length<=3)team=p.cards;h=restoreHealth(p.cards,p,h);let b=createBattle(id,p,team,h,bag.equipment);
  for(let i=0;i<80&&b.status==='active';i++){if(!b.allyHp){const next=b.team.find(f=>f.hp>0);if(!next)break;b=switchBeast(b,next.id);continue;}
   const score=n=>(n.status==='victory'?10000:0)+(b.enemyHp-n.enemyHp)*1.5+(n.allyHp-b.allyHp)*.6+(n.energy-b.energy)*2;
   b=['attack','skill','heavy','ward','weapon','guard'].map(a=>act(b,a)).filter(n=>n!==b).sort((a,c)=>score(c)-score(a))[0];
  }
  assert.equal(b.status,'victory',id);p=claimVictory(p,b);h=saveHealth(h,b);bag=rewardTrophy(bag,id);
  if(id==='ember')for(const g of ['claws','armor','crystal','charm']){bag=craft(bag,g,FORGE);assert.ok(bag.crafted.includes(g));bag=equip(bag,'aqua',g,p.cards);}
 }
 assert.equal(p.cards.length,27);assert.equal(levelProgress(p.xp).level,24);
 const s={...freshSnapshot(),progress:p,health:h,cleared:[...p.defeated],bag,team:['aqua']};assert.deepEqual(decodeSave(encodeSave(s)),s);
});
}

// ===== battle-ui-regression =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
// Structural guard for the JSX regression reported in V0.0.22.
// These tests do not mount React; the browser smoke test is separate.
const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
const css=styleSource();
const fighter=app.slice(app.indexOf('function Fighter('),app.indexOf('function Map('));
test('fighter motion and FX siblings use separate React key namespaces',()=>{
 assert.match(fighter,/<div key=\{`motion:\$\{phaseKey\}`} className=\{`motion-art/);
 assert.match(fighter,/<FighterFx key=\{`fx:\$\{phaseKey\}`} /);
 assert.doesNotMatch(fighter,/key=\{phaseKey\}/);
 assert.equal((fighter.match(/<BeastArt\b/g)||[]).length,1);
});
test('phase identity separates serial, index and idle; both fighters use it',()=>{
 assert.match(app,/const phaseKey=playback\?`\$\{playback\.serial\}:\$\{playback\.index\}`:'idle'/);
 assert.equal((app.match(/phaseKey=\{phaseKey\}/g)||[]).length,2);
 assert.match(app,/<PhaseBanner key=\{`banner:\$\{phaseKey\}`} /);
});
test('final animation retains disabled skill dock before result is shown',()=>{
 assert.match(app,/\{\(animating\|\|battle\.status==='active'\)\?<>[\s\S]*?<div className="actions"/);
 const dock=app.slice(app.indexOf('<div className="actions">'),app.indexOf('</div></>:<div className="result'));
 assert.equal((dock.match(/<SkillAction\b/g)||[]).length,4); // mapped button supplies two skills; five actual actions
 const disabled=[...dock.matchAll(/disabled=\{([^}]+)\}/g)];
 assert.equal(disabled.length,4);
 assert.ok(disabled.every(m=>m[1].includes('animating')));
 assert.match(app,/className="primary" disabled=\{animating\} onClick=\{leaveBattle\}/);
});
test('effect overlay stays outside sprite grid flow; log stays compact',()=>{
 assert.match(css,/\.battle-screen \.fighter-fx\{position:absolute;inset:0;pointer-events:none;\}/);
 assert.match(css,/\.battle-screen \.motion-art\{grid-area:1\/1;min-width:0;\}/);
 assert.match(css,/\.battle-screen \.log div\[role='log'\]\{align-content:start;\}/);
});
}

// ===== bestiary =====
{
const test = _module0.default;
const assert = _module1.default;
const {BESTIARY_IDS,bestiaryEntry,filterBestiary,habitat} = _module9;
const {BEASTS,initialProgress,createBattle,claimVictory} = _module6;
const {grantHuntLoot,LOOT_RULES} = _module10;
const {captureChance,scheduleRespawn} = _module11;
const {freshSnapshot,decodeSave,encodeSave} = _module2;
const all={query:'',state:'all',element:'all',rarity:'all'};
test('bestiary covers each species exactly once and derives habitats from encounters',()=>{assert.equal(BESTIARY_IDS.length,43);assert.deepEqual([...BESTIARY_IDS].sort(),Object.keys(BEASTS).sort());assert.match(habitat('aqua'),/Стартовый/);assert.match(habitat('moss'),/Поляна/);assert.match(habitat('moon'),/лес/);assert.match(habitat('aether'),/этаж 10/);});
test('unknown entries cannot be found by name, element or rarity',()=>{assert.equal(filterBestiary(initialProgress,all).length,43);assert.deepEqual(filterBestiary(initialProgress,{...all,state:'known'}),['aqua']);assert.equal(filterBestiary(initialProgress,{...all,state:'unknown'}).length,42);assert.deepEqual(filterBestiary(initialProgress,{...all,query:'Аэрион'}),[]);assert.deepEqual(filterBestiary(initialProgress,{...all,rarity:'Мифический'}),[]);assert.deepEqual(filterBestiary(initialProgress,{...all,element:'fire'}),[]);});
test('winning without a card discovers a species and supports missing-card filter',()=>{const p=claimVictory(initialProgress,{...createBattle('moss',initialProgress),status:'victory',enemyHp:0,captureRoll:.99});const e=bestiaryEntry('moss',p);assert.equal(e.known,true);assert.equal(e.owned,false);assert.deepEqual(filterBestiary(p,{...all,state:'missing'}),['moss']);assert.deepEqual(filterBestiary(p,{...all,query:'  МОХОВОЙ  '}),['moss']);assert.deepEqual(filterBestiary(p,{...all,state:'owned'}),['aqua']);});
test('historical first win added only if not included in ledger',()=>{const p={...initialProgress,defeated:['moss']};for(const [record,expected,historical] of [[undefined,1,true],[{wins:3,repeats:3,drops:1},4,true],[{wins:3,repeats:2,drops:1},3,false]]){const e=bestiaryEntry('moss',p,record?{moss:record}:{});assert.equal(e.wins,expected);assert.equal(e.historical,historical);}assert.equal(bestiaryEntry('aqua',p).cardChance,null);});
test('loot and card chances and timers use actual engine rules for every encounter',()=>{for(const id of BESTIARY_IDS.slice(1)){const b=BEASTS[id],e=bestiaryEntry(id,initialProgress,{},scheduleRespawn({},id,b.rarity,1000),2000);assert.equal(e.cardChance,captureChance(b.rarity));assert.deepEqual(e.loot,LOOT_RULES[id]);assert.equal(e.remaining,e.respawn-1);assert.equal(e.firstGuaranteed,['moss','ember'].includes(id));}});
test('bestiary uses persisted ledger and does not change saves or invent duplicate wins',()=>{const s=freshSnapshot('clearing');for(const roll of [.99,0]){const b={...createBattle('moss',s.progress),status:'victory',enemyHp:0,captureRoll:roll,lootRoll:0};s.bag=grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);s.cleared=[...s.progress.defeated];}const copy=decodeSave(encodeSave(s)),raw=encodeSave(copy),e=bestiaryEntry('moss',copy.progress,copy.bag.hunts);assert.equal(e.wins,2);assert.equal(e.recordedWins,2);assert.equal(e.owned,true);assert.equal(e.drops,1);assert.equal(encodeSave(copy),raw);assert.deepEqual(copy,s);});
}

// ===== card-presentation =====
{
const test = _module0.default;
const assert = _module1.default;
const {readFileSync} = _module8;
const {BEASTS,ENEMIES,MOVES,PASSIVES,initialProgress,scaledBeast,createBattle,claimVictory,SKILL_COST,SKILL_COOLDOWN,EXTRA_RULES} = _module6;
const {withGear,weaponSkill} = _module7;
const {rarityColor} = _module12;
const {captureChance} = _module11;
const {cardPresentation,pendingCard,rewardCardPresentation} = _module13;
const {freshSnapshot,encodeSave,decodeSave} = _module2;
const win=(id,p=initialProgress,roll=0)=>({...createBattle(id,p),status:'victory',enemyHp:0,captureRoll:roll});
test('all 27 cards share actual scaled stats, color, three skills and passive',()=>{
 for(const id of Object.keys(BEASTS)){
  const p={...initialProgress,cards:[id],beastXp:{[id]:(BEASTS[id].level-1)*40+350}},model=cardPresentation(id,p);
  assert.deepEqual(model.beast,scaledBeast(id,p));assert.equal(model.color,rarityColor(BEASTS[id].rarity));assert.equal(model.passive.name,PASSIVES[id].name);assert.equal(model.skills.length,3);assert.equal(model.weapon,null);
  for(const s of model.skills){assert.equal(s.name,MOVES[id][s.key].name);assert.ok(s.summary.length);assert.equal(s.cost,_module6.actionCost(model.beast,s.key));assert.equal(s.cd,_module6.innateCooldown(model.beast,s.key));}
 }
});
test('card equipment and levels dynamically change stats and damage text',()=>{
 const p={...initialProgress,beastXp:{aqua:0}},gear={weapon:'runeblade',armor:'runeguard',crystal:'starcore',accessory:'oathring'},base=cardPresentation('aqua',p),next=cardPresentation('aqua',p,gear);
 assert.deepEqual(next.beast,withGear(scaledBeast('aqua',p),gear));assert.ok(next.beast.attack>base.beast.attack);assert.ok(next.beast.defense>base.beast.defense);assert.notEqual(next.skills[0].summary,base.skills[0].summary);assert.equal(next.weapon.name,weaponSkill(gear).name);assert.match(next.weapon.details,/Базовый урон: \d+/);
 const leveled=cardPresentation('aqua',{...p,beastXp:{aqua:300}},gear);assert.ok(leveled.beast.hp>next.beast.hp);assert.ok(leveled.beast.attack>next.beast.attack);
});
test('reveal is shown only for new successful capture after animation',()=>{
 for(const id of Object.keys(ENEMIES)){
  const b=win(id);assert.equal(pendingCard(initialProgress,b,false),id);assert.equal(pendingCard(initialProgress,b,true),null);assert.equal(pendingCard(initialProgress,{...b,status:'active'},false),null);assert.equal(pendingCard(initialProgress,{...b,status:'defeat'},false),null);assert.equal(pendingCard(initialProgress,{...b,captureRoll:captureChance(BEASTS[id].rarity)},false),null);assert.equal(pendingCard(claimVictory(initialProgress,b),b,false),null);
 }
 assert.equal(pendingCard(initialProgress,null,false),null);
});
test('reward preview equals actual new card after claim, without side effects or extra roll',()=>{
 for(const id of Object.keys(ENEMIES)){
  const p=structuredClone(initialProgress),before=structuredClone(p),b=win(id,p),model=rewardCardPresentation(p,b);assert.deepEqual(p,before);const claimed=claimVictory(p,b);assert.deepEqual(model,cardPresentation(id,claimed));assert.equal(claimed.cards.filter(x=>x===id).length,1);assert.equal(rewardCardPresentation(claimed,b),null);
 }
});
test('unclaimed saved victory resumes same card, claimed victory does not reveal twice',()=>{
 const s=freshSnapshot('clearing');s.battle=win('moss',s.progress,.1);const restored=decodeSave(encodeSave(s));assert.equal(pendingCard(restored.progress,restored.battle,false),'moss');assert.deepEqual(rewardCardPresentation(restored.progress,restored.battle),rewardCardPresentation(s.progress,s.battle));const p=claimVictory(restored.progress,restored.battle);assert.equal(pendingCard(p,restored.battle,false),null);
});
test('collection uses shared card, reveal uses normal claim flow and reduced motion',()=>{
 const src=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');const card=src('components/BeastCard.tsx'),reveal=src('components/CardReveal.tsx'),app=src('App.tsx'),css=styleSource();assert.match(card,/beast\.attack/);assert.match(card,/beast\.defense/);assert.match(card,/beast\.hp/);assert.match(src('components/Collection.tsx'),/<BeastCard/);assert.match(reveal,/<BeastCard/);assert.match(reveal,/\.showModal\(\)/);assert.match(app,/pendingCard\(progress,battle,animating\).*onContinue=\{leaveBattle\}/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(src('components/SkillHint.tsx'),/closest\('dialog'\)\?\?document\.body/);
});
}

// ===== city =====
{
const {test} = _module0;
const assert = _module1.default;
const {CITY_GATE,CITY_EXIT,CITY_START,CITY_NPCS,START,TOWER_GATE,TOWER_EXIT,travelDestination,freePoint,gateFor,encountersFor,nearestCityNpc,followCompanion,companionTarget,movePlayer} = _module14;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {createBattle,act,claimVictory: claimVictoryWithRoll,restoreHealth,scaledBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
test('south road is accessible without tower unlock and returns through north city gate',()=>{const dest=travelDestination(CITY_GATE,'clearing',false);assert.deepEqual(dest,{zone:'city',position:CITY_START});assert.ok(freePoint(dest.position,'city'));const back=travelDestination(CITY_EXIT,'city',false);assert.equal(back.zone,'clearing');assert.ok(freePoint(back.position,'clearing'));assert.equal(gateFor(back.position,'clearing'),'city');assert.equal(travelDestination(START,'clearing',true),null);});
test('tower gate still requires unlock and has same return location',()=>{assert.equal(travelDestination(TOWER_GATE,'clearing',false),null);assert.equal(travelDestination(TOWER_GATE,'clearing',true).zone,'tower');assert.deepEqual(travelDestination(TOWER_EXIT,'tower',true),{zone:'clearing',position:TOWER_GATE});});
test('city is safe, NPCs are reachable, buildings have collision',()=>{assert.deepEqual(encountersFor('city'),[]);for(const n of CITY_NPCS){assert.equal(nearestCityNpc(n).id,n.id);assert.ok(freePoint(n,'city'));assert.equal(freePoint({x:n.bx,z:n.bz},'city'),false);}assert.equal(nearestCityNpc(CITY_START),null);const shop=CITY_NPCS.find(n=>n.id==='merchant');let p={x:shop.x,z:shop.z};for(let i=0;i<80;i++){p=movePlayer(p,-1,0,.05,5,'city');assert.ok(freePoint(p,'city'));}assert.ok(p.x>shop.bx);assert.ok(Math.hypot(p.x-shop.bx,p.z-shop.bz)>=4.42-1e-8);});
test('companion can follow in city without entering buildings',()=>{let p=companionTarget(CITY_START,'city');let h={x:0,z:-5};for(let i=0;i<120;i++)p=followCompanion(p,h,.05,'city');assert.ok(freePoint(p,'city'));assert.ok(Math.hypot(p.x-h.x,p.z-h.z)<2.5);});
test('city position survives save, invalid coordinates recover to city spawn, battles rejected in city',()=>{const s=freshSnapshot('clearing');s.zone='city';s.position={x:2,z:5};assert.deepEqual(decodeSave(encodeSave(s)),s);s.position={x:100,z:100};assert.deepEqual(decodeSave(encodeSave(s)).position,CITY_START);s.battle=createBattle('moss');assert.throws(()=>decodeSave(encodeSave(s)));});
test('schema 3 preserves individual progression and current battle with a rollback backup',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('ember',s.progress,s.team,s.health),'skill');const raw=JSON.stringify({schema:3,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.10-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);});
test('tavern restores HP without changing progression',()=>{const s=freshSnapshot('clearing');s.health={aqua:1};const h=restoreHealth(s.progress.cards,s.progress,s.health);assert.equal(h.aqua,scaledBeast('aqua',s.progress).hp);assert.equal(s.progress.xp,0);});
}

// ===== city2 =====
{
const {test} = _module0;
const assert = _module1.default;
const {CITY2_NPCS,CITY2_START,CITY_EXIT,FOREST_CITY_GATE,FOREST_CITY_RETURN,FOREST_EXIT,cityNpcs,gateFor,travelDestination,freePoint,nearestCityNpc,encountersFor,companionTarget,followCompanion} = _module14;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {createBattle,act,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {craft,equip,FORGE,RECIPES} = _module7;
const {rewardTrophy} = _module4;
const {trade,brewPotion,goldBalance} = _module3;
test('east forest road leads to second city without gating and return is safe',()=>{for(const [p,z,target,spawn] of [[FOREST_CITY_GATE,'forest','city2',CITY2_START],[CITY_EXIT,'city2','forest',FOREST_CITY_RETURN]]){assert.deepEqual(travelDestination(p,z,false),{zone:target,position:spawn});assert.ok(freePoint(spawn,target));assert.equal(gateFor(spawn,target),null);}assert.equal(gateFor(FOREST_EXIT,'forest'),'clearing');});
test('second city services reachable, local to zone, buildings solid and no enemies',()=>{assert.equal(encountersFor('city2').length,0);assert.equal(nearestCityNpc(CITY2_START,'city2'),null);assert.equal(cityNpcs('forest').length,0);for(const n of CITY2_NPCS){assert.equal(nearestCityNpc(n,'city2'),n);assert.ok(freePoint(n,'city2'));assert.equal(freePoint({x:n.bx,z:n.bz},'city2'),false);assert.notEqual(nearestCityNpc(n,'city')?.name,n.name);}});
test('companion follows within second city',()=>{const hero={x:5,z:0};let p=companionTarget(CITY2_START,'city2');for(let i=0;i<100;i++)p=followCompanion(p,hero,.05,'city2');assert.ok(freePoint(p,'city2'));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2.5);});
test('second city save roundtrips and invalid position recovers',()=>{const s=freshSnapshot('clearing');s.zone='city2';s.position={x:1,z:2};assert.deepEqual(decodeSave(encodeSave(s)),s);s.position={x:99,z:99};assert.deepEqual(decodeSave(encodeSave(s)).position,CITY2_START);});
test('second city rejects battle saves and old schema cannot contain second city',()=>{const s=freshSnapshot('clearing');s.zone='city2';s.position=CITY2_START;assert.throws(()=>decodeSave(JSON.stringify({schema:10,...s})));s.battle=createBattle('moss');assert.throws(()=>decodeSave(encodeSave(s)));});
test('schema 10 with expanded gear, potions and progress migrates with original backup',()=>{const s=freshSnapshot('clearing');for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}for(const [id,count] of Object.entries(RECIPES.hammer.cost))for(let i=0;i<count;i++)s.bag=trade(s.bag,s.progress,id,'buy',true);s.bag=craft(s.bag,'hammer',FORGE);s.bag.equipment={aqua:{weapon:'hammer'}};for(let i=0;i<2;i++)s.bag=trade(s.bag,s.progress,'herb','buy',true);s.bag=brewPotion(s.bag,true,false);const raw=JSON.stringify({schema:10,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,{...s,bag:{...s.bag,equipment:{}}});const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.18-backup'),raw);loaded.zone='city2';loaded.position=CITY2_START;assert.equal(goldBalance(decodeSave(encodeSave(loaded)).bag,loaded.progress),goldBalance(s.bag,s.progress));});
}

// ===== collection-tower78 =====
{
const {test} = _module0;
const assert = _module1.default;
const {filterCollection,changeCollectionGear,removeCollectionGear} = _module15;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {BEASTS,createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll,scaledBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE,wearer,weaponSkill} = _module7;
const {TOWER7_ENCOUNTERS,TOWER8_ENCOUNTERS,TOWER_ASCENT,TOWER_EXIT,TOWER2_START,TOWER_RETURN,seventhFloorUnlocked,eighthFloorUnlocked,travelDestination,freePoint,gateFor,obstaclesFor,nearestEncounter} = _module14;
const f={element:'all',rarity:'all',teamOnly:false,query:'',sort:'collection'};
const ready=()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray','tide','phoenix'])win(s,id);s.bag=craft(s.bag,'claws',FORGE);return s;};
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
test('collection filters combine without mutation and sorting by level/name works',()=>{const p={...freshSnapshot().progress,cards:['aqua','moss','ember','basalt','tide']};const before=[...p.cards];assert.deepEqual(filterCollection(p,['aqua','tide'],{...f,element:'water',teamOnly:true}),['aqua','tide']);assert.deepEqual(filterCollection(p,[],{...f,rarity:'Легендарный',query:' ДРАКОН '}),['basalt']);assert.deepEqual(filterCollection(p,[],{...f,sort:'level'}).slice(0,2),['tide','basalt']);assert.deepEqual(filterCollection(p,[],{...f,query:'нет такого'}),[]);assert.deepEqual(p.cards,before);});
test('collection can equip anywhere outside battle and transfer only explicitly, no duplicate items',()=>{const s=ready();let b=changeCollectionGear(s.bag,s.progress.cards,'aqua','claws',false);assert.equal(wearer(b.equipment,'claws'),'aqua');assert.equal(changeCollectionGear(b,s.progress.cards,'moss','claws',false),b);assert.equal(changeCollectionGear(b,s.progress.cards,'moss','claws',true,true),b);assert.equal(changeCollectionGear(b,s.progress.cards,'quartz','claws',false,true),b);const moved=changeCollectionGear(b,s.progress.cards,'moss','claws',false,true);assert.equal(wearer(moved.equipment,'claws'),'moss');assert.equal(moved.equipment.aqua.weapon,undefined);assert.ok(weaponSkill(moved.equipment.moss));assert.equal(removeCollectionGear(moved,s.progress.cards,'moss','weapon',true),moved);s.bag=removeCollectionGear(moved,s.progress.cards,'moss','weapon',false);assert.equal(wearer(s.bag.equipment,'claws'),undefined);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('floors seven/eight require permanent clears; safe two-way transitions and encounters',()=>{const s=ready();assert.ok(seventhFloorUnlocked(s.progress.defeated));assert.ok(!eighthFloorUnlocked(s.progress.defeated));assert.equal(travelDestination(TOWER_ASCENT,'tower6',true,true,true,true,true,true,false),null);for(const [a,b,es] of [['tower6','tower7',TOWER7_ENCOUNTERS],['tower7','tower8',TOWER8_ENCOUNTERS]]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}for(const e of es){assert.ok(freePoint(e,b));assert.equal(nearestEncounter(e,[],b).id,e.id);win(s,e.id);}s.zone=b;s.position={...TOWER2_START};assert.deepEqual(decodeSave(encodeSave(s)),s);}assert.ok(eighthFloorUnlocked(s.progress.defeated));assert.equal(gateFor(TOWER_ASCENT,'tower8'),'tower9');assert.equal(travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,false),null);});
test('V0.0.27 save backed up before new floors, exact restore and new cards persist',()=>{const s=ready();s.zone='tower6';s.position={...TOWER2_START};const raw=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const e of TOWER7_ENCOUNTERS)win(s,e.id);s.zone='tower8';assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.27-backup'),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.27-backup'),raw);const invalid=freshSnapshot();invalid.zone='tower8';assert.throws(()=>decodeSave(encodeSave(invalid)));});
const setup=(id,hp)=>{const b=createBattle('stone',0,id,hp===undefined?{}:{[id]:hp});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;return b;};
test('quartz charges resonance on received hits and consumes it on attacking innate skill',()=>{let b=setup('quartz');b.tactics.allies.quartz.count=2;let n=act(b,'attack');assert.equal(n.tactics.allies.quartz.ready,true);assert.equal(n.tactics.allies.quartz.shield,0);n=act(n,'skill');assert.ok(n.log.some(x=>x.includes('Кварцевый отзвук')));assert.equal(n.tactics.allies.quartz.ready,false);assert.equal(n.tactics.allies.quartz.shield,0);});
test('harpy bonus hit against already bleeding enemy',()=>{const b=setup('harpy');b.tactics.enemy.bleed=2;const n=act(b,'attack');assert.ok(n.log.some(x=>x.includes('Запах крови')));});
test('scarab recovers energy once when hit at zero',()=>{const b=setup('scarab');b.energy=2;b.team[0].energy=2;b.enemyHp=b.enemy.hp=1000;const n=act(b,'skill');assert.ok(n.log.some(x=>x.includes('Аварийный заряд')));assert.equal(n.energy,1);assert.ok(n.tactics.allies.scarab.used);});
test('leviathan heals once on ward below half HP',()=>{const b=setup('leviathan',100);const n=act(b,'ward');assert.ok(n.log.some(x=>x.includes('Глубинное дыхание')));assert.ok(n.allyHp>100);assert.ok(n.tactics.allies.leviathan.used);});
}

// ===== combat-v2 =====
{
const {test} = _module0;
const assert = _module1.default;
const {createBattle,act,switchBeast,freshTactics,plannedEnemyAction,BEASTS,PASSIVES,MOVES,damage} = _module6;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const setup=(id,enemy='basalt',xp=0,hp)=>{const b=createBattle(enemy,xp,id,hp===undefined?{}:{[id]:hp});return {...b,tactics:freshTactics(b)};};
const state=b=>b.tactics.allies[b.activeId];
const log=(b,name)=>assert.ok(b.log.some(x=>x.includes(name)),name);
test('all beasts have distinct names, three innate moves, one event-based passive',()=>{assert.equal(Object.keys(MOVES).length,43);assert.equal(new Set(Object.values(PASSIVES).map(p=>p.name)).size,43);assert.equal(new Set(Object.values(MOVES).flatMap(m=>Object.values(m).map(x=>x.name))).size,129);for(const id of Object.keys(BEASTS))assert.deepEqual(Object.keys(MOVES[id]),['skill','heavy','ward']);});
test('aqua third innate move heals, does not heal on weapon or ordinary attack',()=>{let b=setup('aqua','stone',0,40);state(b).count=2;const n=act(b,'skill');assert.equal(state(n).count,0);log(n,'Живой источник');log(n,'+7 HP');assert.equal(state(act(b,'attack')).count,2);assert.equal(state(b).count,2);});
test('moss ward sets regen, heals at the start of next own turn',()=>{let b=setup('moss','moss',0,25);b=act(b,'ward');assert.equal(state(b).regen,2);b=act(b,'attack');assert.equal(state(b).regen,1);log(b,'+2 HP');});
test('ember low HP boosts exactly one direct attack',()=>{const b=setup('ember','stone',0,20);const n=act(b,'attack');assert.equal(n.enemyHp,b.enemyHp-Math.round(damage(b.ally,b.enemy)*1.4));assert.equal(state(n).used,true);log(n,'Последняя искра');});
test('wisp three distinct moves release a rune blast; repeating one does not',()=>{let b=setup('wisp');state(b).mask=3;let n=act(b,'ward');assert.equal(state(n).mask,0);log(n,'Рунная цепь');n=act(b,'skill');assert.equal(state(n).mask,3);});
test('sentinel reflects absorbed damage, never recursively triggers reflect',()=>{let b=setup('sentinel','stone');b.enemy={...b.enemy,speed:1};const n=act(b,'ward');assert.ok(state(n).shield<Math.round(b.ally.hp*.25));assert.ok(n.enemyHp<b.enemyHp);log(n,'Преломление');});
test('spark overload consumes third charge; striking enemy shield gives an additional charge',()=>{let b=setup('spark','stone');state(b).charge=2;let n=act(b,'skill');assert.equal(state(n).charge,0);log(n,'Перегрузка');b=setup('spark','stone');b.tactics.enemy.shield=50;n=act(b,'ward');assert.equal(state(n).charge,2);assert.equal(state(n).shield,0);assert.equal(state(n).haste,2);});
test('stone threshold rage is single-use',()=>{let b=setup('stone','basalt',0,62);b.tactics.enemyEnergy=0;let n=act(b,'attack');assert.equal(state(n).used,true);assert.equal(state(n).shield,0);assert.equal(state(n).rage,30);log(n,'Каменное ядро');let q=act(n,'attack');assert.equal(q.log.filter(l=>l.includes('Каменное ядро')).length,1);assert.equal(state(q).rage,undefined);});
test('gale voluntary switch consumes a round and grants incoming energy once',()=>{let b=createBattle('stone',0,['gale','aqua']);b.team[1].energy=2;b=switchBeast(b,'aqua');assert.equal(b.turn,2);assert.ok(b.allyHp<84);assert.equal(b.energy,3);assert.equal(b.tactics.allies.gale.used,true);b=switchBeast(b,'gale');const n=switchBeast(b,'aqua');assert.equal(n.turn,b.turn+1);assert.equal(n.energy,3);});
test('fern reacts to direct contact after ward, applying weakness',()=>{const b=setup('fern','stone');b.enemy={...b.enemy,speed:1};const n=act(b,'ward');assert.equal(n.tactics.enemy.weak,1);assert.equal(state(n).ready,false);log(n,'Живые корни');});
test('moon heals only on actual direct HP damage below threshold',()=>{let b=setup('moon','stone',0,50);let n=act(b,'attack');log(n,'Лунный резонанс');b=setup('moon','stone',0,50);b.tactics.enemy.shield=125;n=act(b,'attack');assert.ok(!n.log.some(x=>x.includes('Лунный резонанс')));});
test('obsidian counter is armed by ward, not an ordinary attack',()=>{const b=setup('obsidian','stone');b.enemy={...b.enemy,speed:1};const n=act(b,'ward');log(n,'Чёрное зеркало');assert.ok(n.enemyHp<b.enemyHp);assert.equal(act(b,'attack').log.some(x=>x.includes('Чёрное зеркало')),false);});
test('storm third innate hit drains only unreserved enemy energy',()=>{const b=setup('storm','moss');state(b).count=2;b.tactics.enemyEnergy=2;const phases=[];const n=act(b,'skill',p=>phases.push(p));assert.equal(phases.find(p=>p.side==='ally').skillEvents.drained,2);assert.equal(state(n).count,0);log(n,'Разряд нервов');});
test('frost skips an enemy action; immunity prevents repeated freezing',()=>{let b=setup('frost','basalt');state(b).count=1;let n=act(b,'skill');assert.equal(n.allyHp,b.allyHp);assert.equal(n.tactics.enemy.freeze,0);assert.equal(n.tactics.enemy.freezeLock,2);log(n,'пропускает действие');state(n).count=1;n.team[0].energy=4;n.energy=4;const next=act(n,'heavy');assert.ok(next.allyHp<n.allyHp);assert.equal(next.tactics.enemy.freezeLock,1);});
test('glacier haste on switch only once; forced replacement cannot grant haste',()=>{let b=createBattle('stone',0,['glacier','aqua']);let n=switchBeast(b,'aqua');assert.equal(n.tactics.allies.glacier.used,true);assert.equal(n.tactics.allies.aqua.haste,2);log(n,'Северное крыло');b=createBattle('stone',0,['glacier','aqua'],{glacier:1});n=act(b,'attack');assert.equal(n.allyHp,0);n=switchBeast(n,'aqua');assert.equal(n.tactics.allies.aqua.shield,0);});
test('cinder retaliation burns attacker without needing a shield',()=>{const b=setup('cinder','stone');b.tactics.enemyEnergy=0;const n=act(b,'attack');assert.equal(n.tactics.enemy.burn,2);assert.equal(state(n).shield,0);log(n,'Расплавленная кровь');});
test('basalt survives lethal once, second lethal defeats; enemy also survives first hit',()=>{let b=setup('basalt','stone',0,1);b.enemy.attack=100;b.tactics.enemyEnergy=0;let n=act(b,'attack');assert.equal(n.allyHp,1);assert.equal(state(n).used,true);n=act(n,'attack');assert.equal(n.status,'defeat');b=setup('aqua','basalt');b.enemyHp=1;n=finishFixture(b,'attack');assert.equal(n.enemyHp,1);assert.equal(n.tactics.enemy.used,true);});
test('burn and bleed tick only own turn, bypass shield; reserve timers expire without HP changes',()=>{let b=createBattle('stone',0,['aqua','moss']);b.tactics=freshTactics(b);state(b).burn=2;state(b).bleed=2;state(b).shield=84;const n=act(b,'attack');assert.equal(n.allyHp,77);assert.equal(state(n).burn,1);assert.equal(state(n).bleed,1);const sw=switchBeast(b,'moss');assert.equal(sw.tactics.allies.aqua.burn,1);assert.equal(sw.team[0].hp,84);});
test('frozen ally skips without spending energy or starting cooldown',()=>{let b=fullEnergy(setup('aqua','stone'));state(b).freeze=1;state(b).freezeLock=3;const n=act(b,'heavy');assert.equal(n.energy,4);assert.equal(n.team[0].extraCooldowns,undefined);assert.equal(state(n).freeze,0);});
test('enemy intent uses available energy without universal guard and specialized guard expires at round end',()=>{let b=setup('aqua','moss');b.turn=4;b.enemyHp=25;b.tactics.enemyEnergy=2;assert.equal(plannedEnemyAction(b),'ward');let n=act(b,'attack');assert.equal(n.tactics.enemy.guarded,false);assert.ok(n.log.some(l=>l.includes('Лиственный покров')));b=setup('aqua','stone');const p=act(b,'ward');assert.equal(p.tactics.allies.aqua.guarded,false);});
test('schema 13 saves effects and enemy resource, rejects malformed counters and backs up v20',()=>{const s=freshSnapshot('clearing');s.battle=act(fullEnergy(createBattle('stone')),'heavy');assert.deepEqual(decodeSave(encodeSave(s)),s);const bad=structuredClone(s);bad.battle.tactics.allies.aqua.charge=99;assert.throws(()=>decodeSave(encodeSave(bad)));const old=structuredClone(s);delete old.battle.tactics;const raw=JSON.stringify({schema:12,...old});assert.deepEqual(decodeSave(raw),old);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(SAVE_KEY+'.v0.0.20-backup'),raw);});
}

// ===== economy =====
{
const {test} = _module0;
const assert = _module1.default;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY,SAVE_SCHEMA} = _module2;
const {goldBalance,goldReward,trade,potionCount,usePotion,START_GOLD,POTION_PRICE} = _module3;
const {createBattle,act,claimVictory: claimVictoryWithRoll,scaledBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
const roundtrip=s=>decodeSave(encodeSave(s));
test('gold starts at 30 and first victories award gold exactly once',()=>{const s=freshSnapshot('clearing');assert.equal(goldBalance(s.bag,s.progress),START_GOLD);const win=finishFixture({...createBattle('moss'),enemyHp:1},'attack');s.progress=claimVictory(s.progress,win);s.bag=rewardTrophy(s.bag,'moss');assert.equal(goldBalance(s.bag,s.progress),START_GOLD+goldReward('moss'));assert.equal(claimVictory(s.progress,win),s.progress);assert.deepEqual(roundtrip(s),s);});
test('trade is limited to merchant, positive balance and available stock',()=>{const s=freshSnapshot('clearing'),b=s.bag;assert.equal(trade(b,s.progress,'wood','buy',false),b);assert.equal(trade(b,s.progress,'ore','sell',true),b);assert.equal(trade(b,s.progress,'mossEssence','buy',true),b);for(let i=0;i<3;i++)s.bag=trade(s.bag,s.progress,'ore','buy',true);assert.equal(goldBalance(s.bag,s.progress),0);assert.equal(s.bag.items.ore,3);assert.equal(trade(s.bag,s.progress,'wood','buy',true),s.bag);});
test('purchases and sales reconcile and cannot make gold by buy/sell loops',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.equal(goldBalance(s.bag,s.progress),24);s.bag=trade(s.bag,s.progress,'wood','sell',true);assert.equal(goldBalance(s.bag,s.progress),27);assert.equal(s.bag.items.wood,0);assert.deepEqual(roundtrip(s),s);});
test('bought materials can be crafted, sold materials cannot be reused',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'wood','buy',true);s.bag=trade(s.bag,s.progress,'wood','buy',true);s.bag=trade(s.bag,s.progress,'ore','buy',true);s.bag=craft(s.bag,'claws',FORGE);assert.deepEqual(s.bag.crafted,['claws']);assert.equal(goldBalance(s.bag,s.progress),8);assert.deepEqual(roundtrip(s),s);assert.equal(trade(s.bag,s.progress,'wood','sell',true),s.bag);});
test('potion restores 40 percent max HP rounded up, consumes one and persists',()=>{const s=freshSnapshot('clearing');s.health={aqua:1};s.bag=trade(s.bag,s.progress,'potion','buy',true);const max=scaledBeast('aqua',s.progress).hp;assert.equal(potionCount(s.bag),1);assert.equal(goldBalance(s.bag,s.progress),START_GOLD-POTION_PRICE);Object.assign(s,usePotion(s.bag,s.progress,s.health,'aqua',false));assert.equal(s.health.aqua,1+Math.ceil(max*.4));assert.equal(potionCount(s.bag),0);assert.deepEqual(roundtrip(s),s);});
test('potions cannot be consumed in battle, at full HP, on knocked out or unowned beasts',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'potion','buy',true);for(const [hp,id,inBattle] of [[1,'aqua',true],[0,'aqua',false],[undefined,'aqua',false],[1,'moss',false]]){const health=hp===undefined?{}:{aqua:hp};const r=usePotion(s.bag,s.progress,health,id,inBattle);assert.equal(r.bag,s.bag);assert.equal(r.health,health);}s.health={aqua:scaledBeast('aqua',s.progress).hp-1};Object.assign(s,usePotion(s.bag,s.progress,s.health,'aqua',false));assert.equal(s.health.aqua,scaledBeast('aqua',s.progress).hp);});
test('potion resale and invalid economy ledger rejection',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'potion','buy',true);s.bag=trade(s.bag,s.progress,'potion','sell',true);assert.equal(potionCount(s.bag),0);assert.equal(goldBalance(s.bag,s.progress),24);assert.deepEqual(roundtrip(s),s);s.bag.economy.used=1;assert.throws(()=>roundtrip(s));s.bag.economy={bought:{ore:100},sold:{},used:0};s.bag.items.ore=100;assert.throws(()=>roundtrip(s));});
test('schema 6 progress gets retroactive gold and exact rollback backup',()=>{const s=freshSnapshot('clearing');for(const id of ['moss','ember','wisp','sentinel','obsidian','storm']){const win=finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack');s.progress=claimVictory(s.progress,win);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);s.zone='tower2';s.position={x:0,z:9};const raw=JSON.stringify({schema:6,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);assert.equal(goldBalance(loaded.bag,loaded.progress),START_GOLD+s.progress.xp/2);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.13-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,SAVE_SCHEMA);});
}

// ===== elements-skills =====
{
const {emptyCombat} = _module16;
const {test} = _module0;
const assert = _module1.default;
const {BEASTS, ELEMENT_NAMES, EXTRA_RULES, EXTRA_SKILLS, multiplier, extraName, extraCooldown, act, createBattle, switchBeast, claimVictory: claimVictoryWithRoll, initialProgress, damage} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {EXTRA_ENCOUNTERS, freePoint, nearestEncounter, towerUnlocked} = _module14;
const {freshSnapshot, encodeSave, decodeSave, writeSave, loadSave, SAVE_KEY} = _module2;
test('six balanced elements have two strengths, two weaknesses and two neutral targets',()=>{const es=Object.keys(ELEMENT_NAMES);assert.equal(es.length,6);for(const a of es){const ms=es.map(b=>multiplier(a,b));assert.equal(ms.filter(x=>x===1.5).length,2);assert.equal(ms.filter(x=>x===.75).length,2);assert.equal(ms.filter(x=>x===1).length,2);for(const b of es)if(multiplier(a,b)===1.5)assert.equal(multiplier(b,a),.75);}});
test('optional new creatures are accessible, grant cards and do not gate the tower',()=>{let p=initialProgress;for(const e of EXTRA_ENCOUNTERS){assert.ok(freePoint(e,'clearing'));assert.equal(nearestEncounter(e,[])?.id,e.id);assert.equal(nearestEncounter(e,[e.id]),null);const win=finishFixture({...createBattle(e.id,100),enemyHp:1},'attack');p=claimVictory(p,win);assert.ok(p.cards.includes(e.id));assert.equal(claimVictory(p,win),p);assert.equal(createBattle('moss',p.xp,e.id).ally.id,e.id);}assert.equal(p.cards.length,4);assert.ok(towerUnlocked(['moss','ember'],['claws']));});
test('three innate active skills have independent cooldowns',()=>{for(const id of Object.keys(BEASTS))assert.equal(new Set(EXTRA_SKILLS.map(k=>extraName(id,k))).size,2);let b=fullEnergy(createBattle('stone',0));b=act(b,'ward');assert.equal(b.energy,3);assert.equal(extraCooldown(b.team[0],'ward'),3);assert.equal(act(b,'ward'),b);b=act(b,'heavy');assert.equal(b.energy,0);assert.equal(extraCooldown(b.team[0],'ward'),2);assert.equal(extraCooldown(b.team[0],'heavy'),3);assert.equal(act(b,'ward'),b);assert.equal(b.cooldown,0);});
test('aqua special skill damages, cleanses and heals without universal damage reduction',()=>{const b=createBattle('stone',0,'aqua',{aqua:50});b.tactics={allies:{aqua:{...emptyCombat(),weak:1}},enemy:emptyCombat(),enemyEnergy:0,enemyCd:{}};const w=act(b,'ward');assert.equal(w.enemyHp,b.enemyHp-Math.round(damage(b.ally,b.enemy,_module6.MOVES.aqua.ward.power,true)*.8));assert.equal(w.allyHp,b.allyHp+Math.round(b.ally.hp*.10)-damage(b.enemy,b.ally,1,false));assert.equal(w.tactics.allies.aqua.weak,0);assert.equal(w.tactics.allies.aqua.guarded,false);assert.equal(w.energy,1);});
test('extra cooldowns tick in reserve and are not shared',()=>{let b=fullEnergy(createBattle('stone',0,['aqua','ember']));b=act(b,'heavy');b=switchBeast(b,'ember');assert.equal(extraCooldown(b.team[0],'heavy'),2);assert.equal(extraCooldown(b.team[1],'heavy'),0);});
test('schema 1 save and active battle migrate with no data loss',()=>{const s=freshSnapshot('clearing');s.battle=act(createBattle('moss'),'skill');const raw=JSON.stringify({schema:1,...s});assert.deepEqual(decodeSave(raw),s);const m=new Map([[SAVE_KEY,raw]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.equal(writeSave(port,s),true);assert.equal(m.get(SAVE_KEY+'.v0.0.8-backup'),raw);assert.deepEqual(loadSave(port).snapshot,s);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);});
test('new battle actions and cooldowns survive save, invalid cooldown rejected',()=>{const s=freshSnapshot('clearing');s.battle=act(fullEnergy(createBattle('stone')),'heavy');assert.deepEqual(decodeSave(encodeSave(s)),s);s.battle.team[0].extraCooldowns.heavy=99;assert.throws(()=>decodeSave(encodeSave(s)));});
test('new collected beasts, rewards and health survive save',()=>{const s=freshSnapshot('clearing');const win=finishFixture({...createBattle('spark'),enemyHp:1},'attack');s.progress=claimVictory(s.progress,win);s.team=['spark','aqua'];s.cleared=['spark'];s.health={spark:25};assert.deepEqual(decodeSave(encodeSave(s)),s);});
}

// ===== equipment-v2 =====
{
const {test} = _module0;
const assert = _module1.default;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,PRE_GEAR_SAVE_KEY,SAVE_KEY} = _module2;
const {gearName,gearStats,gearRarity,gearUpgradeCost,canUpgrade,upgradeGear,craft,equip,withGear,FORGE,RECIPES,GEAR_RARITIES} = _module7;
const {createBattle,claimVictory,scaledBeast,act} = _module6;
const {cardPresentation} = _module13;
const {grantHuntLoot} = _module10;
const {trade} = _module3;
function prepared(){const s=freshSnapshot();for(const id of ['ember','ember','ember','stone','gale','spark','moss','moon','fern','basalt']){const b={...createBattle(id,s.progress),status:'victory',enemyHp:0,captureRoll:0,lootRoll:0};s.bag=grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}for(const [k,n] of Object.entries(RECIPES.runeblade.cost))s.bag=trade(s.bag,s.progress,k,'buy',true,n);for(const l of [1,2])for(const [k,n] of Object.entries(gearUpgradeCost('runeblade',l)))if(k!=='fireEssence')s.bag=trade(s.bag,s.progress,k,'buy',true,n);s.bag=craft(s.bag,'runeblade',FORGE);return s;}
test('Gear V2: all six rarities reachable; upgrades increase stats and retain item identity',()=>{const ranks=new Set();for(const id of Object.keys(RECIPES))for(const level of [0,1,2])ranks.add(gearRarity(id,{[id]:level}));assert.deepEqual([...ranks].sort(),[...GEAR_RARITIES].sort());assert.equal(gearName('runeblade',{runeblade:2}),'Руническое лезвие +2');assert.equal(gearStats('runeblade',{runeblade:2}).attack,15);assert.equal(gearStats('armor',{armor:2}).defense,7);assert.equal(gearRarity('runeblade',{runeblade:2}),'Мифический');});
test('Gear V2: two forge-only upgrades consume exact materials, cannot repeat or duplicate',()=>{let s=prepared();assert.ok(canUpgrade(s.bag,'runeblade'));assert.equal(upgradeGear(s.bag,'runeblade',FORGE,'forest'),s.bag);assert.equal(upgradeGear(s.bag,'armor',FORGE),s.bag);for(const l of [1,2]){const before=s.bag;s.bag=upgradeGear(before,'runeblade',FORGE);assert.equal(s.bag.gearUpgrades.runeblade,l);for(const [k,n] of Object.entries(gearUpgradeCost('runeblade',l)))assert.equal(s.bag.items[k]??0,before.items[k]-n);assert.deepEqual(s.bag.crafted,before.crafted);assert.deepEqual(decodeSave(encodeSave(s)),s);}assert.equal(upgradeGear(s.bag,'runeblade',FORGE),s.bag);});
test('Gear V2: upgrade applies to cards, equipped beast and active battle across save reload',()=>{const s=prepared();s.bag=upgradeGear(s.bag,'runeblade',FORGE);trainGearUser(s,26);s.bag=equip(s.bag,'aqua','runeblade',s.progress);const expected=withGear(scaledBeast('aqua',s.progress),s.bag.equipment.aqua,s.bag.gearUpgrades);assert.equal(expected.attack,scaledBeast('aqua',s.progress).attack+13);assert.equal(cardPresentation('aqua',s.progress,s.bag.equipment.aqua,s.bag.gearUpgrades).beast.attack,expected.attack);s.zone='clearing';s.position=freshSnapshot('clearing').position;s.battle=act(createBattle('stone',s.progress,s.team,{},s.bag.equipment,s.bag.gearUpgrades),'guard');assert.equal(s.battle.ally.attack,expected.attack);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('Gear V2: reject upgrade tampering, preserve original schema 16 slot',()=>{const s=prepared(),raw=JSON.stringify({schema:16,...s}),m=new Map([[PRE_GEAR_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(loadSave(port).snapshot,s);s.bag=upgradeGear(s.bag,'runeblade',FORGE);assert.ok(writeSave(port,s));assert.equal(m.get(PRE_GEAR_SAVE_KEY),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);for(const bad of [{runeblade:3},{runeblade:0},{armor:1},{runeblade:2}]){const tampered=structuredClone(s);tampered.bag.gearUpgrades=bad;assert.throws(()=>decodeSave(encodeSave(tampered)));}});
}

// ===== equipment =====
{
const {test} = _module0;
const assert = _module1.default;
const {FORGE,FORGE_RANGE,RECIPES,atForge,canCraft,craft,equip,unequip,wearer,withGear} = _module7;
const {emptyBag,gather,RESOURCES,rewardTrophy,itemCount} = _module4;
const {BEASTS,createBattle,act,scaledBeast} = _module6;
const {CITY_OBSTACLES,START,movePlayer,freePoint} = _module14;
function full(){let b=emptyBag();for(const r of RESOURCES)b=gather(b,r.id,r);return rewardTrophy(rewardTrophy(b,'moss'),'ember');}
test('forge is accessible, distinct from clearing spawn, and anvil collides',()=>{assert.equal(atForge(FORGE),true);assert.equal(atForge(START),false);assert.equal(atForge({x:FORGE.x+FORGE_RANGE+.01,z:FORGE.z}),false);assert.ok(CITY_OBSTACLES.every(o=>Math.hypot(FORGE.x-o.x,FORGE.z-o.z)>o.radius+.42));const anvil=CITY_OBSTACLES.find(o=>o.kind==='forge'),pos={x:anvil.x,z:anvil.z+anvil.radius+.48};assert.ok(freePoint(pos,'city'));assert.equal(movePlayer(pos,0,-1,.05,5,'city').z,pos.z);});
test('craft requires enough materials and forge proximity',()=>{const a=emptyBag(),b=full();assert.equal(canCraft(a,'claws'),false);assert.equal(craft(a,'claws',FORGE),a);assert.equal(craft(b,'claws',START),b);assert.equal(craft(b,'bad',FORGE),b);});
test('each craft consumes materials atomically and never mutates old bag',()=>{const a=full(),b=craft(a,'claws',FORGE);assert.equal(itemCount(a),16);assert.equal(itemCount(b),13);assert.equal(b.items.wood,4);assert.equal(b.items.ore,3);assert.deepEqual(b.crafted,['claws']);const c=craft(b,'claws',FORGE);assert.deepEqual(c.crafted,['claws','claws:2']);assert.equal(c.items.wood,2);assert.equal(c.items.ore,2);assert.deepEqual(b.crafted,['claws']);assert.deepEqual(a.crafted,[]);});
test('all four recipes are possible with existing resources and preserve trophy history',()=>{let b=full();for(const id of ['claws','armor','crystal','charm']){assert.ok(canCraft(b,id));b=craft(b,id,FORGE);}assert.equal(b.crafted.length,4);assert.deepEqual(b.items,{herb:2});assert.equal(b.gathered.length,6);assert.equal(rewardTrophy(b,'moss'),b);});
test('cannot equip uncrafted item, unknown card or same item twice',()=>{const a=full(),b=craft(a,'claws',FORGE);assert.equal(equip(a,'aqua','claws',['aqua']),a);assert.equal(equip(b,'moss','claws',['aqua']),b);const c=equip(b,'aqua','claws',['aqua','moss']);assert.equal(wearer(c.equipment,'claws'),'aqua');assert.equal(equip(c,'moss','claws',['aqua','moss']),c);assert.equal(equip(c,'aqua','claws',['aqua']),c);});
test('unequip returns item for another beast without duplication or material refund',()=>{let b=craft(full(),'claws',FORGE);b=equip(b,'aqua','claws',['aqua','moss']);const next=unequip(b,'aqua','weapon');assert.equal(wearer(next.equipment,'claws'),undefined);assert.equal(wearer(b.equipment,'claws'),'aqua');const other=equip(next,'moss','claws',['aqua','moss']);assert.equal(wearer(other.equipment,'claws'),'moss');assert.equal(other.crafted.length,1);assert.deepEqual(other.items,b.items);});
test('equipped gear bonuses sum, never change hp or enemy stats',()=>{const loadout={weapon:'claws',armor:'armor',crystal:'crystal',accessory:'charm'};const a=scaledBeast('aqua',40),b=withGear(a,loadout);assert.equal(b.attack,a.attack+8);assert.equal(b.defense,a.defense+5);assert.equal(b.hp,a.hp);assert.equal(BEASTS.aqua.attack,16);const battle=createBattle('moss',40,['aqua','moss'],{aqua:24},{aqua:loadout});assert.equal(battle.ally.attack,b.attack);assert.equal(battle.ally.defense,b.defense);assert.equal(battle.allyHp,24);assert.deepEqual(battle.ally.gear,loadout);assert.equal(battle.enemy.attack,BEASTS.moss.attack);assert.equal(battle.team[1].beast.attack,scaledBeast('moss',40).attack);});
test('equipment affects actual damage dealt and taken, resets cleanly',()=>{const plain=act(createBattle('ember',0),'attack');const geared=act(createBattle('ember',0,'aqua',{}, {aqua:{weapon:'claws',armor:'armor'}}),'attack');assert.ok(geared.enemyHp<plain.enemyHp);assert.ok(geared.allyHp>plain.allyHp);assert.deepEqual(emptyBag().equipment,{});assert.deepEqual(emptyBag().crafted,[]);});
}

// ===== expanded-gear =====
{
const {test} = _module0;
const assert = _module1.default;
const {RECIPES,weaponSkill,craft,equip,wearer,FORGE,withGear} = _module7;
const {createBattle,act,extraCooldown,scaledBeast,hasWeaponSkill,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {emptyBag,rewardTrophy} = _module4;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {trade,brewPotion} = _module3;
test('five additional recipes have unique slots and can create separate copies',()=>{let b={...emptyBag(),items:{wood:30,ore:30,herb:30}};for(const id of ['fang','hammer','mail','prism','pendant']){const old=b;b=craft(b,id,FORGE);assert.notEqual(b,old);for(const [k,n] of Object.entries(RECIPES[id].cost))assert.equal(b.items[k]??0,old.items[k]-n);const repeat=craft(b,id,FORGE);assert.notEqual(repeat,b);assert.ok(repeat.crafted.includes(`${id}:2`));}assert.equal(Object.keys(RECIPES).length,21);});
test('replacing weapon frees previous item and preserves ownership',()=>{let b={...emptyBag(),crafted:['claws','fang','hammer']};b=equip(b,'aqua','claws',['aqua','moss']);b=equip(b,'aqua','fang',{cards:['aqua','moss'],defeated:[],beastXp:{aqua:xpBetweenLevels(1,8)}});assert.equal(wearer(b.equipment,'claws'),undefined);assert.equal(wearer(b.equipment,'fang'),'aqua');assert.equal(equip(b,'moss','fang',['aqua','moss']),b);b=equip(b,'moss','claws',['aqua','moss']);assert.equal(wearer(b.equipment,'claws'),'moss');});
for(const id of ['claws','fang','hammer'])test(`${id} weapon uses its own energy, cooldown and name`,()=>{const gear={weapon:id},rule=weaponSkill(gear);const b=fullEnergy(createBattle('storm',xpBetweenLevels(1,20),'aqua',{}, {aqua:gear}));b.tactics=_module6.freshTactics(b);b.tactics.enemyEnergy=0;const next=act(b,'weapon');assert.equal(next.energy,b.energy-rule.cost);assert.equal(extraCooldown(next.team[0],'weapon'),rule.cd);assert.ok(next.log.some(line=>line.startsWith(rule.name)));assert.ok(next.enemyHp<b.enemyHp);assert.equal(act(next,'weapon'),next);assert.equal(hasWeaponSkill(createBattle('storm').ally),false);});
test('new armor, prism and pendant provide distinct stat bonuses',()=>{const b=scaledBeast('aqua',0);const next=withGear(b,{armor:'mail',crystal:'prism',accessory:'pendant',weapon:'hammer'});assert.equal(next.attack,b.attack+16);assert.equal(next.defense,b.defense+11);assert.equal(next.hp,b.hp);});
function funded(){const s=freshSnapshot('clearing');for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}return s;}
test('schema 9 with brewed potion migrates and exact rollback is saved',()=>{const s=funded();for(let i=0;i<2;i++)s.bag=trade(s.bag,s.progress,'herb','buy',true);s.bag=brewPotion(s.bag,true,false);const raw=JSON.stringify({schema:9,...s});assert.deepEqual(decodeSave(raw),s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(SAVE_KEY+'.v0.0.17-backup'),raw);});
test('new weapon and three-round cooldown survive active battle save',()=>{const s=funded();for(const [id,count] of Object.entries(RECIPES.hammer.cost))for(let i=0;i<count;i++)s.bag=trade(s.bag,s.progress,id,'buy',true);s.bag=craft(s.bag,'hammer',FORGE);trainGearUser(s,20);s.bag=equip(s.bag,'aqua','hammer',s.progress);s.battle=act(fullEnergy(createBattle('ember',s.progress,s.team,{},s.bag.equipment)),'weapon');assert.equal(extraCooldown(s.battle.team[0],'weapon'),3);assert.deepEqual(decodeSave(encodeSave(s)),s);});
}

// ===== forest =====
{
const {test} = _module0;
const assert = _module1.default;
const {FOREST_GATE,FOREST_EXIT,FOREST_START,FOREST_ENCOUNTERS,FOREST_OBSTACLES,freePoint,travelDestination,gateFor,encountersFor,nearestEncounter,followCompanion,companionTarget,movePlayer} = _module14;
const {BEASTS,ENEMIES,createBattle,act,claimVictory: claimVictoryWithRoll,XP_REWARDS,PASSIVES,extraName} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
test('east road connects clearing and forest, safe spawns and no accidental immediate transition',()=>{const dest=travelDestination(FOREST_GATE,'clearing',false);assert.deepEqual(dest,{zone:'forest',position:FOREST_START});assert.ok(freePoint(dest.position,'forest'));assert.equal(gateFor(dest.position,'forest'),null);const back=travelDestination(FOREST_EXIT,'forest',false);assert.equal(back.zone,'clearing');assert.ok(freePoint(back.position,'clearing'));assert.equal(gateFor(back.position,'clearing'),null);});
test('forest obstacles block movement and its two encounters are accessible and distinct from other zones',()=>{assert.equal(encountersFor('forest').length,2);for(const o of FOREST_OBSTACLES)assert.equal(freePoint(o,'forest'),false);for(const e of FOREST_ENCOUNTERS){assert.ok(freePoint(e,'forest'));assert.equal(nearestEncounter(e,[],'forest').id,e.id);assert.equal(nearestEncounter(e,[e.id],'forest'),null);assert.ok(!encountersFor('clearing').some(x=>x.id===e.id));}let p={x:4,z:-7};for(let i=0;i<60;i++)p=movePlayer(p,0,-1,.05,5,'forest');assert.ok(p.z>-9);});
test('forest companion reaches nearby valid target',()=>{let p=companionTarget(FOREST_START,'forest');for(let i=0;i<120;i++)p=followCompanion(p,{x:7,z:-12},.05,'forest');assert.ok(freePoint(p,'forest'));assert.ok(Math.hypot(p.x-7,p.z+12)<2.5);});
test('new creatures have distinct passive and skills, one-time cards and individual XP',()=>{let p=freshSnapshot('clearing').progress;for(const e of FOREST_ENCOUNTERS){assert.equal(BEASTS[e.id].level,e.level);assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));const b=createBattle(e.id,p,['aqua']);const win=finishFixture({...b,enemyHp:1},'attack');assert.equal(win.status,'victory');const prior=p.xp;p=claimVictory(p,win);assert.equal(p.xp,prior+XP_REWARDS[e.id]);assert.equal(p.beastXp[e.id],(e.level-1)*40);assert.equal(claimVictory(p,win),p);assert.ok(p.cards.includes(e.id));}});
test('forest save position and battle roundtrip and invalid position recovers to spawn',()=>{const s=freshSnapshot('clearing');s.zone='forest';s.position={x:-5,z:-9};s.battle=act(createBattle('fern',s.progress,s.team),'ward');assert.deepEqual(decodeSave(encodeSave(s)),s);s.position={x:100,z:200};assert.deepEqual(decodeSave(encodeSave(s)).position,FOREST_START);s.battle=createBattle('moss');assert.throws(()=>decodeSave(encodeSave(s)));});
test('schema 4 city and active battle migrate with exact original backup',()=>{for(const zone of ['city','clearing']){const s=freshSnapshot('clearing');s.zone=zone;if(zone==='city')s.position={x:0,z:-14};else s.battle=act(createBattle('ember',s.progress,s.team),'skill');const raw=JSON.stringify({schema:4,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.11-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);}});
}

// ===== forge-forest =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {RECIPES,GEAR_CATEGORIES,gearByCategory} = _module7;
const {ALL_RESOURCES,RESOURCES,FOREST_RESOURCES,resourcesFor,gatheredInZone,emptyBag,gather,nearestResource} = _module4;
const {freePoint,gateFor,encountersFor} = _module14;
const {questProgress} = _module5;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
test('forge categories partition all recipes and count only crafted gear in equipment',()=>{
 const ids=Object.keys(RECIPES);assert.deepEqual(GEAR_CATEGORIES.map(c=>gearByCategory(ids,c).length),[5,5,6,5]);assert.equal(new Set(GEAR_CATEGORIES.flatMap(c=>gearByCategory(ids,c))).size,ids.length);assert.deepEqual(gearByCategory(ids,'all'),ids);assert.deepEqual(gearByCategory(['claws','mail'],'armor'),['mail']);assert.deepEqual(gearByCategory(['claws'],'crystal'),[]);
});
test('forge both tabs use category filter and existing craft/equip handlers',()=>{
 const source=readFileSync(new URL('../src/components/Forge.tsx',import.meta.url),'utf8');assert.ok(source.includes('aria-pressed={category===key}'));assert.ok(source.includes('ids={allRecipes}'));assert.ok(source.includes('ids={bag.crafted}'));assert.equal((source.match(/visible\.map/g)||[]).length,2);assert.ok(source.includes('onCraft(key)'));assert.ok(source.includes('onEquip(id,key)'));
});
test('forest resource nodes are unique, accessible and separate from encounters and exits',()=>{
 assert.equal(new Set(ALL_RESOURCES.map(r=>r.id)).size,31);assert.equal(resourcesFor('forest').length,10);assert.equal(resourcesFor('clearing').length,6);assert.equal(resourcesFor('city').length,0);assert.equal(resourcesFor('tower6').length,0);for(const r of FOREST_RESOURCES){assert.ok(freePoint(r,'forest'));assert.equal(gateFor(r,'forest'),null);assert.ok(encountersFor('forest').every(e=>Math.hypot(e.x-r.x,e.z-r.z)>2.8));assert.equal(nearestResource(r,[],'forest')?.id,r.id);}
});
test('forest gathering is zone-specific, proximity-limited and one-time',()=>{
 let b=emptyBag();for(const r of FOREST_RESOURCES){assert.equal(gather(b,r.id,r,'clearing'),b);assert.equal(gather(b,r.id,r,'city'),b);assert.equal(gather(b,r.id,{x:r.x+3,z:r.z},'forest'),b);b=gather(b,r.id,r,'forest');assert.equal(gather(b,r.id,r,'forest'),b);assert.equal(nearestResource(r,b.gathered,'forest'),null);}assert.deepEqual(b.items,{wood:8,ore:6,herb:6});assert.equal(gatheredInZone('forest',b.gathered),6);assert.equal(gatheredInZone('clearing',b.gathered),0);
});
test('forest gathering never completes clearing supplies quest',()=>{
 const s=freshSnapshot();for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');assert.equal(questProgress('supplies',s.bag,s.progress),0);for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);assert.equal(questProgress('supplies',s.bag,s.progress),6);assert.deepEqual(s.bag.items,{wood:14,ore:10,herb:10});
});
test('new forest resources survive save, tampered counts rejected, old save backed up exactly',()=>{
 const s=freshSnapshot();s.zone='forest';s.position={x:-20,z:0};const old=JSON.stringify({schema:13,...s});const storage=new Map([[SAVE_KEY,old]]);const port={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');assert.ok(writeSave(port,s));assert.equal(storage.get(SAVE_KEY+'.v0.0.26-backup'),old);assert.deepEqual(decodeSave(storage.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(storage.get(SAVE_KEY+'.v0.0.26-backup'),old);s.bag.items.wood++;assert.throws(()=>decodeSave(encodeSave(s)));
});
}

// ===== game =====
{
const { test } = _module0;
const assert = _module1.default;
const { act, createBattle, claimVictory: claimVictoryWithRoll, initialProgress, multiplier, damage } = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const { movePlayer, nearestEncounter, START, ENCOUNTERS, WORLD_LIMIT } = _module14;
test('movement is normalized diagonally, frame-rate bounded and clamped',()=>{const p={x:0,z:0};const n=movePlayer(p,1,1,.05);assert.ok(Math.abs(Math.hypot(n.x,n.z)-.25)<1e-10);assert.equal(movePlayer({x:WORLD_LIMIT,z:0},1,0,.05).x,WORLD_LIMIT);assert.equal(movePlayer(p,1,0,1).x,.25);assert.equal(movePlayer(p,0,0,.02),p);});
test('tower collision blocks the player',()=>{let p={x:0,z:-15};for(let i=0;i<60;i++)p=movePlayer(p,0,-1,.05);assert.ok(p.z>=-16.38);});
test('all encounters are accessible and defeated enemies cannot be interacted with',()=>{assert.equal(nearestEncounter(START,[]),null);for(const e of ENCOUNTERS){assert.equal(nearestEncounter(e,[])?.id,e.id);assert.equal(nearestEncounter(e,[e.id]),null);}});
test('element advantage and resistance',()=>{assert.equal(multiplier('water','fire'),1.5);assert.equal(multiplier('water','nature'),.75);assert.equal(multiplier('water','water'),1);});
test('universal guard is rejected; attack restores energy and skill spends energy',()=>{let b=createBattle('ember');assert.equal(act(b,'guard'),b);b=act(b,'skill');assert.equal(b.energy,0);assert.equal(b.cooldown,2);assert.equal(act(b,'skill'),b);b=act(b,'attack');assert.equal(b.energy,1);assert.equal(b.cooldown,1);b=act(b,'attack');assert.equal(b.cooldown,0);assert.equal(b.energy,2);assert.equal(act(b,'skill').energy,0);});
test('a faster lethal hit prevents retaliation and victory cannot be repeated',()=>{let b=createBattle('moss',0,'ember');b={...b,enemyHp:1};const v=act(b,'attack');assert.equal(v.status,'victory');assert.equal(v.allyHp,b.allyHp);assert.equal(act(v,'attack'),v);const p=claimVictory(initialProgress,v);assert.ok(p.cards.includes('moss'));assert.equal(claimVictory(p,v),p);});
test('both encounters can be won sequentially with current balance and forced replacements',()=>{let p=initialProgress,h={};for(const id of ['moss','ember']){let b=createBattle(id,p.xp,id==='moss'?['aqua']:['aqua','moss'],h);for(let i=0;i<30&&b.status==='active';i++){if(!b.allyHp){b=switchBeast(b,b.team.find(f=>f.hp>0).id);continue;}const score=n=>(n.status==='victory'?10000:0)+(b.enemyHp-n.enemyHp)*1.5+(n.allyHp-b.allyHp)*.6+(n.energy-b.energy)*2;b=['attack','skill','heavy','ward'].map(a=>act(b,a)).filter(n=>n!==b).sort((a,c)=>score(c)-score(a))[0];}assert.equal(b.status,'victory',id);h=saveHealth(h,b);p=claimVictory(p,b);}assert.equal(p.xp,100);assert.equal(p.cards.length,3);assert.equal(createBattle('ember',p.xp).ally.level,3);});
test('defeat is reachable and grants no rewards',()=>{let b=createBattle('ember',0,'aqua',{aqua:1});for(let i=0;i<100&&b.status==='active';i++)b=act(b,'attack');assert.equal(b.status,'defeat');assert.equal(b.allyHp,0);assert.equal(claimVictory(initialProgress,b),initialProgress);assert.equal(act(b,'attack'),b);});
test('enemy uses elemental attack every third round',()=>{let b=createBattle('moss');for(let i=0;i<3;i++)b=act(b,'attack');assert.ok(b.log.slice(-6).some(line=>line.includes('стихийный удар')));assert.equal(damage(b.enemy,b.ally,1.35,true,true)>0,true);});

const {toggleTeam,leadTeam,MOVES} = _module6;
test('team accepts owned cards only, cannot be empty or duplicate members',()=>{let t=['aqua'];assert.equal(toggleTeam(t,'aqua',['aqua']),t);assert.equal(toggleTeam(t,'moss',['aqua']),t);t=toggleTeam(t,'moss',['aqua','moss','ember']);t=toggleTeam(t,'ember',['aqua','moss','ember']);assert.deepEqual(t,['aqua','moss','ember']);assert.deepEqual(toggleTeam(t,'moss',t),['aqua','ember']);assert.deepEqual(leadTeam(t,'ember'),['ember','aqua','moss']);assert.equal(leadTeam(['aqua'],'ember')[0],'aqua');});
test('selected leader has its own stats, element and named skill',()=>{for(const id of ['aqua','moss','ember']){const b=createBattle('ember',40,id);assert.equal(b.ally.id,id);assert.equal(b.ally.level,2);assert.ok(act(b,'skill').log.some(line=>line.includes(MOVES[id].skill.name)));}});
test('repeated training victory never grants duplicate card or xp',()=>{const win={...createBattle('moss'),status:'victory'};const p=claimVictory(initialProgress,win);assert.equal(claimVictory(p,win),p);});

const {switchBeast,saveHealth,currentHp,restoreHealth,canFight,scaledBeast,enemyIntent} = _module6;
test('voluntary switch uses a round and the incoming beast takes damage; energy is individual',()=>{let b=createBattle('ember',0,['aqua','moss']);b=act(b,'skill');const hp=b.allyHp;const swapped=switchBeast(b,'moss');assert.equal(swapped.turn,b.turn+1);assert.equal(swapped.activeId,'moss');assert.ok(swapped.allyHp<55);assert.equal(swapped.energy,2);assert.equal(swapped.team[0].energy,0);assert.equal(swapped.team[0].hp,hp);assert.equal(swapped.team[0].cooldown,1);const back=switchBeast(swapped,'aqua');assert.equal(back.energy,0);assert.equal(back.cooldown,0);});
test('knockout permits free forced switch and blocks ordinary actions',()=>{let b=createBattle('ember',0,['aqua','moss'],{aqua:1});b=act(b,'attack');assert.equal(b.status,'active');assert.equal(b.allyHp,0);assert.equal(act(b,'guard'),b);const n=switchBeast(b,'moss');assert.equal(n.turn,b.turn);assert.equal(n.allyHp,55);assert.equal(switchBeast(n,'aqua'),n);});
test('battle defeat occurs only after entire roster falls',()=>{let b=createBattle('ember',0,['aqua','moss'],{aqua:1,moss:1});b=act(b,'attack');b=switchBeast(b,'moss');b=act(b,'attack');assert.equal(b.status,'defeat');assert.equal(b.team.every(f=>f.hp===0),true);assert.equal(switchBeast(b,'aqua'),b);});
test('victory does not restore hp including after leveling up',()=>{let b=createBattle('moss',0,['aqua'],{aqua:45});b=act({...b,enemyHp:1},'attack');const h=saveHealth({},b);const p=claimVictory(initialProgress,b);assert.ok(b.allyHp<45);assert.equal(currentHp('aqua',p.xp,h),b.allyHp);const next=createBattle('ember',p.xp,['aqua','moss'],h);assert.equal(next.allyHp,b.allyHp);assert.equal(next.team[1].hp,scaledBeast('moss',p.xp).hp);});
test('inn rest restores owned beasts explicitly and does not change others',()=>{const h={aqua:0,moss:3,ember:7};assert.equal(canFight(['aqua'],0,h),false);assert.throws(()=>createBattle('moss',0,['aqua'],h));const r=restoreHealth(['aqua','moss'],40,h);assert.equal(r.aqua,94);assert.equal(r.moss,65);assert.equal(r.ember,7);assert.equal(h.aqua,0);});
test('battle starts with first living reserve when leader is knocked out',()=>{const b=createBattle('moss',0,['aqua','moss'],{aqua:0});assert.equal(b.activeId,'moss');assert.equal(b.allyHp,55);assert.equal(switchBeast(b,'ember'),b);assert.equal(switchBeast(b,'moss'),b);});
test('enemy intent matches the actual round action',()=>{let b=createBattle('moss');assert.equal(enemyIntent(b.turn),'attack');b=act(b,'attack');b=act(b,'attack');assert.equal(enemyIntent(b.turn),'skill');b=act(b,'attack');assert.ok(b.log.slice(-6).some(line=>line.includes('стихийный удар')));});
test('switch that knocks out incoming reserve preserves living previous fighter',()=>{const b=createBattle('ember',0,['aqua','moss'],{moss:1});const n=switchBeast(b,'moss');assert.equal(n.allyHp,0);assert.equal(n.status,'active');const back=switchBeast(n,'aqua');assert.equal(back.turn,n.turn);assert.equal(back.allyHp,b.allyHp);});
}

// ===== gear-visual =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {BEASTS} = _module6;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const src=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const art=src('components/BeastArt.tsx');
test('collection returns to its prior scroll position instead of jumping to the top',()=>{
 const s=src('components/Collection.tsx');assert.match(s,/listScroll\.current=bodyRef\.current\?\.scrollTop\?\?0/);assert.match(s,/scrollTop=id\?0:listScroll\.current/);assert.match(s,/ref=\{bodyRef\}/);
});
test('visual-only release keeps same save schema and exact first rollback copy',()=>{
 const s=freshSnapshot(),old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 assert.equal(JSON.parse(old).schema,13);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.34-backup'),old);
 assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.34-backup'),old);
});
}

// ===== guild-ranks =====
{
const {test} = _module0;
const assert = _module1.default;
const {QUEST_IDS,LEGACY_QUEST_IDS,QUESTS,acceptQuest,claimQuest,questStatus,questProgress,questGold,guildRank,guildAllows} = _module5;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {goldBalance,trade} = _module3;
const {RESOURCES,FOREST_RESOURCES,gather,rewardTrophy} = _module4;
const {TOWER_ZONES,encountersFor} = _module14;
const {act,createBattle,claimVictory: claimVictoryWithRoll,freshTactics} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {craft,FORGE} = _module7;
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function completed(){const s=freshSnapshot();for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');for(const id of ['moss','ember','spark','stone','gale','fern','moon',...TOWER_ZONES.flatMap(z=>encountersFor(z).map(e=>e.id))])win(s,id);for(const id of ['claws','armor','crystal','charm'])s.bag=craft(s.bag,id,FORGE,'city');assert.equal(s.bag.crafted.length,4);return s;}
function turnIn(s,id,guild='city'){s.bag=acceptQuest(s.bag,id,true,guild);assert.equal(questStatus(id,s.bag,s.progress),'ready',id);s.bag=claimQuest(s.bag,s.progress,id,true,guild);assert.equal(questStatus(id,s.bag,s.progress),'claimed');}
test('new and shared boards are distinct; original five remain available at both',()=>{assert.equal(QUEST_IDS.length,27);for(const id of LEGACY_QUEST_IDS)for(const guild of ['city','city2'])assert.ok(guildAllows(id,guild));assert.ok(guildAllows('elements','city'));assert.ok(!guildAllows('elements','city2'));assert.ok(!guildAllows('forestSupplies','city'));assert.ok(guildAllows('forestSupplies','city2'));});
test('rank locked contracts and remote acceptance cannot be bypassed',()=>{const s=freshSnapshot();assert.equal(guildRank(s.bag).rank.name,'Новичок');for(const id of ['elements','arsenal','middleSeals','upperSeals','guardian'])assert.equal(questStatus(id,s.bag,s.progress),'locked');assert.equal(acceptQuest(s.bag,'elements',true),s.bag);assert.equal(acceptQuest(s.bag,'middleSeals',true,'city2'),s.bag);assert.equal(acceptQuest(s.bag,'forestSupplies',false,'city2'),s.bag);assert.equal(acceptQuest(s.bag,'forestSupplies',true,'city'),s.bag);});
test('forest supply counts actual nodes, not clearing or purchases',()=>{const s=freshSnapshot();for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.equal(questProgress('forestSupplies',s.bag,s.progress),0);s.bag=acceptQuest(s.bag,'forestSupplies',true,'city2');for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');assert.equal(questStatus('forestSupplies',s.bag,s.progress),'ready');assert.equal(claimQuest(s.bag,s.progress,'forestSupplies',true,'city'),s.bag);const before=goldBalance(s.bag,s.progress);s.bag=claimQuest(s.bag,s.progress,'forestSupplies',true,'city2');assert.equal(goldBalance(s.bag,s.progress),before+35);assert.equal(claimQuest(s.bag,s.progress,'forestSupplies',true,'city2'),s.bag);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('all 11 contracts attainable; ranks and rewards advance once; prior achievements count',()=>{const s=completed(),before=goldBalance(s.bag,s.progress);for(const id of LEGACY_QUEST_IDS)turnIn(s,id);assert.equal(guildRank(s.bag).rank.name,'Следопыт');turnIn(s,'elements');turnIn(s,'arsenal');turnIn(s,'forestSupplies','city2');assert.equal(guildRank(s.bag).rank.name,'Мастер');for(const id of ['middleSeals','upperSeals','guardian'])turnIn(s,id,'city2');assert.equal(guildRank(s.bag).rank.name,'Хранитель');assert.equal(guildRank(s.bag).next,null);assert.equal(questGold(s.bag),680);assert.equal(goldBalance(s.bag,s.progress),before+680);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('save rejects early accepted high-rank contract and forged claim order',()=>{const s=freshSnapshot();s.bag.quests={accepted:['guardian'],claimed:[]};assert.throws(()=>decodeSave(encodeSave(s)));const c=completed();c.bag.quests={accepted:[...QUEST_IDS],claimed:['guardian',...QUEST_IDS.filter(id=>id!=='guardian')]};assert.throws(()=>decodeSave(encodeSave(c)));});
test('backup preserves old record and new rewards remain spendable after reload',()=>{const s=completed(),port=memory();for(const id of LEGACY_QUEST_IDS)turnIn(s,id);const old=JSON.stringify({schema:13,...s});port.setItem(SAVE_KEY,old);turnIn(s,'forestSupplies','city2');assert.ok(writeSave(port,s));assert.equal(port.getItem(SAVE_KEY+'.v0.0.31-backup'),old);s.bag=trade(s.bag,s.progress,'potion','buy',true);assert.ok(writeSave(port,s));assert.equal(port.getItem(SAVE_KEY+'.v0.0.31-backup'),old);assert.deepEqual(decodeSave(port.getItem(SAVE_KEY)),s);});
}

// ===== hunting =====
{
const test = _module0.default;
const assert = _module1.default;
const {ENEMIES, BEASTS, createBattle, act, claimVictory, captureResult, initialProgress, XP_REWARDS, freshTactics, restoreHealth, saveHealth} = _module6;
const {HUNT_RULES, captureChance, respawnSeconds, isSpawned, scheduleRespawn, respawnRemaining, nearestLiveEncounter, patrolStep, startPatrol} = _module11;
const {encountersFor, freePoint, TOWER_ZONES, towerUnlocked, clearedTowerFloors, towerCompleted, START, TOWER_GATE, towerFastDestination} = _module14;
const {freshSnapshot, encodeSave, decodeSave, loadSave, writeSave, SAVE_SCHEMA, SAVE_KEY, PRE_HUNT_SAVE_KEY} = _module2;
const {goldBalance, goldReward} = _module3;
const {rewardTrophy, gather, RESOURCES} = _module4;
const {craft, FORGE} = _module7;
const {readFileSync} = _module8;
const victory=(id,p=initialProgress,roll=0)=>({...createBattle(id,p),status:'victory',enemyHp:0,captureRoll:roll});
function win(s,id,roll){const b=victory(id,s.progress,roll);s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared=[...new Set([...s.cleared,id])];return b;}
const port=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)});
test('all six rarity chances decrease and all six respawn times increase',()=>{
 assert.deepEqual(Object.values(HUNT_RULES).map(r=>r.chance),[.7,.5,.3,.18,.1,.05]);
 assert.deepEqual(Object.values(HUNT_RULES).map(r=>r.seconds),[30,45,60,90,120,180]);
 for(const e of Object.values(ENEMIES)){assert.ok(captureChance(e.rarity)>0);assert.ok(respawnSeconds(e.rarity)>0);}
});
test('winning without a card still gives XP, gold, trophy and permanent victory; retry may capture without duplicates',()=>{
 const s=freshSnapshot('clearing'),g=goldBalance(s.bag,s.progress);const miss=win(s,'moss',.5);
 assert.equal(captureResult(initialProgress,miss),'missed');assert.deepEqual(s.progress.cards,['aqua']);assert.deepEqual(s.progress.defeated,['moss']);assert.equal(s.progress.xp,40);assert.equal(goldBalance(s.bag,s.progress),g+goldReward('moss'));assert.equal(s.bag.items.mossEssence,1);
 assert.deepEqual(decodeSave(encodeSave(s)),s);
 const old=s.progress;assert.equal(claimVictory(old,victory('moss',old,.99)),old);
 const success=win(s,'moss',.499999);assert.equal(captureResult(old,success),'captured');assert.deepEqual(s.progress.cards,['aqua','moss']);assert.equal(s.progress.beastXp.moss,0);assert.equal(s.progress.xp,40);assert.equal(s.progress.beastXp.aqua,40);assert.equal(s.bag.items.mossEssence,1);assert.equal(goldBalance(s.bag,s.progress),g+goldReward('moss'));assert.equal(claimVictory(s.progress,success),s.progress);
 assert.deepEqual(decodeSave(encodeSave(s)),s);
});
test('capture threshold is strict for each rarity; losses give no rewards',()=>{
 for(const e of Object.values(ENEMIES)){const chance=captureChance(e.rarity),miss=victory(e.id,initialProgress,chance),hit=victory(e.id,initialProgress,chance-1e-8);assert.equal(captureResult(initialProgress,miss),'missed');assert.equal(captureResult(initialProgress,hit),'captured');assert.equal(claimVictory(initialProgress,{...hit,status:'defeat'}),initialProgress);}
});
test('new random roll is retained by every action and reload, including an unclaimed victory',()=>{
 let s=freshSnapshot('clearing');let b={...createBattle('moss',s.progress),captureRoll:.8};b=act(b,'skill');assert.equal(b.captureRoll,.8);s.battle=b;s=decodeSave(encodeSave(s));assert.equal(s.battle.captureRoll,.8);
 s.battle=finishFixture({...s.battle,enemyHp:1},'attack');assert.equal(s.battle.status,'victory');s=decodeSave(encodeSave(s));assert.equal(captureResult(s.progress,s.battle),'missed');assert.equal(claimVictory(s.progress,s.battle).cards.length,1);
 for(const roll of [-1,1,'0.5'])assert.throws(()=>decodeSave(encodeSave({...s,battle:{...s.battle,captureRoll:roll}})));
});
test('respawn timers persist across reloads, do not depend on permanent victories, and expire at the exact deadline',()=>{
 const s=freshSnapshot('clearing');win(s,'moss',.9);const now=1700000000000;s.respawns=scheduleRespawn({},'moss',BEASTS.moss.rarity,now);
 assert.equal(respawnRemaining(s.respawns,'moss',now),45);assert.equal(isSpawned(s.respawns,'moss',now+44999),false);assert.equal(isSpawned(s.respawns,'moss',now+45000),true);
 assert.equal(isSpawned(s.respawns,'ember',now),true);assert.equal(respawnRemaining(s.respawns,'moss',now+90000),0);assert.deepEqual(decodeSave(encodeSave(s)),s);
 assert.throws(()=>decodeSave(encodeSave({...s,respawns:{ember:now}})));assert.throws(()=>decodeSave(encodeSave({...s,respawns:{moss:-1}})));
 s.battle={...createBattle('moss',s.progress),captureRoll:.2};assert.deepEqual(decodeSave(encodeSave(s)),s);
});
test('first victories unlock all ten floors even when the guardian card is missed; guardian can be hunted again',()=>{
 const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);
 for(const id of ['moss','ember'])win(s,id,.99);s.bag=craft(s.bag,'claws',FORGE);assert.ok(towerUnlocked(s.progress.defeated,s.bag.crafted));
 for(const z of TOWER_ZONES)for(const e of encountersFor(z))win(s,e.id,.99);
 assert.deepEqual(s.progress.cards,['aqua']);assert.equal(clearedTowerFloors(s.progress.defeated),10);assert.ok(towerCompleted(s.progress.defeated));assert.equal(towerFastDestination('clearing',TOWER_GATE,10,s.progress.defeated,s.bag.crafted).zone,'tower10');
 s.zone='tower10';s.position={x:0,z:9};s.respawns=scheduleRespawn({},'aether',BEASTS.aether.rarity,1000);assert.equal(isSpawned(s.respawns,'aether',180999),false);assert.equal(isSpawned(s.respawns,'aether',181000),true);assert.deepEqual(decodeSave(encodeSave(s)),s);
 const xp=s.progress.xp,g=goldBalance(s.bag,s.progress);win(s,'aether',.01);assert.ok(s.progress.cards.includes('aether'));assert.equal(s.progress.beastXp.aether,(BEASTS.aether.level-1)*40);assert.equal(s.progress.xp,xp);assert.equal(goldBalance(s.bag,s.progress),g);assert.deepEqual(decodeSave(encodeSave(s)),s);
});
test('all 26 wild creatures patrol within their own collision-free territory',()=>{
 let count=0;let seed=1234567;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 for(const z of ['clearing','forest',...TOWER_ZONES])for(const e of encountersFor(z)){
  count++;let p=startPatrol(e),distance=0;const radius=z==='tower10'?2.4:z==='forest'||z==='clearing'?4.5:3;
  for(let i=0;i<2400;i++){const old=p.point;p=patrolStep(p,e,z,.05,rng);const d=Math.hypot(p.point.x-old.x,p.point.z-old.z);assert.ok(d<=.068,e.id);distance+=d;assert.ok(freePoint(p.point,z),`${z}/${e.id}`);assert.ok(Math.hypot(p.point.x-e.x,p.point.z-e.z)<=radius+.001,e.id);}
  assert.ok(distance>2,e.id);
 }
 assert.equal(count,26);
});
test('interaction uses actual patrol coordinates and only living world encounters',()=>{
 const e=encountersFor('clearing')[0],live={...e,x:e.x+4,z:e.z};assert.equal(nearestLiveEncounter(e,[live]),null);assert.equal(nearestLiveEncounter(live,[live]).id,e.id);assert.equal(nearestLiveEncounter(live,[]),null);
 const src=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.match(src,/onInteract\(liveCreatures\(\)\)/);assert.match(src,/onMove\(next,live\)/);assert.match(src,/c\.group\.visible=c\.alive/);
});
test('migration uses a new storage key, preserves old cards and exact old data on rollback',()=>{
 const s=freshSnapshot('clearing');win(s,'moss',0);const old=JSON.stringify({schema:13,...s});const m=new Map([[PRE_HUNT_SAVE_KEY,old]]);const p=port(m);assert.equal(loadSave(p).status,'loaded');assert.deepEqual(loadSave(p).snapshot,s);
 assert.ok(writeSave(p,s));assert.equal(m.get(PRE_HUNT_SAVE_KEY),old);assert.equal(m.get(SAVE_KEY+'.v0.0.35-backup'),old);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,SAVE_SCHEMA);
 const n=loadSave(p).snapshot;win(n,'ember',.99);assert.ok(writeSave(p,n));assert.equal(m.get(PRE_HUNT_SAVE_KEY),old);assert.deepEqual(loadSave(p).snapshot,n);
 const legacyInvalid={...n,progress:{...n.progress,cards:['aqua','moss'],beastXp:{aqua:n.progress.beastXp.aqua,moss:0}}};assert.throws(()=>decodeSave(JSON.stringify({schema:13,...legacyInvalid})));
});
test('no-capture opening is still playable and first rewards support crafting',()=>{
 const s=freshSnapshot('clearing');for(const id of ['moss','ember']){s.health=restoreHealth(s.progress.cards,s.progress,s.health);let b={...createBattle(id,s.progress,s.team,s.health),captureRoll:.99};for(let i=0;i<60&&b.status==='active';i++)b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.status,'victory',id);s.health=saveHealth(s.health,b);s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);}
 assert.deepEqual(s.progress.cards,['aqua']);for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);assert.ok(towerUnlocked(s.progress.defeated,s.bag.crafted));assert.deepEqual(decodeSave(encodeSave(s)),s);
});
}

// ===== interaction-behavior =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {selectInteraction,interactionKey} = _module18;
const {behaviorStep,temperament} = _module19;
const {startPatrol} = _module11;
const {encountersFor,cityNpcs,TOWER_GATE,FOREST_GATE,TOWER_ZONES,freePoint,CITY_EXIT} = _module14;
const {resourcesFor} = _module4;
test('E chooses each NPC and all available resource nodes',()=>{for(const zone of ['city','city2'])for(const npc of cityNpcs(zone)){const t=selectInteraction(npc,zone,[],[],false,true);assert.equal(t.kind,'npc');assert.equal(t.npc.id,npc.id);}for(const zone of ['clearing','forest'])for(const node of resourcesFor(zone)){const t=selectInteraction(node,zone,[],[],false,true);assert.equal(t.kind,'resource');assert.equal(t.node.id,node.id);assert.notEqual(selectInteraction(node,zone,[],resourcesFor(zone).map(r=>r.id),false,true)?.kind,'resource');}});
test('E favors resource and available portal over battle; locked gate does not hide a beast',()=>{const beast=encountersFor('clearing')[0],node=resourcesFor('clearing')[0],live={...beast,...node,id:beast.id};assert.equal(selectInteraction(node,'clearing',[live],[],true,true).kind,'resource');const atGate={...beast,...TOWER_GATE};assert.equal(selectInteraction(TOWER_GATE,'clearing',[atGate],[],true,true).kind,'gate');assert.equal(selectInteraction(TOWER_GATE,'clearing',[atGate],[],false,true).kind,'beast');assert.equal(selectInteraction(TOWER_GATE,'clearing',[],[],false,true).enabled,false);assert.equal(selectInteraction(CITY_EXIT,'city',[],[],true,false).kind,'gate');});
test('E uses actual coordinates and rejects wrong zone and unavailable team',()=>{const beast=encountersFor('clearing')[0],moved={...beast,x:beast.x+8};const a=selectInteraction(moved,'clearing',[moved],resourcesFor('clearing').map(r=>r.id),false,true);assert.equal(a.kind,'beast');assert.equal(interactionKey(a),`beast:${beast.id}`);assert.equal(selectInteraction(moved,'forest',[moved],[],false,true),null);assert.equal(selectInteraction(moved,'clearing',[moved],resourcesFor('clearing').map(r=>r.id),false,false),null);});
test('aggressive approaches and shy retreats when nearby',()=>{const es=encountersFor('clearing');for(const id of ['ember','gale']){const e=es.find(x=>x.id===id),hero={x:e.x-2,z:e.z},p=behaviorStep(startPatrol(e),e,'clearing',hero,.05,()=>.5);const d=Math.hypot(p.point.x-hero.x,p.point.z-hero.z);assert.ok(id==='ember'?d<2:d>2,id);}});
test('all encounter temperaments stay in bounded collision-free territories during reactions',()=>{let seed=123;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};const kinds=new Set();for(const zone of ['clearing','forest',...TOWER_ZONES])for(const e of encountersFor(zone)){kinds.add(temperament(e.id));let p=startPatrol(e);const r=zone==='tower10'?2.4:zone==='clearing'||zone==='forest'?4.5:3;for(let i=0;i<1800;i++){const hero={x:e.x+5*Math.sin(i/120),z:e.z+5*Math.cos(i/120)};const next=behaviorStep(p,e,zone,hero,.05,rng);assert.ok(Math.hypot(next.point.x-e.x,next.point.z-e.z)<=r+.001,e.id);assert.ok(freePoint(next.point,zone),e.id);assert.ok(Math.hypot(next.point.x-p.point.x,next.point.z-p.point.z)<=.111,e.id);p=next;}}assert.equal(kinds.size,3);});
test('world binds only E and renders NPC and encounter names but no companion label',()=>{const world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8'),app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.doesNotMatch(world,/Key[FGT]/);assert.match(world,/if\(!ev.repeat\)interactionRef.current/);assert.match(world,/nameplate\(n.name,n.role/);assert.match(world,/nameplate\(e.name/);assert.match(world,/petGroup\.add\(pet\)/);assert.doesNotMatch(world,/petLabel/);assert.match(app,/interactionKey\(current\)!==interactionKey\(target\)/);assert.doesNotMatch(app,/<kbd>[FGT]<\/kbd>/);});
}

// ===== inventory =====
{
const { test } = _module0;
const assert = _module1.default;
const { ITEMS, RESOURCES, emptyBag, gather, nearestResource, rewardTrophy, itemCount, GATHER_RANGE } = _module4;
const { START, OBSTACLES, WORLD_LIMIT } = _module14;
test('new inventory is independent and empty',()=>{const a=emptyBag(),b=emptyBag();assert.equal(itemCount(a),0);assert.notEqual(a.items,b.items);assert.notEqual(a.gathered,b.gathered);});
test('resource nodes are distinct, accessible, and correctly typed',()=>{assert.equal(new Set(RESOURCES.map(r=>r.id)).size,6);for(const r of RESOURCES){assert.ok(r.kind in ITEMS);assert.ok(Math.abs(r.x)<WORLD_LIMIT&&Math.abs(r.z)<WORLD_LIMIT);assert.ok(OBSTACLES.every(o=>Math.hypot(r.x-o.x,r.z-o.z)>o.radius+.42));assert.equal(nearestResource(r,[])?.id,r.id);}assert.equal(nearestResource(START,[]),null);});
test('gathering outside range, invalid ids and malformed positions do not award items',()=>{const a=emptyBag();const r=RESOURCES[0];assert.equal(gather(a,r.id,{x:r.x+GATHER_RANGE+.01,z:r.z}),a);assert.equal(gather(a,'unknown',r),a);assert.equal(gather(a,r.id,{x:NaN,z:r.z}),a);});
test('gathering adds correct quantities, consumes the node and never mutates old state',()=>{const a=emptyBag(),r=RESOURCES[0];const b=gather(a,r.id,r);assert.equal(b.items.wood,3);assert.equal(itemCount(a),0);assert.deepEqual(a.gathered,[]);assert.equal(nearestResource(r,b.gathered),null);assert.equal(gather(b,r.id,r),b);});
test('separate nodes of same material stack without duplication',()=>{let b=emptyBag();for(const r of RESOURCES)b=gather(b,r.id,r);assert.deepEqual(b.items,{wood:6,ore:4,herb:4});assert.equal(b.gathered.length,6);assert.equal(itemCount(b),14);for(const r of RESOURCES)assert.equal(gather(b,r.id,r),b);});
test('first victories grant distinct trophies only once',()=>{let b=emptyBag();b=rewardTrophy(b,'moss');assert.equal(b.items.mossEssence,1);assert.equal(rewardTrophy(b,'moss'),b);b=rewardTrophy(b,'ember');assert.equal(b.items.fireEssence,1);assert.equal(rewardTrophy(b,'ember'),b);assert.equal(rewardTrophy(b,'unknown'),b);assert.equal(itemCount(b),2);});
test('trophies and gathering coexist, full reset clears both',()=>{let b=rewardTrophy(emptyBag(),'moss');for(const r of RESOURCES)b=gather(b,r.id,r);b=rewardTrophy(b,'ember');assert.equal(itemCount(b),16);assert.equal(Object.keys(b.items).length,5);const fresh=emptyBag();assert.equal(itemCount(fresh),0);assert.equal(fresh.rewarded.length,0);assert.equal(nearestResource(RESOURCES[0],fresh.gathered)?.id,RESOURCES[0].id);});
}

// ===== loot =====
{
const test = _module0.default;
const assert = _module1.default;
const {ENEMIES,createBattle,act,claimVictory,XP_REWARDS} = _module6;
const {LOOT_RULES,huntReward,grantHuntLoot,repeatGold,huntGold,huntMaterials} = _module10;
const {ITEMS} = _module4;
const {goldBalance,trade} = _module3;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY,PRE_LOOT_SAVE_KEY} = _module2;
const victory=(s,id,roll=0,card=.99)=>({...createBattle(id,s.progress),status:'victory',enemyHp:0,captureRoll:card,lootRoll:roll});
function claim(s,b){s.bag=grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);s.cleared=[...s.progress.defeated];s.battle=null;}
test('all 26 species have valid material tables, repeat gold is 20% of original',()=>{assert.deepEqual(Object.keys(LOOT_RULES).sort(),Object.keys(ENEMIES).sort());for(const [id,r] of Object.entries(LOOT_RULES)){assert.ok(ITEMS[r.item]&&r.chance>0&&r.chance<1&&r.amount>0);assert.equal(repeatGold(id),Math.floor(XP_REWARDS[id]/10));}});
test('first moss and ember rewards stay guaranteed once, subsequent loot uses its own roll',()=>{const s=freshSnapshot('clearing');for(const id of ['moss','ember']){const item=LOOT_RULES[id].item,b=victory(s,id,.99);assert.equal(huntReward(s.progress,b,s.bag).items[item],1);claim(s,b);assert.equal(s.bag.items[item],1);const xp=s.progress.xp,gold=goldBalance(s.bag,s.progress);claim(s,victory(s,id,0));assert.equal(s.bag.items[item],2);assert.equal(s.progress.xp,xp);assert.equal(goldBalance(s.bag,s.progress),gold+repeatGold(id));claim(s,victory(s,id,LOOT_RULES[id].chance));assert.equal(s.bag.items[item],2);assert.deepEqual(s.bag.hunts[id],{wins:3,repeats:2,drops:1});}assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('all other first and repeat material rolls match preview, including exact threshold',()=>{for(const id of Object.keys(ENEMIES).filter(id=>!['moss','ember'].includes(id))){const s=freshSnapshot('clearing'),r=LOOT_RULES[id],b=victory(s,id,0);assert.equal(huntReward(s.progress,b,s.bag).items[r.item],r.amount);claim(s,b);assert.equal(s.bag.items[r.item],r.amount);claim(s,victory(s,id,r.chance));assert.equal(s.bag.items[r.item],r.amount);claim(s,victory(s,id,r.chance-0.00001));assert.equal(s.bag.items[r.item],2*r.amount);assert.equal(huntGold(s.bag.hunts),2*repeatGold(id));assert.equal(huntMaterials(s.bag.hunts)[r.item],2*r.amount);}});
test('defeat grants nothing; card and loot rolls independent and survive real rounds and saves',()=>{const s=freshSnapshot('clearing');let b={...createBattle('moss',s.progress),captureRoll:.99,lootRoll:.123};assert.equal(grantHuntLoot(s.bag,s.progress,b),s.bag);assert.equal(grantHuntLoot(s.bag,s.progress,{...b,status:'defeat'}),s.bag);for(let i=0;i<60&&b.status==='active';i++){b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.lootRoll,.123);s.battle=b;assert.equal(decodeSave(encodeSave(s)).battle.lootRoll,.123);}assert.equal(b.status,'victory');const before=huntReward(s.progress,b,s.bag);const restored=decodeSave(encodeSave(s));assert.deepEqual(huntReward(restored.progress,restored.battle,restored.bag),before);claim(s,b);assert.equal(s.progress.cards.length,1);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('repeat gold and materials are spendable and ledger balances validated',()=>{const s=freshSnapshot('clearing');claim(s,victory(s,'stone'));claim(s,victory(s,'stone'));s.bag=trade(s.bag,s.progress,'ore','sell',true,1);s.bag=trade(s.bag,s.progress,'herb','buy',true,5);assert.deepEqual(decodeSave(encodeSave(s)),s);for(const mutate of [s=>s.bag.items.ore++,s=>s.bag.hunts.stone.drops=3,s=>s.bag.hunts.stone.repeats=3,s=>s.bag.hunts.stone.repeats=0,s=>s.bag.hunts.spark={wins:1,repeats:1,drops:1}]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>decodeSave(encodeSave(bad)));}});
test('schema 14 migrates into separate slot, pending battle has stable fallback, old data exact',()=>{const s=freshSnapshot('clearing');s.battle={...createBattle('moss',s.progress),captureRoll:.12};const old=JSON.stringify({schema:14,...s}),m=new Map([[PRE_LOOT_SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(loadSave(port).snapshot,s);assert.ok(writeSave(port,s));assert.equal(m.get(PRE_LOOT_SAVE_KEY),old);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,s);const bad={...s,battle:{...s.battle,lootRoll:1}};assert.throws(()=>decodeSave(encodeSave(bad)));assert.throws(()=>decodeSave(JSON.stringify({schema:14,...s,battle:{...s.battle,lootRoll:.2}})));});
}

// ===== market-crafting =====
{
const {test} = _module0;
const assert = _module1.default;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {goldBalance,trade,potionCount,tradeCount,price,MARKET_ITEMS} = _module3;
const {RECIPES,craft,FORGE,equip,withGear,weaponSkill} = _module7;
const {createBattle,act,claimVictory: claimVictoryWithRoll,extraCooldown,scaledBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {rewardTrophy} = _module4;
const {actionDetails} = _module20;
const ids=['runeblade','runeguard','starcore','oathring'];
function funded(){const s=freshSnapshot();for(const id of ['moss','ember','spark','stone','gale','fern','moon']){s.progress=claimVictory(s.progress,finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);}return s;}
function buyRecipe(s,id){for(const [k,n] of Object.entries(RECIPES[id].cost))s.bag=trade(s.bag,s.progress,k,'buy',true,n);}
test('bulk purchases and sales use exact totals for materials and potions',()=>{const s=funded(),start=goldBalance(s.bag,s.progress);for(const id of ['silver','rune','potion']){s.bag=trade(s.bag,s.progress,id,'buy',true,5);assert.equal(tradeCount(s.bag,id),5);s.bag=trade(s.bag,s.progress,id,'sell',true,5);assert.equal(tradeCount(s.bag,id),0);}assert.equal(goldBalance(s.bag,s.progress),start-5*(9+14+6));assert.equal(potionCount(s.bag),0);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('bulk trade is atomic, cannot exceed balance or inventory and rejects invalid quantities',()=>{const s=freshSnapshot(),b=s.bag;for(const n of [0,-1,1.5,NaN,Infinity,11])assert.equal(trade(b,s.progress,'wood','buy',true,n),b);assert.equal(trade(b,s.progress,'silver','buy',true,5),b);assert.equal(trade(b,s.progress,'wood','buy',false,5),b);assert.equal(trade(b,s.progress,'mossEssence','buy',true,1),b);s.bag=trade(b,s.progress,'wood','buy',true,5);assert.equal(goldBalance(s.bag,s.progress),0);assert.equal(trade(s.bag,s.progress,'wood','sell',true,10),s.bag);});
test('each new recipe consumes its own materials exactly, remains unique and forge-only',()=>{for(const id of ids){const s=funded();assert.equal(craft(s.bag,id,FORGE),s.bag);buyRecipe(s,id);const old=s.bag;assert.equal(craft(old,id,FORGE,'clearing'),old);s.bag=craft(old,id,FORGE);assert.notEqual(s.bag,old);for(const [k,n] of Object.entries(RECIPES[id].cost))assert.equal(s.bag.items[k]??0,old.items[k]-n);assert.equal(craft(s.bag,id,FORGE),s.bag);assert.deepEqual(decodeSave(encodeSave(s)),s);}});
test('runeblade skill is independent and survives a mid-battle reload',()=>{const s=funded();buyRecipe(s,'runeblade');s.bag=craft(s.bag,'runeblade',FORGE);trainGearUser(s,26);s.bag=equip(s.bag,'aqua','runeblade',s.progress);const rule=weaponSkill(s.bag.equipment.aqua);assert.equal(rule.name,'Рунный разрез');assert.match(actionDetails('aqua','weapon',s.bag.equipment.aqua),/Базовый урон: 54 ед\./);s.zone='clearing';s.position={...freshSnapshot('clearing').position};s.battle=act(createBattle('stone',s.progress,s.team,{},s.bag.equipment),'weapon');assert.equal(extraCooldown(s.battle.team[0],'weapon'),rule.cd);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('new equipment stats are separate and do not change max HP',()=>{const b=scaledBeast('aqua',0),next=withGear(b,{weapon:'runeblade',armor:'runeguard',crystal:'starcore',accessory:'oathring'});assert.equal(next.attack,b.attack+20);assert.equal(next.defense,b.defense+16);assert.equal(next.hp,b.hp);});
test('valid prior save backed up once, new economy tampering rejected',()=>{const s=funded(),old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};s.bag=trade(s.bag,s.progress,'silver','buy',true,5);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.32-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.32-backup'),old);s.bag.items.silver++;assert.equal(writeSave(port,s),false);assert.throws(()=>decodeSave(encodeSave(s)));});
test('all market goods have a positive non-profitable resale price',()=>{for(const id of MARKET_ITEMS){assert.ok(price(id,'sell')>0);assert.ok(price(id,'buy')>price(id,'sell'));}});
}

// ===== numeric-hints-exploration =====
{
const {test} = _module0;
const assert = _module1.default;
const {BEASTS,scaledBeast,damage,createBattle,act,MOVES} = _module6;
const {actionDetails,passiveDetails} = _module20;
const {withGear} = _module7;
const {RARITIES} = _module15;
const {rarityColor} = _module12;
const {RARE_FOREST_RESOURCES,FOREST_RESOURCES,gather,nearestResource,resourcesFor} = _module4;
const {questProgress} = _module5;
const {freePoint,gateFor,encountersFor} = _module14;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const actor=withGear(scaledBeast('basalt',400),{weapon:'runeblade',crystal:'starcore'});
test('current attack, equipment and elemental target determine displayed damage',()=>{const target=BEASTS.ember;const base=Math.round(actor.attack*MOVES.basalt.skill.power);assert.ok(actionDetails('basalt','skill',undefined,0,false,{actor}).includes(`Базовый урон: ${base} ед.`));assert.ok(actionDetails('basalt','skill',undefined,0,false,{actor,target}).includes(`≈${damage(actor,target,1.6,true)} ед.`));assert.ok(actionDetails('basalt','weapon',{weapon:'runeblade'},0,false,{actor,target}).includes(`≈${damage(actor,target,2,false)} ед.`));assert.notEqual(actionDetails('basalt','skill'),actionDetails('basalt','skill',undefined,0,false,{actor}));});
test('plain attack estimate matches an unguarded neutral combat hit',()=>{const b=createBattle('moss');const estimate=damage(b.ally,b.enemy);assert.match(actionDetails('aqua','attack',undefined,0,false,{actor:b.ally,target:b.enemy}),new RegExp(`≈${estimate} ед`));const next=act(b,'attack');assert.equal(b.enemyHp-next.enemyHp,estimate);});
test('healing, shields, regeneration and passive thresholds use current max HP',()=>{const moon=scaledBeast('moon',400),stone=scaledBeast('stone',400),aqua=scaledBeast('aqua',400),quartz=scaledBeast('quartz',400);assert.ok(actionDetails('moon','heavy',undefined,0,false,{actor:moon}).includes(`Лечение: до ${Math.round(moon.hp*.1)} HP`));assert.ok(actionDetails('quartz','ward',undefined,0,false,{actor:quartz}).includes(`Щит: ${Math.round(quartz.hp*.25)} ед.`));assert.ok(passiveDetails('stone',stone).includes('ярость'));assert.ok(passiveDetails('aqua',aqua).includes(`до ${Math.round(aqua.hp*.08)} HP`));assert.ok(actionDetails('aqua','heavy',undefined,0,false,{actor:aqua}).includes(`до ${Math.round(aqua.hp*.04)} HP`));});
test('periodic damage and enemy skill reduction use the relevant target and actor',()=>{const a=BEASTS.ember,t=BEASTS.moss;const d=actionDetails('ember','skill',undefined,1,true,{actor:a,target:t});assert.ok(d.includes(`≈${damage(a,t,1.35*1.35/1.65,true)} ед.`));assert.ok(d.includes(`Горение: ${Math.max(1,Math.round(t.hp*.05))} урона HP`));assert.ok(d.includes('Осталось: 1'));const spark=BEASTS.spark;assert.ok(actionDetails('spark','heavy',undefined,0,false,{actor:spark,target:t,charge:2}).includes(`≈${damage(spark,t,1.9*1.3,true)} ед.`));});
test('six rarity labels have distinct readable colors on the dark panel',()=>{const colors=RARITIES.map(rarityColor);assert.equal(new Set(colors).size,6);const luminance=hex=>{const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};for(const c of colors)assert.ok((luminance(c)+.05)/(luminance('#203840')+.05)>=4.5);});
test('new resource nodes are accessible, unique, and cannot complete old guild task',()=>{const s=freshSnapshot();for(const r of RARE_FOREST_RESOURCES){assert.ok(freePoint(r,'forest'));assert.equal(gateFor(r,'forest'),null);assert.ok(encountersFor('forest').every(e=>Math.hypot(e.x-r.x,e.z-r.z)>2.8));assert.equal(nearestResource(r,s.bag.gathered,'forest')?.id,r.id);assert.equal(gather(s.bag,r.id,r,'clearing'),s.bag);s.bag=gather(s.bag,r.id,r,'forest');assert.equal(gather(s.bag,r.id,r,'forest'),s.bag);}assert.deepEqual(s.bag.items,{silver:4,rune:4});assert.equal(questProgress('forestSupplies',s.bag,s.progress),0);for(const r of FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');assert.equal(questProgress('forestSupplies',s.bag,s.progress),6);assert.equal(resourcesFor('forest').length,10);});
test('rare materials survive reload; old snapshot backup is exact and tampering is rejected',()=>{const s=freshSnapshot(),old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const r of RARE_FOREST_RESOURCES)s.bag=gather(s.bag,r.id,r,'forest');assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.33-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);const latest=m.get(SAVE_KEY);s.bag.items.rune++;assert.equal(writeSave(port,s),false);assert.equal(m.get(SAVE_KEY),latest);});
}

// ===== progression-weapon =====
{
const {freshTactics} = _module6;
const {test} = _module0;
const assert = _module1.default;
const {ACTIVE_SKILLS,BEASTS,PASSIVES,combatDamage,damage,act,createBattle,extraCooldown,hasWeaponSkill,switchBeast,claimVictory: claimVictoryWithRoll,initialProgress,scaledBeast,saveHealth,currentHp,restoreHealth} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {RESOURCES,gather} = _module4;
const {FORGE,craft,equip,unequip} = _module7;
test('all beasts have three active skills and exactly one passive; removed quick cannot act',()=>{assert.equal(ACTIVE_SKILLS.length,3);assert.deepEqual(Object.keys(PASSIVES).sort(),Object.keys(BEASTS).sort());const b=createBattle('stone');assert.equal(act(b,'quick'),b);});
test('ordinary damage no longer has hidden passive multipliers; passive costs no energy',()=>{for(const a of Object.values(BEASTS))for(const b of Object.values(BEASTS))assert.equal(combatDamage(a,b,1.65,true),damage(a,b,1.65,true));const f=createBattle('ember',0,'moss');const n=act(f,'ward');assert.equal(n.energy,1);assert.equal(n.tactics.allies.moss.regen,2);});
test('weapon ability needs equipped weapon, spends energy, has independent cooldown',()=>{const naked=createBattle('stone');assert.equal(act(naked,'weapon'),naked);let b=createBattle('stone',0,'aqua',{}, {aqua:{weapon:'claws'}});assert.ok(hasWeaponSkill(b.ally));const hit=act(b,'weapon');assert.equal(hit.enemyHp,b.enemyHp-combatDamage(b.ally,b.enemy,1.8)-Math.max(1,Math.round(b.enemy.hp*.04)));assert.equal(hit.energy,0);assert.equal(extraCooldown(hit.team[0],'weapon'),2);assert.equal(act(hit,'weapon'),hit);assert.equal(hit.cooldown,0);b=act(hit,'attack');assert.equal(extraCooldown(b.team[0],'weapon'),1);b=act(b,'attack');assert.equal(extraCooldown(b.team[0],'weapon'),0);});
test('weapon skill follows item between beasts and is unavailable after unequip',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);s.bag=equip(s.bag,'aqua','claws',['aqua','moss']);let b=createBattle('stone',0,['aqua','moss'],{},s.bag.equipment);b=act(b,'weapon');b=switchBeast(b,'moss');assert.equal(act(b,'weapon'),b);assert.equal(extraCooldown(b.team[0],'weapon'),1);s.bag=unequip(s.bag,'aqua','weapon');s.bag=equip(s.bag,'moss','claws',['aqua','moss']);b=createBattle('stone',0,['aqua','moss'],{},s.bag.equipment);assert.equal(act(b,'weapon'),b);b=switchBeast(b,'moss');assert.ok(hasWeaponSkill(b.ally));assert.notEqual(act(b,'weapon'),b);});
test('individual XP divided only among deployed beasts; new capture starts at native level',()=>{const p={xp:100,cards:['aqua','moss','ember'],defeated:['moss','ember'],beastXp:{aqua:40,moss:0,ember:40}};let b=createBattle('wisp',p,p.cards);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=switchBeast(b,'moss');b=finishFixture({...b,enemyHp:1},'attack');const next=claimVictory(p,b);assert.equal(next.xp,170);assert.deepEqual(next.beastXp,{aqua:75,moss:35,ember:40,wisp:80});assert.equal(scaledBeast('wisp',next).level,3);assert.equal(claimVictory(next,b),next);const h=saveHealth({},b);assert.equal(currentHp('moss',next,h),b.allyHp);});
test('legacy schema 2 migration preserves levels and HP, retires old quick cooldown and backs up raw save',()=>{const s=freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss']};s.bag.rewarded=['moss'];s.bag.items.mossEssence=1;s.cleared=['moss'];s.team=['aqua','moss'];s.health={aqua:31,moss:40};s.battle=createBattle('ember',40,s.team,s.health);delete s.battle.deployed;s.battle.team[0].extraCooldowns={quick:1};s.battle.lastAction='quick';const raw=JSON.stringify({schema:2,...s});const n=decodeSave(raw);assert.deepEqual(n.progress.beastXp,{aqua:40,moss:40});assert.deepEqual(n.health,s.health);assert.equal(n.battle.ally.level,2);assert.equal(n.battle.lastAction,null);assert.equal(n.battle.team[0].extraCooldowns,undefined);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},n));assert.equal(m.get(SAVE_KEY+'.v0.0.9-backup'),raw);assert.deepEqual(decodeSave(encodeSave(n)),n);});
test('weapon cooldown and deployed roster survive save; unowned XP rejected',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=equip(craft(s.bag,'claws',FORGE),'aqua','claws',s.progress.cards);s.battle=act(createBattle('stone',s.progress,s.team,s.health,s.bag.equipment),'weapon');assert.deepEqual(decodeSave(encodeSave(s)),s);s.progress.beastXp.moss=1;assert.throws(()=>decodeSave(encodeSave(s)));});
test('fresh progression can clear both initial encounters without automatic health refill',()=>{let p=initialProgress,h={};for(const id of ['moss','ember']){h=restoreHealth(p.cards,p,h);let b=createBattle(id,p,['aqua'],h);for(let i=0;i<80&&b.status==='active';i++)b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.status,'victory');h=saveHealth(h,b);p=claimVictory(p,b);}assert.equal(scaledBeast('aqua',p).level,3);assert.equal(scaledBeast('moss',p).level,1);assert.equal(scaledBeast('ember',p).level,2);});
}

// ===== quests =====
{
const {test} = _module0;
const assert = _module1.default;
const {QUESTS,QUEST_IDS,LEGACY_QUEST_IDS,acceptQuest,claimQuest,questStatus,questProgress,questGold} = _module5;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY,SAVE_SCHEMA} = _module2;
const {goldBalance,trade,potionCount} = _module3;
const {act,createBattle,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
function win(s,id){s.progress=claimVictory(s.progress,finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
const roundtrip=s=>decodeSave(encodeSave(s));
test('guild only accepts known contracts once; no claims before accepting',()=>{const s=freshSnapshot('clearing'),b=s.bag;assert.equal(acceptQuest(b,'initiation',false),b);assert.equal(acceptQuest(b,'unknown',true),b);assert.equal(claimQuest(b,s.progress,'initiation',true),b);s.bag=acceptQuest(b,'initiation',true);assert.equal(acceptQuest(s.bag,'initiation',true),s.bag);assert.equal(questStatus('initiation',s.bag,s.progress),'active');assert.equal(claimQuest(s.bag,s.progress,'initiation',true),s.bag);assert.deepEqual(roundtrip(s),s);});
test('permanent victories count retroactively even after training reset',()=>{const s=freshSnapshot('clearing');win(s,'moss');assert.equal(questProgress('initiation',s.bag,s.progress),1);win(s,'ember');s.cleared=[];assert.equal(questStatus('initiation',s.bag,s.progress),'available');s.bag=acceptQuest(s.bag,'initiation',true);assert.equal(questStatus('initiation',s.bag,s.progress),'ready');assert.equal(claimQuest(s.bag,s.progress,'initiation',false),s.bag);const before=goldBalance(s.bag,s.progress);s.bag=claimQuest(s.bag,s.progress,'initiation',true);assert.equal(goldBalance(s.bag,s.progress),before+25);assert.equal(questStatus('initiation',s.bag,s.progress),'claimed');assert.equal(claimQuest(s.bag,s.progress,'initiation',true),s.bag);assert.deepEqual(roundtrip(s),s);});
test('gathering and crafting count permanent history not current stock',()=>{const s=freshSnapshot('clearing');for(const id of ['supplies','forge'])s.bag=acceptQuest(s.bag,id,true);s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.equal(questProgress('supplies',s.bag,s.progress),0);for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);assert.equal(questStatus('supplies',s.bag,s.progress),'ready');assert.equal(questStatus('forge',s.bag,s.progress),'ready');for(const id of ['supplies','forge'])s.bag=claimQuest(s.bag,s.progress,id,true);assert.equal(questGold(s.bag),40);assert.deepEqual(roundtrip(s),s);});
test('forest and tower contracts count only named enemies',()=>{const s=freshSnapshot('clearing');for(const id of ['forest','seals'])s.bag=acceptQuest(s.bag,id,true);win(s,'moss');win(s,'ember');for(const id of ['fern','wisp','sentinel'])win(s,id);assert.equal(questProgress('forest',s.bag,s.progress),1);assert.equal(questProgress('seals',s.bag,s.progress),2);assert.equal(claimQuest(s.bag,s.progress,'seals',true),s.bag);for(const id of ['moon','obsidian','storm'])win(s,id);for(const id of ['forest','seals'])s.bag=claimQuest(s.bag,s.progress,id,true);assert.equal(questGold(s.bag),125);assert.deepEqual(roundtrip(s),s);});
test('quest reward is spendable and gold ledger survives reload',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=acceptQuest(s.bag,'supplies',true);s.bag=claimQuest(s.bag,s.progress,'supplies',true);for(let i=0;i<4;i++)s.bag=trade(s.bag,s.progress,'potion','buy',true);assert.equal(goldBalance(s.bag,s.progress),2);assert.equal(potionCount(s.bag),4);assert.deepEqual(roundtrip(s),s);});
test('invalid quest ledger rejects unknown duplicate premature or unaccepted claims',()=>{for(const quests of [{accepted:['unknown'],claimed:[]},{accepted:['forge','forge'],claimed:[]},{accepted:['forge'],claimed:['forge']},{accepted:[],claimed:['forge']}]){const s=freshSnapshot('clearing');s.bag.quests=quests;assert.throws(()=>roundtrip(s));}});
test('schema 7 economy and active battle migrate with exact previous backup',()=>{const s=freshSnapshot('clearing');s.bag=trade(s.bag,s.progress,'potion','buy',true);s.battle=act(createBattle('moss'),'skill');const raw=JSON.stringify({schema:7,...s}),loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(writeSave(port,loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.15-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,SAVE_SCHEMA);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);});
test('all five contracts sum to 190 gold and reset clears ledger',()=>{assert.equal(LEGACY_QUEST_IDS.length,5);const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE);for(const id of ['moss','ember','fern','moon','wisp','sentinel','obsidian','storm'])win(s,id);for(const id of LEGACY_QUEST_IDS){s.bag=acceptQuest(s.bag,id,true);s.bag=claimQuest(s.bag,s.progress,id,true);}assert.equal(questGold(s.bag),190);assert.deepEqual(roundtrip(s),s);assert.equal(questGold(freshSnapshot('clearing').bag),0);});
}

// ===== renewable-resources =====
{
const test = _module0.default;
const assert = _module1.default;
const {readFileSync} = _module8;
const {ALL_RESOURCES, RESOURCES, FOREST_RESOURCES, emptyBag, gatherRenewable, gather, resourceRemaining, depletedResources, RESOURCE_RESPAWN_SECONDS, gatheredInZone, nearestResource} = _module4;
const {freshSnapshot, encodeSave, decodeSave, loadSave, writeSave, PRE_RESOURCE_SAVE_KEY, SAVE_KEY} = _module2;
const {questProgress} = _module5;
const {freePoint,CITY_START} = _module14;
const now=1800000000000;
test('all 31 nodes have individual countdowns, exact boundary and unchanged quest history',()=>{
 let b=emptyBag();for(const r of ALL_RESOURCES){const zone=r.id.startsWith('grove-')?'grove':r.id.startsWith('ridge-')?'ridge':r.id.startsWith('valley-')?'valley':r.id.startsWith('forest-')?'forest':'clearing';const before=b.items[r.kind]??0;b=gatherRenewable(b,r.id,r,zone,now);const seconds=RESOURCE_RESPAWN_SECONDS[r.kind];assert.equal(resourceRemaining(b,r,now),seconds);assert.equal(b.items[r.kind],before+r.amount);assert.equal(gatherRenewable(b,r.id,r,zone,now+seconds*1000-1),b);assert.equal(nearestResource(r,depletedResources(b,now),zone),null);b=gatherRenewable(b,r.id,r,zone,now+seconds*1000);assert.equal(b.items[r.kind],before+2*r.amount);assert.equal(b.resourceHarvests[r.id].count,2);}
 assert.equal(b.gathered.length,31);assert.equal(gatheredInZone('clearing',b.gathered),6);assert.equal(questProgress('forestSupplies',b,freshSnapshot().progress),6);
});
test('renewable gathering rejects invalid zone, distance and time',()=>{const b=emptyBag(),r=RESOURCES[0];for(const [p,z,t] of [[r,'city',now],[r,'forest',now],[{x:r.x+3,z:r.z},'clearing',now],[r,'clearing',NaN],[r,'clearing',-1]])assert.equal(gatherRenewable(b,r.id,p,z,t),b);});
test('save roundtrip reconciles repeated resource totals and retains countdowns',()=>{const s=freshSnapshot('clearing'),r=RESOURCES[0];s.bag=gatherRenewable(s.bag,r.id,r,'clearing',now);const ready=now+RESOURCE_RESPAWN_SECONDS[r.kind]*1000;s.bag=gatherRenewable(s.bag,r.id,r,'clearing',ready);const restored=decodeSave(encodeSave(s));assert.deepEqual(restored,s);assert.equal(resourceRemaining(restored.bag,r,ready+1000),89);assert.equal(resourceRemaining(restored.bag,r,ready+90000),0);assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,items:{wood:7}}})));assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,resourceHarvests:{[r.id]:{count:2,readyAt:-1}}}})));});
test('schema 15 legacy gathered nodes return immediately and previous slot remains exact',()=>{const s=freshSnapshot('clearing'),r=RESOURCES[0];s.bag=gather(s.bag,r.id,r);const raw=JSON.stringify({schema:15,...s}),m=new Map([[PRE_RESOURCE_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const loaded=loadSave(port);assert.equal(loaded.status,'loaded');assert.deepEqual(loaded.snapshot,s);assert.equal(resourceRemaining(loaded.snapshot.bag,r,now),0);loaded.snapshot.bag=gatherRenewable(loaded.snapshot.bag,r.id,r,'clearing',now);assert.equal(loaded.snapshot.bag.items.wood,6);assert.equal(loaded.snapshot.bag.resourceHarvests[r.id].count,2);assert.ok(writeSave(port,loaded.snapshot));assert.equal(m.get(PRE_RESOURCE_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,loaded.snapshot);});
test('repeat gathering never increments unique quest history or grants quest credit from purchases',()=>{const s=freshSnapshot(),r=FOREST_RESOURCES[0];for(let i=0;i<5;i++)s.bag=gatherRenewable(s.bag,r.id,r,'forest',now+i*90000);assert.equal(questProgress('forestSupplies',s.bag,s.progress),1);assert.equal(questProgress('supplies',s.bag,s.progress),0);assert.equal(s.bag.items.wood,20);});
test('camp UI removed; defeat goes to safe city, full rest only at inn',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8'),css=styleSource(),quests=readFileSync(new URL('../src/game/quests.ts',import.meta.url),'utf8');for(const code of [app,world,css,quests])assert.doesNotMatch(code,/лагер|\bcamp\b|atCamp/i);assert.match(app,/else\{setTeam\(t=>normalizeSquad\(t\)\);setZone\('city'\);position.current=\{\.\.\.CITY_START\}/);assert.match(app,/cityNpc.id==='inn'&&<><button className="primary" disabled=\{!needsRest\}/);assert.equal((app.match(/restoreHealth\(/g)||[]).length,1);assert.ok(freePoint(CITY_START,'city'));assert.match(app,/gathered=\{depleted\}/);});
}

// ===== save =====
{
const {test} = _module0;
const assert = _module1.default;
const {freshSnapshot,encodeSave,decodeSave,loadSave,writeSave,SAVE_KEY} = _module2;
const {act,createBattle,claimVictory: claimVictoryWithRoll,saveHealth,restoreHealth,switchBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {RESOURCES,gather,rewardTrophy} = _module4;
const {FORGE,RECIPES,craft,equip} = _module7;
const {START,TOWER_START} = _module14;
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};}
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember']){s.health=restoreHealth(s.progress.cards,s.progress,s.health);let b=createBattle(id,s.progress,s.team,s.health);while(b.status==='active')b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.status,'victory');s.health=saveHealth(s.health,b);s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}for(const id of ['claws','armor','crystal','charm']){s.bag=craft(s.bag,id,FORGE);s.bag=equip(s.bag,'aqua',id,s.progress.cards);}s.team=['aqua','ember','moss'];s.zone='tower';s.position={...TOWER_START};return s;}
const roundtrip=s=>decodeSave(encodeSave(s));
test('new save is independent and round trips',()=>{const s=freshSnapshot('clearing');assert.deepEqual(roundtrip(s),s);s.progress.cards.push('moss');assert.deepEqual(freshSnapshot('clearing').progress.cards,['aqua']);});
test('full progression, gear, HP and tower position are restored',()=>{const s=prepared();assert.equal(s.progress.xp,100);assert.equal(s.bag.crafted.length,4);s.position={x:2,z:5};assert.deepEqual(roundtrip(s),s);});
test('active battle retains turn, team, individual HP, energy and cooldown',()=>{const s=prepared();s.battle=createBattle('wisp',s.progress,s.team,s.health,s.bag.equipment);s.battle=act(s.battle,'skill');s.battle=switchBeast(s.battle,'ember');assert.equal(s.battle.status,'active');const loaded=roundtrip(s);assert.deepEqual(loaded,s);assert.deepEqual(act(loaded.battle,'guard'),act(s.battle,'guard'));});
test('unclaimed victory survives reload and rewards can be claimed only once',()=>{let s=prepared();s.health=restoreHealth(s.progress.cards,s.progress,s.health);let b=createBattle('wisp',s.progress,s.team,s.health,s.bag.equipment);while(b.status==='active')b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');assert.equal(b.status,'victory');s.battle=b;s=roundtrip(s);assert.equal(s.progress.xp,100);assert.equal(s.battle.status,'victory');s.health=saveHealth(s.health,s.battle);s.progress=claimVictory(s.progress,s.battle);s.cleared.push('wisp');assert.equal(claimVictory(s.progress,s.battle),s.progress);s.battle=null;assert.deepEqual(roundtrip(s),s);assert.equal(s.progress.xp,170);});
test('defeat is restored without granting rewards or restoring HP',()=>{const s=freshSnapshot('clearing');let b=createBattle('ember',0,'aqua',{aqua:1});s.health={aqua:1};b=act(b,'attack');assert.equal(b.status,'defeat');s.battle=b;assert.deepEqual(roundtrip(s),s);});
test('training repeat keeps original victory history and does not restore depleted resources',()=>{const s=prepared();s.zone='clearing';s.position={...START};s.cleared=[];assert.deepEqual(roundtrip(s),s);assert.equal(gather(s.bag,RESOURCES[0].id,RESOURCES[0]),s.bag);});
test('invalid coordinates recover to safe spawn; invalid zone is rejected',()=>{const s=prepared();s.position={x:999,z:999};assert.deepEqual(roundtrip(s).position,TOWER_START);s.zone='unknown';assert.throws(()=>roundtrip(s));});
test('invalid data, unknown schema and inconsistent inventory are rejected',()=>{const s=prepared();assert.throws(()=>decodeSave('{'));assert.throws(()=>decodeSave(JSON.stringify({...s,schema:999})));s.bag.items.ore=9;assert.throws(()=>roundtrip(s));});
test('storage read/write, reload and reset to a new game',()=>{const storage=memory();assert.equal(loadSave(storage).status,'new');const s=prepared();assert.equal(writeSave(storage,s),true);assert.deepEqual(loadSave(storage),{snapshot:s,status:'loaded'});assert.equal(writeSave(storage,freshSnapshot('clearing')),true);assert.deepEqual(loadSave(storage).snapshot,freshSnapshot('clearing'));});
test('corrupt save stays untouched on read and denied storage does not crash',()=>{const storage=memory();storage.setItem(SAVE_KEY,'corrupt');assert.equal(loadSave(storage).status,'invalid');assert.equal(storage.getItem(SAVE_KEY),'corrupt');const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};assert.equal(loadSave(denied).status,'unavailable');assert.equal(writeSave(denied,freshSnapshot('clearing')),false);});
test('unknown cards and invalid equipment are rejected',()=>{const s=prepared();s.team=['unknown'];assert.throws(()=>roundtrip(s));const q=prepared();q.bag.equipment.moss={weapon:'claws'};assert.throws(()=>roundtrip(q));});
}

// ===== story-chain =====
{
const {test} = _module0;
const assert = _module1.default;
const {STORY_STEPS,storyStep,storyReady,storyGold,advanceStory,validStoryStep} = _module21;
const {freshSnapshot,decodeSave,encodeSave,writeSave,SAVE_KEY} = _module2;
const {goldBalance,trade} = _module3;
const {TOWER_ZONES,encountersFor} = _module14;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
const {readFileSync} = _module8;
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function completed(){const s=freshSnapshot();for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','fern','moon',...TOWER_ZONES.flatMap(z=>encountersFor(z).map(e=>e.id))])win(s,id);s.bag=craft(s.bag,'claws',FORGE,'city');return s;}
const advance=(s,step,npc=STORY_STEPS[step].npc)=>{s.bag=advanceStory(s.bag,s.progress,npc,step,true,false);};
test('first mentor conversation accepts existing contract without duplicating it',()=>{const s=freshSnapshot();assert.equal(storyStep(s.bag),0);advance(s,0);assert.equal(storyStep(s.bag),1);assert.deepEqual(s.bag.quests.accepted,['initiation']);assert.equal(storyGold(s.bag),0);assert.equal(storyReady(1,s.bag,s.progress),false);const b=s.bag;advance(s,0);assert.equal(s.bag,b);});
test('story cannot skip steps or advance at wrong NPC, away from NPC or in combat',()=>{const s=completed();const b=s.bag;for(const args of [['mentor',2,true,false],['smith',0,true,false],['mentor',0,false,false],['mentor',0,true,true]])assert.equal(advanceStory(b,s.progress,...args),b);});
test('new campaign requires victories, crafting, forest and tower before corresponding dialogues',()=>{const s=freshSnapshot();advance(s,0);for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);s.bag=craft(s.bag,'claws',FORGE,'city');assert.equal(storyReady(1,s.bag,s.progress),false);win(s,'moss');win(s,'ember');advance(s,1);assert.equal(storyStep(s.bag),2);assert.equal(storyReady(2,s.bag,s.progress),false);win(s,'wisp');win(s,'sentinel');advance(s,2);assert.equal(storyReady(3,s.bag,s.progress),false);win(s,'fern');win(s,'moon');advance(s,3);assert.equal(storyStep(s.bag),4);assert.equal(storyReady(4,s.bag,s.progress),false);});
test('existing achievements count; all six dialogues save and finale pays once',()=>{const s=completed();const gold=goldBalance(s.bag,s.progress),port=memory(),old=JSON.stringify({schema:13,...s});port.setItem(SAVE_KEY,old);for(let i=0;i<STORY_STEPS.length;i++){assert.ok(storyReady(i,s.bag,s.progress));advance(s,i);assert.equal(storyStep(s.bag),i+1);assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(port.getItem(SAVE_KEY)),s);}assert.equal(goldBalance(s.bag,s.progress),gold+100);assert.equal(storyGold(s.bag),100);const b=s.bag;advance(s,5);assert.equal(s.bag,b);assert.equal(port.getItem(SAVE_KEY+'.v0.0.30-backup'),old);s.bag=trade(s.bag,s.progress,'wood','buy',true);assert.ok(writeSave(port,s));assert.equal(port.getItem(SAVE_KEY+'.v0.0.30-backup'),old);});
test('invalid story counters or claims without prerequisites are rejected before save',()=>{const s=freshSnapshot(),port=memory();assert.ok(writeSave(port,s));const raw=port.getItem(SAVE_KEY);for(const x of [-1,1.5,7,'6',null,2,6]){assert.equal(validStoryStep(x,s.bag,s.progress),false);s.bag.storyStep=x;assert.throws(()=>decodeSave(encodeSave(s)));assert.equal(writeSave(port,s),false);assert.equal(port.getItem(SAVE_KEY),raw);}});
test('story panel is present in journal, mentor and forge; advance checks actual city NPC and battle',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),forge=readFileSync(new URL('../src/components/Forge.tsx',import.meta.url),'utf8'),panel=readFileSync(new URL('../src/components/StoryPanel.tsx',import.meta.url),'utf8');assert.match(app,/!battle&&zone==='city'&&nearestCityNpc\(position.current,zone\)\?\.id===npc/);assert.match(app,/<StoryPanel bag=\{bag\} progress=\{progress\} zone=\{zone\}\/>/);assert.match(app,/npc="mentor"/);assert.match(forge,/npc="smith"/);assert.match(panel,/onAdvance\(step\)/);});
}

// ===== story-city-ui =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {NEW_GAME_START,CITY_NPCS,CITY_ANVIL,OBSTACLES,CITY_GATE,CITY_EXIT,nearestCityNpc,freePoint,gateFor,travelDestination,encountersFor,towerUnlocked,movePlayer} = _module14;
const {FORGE,atForge,craft,equip,WEAPON_SKILLS} = _module7;
const {RESOURCES,gather,rewardTrophy,emptyBag} = _module4;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY,PREVIOUS_SAVE_KEY} = _module2;
const {mentorChapter,acceptQuest,claimQuest,questStatus} = _module5;
const {BEASTS,MOVES,PASSIVES,act,createBattle,claimVictory: claimVictoryWithRoll,restoreHealth,saveHealth,switchBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {actionDetails,passiveDetails} = _module20;
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test('new campaign begins in a safe city point within mentor reach, with no battle',()=>{const s=freshSnapshot();assert.equal(s.zone,'city');assert.deepEqual(s.position,NEW_GAME_START);assert.equal(nearestCityNpc(s.position,s.zone).id,'mentor');assert.ok(freePoint(s.position,'city'));assert.deepEqual(s.team,['aqua']);assert.equal(s.battle,null);assert.deepEqual(decodeSave(encodeSave(s)),s);assert.equal(encountersFor('city').length,0);assert.equal(gateFor(s.position,'city'),null);});
test('Eira and anvil moved to first city only; all city NPCs are accessible',()=>{assert.equal(CITY_NPCS.filter(n=>n.id==='smith').length,1);assert.equal(nearestCityNpc(FORGE,'city').id,'smith');assert.equal(nearestCityNpc(FORGE,'city2'),null);assert.ok(freePoint(FORGE,'city'));assert.equal(freePoint(CITY_ANVIL,'city'),false);assert.equal(OBSTACLES.some(o=>o.kind==='forge'),false);assert.equal(atForge(FORGE,'clearing'),false);for(const n of CITY_NPCS)assert.ok(freePoint(n,'city'));});
test('crafting requires actual first-city forge; access to tower remains unchanged',()=>{let b=emptyBag();for(const r of RESOURCES)b=gather(b,r.id,r);for(const zone of ['clearing','forest','city2','tower'])assert.equal(craft(b,'claws',FORGE,zone),b);b=craft(b,'claws',FORGE,'city');assert.ok(b.crafted.includes('claws'));assert.equal(towerUnlocked(['moss','ember'],b.crafted),true);assert.equal(towerUnlocked(['moss'],b.crafted),false);});
test('mentor starts shared first contract and story follows permanent victories',()=>{const s=freshSnapshot();assert.equal(mentorChapter(s.bag,s.progress).canBegin,true);s.bag=acceptQuest(s.bag,'initiation',true);assert.equal(mentorChapter(s.bag,s.progress).canBegin,false);assert.equal(questStatus('initiation',s.bag,s.progress),'active');for(const id of ['moss','ember']){s.progress=claimVictory(s.progress,finishFixture({...createBattle(id,s.progress),enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}assert.equal(questStatus('initiation',s.bag,s.progress),'ready');assert.match(mentorChapter(s.bag,s.progress).text,/Эйру/);s.bag=claimQuest(s.bag,s.progress,'initiation',true);assert.equal(claimQuest(s.bag,s.progress,'initiation',true),s.bag);assert.deepEqual(decodeSave(encodeSave(s)),s);});
test('new story slot preserves previous data; invalid snapshot cannot overwrite valid record',()=>{const storage=memory(),old='old or invalid data kept for rollback';storage.setItem(PREVIOUS_SAVE_KEY,old);assert.equal(loadSave(storage).status,'new');const s=freshSnapshot();assert.ok(writeSave(storage,s));const raw=storage.getItem(SAVE_KEY);s.team=['unknown'];assert.equal(writeSave(storage,s),false);assert.equal(storage.getItem(SAVE_KEY),raw);assert.equal(storage.getItem(PREVIOUS_SAVE_KEY),old);assert.equal(loadSave(storage).status,'loaded');});
test('every innate and passive tooltip is sourced from the current move data; weapon details follow equipment',()=>{for(const id of Object.keys(BEASTS)){assert.match(passiveDetails(id),/Срабатывает автоматически/);for(const a of ['skill','heavy','ward']){const d=actionDetails(id,a,undefined,1);assert.match(d,/урон/);assert.match(d,/Расход: \d энергии/);assert.match(d,/Осталось: 1/);}}for(const [id,w] of Object.entries(WEAPON_SKILLS)){const d=actionDetails('aqua','weapon',{weapon:id},1);assert.match(d,/Базовый урон: \d+ ед\./);assert.ok(d.includes(`${w.cost} энергии`));}assert.match(actionDetails('aqua','weapon'),/кузнице/);assert.match(actionDetails('stone','guard'),/удалена/);});
test('tooltip is portalled outside clipped battle and overlay panels; disabled actions remain inspectable',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),tip=readFileSync(new URL('../src/components/SkillHint.tsx',import.meta.url),'utf8'),css=styleSource();assert.match(tip,/createPortal\(/);assert.match(tip,/document.body/);assert.match(tip,/role="tooltip"/);assert.match(tip,/onPointerEnter=/);assert.match(tip,/onPointerLeave=/);assert.match(tip,/focusable=\{disabled\}/);assert.match(css,/\.passive-hint\{[^}]*cursor:pointer/);assert.match(css,/\.skill-cell button:disabled\{pointer-events:none/);assert.match(readFileSync(new URL('../src/components/Collection.tsx',import.meta.url),'utf8'),/<BeastCard/);assert.match(readFileSync(new URL('../src/components/BeastCard.tsx',import.meta.url),'utf8'),/skills\.map/);assert.match(readFileSync(new URL('../src/game/cardPresentation.ts',import.meta.url),'utf8'),/MOVES\[id\]\[key\]/);assert.match(app,/const chapter=mentorChapter\(/);});
test('real first campaign route saves after every round, victory, craft and repeated battle',()=>{let s=freshSnapshot();const storage=memory();const check=()=>{assert.ok(writeSave(storage,s),`save failed ${s.zone} ${s.battle?.enemy.id??'world'} ${s.battle?.turn??''}`);assert.equal(loadSave(storage).status,'loaded');assert.deepEqual(loadSave(storage).snapshot,s);};s.bag=acceptQuest(s.bag,'initiation',true);check();let dest=travelDestination(CITY_EXIT,'city',false);s.zone=dest.zone;s.position=dest.position;check();for(const r of RESOURCES){s.bag=gather(s.bag,r.id,r);check();}const fight=id=>{s.health=restoreHealth(s.progress.cards,s.progress,s.health);s.battle=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);check();for(let i=0;i<80&&s.battle.status==='active';i++){const b=s.battle;if(!b.allyHp){s.battle=switchBeast(b,b.team.find(f=>f.hp>0).id);check();continue;}const score=n=>(n.status==='victory'?10000:0)+(b.enemyHp-n.enemyHp)*1.5+(n.allyHp-b.allyHp)*.6+(n.energy-b.energy)*2;s.battle=['attack','skill','heavy','ward','weapon','guard'].map(a=>act(b,a)).filter(n=>n!==b).sort((a,c)=>score(c)-score(a))[0];check();}assert.equal(s.battle.status,'victory');s.health=saveHealth(s.health,s.battle);s.progress=claimVictory(s.progress,s.battle);s.bag=rewardTrophy(s.bag,id);s.cleared=[...new Set([...s.cleared,id])];s.battle=null;check();};fight('moss');s.team=['aqua','moss'];fight('ember');dest=travelDestination(CITY_GATE,'clearing',false);s.zone=dest.zone;s.position=FORGE;s.bag=craft(s.bag,'claws',FORGE,'city');s.bag=equip(s.bag,'aqua','claws',s.progress.cards);s.bag=claimQuest(s.bag,s.progress,'initiation',true);check();s.zone='clearing';s.position={x:0,z:8};s.cleared=s.cleared.filter(id=>id!=='moss');fight('moss');});
}

// ===== tower-companion =====
{
const {test} = _module0;
const assert = _module1.default;
const {START,TOWER_START,TOWER_GATE,TOWER_EXIT,TOWER_ENCOUNTERS,TOWER_LIMIT,towerUnlocked,atGate,nearestEncounter,movePlayer,companionTarget,followCompanion,freePoint} = _module14;
const {BEASTS,act,switchBeast,createBattle,claimVictory: claimVictoryWithRoll,initialProgress,worldCompanion,leadTeam,restoreHealth,saveHealth} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
test('companion tracks leader and first living reserve',()=>{assert.equal(worldCompanion(['aqua','ember'],0,{}),'aqua');assert.equal(worldCompanion(leadTeam(['aqua','ember'],'ember'),0,{}),'ember');assert.equal(worldCompanion(['aqua','ember'],0,{aqua:0}),'ember');assert.equal(worldCompanion(['aqua','ember'],0,{aqua:0,ember:0}),'aqua');});
test('companion begins beside hero and catches up during sprint',()=>{let hero={...START},pet=companionTarget(hero,'clearing');assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<2.5);for(let i=0;i<60;i++){hero=movePlayer(hero,0,-1,.05,8);pet=followCompanion(pet,hero,.05,'clearing');assert.ok(freePoint(pet,'clearing'));assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<5);}for(let i=0;i<60;i++)pet=followCompanion(pet,hero,.05,'clearing');assert.ok(Math.hypot(hero.x-pet.x,hero.z-pet.z)<2.5);});
test('companion picks safe positions near obstacles, edges and after large separation',()=>{for(const zone of ['clearing','tower'])for(const hero of [{x:0,z:-13},{x:7,z:3},{x:-12.9,z:12.9}]){assert.ok(freePoint(companionTarget(hero,zone),zone));assert.deepEqual(followCompanion({x:100,z:100},hero,.016,zone),companionTarget(hero,zone));}});
test('companion does not get stuck behind a tower pillar',()=>{const hero={x:7,z:4},target=companionTarget(hero,'tower');let pet={x:7,z:8};for(let i=0;i<160;i++)pet=followCompanion(pet,hero,.05,'tower');assert.ok(freePoint(pet,'tower'));assert.ok(Math.hypot(pet.x-target.x,pet.z-target.z)<.2);});
test('tower access requires both first victories and one crafted item, not repeat clears',()=>{assert.equal(towerUnlocked(['moss'],['claws']),false);assert.equal(towerUnlocked(['moss','ember'],[]),false);assert.equal(towerUnlocked(['moss','ember'],['claws']),true);assert.ok(atGate(TOWER_GATE,'clearing'));assert.ok(!atGate(START,'clearing'));assert.ok(atGate(TOWER_EXIT,'tower'));assert.ok(freePoint(TOWER_START,'tower'));});
test('floor boundaries and pillars are independent of clearing collisions',()=>{assert.equal(movePlayer({x:TOWER_LIMIT,z:0},1,0,.05,5,'tower').x,TOWER_LIMIT);let p={x:7,z:8};for(let i=0;i<20;i++)p=movePlayer(p,0,-1,.05,5,'tower');assert.ok(p.z>=7.42);for(const e of TOWER_ENCOUNTERS){assert.ok(freePoint(e,'tower'));assert.equal(nearestEncounter(e,[],'tower')?.id,e.id);assert.equal(nearestEncounter(e,[e.id],'tower'),null);assert.notEqual(nearestEncounter(e,[],'clearing')?.id,e.id);}});
test('new tower creatures award independent cards and XP, not duplicate rewards',()=>{let p=initialProgress;for(const e of TOWER_ENCOUNTERS){const b=createBattle(e.id,100,['aqua']);assert.equal(b.enemy.name,e.name);const won=finishFixture({...b,enemyHp:1},'attack');p=claimVictory(p,won);assert.ok(p.cards.includes(e.id));assert.equal(claimVictory(p,won),p);assert.equal(createBattle('moss',p.xp,e.id).ally.id,e.id);}assert.equal(p.xp,160);assert.equal(p.cards.length,3);});
test('a prepared team can clear floor with gear and persistent HP',()=>{let p={xp:100,cards:['aqua','moss','ember'],defeated:['moss','ember']},h={};const gear={aqua:{weapon:'claws',armor:'armor',crystal:'crystal',accessory:'charm'}};for(const e of TOWER_ENCOUNTERS){h=restoreHealth(p.cards,p.xp,h);let b=createBattle(e.id,p.xp,p.cards,h,gear);for(let i=0;i<70&&b.status==='active';i++){if(!b.allyHp){const f=b.team.find(f=>f.hp>0);if(!f)break;b=switchBeast(b,f.id);continue;}b=act(b,b.energy>=2&&!b.cooldown?'skill':'attack');}assert.equal(b.status,'victory',e.id);h=saveHealth(h,b);p=claimVictory(p,b);}assert.equal(p.cards.length,5);});
}

// ===== tower-travel =====
{
const {test} = _module0;
const assert = _module1.default;
const {readFileSync} = _module8;
const {TOWER_ZONES,TOWER_GATE,TOWER_ASCENT,TOWER_RETURN,START,encountersFor,clearedTowerFloors,canOpenTowerTravel,towerFastDestination,freePoint,gateFor,travelDestination} = _module14;
const {freshSnapshot,encodeSave,decodeSave} = _module2;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
const base=['moss','ember'], gear=['claws'];
const clears=n=>[...base,...TOWER_ZONES.slice(0,n).flatMap(z=>encountersFor(z).map(e=>e.id))];
test('fast travel counts contiguous complete floors, not partial or later victories',()=>{assert.equal(clearedTowerFloors([]),0);assert.equal(clearedTowerFloors([...clears(2),'frost']),2);assert.equal(clearedTowerFloors([...clears(1),...encountersFor('tower3').map(e=>e.id)]),1);assert.equal(clearedTowerFloors(clears(8)),8);});
test('travel menu is only in tower or near unlocked entrance outside, never during battle',()=>{for(const z of TOWER_ZONES)assert.ok(canOpenTowerTravel(z,START,clears(8),gear));assert.ok(canOpenTowerTravel('clearing',TOWER_GATE,base,gear));assert.ok(!canOpenTowerTravel('clearing',TOWER_GATE,base,[]));assert.ok(!canOpenTowerTravel('clearing',START,clears(8),gear));for(const z of ['city','city2','forest'])assert.ok(!canOpenTowerTravel(z,TOWER_GATE,clears(8),gear));assert.ok(!canOpenTowerTravel('tower',START,clears(8),gear,true));});
test('exit from any floor even if unfinished, and return from entrance to cleared floor',()=>{for(const z of TOWER_ZONES){assert.deepEqual(towerFastDestination(z,START,0,base,gear),{zone:'clearing',position:TOWER_GATE});}assert.deepEqual(towerFastDestination('clearing',TOWER_GATE,5,clears(5),gear),{zone:'tower5',position:TOWER_RETURN});assert.equal(towerFastDestination('clearing',TOWER_GATE,0,clears(5),gear),null);});
test('all pairs of completed floors use valid safe spawns and no immediate portal trigger',()=>{for(const from of TOWER_ZONES)for(let n=1;n<=8;n++){const d=towerFastDestination(from,START,n,clears(8),gear);if(from===TOWER_ZONES[n-1])assert.equal(d,null);else {assert.equal(d.zone,TOWER_ZONES[n-1]);assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}}assert.ok(freePoint(TOWER_GATE,'clearing'));});
test('uncompleted floors cannot be skipped; normal north portal still opens frontier',()=>{for(const n of [-1,1.5,NaN,Infinity,6,7,8,9,10])assert.equal(towerFastDestination('tower5',START,n,clears(5),gear),null);assert.equal(towerFastDestination('tower5',START,3,clears(5),gear,true),null);assert.equal(towerFastDestination('city',START,3,clears(5),gear),null);assert.equal(towerFastDestination('clearing',START,3,clears(5),gear),null);assert.equal(travelDestination(TOWER_ASCENT,'tower5',true,true,true,true,true,true).zone,'tower6');});
test('fast travel destinations roundtrip existing save without touching HP, inventory or victories',()=>{const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of clears(2)){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}s.bag=craft(s.bag,'claws',FORGE);s.health={aqua:10};s.zone='tower2';s.position={...START};const before=decodeSave(encodeSave(s));for(const target of [0,2,1]){const next=towerFastDestination(s.zone,s.position,target,s.progress.defeated,s.bag.crafted);assert.ok(next);Object.assign(s,next);assert.deepEqual(decodeSave(encodeSave(s)),s);}for(const key of ['progress','team','health','cleared','bag','battle'])assert.deepEqual(s[key],before[key]);});
test('UI opens menu outside battle, pauses movement, and changes only zone and position on travel',()=>{const src=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');const panel=readFileSync(new URL('../src/components/TowerTravel.tsx',import.meta.url),'utf8');assert.match(src,/const paused=[^;]*towerTravel/);assert.match(src,/towerTravel&&!battle&&<TowerTravel/);assert.match(src,/towerFastDestination\(zone,position.current,target,progress.defeated,craftHistory\(bag\),!!battle,echo\)/);assert.match(panel,/disabled=\{here\|\|!done\}/);assert.match(panel,/onTravel\(0\)/);});
}

// ===== tower10 =====
{
const {test} = _module0;
const assert = _module1.default;
const {TOWER_ZONES,TOWER_GATE,TOWER_ASCENT,TOWER_EXIT,TOWER_RETURN,TOWER2_START,START,encountersFor,tenthFloorUnlocked,towerCompleted,clearedTowerFloors,towerFastDestination,travelDestination,freePoint,gateFor,nearestEncounter} = _module14;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll,BEASTS,XP_REWARDS} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {goldBalance} = _module3;
const {mentorChapter} = _module5;
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
const {filterCollection} = _module15;
const ids=n=>['moss','ember',...TOWER_ZONES.slice(0,n).flatMap(z=>encountersFor(z).map(e=>e.id))];
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return b;}
function ready(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ids(9))win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.zone='tower9';s.position={...TOWER_RETURN};return s;}
test('last floor requires nine complete seals; one exclusive guardian, no eleventh floor',()=>{assert.equal(tenthFloorUnlocked(ids(8)),false);assert.equal(tenthFloorUnlocked(ids(9)),true);assert.equal(travelDestination(TOWER_ASCENT,'tower9',true,true,true,true,true,true,true,true,true,false),null);assert.deepEqual(travelDestination(TOWER_ASCENT,'tower9',true,true,true,true,true,true,true,true,true,true),{zone:'tower10',position:TOWER2_START});assert.equal(gateFor(TOWER_ASCENT,'tower10'),null);assert.deepEqual(travelDestination(TOWER_EXIT,'tower10',true,true,true,true,true,true,true,true,true,true),{zone:'tower9',position:TOWER_RETURN});const es=encountersFor('tower10');assert.equal(es.length,1);assert.equal(es[0].id,'aether');assert.ok(freePoint(es[0],'tower10'));assert.equal(nearestEncounter(es[0],[],'tower10').id,'aether');for(const z of ['clearing','forest','city','city2','valley',...TOWER_ZONES.slice(0,9)])assert.ok(!encountersFor(z).some(e=>e.id==='aether'));});
test('guardian passive triggers once on surviving direct HP hit at half health; cleanses and prepares rage',()=>{let b=createBattle('aether',0,'stone');b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.enemyHp=281;Object.assign(b.tactics.enemy,{burn:2,bleed:2,weak:2,vulnerable:2});const n=act(b,'attack');assert.ok(n.tactics.enemy.used);assert.equal(n.tactics.enemy.shield,0);assert.equal(n.tactics.enemy.rage,20);for(const k of ['burn','bleed','weak','vulnerable'])assert.equal(n.tactics.enemy[k],0);assert.ok(n.log.some(x=>x.includes('Пробуждение печати')));const q=act(n,'attack');assert.equal(q.log.filter(x=>x.includes('Пробуждение печати')).length,1);});
test('guardian passive also works on collected ally; lethal hit does not trigger it',()=>{let b=createBattle('stone',0,'aether',{aether:250});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;const n=act(b,'attack');assert.ok(n.tactics.allies.aether.used);assert.equal(n.tactics.allies.aether.shield,0);assert.equal(n.tactics.allies.aether.rage,20);b=createBattle('aether',0,'stone');b.tactics=freshTactics(b);b.enemyHp=1;const q=finishFixture(b,'attack');assert.equal(q.status,'victory');assert.equal(q.tactics.enemy.used,false);});
test('final victory grants unique mythical card, XP and gold exactly once and unlocks finale',()=>{const s=ready(),old=s.progress,gold=goldBalance(s.bag,old);assert.equal(towerCompleted(old.defeated),false);assert.equal(clearedTowerFloors(old.defeated),9);assert.equal(towerFastDestination('tower9',START,10,old.defeated,s.bag.crafted),null);const b=win(s,'aether');assert.equal(s.progress.xp-old.xp,800);assert.equal(goldBalance(s.bag,s.progress)-gold,400);assert.equal(XP_REWARDS.aether,800);assert.equal(claimVictory(s.progress,b),s.progress);assert.equal(BEASTS.aether.rarity,'Мифический');assert.deepEqual(filterCollection(s.progress,[],{element:'all',rarity:'Мифический',teamOnly:false,query:'',sort:'collection'}),['aether']);assert.ok(towerCompleted(s.progress.defeated));assert.equal(clearedTowerFloors(s.progress.defeated),10);assert.match(mentorChapter(s.bag,s.progress).title,/Сердце башни/);const d=towerFastDestination('clearing',TOWER_GATE,10,s.progress.defeated,s.bag.crafted);assert.equal(d.zone,'tower10');assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);});
test('V0.0.29 save backup and final floor active battle, victory and return roundtrip',()=>{const s=ready(),old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};s.zone='tower10';s.position={...TOWER2_START};s.battle=createBattle('aether',s.progress,s.team,s.health,s.bag.equipment);s.battle.tactics=freshTactics(s.battle);s.battle.tactics.enemy.used=true;s.battle.tactics.enemy.shield=168;assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.29-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);s.battle=null;win(s,'aether');assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);Object.assign(s,towerFastDestination('tower10',START,0,s.progress.defeated,s.bag.crafted));assert.ok(writeSave(port,s));assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.equal(m.get(SAVE_KEY+'.v0.0.29-backup'),old);const invalid=freshSnapshot();invalid.zone='tower10';assert.throws(()=>decodeSave(encodeSave(invalid)));});
 test('COMBAT 2.8 balanced boss save preserves max HP, phase, warning and legacy backup',async()=>{const {balanceDuoEncounter}=await import('../src/game/encounterBalance.ts');const {bossState}=await import('../src/game/bossMechanics.ts');const s=ready();s.zone='tower10';s.position={...TOWER2_START};s.team=['aqua','moss'];const base=_module6.createDuoBattle('aether',s.progress,s.team,s.health,s.bag.equipment);s.battle=base;const old=JSON.stringify({...JSON.parse(encodeSave(s)),combatRules:27});assert.deepEqual(decodeSave(old),s);s.battle=balanceDuoEncounter(base);s.battle.enemyHp=Math.floor(s.battle.enemy.hp*.65);s.battle.boss={...bossState(s.battle),charge:2,ready:true};assert.equal(s.battle.boss.phase,2);assert.deepEqual(decodeSave(encodeSave(s)),s);const m=new Map([[SAVE_KEY,old]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.pre-combat-2.8'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);for(const patch of [{encounterBalance:29},{enemyHp:s.battle.enemy.hp+1},{duo:undefined},{deployed:['aqua']}]){const raw=JSON.parse(encodeSave(s));Object.assign(raw.battle,patch);assert.throws(()=>decodeSave(JSON.stringify(raw)));}});
 test('COMBAT 2.7 active guardian warning persists across save/load with exact legacy backup',async()=>{const {bossState,validBossState}=await import('../src/game/bossMechanics.ts');const s=ready();s.zone='tower10';s.position={...TOWER2_START};s.team=['aqua','moss'];s.battle=_module6.createDuoBattle('aether',s.progress,s.team,s.health,s.bag.equipment);const original=JSON.stringify({...JSON.parse(encodeSave(s)),combatRules:26});s.battle.boss={...bossState(s.battle),charge:3,ready:true};assert.ok(validBossState(s.battle.boss,s.battle));assert.deepEqual(decodeSave(encodeSave(s)),s);const m=new Map([[SAVE_KEY,original]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(SAVE_KEY+'.pre-combat-2.7'),original);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);const raw=JSON.parse(encodeSave(s));raw.battle.boss.charge=100;assert.throws(()=>decodeSave(JSON.stringify(raw)));});

}

// ===== tower2 =====
{
const {test} = _module0;
const assert = _module1.default;
const {TOWER_ASCENT,TOWER_RETURN,TOWER2_START,TOWER_EXIT,TOWER2_ENCOUNTERS,TOWER2_OBSTACLES,travelDestination,gateFor,freePoint,nearestEncounter,secondFloorUnlocked,companionTarget,followCompanion} = _module14;
const {createBattle,act,claimVictory: claimVictoryWithRoll,restoreHealth,saveHealth,PASSIVES,XP_REWARDS,extraName} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {RESOURCES,gather,rewardTrophy} = _module4;
const {FORGE,craft,equip,RECIPES} = _module7;
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel']){const b=createBattle(id,s.progress,s.team);s.progress=claimVictory(s.progress,finishFixture({...b,enemyHp:1},'attack'));s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}for(const id of ['claws','armor','crystal','charm']){s.bag=craft(s.bag,id,FORGE);s.bag=equip(s.bag,'aqua',id,s.progress.cards);}s.team=['aqua','ember','sentinel'];s.zone='tower';s.position={...TOWER_ASCENT};return s;}
test('second floor requires permanent first floor victories',()=>{assert.equal(secondFloorUnlocked(['wisp']),false);assert.equal(travelDestination(TOWER_ASCENT,'tower',true,false),null);assert.ok(secondFloorUnlocked(['wisp','sentinel']));assert.deepEqual(travelDestination(TOWER_ASCENT,'tower',true,true),{zone:'tower2',position:TOWER2_START});});
test('second floor safe bidirectional passage, no immediate bounce',()=>{const up=travelDestination(TOWER_ASCENT,'tower',true,true);const down=travelDestination(TOWER_EXIT,'tower2',true,true);assert.deepEqual(down,{zone:'tower',position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}assert.equal(gateFor(TOWER_ASCENT,'tower2'),'tower3');});
test('new floor has collision and two exclusive encounters',()=>{for(const o of TOWER2_OBSTACLES)assert.equal(freePoint(o,'tower2'),false);for(const e of TOWER2_ENCOUNTERS){assert.ok(freePoint(e,'tower2'));assert.equal(nearestEncounter(e,[],'tower2').id,e.id);assert.equal(nearestEncounter(e,[e.id],'tower2'),null);assert.notEqual(nearestEncounter(e,[],'tower')?.id,e.id);}});
test('companion follows on the second floor',()=>{let p=companionTarget(TOWER2_START,'tower2');const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,'tower2');assert.ok(freePoint(p,'tower2'));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2.5);});
test('second floor rewards and skills are unique and cannot repeat',()=>{const s=prepared();for(const e of TOWER2_ENCOUNTERS){assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));const b=createBattle(e.id,s.progress,s.team);const win=finishFixture({...b,enemyHp:1},'attack');const next=claimVictory(s.progress,win);assert.equal(next.xp,s.progress.xp+XP_REWARDS[e.id]);assert.equal(next.beastXp[e.id],(e.level-1)*40);assert.equal(claimVictory(next,win),next);s.progress=next;}});
test('schema 5 migration preserves data and creates exact rollback backup',()=>{const s=prepared();const raw=JSON.stringify({schema:5,...s});const m=new Map([[SAVE_KEY,raw]]);const p=decodeSave(raw);assert.deepEqual(p,s);assert.equal(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},p),true);assert.equal(m.get(SAVE_KEY+'.v0.0.12-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);});
test('second floor active battle restores exact snapshot and invalid zone access is rejected',()=>{const s=prepared();s.zone='tower2';s.position={x:-5,z:1};s.battle=act(createBattle('obsidian',s.progress,s.team,s.health,s.bag.equipment),'skill');assert.deepEqual(decodeSave(encodeSave(s)),s);const invalid=freshSnapshot('clearing');invalid.zone='tower2';assert.throws(()=>decodeSave(encodeSave(invalid)));s.position={x:99,z:99};assert.deepEqual(decodeSave(encodeSave(s)).position,TOWER2_START);});
}

// ===== tower34 =====
{
const {test} = _module0;
const assert = _module1.default;
const {TOWER_ASCENT,TOWER_EXIT,TOWER_RETURN,TOWER2_START,TOWER3_ENCOUNTERS,TOWER4_ENCOUNTERS,thirdFloorUnlocked,fourthFloorUnlocked,travelDestination,gateFor,freePoint,obstaclesFor,nearestEncounter,followCompanion,companionTarget,floorNumber,floorName} = _module14;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll,PASSIVES,XP_REWARDS,extraName,restoreHealth,saveHealth} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {RESOURCES,gather,rewardTrophy} = _module4;
const {FORGE,craft,equip} = _module7;
const {goldBalance} = _module3;
function win(s,id){const b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;let result=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt'){assert.equal(result.enemyHp,1);assert.equal(result.tactics.enemy.used,true);result=finishFixture(result,'attack');}assert.equal(result.status,'victory');s.progress=claimVictory(s.progress,result);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return result;}
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel','obsidian','storm'])win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.bag=equip(s.bag,'aqua','claws',s.progress.cards);s.team=['aqua','obsidian','storm'];s.zone='tower2';s.position={...TOWER_ASCENT};return s;}
test('third and fourth floors require all permanent previous victories',()=>{const s=prepared();assert.ok(thirdFloorUnlocked(s.progress.defeated));assert.equal(thirdFloorUnlocked(s.progress.defeated.filter(id=>id!=='storm')),false);assert.equal(fourthFloorUnlocked(s.progress.defeated),false);assert.equal(travelDestination(TOWER_ASCENT,'tower2',true,true,false),null);assert.equal(travelDestination(TOWER_ASCENT,'tower3',true,true,true,false),null);for(const e of TOWER3_ENCOUNTERS)win(s,e.id);assert.ok(fourthFloorUnlocked(s.progress.defeated));});
test('both new floors have safe bidirectional passage and fifth floor requires its unlock',()=>{for(const [a,b] of [['tower2','tower3'],['tower3','tower4']]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}}assert.equal(gateFor(TOWER_ASCENT,'tower4'),'tower5');assert.equal(travelDestination(TOWER_ASCENT,'tower4',true,true,true,true),null);assert.equal(floorNumber('tower4'),4);assert.equal(floorName('tower3'),'Зал вечного инея');});
test('new floors have independent collision maps and reachable encounters',()=>{for(const [zone,es] of [['tower3',TOWER3_ENCOUNTERS],['tower4',TOWER4_ENCOUNTERS]]){for(const o of obstaclesFor(zone))assert.equal(freePoint(o,zone),false);for(const e of es){assert.ok(freePoint(e,zone));assert.equal(nearestEncounter(e,[],zone).id,e.id);assert.equal(nearestEncounter(e,[e.id],zone),null);}}});
test('companion follows on both floors',()=>{for(const zone of ['tower3','tower4']){let p=companionTarget(TOWER2_START,zone);const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,zone);assert.ok(freePoint(p,zone));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2.5);}});
test('four new cards, native levels, distinct skills, and one-time XP and gold',()=>{const s=prepared();for(const e of [...TOWER3_ENCOUNTERS,...TOWER4_ENCOUNTERS]){const xp=s.progress.xp,gold=goldBalance(s.bag,s.progress),b=win(s,e.id);assert.equal(s.progress.xp,xp+XP_REWARDS[e.id]);assert.equal(goldBalance(s.bag,s.progress),gold+XP_REWARDS[e.id]/2);assert.equal(s.progress.beastXp[e.id],(e.level-1)*40);assert.ok(PASSIVES[e.id]);assert.notEqual(extraName(e.id,'heavy'),extraName(e.id,'ward'));assert.equal(claimVictory(s.progress,b),s.progress);assert.ok(s.progress.cards.includes(e.id));}});
test('active battles and position restore on both floors; invalid unlocks rejected',()=>{const s=prepared();for(const [zone,es] of [['tower3',TOWER3_ENCOUNTERS],['tower4',TOWER4_ENCOUNTERS]]){s.zone=zone;s.position={x:es[0].x,z:es[0].z};s.battle=act(createBattle(es[0].id,s.progress,s.team,s.health,s.bag.equipment),'skill');assert.deepEqual(decodeSave(encodeSave(s)),s);const invalid=freshSnapshot('clearing');invalid.zone=zone;assert.throws(()=>decodeSave(encodeSave(invalid)));assert.throws(()=>decodeSave(JSON.stringify({schema:11,...s})));s.position={x:99,z:99};assert.deepEqual(decodeSave(encodeSave(s)).position,TOWER2_START);s.battle=null;for(const e of es)win(s,e.id);}});
test('schema 11 migration preserves city and tower progress and exact backup',()=>{for(const zone of ['city2','tower2']){const s=prepared();s.zone=zone;s.position=zone==='city2'?{x:0,z:-14}:{...TOWER_ASCENT};const raw=JSON.stringify({schema:11,...s});const loaded=decodeSave(raw);assert.deepEqual(loaded,s);const m=new Map([[SAVE_KEY,raw]]);assert.ok(writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},loaded));assert.equal(m.get(SAVE_KEY+'.v0.0.19-backup'),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);}});
}

// ===== tower56 =====
{
const {test} = _module0;
const assert = _module1.default;
const {TOWER_ASCENT,TOWER_EXIT,TOWER_RETURN,TOWER2_START,TOWER5_ENCOUNTERS,TOWER6_ENCOUNTERS,fifthFloorUnlocked,sixthFloorUnlocked,travelDestination,gateFor,freePoint,obstaclesFor,nearestEncounter,followCompanion,companionTarget,floorNumber} = _module14;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll,XP_REWARDS,scaledBeast} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {RESOURCES,gather,rewardTrophy} = _module4;
const {FORGE,craft} = _module7;
const {goldBalance} = _module3;
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);return b;}
function prepared(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ['moss','ember','wisp','sentinel','obsidian','storm','frost','glacier','cinder','basalt'])win(s,id);s.bag=craft(s.bag,'claws',FORGE);s.team=['basalt','glacier','aqua'];s.zone='tower4';s.position={...TOWER_ASCENT};return s;}
const state=b=>b.tactics.allies[b.activeId];
const setup=(id,hp)=>{const b=createBattle('stone',0,id,hp===undefined?{}:{[id]:hp});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;return b;};
test('floors five and six are gated by permanent previous floor victories',()=>{const s=prepared();assert.ok(fifthFloorUnlocked(s.progress.defeated));assert.ok(!fifthFloorUnlocked(s.progress.defeated.filter(x=>x!=='basalt')));assert.ok(!sixthFloorUnlocked(s.progress.defeated));assert.equal(travelDestination(TOWER_ASCENT,'tower5',true,true,true,true,true,false),null);for(const e of TOWER5_ENCOUNTERS)win(s,e.id);assert.ok(sixthFloorUnlocked(s.progress.defeated));});
test('safe passage, collision and companion movement on both new floors',()=>{for(const [a,b,es] of [['tower4','tower5',TOWER5_ENCOUNTERS],['tower5','tower6',TOWER6_ENCOUNTERS]]){const up=travelDestination(TOWER_ASCENT,a,true,true,true,true,true,true),down=travelDestination(TOWER_EXIT,b,true,true,true,true,true,true);assert.deepEqual(up,{zone:b,position:TOWER2_START});assert.deepEqual(down,{zone:a,position:TOWER_RETURN});for(const d of [up,down]){assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}for(const o of obstaclesFor(b))assert.ok(!freePoint(o,b));for(const e of es){assert.ok(freePoint(e,b));assert.equal(nearestEncounter(e,[],b).id,e.id);}let p=companionTarget(TOWER2_START,b);const hero={x:0,z:-8};for(let i=0;i<120;i++)p=followCompanion(p,hero,.05,b);assert.ok(freePoint(p,b));assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)<2.5);}assert.equal(floorNumber('tower6'),6);assert.equal(gateFor(TOWER_ASCENT,'tower6'),'tower7');});
test('new cards, native XP, gold and full save roundtrip with exact rollback backup',()=>{const s=prepared(),raw=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const [zone,es] of [['tower5',TOWER5_ENCOUNTERS],['tower6',TOWER6_ENCOUNTERS]]){s.zone=zone;s.position={...TOWER2_START};s.battle=act(createBattle(es[0].id,s.progress,s.team,s.health,s.bag.equipment),'guard');assert.deepEqual(decodeSave(encodeSave(s)),s);s.battle=null;for(const e of es){const xp=s.progress.xp,gold=goldBalance(s.bag,s.progress),b=win(s,e.id);assert.equal(s.progress.xp,xp+XP_REWARDS[e.id]);assert.equal(goldBalance(s.bag,s.progress),gold+XP_REWARDS[e.id]/2);assert.equal(scaledBeast(e.id,s.progress).level,e.level);assert.equal(claimVictory(s.progress,b),s.progress);}}assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.25-backup'),raw);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.25-backup'),raw);const invalid=freshSnapshot();invalid.zone='tower6';assert.throws(()=>decodeSave(encodeSave(invalid)));});
test('thorn heals from actual HP damage against a weakened opponent only',()=>{let b=setup('thorn',100);b.tactics.enemy.weak=2;const n=act(b,'attack');assert.ok(n.log.some(x=>x.includes('Терновый пир')));assert.ok(!act(setup('thorn',100),'attack').log.some(x=>x.includes('Терновый пир')));b.tactics.enemy.shield=125;assert.ok(!act(b,'attack').log.some(x=>x.includes('Терновый пир')));});
test('ray first basic attack at low energy grants a one-time bonus without exceeding four',()=>{const b=setup('ray');b.energy=b.team[0].energy=1;const n=act(b,'attack');assert.equal(n.energy,3);assert.ok(n.log.some(x=>x.includes('Грозовой резерв')));n.energy=n.team[0].energy=1;const later=act(n,'attack');assert.equal(later.energy,2);const full=fullEnergy(setup('ray'));assert.equal(act(full,'attack').energy,4);});
test('tide regenerates only after first shield break regardless of initiative',()=>{let b=setup('tide',150);state(b).shield=1;const phases=[];let n=act(b,'attack',p=>phases.push(p));assert.equal(state(n).used,true);assert.ok(phases.some(p=>p.allyCombat.regen===2));assert.ok(n.log.some(x=>x.includes('Панцирь прилива')));state(n).shield=1;n=act(n,'attack');assert.equal(n.log.filter(x=>x.includes('Панцирь прилива')).length,1);});
test('phoenix ward cleanses ongoing burn and bleed, not when no effect remains',()=>{let b=setup('phoenix',150);state(b).burn=2;state(b).bleed=2;const n=act(b,'ward');assert.equal(state(n).burn,0);assert.equal(state(n).bleed,0);assert.ok(n.log.some(x=>x.includes('Очищающий огонь')));assert.ok(!act(setup('phoenix',150),'ward').log.some(x=>x.includes('Очищающий огонь')));});
}

// ===== tower9 =====
{
const {test} = _module0;
const assert = _module1.default;
const {TOWER_ZONES,TOWER_GATE,TOWER_ASCENT,TOWER_EXIT,TOWER_RETURN,TOWER2_START,START,encountersFor,clearedTowerFloors,towerFastDestination,freePoint,gateFor,travelDestination,ninthFloorUnlocked,nearestEncounter} = _module14;
const {freshSnapshot,encodeSave,decodeSave,writeSave,SAVE_KEY} = _module2;
const {createBattle,act,freshTactics,claimVictory: claimVictoryWithRoll} = _module6;
const claimVictory=(p,b)=>claimVictoryWithRoll(p,b,0);
const {gather,RESOURCES,rewardTrophy} = _module4;
const {craft,FORGE} = _module7;
const ids=n=>['moss','ember',...TOWER_ZONES.slice(0,n).flatMap(z=>encountersFor(z).map(e=>e.id))];
function win(s,id){let b=createBattle(id,s.progress,s.team,s.health,s.bag.equipment);b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b=finishFixture({...b,enemyHp:1},'attack');if(id==='basalt')b=finishFixture(b,'attack');assert.equal(b.status,'victory');s.progress=claimVictory(s.progress,b);s.bag=rewardTrophy(s.bag,id);s.cleared.push(id);}
function ready(){const s=freshSnapshot('clearing');for(const r of RESOURCES)s.bag=gather(s.bag,r.id,r);for(const id of ids(8))win(s,id);s.bag=craft(s.bag,'claws',FORGE);return s;}
test('ninth floor requires all eight previous seals and is safe both ways',()=>{assert.equal(ninthFloorUnlocked(ids(7)),false);assert.equal(ninthFloorUnlocked(ids(8)),true);assert.equal(travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,false),null);const up=travelDestination(TOWER_ASCENT,'tower8',true,true,true,true,true,true,true,true,true);assert.deepEqual(up,{zone:'tower9',position:TOWER2_START});assert.deepEqual(travelDestination(TOWER_EXIT,'tower9',true,true,true,true,true,true,true,true,true),{zone:'tower8',position:TOWER_RETURN});assert.equal(gateFor(TOWER_ASCENT,'tower9'),'tower10');for(const e of encountersFor('tower9')){assert.ok(freePoint(e,'tower9'));assert.equal(nearestEncounter(e,[],'tower9').id,e.id);}});
test('floor nine cannot be fast travelled until both guardians defeated; safe entry from outside',()=>{const s=ready();assert.equal(towerFastDestination('clearing',TOWER_GATE,9,s.progress.defeated,s.bag.crafted),null);win(s,'eclipse');assert.equal(clearedTowerFloors(s.progress.defeated),8);win(s,'iron');assert.equal(clearedTowerFloors(s.progress.defeated),9);for(const z of TOWER_ZONES.filter(z=>z!=='tower9')){const d=towerFastDestination(z,START,9,s.progress.defeated,s.bag.crafted);assert.equal(d.zone,'tower9');assert.ok(freePoint(d.position,d.zone));assert.equal(gateFor(d.position,d.zone),null);}assert.deepEqual(towerFastDestination('clearing',TOWER_GATE,9,s.progress.defeated,s.bag.crafted),{zone:'tower9',position:TOWER_RETURN});});
test('floor nine save, backup from V0.0.28 and one-time rewards',()=>{const s=ready();s.zone='tower8';s.position={...TOWER_RETURN};const old=JSON.stringify({schema:13,...s}),m=new Map([[SAVE_KEY,old]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};s.zone='tower9';s.position={...TOWER2_START};assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.28-backup'),old);for(const e of encountersFor('tower9'))win(s,e.id);assert.ok(writeSave(port,s));assert.equal(m.get(SAVE_KEY+'.v0.0.28-backup'),old);assert.deepEqual(decodeSave(m.get(SAVE_KEY)),s);const invalid=freshSnapshot();invalid.zone='tower9';assert.throws(()=>decodeSave(encodeSave(invalid)));});
test('eclipse regains energy only when consuming dark mark, not merely vulnerability',()=>{let b=fullEnergy(createBattle('stone',0,'eclipse'));b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};b.tactics.enemy.vulnerable=2;b.enemyHp=b.enemy.hp=1000;const n=act(b,'skill');assert.equal(n.energy,2);assert.equal(n.tactics.enemy.darkMark,3);assert.ok(!n.log.some(x=>x.includes('Печать затмения')));const q=act(n,'attack');assert.equal(q.energy,3);const r=act(q,'heavy');assert.equal(r.energy,1);assert.equal(r.tactics.enemy.darkMark,undefined);assert.equal(r.log.filter(x=>x.includes('Печать затмения')).length,1);});
test('iron enters permanent fury once below 35% after surviving direct damage',()=>{let b=createBattle('stone',0,'iron',{iron:178});b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.enemy.attack=60;b.enemyHp=b.enemy.hp=1000;const n=act(b,'ward');assert.ok(n.allyHp<b.allyHp);assert.ok(n.tactics.allies.iron.used);assert.equal(n.tactics.allies.iron.shield,0);assert.ok(n.log.some(x=>x.includes('Железный отпор')));const q=act(n,'attack');assert.equal(q.log.filter(x=>x.includes('Железный отпор')).length,1);});
}

// ===== visual-phases =====
{
const {test} = _module0;
const assert = _module1.default;
const {createBattle,act,switchBeast,freshTactics} = _module6;
const {encodeSave,decodeSave,freshSnapshot} = _module2;
const collect=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases};};
test('visual observer does not change results or mutate original battle',()=>{const b=createBattle('stone',0,'spark');const copy=structuredClone(b);const {next,phases}=collect(b,'skill');assert.deepEqual(next,act(b,'skill'));assert.deepEqual(b,copy);assert.deepEqual(phases.map(p=>p.side),['ally','enemy']);assert.equal(phases[0].action,'skill');assert.equal(phases[0].title,'Грозовой разряд');assert.equal(phases[1].allyHp,next.allyHp);assert.equal(phases[1].enemyHp,next.enemyHp);assert.equal(phases.reduce((v,p)=>v+p.allyDelta,0),next.allyHp-b.allyHp);assert.equal(phases.reduce((v,p)=>v+p.enemyDelta,0),next.enemyHp-b.enemyHp);});
test('blocked skill emits no phases, lethal strike has no retaliatory phase',()=>{const b=createBattle('moss',0,'ember');const {next,phases}=collect({...b,enemyHp:1},'attack');assert.equal(next.status,'victory');assert.equal(phases.length,1);assert.equal(phases[0].enemyDelta,-1);const blocked=collect({...b,energy:0,team:b.team.map(f=>({...f,energy:0}))},'heavy');assert.equal(blocked.phases.length,0);});
test('frozen ally emits skip, not an imaginary attack',()=>{const b=fullEnergy(createBattle('stone'));b.tactics=freshTactics(b);b.tactics.allies.aqua.freeze=1;b.tactics.allies.aqua.freezeLock=3;const {phases,next}=collect(b,'heavy');const skipped=phases.find(p=>p.side==='ally');assert.equal(skipped.action,'skip');assert.equal(skipped.attack,false);assert.equal(skipped.enemyDelta,0);assert.equal(next.energy,4);});
test('shield-only ward, reflected damage and passive event come from engine',()=>{const b=createBattle('stone',0,'sentinel');b.enemy={...b.enemy,speed:1};const {phases,next}=collect(b,'ward');assert.equal(phases[0].attack,false);assert.ok(phases[0].allyShieldDelta>0);assert.ok(phases[1].passives.some(x=>x.includes('Преломление')));assert.ok(phases[1].enemyDelta<0);assert.equal(phases[1].allyCombat.shield,next.tactics.allies.sentinel.shield);assert.ok(phases[0].allyCombat.shield>phases[1].allyCombat.shield);});
test('switch phases respect spent gale turn and actual haste transfer',()=>{let b=createBattle('stone',0,['gale','aqua']);let phases=[];let next=switchBeast(b,'aqua',p=>phases.push(p));assert.equal(phases.length,2);assert.equal(phases[0].action,'switch');assert.equal(next.turn,b.turn+1);assert.ok(phases[0].passives.some(x=>x.includes('Попутный ветер')));b=createBattle('stone',0,['glacier','aqua']);phases=[];next=switchBeast(b,'aqua',p=>phases.push(p));assert.equal(phases.length,2);assert.equal(phases[0].allyShieldDelta,0);assert.equal(next.tactics.allies.aqua.haste,2);assert.deepEqual(next,switchBeast(b,'aqua'));});
test('animation events never enter save and battle result restores exactly',()=>{const s=freshSnapshot('clearing');const {next,phases}=collect(fullEnergy(createBattle('stone')),'heavy');assert.ok(phases.length);s.battle=next;const raw=encodeSave(s);assert.ok(!raw.includes('allyDelta'));assert.deepEqual(decodeSave(raw),s);});
}

// ===== independent battle instances =====
{
 const {test}=_module0;
 const assert=_module1.default;
 const {createBattle,ENEMIES}=_module6;
 test('battle enemy instance is isolated from catalog and other battles',()=>{const a=createBattle('stone'),b=createBattle('stone'),hp=ENEMIES.stone.hp,attack=ENEMIES.stone.attack;a.enemy.hp=1000;a.enemy.attack=1000;assert.equal(b.enemy.hp,hp);assert.equal(b.enemy.attack,attack);assert.equal(ENEMIES.stone.hp,hp);assert.equal(ENEMIES.stone.attack,attack);});
}

// ===== Exploration V1 =====
import * as exploration43 from '../src/game/exploration.ts';
{
const {test}=_module0,assert=_module1;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY,PRE_EXPLORATION_SAVE_KEY}=_module2;
const {goldBalance,trade}=_module3;
const {freePoint,gateFor,nearestCityNpc,encountersFor}=_module14;
const {selectInteraction,interactionKey}=_module18;
const {WAYPOINTS,TREASURES,visitRegion,discover,nearestExploration,cityTravelDestination,treasureGold,treasureMaterials,regionFor}=exploration43;
const unlock=()=>WAYPOINTS.reduce((bag,w)=>discover(bag,w.id,w,w.zone),freshSnapshot().bag);
test('Exploration: all nodes have free, non-gate and non-NPC positions and unique ids',()=>{const nodes=[...WAYPOINTS,...TREASURES];assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);for(const n of nodes){assert.ok(freePoint(n,n.zone));assert.equal(gateFor(n,n.zone),null);assert.equal(nearestCityNpc(n,n.zone),null);assert.equal(_module4.nearestResource(n,[],n.zone),null);}});
test('Exploration: visited regions are unique and tower floors share one region',()=>{let b=freshSnapshot().bag;b=visitRegion(b,'city');assert.equal(visitRegion(b,'city'),b);b=visitRegion(b,'tower2');assert.equal(visitRegion(b,'tower10'),b);assert.equal(regionFor('tower9'),'tower');assert.deepEqual(b.exploration.visited,['city','tower']);});
test('Exploration: waypoint requires right zone, range and no battle',()=>{const b=freshSnapshot().bag,w=WAYPOINTS[0];assert.equal(discover(b,w.id,w,'city2'),b);assert.equal(discover(b,w.id,{x:0,z:15},w.zone),b);assert.equal(discover(b,w.id,w,w.zone,true),b);const opened=discover(b,w.id,w,w.zone);assert.deepEqual(opened.exploration.waypoints,[w.id]);assert.equal(discover(opened,w.id,w,w.zone),opened);});
test('Exploration: both city waypoints and physical proximity required, safe return destinations',()=>{const [a,b]=WAYPOINTS;let bag=discover(freshSnapshot().bag,a.id,a,a.zone);assert.equal(cityTravelDestination(bag,a.zone,a,b.id),null);bag=unlock();assert.equal(cityTravelDestination(bag,a.zone,a,b.id,true),null);assert.equal(cityTravelDestination(bag,'forest',a,b.id),null);assert.equal(cityTravelDestination(bag,a.zone,{x:0,z:15},b.id),null);assert.equal(cityTravelDestination(bag,a.zone,a,a.id),null);assert.deepEqual(cityTravelDestination(bag,a.zone,a,b.id),{zone:b.zone,position:{x:b.x,z:b.z}});assert.deepEqual(cityTravelDestination(bag,b.zone,b,a.id),{zone:a.zone,position:{x:a.x,z:a.z}});});
test('Exploration: all treasure rewards awarded once, retained after save, and never during battle',()=>{const s=freshSnapshot();const oldGold=goldBalance(s.bag,s.progress);for(const t of TREASURES){assert.equal(discover(s.bag,t.id,t,t.zone,true),s.bag);assert.equal(discover(s.bag,t.id,t,'city'),s.bag);s.bag=discover(s.bag,t.id,t,t.zone);assert.equal(discover(s.bag,t.id,t,t.zone),s.bag);}assert.equal(treasureGold(s.bag),50);assert.equal(goldBalance(s.bag,s.progress),oldGold+50);assert.deepEqual(s.bag.items,treasureMaterials(s.bag));assert.deepEqual(decodeSave(encodeSave(s)),s);for(const t of TREASURES)assert.equal(nearestExploration(t,t.zone,s.bag),null);});
test('Exploration: treasure proceeds reconcile with trade and cannot inflate inventory',()=>{const s=freshSnapshot();const t=TREASURES[0];s.bag=discover(s.bag,t.id,t,t.zone);s.bag=trade(s.bag,s.progress,'wood','sell',true,2);s.bag=trade(s.bag,s.progress,'silver','buy',true,1);assert.deepEqual(decodeSave(encodeSave(s)),s);const bad=structuredClone(s);bad.bag.items.ore++;assert.throws(()=>decodeSave(encodeSave(bad)));});
test('Exploration: invalid ledger IDs, duplicates, unvisited regions and old-schema injection rejected',()=>{const s=freshSnapshot();s.bag=unlock();for(const e of [{...s.bag.exploration,waypoints:['fake']},{...s.bag.exploration,waypoints:['dawn','dawn']},{...s.bag.exploration,visited:[]},{...s.bag.exploration,treasures:['fake']},{...s.bag.exploration,visited:['tower2']}])assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,exploration:e}})));assert.throws(()=>decodeSave(JSON.stringify({schema:17,...s})));});
test('Exploration: interaction uses E target and excludes already opened nodes',()=>{const s=freshSnapshot(),w=WAYPOINTS[0],t=TREASURES[0];for(const n of [w,t]){const a=selectInteraction(n,n.zone,[],[],false,false,s.bag);assert.equal(a.kind,'exploration');assert.equal(interactionKey(a),`exploration:${n.id}`);s.bag=discover(s.bag,n.id,n,n.zone);assert.equal(selectInteraction(n,n.zone,[],[],false,false,s.bag),null);}});
test('Exploration: schema 17 slot stays byte-exact and active battle survives migration',()=>{const s=freshSnapshot('clearing');s.battle={..._module6.createBattle('moss',s.progress),captureRoll:.3,lootRoll:.4};const raw=JSON.stringify({schema:17,...s});const m=new Map([[PRE_EXPLORATION_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const loaded=loadSave(port);assert.equal(loaded.status,'loaded');assert.deepEqual(loaded.snapshot,s);assert.ok(writeSave(port,loaded.snapshot));assert.equal(m.get(PRE_EXPLORATION_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,s);});
test('Exploration: reset state contains no unlocked waypoints or treasure rewards',()=>{const b=unlock();assert.equal(b.exploration.waypoints.length,2);const fresh=freshSnapshot();assert.equal(fresh.bag.exploration,undefined);assert.equal(treasureGold(fresh.bag),0);assert.equal(goldBalance(fresh.bag,fresh.progress),30);});
}

// ===== Summoner V1 =====
import * as summoner44 from '../src/game/summoner.ts';
{
const {test}=_module0,assert=_module1;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY,PRE_SUMMONER_SAVE_KEY}=_module2;
const {createBattle,act,claimVictory,XP_REWARDS,levelProgress,scaledBeast}= _module6;
const {learnTalent,chooseSpecialization,resetTalents,talentPoints,spentPoints,summonerBonus,emptySummoner,validSummoner,PATHS}=summoner44;
const atLevel=level=>({...freshSnapshot().progress,xp:Array.from({length:level-1},(_,i)=>40+20*i).reduce((a,b)=>a+b,0)});
const learned=(bag,p,path,n=3)=>{for(let i=0;i<n;i++)bag=learnTalent(bag,p,path,false);return bag;};
function veteran(){const s=freshSnapshot('clearing');for(const id of Object.keys(XP_REWARDS).filter(id=>!['sunjackal', 'reedserpent', 'mossstag', 'stormlynx', 'frostgolem', 'ashowl', 'runelynx', 'auroraowl'].includes(id)).slice(0,12)){const b={...createBattle(id,s.progress),status:'victory',enemyHp:0,captureRoll:0,lootRoll:0};s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}return s;}
test('Summoner: earned points are deterministic at level thresholds and capped',()=>{for(const [l,n] of [[1,0],[2,0],[3,1],[5,1],[6,2],[9,3],[24,8],[27,9],[40,9]])assert.equal(talentPoints(atLevel(l)),n);});
test('Summoner: rank purchase is immutable, sequential and bounded by shared points',()=>{const p=atLevel(6),b=freshSnapshot().bag;assert.equal(learnTalent(b,atLevel(2),'assault',false),b);assert.equal(learnTalent(b,p,'fake',false),b);const a=learnTalent(b,p,'assault',false);assert.equal(b.summoner,undefined);assert.equal(a.summoner.ranks.assault,1);const c=learnTalent(a,p,'ward',false);assert.equal(spentPoints(c.summoner),2);assert.equal(learnTalent(c,p,'balance',false),c);const max=learned(b,atLevel(24),'assault');assert.equal(learnTalent(max,atLevel(24),'assault',false),max);});
test('Summoner: one specialization requires rank 3 and cannot be overwritten',()=>{const p=atLevel(18);let b=learned(freshSnapshot().bag,p,'assault',2);assert.equal(chooseSpecialization(b,p,'assault',false),b);b=learnTalent(b,p,'assault',false);assert.equal(chooseSpecialization(b,atLevel(8),'assault',false),b);b=chooseSpecialization(b,p,'assault',false);b=learned(b,p,'ward');assert.equal(chooseSpecialization(b,p,'ward',false),b);assert.deepEqual(summonerBonus(b.summoner),{attack:5,defense:3});});
test('Summoner: every specialization contributes exactly its documented bonus',()=>{const p=atLevel(9);for(const [path,bonus] of [['assault',{attack:5,defense:0}],['ward',{attack:0,defense:5}],['balance',{attack:3,defense:2}]]){const b=chooseSpecialization(learned(freshSnapshot().bag,p,path),p,path,false);assert.deepEqual(summonerBonus(b.summoner),bonus);assert.ok(validSummoner(b.summoner,p));}});
test('Summoner: all operations blocked during combat; free respec preserves all other fields',()=>{const s=veteran(),p=s.progress;let b=learned(s.bag,p,'assault');assert.equal(learnTalent(b,p,'ward',true),b);assert.equal(chooseSpecialization(b,p,'assault',true),b);b=chooseSpecialization(b,p,'assault',false);assert.equal(resetTalents(b,true),b);assert.deepEqual(resetTalents(b,false),s.bag);assert.deepEqual(summonerBonus(),{attack:0,defense:0});});
test('Summoner: all team members receive additive bonuses, not enemies or HP/energy',()=>{const s=veteran(),ids=['aqua','moss','ember'],b=chooseSpecialization(learned(s.bag,s.progress,'ward'),s.progress,'ward',false),bonus=summonerBonus(b.summoner);const a=createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades),c=createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades,bonus);assert.deepEqual(a.enemy,c.enemy);for(let i=0;i<ids.length;i++){assert.equal(c.team[i].beast.attack,a.team[i].beast.attack+bonus.attack);assert.equal(c.team[i].beast.defense,a.team[i].beast.defense+bonus.defense);assert.equal(c.team[i].hp,a.team[i].hp);assert.equal(c.team[i].beast.hp,a.team[i].beast.hp);assert.equal(c.team[i].energy,a.team[i].energy);}assert.deepEqual(createBattle('moss',s.progress,ids,{aqua:11},b.equipment,b.gearUpgrades,summonerBonus()),a);});
test('Summoner: bonuses stack with gear without mutating base stats',()=>{const s=veteran(),equipment={aqua:{weapon:'claws'}},upgrades={claws:2};const a=createBattle('moss',s.progress,'aqua',{},equipment,upgrades);const b=createBattle('moss',s.progress,'aqua',{},equipment,upgrades,{attack:3,defense:2});assert.equal(b.ally.attack,a.ally.attack+3);assert.equal(b.ally.defense,a.ally.defense+2);assert.equal(b.ally.hp,scaledBeast('aqua',s.progress).hp);assert.deepEqual(createBattle('moss',s.progress,'aqua',{},equipment,upgrades),a);});
test('Summoner: save restores talents and exact boosted active battle',()=>{const s=veteran();s.bag=chooseSpecialization(learned(s.bag,s.progress,'assault'),s.progress,'assault',false);s.team=['aqua','moss'];s.battle=act({...createBattle('moss',s.progress,s.team,s.health,s.bag.equipment,s.bag.gearUpgrades,summonerBonus(s.bag.summoner)),captureRoll:.4,lootRoll:.5},'guard');assert.deepEqual(decodeSave(encodeSave(s)),s);const forged=structuredClone(s);forged.battle.team[0].beast.attack=99999;assert.equal(decodeSave(encodeSave(forged)).battle.team[0].beast.attack,s.battle.team[0].beast.attack);});
test('Summoner: invalid ranks, overspending and invalid specializations rejected',()=>{const s=veteran();for(const bad of [{ranks:{assault:4,ward:0,balance:0},specialization:null},{ranks:{assault:3,ward:3,balance:3},specialization:null},{ranks:{assault:0,ward:0,balance:0},specialization:'ward'},{ranks:{assault:0,ward:0,balance:0},specialization:'fake'},{ranks:{assault:-1,ward:0,balance:0},specialization:null},{ranks:{assault:1.5,ward:0,balance:0},specialization:null},{ranks:{assault:0,ward:0,balance:0,fake:0},specialization:null}])assert.throws(()=>decodeSave(encodeSave({...s,bag:{...s.bag,summoner:bad}})));assert.throws(()=>decodeSave(JSON.stringify({schema:18,...s,bag:{...s.bag,summoner:emptySummoner()}})));});
test('Summoner: schema 18 exploration and active fight migrate without losing prior slot',()=>{const s=veteran();for(const w of exploration43.WAYPOINTS)s.bag=exploration43.discover(s.bag,w.id,w,w.zone);const t=exploration43.TREASURES[0];s.bag=exploration43.discover(s.bag,t.id,t,t.zone);s.battle={...createBattle('moss',s.progress),captureRoll:.2,lootRoll:.3};const raw=JSON.stringify({schema:18,...s}),m=new Map([[PRE_SUMMONER_SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const result=loadSave(port);assert.equal(result.status,'loaded');assert.deepEqual(result.snapshot,s);assert.equal(result.snapshot.bag.summoner,undefined);assert.ok(writeSave(port,result.snapshot));assert.equal(m.get(PRE_SUMMONER_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,s);});
}

// ===== Stability / save transfer / balance =====
import * as settings45 from '../src/game/settings.ts';
import * as transfer45 from '../src/game/saveTransfer.ts';
{
const {test}=_module0,assert=_module1;
const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY,PRE_STABILITY_SAVE_KEY}= _module2;
const {DEFAULT_SETTINGS,SETTINGS_KEY,loadSettings,writeSettings,normalizeSettings,renderSettings,reducedMotion}=settings45;
const {IMPORT_BACKUP_KEY,MAX_IMPORT_BYTES,readImport,exportSnapshot,replaceSave}=transfer45;
function memory(entries=[]){const m=new Map(entries);return {m,port:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};}
test('Stability: settings default and invalid records normalize without altering game saves',()=>{const {m,port}=memory([[SAVE_KEY,'untouched'],[SETTINGS_KEY,'bad json']]);assert.deepEqual(loadSettings(port),DEFAULT_SETTINGS);assert.deepEqual(normalizeSettings({quality:'ultra',motion:3,showTrackers:'false'}),DEFAULT_SETTINGS);assert.ok(writeSettings(port,{quality:'low',motion:'reduced',showTrackers:false}));assert.deepEqual(loadSettings(port),{quality:'low',motion:'reduced',showTrackers:false,showDiagnostics:false,frameLimit:'display'});assert.equal(m.get(SAVE_KEY),'untouched');});
test('Stability: settings storage errors recover and do not claim success',()=>{const port={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};assert.deepEqual(loadSettings(port),DEFAULT_SETTINGS);assert.equal(writeSettings(port,DEFAULT_SETTINGS),false);});
test('Stability: low graphics lowers resolution cap and disables shadows and AA; system motion honored',()=>{assert.deepEqual(renderSettings('standard',3),{pixelRatio:1.7,shadows:true,antialias:true});assert.deepEqual(renderSettings('low',3),{pixelRatio:1,shadows:false,antialias:false});assert.equal(renderSettings('low',.8).pixelRatio,.8);assert.equal(renderSettings('standard',NaN).pixelRatio,1);assert.equal(reducedMotion(DEFAULT_SETTINGS,true),true);assert.equal(reducedMotion(DEFAULT_SETTINGS,false),false);assert.equal(reducedMotion({...DEFAULT_SETTINGS,motion:'reduced'},false),true);});
test('Stability: export roundtrips an actual live snapshot, including battle and rolls',()=>{const s=freshSnapshot('clearing');s.battle=_module6.act({..._module6.createBattle('moss',s.progress),captureRoll:.15,lootRoll:.25},'guard');assert.deepEqual(readImport(exportSnapshot(s)),s);assert.deepEqual(readImport('\uFEFF'+exportSnapshot(s)),s);});
test('Stability: invalid, future schema, oversized and inconsistent import leaves all bytes intact',()=>{const s=freshSnapshot(),raw=exportSnapshot(s);const {m,port}=memory([[SAVE_KEY,raw],[IMPORT_BACKUP_KEY,'previous']]);const before=[...m];for(const bad of ['{','null',JSON.stringify({schema:999,...s}),JSON.stringify({schema:19,...s,team:['fake']}),' '.repeat(MAX_IMPORT_BYTES+1)]){assert.throws(()=>readImport(bad));assert.equal(replaceSave(port,bad,s),false);assert.deepEqual([...m],before);}});
test('Stability: import backs up current live position, keeps old slot and settings, then loads incoming',()=>{const old=freshSnapshot(),current=freshSnapshot('clearing'),incoming=freshSnapshot();incoming.bag=exploration43.discover(incoming.bag,exploration43.WAYPOINTS[0].id,exploration43.WAYPOINTS[0],'city');const raw=exportSnapshot(old),{m,port}=memory([[SAVE_KEY,raw],[PRE_STABILITY_SAVE_KEY,raw],[SETTINGS_KEY,'settings']]);assert.ok(replaceSave(port,exportSnapshot(incoming),current));assert.deepEqual(decodeSave(m.get(IMPORT_BACKUP_KEY)),current);assert.deepEqual(loadSave(port).snapshot,incoming);assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.equal(m.get(SETTINGS_KEY),'settings');});
test('Stability: backup is itself importable to restore pre-import progress',()=>{const a=freshSnapshot('clearing'),b=freshSnapshot();const {m,port}=memory([[SAVE_KEY,exportSnapshot(a)]]);assert.ok(replaceSave(port,exportSnapshot(b),a));const backup=m.get(IMPORT_BACKUP_KEY);assert.ok(replaceSave(port,backup,b));assert.deepEqual(loadSave(port).snapshot,a);assert.deepEqual(readImport(m.get(IMPORT_BACKUP_KEY)),b);});
test('Stability: storage refusal to write backup or new save never replaces current save',()=>{const a=freshSnapshot(),b=freshSnapshot('clearing'),raw=exportSnapshot(a);for(const denied of [IMPORT_BACKUP_KEY,SAVE_KEY]){const {m,port}=memory([[SAVE_KEY,raw]]);const fail={...port,setItem:(k,v)=>{if(k===denied)throw Error('quota');port.setItem(k,v);}};assert.equal(replaceSave(fail,exportSnapshot(b),a),false);assert.equal(m.get(SAVE_KEY),raw);}});
test('Stability: recovering from invalid local save preserves its exact bytes before replacing',()=>{const raw='unreadable original',s=freshSnapshot();const {m,port}=memory([[PRE_STABILITY_SAVE_KEY,raw]]);assert.equal(loadSave(port).status,'invalid');assert.ok(replaceSave(port,exportSnapshot(s),null));assert.equal(m.get(IMPORT_BACKUP_KEY),raw);assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: old schema 19 slot remains byte-exact and supports independent rollback',()=>{const s=freshSnapshot('clearing');s.battle={..._module6.createBattle('moss',s.progress),captureRoll:.2,lootRoll:.3};const raw=JSON.stringify({schema:19,...s}),{m,port}=memory([[PRE_STABILITY_SAVE_KEY,raw]]);assert.deepEqual(loadSave(port).snapshot,s);assert.ok(writeSave(port,loadSave(port).snapshot));assert.equal(m.get(PRE_STABILITY_SAVE_KEY),raw);assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: import older supported schema and re-encode as current schema',()=>{const s=freshSnapshot('clearing'),{m,port}=memory();assert.ok(replaceSave(port,JSON.stringify({schema:18,...s}),null));assert.equal(JSON.parse(m.get(SAVE_KEY)).schema,_module2.SAVE_SCHEMA);assert.deepEqual(loadSave(port).snapshot,s);});
test('Stability: UI guards import reload against pagehide autosave; settings pause world',()=>{const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.match(app,/const paused=[^;]*settingsOpen/);assert.match(app,/useAutosave\(.*saveBlocked,replacingSave,setSaveStatus\)/);assert.match(_module8.readFileSync(new URL('../src/components/useAutosave.ts',import.meta.url),'utf8'),/replacing: \(\) => replacingSave.current/);assert.match(app,/replacingSave.current=true;if\(!replaceSave/);assert.match(app,/window.location.reload\(\)/);assert.match(world,/if\(document.hidden\)\{last=now;keys.clear\(\)/);assert.match(world,/live.length!==lastLive.length/);});
// Actual combat with legal actions, fixed capture successes to isolate class balance.
function campaign(path,roll){const {initialProgress,scaledBeast,BEASTS,restoreHealth,saveHealth,createBattle,act,switchBeast,claimVictory,levelProgress}= _module6;const {emptyBag,gather,RESOURCES}= _module4;const {craft,equip,FORGE}= _module7;const {learnTalent,chooseSpecialization,summonerBonus}=summoner44;let p=structuredClone(initialProgress),h={},bag=emptyBag();for(const r of RESOURCES)bag=gather(bag,r.id,r);let turns=0,failed=null;
const order=['moss','ember','spark','stone','gale','wisp','sentinel','fern','moon','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray','tide','phoenix','quartz','harpy','scarab','leviathan','eclipse','iron','aether'];
for(const id of order){if(path){for(let i=0;i<3;i++)bag=learnTalent(bag,p,path,false);bag=chooseSpecialization(bag,p,path,false);for(const other of summoner44.PATHS.filter(x=>x!==path))for(let i=0;i<3;i++)bag=learnTalent(bag,p,other,false);}let team=p.cards.slice().sort((a,b)=>scaledBeast(b,p).level-scaledBeast(a,p).level||BEASTS[b].level-BEASTS[a].level).slice(0,3);if(p.cards.length<=3)team=p.cards;h=restoreHealth(p.cards,p,h);let b=createBattle(id,p,team,h,bag.equipment,bag.gearUpgrades,summonerBonus(bag.summoner));
for(let i=0;i<80&&b.status==='active';i++){if(!b.allyHp){const next=b.team.find(f=>f.hp>0);if(!next)break;b=switchBeast(b,next.id);continue;}const score=n=>(n.status==='victory'?10000:0)+(b.enemyHp-n.enemyHp)*1.5+(n.allyHp-b.allyHp)*.6+(n.energy-b.energy)*2;b=['attack','skill','heavy','ward','weapon','guard'].map(a=>act(b,a)).filter(n=>n!==b).sort((a,c)=>score(c)-score(a))[0];turns++;}
if(b.status!=='victory'){failed=id;break;}b={...b,captureRoll:roll(),lootRoll:roll()};bag=_module10.grantHuntLoot(bag,p,b);p=claimVictory(p,b);h=saveHealth(h,b);if(id==='ember')for(const g of ['claws','armor','crystal','charm']){bag=craft(bag,g,FORGE);assert.ok(bag.crafted.includes(g));bag=equip(bag,'aqua',g,p.cards);}const s={...freshSnapshot(),progress:p,health:h,cleared:[...p.defeated],bag,team:['aqua']};assert.deepEqual(decodeSave(encodeSave(s)),s);}
return {wins:p.defeated.length,cards:p.cards.length,level:levelProgress(p.xp).level,turns,failed};}
for(const path of [null,...summoner44.PATHS])test(`Balance: full 26-encounter campaign (${path??'no talents'}, guaranteed capture)`,t=>{const result=campaign(path,()=>0);t.diagnostic(JSON.stringify(result));assert.equal(result.wins,26);assert.equal(result.cards,27);assert.equal(result.level,24);});
test('Balance: fixed-seed probabilistic capture diagnostic (no retries, not a balance guarantee)',t=>{const results=[];for(let seed=1;seed<=12;seed++){let x=seed;const roll=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);const path=summoner44.PATHS[(seed-1)%3];results.push({seed,path,...campaign(path,roll)});}t.diagnostic(JSON.stringify(results));assert.ok(results.every(r=>r.wins>=2&&r.wins<=26&&r.cards<=r.wins+1));});
}

// V0.1.0: the printed series and landscape plates are presentation-only.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {BEASTS,ELEMENT_NAMES}=_module6;
const {CARD_NUMBERS,CARD_SET,cardNumber,rarityRank,ELEMENT_SIGILS}=await import('../src/game/cardIdentity.ts');
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Chronicle series: all IDs have distinct, stable printed numbers',()=>{
 assert.deepEqual(Object.keys(CARD_NUMBERS).sort(),Object.keys(BEASTS).sort());
 assert.deepEqual(Object.values(CARD_NUMBERS).sort((a,b)=>a-b),Array.from({length:43},(_,i)=>i+1));
 assert.equal(CARD_SET,'SC');assert.equal(cardNumber('aqua'),'SC 001');assert.equal(cardNumber('aether'),'SC 027');assert.ok(Object.isFrozen(CARD_NUMBERS));
});
test('Chronicle series: six explicit rarity ranks and six element sigils',()=>{
 const rarities=['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический'];
 assert.deepEqual(rarities.map(rarityRank),[1,2,3,4,5,6]);assert.equal(rarityRank('unknown'),1);
 assert.deepEqual(Object.keys(ELEMENT_SIGILS).sort(),Object.keys(ELEMENT_NAMES).sort());assert.equal(new Set(Object.values(ELEMENT_SIGILS)).size,6);
 for(const b of Object.values(BEASTS))assert.ok(rarities.includes(b.rarity));
});
test('Chronicle series: all six vector plates are local and wired to element selectors',()=>{
 const css=styleSource(),assets=[];
 for(const el of Object.keys(ELEMENT_NAMES)){
  const svg=read(`src/assets/cards/${el}.svg`);assets.push(svg);
  assert.ok(css.includes(`.summon-card[data-element='${el}'] .summon-card-art{background-image:url('../assets/cards/${el}.svg');}`));
  assert.match(svg,/viewBox="0 0 600 480"/);assert.doesNotMatch(svg,/<script|<image|<foreignObject|\bhref=/i);
 }
 assert.equal(new Set(assets).size,6);
});
test('Chronicle series: shared card component retains dynamic stats, loadout, skills and reward wiring',()=>{
 const card=read('src/components/BeastCard.tsx');assert.match(card,/cardNumber\(id\)/);assert.match(card,/rarityRank\(beast.rarity\)/);assert.match(card,/cardPresentation\(id,progress,gear,upgrades\)/);assert.doesNotMatch(card,/<BeastArt[^>]*gear=/);assert.match(card,/skills.map/);assert.match(card,/hp\?\?beast.hp/);
 assert.match(read('src/components/Collection.tsx'),/<BeastCard/);assert.match(read('src/components/CardReveal.tsx'),/<BeastCard/);
});
}

// V0.1.1: first locally bundled illustrations; equipment uses the live SVG.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Portraits: all twenty-seven beasts have local WebP assets',()=>{
 const ids=Object.keys(_module6.BEASTS).filter(id=>!VALLEY_IDS.includes(id)&&cardPortrait(id));
 assert.deepEqual(ids.sort(),['aether','aqua','basalt','cinder','eclipse','ember','fern','frost','gale','glacier','harpy','iron','leviathan','moon','moss','obsidian','phoenix','quartz','ray','scarab','sentinel','spark','stone','storm','thorn','tide','wisp']);
 const assets=ids.map(id=>{const url=new URL(cardPortrait(id));assert.equal(url.protocol,'file:');assert.ok(url.pathname.endsWith(`/src/assets/portraits/${id}.webp`));const data=readFileSync(url);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>10000&&data.length<500000);return data.toString('base64');});
 assert.equal(new Set(assets).size,27);
});
test('Portraits: equipment preview always retains live SVG; image error fallback remains',()=>{
 
 assert.equal(Object.keys(_module6.BEASTS).filter(id=>!cardPortrait(id)).length,0);
 const card=read('src/components/BeastCard.tsx'),collection=read('src/components/Collection.tsx');
 assert.match(card,/cardPortrait\(id\)/);assert.match(card,/portrait!==failedPortrait/);assert.match(card,/onError=\{\(\)=>setFailedPortrait/);
});
test('Portraits: reward, card data and compact geometry keep shared presentation',()=>{
 const card=read('src/components/BeastCard.tsx'),css=styleSource();
 assert.match(card,/cardPresentation\(id,progress,gear,upgrades\)/);assert.match(card,/cardNumber\(id\)/);assert.match(read('src/components/CardReveal.tsx'),/<BeastCard/);
 assert.match(css,/\.card-reveal \.summon-card-full\{grid-template-columns:220px/);
 assert.match(css,/\.summon-card-portrait\{[^}]*height:auto;aspect-ratio:1\/2;object-fit:contain/);
});
}


// V0.1.2: fullscreen primary menus, preserving compact confirmations and SVG equipment.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Fullscreen: primary menus remain fullscreen and NPC services dock beside dialogue',()=>{
 for(const name of ['Collection','Bestiary','SummonerProfile','WorldMap','TowerTravel','SettingsPanel'])assert.match(read(`src/components/${name}.tsx`),/className=(?:"|\{`)overlay-panel panel fullscreen-menu /);
 const app=read('src/App.tsx');for(const name of ['inventory-panel','quest-journal'])assert.ok(app.includes(`overlay-panel panel fullscreen-menu ${name}`));
 for(const name of ['reset-panel','city-dialog'])assert.ok(app.includes(`overlay-panel panel ${name}`));assert.match(read('src/components/Forge.tsx'),/docked\?"npc-service-panel":"fullscreen-menu"/);assert.match(app,/city-dialog npc-service-panel/);assert.match(app,/className="npc-session"/);
});
test('Fullscreen: viewport bounds, independent scrolling, sticky close and responsive collection',()=>{
 const css=styleSource();assert.match(css,/\.overlay-panel\.fullscreen-menu\{position:fixed;inset:0;[^}]*width:100%;height:100dvh;max-width:none;max-height:none;transform:none;/);assert.match(css,/\.fullscreen-menu \.overlay-head\{position:sticky;top:0;/);assert.match(css,/\.fullscreen-menu \.collection-body\{flex:1;min-height:0;/);assert.match(css,/\.fullscreen-menu \.compact-cards\{grid-template-columns:repeat\(auto-fill/);
});
test('Fullscreen: world stays paused and new close shortcuts and keyboard focus are wired',()=>{
 const app=read('src/App.tsx');assert.match(app,/const paused=[^;]*collection\|\|inventory[^;]*journal/);assert.match(app,/const command=escapeCommand\(\{native,editor:worldBuilderOpen,battle:!!battle,overlay:openOverlay,menu:moreOpen\}\)/);assert.match(app,/if\(command==='intro'\)finishIntro\(\)/);assert.match(app,/if\(command==='close-overlay'\)showTopPanel\(null\)/);assert.match(app,/menu.querySelector<HTMLElement>\('\.overlay-head button'\)\?\?focusable\(\)\[0\]/);assert.match(app,/document.removeEventListener\('keydown',trap\)/);assert.match(app,/previous\?\.isConnected\)previous.focus/);
});
test('Portraits: full, compact and reward portraits all contain instead of crop; meta is outside the picture',()=>{
 const css=styleSource();const rules=[...css.matchAll(/([^{}]*\.summon-card-portrait)\{([^}]*)\}/g)];assert.ok(rules.length>=1);for(const [,selector,body] of rules){if(body.includes('object-fit:'))assert.match(body,/object-fit:contain/,selector);}assert.match(css,/\.summon-card-illustrated \.summon-card-meta\{position:relative;inset:auto/);assert.match(read('src/components/BeastCard.tsx'),/loading=\{compact\?'lazy':'eager'\}/);
});
}

// V0.1.3: portrait coverage follows the stable printed catalogue order.
{
const {test}=_module0,assert=_module1.default;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 001–027 are illustrated',()=>{
 for(const [id,number] of Object.entries(CARD_NUMBERS)){
  assert.equal(Boolean(cardPortrait(id)),number<=43,id);
  
 }
});
}

// V0.1.4: keep the bundled artwork and registry in sync.
{
const {test}=_module0,assert=_module1.default,{readdirSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
test('Portraits: every bundled artwork belongs to exactly one registered beast',()=>{
 const actual=readdirSync(new URL('../src/assets/portraits/',import.meta.url)).sort();
 const expected=Object.keys(_module6.BEASTS).filter(id=>cardPortrait(id)).map(id=>id+'.webp').sort();
 assert.deepEqual(actual,expected);
});
}

// V0.1.5: explicitly verify new portrait dimensions and stable beast identities.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 013–015 have vertical 512x1024 WebP art and retain SVG equipment',()=>{
 for(const [id,number,element] of [['frost',13,'water'],['glacier',14,'air'],['cinder',15,'fire']]){
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
}

// V0.1.6: explicitly verify new portrait dimensions and stable beast identities.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 016–018 have vertical 512x1024 WebP art and retain SVG equipment',()=>{
 for(const [id,number,element] of [['basalt',16,'earth'],['thorn',17,'nature'],['ray',18,'lightning']]){
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
}

// V0.1.7: explicitly verify new portrait dimensions and stable beast identities.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 019–021 have vertical 512x1024 WebP art and retain SVG equipment',()=>{
 for(const [id,number,element] of [['tide',19,'water'],['phoenix',20,'fire'],['quartz',21,'earth']]){
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
}

// V0.1.8: explicitly verify new portrait dimensions and stable beast identities.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 022–024 have vertical 512x1024 WebP art and retain SVG equipment',()=>{
 for(const [id,number,element] of [['harpy',22,'air'],['scarab',23,'lightning'],['leviathan',24,'water']]){
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
}

// V0.1.9: explicitly verify new portrait dimensions and stable beast identities.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait}=await import('../src/components/portraitAssets.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('Portraits: SC 025–027 have vertical 512x1024 WebP art and retain SVG equipment',()=>{
 for(const [id,number,element] of [['eclipse',25,'air'],['iron',26,'earth'],['aether',27,'air']]){
  assert.equal(CARD_NUMBERS[id],number);assert.equal(_module6.BEASTS[id].element,element);
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
}

// V0.2.0: pilot sprites, alpha, anchors, shared renderer and save compatibility.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Sprites: SC 001–027 use transparent 600×480 WebP assets',()=>{
 const ids=['aqua','moss','ember','spark','stone','gale','wisp','sentinel','fern','moon','obsidian','storm','frost','glacier','cinder','basalt','thorn','ray','tide','phoenix','quartz','harpy','scarab','leviathan','eclipse','iron','aether',...VALLEY_IDS];
 assert.deepEqual(new Set(ids),new Set(Object.keys(_module6.BEASTS)));
 for(const [index,id] of ids.entries()){
  assert.equal(CARD_NUMBERS[id],index+1);
  const data=readFileSync(new URL(`../src/assets/sprites/${id}.webp`,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10,'alpha flag');
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[600,480]);
 }
});
test('Shared SVG uses inline sprite data, correct equipment anchors, and legacy fallback',()=>{
 const assets=read('src/components/spriteAssets.ts');
 for(const id of ['aqua','moss','ember'])assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));
 const art=read('src/components/BeastArt.tsx'),texture=read('src/components/spriteTexture.tsx');
 assert.match(art,/forceLegacy\|\|failedSpecies===species/);
 assert.match(art,/<image href=\{raster\}[^>]*onError=/);
 assert.match(texture,/renderToStaticMarkup\(<BeastArt/);
 assert.match(texture,/textureUrl\(id,true\)/);
});
}

// V0.2.1: species-based presentation; combat state and distances are independent.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {BEAST_SCALE,beastScale,worldBeastLayout,battleBeastScale,COMPANION_VISUAL_SCALE}=await import('../src/components/beastScale.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Species sizes cover every beast with ordered small and large silhouettes',()=>{
 assert.deepEqual(Object.keys(BEAST_SCALE).sort(),Object.keys(_module6.BEASTS).sort());
 for(const id of Object.keys(BEAST_SCALE)){
  const s=beastScale(id);assert.ok(s>=.5&&s<=2.25);assert.ok(battleBeastScale(id)>=.43&&battleBeastScale(id)<=1);
  const w=worldBeastLayout(id),p=worldBeastLayout(id,true);assert.ok(w.width>w.height&&p.height<w.height);
  assert.ok(w.labelY>w.gemY&&w.gemY>.12+.9*w.height);assert.ok(p.labelY>.12+.9*p.height);
  assert.ok(Math.abs(p.height/w.height-COMPANION_VISUAL_SCALE)<1e-10);
 }
 for(const [a,b] of [['spark','moss'],['moss','ember'],['gale','stone'],['stone','basalt'],['stone','iron'],['iron','aether']]){
  assert.ok(beastScale(a)<beastScale(b));assert.ok(battleBeastScale(a)<battleBeastScale(b));assert.ok(worldBeastLayout(a,true).height<worldBeastLayout(b,true).height);
 }
 assert.equal(beastScale('unknown'),1);
});
test('World updates sprite size on companion change without a nameplate, wild gem follows species layout',()=>{
 const w=read('src/components/World.tsx');assert.match(w,/worldBeastLayout\(e.id\)/);assert.match(w,/worldBeastLayout\(currentPet,true\);pet.scale.set\(layout.width,layout.height,1\)/);assert.match(w,/c.gem.position.y=c.layout.gemY/);assert.doesNotMatch(w,/initialPetLayout.labelY|petLabel/);
 const app=read('src/App.tsx'),css=styleSource();assert.match(app,/battleBeastScale\(beast.id,beast.trial\)/);assert.match(css,/transform-origin:50% 90%;transform:scale\(var\(--beast-scale,1\)\)/);assert.match(css,/scale\(calc\(-1 \* var\(--beast-scale,1\)\),var\(--beast-scale,1\)\)/);
});
test('SC 004–006 have inline assets',()=>{
 const assets=read('src/components/spriteAssets.ts');
 for(const id of ['spark','stone','gale']){
  assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));
 }
});
}

// V0.2.2: one image contract, no stretching/cropping of creatures, stable collection layout.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {cardPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT}=await import('../src/components/portraitAssets.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Portrait standard: all 27 WebP files are exactly 512 × 1024, without alpha',()=>{
 assert.deepEqual([PORTRAIT_WIDTH,PORTRAIT_HEIGHT],[512,1024]);
 for(const id of Object.keys(_module6.BEASTS)){
  const data=readFileSync(new URL(cardPortrait(id)));let size;
  for(let offset=12;offset+8<=data.length;){
   const type=data.toString('ascii',offset,offset+4),length=data.readUInt32LE(offset+4),start=offset+8;
   assert.ok(start+length<=data.length);
   if(type==='VP8X'){assert.equal(data[start]&0x10,0);size=[1+data.readUIntLE(start+4,3),1+data.readUIntLE(start+7,3)];break;}
   if(type==='VP8 '){assert.deepEqual([...data.subarray(start+3,start+6)],[157,1,42]);size=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];break;}
   if(type==='VP8L'){assert.equal(data[start],0x2f);const bits=data.readUInt32LE(start+1);assert.equal((bits>>>28)&1,0);size=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];break;}
   offset=start+length+(length%2);
  }
  assert.deepEqual(size,[512,1024],id);
 }
});
test('Card layout: intrinsic 1:2 portrait, stable slots after filtering, grouped details and team status',()=>{
 const css=styleSource(),card=read('src/components/BeastCard.tsx'),collection=read('src/components/Collection.tsx');
 assert.match(card,/width=\{PORTRAIT_WIDTH\} height=\{PORTRAIT_HEIGHT\}/);
 assert.match(css,/\.summon-card-portrait\{[^}]*height:auto;aspect-ratio:1\/2;object-fit:contain/);
 assert.match(css,/\.fullscreen-menu \.compact-cards\{grid-template-columns:repeat\(auto-fill/);
 assert.match(card,/className="summon-card-details"/);assert.match(css,/\.summon-card-details\{display:grid;align-content:start/);
 assert.match(collection,/className="collection-card-membership gold"/);
});
test('SC 007–009 have inline sprites',()=>{
 const assets=read('src/components/spriteAssets.ts');for(const id of ['wisp','sentinel','fern']){
  assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));
 }
});
}

// V0.2.3: keep the common canvas and species scale, with distinct gear anchors.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
test('SC 010–012 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,scale] of [['moon',1.10],['obsidian',1.68],['storm',1.35]]){
  assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.4: SC 013–015, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 013–015 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['frost',13,1.22],['glacier',14,1.62],['cinder',15,1.08]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.5: SC 016–018, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 016–018 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['basalt',16,2.08],['thorn',17,1.52],['ray',18,1.42]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.6: SC 019–021, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 019–021 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['tide',19,1.55],['phoenix',20,1.68],['quartz',21,1.78]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.7: SC 022–024, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 022–024 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['harpy',22,1.42],['scarab',23,1.28],['leviathan',24,2.15]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.8: SC 025–027, established size and inline/gear contracts.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {beastScale}=await import('../src/components/beastScale.ts');
const {CARD_NUMBERS}=await import('../src/game/cardIdentity.ts');
test('SC 025–027 have inline sprites and retained species scale',()=>{
 const assets=readFileSync(new URL('../src/components/spriteAssets.ts',import.meta.url),'utf8');
 for(const [id,n,scale] of [['eclipse',25,1.72],['iron',26,1.90],['aether',27,2.25]]){
  assert.equal(CARD_NUMBERS[id],n);assert.ok(['sprites','retouched'].some(folder=>assets.includes(`../assets/${folder}/${id}.webp?inline`)));assert.equal(beastScale(id),scale);
 }
});
}

// V0.2.9: artwork only; every recipe maps to a transparent square icon.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const GEAR_ART_SIZE=256;
const {RECIPES}=await import('../src/game/equipment.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('All equipment recipes have individual inline transparent 256x256 WebP illustrations',()=>{
 assert.equal(GEAR_ART_SIZE,256);assert.equal(Object.keys(RECIPES).length,21);
 const assets=read('src/components/gearAssets.ts');
 for(const id of Object.keys(RECIPES)){
  const data=readFileSync(new URL(`../src/assets/gear/${id}.webp`,import.meta.url));
  assert.ok(assets.includes(`../assets/gear/${id}.webp?inline`));
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10);
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[GEAR_ART_SIZE,GEAR_ART_SIZE]);
 }
});
test('Equipment art is shared by world, battle and inventory UI with legacy fallback',()=>{
 const art=read('src/components/BeastArt.tsx'),icon=read('src/components/GearIcon.tsx');
 assert.match(icon,/src=\{gearArt\(id\)\}/);assert.match(icon,/gearRecipe\(id\)\.icon/);
 for(const f of ['src/components/Collection.tsx','src/components/Forge.tsx','src/App.tsx'])assert.match(read(f),/<GearIcon\b/);
});
}

// V0.3.0: animation descriptors consume actual phase deltas without modifying them.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {describeFx,impactMs,phaseMs,FX_COLORS}=await import('../src/components/battleMotion.ts');
const p={side:'ally',action:'attack',element:'fire',attack:true,allyDelta:0,enemyDelta:-12,allyShieldDelta:0,enemyShieldDelta:-8,allyCombat:{shield:0},enemyCombat:{shield:0}};
test('Attacks have time for anticipation and recovery, with shorter non-attacking phases',()=>{
 assert.equal(phaseMs(p),1480);assert.equal(impactMs(p),740);assert.equal(phaseMs({...p,action:'heavy'}),1800);assert.equal(phaseMs({...p,action:'guard',attack:false}),1000);assert.equal(phaseMs({...p,action:'switch'}),420);assert.equal(phaseMs({...p,action:'skip'}),500);assert.equal(new Set(Object.values(FX_COLORS)).size,6);
});
test('Visual feedback uses actual deltas, distinguishes shield break from shield damage',()=>{
 const before=JSON.stringify(p),a=describeFx(p,'ally'),e=describeFx(p,'enemy');assert.equal(a.mode,'melee');assert.equal(a.struck,false);assert.equal(e.delta,-12);assert.equal(e.shield,-8);assert.ok(e.struck&&e.broken);assert.equal(describeFx({...p,enemyCombat:{shield:3}},'enemy').broken,false);assert.equal(JSON.stringify(p),before);
 const heal=describeFx({...p,action:'guard',attack:false,allyDelta:9,allyShieldDelta:12},'ally');assert.equal(heal.mode,'guard');assert.equal(heal.delta,9);assert.equal(heal.shield,12);
});
test('No projectile or cast on skip/switch; only damaging innate actions fly',()=>{
 for(const action of ['skip','switch']){const f=describeFx({...p,action},'ally');assert.equal(f.cast,false);assert.equal(f.projectile,false);}
 assert.equal(describeFx(p,'ally').projectile,false);assert.equal(describeFx({...p,action:'skill'},'ally').projectile,true);assert.equal(describeFx({...p,action:'skill',attack:false},'ally').projectile,false);
});
test('Signature moves distinguish contact, lunar projectile and falling rocks at the shared impact cue',async()=>{
 const {combatSoundPlan}=await import('../src/audio/combatSound.ts');
 const phase={...p,passives:[]};
 for(const [action,beast,expected] of [
  ['skill',{id:'moon'},['fang',true,false]],
  ['skill',{id:'stone'},['fist',true,false]],
  ['heavy',{id:'moon'},['pulse',false,true]],
  ['heavy',{id:'stone'},['rockfall',false,false]],
  ['weapon',{id:'moon',gear:{weapon:'fang'}},['silver',true,false]],
  ['weapon',{id:'stone',gear:{weapon:'hammer'}},['monolith',true,false]],
 ]){
  const move={...phase,action,side:'enemy',allyDelta:-12,enemyDelta:0};
  const {visual,melee,projectile}=describeFx(move,'ally',beast);
  assert.deepEqual([visual,melee,projectile],expected);
  assert.equal(combatSoundPlan(move).find(event=>event.cue==='hit').offset,impactMs(move)/1000);
 }
});
test('Every beast has authored effects for basic, guard and innate actions on either side',async()=>{
 const {BEAST_BATTLE_FX,beastMoveFx}=await import('../src/components/beastBattleFx.ts');
 const {BEASTS,MOVES}=await import('../src/game/battle.ts');
 assert.deepEqual(Object.keys(BEAST_BATTLE_FX).sort(),Object.keys(BEASTS).sort());
 assert.equal(new Set(Object.values(BEAST_BATTLE_FX).map(profile=>profile.light)).size,Object.keys(BEASTS).length);
 for(const id of Object.keys(BEASTS))for(const action of ['attack','guard','skill','heavy','ward']){
  const move=beastMoveFx(id,action);
  assert.ok(move?.motif,`${id}:${action}`);
  const attack=action==='attack'||(MOVES[id][action]?.power??0)>0;
  for(const side of ['ally','enemy']){
   const phase={...p,action,attack,side};
   const fx=describeFx(phase,side,BEASTS[id]);
   assert.equal(fx.actor,true);
   assert.equal(fx.melee,move.delivery==='contact');
   assert.equal(Number(fx.melee)+Number(fx.projectile)+Number(fx.beam)+Number(fx.targeted),Number(attack),`${id}:${action}:${side}`);
  }
 }
});
test('Lunges start without a backward offset and read the approach for their own side',()=>{
 const css=styleSource();
 const lunge=css.match(/@keyframes beast-lunge\{[\s\S]*?\n\}/)?.[0];
 assert.ok(lunge);
 assert.doesNotMatch(lunge,/--recoil|--advance/);
 for(const side of ['ally','enemy'])assert.ok(css.includes(`.fighter.${side}{--melee-travel:var(--${side}-approach,0px);}`));
});
test('Shield and auras share the moving sprite, while hit results stay on the arena layer',()=>{
 const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 const fx=readFileSync(new URL('../src/components/BattleFx.tsx',import.meta.url),'utf8');
 assert.match(app,/<div key=\{`motion:\$\{phaseKey\}`}[^\n]*>\s*\{[^\n]*className="beast-shield"[^\n]*\n\s*<BeastArt[^\n]*\n\s*\{hp>0&&<StatusAura[^\n]*\n\s*\{hp>0&&phase&&<FighterFx layer="body"[^\n]*\n\s*<\/div>\n\s*[^\n]*fighter-life-fx[^\n]*\n\s*\{phase&&<FighterFx key=\{`fx:\$\{phaseKey\}`} layer="arena"/);
 assert.match(fx,/\{impacted&&\(body\?<\>/);
});
test('Battle observers expose only their own log lines, including switch and lethal attacks',async()=>{
 const {act,createBattle,switchBeast}=await import('../src/game/battle.ts');
 const initial=createBattle('ember',0,['aqua','moss']);
 const phases=[];
 const swapped=switchBeast(initial,'moss',phase=>phases.push(phase));
 assert.deepEqual(phases.map(phase=>phase.action==='switch'),[true,false]);
 assert.deepEqual(phases[0].log,['Моховой лис выходит на поле.']);
 assert.deepEqual(swapped.log.slice(initial.log.length),phases.flatMap(phase=>phase.log));
 const lethal=[];
 const won=act({...initial,enemyHp:1},'attack',phase=>lethal.push(phase));
 assert.equal(lethal.length,2);
 assert.deepEqual(lethal.map(p=>p.side),['enemy','ally']);
 assert.deepEqual(won.log.slice(initial.log.length,-1),lethal.flatMap(p=>p.log));
 assert.equal(won.log.at(-1),'Противник повержен!');
});
test('New visual layers preserve reduced motion, phase keys and single sprite structure',()=>{
 const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8'),fx=read('src/components/BattleFx.tsx'),css=styleSource(),app=read('src/App.tsx');for(const element of Object.keys(FX_COLORS))assert.ok(fx.includes(`case '${element}'`));assert.match(css,/\.reduce-motion \.fighter-fx \*\{animation:none!important;\}/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(app,/\?120:phaseMs\(phase\)/);assert.match(fx,/broken&&<svg className="fx-break"/);assert.match(fx,/delta>0&&<span className="fx-heal-ring"/);
});
}

// V0.3.1: status and passive presentation follows state and observer events.
{
const {test}=_module0,assert=_module1.default;
const {describeStatuses,statusAura,describePassives,PASSIVE_GROUP,STATUS_STYLE}=await import('../src/components/battleStatusModel.ts');
const {emptyCombat,combatLabels,PASSIVES}=_module16;
const {createBattle,act,freshTactics,switchBeast}=_module6;
const collect=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases};};
test('Status chips retain all 18 original and new labels, values and durations without mutating state',()=>{
 const s={shield:10,burn:2,bleed:1,regen:2,weak:3,vulnerable:2,freeze:1,freezeLock:3,charge:2,count:1,mask:5,haste:2,slow:1,rage:30,counter:45,ready:true,guarded:true,used:true};const before=structuredClone(s);
 assert.deepEqual(describeStatuses(s).map(x=>x.label),combatLabels(s));assert.equal(describeStatuses(s).length,18);assert.deepEqual(Object.keys(STATUS_STYLE).sort(),[...Object.keys(s),'wet','chill','thornMark','darkMark'].sort());assert.deepEqual(s,before);assert.deepEqual(describeStatuses(emptyCombat()),[]);assert.deepEqual(describeStatuses(undefined),[]);
});
test('Only actual passive events are displayed; all 27 names and switch messages map to a visual family',()=>{
 assert.deepEqual(Object.keys(PASSIVE_GROUP).sort(),Object.keys(PASSIVES).sort());const logs=Object.values(PASSIVES).map(p=>`Зверь: ${p.name}!`);const out=describePassives(logs);assert.deepEqual(out.map(e=>e.text),logs);assert.ok(out.every(e=>e.group!=='other'));assert.equal(describePassives(['Северное крыло: ускорение входящего союзника.'])[0].group,'switch');assert.equal(describePassives(['Попутный ветер: бесплатная смена.'])[0].group,'switch');assert.equal(describePassives(['Другая запись'])[0].group,'other');assert.deepEqual(describePassives([]),[]);
});
test('Actual start-of-turn damage, healing and freeze are reported even after counters expire',()=>{
 const b=fullEnergy(createBattle('stone'));b.tactics=freshTactics(b);Object.assign(b.tactics.allies.aqua,{burn:1,bleed:1,regen:1,freeze:1,freezeLock:3});const before=structuredClone(b);const {next,phases}=collect(b,'heavy');const p=phases.find(p=>p.side==='ally');assert.equal(p.action,'skip');assert.deepEqual(p.turnEffects,['burn','bleed','regen','freeze']);assert.equal(p.allyCombat.freeze,0);assert.equal(p.allyCombat.burn,0);assert.equal(p.allyCombat.regen,0);assert.equal(p.enemyDelta,0);assert.deepEqual(next,act(b,'heavy'));assert.deepEqual(b,before);assert.deepEqual(statusAura(p.allyCombat,p,'ally',p.allyHp).filter(x=>x.tick).map(x=>x.key).sort(),['bleed','burn','freeze','regen']);assert.ok(statusAura(p.enemyCombat,p,'enemy',p.enemyHp).every(x=>!x.tick));
});
test('No healing tick at full HP, no ghost effects at idle or after death, no fabricated tick on switching',()=>{
 const b=createBattle('stone');b.tactics=freshTactics(b);b.tactics.allies.aqua.regen=1;const p=collect(b,'ward').phases.find(p=>p.side==='ally');assert.deepEqual(p.turnEffects,[]);assert.deepEqual(statusAura(emptyCombat(),undefined,'ally',100),[]);const s={...emptyCombat(),burn:2};assert.equal(statusAura(s,undefined,'ally',100)[0].tick,false);assert.deepEqual(statusAura(s,undefined,'ally',0),[]);
 const sw=createBattle('stone',0,['gale','aqua']);const phases=[];switchBeast(sw,'aqua',p=>phases.push(p));assert.equal(phases[0].action,'switch');assert.ok(!phases[0].turnEffects?.length);assert.equal(describePassives(phases[0].passives)[0].group,'switch');
});
test('Actual enemy ticks belong to enemy only; observer metadata is not serialized',()=>{
 const b=createBattle('stone');b.tactics=freshTactics(b);b.tactics.enemy.burn=1;b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=3;const {next,phases}=collect(b,'attack');const p=phases.find(x=>x.side==='enemy');assert.deepEqual(p.turnEffects,['burn','freeze']);assert.ok(statusAura(p.enemyCombat,p,'enemy',p.enemyHp).some(x=>x.tick&&x.key==='freeze'));assert.ok(statusAura(p.allyCombat,p,'ally',p.allyHp).every(x=>!x.tick));const s=_module2.freshSnapshot('clearing');s.battle=next;const raw=_module2.encodeSave(s);assert.ok(!raw.includes('turnEffects'));assert.deepEqual(_module2.decodeSave(raw),s);
});
}

// V0.3.2: portable module resolution. Windows must never select a model in place of a JSX view.
{
const {test}=_module0,assert=_module1.default;
const {readdirSync,readFileSync}=_module8;
const path=await import('node:path');
const {fileURLToPath}=await import('node:url');
const {createRequire}=await import('node:module');
const slash=f=>f.replace(/\\/g,'/');
const root=slash(fileURLToPath(new URL('../',import.meta.url)));
function filesIn(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?filesIn(path.join(dir,e.name)):[slash(path.join(dir,e.name))]);}
const files=[...filesIn(path.join(root,'src')),slash(path.join(root,'package.json'))];
const modules=files.filter(f=>/\.(?:ts|tsx)$/.test(f));
const portable=f=>slash(f).toLowerCase();
const byCase=new Map(files.map(f=>[portable(f),f]));
test('Source modules have unique case-insensitive extensionless paths on Windows',()=>{
 const stems=new Map();
 for(const f of modules){const key=portable(f).replace(/\.(?:ts|tsx)$/,'');assert.ok(!stems.has(key),`Ambiguous module names: ${stems.get(key)} and ${f}`);stems.set(key,f);}
 assert.equal(byCase.size,files.length,'Case-insensitive source file collision');
});
test('All relative TS imports and re-exports resolve to the same module and existing exports on Linux and Windows',()=>{
 // TypeScript is an existing pinned devDependency. Explicit override is for offline checks with a preinstalled compiler.
 const require=createRequire(import.meta.url);
 const ts=require(process.env.CARD_GAME_TYPESCRIPT||'typescript');
 const config=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile);
 assert.equal(config.error,undefined);
 const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root);
 assert.equal(parsed.errors.length,0);
 const program=ts.createProgram(parsed.fileNames,parsed.options);
 const checker=program.getTypeChecker();
 const native={...ts.sys,fileExists:f=>byCase.get(portable(f))===slash(f)||(!portable(f).startsWith(portable(path.join(root,'src'))+'/')&&ts.sys.fileExists(f))};
 const windows={...native,fileExists:f=>byCase.has(portable(f))||native.fileExists(f)};
 let links=0;
 for(const f of modules){
  const sf=program.getSourceFile(f);assert.ok(sf,`Missing source ${f}`);
  for(const node of sf.statements){
   if(!ts.isImportDeclaration(node)&&!ts.isExportDeclaration(node))continue;
   const spec=node.moduleSpecifier;if(!spec||!ts.isStringLiteral(spec)||!spec.text.startsWith('.'))continue;
   const target=spec.text;
   if(/\.(?:scss|css|webp|svg|png)(?:\?.*)?$/.test(target)){
    const asset=slash(path.resolve(path.dirname(f),target.split('?')[0]));assert.equal(byCase.get(portable(asset)),asset,`${f}: missing or mis-cased asset ${target}`);continue;
   }
   const resolve=host=>{const filename=ts.resolveModuleName(target,f,parsed.options,host).resolvedModule?.resolvedFileName;return filename?slash(filename):undefined;};
   const a=resolve(native),b=resolve(windows);assert.ok(a,`${f}: unresolved ${target}`);assert.equal(a,b,`${f}: different Windows resolution for ${target}`);
   const actual=byCase.get(portable(a));assert.equal(actual,a,`${f}: incorrect case ${target}`);
   const wanted=[];
   if(ts.isImportDeclaration(node)){
    const c=node.importClause;if(c?.name)wanted.push('default');
    if(c?.namedBindings&&ts.isNamedImports(c.namedBindings))for(const e of c.namedBindings.elements)wanted.push((e.propertyName??e.name).text);
   }else if(node.exportClause&&ts.isNamedExports(node.exportClause))for(const e of node.exportClause.elements)wanted.push((e.propertyName??e.name).text);
   let exported;
   if(a.endsWith('.json')){
    // Vite also exposes top-level JSON properties as named exports.
    exported=new Set(['default',...Object.keys(JSON.parse(readFileSync(a,'utf8')))]);
   }else{
    const dest=program.getSourceFile(a);assert.ok(dest,`Missing resolved source ${a}`);
    const symbol=checker.getSymbolAtLocation(dest);assert.ok(symbol,`${target}: not an external module`);
    exported=new Set(checker.getExportsOfModule(symbol).map(s=>s.name));
   }
   for(const name of wanted)assert.ok(exported.has(name),`${f}: ${target} does not export ${name}`);
   links++;
  }
 }
 assert.ok(links>100,`Expected application graph, got only ${links} links`);
});
test('Application imports the status view and battle effects import the distinct status model',()=>{
 const read=f=>readFileSync(path.join(root,'src',f),'utf8');
 assert.match(read('App.tsx'),/import\s*\{\s*StatusChips,\s*StatusAura\s*\}\s*from\s*'\.\/components\/CombatStatusView\.tsx'/);
 assert.match(read('components/CombatStatusView.tsx'),/export function StatusAura\(/);
 assert.match(read('components/CombatStatusView.tsx'),/export function StatusChips\(/);
 for(const f of ['components/CombatStatusView.tsx','components/BattleFx.tsx'])assert.match(read(f),/from '\.\/battleStatusModel\.ts'/);
});
}

// V0.3.3: actual skill observer events, no changes to resolved combat.
{
const {test}=_module0,assert=_module1.default;
const {createBattle,act,freshTactics,BEASTS,ENEMIES}=_module6;
const {describeSkillMotion,phaseMs}=await import('../src/components/battleMotion.ts');
const collect=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases};};
function setup(id,shield=0,energy=4){const b=fullEnergy(createBattle('aether',0,id));b.tactics=freshTactics(b);b.tactics.enemy.shield=shield;b.tactics.enemyEnergy=energy;b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=2;return b;}
test('Piercing is actual shield bypass, not ordinary shield damage or unshielded damage',()=>{
 for(const id of ['stone','obsidian','tide','quartz','aether','iron','basalt','leviathan']){
  const action=id==='leviathan'?'heavy':'skill';const p=collect(setup(id,500),action).phases.find(p=>p.side==='ally');assert.ok(p.skillEvents.pierced>0,id);assert.ok(p.skillEvents.pierced<=-p.enemyDelta);assert.ok(p.enemyCombat.shield>0);assert.equal(describeSkillMotion(p,'ally').pierced,0);assert.equal(describeSkillMotion(p,'enemy').pierced,p.skillEvents.pierced);assert.equal(collect(setup(id),action).phases.find(p=>p.side==='ally').skillEvents.pierced,0);
 }
 assert.equal(collect(setup('aqua',500),'skill').phases.find(p=>p.side==='ally').skillEvents.pierced,0);const small=createBattle('moss',0,'stone');small.tactics=freshTactics(small);small.tactics.enemy.shield=1;assert.equal(collect(small,'skill').phases.find(p=>p.side==='ally').skillEvents.pierced,0);
});
test('Energy loss reports actual reduction, including storm passive, never ordinary energy cost',()=>{
 for(const id of ['storm','ray','scarab']){const b=createBattle('moss',0,id);b.enemyHp=b.enemy.hp=500;b.tactics=freshTactics(b);b.tactics.enemyEnergy=1;const p=collect(b,'skill').phases.find(p=>p.side==='ally');assert.equal(p.skillEvents.drained,1);assert.equal(p.enemyEnergy,0);assert.equal(describeSkillMotion(p,'enemy').drained,1);assert.equal(describeSkillMotion(p,'ally').drained,0);}
 const b=fullEnergy(createBattle('moss',0,'storm'));b.tactics=freshTactics(b);b.tactics.enemyEnergy=3;b.tactics.enemy.freeze=1;b.tactics.allies.storm.count=2;const p=collect(b,'heavy').phases.find(p=>p.side==='ally');assert.equal(p.skillEvents.drained,1);assert.equal(p.enemyEnergy,2);assert.equal(collect(setup('aqua'),'heavy').phases.find(p=>p.side==='ally').skillEvents.drained,0);
});
test('Action families and combined support distinguish attack, heavy, specialized ward and frozen skip',()=>{
 for(const [action,family,duration] of [['attack','basic',1480],['skill','skill',1480],['heavy','heavy',1800],['ward','ward',1480]]){const p=collect(setup('aqua'),action).phases.find(p=>p.side==='ally');assert.equal(describeSkillMotion(p,'ally').family,family);assert.equal(phaseMs(p),duration);}
 const injured=setup('aqua');injured.allyHp=injured.team[0].hp=40;const p=collect(injured,'ward').phases.find(p=>p.side==='ally');assert.equal(p.skillEvents.guarded,false);assert.ok(describeSkillMotion(p,'ally').hybrid);assert.equal(describeSkillMotion(p,'enemy').hybrid,false);
 const q=collect(setup('sentinel'),'skill').phases.find(p=>p.side==='ally');assert.equal(describeSkillMotion(q,'ally').hybrid,false);assert.equal(describeSkillMotion(collect(setup('sentinel'),'ward').phases.find(p=>p.side==='ally'),'ally').hybrid,false);
 const b=setup('stone',500);b.tactics.allies.stone.freeze=1;const skip=collect(b,'skill').phases.find(p=>p.side==='ally');assert.equal(skip.action,'skip');assert.deepEqual(skip.skillEvents,{pierced:0,drained:0,guarded:false});assert.equal(describeSkillMotion(skip,'enemy').family,'none');
});
test('Skill metadata belongs only to observer and does not change saves or deterministic battle results',()=>{
 for(const id of Object.keys(BEASTS))for(const enemy of Object.keys(ENEMIES).slice(0,3))for(const action of ['attack','skill','heavy','ward','guard']){const b=createBattle(enemy,0,id);b.tactics=freshTactics(b);b.tactics.enemy.shield=30;const before=structuredClone(b),{next}=collect(b,action);assert.deepEqual(next,act(b,action));assert.deepEqual(b,before);}
 const s=_module2.freshSnapshot('clearing');const b=createBattle('moss',s.progress);const {next}=collect(b,'skill');s.battle=next;const raw=_module2.encodeSave(s);assert.ok(!raw.includes('skillEvents'));assert.deepEqual(_module2.decodeSave(raw),s);
});
}

// V0.3.4: human sprite format, location-specific identities and presentation-only movement.
{
const {test}=_module0,assert=_module1.default,{readFileSync,readdirSync}=_module8;
const {CHARACTER_WIDTH,CHARACTER_HEIGHT,CHARACTER_FOOT_Y,CHARACTER_IDS,characterForNpc,characterLayout,characterMotion}=await import('../src/components/characterVisual.ts');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('Human sprite standard: nine distinct transparent 512x768 WebP resources and shared foot anchor',()=>{
 assert.deepEqual([CHARACTER_WIDTH,CHARACTER_HEIGHT,CHARACTER_FOOT_Y],[512,768,730]);
 assert.deepEqual(readdirSync(new URL('../src/assets/characters/',import.meta.url)).sort(),CHARACTER_IDS.map(id=>id+'.webp').sort());
 const assets=read('src/components/characterAssets.ts');const seen=new Set();
 for(const id of CHARACTER_IDS){const data=readFileSync(new URL(`../src/assets/characters/${id}.webp`,import.meta.url));assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10);assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[CHARACTER_WIDTH,CHARACTER_HEIGHT]);assert.ok(assets.includes(`../assets/characters/${id}.webp`));seen.add(data.toString('base64'));const l=characterLayout(id);assert.ok(l.height>2&&l.height<2.3);assert.ok(Math.abs(l.width/l.height-2/3)<1e-10);assert.ok(Math.abs(l.anchorY-(1-730/768))<1e-10);}
 assert.equal(seen.size,9);
});
test('Human NPC art is assigned by both zone and role, without substituting second-city characters',()=>{
 assert.deepEqual(_module14.cityNpcs('city').map(n=>characterForNpc('city',n.id)),['lyra','teren','arden','eira','mira']);
 assert.deepEqual(_module14.cityNpcs('city2').map(n=>characterForNpc('city2',n.id)),['ren','selena','nora']);
 assert.equal(characterForNpc('city2','smith'),undefined);assert.equal(characterForNpc('city2','mentor'),undefined);
 for(const n of _module14.cityNpcs('city'))assert.equal(_module14.nearestCityNpc({x:n.x,z:n.z},'city')?.name,n.name);
 assert.equal(characterForNpc('clearing','smith'),undefined);
});
test('Hero presentation flips only with horizontal movement, stops at rest and does not change player coordinates',()=>{
 assert.equal(characterMotion(100,true,-.1,false,false).flip,true);assert.equal(characterMotion(100,true,.1,true,false).flip,false);assert.equal(characterMotion(100,true,0,true,false).flip,true);
 assert.deepEqual(characterMotion(100,false,1,true,false),{flip:true,bob:0});assert.deepEqual(characterMotion(100,true,1,true,true),{flip:true,bob:0});
 for(let t=0;t<3000;t+=17){const {bob}=characterMotion(t,true,.1,false,false);assert.ok(bob>=0&&bob<=.07);}
 const world=read('src/components/World.tsx');assert.match(world,/fallback\.forEach\(o=>o\.visible=false\);model\.visible=true/);assert.match(world,/if\(disposed\)return;fallback/);assert.match(world,/attachCharacter\(player,'summoner',\[\]\)/);assert.match(world,/const next=movePlayer\(old,dx,dz,dt,/);assert.match(world,/disposed=true;interactionRef.current=null/);
 for(const f of ['src/components/Forge.tsx','src/components/SummonerProfile.tsx','src/components/NpcDialogue.tsx'])assert.match(read(f),/CHARACTER_ART/);
});
}

// V0.3.5: exterior artwork is independent of navigation and persistence.
{
const {test}=_module0,assert=_module1.default,{readFileSync}=_module8;
const {SCENERY,isExterior,facadeDirection,HOUSE_FOOTPRINT,HOUSE_ROOF_WIDTH,SURFACE_SIZE,SURFACE_KINDS,sceneryRandom}=await import('../src/components/worldScenery.ts');
const world=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
test('Exterior scenery profiles cover only outdoor zones, with valid fog and unchanged tower isolation',()=>{
 assert.deepEqual(Object.keys(SCENERY),['clearing','valley','forest','grove','ridge','city','city2']);
 for(const [zone,p] of Object.entries(SCENERY)){assert.ok(isExterior(zone));assert.ok(p.fogNear>0&&p.fogFar>p.fogNear);assert.ok(p.sky>=0&&p.sky<=0xffffff);}
 for(const z of ['tower',...Array.from({length:9},(_,i)=>'tower'+(i+2))])assert.equal(isExterior(z),false);
 assert.match(world,/if\(isTower\(zone\)\)/);assert.match(world,/const next=movePlayer\(old,dx,dz,dt,/);
});
test('House orientation faces the existing NPC; footprint fits its collider, roof only overhangs above ground',()=>{
 assert.ok(Math.hypot(HOUSE_FOOTPRINT/2,HOUSE_FOOTPRINT/2)<3.2);assert.ok(HOUSE_ROOF_WIDTH>HOUSE_FOOTPRINT);
 for(const z of ['city','city2'])for(const n of _module14.cityNpcs(z)){const dx=n.x-n.bx,dz=n.z-n.bz,a=facadeDirection(dx,dz);assert.ok(Math.abs(Math.sin(a)-dx/Math.hypot(dx,dz))<1e-10);assert.ok(Math.abs(Math.cos(a)-dz/Math.hypot(dx,dz))<1e-10);assert.equal(_module14.nearestCityNpc(n,z)?.name,n.name);}
 assert.match(world,/house\.rotation\.y=facadeDirection\(n\.x-n\.bx,n\.z-n\.bz\)/);assert.match(world,/mergeGeometries\(copies\)/);
});
test('Procedural surfaces are deterministic and bounded; art is local and no new game state is introduced',()=>{
 assert.equal(SURFACE_SIZE,512);assert.deepEqual(SURFACE_KINDS,['grass','trail','paving','roof','plaster','masonry','water']);
 const a=sceneryRandom(8401),b=sceneryRandom(8401),c=sceneryRandom(1);const values=Array.from({length:100},()=>a());assert.deepEqual(values,Array.from({length:100},()=>b()));assert.notEqual(values[0],c());assert.ok(values.every(x=>x>=0&&x<1));
 const art=readFileSync(new URL('../src/components/terrainArt.ts',import.meta.url),'utf8');assert.match(art,/canvas\.width=canvas\.height=SURFACE_SIZE/);assert.doesNotMatch(art,/https?:\/\/|fetch\(/);assert.match(world,/shore=mesh\(new THREE\.PlaneGeometry\(BACKDROP_SPAN,BACKDROP_SPAN\),water,0,-\.48,0\)/);
});
}

// V0.3.6: connected exterior scenery and visual day cycle (no changes to travel or saves).
{
const {test}=_module0,assert=_module1.default;
const {CITY_APPROACH,ROAD_CONTINUATIONS,clearDistantRoad,SCENERY}=await import('../src/components/worldScenery.ts');
const {DAY_LENGTH_MS,hourAt,normalizeHour,nextDayPhase,clockLabel,daylightAt,localLightProfile}=await import('../src/components/worldDaylight.ts');
const {CITY_EXIT,CITY_GATE,FOREST_GATE,FOREST_EXIT,FOREST_CITY_GATE,gateFor,travelDestination,limitFor,freePoint}= _module14;
const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
test('City gates remain usable; Moonshore bridge stays beyond its playable boundary',()=>{
 const a=CITY_APPROACH;assert.ok(a.landFar<a.landEdge&&a.landEdge<a.platformEdge);assert.ok(a.bridgeFar<a.landEdge&&a.bridgeNear>a.platformEdge);assert.ok(a.bridgeWidth>=4.8);assert.ok(a.landWidth>40);
 for(const [zone,dest] of [['city','clearing'],['city2','forest']]){if(zone==='city2')assert.ok(a.bridgeNear < -limitFor(zone));else assert.ok(!freePoint({x:0,z:a.bridgeNear},zone));assert.equal(gateFor(CITY_EXIT,zone),dest);assert.ok(freePoint(CITY_EXIT,zone));assert.equal(travelDestination(CITY_EXIT,zone,true)?.zone,dest);assert.ok(freePoint(travelDestination(CITY_EXIT,zone,true).position,dest));}
 assert.match(world,/const deck=mesh\(new THREE.BoxGeometry\(a.bridgeWidth,.42,bridgeLength\),ground,0,-.235,bridgeZ\)/);assert.match(world,/const bank=mesh\(new THREE.BoxGeometry\(a.landWidth,.46,landLength\)/);assert.match(world,/const gateSign=nameplate\(moon\?'Шепчущий лес':'Поляна пробуждения'/);
});
test('Roads from both natural zones reach the existing gates, extend beyond the boundary and keep background trees clear',()=>{
 const routes=[['clearing',0,CITY_GATE,'city',23],['clearing',1,FOREST_GATE,'forest',24.5],['forest',0,FOREST_EXIT,'clearing',24],['forest',1,FOREST_CITY_GATE,'city2',24]];
 for(const [zone,i,gate,dest,start] of routes){const r=ROAD_CONTINUATIONS[zone][i];assert.equal(r.to,dest);const axis=r.angle===0?'z':'x';const other=axis==='x'?'z':'x';assert.equal(r[other],gate[other]);assert.equal(Math.abs(r[axis])-r.length/2,start);assert.ok(Math.abs(r[axis])+r.length/2>limitFor(zone));assert.ok(Math.abs(r[axis])-r.length/2<=limitFor(zone));assert.ok(Math.abs(r.signX)>limitFor(zone)||Math.abs(r.signZ)>limitFor(zone));assert.equal(gateFor(gate,zone),dest);assert.ok(freePoint(gate,zone));const travel=travelDestination(gate,zone,true);assert.equal(travel.zone,dest);assert.ok(freePoint(travel.position,dest));}
 assert.deepEqual(clearDistantRoad('clearing',0,34),{x:4.5,z:34});assert.deepEqual(clearDistantRoad('forest',-34,0),{x:-34,z:4.5});assert.deepEqual(clearDistantRoad('clearing',34,-1),{x:34,z:-4.5});assert.deepEqual(clearDistantRoad('forest',0,0),{x:0,z:0});assert.match(world,/clearDistantRoad\(zone,Math.cos\(a\)\*r,Math.sin\(a\)\*r\)/);
});
test('Visual clock cycles over twelve real minutes, has readable phases and handles wraparound and invalid numbers',()=>{
 assert.equal(DAY_LENGTH_MS,720000);assert.equal(hourAt(0),12);assert.equal(hourAt(DAY_LENGTH_MS/4),18);assert.equal(hourAt(DAY_LENGTH_MS/2),0);assert.equal(hourAt(DAY_LENGTH_MS),12);
 for(const [h,next] of [[0,6],[6,12],[12,18],[18,24],[23,24]])assert.equal(nextDayPhase(h),next);
 assert.equal(normalizeHour(-1),23);assert.equal(normalizeHour(NaN),12);assert.equal(clockLabel(6),'06:00 · Рассвет');assert.equal(clockLabel(12),'12:00 · День');assert.equal(clockLabel(18),'18:00 · Закат');assert.equal(clockLabel(24),'00:00 · Ночь');
 assert.match(world,/onClick=\{advanceDay\}/);assert.match(world,/if\(!exterior\|\|now-lastLighting<120\)return/);
});
test('Daylight interpolation is bounded and continuous at midnight; outdoor daytime palette stays unique',()=>{
 for(const profile of Object.values(SCENERY)){
  const day=daylightAt(12,profile.sky),night=daylightAt(0,profile.sky);assert.equal(day.sky,profile.sky);assert.ok(day.hemiIntensity>night.hemiIntensity&&day.sunIntensity>night.sunIntensity&&day.spriteTint>night.spriteTint);assert.ok(night.lampIntensity>day.lampIntensity&&night.windowEmission>day.windowEmission);assert.deepEqual(night,daylightAt(24,profile.sky));
  for(let m=0;m<1440;m++){const d=daylightAt(m/60,profile.sky);assert.ok(Object.values(d).every(Number.isFinite));for(const c of ['sky','hemi','ground','sunColor'])assert.ok(d[c]>=0&&d[c]<=0xffffff);assert.ok(d.hemiIntensity>=.7&&d.sunIntensity>=.3&&d.spriteTint>=.69&&d.spriteTint<=1&&d.sunY>=12);assert.ok(d.lampIntensity>=0&&d.windowEmission>=0);const e=daylightAt((m+1)/60,profile.sky);assert.ok(Math.abs(e.hemiIntensity-d.hemiIntensity)<.05&&Math.abs(e.lampIntensity-d.lampIntensity)<.25);for(const shift of [0,8,16])assert.ok(Math.abs(((e.sky>>shift)&255)-((d.sky>>shift)&255))<5);}
 }
 assert.equal(localLightProfile('standard',1,13).range,15);assert.equal(localLightProfile('low',1,13).range,12);assert.match(world,/localLights=exterior\?lightSources.map/);assert.match(world,/updateDaylight\(now\);.*if\(pacing.draw\)\{windTime.value=reduced\(\)\?0:now\*\.001;updateActorLabels\(next\);updateWeatherArt\(now\);renderer.render/);assert.match(world,/for\(const m of actorMaterials\)m.color.setRGB/);
});
}

// V0.3.7: fixed exterior lighting and purely visual weather.
{
const {test}=_module0,assert=_module1.default;
const {localLightProfile,daylightAt}=await import('../src/components/worldDaylight.ts');
const {weatherAt,nextWeatherOffset,WEATHER_KINDS,WEATHER_PHASE_MS,WEATHER_BLEND_MS,weatherLighting,waterOffset}=await import('../src/components/worldWeather.ts');
const {SCENERY}=await import('../src/components/worldScenery.ts');
const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
test('Every exterior light has a fixed source, increased range and no hero-distance fading in either quality mode',()=>{
 for(const q of ['standard','low'])for(const strength of [.45,.55,.6,.65,1]){
  const night=localLightProfile(q,strength,daylightAt(0,0xaabbcc).lampIntensity),day=localLightProfile(q,strength,daylightAt(12,0xaabbcc).lampIntensity);
  assert.ok(night.range>9&&night.intensity>day.intensity&&day.intensity>0);assert.equal(night.decay,2);assert.equal(night.range,day.range);
 }
 assert.match(world,/localLights=exterior\?lightSources.map\(source=>/);assert.match(world,/light.position.copy\(source.position\);scene.add\(light\)/);assert.match(world,/for\(const \{light,source\} of localLights\)light.intensity=localLightProfile\(quality,source.strength,d.lampIntensity\).intensity/);
 assert.doesNotMatch(world,/localLightBudget|nearest=lightSources|144-distance/);assert.match(world,/function updateDaylight\(now:number\)/);
});
test('Weather cycles through four modes, manual advance remains aligned and automatic transitions are continuous',()=>{
 assert.equal(WEATHER_PHASE_MS,90000);assert.equal(WEATHER_BLEND_MS,10000);
 const cycle=WEATHER_PHASE_MS*4;
 for(let i=0;i<4;i++){const t=i*WEATHER_PHASE_MS;assert.equal(weatherAt(t).kind,WEATHER_KINDS[i]);const offset=nextWeatherOffset(t+1234,0);assert.equal(weatherAt(t+1234,offset).kind,WEATHER_KINDS[(i+1)%4]);assert.deepEqual(weatherAt(t),weatherAt(t+cycle));}
 assert.equal(weatherAt(86000).kind,'cloudy');assert.equal(weatherAt(86000,nextWeatherOffset(86000,0)).kind,'rain');
 assert.equal(weatherAt(NaN).kind,'clear');assert.equal(weatherAt(-1).kind,'clear');
 for(let t=0;t<cycle;t+=100){const a=weatherAt(t),b=weatherAt(t+100);for(const k of ['cloud','rain','fog']){assert.ok(a[k]>=0&&a[k]<=1);assert.ok(Math.abs(a[k]-b[k])<.016);}}
 assert.match(world,/onClick=\{advanceWeather\}/);
});
test('Weather combines with all four daylight palettes and never inverts fog distances',()=>{
 for(const p of Object.values(SCENERY))for(let t=0;t<WEATHER_PHASE_MS*4;t+=1000){const weather=weatherAt(t),w=weatherLighting(weather,p.fogNear,p.fogFar);assert.ok(Object.values(w).every(Number.isFinite));assert.ok(w.fogNear>0&&w.fogFar>w.fogNear&&w.fogFar<=p.fogFar);assert.ok(w.sunScale>0&&w.sunScale<=1&&w.hemiScale>0&&w.hemiScale<=1&&w.spriteScale>=.88&&w.spriteScale<=1);}
 const clear=weatherLighting(weatherAt(0),30,78),rain=weatherLighting(weatherAt(180000),30,78),fog=weatherLighting(weatherAt(270000),30,78);assert.equal(clear.sunScale,1);assert.equal(clear.fogFar,78);assert.ok(rain.sunScale<clear.sunScale&&rain.waterRoughness>clear.waterRoughness);assert.ok(fog.fogFar<rain.fogFar);
 assert.match(world,/if\(!exterior\|\|now-lastLighting<120\)return/);assert.match(world,/appearanceFog\(w.fogNear,w.fogFar,appearance.fogScale,camera.far\);scene.fog.near=fog.near;scene.fog.far=fog.far/);
});
test('World rain is rendered in the scene with depth testing and respects reduced motion',()=>{
 assert.notDeepEqual(waterOffset(0),waterOffset(1000));assert.deepEqual(waterOffset(2000,true),waterOffset(0,true));
 assert.match(world,/new THREE.LineSegments\(geometry,material\)/);assert.match(world,/depthTest:true,depthWrite:false/);assert.match(world,/motionRef.current==='reduced'\|\|reduceMedia.matches/);assert.match(world,/water.map\?\.offset.set\(offset.x,offset.y\)/);
 assert.doesNotMatch(world,/rainCanvas|rainCtx/);assert.doesNotMatch(styleSource(),/canvas.world-rain/);
});
}

// V0.3.8: decorative detail never changes the map or occupies a path/interaction marker.
{
 const {test}=_module0,assert=_module1.default;
 const {groundDetails,clearForPlants,onScenicRoad,NATURE_ROADS,FACADE_SIGNS}=await import('../src/components/worldDetail.ts');
 const {resourcesFor}=await import('../src/game/inventory.ts');
 const {WAYPOINTS,TREASURES}=await import('../src/game/exploration.ts');
 const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
 test('Nature decoration respects actual road geometry, including rotated roads and margins',()=>{
  for(const [zone,roads] of Object.entries(NATURE_ROADS))for(const r of roads){
   const c=Math.cos(r.angle),s=Math.sin(r.angle),point=(u,v)=>({x:r.x+u*c-v*s,z:r.z-u*s-v*c});
   assert.ok(onScenicRoad(point(0,0),r));assert.ok(onScenicRoad(point(r.width/2+.2,r.length/2),r));assert.ok(!onScenicRoad(point(r.width/2+1,0),r));assert.ok(!onScenicRoad(point(0,r.length/2+1),r));assert.equal(clearForPlants(zone,{x:r.x,z:r.z}),false);
  }
  assert.match(world,/scenicPaths\(NATURE_ROADS\[zone\],NATURE_ROAD_BOUNDS,SCENERY\[zone\].path\)/);assert.match(world,/alphaMap:alpha,transparent:true,alphaTest:/);
 });
 test('Deterministic vegetation budgets keep paths, obstacles, encounter and resource positions clear in both qualities',()=>{
  for(const zone of ['clearing','forest']){
   const high=groundDetails(zone,'standard'),low=groundDetails(zone,'low');assert.equal(high.length,1850);assert.equal(low.length,360);assert.deepEqual(high,groundDetails(zone,'standard'));assert.deepEqual(low,high.slice(0,360));
   assert.deepEqual(new Set(high.map(p=>p.kind)),new Set(['grass','fern','flower']));
   for(const p of high){assert.ok(clearForPlants(zone,p));assert.ok(p.scale>=.65&&p.scale<=1.3&&p.palette>=0&&p.palette<3);assert.ok(NATURE_ROADS[zone].every(r=>!onScenicRoad(p,r,.65)));assert.ok(_module14.obstaclesFor(zone).every(o=>Math.hypot(p.x-o.x,p.z-o.z)>=o.radius+.65));assert.ok([..._module14.encountersFor(zone),...resourcesFor(zone),...WAYPOINTS.filter(w=>w.zone===zone),...TREASURES.filter(w=>w.zone===zone)].every(o=>Math.hypot(p.x-o.x,p.z-o.z)>=2.1));}
  }
  assert.match(world,/decorateNature\(zone\)/);assert.match(world,/new THREE.InstancedMesh\(geometry,material,poses.length\)/);assert.match(world,/batch.computeBoundingSphere\(\)/);
 });
 test('City facade signs cover each existing NPC role; decoration is attached to facades and retains fixed lights',()=>{
  for(const z of ['city','city2'])for(const n of _module14.cityNpcs(z)){assert.ok(FACADE_SIGNS[n.id].symbol);assert.match(FACADE_SIGNS[n.id].color,/^#[a-f0-9]{6}$/);}
  assert.match(world,/const sign=facadeSign\(n\)/);assert.match(world,/if\(n.id!=='smith'\)for\(const x of \[-1.4,1.4\]\)/);assert.match(world,/localGlow\(facadeLight.x,facadeLight.y,facadeLight.z/);assert.match(world,/if\(o instanceof THREE.InstancedMesh\)o.dispose\(\)/);
 });
}

// V0.3.9: one continuous feathered road mask, with stable world-space coverage.
{
 const {test}=_module0,assert=_module1.default;
 const {roadCoverage,unionRoadCoverage,rasterRoadMask,NATURE_ROAD_BOUNDS,ROAD_MASK_SIZE}=await import('../src/components/roadSurface.ts');
 const {NATURE_ROADS,groundDetails}=await import('../src/components/worldDetail.ts');
 test('Rounded road coverage feathers into terrain, including rotated roads, without a rectangular edge',()=>{
  for(const angle of [0,Math.PI/2,-Math.PI/3]){
   const r={x:0,z:0,width:3.8,length:12,angle};const point=(u,v)=>[u*Math.cos(angle)+v*Math.sin(angle),-u*Math.sin(angle)+v*Math.cos(angle)];
   assert.equal(roadCoverage(...point(0,0),r),1);assert.equal(roadCoverage(...point(3,0),r),0);
   assert.ok(roadCoverage(...point(1.9,0),r)>0&&roadCoverage(...point(1.9,0),r)<1);
   assert.ok(roadCoverage(...point(1.9,6.4),r)<roadCoverage(...point(0,6),r));
   assert.equal(roadCoverage(...point(0,7.5),r),0);
  }
 });
 test('Road junctions and all city/forest exit corridors remain continuous and plants remain clear',()=>{
  for(let x=0;x<=37;x+=.25)assert.ok(unionRoadCoverage(x,0,NATURE_ROADS.clearing)>.95);
  for(let z=-17;z<=36;z+=.25)assert.ok(unionRoadCoverage(0,z,NATURE_ROADS.clearing)>.95);
  for(let x=-37;x<=37;x+=.25)assert.ok(unionRoadCoverage(x,0,NATURE_ROADS.forest)>.95);
  for(let z=6.1;z<=15;z+=.2)assert.ok(unionRoadCoverage(10.2,z,NATURE_ROADS.forest)>.9);
  for(const zone of ['clearing','forest'])for(const p of groundDetails(zone,'standard'))assert.ok(unionRoadCoverage(p.x,p.z,NATURE_ROADS[zone])<.05);
 });
 test('Road masks are deterministic, preserve orientation and use a soft grayscale coverage',()=>{
  for(const zone of ['clearing','forest']){
   const roads=NATURE_ROADS[zone],size=ROAD_MASK_SIZE,mask=rasterRoadMask(roads,NATURE_ROAD_BOUNDS);
   assert.equal(mask.length,size*size);assert.deepEqual(mask,rasterRoadMask(roads,NATURE_ROAD_BOUNDS));
   assert.ok(mask.some(v=>v>0&&v<255));assert.ok(mask.some(v=>v===255));assert.ok(mask.some(v=>v===0));
   for(let j=7;j<size;j+=47)for(let i=3;i<size;i+=43){const x=(i+.5)*90/size-45,z=(j+.5)*90/size-45;assert.ok(Math.abs(mask[j*size+i]-Math.round(unionRoadCoverage(x,z,roads)*255))<=2);}
  }
 });
}

// V0.4.0: all city NPCs have distinct artwork and no role crossovers.
{
const {test}=_module0,assert=_module1.default;
const {CHARACTER_IDS,characterForNpc}=await import('../src/components/characterVisual.ts');
test('Every actual city NPC has one unique sprite; no duplicate city roles or hero alias',()=>{
 const npcs=['city','city2'].flatMap(zone=>_module14.cityNpcs(zone).map(n=>({zone,n,art:characterForNpc(zone,n.id)})));
 assert.equal(npcs.length,8);assert.equal(new Set(npcs.map(n=>n.art)).size,8);
 for(const {zone,n,art} of npcs){assert.ok(art&&CHARACTER_IDS.includes(art)&&art!=='summoner');assert.equal(_module14.nearestCityNpc({x:n.x,z:n.z},zone)?.name,n.name);}
 assert.deepEqual([...new Set(['summoner',...npcs.map(n=>n.art)])].sort(),[...CHARACTER_IDS].sort());
 for(const zone of ['clearing','forest','tower'])for(const id of ['guild','merchant','inn','smith','mentor'])assert.equal(characterForNpc(zone,id),undefined);
});
}

// V0.4.1: independent device-local audio and presentation-only sound.
{
 const {test}=_module0,assert=_module1.default;
 const {AUDIO_KEY,DEFAULT_AUDIO,normalizeAudio,readAudio,writeAudio,ambientProfile,footSurface,advanceFootstep}=await import('../src/audio/audioModel.ts');
 test('Audio preferences are independent, normalized, persisted, and tolerate unavailable storage',()=>{
  assert.deepEqual(normalizeAudio(null),DEFAULT_AUDIO);assert.deepEqual(normalizeAudio({enabled:false,master:8,ambient:-1,effects:NaN,music:'no'}),{enabled:false,master:1,ambient:0,effects:DEFAULT_AUDIO.effects,music:DEFAULT_AUDIO.music});
  const m=new Map([['card-game-v2.stability-v1.save','preserve']]);const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(readAudio(storage),DEFAULT_AUDIO);
  const a={...DEFAULT_AUDIO,enabled:false,master:.27};assert.ok(writeAudio(storage,a));assert.deepEqual(readAudio(storage),a);assert.equal(m.get('card-game-v2.stability-v1.save'),'preserve');m.set(AUDIO_KEY,'{');assert.deepEqual(readAudio(storage),DEFAULT_AUDIO);assert.equal(writeAudio({setItem(){throw Error('denied')}},a),false);
 });
 test('Sound profile follows zone, actual weather, day/night and proximity to inn or forge',()=>{
  const s={zone:'clearing',point:{x:0,z:0},distance:0,hour:12,rain:0,cloud:0,paused:false};const day=ambientProfile(s),night=ambientProfile({...s,hour:0}),rain=ambientProfile({...s,rain:1,cloud:1});assert.ok(day.birds>0&&day.night===0&&night.night>0&&night.birds===0);assert.ok(rain.rain>0&&rain.birds===0&&rain.wind>day.wind);
  const smith=_module14.cityNpcs('city').find(n=>n.id==='smith');const inn=_module14.cityNpcs('city2').find(n=>n.id==='inn');assert.ok(ambientProfile({...s,zone:'city',point:smith}).forge>0);assert.equal(ambientProfile({...s,zone:'city',point:smith,hour:0}).forge,0);assert.ok(ambientProfile({...s,zone:'city2',point:inn}).fire>0);assert.equal(ambientProfile({...s,zone:'city2',point:inn}).forge,0);assert.ok(ambientProfile({...s,zone:'city'}).water>0);
  for(const zone of ['tower','tower2','tower10']){const p=ambientProfile({...s,zone,rain:1});for(const k of ['rain','water','fire','forge','birds','night','town'])assert.equal(p[k],0);}
 });
 test('Footstep distance is based on actual travel and stops while paused or stationary',()=>{
  for(const dt of [.01,.02,.05]){let r=0,count=0;for(let i=0;i<Math.round(10/dt);i++){const x=advanceFootstep(r,5*dt,false);r=x.remainder;count+=Number(x.step);}assert.equal(count,31);}
  assert.equal(advanceFootstep(1.5,0,false).step,false);assert.equal(advanceFootstep(1.5,.3,true).remainder,0);assert.equal(footSurface('clearing',{x:0,z:0}),'dirt');assert.equal(footSurface('forest',{x:0,z:0}),'dirt');assert.equal(footSurface('clearing',{x:29,z:29}),'grass');assert.equal(footSurface('city',{x:0,z:0}),'stone');assert.equal(footSurface('tower',{x:0,z:0}),'stone');
 });
 test('Audio connects to committed UI changes, real world movement and browser lifecycle',()=>{
  const read=f=>_module8.readFileSync(new URL('../'+f,import.meta.url),'utf8');const app=read('src/App.tsx'),world=read('src/components/World.tsx'),engine=read('src/audio/audioEngine.ts');assert.match(app,/addEventListener\('pointerdown',unlock\)/);assert.match(app,/removeEventListener\('pointerdown',unlock\)/);assert.match(app,/engine.dispose\(\)/);assert.match(app,/setWorldActive\(!battle&&!worldBuilderOpen\)/);assert.match(app,/uiTransitionCue\(prev,next\)/);assert.match(read('src/audio/uiSound.ts'),/next.card && !prev.card/);assert.match(world,/distance:Math.hypot\(next.x-old.x,next.z-old.z\)/);assert.match(world,/rain:exterior\?weather.rain:0/);assert.match(engine,/if\s*\(this\.voices\.size\s*>=\s*24\)\s*return/);assert.match(engine,/if\s*\(c\s*&&\s*c\.state\s*!==\s*'closed'\)\s*void\s+c\.close/);
 });
}
{
 const {test}=_module0,assert=_module1.default;
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const {DEFAULT_AUDIO}=await import('../src/audio/audioModel.ts');
 test('Audio engine defers context creation, bounds voices and disposes the graph; mock Web Audio API',async()=>{
  const original=globalThis.AudioContext;let created=0,closed=0,starts=0;
  class Param{value=0;cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}}
  class Node{gain=new Param();frequency=new Param();Q=new Param();connect(){}disconnect(){}start(){starts++;}stop(){} }
  class Context{state='suspended';currentTime=0;sampleRate=8000;destination=new Node();constructor(){created++;}createGain(){return new Node();}createBiquadFilter(){return new Node();}createOscillator(){return new Node();}createBufferSource(){return new Node();}createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}async resume(){this.state='running';}async close(){this.state='closed';closed++;}}
  globalThis.AudioContext=Context;
  try{const e=new GameAudio();assert.equal(created,0);e.setSettings({...DEFAULT_AUDIO,enabled:false});await e.unlock();assert.equal(created,0);e.setSettings(DEFAULT_AUDIO);await e.unlock();assert.equal(created,1);assert.equal(e.available,true);await e.unlock();assert.equal(created,1);assert.equal(Object.keys(e.loops).length,4);
   const sample={zone:'clearing',point:{x:0,z:0},distance:0,hour:12,rain:1,cloud:1,paused:false};e.update(sample);assert.ok(e.loops.rain.gain.gain.value>0);e.setWorldActive(false);assert.equal(e.ambience.gain.value,0);e.setWorldActive(true);assert.equal(e.ambience.gain.value,DEFAULT_AUDIO.ambient);e.setHidden(true);assert.equal(e.master.gain.value,0);const before=starts;e.cue('card');assert.equal(starts,before);e.setHidden(false);for(let i=0;i<50;i++)e.cue('card');assert.equal(e.voices.size,24);e.setSettings({...DEFAULT_AUDIO,enabled:false});assert.equal(e.master.gain.value,0);e.dispose();assert.equal(closed,1);assert.equal(e.voices.size,0);assert.equal(e.available,false);await e.unlock();assert.equal(created,1);
  }finally{if(original===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=original;}
 });
}

// V0.4.2: combat audio follows committed presentation events, not input.
{
 const {test}=_module0,assert=_module1.default;
 const {COMBAT_SOUNDS,combatSoundPlan,combatVoices,battleOutcome}=await import('../src/audio/combatSound.ts');
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const {DEFAULT_AUDIO}=await import('../src/audio/audioModel.ts');
 const {emptyCombat}=await import('../src/game/tactics.ts');
 const {phaseMs}=await import('../src/components/battleMotion.ts');
 const phase=(over={})=>({side:'ally',action:'skill',element:'water',title:'test',attack:true,allyDelta:0,enemyDelta:-12,allyShieldDelta:0,enemyShieldDelta:0,passives:[],allyHp:70,enemyHp:40,allyEnergy:1,enemyEnergy:2,allyCombat:emptyCombat(),enemyCombat:emptyCombat(),...over});
 const cues=p=>combatSoundPlan(p).map(e=>e.cue);
 test('Six elemental sound recipes are distinct; attack, weapon, guard, heavy and switch follow phase action',()=>{
  const elements=['water','nature','fire','lightning','earth','air'];assert.equal(new Set(elements.map(e=>JSON.stringify(COMBAT_SOUNDS[e]))).size,6);
  for(const element of elements){assert.deepEqual(cues(phase({element})),[element,'hit']);assert.deepEqual(cues(phase({element,action:'heavy'})),['charge',element,'hit']);}
  assert.deepEqual(cues(phase({action:'attack'})),['swing','hit']);assert.deepEqual(cues(phase({action:'weapon'})),['weapon','hit']);assert.deepEqual(cues(phase({action:'guard',attack:false,enemyDelta:0})),['guard']);assert.deepEqual(cues(phase({action:'switch',attack:false,enemyDelta:0})),['switch']);
 });
 test('Combat sound uses observed damage, remaining shield, healing, drain, pierce, ticks and passive events',()=>{
  for(const side of ['ally','enemy']){const p=side==='ally'?phase({enemyDelta:0,enemyShieldDelta:-8,enemyCombat:{...emptyCombat(),shield:4}}):phase({side,enemyDelta:0,allyShieldDelta:-8,allyCombat:{...emptyCombat(),shield:4}});assert.ok(cues(p).includes('shieldHit'));assert.ok(!cues(p).includes('hit'));assert.ok(!cues(p).includes('break'));}
  const p=phase({enemyShieldDelta:-8,allyShieldDelta:12,allyDelta:5,passives:['actual'],skillEvents:{pierced:3,drained:1,guarded:true}});for(const name of ['break','shield','heal','pierce','drain','passive'])assert.ok(cues(p).includes(name));
  const dry=phase({enemyDelta:0,action:'ward',attack:false,turnEffects:['regen'],skillEvents:{pierced:0,drained:0,guarded:false}});for(const name of ['hit','heal','pierce','drain','passive'])assert.ok(!cues(dry).includes(name));
  const skip=phase({action:'skip',attack:false,allyDelta:-3,enemyDelta:0,turnEffects:['burn','bleed','freeze']});assert.deepEqual(cues(skip),['burn','bleed','freeze']);
 });
 test('Audio voice schedules fit normal and reduced visual phase windows, even with combined events',()=>{
  for(const action of ['attack','weapon','skill','heavy','ward','guard','switch','skip'])for(const element of ['water','nature','fire','lightning','earth','air']){
   const p=phase({action,element,allyDelta:5,enemyShieldDelta:-8,allyShieldDelta:12,turnEffects:['burn','bleed','regen','freeze'],passives:['actual'],skillEvents:{pierced:3,drained:1,guarded:true}});
   for(const duration of [120,phaseMs(p)])for(const v of combatVoices(p,duration)){assert.ok(v.delay>=0&&v.duration>.012&&v.delay+v.duration+.01<=duration/1000+1e-9);assert.ok(v.level>0&&v.level<=.2);}
  }
 });
 test('Battle result sounds play once after final animation, never for an already completed restored fight',()=>{
  for(const status of ['victory','defeat']){let state=battleOutcome(false,status,false);assert.equal(state.cue,undefined);state=battleOutcome(false,'active',false);assert.equal(state.active,true);state=battleOutcome(state.active,status,true);assert.equal(state.cue,undefined);state=battleOutcome(state.active,status,false);assert.equal(state.cue,status);assert.equal(battleOutcome(state.active,status,false).cue,undefined);}
  assert.equal(battleOutcome(true,undefined,false).active,false);
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.match(app,/phaseKey===lastSoundPhase.current/);assert.match(app,/combatPhase\(phase,duration,actingBeast\)/);assert.match(app,/battleOutcome\(wasActiveBattle.current,battle\?\.status,animating\)/);
 });
 test('Combat audio schedules Web Audio voices only in battle; mute, hidden tab and leaving cancel scheduled sources (mock)',async()=>{
  const original=globalThis.AudioContext;let created=0;const starts=[];let stops=0;
  class Param{value=0;cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}}
  class Node{gain=new Param();frequency=new Param();Q=new Param();connect(){}disconnect(){}start(t){starts.push(t);}stop(t){if(t===undefined)stops++;}}
  class Context{state='suspended';currentTime=3;sampleRate=8000;destination=new Node();constructor(){created++;}createGain(){return new Node();}createBiquadFilter(){return new Node();}createOscillator(){return new Node();}createBufferSource(){return new Node();}createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}async resume(){this.state='running';}async close(){this.state='closed';}}
  globalThis.AudioContext=Context;
  try{const e=new GameAudio();e.combatPhase(phase(),760);assert.equal(created,0);await e.unlock();const base=starts.length;e.combatPhase(phase(),760);assert.equal(starts.length,base);e.setWorldActive(false);e.combatPhase(phase(),760);assert.ok(starts.length>base);assert.ok(starts.some(t=>t>3.3));assert.ok(e.combatSources.size>0);e.setHidden(true);assert.equal(e.combatSources.size,0);assert.ok(stops>0);let before=starts.length;e.combatPhase(phase(),760);assert.equal(starts.length,before);e.setHidden(false);e.combatPhase(phase(),120);assert.ok(e.combatSources.size>0);e.setSettings({...DEFAULT_AUDIO,effects:0});assert.equal(e.combatSources.size,0);before=starts.length;e.combatResult('victory');assert.equal(starts.length,before);e.setSettings(DEFAULT_AUDIO);e.combatResult('victory');assert.equal(e.combatSources.size,3);e.setWorldActive(true);assert.equal(e.combatSources.size,0);e.dispose();assert.equal(e.voices.size,0);}
  finally{if(original===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=original;}
 });
}

{
 const {test}=_module0,assert=_module1.default;
 const {BEASTS,ENEMIES,act,createBattle}=await import('../src/game/battle.ts');
 const {combatVoices,combatSoundPlan}=await import('../src/audio/combatSound.ts');
 const {phaseMs}=await import('../src/components/battleMotion.ts');
 test('Actual battle phase audio plans are bounded and do not mutate any of all resolved actions',()=>{
  let actions=0,phases=0;
  for(const ally of Object.keys(BEASTS))for(const enemy of Object.keys(ENEMIES))for(const action of ['attack','guard','skill','heavy','ward']){
   const battle=createBattle(enemy,0,ally),observed=[];const before=structuredClone(battle);const next=act(battle,action,p=>observed.push(p));assert.deepEqual(next,act(battle,action));
   for(const p of observed){const snapshot=structuredClone(p);assert.ok(combatSoundPlan(p).length>0);for(const ms of [120,phaseMs(p)]){const voices=combatVoices(p,ms);assert.ok(voices.length<=24);assert.ok(voices.every(v=>v.delay+v.duration+.01<=ms/1000+1e-9));}assert.deepEqual(p,snapshot);phases++;}
   assert.deepEqual(battle,before);actions++;
  }
  assert.equal(actions,Object.keys(BEASTS).length*Object.keys(ENEMIES).length*5);assert.ok(phases>3510);
 });
}

// PREVIEW72: supplied OGG music, independent bus and safe transitions.
{
 const {test}=_module0,assert=_module1.default;
 const {themeFor}=await import('../src/audio/musicScore.ts');
 const {MUSIC_URLS,MusicPlayer}=await import('../src/audio/musicPlayer.ts');
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const {DEFAULT_AUDIO}=await import('../src/audio/audioModel.ts');
 test('Music selects both cities, five exterior zones, every tower floor and all battles',()=>{
  for(const zone of ['city','city2'])assert.equal(themeFor({zone}),'city');
  for(const zone of ['clearing','forest','valley','grove','ridge'])assert.equal(themeFor({zone}),'openworld');
  for(const prefix of ['tower','echo','star'])for(let i=1;i<=10;i++){const zone=i===1&&prefix==='tower'?'tower':`${prefix}${i}`;assert.equal(themeFor({zone}),'tower',zone);assert.equal(themeFor({zone,enemyId:'iron'}),'battle');}
  for(const zone of ['city','clearing','forest','tower10'])for(const enemyId of ['iron','aether','sideris']){assert.equal(themeFor({zone,enemyId}),'battle');assert.equal(themeFor({zone,enemyId,finished:true}),'battle');}
 });
 test('Four original OGG resources are distinct Vorbis streams and use the exact supplied filenames',()=>{
  assert.deepEqual(Object.keys(MUSIC_URLS).sort(),['battle','city','openworld','tower']);
  for(const [theme,url] of Object.entries(MUSIC_URLS)){const ogg=_module8.readFileSync(new URL(url));assert.ok(url.endsWith(`/${theme}_loop.ogg`));assert.equal(ogg.toString('ascii',0,4),'OggS');assert.ok(ogg.subarray(0,128).includes(Buffer.from('vorbis')));assert.ok(ogg.length>100000);}
 });
 class Param{value=0;cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}}
 class Node{gain=new Param();frequency=new Param();Q=new Param();starts=0;stops=[];disconnected=false;connect(){}disconnect(){this.disconnected=true;}start(){this.starts++;}stop(t){this.stops.push(t);}}
 class Context{state='suspended';currentTime=3;sampleRate=8000;destination=new Node();sources=[];createGain(){return new Node();}createBiquadFilter(){return new Node();}createOscillator(){return new Node();}createBufferSource(){const n=new Node();this.sources.push(n);return n;}createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}async resume(){this.state='running';}async close(){this.state='closed';}async decodeAudioData(){return {duration:20};}}
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 test('Music loads asynchronously, crossfades, does not restart on the same theme, and bounds overlapping sources',async()=>{
  const original=globalThis.fetch;let loads=0;globalThis.fetch=async()=>{loads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
  try{const c=new Context(),p=new MusicPlayer(c,c.destination);p.sync('city',.45,true);await flush();const first=p.current;assert.equal(first.theme,'city');assert.equal(first.source.loop,true);assert.equal(p.bus.gain.value,.45);p.sync('city',.2,true);assert.equal(p.current,first);assert.equal(p.bus.gain.value,.2);assert.equal(loads,1);
   p.sync('battle',.45,true);await flush();assert.equal(p.fading,first);assert.equal(first.gain.gain.value,0);assert.equal(first.source.stops[0],4.2);assert.equal(p.current.theme,'battle');const second=p.current;
   p.sync('tower',.45,true);await flush();assert.equal(first.source.disconnected,true);assert.equal(p.fading,second);assert.equal(p.current.theme,'tower');
   p.sync('city',.45,true);await flush();assert.equal(loads,4);assert.equal(p.cache.size,2);assert.equal(p.current.theme,'city');assert.equal(second.source.disconnected,true);p.dispose();assert.equal(p.current,null);assert.equal(p.fading,null);assert.equal(p.cache.size,0);assert.equal(p.bus.disconnected,true);
  }finally{globalThis.fetch=original;}
 });
 test('Delayed music cannot start after a newer scene, mute, or disposal; loading failure leaves no wrong track',async()=>{
  const original=globalThis.fetch;const pending=new Map();globalThis.fetch=url=>new Promise(resolve=>pending.set(url,resolve));const ok={ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  try{const c=new Context(),p=new MusicPlayer(c,c.destination);p.sync('openworld',.4,true);p.sync('battle',.4,true);pending.get(MUSIC_URLS.battle)(ok);await flush();assert.equal(p.current.theme,'battle');pending.get(MUSIC_URLS.openworld)(ok);await flush();assert.equal(p.current.theme,'battle');
   p.sync('tower',.4,true);p.sync('tower',0,true);pending.get(MUSIC_URLS.tower)(ok);await flush();assert.equal(p.current,null);p.sync('tower',.4,true);assert.equal(p.current.theme,'tower');
   p.sync('city',.4,true);pending.get(MUSIC_URLS.city)({ok:false});await flush();assert.equal(p.current,null);assert.equal(p.requested,null);
   p.sync('openworld',.4,true);p.dispose();pending.get(MUSIC_URLS.openworld)(ok);await flush();assert.equal(p.current,null);assert.equal(p.cache.size,0);
  }finally{globalThis.fetch=original;}
 });
 test('GameAudio music honors gesture, independent music volume, result ducking, mute, tab visibility and restoration (mock)',async()=>{
  const saved=globalThis.AudioContext,original=globalThis.fetch;globalThis.AudioContext=Context;globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  try{const a=new GameAudio();a.setMusicScene({zone:'city'});assert.equal(a.music,null);await a.unlock();await flush();assert.equal(a.music.current.theme,'city');assert.equal(a.music.bus.gain.value,DEFAULT_AUDIO.music);const current=a.music.current;a.setMusicScene({zone:'city2'});assert.equal(a.music.current,current);
   a.setSettings({...DEFAULT_AUDIO,music:.2,ambient:0,effects:0});assert.equal(a.music.current,current);assert.equal(a.music.bus.gain.value,.2);assert.equal(a.effects.gain.value,0);assert.equal(a.ambience.gain.value,0);
   a.setWorldActive(false);a.setMusicScene({zone:'tower10',enemyId:'aether'});await flush();assert.equal(a.music.current.theme,'battle');const boss=a.music.current;a.setMusicScene({zone:'tower10',enemyId:'aether',finished:true});assert.equal(a.music.current,boss);assert.ok(Math.abs(a.music.bus.gain.value-.07)<1e-9);
   a.setHidden(true);assert.equal(a.music.current,null);a.setMusicScene({zone:'forest'});assert.equal(a.music.current,null);a.setHidden(false);await flush();assert.equal(a.music.current.theme,'openworld');const world=a.music.current;a.setMusicScene({zone:'grove'});assert.equal(a.music.current,world);a.setSettings({...DEFAULT_AUDIO,music:0});assert.equal(a.music.current,null);a.setSettings(DEFAULT_AUDIO);assert.equal(a.music.current.theme,'openworld');a.setSettings({...DEFAULT_AUDIO,enabled:false});assert.equal(a.music.current,null);a.setSettings(DEFAULT_AUDIO);assert.equal(a.music.current.theme,'openworld');a.dispose();assert.equal(a.music,null);assert.equal(a.available,false);
  }finally{if(saved===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=saved;globalThis.fetch=original;}
 });
 test('App connects music to zone/enemy/outcome, and music slider is no longer a placeholder',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),settings=_module8.readFileSync(new URL('../src/components/SettingsPanel.tsx',import.meta.url),'utf8');assert.match(app,/setMusicScene\(\{zone,enemyId:battle\?\.enemy\.id,finished:!!battle&&battle.status!=='active'&&!animating\}\)/);assert.match(settings,/id:'music',name:'Музыка'/);assert.doesNotMatch(settings,/Музыка \(пока не добавлена\)/);
 });
}

// V0.4.7: actor ground rings are absent, even when an encounter is targeted.
{
 const {test}=_module0,assert=_module1.default;
 const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
 const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 test('World creates hero, companion, wild beasts and all NPCs without ground rings',()=>{
  for(const [start,end] of [['const smith=new THREE.Group()','const smithMarker='],["if(n.id==='smith'){",'if(moon){const basin='],['const player=new THREE.Group()','function sprite('],['const creatures=encountersFor(zone)','const liveCreatures='],['const petGroup=new THREE.Group()','let lastPet=']]){
   const a=world.indexOf(start),b=world.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);assert.doesNotMatch(world.slice(a,b),/\bring\s*\(|RingGeometry/,start);
  }
  assert.doesNotMatch(world,/\b(?:targetRef|targetBeast|playerRing)\b|c\.marker/);
  assert.doesNotMatch(app,/\btargetBeast=/);
  assert.match(world,/group\.add\(gem,nameplate\(/);assert.match(world,/petGroup\.add\(pet\)/);assert.doesNotMatch(world,/petLabel/);
 });
 test('Non-actor interaction markers are ringless; keyboard interaction remains available',()=>{
  assert.match(world,/node\.gem\.visible=node\.group\.visible&&markerNear\(next,node\.r\)/);
  assert.doesNotMatch(world,/ring\(\.95,0x83deed\)/);
  assert.doesNotMatch(world,/const exitRing=ring\(1\.15,/);
  assert.match(world,/interactionRef\.current=\(\)=>\{if\(sceneReady&&!contextLost&&!pauseRef\.current&&!editingRef\.current\)callbacks\.current\.onInteract\(liveCreatures\(\)\)/);
  assert.match(world,/if\(ev\.code==='KeyE'\)\{if\(!ev\.repeat\)interactionRef\.current\?\.\(\)/);
 });
}

// V0.4.8: the minimap is a read-only projection of the actual zone layout.
{
 const {test}=_module0,assert=_module1.default;
 const {mapLayout,mapGates}=await import('../src/components/minimapModel.ts');
 const {NATURE_ROADS}=await import('../src/components/worldDetail.ts');
 const {roadCoverage}=await import('../src/components/roadSurface.ts');
 const {TOWER_ZONES,limitFor,gateFor,obstaclesFor,cityNpcs,isCity}= _module14;
 test('Minimap covers the legacy and new exterior zones, uses real obstacles and marks each actual gate',()=>{
  for(const zone of ['clearing','forest','city','city2','valley',...TOWER_ZONES]){
   const m=mapLayout(zone);assert.equal(m.limit,limitFor(zone));assert.deepEqual(m.obstacles,obstaclesFor(zone));assert.deepEqual(m.npcs,isCity(zone)?cityNpcs(zone):[]);
   assert.equal(new Set(m.gates.map(g=>g.id)).size,m.gates.length);
   for(const g of m.gates){assert.ok(Math.abs(g.x)<=m.limit&&Math.abs(g.z)<=m.limit);assert.ok(gateFor(g,zone)||(zone==='valley'&&g.id==='echo'&&_module14.atEchoGate(g,zone)),`${zone}:${g.id}`);assert.ok(g.label.length>0);}
   assert.equal(m.gates.length,zone==='clearing'||zone==='valley'?3:zone==='forest'||zone==='city2'?2:zone==='city'||zone==='tower10'?1:2);
  }
  assert.equal(mapGates('tower10').some(g=>g.id==='ascent'),false);
 });
 test('Nature minimap draws all shared road corridors with the correct widths and centreline',()=>{
  for(const zone of ['clearing','forest']){
   const roads=mapLayout(zone).roads;assert.equal(roads.length,NATURE_ROADS[zone].length);
   roads.forEach((r,i)=>{const original=NATURE_ROADS[zone][i];assert.equal(r.width,original.width);assert.ok(r.points.length>2);for(const p of r.points)assert.ok(roadCoverage(p.x,p.z,original)>.5);});
  }
  assert.ok(mapLayout('city').roads.length>0);
  for(const zone of ['city2',...TOWER_ZONES])assert.deepEqual(mapLayout(zone).roads,[]);
 });
 test('Minimap remains read-only, uses live markers and hides only its own display',()=>{
  const view=_module8.readFileSync(new URL('../src/components/LocalMapView.tsx',import.meta.url),'utf8');
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  assert.match(view,/live\.map/);assert.match(view,/!gathered\.includes\(r\.id\)/);assert.match(view,/setCollapsed\(v=>!v\)/);assert.match(view,/aria-expanded=\{!collapsed\}/);assert.match(view,/!collapsed&&/);assert.doesNotMatch(view,/TREASURES|localStorage|onTravel|onInteract/);assert.match(app,/<LocalMapView zone=\{zone\} position=\{mapPosition\}/);
 });
}

// V0.4.9: actor label layout and compact exploration HUD are presentation-only.
{
 const {test}=_module0,assert=_module1.default;
 const {visibleWorldLabels}=await import('../src/components/worldLabelLayout.ts');
 const box=(id,left,top,distance=2,companion=false)=>({id,left,top,right:left+80,bottom:top+30,distance,companion});
 test('World labels avoid intersections, prioritise nearby NPCs and beasts over companions, and reappear when separated',()=>{
  const pet=box('companion',22,20,1,true),npc=box('npc:mentor',20,20,4),wild=box('beast:fox',24,21,3),far=box('beast:wolf',150,90,20);
  const original=structuredClone([pet,npc,wild,far]);
  assert.deepEqual([...visibleWorldLabels([pet,npc,wild,far],320,240)],['beast:fox','beast:wolf']);
  assert.deepEqual([...visibleWorldLabels([far,wild,npc,pet],320,240)],['beast:fox','beast:wolf']);
  assert.deepEqual([...visibleWorldLabels([box('companion',220,20,1,true),npc,far],320,240)],['npc:mentor','beast:wolf','companion']);
  assert.deepEqual([pet,npc,wild,far],original);
 });
 test('Label viewport clipping and stable tie breaking work on small and large screens',()=>{
  for(const [w,h] of [[320,200],[800,600],[1920,1080]]){
   const a=box('a',10,10),b=box('b',10,10),edge=box('edge',w-80,h-30),off=box('off',w-79,h-30),bad=box('bad',NaN,10),gap=box('gap',92,10);
   assert.deepEqual([...visibleWorldLabels([b,off,bad,edge,gap,a],w,h)],['a','edge']);
   assert.deepEqual([...visibleWorldLabels([box('left',-1,0),box('top',0,-1)],w,h)],[]);
  }
  assert.equal(visibleWorldLabels([box('a',0,0)],0,0).size,0);
 });
 test('NPC and encounter labels use screen-space decluttering without companion labels',()=>{
  const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
  assert.match(world,/nameplate\(n.name,n.role,[^\n]+`npc:\$\{n.id\}`/);
  assert.match(world,/nameplate\(e.name,[^\n]+`beast:\$\{e.id\}`/);
  assert.doesNotMatch(world,/petLabel|initialPetLayout.labelY/);
  assert.match(world,/if\(!plate.parent\?\.visible\)/);assert.match(world,/labelPoint.project\(camera\)/);assert.match(world,/if\(pacing.draw\)\{windTime.value=reduced\(\)\?0:now\*\.001;updateActorLabels\(next\);updateWeatherArt\(now\);renderer.render/);
 });
 test('Story tracker collapses independently without pausing or changing interaction',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  const tracker=_module8.readFileSync(new URL('../src/components/StoryTracker.tsx',import.meta.url),'utf8');
  assert.doesNotMatch(app,/guideCollapsed|Подсказки локации|className="controls panel"/);
  assert.match(tracker,/aria-expanded=\{!collapsed\}/);
  assert.match(tracker,/onClick=\{\(\)=>setCollapsed\(v=>!v\)\}/);
  assert.match(app,/className="primary engage" disabled=\{paused\}/);assert.match(app,/target\?\.kind==='gate'\?\(target.enabled\?null:/);
  assert.match(app,/className="interaction-hint"><kbd>E<\/kbd>/);
  assert.match(app,/<StoryTracker bag=\{bag\} progress=\{progress\} zone=\{zone\} onOpenJournal=\{\(\)=>showTopPanel\(\x27journal\x27\)\} tracked=\{tracked\} onUntrack=\{\(\)=>setTracked\(null\)\} onMap=\{openQuestMap\}\/>/);
  assert.doesNotMatch(app,/const paused=[^;]*collapsed/i);
 });
}

_module0.test('The release version agrees across metadata, browser title and handoff',()=>{
 const read=path=>_module8.readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
 const pkg=JSON.parse(read('package.json'));
 const lock=JSON.parse(read('package-lock.json'));
 _module1.default.equal(lock.version,pkg.version);
 _module1.default.equal(lock.packages[''].version,pkg.version);
 _module1.default.ok(read('index.html').includes(`V${pkg.version}</title>`));
 // The local release contains the handoff; public CI intentionally does not.
 const handoff=new URL('../PROJECT_HANDOFF.md',import.meta.url);
 if(_module8.existsSync(handoff))_module1.default.ok(read('PROJECT_HANDOFF.md').includes(`Актуальная сборка: V${pkg.version} `));

});

// V0.4.10: skill icon tests consolidated without changes.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ACTIVE_SKILLS, BEASTS} from '../src/game/battle.ts';
import {WEAPON_SKILLS} from '../src/game/equipment.ts';
import {beastMoveFx} from '../src/components/beastBattleFx.ts';
import {skillIconSpec} from '../src/components/skillIconModel.ts';
{

test('every beast has basic, guard, innate, passive and weapon icon variants',()=>{
 const beasts=Object.keys(BEASTS);
 assert.equal(beasts.length,43);
 const actions=['attack','guard',...ACTIVE_SKILLS,'passive','weapon'];
 const signatures=new Set();
 for(const id of beasts){
  const icons=actions.map(action=>skillIconSpec(id,action));
  assert.ok(icons.every(({ink,glow})=>/^#[\da-f]{6}$/i.test(ink)&&/^#[\da-f]{6}$/i.test(glow)),id);
  assert.equal(skillIconSpec(id,'guard').motif,'shield',id);
  for(const action of ['attack',...ACTIVE_SKILLS]){
   assert.equal(skillIconSpec(id,action).motif,beastMoveFx(id,action).motif,`${id} ${action}`);
  }
  signatures.add(JSON.stringify(icons));
 }
 assert.equal(signatures.size,beasts.length);
});

test('every equippable weapon gets a distinct icon silhouette',()=>{
 const motifs=Object.keys(WEAPON_SKILLS).map(gear=>skillIconSpec('aqua','weapon',gear).motif);
 assert.deepEqual(motifs,['claw','fang','hammer','sword','crystal']);
 assert.equal(skillIconSpec('aqua','weapon').motif,'sword');
});
}

// V0.5.0 — item browsing and visual-only tower refresh.
{
const {test}=_module0,assert=_module1.default,{readFileSync,existsSync}=_module8;
const {inventoryEntries,filterInventory,materialUses,filterRecipes,matchesName,recipeAvailability}=await import('../src/components/itemBrowser.ts');
const {emptyBag}= _module4;
const {RECIPES,canCraft}= _module7;
const bag={...emptyBag(),items:{wood:7,ore:3},crafted:['claws'],gearUpgrades:{claws:1}};
test('V0.5.0 inventory category, search, ownership and quantity are composable and immutable',()=>{const entries=inventoryEntries(bag,2),before=JSON.stringify(entries);assert.equal(matchesName('ЗЕЛЬЁ','зелье'),true);assert.deepEqual(filterInventory(entries,'Материалы','',true,'count').map(x=>x.id),['wood','ore']);assert.deepEqual(filterInventory(entries,'Снаряжение','когти',false,'rarity').map(x=>x.name),['Медные когти +1']);assert.equal(filterInventory(entries,'Расходники','зелье',true,'name')[0].count,2);assert.equal(filterInventory(entries,'all','не существует',false,'default').length,0);assert.equal(JSON.stringify(entries),before);});
test('V0.5.0 recipe filters exactly match real crafting constraints',()=>{const ids=Object.keys(RECIPES),ready=filterRecipes(ids,bag,'','ready','default'),missing=filterRecipes(ids,bag,'','missing','default');assert.deepEqual(ready,ids.filter(id=>canCraft(bag,id)));assert.equal(ready.length+missing.length,ids.length);assert.deepEqual(filterRecipes(ids,bag,'когти','crafted','name'),['claws']);assert.equal(recipeAvailability(bag,'claws'),'Можно выковать');assert.deepEqual(filterRecipes(ids,bag,'молот','all','power'),['hammer']);});
test('V0.5.0 material usage distinguishes outstanding recipes and upgrade costs',()=>{assert.ok(materialUses('wood',bag).includes('armor'));assert.ok(materialUses('wood',bag).includes('claws'));assert.ok(materialUses('silver',bag).includes('claws'));assert.ok(!materialUses('silver',{...bag,gearUpgrades:{claws:2}}).includes('claws'));});
test('V0.5.0 arena art is local and removed foreign resource is not referenced',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const css=styleSource();assert.ok(!css.includes('arena-moonlit'));assert.ok(!existsSync(new URL('../src/assets/arena-moonlit.webp',import.meta.url)));for(const name of ['arena-forest-glade.svg','arena-seal-hall.svg']){assert.ok(css.includes(`../assets/${name}`));assert.match(read('src/assets/'+name),/viewBox="0 170 1600 630"/);}});
test('V0.5.0 tower decor uses existing obstacles and no character rings',()=>{const src=readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');assert.ok(src.includes('for(const o of obstaclesFor(zone))'));assert.ok(src.includes("map:surface('paving',1)"));assert.ok(src.includes("map:surface('masonry',1,2)"));for(let n=1;n<=10;n++){const zone=n===1?'tower':`tower${n}`;assert.ok(_module14.obstaclesFor(zone).length>0);assert.equal(_module14.floorNumber(zone),n);}});
test('V0.5.0 inventory and forge retain actual operations and expose filtering',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const app=read('src/App.tsx'),forge=read('src/components/Forge.tsx');for(const marker of ['filterInventory(inventoryEntries','onClick={drink}','materialUses(id,bag)'])assert.ok(app.includes(marker));for(const marker of ['filterRecipes(gearByCategory','onCraft(key)','onUpgrade(key)','onEquip(id,key)','onUnequip(id,slot)','recipe-comparison'])assert.ok(forge.includes(marker));});
}

// V0.5.1 — individual skill emblems and a two-column arena.
import {ART_PATHS,BEAST_SKILL_ART,skillArtwork} from '../src/components/skillArtwork.ts';
{
 const {readFileSync}=_module8;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 test('V0.5.1 all innate and passive skills have authored artwork',()=>{
  assert.deepEqual(Object.keys(BEAST_SKILL_ART).sort(),Object.keys(BEASTS).sort());
  const signatures=new Set();
  for(const id of Object.keys(BEASTS))for(const action of [...ACTIVE_SKILLS,'passive']){
   const spec=skillArtwork(id,action);assert.ok(spec.art&&ART_PATHS[spec.art].length>15,`${id}/${action}`);
   signatures.add(JSON.stringify(spec));
  }
  assert.equal(signatures.size,172);
 });
 test('V0.5.1 quartz skills have different central silhouettes and truthful secondary marks',()=>{
  const variants=ACTIVE_SKILLS.map(a=>skillArtwork('quartz',a));
  assert.deepEqual(variants.map(v=>v.art),['ram','crack','plate']);
  assert.deepEqual(variants.map(v=>v.mark),['pierce','power','guard']);
  assert.equal(skillArtwork('aqua','heavy').mark,'heal');assert.equal(skillArtwork('glacier','heavy').mark,'freeze');assert.equal(skillArtwork('storm','skill').mark,'drain');
 });
 test('V0.5.1 effect marks reflect data rather than inferred visuals',()=>{
  for(const id of Object.keys(BEASTS))for(const action of ACTIVE_SKILLS){
   const move=artMoves[id][action];
   const expected=move.pierce?'pierce':move.drain?'drain':move.effect==='regen'?'heal':move.effect??(move.heal||move.cleanse?'heal':move.shield||move.guard?'guard':move.haste||move.slow?'control':move.rage||move.counter||move.execute||move.exploit?'power':action==='heavy'?'power':'strike');
   assert.equal(skillArtwork(id,action).mark,expected,`${id}/${action}`);
  }
 });
 test('V0.5.1 shared icon art is used by battle, collection, bestiary and forge',()=>{
  const icon=read('src/components/SkillIcon.tsx');assert.match(icon,/skillArtwork\(beastId,action,weapon\)/);assert.match(icon,/viewBox="0 0 40 40"/);
  for(const file of ['src/App.tsx','src/components/BeastCard.tsx','src/components/Bestiary.tsx','src/components/Forge.tsx'])assert.match(read(file),/<SkillIcon\b/);
  assert.equal(skillArtwork('unknown','skill').art,undefined);assert.equal(skillArtwork('quartz','weapon','runeblade').motif,'sword');
 });
 test('V0.5.1 VS removed, responsive arena two columns and battle HUD operations retained',()=>{
  const app=read('src/App.tsx'),css=styleSource(),refresh=read('src/styles/ui-refresh.scss');
  assert.doesNotMatch(app,/className="versus"|>VS</);assert.doesNotMatch(css+refresh,/\.versus\b/);
  assert.match(css,/\.battle-screen \.arena\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(app,/className="reserve-identity"/);assert.match(app,/onClick=\{\(\)=>battle.duo\?setBattle\(b=>b\?selectDuoFighter\(b,f\.id\):b\):playAction\(\{switchTo:f\.id\}\)\}/);
  assert.doesNotMatch(app,/role="log" aria-live="polite"/);
 });
}
import {MOVES as artMoves} from '../src/game/tactics.ts';

// V0.5.2 — atlas is a read-only projection of real exploration state.
{
 const {test}=_module0,assert=_module1.default;
 const {atlasEdgesMatchWorld,atlasRoute,atlasRegion,atlasTravel,atlasProgress,atlasName,ATLAS_EDGES}=await import('../src/components/atlasModel.ts');
 const {REGIONS,WAYPOINTS,cityTravelDestination,visitRegion}=await import('../src/game/exploration.ts');
 const {freshSnapshot,decodeSave,encodeSave}=_module2;
 test('atlas routes reflect real gates in both directions for every region pair',()=>{
  assert.ok(atlasEdgesMatchWorld());assert.equal(ATLAS_EDGES.length,9);
  for(const a of REGIONS)for(const b of REGIONS){const r=atlasRoute(a,b);assert.equal(r[0],a);assert.equal(r.at(-1),b);assert.equal(new Set(r).size,r.length);assert.deepEqual(r,[...atlasRoute(b,a)].reverse());for(let i=1;i<r.length;i++)assert.ok(ATLAS_EDGES.some(e=>e.from===r[i-1]&&e.to===r[i]||e.to===r[i-1]&&e.from===r[i]));}
  assert.deepEqual(atlasRoute('city','city2'),['city','clearing','forest','city2']);
  assert.deepEqual(atlasRoute('tower','city2'),['tower','clearing','forest','city2']);
 });
 test('atlas never reveals unvisited region details or unknown species or secret coordinates',()=>{
  const s=freshSnapshot('clearing');assert.equal(atlasRegion(s.bag,s.progress,'clearing','forest'),null);assert.equal(atlasName(s.bag,'clearing','forest'),'Не исследовано');
  const d=atlasRegion(s.bag,s.progress,'clearing','clearing');assert.equal(d.total,5);assert.equal(d.unknown,5);assert.deepEqual(d.known,[]);assert.equal(d.treasures,2);assert.equal(d.found,0);assert.equal(d.kinds.reduce((n,k)=>n+k.total,0),6);assert.ok(!JSON.stringify(d).includes('clearing-chest'));
  const p={...s.progress,defeated:['moss']};const known=atlasRegion(s.bag,p,'clearing','clearing');assert.equal(known.known[0].id,'moss');assert.equal(known.unknown,4);
 });
 test('atlas travel availability exactly mirrors city travel rules, with explanatory reasons',()=>{
  const s=freshSnapshot('city');for(const waypoints of [[],['dawn'],['moon'],['dawn','moon']])for(const zone of ['city','city2','clearing','tower'])for(const pos of [{x:3,z:0},{x:-3,z:0},{x:0,z:15}])for(const inBattle of [false,true])for(const w of WAYPOINTS){const bag={...s.bag,exploration:{visited:[],treasures:[],waypoints}};const view=atlasTravel(bag,zone,pos,w.id,inBattle);assert.equal(view.available,!!cityTravelDestination(bag,zone,pos,w.id,inBattle));assert.ok(view.reason.length);}
 });
 test('atlas progress derives from existing save without mutating it across all floors',()=>{
  const s=freshSnapshot('clearing');s.bag=visitRegion(s.bag,'forest');const copy=structuredClone(s);for(const z of ['city','city2','clearing','forest',..._module14.TOWER_ZONES]){const p=atlasProgress(s.bag,s.progress,z);assert.equal(p.floor,_module14.floorNumber(z));assert.equal(p.seals,_module14.clearedTowerFloors(s.progress.defeated));for(const r of REGIONS)atlasRegion(s.bag,s.progress,z,r);}
  assert.deepEqual(s,copy);assert.deepEqual(decodeSave(encodeSave(s)),s);
 });
 test('atlas UI uses native accessible selection and existing guarded travel handler',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8');const ui=read('src/components/WorldMap.tsx'),app=read('src/App.tsx');assert.match(ui,/aria-pressed=\{selected===r\}/);assert.match(ui,/disabled=\{!state.available\}/);assert.match(ui,/onTravel\(w.id\)/);assert.match(app,/cityTravelDestination\(bag,zone,position.current,id,!!battle\)/);assert.match(ui,/Координаты скрыты/);
 });
}

// V0.5.3: journal projections follow the actual contract and story gates.
{
 const {test}=_module0,assert=_module1.default;
 const {contractGoals,storyOverview,contractList,contractCounts,contractDestination,contractSummary,routeText}=await import('../src/components/journalModel.ts');
 const {QUEST_IDS,QUESTS,questProgress,questStatus,guildAllows,questGold}= _module5;
 const {STORY_STEPS,storyReady}= _module21;
 const {freshSnapshot,encodeSave,decodeSave}= _module2;
 const {ALL_RESOURCES,FOREST_RESOURCES,RARE_FOREST_RESOURCES}= _module4;
 const {TOWER_ZONES,encountersFor}= _module14;
 const ids=['clearing','forest',...TOWER_ZONES].flatMap(z=>encountersFor(z).map(e=>e.id));
 test('journal goal breakdown matches existing quest progress for all contracts in partial states',()=>{
  const s=freshSnapshot();for(let i=0;i<=ids.length;i++)for(let j=0;j<=ALL_RESOURCES.length;j++){
   const p={...s.progress,defeated:ids.slice(0,i)},bag={...s.bag,gathered:ALL_RESOURCES.slice(0,j).map(r=>r.id),crafted:Object.keys(_module7.FORGE).slice(0,i%6)};
   for(const id of QUEST_IDS){const goals=contractGoals(id,bag,p);assert.equal(goals.reduce((n,g)=>n+g.total,0),QUESTS[id].goal,id);assert.equal(goals.reduce((n,g)=>n+g.done,0),questProgress(id,bag,p),id);assert.ok(goals.every(g=>g.done>=0&&g.done<=g.total));}
  }
 });
 test('forest supply contract counts only six normal resource nodes, not rare nodes or stock',()=>{
  const s=freshSnapshot();s.bag={...s.bag,items:{wood:99,herb:99,ore:99},gathered:RARE_FOREST_RESOURCES.map(r=>r.id)};assert.equal(contractGoals('forestSupplies',s.bag,s.progress).reduce((n,g)=>n+g.done,0),0);s.bag.gathered.push(...FOREST_RESOURCES.map(r=>r.id));assert.equal(contractGoals('forestSupplies',s.bag,s.progress).reduce((n,g)=>n+g.done,0),6);
 });
 test('story checklist completion mirrors the six original advancement conditions and reward',()=>{
  const s=freshSnapshot();for(let step=0;step<=STORY_STEPS.length;step++)for(let i=0;i<=ids.length;i++)for(const crafted of [[],['claws']]){
   const bag={...s.bag,storyStep:step,crafted},p={...s.progress,defeated:ids.slice(0,i)},v=storyOverview(bag,p);assert.equal(v.ready,storyReady(step,bag,p));assert.equal(v.reward,step<6?100:0);if(step<6)assert.equal(v.goals.every(g=>g.done===g.total),v.ready);
  }
 });
 test('journal filters partition all statuses; local guilds show only permitted contracts',()=>{
  const s=freshSnapshot();s.bag.quests={accepted:['initiation','supplies','forge'],claimed:['forge']};s.progress.defeated=['moss','ember'];
  for(const atGuild of [false,true])for(const guild of ['city','city2']){const all=contractList(s.bag,s.progress,atGuild,guild,'all'),counts=contractCounts(s.bag,s.progress,atGuild,guild);assert.equal(all.length,counts.all);assert.equal(['locked','available','active','ready','claimed'].reduce((n,k)=>n+counts[k],0),counts.all);for(const status of ['locked','available','active','ready','claimed'])assert.ok(contractList(s.bag,s.progress,atGuild,guild,status).every(x=>x.status===status));assert.ok(all.every(v=>v.status===questStatus(v.id,s.bag,s.progress)&&(!atGuild||guildAllows(v.id,guild))));}
  assert.deepEqual(contractList(s.bag,s.progress,false,'city','all','Шепот').map(x=>x.id),['forest']);assert.equal(contractSummary(s.bag,s.progress).readyGold,25);assert.equal(questGold(s.bag),20);
 });
 test('journal routes point to unfinished objectives or eligible guilds without mutating save',()=>{
  const s=freshSnapshot();s.bag.quests={accepted:['initiation','forestSupplies'],claimed:[]};const before=structuredClone(s);
  for(const zone of ['city','city2','clearing','forest',...TOWER_ZONES]){assert.equal(contractDestination('initiation',s.bag,s.progress,zone).region,'clearing');assert.equal(contractDestination('forestSupplies',s.bag,s.progress,zone).region,'forest');assert.equal(contractDestination('guardian',s.bag,s.progress,zone),null);for(const id of QUEST_IDS){const d=contractDestination(id,s.bag,s.progress,zone);if(d)assert.ok(routeText(zone,d.region));}}
  assert.deepEqual(s,before);assert.deepEqual(decodeSave(encodeSave(s)),s);const p={...s.progress,defeated:['moss','ember']};assert.equal(contractDestination('initiation',s.bag,p,'city2').region,'city2');const bag={...s.bag,gathered:FOREST_RESOURCES.map(r=>r.id)};assert.equal(contractDestination('forestSupplies',bag,p,'city').region,'city2');
 });
 test('journal UI preserves NPC-only actions, accessible filters and hides future story text',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),board=read('src/components/QuestBoard.tsx'),story=read('src/components/StoryPanel.tsx');assert.match(board,/atGuild&&status==='available'/);assert.match(board,/atGuild&&status==='ready'/);assert.match(board,/aria-pressed=\{filter===f.id\}/);assert.match(story,/i<=step\?s.name:'Следующий этап'/);assert.match(story,/ready&&npc===entry.npc&&onAdvance/);
 });
}

// V0.5.4: static art does not create gameplay obstacles or new resource types.
{
const {resourceArt,facadeProps,rockDetails,treeRoots,ruinDetails}=await import('../src/components/worldProps.ts');
const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
const valid=p=>[p.x,p.y,p.z,p.sx,p.sy,p.sz,p.rx??0,p.ry??0,p.rz??0].every(Number.isFinite)&&Math.min(p.sx,p.sy,p.sz)>0&&p.color>=0&&p.color<=0xffffff;
const kinds=['wood','ore','herb','silver','rune'];
test('V0.5.4 all resource types have distinct bounded deterministic art and original availability',()=>{
 const designs=kinds.map(resourceArt);assert.equal(new Set(designs.map(JSON.stringify)).size,5);
 for(const kind of kinds){const parts=resourceArt(kind);assert.deepEqual(parts,resourceArt(kind));assert.ok(parts.length>=7&&parts.length<=40);for(const p of parts){assert.ok(valid(p));assert.ok(Math.hypot(p.x,p.z)<.82);assert.ok(p.y>=0&&p.y<1.2);}}
 assert.match(world,/staticProps\(group,resourceArt\(r.kind\)\)/);assert.match(world,/group.visible=!gatheredRef.current.includes\(r.id\)/);assert.match(world,/node.group.visible=!gatheredRef.current.includes\(node.r.id\)/);
});
test('V0.5.4 facade fittings are differentiated by role and remain within existing building radius',()=>{
 for(const zone of ['city','city2'])for(const n of _module14.cityNpcs(zone)){const parts=facadeProps(n.id,zone==='city2');assert.ok(parts.length>=6&&parts.length<=14);for(const p of parts){assert.ok(valid(p));const ex=p.shape==='gem'?p.sx:p.sx/2,ez=p.shape==='gem'?p.sz:p.sz/2;assert.ok(Math.hypot(Math.abs(p.x)+ex,Math.abs(p.z)+ez)<=3.2,JSON.stringify(p));assert.ok(Math.abs(p.x)-ex>=.72);}}
 assert.notDeepEqual(facadeProps('merchant',false),facadeProps('merchant',true));assert.match(world,/staticProps\(house,facadeProps\(n.id,moon\)\)/);
});
test('V0.5.4 natural and ruin details stay local to existing obstacles and use shared static instance batches',()=>{
 for(const zone of ['clearing','forest'])for(const o of _module14.obstaclesFor(zone)){const parts=o.kind==='tree'?treeRoots(.75,123):o.kind==='rock'?rockDetails(o.radius,123):o.kind==='pillar'?ruinDetails(3.5):[];for(const p of parts){assert.ok(valid(p));assert.ok(Math.hypot(p.x,p.z)<o.radius);}}
 assert.deepEqual(treeRoots(.75,123),treeRoots(.75,123));assert.notDeepEqual(rockDetails(.9,123),rockDetails(.9,321));
 assert.match(world,/staticProps\(group,ruinDetails\(height\)\)/);assert.match(world,/batch.setColorAt\(i,new THREE.Color\(part.color\)\)/);assert.match(world,/paintBark\(\)/);assert.match(world,/flowerGeometry\(\)/);
});
}

// V0.5.5: direction-aware companion and optional renderer pacing.
import * as follow055 from '../src/game/world.ts';
import * as scale055 from '../src/components/beastScale.ts';
import * as diag055 from '../src/components/renderDiagnostics.ts';
import * as settings055 from '../src/game/settings.ts';
{
 const zones=['clearing','forest','city','city2','valley',...follow055.TOWER_ZONES];
 const ids=Object.keys(scale055.BEAST_SCALE);
 const dirs=[{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1},{x:1,z:1},{x:-1,z:-1},{x:1,z:-1},{x:-1,z:1}];
 const distance=id=>follow055.companionDistance(scale055.worldBeastLayout(id,true).width);
 test('V0.5.5 all 27 companions trail the actual heading in eight directions; size-aware distance',()=>{
   assert.equal(distance('spark'),2.25);assert.ok(distance('basalt')>2.75);assert.ok(distance('aether')>distance('basalt'));
   const hero={x:0,z:0};for(const id of ids)for(const dir of dirs){const d=distance(id),p=follow055.companionTarget(hero,'city',dir,d);assert.ok(follow055.freePoint(p,'city'));assert.ok(p.x*dir.x+p.z*dir.z<0);assert.ok(Math.abs(Math.hypot(p.x,p.z)-d)<.001);}
   const last={x:0,z:-1};assert.equal(follow055.companionHeading(last,hero,hero),last);assert.deepEqual(follow055.companionHeading(last,hero,{x:3,z:4}),{x:.6,z:.8});
 });
 test('V0.5.5 all 27 companions turn around a stationary hero without crossing its center or snapping in open space',()=>{
   const hero={x:0,z:0};for(const id of ids){const d=distance(id);let p=follow055.companionTarget(hero,'city',dirs[0],d);for(const h of [dirs[1],dirs[2],dirs[3],dirs[0]]){const target=follow055.companionTarget(hero,'city',h,d);for(let i=0;i<200;i++){const q=follow055.followCompanion(p,hero,.016,'city',h,d);assert.ok(Math.hypot(q.x,q.z)>=d*.64);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<=13*.016+1e-6);p=q;}assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<.11);}}
 });
 test('V0.5.5 sprint, diagonals, boundaries, collisions and settling across all zones and species',()=>{
   let samples=0;for(const zone of zones)for(const id of ids){const d=distance(id);let hero={x:0,z:0};if(!follow055.freePoint(hero,zone))hero={x:0,z:8};assert.ok(follow055.freePoint(hero,zone));let heading={x:1,z:0},pet=follow055.companionTarget(hero,zone,heading,d);
     for(const dir of dirs)for(let i=0;i<45;i++){const next=follow055.movePlayer(hero,dir.x,dir.z,.033,8,zone);heading=follow055.companionHeading(heading,hero,next);hero=next;pet=follow055.followCompanion(pet,hero,.033,zone,heading,d);assert.ok(follow055.freePoint(pet,zone));assert.ok(Math.hypot(pet.x-hero.x,pet.z-hero.z)<9);samples++;}
     for(let i=0;i<120;i++)pet=follow055.followCompanion(pet,hero,.033,zone,heading,d);const target=follow055.companionTarget(hero,zone,heading,d);assert.ok(Math.hypot(pet.x-target.x,pet.z-target.z)<.11);assert.deepEqual(follow055.followCompanion(pet,hero,0,zone,heading,d),pet);
   }assert.equal(samples,232200);
 });
 test('V0.5.5 render pacing limits drawing independently of simulation at 30/60/90/120/144Hz',()=>{
   for(const hz of [30,60,90,120,144])for(const mode of ['display','30']){let deadline=-Infinity,draws=0;for(let i=0;i<hz*10;i++){const p=diag055.renderDue(i*1000/hz,deadline,mode);deadline=p.deadline;draws+=Number(p.draw);}assert.ok(Math.abs(draws-(mode==='30'?300:hz*10))<=1);}
   assert.equal(diag055.measuredFps(30,1000),30);assert.equal(diag055.measuredFps(0,0),0);assert.ok(diag055.renderDue(10000,0,'30').draw);
 });
 test('V0.5.5 graphics settings persist independently and legacy settings migrate without changing saves',()=>{
   const {SETTINGS_KEY,loadSettings,writeSettings,normalizeSettings}=settings055;const key=_module2.SAVE_KEY;const legacy={quality:'low',motion:'reduced',showTrackers:false};const m=new Map([[SETTINGS_KEY,JSON.stringify(legacy)],[key,'unchanged']]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.deepEqual(loadSettings(port),{...legacy,showDiagnostics:false,frameLimit:'display'});const next={...legacy,showDiagnostics:true,frameLimit:'30'};assert.ok(writeSettings(port,next));assert.deepEqual(loadSettings(port),next);assert.equal(m.get(key),'unchanged');assert.equal(normalizeSettings({frameLimit:999,showDiagnostics:'true'}).showDiagnostics,false);assert.equal(normalizeSettings({frameLimit:999}).frameLimit,'display');
 });
 test('V0.5.5 World uses direction and size, updates simulation independently of rendering, diagnostics are opt-in',()=>{
   const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8');const world=read('src/components/World.tsx'),app=read('src/App.tsx'),settings=read('src/components/SettingsPanel.tsx');assert.match(world,/heading=companionHeading\(heading,old,next\)/);assert.match(world,/smoothCompanionStep\(petMotion,next,dt,zone,heading,trailDistance,worldEngines\)/);assert.match(world,/trailDistance=companionDistance\(layout.width\)/);assert.ok(world.indexOf('const next=movePlayer')<world.indexOf('const pacing=renderDue'));assert.match(world,/if\(pacing.draw\)\{windTime.value=reduced\(\)\?0:now\*\.001;updateActorLabels\(next\);updateWeatherArt\(now\);renderer.render/);assert.match(world,/showDiagnostics&&!error/);assert.match(app,/showDiagnostics=\{settings.showDiagnostics\} frameLimit=\{settings.frameLimit\}/);assert.match(settings,/settings.showDiagnostics/);assert.match(settings,/settings.frameLimit/);
 });
}

// V0.5.6 — actual stateful companion integration and local illustrated assets.
{
 const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url));
 const ids=Object.keys(scale055.BEAST_SCALE);
 const initial=(hero,zone,heading,d)=>({point:follow055.companionTarget(hero,zone,heading,d),velocity:{x:0,z:0},blockedSeconds:0});
 test('V0.5.6 companion accelerates gradually, takes bounded steps around the hero and settles at 30/60/120 FPS',()=>{
  for(const fps of [30,60,120])for(const id of ids){const d=follow055.companionDistance(scale055.worldBeastLayout(id,true).width),hero={x:0,z:0},zone='city',heading={x:-1,z:0};let state=initial(hero,zone,{x:1,z:0},d);const dt=1/fps;const first=follow055.smoothCompanionStep(state,hero,dt,zone,heading,d);assert.ok(Math.hypot(first.velocity.x,first.velocity.z)<2);for(let i=0;i<fps*5;i++){const q=follow055.smoothCompanionStep(state,hero,dt,zone,heading,d);assert.ok(Math.hypot(q.point.x-state.point.x,q.point.z-state.point.z)<=10.5*dt+1e-6);assert.ok(Math.hypot(q.point.x,q.point.z)>=d*.64);assert.ok(follow055.freePoint(q.point,zone));state=q;}assert.ok(Math.hypot(state.point.x-d,state.point.z)<.11);assert.deepEqual(follow055.smoothCompanionStep(state,hero,0,zone,heading,d),state);}
 });
 test('V0.5.6 new companion motion handles sprint, diagonal turns, walls and settling across all zones',()=>{
  const dirs=[{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1},{x:1,z:1},{x:-1,z:-1},{x:1,z:-1},{x:-1,z:1}];let samples=0;
  for(const zone of ['clearing','forest','city','city2','valley',...follow055.TOWER_ZONES])for(const id of ids){const d=follow055.companionDistance(scale055.worldBeastLayout(id,true).width);let hero={x:0,z:0};if(!follow055.freePoint(hero,zone))hero={x:0,z:8};let heading={x:1,z:0},state=initial(hero,zone,heading,d);for(const dir of dirs)for(let i=0;i<45;i++){const next=follow055.movePlayer(hero,dir.x,dir.z,.033,8,zone);heading=follow055.companionHeading(heading,hero,next);hero=next;const q=follow055.smoothCompanionStep(state,hero,.033,zone,heading,d);assert.ok(follow055.freePoint(q.point,zone));assert.ok(Math.hypot(q.point.x-state.point.x,q.point.z-state.point.z)<=10.5*.033+1e-6);assert.ok(Math.hypot(q.point.x-hero.x,q.point.z-hero.z)<9);state=q;samples++;}for(let i=0;i<240;i++)state=follow055.smoothCompanionStep(state,hero,.033,zone,heading,d);const target=follow055.companionTarget(hero,zone,heading,d);assert.ok(Math.hypot(state.point.x-target.x,state.point.z-target.z)<.11,`${zone}/${id}`);}
  assert.equal(samples,232200);
 });
 test('V0.5.6 only invalid or sustained separated companion positions use recovery; pause clears velocity',()=>{
  const hero={x:0,z:0},zone='city',state={point:{x:100,z:100},velocity:{x:5,z:3},blockedSeconds:0};const q=follow055.smoothCompanionStep(state,hero,.016,zone);assert.deepEqual(q.point,follow055.companionTarget(hero,zone));assert.deepEqual(q.velocity,{x:0,z:0});assert.match(read('src/components/World.tsx').toString(),/else petMotion=\{point:petPosition,velocity:\{x:0,z:0\},blockedSeconds:0\}/);
 });
 test('V0.5.6 all seven existing resources and trophies plus potion have local WebP art connected to UI',()=>{
  for(const id of ['wood','ore','herb','silver','rune','mossEssence','fireEssence','potion']){const b=read(`src/assets/items/${id}.webp`);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>1000);}
  for(const path of ['src/App.tsx','src/components/Forge.tsx','src/components/LootSummary.tsx'])assert.match(read(path).toString(),/<ItemIcon\b/);assert.equal((read('src/components/Forge.tsx').toString().match(/<ItemIcon id=\{k as ItemId\} compact\/>/g)||[]).length,2);
 });
 test('V0.5.6 current raster subset covers original 27 species and four weapon types with SVG fallback',async()=>{
  const {usesVectorSkill}=await import('../src/components/skillRasterPolicy.ts');
  const keys=[...ids.filter(id=>!VALLEY_IDS.includes(id)).flatMap(id=>['attack','skill','heavy','ward'].filter(a=>!usesVectorSkill(id,a)).map(a=>`${id}-${a}`)),...['claws','fang','hammer','runeblade'].map(id=>`weapon-${id}`)];const signatures=new Set();for(const key of keys){const b=read(`src/assets/skills/${key}.webp`);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>1000);signatures.add(b.toString('base64'));}assert.equal(signatures.size,keys.length);const icon=read('src/components/SkillIcon.tsx').toString();assert.match(icon,/import\.meta\.glob\('\.\.\/assets\/skills\/\*\.webp'/);assert.match(icon,/onError=\{\(\)=>setFailed\(artKey\)\}/);assert.match(icon,/viewBox="0 0 40 40"/);
 });
}

// V0.5.7: cinematic HUD, separate passive panels, illustrated skill art.
{
 const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 test('V0.5.7 passive panels are bound to the actual ally and enemy and use their own contextual hints',()=>{
  const app=read('src/App.tsx');
  assert.match(app,/<BattlePassive beast=\{beast\} target=\{target\} enemy=\{enemy\}\/>/);
  assert.match(app,/<Fighter beast=\{battle\.enemy\} target=\{enemyTarget\?\?battle\.ally\}/);
  assert.match(app,/details=\{passiveDetails\(id,beast,target\)\}/);
  assert.match(app,/<SkillIcon beastId=\{id\} action="passive" trial=\{beast\.trial\}\/>/);
  assert.match(app,/data-side=\{enemy\?'enemy':'ally'\}/);
 });
 test('V0.5.7 fighter health and energy are still bound to displayed combat phases, and obsolete journal is absent',()=>{
  const app=read('src/App.tsx');
  assert.match(app,/<Meter value=\{hp\} max=\{beast\.hp\} label="Здоровье"\/>/);
  assert.match(app,/i<shownAllyEnergy\?'filled':''/);
  assert.match(app,/hp=\{shownAllyHp\}/);
  assert.match(app,/hp=\{shownPhase\?\.enemyHp\?\?shownBattle\?\.enemyHp\?\?battle\.enemyHp\}/);
  assert.doesNotMatch(app,/<details className="log panel battle-journal">/);
  assert.doesNotMatch(app,/battleLogRef|shownLog/);
 });
 test('COMBAT 2.1 all five action cards have large square artwork and responsive layout with mirrored passives',()=>{
  const css=styleSource().split('/* V0.5.7 — cinematic battle HUD')[1];
  assert.match(css,/\.actions\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(css,/\.actions\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css,/\.enemy-passive\s*\{justify-self:end;\}/);
  assert.match(css,/\.enemy-passive \.battle-passive-hint\{flex-direction:row-reverse/);
  assert.match(css,/\.action-icon>\.skill-icon\{[^}]*aspect-ratio:1/);
 });
 test('V0.5.7 art manifest corresponds to every existing innate and passive ability (local production manifest if present)',()=>{
  const manifest=new URL('../production/skill-art-v057.json',import.meta.url);
  if(!_module8.existsSync(manifest))return; // not published by the repository allowlist
  const rows=JSON.parse(_module8.readFileSync(manifest,'utf8'));
  assert.equal(rows.length,166);
  const lookup=new Map(rows.map(x=>[x.key,x]));assert.equal(lookup.size,166);
  for(const [id,moves] of Object.entries(_module16.MOVES).filter(([k])=>!VALLEY_IDS.includes(k))){
   for(const a of ['skill','heavy','ward'])assert.equal(lookup.get(`${id}-${a}`).name,moves[a].name);
   assert.equal(lookup.get(`${id}-passive`).name,_module16.PASSIVES[id].name);
   for(const a of ['attack','guard'])assert.ok(lookup.has(`${id}-${a}`));
  }
  for(const w of ['claws','fang','hammer','runeblade'])assert.ok(lookup.has(`weapon-${w}`));
  assert.equal(lookup.get('quartz-skill').source,'rhino');assert.equal(lookup.get('quartz-heavy').source,'crystal');assert.equal(lookup.get('quartz-ward').source,'armor');
 });
}

// V0.5.8 — game-specific painted art; the approved battle UI stays unchanged.
import {createHash as artHash058} from 'node:crypto';
{
 const root=new URL('../src/assets/skills/',import.meta.url);
 const {usesVectorSkill}=await import('../src/components/skillRasterPolicy.ts');
 test('Current skill raster coverage, 256 square dimensions and unique content',()=>{
  const keys=[...Object.keys(_module16.MOVES).flatMap(id=>['attack','skill','heavy','ward'].filter(a=>!usesVectorSkill(id,a)).map(a=>`${id}-${a}`)),...Object.keys(_module7.WEAPON_SKILLS).map(id=>`weapon-${id}`)];
  assert.equal(keys.length,150);assert.deepEqual(_module8.readdirSync(root).filter(n=>n.endsWith('.webp')).sort(),keys.map(k=>k+'.webp').sort());
  const hashes=new Set();for(const key of keys){const b=_module8.readFileSync(new URL(key+'.webp',root));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');const kind=b.toString('ascii',12,16);let w,h;
   if(kind==='VP8 '){assert.equal(b.readUIntLE(23,3),0x2a019d);w=b.readUInt16LE(26)&0x3fff;h=b.readUInt16LE(28)&0x3fff;}
   else if(kind==='VP8X'){w=b.readUIntLE(24,3)+1;h=b.readUIntLE(27,3)+1;}
   else if(kind==='VP8L'){const bits=b.readUInt32LE(21);w=(bits&0x3fff)+1;h=((bits>>>14)&0x3fff)+1;}
   assert.equal(w,256,key);assert.equal(h,256,key);hashes.add(artHash058('sha256').update(b).digest('hex'));}assert.equal(hashes.size,keys.length);
 });
 test('V0.5.8 current internal art manifest matches actual ability names, gear artwork and file hashes',()=>{
  const path=new URL('../production/skill-art-v058.json',import.meta.url);if(!_module8.existsSync(path))return;
  const rows=JSON.parse(_module8.readFileSync(path,'utf8'));const map=new Map(rows.map(r=>[r.key,r]));assert.equal(rows.length,166);assert.equal(map.size,166);
  for(const r of rows){assert.equal(r.style,'chronicles-painted-v058');assert.match(r.source,/^new-painted-sheet:/);const file=new URL(r.key+'.webp',root);if(r.archivedIn){assert.equal(r.archivedIn,'CARD_GAMEv2_V0.9.0_PREVIEW64.zip');assert.ok(!_module8.existsSync(file));}else assert.equal(r.sha256,artHash058('sha256').update(_module8.readFileSync(file)).digest('hex'));}
  for(const [id,m] of Object.entries(_module16.MOVES).filter(([k])=>!VALLEY_IDS.includes(k))){for(const a of ['skill','heavy','ward'])assert.equal(map.get(`${id}-${a}`).name,m[a].name);assert.equal(map.get(`${id}-passive`).name,_module16.PASSIVES[id].name);}
  for(const [id,w] of Object.entries(_module7.WEAPON_SKILLS).filter(([k])=>k!=='facetTalon')){const r=map.get(`weapon-${id}`);assert.equal(r.name,w.name);assert.ok(r.source.endsWith('gear/'+id));}
  assert.match(map.get('quartz-skill').source,/horn$/);assert.match(map.get('stone-skill').source,/sprites\/stone$/);
 });
}

// V0.5.9: authored rooms, current collision, navigation and the minimap share one plan.
{
 const {test}=_module0,assert=_module1.default;
 const world=_module14;
 const {towerLayout} = await import('../src/game/towerLayout.ts');
 const {mapLayout} = await import('../src/components/minimapModel.ts');
 const {UPPER_TOWER_PUZZLES,discover,nearestExploration}=await import('../src/game/exploration.ts');
 const floors=world.TOWER_ZONES;
 const optionalRooms=[{x:-14,z:0},{x:15,z:-5},{x:-14,z:-8},{x:15,z:-6},{x:-14,z:2},...UPPER_TOWER_PUZZLES];
 const key=({x,z})=>`${x},${z}`;
 function paths(zone,start){
  const queue=[start],visited=new Map([[key(start),null]]),directions=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let i=0;i<queue.length;i++)for(const [dx,dz] of directions){
   const previous=queue[i],point={x:previous.x+dx*.5,z:previous.z+dz*.5};
   const tag=key(point);if(visited.has(tag))continue;
   const middle=world.movePlayer(previous,dx,dz,.05,5,zone);
   const actual=world.movePlayer(middle,dx,dz,.05,5,zone);
   if(key(actual)!==tag)continue;
   visited.set(tag,previous);queue.push(actual);
  }
  return visited;
 }
 function route(paths,target){
  assert.ok(paths.has(key(target)),`No path to ${key(target)}`);
  const steps=[];
  for(let step=target;step;step=paths.get(key(step)))steps.push(step);
  return steps.reverse();
 }
 test('Each expanded plan has side rooms, different geometry, and solid visible boundaries',()=>{
  const signatures=new Set();
  for(const zone of floors){
   const plan=towerLayout(zone);
   assert.ok(plan.rooms.filter(r=>r.role==='hall'||r.role==='boss').length>=2,zone);
   assert.ok(plan.rooms.some(r=>r.role==='alcove'));
   assert.ok(plan.limit>world.TOWER_LIMIT);
   assert.equal(mapLayout(zone).dungeon,plan);
   assert.equal(mapLayout(zone).limit,plan.limit);
   signatures.add(JSON.stringify(plan.rooms));
   for(const {a,b} of plan.walls)assert.equal(world.freePoint({x:(a.x+b.x)/2,z:(a.z+b.z)/2},zone),false);
  }
  assert.equal(signatures.size,floors.length);
  assert.ok(towerLayout('tower5').rooms.some(r=>r.role==='boss'));
  assert.ok(towerLayout('tower10').rooms.some(r=>r.role==='boss'));
  assert.deepEqual(world.encountersFor('tower10').map(e=>e.id),['aether']);
 });
 test('Upper tower runes reveal caches once, preserve old gates and reject claims without the rune',()=>{
  const {freshSnapshot,encodeSave,decodeSave}=_module2;
  let state=freshSnapshot();
  for(const plan of UPPER_TOWER_PUZZLES){
   assert.equal(nearest(plan).id,plan.rune);
   assert.equal(discover(state.bag,plan.cache,plan,plan.zone),state.bag);
   const rune=discover(state.bag,plan.rune,plan,plan.zone);
   assert.deepEqual(rune.items,state.bag.items);
   state={...state,bag:rune};assert.equal(nearest(plan).id,plan.cache);
   state={...state,bag:discover(rune,plan.cache,plan,plan.zone)};
   assert.equal(nearest(plan),null);
   assert.deepEqual(decodeSave(encodeSave(state)),state);
   const bad=structuredClone(state);bad.bag.exploration.treasures=bad.bag.exploration.treasures.filter(id=>id!==plan.rune);
   assert.throws(()=>decodeSave(encodeSave(bad)));
  }
  assert.equal(world.gateFor(world.TOWER_ASCENT,'tower10'),null);
  function nearest(plan){return nearestExploration(plan,plan.zone,state.bag);}
 });
 test('All old opponents, arrivals, stairs and new branches can be visited and exited with normal movement',()=>{
  for(const [index,zone] of floors.entries()){
   const start=index===0?world.TOWER_START:world.TOWER2_START;
   const outbound=paths(zone,start),back=paths(zone,world.TOWER_EXIT);
   const objectives=[...world.encountersFor(zone),world.TOWER_ASCENT,world.TOWER_EXIT,world.TOWER_RETURN,optionalRooms[index]];
   if(zone==='tower5')objectives.push({x:18,z:-6});
   for(const objective of objectives){
    assert.ok(outbound.has(key(objective)),`${zone} unreachable ${key(objective)}`);
    assert.ok(back.has(key(objective)),`${zone} no exit from ${key(objective)}`);
   }
   assert.equal(world.gateFor(start,zone),null);
   assert.equal(world.gateFor(world.TOWER_RETURN,zone),null);
  }
 });
 test('Smooth escorts negotiate optional room routes without crossing colliders',()=>{
  for(const [index,zone] of floors.entries()){
   const start=index===0?world.TOWER_START:world.TOWER2_START;
   const steps=route(paths(zone,start),optionalRooms[index]);
   for(const width of [1.2,4.1]){
    const distance=world.companionDistance(width);
    let hero=start,heading=world.DEFAULT_COMPANION_HEADING;
    let escort={point:world.companionTarget(hero,zone,heading,distance),velocity:{x:0,z:0},blockedSeconds:0};
    for(const point of steps){
     heading=world.companionHeading(heading,hero,point);
     for(let sub=0;sub<2;sub++){
      const next={x:(hero.x+point.x)/2,z:(hero.z+point.z)/2};
      escort=world.smoothCompanionStep(escort,sub===0?next:point,.05,zone,heading,distance);
      assert.ok(world.freePoint(escort.point,zone),zone);
     }
     hero=point;
    }
    for(let wait=0;wait<120;wait++)escort=world.smoothCompanionStep(escort,hero,.05,zone,heading,distance);
    assert.ok(Math.hypot(escort.point.x-hero.x,escort.point.z-hero.z)<distance+.6,zone);
   }
  }
 });
}

{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {ECHO_TRIALS,ECHO_ZONES,echoProgress,canVisitEcho}=await import('../src/game/echoTower.ts');
 const {claimTrialVictory,discover,visitRegion,VALLEY_TREASURES,ECHO_PUZZLES}=await import('../src/game/exploration.ts');
 const {mapGates}=await import('../src/components/minimapModel.ts');
 const travel=(p,zone,echo)=>world.travelDestination(p,zone,false,false,false,false,false,false,false,false,false,false,echo);
 test('Echo is independently unlocked by Ren and each guardian opens exactly one floor',()=>{
  const quests=['echoSurvey','echoWatch'],empty=echoProgress(quests),all=echoProgress(quests,ECHO_TRIALS.map(t=>t.id));
  assert.equal(travel(world.ECHO_GATE,'valley',echoProgress(['echoSurvey'])),null);
  assert.deepEqual(travel(world.ECHO_GATE,'valley',empty),{zone:'echo1',position:world.TOWER2_START});
  assert.deepEqual(travel(world.TOWER_EXIT,'echo1',empty),{zone:'valley',position:world.ECHO_RETURN});
  assert.equal(world.gateFor(world.ECHO_RETURN,'valley'),null);
  assert.equal(world.clearedTowerFloors(ECHO_TRIALS.map(t=>t.id)),0);
  for(const [i,trial] of ECHO_TRIALS.entries()){
   const before=echoProgress(quests,ECHO_TRIALS.slice(0,i).map(t=>t.id));
   const after=echoProgress(quests,ECHO_TRIALS.slice(0,i+1).map(t=>t.id));
   assert.equal(before.cleared,i);
   assert.ok(canVisitEcho(trial.zone,before));
   assert.equal(world.encountersFor(trial.zone).length,i===ECHO_TRIALS.length-1?0:2);
   assert.equal(travel(world.TOWER_ASCENT,trial.zone,before),null);
   assert.equal(travel(world.TOWER_ASCENT,trial.zone,after)?.zone,ECHO_TRIALS[i+1]?.zone);
   assert.equal(mapGates(trial.zone).some(g=>g.id==='ascent'),i+1<ECHO_TRIALS.length);
   assert.ok(world.freePoint(trial,trial.zone));
   if(i>0)assert.equal(travel(world.TOWER_EXIT,trial.zone,all)?.zone,ECHO_TRIALS[i-1].zone);
  }
  assert.equal(ECHO_ZONES.length,10);
  assert.equal(world.towerFastDestination('echo1',world.TOWER2_START,2,[],[],false,empty),null);
  assert.equal(world.towerFastDestination('echo1',world.TOWER2_START,2,[],[],false,all)?.zone,'echo2');
  assert.equal(world.towerFastDestination('tower',world.TOWER2_START,2,[],[],false,all),null);
 });
 test('Echo active combat, one-time rewards and invalid progression reconcile through real save decode',async()=>{
  const {encodeSave,decodeSave,freshSnapshot}=_module2;
  const {act,claimVictory,createBattle,withTowerTrial}=_module6;
  const s=freshSnapshot();s.zone='valley';s.position=world.ECHO_GATE;
  const reeds=_module4.VALLEY_RESOURCES.filter(n=>n.kind==='echoReed');
  for(const n of reeds)s.bag=_module4.gatherRenewable(s.bag,n.id,n,'valley',1);
  const seal=VALLEY_TREASURES.find(t=>t.id==='echo-survey-seal');s.bag=discover(s.bag,seal.id,seal,'valley');
  for(const id of ['veilram','glintnewt']){
   const b=finishFixture({...createBattle(id,s.progress),enemyHp:1,captureRoll:1,lootRoll:1},'attack');
   s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);
  }
  for(const id of ['echoSurvey','echoWatch']){
   s.bag=_module5.acceptQuest(s.bag,id,true,'city2');
   s.bag=_module5.claimQuest(s.bag,s.progress,id,true,'city2');
  }
  assert.ok(echoProgress(s.bag.quests?.claimed).open);
  const trial=ECHO_TRIALS[0];s.zone=trial.zone;s.position={x:trial.x,z:trial.z};s.bag=visitRegion(s.bag,s.zone);
  s.battle=withTowerTrial(createBattle(trial.enemy,s.progress),trial);
  assert.equal(decodeSave(encodeSave(s)).battle.enemy.trial,trial.id);
  assert.throws(()=>decodeSave(encodeSave({...s,zone:'echo2',battle:null})));
  assert.equal(claimTrialVictory(s.bag,{...s.battle,enemy:{...s.battle.enemy,trial:ECHO_TRIALS[1].id,id:ECHO_TRIALS[1].enemy},status:'victory'}),s.bag);
  const won=finishFixture({...s.battle,enemyHp:1},'attack');assert.equal(won.status,'victory');
  s.bag=claimTrialVictory(s.bag,won);s.battle=null;
  assert.equal(claimTrialVictory(s.bag,won),s.bag);
  assert.equal(decodeSave(encodeSave(s)).bag.exploration.treasures.at(-1),trial.id);
  const oldHunt=createBattle('veilram',s.progress);
  const wild=world.encountersFor('echo1').find(e=>e.id==='veilram');
  s.position={x:wild.x,z:wild.z};s.battle=oldHunt;
  assert.equal(decodeSave(encodeSave(s)).battle.enemy.trial,undefined);
  const ordinaryWin=finishFixture({...oldHunt,enemyHp:1},'attack');
  s.bag=_module10.grantHuntLoot(s.bag,s.progress,ordinaryWin);
  s.progress=claimVictory(s.progress,ordinaryWin);s.battle=null;
  s.respawns=_module11.scheduleRespawn({},'veilram',oldHunt.enemy.rarity,1000,'echo1');
  assert.deepEqual(decodeSave(encodeSave(s)),s);
  assert.throws(()=>decodeSave(encodeSave({...s,respawns:{'echo2:veilram':s.respawns['echo1:veilram']}})));
  assert.equal(echoProgress(s.bag.quests.claimed,s.bag.exploration.treasures).cleared,1);
  for(const former of ECHO_TRIALS.slice(1,4)){
   const active=withTowerTrial(createBattle(former.enemy,s.progress),former);
   s.bag=claimTrialVictory(s.bag,{...active,enemyHp:0,status:'victory'});
  }
  const cordis=ECHO_TRIALS[4];
  s.zone=cordis.zone;s.position={x:0,z:-5};
  s.battle=withTowerTrial(createBattle(cordis.enemy,s.progress),cordis);
  const relocated=decodeSave(encodeSave(s));
  assert.deepEqual(relocated.position,{x:cordis.x,z:cordis.z});
  assert.equal(relocated.battle.enemy.trial,cordis.id);
  for(const former of ECHO_TRIALS.slice(4,9)){
   const active=withTowerTrial(createBattle(former.enemy,s.progress),former);
   s.bag=claimTrialVictory(s.bag,{...active,enemyHp:0,status:'victory'});
  }
  s.zone='echo10';s.position={x:5,z:2};
  const retiredHunt=createBattle('faultmole',s.progress);
  const formerVictory=finishFixture({...retiredHunt,enemyHp:1},'attack');
  s.bag=_module10.grantHuntLoot(s.bag,s.progress,formerVictory);
  s.progress=claimVictory(s.progress,formerVictory);
  s.respawns=_module11.scheduleRespawn(s.respawns,'faultmole',retiredHunt.enemy.rarity,1000,'echo10');
  const previousTimers={...s.respawns};
  delete previousTimers['echo10:faultmole'];
  const old=decodeSave(encodeSave({...s,battle:retiredHunt}));
  assert.deepEqual(old,{...s,battle:null,respawns:previousTimers});
  assert.equal(decodeSave(encodeSave({...s,battle:formerVictory})).battle.status,'victory');
  const final=ECHO_TRIALS.at(-1),finalFight=withTowerTrial(createBattle(final.enemy,s.progress),final);
  assert.equal(decodeSave(encodeSave({...s,battle:finalFight})).battle.enemy.trial,'echo-noctyl');
  const now=1700000000000;
  const {noctylRespawnRemaining,scheduleNoctylRespawn}=_module11;
  assert.throws(()=>decodeSave(encodeSave({...s,battle:null,respawns:scheduleNoctylRespawn({},now)})));
  const win=finishFixture({...finalFight,enemyHp:1},'attack');
  assert.equal(_module10.huntReward(s.progress,win,s.bag).gold,final.gold);
  s.bag=claimTrialVictory(s.bag,win);s.progress=settleVictory(s.progress,win);
  s.respawns=scheduleNoctylRespawn(previousTimers,now);s.battle=null;
  const reloaded=decodeSave(encodeSave(s));
  assert.deepEqual(reloaded,s);
  const target=(clock,respawns=reloaded.respawns)=>_module18.selectInteraction(final,'echo10',[],[],false,true,reloaded.bag,respawns,clock);
  assert.equal(noctylRespawnRemaining(reloaded.respawns,now),180);
  assert.equal(target(now+179999),null);
  assert.equal(target(now+180000)?.node.id,final.id);
  assert.equal(target(now,{}).node.id,final.id);
  assert.equal(decodeSave(encodeSave({...s,battle:finalFight})).battle.enemy.trial,final.id);
  assert.equal(_module10.huntReward(s.progress,win,s.bag).gold,0);
  assert.equal(claimTrialVictory(s.bag,win),s.bag);
  const freshTimer=scheduleNoctylRespawn(s.respawns,now+180000);
  assert.equal(noctylRespawnRemaining(freshTimer,now+180000),180);
  assert.throws(()=>decodeSave(encodeSave({...s,battle:createBattle('gale',s.progress)})));
  // Earn the remaining guild ranks from actual collection, crafting and victory records.
  for(const [zone,nodes] of [['clearing',_module4.RESOURCES],['forest',_module4.FOREST_RESOURCES]])for(const node of nodes)s.bag=_module4.gatherRenewable(s.bag,node.id,node,zone,500000);
  for(const id of Object.keys(_module6.BEASTS).filter(id=>id!=='aqua'&&!s.progress.defeated.includes(id))){let battle={...createBattle(id,s.progress),enemyHp:1,captureRoll:1,lootRoll:0};for(let turn=0;turn<5&&battle.status==='active';turn++)battle=finishFixture({...battle,enemyHp:1});assert.equal(battle.status,'victory',id);s.bag=_module10.grantHuntLoot(s.bag,s.progress,battle);s.progress=claimVictory(s.progress,battle);}
  for(const id of ['claws','armor','crystal','charm']){s.bag=_module7.craft(s.bag,id,_module7.FORGE);assert.ok(s.bag.crafted.includes(id));}
  for(const id of _module5.QUEST_IDS.filter(id=>!['echoChorus','echoSilence',..._module5.CHAPTER_III].includes(id)&&!s.bag.quests.claimed.includes(id))){const guild=_module5.guildAllows(id,'city')?'city':'city2';s.bag=_module5.acceptQuest(s.bag,id,true,guild);s.bag=_module5.claimQuest(s.bag,s.progress,id,true,guild);assert.ok(s.bag.quests.claimed.includes(id),id);}
  for(const id of ['echoChorus','echoSilence']){s.bag=_module5.acceptQuest(s.bag,id,true,'city2');s.bag=_module5.claimQuest(s.bag,s.progress,id,true,'city2');assert.ok(s.bag.quests.claimed.includes(id));}
  const q=_module5,g=_module7;
  assert.equal(q.questStatus('echoArchive',s.bag,s.progress),'available');assert.equal(q.questStatus('valleyPatrol',s.bag,s.progress),'locked');
  for(const id of q.CHAPTER_III){
   s.bag=q.acceptQuest(s.bag,id,true,'city2');
   if(id==='echoArchive')for(const e of ECHO_PUZZLES){s.bag=discover(s.bag,e.rune,e,e.zone);s.bag=discover(s.bag,e.cache,e,e.zone);}
   if(id==='valleyPatrol')for(let i=0;i<6;i++){const b=finishFixture({...createBattle('faultmole',s.progress),enemyHp:1,captureRoll:1,lootRoll:0});assert.equal(b.status,'victory');s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}
   if(id==='resonanceForge')for(const gear of ['chorusSeal','resonanceHeart']){s.bag=g.craft(s.bag,gear,g.FORGE);assert.ok(s.bag.crafted.includes(gear));}
   if(id==='groveSurvey'||id==='ridgeSurvey'){const z=id==='groveSurvey'?'grove':'ridge';const {WAYPOINTS,FRONTIER_TREASURES}=exploration43;for(const n of [...WAYPOINTS,...FRONTIER_TREASURES].filter(n=>n.zone===z))s.bag=discover(s.bag,n.id,n,n.zone);}
   if(id==='starCrown'){const {STAR_TRIALS}=await import('../src/game/starTower.ts');for(const t of STAR_TRIALS){const active=withTowerTrial(createBattle(t.enemy,s.progress),t);const snap={...s,zone:t.zone,position:{x:t.x,z:t.z},battle:active};assert.equal(decodeSave(encodeSave(snap)).battle.enemy.trial,t.id);const won={...active,enemyHp:0,status:'victory'};s.bag=claimTrialVictory(s.bag,won);s.progress=settleVictory(s.progress,won);}}
   if(id==='frontierPatrol')for(const enemy of ['amberlynx','stargolem'])for(let i=0;i<3;i++){const b=finishFixture({...createBattle(enemy,s.progress),enemyHp:1,captureRoll:1,lootRoll:0});assert.equal(b.status,'victory');s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}
   if(id==='frontierMastery')for(const enemy of ['sunjackal','reedserpent','mossstag','stormlynx','frostgolem','ashowl','runelynx','auroraowl']){const b=finishFixture({...createBattle(enemy,s.progress),enemyHp:1,captureRoll:1,lootRoll:0});s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=claimVictory(s.progress,b);}
   if(id==='starRematch'){const t=(await import('../src/game/starTower.ts')).STAR_TRIALS.at(-1),b={...withTowerTrial(createBattle(t.enemy,s.progress),t),status:'victory',enemyHp:0};for(let i=0;i<3;i++)s.bag=exploration43.grantStarRepeat(s.bag,b,{},now+i*180000);}
   assert.equal(q.questStatus(id,s.bag,s.progress),'ready',id);s.bag=q.claimQuest(s.bag,s.progress,id,true,'city2');assert.equal(q.questStatus(id,s.bag,s.progress),'claimed');
  }
  assert.deepEqual(decodeSave(encodeSave(s)),s);
  // Preview 7: persist a defeated star boss and restore a repeat encounter.
  const star=(await import('../src/game/starTower.ts')).STAR_TRIALS.at(-1);
  const fight=withTowerTrial(createBattle(star.enemy,s.progress),star);
  const starWin={...fight,status:'victory',enemyHp:0};
  const starTimers=_module11.victoryRespawns(s.respawns??{},starWin,'star10',now);
  const starSave={...s,zone:'star10',position:{x:star.x,z:star.z},battle:null,respawns:starTimers};
  assert.deepEqual(decodeSave(encodeSave(starSave)),starSave);
  assert.equal(decodeSave(encodeSave({...starSave,battle:fight})).battle.enemy.trial,star.id);
  assert.equal(_module10.grantHuntLoot(s.bag,s.progress,starWin),s.bag);
  for(const z of ['grove','ridge']){
   const start=world.FRONTIER_START;const snap={...s,zone:z,position:start,battle:null};
   assert.deepEqual(decodeSave(encodeSave(snap)),snap);
   const enemy=world.encountersFor(z)[0];const active={...snap,battle:createBattle(enemy.id,s.progress),position:{x:enemy.x,z:enemy.z}};
   assert.equal(decodeSave(encodeSave(active)).battle.enemy.id,enemy.id);
   const res=_module4.resourcesFor(z)[0];snap.bag=_module4.gatherRenewable(snap.bag,res.id,res,z,1700000000000);assert.deepEqual(decodeSave(encodeSave(snap)),snap);
   snap.respawns=_module11.scheduleRespawn(snap.respawns??{},enemy.id,_module6.BEASTS[enemy.id].rarity,1700000000000,z);
   assert.deepEqual(decodeSave(encodeSave(snap)),snap);
  }
 });
}

{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {ECHO_TRIALS}=await import('../src/game/echoTower.ts');
 const {ECHO_PUZZLES,discover,nearestExploration}=await import('../src/game/exploration.ts');
 test('Echo side runes reveal one cache each after the matching floor is opened',()=>{
  const all=ECHO_TRIALS.map(t=>t.id),quests={accepted:[],claimed:['echoSurvey','echoWatch']};
  for(const puzzle of ECHO_PUZZLES){
   const empty=_module4.emptyBag(),bag={...empty,quests,exploration:{visited:['echo'],waypoints:[],treasures:all}};
   assert.ok(world.freePoint(puzzle,puzzle.zone));
   assert.equal(nearestExploration(puzzle,puzzle.zone,bag).id,puzzle.rune);
   assert.equal(discover(bag,puzzle.cache,puzzle,puzzle.zone),bag);
   const locked={...bag,exploration:{...bag.exploration,treasures:[]}};
   assert.equal(discover(locked,puzzle.rune,puzzle,puzzle.zone),locked);
   const revealed=discover(bag,puzzle.rune,puzzle,puzzle.zone);
   assert.deepEqual(revealed.items,bag.items);
   assert.equal(nearestExploration(puzzle,puzzle.zone,revealed).id,puzzle.cache);
   const claimed=discover(revealed,puzzle.cache,puzzle,puzzle.zone);
   assert.deepEqual(claimed.items,puzzle.items);
   assert.equal(discover(claimed,puzzle.cache,puzzle,puzzle.zone),claimed);
  }
 });
 test('Cordis reads shield and energy, and its first half-health hit drains actual energy only once',()=>{
  const {act,createBattle,freshTactics,plannedEnemyAction,withTowerTrial}=_module6;
  const t=ECHO_TRIALS.find(t=>t.id==='echo-cordis');
  const base=withTowerTrial(createBattle(t.enemy,3000,['stone','glintnewt']),t),tactics=freshTactics(base);
  assert.equal(plannedEnemyAction({...base,tactics}),'skill');
  assert.equal(plannedEnemyAction({...base,tactics:{...tactics,enemyEnergy:3,allies:{...tactics.allies,stone:{...tactics.allies.stone,shield:40}}}}),'heavy');
  assert.equal(plannedEnemyAction({...base,enemyHp:Math.floor(t.hp/2),tactics}),'ward');
  const phases=[];
  const struck=act({...base,enemyHp:Math.floor(t.hp/2),tactics:{...tactics,enemyCd:{ward:1}}},'attack',phase=>phases.push(phase));
  const first=phases.find(phase=>phase.passives.some(name=>name.includes('Ответ хора')));
  assert.ok(first&&first.enemyCombat.used&&first.enemyShieldDelta>0);
  assert.equal(first.allyEnergy,2);
  const next=[];
  act(struck,'attack',phase=>next.push(phase));
  assert.ok(!next.some(phase=>phase.passives.some(name=>name.includes('Ответ хора'))));
 });
}

{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {ECHO_TRIALS}=await import('../src/game/echoTower.ts');
 const {beastMoveFx}=await import('../src/components/beastBattleFx.ts');
 test('Both ten-floor towers have distinct guardians, and Noctyl changes behavior once',()=>{
  const {act,beastMoves,createBattle,freshTactics,plannedEnemyAction,withTowerTrial}=_module6;
  assert.equal(world.TOWER_ZONES.length,10);
  assert.equal(ECHO_TRIALS.length,10);
  assert.equal(new Set(ECHO_TRIALS.map(t=>t.id)).size,10);
  const trial=ECHO_TRIALS.at(-1);
  assert.equal(trial.id,'echo-noctyl');
  const base=withTowerTrial(createBattle(trial.enemy,3000,['stone','chimeowl']),trial);
  const tactics=freshTactics(base);
  assert.equal(plannedEnemyAction({...base,tactics}),'skill');
  assert.equal(beastMoves(base.enemy).skill.effect,'freeze');
  assert.equal(beastMoves(base.enemy).heavy.drain,2);
  assert.equal(beastMoveFx(base.enemy.id,'heavy',trial.id).motif,'void');
  assert.equal(beastMoveFx(base.enemy.id,'ward',trial.id).delivery,'aura');
  const phases=[];
  const started={...base,enemyHp:Math.floor(trial.hp/2),tactics:{...tactics,enemyEnergy:2,enemy:{...tactics.enemy,freeze:1,freezeLock:2}}};
  const changed=act(started,'attack',phase=>phases.push(phase));
  const phase=phases.find(p=>p.passives.some(name=>name.includes('Переворот партитуры')));
  assert.ok(phase?.enemyCombat.used);
  assert.equal(phase.enemyEnergy,3);
  assert.equal(phase.allyCombat.vulnerable,1);
  assert.ok(phase.enemyDelta> -40);
  const again=[];
  act(changed,'attack',phase=>again.push(phase));
  assert.ok(!again.some(p=>p.passives.some(name=>name.includes('Переворот партитуры'))));
  assert.equal(plannedEnemyAction({...base,enemyHp:Math.floor(trial.hp*.4),tactics:{...tactics,enemy:{...tactics.enemy,used:true}}}),'ward');
  assert.equal(world.gateFor(world.TOWER_ASCENT,'echo10'),null);
  const valleyIds=new Set(world.VALLEY_ENCOUNTERS.map(e=>e.id));
  for(const resident of ECHO_TRIALS.slice(0,-1).flatMap(t=>world.encountersFor(t.zone)))assert.ok(valleyIds.has(resident.id));
  assert.deepEqual(world.encountersFor('echo10'),[]);
  assert.deepEqual(ECHO_TRIALS.filter(t=>t.zone==='echo10').map(t=>t.id),['echo-noctyl']);
  assert.deepEqual(world.encountersFor('tower10').map(e=>e.id),['aether']);
 });
}

{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {ECHO_TRIALS}=await import('../src/game/echoTower.ts');
 const {ECHO_PUZZLES}=await import('../src/game/exploration.ts');
 const {towerTrial}=await import('../src/game/towerTrials.ts');
 test('All 20 tower floors can be walked from their arrival point to gates and optional rooms',()=>{
  for(const zone of [...world.TOWER_ZONES,...ECHO_TRIALS.map(t=>t.zone)]){
   const seen=new Set(['0:18']),queue=[[0,18]];
   for(let index=0;index<queue.length;index++){
    const [x,z]=queue[index],current={x:x/2,z:z/2};
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const key=`${x+dx}:${z+dz}`;
     if(seen.has(key))continue;
     const mid=world.movePlayer(current,dx,dz,.05,5,zone);
     const next=world.movePlayer(mid,dx,dz,.05,5,zone);
     if(next.x===(x+dx)/2&&next.z===(z+dz)/2){seen.add(key);queue.push([x+dx,z+dz]);}
    }
   }
   const required=[world.TOWER_EXIT,world.TOWER_RETURN,...world.encountersFor(zone),...ECHO_TRIALS.filter(t=>t.zone===zone),...ECHO_PUZZLES.filter(t=>t.zone===zone)];
   if(world.floorNumber(zone)<10)required.push(world.TOWER_ASCENT);
   for(const goal of required)assert.ok(seen.has(`${goal.x*2}:${goal.z*2}`),`${zone} cannot reach ${goal.x},${goal.z}`);
  }
 });
 test('Reactive weaken survives the turn that triggered it and expires on the next attack',()=>{
  const {act,createBattle,freshTactics,withTowerTrial}= _module6;
  const thorn=towerTrial('thornwarden');
  const mole=createBattle('faultmole',2000,'stone');
  const stage=withTowerTrial(createBattle(thorn.enemy,2000,'stone'),thorn);
  for(const fixture of [
   {...mole,tactics:{...freshTactics(mole),enemyEnergy:0,enemy:{...freshTactics(mole).enemy,counter:45,counterRounds:1}}},
   {...stage,enemyHp:Math.floor(stage.enemy.hp*.45),tactics:{...freshTactics(stage),enemyEnergy:0}},
  ]){
   const phases=[];
   const hit=act(fixture,'attack',phase=>phases.push(phase));
   const trigger=phases.find(p=>p.side==='ally');
   assert.ok(trigger.enemyCombat.used);
   assert.equal(trigger.allyCombat.weak,1);
   assert.equal(hit.tactics.allies.stone.weak,1);
   const follow=[];
   act(hit,'attack',phase=>follow.push(phase));
   assert.equal(follow.find(p=>p.side==='ally').allyCombat.weak,0);
  }
 });
}

{
 const {test}=_module0,assert=_module1.default,world=_module14;
 const {ECHO_ZONES}=await import('../src/game/echoTower.ts');
 const {towerLayout}=await import('../src/game/towerLayout.ts');
 const {behaviorStep}=await import('../src/game/behavior.ts');
 test('Echo uses the first tower plans and collisions with its own floor materials',()=>{
  for(const [i,zone] of ECHO_ZONES.entries()){
   const echo=towerLayout(zone),first=towerLayout(world.TOWER_ZONES[i]);
   assert.deepEqual(echo.rooms,first.rooms);
   assert.deepEqual(echo.walls,first.walls);
   assert.deepEqual(echo.arches,first.arches);
   const passages=echo.rooms.filter(room=>room.role==='passage');
   assert.equal(echo.arches.length,passages.length);
   for(const [index,arch] of echo.arches.entries()){
    const passage=passages[index];
    assert.equal(arch.axis,passage.axis);
    assert.ok(arch.x>passage.left&&arch.x<passage.right&&arch.z>passage.north&&arch.z<passage.south);
    const across=arch.axis==='x'?'z':'x';
    for(const direction of [-1,1]){
     const edge=arch[across]+direction*arch.span/2;
     assert.ok(echo.walls.some(({a,b})=>
      Math.abs(a[across]-edge)<1e-8&&Math.abs(b[across]-edge)<1e-8&&arch[arch.axis]>a[arch.axis]&&arch[arch.axis]<b[arch.axis]));
    }
   }
   assert.deepEqual(world.obstaclesFor(zone),world.obstaclesFor(world.TOWER_ZONES[i]));
   assert.notEqual(echo.floor,first.floor);
  }
  assert.ok(world.freePoint(world.ECHO_GATE,'valley'));
  assert.ok(world.freePoint(world.ECHO_RETURN,'valley'));
  assert.equal(world.freePoint(world.ECHO_TOWER_CENTER,'valley'),false);
 });
 test('Echo beasts patrol and respawn with standard rarities and separate floor clocks',()=>{
  const {startPatrol,isSpawned,respawnRemaining,respawnSeconds,scheduleRespawn}=_module11;
  let seed=942;
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(const zone of ECHO_ZONES)for(const e of world.encountersFor(zone)){
   let state=startPatrol(e),walked=false;
   for(let frame=0;frame<260;frame++){
    state=behaviorStep(state,e,zone,{x:0,z:30},.05,rng);
    assert.ok(world.freePoint(state.point,zone));
    if(Math.hypot(state.point.x-e.x,state.point.z-e.z)>.30)walked=true;
   }
   assert.ok(walked,`${e.id} standing still in ${zone}`);
  }
  const id='chimeowl',rarity=_module6.ENEMIES[id].rarity,now=1700000000000;
  const valley=scheduleRespawn({},id,rarity,now-2000),local=scheduleRespawn(valley,id,rarity,now,'echo3'),end=now+respawnSeconds(rarity)*1000;
  assert.equal(respawnRemaining(local,id,now,'echo3'),respawnSeconds(rarity));
  assert.equal(isSpawned(local,id,end-1,'echo3'),false);
  assert.equal(isSpawned(local,id,end,'echo3'),true);
  assert.equal(isSpawned(local,id,now,'echo5'),true);
  assert.equal(local[id],valley[id]);
  assert.equal(isSpawned(local,id,end-2000,'valley'),true);
 });
}

// V0.6.9: live final boss remains a trial; patrol and interaction use the same point.
{
 const {test}=_module0,assert=_module1.default;
 const {ECHO_TRIALS,NOCTYL_TRIAL_ID}=await import('../src/game/echoTower.ts');
 const {startPatrol,patrolStep,scheduleNoctylRespawn}=await import('../src/game/hunting.ts');
 const {selectInteraction}=await import('../src/game/interaction.ts');
 const {emptyBag}=await import('../src/game/inventory.ts');
 const {freePoint,encountersFor}=await import('../src/game/world.ts');
 const trial=ECHO_TRIALS.at(-1),now=1700000000000;
 test('V0.6.9 Noctyl patrol stays in walkable hall and moves off the altar',()=>{
  let p=startPatrol(trial),seed=123,max=0;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<2400;i++){const old=p.point;p=patrolStep(p,trial,'echo10',.05,rng);assert.ok(freePoint(p.point,'echo10'));assert.ok(Math.hypot(p.point.x-old.x,p.point.z-old.z)<=.043);max=Math.max(max,Math.hypot(p.point.x-trial.x,p.point.z-trial.z));}
  assert.ok(max>2);assert.equal(encountersFor('echo10').length,0);
 });
 test('V0.6.9 E uses actual Noctyl position and respects the persisted cooldown',()=>{
  const point={x:trial.x+2.35,z:trial.z},live=[{...point,id:trial.enemy,trial:NOCTYL_TRIAL_ID,name:trial.name,color:'#d9c1ff',level:trial.level}];
  const target=(p,timers={},clock=now)=>selectInteraction(p,'echo10',live,[],false,true,emptyBag(),timers,clock);
  assert.ok(freePoint(point,'echo10'));assert.equal(target(point)?.node.id,NOCTYL_TRIAL_ID);assert.equal(target(trial),null);
  const timers=scheduleNoctylRespawn({},now);assert.equal(target(point,timers,now+179999),null);assert.equal(target(point,timers,now+180000)?.node.id,NOCTYL_TRIAL_ID);
 });
 test('V0.6.9 World and map use the trial sprite and right-side hunt tracker',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8');
  assert.match(read('src/components/World.tsx'),/import noctylArt from '\.\.\/assets\/trials\/noctyl\.webp'/);
  assert.match(read('src/components/World.tsx'),/updatePatrolActor\(data,model\.n,model\.group\.visible,pauseRef\.current,p=>patrolStep\(p,model\.n,zone,dt,rand\)\)/);
  assert.match(read('src/components/LocalMapView.tsx'),/live\.find\(e=>e\.trial===NOCTYL_TRIAL_ID\)/);
  assert.match(read('src/App.tsx'),/Охота · \{noctylWait\?0:1\}\/1 босс/);
 });
}

// V0.7.0: formatter guards preserve the actual emitted program.
{
 const {formatTypeScript,runtimeFingerprint}=await import('../scripts/quality.mjs');
 test('Core formatter is idempotent and preserves runtime syntax and literal contents',()=>{
  const input="// keep the contract\nexport function f(x:number){if(x<1)return `  ${x}  `;return /a b/.test('a b')?'yes':'no';}\n";
  const formatted=formatTypeScript('sample.ts',input);
  assert.notEqual(formatted,input);
  assert.equal(formatTypeScript('sample.ts',formatted),formatted);
  assert.equal(runtimeFingerprint('sample.ts',input),runtimeFingerprint('sample.ts',formatted));
  assert.ok(formatted.includes('// keep the contract'));
 });
 test('Runtime fingerprint detects changed values and changed control flow',()=>{
  const signature=source=>runtimeFingerprint('sample.ts',source);
  assert.notEqual(signature("export const s='a b'"),signature("export const s='ab'"));
  assert.notEqual(signature('export const f=(n:number)=>n+1'),signature('export const f=(n:number)=>n+2'));
  assert.notEqual(signature('export function f(){return\n1}'),signature('export function f(){return 1}'));
 });
}

// V0.7.1: domain contracts for session persistence and action resolution.
{
 const {snapshotAt,createAutosaveSession}=await import('../src/game/autosave.ts');
 const {SAVE_READ_KEYS,readSaveSlot}=await import('../src/game/saveKeys.ts');
 const {resolveBattleAction}=await import('../src/game/battleAction.ts');
 const {freshSnapshot,decodeSave,encodeSave,loadSave,writeSave,SAVE_KEY}= _module2;
 const {createBattle,act,switchBeast,ENEMIES}= _module6;
 test('Shared save slot order respects the current record even if it is invalid',()=>{
  const old=encodeSave(freshSnapshot()),calls=[];
  const storage={getItem:key=>{calls.push(key);return key===SAVE_KEY?'bad':old;}};
  assert.equal(readSaveSlot(storage),'bad');assert.deepEqual(calls,[SAVE_KEY]);
  assert.equal(loadSave(storage).status,'invalid');
  for(const key of SAVE_READ_KEYS){const seen=[];const port={getItem:k=>{seen.push(k);return k===key?old:null;}};assert.equal(readSaveSlot(port),old);assert.deepEqual(seen,SAVE_READ_KEYS.slice(0,SAVE_READ_KEYS.indexOf(key)+1));}
 });
 test('Snapshot construction copies live position and preserves pending battle and timers',()=>{
  const s=freshSnapshot('clearing');const won=finishFixture({...createBattle('moss',s.progress),enemyHp:1,captureRoll:.9},'attack');s.progress=_module6.claimVictory(s.progress,won);s.bag=_module10.grantHuntLoot(s.bag,{..._module6.initialProgress},won);s.cleared=['moss'];s.battle=createBattle('ember',s.progress);s.respawns={moss:123456};
  const point={...s.position};const snapshot=snapshotAt(s,point);
  assert.deepEqual(snapshot,s);point.x+=9;assert.deepEqual(snapshot.position,s.position);
  assert.deepEqual(decodeSave(encodeSave(snapshot)),snapshot);
 });
 test('Autosave movement threshold, forced flush and retry after failed write',()=>{
  const state=freshSnapshot(),point={...state.position},writes=[],statuses=[];let ok=true;
  const flush=createAutosaveSession({snapshot:()=>snapshotAt(state,point),replacing:()=>false,write:s=>{writes.push(s);return ok;},status:s=>statuses.push(s)});
  flush(true);flush();point.x+=.01;flush();assert.equal(writes.length,1);
  point.x+=.02;ok=false;flush();assert.equal(statuses.at(-1),'unavailable');
  ok=true;flush();assert.equal(statuses.at(-1),'saved');assert.equal(writes.length,3);flush();assert.equal(writes.length,3);
  flush(true);assert.equal(writes.length,4);assert.deepEqual(writes.at(-1).position,point);
 });
 test('Autosave never reads or overwrites the imported record while replacement is locked',()=>{
  let replacing=false,reads=0,writes=0;const state=freshSnapshot();
  const flush=createAutosaveSession({snapshot:()=>{reads++;return snapshotAt(state,state.position);},replacing:()=>replacing,write:()=>{writes++;return true;},status:()=>{}});
  flush(true);replacing=true;flush();flush(true);assert.equal(reads,1);assert.equal(writes,1);
  replacing=false;flush(true);assert.equal(reads,2);assert.equal(writes,2);
 });
 test('Battle action dispatcher preserves engine result and phase order for every enemy',()=>{
  for(const enemy of Object.keys(ENEMIES)){
   const battle=createBattle(enemy,0,['aqua','moss']);
   for(const action of ['attack','guard','skill','heavy','ward','weapon',{switchTo:'moss'},{switchTo:'aqua'}]){
    const expectedPhases=[];const expected=typeof action==='string'?act(battle,action,p=>expectedPhases.push(p)):switchBeast(battle,action.switchTo,p=>expectedPhases.push(p));
    const actual=resolveBattleAction(battle,action);assert.deepEqual(actual,{next:expected,phases:expectedPhases});
    if(expected===battle)assert.equal(actual.next,battle);
   }
  }
 });
 test('Invalid new save cannot create migration backups or overwrite prior bytes',()=>{
  const s=freshSnapshot(),raw=JSON.stringify({schema:19,...s}),data=new Map([[SAVE_KEY,raw]]);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  assert.equal(writeSave(storage,{...s,team:[]}),false);assert.deepEqual([...data],[[SAVE_KEY,raw]]);
 });
}

// V0.7.2: shared tower topology, independent progress and actor lifecycle.
{
 const world=_module14;
 const {ECHO_TRIALS,echoProgress}=await import('../src/game/echoTower.ts');
 const {contiguousClears,canVisitFloor,clearedDestination}=await import('../src/game/towerRules.ts');
 const {victoryRespawns,updatePatrolActor,startPatrol,respawnSeconds}=await import('../src/game/hunting.ts');
 const {createBattle,withTowerTrial}= _module6;
 test('Tower registry contains three separate ten-floor routes and no cross-tower portals',()=>{
  assert.equal(world.TOWERS.length,3);
  assert.equal(new Set(world.TOWERS.flatMap(t=>t.floors)).size,30);
  for(const tower of world.TOWERS){assert.equal(tower.floors.length,10);for(const [i,z] of tower.floors.entries()){
   assert.equal(world.towerDefinition(z),tower);assert.equal(world.floorNumber(z),i+1);
   assert.equal(world.gateFor(world.TOWER_EXIT,z),tower.floors[i-1]??tower.outside);
   assert.equal(world.gateFor(world.TOWER_ASCENT,z),tower.floors[i+1]??null);
  }}
 });
 test('Shared progress counts only contiguous completions with independent tower criteria',()=>{
  assert.equal(contiguousClears([1,2,3],f=>f!==2),1);
  for(let n=0;n<=10;n++){
   const first=world.TOWERS[0],echoTower=world.TOWERS[1];
   const defeated=first.floors.slice(0,n).flatMap(z=>world.encountersFor(z).map(e=>e.id));
   const echo=echoProgress(['echoSurvey','echoWatch'],ECHO_TRIALS.slice(0,10-n).map(t=>t.id));
   assert.equal(world.towerClearedCount(first,defeated,echo),n);assert.equal(world.towerClearedCount(echoTower,defeated,echo),10-n);
   for(let f=1;f<=10;f++){assert.equal(canVisitFloor(f,10,true,n),f<=n+1);assert.equal(canVisitFloor(f,10,false,n),false);assert.equal(clearedDestination(first.floors,'clearing',f,n,true),f<=n?first.floors[f-1]:null);}
  }
 });
 test('Shared patrol lifecycle pauses, hides and resets actors exactly once on respawn',()=>{
  const home={x:3,z:4},actor={alive:true,patrol:startPatrol(home)};let calls=0;
  const step=p=>{calls++;return {...p,point:{x:p.point.x+1,z:p.point.z}};};
  updatePatrolActor(actor,home,true,false,step);assert.equal(actor.patrol.point.x,4);
  updatePatrolActor(actor,home,false,false,step);assert.equal(actor.alive,false);assert.equal(calls,1);
  updatePatrolActor(actor,home,true,true,step);assert.equal(actor.alive,true);assert.deepEqual(actor.patrol,startPatrol(home));assert.equal(calls,1);
  updatePatrolActor(actor,home,true,false,step);updatePatrolActor(actor,home,true,false,step);assert.equal(actor.patrol.point.x,5);assert.equal(calls,3);
 });
 test('Victory respawn dispatcher isolates boss trial timers and ordinary species across zones',()=>{
  const now=1700000000000,old={moss:123};
  const regular={...createBattle('glintnewt',0),status:'victory'};
  const boss={...withTowerTrial(createBattle('glintnewt',0),ECHO_TRIALS[9]),status:'victory'};
  assert.deepEqual(victoryRespawns(old,boss,'echo10',now),{...old,'echo-noctyl':now+180000});
  assert.equal(victoryRespawns(old,boss,'valley',now),old);
  assert.deepEqual(victoryRespawns(old,regular,'echo1',now),{...old,'echo1:glintnewt':now+respawnSeconds(regular.enemy.rarity)*1000});
  assert.equal(victoryRespawns(old,regular,'echo10',now),old);
  assert.equal(victoryRespawns(old,{...boss,status:'defeat'},'echo10',now),old);
  const mini={...withTowerTrial(createBattle('chimeowl',0),ECHO_TRIALS[4]),status:'victory'};
  assert.equal(victoryRespawns(old,mini,'echo5',now),old);
 });
}

// V0.7.3: shared design tokens and ordered Sass modules.
{
 const {test} = _module0, assert = _module1.default;
 test('design styles load each local module once in the intended cascade', () => {
  const base = new URL('../src/styles/', import.meta.url);
  const entry = _module8.readFileSync(new URL('main.scss', base), 'utf8');
  const names = [...entry.matchAll(/^@use '\.\/([a-z-]+)';$/gm)].map(([,name]) => name);
  assert.deepEqual(names, ['tokens','foundation','legacy-interactions','collection-and-menus','battle-effects','world-hud','ui-refresh','inventory-and-forge','battle-polish','atlas-and-journal','battle-hud','shared-controls','ui-motion','world-hud-next','ui-world-release','battle-world-unified','narrative','squad-editor','level-editor','visual-renaissance']);
  assert.deepEqual(_module8.readdirSync(base).filter(x=>x.endsWith('.scss')).sort(), ['main.scss', ...names.map(x=>x+'.scss')].sort());
  const css = styleSource();
  assert.doesNotMatch(css, /@(?:use|import|include|for|mixin)\b|\$[a-z]/);
  for(const [,path] of css.matchAll(/url\(['"]?(\.\.\/assets\/[^)'"\s]+)['"]?\)/g)) assert.ok(_module8.existsSync(new URL(path,base)),path);
  for(let i=1;i<=6;i++) assert.ok(css.includes(`.fx-impact i:nth-of-type(${i}){--angle:${(i-1)*60}deg;}`));
  for(let i=1;i<=5;i++) assert.ok(css.includes(`.fx-stone-aura i:nth-child(${i}){--orbit-angle:${(i-1)*72}deg;}`));
 });
 test('semantic UI tokens are defined once and text colors meet AA contrast on shared surfaces', () => {
  const css=styleSource(), definitions=[...css.matchAll(/(--ui-[\w-]+)\s*:\s*([^;]+);/g)];
  const tokens=new Map(definitions.map(([,name,value])=>[name,value.trim()]));
  assert.equal(tokens.size,definitions.length);
  for(const [,name] of css.matchAll(/var\((--ui-[\w-]+)/g)) assert.ok(tokens.has(name),name);
  const luminance=color=>{assert.match(color,/^#[0-9a-f]{6}$/i);return [0.2126,0.7152,0.0722].reduce((sum,weight,i)=>{const channel=parseInt(color.slice(1+i*2,3+i*2),16)/255;return sum+weight*(channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4);},0);};
  for(const fg of ['copy','muted','gold','success','danger'])for(const bg of ['night','panel','surface','input']){
   const a=luminance(tokens.get('--ui-'+fg)),b=luminance(tokens.get('--ui-'+bg));
   assert.ok((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)>=4.5,`${fg}/${bg}`);
  }
  assert.match(css,/\.battle-screen \.fighter-vital \.meter i\{background:linear-gradient\(180deg,#ff826b,#e33b31 38%,#a92129 90%\)/);
 });
 test('shared panel heading preserves close callback, native button and accessible labels', () => {
  const read=file=>_module8.readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  const header=read('components/PanelHeading.tsx');
  assert.match(header,/className="overlay-head"/);assert.match(header,/<button type="button" className="subtle" onClick=\{onClose\} aria-label=\{closeLabel\}>×<\/button>/);
  assert.match(header,/closeLabel = 'Закрыть'/);assert.match(header,/<h2>\{title\}<\/h2>/);
  for(const name of ['Collection','Bestiary','Forge','SettingsPanel','SummonerProfile','TowerTravel','WorldMap'])assert.match(read(`components/${name}.tsx`),/<PanelHeading title=/,name);
  assert.equal((read('App.tsx').match(/<PanelHeading title=/g)||[]).length,3);
  assert.match(read('components/WorldMap.tsx'),/closeLabel="Закрыть карту"/);
  assert.match(read('components/SummonerProfile.tsx'),/closeLabel="Закрыть профиль"/);
 });
}

// V0.7.4: shared presence transitions, one-shot rewards, painted variants and trial-specific ability artwork.
{
 const {test}=_module0,assert=_module1.default;
 const {presencePhase,createUiExitGate,UI_MOTION}=await import('../src/components/uiMotion.ts');
 test('UI presence opens immediately, retains closing content only with full motion and reopens without waiting',()=>{
  for(const reduced of [false,true])for(const retained of [false,true]){
   assert.equal(presencePhase(true,retained,reduced),'open');
   assert.equal(presencePhase(false,retained,reduced),retained&&!reduced?'closing':'hidden');
  }
  assert.equal(presencePhase(true,true,false),'open');
  assert.equal(UI_MOTION.exit,180);assert.equal(UI_MOTION.tooltip,120);
 });
 test('reward exit gate commits once, supports reduced motion and disposes pending callbacks safely',()=>{
  let count=0,next=0;const jobs=new Map();const schedule=(fn,ms)=>{assert.equal(ms,180);jobs.set(++next,fn);return next;};const cancel=id=>jobs.delete(id);const action=()=>count++;
  const gate=createUiExitGate(schedule,cancel);assert.equal(gate.start(false,action),true);assert.equal(count,0);assert.equal(gate.start(false,action),false);assert.equal(jobs.size,1);
  const delayed=[...jobs.values()][0];delayed();delayed();gate.flush();assert.equal(count,1);assert.equal(jobs.size,0);
  const reduced=createUiExitGate(schedule,cancel);assert.equal(reduced.start(true,action),true);assert.equal(count,2);assert.equal(jobs.size,0);assert.equal(reduced.start(true,action),false);
  const interrupted=createUiExitGate(schedule,cancel);interrupted.start(false,action);const stale=[...jobs.values()][0];interrupted.dispose();stale();assert.equal(count,2);assert.equal(jobs.size,0);
  const switched=createUiExitGate(schedule,cancel);switched.start(false,action);switched.flush();assert.equal(count,3);assert.equal(jobs.size,0);
 });
 test('trial-specific skills have local 256 square artwork and original trial images remain unique',async()=>{
  const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');const base=new URL('../src/assets/trial-skills/',import.meta.url);
  const {usesVectorSkill}=await import('../src/components/skillRasterPolicy.ts');const keys=TOWER_TRIALS.flatMap(t=>['skill','heavy','ward'].filter(a=>!usesVectorSkill(t.enemy,a,t.id)).map(a=>`${t.id}-${a}.webp`));
  assert.equal(keys.length,15);assert.deepEqual(_module8.readdirSync(base).sort(),keys.sort());
  const hashes=new Set();for(const key of keys){const b=_module8.readFileSync(new URL(key,base));assert.equal(b.toString('ascii',8,12),'WEBP');let w,h;const kind=b.toString('ascii',12,16);if(kind==='VP8 '){w=b.readUInt16LE(26)&0x3fff;h=b.readUInt16LE(28)&0x3fff;}else if(kind==='VP8X'){w=b.readUIntLE(24,3)+1;h=b.readUIntLE(27,3)+1;}else if(kind==='VP8L'){const bits=b.readUInt32LE(21);w=(bits&0x3fff)+1;h=((bits>>>14)&0x3fff)+1;}assert.equal(w,256,key);assert.equal(h,256,key);if(!key.startsWith('star-')&&!key.startsWith('elite-'))hashes.add(artHash058('sha256').update(b).digest('hex'));}assert.equal(hashes.size,6);
 });
 test('shared presence is wired to panels, popovers, notices, confirmations, tooltips and reward dialog with reduced motion',()=>{
  const read=f=>_module8.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');const app=read('App.tsx'),ui=read('components/UiPresence.tsx'),hint=read('components/SkillHint.tsx'),card=read('components/CardReveal.tsx'),css=styleSource();
  for(const kind of ['overlay','notice'])assert.ok(app.includes(`kind="${kind}"`));assert.match(read('components/WorldMenu.tsx'),/kind="popover"/);assert.match(ui,/toggleAttribute\('inert',phase==='closing'\)/);assert.match(ui,/clearTimeout\(timer\)/);assert.match(hint,/useUiPresence\(open,UI_MOTION\.tooltip\)/);assert.match(card,/disabled=\{closing\} onClick=\{finish\}/);assert.match(css,/\.card-reveal\[open\]\[data-ui-phase='closing'\]/);assert.match(css,/prefers-reduced-motion: reduce/);assert.match(read('components/Collection.tsx'),/kind="popover"/);assert.match(read('components/SettingsPanel.tsx'),/kind="popover"/);
 });
 test('current internal V0.7.4 art manifest records unique files and their actual hashes',()=>{
  const path=new URL('../production/art-v074.json',import.meta.url);if(!_module8.existsSync(path))return;
  const rows=JSON.parse(_module8.readFileSync(path,'utf8'));assert.equal(rows.length,83);assert.equal(new Set(rows.map(r=>r.path)).size,83);assert.equal(new Set(rows.map(r=>r.sha256)).size,83);for(const r of rows){assert.ok(r.source);const file=new URL('../src/assets/'+r.path,import.meta.url);if(r.archivedIn){assert.equal(r.archivedIn,'CARD_GAMEv2_V0.9.0_PREVIEW64.zip');assert.ok(!_module8.existsSync(file));}else assert.equal(artHash058('sha256').update(_module8.readFileSync(file)).digest('hex'),r.sha256);}
 });
}

// V0.7.5: environment selection is a presentation-only contract.
{
 const {arenaArtFor,towerAtmosphere}=await import('../src/components/environmentArt.ts');
 const {ECHO_ZONES}=await import('../src/game/echoTower.ts');
 const {TOWER_ZONES}=await import('../src/game/world.ts');
 const {test}=_module0,assert=_module1;
 test('V0.7.5 all exterior zones select a local arena',()=>{
  assert.deepEqual(['clearing','forest','valley','city','city2'].map(z=>arenaArtFor(z)),['clearing','forest','valley','forest','forest']);
 });
 test('V0.7.5 all 20 tower floors and restored boss trials select intended art',()=>{
  for(const z of [...TOWER_ZONES,...ECHO_ZONES]){
   assert.equal(arenaArtFor(z),ECHO_ZONES.includes(z)?'echo':'tower');
   assert.equal(arenaArtFor(z,'echo-noctyl'),'echo-final');assert.equal(arenaArtFor(z,'echo-cordis'),'echo-mini');
  }
 });
 test('V0.7.5 tower atmosphere keeps visibility distances and distinct local palettes',()=>{
  const a=towerAtmosphere(false),b=towerAtmosphere(true);assert.notEqual(a.sky,b.sky);assert.notEqual(a.sunColor,b.sunColor);
  for(const p of [a,b]){assert.equal(p.fogNear,26);assert.equal(p.fogFar,65);assert.ok(p.hemiIntensity>=2&&p.sunIntensity>=1.5);}
 });
 test('V0.7.5 all seven arena styles resolve to bundled art with shared shading',()=>{
  const css=styleSource();assert.match(css,/var\(--arena-art\) center\/cover no-repeat/);
  for(const [key,file] of Object.entries({clearing:'arena-clearing.svg',forest:'arena-forest-glade.svg',valley:'arena-valley.svg',tower:'arena-seal-hall.svg',echo:'arena-echo.webp','echo-mini':'arena-echo-cordis.webp','echo-final':'arena-echo-noctyl.webp'})){
   assert.ok(css.includes(`data-arena='${key}'`));assert.ok(css.includes(`../assets/${file}`));assert.ok(_module8.existsSync(new URL('../src/assets/'+file,import.meta.url)));
  }
  assert.match(_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8'),/data-arena=\{arena.fallback\}/);
 });
}

// V0.7.6: comfortable weather, local hearth and balanced original music.
{
 const {test}=_module0,assert=_module1.default;
 const {renderAmbientTexture,AMBIENT_RATE,AMBIENT_SECONDS}=await import('../src/audio/ambientTexture.ts');
 const {ambientProfile,DEFAULT_AUDIO}=await import('../src/audio/audioModel.ts');
 const {MUSIC_TRIM,MUSIC_URLS}=await import('../src/audio/musicPlayer.ts');
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const sample={zone:'city',point:{x:0,z:0},distance:0,hour:12,rain:0,cloud:0,paused:false};
 test('V0.7.6 rain and hearth are independent, deterministic, quiet, finite circular textures',()=>{
  const rain=renderAmbientTexture('rain'),fire=renderAmbientTexture('fire');
  for(const [a,cap] of [[rain,.25],[fire,.16]]){
   assert.equal(a.length,AMBIENT_RATE*AMBIENT_SECONDS);let power=0,delta=0,peak=0,mean=0;
   for(let i=0;i<a.length;i++){assert.ok(Number.isFinite(a[i]));power+=a[i]**2;delta+=(a[i]-a[(i+1)%a.length])**2;peak=Math.max(peak,Math.abs(a[i]));mean+=a[i];}
   assert.ok(peak>.035&&peak<=cap+1e-7);assert.ok(Math.sqrt(power/a.length)>.004);assert.ok(delta/power<.65);assert.ok(Math.abs(mean/a.length)<1e-7);assert.ok(Math.abs(a[0]-a.at(-1))<.035);
  }
  assert.deepEqual(rain,renderAmbientTexture('rain'));assert.notDeepEqual(rain,fire);
 });
 test('V0.7.6 rain level is reduced and tracks actual precipitation in all five exterior zones',()=>{
  for(const zone of ['city','city2','forest','clearing','valley']){
   assert.equal(ambientProfile({...sample,zone}).rain,0);assert.equal(ambientProfile({...sample,zone,rain:.5}).rain,.11);assert.equal(ambientProfile({...sample,zone,rain:1}).rain,.22);
  }
  for(const zone of ['tower','tower10','echo5','echo10'])assert.equal(ambientProfile({...sample,zone,rain:1}).rain,0);
 });
 test('V0.7.6 hearth decays by distance in both towns, and synthetic town hum is disabled',()=>{
  for(const zone of ['city','city2']){const inn=_module14.cityNpcs(zone).find(n=>n.id==='inn');const at=d=>ambientProfile({...sample,zone,point:{x:inn.x+d,z:inn.z}});
   assert.equal(at(0).fire,.13);assert.ok(at(6).fire>0&&at(6).fire<at(0).fire);assert.equal(at(12).fire,0);assert.equal(at(0).town,0);assert.equal(at(20).town,0);
  }
 });
 test('PREVIEW72 music trims balance measured OGG loudness with headroom',()=>{
  const measured={city:-17,openworld:-16.6,tower:-17.9,battle:-14.5};const values=[];
  for(const [theme,url] of Object.entries(MUSIC_URLS)){assert.ok(url.endsWith('.ogg'));assert.ok(MUSIC_TRIM[theme]>0&&MUSIC_TRIM[theme]<=1);values.push(10**(measured[theme]/20)*MUSIC_TRIM[theme]);}
  assert.ok(Math.max(...values)/Math.min(...values)<1.02);
 });
 test('V0.7.6 audio graph uses low-pass weather and hearth, no town source, and clears stale ambience',async()=>{
  const previous=globalThis.AudioContext;
  class Param{value=0;cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}}
  class Node{gain=new Param();frequency=new Param();Q=new Param();connect(){}disconnect(){this.disconnected=true;}start(){}stop(){}}
  class Context{state='suspended';currentTime=1;sampleRate=8000;destination=new Node();createGain(){return new Node();}createBiquadFilter(){return new Node();}createOscillator(){return new Node();}createBufferSource(){return new Node();}createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}async resume(){this.state='running';}async close(){this.state='closed';}}
  globalThis.AudioContext=Context;
  try{const a=new GameAudio();await a.unlock();assert.equal(a.loops.rain.filter.type,'lowpass');assert.equal(a.loops.fire.filter.type,'lowpass');assert.notEqual(a.loops.rain.source.buffer,a.noise);assert.notEqual(a.loops.fire.source.buffer,a.noise);assert.equal(a.loops.town,undefined);
   a.update({...sample,rain:1});assert.equal(a.loops.rain.gain.gain.value,.22);a.setWorldActive(false);assert.equal(a.loops.rain.gain.gain.value,0);a.setWorldActive(true);a.update({...sample,rain:1});a.setHidden(true);assert.equal(a.loops.rain.gain.gain.value,0);a.setHidden(false);a.update({...sample,rain:1});a.setSettings({...DEFAULT_AUDIO,ambient:0});assert.equal(a.loops.rain.gain.gain.value,0);const filter=a.loops.rain.filter;a.dispose();assert.equal(filter.disconnected,true);
  }finally{if(previous===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=previous;}
 });
}

// V0.8.0: resilience during storage faults and resource teardown.
{
 const {createAutosaveSession}=await import('../src/game/autosave.ts');
 const {freshSnapshot,encodeSave,loadSave,writeSave,SAVE_KEY}= _module2;
 const {GameAudio}=await import('../src/audio/audioEngine.ts');
 const {MusicPlayer}=await import('../src/audio/musicPlayer.ts');
 const {test}=_module0,assert=_module1.default;
 test('V0.8.0 autosave retries a failed forced write at the exact same position',()=>{
  const state=freshSnapshot(),statuses=[];let calls=0,mode='ok';
  const flush=createAutosaveSession({snapshot:()=>state,replacing:()=>false,write:()=>{calls++;if(mode==='throw')throw Error('quota');return mode==='ok';},status:s=>statuses.push(s)});
  flush(true);mode='fail';flush(true);assert.equal(statuses.at(-1),'unavailable');mode='throw';flush();assert.equal(calls,3);mode='ok';flush();assert.equal(calls,4);assert.equal(statuses.at(-1),'saved');flush();assert.equal(calls,4);
 });
 test('V0.8.0 autosave retries after moving back to the last successful point',()=>{
  const s=freshSnapshot();let calls=0,ok=true;const original={...s.position};
  const flush=createAutosaveSession({snapshot:()=>s,replacing:()=>false,write:()=>{calls++;return ok;},status:()=>{}});
  flush(true);s.position.x+=1;ok=false;flush();s.position.x=original.x;ok=true;flush();assert.equal(calls,3);flush();assert.equal(calls,3);
 });
 test('V0.8.0 read and quota faults preserve original save bytes; startup blocks automatic replacement',()=>{
  const s=freshSnapshot(),raw=encodeSave(s);let readsFail=true,writesFail=false;const data=new Map([[SAVE_KEY,raw]]);
  const port={getItem:k=>{if(readsFail)throw Error('blocked');return data.get(k)??null;},setItem:(k,v)=>{if(writesFail)throw Error('quota');data.set(k,v);}};
  assert.equal(loadSave(port).status,'unavailable');assert.equal(writeSave(port,s),false);assert.equal(data.get(SAVE_KEY),raw);readsFail=false;writesFail=true;assert.equal(writeSave(port,s),false);assert.equal(data.get(SAVE_KEY),raw);assert.equal(loadSave(port).status,'loaded');
  const session=_module8.readFileSync(new URL('../src/components/useGameSession.ts',import.meta.url),'utf8');assert.match(session,/useState\(loaded.status === 'invalid' \|\| loaded.status === 'unavailable'\)/);
 });
 test('V0.8.0 audio teardown immediately disconnects every tracked auxiliary node, idempotently',()=>{
  const a=new GameAudio();const node=()=>({stops:0,disconnects:0,stop(){this.stops++;},disconnect(){this.disconnects++;}});
  const source=node(),gain=node(),filter=node(),source2=node(),gain2=node();
  a.schedulingCombat=true;a.track(source,[gain,filter],3);a.schedulingCombat=false;a.track(source2,[gain2],4);
  const stale=source.onended;a.stopCombat();assert.equal(source.onended,null);assert.equal(gain.disconnects,1);assert.equal(filter.disconnects,1);assert.equal(source.disconnects,1);assert.equal(a.voices.size,1);stale();assert.equal(gain.disconnects,1);
  a.dispose();a.dispose();assert.equal(gain2.disconnects,1);assert.equal(source2.disconnects,1);assert.equal(a.voiceNodes.size,0);assert.equal(a.voices.size,0);
 });
 test('V0.8.0 naturally ended and unsuccessfully scheduled voices cannot retain auxiliary nodes',()=>{
  const a=new GameAudio(),node=()=>({n:0,stop(){},disconnect(){this.n++;}});const x=node(),g=node();a.track(x,[g],3);const ended=x.onended;ended();ended();assert.equal(g.n,1);assert.equal(a.voiceNodes.size,0);
  const y=node(),h=node();y.stop=()=>{throw Error('bad schedule');};a.track(y,[h],4);assert.equal(h.n,1);assert.equal(y.n,1);assert.equal(a.voices.size,0);
 });
 test('V0.8.0 disposed music cancels outstanding network requests and skips late decode',async()=>{
  const old=globalThis.fetch;let signal,resolve,decodes=0;globalThis.fetch=(_url,options)=>{signal=options.signal;return new Promise(r=>resolve=r);};
  const param={value:0,cancelScheduledValues(){},setTargetAtTime(){}};const ctx={currentTime:0,createGain:()=>({gain:param,connect(){},disconnect(){}}),decodeAudioData:async()=>{decodes++;return {};}};
  try{const p=new MusicPlayer(ctx,{});p.sync('openworld',.4,true);assert.equal(signal.aborted,false);p.dispose();assert.equal(signal.aborted,true);resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await new Promise(r=>setImmediate(r));assert.equal(decodes,0);assert.equal(p.cache.size,0);assert.equal(p.pending.size,0);assert.equal(p.current,null);}finally{globalThis.fetch=old;}
 });
 test('V0.8.0 World removes context event listeners and guards callbacks after disposal (source contract)',()=>{
  const world=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');const sprite=_module8.readFileSync(new URL('../src/components/spriteTexture.tsx',import.meta.url),'utf8');
  for(const name of ['webglcontextlost','webglcontextrestored']){assert.ok(world.includes(`addEventListener('${name}'`));assert.ok(world.includes(`removeEventListener('${name}'`));}
  assert.match(world,/if\(contextLost\)\{last=now;frame=requestAnimationFrame\(loop\);return;/);assert.match(world,/event.preventDefault\(\);if\(disposed\)return;contextLost=true/);assert.match(world,/if\(disposed\|\|contextLost\|\|!el\)return/);assert.match(sprite,/if\(!disposed\)\{t.image=image;t.needsUpdate=true/);assert.match(sprite,/addEventListener\('dispose'/);
 });
}


// V0.8.1: presentation-only layout contract, with original phase projections.
{
 const {test}=_module0,assert=_module1.default;
 const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 const fighter=app.slice(app.indexOf('function Fighter('),app.indexOf('function BattlePassive('));
 const css=styleSource().split('/* V0.8.1 — open arena')[1];
 test('V0.8.1 health is an unanimated sibling of the sprite, no redundant fighter panels',()=>{
  assert.match(fighter,/className="art-stage"[^]*className="fighter-vital"[^]*<Meter value=\{hp\} max=\{beast.hp\}[^]*className=\{`motion-art/);
  assert.doesNotMatch(fighter,/fighter-(name|stats|energy|info)|beast\.(attack|defense|level)/);
  assert.match(fighter,/className="fighter-status">[^]*<StatusChips combat=\{visibleCombat\}/);
  assert.match(css,/fighter-vital\{position:absolute/);assert.match(css,/prefers-reduced-motion:reduce/);
 });
 test('V0.8.1 reserve and round share the left command card, tactical information remains accessible',()=>{
  assert.match(app,/className="reserve panel"[^]*className="round-counter"[^]*className="reserve-grid"[^]*<details className="battle-tactics"[^]*className="battle-intel panel"[^]*<div ref=\{arenaRef\}/);
  assert.doesNotMatch(app,/className="battle-round"/);assert.match(app,/plannedEnemyAction\(battle\)/);assert.match(app,/shownPhase\?\.enemyEnergy\?\?shownBattle\?\.tactics\?\.enemyEnergy/);
  assert.match(app,/onClick=\{\(\)=>battle.duo\?setBattle\(b=>b\?selectDuoFighter\(b,f\.id\):b\):playAction\(\{switchTo:f\.id\}\)\}/);
 });
 test('V0.8.1 player and enemy passive cards stay mirrored, action buttons and status phase survive',()=>{
  assert.match(app,/<BattlePassive beast=\{beast\} target=\{target\} enemy=\{enemy\}\/>/);
  assert.match(app,/<Fighter beast=\{battle\.enemy\} target=\{enemyTarget\?\?battle\.ally\}/);
  assert.match(app,/hp=\{shownAllyHp\}/);assert.match(app,/hp=\{shownPhase\?\.enemyHp\?\?shownBattle\?\.enemyHp\?\?battle.enemyHp\}/);
  assert.match(app,/className="actions"/);assert.doesNotMatch(app,/className="log panel battle-journal"/);
 });
}

// V0.8.2: animation choices are presentation only and follow the actual impact.
{
 const {fighterMotion,motionProfile,phaseMs,impactMs}=await import('../src/components/battleMotion.ts');
 const {test}=_module0,assert=_module1.default,{BEASTS}=_module6;
 const ally=BEASTS.aqua,enemy=BEASTS.stone;
 const p={side:'ally',action:'attack',attack:true,element:'water',allyHp:70,enemyHp:50,allyDelta:0,enemyDelta:-20,allyShieldDelta:0,enemyShieldDelta:0,allyCombat:{shield:0},enemyCombat:{shield:0}};
 const pose=(phase,side,hp,impact)=>fighterMotion(phase,side,side==='ally'?ally:enemy,ally,hp,impact);
 test('V0.8.2 creature profiles cover all beasts and tower trials',()=>{
  const profiles=new Set(Object.values(BEASTS).map(motionProfile));assert.equal(profiles.size,4);assert.equal(motionProfile(BEASTS.moon),'agile');assert.equal(motionProfile(enemy),'heavy');assert.equal(motionProfile(BEASTS.phoenix),'air');assert.equal(motionProfile({...enemy,trial:'echo-noctyl'}),'air');assert.equal(motionProfile({...ally,trial:'echo-cordis'}),'heavy');
 });
 test('V0.8.2 target does not recoil before impact, shield-only hit uses brace',()=>{
  assert.equal(pose(p,'enemy',70,false).motion,'motion-ready');assert.equal(pose(p,'enemy',50,true).motion,'motion-hit');const shield={...p,enemyDelta:0,enemyShieldDelta:-10};assert.equal(pose(shield,'enemy',70,true).motion,'motion-block');assert.equal(pose({...shield,action:'switch'},'enemy',70,true).motion,'motion-ready');
 });
 test('V0.8.2 knockout begins on impact, becomes absent without replaying on following phases',()=>{
  const lethal={...p,enemyHp:0,enemyDelta:-70};assert.equal(pose(lethal,'enemy',70,false).motion,'motion-ready');assert.equal(pose(lethal,'enemy',0,true).motion,'motion-defeat');assert.equal(pose({...p,enemyHp:0,enemyDelta:0},'enemy',0,true).motion,'motion-absent');assert.equal(pose(undefined,'enemy',0,false).motion,'motion-absent');assert.equal(pose({...p,action:'skip',allyHp:0,allyDelta:-70},'ally',0,true).motion,'motion-defeat');
 });
 test('V0.8.2 actor choreography, self damage, switches and original clock remain separate',()=>{
  const before=structuredClone(p);assert.equal(pose(p,'ally',70,false).motion,'motion-lunge');assert.equal(pose({...p,action:'skill'},'ally',70,false).motion,'motion-cast');assert.equal(pose({...p,action:'guard',attack:false},'ally',70,false).motion,'motion-guard');assert.equal(pose({...p,action:'switch'},'ally',70,false).motion,'motion-enter');assert.equal(pose({...p,allyDelta:-4},'ally',66,true).reaction,'hit');assert.equal(pose({...p,action:'heavy'},'enemy',50,true).force,'heavy');assert.equal(phaseMs(p),1480);assert.equal(impactMs(p),740);assert.deepEqual(p,before);
 });
 test('V0.8.2 artwork only animates, reduced motion and impact contract remain explicit',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');const css=_module8.readFileSync(new URL('../src/styles/battle-effects.scss',import.meta.url),'utf8').split('/* V0.8.2 — creature choreography.')[1];assert.match(app,/fighterMotion\(phase,side,beast,actingBeast,hp,impacted\)/);assert.match(app,/data-reaction=\{reaction\}/);assert.match(css,/\.motion-hit\{animation:creature-hit var\(--battle-feedback\)/);assert.match(css,/50%\{transform:translate\(var\(--melee-travel,0px\),var\(--melee-y,0px\)\)/);assert.match(css,/prefers-reduced-motion:reduce/);assert.doesNotMatch(css,/fighter-vital\{|\.beast-art\{[^}]*transform:scale\(/);
 });
}

// V0.8.3: distinct visual textures and strictly impact-gated feedback.
{
 const {ELEMENT_FX,fxTexture,FX_PATHS,FX_PARTICLES,impactPresentation}=await import('../src/components/elementalFx.ts');
 const {test}=_module0,assert=_module1.default;
 const p={side:'ally',action:'skill',attack:true,element:'fire',allyDelta:0,enemyDelta:-20,allyShieldDelta:0,enemyShieldDelta:0,allyCombat:{shield:0},enemyCombat:{shield:0}};
 test('V0.8.3 six distinct element textures, motif overrides and bounded deterministic particles',()=>{
  assert.equal(new Set(Object.values(ELEMENT_FX)).size,6);
  for(const [element,texture] of Object.entries(ELEMENT_FX)){assert.equal(fxTexture(element),texture);assert.ok(FX_PATHS[texture]);}
  for(const [motif,texture] of [['ice','frost'],['snow','frost'],['crystal','crystal'],['void','astral'],['moon','astral'],['rune','astral'],['claw','embers']])assert.equal(fxTexture('fire',motif),texture);
  assert.equal(new Set(Object.values(FX_PATHS)).size,9);assert.equal(FX_PARTICLES.length,8);assert.ok(FX_PARTICLES.flat().every(Number.isFinite));
 });
 test('V0.8.3 target attack appears only after impact, never on wrong side or switch',()=>{
  const before=structuredClone(p);assert.equal(impactPresentation(p,'enemy',false).attack,false);assert.equal(impactPresentation(p,'enemy',true).attack,true);assert.equal(impactPresentation(p,'ally',true).attack,false);assert.equal(impactPresentation({...p,action:'switch'},'enemy',true).attack,false);assert.deepEqual(p,before);
 });
 test('V0.8.3 shield absorption, partial break, full break and overflow are distinct',()=>{
  const blocked={...p,enemyDelta:0,enemyShieldDelta:-10,enemyCombat:{shield:8}};
  assert.deepEqual(impactPresentation(blocked,'enemy',true),{attack:false,shieldHit:true,broken:false,heal:false,status:undefined,otherHit:false});
  const broken={...blocked,enemyCombat:{shield:0}};assert.equal(impactPresentation(broken,'enemy',true).broken,true);assert.equal(impactPresentation({...broken,enemyDelta:-6},'enemy',true).attack,true);assert.equal(impactPresentation({...broken,action:'switch'},'enemy',true).shieldHit,false);assert.equal(impactPresentation(broken,'enemy',false).broken,false);
 });
 test('V0.8.3 actor damage is not painted as their own attack, healing and status ticks remain separate',()=>{
  const self={...p,allyDelta:-5,turnEffects:['burn']};assert.equal(impactPresentation(self,'ally',true).status,'burn');assert.equal(impactPresentation(self,'ally',true).attack,false);assert.equal(impactPresentation({...self,turnEffects:['bleed']},'ally',true).status,'bleed');assert.equal(impactPresentation({...self,turnEffects:[]},'ally',true).status,'self');assert.equal(impactPresentation({...self,action:'skip'},'ally',false).status,undefined);assert.equal(impactPresentation({...p,allyDelta:5},'ally',true).heal,true);
  const enemy={...p,side:'enemy',enemyDelta:-4,allyDelta:-8};assert.equal(impactPresentation(enemy,'ally',true).attack,true);assert.equal(impactPresentation(enemy,'enemy',true).status,'self');
 });
 test('V0.8.3 presentation keeps timing, geometry, bounded SVG and motion preferences',()=>{
  const fx=_module8.readFileSync(new URL('../src/components/BattleFx.tsx',import.meta.url),'utf8'),css=styleSource().split('/* V0.8.3 — vector elemental textures')[1];
  assert.match(fx,/FX_PARTICLES.slice\(0,heavy\?8:6\)/);assert.match(fx,/hit.attack&&\(!melee\|\|falling\)&&<ElementBurst/);assert.match(fx,/hit.shieldHit&&<ShieldRipple/);assert.match(fx,/hit.heal&&<HealMotes/);assert.match(css,/--shot-angle/);assert.match(css,/\.from-enemy \.fx-flight-trail/);assert.match(css,/\.reduce-motion \.fx-element-burst,\.reduce-motion \.fx-heal-motes\{display:none;\}/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.fx-rockfall i:nth-child\(n\)\{animation-delay:0ms;\}/);
 });
}

// V0.8.3+vfx.1: procedural presentation keeps the original game clock.
{
 const {flightProgress,particleBudget,drawCombatVfx}=await import('../src/components/cinematicFx.ts');
 const {test}=_module0,assert=_module1.default;
 test('Cinematic VFX flight is bounded and reaches the target at the existing impact time',()=>{
  assert.equal(flightProgress(0),0);assert.equal(flightProgress(.22),0);assert.ok(Math.abs(flightProgress(.36)-.5)<1e-10);assert.ok(Math.abs(flightProgress(.5)-1)<1e-10);assert.equal(flightProgress(1),1);
 });
 test('Cinematic VFX particle counts are limited in both quality modes',()=>{
  assert.equal(particleBudget(false,false),30);assert.equal(particleBudget(true,false),48);assert.equal(particleBudget(false,true),14);assert.equal(particleBudget(true,true),22);
 });
 test('Cinematic VFX reduced motion without impact does not draw',()=>{
  const ctx=new Proxy({}, {get(){throw new Error('Reduced motion must not draw before impact');}});
  const own={attack:false,shieldHit:false,broken:false,heal:false,otherHit:false,shieldGain:false};
  const f={actor:{x:50,y:50,floor:80,r:20},target:{x:150,y:50,floor:80,r:20},texture:'astral',light:'#aabbff',glow:'#6655cc',delivery:'projectile',heavy:true,cast:true,attack:true,guard:false,switching:false,progress:.4,feedback:null,own,other:own,low:false,reduced:true};
  assert.doesNotThrow(()=>drawCombatVfx(ctx,f));
 });
 test('Cinematic VFX mounts by phase, uses real impact flag and disposes frame/observer',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');const canvas=_module8.readFileSync(new URL('../src/components/CinematicBattleFx.tsx',import.meta.url),'utf8');
  assert.match(app,/<CinematicBattleFx key=\{`cinematic:\$\{phaseKey\}`}[^]*?impacted=\{impacted\}/);assert.match(canvas,/hitAt.current=impacted\?performance.now\(\):null/);assert.match(canvas,/feedback:hit===null\?null:/);assert.match(canvas,/cancelAnimationFrame\(raf\);observer.disconnect\(\)/);assert.match(canvas,/if\(!c\)return/);assert.match(canvas,/settings.frameLimit==='30'/);
 });
}

// VFX 1.1: complete authored cue catalog, deterministic paths and impact gating.
{
 const {skillChoreography,skillFlight}=await import('../src/components/skillChoreography.ts');
 const {MOVES}=await import('../src/game/battle.ts');
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 const {drawCombatVfx}=await import('../src/components/cinematicFx.ts');
 const {test}=_module0,assert=_module1.default;
 const cases=[...Object.keys(MOVES).map(id=>[id,undefined]),...TOWER_TRIALS.map(t=>[t.enemy,t.id])];
 const actions=['skill','heavy','ward'];
 const cues=cases.flatMap(([id,trial])=>actions.map(a=>skillChoreography(id,a,trial)));
 test('VFX 1.1 every innate move and trial has an authored bounded cue',()=>{
  assert.equal(cues.length,198);assert.ok(cues.every(x=>x&&x.arms>=2&&x.arms<=8&&x.reach>=.8&&x.reach<=1.6));
  assert.equal(new Set(cues.map(x=>x.id)).size,cues.length);assert.equal(new Set(cues.map(({id,...x})=>JSON.stringify(x))).size,cues.length);
  assert.equal(new Set(cues.map(x=>x.shape)).size,18);
 });
 test('VFX 1.1 trial overrides and unmapped actions preserve generic fallback',()=>{
  assert.notDeepEqual(skillChoreography('glintnewt','heavy','echo-noctyl'),skillChoreography('glintnewt','heavy'));
  assert.deepEqual(skillChoreography('moon','skill','unknown'),skillChoreography('moon','skill'));
  for(const a of ['guard','attack','weapon','skip','switch'])assert.equal(skillChoreography('moon',a),undefined);
  assert.equal(skillChoreography('missing','heavy'),undefined);
 });
 test('VFX 1.1 every flight begins and ends at the correct anchor in both directions',()=>{
  const a={x:100,y:150,r:40},b={x:500,y:160,r:60};
  for(const cue of cues)for(const [from,to] of [[a,b],[b,a]]){
   assert.deepEqual(skillFlight(from,to,-1,cue.flight,cue.tilt),[from.x,from.y]);
   const last=skillFlight(from,to,2,cue.flight,cue.tilt);assert.ok(Math.abs(last[0]-to.x)<1e-8&&Math.abs(last[1]-to.y)<1e-8);
   for(const t of [.1,.5,.9])assert.ok(skillFlight(from,to,t,cue.flight,cue.tilt).every(Number.isFinite));
  }
 });
 test('VFX 1.1 reduced motion suppresses all signature movement before impact',()=>{
  const c=new Proxy({}, {get(){throw Error('unexpected draw');}}),a={x:50,y:50,floor:80,r:20},b={...a,x:150};
  const empty={attack:false,shieldHit:false,broken:false,heal:false,otherHit:false,shieldGain:false};
  for(const cue of cues)assert.doesNotThrow(()=>drawCombatVfx(c,{actor:a,target:b,texture:'astral',light:'#aabbff',glow:'#6655cc',delivery:'projectile',heavy:true,cast:true,attack:true,guard:false,switching:false,progress:.4,feedback:null,own:empty,other:empty,low:false,reduced:true,cue}));
 });
 test('VFX 1.1 canvas selects authored cue by actual acting beast, action and trial',()=>{
  const source=_module8.readFileSync(new URL('../src/components/CinematicBattleFx.tsx',import.meta.url),'utf8');
  assert.match(source,/skillChoreography\(actingBeast.id,phase.action,actingBeast.trial\)/);assert.match(source,/low,reduced,cue\}/);
 });
}

// VFX 1.2: procedural soft masks, cache bound and fallback contract.
{
 const {texturePixels,TEXTURE_SIZE,TEXTURE_CACHE_LIMIT,textureStamp}=await import('../src/components/particleTextures.ts');
 const {test}=_module0,assert=_module1.default;
 const materials=['splash','leaves','embers','sparks','shards','gust','frost','crystal','astral','smoke','dust','mist'];
 test('VFX 1.2 all 12 materials produce soft transparent bounded RGBA textures',()=>{
  for(const material of materials){const bytes=texturePixels(material,'#ffb566');assert.equal(bytes.length,TEXTURE_SIZE**2*4);const alpha=bytes.filter((_,i)=>i%4===3);assert.ok(alpha.some(a=>a>80));assert.ok(alpha.some(a=>a>0&&a<100));assert.equal(alpha[0],0);assert.equal(alpha[TEXTURE_SIZE-1],0);assert.equal(alpha.at(-1),0);}
 });
 test('VFX 1.2 texture variants are reproducible and material silhouettes differ',()=>{
  const masks=materials.map(m=>Buffer.from(texturePixels(m,'#ffb566')).toString('base64'));assert.equal(new Set(masks).size,12);
  assert.deepEqual(texturePixels('smoke','#77757d',1),texturePixels('smoke','#77757d',1));assert.notDeepEqual(texturePixels('smoke','#77757d',1),texturePixels('smoke','#77757d',2));
  assert.ok(TEXTURE_CACHE_LIMIT<=72);
 });
 test('VFX 1.2 sprite cache reuses entries, restores canvas state and evicts old textures',()=>{
  let creates=0,draws=0,saves=0,restores=0;const g={createImageData:()=>({data:new Uint8ClampedArray(TEXTURE_SIZE**2*4)}),putImageData(){}};
  const doc={createElement(){creates++;return {getContext:()=>g};}};
  const c={canvas:{ownerDocument:doc},save(){saves++},restore(){restores++},translate(){},rotate(){},drawImage(){draws++}};
  const stamp=color=>textureStamp(c,'smoke',color,0,10,10,20,20,0,.8);
  stamp('#112233');stamp('#112233');assert.equal(creates,1);assert.equal(draws,2);
  for(let i=0;i<TEXTURE_CACHE_LIMIT;i++)stamp('#'+i.toString(16).padStart(6,'0'));
  stamp('#112233');assert.equal(creates,TEXTURE_CACHE_LIMIT+2);assert.equal(saves,restores);
  textureStamp(c,'smoke','#000000',0,0,0,10,10,0,0);assert.equal(draws,TEXTURE_CACHE_LIMIT+3);
 });
}

// VFX 1.3: dynamic lights follow the same presentation clock; no gameplay mutation.
{
 const {arenaLights,drawArenaLighting,LIGHT_BUDGET}=await import('../src/components/arenaLighting.ts');
 const {skillFlight}=await import('../src/components/skillChoreography.ts');
 const {test}=_module0,assert=_module1.default;
 const a={x:120,y:140,floor:220,r:65},b={x:420,y:130,floor:215,r:80},empty={attack:false,shieldHit:false,broken:false,heal:false,otherHit:false,shieldGain:false};
 const frame={actor:a,target:b,texture:'embers',light:'#ff9955',glow:'#ff5500',delivery:'projectile',heavy:true,cast:true,attack:true,guard:false,switching:false,progress:0,feedback:null,own:empty,other:{...empty,attack:true},low:false,reduced:false,cue:{id:'test',shape:'lance',flight:'arc',arms:3,reach:1.2,tilt:.2}};
 test('VFX 1.3 lights are empty at rest, after decay and with reduced motion',()=>{
  assert.deepEqual(arenaLights(frame),[]);assert.deepEqual(arenaLights({...frame,progress:1,feedback:1}),[]);assert.deepEqual(arenaLights({...frame,progress:.4,reduced:true}),[]);assert.deepEqual(arenaLights({...frame,progress:.55,feedback:.1,reduced:true}),[]);
 });
 test('VFX 1.3 projectile light tracks authored path in both directions',()=>{
  for(const [actor,target] of [[a,b],[b,a]]){const f={...frame,actor,target,progress:.36};const l=arenaLights(f).find(l=>l.kind==='travel');const [x,y]=skillFlight(actor,target,.5,f.cue.flight,f.cue.tilt);assert.ok(Math.abs(l.x-x)<1e-8&&Math.abs(l.y-y)<1e-8);assert.ok(Math.abs(l.floor-(a.floor+b.floor)/2)<1e-8);}
 });
 test('VFX 1.3 impact and healing lights require real feedback, decay smoothly and keep colors',()=>{
  const own={...empty,heal:true,shieldGain:true},other={...empty,attack:true,status:'burn',shieldHit:true};const f={...frame,progress:.55,own,other};assert.equal(arenaLights(f).filter(l=>l.kind==='impact'||l.kind==='status').length,0);
  const ls=arenaLights({...f,feedback:.15});assert.ok(ls.some(l=>l.kind==='impact'&&l.x===b.x&&l.color===frame.light));assert.ok(ls.some(l=>l.color==='#9bffd0'&&l.x===a.x));assert.ok(ls.some(l=>l.color==='#a9eaff'));assert.ok(ls.some(l=>l.color==='#ff8b49'));
  assert.ok(arenaLights({...f,feedback:.8}).every(l=>l.power<.2));assert.ok(arenaLights({...f,feedback:.1,low:true}).length<=LIGHT_BUDGET.low);assert.ok(ls.length<=LIGHT_BUDGET.standard&&ls.every(l=>l.power<=.62));
 });
 test('VFX 1.3 lighting canvas restores state and clears protected HUD regions',()=>{
  let saves=0,restores=0,gradients=0;const cleared=[];const c={save(){saves++},restore(){restores++},translate(){},scale(){},createRadialGradient(){gradients++;return {addColorStop(){}}},fillRect(){},clearRect(...r){cleared.push(r)}};
  drawArenaLighting(c,{...frame,progress:.56,feedback:.12},[{x:20,y:10,width:100,height:30}]);assert.equal(saves,restores);assert.ok(gradients>=3);assert.deepEqual(cleared,[[20,10,100,30]]);
 });
}

// VFX 1.4: boss-only scenes are presentation, not new combat events.
{
 const {BOSS_SCENES,bossScene,bossTiming,drawBossCinematic}=await import('../src/components/bossCinematic.ts');
 const {skillChoreography}=await import('../src/components/skillChoreography.ts');
 const {test}=_module0,assert=_module1.default;
 const empty={attack:false,shieldHit:false,broken:false,heal:false,otherHit:false,shieldGain:false};
 const f={actor:{x:120,y:140,floor:220,r:65},target:{x:420,y:130,floor:215,r:80},texture:'astral',light:'#e6c9ff',glow:'#7958c2',delivery:'beam',heavy:true,cast:true,attack:true,guard:false,switching:false,progress:0,feedback:null,own:empty,other:{...empty,attack:true},low:false,reduced:false,cue:skillChoreography('glintnewt','heavy','echo-noctyl')};
 test('VFX 1.4 twelve distinct boss scenes cover three authored moves per boss',()=>{
  assert.equal(Object.keys(BOSS_SCENES).length,12);assert.equal(new Set(Object.values(BOSS_SCENES)).size,12);
  for(const [id,trial] of [['thorn','thornwarden'],['aether',undefined],['chimeowl','echo-cordis'],['glintnewt','echo-noctyl']])for(const action of ['skill','heavy','ward'])assert.ok(bossScene({...f,cue:skillChoreography(id,action,trial)}));
  for(const id of ['thorn','glintnewt','chimeowl','moon'])assert.equal(bossScene({...f,cue:skillChoreography(id,'heavy')}),undefined);
 });
 test('VFX 1.4 charge does not release or shake before authoritative impact',()=>{
  assert.equal(bossTiming(f).charge,0);const t=bossTiming({...f,progress:.499});assert.ok(t.charge>.7&&t.veil<=.3);assert.equal(t.release,0);assert.equal(t.shake,0);assert.equal(t.landed,false);
  const hit=bossTiming({...f,progress:.56,feedback:.12});assert.ok(hit.release>0&&hit.landed&&Math.abs(hit.shake)<=4);assert.equal(hit.charge,0);
  assert.equal(bossTiming({...f,progress:.56,feedback:.12,other:empty}).release,0);
 });
 test('VFX 1.4 shield and heal release, no shake on ward, low or reduced',()=>{
  const ward={...f,cue:skillChoreography('glintnewt','ward','echo-noctyl'),attack:false,heavy:false,own:{...empty,shieldGain:true,heal:true},other:empty,feedback:.13,progress:.6};assert.ok(bossTiming(ward).release>0);assert.equal(bossTiming(ward).shake,0);
  for(const feedback of [0,.08,.2,.4,.6,1]){const a=bossTiming({...f,feedback,progress:.6,low:true});assert.equal(a.shake,0);const b=bossTiming({...f,feedback,progress:.6,reduced:true});assert.equal(b.scene,undefined);assert.equal(b.veil,0);assert.equal(b.shake,0);}
  const end=bossTiming({...f,progress:1,feedback:1});assert.equal(end.release,0);assert.equal(end.veil,0);assert.equal(end.shake,0);
 });
 test('VFX 1.4 draw state balanced and HUD mask cleared; no drawing at idle',()=>{
  let depth=0,drawn=0;const cleared=[];const c={save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}},fillRect(){drawn++},beginPath(){},ellipse(){},stroke(){},moveTo(){},lineTo(){},clearRect(...r){cleared.push(r)}};
  drawBossCinematic(c,f,640,360);assert.equal(drawn,0);
  drawBossCinematic(c,{...f,progress:.6,feedback:.12,low:true},640,360,[{x:0,y:0,width:640,height:32}]);assert.ok(drawn>0);assert.equal(depth,0);assert.deepEqual(cleared,[[0,0,640,32]]);
 });
 test('VFX 1.4 integration keeps boss overlay independent and resets art shake',()=>{
  const s=_module8.readFileSync(new URL('../src/components/CinematicBattleFx.tsx',import.meta.url),'utf8');assert.ok(s.includes('drawBossCinematic(bc,f,width,height)'));assert.ok(s.includes("arena.style.removeProperty('--boss-shake')"));assert.ok(s.includes('observer.disconnect()'));assert.ok(s.includes('bc=null;resetShake()'));
 });
}

// VFX 1.5: actual weapon identity, physical strike timing and bounded backing store.
{
 const {physicalCue,physicalProfiles,drawPhysicalImpact}=await import('../src/components/physicalFx.ts');
 const {vfxPixelRatio,VFX_PIXEL_BUDGET,vfxProgress,shouldRenderVfx}=await import('../src/components/vfxRuntime.ts');
 const {WEAPON_SKILLS}=await import('../src/game/equipment.ts');
 const {test}=_module0,assert=_module1.default;
 test('VFX 1.5 covers every equipped weapon and the four ordinary motion classes',()=>{
  assert.equal(physicalProfiles.length,9);
  for(const id of Object.keys(WEAPON_SKILLS))assert.equal(physicalCue({id:'moon',gear:{weapon:id}},'weapon').id,id);
  for(const [id,style] of [['stone','heavy'],['moon','agile'],['phoenix','air'],['fern','ground']])assert.equal(physicalCue({id},'attack').id,style);
  for(const action of ['skill','heavy','ward','guard','switch','skip'])assert.equal(physicalCue({id:'moon',gear:{weapon:'hammer'}},action),undefined);
  assert.equal(physicalCue({id:'moon',gear:{weapon:'armor'}},'weapon'),undefined);
 });
 test('VFX 1.5 physical strike restores state and has no particles in reduced motion or after decay',()=>{
  const a={x:100,y:100,r:50,floor:150};let depth=0,draws=0,paths=0;
  const c={save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}},fillRect(){draws++},translate(){},scale(){},beginPath(){paths++},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},fill(){},ellipse(){},stroke(){}};
  for(const physical of physicalProfiles){drawPhysicalImpact(c,a,{physical,low:false,reduced:false},.2,1);assert.equal(depth,0);}
  assert.equal(draws,9);assert.ok(paths>9);const before=paths;
  drawPhysicalImpact(c,a,{physical:physicalProfiles[0],reduced:true},.2,-1);assert.equal(paths,before);
  drawPhysicalImpact(c,a,{physical:physicalProfiles[0]},1,1);assert.equal(draws,10);assert.equal(depth,0);
 });
 test('VFX 1.5 pixel budget bounds the main backing store at 4K and 8K',()=>{
  for(const [w,h] of [[640,360],[1920,1080],[3840,2160],[7680,4320]])for(const low of [false,true]){const r=vfxPixelRatio(w,h,3,low);assert.ok(r>0&&r<=(low?1:1.5));assert.ok(Math.floor(w*r)*Math.floor(h*r)<=(low?VFX_PIXEL_BUDGET.low:VFX_PIXEL_BUDGET.standard));}
  assert.equal(vfxPixelRatio(640,360,NaN,false),1);
 });
 test('VFX 1.5 actual impact gates the clock even for early switch and delayed impact',()=>{
  for(const [duration,contact] of [[1480,740],[420,80],[500,80]]){assert.equal(vfxProgress(0,duration,contact,false),0);assert.ok(vfxProgress(duration,duration,contact,false)<.5);assert.equal(vfxProgress(contact,duration,contact,true),.5);assert.equal(vfxProgress(duration,duration,contact,true),1);}
  assert.equal(shouldRenderVfx(100,0,false,true),false);assert.equal(shouldRenderVfx(16,0,true,false),false);assert.equal(shouldRenderVfx(34,0,true,false),true);
 });
 test('VFX 1.5 runtime selects physical profile and uses authoritative phase timing',()=>{
  const s=_module8.readFileSync(new URL('../src/components/CinematicBattleFx.tsx',import.meta.url),'utf8');assert.ok(s.includes('physicalCue(actingBeast,phase.action)'));assert.ok(s.includes('vfxProgress(elapsed,duration,contact,hit!==null)'));assert.ok(s.includes('vfxPixelRatio(expandedW,expandedH,window.devicePixelRatio,low)'));
 });
}

// VFX 1.5.1: one floor and isotropic shields, expanded raster budget.
{
 const {battleStageGeometry,vfxOverscan}=await import('../src/components/battleStage.ts');
 const {vfxPixelRatio,VFX_PIXEL_BUDGET}=await import('../src/components/vfxRuntime.ts');
 const {test}=_module0,assert=_module1.default;
 test('VFX 1.5.1 art, HP, shield and FX use the same floor on wide and narrow stages',()=>{
  for(const [w,h] of [[520,290],[285,220],[170,270],[520,520]])for(const scale of [.43,.82,1]){const g=battleStageGeometry(w,h,scale);assert.equal(g.artHeight,g.artWidth*.8);assert.ok(g.artWidth<=w&&g.artHeight<=h);assert.equal(g.ground,h-4);assert.ok(g.hpTop<g.center&&g.center<g.ground);assert.equal(g.diameter,g.bodyWidth*.88);assert.ok(g.diameter/2>=g.ground-g.center);}
 });
 test('VFX 1.5.1 overscan expands in both axes within the backing-store budget',()=>{
  for(const [w,h] of [[390,240],[1920,420],[3840,1200],[7680,2160]])for(const low of [false,true]){const p=vfxOverscan(w,h),ew=w+2*p.x,eh=h+2*p.y,d=vfxPixelRatio(ew,eh,3,low);assert.ok(p.x>=96&&p.x<=260&&p.y>=100&&p.y<=240);assert.ok(Math.floor(ew*d)*Math.floor(eh*d)<=VFX_PIXEL_BUDGET[low?'low':'standard']);}
 });
 test('VFX 1.5.1 both renderers share the stage geometry and HUD is above the unmasked spell canvas',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),css=styleSource();
  for(const path of ['src/components/BattleFx.tsx','src/components/CinematicBattleFx.tsx'])assert.match(read(path),/battleStageGeometry\(stage.clientWidth,stage.clientHeight,scale,/);
  assert.match(read('src/components/CinematicBattleFx.tsx'),/clearRect\(-padX,-padY,width\+2\*padX,height\+2\*padY\)/);
  assert.match(css,/\.battle-screen \.art-stage>\.fighter-vital\{z-index:6;\}/);assert.match(css,/\.arena\.guardian-arena\{overflow:visible;\}/);
  assert.doesNotMatch(read('src/components/CombatStatusView.tsx'),/status-halo|status-orbit/);
  assert.match(css,/width:var\(--shield-diameter,180px\);height:var\(--shield-diameter,180px\)/);
  assert.match(read('src/components/cinematicFx.ts'),/ry=r; const y=a.shieldY\?\?a.floor-r\*\.88/);
 });
}

_module0.test('VFX 1.5.1 shield fits species silhouettes instead of transparent sprite bounds',async()=>{
 const {battleStageGeometry}=await import('../src/components/battleStage.ts');const assert=_module1.default;
 const a=battleStageGeometry(400,320,1,'eclipse'),b=battleStageGeometry(400,320,1,'quartz'),c=battleStageGeometry(400,320,1,'iron','echo-noctyl');
 const art=JSON.parse(_module8.readFileSync(new URL('../production/creature-art/preview66/manifest.json',import.meta.url)));assert.ok(a.diameter>0&&b.diameter>0);assert.ok(Math.abs(a.diameter-800*art.eclipse.geometry.shield[0])<1e-8);assert.ok(Math.abs(b.diameter-800*art.quartz.geometry.shield[0])<1e-8);assert.ok(c.diameter>a.diameter);
});

// COMBAT 2.1: integration tests for the actual resolver, independent of the legacy turn order.
{
 const {test}=_module0,assert=_module1.default;
 const {BEASTS,ENEMIES,PLAYABLE_ACTIONS,TRIAL_SPEEDS,createBattle,act,switchBeast,freshTactics,initiativeOrder,plannedEnemyAction,effectiveSpeed,withTowerTrial,scaledBeast}= _module6;
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 const resolve=(b,action)=>{const phases=[];return {next:act(b,action,p=>phases.push(p)),phases};};
 const ready=(enemy,ally)=>{const b=createBattle(enemy,0,ally);b.tactics=freshTactics(b);return b;};
 test('COMBAT 3.0 speed catalog covers all species and trials; level contributes to SPD',()=>{
  assert.equal(Object.keys(BEASTS).length,43);assert.equal(Object.keys(TRIAL_SPEEDS).length,23);
  assert.equal(BEASTS.quartz.speed,60);assert.equal(BEASTS.harpy.speed,145);assert.equal(BEASTS.eclipse.speed,105);
  for(const [id,b] of Object.entries(BEASTS)){assert.ok(Number.isInteger(b.speed)&&b.speed>=45&&b.speed<=150);const trained=scaledBeast(id,10000);assert.equal(trained.speed,b.speed+Math.floor(Math.max(0,trained.level-b.level)/4));assert.equal(_module7.withGear(b,{weapon:'claws'}).speed,b.speed);}
  for(const t of TOWER_TRIALS){const enemy=withTowerTrial(createBattle(t.enemy),t).enemy;assert.equal(enemy.speed,TRIAL_SPEEDS[t.id]+Math.floor(Math.max(0,enemy.level-t.level)/4));}
  assert.equal(effectiveSpeed(BEASTS.eclipse,.2),126);assert.equal(effectiveSpeed(BEASTS.eclipse,-.25),79);
 });
 test('COMBAT 2.1 rejects universal guard, including direct engine calls; UI exposes only five actions',()=>{
  const b=ready('moss','aqua'),original=structuredClone(b),{next,phases}=resolve(b,'guard');assert.equal(next,b);assert.equal(phases.length,0);assert.deepEqual(b,original);
  assert.deepEqual(PLAYABLE_ACTIONS,['attack','skill','heavy','ward','weapon']);
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.doesNotMatch(app,/perform\('guard'\)|name="Защита"/);
  for(const id of Object.keys(ENEMIES))for(let energy=0;energy<=4;energy++){const x=ready(id,'aqua');x.tactics.enemyEnergy=energy;assert.notEqual(plannedEnemyAction(x),'guard');}
 });
 test('COMBAT 3.0 speed fixes the order for ordinary, defensive and heavy actions',()=>{
  const b=ready('moss','quartz');b.tactics.enemyEnergy=0;
  assert.deepEqual(resolve(b,'attack').phases.map(p=>p.side),['enemy','ally']);assert.deepEqual(resolve(b,'ward').phases.map(p=>p.side),['enemy','ally']);
  const fast=fullEnergy(ready('moss','harpy'));fast.enemyHp=fast.enemy.hp=1000;fast.tactics.enemyEnergy=0;assert.deepEqual(resolve(fast,'attack').phases.map(p=>p.side),['ally','enemy']);assert.deepEqual(resolve(fast,'heavy').phases.map(p=>p.side),['ally','enemy']);
 });
 test('COMBAT 2.1 full ties alternate even across a non-tied round and survive save/load',()=>{
  const b=ready('moss','moss');b.tactics.enemyEnergy=0;
  const first=resolve(b,'attack');assert.equal(first.phases[0].side,'enemy');assert.equal(first.next.initiativeTie,'ally');
  const second=resolve(first.next,'ward');assert.equal(second.phases[0].side,'ally');assert.equal(second.next.initiativeTie,'enemy');
  const s=_module2.freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}};s.team=['moss'];s.bag=_module4.rewardTrophy(s.bag,'moss');s.battle=second.next;
  const loaded=_module2.decodeSave(_module2.encodeSave(s));assert.deepEqual(loaded,s);
  assert.equal(initiativeOrder(loaded.battle).first,'enemy');
  const bad=structuredClone(s);bad.battle.initiativeTie='invalid';assert.throws(()=>_module2.decodeSave(_module2.encodeSave(bad)));
 });
 test('COMBAT 2.1 KO before action cancels both player and enemy skill without new cooldown or energy cost',()=>{
  const b=fullEnergy(createBattle('ember',0,'aqua',{aqua:1}));b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;
  const lost=resolve(b,'heavy');assert.equal(lost.next.status,'defeat');assert.equal(lost.next.energy,4);assert.equal(lost.next.team[0].extraCooldowns,undefined);assert.deepEqual(lost.phases.map(p=>p.side),['enemy']);
  const f=ready('moss','spark');f.enemyHp=1;f.turn=3;f.tactics.enemyEnergy=2;assert.equal(plannedEnemyAction(f),'skill');const won=resolve(f,'attack');assert.equal(won.next.status,'victory');assert.equal(won.next.tactics.enemyEnergy,2);assert.equal(won.next.tactics.enemyCd.skill,undefined);assert.deepEqual(won.phases.map(p=>p.side),['ally']);
 });
 test('COMBAT 2.1 reservation prevents energy drain from changing either locked action',()=>{
  for(const initial of [2,3]){
   const b=ready('moss','ray');b.enemyHp=b.enemy.hp=1000;b.turn=3;b.tactics.enemyEnergy=initial;
   assert.equal(plannedEnemyAction(b),'skill');const {next,phases}=resolve(b,'skill');assert.deepEqual(phases.map(p=>[p.side,p.action]),[['ally','skill'],['enemy','skill']]);assert.equal(phases[0].skillEvents.drained,initial-2);assert.equal(next.tactics.enemyEnergy,0);assert.equal(next.tactics.enemyCd.skill,2);
  }
  const b=ready('storm','aqua');b.tactics.enemyEnergy=2;b.tactics.enemyCd={heavy:1,ward:1};b.energy=b.team[0].energy=2;
  assert.equal(plannedEnemyAction(b),'skill');const {next,phases}=resolve(b,'skill');assert.deepEqual(phases.map(p=>[p.side,p.action]),[['enemy','skill'],['ally','skill']]);assert.equal(phases[0].skillEvents.drained,0);assert.equal(next.energy,0);assert.equal(next.cooldown,2);
 });
 test('COMBAT 2.1 old save restores canonical speed, expires old universal guard and preserves a one-time exact backup',()=>{
  const s=_module2.freshSnapshot('clearing');s.battle=createBattle('moss');s.battle.tactics=freshTactics(s.battle);s.battle.lastAction='guard';s.battle.tactics.enemy.guarded=true;s.battle.tactics.allies.aqua.guarded=true;
  const old=JSON.parse(JSON.stringify({schema:_module2.SAVE_SCHEMA,...s}));delete old.battle.ally.speed;delete old.battle.enemy.speed;delete old.battle.team[0].beast.speed;
  const raw=JSON.stringify(old,null,2);const restored=_module2.decodeSave(raw);assert.equal(restored.battle.ally.speed,BEASTS.aqua.speed);assert.equal(restored.battle.enemy.speed,BEASTS.moss.speed);assert.equal(restored.battle.allyHp,s.battle.allyHp);assert.equal(restored.battle.tactics.enemy.guarded,false);assert.equal(restored.battle.tactics.allies.aqua.guarded,false);
  const map=new Map([[_module2.SAVE_KEY,raw]]),port={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};assert.ok(_module2.writeSave(port,restored));const backup=_module2.SAVE_KEY+'.pre-combat-2.1';assert.equal(map.get(backup),raw);assert.ok(_module2.writeSave(port,restored));assert.equal(map.get(backup),raw);assert.deepEqual(_module2.loadSave(port).snapshot,restored);
 });
 test('COMBAT 2.1 all species pairs retain immutable input, ordered real events and valid energy over all innate actions',()=>{
  for(const ally of Object.keys(BEASTS))for(const enemy of Object.keys(ENEMIES))for(const action of ['attack','skill','heavy','ward']){
   const b=fullEnergy(ready(enemy,ally)),original=structuredClone(b),planned=plannedEnemyAction(b),order=initiativeOrder(b,action,planned);const {next,phases}=resolve(b,action);
   assert.deepEqual(b,original);assert.deepEqual(next,act(b,action));assert.ok(phases.length>=1&&phases.length<=2);assert.equal(phases[0].side,order.first);assert.equal(new Set(phases.map(p=>p.side)).size,phases.length);
   for(const p of phases){assert.notEqual(p.action,'guard');assert.ok(p.allyEnergy>=0&&p.allyEnergy<=4&&p.enemyEnergy>=0&&p.enemyEnergy<=4);if(p.action!=='skip')assert.equal(p.action,p.side==='ally'?action:planned);}
   assert.equal(phases.reduce((v,p)=>v+p.allyDelta,0),next.allyHp-b.allyHp);assert.equal(phases.reduce((v,p)=>v+p.enemyDelta,0),next.enemyHp-b.enemyHp);assert.ok(next.energy>=0&&next.energy<=4);assert.ok(next.tactics.enemyEnergy>=0&&next.tactics.enemyEnergy<=4);
  }
 });
}

// COMBAT 2.2: real round resolver, no synthetic timing substitutions.
{
 const {test}=_module0,assert=_module1.default;
 const {createBattle,act,switchBeast,freshTactics,actionCost,innateCooldown,plannedEnemyAction,BEASTS,ENEMIES,beastMoves}= _module6;
 const fixture=(id='quartz',team=[id])=>{const b=createBattle('moss',0,team);b.enemy={...b.enemy,hp:100000,attack:1,defense:10000};b.enemyHp=b.enemy.hp;b.tactics=freshTactics(b);b.tactics.enemyCd={skill:999,heavy:999,ward:999};return b;};
 test('COMBAT 2.2 all fresh teams and enemies start at two energy; heavy unavailable until charged',()=>{
  for(const id of Object.keys(BEASTS)){const b=createBattle('moss',0,[id]);assert.equal(b.energy,2);assert.equal(b.team[0].energy,2);assert.equal(freshTactics(b).enemyEnergy,2);assert.equal(act(b,'heavy'),b);}
  const b=fixture();assert.equal(act(b,'attack').energy,3);
 });
 test('COMBAT 2.2 shield expires after two rounds and cannot be renewed until four full intervening rounds',()=>{
  let b=fixture();assert.equal(actionCost(b.ally,'ward'),2);assert.equal(innateCooldown(b.ally,'ward'),4);b=act(b,'ward');assert.equal(b.energy,0);assert.equal(b.tactics.allies.quartz.shieldRounds,1);assert.equal(b.tactics.allies.quartz.shieldLock,4);assert.ok(b.tactics.allies.quartz.shield>0);assert.ok(b.tactics.allies.quartz.shield<=Math.round(b.ally.hp*.25));assert.equal(act(b,'ward'),b);
  b=act(b,'attack');assert.equal(b.tactics.allies.quartz.shield,0);assert.ok(b.log.some(l=>l.includes('время щита истекло')));
  for(let i=0;i<3;i++){assert.equal(act(b,'ward'),b);b=act(b,'attack');}assert.equal(b.tactics.allies.quartz.shieldLock,undefined);assert.notEqual(act(b,'ward'),b);
 });
 test('COMBAT 2.2 shield break does not reset lock; swap removes shield and ticks cooldown in reserve',()=>{
  let b=fixture('quartz',['quartz','aqua']);b=act(b,'ward');assert.ok(b.tactics.allies.quartz.shield);b=switchBeast(b,'aqua');assert.equal(b.tactics.allies.quartz.shield,0);assert.equal(b.tactics.allies.quartz.shieldLock,3);assert.equal(b.team[0].extraCooldowns.ward,3);b=switchBeast(b,'quartz');assert.equal(b.tactics.allies.quartz.shieldLock,2);assert.equal(act(b,'ward'),b);
  let f=fixture();f.enemy={...f.enemy,speed:1,attack:200};f=act(f,'ward');assert.equal(f.tactics.allies.quartz.shield,0);assert.equal(f.tactics.allies.quartz.shieldLock,4);
 });
 test('COMBAT 2.4 sentinel offensive slots do not create or refresh shields during lock',()=>{
  let b=fixture('sentinel');b=act(b,'ward');assert.ok(b.tactics.allies.sentinel.shield);b=act(b,'attack');b=act(b,'attack');b=act(b,'attack');assert.equal(b.tactics.allies.sentinel.shield,0);assert.equal(b.tactics.allies.sentinel.shieldLock,1);const next=act(b,'skill');assert.notEqual(next,b);assert.equal(next.tactics.allies.sentinel.shield,0);assert.equal(next.tactics.allies.sentinel.shieldLock,undefined);
 });
 test('COMBAT 2.2 enemy shield uses same cost, cap, expiry and lock',()=>{
  let b=createBattle('tide',0,'quartz');b.ally={...b.ally,attack:1};b.team[0].beast=b.ally;b.enemyHp=25;b.tactics=freshTactics(b);b.tactics.enemyCd={skill:4,heavy:4};assert.equal(plannedEnemyAction(b),'ward');b=act(b,'attack');assert.equal(b.tactics.enemyEnergy,0);assert.equal(b.tactics.enemyCd.ward,4);assert.equal(b.tactics.enemy.shieldRounds,1);assert.equal(b.tactics.enemy.shieldLock,4);b=act(b,'attack');assert.equal(b.tactics.enemy.shield,0);assert.equal(b.tactics.enemy.shieldLock,3);
 });
 test('COMBAT 2.2 timer fields survive save and old active shields are retired with exact backup',()=>{
  const s=_module2.freshSnapshot('clearing');s.battle=createBattle('stone');s.battle.tactics=freshTactics(s.battle);Object.assign(s.battle.tactics.allies.aqua,{shield:10,shieldRounds:1,shieldLock:4});assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);
  const legacy=JSON.parse(_module2.encodeSave(s));legacy.combatRules=21;delete legacy.battle.tactics.allies.aqua.shieldRounds;delete legacy.battle.tactics.allies.aqua.shieldLock;const raw=JSON.stringify(legacy);const restored=_module2.decodeSave(raw);assert.equal(restored.battle.tactics.allies.aqua.shield,0);assert.equal(restored.battle.allyHp,s.battle.allyHp);assert.equal(restored.battle.energy,s.battle.energy);
  const m=new Map([[_module2.SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(_module2.writeSave(port,restored));assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.2'),raw);
 });
 test('COMBAT 2.2 periodic damage ignores new shields and no active skill combines shield with 55% guard',()=>{
  let b=fixture();b=act(b,'ward');const hp=b.allyHp;b.tactics.allies.quartz.burn=1;b.tactics.allies.quartz.bleed=1;b=act(b,'attack');assert.equal(hp-b.allyHp,Math.round(b.ally.hp*.05)+Math.round(b.ally.hp*.04));
  for(const beast of Object.values(BEASTS))for(const m of Object.values(beastMoves(beast)))assert.ok(!(m.shield&&m.guard));
 });
}

// COMBAT 2.3: role catalog, role-dependent growth, filters and migration.
import * as combatRoles23 from '../src/game/combatRoles.ts';
{
 const {test}=_module0,assert=_module1.default;
 const {BEASTS,ENEMIES,scaledBeast,beastLevelProgress,createBattle,withTowerTrial,freshTactics,restoreHealth}= _module6;
 const {ROLE_IDS,ROLE_PROFILES,BEAST_ROLES,TRIAL_ROLES,beastRole,combatRole,roleGrowth,roleGrowthLabel}=combatRoles23;
 test('COMBAT 2.3 every species and every tower trial has exactly one canonical role',()=>{
  assert.deepEqual(Object.keys(BEAST_ROLES).sort(),Object.keys(BEASTS).sort());assert.equal(Object.keys(BEAST_ROLES).length,43);assert.equal(Object.keys(TRIAL_ROLES).length,23);
  assert.deepEqual([...new Set(Object.values(BEAST_ROLES))].sort(),[...ROLE_IDS].sort());
  for(const [id,b] of Object.entries(BEASTS)){assert.equal(combatRole(b),beastRole(id));assert.ok(ROLE_PROFILES[beastRole(id)].name);}
  assert.equal(beastRole('quartz'),'tank');assert.equal(beastRole('iron'),'berserker');assert.equal(beastRole('eclipse'),'mage');assert.equal(beastRole('moon'),'assassin');
  assert.equal(combatRole({...BEASTS.glintnewt,trial:'echo-noctyl'}),'mage');assert.equal(combatRole({...BEASTS.chimeowl,trial:'echo-cordis'}),'controller');
 });
 test('COMBAT 2.3 growth is deterministic, monotonic, distinct and never lowers legacy max HP',()=>{
  const vectors=new Set();for(const id of Object.keys(BEASTS)){
   assert.deepEqual(roleGrowth(id,1),{hp:0,attack:0,defense:0});const p=ROLE_PROFILES[beastRole(id)];assert.deepEqual(roleGrowth(id,11),{hp:p.hp,attack:p.attack,defense:p.defense});vectors.add(JSON.stringify(roleGrowth(id,11)));
   for(let level=1;level<=100;level++){const g=roleGrowth(id,level),next=roleGrowth(id,level+1);assert.ok(g.hp>=(level-1)*8);for(const k of ['hp','attack','defense']){assert.ok(Number.isInteger(g[k]));assert.ok(next[k]>=g[k]);}}
   assert.match(roleGrowthLabel(id),/За 10 уровней/);
  }assert.equal(vectors.size,6);assert.ok(ROLE_PROFILES.tank.hp>ROLE_PROFILES.assassin.hp);assert.ok(ROLE_PROFILES.tank.defense>ROLE_PROFILES.assassin.defense);assert.ok(ROLE_PROFILES.mage.attack>ROLE_PROFILES.tank.attack);
 });
 test('COMBAT 2.3 scaled stats are used by combat and equipment but wild encounters keep fixed stats',()=>{
  for(const id of Object.keys(BEASTS)){
   const base=BEASTS[id],old=structuredClone(base),scaled=scaledBeast(id,1000),g=roleGrowth(id,scaled.level);for(const k of ['hp','attack','defense'])assert.equal(scaled[k],base[k]+g[k]);assert.equal(scaled.speed,base.speed+Math.floor(Math.max(0,scaled.level-base.level)/4));
   const b=createBattle('moss',1000,id);assert.deepEqual(b.ally,{...scaled,gear:undefined});assert.equal(b.allyHp,scaled.hp);assert.deepEqual(b.enemy,ENEMIES.moss);assert.deepEqual(base,old);
   const geared=_module7.withGear(scaled,{weapon:'claws'});assert.equal(geared.hp,scaled.hp);assert.equal(geared.speed,scaled.speed);assert.ok(geared.attack>scaled.attack);
  }
 });
 test('COMBAT 2.3 role filters compose with element and ownership without revealing unknown beasts',()=>{
  const p={xp:0,defeated:['moss','ember','quartz','moon'],cards:['aqua','moss','ember','quartz','moon'],beastXp:{}};
  const f={element:'all',rarity:'all',teamOnly:false,query:'',sort:'collection',role:'support'};
  assert.deepEqual(_module15.filterCollection(p,['aqua'],f),['aqua','moss']);assert.deepEqual(_module15.filterCollection(p,['aqua'],{...f,element:'nature'}),['moss']);assert.deepEqual(_module15.filterCollection(p,['aqua'],{...f,teamOnly:true}),['aqua']);
  const bf={query:'',state:'all',element:'all',rarity:'all',role:'tank'};assert.deepEqual(_module9.filterBestiary(p,bf),['quartz']);assert.deepEqual(_module9.filterBestiary(p,{...bf,state:'unknown'}),[]);
 });
 test('COMBAT 2.4 migrates COMBAT22 rules, preserving HP, energy and exact backup while retiring non-tank shields',()=>{
  const s=_module2.freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}};s.bag=_module4.rewardTrophy(s.bag,'moss');s.health={aqua:92,moss:0};s.battle=createBattle('ember',s.progress,s.team,s.health);s.battle.tactics=freshTactics(s.battle);Object.assign(s.battle.tactics.allies.aqua,{shield:10,shieldRounds:1,shieldLock:4});
  const old=JSON.parse(_module2.encodeSave(s));old.combatRules=22;for(const b of [old.battle.ally,old.battle.team[0].beast]){b.hp=92;b.attack=18;b.defense=6;}
  const raw=JSON.stringify(old,null,2);const loaded=_module2.decodeSave(raw);assert.equal(loaded.battle.ally.hp,94);assert.equal(loaded.battle.allyHp,92);assert.equal(loaded.health.aqua,92);assert.equal(loaded.health.moss,0);assert.equal(loaded.battle.tactics.allies.aqua.shield,0);assert.equal(loaded.battle.tactics.allies.aqua.shieldLock,4);assert.deepEqual(loaded.progress,s.progress);assert.equal(loaded.battle.energy,s.battle.energy);
  const m=new Map([[_module2.SAVE_KEY,raw]]),port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(_module2.writeSave(port,loaded));assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.3'),raw);assert.equal(JSON.parse(m.get(_module2.SAVE_KEY)).combatRules,210);assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.4'),raw);assert.ok(_module2.writeSave(port,loaded));assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.3'),raw);assert.deepEqual(_module2.loadSave(port).snapshot,loaded);
 });
 test('COMBAT 2.3 level-up changes maximum but does not heal, and zero health stays zero',()=>{
  const h={aqua:44,quartz:0};assert.equal(_module6.currentHp('aqua',1000,h),44);assert.equal(_module6.currentHp('quartz',1000,h),0);assert.equal(restoreHealth(['aqua'],1000,h).aqua,scaledBeast('aqua',1000).hp);
 });
}

// COMBAT 2.4: individual kits, status clocks and equipment tactics.
{
 const {test}=_module0,assert=_module1.default;
 const {BEASTS,act,createBattle,freshTactics,initiativeOrder,statusSpeed,actionCost,situationalPower}= _module6;
 const {MOVES,emptyCombat,validCombat}= _module16;
 const {beastRole}=combatRoles23;
 const fixture=(id,gear={})=>{const b=createBattle('stone',gear.weapon?xpBetweenLevels(1,50):0,id,{}, {[id]:gear});b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:150};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};return b;};
 test('COMBAT 2.4 exactly five catalog tanks have shields; all other ward slots are tactical',()=>{
  const shielded=[];for(const [id,b] of Object.entries(BEASTS)){const kit=MOVES[id];assert.equal(Object.keys(kit).length,3);for(const m of Object.values(kit))assert.ok(!m.guard);if(kit.ward.shield){shielded.push(id);assert.equal(beastRole(id),'tank');assert.equal(actionCost(b,'ward'),2);assert.ok(kit.ward.shield>=.15&&kit.ward.shield<=.25);}else{assert.notEqual(beastRole(id),'tank');assert.equal(actionCost(b,'ward'),id==='dawnstag'?3:1);assert.ok(Object.values(kit).every(m=>!m.shield));}}
  assert.deepEqual(shielded.sort(),['basalt','frostgolem','mossstag','obsidian','quartz','sentinel','stargolem','tide']);
 });
 test('COMBAT 2.4 haste changes initiative for exactly two following rounds',()=>{
  let b=fixture('spark');assert.equal(initiativeOrder(b,'attack','attack').first,'enemy');b=act(b,'ward');assert.equal(b.tactics.allies.spark.haste,2);assert.equal(statusSpeed(b.ally,b.tactics.allies.spark),168);assert.equal(initiativeOrder(b,'attack','attack').first,'ally');b=act(b,'attack');assert.equal(b.tactics.allies.spark.haste,1);b=act(b,'attack');assert.equal(b.tactics.allies.spark.haste,undefined);assert.equal(initiativeOrder(b,'attack','attack').first,'enemy');
 });
 test('COMBAT 2.4 slowing changes initiative only after the current action order',()=>{
  let b=fixture('storm');b.enemy.speed=140;assert.equal(initiativeOrder(b,'attack','attack').first,'enemy');b=act(b,'ward');assert.equal(b.tactics.enemy.slow,2);assert.equal(statusSpeed(b.enemy,b.tactics.enemy),105);assert.equal(initiativeOrder(b,'attack','attack').first,'ally');b=act(b,'attack');assert.equal(b.tactics.enemy.slow,1);b=act(b,'attack');assert.equal(b.tactics.enemy.slow,undefined);
 });
 test('COMBAT 2.4 rage is spent by a single attack, not sustained indefinitely',()=>{
  let b=fixture('iron');b=act(b,'ward');assert.equal(b.tactics.allies.iron.rage,30);assert.equal(b.tactics.allies.iron.rageRounds,2);const base=_module6.combatDamage(b.ally,b.enemy,1),hp=b.enemyHp;b=act(b,'attack');assert.equal(hp-b.enemyHp,Math.round(base*1.3));assert.equal(b.tactics.allies.iron.rage,undefined);const h=b.enemyHp;b=act(b,'attack');assert.equal(h-b.enemyHp,base);
 });
 test('COMBAT 2.4 counter is one reaction and consumes its state',()=>{
  let b=fixture('stone');b.enemy={...b.enemy,speed:1};const hp=b.enemyHp;b=act(b,'ward');assert.equal(hp-b.enemyHp,Math.round(b.ally.attack*.45));assert.equal(b.tactics.allies.stone.counter,undefined);assert.ok(b.log.some(x=>x.includes('контратака')));
 });
 test('COMBAT 2.4 conditional attack multipliers require appropriate status or low health',()=>{
  const s=emptyCombat();for(const [id,status,bonus] of [['quartz','slow',.25]]){const m=MOVES[id].heavy;assert.equal(situationalPower(m,s,100,100),m.power);assert.equal(situationalPower(m,{...s,[status]:1},100,100),m.power*(1+bonus));}
  const m=MOVES.moon.heavy;assert.equal(situationalPower(m,s,31,100),m.power);assert.equal(situationalPower(m,s,30,100),m.power*1.35);
 });
 test('COMBAT 3.0 five weapons retain their distinct tactics',()=>{
  const {weaponTactic}= _module7;for(const [id,key,value] of [['claws','bleed',2],['fang','execute',.25],['hammer','pierce',.4],['runeblade','exploit',.2],['facetTalon','slow',2]]){assert.equal(weaponTactic({weapon:id})[key],value);}
  let b=fixture('aqua',{weapon:'facetTalon'});b=act(b,'weapon');assert.equal(b.tactics.enemy.slow,2);
 });
 test('COMBAT 2.4 save roundtrip and new status validation',()=>{
  const s=_module2.freshSnapshot('clearing');s.battle=createBattle('moss');s.battle.tactics=freshTactics(s.battle);const t=s.battle.tactics.allies.aqua;Object.assign(t,{haste:2,slow:1,rage:30,rageRounds:2,counter:45,counterRounds:1});assert.ok(validCombat(t,s.battle.ally.hp));assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);assert.ok(!validCombat({...t,haste:99},s.battle.ally.hp));assert.ok(!validCombat({...t,rageRounds:undefined},s.battle.ally.hp));
 });
}

// COMBAT 2.5: consumable marks, reactions, real round ordering and persistence.
{
 const {test}=_module0,assert=_module1.default;
 const {act,createBattle,freshTactics,switchBeast,statusSpeed,combatDamage,plannedEnemyAction}= _module6;
 const {MOVES,emptyCombat,validCombat}= _module16;
 const fixture=(id,gear={})=>{const b=fullEnergy(createBattle('stone',gear.weapon?xpBetweenLevels(1,50):0,id,{}, {[id]:gear}));b.enemy={...b.enemy,hp:5000,attack:1,defense:20,speed:30};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};return b;};
 const resolve=(b,action)=>{const phases=[];const next=act(b,action,p=>phases.push(p));return {next,phases,own:phases.find(p=>p.side==='ally')};};
 test('COMBAT 2.5 overload consumes wet mark and adds exactly 35% direct damage',()=>{
  const b=fixture('spark');b.tactics.enemy.wet=2;const before=structuredClone(b),{next,own}=resolve(b,'skill');assert.equal(own.skillEvents.reaction,'Перегрузка');assert.equal(-own.enemyDelta,Math.round(combatDamage(b.ally,b.enemy,MOVES.spark.skill.power,true)*1.35));assert.equal(next.tactics.enemy.wet,undefined);assert.deepEqual(b,before);assert.equal(resolve(fixture('spark'),'skill').own.skillEvents.reaction,undefined);
 });
 test('COMBAT 2.5 shatter bypasses armor, not shields, and does not also apply old conditional bonus',()=>{
  const b=fixture('quartz');b.tactics.enemy.chill=2;b.tactics.enemy.slow=2;b.tactics.enemy.shield=10;b.tactics.enemy.shieldRounds=2;const {next,own}=resolve(b,'heavy');assert.equal(own.skillEvents.reaction,'Раскол');const expected=combatDamage(b.ally,{...b.enemy,defense:b.enemy.defense*.7},MOVES.quartz.heavy.power,true);assert.equal(-own.enemyDelta,expected-10);assert.equal(own.enemyShieldDelta,-10);assert.equal(next.tactics.enemy.chill,undefined);assert.equal(next.tactics.enemy.slow,1);
 });
 test('COMBAT 2.5 rend consumes bleeding and multiplies direct damage only once',()=>{
  const b=fixture('iron');b.tactics.enemy.bleed=2;const {next,own}=resolve(b,'heavy');assert.equal(own.skillEvents.reaction,'Рваная рана');assert.equal(-own.enemyDelta,Math.round(combatDamage(b.ally,b.enemy,MOVES.iron.heavy.power,true)*1.3));assert.equal(next.tactics.enemy.bleed,0);assert.equal(resolve(fixture('iron'),'heavy').own.skillEvents.reaction,undefined);
 });
 test('COMBAT 2.5 ignite consumes thorn mark and creates one three-action burn pool',()=>{
  const b=fixture('ember');b.tactics.enemy.thornMark=2;b.tactics.enemy.burn=1;const {next,own}=resolve(b,'skill');assert.equal(own.skillEvents.reaction,'Воспламенение');assert.equal(own.enemyCombat.burn,3);assert.equal(next.tactics.enemy.thornMark,undefined);assert.equal(next.tactics.enemy.burn,2);assert.equal(own.enemyCombat.thornMark,undefined);
 });
 test('COMBAT 2.5 eclipse consumes dark mark, gives 40% and returns one energy',()=>{
  const b=fixture('eclipse');b.tactics.enemy.darkMark=2;const {next,own}=resolve(b,'heavy');assert.equal(own.skillEvents.reaction,'Поглощение');assert.equal(-own.enemyDelta,Math.round(combatDamage(b.ally,b.enemy,MOVES.eclipse.heavy.power,true)*1.4));assert.equal(next.energy,2);assert.equal(next.tactics.enemy.darkMark,undefined);
 });
 test('COMBAT 2.5 actual team setup and voluntary switch preserve mark for lightning followup',()=>{
  let b=createBattle('stone',0,['aqua','spark']);b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:30};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};b=act(b,'skill');assert.equal(b.tactics.enemy.wet,3);assert.equal(b.energy,0);b=switchBeast(b,'spark');assert.equal(b.tactics.enemy.wet,2);assert.equal(b.energy,2);const {next,own}=resolve(b,'skill');assert.equal(own.skillEvents.reaction,'Перегрузка');assert.equal(next.tactics.enemy.wet,undefined);assert.equal(next.energy,0);
 });
 test('COMBAT 2.5 marks age in reserve, refresh without stacking, and chill modifies next initiative',()=>{
  let b=fixture('frost');b=act(b,'skill');assert.equal(b.tactics.enemy.chill,3);assert.equal(statusSpeed(b.enemy,b.tactics.enemy),Math.round(b.enemy.speed*.85));b=act(b,'attack');assert.equal(b.tactics.enemy.chill,2);b=act(b,'attack');assert.equal(b.tactics.enemy.chill,1);b=act(b,'skill');assert.equal(b.tactics.enemy.chill,3);for(let i=0;i<3;i++)b=act(b,'attack');assert.equal(b.tactics.enemy.chill,undefined);
  let s=createBattle('stone',0,['aqua','moss']);s.tactics=freshTactics(s);Object.assign(s.tactics.allies.aqua,{wet:2,bleed:2});const hp=s.allyHp;s=switchBeast(s,'moss');assert.equal(s.tactics.allies.aqua.wet,1);assert.equal(s.tactics.allies.aqua.bleed,1);s=act(s,'attack');assert.equal(s.tactics.allies.aqua.wet,undefined);assert.equal(s.tactics.allies.aqua.bleed,0);assert.equal(s.team[0].hp,hp);
 });
 test('COMBAT 2.5 cleanse removes all new marks and freezes do not activate unexecuted reactions',()=>{
  const b=fixture('aqua');Object.assign(b.tactics.allies.aqua,{wet:3,chill:2,thornMark:1,darkMark:2});const n=act(b,'ward');for(const k of ['wet','chill','thornMark','darkMark'])assert.equal(n.tactics.allies.aqua[k],undefined);
  const c=fixture('spark');c.tactics.enemy.wet=2;c.tactics.allies.spark.freeze=1;c.tactics.allies.spark.freezeLock=3;const {next,own}=resolve(c,'skill');assert.equal(own.action,'skip');assert.equal(own.skillEvents.reaction,undefined);assert.equal(next.energy,4);assert.equal(next.tactics.enemy.wet,1);
 });
 test('COMBAT 2.5 equipment can complete shatter and rend, no reaction from a plain basic hit',()=>{
  for(const [weapon,mark,expected] of [['hammer','chill','Раскол'],['fang','bleed','Рваная рана']]){const b=fixture('aqua',{weapon});b.tactics.enemy[mark]=2;assert.equal(resolve(b,'weapon').own.skillEvents.reaction,expected);assert.equal(resolve(b,'attack').own.skillEvents.reaction,undefined);}
 });
 test('COMBAT 2.5 enemy uses the same reaction rules and observes public pre-round marks',()=>{
  let b=createBattle('spark',0,'tide');b.tactics=freshTactics(b);b.tactics.enemyEnergy=2;b.tactics.allies.tide.wet=3;b.enemy={...b.enemy,attack:100};b.team[0].hp=b.allyHp=300;assert.equal(plannedEnemyAction(b),'skill');const phases=[];const n=act(b,'attack',p=>phases.push(p));const p=phases.find(p=>p.side==='enemy');assert.equal(p.skillEvents.reaction,'Перегрузка');assert.equal(n.tactics.allies.tide.wet,undefined);
 });
 test('COMBAT 2.5 marks roundtrip with exact old backup and reject malformed timers',()=>{
  const s=_module2.freshSnapshot('clearing');s.battle=createBattle('moss');s.battle.tactics=freshTactics(s.battle);Object.assign(s.battle.tactics.enemy,{wet:3,chill:1,thornMark:2,darkMark:2});assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);for(const invalid of [-1,0,4,.5,'2'])assert.ok(!validCombat({...emptyCombat(),wet:invalid},55));const old=structuredClone(s);for(const k of ['wet','chill','thornMark','darkMark'])delete old.battle.tactics.enemy[k];const raw=JSON.stringify({...JSON.parse(_module2.encodeSave(old)),combatRules:24});assert.deepEqual(_module2.decodeSave(raw),old);const map=new Map([[_module2.SAVE_KEY,raw]]);assert.ok(_module2.writeSave({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},s));assert.equal(map.get(_module2.SAVE_KEY+'.pre-combat-2.5'),raw);
 });
}

// COMBAT 2.6 — two active allies, committed plans, target selection and presentation snapshots.
{
 const {test}=_module0,assert=_module1.default;
 const {createDuoBattle,resolveDuoRound,legalDuoAction,selectDuoFighter,duoEnemyPlan,normalizeSquad,toggleSquad,freshTactics,actionCost,PLAYABLE_ACTIONS,BEASTS,ENEMIES,extraCooldown,act,switchBeast,claimVictory}= _module6;
 const fixture=(ids=['aqua','spark'])=>{const b=createDuoBattle('stone',0,ids);b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:30};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};return b;};
 const resolve=(b,plan)=>{const phases=[];const next=resolveDuoRound(b,plan,p=>phases.push(p));return {next,phases};};
 test('COMBAT 2.6 squad has two unique owned selections; legacy roster can be normalized',()=>{
  assert.deepEqual(normalizeSquad(['aqua','aqua','moss','spark']),['aqua','moss']);
  const cards=['aqua','moss','spark'];let t=toggleSquad(['aqua'],'moss',cards);assert.deepEqual(t,['aqua','moss']);assert.deepEqual(toggleSquad(t,'spark',cards),t);assert.deepEqual(toggleSquad(t,'moss',cards),['aqua']);assert.deepEqual(toggleSquad(['aqua'],'aqua',cards),['aqua']);assert.deepEqual(toggleSquad(['aqua'],'quartz',cards),['aqua']);
 });
 test('COMBAT 2.6 both allies start deployed and each gets one independent action per round',()=>{
  const b=fixture(),before=structuredClone(b),{next,phases}=resolve(b,{aqua:'attack',spark:'attack'});
  assert.equal(b.duo,true);assert.deepEqual(b.deployed,['aqua','spark']);assert.deepEqual(b,before);assert.equal(next.turn,b.turn+1);assert.deepEqual(phases.map(p=>p.side),['ally','ally','enemy']);assert.deepEqual(phases.slice(0,2).map(p=>p.allyId),['spark','aqua']);assert.ok(phases.every(p=>p.allies.aqua&&p.allies.spark));assert.equal(next.team[0].energy,4);assert.equal(next.team[1].energy,4);assert.equal(next.tactics.enemyEnergy,3);assert.equal(phases[0].allies.aqua.energy,2);assert.equal(phases[0].allies.spark.energy,4);assert.equal(phases[1].allies.aqua.energy,4);
 });
 test('COMBAT 2.6 selecting a fighter never advances time or changes the enemy plan',()=>{
  const b=fixture(),p=duoEnemyPlan(b),next=selectDuoFighter(b,'spark');assert.equal(next.activeId,'spark');assert.equal(next.turn,b.turn);assert.deepEqual(next.team,b.team);assert.deepEqual(duoEnemyPlan(next),p);assert.equal(switchBeast(b,'spark'),b);assert.equal(act(b,'attack'),b);
 });
 test('COMBAT 2.6 plans are atomic and reject missing, dead, unknown, guard and unaffordable actions',()=>{
  const b=fixture();let calls=0;for(const plan of [{aqua:'attack'},{aqua:'attack',spark:'heavy'},{aqua:'guard',spark:'attack'},{aqua:'attack',spark:'attack',moss:'attack'},{aqua:'weapon',spark:'attack'}])assert.equal(resolveDuoRound(b,plan,()=>calls++),b);assert.equal(calls,0);assert.ok(!legalDuoAction(b,'moss','attack'));const c=createDuoBattle('stone',0,['aqua','spark'],{spark:0});assert.deepEqual(c.deployed,['aqua']);assert.equal(resolveDuoRound(c,{aqua:'attack',spark:'attack'}),c);assert.notEqual(resolveDuoRound(c,{aqua:'attack'}),c);
 });
 test('COMBAT 2.6 water and lightning combo without a switch, using two actual rounds',()=>{
  let b=fixture();let r=resolve(b,{aqua:'skill',spark:'attack'});assert.equal(r.next.tactics.enemy.wet,3);assert.equal(r.next.team[0].energy,0);assert.equal(r.next.team[1].energy,4);r=resolve(r.next,{aqua:'attack',spark:'skill'});assert.equal(r.phases.find(p=>p.side==='ally'&&p.allyId==='spark').skillEvents.reaction,'Перегрузка');assert.equal(r.next.tactics.enemy.wet,undefined);assert.equal(r.next.team[1].energy,2);assert.equal(r.next.turn,3);
 });
 test('COMBAT 2.6 initiative supports same-round setup and reaction when setup is faster',()=>{
  const b=fixture();b.team[0].beast={...b.team[0].beast,speed:160};b.ally=b.team[0].beast;const {next,phases}=resolve(b,{aqua:'skill',spark:'skill'});assert.equal(phases[0].allyId,'aqua');assert.equal(phases[1].allyId,'spark');assert.equal(phases[1].skillEvents.reaction,'Перегрузка');assert.equal(next.tactics.enemy.wet,undefined);assert.equal(next.team[0].cooldown,2);assert.equal(next.team[1].cooldown,2);
 });
 test('COMBAT 3.0 speed determines shield timing and its duration ticks once per round',()=>{
  let b=fixture(['quartz','spark']);let {next,phases}=resolve(b,{quartz:'ward',spark:'attack'});assert.equal(phases[0].allyId,'spark');assert.equal(next.tactics.allies.quartz.shieldRounds,1);assert.equal(next.team[0].extraCooldowns.ward,4);b=next;assert.ok(!legalDuoAction(b,'quartz','ward'));next=resolveDuoRound(b,{quartz:'attack',spark:'attack'});assert.equal(next.tactics.allies.quartz.shield,0);assert.equal(next.team[0].extraCooldowns.ward,3);
 });
 test('COMBAT 2.6 lethal enemy hit cancels only defeated ally action, preserves energy and cooldown',()=>{
  const b=fixture();b.enemy={...b.enemy,attack:60,speed:300};b.team[1].hp=1;const p=duoEnemyPlan(b);assert.equal(p.target,'spark');const {next,phases}=resolve(b,{aqua:'skill',spark:'skill'});assert.equal(phases[0].side,'enemy');assert.equal(phases[0].allyId,'spark');assert.equal(next.team[1].hp,0);assert.equal(next.team[1].energy,2);assert.equal(next.team[1].cooldown,0);assert.ok(phases.some(p=>p.side==='ally'&&p.allyId==='aqua'));assert.ok(!phases.some(p=>p.side==='ally'&&p.allyId==='spark'));assert.equal(next.activeId,'aqua');assert.equal(next.status,'active');assert.notEqual(resolveDuoRound(next,{aqua:'attack'}),next);
 });
 test('COMBAT 2.10 burn cannot cancel a committed action before its end-round tick',()=>{
  const b=fixture();b.enemy={...b.enemy,attack:30,speed:100};b.team[1].hp=1;b.tactics.allies.spark.burn=1;assert.equal(duoEnemyPlan(b).target,'spark');const {next,phases}=resolve(b,{aqua:'attack',spark:'attack'});assert.equal(phases[0].allyId,'spark');assert.equal(phases[0].action,'attack');assert.equal(next.team[1].hp,0);const hit=phases.find(p=>p.side==='enemy'&&!p.endRound);assert.equal(hit.allyId,'spark');assert.ok(hit.allyDelta<0);assert.equal(phases.filter(p=>p.side==='enemy'&&!p.endRound).length,1);
 });
 test('COMBAT 2.6 first ally kill cancels later actions, rewards deployed team once',()=>{
  const b=fixture();b.enemyHp=1;const {next,phases}=resolve(b,{aqua:'skill',spark:'skill'});assert.equal(next.status,'victory');assert.equal(phases.length,1);assert.equal(phases[0].allyId,'spark');assert.equal(next.team[0].energy,2);assert.equal(next.team[0].cooldown,0);assert.equal(next.team[1].energy,0);assert.equal(next.team[1].cooldown,2);assert.deepEqual(next.deployed,['aqua','spark']);assert.equal(resolveDuoRound(next,{aqua:'attack',spark:'attack'}),next);
 });
 test('COMBAT 2.6 new duo save roundtrip and pre-update backup; legacy duel remains legacy',()=>{
  const s=_module2.freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}};s.team=['aqua','moss'];s.bag=_module4.rewardTrophy(s.bag,'moss');s.battle=createDuoBattle('ember',s.progress,s.team,s.health);assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);s.battle=resolveDuoRound(s.battle,{aqua:'attack',moss:'attack'});assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);const legacy={...s,battle:_module6.createBattle('ember',s.progress,s.team,s.health)},old=JSON.stringify({...JSON.parse(_module2.encodeSave(legacy)),combatRules:25});assert.deepEqual(_module2.decodeSave(old),legacy);const m=new Map([[_module2.SAVE_KEY,old]]);assert.ok(_module2.writeSave({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},s));assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.6'),old);assert.equal(_module2.decodeSave(m.get(_module2.SAVE_KEY)).battle.duo,true);
 });
 test('COMBAT 2.6 public target planner and round invariants for every catalog enemy and ally pair',()=>{
  const ids=Object.keys(BEASTS), enemies=Object.keys(ENEMIES);let count=0;
  for(const enemy of enemies)for(let i=0;i<ids.length;i++){
   const pair=[ids[i],ids[(i+7)%ids.length]],b=createDuoBattle(enemy,0,pair);const plan={};for(const id of pair){const legal=PLAYABLE_ACTIONS.filter(a=>legalDuoAction(b,id,a));plan[id]=legal[(i+count)%legal.length];}
   const p=duoEnemyPlan(b);assert.deepEqual(duoEnemyPlan(selectDuoFighter(b,pair[1])),p);const {next,phases}=resolve(b,plan);assert.notEqual(next,b);assert.ok(phases.length>=1&&phases.length<=6);assert.ok(phases.filter(p=>p.side==='enemy'&&!p.endRound).length<=1);for(const f of next.team){assert.ok(f.hp>=0&&f.hp<=f.beast.hp);assert.ok(f.energy>=0&&f.energy<=4);assert.ok(f.cooldown>=0);assert.ok(phases.filter(p=>p.side==='ally'&&!p.endRound&&p.allyId===f.id).length<=1);assert.ok(phases.filter(p=>p.side==='ally'&&p.endRound&&p.allyId===f.id).length<=1);}assert.ok(next.enemyHp>=0&&next.enemyHp<=next.enemy.hp);assert.ok(next.tactics.enemyEnergy>=0&&next.tactics.enemyEnergy<=4);count++;
  }assert.equal(count,ids.length*enemies.length);
 });
 test('COMBAT 2.6 collection has no legacy team strip, battle renders separate allies and VFX',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),app=read('src/App.tsx'),collection=read('src/components/Collection.tsx');assert.doesNotMatch(collection,/className="team-strip"|Назначить ведущим|Резерв \$/);assert.match(collection,/Отряд: \{team.length\}\/2/);assert.match(app,/battle.duo\?battle.team.map\(f=>/);assert.match(styleSource(),/\.battle-screen \.duo-arena\{grid-template-columns: minmax\(0,1fr\) minmax\(0,1fr\) minmax\(0,1.3fr\)/);assert.match(read('src/components/CinematicBattleFx.tsx'),/phase.allyId\?stages.find/);
 });
}
{
 const {test}=_module0,assert=_module1.default;
 const {createDuoBattle,resolveDuoRound,legalDuoAction,freshTactics,PLAYABLE_ACTIONS,BEASTS,ENEMIES}= _module6;
 test('COMBAT 2.6 formerly switching passives affect a live companion once, not the current initiative',()=>{
  const b=createDuoBattle('stone',0,['gale','glacier']);b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:30};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};const phases=[];const n=resolveDuoRound(b,{gale:'attack',glacier:'attack'},p=>phases.push(p));assert.equal(n.tactics.allies.gale.used,true);assert.equal(n.tactics.allies.glacier.used,true);assert.equal(n.team[1].energy,4);assert.equal(n.tactics.allies.gale.haste,2);assert.equal(phases[0].allies.glacier.energy,3);assert.ok(phases[0].passives.some(x=>x.includes('Попутный ветер')));const later=resolveDuoRound(n,{gale:'attack',glacier:'attack'});assert.equal(later.tactics.allies.gale.haste,1);assert.equal(later.team[1].energy,4);
 });
 test('COMBAT 2.6 60 complete encounters terminate with bounded legal actions',()=>{
  const ids=Object.keys(BEASTS), enemies=Object.keys(ENEMIES);let count=0,wins=0,losses=0;
  for(const enemy of enemies)for(const pair of [['aqua','moss'],[ids[(count+7)%ids.length],ids[(count+19)%ids.length]]]){
   let b=createDuoBattle(enemy,0,pair);let turns=0;
   while(b.status==='active'&&turns<100){const plan={};for(const f of b.team.filter(x=>x.hp>0)){plan[f.id]=legalDuoAction(b,f.id,'skill')?'skill':'attack';}const n=resolveDuoRound(b,plan);assert.notEqual(n,b);b=n;turns++;}
   assert.notEqual(b.status,'active');if(b.status==='victory')wins++;else losses++;count++;
  }assert.equal(count,enemies.length*2);assert.ok(wins&&losses);
 });
}

{
 const {test}=_module0,assert=_module1.default;
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 test('COMBAT 2.6 all eleven tower trials resolve duo turns with their existing profiles',()=>{
  assert.equal(TOWER_TRIALS.length,23);
  for(const trial of TOWER_TRIALS){const b=_module6.withTowerTrial(_module6.createDuoBattle(trial.enemy,800,['quartz','eclipse']),trial);const plan={quartz:'ward',eclipse:'skill'},phases=[];const n=_module6.resolveDuoRound(b,plan,p=>phases.push(p));assert.notEqual(n,b);assert.equal(n.enemy.trial,trial.id);assert.ok(phases.length>=1&&phases.length<=6);assert.ok(phases.filter(p=>p.side==='enemy'&&!p.endRound).length<=1);assert.ok(n.enemyHp>=0&&n.enemyHp<=b.enemy.hp);}
 });
}


// COMBAT 2.6.1: presentation regression for the recorded two-ally combat.
{
 const {test}=_module0,assert=_module1.default;
 const {battleStageGeometry,contactReach,meleeRoute}=await import('../src/components/battleStage.ts');
 const {battleBeastScale}=await import('../src/components/beastScale.ts');
 test('COMBAT 2.6.1 far and near allies have independent contact distances in both directions',()=>{
  const far={x:300,floor:410,reach:68},near={x:800,floor:422,reach:91},enemy={x:1500,floor:422,reach:83};
  const a=meleeRoute(far,enemy,near,440),b=meleeRoute(near,enemy,far,440),c=meleeRoute(enemy,far,near,440),d=meleeRoute(enemy,near,far,440);
  assert.ok(a.x>b.x+400);assert.equal(a.y,12);assert.equal(b.y,0);assert.ok(a.bypass<0&&c.bypass<0);assert.equal(b.bypass,0);assert.equal(d.bypass,0);
  assert.equal(c.y,-12);assert.ok(c.x<d.x-400);
  for(const [from,to,path] of [[far,enemy,a],[near,enemy,b],[enemy,far,c],[enemy,near,d]]){
   assert.ok(Math.abs(Math.abs(to.x-from.x-path.x)-(from.reach+to.reach*.92))<1e-8);assert.equal(from.floor+path.y,to.floor);
  }
 });
 test('COMBAT 2.6.1 contact reach uses visible species front, paths never overshoot center',()=>{
  for(const [w,h] of [[500,260],[285,220],[110,160]])for(const a of Object.keys(_module6.BEASTS))for(const b of Object.keys(_module6.BEASTS)){
   const g=battleStageGeometry(w,h,battleBeastScale(a),a),k=battleStageGeometry(w,h,battleBeastScale(b),b);
   const from={x:0,floor:g.ground,reach:contactReach(g.bodyWidth,a)},to={x:w+8,floor:k.ground,reach:contactReach(k.bodyWidth,b)};
   const r=meleeRoute(from,to,undefined,h);assert.ok(r.x>=0&&r.x<=to.x);assert.equal(r.bypass,0);assert.equal(r.y,0);
  }
  const art=JSON.parse(_module8.readFileSync(new URL('../production/creature-art/preview66/manifest.json',import.meta.url)));for(const id of ['quartz','eclipse'])assert.equal(contactReach(300,id),300*art[id].geometry.contact);
 });
 test('COMBAT 2.6.1 phase slot selects both enemy and fallback projectile geometry without rewriting ally path',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),s=read('src/components/BattleFx.tsx'),a=read('src/App.tsx'),c=read('src/styles/battle-effects.scss');
  assert.match(a,/data-effect-ally=\{battle.duo&&battle.team.findIndex\(f=>f.id===effectAllyId\)===1/);
  assert.match(s,/allies.forEach\(\(ally,index\)=>/);assert.match(s,/allyStages\[index\].style.setProperty/);assert.match(s,/\[arenaRef,roster,enemyId,enemyTrial\]/);
  for(const slot of [0,1]){assert.ok(c.includes(`data-effect-ally="${slot}"`));assert.ok(c.includes(`--enemy-approach:var(--pair-${slot}-enemy-approach)`));assert.ok(c.includes(`--shot-dx:var(--pair-${slot}-shot-dx)`));}
 });
}

// COMBAT 2.7: four boss encounters, persistent telegraphs and counterplay.
{
 const {test}=_module0,assert=_module1.default;
 const {createDuoBattle,createBattle,withTowerTrial,resolveDuoRound,freshTactics,legalDuoAction}= _module6;
 const {towerTrial}=await import('../src/game/towerTrials.ts');
 const {bossKind,bossState,bossPhase,bossWarning,bossChargeLimit,bossInterruptDamage,advanceBoss,validBossState,BOSS_RULES}=await import('../src/game/bossMechanics.ts');
 const cases=[['thorn','thornwarden','thorn'],['aether',null,'aether'],['chimeowl','echo-cordis','cordis'],['glintnewt','echo-noctyl','noctyl']];
 const fixture=(kind='aether',ids=['quartz','tide'])=>{const [enemy,trial]=cases.find(x=>x[2]===kind);let b=createDuoBattle(enemy,0,ids);if(trial)b=withTowerTrial(b,towerTrial(trial));b.enemy={...b.enemy,hp:5000,attack:65,defense:500};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=2;return b;};
 const armed=b=>({...b,enemy:{...b.enemy,speed:1},boss:{...bossState(b),charge:3,ready:true}});
 const plan=b=>Object.fromEntries(b.team.filter(f=>f.hp>0).map(f=>[f.id,'attack']));
 const resolve=(b,p=plan(b))=>{const phases=[];const next=resolveDuoRound(b,p,x=>phases.push(x));return {next,phases};};
 test('COMBAT 2.7 only four boss identities have phases; collectible and legacy battles do not',()=>{
  for(const [enemy,trial,kind] of cases){const b=fixture(kind);assert.equal(bossKind(b.enemy),kind);assert.equal(bossState(b).phase,1);assert.ok(bossWarning(b));assert.equal(bossState({...b,duo:undefined}),undefined);if(trial)assert.equal(bossState(createDuoBattle(enemy,0,['aqua'])),undefined);}
  assert.equal(bossState(createBattle('aether')),undefined);assert.equal(bossState(withTowerTrial(createDuoBattle('veilram',0,['aqua']),towerTrial('echo-prism-warden'))),undefined);
 });
 test('COMBAT 2.7 warning is one full round ahead; phase thresholds never regress after healing',()=>{
  const b=fixture();let s=bossState(b);for(let i=0;i<3;i++){s=advanceBoss(b,s,plan(b),5000,true,0);assert.equal(s.ready,i===2);}
  assert.match(bossWarning({...b,boss:s}).title,/Готовит/);assert.equal(bossPhase(3500,5000),2);assert.equal(bossPhase(1500,5000),3);
  const crossed=advanceBoss(b,bossState(b),plan(b),3500,true,0);assert.equal(crossed.phase,2);assert.equal(crossed.ready,true);const recovered=advanceBoss(b,crossed,plan(b),4000,false,0);assert.equal(recovered.phase,2);assert.equal(recovered.recovery,1);assert.equal(recovered.ready,false);assert.equal(advanceBoss(b,recovered,plan(b),4000,true,0).charge,0);
 });
 test('COMBAT 2.7 each boss special hits both actual ally IDs, consumes one boss action and no normal energy',()=>{
  for(const [,,kind] of cases){let b=armed(fixture(kind));const before=structuredClone(b);const {next,phases}=resolve(b);assert.deepEqual(b,before);const hits=phases.filter(p=>p.side==='enemy');assert.deepEqual(hits.map(p=>p.allyId),['quartz','tide']);assert.ok(hits.every(p=>p.title===BOSS_RULES[kind].title&&p.action==='heavy'&&p.allyDelta<0));assert.equal(hits[0].allies.tide.hp,b.team[1].hp);assert.equal(hits[1].allies.quartz.hp,next.team[0].hp);assert.equal(next.tactics.enemyEnergy,2);assert.equal(next.tactics.enemyCd.heavy,undefined);assert.equal(next.boss.recovery,1);assert.equal(next.boss.ready,false);assert.equal(next.turn,b.turn+1);}
 });
 test('COMBAT 2.7 charge is interrupted by HP damage or freeze; no extra normal action',()=>{
  let b=armed(fixture());b.enemy={...b.enemy,hp:500,defense:0};b.enemyHp=500;const r=resolve(b);assert.ok(b.enemyHp-r.next.enemyHp>=bossInterruptDamage(b.enemy));assert.equal(r.phases.filter(p=>p.side==='enemy').length,1);assert.match(r.phases.at(-1).title,/сорвано/);assert.equal(r.next.tactics.enemyEnergy,2);
  b=armed(fixture());b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=3;const frozen=resolve(b);assert.equal(frozen.phases.filter(p=>p.side==='enemy').length,1);assert.equal(frozen.phases.at(-1).action,'skip');assert.match(frozen.phases.at(-1).title,/сорвано/);assert.equal(frozen.next.boss.recovery,1);
 });
 test('COMBAT 2.7 special targets only live allies, and an enemy killed before its action cannot cast',()=>{
  let b=armed(fixture());b.team[0].hp=0;let r=resolve(b);assert.deepEqual(r.phases.filter(p=>p.side==='enemy').map(p=>p.allyId),['tide']);
  b=armed(fixture());b.enemyHp=1;r=resolve(b);assert.equal(r.next.status,'victory');assert.ok(!r.phases.some(p=>p.side==='enemy'));assert.ok(!Object.hasOwn(r.next,'boss'));
 });
 test('COMBAT 2.7 thorn mark and cleanse, seal shield pierce, chorus drain and echo vulnerability differ',()=>{
  let b=armed(fixture('thorn'));b.tactics.allies.quartz.thornMark=3;let r=resolve(b);assert.equal(r.next.tactics.allies.quartz.bleed,1);assert.equal(r.next.tactics.allies.quartz.thornMark,undefined);assert.equal(r.next.tactics.allies.tide.bleed,0);
  b=armed(fixture());Object.assign(b.tactics.allies.quartz,{shield:100,shieldRounds:2,shieldLock:3});r=resolve(b);assert.ok(r.phases.find(p=>p.side==='enemy'&&p.allyId==='quartz').skillEvents.pierced>0);
  b=armed(fixture('cordis'));r=resolve(b);assert.equal(r.next.team[0].energy,3);assert.equal(r.next.team[1].energy,3);
  b=armed(fixture('noctyl'));r=resolve(b);assert.equal(r.next.tactics.allies.quartz.vulnerable,1);assert.equal(r.next.tactics.allies.tide.vulnerable,1);
 });
 test('COMBAT 2.7 repeated team patterns build resonance faster and echo is capped',()=>{
  const b=fixture('cordis'),s={...bossState(b),charge:1,lastPattern:'attack,attack'};
  const varied=advanceBoss(b,s,{quartz:'skill',tide:'attack'},5000,true,0),repeat=advanceBoss(b,s,plan(b),5000,true,0);assert.ok(repeat.ready);assert.ok(!varied.ready);
  const n=fixture('noctyl'),echo=advanceBoss(n,bossState(n),plan(n),5000,true,99999);assert.equal(echo.echo,Math.round(n.enemy.attack*.65));assert.ok(validBossState(echo,n));assert.ok(!validBossState({...echo,echo:9999},n));assert.ok(!validBossState({...echo,ready:true},n));assert.ok(!validBossState({...echo,phase:0},n));
 });
 test('COMBAT 2.7 80 complete boss encounters terminate; legal plans, no duplicated ally turns',()=>{
  const ids=Object.keys(_module6.BEASTS);let count=0;
  for(const [enemy,trial] of cases)for(let i=0;i<20;i++){let b=createDuoBattle(enemy,0,[ids[i],ids[(i+9)%ids.length]]);if(trial)b=withTowerTrial(b,towerTrial(trial));let turns=0;while(b.status==='active'&&turns<100){const p={};for(const f of b.team.filter(x=>x.hp>0)){p[f.id]=['heavy','skill','attack'].find(k=>legalDuoAction(b,f.id,k));}const r=resolve(b,p);assert.notEqual(r.next,b);assert.ok(r.phases.length<=7);for(const f of b.team)assert.ok(r.phases.filter(x=>x.side==='ally'&&!x.endRound&&x.allyId===f.id).length<=1);b=r.next;turns++;}assert.notEqual(b.status,'active');count++;}assert.equal(count,80);
 });
}

// COMBAT 2.7: boss state and telegraphed squad attacks.
{
 const {test}=_module0,assert=_module1.default;
 const {createDuoBattle,createBattle,withTowerTrial,resolveDuoRound,freshTactics}= _module6;
 const {bossKind,bossState,bossPhase,bossWarning,bossChargeLimit,bossInterruptDamage,advanceBoss,validBossState,BOSS_RULES}=await import('../src/game/bossMechanics.ts');
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 const make=(kind)=>{
  const t=TOWER_TRIALS.find(t=>t.id===({thorn:'thornwarden',cordis:'echo-cordis',noctyl:'echo-noctyl',star:'star-crown'}[kind]));
  let b=createDuoBattle(t?.enemy??'aether',0,['aqua','moss']);if(t)b=withTowerTrial(b,t);
  return b;
 };
 const fixture=(kind)=>{
  let b=make(kind);b.enemy={...b.enemy,hp:1000,attack:30,defense:10};b.enemyHp=1000;
  b.team=b.team.map(f=>({...f,beast:{...f.beast,hp:1000,attack:1,defense:0},hp:1000}));b.ally=b.team[0].beast;b.allyHp=1000;
  b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:3,heavy:3,ward:3};
  return b;
 };
 const ready=b=>({...b,enemy:{...b.enemy,speed:1},boss:{...bossState(b),charge:bossChargeLimit(bossState(b).phase),ready:true}});
 test('Boss phase registry includes five identities; legacy fights remain unchanged',()=>{
  for(const kind of Object.keys(BOSS_RULES)){const b=make(kind);assert.equal(bossKind(b.enemy),kind);assert.equal(bossState(b).phase,1);assert.ok(bossWarning(b));}
  for(const id of ['thorn','stone','moss','glintnewt','chimeowl'])assert.equal(bossState(createDuoBattle(id,0,['aqua'])),undefined);
  assert.equal(bossState(createBattle('aether')),undefined);
 });
 test('COMBAT 2.7 exact phase thresholds and no regression after healing',()=>{
  assert.deepEqual([701,700,301,300].map(h=>bossPhase(h,1000)),[1,2,2,3]);
  const b=fixture('aether'),s=bossState(b),plan={aqua:'attack',moss:'attack'};
  const n=advanceBoss(b,s,plan,700,true,0);assert.equal(n.phase,2);assert.equal(n.ready,true);
  const k=advanceBoss(b,n,plan,900,false,0);assert.equal(k.phase,2);assert.equal(k.recovery,1);
  assert.equal(advanceBoss(b,k,plan,300,true,0).phase,3);
 });
 test('All registered telegraphed attacks hit both living allies once and enter recovery',()=>{
  for(const kind of Object.keys(BOSS_RULES)){
   const b=ready(fixture(kind)),phases=[];
   if(kind==='thorn')b.tactics.allies.aqua.thornMark=3;
   if(kind==='noctyl')b.boss.echo=10;
   assert.match(bossWarning(b).title,/Готовит/);
   const n=resolveDuoRound(b,{aqua:'attack',moss:'attack'},p=>phases.push(p));
   const hits=phases.filter(p=>p.side==='enemy');assert.deepEqual(hits.map(p=>p.allyId),['aqua','moss']);
   assert.ok(hits.every(p=>p.title===BOSS_RULES[kind].title&&p.allyDelta<0));
   assert.ok(n.team.every(f=>f.hp<1000&&f.hp>0));assert.equal(n.boss.recovery,1);assert.equal(n.boss.ready,false);
   assert.equal(n.tactics.enemyEnergy,0);
   if(kind==='thorn'){assert.equal(n.tactics.allies.aqua.bleed,1);assert.equal(n.tactics.allies.moss.bleed,0);assert.equal(n.tactics.allies.aqua.thornMark,undefined);}
   if(kind==='cordis'||kind==='star')assert.ok(n.team.every(f=>f.energy===3));
   if(kind==='noctyl')assert.ok(n.team.every(f=>n.tactics.allies[f.id].vulnerable===1));
  }
 });
 test('COMBAT 2.7 freeze or enough HP loss cancels the telegraphed attack',()=>{
  for(const how of ['freeze','damage']){
   const b=ready(fixture('aether')),phases=[];
   if(how==='freeze')b.tactics.enemy.freeze=1;
   else {b.team[0].beast.attack=200;b.ally=b.team[0].beast;}
   const n=resolveDuoRound(b,{aqua:'attack',moss:'attack'},p=>phases.push(p));
   assert.ok(n.log.some(l=>l.includes('подготовка сорвана')));assert.ok(n.team.every(f=>f.hp===1000));
   assert.equal(phases.filter(p=>p.side==='enemy'&&p.action==='skip').length,1);assert.equal(n.boss.recovery,1);
  }
 });
 test('COMBAT 2.7 Cordis punishes repeated team patterns, Noctyl caps stored echo',()=>{
  const b=fixture('cordis'),s=bossState(b),plan={aqua:'attack',moss:'attack'};
  const a=advanceBoss(b,s,plan,1000,true,0);assert.equal(a.charge,1);
  assert.equal(advanceBoss(b,a,plan,1000,true,0).ready,true);
  assert.equal(advanceBoss(b,a,{aqua:'skill',moss:'attack'},1000,true,0).charge,2);
  const e=fixture('noctyl'),n=advanceBoss(e,bossState(e),plan,1000,true,9999);
  assert.equal(n.echo,Math.round(e.enemy.attack*.65));assert.ok(validBossState(n,e));
  assert.ok(!validBossState({...n,echo:n.echo+1},e));assert.ok(!validBossState({...n,ready:true},e));
 });
 test('COMBAT 2.7 solo survivor only receives one special hit',()=>{
  const b=ready(fixture('cordis'));b.team[1].hp=0;const phases=[];
  const n=resolveDuoRound(b,{aqua:'attack'},p=>phases.push(p));
  assert.equal(phases.filter(p=>p.side==='enemy').length,1);assert.equal(n.team[1].hp,0);
 });
}

// COMBAT 2.8: difficulty is encounter-local and frozen at entry.
{
 const {test}=_module0,assert=_module1.default;
 const {balanceDuoEncounter,duoEnemyStats}=await import('../src/game/encounterBalance.ts');
 const {TOWER_TRIALS}=await import('../src/game/towerTrials.ts');
 const {createDuoBattle,createBattle,withTowerTrial,resolveDuoRound,ENEMIES,BEASTS,claimVictory,captureResult,initialProgress}= _module6;
 test('COMBAT 2.8 all thirty wild enemies and eleven trials receive bounded encounter stats without mutating catalog',()=>{
  const old=structuredClone(BEASTS),encounters=[...Object.keys(ENEMIES).map(id=>createDuoBattle(id,0,['aqua','moss'])),...TOWER_TRIALS.map(t=>withTowerTrial(createDuoBattle(t.enemy,0,['aqua','moss']),t))];assert.equal(encounters.length,65);
  for(const b of encounters){const before=structuredClone(b),n=balanceDuoEncounter(b);assert.deepEqual(b,before);assert.equal(n.encounterBalance,28);assert.equal(n.enemyHp,n.enemy.hp);assert.ok(n.enemy.hp>b.enemy.hp&&n.enemy.hp<=Math.round(b.enemy.hp*2.5));assert.ok(n.enemy.attack>=b.enemy.attack&&n.enemy.attack<=Math.round(b.enemy.attack*1.53));assert.equal(n.enemy.defense,b.enemy.defense);assert.equal(n.enemy.speed,b.enemy.speed);assert.deepEqual(n.team,b.team);assert.equal(balanceDuoEncounter(n),n);assert.deepEqual(n.enemy,duoEnemyStats(b.enemy));}assert.deepEqual(BEASTS,old);
 });
 test('COMBAT 2.8 solo, legacy and wounded squad starts do not scale; difficulty does not change after a casualty',()=>{
  for(const b of [createBattle('iron',0,['aqua','moss']),createDuoBattle('iron',0,['aqua']),createDuoBattle('iron',0,['aqua','moss'],{moss:0})])assert.equal(balanceDuoEncounter(b),b);
  const b=balanceDuoEncounter(createDuoBattle('iron',0,['aqua','moss']));b.team[1].hp=0;const n=resolveDuoRound(b,{aqua:'attack'});assert.notEqual(n,b);assert.equal(n.encounterBalance,28);assert.deepEqual(n.enemy,b.enemy);assert.equal(balanceDuoEncounter(n),n);
 });
 test('COMBAT 2.8 same reward and capture for same encounter independent of scaling',()=>{
  const b=createDuoBattle('moss',0,['aqua','moss']),n=balanceDuoEncounter(b);const a={...b,status:'victory',enemyHp:0},c={...n,status:'victory',enemyHp:0};assert.equal(captureResult(initialProgress,a,0),captureResult(initialProgress,c,0));assert.deepEqual(claimVictory(initialProgress,a,0),claimVictory(initialProgress,c,0));
 });
 test('COMBAT 2.8 both actual game entry points apply profile only after trial substitution',()=>{const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.match(app,/balanceDuoEncounter\(createDuoBattle\(e.id/);assert.match(app,/balanceDuoEncounter\(withTowerTrial\(createDuoBattle\(trial.enemy/);});
 test('COMBAT 2.8 matched balance sample terminates and rewards skill use over basic spam against bosses',async()=>{const {simulate,breakdown}=await import('../scripts/simulate-combat.mjs');const rows=simulate(balanceDuoEncounter);assert.equal(rows.length,5196);assert.ok(rows.every(r=>r.status==='victory'||r.status==='defeat'));const stats=breakdown(rows);assert.ok(stats.tactical_boss.winPct>stats.basic_boss.winPct+20);assert.ok(stats.tactical_normal.winPct>stats.basic_normal.winPct);assert.ok(stats.tactical_boss.medianRounds>stats.tactical_normal.medianRounds);});
}

// COMBAT 2.9: preview is pure and shares the resolver's initiative snapshot.
{
 const {previewDuoRound,skillComboHint}=await import('../src/game/roundPreview.ts');
 const {duoInitiative,createDuoBattle,resolveDuoRound,legalDuoAction,PLAYABLE_ACTIONS}= _module6;
 const fixture=()=>{const b=createDuoBattle('stone',0,['aqua','spark']);b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:30};b.enemyHp=5000;b.tactics=_module6.freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};return b;};
 test('COMBAT 2.9 incomplete and illegal plans never show a ranked queue',()=>{
  const b=fixture(),before=structuredClone(b);const p=previewDuoRound(b,{aqua:'skill'});assert.equal(p.complete,false);assert.deepEqual(p.pending.map(f=>f.id),['spark']);assert.equal(p.combos.length,0);assert.equal(previewDuoRound(b,{aqua:'skill',spark:'heavy'}).complete,false);assert.deepEqual(b,before);
 });
 test('COMBAT 2.9 complete queue matches actual initiative for all legal plans and speed modifiers',()=>{
  for(const haste of [0,2])for(const slow of [0,2]){const b=fixture();b.tactics.allies.aqua.haste=haste;b.tactics.allies.spark.slow=slow;for(const a of PLAYABLE_ACTIONS)for(const c of PLAYABLE_ACTIONS){if(!legalDuoAction(b,'aqua',a)||!legalDuoAction(b,'spark',c))continue;const plan={aqua:a,spark:c},before=structuredClone(b),p=previewDuoRound(b,plan),phases=[];assert.equal(p.complete,true);const n=resolveDuoRound(b,plan,x=>phases.push(x));assert.notEqual(n,b);assert.equal(phases[0].log.find(l=>l.startsWith('Инициатива:')),`Инициатива: ${p.entries.map(e=>e.beast.name).join(' → ')}.`);assert.deepEqual(b,before);}}
 });
 test('COMBAT 2.9 combo hint respects order, existing mark, and frozen setup',()=>{
  const b=fixture();const plan={aqua:'skill',spark:'skill'};assert.equal(previewDuoRound(b,plan).combos.length,0);b.team[0].beast={...b.team[0].beast,speed:200};const p=previewDuoRound(b,plan);assert.equal(p.combos[0].reaction,'overload');assert.equal(p.combos[0].source,'aqua');b.tactics.allies.aqua.freeze=1;assert.equal(previewDuoRound(b,plan).combos.length,0);b.tactics.enemy.wet=3;assert.equal(previewDuoRound(b,plan).combos[0].source,null);assert.match(skillComboHint(b,'spark','skill'),/метка есть/);
 });
 test('COMBAT 2.9 ties and boss charge use the same queue as resolution',async()=>{
  const b=fixture();b.enemy={...b.enemy,speed:100};for(const f of b.team)f.beast={...f.beast,speed:100};b.tactics.enemyEnergy=0;b.initiativeTie='enemy';assert.equal(duoInitiative(b,{aqua:'attack',spark:'attack'}).entries[0].id,null);b.initiativeTie='ally';assert.equal(duoInitiative(b,{aqua:'attack',spark:'attack'}).entries[0].id,'aqua');const {bossState}=await import('../src/game/bossMechanics.ts');const boss=createDuoBattle('aether',0,['aqua','spark']);boss.boss={...bossState(boss),charge:3,ready:true};const p=previewDuoRound(boss,{aqua:'attack',spark:'attack'});assert.equal(p.bossReady,true);assert.equal(p.entries.find(e=>e.id===null).title,'Небесный разлом');assert.deepEqual(p.entries.map(e=>e.speed),p.entries.map(e=>e.speed).sort((a,b)=>b-a));
 });
 test('COMBAT 2.9 dead allies excluded from planning and preview',()=>{const b=fixture();b.team[1].hp=0;assert.equal(previewDuoRound(b,{aqua:'attack'}).complete,true);assert.equal(previewDuoRound(b,{aqua:'attack'}).entries.length,2);assert.equal(previewDuoRound(b,{aqua:'attack',spark:'attack'}).complete,false);});
}

// COMBAT 2.10 — symmetric energy, end-round ticks and migration.
{
 const {test}=_module0,assert=_module1.default;
 const {createDuoBattle,createBattle,act,resolveDuoRound,freshTactics,DUO_ATTACK_ENERGY}= _module6;
 const fixture=()=>{const b=createDuoBattle('stone',0,['aqua','spark']);b.enemy={...b.enemy,hp:5000,attack:1,defense:0,speed:30};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};return b;};
 const plan={aqua:'attack',spark:'attack'};
 test('COMBAT 2.10 basic attack restores three energy symmetrically, capped at four, no passive regeneration',()=>{
  const b=fixture();b.team[0].energy=0;b.energy=0;b.team[1].energy=1;const n=resolveDuoRound(b,plan);assert.equal(DUO_ATTACK_ENERGY,3);assert.equal(n.team[0].energy,3);assert.equal(n.team[1].energy,4);assert.equal(n.tactics.enemyEnergy,3);const legacy=createBattle('stone',0,['aqua']);assert.equal(act(legacy,'attack').energy,3);
  const c=fixture(),m=resolveDuoRound(c,{aqua:'skill',spark:'skill'});assert.equal(m.team[0].energy,0);assert.equal(m.team[1].energy,0);
 });
 test('COMBAT 2.10 periodic damage and healing tick once after all planned actions including frozen fighter',()=>{
  const b=fixture();b.team[0].hp=50;b.allyHp=50;Object.assign(b.tactics.allies.aqua,{burn:2,bleed:2,regen:2,freeze:1,freezeLock:3,shield:80,shieldRounds:2});b.tactics.enemy.burn=2;const phases=[];const before=structuredClone(b),n=resolveDuoRound(b,plan,p=>phases.push(p));assert.deepEqual(b,before);assert.equal(phases.find(p=>p.allyId==='aqua'&&p.side==='ally'&&!p.endRound).action,'skip');const ticks=phases.filter(p=>p.endRound);assert.ok(ticks.length>=2);assert.ok(phases.slice(phases.findIndex(p=>p.endRound)).every(p=>p.endRound));const a=ticks.find(p=>p.side==='ally'&&p.allyId==='aqua');assert.deepEqual(a.turnEffects,['burn','bleed','regen']);assert.equal(a.allyDelta,-4);assert.equal(a.allyShieldDelta,0);assert.equal(n.tactics.allies.aqua.burn,1);assert.equal(n.tactics.allies.aqua.bleed,1);assert.equal(n.tactics.allies.aqua.regen,1);assert.equal(n.tactics.enemy.burn,1);assert.equal(n.team[0].energy,2);assert.ok(ticks.every(p=>!p.attack&&p.action==='skip'));
 });
 test('COMBAT 2.10 a newly applied periodic effect ticks in application round regardless of initiative',()=>{
  const b=fixture();b.team[0].beast={..._module6.BEASTS.ember};b.team[0].id='ember';b.activeId='ember';b.ally=b.team[0].beast;b.team[0].hp=b.ally.hp;b.allyHp=b.ally.hp;b.deployed=['ember','spark'];b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;b.tactics.enemyCd={skill:99,heavy:99,ward:99};const phases=[];const n=resolveDuoRound(b,{ember:'skill',spark:'attack'},p=>phases.push(p));assert.notEqual(n,b);const ticks=phases.filter(p=>p.endRound&&p.side==='enemy');assert.equal(ticks.length,1);assert.ok(ticks[0].turnEffects.includes('burn'));assert.equal(ticks[0].enemyDelta,-Math.round(b.enemy.hp*.05));
 });
 test('COMBAT 2.10 direct victory stops subsequent periodic effects; end-round deaths resolved before victory',()=>{
  const b=fixture();b.enemyHp=1;b.tactics.allies.aqua.burn=1;b.team[0].hp=1;b.allyHp=1;let phases=[];let n=resolveDuoRound(b,plan,p=>phases.push(p));assert.equal(n.status,'victory');assert.equal(n.team[0].hp,1);assert.equal(phases.filter(p=>p.endRound).length,0);
  const c=fixture();c.team.forEach(f=>{f.hp=1;f.beast={...f.beast,defense:999}});c.ally=c.team[0].beast;c.allyHp=1;c.enemyHp=500;c.tactics.allies.aqua.burn=1;c.tactics.allies.spark.bleed=1;c.tactics.enemy.burn=1;c.enemy={...c.enemy,attack:0};c.tactics.enemy.freeze=1;phases=[];n=resolveDuoRound(c,plan,p=>phases.push(p));assert.equal(n.status,'defeat');assert.ok(n.team.every(f=>f.hp===0));assert.equal(phases.filter(p=>p.endRound&&p.side==='ally').length,2);
 });
 test('COMBAT 2.10 old save retains battle and exact rollback bytes; new rules marker',()=>{
  const s=_module2.freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}};s.team=['aqua','moss'];s.bag=_module4.rewardTrophy(s.bag,'moss');s.battle=createDuoBattle('ember',s.progress,s.team,s.health);s.battle.tactics=freshTactics(s.battle);s.battle.tactics.allies.aqua.burn=2;const raw=JSON.stringify({...JSON.parse(_module2.encodeSave(s)),combatRules:28});assert.deepEqual(_module2.decodeSave(raw),s);const m=new Map([[_module2.SAVE_KEY,raw]]);const port={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(_module2.writeSave(port,s));assert.equal(m.get(_module2.SAVE_KEY+'.pre-combat-2.10'),raw);assert.equal(JSON.parse(m.get(_module2.SAVE_KEY)).combatRules,210);assert.deepEqual(_module2.decodeSave(m.get(_module2.SAVE_KEY)),s);
 });
}

// V0.8.4 — individual development (separate from summoner talents).
{
 const {test}=_module0,assert=_module1.default;
 const {beastTalentPoints,beastTalentRanks,availableBeastTalentPoints,learnBeastTalent,resetBeastTalents,validBeastTalents,talentPower,BEAST_TALENT_PATHS}=await import('../src/game/beastTalents.ts');
 const {BEASTS,scaledBeast,beastLevelProgress,createDuoBattle,resolveDuoRound,duoInitiative,freshTactics,claimVictory}= _module6;
 const {withGear,gearStats}= _module7;
 const {actionDetails}= _module20;
 const learn=(p,id,path,n=1)=>{for(let i=0;i<n;i++)p=learnBeastTalent(p,id,path,false);return p;};
 const fixture=()=>{const s=_module2.freshSnapshot('clearing');s.progress={xp:440,cards:['aqua','iron'],defeated:['iron'],beastXp:{aqua:440,iron:840}};s.team=['iron','aqua'];s.health={iron:101,aqua:60};return s;};
 test('V0.8.4 deterministic talent budget and independent allocation for each of the 31 beasts',()=>{
  assert.deepEqual([1,4,5,9,10,14,15,20,25,30,40].map(beastTalentPoints),[0,0,1,1,2,2,3,4,5,6,6]);
  const cards=Object.keys(BEASTS),p={xp:0,cards,defeated:[],beastXp:Object.fromEntries(cards.map(id=>[id,(BEASTS[id].level-1)*40]))};assert.equal(cards.length,43);
  let n=p;for(const id of cards){const budget=availableBeastTalentPoints(n,id);let used=0;for(const path of BEAST_TALENT_PATHS)for(let i=0;i<4;i++){const prev=n;n=learn(n,id,path);if(n!==prev)used++;}assert.equal(used,budget);assert.equal(availableBeastTalentPoints(n,id),0);}assert.ok(validBeastTalents(n.beastTalents,n));assert.equal(p.beastTalents,undefined);
 });
 test('V0.8.4 points are capped, cannot be shared, and in-battle edits are rejected',()=>{
  const p=fixture().progress;assert.equal(beastLevelProgress('iron',p).level,22);assert.equal(availableBeastTalentPoints(p,'iron'),4);let n=learn(p,'iron','power',3);assert.equal(learn(n,'iron','power'),n);assert.equal(learnBeastTalent(n,'iron','tempo',true),n);assert.equal(learn(n,'moss','power'),n);assert.equal(learn(n,'iron','unknown'),n);n=learn(n,'iron','tempo');assert.equal(learn(n,'iron','resilience'),n);assert.equal(availableBeastTalentPoints(n,'iron'),0);assert.deepEqual(beastTalentRanks(n,'aqua'),{power:0,resilience:0,tempo:0});assert.equal(resetBeastTalents(n,'iron',true),n);assert.deepEqual(resetBeastTalents(n,'iron',false),p);
 });
 test('V0.8.4 talent stats, armor mastery, HP and initiative use the same actual fighter stats',()=>{
  const p=fixture().progress,base=scaledBeast('iron',p);const power=learn(p,'iron','power',3),res=learn(p,'iron','resilience',3),tempo=learn(p,'iron','tempo',3);
  const a=scaledBeast('iron',power),r=scaledBeast('iron',res),t=scaledBeast('iron',tempo);assert.equal(a.attack,base.attack+6);assert.equal(r.defense,base.defense+6);assert.equal(t.speed,base.speed+9);assert.equal(a.hp,base.hp);assert.equal(r.hp,base.hp);assert.equal(t.hp,base.hp);assert.equal(withGear(r,{armor:'armor'}).defense,r.defense+gearStats('armor').defense+3);assert.equal(withGear(r,{}).defense,r.defense);
  const b=createDuoBattle('stone',tempo,['iron'],{iron:101});b.enemy={...b.enemy,speed:80};assert.equal(b.team[0].hp,101);assert.equal(duoInitiative(b,{iron:'attack'},{target:'iron',action:'attack'}).entries[0].id,'iron');const plain=createDuoBattle('stone',p,['iron']);plain.enemy={...plain.enemy,speed:80};assert.equal(duoInitiative(plain,{iron:'attack'},{target:'iron',action:'attack'}).entries[0].id,null);
 });
 test('V0.8.4 innate and weapon mastery change actual direct damage and tooltip, not basic attack multiplier or cost',()=>{
  const p=fixture().progress;
  for(const [path,action] of [['power','skill'],['tempo','weapon']]){
   const n=learn(p,'iron',path,3),b=createDuoBattle('stone',n,['iron'],{}, {iron:{weapon:'claws'}});b.enemy={...b.enemy,hp:5000,defense:0,speed:1};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=2;
   const old=structuredClone(b);delete old.team[0].beast.talentRanks;old.ally=old.team[0].beast;
   const phases=[],basePhases=[];resolveDuoRound(b,{iron:action},x=>phases.push(x));resolveDuoRound(old,{iron:action},x=>basePhases.push(x));const hit=phases.find(x=>x.side==='ally'&&!x.endRound),plain=basePhases.find(x=>x.side==='ally'&&!x.endRound);assert.ok(hit.enemyDelta<plain.enemyDelta,`${path} must increase actual direct damage`);assert.equal(hit.allyEnergy,plain.allyEnergy);assert.equal(talentPower(b.ally,'attack'),1);assert.equal(talentPower(b.ally,action),1.08);assert.notEqual(actionDetails('iron',action,b.ally.gear,0,false,{actor:b.ally,target:b.enemy}),actionDetails('iron',action,old.ally.gear,0,false,{actor:old.ally,target:old.enemy}));
  }
 });
 test('V0.8.4 talents persist through victory, save/load, old save migration and rollback',()=>{
  const s=fixture(),base=_module2.encodeSave(s),legacy=JSON.parse(base);delete legacy.developmentRules;const raw=JSON.stringify(legacy);assert.deepEqual(_module2.decodeSave(raw),s);s.progress=learn(s.progress,'iron','power',3);s.progress=learn(s.progress,'iron','tempo');const b=createDuoBattle('moss',s.progress,s.team,s.health);s.battle=b;assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);const won={...b,status:'victory',enemyHp:0};const next=claimVictory(s.progress,won,0);assert.deepEqual(next.beastTalents,s.progress.beastTalents);assert.equal(next.beastXp.moss,0);const map=new Map([[_module2.SAVE_KEY,raw]]);assert.ok(_module2.writeSave({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},s));assert.equal(map.get(_module2.SAVE_KEY+'.pre-v0.8.4'),raw);assert.equal(JSON.parse(map.get(_module2.SAVE_KEY)).developmentRules,1);
 });
 test('V0.8.4 save validator rejects forged ranks, unknown beasts, overspending and wrong shapes',()=>{
  const s=fixture();for(const invalid of [{iron:{power:4,resilience:0,tempo:0}},{iron:{power:3,resilience:2,tempo:0}},{iron:{power:1.5,resilience:0,tempo:0}},{iron:{power:1,resilience:0}},{moss:{power:1,resilience:0,tempo:0}},{iron:{power:1,resilience:0,tempo:0,extra:0}},null,[]]){const bad={...s,progress:{...s.progress,beastTalents:invalid}};assert.throws(()=>_module2.decodeSave(_module2.encodeSave(bad)));}
 });
 test('V0.8.4 collection wires a dedicated talent panel to guarded progress commands',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),collection=read('src/components/Collection.tsx'),panel=read('src/components/BeastTalentsPanel.tsx'),app=read('src/App.tsx');assert.match(collection,/changeTab\('talents'\)/);assert.match(collection,/locked=\{!!battle\}/);assert.match(panel,/Подтвердить сброс/);assert.match(app,/if\(collection&&!battle\)setProgress\(p=>learnBeastTalent/);assert.match(app,/if\(collection&&!battle\)setProgress\(p=>resetBeastTalents/);
 });
}

// V0.8.4.1 — personal upgrades of individual innate skills.
{
 const {test}=_module0,assert=_module1.default;
 const {MASTERY_SLOTS,MASTERY_CHOICES,masteryPoints,masteryFor,availableMasteryPoints,masteryOptions,setSkillMastery,validSkillMastery}=await import('../src/game/skillMastery.ts');
 const {BEASTS,MOVES,XP_REWARDS,scaledBeast,beastMoves,innateCooldown,actionCost,createDuoBattle,createBattle,act,resolveDuoRound,legalDuoAction,freshTactics,claimVictory}= _module6;
 const {actionDetails}= _module20;
 const {cardPresentation}=await import('../src/game/cardPresentation.ts');
 const fixture=(id='iron')=>{const s=_module2.freshSnapshot('clearing');s.progress={xp:XP_REWARDS[id],cards:['aqua',id],defeated:[id],beastXp:{aqua:0,[id]:(BEASTS[id].level-1)*40}};s.team=[id];return s;};
 const choose=(p,id,slot,kind)=>setSkillMastery(p,id,slot,kind,false);
 const controlled=(b)=>{b.enemy={...b.enemy,hp:5000,defense:0,speed:1};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemy.freeze=1;b.tactics.enemy.freezeLock=2;return fullEnergy(b);};
 test('V0.8.4.1 all 93 catalog slots, 184 offered choices and protected skills are validated',()=>{
  const ids=Object.keys(BEASTS);const p={xp:0,cards:ids,defeated:[],beastXp:Object.fromEntries(ids.map(id=>[id,(BEASTS[id].level-1)*40+100000]))};
  const counts={damage:0,effect:0,tempo:0};let excluded=0;
  for(const id of ids)for(const slot of MASTERY_SLOTS){const opts=masteryOptions(id,slot);if(!Object.keys(opts).length)excluded++;const baseline=scaledBeast(id,p),raw=MOVES[id][slot];
   for(const kind of MASTERY_CHOICES){const q=choose(p,id,slot,kind);if(!opts[kind]){assert.equal(q,p);continue;}counts[kind]++;assert.ok(validSkillMastery(q.beastSkillMastery,q));const b=scaledBeast(id,q),m=beastMoves(b)[slot];assert.equal(actionCost(b,slot),actionCost(baseline,slot));assert.equal(m.shield,raw.shield);assert.equal(m.mark,raw.mark);assert.equal(m.drain,raw.drain);if(raw.effect==='freeze')assert.equal(m.duration,raw.duration);assert.equal(m.name,raw.name);assert.equal(innateCooldown(b,slot),innateCooldown(baseline,slot)-(kind==='tempo'?1:0));if(kind==='damage')assert.equal(m.power,raw.power*1.1);else assert.equal(m.power,raw.power);assert.equal(beastMoves(baseline)[slot],raw);}
   if(raw.shield)assert.deepEqual(opts,{});
   if(raw.effect==='freeze'||raw.drain||['frost','storm'].includes(id))assert.equal(opts.tempo,undefined);
  }
  assert.deepEqual(counts,{damage:100,effect:48,tempo:108});assert.equal(excluded,10);assert.equal(ids.length*MASTERY_SLOTS.length,129);
 });
 test('V0.8.4.1 all 184 upgrade variants execute their chosen action in real rounds',()=>{
  const ids=Object.keys(BEASTS),p={xp:0,cards:ids,defeated:[],beastXp:Object.fromEntries(ids.map(id=>[id,(BEASTS[id].level-1)*40+100000]))};let count=0;
  for(const id of ids)for(const slot of MASTERY_SLOTS)for(const kind of MASTERY_CHOICES){if(!masteryOptions(id,slot)[kind])continue;const q=choose(p,id,slot,kind),b=controlled(createDuoBattle('moss',q,[id]));b.team[0].hp=b.allyHp=Math.floor(b.ally.hp/2);const original=structuredClone(b),phases=[];const n=resolveDuoRound(b,{[id]:slot},phase=>phases.push(phase));const hit=phases.find(x=>x.side==='ally'&&!x.endRound);assert.ok(hit,`${id} ${slot} ${kind}`);assert.equal(hit.action,slot);assert.equal(slot==='skill'?n.cooldown:n.team[0].extraCooldowns[slot],innateCooldown(b.ally,slot));assert.ok(n.energy>=0&&n.energy<=4);assert.ok(n.allyHp>=0&&n.allyHp<=b.ally.hp);assert.ok(n.enemyHp<=b.enemy.hp);assert.deepEqual(b,original);count++;}
  assert.equal(count,256);
 });
 test('V0.8.4.1 personal mastery points, replacement, removal, battle locks and talent independence',()=>{
  assert.deepEqual([1,9,10,19,20,29,30,40].map(masteryPoints),[0,0,1,1,2,2,3,3]);const p=fixture().progress;assert.equal(availableMasteryPoints(p,'iron'),2);let n=choose(p,'iron','skill','damage');n=choose(n,'iron','ward','effect');assert.equal(availableMasteryPoints(n,'iron'),0);assert.equal(choose(n,'iron','heavy','tempo'),n);assert.equal(setSkillMastery(n,'iron','skill','tempo',true),n);assert.equal(setSkillMastery(n,'iron','skill',null,true),n);assert.equal(choose(n,'aqua','skill','damage'),n);assert.equal(choose(n,'moss','skill','damage'),n);assert.equal(choose(n,'iron','unknown','damage'),n);assert.equal(choose(n,'iron','skill','invalid'),n);n=choose(n,'iron','skill','effect');assert.equal(availableMasteryPoints(n,'iron'),0);assert.deepEqual(masteryFor(n,'iron'),{skill:'effect',ward:'effect'});n=choose(n,'iron','ward',null);assert.equal(availableMasteryPoints(n,'iron'),1);n=choose(n,'iron','skill',null);assert.deepEqual(n,p);assert.equal(p.beastTalents,undefined);
 });
 test('V0.8.4.1 damage upgrade changes real innate damage and hint but not basic attack or energy cost',()=>{
  const p=fixture().progress,q=choose(p,'iron','skill','damage');const base=controlled(createDuoBattle('moss',p,['iron'])),up=controlled(createDuoBattle('moss',q,['iron']));const phases=[],other=[];resolveDuoRound(base,{iron:'skill'},x=>phases.push(x));resolveDuoRound(up,{iron:'skill'},x=>other.push(x));const a=phases.find(x=>x.side==='ally'&&!x.endRound),b=other.find(x=>x.side==='ally'&&!x.endRound);assert.ok(b.enemyDelta<a.enemyDelta);assert.equal(a.allyEnergy,b.allyEnergy);assert.equal(resolveDuoRound(base,{iron:'attack'}).enemyHp,resolveDuoRound(up,{iron:'attack'}).enemyHp);assert.match(actionDetails('iron','skill',undefined,0,false,{actor:up.ally}),/Мастерство «Сила»/);assert.notEqual(cardPresentation('iron',q).skills[0].details,cardPresentation('iron',p).skills[0].details);assert.equal(base.ally.hp,up.ally.hp);
 });
 test('V0.8.4.1 cooldown is applied by both resolvers and shared with card and battle hints',()=>{
  const p=choose(choose(fixture().progress,'iron','skill','tempo'),'iron','heavy','tempo');let b=controlled(createDuoBattle('moss',p,['iron']));assert.equal(innateCooldown(b.ally,'skill'),1);assert.equal(innateCooldown(b.ally,'heavy'),2);b=resolveDuoRound(b,{iron:'skill'});assert.equal(b.cooldown,1);assert.equal(legalDuoAction(b,'iron','skill'),false);b=resolveDuoRound(b,{iron:'attack'});assert.equal(b.cooldown,0);assert.equal(legalDuoAction(b,'iron','skill'),true);b=resolveDuoRound(b,{iron:'heavy'});assert.equal(b.team[0].extraCooldowns.heavy,2);assert.equal(legalDuoAction(b,'iron','heavy'),false);const legacy=act(controlled(createBattle('moss',p,'iron')),'skill');assert.equal(legacy.cooldown,1);assert.equal(cardPresentation('iron',p).skills[0].cd,1);assert.match(actionDetails('iron','heavy',undefined,0,false,{actor:b.ally}),/Перезарядка: 2/);
 });
 test('V0.8.4.1 effect upgrades apply real rage, shield piercing and extra regeneration tick',()=>{
  let p=choose(choose(fixture().progress,'iron','ward','effect'),'iron','skill','effect');let b=controlled(createDuoBattle('moss',p,['iron']));const r=resolveDuoRound(b,{iron:'ward'});assert.equal(r.tactics.allies.iron.rage,35);assert.equal(r.tactics.allies.iron.rageRounds,2);b.tactics.enemy.shield=500;b.tactics.enemy.shieldRounds=2;const phases=[];resolveDuoRound(b,{iron:'skill'},x=>phases.push(x));const base=controlled(createDuoBattle('moss',fixture().progress,['iron']));base.tactics.enemy.shield=500;base.tactics.enemy.shieldRounds=2;const old=[];resolveDuoRound(base,{iron:'skill'},x=>old.push(x));assert.ok(phases.find(x=>x.side==='ally').skillEvents.pierced>old.find(x=>x.side==='ally').skillEvents.pierced);
  const s=fixture('leviathan');let t={...s.progress,cards:[...s.progress.cards,'aqua'],beastXp:{...s.progress.beastXp,aqua:4000}};t=choose(t,'aqua','heavy','effect');let regen=controlled(createDuoBattle('moss',t,['aqua']));regen.team[0].hp=regen.allyHp=50;regen=resolveDuoRound(regen,{aqua:'heavy'});assert.equal(regen.tactics.allies.aqua.regen,2);assert.equal(beastMoves(regen.ally).heavy.duration,3);
 });
 test('V0.8.4.1 old saves, selected upgrades, in-progress cooldown/status and rollback round-trip',()=>{
  const s=fixture();const rawOld=JSON.stringify(JSON.parse(_module2.encodeSave(s), (k,v)=>k==='skillMasteryRules'?undefined:v));assert.deepEqual(_module2.decodeSave(rawOld),s);s.progress=choose(choose(s.progress,'iron','ward','effect'),'iron','skill','tempo');let b=createDuoBattle('moss',s.progress,s.team);b=resolveDuoRound(b,{iron:'ward'});assert.equal(b.tactics.allies.iron.rage,35);s.battle=b;assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);const won={...b,status:'victory',enemyHp:0};assert.deepEqual(claimVictory(s.progress,won,0).beastSkillMastery,s.progress.beastSkillMastery);const map=new Map([[_module2.SAVE_KEY,rawOld]]);assert.ok(_module2.writeSave({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},s));assert.equal(map.get(_module2.SAVE_KEY+'.pre-v0.8.4.1'),rawOld);assert.equal(JSON.parse(map.get(_module2.SAVE_KEY)).skillMasteryRules,1);
 });
 test('V0.8.4.1 validator rejects malformed, overspent, locked and unknown mastery allocations',()=>{
  const s=fixture();for(const invalid of [{iron:{skill:'effect',heavy:'tempo',ward:'effect'}},{iron:{skill:'unknown'}},{iron:{attack:'damage'}},{iron:{ward:'damage'}},{iron:{}},{iron:{skill:3}},{moss:{skill:'damage'}},{aqua:{skill:'damage'}},{iron:[]},null,[]]){assert.throws(()=>_module2.decodeSave(_module2.encodeSave({...s,progress:{...s.progress,beastSkillMastery:invalid}})));}const q=fixture('quartz');assert.throws(()=>_module2.decodeSave(_module2.encodeSave({...q,progress:{...q.progress,beastSkillMastery:{quartz:{ward:'tempo'}}}})));
 });
 test('V0.8.4.1 collection editing and battle cooldown use the same commands and no asset replacement',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),collection=read('src/components/Collection.tsx'),panel=read('src/components/SkillMasteryPanel.tsx'),app=read('src/App.tsx');assert.match(collection,/SkillMasteryPanel key=\{id\}/);assert.match(collection,/onChoose=\{\(slot,choice\)=>onSetMastery/);assert.match(app,/if\(collection&&!battle\)setProgress\(p=>setSkillMastery/);assert.match(app,/innateCooldown\(battle.ally,'skill'\)/);assert.match(panel,/Снять улучшение/);assert.match(panel,/aria-pressed/);
 });
}

// UI 2.1: world location and navigation are shared with the new HUD.
{
 const {hudLocation,HUD_MAIN,hudMore}=await import('../src/components/worldHudModel.ts');
 _module0.test('World HUD has five main destinations; tower travel is a direct shortcut',()=>{
  _module1.default.deepEqual(HUD_MAIN,['squad','bestiary','inventory','journal','settings']);
  _module1.default.deepEqual(hudMore(),['worldMap','profile','achievements','audio','reset']);
  _module1.default.equal(hudLocation('clearing').name,'Поляна пробуждения');
  _module1.default.equal(hudLocation('valley').name,'Кристальная долина');
  _module1.default.match(hudLocation('tower10').subtitle,/10/);
  _module1.default.match(hudLocation('echo10').subtitle,/Башня Эха/);
 });
 _module0.test('Exploration uses the PREVIEW57 drawer and location inside map, combat hides exploration navigation',()=>{
  const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  const map=_module8.readFileSync(new URL('../src/components/LocalMapView.tsx',import.meta.url),'utf8');
  _module1.default.doesNotMatch(app,/battle&&<header className="topbar"/);
  _module1.default.match(app,/className="battle-brand"/);
  _module1.default.match(app,/<WorldMenu open=\{moreOpen\}/);
  _module1.default.doesNotMatch(app,/<RadialHud/);
  _module1.default.match(app,/setCollectionTeamOnly\(true\)/);
  _module1.default.match(map,/hudLocation\(zone\)/);
 });
}

// UI 2.1.1: HUD derives objectives and current guild contracts from the real journal.
{
 const {storyTrackerModel}=await import('../src/components/storyTrackerModel.ts');
 const {storyOverview}=await import('../src/components/journalModel.ts');
 const {STORY_STEPS,storyReady}= _module21;
 const {TOWER_ZONES,encountersFor}= _module14;
 const {freshSnapshot}= _module2;
 const {test}= _module0,assert=_module1.default;
 test('UI 2.1.1 tracks all six story stages, partial progress, NPC handoff and completion without mutation',()=>{
  const s=freshSnapshot(),ids=['clearing','forest',...TOWER_ZONES].flatMap(z=>encountersFor(z).map(e=>e.id));
  for(let step=0;step<=STORY_STEPS.length;step++)for(let i=0;i<=ids.length;i++)for(const crafted of [[],['claws']]){
   const bag={...s.bag,storyStep:step,crafted},p={...s.progress,defeated:ids.slice(0,i)},before=JSON.stringify([bag,p]),m=storyTrackerModel(bag,p,'clearing'),story=storyOverview(bag,p);
   assert.equal(m.step,step);assert.equal(m.total,6);assert.equal(m.complete,step===6);assert.equal(m.ready,step<6&&storyReady(step,bag,p));
   if(m.ready){assert.match(m.objective,STORY_STEPS[step].npc==='mentor'?/Арденом/:/Эйрой/);assert.deepEqual(m.goals,[]);}else if(!m.complete){assert.deepEqual(m.goals,story.goals);assert.equal(m.objective,story.entry.goal);}
   assert.equal(JSON.stringify([bag,p]),before);
  }
 });
 test('UI 2.1.1 contract preview prioritizes turn-in, excludes claimed/unaccepted and limits to two',()=>{
  const s=freshSnapshot();s.bag={...s.bag,quests:{accepted:['initiation','supplies','forge','forest'],claimed:['forge']}};
  s.progress={...s.progress,defeated:['moss','ember']};
  for(const z of ['clearing','city','city2','forest','valley',...TOWER_ZONES,'echo1','echo10']){
   const m=storyTrackerModel(s.bag,s.progress,z);assert.equal(m.contracts.length,2);assert.equal(m.remaining,1);assert.equal(m.contracts[0].id,'initiation');assert.equal(m.contracts[0].ready,true);assert.match(m.contracts[0].next,/Сдать поручение/);assert.equal(m.contracts[1].id,'supplies');assert.equal(m.contracts[1].done,0);assert.ok(m.contracts.every(q=>q.id!=='forge'));}
  s.bag.quests={accepted:[],claimed:[]};assert.deepEqual(storyTrackerModel(s.bag,s.progress,'city').contracts,[]);
 });
 test('UI 2.1.1 story is below crest, map is compact and controls and location guide are absent',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),app=read('src/App.tsx'),css=read('src/styles/world-hud-next.scss');
  assert.match(app,/className="world-left-hud"><div className="world-brand"[\s\S]*?<StoryTracker[\s\S]*?=>showTopPanel\(\x27journal\x27\)\}[\s\S]*?\/\s*>\s*<\/div>/);
  assert.match(css,/\.world-screen \.world-top\{width:clamp\(170px,12vw,220px\)/);
  assert.doesNotMatch(app,/Подсказки локации|Движение \/ стрелки|className="controls panel"/);
  assert.match(app,/className="hunt-tracker panel"/);assert.match(app,/className="interaction-hint"/);
 });
}

// UI & WORLD 2.0: roster changes and presentation budgets.
{
 const {test}=_module0,assert=_module1.default;
 const {replaceSquadMember}=await import('../src/game/battle.ts');
 const {WORLD_VISUAL_BUDGET,atmosphereVisual}=await import('../src/components/worldVisualProfile.ts');
 const {groundDetails,clearForPlants}=await import('../src/components/worldDetail.ts');
 test('UI WORLD: replacing a fighter is atomic and keeps the selected order',()=>{
  const cards=['aqua','ember','moss'],team=['aqua','ember'];
  assert.deepEqual(replaceSquadMember(team,0,'moss',cards),['moss','ember']);
  assert.deepEqual(replaceSquadMember(team,1,'moss',cards),['aqua','moss']);
  assert.deepEqual(replaceSquadMember(['aqua'],1,'moss',cards),['aqua','moss']);
  assert.deepEqual(replaceSquadMember(['aqua'],0,'moss',cards),['moss']);
  for(const [slot,id] of [[-1,'moss'],[2,'moss'],[.5,'moss'],[0,'ember'],[0,'iron']])assert.deepEqual(replaceSquadMember(team,slot,id,cards),team);
  assert.deepEqual(team,['aqua','ember']);
 });
 test('UI WORLD: quality budgets are deterministic and low mode reduces geometry and effects',()=>{
  const {standard,low}=WORLD_VISUAL_BUDGET;
  assert.ok(standard.plants>low.plants*4);assert.ok(standard.crownDetail>low.crownDetail);assert.ok(standard.grassBlades>low.grassBlades);assert.equal(Object.hasOwn(low,'shafts'),false);assert.equal(Object.hasOwn(standard,'shafts'),false);assert.equal(low.wind,false);
  for(const zone of ['clearing','forest','valley']){const dense=groundDetails(zone,'standard');assert.equal(dense.length,standard.plants);assert.deepEqual(groundDetails(zone,'low'),dense.slice(0,low.plants));assert.ok(dense.every(p=>clearForPlants(zone,p)));}
 });
 test('WORLD 2.0.1: no screen shafts; rain still raises wetness and wind',()=>{
  const morning=atmosphereVisual(8,0,0,0),rain=atmosphereVisual(8,1,1,.28);
  assert.equal(Object.hasOwn(morning,'shafts'),false);assert.equal(Object.hasOwn(rain,'shafts'),false);assert.equal(rain.wetness,1);assert.ok(rain.wind>morning.wind);
  for(let h=0;h<24;h+=.1){const p=atmosphereVisual(h,.4,.5,.3);assert.ok(!Object.hasOwn(p,'shafts')&&p.wetness===.5);}
 });
 test('UI WORLD: workspace layouts are wired to existing handlers, save and battle guards',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),app=read('src/App.tsx'),col=read('src/components/Collection.tsx'),css=read('src/styles/ui-world-release.scss'),world=read('src/components/World.tsx');
  assert.match(col,/<SquadEditor /);assert.match(read('src/components/SquadEditor.tsx'),/className="squad-editor-roster"/);assert.match(app,/if\(!battle\)setTeam\(t=>assignSquadSlot/);assert.match(col,/className="beast-workspace-content"/);
  assert.match(css,/\.fullscreen-menu \.collection-body,\.fullscreen-menu \.collection-detail,\.fullscreen-menu \.bestiary-grid\{max-width:none/);
  assert.match(read('src/components/SettingsPanel.tsx'),/className="settings-columns"/);
  assert.match(world,/onBeforeCompile=shader/);assert.match(world,/surfaceCache.set\(key,texture\)/);assert.match(world,/windTime.value=reduced\(\)\?0/);assert.match(world,/textures.forEach\(t=>t.dispose\(\)\)/);
 });
}

// WORLD 2.0.1: decorative boundaries, ringless interactions and tower gallery.
{
 const {test}=_module0,assert=_module1.default;
 const {BACKDROP_SPAN,TOWER_BACKDROP_SPAN,horizonTrees,towerBackdropPlan,markerNear}=await import('../src/components/worldBackdrop.ts');
 const {limitFor}=await import('../src/game/world.ts');
 const {towerLayout}=await import('../src/game/towerLayout.ts');
 test('WORLD201: all exterior surface bounds extend beyond playable area and maximum fog distance',()=>{
  for(const z of ['clearing','forest','valley','city','city2'])assert.ok(BACKDROP_SPAN/2>limitFor(z)+17+78,z);
  for(const quality of ['low','standard']){const trees=horizonTrees(quality);assert.deepEqual(trees,horizonTrees(quality));assert.ok(trees.every(t=>Math.hypot(t.x,t.z)>42&&Math.hypot(t.x,t.z)<62));assert.equal(trees.length,quality==='low'?40:80);}
 });
 test('WORLD201: galleries sit outside the walkable boundary and below room floors',()=>{
  for(const z of ['tower',...Array.from({length:9},(_,i)=>'tower'+(i+2)),...Array.from({length:10},(_,i)=>'echo'+(i+1))]){
   const layout=towerLayout(z);assert.ok(layout,z);const p=towerBackdropPlan(layout.limit);assert.ok(p.edge>layout.limit&&p.rear< -layout.limit&&p.baseY<-.5);assert.ok(TOWER_BACKDROP_SPAN/2>layout.limit+17+65);assert.ok(p.columns.length>=3);assert.ok(p.columns.every(x=>Math.abs(x)<=p.edge+2));
  }
 });
 test('WORLD201: interaction diamonds only appear within six units; decorative glyphs remain',()=>{
  assert.ok(markerNear({x:0,z:0},{x:0,z:6}));assert.ok(!markerNear({x:0,z:0},{x:6,z:1}));
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),world=read('src/components/World.tsx'),tower=read('src/components/towerArchitecture.ts');
  assert.doesNotMatch(world,/\bshafts\b|\b(?:exitRing|entryRing|forestEntry|cityEntry)\b|ring\(\.82,color\)/);
  assert.doesNotMatch(tower,/RingGeometry\(1\.03,1\.17/);assert.match(tower,/RingGeometry\(radius-\.045,radius/);
  assert.match(world,/makeTowerBackdrop\(dungeon\.limit/);assert.match(world,/marker\.visible=markerNear\(next,p\)/);
 });
}

// V0.8.5: actual equipment affinity, portraits and Echo expedition.
{
 const {test}=_module0,assert=_module1.default;
 const {cardPortrait,encounterPortrait}=await import('../src/components/portraitAssets.ts');
 const {learnBeastTalent}=await import('../src/game/beastTalents.ts');
 const {echoChapterOverview}=await import('../src/components/journalModel.ts');
 const {ECHO_TRIALS}=await import('../src/game/echoTower.ts');
 test('V0.8.5 all 31 collection portraits and two unique boss portraits resolve to local files',()=>{
  const ids=Object.keys(_module6.BEASTS),paths=ids.map(id=>cardPortrait(id));assert.equal(ids.length,43);assert.equal(new Set(paths).size,43);
  for(const id of ids){assert.ok(_module8.existsSync(new URL(cardPortrait(id))),id);}
  for(const id of ['echo-cordis','echo-noctyl']){const trial=ECHO_TRIALS.find(t=>t.id===id);const url=encounterPortrait(trial.enemy,id);assert.ok(_module8.existsSync(new URL(url)));assert.notEqual(url,cardPortrait(trial.enemy));}
  assert.notEqual(encounterPortrait('iron','echo-cordis'),encounterPortrait('iron','echo-noctyl'));assert.equal(encounterPortrait('iron','unknown'),cardPortrait('iron'));assert.equal(encounterPortrait('iron','__proto__'),cardPortrait('iron'));
 });
 test('V0.8.5 all equipment affinities apply to actual combat and card stats, never HP',()=>{
  const base={xp:1240,cards:['aqua','iron'],defeated:['iron','aether'],towerVictories:['echo-noctyl','star-crown'],beastXp:{aqua:440,iron:840},trainingXp:{iron:xpBetweenLevels(1,80)}};
  for(const [id,path,stat] of [['sunFocus','power','attack'],['bastionPlate','resilience','defense'],['windSignet','tempo','speed']]){
   let p=base;for(let i=0;i<3;i++)p=learnBeastTalent(p,'iron',path,false);
   const actor=_module6.scaledBeast('iron',p),slot=_module7.RECIPES[id].slot,loadout={[slot]:id};
   const adjusted=_module7.withGear(actor,loadout),plain=_module7.withGear({...actor,talentRanks:undefined},loadout);
   assert.equal(adjusted[stat]-plain[stat],path==='resilience'?6:3);assert.equal(adjusted.hp,actor.hp);
   const fight=_module6.createDuoBattle('moss',p,['iron'],{}, {iron:loadout});const card=_module13.cardPresentation('iron',p,loadout);
   assert.equal(fight.ally[stat],adjusted[stat]);assert.equal(card.beast[stat],adjusted[stat]);assert.equal(_module7.gearAffinity(id).path,path);
  }
 });
 test('V0.8.5 equipment crafting, upgrades, ownership and save round trip with earned materials',()=>{
  const s=_module2.freshSnapshot(),{gatherRenewable,RARE_FOREST_RESOURCES,VALLEY_RESOURCES}=_module4;
  for(let i=0;i<4;i++){for(const n of RARE_FOREST_RESOURCES)s.bag=gatherRenewable(s.bag,n.id,n,'forest',i*500000);for(const n of VALLEY_RESOURCES)s.bag=gatherRenewable(s.bag,n.id,n,'valley',i*500000);}
  for(let i=0;i<4;i++)for(const id of ['glintnewt','faultmole']){const b=finishFixture({..._module6.createBattle(id,s.progress),enemyHp:1,captureRoll:1,lootRoll:0});assert.equal(b.status,'victory');s.bag=_module10.grantHuntLoot(s.bag,s.progress,b);s.progress=_module6.claimVictory(s.progress,b);}
  for(const id of ['sunFocus','bastionPlate','windSignet']){const before=s.bag;s.bag=_module7.craft(s.bag,id,_module7.FORGE);assert.ok(s.bag.crafted.includes(id));for(const [k,n] of Object.entries(_module7.RECIPES[id].cost))assert.equal((before.items[k]??0)-(s.bag.items[k]??0),n);assert.ok(_module7.craft(s.bag,id,_module7.FORGE).crafted.includes(`${id}:2`));s.bag=_module7.upgradeGear(s.bag,id,_module7.FORGE);assert.equal(s.bag.gearUpgrades[id],1);assert.equal(_module7.equip(s.bag,'aqua',id,s.progress),s.bag);assert.ok(s.bag.crafted.includes(id));}
  assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);
 });
 test('V0.8.5 Echo guild rewards require actual boss records, correct guild and one-time turn-in',()=>{
  const q=_module5,s=_module2.freshSnapshot(),old=q.QUEST_IDS.filter(id=>!['echoChorus','echoSilence'].includes(id)).slice(0,12);
  let bag={...s.bag,quests:{accepted:old,claimed:old},exploration:{visited:['echo'],waypoints:[],treasures:[]}};
  for(const [id,trial,gold] of [['echoChorus','echo-cordis',90],['echoSilence','echo-noctyl',160]]){
   assert.equal(q.acceptQuest(s.bag,id,true,'city2'),s.bag);assert.equal(q.acceptQuest(bag,id,true,'city'),bag);bag=q.acceptQuest(bag,id,true,'city2');assert.equal(q.questStatus(id,bag,s.progress),'active');assert.equal(q.claimQuest(bag,s.progress,id,true,'city2'),bag);
   bag={...bag,exploration:{...bag.exploration,treasures:[...bag.exploration.treasures,trial]}};assert.equal(q.questStatus(id,bag,s.progress),'ready');assert.equal(q.claimQuest(bag,s.progress,id,true,'city'),bag);const before=q.questGold(bag);bag=q.claimQuest(bag,s.progress,id,true,'city2');assert.equal(q.questGold(bag)-before,gold);assert.equal(q.claimQuest(bag,s.progress,id,true,'city2'),bag);
  }
  const done=echoChapterOverview(bag,s.progress);assert.equal(done.done,4);assert.equal(done.next,undefined);assert.equal(echoChapterOverview(s.bag,s.progress).done,0);
 });
 test('V0.8.5 combat removes navigation, uses themed arena and portraits without hiding collection gear art',()=>{
  const read=p=>_module8.readFileSync(new URL('../src/'+p,import.meta.url),'utf8'),app=read('App.tsx'),css=read('styles/battle-world-unified.scss'),round=read('components/DuoRoundPanel.tsx'),collection=read('components/Collection.tsx');
  assert.doesNotMatch(app,/<header className="topbar"/);assert.match(app,/className="battle-brand"/);assert.match(css,/arena-ornament\.svg/);assert.match(css,/grid-template-rows:minmax\(0,1fr\) auto/);assert.match(round,/encounterPortrait\(r.id as BeastId,r.enemy\?battle.enemy.trial/);assert.doesNotMatch(collection,/gear-art-toggle/);assert.match(read('components/Bestiary.tsx'),/CatalogPortrait/);
 });
}

// V0.8.5.1: visual geometry does not follow intrinsic HUD content.
_module0.test('Battle fix: fixed arena tracks in all viewport modes and independently scrollable controls',()=>{
 const css=_module8.readFileSync(new URL('../src/styles/battle-world-unified.scss',import.meta.url),'utf8').split('/* V0.8.5.1:')[1];
 const assert=_module1.default;
 assert.match(css,/grid-template-rows:var\(--combat-head-height\) var\(--combat-arena-height\) minmax\(0,1fr\)/);
 assert.match(css,/grid-template-rows:var\(--combat-head-height\) var\(--combat-arena-height\) auto/);
 assert.match(css,/\.battle-bottom\{[^}]*overflow:auto;[^}]*overflow-anchor:none;/);
 assert.match(css,/\.arena\{height:100%;min-height:0;align-self:stretch;/);
 assert.match(css,/\.arena \.fighter\{height:100%;min-height:0;padding-top:0;grid-template-rows:minmax\(0,1fr\) 44px;/);
 assert.match(css,/\.duo-arena>\.arena-grid \+ \.fighter\.ally\{top:0;/);
 assert.match(css,/\.fighter-status\{height:44px;max-height:44px;/);
});
_module0.test('Battle fix: boss warning lives at the enemy HP bar and ally selection remains present but disabled during playback',()=>{
 const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 const tabs=_module8.readFileSync(new URL('../src/components/DuoRoundPanel.tsx',import.meta.url),'utf8');
 const assert=_module1.default;
 assert.doesNotMatch(app,/<div className="battle-right">\{bossNotice/);
 assert.match(app,/enemy bossNotice=\{bossNotice\} bossMeter=/);
 assert.doesNotMatch(app,/className="action-panel panel">\{bossNotice/);
 assert.match(app,/battle\.duo&&<DuoActionTabs battle=\{animating\?\(shownBattle\?\?battle\):battle\} plan=\{duoPlan\} disabled=\{paused\|\|animating\} playing=\{animating\}/);
 assert.match(tabs,/playing\?'Раунд выполняется'/);
 assert.match(tabs,/disabled=\{disabled\|\|f.hp<=0\|\|!!battle.tactics\?\.allies\[f.id\]\?\.freeze\}/);
});

// V0.8.5.2: no journal, local passive overlays and explicit round allegiance.
_module0.test('Battle dock: passive is attached to each fixed health bar and not to the command dock',()=>{
 const app=_module8.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 const css=_module8.readFileSync(new URL('../src/styles/battle-world-unified.scss',import.meta.url),'utf8').split('/* V0.8.5.2:')[1];
 const assert=_module1.default;
 assert.match(app,/className="fighter-vital"[^]*?<Meter value=\{hp\}[^]*?<BattlePassive beast=\{beast\} target=\{target\} enemy=\{enemy\}\/>/);
 assert.match(app,/className="battle-bottom"><div className="action-panel panel">/);
 assert.doesNotMatch(app,/battle-journal|shownLog|battleLogRef/);
 assert.match(css,/\.fighter-vital>\.fighter-emblems\{[^}]*position:absolute;bottom:calc\(100% \+ 6px\)/);
 assert.match(css,/align-content:safe end/);
});
_module0.test('Round UI labels distinguish opponents, allies and end-round effects even with duplicate names',()=>{
 const round=_module8.readFileSync(new URL('../src/components/DuoRoundPanel.tsx',import.meta.url),'utf8');
 const css=_module8.readFileSync(new URL('../src/styles/battle-world-unified.scss',import.meta.url),'utf8').split('/* V0.8.5.2:')[1];
 const assert=_module1.default;
 assert.match(round,/r.periodic\?'ЭФФЕКТЫ':r.enemy\?'ПРОТИВНИК':'СОЮЗНИК'/);
 assert.match(round,/data-enemy=\{r.enemy&&!r.periodic\}/);
 assert.match(css,/\.duo-action-tabs button\{[^}]*min-height:54px/);
});

// V0.8.5.3: shortcut uses original eligibility; icon-only warnings retain full details.
_module0.test('FIX3: direct tower shortcut uses unchanged travel eligibility and focus restoration',()=>{
 const read=p=>_module8.readFileSync(new URL('../src/'+p,import.meta.url),'utf8'),app=read('App.tsx'),hud=read('components/WorldMenu.tsx'),css=read('styles/world-hud-next.scss'),assert=_module1.default;
 assert.match(app,/towerTravelAvailable&&<TowerTravelShortcut disabled=\{paused\} onOpen=\{opener=>toggleTopPanel\('towerTravel',opener\)\}/);
 assert.match(hud,/onClick=\{e=>onOpen\(e.currentTarget\)\}/);
 assert.match(css,/right:calc\(var\(--hud-map-right\) \+ var\(--hud-map-width\) \+ 10px\)/);
});
_module0.test('FIX3: boss charges and passive details are anchored to the health bar; round overflow is not clipped',()=>{
 const read=p=>_module8.readFileSync(new URL('../src/'+p,import.meta.url),'utf8'),app=read('App.tsx'),round=read('components/DuoRoundPanel.tsx'),css=read('styles/battle-world-unified.scss').split('/* V0.8.5.3:')[1],assert=_module1.default;
 assert.match(app,/bossNotice&&bossMeter&&<BossEmblem/);assert.match(app,/name=\{notice.title\} details=\{notice.detail\}/);
 assert.match(app,/meter.ready\?'!':meter.recovery\?'↻':/);assert.match(app,/passiveDetails\(id,beast,target\)/);assert.doesNotMatch(app,/className="passive-copy"/);
 assert.match(css,/\.battle-right\{max-height:none;overflow:visible;\}/);assert.match(round,/details=\{`\$\{r.title\} · \$\{r.meta\}`\}/);assert.doesNotMatch(round,/className="duo-danger"/);
});

// FIX4: life presentation is impact-gated; the HP=0 roster remains authoritative.
{
 const {fighterLife,fighterMotion,LIFE_FX_MS,phaseMs,impactMs}=await import('../src/components/battleMotion.ts');
 const {createDuoBattle,createBattle,reviveDuoAlly,freshTactics,resolveDuoRound,legalDuoAction,BEASTS}= _module6;
 const {test}=_module0,assert=_module1.default;
 test('FIX4: lethal impact dissolves once; dead reload, healing and resurrection are distinct',()=>{
  const p={action:'skip',allyHp:0,allyDelta:-12,enemyHp:10,enemyDelta:0};
  assert.equal(fighterLife(p,'ally',12,false),'alive');assert.equal(fighterLife(p,'ally',0,true),'dying');assert.equal(fighterLife(p,'enemy',10,true),'alive');assert.equal(fighterLife(undefined,'ally',0,false),'defeated');assert.equal(fighterLife({...p,allyDelta:0},'ally',0,true),'defeated');
  assert.equal(fighterLife({...p,allyHp:15,allyDelta:3},'ally',15,true),'alive');const revived={...p,allyHp:15,allyDelta:15};assert.equal(fighterLife(revived,'ally',0,false),'defeated');assert.equal(fighterLife(revived,'ally',15,true),'reviving');assert.equal(fighterMotion(revived,'ally',BEASTS.aqua,BEASTS.aqua,15,true).motion,'motion-revive');assert.equal(fighterLife({...revived,action:'switch'},'ally',15,true),'alive');
  assert.equal(LIFE_FX_MS,400);assert.ok(phaseMs(p)-impactMs(p)>=LIFE_FX_MS);
 });
 test('FIX4: lethal enemy and periodic phases retain the dead slot; no repeat on another ally action',()=>{
  const b=createDuoBattle('stone',0,['aqua','moss']);b.enemy={...b.enemy,attack:10000,speed:999,hp:5000};b.enemyHp=5000;b.tactics=freshTactics(b);b.tactics.enemyEnergy=0;
  const phases=[];const n=resolveDuoRound(b,{aqua:'attack',moss:'attack'},p=>phases.push(p));const dead=n.team.find(f=>!f.hp);assert.ok(dead);assert.equal(n.team.length,2);assert.equal(legalDuoAction(n,dead.id,'attack'),false);assert.equal(phases.filter(p=>p.allyId===dead.id&&fighterLife(p,'ally',p.allyHp,true)==='dying').length,1);
  const periodic=createDuoBattle('stone',0,['aqua','moss'],{aqua:1});periodic.enemy={...periodic.enemy,attack:1,speed:1,hp:5000};periodic.enemyHp=5000;periodic.tactics=freshTactics(periodic);periodic.tactics.enemy.freeze=1;periodic.tactics.allies.aqua.burn=2;const pp=[];const after=resolveDuoRound(periodic,{aqua:'attack',moss:'attack'},p=>pp.push(p));assert.equal(after.team[0].hp,0);assert.ok(pp.some(p=>p.endRound&&p.allyId==='aqua'&&fighterLife(p,'ally',p.allyHp,true)==='dying'));
 });
 test('FIX4: revival foundation preserves roster, gear, cooldown and used passive; rejects invalid targets',()=>{
  const b=createDuoBattle('stone',0,['aqua','moss'],{moss:0});b.tactics=freshTactics(b);const f=b.team[1];f.cooldown=1;f.extraCooldowns={heavy:2};Object.assign(b.tactics.allies.moss,{burn:2,bleed:1,used:true,freezeLock:2,shieldLock:3});const before=structuredClone(b);
  for(const [caster,target,fraction] of [['aqua','aqua',.3],['moss','aqua',.3],['aqua','iron',.3],['aqua','moss',0],['aqua','moss',2],['aqua','moss',NaN]])assert.equal(reviveDuoAlly(b,caster,target,fraction),b);
  assert.equal(reviveDuoAlly({...b,status:'defeat'},'aqua','moss',.3).status,'defeat');const legacy=createBattle('stone',0,['aqua','moss'],{moss:0});assert.equal(reviveDuoAlly(legacy,'aqua','moss',.3),legacy);
  const n=reviveDuoAlly(b,'aqua','moss',.3);assert.deepEqual(b,before);assert.equal(n.team[1].hp,Math.max(1,Math.round(f.beast.hp*.3)));assert.equal(n.team[1].energy,0);assert.equal(n.team[1].cooldown,1);assert.deepEqual(n.team[1].extraCooldowns,{heavy:2});assert.equal(n.tactics.allies.moss.used,true);assert.equal(n.tactics.allies.moss.burn,0);assert.equal(n.tactics.allies.moss.shieldLock,3);assert.equal(n.tactics.allies.moss.freezeLock,2);assert.deepEqual(n.deployed,['aqua','moss']);assert.equal(n.turn,b.turn);assert.equal(n.activeId,b.activeId);assert.equal(reviveDuoAlly(n,'aqua','moss',.3),n);
 });
 test('FIX4: defeated and revived snapshots remain compatible with existing save schema',()=>{
  const s=_module2.freshSnapshot('clearing');s.progress={xp:40,cards:['aqua','moss'],defeated:['moss'],beastXp:{aqua:40,moss:0}};s.team=['aqua','moss'];s.bag=_module4.rewardTrophy(s.bag,'moss');s.battle=createDuoBattle('ember',s.progress,s.team,{moss:0});s.battle.tactics=freshTactics(s.battle);s.health={moss:0};assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);s.battle=reviveDuoAlly(s.battle,'aqua','moss',.3);assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);
 });
}

// FIX5: portal hit testing, no floating captions, and current full-size art.
{
 const {test}=_module0,assert=_module1.default,read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const {tooltipPlacement}=await import('../src/components/tooltipPlacement.ts');
 const {describeStatuses}=await import('../src/components/battleStatusModel.ts');
 test('FIX5: tooltip placement chooses above/below and clamps to viewport edges',()=>{
  const popup={width:300,height:140},viewport={width:390,height:844};
  assert.deepEqual(tooltipPlacement({left:6,top:40,bottom:72,width:32},popup,viewport),{left:8,top:80});
  assert.deepEqual(tooltipPlacement({left:350,top:700,bottom:732,width:32},popup,viewport),{left:82,top:552});
  assert.deepEqual(tooltipPlacement({left:190,top:420,bottom:452,width:32},popup,viewport),{left:56,top:272});
  const a=tooltipPlacement({left:2,top:2,bottom:34,width:32},{width:300,height:310},{width:320,height:320});assert.deepEqual(a,{left:8,top:8});
 });
 test('FIX5: floating action title is gone; real combat effects and accessible events remain',()=>{
  const fx=read('src/components/BattleFx.tsx'),css=read('src/styles/battle-world-unified.scss'),tip=read('src/components/SkillHint.tsx'),statuses=read('src/components/CombatStatusView.tsx');
  assert.doesNotMatch(fx,/className="phase-banner"|\{phase\.title\}/);assert.match(fx,/projectile\|\|beam/);assert.match(fx,/className="combat-sr-only" role="status"/);assert.match(fx,/fx-number/);
  assert.match(css,/\.battle-right\{pointer-events:none;\}/);assert.match(css,/\.battle-head :is\(\.reserve,\.duo-round,\.battle-intel\)\{pointer-events:auto;\}/);assert.match(tip,/tooltipPlacement\(/);assert.match(tip,/onPointerDown=/);assert.match(statuses,/<SkillHint key=\{s.key\} name=\{s.label\} details=\{s.hint\}/);
  const effects=describeStatuses({..._module16.emptyCombat(),burn:2,bleed:1,regen:2,rage:30,rageRounds:2,counter:45,counterRounds:1});
  assert.match(effects.find(e=>e.key==='burn').hint,/5%/);assert.match(effects.find(e=>e.key==='bleed').hint,/4%/);assert.match(effects.find(e=>e.key==='rage').hint,/Осталось раундов: 2/);assert.match(effects.find(e=>e.key==='counter').hint,/45% АТК/);
 });
 test('FIX5: four provisional Valley portraits replaced with original artwork; card layout preserves aspect and HP',()=>{
  const rows=JSON.parse(read('production/art-v074.json')),ids=['veilram','glintnewt','chimeowl','faultmole'];
  for(const id of ids){const row=rows.find(r=>r.path===`portraits/${id}.webp`);assert.ok(row);assert.match(row.source,/FIX5: original generated/);assert.notEqual(row.previousSha256,row.sha256);}
  const css=read('src/styles/battle-world-unified.scss');assert.match(css,/\.compact-cards \.summon-card-portrait\{height:auto;aspect-ratio:1\/2;object-fit:contain/);assert.match(css,/\.summon-card-stats b\{white-space:nowrap;overflow-wrap:normal/);
 });
}

// V0.8.6: cinematic introduction and dialogue presentation preserve story rules.
{
 const {test}=_module0,assert=_module1.default;
 const {INTRO_PAGES,shouldShowIntro,npcConversation}=await import('../src/components/dialogueModel.ts');
 const {STORY_STEPS,advanceStory,storyReady}= _module21;
 const {cityNpcs,nearestCityNpc,NEW_GAME_START}= _module14;
 test('V0.8.6 introduction starts at the real mentor and does not replay for advanced or relocated characters',()=>{
  const s=_module2.freshSnapshot();assert.equal(shouldShowIntro(s),true);assert.equal(nearestCityNpc(NEW_GAME_START,'city').id,'mentor');assert.equal(INTRO_PAGES.length,2);
  assert.equal(shouldShowIntro(_module2.decodeSave(_module2.encodeSave(s))),true);
  assert.equal(shouldShowIntro({...s,position:{x:0,z:-14}}),false);assert.equal(shouldShowIntro(_module2.freshSnapshot('clearing')),false);
  assert.equal(shouldShowIntro({...s,bag:advanceStory(s.bag,s.progress,'mentor',0,true,false)}),false);
  assert.equal(shouldShowIntro({...s,progress:{...s.progress,xp:40}}),false);
  assert.equal(shouldShowIntro({...s,bag:_module5.acceptQuest(s.bag,'initiation',true)}),false);
 });
 test('V0.8.6 every NPC has nonempty dialogue pages, correct service and no implicit progress mutation',()=>{
  const s=_module2.freshSnapshot(),before=JSON.stringify(s);
  for(const z of ['city','city2'])for(const n of cityNpcs(z)){const d=npcConversation(n,z,s.bag,s.progress);assert.ok(d.pages.every(p=>p.trim().length>0));assert.ok(d.service);assert.equal(d.step,z==='city'&&n.id==='mentor'?0:null);}
  assert.equal(JSON.stringify(s),before);
 });
 test('V0.8.6 mentor first conversation includes canon and starts shared contract only via guarded advance',()=>{
  const s=_module2.freshSnapshot(),n=cityNpcs('city').find(n=>n.id==='mentor'),d=npcConversation(n,'city',s.bag,s.progress);assert.equal(d.step,0);assert.ok(d.pages.join(' ').includes(STORY_STEPS[0].dialogue));assert.equal(_module5.questStatus('initiation',s.bag,s.progress),'available');
  const b=advanceStory(s.bag,s.progress,'mentor',d.step,true,false);assert.equal(_module5.questStatus('initiation',b,s.progress),'active');assert.equal(b.storyStep,1);assert.equal(advanceStory(b,s.progress,'mentor',d.step,true,false),b);assert.equal(npcConversation(n,'city',b,s.progress).step,null);
 });
 test('V0.8.6 all six chapter conversations match existing quest requirements and keep rewards unchanged',()=>{
  const s=_module2.freshSnapshot(),ids=['clearing','forest',..._module14.TOWER_ZONES].flatMap(z=>_module14.encountersFor(z).map(e=>e.id));
  for(let step=0;step<STORY_STEPS.length;step++){const entry=STORY_STEPS[step],npc=cityNpcs('city').find(n=>n.id===entry.npc);for(const defeated of [[],ids]){const bag={...s.bag,storyStep:step,crafted:defeated.length?['claws']:[]},p={...s.progress,defeated};const d=npcConversation(npc,'city',bag,p);assert.equal(d.step,storyReady(step,bag,p)?step:null);if(d.step!==null){assert.ok(d.pages.join(' ').includes(entry.dialogue));assert.equal(d.gold,entry.gold);assert.equal(d.action,entry.action);}}}
 });
 test('V0.8.6 dialogue overlay is bottom anchored, pauses world, preserves services and companion sprite without label',()=>{
  const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url),'utf8'),app=read('src/App.tsx'),dialog=read('src/components/NpcDialogue.tsx'),world=read('src/components/World.tsx'),css=read('src/styles/narrative.scss');assert.match(app,/const paused=intro\|\|/);assert.match(app,/onService=\{openNpcServices\}/);assert.match(app,/cityNpc&&npcServices&&!battle/);assert.match(app,/onFinish=\{finishIntro\}/);assert.match(app,/setIntro\(true\)/);assert.match(dialog,/KeyE/);assert.match(dialog,/!e.repeat/);assert.match(dialog,/useUiInteractive/);assert.match(dialog,/CHARACTER_ART\[art\]/);assert.match(css,/position:fixed;inset:auto 0 0/);assert.match(world,/addScaledVector\(offset,cinematicZoom\)/);assert.doesNotMatch(world,/petLabel/);
 });
}

// V0.8.6.1: independent copies and persistent NPC conversations.
{
 const {test}=_module0,assert=_module1.default,g=_module7,inv=_module4,saves=_module2,game=_module6;
 const dialogue=await import('../src/components/dialogueModel.ts');
 const {inventoryEntries}=await import('../src/components/itemBrowser.ts');
 test('V0.8.6.1 copies can be crafted until materials run out and cannot share ownership',()=>{
  let bag={...inv.emptyBag(),items:{wood:8,ore:6,fireEssence:2}};
  for(let i=0;i<4;i++){const old=bag;bag=g.craft(bag,'claws',g.FORGE);assert.notEqual(bag,old);}
  assert.deepEqual(bag.crafted,['claws','claws:2','claws:3','claws:4']);assert.equal(g.craft(bag,'claws',g.FORGE),bag);assert.equal(g.recipeCount(bag),1);
  bag=g.equip(bag,'aqua','claws',['aqua','moss']);bag=g.equip(bag,'moss','claws:2',['aqua','moss']);assert.equal(g.wearer(bag.equipment,'claws:2'),'moss');assert.equal(g.equip(bag,'aqua','claws:2',['aqua','moss']),bag);
  bag=g.upgradeGear(bag,'claws:2',g.FORGE);assert.equal(g.gearStats('claws',bag.gearUpgrades).attack,4);assert.equal(g.gearStats('claws:2',bag.gearUpgrades).attack,6);assert.deepEqual(g.weaponSkill({weapon:'claws:2'}),g.weaponSkill({weapon:'claws'}));assert.equal(inventoryEntries(bag,0).filter(x=>x.category==='Снаряжение').length,4);
 });
 test('V0.8.6.1 two copies, individual upgrades, NPC memory and active battle roundtrip with earned resources',()=>{
  const s=saves.freshSnapshot('clearing');for(const r of inv.RESOURCES)s.bag=inv.gather(s.bag,r.id,r);
  for(const id of ['moss','ember']){const b=finishFixture({...game.createBattle(id,s.progress),enemyHp:1,captureRoll:0});s.progress=game.claimVictory(s.progress,b);s.bag=inv.rewardTrophy(s.bag,id);s.cleared.push(id);}
  for(let i=0;i<2;i++)s.bag=g.craft(s.bag,'claws',g.FORGE);s.bag=g.upgradeGear(s.bag,'claws:2',g.FORGE);
  s.bag=g.equip(s.bag,'aqua','claws',s.progress.cards);s.bag=g.equip(s.bag,'moss','claws:2',s.progress.cards);
  const npc=_module14.CITY_NPCS.find(n=>n.id==='smith');s.bag=dialogue.rememberNpc(s.bag,'city',npc);assert.equal(dialogue.rememberNpc(s.bag,'city',npc),s.bag);
  s.team=['aqua','moss'];s.battle=game.createDuoBattle('spark',s.progress,s.team,{},s.bag.equipment,s.bag.gearUpgrades);
  assert.equal(s.battle.team[0].beast.attack,game.scaledBeast('aqua',s.progress).attack+4);assert.equal(s.battle.team[1].beast.attack,game.scaledBeast('moss',s.progress).attack+6);assert.equal(s.battle.team[1].beast.gear.weapon,'claws');
  const raw=saves.encodeSave(s);assert.deepEqual(saves.decodeSave(raw),s);
  for(const mutate of [x=>x.bag.crafted.push('claws:3'),x=>x.bag.crafted[1]='claws:4',x=>x.bag.equipment.moss.weapon='claws',x=>x.bag.npcTips.push('city:fake')]){const bad=JSON.parse(raw);mutate(bad);assert.throws(()=>saves.decodeSave(JSON.stringify(bad)));}
 });
 test('V0.8.6.1 remembered NPC opens services immediately but a new story step overrides it',()=>{
  const s=saves.freshSnapshot(),npc=_module14.CITY_NPCS.find(n=>n.id==='mentor'),inn=_module14.CITY_NPCS.find(n=>n.id==='inn');
  assert.equal(dialogue.opensNpcService(s.bag,'city',inn,s.progress),false);s.bag=dialogue.rememberNpc(s.bag,'city',inn);assert.equal(dialogue.opensNpcService(s.bag,'city',inn,s.progress),true);
  s.bag=dialogue.rememberNpc(s.bag,'city',npc);assert.equal(dialogue.opensNpcService(s.bag,'city',npc,s.progress),false);assert.equal(dialogue.hasHeardNpc(s.bag,'city2',inn),false);assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
 });
 test('V0.8.6.1 retains a pre-copy save backup and original equipment identity',()=>{
  const s=saves.freshSnapshot('clearing');for(const r of inv.RESOURCES)s.bag=inv.gather(s.bag,r.id,r);s.bag=g.craft(s.bag,'claws',g.FORGE);s.bag=g.equip(s.bag,'aqua','claws',s.progress.cards);
  const old=JSON.parse(saves.encodeSave(s));delete old.equipmentRules;const raw=JSON.stringify(old),store=new Map([[saves.SAVE_KEY,raw]]),port={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  assert.deepEqual(saves.decodeSave(raw),s);s.bag=g.craft(s.bag,'claws',g.FORGE);assert.ok(saves.writeSave(port,s));assert.equal(store.get(saves.SAVE_KEY+'.pre-v0.8.6.1'),raw);assert.deepEqual(saves.loadSave(port).snapshot,s);
 });
}

// V0.9.0 preview: set bonuses, historical craft ledger and salvage safety.
{
 const {test}=_module0,assert=_module1.default,g=_module7,inv=_module4,saves=_module2,game=_module6,q=_module5;
 test('sets apply only with both different pieces on the same beast, including copies',()=>{
  const base=game.scaledBeast('aqua',xpBetweenLevels(1,91));
  const gear={armor:'echoLamellar:2',accessory:'chorusSeal:2',weapon:'facetTalon',crystal:'resonanceHeart:3'};
  const combined=g.withGear(base,gear);
  assert.equal(g.activeGearSets(gear).length,2);
  assert.equal(combined.attack,base.attack+3+8+6+4);
  assert.equal(combined.defense,base.defense+7+4+2+4);
  assert.equal(combined.speed,base.speed+3);assert.equal(combined.hp,base.hp);
  assert.equal(g.activeGearSets({armor:'echoLamellar'}).length,0);
  assert.equal(game.createDuoBattle('moss',xpBetweenLevels(1,91),['aqua'],{}, {aqua:gear}).ally.attack,combined.attack);
 });
 test('salvage prevents equipment loss, duplicate refunds and instance ID reuse; exact save ledger',()=>{
  const s=saves.freshSnapshot('clearing');for(const r of inv.RESOURCES)s.bag=inv.gather(s.bag,r.id,r);
  for(const id of ['moss','ember']){const b=finishFixture({...game.createBattle(id,s.progress),enemyHp:1,captureRoll:0});s.progress=game.claimVictory(s.progress,b);s.bag=inv.rewardTrophy(s.bag,id);s.cleared.push(id);}
  for(let i=0;i<2;i++)s.bag=g.craft(s.bag,'claws',g.FORGE);
  s.bag=g.upgradeGear(s.bag,'claws:2',g.FORGE);assert.equal(s.bag.gearUpgrades['claws:2'],1);
  s.bag=g.equip(s.bag,'aqua','claws',s.progress.cards);assert.equal(g.salvageGear(s.bag,'claws',g.FORGE),s.bag);
  const before=s.bag;assert.equal(g.salvageGear(before,'claws:2',g.FORGE,'city',true),before);assert.equal(g.salvageGear(before,'claws:2',g.FORGE,'forest'),before);
  s.bag=g.salvageGear(before,'claws:2',g.FORGE);assert.equal(s.bag.salvaged['claws:2'],1);assert.equal(s.bag.items.wood,(before.items.wood??0)+1);assert.equal(s.bag.items.ore,before.items.ore);assert.equal(g.salvageGear(s.bag,'claws:2',g.FORGE),s.bag);assert.equal(g.nextGearId(s.bag,'claws'),'claws:3');
  assert.equal(g.recipeCount(s.bag),1);assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
  s.bag=g.unequip(s.bag,'aqua','weapon');s.bag=g.salvageGear(s.bag,'claws',g.FORGE);assert.equal(s.bag.crafted.length,0);assert.equal(q.questProgress('forge',s.bag,s.progress),1);assert.equal(g.nextGearId(s.bag,'claws'),'claws:3');assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
  for(const change of [x=>x.bag.items.wood++,x=>x.bag.salvaged['claws:4']=0,x=>x.bag.salvaged['claws:2']=0,x=>x.bag.crafted.push('claws')]){const raw=JSON.parse(saves.encodeSave(s));change(raw);assert.throws(()=>saves.decodeSave(JSON.stringify(raw)));}
 });
 test('new chapter requires earlier claimed steps and rejects invalid guild',()=>{
  const s=saves.freshSnapshot(),ids=['echoSurvey','echoWatch','echoChorus','echoSilence'];
  assert.equal(q.questStatus('echoArchive',s.bag,s.progress),'locked');assert.equal(q.acceptQuest(s.bag,'echoArchive',true,'city2'),s.bag);
  const bag={...s.bag,quests:{accepted:ids,claimed:ids}};assert.equal(q.questStatus('echoArchive',bag,s.progress),'available');assert.equal(q.acceptQuest(bag,'echoArchive',true,'city'),bag);assert.equal(q.acceptQuest(bag,'valleyPatrol',true,'city2'),bag);
 });
}

// V0.9.0 Preview 2: new collectible and paid single-use resurrection.
{
 const {test}=_module0,assert=_module1.default,g=_module6,saves=_module2,world=_module14,q=_module5;
 const fixture=()=>{const b=g.createDuoBattle('stone',0,['dawnstag','aqua']);b.enemy={...b.enemy,hp:5000,attack:1,speed:1};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemy.freeze=1;b.team[0].energy=4;b.team[1].hp=0;b.team[1].cooldown=2;b.team[1].extraCooldowns={heavy:3};Object.assign(b.tactics.allies.aqua,{burn:2,bleed:1,used:true,wet:3,shieldLock:3});return b;};
 test('Preview 2: dawnstag uses its own collectible card, habitat, skills and resources',async()=>{const {cardNumber}=await import('../src/game/cardIdentity.ts');const {cardPortrait}=await import('../src/components/portraitAssets.ts');const {beastRole}=await import('../src/game/combatRoles.ts');const {masteryOptions}=await import('../src/game/skillMastery.ts');const {captureChance}=await import('../src/game/hunting.ts');assert.equal(cardNumber('dawnstag'),'SC 032');assert.equal(beastRole('dawnstag'),'support');assert.equal(g.BEASTS.dawnstag.level,23);assert.equal(captureChance(g.BEASTS.dawnstag.rarity),.1);assert.equal(g.actionCost(g.BEASTS.dawnstag,'ward'),3);assert.equal(g.innateCooldown(g.BEASTS.dawnstag,'ward'),4);assert.deepEqual(masteryOptions('dawnstag','ward'),{});assert.ok(world.encountersFor('valley').some(e=>e.id==='dawnstag'&&world.freePoint(e,'valley')));assert.ok(_module8.existsSync(new URL(cardPortrait('dawnstag'))));});
 test('Preview 2: ward consumes 3 energy and restores 30% with no extra action or reset of passive',()=>{const b=fixture(),before=structuredClone(b),phases=[];const n=g.resolveDuoRound(b,{dawnstag:'ward'},p=>phases.push(p));assert.deepEqual(b,before);assert.equal(n.team[0].energy,1);assert.equal(n.team[0].extraCooldowns.ward,4);assert.equal(n.team[1].hp,Math.round(n.team[1].beast.hp*.3));assert.equal(n.team[1].energy,0);assert.equal(n.team[1].cooldown,1);assert.equal(n.team[1].extraCooldowns.heavy,2);assert.equal(n.tactics.allies.aqua.used,true);assert.equal(n.tactics.allies.aqua.burn,0);assert.equal(n.tactics.allies.aqua.wet,undefined);assert.equal(n.tactics.allies.aqua.shieldLock,2);assert.equal(n.tactics.allies.dawnstag.used,true);assert.ok(n.deployed.includes('aqua'));assert.equal(phases.filter(p=>p.revivedAllyId==='aqua').length,1);assert.equal(phases.filter(p=>p.side==='ally'&&p.allyId==='aqua').length,0);assert.ok(g.legalDuoAction(n,'aqua','attack'));});
 test('Preview 2: dead on entry, frozen caster, low energy and spent passive cannot resurrect',()=>{for(const scenario of ['entry','frozen','spent','energy']){const b=fixture();if(scenario==='entry')b.deployed=['dawnstag'];if(scenario==='frozen')b.tactics.allies.dawnstag.freeze=1;if(scenario==='spent')b.tactics.allies.dawnstag.used=true;if(scenario==='energy')b.team[0].energy=2;const phases=[];const n=g.resolveDuoRound(b,{dawnstag:'ward'},p=>phases.push(p));assert.equal(n.team[1].hp,0,scenario);assert.ok(!phases.some(p=>p.revivedAllyId),scenario);if(scenario==='energy')assert.equal(n,b);}});
 test('Preview 2: a target killed earlier in the current round cannot execute its reserved action after revival',()=>{const b=fixture();b.team[1].hp=1;b.team[1].energy=4;b.team[1].cooldown=0;b.team[1].beast={...b.team[1].beast,speed:40};b.enemy={...b.enemy,attack:100,speed:150};b.tactics.enemy.freeze=0;b.tactics.enemyEnergy=0;assert.equal(g.duoEnemyPlan(b).target,'aqua');const phases=[];const n=g.resolveDuoRound(b,{dawnstag:'ward',aqua:'skill'},p=>phases.push(p));assert.equal(n.team[1].hp,Math.round(n.team[1].beast.hp*.3));assert.equal(n.team[1].energy,0);assert.equal(n.team[1].cooldown,0);assert.equal(phases.filter(p=>p.revivedAllyId==='aqua').length,1);assert.ok(!phases.some(p=>p.side==='ally'&&p.allyId==='aqua'&&p.action==='skill'));});
 test('Preview 2: a normal earned dawnstag and its actual revival round trip through save codec',()=>{const s=saves.freshSnapshot('clearing');const win=finishFixture({...g.createBattle('dawnstag',s.progress),enemyHp:1,captureRoll:0,lootRoll:1});s.bag=_module10.grantHuntLoot(s.bag,s.progress,win);s.progress=g.claimVictory(s.progress,win);assert.ok(s.progress.cards.includes('dawnstag'));s.team=['dawnstag','aqua'];s.battle=g.createDuoBattle('moss',s.progress,s.team);s.battle.team[1].hp=0;s.battle.team[0].energy=4;s.battle.tactics=g.freshTactics(s.battle);s.battle.tactics.enemy.freeze=1;s.battle=g.resolveDuoRound(s.battle,{dawnstag:'ward'});assert.equal(s.battle.tactics.allies.dawnstag.used,true);assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);});
 test('Preview 2: Ren quest requires the previous chapter objectives, needs victory not a capture, and pays only once',()=>{const s=saves.freshSnapshot();const ids=['echoSurvey','echoWatch','echoChorus','echoSilence',...q.CHAPTER_III.slice(0,q.CHAPTER_III.indexOf('dawnHunt'))];assert.equal(q.questStatus('dawnHunt',s.bag,s.progress),'locked');let bag={...s.bag,quests:{accepted:ids,claimed:ids}};assert.equal(q.questStatus('dawnHunt',bag,s.progress),'available');assert.equal(q.acceptQuest(bag,'dawnHunt',true,'city'),bag);bag=q.acceptQuest(bag,'dawnHunt',true,'city2');assert.equal(q.questStatus('dawnHunt',bag,s.progress),'active');const progress={...s.progress,defeated:['dawnstag']};assert.equal(q.questStatus('dawnHunt',bag,progress),'ready');const gold=q.questGold(bag);bag=q.claimQuest(bag,progress,'dawnHunt',true,'city2');assert.equal(q.questGold(bag)-gold,150);assert.equal(q.claimQuest(bag,progress,'dawnHunt',true,'city2'),bag);});
}

// Preview 3: verify real playable route, exact gate conditions and geometry.
{
 const {test}=_module0,assert=_module1.default,w=_module14,inv=_module4,ex=exploration43;
 const {mapGates}=await import('../src/components/minimapModel.ts');
 const {groundDetails,clearForPlants}=await import('../src/components/worldDetail.ts');
 const {atlasRoute,atlasEdgesMatchWorld}=await import('../src/components/atlasModel.ts');
 const travel=(p,z,echo)=>w.travelDestination(p,z,true,true,true,true,true,true,true,true,true,true,echo);
 test('Preview 3: east route opens only after ten echo trials and returns through distinct gates',()=>{
  const open={open:true,cleared:10};
  for(const n of [0,1,9])assert.equal(travel(w.VALLEY_GROVE_GATE,'valley',{open:true,cleared:n}),null);
  assert.equal(travel(w.VALLEY_GROVE_GATE,'valley',{open:false,cleared:10}),null);
  const steps=[['valley',w.VALLEY_GROVE_GATE,'grove'],['grove',w.FRONTIER_EAST,'ridge'],['ridge',w.FRONTIER_WEST,'grove'],['grove',w.FRONTIER_WEST,'valley']];
  for(const [z,p,d] of steps){assert.ok(w.freePoint(p,z));assert.equal(w.gateFor(p,z),d);const dest=travel(p,z,open);assert.equal(dest.zone,d);assert.ok(w.freePoint(dest.position,d));assert.equal(w.gateFor(dest.position,d),null);assert.ok(mapGates(z).some(g=>g.x===p.x&&g.z===p.z));}
  assert.ok(atlasEdgesMatchWorld());assert.deepEqual(atlasRoute('valley','ridge'),['valley','grove','ridge']);
 });
 test('Preview 3: every encounter, exit, waypoint and resource is reachable on the collision grid',()=>{
  for(const zone of ['grove','ridge']){
   const nodes=[...w.encountersFor(zone),...inv.resourcesFor(zone),...ex.WAYPOINTS.filter(n=>n.zone===zone),...ex.FRONTIER_TREASURES.filter(n=>n.zone===zone),...mapGates(zone)];
   const start=w.FRONTIER_START,q=[start],seen=new Set([`${start.x},${start.z}`]);
   for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,z:q[i].z+dz},k=`${p.x},${p.z}`;if(!seen.has(k)&&w.freePoint(p,zone)){seen.add(k);q.push(p);}}
   for(const n of nodes){assert.ok(w.freePoint(n,zone),`${zone}/${n.name??n.label}`);assert.ok(q.some(p=>Math.hypot(p.x-n.x,p.z-n.z)<1),`${zone}/${n.name??n.label} inaccessible`);}
   for(const n of inv.resourcesFor(zone)){assert.equal(inv.nearestResource(n,[],zone).id,n.id);assert.equal(w.gateFor(n,zone),null);}
   for(const n of ex.FRONTIER_TREASURES.filter(n=>n.zone===zone)){assert.equal(inv.nearestResource(n,[],zone),null);assert.equal(w.gateFor(n,zone),null);}
   const dense=groundDetails(zone,'standard');assert.equal(dense.length,1850);assert.equal(groundDetails(zone,'low').length,360);assert.ok(dense.every(p=>clearForPlants(zone,p)));
  }
 });
 test('Preview 3: unlocked beacons allow travel, locked beacons and combat do not',async()=>{
  const bag=inv.emptyBag(),{ECHO_TRIALS}=await import('../src/game/echoTower.ts');
  const a=ex.WAYPOINTS.find(n=>n.zone==='grove'),b=ex.WAYPOINTS.find(n=>n.zone==='ridge');assert.equal(ex.discover(bag,a.id,a,a.zone),bag);
  let open={...bag,quests:{accepted:['echoSurvey','echoWatch'],claimed:['echoSurvey','echoWatch']},exploration:{visited:['echo'],waypoints:[],treasures:ECHO_TRIALS.map(t=>t.id)}};
  open=ex.discover(open,a.id,a,a.zone);assert.equal(ex.cityTravelDestination(open,a.zone,a,b.id),null);open=ex.discover(open,b.id,b,b.zone);
  assert.deepEqual(ex.cityTravelDestination(open,a.zone,a,b.id),{zone:b.zone,position:{x:b.x,z:b.z}});assert.equal(ex.cityTravelDestination(open,a.zone,a,b.id,true),null);
  assert.equal(ex.cityTravelDestination(open,a.zone,{x:20,z:20},b.id),null);
  const t=ex.FRONTIER_TREASURES[0];open=ex.discover(open,t.id,t,t.zone);assert.equal(ex.discover(open,t.id,t,t.zone),open);
 });
 test('Preview 3: population respawn clocks are independent and locked region saves rejected',()=>{
  const hunt=_module11,now=1700000000000,id='chimeowl';const timers=hunt.scheduleRespawn({},id,'Эпический',now,'grove');
  assert.equal(hunt.respawnRemaining(timers,id,now,'grove'),90);assert.equal(hunt.respawnRemaining(timers,id,now,'ridge'),0);assert.equal(hunt.respawnRemaining(timers,id,now,'valley'),0);
  const s=_module2.freshSnapshot();assert.throws(()=>_module2.decodeSave(_module2.encodeSave({...s,zone:'grove',position:w.FRONTIER_START})));
 });
}

// Preview 4: independent third-tower progression, physical reachability and rewards.
{
 const {test}=_module0,assert=_module1.default,w=_module14;
 const {STAR_ZONES,STAR_TRIALS,canVisitStar}=await import('../src/game/starTower.ts');
 const {ECHO_TRIALS,echoProgress}=await import('../src/game/echoTower.ts');
 const ex=await import('../src/game/exploration.ts');
 const {atlasRoute,atlasEdgesMatchWorld,atlasRegion}=await import('../src/components/atlasModel.ts');
 const {mapGates}=await import('../src/components/minimapModel.ts');
 const {bossKind,bossState}=await import('../src/game/bossMechanics.ts');
 const quests=['echoSurvey','echoWatch'],base=ECHO_TRIALS.map(t=>t.id),seals=['grove-sun-seal','ridge-star-seal'];
 const unlocked=()=>echoProgress(quests,[...base,...seals]);
 const travel=(p,z,e)=>w.travelDestination(p,z,false,false,false,false,false,false,false,false,false,false,e);
 test('Preview 4: gate requires both seals and completed Echo; each floor is unlocked only by previous victory',()=>{
  assert.equal(travel(w.STAR_GATE,'ridge',echoProgress(quests,base)),null);
  assert.equal(travel(w.STAR_GATE,'ridge',echoProgress(quests,[...base,seals[0]])),null);
  assert.equal(travel(w.STAR_GATE,'ridge',echoProgress(quests,[...base.slice(0,9),...seals])),null);
  assert.deepEqual(travel(w.STAR_GATE,'ridge',unlocked()),{zone:'star1',position:w.TOWER2_START});
  assert.ok(w.freePoint(w.STAR_GATE,'ridge')&&w.freePoint(w.STAR_RETURN,'ridge'));
  for(const [i,t] of STAR_TRIALS.entries()){
   const before=echoProgress(quests,[...base,...seals,...STAR_TRIALS.slice(0,i).map(x=>x.id)]),after=echoProgress(quests,[...base,...seals,...STAR_TRIALS.slice(0,i+1).map(x=>x.id)]);
   assert.equal(before.star.cleared,i);assert.ok(canVisitStar(t.zone,before));
   assert.equal(travel(w.TOWER_ASCENT,t.zone,before),null);
   assert.equal(travel(w.TOWER_ASCENT,t.zone,after)?.zone,STAR_ZONES[i+1]);
   assert.equal(travel(w.TOWER_EXIT,t.zone,after)?.zone,STAR_ZONES[i-1]??'ridge');
   assert.equal(w.towerFastDestination('ridge',w.STAR_GATE,i+1,[],[],false,before),null);
   assert.equal(w.towerFastDestination('ridge',w.STAR_GATE,i+1,[],[],false,after)?.zone,t.zone);
   assert.equal(w.towerFastDestination('ridge',w.STAR_GATE,i+1,[],[],true,after),null);
  }
  assert.ok(atlasEdgesMatchWorld());assert.deepEqual(atlasRoute('valley','star'),['valley','grove','ridge','star']);
 });
 test('Preview 4: all ten trials and portals reachable on a half-unit collision grid',()=>{
  for(const t of STAR_TRIALS){const start=w.TOWER2_START,queue=[start],seen=new Set([`${start.x},${start.z}`]);for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const p={x:queue[i].x+dx,z:queue[i].z+dz},k=`${p.x},${p.z}`;if(!seen.has(k)&&w.freePoint(p,t.zone)){seen.add(k);queue.push(p);}}for(const n of [t,w.TOWER_RETURN,...mapGates(t.zone)]){assert.ok(w.freePoint(n,t.zone),`${t.zone}: ${JSON.stringify(n)}`);assert.ok(queue.some(p=>Math.hypot(p.x-n.x,p.z-n.z)<.75),`${t.zone} unreachable`);}}
 });
 test('Preview 4: trial rewards single-use, gaps rejected, and astral guardian uses telegraphed boss phases',()=>{
  const s=_module2.freshSnapshot(),bag={...s.bag,quests:{accepted:quests,claimed:quests},exploration:{visited:['echo','grove','ridge'],waypoints:[],treasures:[...base,...seals]}};
  let current=bag;const {createDuoBattle,withTowerTrial}= _module6;
  for(const [i,t] of STAR_TRIALS.entries()){
   const b=withTowerTrial(createDuoBattle(t.enemy,0,['aqua','moss']),t),win={...b,status:'victory',enemyHp:0};
   if(i>0)assert.equal(ex.claimTrialVictory(bag,win),bag);
   const next=ex.claimTrialVictory(current,win);assert.notEqual(next,current);assert.equal(ex.treasureGold(next)-ex.treasureGold(current),t.gold);assert.equal(ex.claimTrialVictory(next,win),next);current=next;
  }
  const last=STAR_TRIALS.at(-1),b=withTowerTrial(createDuoBattle(last.enemy,0,['aqua','moss']),last);assert.equal(bossKind(b.enemy),'star');assert.equal(bossState(b).phase,1);assert.equal(ex.regionFor(last.zone),'star');assert.equal(atlasRegion(current,s.progress,'star10','star').seals,10);
  assert.equal(echoProgress(quests,current.exploration.treasures).star.cleared,10);
 });
}

// Preview 5: frontier-native species, single-use passives, genuine capture and save.
{
 const {test}=_module0,assert=_module1.default,g=_module6,w=_module14,saves=_module2;
 const {cardNumber}=await import('../src/game/cardIdentity.ts');
 const {cardPortrait}=await import('../src/components/portraitAssets.ts');
 const {beastRole}=await import('../src/game/combatRoles.ts');
 const {habitat,BESTIARY_IDS}=await import('../src/game/bestiary.ts');
 const {captureChance,respawnSeconds}=await import('../src/game/hunting.ts');
 const {LOOT_RULES}=await import('../src/game/loot.ts');
 test('Preview 5: native species have stable identities, original art, roles and reachable habitats',()=>{
  for(const [id,zone,number,role,name,rate,seconds,item] of [['amberlynx','grove','SC 033','assassin','Златолесье',.18,90,'fireEssence'],['stargolem','ridge','SC 034','tank','Сумеречный кряж',.1,120,'prismChip']]){
   assert.equal(cardNumber(id),number);assert.equal(beastRole(id),role);assert.equal(habitat(id),name);assert.equal(BESTIARY_IDS.filter(x=>x===id).length,1);assert.equal(captureChance(g.BEASTS[id].rarity),rate);assert.equal(respawnSeconds(g.BEASTS[id].rarity),seconds);assert.equal(LOOT_RULES[id].item,item);assert.ok(w.encountersFor(zone).some(e=>e.id===id&&w.freePoint(e,zone)));assert.ok(!w.encountersFor('valley').some(e=>e.id===id));assert.ok(_module8.existsSync(new URL(cardPortrait(id))));
  }
 });
 test('Preview 5: amber lynx gains one 20% bonus on a burning target, not on a clean target',()=>{
  const setup=(burn,used)=>{const b=g.createDuoBattle('stone',0,['amberlynx']);b.enemy={...b.enemy,hp:5000,defense:0,speed:1};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemy.freeze=1;b.tactics.enemy.burn=burn;b.tactics.allies.amberlynx.used=used;return b;};
  const run=b=>{const phases=[];const next=g.resolveDuoRound(b,{amberlynx:'attack'},x=>phases.push(x));return {next,hit:phases.find(x=>x.side==='ally'&&!x.endRound)};};
  const active=run(setup(2,false)),spent=run(setup(2,true)),clean=run(setup(0,false));assert.equal(-active.hit.enemyDelta,Math.round(-spent.hit.enemyDelta*1.2));assert.equal(spent.hit.enemyDelta,clean.hit.enemyDelta);assert.equal(active.next.tactics.allies.amberlynx.used,true);assert.equal(clean.next.tactics.allies.amberlynx.used,false);assert.ok(active.hit.passives.some(x=>x.includes('Янтарная охота')));assert.ok(!spent.hit.passives.some(x=>x.includes('Янтарная охота')));
 });
 test('Preview 5: star golem uses shared shield lock and receives energy only on first surviving shield break',()=>{
  const setup=(used,shield)=>{const b=g.createDuoBattle('stone',0,['stargolem']);b.enemy={...b.enemy,hp:5000,attack:120,speed:140};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemyEnergy=0;b.team[0].energy=0;Object.assign(b.tactics.allies.stargolem,{shield,shieldRounds:2,shieldLock:3,used});return b;};
  const a=g.resolveDuoRound(setup(false,1),{stargolem:'attack'}),b=g.resolveDuoRound(setup(true,1),{stargolem:'attack'}),c=g.resolveDuoRound(setup(false,0),{stargolem:'attack'});assert.equal(a.team[0].energy,4);assert.equal(b.team[0].energy,3);assert.equal(c.team[0].energy,3);assert.equal(a.tactics.allies.stargolem.used,true);assert.equal(c.tactics.allies.stargolem.used,false);assert.ok(a.team[0].hp>0);
  const x=g.createDuoBattle('moss',0,['stargolem']);x.team[0].energy=4;x.tactics=g.freshTactics(x);x.tactics.enemy.freeze=1;const next=g.resolveDuoRound(x,{stargolem:'ward'});assert.equal(next.tactics.allies.stargolem.shield,Math.round(x.ally.hp*.23));assert.equal(next.tactics.allies.stargolem.shieldLock,4);assert.equal(next.team[0].extraCooldowns.ward,4);
 });
 test('Preview 5: both cards are earned through genuine victory, loot, equipment-compatible progress and save reload',()=>{
  const s=saves.freshSnapshot('clearing');for(const id of ['amberlynx','stargolem']){const win=finishFixture({...g.createBattle(id,s.progress),enemyHp:1,captureRoll:0,lootRoll:0});s.bag=_module10.grantHuntLoot(s.bag,s.progress,win);s.progress=g.claimVictory(s.progress,win);assert.ok(s.progress.cards.includes(id));assert.equal(s.bag.hunts[id].wins,1);}
  s.team=['amberlynx','stargolem'];s.battle=g.createDuoBattle('moss',s.progress,s.team);assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
 });
}

_module0.test('Preview 6: frontier contracts preserve prerequisites, individual quotas, routes and one-time rewards',()=>{
 const a=_module1.default,q=_module5,s=_module2.freshSnapshot();
 const ids=['echoSurvey','echoWatch','echoChorus','echoSilence',...q.CHAPTER_III.slice(0,q.CHAPTER_III.indexOf('frontierHunt'))];
 a.equal(q.questStatus('frontierHunt',s.bag,s.progress),'locked');
 let bag={...s.bag,quests:{accepted:ids,claimed:ids}};
 a.equal(q.questStatus('frontierHunt',bag,s.progress),'available');
 a.equal(q.acceptQuest(bag,'frontierHunt',true,'city'),bag);
 const p={...s.progress,defeated:['amberlynx','stargolem']};
 bag=q.acceptQuest(bag,'frontierHunt',true,'city2');
 a.equal(q.questProgress('frontierHunt',bag,p),2);
 const gold=q.questGold(bag);bag=q.claimQuest(bag,p,'frontierHunt',true,'city2');
 a.equal(q.questGold(bag)-gold,180);a.equal(q.claimQuest(bag,p,'frontierHunt',true,'city2'),bag);
 a.equal(q.questStatus('frontierCaches',bag,p),'available');
 a.equal(q.questStatus('frontierPatrol',bag,p),'locked');
 a.equal(q.questProgress('frontierPatrol',{...bag,hunts:{amberlynx:{repeats:20},stargolem:{repeats:1}}},p),4);
 a.equal(q.questProgress('frontierPatrol',{...bag,hunts:{amberlynx:{repeats:3},stargolem:{repeats:3}}},p),6);
});

// Preview 7: independent star boss patrol, cooldown and reward integrity.
{
 const {STAR_TRIALS}=await import('../src/game/starTower.ts');
 const {explorationLootAvailable}=await import('../src/game/exploration.ts');
 const t=STAR_TRIALS.at(-1),h=_module11,w=_module14,a=_module1.default,now=1700000000000;
 _module0.test('Preview 7: star boss moves safely around its own hall',()=>{
  let p=h.startPatrol(t),seed=43,max=0;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<2400;i++){const old=p.point;p=h.patrolStep(p,t,t.zone,.05,rng);a.ok(w.freePoint(p.point,t.zone));a.ok(Math.hypot(p.point.x-old.x,p.point.z-old.z)<=.043);max=Math.max(max,Math.hypot(p.point.x-t.x,p.point.z-t.z));}a.ok(max>2);
 });
 _module0.test('Preview 7: repeat star encounter uses moving target and independent 180s timer',()=>{
  const b=_module6.withTowerTrial(_module6.createBattle(t.enemy),t),win={...b,status:'victory',enemyHp:0},initial=h.scheduleNoctylRespawn({},now-5000),timers=h.victoryRespawns(initial,win,t.zone,now);
  a.equal(h.starBossRespawnRemaining(timers,now),180);a.equal(h.noctylRespawnRemaining(timers,now),175);a.equal(h.victoryRespawns(initial,b,t.zone,now),initial);a.equal(h.victoryRespawns(initial,win,'echo10',now),initial);
  const bag=_module4.emptyBag(),point={x:t.x+2.35,z:t.z},live=[{...point,id:t.enemy,trial:t.id,name:t.name,color:'#fff',level:t.level}];a.ok(w.freePoint(point,t.zone));
  const target=(p,clock)=>_module18.selectInteraction(p,t.zone,live,[],false,true,bag,timers,clock);
  a.equal(target(point,now+179999),null);a.equal(target(point,now+180000)?.node.id,t.id);a.equal(target(t,now+180000),null);a.equal(_module18.selectInteraction(t,t.zone,[],[],false,true,bag,{},now),null);
  const claimed={visited:['star'],waypoints:[],treasures:[t.id]};a.equal(explorationLootAvailable(t,claimed,timers,now),false);a.equal(explorationLootAvailable(t,claimed,timers,now+180000),true);
  a.equal(h.starBossRespawnRemaining(h.victoryRespawns(timers,win,t.zone,now+180000),now+180000),180);
 });
}
_module0.test('Preview 7: Sideris uses its own phase-3 squad attack with energy drain and weakness',async()=>{
 const {STAR_TRIALS}=await import('../src/game/starTower.ts');
 const {bossKind,bossState,bossWarning}=await import('../src/game/bossMechanics.ts');
 const g=_module6,a=_module1.default,t=STAR_TRIALS.at(-1);
 let b=g.withTowerTrial(g.createDuoBattle(t.enemy,0,['aqua','moss']),t);
 a.equal(bossKind(b.enemy),'star');a.notEqual(b.enemy.name,g.BEASTS.aether.name);a.equal(g.beastMoves(b.enemy).skill.effect,'vulnerable');
 b.enemy={...b.enemy,hp:5000,attack:30,defense:500,speed:1};b.enemyHp=1400;
 b.team=b.team.map(f=>({...f,beast:{...f.beast,hp:1000,attack:1,defense:0},hp:1000}));b.ally=b.team[0].beast;b.allyHp=1000;
 b.tactics=g.freshTactics(b);b.tactics.enemy.used=true; // isolate the phase-3 attack after the half-health passive
 b.boss={...bossState(b),phase:3,charge:2,ready:true};
 a.match(bossWarning(b).title,/Коллапс созвездий/);
 const phases=[],next=g.resolveDuoRound(b,{aqua:'attack',moss:'attack'},p=>phases.push(p));
 a.equal(phases.filter(p=>p.side==='enemy'&&p.title==='Коллапс созвездий').length,2);
 a.ok(next.team.every(f=>f.hp>0&&f.hp<1000&&f.energy===3));
 a.ok(next.team.every(f=>next.tactics.allies[f.id].weak===1));a.equal(next.boss.recovery,1);
});

{
 const g=await import('../src/game/battle.ts'),w=await import('../src/game/world.ts'),saves=await import('../src/game/save.ts');
 const {cardNumber}=await import('../src/game/cardIdentity.ts');
 const {habitat}=await import('../src/game/bestiary.ts');
 test('Preview 8: mistowl SC 035 is reachable, collectible and persists in a saved active team',()=>{
  assert.equal(cardNumber('mistowl'),'SC 035');assert.equal(habitat('mistowl'),'Златолесье');assert.ok(w.encountersFor('grove').some(e=>e.id==='mistowl'&&w.freePoint(e,'grove')));
  const s=saves.freshSnapshot('clearing');const win=finishFixture({...g.createBattle('mistowl',s.progress),enemyHp:1,captureRoll:0,lootRoll:0});s.progress=g.claimVictory(s.progress,win);s.bag=_module10.grantHuntLoot(s.bag,saves.freshSnapshot('clearing').progress,win);assert.ok(s.progress.cards.includes('mistowl'));assert.equal(s.bag.hunts.mistowl.wins,1);s.team=['mistowl'];s.battle=g.createDuoBattle('moss',s.progress,s.team);assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
 });
 test('Preview 8: mistowl gains exactly one 15% bonus on a slowed target',()=>{
  const run=(slow,used)=>{const b=g.createDuoBattle('stone',0,['mistowl']);b.enemy={...b.enemy,hp:5000,defense:0,speed:1};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemy.freeze=1;if(slow)b.tactics.enemy.slow=2;b.tactics.allies.mistowl.used=used;const phases=[];const next=g.resolveDuoRound(b,{mistowl:'attack'},x=>phases.push(x));return {next,hit:phases.find(x=>x.side==='ally'&&!x.endRound)};};
  const a=run(true,false),b=run(true,true),c=run(false,false);assert.equal(-a.hit.enemyDelta,Math.round(-b.hit.enemyDelta*1.15));assert.equal(b.hit.enemyDelta,c.hit.enemyDelta);assert.equal(a.next.tactics.allies.mistowl.used,true);assert.ok(a.hit.passives.some(x=>x.includes('Тихая засада')));assert.equal(c.next.tactics.allies.mistowl.used,false);
 });
}

// Preview 9: full frontier roster, capture, loot, and passive invariants.
{
 const {test}=_module0,assert=_module1.default,g=_module6,w=_module14,saves=_module2;
 const {cardNumber}=await import('../src/game/cardIdentity.ts');
 const {cardPortrait}=await import('../src/components/portraitAssets.ts');
 const {habitat}=await import('../src/game/bestiary.ts');
 const {beastRole}=await import('../src/game/combatRoles.ts');
 const specs=[['sunjackal','grove','burn'],['reedserpent','grove','slow'],['mossstag','grove','shield'],['stormlynx','grove','vulnerable'],['frostgolem','ridge','shield'],['ashowl','ridge','burn'],['runelynx','ridge','weak'],['auroraowl','ridge','vulnerable']];
 for(const [index,[id,zone,condition]] of specs.entries()){
  test(`Preview 9: ${id} encounter, capture, loot and active battle save`,()=>{
   assert.equal(cardNumber(id),`SC ${String(index+36).padStart(3,'0')}`);
   assert.equal(habitat(id),zone==='grove'?'Златолесье':'Сумеречный кряж');
   assert.ok(w.encountersFor(zone).some(e=>e.id===id&&w.freePoint(e,zone)),`${id}: blocked encounter`);
   assert.ok(_module8.existsSync(new URL(cardPortrait(id))));
   assert.equal(beastRole(id),condition==='shield'?'tank':'assassin');
   const s=saves.freshSnapshot('clearing');const win=finishFixture({...g.createBattle(id,s.progress),enemyHp:1,captureRoll:0,lootRoll:0});
   s.bag=_module10.grantHuntLoot(s.bag,s.progress,win);s.progress=g.claimVictory(s.progress,win);
   assert.ok(s.progress.cards.includes(id));assert.equal(s.bag.hunts[id].wins,1);assert.equal(s.bag.hunts[id].drops,1);
   s.team=[id];s.battle=g.createDuoBattle('moss',s.progress,s.team);
   assert.deepEqual(saves.decodeSave(saves.encodeSave(s)),s);
  });
  test(`Preview 9: ${id} passive triggers once only under its stated condition`,()=>{
   if(condition==='shield'){
    const run=(used,shield)=>{const b=g.createDuoBattle('stone',0,[id]);b.enemy={...b.enemy,hp:5000,attack:120,speed:160};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemyEnergy=0;b.team[0].energy=0;Object.assign(b.tactics.allies[id],{shield,shieldRounds:2,shieldLock:3,used});return g.resolveDuoRound(b,{[id]:'attack'});};
    const active=run(false,1),spent=run(true,1),clean=run(false,0);assert.equal(active.team[0].energy,4);assert.equal(spent.team[0].energy,3);assert.equal(clean.team[0].energy,3);assert.equal(active.tactics.allies[id].used,true);assert.equal(clean.tactics.allies[id].used,false);
   }else{
    const run=(status,used)=>{const b=g.createDuoBattle('stone',0,[id]);b.enemy={...b.enemy,hp:5000,defense:0,speed:1};b.enemyHp=5000;b.tactics=g.freshTactics(b);b.tactics.enemy.freeze=1;if(status)b.tactics.enemy[condition]=2;b.tactics.allies[id].used=used;const phases=[];const next=g.resolveDuoRound(b,{[id]:'attack'},x=>phases.push(x));return {next,hit:phases.find(x=>x.side==='ally'&&!x.endRound)};};
    const active=run(true,false),spent=run(true,true),clean=run(false,false);assert.equal(-active.hit.enemyDelta,Math.round(-spent.hit.enemyDelta*1.15));assert.equal(active.next.tactics.allies[id].used,true);assert.equal(clean.next.tactics.allies[id].used,false);assert.ok(active.hit.passives.some(x=>x.includes(g.PASSIVES[id].name)));assert.ok(!spent.hit.passives.some(x=>x.includes(g.PASSIVES[id].name)));
   }
  });
 }
}

test('Preview 10: Sideris repeat reward respects cooldown, first-clear gate and economy ledger',async()=>{
 const ex=await import('../src/game/exploration.ts'),{STAR_TRIALS}=await import('../src/game/starTower.ts');
 const t=STAR_TRIALS.at(-1),now=1700000000000,b=_module6.withTowerTrial(_module6.createBattle(t.enemy),t),win={...b,status:'victory',enemyHp:0};
 const empty=_module4.emptyBag(),base={...empty,exploration:{visited:['star'],waypoints:[],treasures:[t.id]}};
 assert.equal(ex.grantStarRepeat(empty,win,{},now),empty);assert.equal(ex.grantStarRepeat(base,b,{},now),base);
 assert.equal(ex.grantStarRepeat(base,win,{'star-crown':now+1},now),base);
 const next=ex.grantStarRepeat(base,win,{},now);assert.equal(next.exploration.starRepeats,1);assert.equal(ex.treasureGold(next)-ex.treasureGold(base),90);assert.equal(next.items.prismChip,2);assert.equal(next.items.rune,1);
 assert.equal(ex.grantStarRepeat(next,win,{},now),next);assert.equal(ex.grantStarRepeat(next,win,{},now+179999),next);
 const again=ex.grantStarRepeat(next,win,{},now+180000);assert.equal(again.exploration.starRepeats,2);assert.equal(ex.treasureMaterials(again).prismChip-ex.treasureMaterials(base).prismChip,4);
 const preview=_module10.huntReward(_module2.freshSnapshot().progress,win,next);assert.equal(preview.gold,90);assert.deepEqual(preview.items,{prismChip:2,rune:1});
});

for(const id of ['elite-grove','elite-ridge']) test(`Preview 11: ${id} unlock, map and one-time reward`,async()=>{
 const ex=await import('../src/game/exploration.ts'),w=await import('../src/game/world.ts'),{towerTrial}=await import('../src/game/towerTrials.ts'),t=towerTrial(id),g=_module6;
 assert.ok(w.freePoint(t,t.zone));
 const queue=[w.FRONTIER_START],seen=new Set([`${queue[0].x},${queue[0].z}`]);for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:queue[i].x+dx,z:queue[i].z+dz},k=`${p.x},${p.z}`;if(!seen.has(k)&&w.freePoint(p,t.zone)){seen.add(k);queue.push(p);}}assert.ok(queue.some(p=>Math.hypot(p.x-t.x,p.z-t.z)<1.1));
 const empty=_module4.emptyBag(),base={...empty,exploration:{visited:['star'],waypoints:[],treasures:['star-crown']}};
 const b=g.withTowerTrial(g.createBattle(t.enemy),t),win={...b,status:'victory',enemyHp:0};
 assert.equal(ex.explorationLootAvailable(t,empty.exploration),false);assert.equal(ex.claimTrialVictory(empty,win),empty);assert.equal(ex.explorationLootAvailable(t,base.exploration),true);
 assert.equal(ex.claimTrialVictory(base,b),base);const next=ex.claimTrialVictory(base,win);assert.ok(next.exploration.treasures.includes(id));assert.ok(next.exploration.visited.includes(t.zone));assert.equal(ex.treasureGold(next)-ex.treasureGold(base),t.gold);for(const [k,n] of Object.entries(t.items))assert.equal(next.items[k],n);
 assert.equal(ex.claimTrialVictory(next,win),next);assert.equal(ex.explorationLootAvailable(t,next.exploration),false);assert.equal(_module10.huntReward(g.initialProgress,win,next).gold,0);assert.equal(g.captureResult(g.initialProgress,win,0),'missed');
});

_module0.test('Star tower exterior has collision and accessible entrance', async()=>{
 const w=await import('../src/game/world.ts');
 _module1.ok(w.obstaclesFor('ridge').some(o=>o.kind==='tower'&&o.x===w.STAR_TOWER_CENTER.x&&o.z===w.STAR_TOWER_CENTER.z));
 _module1.ok(!w.freePoint({x:0,z:-25},'ridge'));
 for(let z=w.STAR_RETURN.z;z>=w.STAR_GATE.z;z-=.25) _module1.ok(w.freePoint({x:0,z},'ridge'));
 const source=_module8.readFileSync(new URL('../src/components/World.tsx',import.meta.url),'utf8');
 _module1.ok(source.includes('exteriorTower(starTower,starWall'));
});

// PREVIEW12: unique Sideris art, independent of collectible Aether.
_module0.test('PREVIEW12 Sideris uses its own trial sprite and portrait',async()=>{
 const {towerTrial}=await import('../src/game/towerTrials.ts');
 const {encounterPortrait,cardPortrait}=await import('../src/components/portraitAssets.ts');
 const assert=_module1.default;
 assert.equal(towerTrial('star-crown').art,'sideris');
 assert.notEqual(encounterPortrait('aether','star-crown'),cardPortrait('aether'));
 assert.ok(_module8.existsSync(new URL(encounterPortrait('aether','star-crown'))));
 assert.ok(_module8.existsSync(new URL('../src/assets/trials/sideris.webp',import.meta.url)));
 for(const action of ['skill','heavy','ward'])assert.ok(_module8.existsSync(new URL(`../src/assets/trial-skills/star-crown-${action}.webp`,import.meta.url)));const {passiveArtwork}=await import('../src/components/passiveArtwork.ts');assert.ok(passiveArtwork('aether','star-crown').path);assert.ok(!_module8.existsSync(new URL('../src/assets/trial-skills/star-crown-passive.webp',import.meta.url)));
});

// PREVIEW13: art delivery, identity separation, geometry and save roundtrips.
{
 const {test}=_module0,assert=_module1.default;
 const {createHash}=await import('node:crypto');
 const {towerTrial}=await import('../src/game/towerTrials.ts');
 const {cardPortrait,encounterPortrait}=await import('../src/components/portraitAssets.ts');
 const {contactReach,battleStageGeometry}=await import('../src/components/battleStage.ts');
 const {beastMoveFx}=await import('../src/components/beastBattleFx.ts');
 const {skillChoreography}=await import('../src/components/skillChoreography.ts');
 const {cardNumber}=await import('../src/game/cardIdentity.ts');
 const manifest=JSON.parse(_module8.readFileSync(new URL('../production/art-v090p13.json',import.meta.url),'utf8'));
 const ids=['mistowl','sunjackal','reedserpent','mossstag','stormlynx','frostgolem','ashowl','runelynx','auroraowl'];
 const read=p=>_module8.readFileSync(new URL('../'+p,import.meta.url));
 const dimensions=b=>{assert.equal(b.toString('ascii',8,12),'WEBP');const kind=b.toString('ascii',12,16);if(kind==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];if(kind==='VP8 ' )return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];assert.equal(kind,'VP8L');const bits=b.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];};
 test('PREVIEW13 all 84 historical illustrations have verified current or archived status',()=>{
  assert.equal(Object.keys(manifest).length,11);const hashes=new Set(),paths=new Set();
  for(const [id,entry] of Object.entries(manifest)){
   assert.equal(entry.files.length,ids.includes(id)?8:6);
   for(const f of entry.files){if(f.archivedIn){assert.equal(f.archivedIn,'CARD_GAMEv2_V0.9.0_PREVIEW64.zip');assert.ok(!_module8.existsSync(new URL('../'+f.path,import.meta.url)));hashes.add(f.sha256);paths.add(f.path);continue;}const b=read(f.path);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);assert.ok(!hashes.has(f.sha256));assert.ok(!paths.has(f.path));hashes.add(f.sha256);paths.add(f.path);const sprite=f.path===entry.sprite;assert.deepEqual(dimensions(b),sprite?[600,480]:f.path.includes('portraits/')?[512,1024]:[256,256]);if(sprite){assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&0x10);}}
  }assert.equal(hashes.size,84);
 });
 for(const [index,id] of ids.entries())test(`PREVIEW13 ${id}: identity, equipment anchors, FX and saved battle`,()=>{
  assert.equal(cardNumber(id),`SC ${String(index+35).padStart(3,'0')}`);assert.ok(_module8.existsSync(new URL(cardPortrait(id))));
  
  assert.equal(contactReach(600,id),600*manifest[id].contact);const g=battleStageGeometry(600,480,1,id);assert.ok(Math.abs(g.diameter-1200*manifest[id].shield[0])<1e-8);
  for(const action of ['skill','heavy','ward']){assert.ok(beastMoveFx(id,action));assert.ok(skillChoreography(id,action));}
  const s=_module2.freshSnapshot('clearing');const win=finishFixture({..._module6.createBattle(id,s.progress),enemyHp:1,captureRoll:0,lootRoll:0});s.bag=_module10.grantHuntLoot(s.bag,s.progress,win);s.progress=_module6.claimVictory(s.progress,win);assert.ok(s.progress.cards.includes(id));s.team=[id];s.battle=_module6.createDuoBattle('moss',s.progress,s.team);assert.deepEqual(_module2.decodeSave(_module2.encodeSave(s)),s);
 });
 for(const [trial,art] of [['elite-grove','solaris'],['elite-ridge','cryoguard']])test(`PREVIEW13 ${trial}: independent appearance, static world actor, geometry and FX`,()=>{
  const t=towerTrial(trial);assert.equal(t.art,art);assert.notEqual(encounterPortrait(t.enemy,trial),cardPortrait(t.enemy));assert.ok(_module8.existsSync(new URL(encounterPortrait(t.enemy,trial))));
  assert.equal(contactReach(600,t.enemy,trial),600*manifest[art].contact);assert.ok(Math.abs(battleStageGeometry(600,480,1,t.enemy,trial).diameter-1200*manifest[art].shield[0])<1e-8);
  for(const action of ['skill','heavy','ward']){assert.ok(beastMoveFx(t.enemy,action,trial));assert.ok(skillChoreography(t.enemy,action,trial));}
  const world=read('src/components/World.tsx').toString();assert.ok(['trials','retouched'].some(folder=>world.includes(`../assets/${folder}/${art}.webp`)));assert.ok(world.includes("else if(n.id==='elite-grove'||n.id==='elite-ridge')"));assert.ok(['trials','retouched'].some(folder=>read('src/components/BeastArt.tsx').toString().includes(`../assets/${folder}/${art}.webp`)));
 });
}
